/* The game server: one ordinary Node program and one SQLite file. Keeps nothing about who anybody really is, and writes no log of who connects.
   PORT (8787), HOST (127.0.0.1: put a web server with HTTPS in front), DATA (./data/friends.db), MOST (only for tests: lifts the limits) */
import{createServer}from'node:http';import{mkdirSync}from'node:fs';import{dirname}from'node:path';import{createHash,randomBytes,randomInt}from'node:crypto';import{DatabaseSync}from'node:sqlite';import{WebSocketServer}from'ws';
import{deal,summary,whole,handle,cleanSetup}from'./room.js';

const DATA=process.env.DATA||'./data/friends.db',PORT=+(process.env.PORT||8787),HOST=process.env.HOST||'127.0.0.1',MOST=+process.env.MOST||0,DAY=864e5;
mkdirSync(dirname(DATA),{recursive:true});const db=new DatabaseSync(DATA);
/* links: a pair of players, a before b. by: who asked, until the other says yes. room: their game */
db.exec(`PRAGMA journal_mode=WAL;PRAGMA synchronous=NORMAL;PRAGMA secure_delete=ON;PRAGMA busy_timeout=3000;
CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,key TEXT UNIQUE NOT NULL,code TEXT UNIQUE NOT NULL,rescue TEXT UNIQUE,name INTEGER NOT NULL,pic INTEGER NOT NULL,seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS links(a TEXT NOT NULL,b TEXT NOT NULL,by TEXT,used INTEGER NOT NULL,room TEXT,PRIMARY KEY(a,b));CREATE INDEX IF NOT EXISTS linkb ON links(b);
CREATE TABLE IF NOT EXISTS blocks(who TEXT NOT NULL,whom TEXT NOT NULL,PRIMARY KEY(who,whom));CREATE INDEX IF NOT EXISTS blockw ON blocks(whom)`);
const made={},sql=(t,...a)=>{const q=made[t]||(made[t]=db.prepare(t));return/^SELECT/.test(t)?q.all(...a):q.run(...a)},one=(t,...a)=>sql(t,...a)[0];
const together=f=>(...a)=>{db.exec('BEGIN IMMEDIATE');try{const r=f(...a);db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}};

const LETTERS='BCDFGHJKLMNPQRSTVWXZ23456789',letters=n=>Array.from({length:n},()=>LETTERS[randomInt(28)]).join(''); // no vowels, so no code spells a word
const tidy=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,''),hash=k=>createHash('sha256').update(String(k)).digest('hex');
const NAMES=576,PICS=12,FRIENDS=50,ASKS=20;
const newCode=()=>{let c;do c=letters(6);while(one('SELECT id FROM players WHERE code=?',c));return c};
const who=key=>{if(typeof key!=='string'||key.length!==48)return null;const p=one('SELECT * FROM players WHERE key=?',hash(key)),now=Date.now();if(p&&now-p.seen>DAY)sql('UPDATE players SET seen=? WHERE id=?',now,p.id);return p||null};
const pair=(x,y)=>x<y?[x,y]:[y,x],link=(x,y)=>one('SELECT * FROM links WHERE a=? AND b=?',...pair(x,y)),card=p=>({id:p.id,name:p.name,pic:p.pic}),player=id=>one('SELECT * FROM players WHERE id=?',String(id));
const count=id=>one('SELECT count(*) n FROM links WHERE (a=? OR b=?) AND by IS NULL',id,id).n;

/* Everything a player's own screens show */
function view(p){p=player(p.id);const o={me:{...card(p),code:p.code,safe:!!p.rescue},friends:[],asks:[],sent:[],blocked:sql('SELECT p.* FROM blocks JOIN players p ON p.id=whom WHERE who=?',p.id).map(card)};
 for(const l of sql('SELECT * FROM links WHERE a=? OR b=?',p.id,p.id)){const x=l.a===p.id?0:1,f=card(player(x?l.a:l.b));if(!l.by)o.friends.push({...f,game:l.room?summary(JSON.parse(l.room),x):null});else(l.by===p.id?o.sent:o.asks).push(f)}return o}

/* Who is on the line. lines: pair to [socket of a, socket of b] */
const lines=new Map,here=k=>[0,1].map(x=>!!lines.get(k)?.[x]),send=(w,m)=>w&&w.readyState===1&&w.send(JSON.stringify(m));
const greet=k=>{for(const w of lines.get(k)||[])send(w,{t:'here',here:here(k)})};
function hush(k,why='gone'){for(const w of lines.get(k)||[]){send(w,{t:'bye'});w&&w.close(4004,why)}lines.delete(k)}
const part=(x,y)=>{const[a,b]=pair(x,y);sql('DELETE FROM links WHERE a=? AND b=?',a,b);hush(a+b)};
function forget(id){for(const l of sql('SELECT a,b FROM links WHERE a=? OR b=?',id,id))part(l.a,l.b);sql('DELETE FROM blocks WHERE who=? OR whom=?',id,id);sql('DELETE FROM players WHERE id=?',id)}
const save=(l,room)=>sql('UPDATE links SET room=?,used=? WHERE a=? AND b=?',JSON.stringify(room),Date.now(),l.a,l.b);
/* "It's your move" on the phone of a friend who is away. Needs Google's and Apple's notification services, so it waits for those accounts. */
function nudge(id){}

