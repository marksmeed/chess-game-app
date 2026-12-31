/* The game server: one ordinary Node program and one SQLite file. Keeps nothing about who anybody is, and writes no log of who connects.
   PORT (8787), HOST (127.0.0.1: put a web server with HTTPS in front), DATA (./data/rooms.db), MOST (only for tests: lifts the limits) */
import{createServer}from'node:http';import{mkdirSync}from'node:fs';import{dirname}from'node:path';import{DatabaseSync}from'node:sqlite';import{WebSocketServer}from'ws';
import{create,join,seatOf,expires,summary,whole,handle,cleanSetup,newCode,CODE}from'./room.js';

const DATA=process.env.DATA||'./data/rooms.db',PORT=+(process.env.PORT||8787),HOST=process.env.HOST||'127.0.0.1',MOST=+process.env.MOST||0;
mkdirSync(dirname(DATA),{recursive:true});const db=new DatabaseSync(DATA);
db.exec('PRAGMA journal_mode=WAL;PRAGMA synchronous=NORMAL;PRAGMA secure_delete=ON;PRAGMA busy_timeout=3000;CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY,ends INTEGER NOT NULL,room TEXT NOT NULL)WITHOUT ROWID;CREATE INDEX IF NOT EXISTS ends ON rooms(ends)');
const Q={get:db.prepare('SELECT room FROM rooms WHERE code=? AND ends>?'),put:db.prepare('INSERT INTO rooms VALUES(?,?,?)ON CONFLICT(code)DO UPDATE SET ends=excluded.ends,room=excluded.room'),drop:db.prepare('DELETE FROM rooms WHERE code=?'),sweep:db.prepare('DELETE FROM rooms WHERE ends<=?'),old:db.prepare('SELECT code FROM rooms WHERE ends<=?')};
const load=code=>{const r=CODE.test(code)&&Q.get.get(code,Date.now());return r?JSON.parse(r.room):null},save=(code,room)=>Q.put.run(code,expires(room),JSON.stringify(room));

/* Who is on the line. lines: code to [friend 0's socket, friend 1's socket] */
const lines=new Map,here=code=>[0,1].map(x=>!!lines.get(code)?.[x]),send=(w,m)=>w&&w.readyState===1&&w.send(JSON.stringify(m));
const greet=(code,room)=>{for(const w of lines.get(code)||[])send(w,{t:'here',here:here(code),joined:!!room.keys[1]})};
function wipe(code){Q.drop.run(code);for(const w of lines.get(code)||[])w&&w.close(4004,'gone');lines.delete(code)}
/* Reading a room, changing it and saving it must not be split by another message for the same room, so each room has a queue */
const queue=new Map;function inTurn(code,f){const p=(queue.get(code)||Promise.resolve()).then(f).catch(e=>console.error('room',e.stack)),q=p.finally(()=>queue.get(code)===q&&queue.delete(code));queue.set(code,q);return p}

/* Too many tries from one place are turned away, so codes cannot be guessed. Addresses are only held in memory, for a minute. */
const tries=new Map;setInterval(()=>tries.clear(),6e4).unref();
const tooMany=(who,what,most)=>{const k=what+who,n=(tries.get(k)||0)+1;tries.set(k,n);return n>(MOST||most)};
const from=req=>{const a=req.socket.remoteAddress||'';return/^(::ffff:)?127\.|^::1$/.test(a)&&req.headers['x-forwarded-for']?.split(',').pop().trim()||a}; // the web server in front says who is calling

