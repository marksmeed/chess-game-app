// node test/server.mjs [address]   Plays against a running server whose limits are lifted (MOST=1000000). npm test runs it.
import{legal,resize,withBlock,canBlock}from'../src/rules.mjs';import{MODES}from'../src/room.js';
const B=process.argv[2]||'http://127.0.0.1:8787';let bad=0,n=0;const ok=(c,w)=>{n++;if(!c){bad++;console.log('FAIL',w)}};
const post=async(p,o={})=>{const r=await fetch(B+p,{method:'POST',body:JSON.stringify(o)});return{status:r.status,...await r.json()}};
const line=(key,id)=>new Promise((y,no)=>{const w=new WebSocket(B.replace('http','ws')+'/line'),q=[],wait=[];const c={w,closed:null,send:o=>w.send(typeof o==='string'?o:JSON.stringify(o)),
  get:t=>{const i=q.findIndex(m=>m.t===t);if(i>=0)return Promise.resolve(q.splice(i,1)[0]);return new Promise((a,b)=>{const x={t,a};wait.push(x);setTimeout(()=>b(Error('no '+t+' came, have '+q.map(m=>m.t))),5000).unref()})},q};
 w.onmessage=e=>{const m=JSON.parse(e.data),i=wait.findIndex(x=>x.t===m.t);if(i>=0)wait.splice(i,1)[0].a(m);else q.push(m)};w.onclose=e=>{c.closed=e.code};w.onopen=()=>{key&&c.send({t:'hello',key,id});y(c)};w.onerror=()=>no(Error('line'))});
const nap=ms=>new Promise(r=>setTimeout(r,ms)),N={w:3,md:'normal'};
const pals=async()=>{const a=await post('/start'),b=await post('/start');await post('/add',{key:a.key,code:b.me.code});await post('/accept',{key:b.key,id:a.me.id});return[a,b]};
const game=async(setup,side=0)=>{const[a,b]=await pals();await post('/play',{key:a.key,id:b.me.id,setup,side});const A=await line(a.key,b.me.id),C=await line(b.key,a.me.id);return{a,b,A,C,ga:await A.get('game'),gb:await C.get('game')}};
// every mode, to the end or 160 moves, with both sides agreeing at each step
await Promise.all(MODES.flatMap(md=>[0,1].map(async big=>{const w=md?big*3:big?1:3,p=await game({w,md,big:!!big,mix:!!big,fog:!!big&&md!=='normal'},big);let S=p.ga.S,over=null,g=1;const L=[];L[p.ga.side]=p.A;L[p.gb.side]=p.C;ok(p.ga.side===big&&p.gb.side===1-big,'sides');
 for(let i=0;i<160&&!over;i++){resize(S);const x=S.turn;let q=-1,s=S;if(S.left[x]&&!S.md&&Math.random()<.2){const o=S.b.map((_,q)=>q).filter(q=>canBlock(S,q)&&legal(withBlock(S,q)).length);if(o.length){q=o[Math.random()*o.length|0];s=withBlock(S,q)}}
  const l=legal(s),m=l[Math.random()*l.length|0];L[x].send({t:'move',game:g,ply:S.ply,f:m.f,to:m.t,q});const[k,v]=await Promise.all([L[x].get('ok'),L[1-x].get('move')]);if(k.ply!==S.ply+1||v.f!==m.f||v.to!==m.t)ok(0,'step '+md);S=v.S;over=v.over}
 ok(1);if(!over){L[0].send({t:'quit',game:g});over=(await L[1].get('game')).over;ok(over.how==='quit'&&over.win===1,'give up');await L[0].get('game')}
 L[1].send({t:'again',game:g});const[r0,r1]=await Promise.all([L[0].get('game'),L[1].get('game')]);ok(r0.game===2&&r0.side===1&&r1.side===0&&r0.S.ply===0,'again '+md);p.A.w.close();p.C.w.close()})));