/* What a player can ask for. p is who is asking, found from their key. All of it is done in one go, so nothing can come in between */
const DO={
 me(){},
 card(p,m){if(m.name)sql('UPDATE players SET name=? WHERE id=?',(p.name+1+randomInt(NAMES-1))%NAMES,p.id);if(Number.isInteger(m.pic)&&m.pic>=0&&m.pic<PICS)sql('UPDATE players SET pic=? WHERE id=?',m.pic,p.id);if(m.code)sql('UPDATE players SET code=? WHERE id=?',newCode(),p.id)},
 add(p,m){const f=one('SELECT * FROM players WHERE code=?',tidy(m.code));if(!f)return{no:'code'};if(f.id===p.id)return{no:'self'};
  sql('DELETE FROM blocks WHERE who=? AND whom=?',p.id,f.id);if(one('SELECT who FROM blocks WHERE who=? AND whom=?',f.id,p.id))return; // the one who was blocked is not told
  const l=link(p.id,f.id);if(l&&!l.by)return{no:'already'};if(count(p.id)>=FRIENDS)return{no:'many'};if(l){if(l.by!==p.id&&count(f.id)<FRIENDS)sql('UPDATE links SET by=NULL,used=? WHERE a=? AND b=?',Date.now(),l.a,l.b);return}
  if(one('SELECT count(*) n FROM links WHERE by=?',p.id).n>=ASKS||one('SELECT count(*) n FROM links WHERE (a=? OR b=?) AND by IS NOT NULL AND by!=?',f.id,f.id,f.id).n>=ASKS)return{no:'many'};
  sql('INSERT INTO links VALUES(?,?,?,?,NULL)',...pair(p.id,f.id),p.id,Date.now())},
 accept(p,m){const l=link(p.id,String(m.id));if(!l||!l.by||l.by===p.id)return{no:'gone'};if(count(p.id)>=FRIENDS||count(l.by)>=FRIENDS)return{no:'many'};sql('UPDATE links SET by=NULL,used=? WHERE a=? AND b=?',Date.now(),l.a,l.b)},
 remove(p,m){if(link(p.id,String(m.id)))part(p.id,String(m.id))}, // also turns down a request, or takes one back
 block(p,m){const f=player(m.id);if(!f||!link(p.id,f.id))return{no:'gone'};part(p.id,f.id);sql('INSERT OR IGNORE INTO blocks VALUES(?,?)',p.id,f.id);sql('UPDATE players SET code=? WHERE id=?',newCode(),p.id)}, // and a new friend code, so the old one is no use to them
 unblock(p,m){sql('DELETE FROM blocks WHERE who=? AND whom=?',p.id,String(m.id))},
 play(p,m){const l=link(p.id,String(m.id)),setup=cleanSetup(m.setup);if(!l||l.by)return{no:'gone'};if(!setup)return{no:'odd'};const old=l.room&&JSON.parse(l.room);if(old&&!old.over)return; // they beat you to it: that game is the one
  const x=l.a===p.id?0:1,room=deal(setup,(m.side?1:0)^x,(old?.game||0)+1);save(l,room);const k=l.a+l.b,h=here(k);for(const y of[0,1])send(lines.get(k)?.[y],whole(room,y,h));if(!h[1-x])nudge(x?l.a:l.b)},
 rescue(p){const c=letters(12);sql('UPDATE players SET rescue=? WHERE id=?',hash(c),p.id);return{rescue:c}},
 forget(p){forget(p.id);return{ok:true}}};
const newKey=()=>randomBytes(24).toString('hex');
const START=()=>{const key=newKey(),id=randomBytes(8).toString('hex');sql('INSERT INTO players VALUES(?,?,?,NULL,?,?,?)',id,hash(key),newCode(),randomInt(NAMES),randomInt(PICS),Date.now());return{key,...view({id})}};
/* The rescue code moves a player to a new phone. It works once, and the old phone is signed out */
const MOVE=m=>{const c=tidy(m.rescue),p=c.length===12&&one('SELECT * FROM players WHERE rescue=?',hash(c));if(!p)return{no:'code'};const key=newKey();sql('UPDATE players SET key=?,rescue=NULL,seen=? WHERE id=?',hash(key),Date.now(),p.id);for(const l of sql('SELECT a,b FROM links WHERE a=? OR b=?',p.id,p.id)){const w=lines.get(l.a+l.b)?.[l.a===p.id?0:1];w&&w.close(4003,'key')}return{key,...view(p)}};
const act=together((what,m)=>{if(what==='start')return START();if(what==='move')return MOVE(m);const p=who(m.key);if(!p)return{no:'key'};const r=DO[what](p,m);return r&&(r.no||r.ok)?r:{...view(p),...r}});

