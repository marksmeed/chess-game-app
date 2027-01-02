/* The link between phones, as the game sees it. One phone hosts (me = 0); everybody else talks to it and it passes things on.
   link.me            your number, 0 is the host, null when not connected
   link.who           {number: name}
   link.send(m,lossy) to everybody else. Lossy messages (positions) may be skipped; the rest all arrive, in order
   link.on(fn)        fn(message, number of the sender)
   link.onwho(fn)     somebody came or went: fn('join'|'leave', number)
   link.onend(fn)     the connection is over: fn(why)
   wire = the native part (LanLink), or anything with the same calls. */
(function(root){
const V=1,MAX=4,QUIET=6000;
function makeLink(wire,now=()=>performance.now()){
 const L={me:null,who:{},ping:{}},hear=[],whos=[],ends=[];let peers={},my='',host=false,joining=false,clock=null;
 // peers: native number -> {n: player number, seen: when last heard from}
 const put=(peer,o,lossy)=>wire.write({peer,text:JSON.stringify(o),lossy:!!lossy}),call=(l,...a)=>{for(const f of l)f(...a)};
 const ready=()=>Object.entries(peers).filter(([,p])=>p.n!==null).map(([id,p])=>[+id,p]);
 function begin(){clearInterval(clock);clock=setInterval(()=>{const t=now();for(const id in peers){if(t-peers[id].seen>QUIET)wire.kick({peer:+id});else put(+id,{p:t},true)}},500)}
 function over(why){if(L.me===null&&!joining)return;L.me=null;L.who={};L.ping={};joining=host=false;peers={};clearInterval(clock);wire.stop();call(ends,why)}
 wire.addListener('open',({peer})=>{peers[peer]={n:null,seen:now()};begin();if(!host)put(peer,{h:{v:V,name:my}})});
 wire.addListener('close',({peer})=>{const p=peers[peer];if(!p)return;delete peers[peer];
  if(!host){over(L.me===null?'Could not join that game':'The other phone has gone');return}
  if(p.n===null)return;delete L.who[p.n];delete L.ping[p.n];for(const[id]of ready())put(id,{l:p.n});call(whos,'leave',p.n)});
 wire.addListener('failed',({why})=>{if(joining)over(why)});
 wire.addListener('line',({peer,text})=>{const p=peers[peer];if(!p)return;let o;try{o=JSON.parse(text)}catch(e){return}if(!o||typeof o!=='object')return;p.seen=now();
  if('p'in o){put(peer,{q:o.p},true);return}
  if('q'in o){if(host?p.n!==null:L.me!==null)L.ping[host?p.n:0]=now()-o.q;return}
  if(host){
   if(o.h){if(p.n!==null)return;if(o.h.v!==V){put(peer,{no:'That phone has a different version of the game'});return}
    let n=1;while(n in L.who)n++;if(n>=MAX){put(peer,{no:'That game is full'});return}
    const name=String(o.h.name||'Player '+(n+1)).slice(0,20);for(const[id]of ready())put(id,{j:[n,name]});p.n=n;L.who[n]=name;put(peer,{w:{me:n,who:L.who}});call(whos,'join',n);return}
   if('m'in o&&p.n!==null){for(const[id,q]of ready())if(q!==p)put(id,{m:o.m,f:p.n},o.x);call(hear,o.m,p.n)}
   return}
  if(o.no){over(String(o.no));return}
  if(o.w){joining=false;L.me=o.w.me;L.who=o.w.who;for(const n in L.who)if(+n!==L.me)call(whos,'join',+n);return}
  if(L.me===null)return;
  if(o.j){L.who[o.j[0]]=o.j[1];call(whos,'join',o.j[0])}
  else if('l'in o){delete L.who[o.l];call(whos,'leave',o.l)}
  else if('m'in o)call(hear,o.m,o.f)});
 return Object.assign(L,{
  async host(name){over('');peers={};my=name;host=true;L.me=0;L.who={0:name};try{await wire.host({name})}catch(e){over(e.message||String(e))}},
  async join(to,name){over('');peers={};my=name;host=false;joining=true;try{await wire.join(to)}catch(e){over(e.message||String(e))}},
  leave(){over('')},
  send(m,lossy){if(L.me===null)return;const o=host?{m,f:0}:{m};if(lossy)o.x=1;if(host){for(const[id]of ready())put(id,o,lossy)}else for(const id in peers)put(+id,o,lossy)},
  on:f=>hear.push(f),onwho:f=>whos.push(f),onend:f=>ends.push(f)})}
if(typeof module!=='undefined')module.exports={makeLink};else root.makeLink=makeLink;
})(this);
