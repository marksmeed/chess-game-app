const $=id=>document.getElementById(id),cap=window.Capacitor;
const wire=window.testWire||capacitorExports.registerPlugin('LanLink'),link=makeLink(wire),phone=cap&&cap.getPlatform()==='ios'?'iPhone':'Android';
const COL=['#ffb81f','#5fd4ff','#ff6fa5','#8dff5a'],myName=`${phone} ${Math.floor(10+Math.random()*90)}`;
let dots={},me={x:.5,y:.5},honks=0,flash=0,flashCol='',home=[],bad=0;
const show=p=>{$('menu').hidden=p!=='menu';$('play').hidden=p!=='play'},note=t=>{$('note').hidden=!t;$('note').textContent=t||''};
const fresh=()=>({x:.5,y:.5,sx:.5,sy:.5,at:0,gaps:[],honk:0,lost:0});

wire.addListener('ready',e=>{home=(e.addresses||[])});
wire.addListener('found',({name})=>{if([...$('games').children].some(b=>b.dataset.n===name))return;const b=document.createElement('button');b.dataset.n=name;b.textContent='Join '+name;b.onclick=()=>join({name});$('games').append(b)});
wire.addListener('lost',({name})=>{for(const b of[...$('games').children])if(b.dataset.n===name)b.remove()});
const BLOCK=phone==='iPhone'?'This phone isn\'t allowed on your local network. Turn it on in Settings, Apps, Sidecar Test, Local Network, then try again.':'This phone isn\'t allowed to use the Wi-Fi. Turn on Nearby devices for Sidecar Test in Settings, then try again.';
wire.addListener('blocked',()=>{link.leave();show('menu');note(BLOCK)});
wire.addListener('failed',({why})=>{if(link.me===null)note(why)});

function start(){dots={};me={x:.5,y:.5};honks=0;home=[];note('')}
$('host').onclick=()=>{start();clearGames();link.host(myName);show('play')};
function clearGames(){$('games').textContent='';$('wait').hidden=$('byhand').hidden=true}
$('look').onclick=async()=>{start();link.leave();clearGames();$('wait').hidden=$('byhand').hidden=false;try{await wire.browse()}catch(e){}};
$('go').onclick=()=>{const a=$('addr').value.trim().replace(/,/g,'.');if(!/^\d{1,3}(\.\d{1,3}){3}$/.test(a)){note('That number should look like 192.168.1.20');return}join({address:a})};
function join(to){start();link.join(to,myName);show('play')}
$('stop').onclick=()=>{link.leave();clearGames();show('menu');note('')};
link.onend(why=>{if(!why)return;clearGames();show('menu');if($('note').hidden)note(why)});
link.onwho((what,n)=>{if(what==='join')dots[n]=fresh();else delete dots[n]});

// Honks must all arrive, in order. Dots may skip
$('honk').onclick=()=>{honks++;link.send({honk:honks});flash=1;flashCol=COL[link.me]||COL[0]};
link.on((m,n)=>{const d=dots[n];if(!d||!m)return;
 if(m.honk){if(m.honk!==d.honk+1)d.lost+=Math.abs(m.honk-d.honk-1);d.honk=m.honk;flash=1;flashCol=COL[n];return}
 if(typeof m.x==='number'&&typeof m.y==='number'){const t=performance.now();if(d.at){d.gaps.push(t-d.at);if(d.gaps.length>60)d.gaps.shift()}d.at=t;d.x=m.x;d.y=m.y}});
setInterval(()=>{if(link.me!==null)link.send({x:+me.x.toFixed(4),y:+me.y.toFixed(4)},true)},50);

const cv=$('field'),c=cv.getContext('2d'),move=e=>{me.x=e.clientX/innerWidth;me.y=e.clientY/innerHeight};
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);move(e)};cv.onpointermove=e=>{if(e.buttons)move(e)};
function dot(x,y,col,name){const R=38;c.fillStyle=col;c.beginPath();c.arc(x*innerWidth,y*innerHeight,R,0,7);c.fill();c.fillStyle='#fff6e4';c.font='700 17px system-ui';c.textAlign='center';c.fillText(name,x*innerWidth,y*innerHeight+R+22)}
let said=0;
function frame(t){requestAnimationFrame(frame);if($('play').hidden)return;const r=devicePixelRatio||1,w=Math.round(innerWidth*r),h=Math.round(innerHeight*r);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 c.setTransform(r,0,0,r,0,0);c.fillStyle='#1d1430';c.fillRect(0,0,innerWidth,innerHeight);if(flash>0){c.globalAlpha=flash*.6;c.fillStyle=flashCol;c.fillRect(0,0,innerWidth,innerHeight);c.globalAlpha=1;flash-=.05}
 for(const n in dots){const d=dots[n];d.sx+=(d.x-d.sx)*.3;d.sy+=(d.y-d.sy)*.3;dot(d.sx,d.sy,COL[n],link.who[n]||'')}
 if(link.me!==null)dot(me.x,me.y,COL[link.me],'You');
 if(t-said>400){said=t;words()}}
function words(){const on=Object.keys(dots);
 if(link.me===null){$('verdict').textContent='Joining...';$('nums').textContent='';return}
 if(!on.length){$('verdict').textContent='Waiting for the other phone';$('nums').textContent=home.length?'If it can\'t see this one, type '+home.join(' or '):'';return}
 const d=dots[on[0]],g=d.gaps,worst=g.length?Math.max(...g):0,ping=Math.round(Math.max(0,...Object.values(link.ping))),lost=on.reduce((s,n)=>s+dots[n].lost,0);
 const avg=g.length?g.reduce((a,b)=>a+b)/g.length:0,good=worst<180&&ping<80,ok=worst<400&&ping<160;
 $('verdict').textContent=g.length<20?'Connected! Drag your dot':good?'Connected and smooth':ok?'Connected, a bit jumpy':'Connected, but jerky';
 $('nums').textContent=`There and back ${ping} ms, ${avg?Math.round(1000/avg):0} updates a second, longest gap ${Math.round(worst)} ms`+(lost?`, ${lost} honks lost`:'')}
requestAnimationFrame(frame);
window.test={link,dots:()=>dots,me:()=>me};