/* Too many tries from one place are turned away, so codes cannot be guessed. Addresses are only held in memory, for a minute. */
const tries=new Map;setInterval(()=>tries.clear(),6e4).unref();
const tooMany=(from,what,most)=>{const k=what+from,n=(tries.get(k)||0)+1;tries.set(k,n);return n>(MOST||most)};
const from=req=>{const a=req.socket.remoteAddress||'';return/^(::ffff:)?127\.|^::1$/.test(a)&&req.headers['x-forwarded-for']?.split(',').pop().trim()||a}; // the web server in front says who is calling
const LIMIT={start:10,add:10,move:5,me:90},HEAD={'content-type':'application/json','access-control-allow-origin':'*','access-control-allow-headers':'content-type','cache-control':'no-store'};
const web=createServer((req,res)=>{const reply=(o,s=200)=>{if(!res.headersSent)res.writeHead(s,HEAD).end(JSON.stringify(o))},what=(req.url||'').slice(1);
 if(req.method==='OPTIONS')return reply({});if(req.method==='GET'&&what==='health'){try{return reply({ok:true,players:one('SELECT count(*) n FROM players').n,playing:lines.size})}catch(e){return reply({ok:false},500)}}
 if(req.method!=='POST'||!(what==='start'||what==='move'||Object.hasOwn(DO,what)))return reply({no:'odd'},404);if(tooMany(from(req),what,LIMIT[what]||40))return reply({no:'busy'},429);
 let t='';req.setEncoding('utf8');req.on('data',d=>{t+=d;if(t.length>3000){reply({no:'odd'},400);req.destroy()}});
 req.on('end',()=>{let m;try{m=JSON.parse(t)}catch(e){}if(!m||typeof m!=='object')return reply({no:'odd'},400);try{const r=act(what,m);reply(r,r.no==='key'?401:r.no?400:200)}catch(e){console.error(what,e.stack);reply({no:'odd'},500)}})});
web.headersTimeout=web.requestTimeout=1e4;

const ws=new WebSocketServer({noServer:true,maxPayload:1000,perMessageDeflate:false});
web.on('upgrade',(req,sock,head)=>{sock.on('error',()=>{});if(req.url!=='/line'||tooMany(from(req),'line',60))return sock.end('HTTP/1.1 400 Bad Request\r\n\r\n');ws.handleUpgrade(req,sock,head,line)});
function line(w){let k='',a,b,x=-1,at=0,n=0;w.alive=true;const hello=setTimeout(()=>x<0&&w.close(4003,'key'),1e4);w.on('error',()=>{});w.on('pong',()=>w.alive=true);
 w.on('message',(d,bin)=>{w.alive=true;const t=d.toString();if(!bin&&t==='ping')return w.send('pong');const now=Date.now();if(now-at>1e4){at=now;n=0}if(++n>(MOST||40))return w.close(4008,'busy');let m;try{if(bin)throw 0;m=JSON.parse(t)}catch(e){return w.close(4000,'odd')}
  try{if(x<0){const p=m&&m.t==='hello'?who(m.key):null;if(!p)return w.close(4003,'key');const l=link(p.id,String(m.id));if(!l||l.by||!l.room)return w.close(4004,'gone');[a,b]=[l.a,l.b];k=a+b;x=p.id===a?0:1;clearTimeout(hello);const o=lines.get(k)||[null,null],old=o[x];o[x]=w;lines.set(k,o);old&&old.close(4001,'moved');send(w,whole(JSON.parse(l.room),x,here(k)));return greet(k)}
   const o=lines.get(k);if(!o||o[x]!==w)return;const l=link(a,b);if(!l||!l.room)return w.close(4004,'gone');const room=JSON.parse(l.room),out=handle(room,x,m,here(k));if(out.save)save(l,room);for(const[y,r]of out.send)send(o[y],r);if(out.nudge>=0)nudge(out.nudge?b:a)}catch(e){console.error('line',e.stack);w.close(1011,'odd')}});
 w.on('close',()=>{clearTimeout(hello);const l=lines.get(k);if(x<0||!l||l[x]!==w)return;l[x]=null;l[1-x]?greet(k):lines.delete(k)})}

setInterval(()=>{for(const w of ws.clients){if(!w.alive){w.terminate();continue}w.alive=false;w.ping()}},3e4).unref(); // phones that vanished without saying so
/* Games go after 60 days untouched, requests nobody answers after 30, and players not seen for a year with everything of theirs */
function sweep(){const now=Date.now();for(const l of sql('SELECT a,b,by FROM links WHERE by IS NULL AND room IS NOT NULL AND used<? OR by IS NOT NULL AND used<?',now-60*DAY,now-30*DAY)){hush(l.a+l.b);l.by?sql('DELETE FROM links WHERE a=? AND b=?',l.a,l.b):sql('UPDATE links SET room=NULL WHERE a=? AND b=?',l.a,l.b)}for(const p of sql('SELECT id FROM players WHERE seen<?',now-365*DAY))forget(p.id)}
sweep();setInterval(sweep,36e5).unref();
const stop=()=>{for(const w of ws.clients)w.close(1012,'restart');web.close();setTimeout(()=>{db.close();process.exit(0)},300)};process.on('SIGTERM',stop);process.on('SIGINT',stop);
web.listen(PORT,HOST,()=>console.log(`Ready on ${HOST}:${PORT}`));
