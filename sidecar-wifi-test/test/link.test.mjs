// Plays the real link.js over the real Android half and, on a Mac, the real iPhone half.
// Needs build/java (javac) and, on a Mac, build/lanswift (swiftc). See package.json
import {spawn} from 'node:child_process';import {createInterface} from 'node:readline';import {createRequire} from 'node:module';import {existsSync} from 'node:fs';import assert from 'node:assert/strict';
const {makeLink}=createRequire(import.meta.url)('../www/link.js'),sleep=ms=>new Promise(r=>setTimeout(r,ms)),kids=[];
const until=async(f,what,ms=12000)=>{const t=Date.now();while(!f()){if(Date.now()-t>ms)throw Error('Timed out: '+what);await sleep(10)}};
function phone(kind){
 const k=kind==='android'?spawn('java',['-cp','build/java','Bridge'],{stdio:['pipe','pipe','ignore']}):spawn('build/lanswift',{stdio:['pipe','pipe','inherit']});kids.push(k);
 const hear={},say=(...a)=>k.stdin.write(a.join('\t')+'\n'),w={kind,found:new Set,port:0,k,
  addListener(n,f){(hear[n]??=[]).push(f)},host:async({name})=>say('host',name),browse:async()=>say('browse'),
  join:async o=>o.name?say('joinname',o.name):say('join',o.address,o.port),
  write:async o=>say('write',o.peer,o.lossy?1:0,o.text),kick:async o=>say('kick',o.peer),stop:async()=>say('stop'),raw:say};
 createInterface({input:k.stdout}).on('line',l=>{const a=l.split('\t'),n=a[0],e=n==='line'?{peer:+a[1],text:a.slice(2).join('\t')}:n==='open'||n==='close'?{peer:+a[1]}:n==='found'||n==='lost'?{name:a[1]}:{why:a[1]};
  if(n==='ready')w.port=+a[1];if(n==='found')w.found.add(a[1]);if(n==='lost')w.found.delete(a[1]);if(n==='blocked'||n==='failed')console.log('   ',kind,l);for(const f of hear[n]||[])f(e)});
 const link=makeLink(w),got=[];link.on((m,f)=>got.push([m,f]));let end=null;link.onend(y=>{if(y)end=y});return{w,link,got,get end(){return end}}}
async function race(hostKind,...guestKinds){
 const H=phone(hostKind),G=guestKinds.map(phone),all=[H,...G];H.link.host('Host');await until(()=>H.w.port,'host ready');
 for(const[i,g]of G.entries()){g.link.join({address:'127.0.0.1',port:H.w.port},'Guest '+(i+1));await until(()=>g.link.me===i+1,`guest ${i+1} joined`)}
 await until(()=>all.every(a=>Object.keys(a.link.who).length===all.length),'everybody sees everybody');
 // 200 one-off messages mixed with positions, from everybody at once
 for(let i=0;i<200;i++){for(const a of all){a.link.send({hit:i,say:'pøst \u{1F414} "tab\\t"'});a.link.send({x:i},true)}if(i%4===0)await sleep(4)}
 const hits=(a,n)=>a.got.filter(([m,f])=>f===n&&'hit'in m).map(([m])=>m.hit),want=[...Array(200).keys()];
 await until(()=>all.every((a,i)=>all.every((_,j)=>i===j||hits(a,j).length===200)),'every hit arrived');
 all.forEach((a,i)=>all.forEach((_,j)=>{if(i!==j)assert.deepEqual(hits(a,j),want,`order ${j} to ${i}`)}));
 await until(()=>Object.keys(H.link.ping).length===G.length,'pings');const ping=Math.max(...Object.values(H.link.ping));
 // Junk from a stranger is ignored, and nobody is dropped
 G[0].w.raw('write',1,0,'not json');G[0].w.raw('write',1,0,'null');G[0].w.raw('write',1,0,'{"m":1}');await sleep(200);assert.equal(Object.keys(H.link.who).length,all.length);
 // Somebody quits; then the host does
 if(G.length>1){G[1].w.k.kill();await until(()=>!(2 in H.link.who)&&!(2 in G[0].link.who),'leaving noticed')}
 H.w.k.kill('SIGKILL');await until(()=>G[0].end,'host gone noticed');assert.equal(G[0].link.me,null);
 console.log(`ok  ${hostKind} hosts, ${guestKinds.join(' and ')} join${guestKinds.length>1?'':'s'} (slowest there and back ${ping.toFixed(1)} ms)`)}
async function full(){const H=phone('android');H.link.host('Host');await until(()=>H.w.port,'ready');const G=[];for(let i=0;i<4;i++){const g=phone('android');G.push(g);g.link.join({address:'127.0.0.1',port:H.w.port},'G'+i);await until(()=>g.link.me!==null||g.end,'answer')}
 assert.deepEqual(G.map(g=>g.link.me),[1,2,3,null]);console.log('ok  a fifth phone is turned away')}
async function quiet(){const H=phone('android'),g=phone('android');H.link.host('Host');await until(()=>H.w.port,'ready');g.link.join({address:'127.0.0.1',port:H.w.port},'G');await until(()=>g.link.me===1,'joined');
 g.w.k.kill('SIGSTOP');await until(()=>!(1 in H.link.who),'a frozen phone is let go',9000);g.w.k.kill('SIGKILL');console.log('ok  a phone that goes quiet is let go')}
async function bonjour(){const H=phone('iphone'),g=phone('iphone'),name='Test '+process.pid;H.link.host(name);await until(()=>H.w.port,'ready');g.w.browse();await until(()=>g.w.found.has(name),'found by Bonjour',20000);g.link.join({name},'G');await until(()=>g.link.me===1,'joined by name');
 // The Android half with its name put up by the system, as Android does it
 const A=phone('android'),n2='Android '+process.pid;A.link.host(n2);await until(()=>A.w.port,'ready');kids.push(spawn('dns-sd',['-R',n2,'_sidecar-race._tcp','local',A.w.port],{stdio:'ignore'}));await until(()=>g.w.found.has(n2),'Android found',20000);
 const g2=phone('iphone');g2.w.browse();await until(()=>g2.w.found.has(n2),'found');g2.link.join({name:n2},'G2');await until(()=>g2.link.me===1,'iPhone joined Android by name');
 H.link.leave();await until(()=>g2.w.found.has(name)===false,'sign taken down',20000);console.log('ok  found and joined by name, and the name goes when the game stops')}
try{await race('android','android','android');await full();await quiet();
 if(existsSync('build/lanswift')){await race('iphone','android','android');await race('android','iphone','iphone');await race('iphone','iphone','android');await bonjour()}else console.log('--  iPhone half not built here: run this on a Mac for that');
}catch(e){console.error('FAILED',e);process.exitCode=1}finally{for(const k of kids)k.kill('SIGKILL')}
process.exit();