console.log('all games played');
{// friends
 const[a,b,c]=await Promise.all([post('/start'),post('/start'),post('/start')]),K=a.key,V=k=>post('/me',{key:k});ok(/^[A-Z0-9]{6}$/.test(a.me.code)&&a.me.name>=0&&a.me.name<576&&!a.friends.length,'a new player');ok((await V('0'.repeat(48))).no==='key'&&(await V()).no==='key','a stranger');
 ok((await post('/add',{key:K,code:'BBBBBB'})).no==='code','wrong code');ok((await post('/add',{key:K,code:a.me.code})).no==='self','yourself');
 let r=await post('/add',{key:K,code:' '+b.me.code.slice(0,3).toLowerCase()+'-'+b.me.code.slice(3)});ok(r.sent[0]?.id===b.me.id&&!r.friends.length,'asked');ok((await V(b.key)).asks[0]?.id===a.me.id,'they see it');
 ok((await post('/play',{key:K,id:b.me.id,setup:N})).no==='gone','no game before yes');ok((await post('/accept',{key:K,id:b.me.id})).no==='gone','cannot say yes for them');ok((await post('/accept',{key:c.key,id:a.me.id})).no==='gone','nor can anyone else');
 r=await post('/accept',{key:b.key,id:a.me.id});ok(r.friends[0]?.id===a.me.id&&!r.asks.length&&(await V(K)).friends.length===1,'friends');ok(!JSON.stringify(r).includes(a.me.code),'a friend does not see your code');ok((await post('/add',{key:K,code:b.me.code})).no==='already','already');
 await post('/add',{key:K,code:c.me.code});ok((await post('/add',{key:c.key,code:a.me.code})).friends.length===1,'both asked, so friends');
 r=await post('/play',{key:K,id:b.me.id,setup:N,side:1});ok(r.friends.find(f=>f.id===b.me.id).game.side===1,'game made');const r2=await post('/play',{key:b.key,id:a.me.id,setup:{w:1,md:''},side:1});ok(r2.friends[0].game.setup.md==='normal'&&r2.friends[0].game.side===0,'only one game at a time');ok((await post('/play',{key:K,id:c.me.id,setup:{w:9}})).no==='odd','bad set-up');
 const C=await line(c.key,a.me.id);await nap(150);ok(C.closed===4004,'no game to join');const X=await line(c.key,b.me.id);await nap(150);ok(X.closed===4004,'not your friend');
 const L=await line(b.key,a.me.id);await L.get('game');r=await post('/block',{key:K,id:b.me.id});ok(r.blocked[0]?.id===b.me.id&&r.friends.length===1&&r.me.code!==a.me.code,'blocked, new code');await L.get('bye');ok(!(await V(b.key)).friends.length,'gone for them too');
 r=await post('/add',{key:b.key,code:r.me.code});ok(!r.no&&!(await V(K)).asks.length,'a blocked player gets nowhere, and is not told');ok(!(await post('/unblock',{key:K,id:b.me.id})).blocked.length,'unblocked');
 await post('/add',{key:b.key,code:(await V(K)).me.code});ok((await V(K)).asks.length===1,'can ask again');await post('/remove',{key:K,id:b.me.id});ok(!(await V(b.key)).sent.length,'turned down');
 r=await post('/card',{key:K,name:1,pic:7});ok(r.me.pic===7&&r.me.name!==a.me.name,'card');ok((await post('/card',{key:K,pic:99})).me.pic===7,'bad picture');const code=r.me.code;ok((await post('/card',{key:K,code:1})).me.code!==code&&(await post('/add',{key:b.key,code})).no==='code','new code, old one dead');
 // a new phone
 ok((await post('/move',{rescue:'BBBBBBBBBBBB'})).no==='code','wrong rescue');const s=(await post('/rescue',{key:K})).rescue;ok(/^[A-Z0-9]{12}$/.test(s)&&(await V(K)).me.safe,'rescue');const m=await post('/move',{rescue:s.match(/.{4}/g).join(' ').toLowerCase()});ok(m.me.id===a.me.id&&m.friends.length===1,'moved with friends');ok((await V(K)).no==='key','old phone signed out');ok((await post('/move',{rescue:s})).no==='code','rescue works once');
 ok((await post('/forget',{key:m.key})).ok&&(await V(m.key)).no==='key'&&!(await V(c.key)).friends.length,'forgotten everywhere');
 // plenty of requests
 const t=await post('/start'),l=await Promise.all(Array.from({length:22},()=>post('/start')));let no=0;for(const p of l)if((await post('/add',{key:p.key,code:t.me.code})).no==='many')no++;ok(no===2&&(await V(t.key)).asks.length===20,'requests are capped')}
{// cheating
 const p=await game(N),{A,C}=p,mv=(L,o)=>{L.send({t:'move',game:1,ply:0,f:52,to:36,...o});return L.get('no').then(async r=>(await L.get('game'),r.why))};
 ok(await mv(C,{f:12,to:28})==='turn','out of turn');ok(await mv(A,{to:20})==='move','illegal');ok(await mv(A,{f:12,to:28})==='move','their piece');ok(await mv(A,{ply:4})==='old','wrong ply');ok(await mv(A,{game:7})==='old','wrong game');ok(await mv(A,{f:'__proto__'})==='move','odd square');ok(await mv(A,{q:30})==='move','block where there are none');ok(await mv(A,{t:'cheat'})==='odd','odd kind');
 const x=await line('f'.repeat(48),p.a.me.id);await nap(200);ok(x.closed===4003,'stranger');const y=await line();y.send({t:'move',game:1,ply:0,f:52,to:36});await nap(200);ok(y.closed===4003,'no hello');
 // dropped signal: the same move twice counts once
 A.send({t:'move',game:1,ply:0,f:52,to:36});await A.get('ok');await C.get('move');A.send({t:'move',game:1,ply:0,f:52,to:36});ok((await A.get('ok')).ply===1,'twice');ok(!C.q.some(m=>m.t==='move'),'heard once');
 // away and back
 const me=p.ga&&p.a.me.id<p.b.me.id?0:1;A.w.close();let h;do h=await C.get('here');while(h.here[me]);ok(h.here[1-me],'away');C.send({t:'move',game:1,ply:1,f:12,to:28});await C.get('ok');const A2=await line(p.a.key,p.b.me.id),g=await A2.get('game');ok(g.S.ply===2&&g.last.f===12&&g.P.ply===1,'caught up');
 const A3=await line(p.a.key,p.b.me.id);await A3.get('game');await nap(150);ok(A2.closed===4001,'second phone takes over');A3.send('x');await nap(150);ok(A3.closed===4000,'rubbish');
 await post('/remove',{key:p.a.key,id:p.b.me.id});await C.get('bye');await nap(150);ok(C.closed===4004,'removing a friend ends the game')}
console.log(bad?bad+' FAILED':'passed',n,'checks');process.exit(bad?1:0);
