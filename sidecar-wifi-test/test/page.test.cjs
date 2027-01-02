// Opens the test screen twice in a browser, joined by a pretend wire, and drags and honks. Pictures go to build/
const{chromium}=require('playwright'),path=require('path'),assert=require('assert/strict');
(async()=>{const b=await chromium.launch(),ps=[];
 const url='file://'+path.resolve('www/index.html');
 const wire=()=>{const h={},ev=(n,e)=>{for(const f of h[n]||[])f(e)};window.ev=ev;window.testWire={addListener:(n,f)=>(h[n]=h[n]||[]).push(f),
  host:async o=>{await pass('host',o);ev('ready',{port:47653,addresses:['192.168.1.20']})},browse:async()=>{setTimeout(()=>ev('found',{name:'iPhone 42'}),300)},join:async o=>pass('join',o),write:async o=>pass('write',o),kick:async o=>pass('kick',o),stop:async()=>pass('stop',{})}};
 for(let i=0;i<2;i++){const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(String(e)));
  await p.exposeFunction('pass',(w,o)=>{const q=ps[1-i],say=(n,e)=>q.evaluate(([n,e])=>ev(n,e),[n,e]).catch(()=>{});
   if(w==='join'){ps.up=true;say('open',{peer:1});return ps[i].evaluate(()=>ev('open',{peer:1}))}
   if(w==='write'&&ps.up)return say('line',{peer:1,text:o.text});
   if((w==='stop'||w==='kick')&&ps.up){ps.up=false;say('close',{peer:1})}});
  await p.addInitScript(wire);ps.push(p);await p.goto(url)}
 const[A,B]=ps;await A.screenshot({path:'build/1-menu.png'});await A.click('#host');await A.waitForTimeout(600);await A.screenshot({path:'build/2-waiting.png'});
 await B.click('#look');await B.waitForSelector('#games button');await B.screenshot({path:'build/3-found.png'});await B.click('#games button');await B.waitForFunction(()=>test.link.me===1);
 await B.mouse.move(195,420);await B.mouse.down();await B.mouse.move(100,250,{steps:10});await B.mouse.up();await A.click('#honk');await B.click('#honk');await B.click('#honk');await A.waitForTimeout(2000);
 const d=await A.evaluate(()=>test.dots()[1]);assert(Math.abs(d.x-100/390)<.01&&Math.abs(d.y-250/844)<.01,'dot moved');assert.equal(d.honk,2);assert.equal(d.lost,0);
 await A.screenshot({path:'build/4-joined.png'});console.log(await A.innerText('#top'));
 await A.click('#stop');await B.waitForSelector('#note:not([hidden])');assert.match(await B.innerText('#note'),/gone/);await B.screenshot({path:'build/5-gone.png'});
 await B.evaluate(()=>ev('blocked',{}));await B.screenshot({path:'build/6-blocked.png'});
 assert.deepEqual([...A.errs,...B.errs],[]);console.log('ok  test screen');await b.close()})().catch(e=>{console.error('FAILED',e);process.exit(1)});