const DO={
 async new(m){const setup=cleanSetup(m.setup);if(!setup)return{no:'odd'};let code;do code=newCode();while(Q.get.get(code,0));const{room,key}=await create(setup,m.side?1:0,Date.now());save(code,room);return{code,key,...summary(room,0)}},
 join(m){const code=String(m.code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');return inTurn(code,async()=>{const room=load(code);if(!room)return{no:'code'};const key=await join(room,Date.now());if(!key)return{no:'full'};save(code,room);greet(code,room);return{code,key,...summary(room,1)}})},
 async look(m){if(!Array.isArray(m.rooms)||m.rooms.length>20)return{no:'odd'};return{rooms:await Promise.all(m.rooms.map(async r=>{const room=r&&load(r.code),x=room?await seatOf(room,r.key):-1;return x<0?null:summary(room,x)}))}},
 leave(m){return inTurn(String(m.code),async()=>{const room=load(m.code),x=room?await seatOf(room,m.key):-1;if(x<0)return{ok:false};send(lines.get(m.code)?.[1-x],{t:'bye'});wipe(m.code);return{ok:true}})}};
const LIMIT={new:10,join:10,look:40,leave:20},HEAD={'content-type':'application/json','access-control-allow-origin':'*','access-control-allow-headers':'content-type','cache-control':'no-store'};
const web=createServer((req,res)=>{const reply=(o,s=200)=>{if(!res.headersSent)res.writeHead(s,HEAD).end(JSON.stringify(o))},what=(req.url||'').slice(1);
 if(req.method==='OPTIONS')return reply({});if(req.method==='GET'&&what==='health'){try{Q.get.get('',0);return reply({ok:true,games:db.prepare('SELECT count(*) n FROM rooms').get().n,playing:lines.size})}catch(e){return reply({ok:false},500)}}
 if(req.method!=='POST'||!Object.hasOwn(DO,what))return reply({no:'odd'},404);if(tooMany(from(req),what,LIMIT[what]))return reply({no:'busy'},429);
 let t='';req.setEncoding('utf8');req.on('data',d=>{t+=d;if(t.length>3000){reply({no:'odd'},400);req.destroy()}});
 req.on('end',async()=>{let m;try{m=JSON.parse(t)}catch(e){}if(!m||typeof m!=='object')return reply({no:'odd'},400);try{const r=await DO[what](m);r?reply(r,r.no==='odd'?400:r.no?404:200):reply({no:'odd'},500)}catch(e){console.error(what,e.stack);reply({no:'odd'},500)}})});
web.headersTimeout=web.requestTimeout=1e4;

const ws=new WebSocketServer({noServer:true,maxPayload:1000,perMessageDeflate:false});
web.on('upgrade',(req,sock,head)=>{sock.on('error',()=>{});const c=/^\/play\/([A-Z0-9]{6})$/.exec(req.url||'');if(!c||!CODE.test(c[1])||tooMany(from(req),'play',60))return sock.end('HTTP/1.1 400 Bad Request\r\n\r\n');ws.handleUpgrade(req,sock,head,w=>play(w,c[1]))});
function play(w,code){let x=-1,at=0,n=0;w.alive=true;const hello=setTimeout(()=>x<0&&w.close(4003,'key'),1e4);
 w.on('error',()=>{});w.on('pong',()=>w.alive=true);
 w.on('message',(d,bin)=>{w.alive=true;const t=d.toString();if(!bin&&t==='ping')return w.send('pong');const now=Date.now();if(now-at>1e4){at=now;n=0}if(++n>(MOST||40))return w.close(4008,'busy');let m;try{if(bin)throw 0;m=JSON.parse(t)}catch(e){return w.close(4000,'odd')}
  inTurn(code,async()=>{if(w.readyState!==1)return;const room=load(code);if(!room)return w.close(4004,'gone');
   if(x<0){const y=m&&m.t==='hello'?await seatOf(room,m.key):-1;if(y<0)return w.close(4003,'key');if(w.readyState!==1)return;x=y;clearTimeout(hello);const l=lines.get(code)||[null,null],old=l[x];l[x]=w;lines.set(code,l);old&&old.close(4001,'moved');send(w,whole(room,x,here(code)));return greet(code,room)}
   if(lines.get(code)?.[x]!==w)return;const out=handle(room,x,m,here(code),Date.now());if(out.save)save(code,room);const l=lines.get(code);for(const[y,o]of out.send)send(l[y],o);if(out.bye)return wipe(code);if(out.nudge>=0)nudge(room,out.nudge)})});
 w.on('close',()=>{clearTimeout(hello);const l=lines.get(code);if(x<0||!l||l[x]!==w)return;l[x]=null;if(!l[1-x])return lines.delete(code);const room=load(code);if(room)greet(code,room)})}
/* "It's your move" on the phone of a friend who is away. Needs Google's and Apple's notification services, so it waits for those accounts. */
function nudge(room,x){}

setInterval(()=>{for(const w of ws.clients){if(!w.alive){w.terminate();continue}w.alive=false;w.ping()}},3e4).unref(); // phones that vanished without saying so
const sweep=()=>{for(const{code}of Q.old.all(Date.now()))wipe(code)};sweep();setInterval(sweep,36e5).unref();
const stop=()=>{for(const w of ws.clients)w.close(1012,'restart');web.close();setTimeout(()=>{db.close();process.exit(0)},300)};process.on('SIGTERM',stop);process.on('SIGINT',stop);
web.listen(PORT,HOST,()=>console.log(`Ready on ${HOST}:${PORT}`));
