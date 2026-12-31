// node test/server.mjs [address]   Plays against a running server. npm test runs it.
import{legal,resize,withBlock,canBlock}from'../src/rules.mjs';import{MODES}from'../src/room.js';
const B=process.argv[2]||'http://127.0.0.1:8787';let bad=0,n=0;const ok=(c,w)=>{n++;if(!c){bad++;console.log('FAIL',w)}};
const post=async(p,o)=>{const r=await fetch(B+p,{method:'POST',body:JSON.stringify(o)});return{status:r.status,...await r.json()}};
const line=(code,key)=>new Promise((y,no)=>{const w=new WebSocket(B.replace('http','ws')+'/play/'+code),q=[],wait=[];const c={w,closed:null,send:o=>w.send(typeof o==='string'?o:JSON.stringify(o)),
  get:t=>{const i=q.findIndex(m=>m.t===t);if(i>=0)return Promise.resolve(q.splice(i,1)[0]);return new Promise((a,b)=>{const x={t,a};wait.push(x);setTimeout(()=>b(Error('no '+t+' came, have '+q.map(m=>m.t))),5000)})},q};
 w.onmessage=e=>{const m=JSON.parse(e.data),i=wait.findIndex(x=>x.t===m.t);if(i>=0)wait.splice(i,1)[0].a(m);else q.push(m)};w.onclose=e=>{c.closed=e.code};w.onopen=()=>{key&&c.send({t:'hello',key});y(c)};w.onerror=()=>no(Error('line'))});
const nap=ms=>new Promise(r=>setTimeout(r,ms));
const pair=async(setup,side=0)=>{const a=await post('/new',{setup,side}),b=await post('/join',{code:a.code});const A=await line(a.code,a.key),C=await line(b.code,b.key);return{a,b,A,C,ga:await A.get('game'),gb:await C.get('game')}};
// every mode, to the end or 160 moves, with both sides agreeing at each step
await Promise.all(MODES.flatMap(md=>[0,1].map(async big=>{const w=md?big*3:big?1:3,p=await pair({w,md,big:!!big,mix:!!big,fog:!!big&&md!=='normal'},big);let S=p.ga.S,over=null,g=1;const L=[];L[p.ga.side]=p.A;L[p.gb.side]=p.C;ok(p.ga.side!==p.gb.side,'sides');
 for(let i=0;i<160&&!over;i++){resize(S);const x=S.turn;let q=-1,s=S;if(S.left[x]&&!S.md&&Math.random()<.2){const o=S.b.map((_,q)=>q).filter(q=>canBlock(S,q)&&legal(withBlock(S,q)).length);if(o.length){q=o[Math.random()*o.length|0];s=withBlock(S,q)}}
  const l=legal(s),m=l[Math.random()*l.length|0];L[x].send({t:'move',game:g,ply:S.ply,f:m.f,to:m.t,q});const[k,v]=await Promise.all([L[x].get('ok'),L[1-x].get('move')]);if(k.ply!==S.ply+1||v.f!==m.f||v.to!==m.t)ok(0,'step '+md);S=v.S;over=v.over}
 ok(1);if(!over){L[0].send({t:'quit',game:g});over=(await L[1].get('game')).over;ok(over.how==='quit'&&over.win===1,'give up');await L[0].get('game')}
 L[1].send({t:'again',game:g});const[r0,r1]=await Promise.all([L[0].get('game'),L[1].get('game')]);ok(r0.game===2&&r0.side===1&&r1.side===0&&r0.S.ply===0,'again '+md);p.A.w.close();p.C.w.close()})));
console.log('all games played');
{// invites
 const a=await post('/new',{setup:{w:3,md:'normal'}});ok(/^[A-Z0-9]{6}$/.test(a.code)&&!('S'in a),'code');ok((await post('/join',{code:'BBBBBB'})).no==='code','wrong code');ok((await post('/join',{code:"x' OR 1"})).no==='code','odd code');
 const b=await post('/join',{code:' '+a.code.slice(0,3).toLowerCase()+'-'+a.code.slice(3)});ok(b.key&&b.side===1,'typed loosely');ok((await post('/join',{code:a.code})).no==='full','one use');
 ok((await post('/new',{setup:{w:9}})).status===400,'bad set-up');ok((await post('/new',{setup:{w:3,md:'normal',army:['cars','<b>']}})).setup.army===undefined,'bad army');
 const l=await post('/look',{rooms:[{code:a.code,key:a.key},{code:a.code,key:'0'.repeat(48)},{code:'BBBBBB',key:a.key},null]});ok(l.rooms[0].joined&&l.rooms.slice(1).every(r=>r===null),'look')}
{// cheating
 const p=await pair({w:3,md:'normal'}),{A,C}=p,mv=(L,o)=>{L.send({t:'move',game:1,ply:0,f:52,to:36,...o});return L.get('no').then(async r=>(await L.get('game'),r.why))};
 ok(await mv(C,{f:12,to:28})==='turn','out of turn');ok(await mv(A,{to:20})==='move','illegal');ok(await mv(A,{f:12,to:28})==='move','their piece');ok(await mv(A,{ply:4})==='old','wrong ply');ok(await mv(A,{game:7})==='old','wrong game');ok(await mv(A,{f:'__proto__'})==='move','odd square');ok(await mv(A,{q:30})==='move','block where there are none');ok(await mv(A,{t:'cheat'})==='odd','odd kind');
 const x=await line(p.a.code,'f'.repeat(48));await nap(300);ok(x.closed===4003,'stranger');const y=await line(p.a.code);y.send({t:'move',game:1,ply:0,f:52,to:36});await nap(300);ok(y.closed===4003,'no hello');
 // dropped signal: the same move twice counts once
 A.send({t:'move',game:1,ply:0,f:52,to:36});await A.get('ok');await C.get('move');A.send({t:'move',game:1,ply:0,f:52,to:36});ok((await A.get('ok')).ply===1,'twice');ok(!C.q.some(m=>m.t==='move'),'heard once');
 // away and back
 A.w.close();let h;do h=await C.get('here');while(h.here[0]);ok(h.here[1],'away');C.send({t:'move',game:1,ply:1,f:12,to:28});await C.get('ok');const A2=await line(p.a.code,p.a.key),g=await A2.get('game');ok(g.S.ply===2&&g.last.f===12&&g.P.ply===1,'caught up');
 const A3=await line(p.a.code,p.a.key);await A3.get('game');await nap(200);ok(A2.closed===4001,'second phone takes over');
 A3.send('x');await nap(200);ok(A3.closed===4000,'rubbish');const A4=await line(p.a.code,p.a.key);await A4.get('game');A4.send({t:'leave'});await C.get('bye');await nap(300);ok(C.closed===4004&&(await post('/look',{rooms:[{code:p.b.code,key:p.b.key}]})).rooms[0]===null,'wiped')}
{const p=await pair({w:3,md:'normal'});ok(!(await post('/leave',{code:p.a.code,key:'0'.repeat(48)})).ok,'stranger cannot end it');ok((await post('/leave',{code:p.a.code,key:p.a.key})).ok,'leave');await p.C.get('bye')}
console.log(bad?bad+' FAILED':'passed',n,'checks');process.exit(bad?1:0);
