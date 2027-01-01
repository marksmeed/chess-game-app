/* Drawing, animation and controls. Rules live in rules.js. */
{
const $=i=>document.getElementById(i),T=window.THREE;
if(!T){$('load').textContent='The 3D part did not load. Check your connection and reload.';throw Error('three missing')}
const WORLDS=[
 {tab:'Road gang',tip:'Stop on a swirly hole and POP, out you come from the other one! Enemy parked there? You land on its head.',
  tiles:[0xd0b2ff,0x5a2fa8],rim:0x2a1160,ground:0x6b2a96,neon:0xff35b5,sky:0xffe2f4,sun:0xffffff,hemi:.62,dir:.62,
  names:[{p:'Bubble car',n:'Wild pony',b:'Racer',r:'Fortress truck',q:'Hot rod',k:'Royal limo'},{p:'Bubble car',n:'Wild pony',b:'Racer',r:'Fortress truck',q:'Hot rod',k:'Royal limo'}],sides:['Orange','Blue'],
  hit:{p:['bump','BONK!'],n:['stomp','BOING!'],b:['spin','SKREEE!'],r:['stomp','CRUNCH!'],q:['launch','VROOM!'],k:['scare','HONK!']}},
 {tab:'Scrap orcs',tip:'Someone charging at you? Tap Block, then an empty square. Road closed! You only get two.',
  tiles:[0xc9c4ff,0x3d3aa6],rim:0x1c1660,ground:0x2d2f8a,neon:0xff35b5,sky:0xffeefa,sun:0xfff0cf,hemi:.6,dir:.65,
  names:[{p:'Goblin',n:'Boar rider',b:'Shaman',r:'Stone troll',q:'Axe chief',k:'Orc king'},{p:'Squire',n:'Horse knight',b:'Wizard',r:'Tower guard',q:'Blade queen',k:'Old king'}],sides:['Orcs','Knights'],
  hit:{p:['bump','THWACK!'],n:['bump','CHARGE!'],b:['zap','RIBBIT!'],r:['stomp','SPLAT!'],q:['spin','WHIRL!'],k:['launch','BELLY BUMP!']}},
 {tab:'Grave cult',tip:'Your lanterns only light the squares right next to you. See eyes in the dark? Could be anyone...',
  tiles:[0xc6f0d8,0x3f93a0],rim:0x12303f,ground:0x0b2438,neon:0x59ff9a,sky:0x9fd6ff,sun:0xcfeaff,hemi:.62,dir:.5,
  names:[{p:'Little ghost',n:'Bone horse',b:'Ghost witch',r:'Grumpy grave',q:'Vampire ghost',k:'Skull king'},{p:'Pumpkin kid',n:'Pumpkin horse',b:'Scarecrow',r:'Haunted crypt',q:'Pumpkin countess',k:'Pumpkin king'}],sides:['Ghosts','Pumpkins'],
  hit:{p:['scare','BOO!'],n:['stomp','CLATTER!'],b:['zap','CROAK!'],r:['gulp','GULP!'],q:['launch','WOOOO!'],k:['gulp','CHOMP!']}}];
WORLDS.push({tab:'Cars v orcs',tip:'Stop on a swirly hole and POP, out you come from the other one! Enemy parked there? You land on its head.',
  tiles:[0xc3b8ff,0x47309c],rim:0x1c1050,ground:0x33207f,neon:0xff35b5,sky:0xffe9f7,sun:0xffffff,hemi:.62,dir:.6,
  names:[{p:'Wind-up car',n:'Wild pony',b:'Lantern racer',r:'Fortress truck',q:'Spanner queen',k:'Moustache king'},{p:'Pan-head goblin',n:'Orc rider',b:'Orc bishop',r:'Barrel brute',q:'Orc queen',k:'Orc king'}],sides:['Cars','Orcs']});
const holes=()=>S?hole(S):W===0||W===3,ORDER=[3,0,1,2];
const KIND={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king',z:'zombie'};
const calm={get matches(){return set.anim===0}}; // animations switched off

/* ---------- Model kit: every figure is built from soft shapes ---------- */
const lin=h=>new T.Color(h).convertSRGBToLinear();
const ramp=new T.DataTexture(new Uint8Array([120,120,120,190,190,190,255,255,255]),3,1,T.RGBFormat);ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.needsUpdate=true;
const U={tm:{value:0},px:{value:1},neon:{value:lin(0xffffff)},streak:{value:.3}};
// Marker-pen look: scribbled shadow strokes, violet shade, neon edge light, redrawn a few times a second
const sketch=m=>{m.onBeforeCompile=h=>{Object.assign(h.uniforms,U);h.fragmentShader='uniform float tm,px,streak;uniform vec3 neon;float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}\n'+h.fragmentShader.replace('#include <encodings_fragment>',`
 vec2 q=gl_FragCoord.xy/px;float lum=clamp(dot(reflectedLight.directDiffuse,vec3(.33))/max(.02,dot(diffuseColor.rgb,vec3(.33)))*4.,0.,1.);
 float wob=nz(q*.06+tm*3.7)*5.;float st=abs(fract((q.x+q.y*.8+wob)/6.5)-.5)*2.;float gap=nz(vec2(q.x-q.y,q.x+q.y)*vec2(.03,.11)+tm);
 float sh=1.-smoothstep(.35,.75,lum);vec3 c=gl_FragColor.rgb;c*=mix(vec3(1.),vec3(VIO),sh);
 c=mix(c,c*vec3(.45,.3,.62),HATCH*sh*step(.62,st)*step(.3,gap));
 float cr=nz(vec2(q.x+q.y*.6,q.y-q.x*.6)*vec2(.035,.4));c*=1.+GRAIN*(cr-.5);
 float rm=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.2);rm=step(.34+.12*nz(q*.12+tm),rm)*step(.15,normal.x);c=mix(c,neon,rm*RIM);
 FLAT ARTgl_FragColor.rgb=c;\n#include <encodings_fragment>`.replace('ART',m.userData.art?'c=mix(diffuseColor.rgb*mix(vec3(1.),vec3(.62,.5,.9),sh*.8),neon,rm*.3);':'').replace('VIO',m.userData.art?'.8,.68,1.':'.74,.55,1.').replace('HATCH',m.userData.tile||m.userData.art?'0.':m.userData.flat?'.5':'.18').replace('GRAIN',m.userData.tile?'0.':m.userData.flat?'.14':'.05').replace('FLAT',m.userData.flat&&!m.userData.tile?'c=mix(c,neon,streak*step(.8,nz(vec2(q.x+q.y*.7,q.y-q.x*.7)*vec2(.014,.22)+3.)));':'').replace('RIM',m.userData.flat?'0.':m.userData.art?'.22':'.85'))};return m};
const flatToon=c=>{const m=new T.MeshToonMaterial({color:lin(c),gradientMap:ramp});m.userData.flat=1;m.customProgramCacheKey=()=>'flat';return sketch(m)};
const tileToon=c=>{const m=new T.MeshToonMaterial({color:lin(c),gradientMap:ramp});m.userData.flat=m.userData.tile=1;m.customProgramCacheKey=()=>'tile';return sketch(m)};
const toon=sketch(new T.MeshToonMaterial({vertexColors:true,gradientMap:ramp}));toon.customProgramCacheKey=()=>'rim';
const ink=new T.ShaderMaterial({side:T.BackSide,uniforms:U,vertexShader:'attribute vec3 o;uniform float tm;void main(){vec3 p=position;float w=sin(p.x*17.+tm*9.)*sin(p.y*19.+tm*5.)+sin(p.z*15.-tm*7.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+o*(.026+.011*w),1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.08,.03,.12,1.);}'});
const softBox=(w,h,d,r,tap=1)=>{const g=new T.BoxGeometry(2,2,2,5,5,5),p=g.attributes.position,n=g.attributes.normal,half=[w/2,h/2,d/2];r=Math.min(r,w/2,h/2,d/2);
 const v=[0,0,0],i3=[0,0,0];for(let i=0;i<p.count;i++){const a=[p.getX(i),p.getY(i),p.getZ(i)];
  for(let k=0;k<3;k++){const id=Math.round((a[k]+1)*2.5),H=half[k];v[k]=[-H,-H+r*.42,-H+r,H-r,H-r*.42,H][id];i3[k]=Math.max(-H+r,Math.min(H-r,v[k]))}
  const D=v.map((x,k)=>x-i3[k]),L=Math.hypot(...D)||1,o=i3.map((x,k)=>x+D[k]/L*r),f=1+(tap-1)*(o[1]/h+.5);
  p.setXYZ(i,o[0]*f,o[1],o[2]*f);n.setXYZ(i,D[0]/L,D[1]/L,D[2]/L)}return g};
class Kit{constructor(){this.l=[]}
 put(g,c,x=0,y=0,z=0,o={}){g=g.index?g.toNonIndexed():g;const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0)),new T.Vector3(...(o.s||[1,1,1])));
  g.applyMatrix4(m);const P=g.attributes.position,N=g.attributes.normal,map={};
  const key=i=>[0,1,2].map(k=>Math.round(P.array[i*3+k]*500)).join();
  for(let i=0;i<P.count;i++){const a=map[key(i)]||(map[key(i)]=[0,0,0]);for(let k=0;k<3;k++)a[k]+=N.array[i*3+k]}
  const O=[];for(let i=0;i<P.count;i++){const a=map[key(i)],L=Math.hypot(...a)||1;O.push(a[0]/L,a[1]/L,a[2]/L)}
  this.l.push({P:P.array,N:N.array,O,c:lin(c)});return this}
 box(w,h,d,r,c,x,y,z,o={}){return this.put(softBox(w,h,d,r,o.tap),c,x,y,z,o)}
 ball(r,c,x,y,z,o){return this.put(new T.SphereGeometry(r,14,10),c,x,y,z,o)}
 cyl(a,b,h,c,x,y,z,o){return this.put(new T.CylinderGeometry(a,b,h,14),c,x,y,z,o)}
 ring(r,t,c,x,y,z,o){return this.put(new T.TorusGeometry(r,t,8,18),c,x,y,z,o)}
 mesh(line=true,wonk=.02){const P=[],N=[],O=[],C=[],ends=[];for(const q of this.l){for(const v of q.P)P.push(v);for(const v of q.N)N.push(v);for(const v of q.O)O.push(v);for(let i=0;i<q.P.length/3;i++)C.push(q.c.r,q.c.g,q.c.b);ends.push(P.length/9)}
  for(let i=0;i<P.length&&wonk;i+=3){const x=P[i],y=P[i+1],z=P[i+2];P[i]+=wonk*(Math.sin(y*9+z*5)+.5*Math.sin(z*13+1))+.07*wonk*20*y*.5;P[i+1]+=wonk*Math.sin(x*11+z*7+.7);P[i+2]+=wonk*Math.sin(y*8+x*6+2)}
  const g=new T.BufferGeometry(),f=(n,a)=>g.setAttribute(n,new T.Float32BufferAttribute(a,3));f('position',P);f('normal',N);f('color',C);f('o',O);g.userData.ends=ends;
  const m=new T.Mesh(g,toon);m.castShadow=m.receiveShadow=true;const G=new T.Group;G.add(m);if(line)G.add(new T.Mesh(g,ink));return G}}
const GOLD=0xffc92e,DARK=0x2b2730,WHITE=0xffffff;
const crown=(k,y,r=.15,z=0)=>{k.cyl(r,r*.9,.09,GOLD,0,y,z);for(let i=0;i<5;i++){const a=i/5*6.283+.31;k.cyl(0,.05,.13,GOLD,Math.sin(a)*r*.85,y+.1,z+Math.cos(a)*r*.85).ball(.028,0xe8352e,Math.sin(a)*r*.85,y+.18,z+Math.cos(a)*r*.85)}};
const eyes=(k,y,z,gap=.1,r=.07,c=WHITE)=>{for(const x of[-gap,gap])k.ball(r,c,x,y,z).ball(r*.5,DARK,x*.9,y,z+r*.68)};

function car(t,s){const A=s?0x16b4e8:0xff7414,B=s?0x0d6fa8:0xc4400c,k=new Kit,G=0x9fe3f5;
 const wheels=(r,w,x,z1,z2)=>{for(const X of[-x,x])for(const Z of[z1,z2]){k.cyl(r,r,w,DARK,X,r,Z,{rz:1.5708});k.cyl(r*.5,r*.5,w+.03,0xf4e9d2,X,r,Z,{rz:1.5708})}};
 const lamps=(y,z,g,r=.075)=>eyes(k,y,z,g,r,0xfff3b0);
 if(t==='p'){wheels(.11,.09,.23,-.18,.18);k.box(.48,.2,.66,.09,A,0,.22,0).ball(.23,G,0,.32,-.03,{s:[.92,.95,1.05]}).box(.32,.05,.36,.02,A,0,.52,-.04).box(.42,.05,.06,.02,WHITE,0,.16,.33);lamps(.27,.32,.14)}
 if(t==='n'){wheels(.17,.15,.3,-.24,.26);k.box(.34,.14,.72,.06,A,0,.32,0).box(.3,.1,.26,.04,B,0,.42,.24);k.box(.22,.5,.26,.09,A,0,.62,.02,{rx:.35}).box(.22,.22,.42,.09,A,0,.92,.24,{rx:.35}).box(.2,.07,.05,.02,WHITE,0,.83,.42,{rx:.35});eyes(k,.99,.22,.11,.06);for(const x of[-.08,.08])k.cyl(0,.055,.18,A,x,1.1,.04);
  for(let q=0;q<5;q++)k.cyl(0,.09,.26,0xff35b5,0,1.08-q*.13,-.1-q*.045,{rx:-1.1-q*.12});for(const x of[-.16,.16])k.cyl(.04,.045,.34,0x9aa3ad,x,.5,-.4,{rx:-.7});lamps(.42,.38,.1)}
 if(t==='b'){wheels(.13,.13,.27,-.28,.29);k.box(.26,.16,.94,.07,A,0,.2,0).box(.12,.03,.96,.01,WHITE,0,.29,0).box(.56,.04,.16,.02,B,0,.13,.44).box(.58,.05,.17,.02,B,0,.5,-.41).box(.04,.26,.1,.01,DARK,-.16,.36,-.41).box(.04,.26,.1,.01,DARK,.16,.36,-.41).ball(.13,GOLD,0,.36,-.06).box(.19,.07,.05,.02,DARK,0,.38,.05).cyl(.02,.13,.3,WHITE,0,.58,-.08).cyl(.135,.135,.05,0xff35b5,0,.46,-.08).ball(.04,0xff35b5,0,.74,-.08);lamps(.25,.45,.09,.06)}
 if(t==='r'){wheels(.2,.17,.32,-.26,.28);k.box(.5,.16,.84,.05,B,0,.33,0).box(.54,.36,.32,.08,A,0,.6,.24).box(.44,.17,.05,.03,G,0,.66,.4).box(.62,.38,.5,.05,GOLD,0,.68,-.2,{tap:1.1}).box(.52,.1,.08,.03,0xdadada,0,.3,.45);lamps(.47,.42,.17,.08);for(const x of[-.25,0,.25])for(const z of[-.38,-.02])k.box(.16,.16,.12,.03,GOLD,x,.93,z)}
 if(t==='q'){wheels(.17,.15,.29,-.29,.31);k.box(.44,.18,.94,.08,A,0,.28,0).box(.38,.22,.32,.08,G,0,.46,-.1,{tap:.8}).box(.3,.05,.24,.02,A,0,.58,-.1).box(.22,.15,.22,.03,0xd5dbe2,0,.43,.2).box(.66,.05,.18,.02,GOLD,0,.68,-.42).box(.05,.32,.1,.01,DARK,-.17,.52,-.4).box(.05,.32,.1,.01,DARK,.17,.52,-.4);
  for(const x of[-.27,.27])k.cyl(.04,.05,.42,0xd5dbe2,x,.3,.02,{rx:1.57}).cyl(0,.1,.26,GOLD,x*.93,.36,.26,{rx:-1.57,s:[.3,1,1]});crown(k,.65,.11,-.1);lamps(.32,.46,.15,.08)}
 if(t==='k'){wheels(.15,.12,.27,-.3,.33);k.box(.5,.24,1,.09,A,0,.29,0).box(.44,.32,.6,.09,A,0,.56,-.12,{tap:.92}).box(.47,.16,.42,.03,G,0,.58,-.13).box(.32,.16,.62,.03,G,0,.58,-.12).box(.2,.24,.08,.03,GOLD,0,.32,.49).box(.54,.07,.08,.03,GOLD,0,.17,.5);crown(k,.77,.18,-.12);lamps(.4,.48,.19,.085)}
 return{body:k.mesh(),h:t==='n'?1.1:.8}}

function mount(k,c,mane,o={}){for(const x of[-.12,.12])for(const z of[-.2,.2])k.cyl(.055,.07,.24,o.leg||mane,x,.12,z);
 k.box(.36,.3,.64,.14,c,0,.36,0);
 if(o.boar){k.ball(.2,c,0,.42,.36).cyl(.1,.11,.12,0xd98b7c,0,.38,.54,{rx:1.57});for(const x of[-.12,.12])k.cyl(0,.035,.16,WHITE,x,.42,.52,{rx:.4}).cyl(0,.07,.14,c,x,.6,.32);eyes(k,.5,.49,.09,.045)}
 else{k.box(.18,.42,.2,.08,c,0,.62,.3,{rx:.35});if(o.pump)pump(k,.24,0,.86,.44);else{k.box(.2,.2,.38,.09,o.face||c,0,.84,.48,{rx:.3});for(const x of[-.07,.07])k.cyl(0,.05,.14,c,x,1,.36);eyes(k,.9,.5,.1,.05)}k.box(.07,.44,.12,.03,mane,0,.72,.17,{rx:.35})}}
const pump=(k,r,x,y,z)=>{for(let i=0;i<6;i++){const a=i/6*6.283;k.ball(r*.62,i%2?0xff8420:0xf0700f,x+Math.sin(a)*r*.48,y,z+Math.cos(a)*r*.48,{s:[1,1.25,1]})}k.cyl(.03,.045,.12,0x4c7a2a,x,y+r*.85,z,{rz:.3});
 for(const e of[-1,1])k.cyl(0,r*.26,r*.34,0xfff06a,x+e*r*.42,y+r*.18,z+r*.98,{s:[1,1,.4]});k.box(r*.95,r*.2,.05,.02,0xfff06a,x,y-r*.35,z+r*1.03)};

function figure(o){ // chunky little person: used by orcs and knights
 const k=new Kit,a=new Kit,w=o.w||.36,h=o.h||.34,y=.12+h/2,hy=.12+h+(o.hr||.2)*.8,hr=o.hr||.2;
 for(const x of[-w*.27,w*.27])k.box(.15,.18,.2,.06,o.boot||0x4a2f1c,x,.09,.02);
 k.box(w,h,w*.8,.12,o.cloth,0,y,0,{tap:o.tap||.9}).box(w*1.03,.07,w*.84,.03,o.belt||0x4a2f1c,0,y-h*.18,0).box(.09,.09,.04,.02,GOLD,0,y-h*.18,w*.42);
 k.ball(hr,o.skin,0,hy,0,{s:[1.08,.95,1]});k.ball(.075,o.skin,w*.62,y+.02,.05);
 if(o.orc){k.ball(hr*.72,o.skin,0,hy-hr*.42,hr*.35,{s:[1.15,.7,1]});for(const e of[-1,1])k.cyl(0,.03,.11,WHITE,e*hr*.45,hy-hr*.28,hr*.98).cyl(0,hr*.38,hr*1.1,o.skin,e*hr*1.3,hy+hr*.1,0,{rz:-e*1.35,s:[1,1,.5]});eyes(k,hy+hr*.22,hr*.86,hr*.42,hr*.28,0xfff0a0);k.box(hr*1.1,.045,.06,.02,DARK,0,hy+hr*.55,hr*.86)}
 else if(o.helm){k.ball(hr*1.12,o.helm,0,hy+.02,-.01).box(hr*1.5,hr*.3,.1,.02,DARK,0,hy+.02,hr*.98);for(const e of[-1,1])k.ball(.026,WHITE,e*hr*.38,hy+.02,hr*1.24)}
 else{eyes(k,hy+hr*.12,hr*.84,hr*.4,hr*.24);k.ball(.045,0xe59a78,0,hy-hr*.12,hr)}
 if(o.more)o.more(k,hy,hr,w,y);
 a.ball(.08,o.skin,0,0,.06);if(o.arm)o.arm(a);const am=a.mesh();am.position.set(-w*.66,y+.04,0);
 return{body:k.mesh(),arm:am,h:hy+hr}}
const club=c=>a=>a.cyl(.075,.03,.42,c,0,.2,.1).ball(.08,c,0,.42,.1);
const sword=l=>a=>a.box(.07,l,.03,.01,0xdfe8ef,0,l/2+.1,.08).box(.2,.045,.06,.02,GOLD,0,.09,.08);
const axe=a=>{a.cyl(.028,.028,.75,0x6b4526,0,.2,.1);for(const e of[-1,1])a.cyl(.17,.17,.045,0xcfd8de,e*.09,.5,.1,{rx:1.57,s:[.8,1,1]})};
const staff=c=>a=>a.cyl(.025,.03,.8,0x6b4526,0,.12,.1).ball(.09,c,0,.56,.1);

function troop(t,s){const orc=!s,skin=orc?0x9ad02a:0xf5c39b,cl=orc?0xc01f86:0xff7a2a,steel=0xb9c6d2;
 if(t==='p')return orc?figure({orc,skin:0xb8e83a,cloth:cl,w:.3,h:.24,hr:.19,arm:club(0x7a5230)}):figure({skin,helm:steel,cloth:cl,w:.31,h:.27,hr:.18,arm:sword(.32),more:(k,y,r,w)=>k.cyl(.15,.15,.05,GOLD,w*.7,.27,.16,{rx:1.57}).cyl(.11,.11,.07,cl,w*.7,.27,.16,{rx:1.57})});
 if(t==='n'){const k=new Kit;mount(k,orc?0x8a5a3c:0xf3efe6,orc?0x4a2f1c:0xff7a2a,{boar:orc});k.box(.4,.1,.3,.04,cl,0,.5,-.06).box(.26,.26,.2,.09,orc?cl:steel,0,.66,-.1).ball(.16,skin,0,.9,-.08);
  if(orc){eyes(k,.95,.05,.07,.045,0xfff0a0);for(const e of[-1,1])k.cyl(0,.05,.18,skin,e*.2,.92,-.08,{rz:-e*1.35}).cyl(0,.025,.08,WHITE,e*.06,.86,.07)}else k.ball(.18,steel,0,.92,-.09).box(.22,.05,.08,.02,DARK,0,.92,.06).box(.05,.2,.2,.03,0xe8342c,0,1.12,-.14);
  const a=new Kit;a.cyl(.02,.03,.95,0x6b4526,0,.05,.3,{rx:1.25}).cyl(0,.055,.18,steel,0,.23,.8,{rx:1.25});const am=a.mesh();am.position.set(-.22,.66,0);return{body:k.mesh(),arm:am,h:1.15}}
 if(t==='b')return figure(orc?{orc,skin,cloth:0x6d3f7d,w:.34,h:.36,hr:.19,arm:staff(0x59f0c2),more:(k,y,r)=>{k.box(.34,.14,.3,.06,0xf1e6c8,0,y+r*.95,0);for(const e of[-1,1])k.cyl(0,.05,.3,0xf1e6c8,e*.2,y+r*1.5,0,{rz:-e*.5});k.cyl(0,.04,.2,0xe8342c,0,y+r*1.7,-.02)}}
  :{skin,cloth:0xff7a2a,w:.34,h:.38,hr:.18,tap:.7,arm:staff(0xffe03a),more:(k,y,r)=>k.cyl(.3,.3,.04,0xc24a10,0,y+r*.6,0).cyl(.02,.19,.46,0xc24a10,0,y+r*.6+.24,-.02,{rx:-.12}).ball(.05,GOLD,0,y+r*.6+.48,-.05).cyl(.16,0,.34,WHITE,0,y-r*1.1,r*.72,{s:[1,1,.5]})});
 if(t==='r')return figure(orc?{orc,skin:0x92a0a0,cloth:0x6f7d7f,w:.56,h:.44,hr:.23,boot:0x6f7d7f,arm:a=>club(0x5c3d22)(a),more:(k,y,r)=>{k.box(.44,.12,.4,.03,0x6f7d7f,0,y+r*.95,0);for(const x of[-.16,.16])for(const z of[-.14,.14])k.box(.12,.12,.12,.02,0x6f7d7f,x,y+r*1.45,z);k.ball(.1,0x6fae3c,.24,.5,.12)}}
  :{skin,helm:steel,cloth:steel,w:.54,h:.44,hr:.21,boot:0x5d6a76,arm:club(0x5d6a76),more:(k,y,r)=>{k.box(.44,.12,.42,.03,cl,0,y+r*1.05,0);for(const x of[-.16,.16])for(const z of[-.15,.15])k.box(.12,.12,.12,.02,cl,x,y+r*1.6,z);k.box(.34,.5,.08,.05,cl,.2,.36,.3).box(.08,.34,.1,.02,GOLD,.2,.36,.31)}});
 if(t==='q')return figure(orc?{orc,skin,cloth:0xe01f8f,w:.42,h:.44,hr:.22,arm:axe,more:(k,y,r)=>{k.ball(r*1.05,0x4d4a55,0,y+r*.35,-.04,{s:[1.05,.8,1]});for(const e of[-1,1])k.cyl(0,.075,.4,0xf1e6c8,e*r*1.35,y+r*1.2,0,{rz:-e*.55});k.box(.12,.4,.12,.05,0xe8342c,0,y-.02,-r*1.15)}}
  :{skin,cloth:0xe9eef3,w:.38,h:.46,hr:.2,tap:.7,arm:sword(.56),more:(k,y,r)=>{k.ball(r*1.12,0xf0a92c,0,y+.03,-.05).box(.34,.44,.12,.06,0xf0a92c,0,y-.2,-r).box(.4,.5,.05,.03,0xff7a2a,0,.36,-.21);crown(k,y+r*1.1,.13)}});
 return figure(orc?{orc,skin,cloth:0xc01f86,w:.56,h:.46,hr:.25,tap:.95,arm:club(0x7a5230),more:(k,y,r)=>{k.ball(.25,skin,0,.34,.14).box(.66,.16,.5,.08,0xf1e6c8,0,.57,-.02).box(.54,.5,.08,.04,0xe01f8f,0,.34,-.27);crown(k,y+r*1,.2)}}
  :{skin,cloth:0xff7a2a,w:.5,h:.48,hr:.22,arm:sword(.4),more:(k,y,r)=>{k.box(.6,.14,.46,.07,WHITE,0,.6,-.02).box(.52,.52,.08,.04,0xb3261e,0,.36,-.25).box(.32,.32,.16,.08,0xf4f4f4,0,y-r*.95,r*.62);crown(k,y+r*1,.18)}})}

function ghost(k,r,h,c){k.put(new T.LatheGeometry([[.001,h],[r*.5,h*.95],[r*.85,h*.8],[r,h*.58],[r*.98,h*.3],[r*1.15,.07],[r*.9,.03],[.001,.09]].map(a=>new T.Vector2(...a)).reverse(),16),c);for(let i=0;i<8;i++)k.ball(r*.3,c,Math.sin(i*.785)*r*.88,.07,Math.cos(i*.785)*r*.88)}
const boo=(k,y,z,g=.09,r=.055)=>{for(const x of[-g,g])k.ball(r,DARK,x,y,z,{s:[1,1.4,.6]});k.ball(r*.9,DARK,0,y-r*2.6,z+.01,{s:[1,1.2,.6]})};
const lantern=a=>a.cyl(.012,.012,.2,DARK,0,.02,.12).box(.13,.16,.13,.03,0xffe56a,0,-.13,.12).cyl(.03,.09,.05,DARK,0,-.03,.12).cyl(.09,.09,.03,DARK,0,-.22,.12);
function spook(t,s){const k=new Kit,g=!s,P=0xc9f7dc,a=new Kit;let h=1,ax=-.28,ay=.44;
 const body=(w,H,c)=>{for(const x of[-.08,.08])k.box(.12,.14,.17,.05,DARK,x,.07,.02);k.box(w,H,w*.8,.1,c,0,.12+H/2,0,{tap:.75})};
 if(t==='p'){if(g){ghost(k,.22,.62,P);boo(k,.42,.2)}else{body(.26,.22,0x5a3a63);pump(k,.23,0,.5,0)}h=.75}
 if(t==='n'){mount(k,g?0xe9f5e4:0x5a3a63,g?0x7fd8b4:0xff8420,g?{face:WHITE}:{pump:1});if(g)for(const z of[-.16,0,.16])k.box(.39,.05,.05,.02,0x6f9a8c,0,.4,z);h=1.05;ax=-.24;ay=.5}
 const hat=(y,c,b)=>k.cyl(.31,.31,.04,c,0,y,0).cyl(.13,.2,.18,c,0,y+.1,0).cyl(.02,.13,.28,c,.03,y+.31,-.03,{rz:-.25}).cyl(.205,.21,.06,b,0,y+.05,0);
 if(t==='b'){if(g){ghost(k,.24,.8,P);boo(k,.54,.22);hat(.72,0x2f7d6b,GOLD)}else{body(.32,.36,0x9a6a2c);k.ball(.19,0xe9c98a,0,.62,0);boo(k,.65,.17,.08,.04);k.cyl(.04,.04,.7,0x6b4526,0,.4,-.05,{rz:1.57});for(const e of[-1,1])k.cyl(.09,.02,.16,0xf0c040,e*.4,.4,-.05,{rz:e*1.57});hat(.75,0xc24a10,0x5a3a63)}h=1.25}
 if(t==='r'){const c=g?0xa9c9bd:0xc2561c;if(g){k.box(.54,.72,.28,.1,c,0,.5,0).cyl(.27,.27,.28,c,0,.8,0,{rx:1.57}).box(.72,.16,.46,.05,0x7ba091,0,.1,0).box(.06,.24,.04,.01,0x7ba091,0,.94,.14).box(.18,.06,.04,.01,0x7ba091,0,.97,.14);eyes(k,.68,.14,.12,.08);for(const e of[-1,1])k.box(.17,.045,.06,.02,DARK,e*.12,.79,.17,{rz:e*-.35});k.box(.24,.05,.05,.02,DARK,0,.48,.14)}
  else{k.box(.6,.7,.5,.05,c,0,.4,0).box(.72,.1,.6,.03,0x5a3a63,0,.78,0);for(const x of[-.24,.24])for(const z of[-.18,.18])k.box(.15,.15,.15,.02,0x5a3a63,x,.9,z);for(const e of[-1,1])k.box(.13,.17,.05,.03,0xfff06a,e*.14,.55,.25);k.box(.3,.16,.05,.03,0xfff06a,0,.26,.25)}h=1.05;ax=-.4}
 if(t==='q'){if(g){ghost(k,.27,.98,P);boo(k,.7,.24,.1,.055);for(const e of[-1,1])k.cyl(0,.03,.09,WHITE,e*.045,.5,.27,{rx:3.14}).box(.24,.36,.05,.03,0xb3203a,e*.2,.72,-.14,{ry:e*.5,rz:-e*.3});k.box(.5,.55,.08,.04,0xb3203a,0,.36,-.22);crown(k,.98,.13)}
  else{body(.4,.48,0x7c1f3c);k.box(.54,.56,.07,.03,0x3a2147,0,.4,-.2);for(const e of[-1,1])k.box(.22,.32,.05,.03,0x3a2147,e*.2,.74,-.14,{ry:e*.5,rz:-e*.3});pump(k,.25,0,.8,.02);crown(k,1.06,.12)}h=1.3}
 if(t==='k'){if(g){body(.44,.34,0x2f7d6b);k.box(.58,.12,.42,.06,WHITE,0,.46,-.02).ball(.3,0xf6f3e2,0,.78,0,{s:[1.05,.95,1]}).box(.32,.18,.28,.06,0xf6f3e2,0,.55,.1);for(const e of[-1,1])k.ball(.09,DARK,e*.13,.78,.25).ball(.035,0x59f0c2,e*.13,.79,.33);k.cyl(0,.04,.08,DARK,0,.67,.29);for(const x of[-.09,-.03,.03,.09])k.box(.045,.08,.04,.01,WHITE,x,.52,.24);crown(k,1.08,.2)}
  else{body(.5,.3,0x3a2147);k.box(.62,.12,.44,.06,0xf6e7c8,0,.42,-.02);pump(k,.37,0,.76,0);crown(k,1.14,.2)}h=1.4}
 lantern(a);const am=a.mesh();am.position.set(ax,ay,.02);return{body:k.mesh(),arm:g?am:null,h}}
function frog(){const k=new Kit;k.ball(.17,0x5cc04a,0,.14,0,{s:[1.1,.8,1.15]});for(const e of[-1,1])k.ball(.075,0x5cc04a,e*.09,.28,.08).ball(.05,WHITE,e*.09,.3,.12).ball(.026,DARK,e*.09,.3,.16).ball(.08,0x48a338,e*.17,.07,-.06,{s:[1,.7,1.4]});k.box(.18,.02,.03,.01,DARK,0,.14,.19);return k.mesh()}
// Detailed figures for Cars v orcs. art/figures.json holds each shape, art/<gang>-<piece>.webp its painted front and back
const art={},FILE={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king',z:'zombie'};
const raw=(b,A)=>new A(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer);
const PARTS={ // file, size, wheels as [side, front/back, radius]
 p0:['car-pawn',.60,[[.4,.27,.2],[.4,-.27,.2]]],r0:['car-rook',.60,[[.48,.38,.19],[.48,0,.19],[.48,-.38,.19]]],n0:['car-knight',.62,[[.43,-.38,.37],[.4,.56,.21]]],b0:['car-bishop',.58,[[.41,.32,.21],[.41,-.32,.21]]],q0:['car-queen',.52,[[.45,.42,.2],[.45,-.46,.21]]],k0:['car-king',.56,[[.5,.33,.235],[.5,-.33,.235]]],
 p1:['orc-pawn',.40],r1:['orc-rook',.48],n1:['orc-knight',.50],b1:['orc-bishop',.50],q1:['orc-queen',.53],k1:['orc-king',.56]};
const loadArt=async()=>{const got={};await Promise.all(Object.keys(PARTS).map(async key=>{const n=PARTS[key][0];try{const[j,res]=await Promise.all([fetch(`art/rig-${n}.json`).then(r=>r.json()),fetch(`art/rig-${n}.webp`)]);if(!res.ok)throw 0;const im=new Image;im.src=URL.createObjectURL(await res.blob());await im.decode();const x=new T.Texture(im);x.encoding=T.sRGBEncoding;x.anisotropy=4;x.flipY=false;x.needsUpdate=true;got[key]=[j,x]}catch(e){}}));
 const W0=got.n0&&parts(...got.n0);for(const key in got)if(key[1]==='1'||W0)art[key]=rig(key,key==='n0'?W0:parts(...got[key]),W0)};
/* Full models: separate parts, each hung on its own joint, so arms, heads and wheels can move. */
function parts(j,map){const m=new T.MeshToonMaterial({map,gradientMap:ramp});m.userData.art=1;m.customProgramCacheKey=()=>'art';sketch(m);const P={};
 for(const n in j){const p=j[n],g=new T.BufferGeometry(),v=raw(p.v,Int16Array),V=new Float32Array(v.length),c=n==='wheel'?[0,0,0]:p.piv;for(let i=0;i<v.length;i++)V[i]=v[i]/12000-c[i%3];
  g.setAttribute('position',new T.BufferAttribute(V,3));g.setAttribute('uv',new T.BufferAttribute(raw(p.u,Uint16Array),2,true));g.setAttribute('normal',new T.BufferAttribute(raw(p.n,Int8Array),3,true));g.setIndex(new T.BufferAttribute(raw(p.f,Uint16Array),1));P[n]={g,c,m}}return P}
function rig(key,P,W0){const[,k,wheels]=PARTS[key],G=new T.Group;
 const put=(q,par,name,x)=>{const M=new T.Mesh(q.g,q.m);M.castShadow=M.receiveShadow=true;const J=new T.Group;J.name=name;J.position.set(...(x||q.c));J.add(M);par.add(J);return J};
 if(wheels){const C=put(P.body,G,'chassis');for(const n of['head','key'])if(P[n])put(P[n],C,n).position.sub(C.position);
  for(const[x,z,r]of wheels)for(const s of[-1,1]){const back=z<0,w=put(W0.wheel,back?G:C,'wheel',[s*x,r,z]);if(!back)w.position.sub(C.position);w.scale.set(r>.3?1:.62,r/.37,r/.37);w.userData.r=r*k}}
 else for(const n in P)put(P[n],G,n);
 G.scale.setScalar(k);const B=new T.Group;G.position.y=wheels?0:.31*k;G.name='yaw';B.add(G);const b=new T.Box3().setFromObject(B);return{body:B,arm:new T.Group,h:b.max.y,rig:wheels?'car':'orc'}}
const statue=(t,s)=>art[t+s]||(s?troop(t,0):car(t,0));
function duck(){const k=new Kit;k.ball(.17,0xffd21f,0,.15,-.02,{s:[1,.85,1.2]}).ball(.12,0xffd21f,0,.35,.08).box(.12,.04,.1,.02,0xff7a1a,0,.33,.2).cyl(0,.07,.12,0xffd21f,0,.24,-.2,{rx:-.7});for(const e of[-1,1])k.ball(.028,DARK,e*.05,.39,.17);return k.mesh()}
function shroom(){const k=new Kit;k.cyl(.09,.11,.2,0xfff0dc,0,.1,0).ball(.2,0xff35b5,0,.24,0,{s:[1,.65,1]});for(let i=0;i<5;i++)k.ball(.04,WHITE,Math.sin(i*1.26)*.14,.31,Math.cos(i*1.26)*.14);for(const e of[-1,1])k.ball(.022,DARK,e*.04,.13,.1);return k.mesh()}
const build=[car,troop,spook,statue];

/* ---------- Scene ---------- */
const cv=$('c');let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:true})}catch(e){$('load').textContent='This browser can\u2019t show 3D graphics, so the mock can\u2019t run here.';throw e}
R.outputEncoding=T.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene,cam=new T.PerspectiveCamera(30,1,.1,80),hemi=new T.HemisphereLight(0xffffff,0x8a7a6a,.6),sun=new T.DirectionalLight(0xffffff,.7);
sun.position.set(-5,9,4);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-7,right:7,top:8,bottom:-8,near:1,far:25});sun.shadow.bias=-.002;sun.shadow.normalBias=.02;scene.add(hemi,sun);
const at=q=>new T.Vector3(q%BW-(BW-1)/2,0,(q/BW|0)-(BH-1)/2);
let W=0,S,objs=new Map,hist=[],sel=-1,opts=[],busy=true,over=false,blocking=false,sound=true,symbols=true,epoch=0,cursor=-1,world,tiles=[],marks=[],blkMesh=[null,null],lit=null;
const dyn=new T.Group;scene.add(dyn);

const rnd=(a,b)=>a+Math.random()*(b-a);
/* ---------- Boards: any look goes with any gang and any game ---------- */
const LOOKS={
 scrap:{n:'Scrapyard',d:'Tyres, barrels and junk',tiles:WORLDS[3].tiles,rim:WORLDS[3].rim,ground:WORLDS[3].ground,neon:WORLDS[3].neon,sky:WORLDS[3].sky,sun:WORLDS[3].sun,hemi:WORLDS[3].hemi,dir:WORLDS[3].dir,dk:[0x241a63,0x1a1250],streak:.13},
 camp:{n:'Orc camp',d:'Tents and twisty trees',tiles:WORLDS[1].tiles,rim:WORLDS[1].rim,ground:WORLDS[1].ground,neon:WORLDS[1].neon,sky:WORLDS[1].sky,sun:WORLDS[1].sun,hemi:WORLDS[1].hemi,dir:WORLDS[1].dir,dk:[0x22246a,0x181a50],streak:.13},
 grave:{n:'Graveyard',d:'Spooky, with a creaky fence',tiles:WORLDS[2].tiles,rim:WORLDS[2].rim,ground:WORLDS[2].ground,neon:WORLDS[2].neon,sky:WORLDS[2].sky,sun:WORLDS[2].sun,hemi:WORLDS[2].hemi,dir:WORLDS[2].dir,dk:[0x133a50,0x0d2a3f],streak:.07},
 neon:{n:'Neon city',d:'Towers, signs and hover cars',tiles:[0xb4ecff,0x33357f],rim:0x0d0b2b,ground:0x17123f,neon:0x19e3ff,sky:0xe2e6ff,sun:0xffe9ff,hemi:.62,dir:.6,dk:[0x1c1d52,0x121238],streak:.06},
 desert:{n:'Desert',d:'Hot sand, cactus and old bones',tiles:[0xffeac2,0xa86a78],rim:0x6b3524,ground:0xe2a45c,neon:0xfff2b8,sky:0xfff2dc,sun:0xfff0cf,hemi:.64,dir:.62,dk:[0x5a3a48,0x47303e],streak:.05}};
const lookId=w=>LOOKS[G.look]?G.look:LOOKS[set.look]?set.look:['scrap','camp','grave','scrap'][w];
const lookFor=w=>LOOKS[G.look]?LOOKS[G.look]:LOOKS[set.look]?LOOKS[set.look]:w?LOOKS[lookId(w)]:{...LOOKS.scrap,...WORLDS[0],dk:[0x3a1760,0x2a0f4a]};
function neonCity(k,Y){const win=[0xffe03a,0x19e3ff,0xff62c8,0xfff4c8];
 [[-4.6,-6.2,1.5,2.6,0x2c2770],[-2.9,-6.9,1.3,3.3,0x3a2b86],[-1.3,-6.3,1.4,1.9,0x24346f],[.5,-7,1.5,2.9,0x33267a],[2.2,-6.4,1.4,2.2,0x2b3a86],[3.9,-6.9,1.5,3.5,0x352a80],[5.3,-6.1,1.3,2.3,0x2a2468]].forEach(([x,z,w,h,c],n)=>{k.box(w,h,1,.05,c,x,Y+h/2,z);for(let r=0;r<Math.floor(h/.42);r++)for(let i=0;i<3;i++)if((r*7+i*5+n*3)%4)k.box(.2,.2,.04,.01,win[(r+i+n)%4],x+(i-1)*w*.29,Y+.3+r*.42,z+.5)});
 k.ring(.36,.06,0xff62c8,-1.3,1.95,-6.1).box(.1,.5,.08,.02,0xff62c8,-1.3,1.95,-6.1).box(1.15,.42,.1,.05,0x19e3ff,2.2,2.2,-5.95).box(.95,.24,.12,.03,0x17123f,2.2,2.2,-5.93).ball(.1,0xffe03a,1.95,2.2,-5.85).ball(.1,0xff62c8,2.2,2.2,-5.85).ball(.1,0x59ff9a,2.45,2.2,-5.85);
 for(const[x,z]of[[-3.9,-3],[3.9,-1.4],[-4,1.6],[4,3.4]])k.cyl(.05,.08,1.7,0x5b61a8,x,Y+.85,z).box(.5,.09,.14,.03,0x5b61a8,x-Math.sign(x)*.18,Y+1.7,z).ball(.13,0xfff4c8,x-Math.sign(x)*.38,Y+1.6,z);
 for(let i=0;i<9;i++)k.box(.7,.02,.09,.005,0xffe03a,-5+i*1.25,Y,4.75);for(let i=0;i<9;i++)k.box(.7,.02,.09,.005,0x19e3ff,-5+i*1.25,Y,-4.9)}
function desertLand(k,Y){for(const[x,z,r,h,c]of[[-4.3,-7,1.5,1.9,0xc2603c],[-2.2,-7.8,1.1,2.5,0xb0533a],[4.4,-7.2,1.7,1.6,0xc2603c]])k.cyl(r*.72,r,h,c,x,Y+h/2,z).cyl(r*.7,r*.78,.16,0xe08a55,x,Y+h*.62,z).cyl(r*.62,r*.74,.14,0xe08a55,x,Y+h,z);
 const cactus=(x,z,s)=>{k.cyl(.15*s,.18*s,1.5*s,0x3f9a55,x,Y+.75*s,z).ball(.15*s,0x3f9a55,x,Y+1.5*s,z).cyl(.09*s,.09*s,.42*s,0x3f9a55,x+.3*s,Y+.75*s,z,{rz:1.57}).cyl(.09*s,.1*s,.5*s,0x3f9a55,x+.48*s,Y+1*s,z).cyl(.08*s,.08*s,.36*s,0x3f9a55,x-.27*s,Y+.95*s,z,{rz:1.57}).cyl(.08*s,.09*s,.4*s,0x3f9a55,x-.42*s,Y+1.15*s,z).ball(.09*s,0xff62a0,x,Y+1.62*s,z)};
 cactus(1.9,-5.9,1.15);cactus(-3.7,-3.9,.8);cactus(3.9,1.2,.7);cactus(-4,3,.75);
 k.ball(.4,0xfff4dc,.1,Y+.35,-5.3,{s:[1,.85,.9]}).ball(.22,0xfff4dc,.1,Y+.1,-5,{s:[.9,.8,1.1]}).ball(.09,DARK,-.06,Y+.38,-4.98).ball(.09,DARK,.26,Y+.38,-4.98).cyl(.02,.08,.5,0xe9d3a4,-.45,Y+.6,-5.3,{rz:1.1}).cyl(.02,.08,.5,0xe9d3a4,.65,Y+.6,-5.3,{rz:-1.1});
 for(const[x,z,s]of[[-3.9,-.6,1],[3.8,-2.6,1.2],[4,4.2,.9],[-3.7,4.7,.8],[-1.6,-4.9,.7]])k.ball(.28*s,0xb87350,x,Y+.1,z,{s:[1.3,.75,1]}).ball(.16*s,0xa4603f,x+.3*s,Y+.05,z+.1);
 for(let i=0;i<14;i++)k.box(rnd(.9,1.8),.02,.06,.005,0xcf8f48,(i%2?1:-1)*rnd(3.6,5.6),Y,-4.500+i*.75,{ry:rnd(-.2,.2)})}

/* ---------- Things that creep, roll and peek round the edge of the board, never on the squares ---------- */
let edge=null,edgeT=2,guests=[];
const GUESTS={
 rat:k=>{k.ball(.2,0x8d86a6,0,.18,0,{s:[.9,.9,1.4]}).ball(.14,0x9d96b6,0,.3,.26).ball(.09,0xffa8c0,-.1,.43,.22,{s:[1,1,.4]}).ball(.09,0xffa8c0,.1,.43,.22,{s:[1,1,.4]}).ball(.035,0xff6f91,0,.29,.41).cyl(.012,.03,.5,0xffa8c0,0,.16,-.42,{rx:1.4});eyes(k,.35,.36,.06,.045)},
 owl:k=>{k.ball(.25,0x8a5a3a,0,.3,0,{s:[1,1.15,.9]}).ball(.17,0xe6c08c,0,.2,.12,{s:[1,1.1,.7]}).cyl(0,.08,.2,0x8a5a3a,-.16,.6,0,{rz:.3}).cyl(0,.08,.2,0x8a5a3a,.16,.6,0,{rz:-.3}).cyl(0,.05,.12,0xffb02e,0,.33,.26,{rx:1.9});eyes(k,.43,.2,.1,.095)},
 skelly:k=>{k.ball(.27,0xf6f1dc,0,.42,0).box(.28,.16,.24,.05,0xf6f1dc,0,.19,.08).ball(.085,DARK,-.1,.42,.215).ball(.085,DARK,.1,.42,.215).ball(.03,0x59ffb0,-.09,.43,.29).ball(.03,0x59ffb0,.11,.43,.29).ball(.03,DARK,0,.31,.26);for(let i=-2;i<3;i++)k.box(.018,.1,.02,.004,DARK,i*.05,.19,.205)},
 robot:k=>{k.box(.5,.4,.36,.06,0x9fb4d8,0,.34,0).box(.4,.2,.05,.03,0x17123f,0,.36,.18).ball(.055,0x19e3ff,-.1,.37,.21).ball(.055,0x19e3ff,.1,.37,.21).cyl(.02,.02,.2,0x5b61a8,0,.62,0).ball(.06,0xff62c8,0,.74,0).cyl(.12,.16,.2,0x5b61a8,0,.06,0)},
 meerkat:k=>{k.cyl(.12,.19,.55,0xc98f57,0,.25,0).ball(.17,0xd8a067,0,.58,.02).ball(.09,0xf3dcb4,0,.52,.15,{s:[1,.8,1.2]}).ball(.035,DARK,0,.55,.26).ball(.05,0x7a4a2c,-.15,.68,0).ball(.05,0x7a4a2c,.15,.68,0).ball(.11,0xf3dcb4,0,.28,.1,{s:[1,1.9,.6]});eyes(k,.61,.14,.07,.05)},
 tyre:k=>k.ring(.26,.13,0x2b2730,0,0,0).cyl(.15,.15,.1,0xb7b3c9,0,0,0,{rx:1.5708}).ball(.05,0xffe03a,.09,.09,.06),
 hedgehog:k=>{k.ball(.24,0x6b4a38,0,0,0);for(let i=0;i<22;i++){const a=i*2.4,y=1-2*(i+.5)/22,r=Math.sqrt(1-y*y);k.ball(.055,i%2?0x4a3226:0x8a6248,Math.cos(a)*r*.25,y*.25,Math.sin(a)*r*.25)}k.ball(.09,0xe0b78c,.2,.02,.1).ball(.03,DARK,.28,.03,.12)},
 pumpkin:k=>pump(k,.27,0,-.03,0),
 weed:k=>{for(let i=0;i<7;i++)k.ring(.24+.02*(i%3),.022,i%2?0x9a6b35:0xb98546,0,0,0,{rx:i*.9,ry:i*1.3})},
 hover:k=>k.box(.8,.18,.38,.08,0xff62c8,0,.12,0).ball(.2,0x7ff0ff,-.04,.24,0,{s:[1.2,.8,.8]}).ball(.05,0xffe03a,.4,.12,.12).ball(.05,0xffe03a,.4,.12,-.12).box(.6,.04,.26,.02,0x19e3ff,0,-.02,0),
 lizard:k=>{k.ball(.12,0x5fae4b,0,.1,0,{s:[.9,.7,2]}).ball(.1,0x6fc058,0,.14,.27).cyl(.01,.07,.5,0x5fae4b,0,.09,-.42,{rx:-1.5});for(const[x,z]of[[-.15,.13],[.15,.13],[-.15,-.13],[.15,-.13]])k.ball(.05,0x4c9039,x,.04,z);eyes(k,.2,.3,.06,.035)},
 bat:k=>{k.ball(.13,0x4a3a78,0,0,0).cyl(0,.05,.12,0x4a3a78,-.07,.14,0).cyl(0,.05,.12,0x4a3a78,.07,.14,0);eyes(k,.03,.1,.05,.04)},
 wing:k=>k.box(.36,.03,.24,.01,0x5d4a94,.2,0,0).box(.2,.03,.16,.01,0x5d4a94,.42,0,.03),
 drone:k=>k.box(.34,.13,.26,.05,0x9fb4d8,0,0,0).ball(.06,0xff2b3a,0,-.02,.15).box(.8,.03,.05,.01,0x5b61a8,0,.07,0).cyl(.17,.17,.015,0xdfe8ff,-.4,.11,0).cyl(.17,.17,.015,0xdfe8ff,.4,.11,0)};
const GLOVE={scrap:0xff8a2a,camp:0x7cc242,grave:0xa9ecc4,neon:0x9fb4d8,desert:0xf6e8c4};
const CAST={scrap:'peek:rat roll:tyre run:rat',camp:'peek:owl hop:frog roll:hedgehog',grave:'hands hands peek:skelly fly:bat roll:pumpkin',neon:'peek:robot fly:drone drive:hover',desert:'peek:meerkat roll:weed run:lizard'};
const guestM={},guest=n=>{if(n==='frog')return frog();const m=guestM[n]||(guestM[n]=(()=>{const k=new Kit;GUESTS[n](k);return k.mesh()})());return m.clone()};
Object.assign(LOOKS,{
 bunker:{n:'Bunker',d:'Tins, ladders and a siren',tiles:[0xf6e6bd,0x3f8f8a],rim:0x233642,ground:0x587581,neon:0xffc45a,sky:0xfff3dc,sun:0xffe9c4,hemi:.64,dir:.56,dk:[0x2a3f52,0x1f3040],streak:.03},
 garden:{n:'Trevor\u2019s garden',d:'Sand, gnomes and a picket fence',tiles:[0xf5efbb,0x6f9a58],rim:0x5a3b22,ground:0xe4b56e,neon:0xfff2b8,sky:0xfff2dc,sun:0xfff0cf,hemi:.64,dir:.62,dk:[0x4a4a48,0x3b3c40],streak:.04}});
Object.assign(GLOVE,{bunker:0xffc21f,garden:0x7cc25a});Object.assign(CAST,{bunker:'peek:rat run:rat roll:tin',garden:'peek:gnome run:lizard peek:meerkat roll:weed'});
Object.assign(GUESTS,{tin:k=>k.cyl(.2,.2,.34,0x2f8fd0,0,0,0,{rx:1.5708}).cyl(.21,.21,.03,0xcfd8de,0,0,.17,{rx:1.5708}).cyl(.21,.21,.03,0xcfd8de,0,0,-.17,{rx:1.5708}).ball(.07,0xffe03a,.05,.05,.17),gnome:k=>gnome(k,0,0,0,1.2)});
const gnome=(k,x,y,z,s=1)=>k.cyl(.12*s,.17*s,.3*s,0x2f7dc8,x,y+.15*s,z).ball(.12*s,0xf2b48c,x,y+.36*s,z).ball(.12*s,WHITE,x,y+.29*s,z+.06*s,{s:[1,1.2,.8]}).cyl(0,.13*s,.34*s,0xe0342c,x,y+.58*s,z,{rx:-.1}).ball(.03*s,0xe58d6a,x,y+.36*s,z+.12*s).ball(.018*s,DARK,x-.045*s,y+.4*s,z+.105*s).ball(.018*s,DARK,x+.045*s,y+.4*s,z+.105*s);
const TINS=[0x2f8fd0,0xe0503a,0xf0b52c,0x4fa35a];
/* A wall of the bunker: shelves of beans, pipes, a ladder and Trevor's dinghy. den = what Trevor has bought for it */
function bunkerWall(k,Y,z,w,den={},H=3){k.box(w,H,.3,.04,0x7fa3a0,0,Y+H/2,z-.2).box(w,.35,.36,.03,0x55787a,0,Y+.17,z-.17);for(let x=-w/2+.6;x<w/2;x+=1.5)k.box(.1,H,.36,.02,0x64898a,x,Y+H/2,z-.17);
 k.cyl(.07,.07,w,0xc9713a,0,Y+H-.28,z+.06,{rz:1.5708}).cyl(.05,.05,w,0x4f8f6a,0,Y+H-.5,z+.05,{rz:1.5708});
 const shelf=(x0,n,y0,L)=>{for(let r=0;r<2;r++){k.box(n*.21+.12,.05,.34,.012,0x9a6235,x0,Y+y0+r*.42,z+.14);for(let i=0;i<n;i++)if((i*3+r*5)%7)k.cyl(.083,.083,.21,TINS[(i+r*2+L)%4],x0+(i-(n-1)/2)*.21,Y+y0+.13+r*.42,z+.14).cyl(.087,.087,.025,0xdfe6ea,x0+(i-(n-1)/2)*.21,Y+y0+.235+r*.42,z+.14)}};
 return shelf}
function dinghy(k,x,y,z,o={}){k.ring(.42,.13,0xff7a2a,x,y,z,{rx:1.5708,s:[1.35,1,1],...o});return k}
const DEN=[{id:'lights',n:'Fairy lights',d:'For a cosier apocalypse',c:15},{id:'throne',n:'Mate\u2019s throne',d:'She says she deserves it',c:25},{id:'pool',n:'Dinghy pool',d:'The dinghy finally meets water',c:35},{id:'disco',n:'Disco ball',d:'Bunker boogie, every night',c:50}];
const BULB=[0xffe03a,0xff62c8,0x59ff9a,0x2aa8ff,0xff7a2a];
function denBits(k,Y,z,w,den){if(den.lights)for(let i=0;i<=w*2.4;i++){const x=-w/2+.3+i*(w-.6)/(w*2.4),y=Y+2.32-.16*Math.abs(Math.sin(i*.55));k.ball(.055,BULB[i%5],x,y,z+.3).box(.03,.05,.03,.01,DARK,x,y+.06,z+.3)}}
function throne(k,x,y,z,s=1){k.box(.6*s,.3*s,.5*s,.05,0xb03a7a,x,y+.15*s,z).box(.62*s,.95*s,.12*s,.05,0xd3a01f,x,y+.5*s,z-.24*s).box(.46*s,.66*s,.05*s,.04,0xb03a7a,x,y+.56*s,z-.17*s).ball(.08*s,GOLD,x-.27*s,y+1*s,z-.24*s).ball(.08*s,GOLD,x+.27*s,y+1*s,z-.24*s).ring(.2*s,.06*s,0xe6c46a,x,y+.32*s,z+.02*s,{rx:1.5708});return k}
function pool(k,x,y,z,s=1){dinghy(k,x,y+.13*s,z,{s:[1.35*s,s,s]});k.cyl(.42*s,.42*s,.05,0x4fc8f5,x,y+.12*s,z,{s:[1.35,1,1]}).ball(.09*s,0xffd21f,x+.12*s,y+.2*s,z,{s:[1.2,.9,1]}).ball(.06*s,0xffd21f,x+.19*s,y+.3*s,z+.03).cyl(0,.02*s,.05*s,0xff7a1a,x+.26*s,y+.29*s,z+.04,{rz:-1.5708});return k}
function discoBall(k,x,y,z,r=.2){k.ball(r,0xdfe8ff,x,y,z).cyl(.012,.012,.7,DARK,x,y+r+.33,z);for(let i=0;i<26;i++){const a=i*2.4,q=1-2*(i+.5)/26,c=Math.sqrt(1-q*q);k.box(.075,.075,.02,.005,BULB[i%5],x+Math.sin(a)*c*r,y+q*r,z+Math.cos(a)*c*r,{ry:a,rx:-Math.asin(q)})}return k}
function bunkerLand(k,Y){const den=set.story.den,z=-6;const shelf=bunkerWall(k,Y,z,12,den,2.7);shelf(-3.6,8,.7,0);shelf(-.4,9,.7,1);denBits(k,Y,z,12,den);
 for(const e of[-1,1])k.cyl(.035,.035,2.7,0xcfd8de,2+e*.24,Y+1.35,z+.35);for(let i=0;i<8;i++)k.cyl(.028,.028,.48,0xcfd8de,2,Y+.3+i*.33,z+.35,{rz:1.5708});
 if(den.pool)pool(k,3.7,Y,-5.0,1.15);else k.ring(.46,.14,0xff7a2a,3.7,Y+.75,z+.35,{s:[1,1.35,1]});if(den.throne)throne(k,-3.6,Y,-4.9,1);if(den.disco)discoBall(k,0,Y+2.1,-5.2,.26);
 const crate=(x,z,s,c,ry)=>k.box(.6*s,.55*s,.6*s,.03,c,x,Y+.28*s,z,{ry}).box(.63*s,.08*s,.63*s,.015,0x7a4e28,x,Y+.45*s,z,{ry}).box(.63*s,.08*s,.63*s,.015,0x7a4e28,x,Y+.12*s,z,{ry});
 crate(-4,1.2,1,0xb97b42,.2);crate(4.05,-2.6,.95,0xb97b42,-.3);crate(4,3.4,.9,0xa56e3c,.3);crate(-4,-2.7,.9,0xa56e3c,.1);
 for(const[x,z,n]of[[4,.3,3],[-3.95,3.9,2],[-4.1,-.7,1]])for(let i=0;i<n;i++)k.cyl(.16,.16,.36,TINS[(i+n)%4],x+(i%2)*.36-.1,Y+.18+(i===2?.37:0),z-(i===2?0:.05)).cyl(.167,.167,.04,0xdfe6ea,x+(i%2)*.36-.1,Y+.36+(i===2?.37:0),z-(i===2?0:.05));
 for(let i=0;i<8;i++)k.box(2.2,.012,.035,.003,0x486069,(i%2?1:-1)*4.4,Y,-4+i*1.2)}
function fence(k,Y,x0,z0,n,ry=0,step=.3){const s=Math.sin(ry),c=Math.cos(ry);for(let i=0;i<n;i++){if((i*7)%11===5)continue;const x=x0+c*i*step,z=z0-s*i*step;k.box(.13,.55,.05,.015,0xfffaf0,x,Y+.28,z,{ry,rz:(i%5===2?.14:0)}).cyl(0,.075,.1,0xfffaf0,x,Y+.6,z,{ry:ry+.785})}for(const y of[.18,.42])k.box(n*step,.06,.04,.01,0xeadfc8,x0+c*(n-1)*step/2,Y+y,z0-s*(n-1)*step/2,{ry})}
function hatchMound(k,x,Y,z,s=1){k.ball(.95*s,0xd49a52,x,Y-.1,z,{s:[1.25,.45,1]}).cyl(.44*s,.5*s,.3*s,0x7f8fa0,x,Y+.38*s,z).cyl(.47*s,.47*s,.06*s,0x5b6a7c,x,Y+.53*s,z)}
function gardenLand(k,Y){for(const[x,z,r,h]of[[-4.8,-8.6,1.5,1.9],[-2.6,-9.2,1.1,2.5],[4.4,-8.6,1.7,1.7]])k.cyl(r*.72,r,h,0xc2603c,x,Y+h/2,z).cyl(r*.7,r*.78,.16,0xe08a55,x,Y+h*.62,z);
 fence(k,Y,-4.4,-6.1,30);hatchMound(k,1.7,Y,-5.2,.9);k.cyl(.03,.03,.9,0x7a4e28,-2.5,Y+.45,-5.4).box(.8,.42,.06,.02,0xfffaf0,-2.5,Y+.9,-5.38).box(.6,.05,.02,.005,0xd3273a,-2.5,Y+.98,-5.34).box(.45,.05,.02,.005,0xd3273a,-2.5,Y+.84,-5.34);
 gnome(k,-.6,Y,-5.2,1.1);gnome(k,3.9,Y,1.6,1.1);gnome(k,-3.9,Y,-2.2,1);
 k.box(.55,.05,.7,.01,0x2aa8ff,-3.95,Y+.3,2.7,{rx:-.5,ry:.4}).box(.06,.5,.06,.01,0x9a6235,-4.15,Y+.2,2.5).box(.06,.5,.06,.01,0x9a6235,-3.75,Y+.2,2.7);
 k.cyl(.17,.13,.3,0x9fb0bd,3.9,Y+.15,-2.4).ring(.12,.025,0x9fb0bd,3.7,Y+.2,-2.4).cyl(.025,.025,.3,0x9fb0bd,4.12,Y+.25,-2.4,{rz:-.8});
 for(let i=0;i<12;i++){const x=(i%2?1:-1)*rnd(3.55,4.3),z=-4+i*.8,c=[0xff62a0,0xffd23a,0xffffff][i%3];k.cyl(.012,.016,.3,0x6f8a3a,x,Y+.13,z,{rz:.25*(i%3-1)}).ball(.05,c,x-.075*(i%3-1),Y+.29,z).box(.2,.015,.16,.005,0x7a8a3a,x,Y+.01,z)}
 for(let i=0;i<12;i++)k.box(rnd(.9,1.8),.02,.06,.005,0xd09a50,(i%2?1:-1)*rnd(4.4,5.8),Y,-4.5+i*.85,{ry:rnd(-.2,.2)})}
/* A hand hooked over the rim: the arm stays put while the fingers drum. Fingertips stop short of the squares. */
function hand(c,flip){const key='hand'+c,A=guestM[key]||(guestM[key]=(()=>{const k=new Kit;k.cyl(.1,.13,.6,c,0,-.36,.17).ball(.17,c,0,-.02,.13,{s:[1.15,.8,.9]}).ball(.07,c,.2,.0,.05,{s:[.9,.9,1.5]});return k.mesh()})()),B=guestM[key+'f']||(guestM[key+'f']=(()=>{const k=new Kit;for(let i=0;i<4;i++)k.ball(.055,c,-.13+i*.088,.05,-.02,{s:[.8,.85,2]}).ball(.05,c,-.13+i*.088,.02,-.13);return k.mesh()})());
 const g=new T.Group,f=B.clone();g.add(A.clone(),f);g.scale.set(flip?-1.25:1.25,1.25,1.25);g.userData.f=f;return g}
/* ---------- Livelier boards: a decorated frame, more scenery in the strips you can see, and things that never stop moving ----------
   Measured from the board itself: back(a) and near(a) are a squares beyond the frame, so nothing here can reach the squares.
   Low things only at the near side, because the battle camera looks across it. */
let live=[],liveOn=true,act=null,lastAct=0;
const FL=-.36;
function dressing(id,g,F){const H=new T.Group;H.scale.setScalar(1/F);g.add(H);const k=new Kit,rk=new Kit,X=BW/2+.25,Z=BH/2+.25,back=a=>-Z-a,near=a=>Z+a;
 const disc=(r,c,x,z,o={},q=k)=>q.put(new T.CircleGeometry(r,16),c,x,FL+(o.y||.02),z,{rx:-1.5708,s:[o.w||1,o.d||1,1]});
 const slab=(w,d,c,x,z,ry=0,y=.02)=>k.put(new T.PlaneGeometry(w,d).rotateX(-1.5708),c,x,FL+y,z,{ry});
 let grp=0;const go=n=>{grp=n};const mv=(b,f,shy)=>{const q=new Kit;b(q);const m=q.mesh(true,.008);m.traverse(n=>{n.castShadow=false});H.add(m);live.push({m,f,shy,g:grp,t:0});f(m,0);m.visible=!shy;return m};
 const rim=(gap,f)=>{const nx=Math.round((BW+.25)/gap),nz=Math.round((BH+.25)/gap),x=X-.125,z=Z-.125;let n=0;for(let i=0;i<nx;i++)for(const e of[-1,1])f(-x+2*x*(i+.5)/nx,e*z,0,n++>>1);for(let i=0;i<nz;i++)for(const e of[-1,1])f(e*x,-z+2*z*(i+.5)/nz,1.5708,n++>>1)};
 const corners=f=>{for(const a of[-1,1])for(const b of[-1,1])f(a*(X-.12),b*(Z-.12),a,b)};
 const puffs=(n,c,x,y,z,s,up)=>{for(let i=0;i<n;i++)mv(q=>q.ball(.16*s,c,0,0,0),(m,t)=>{const u=(t*.32+i/n)%1;m.position.set(x+.16*Math.sin(t*1.3+i*2),y+u*up,z);m.scale.setScalar(.25+Math.sin(u*3.14)*.95)},1)};
 const flame=(x,y,z,s)=>{for(let i=0;i<3;i++)mv(q=>q.cyl(0,.15*s,.5*s,[0xff5a1f,0xff9a1f,0xffe45a][i],0,.25*s,0),(m,t)=>{m.position.set(x+(i-1)*.1*s,y,z+(i===2?.1*s:0));m.scale.set(1,(i===2?.7:1)+.28*Math.sin(t*(9+i*2)+i*2),1);m.rotation.z=.16*Math.sin(t*6+i*3)})};
 const flit=(n,b,f,shy=1)=>{for(let i=0;i<n;i++)mv(b,(m,t)=>f(m,t,i),shy)};
 ({
 scrap(){rim(.62,(x,z,ry,n)=>rk.cyl(.05,.05,.04,n%2?0xb7b3c9:0xffb02e,x,-.02,z));corners((x,z)=>rk.ring(.1,.045,0x2b2730,x,0,z,{rx:1.5708}).ball(.04,0xffe03a,x,0,z));
  for(const[x,z,r]of[[-2.6,back(1.3),.42],[2.3,near(1.5),.45],[-.6,near(1.15),.28],[3.4,back(1),.3]]){disc(r,0x160b33,x,z,{w:1.5});disc(r*.62,0x7a3cff,x-.06,z,{w:1.4,y:.03});disc(r*.34,0x24d6d0,x-.1,z,{w:1.4,y:.04})}
  for(const a of[1.05,1.4])for(let i=0;i<22;i++)slab(.16,.1,0x24104f,-5+i*.48,near(a)+.06*Math.sin(i*.6),.5);
  // squashed cars, a barrel fire, and a crane with a magnet
  [[-3,0xe8342c],[-3.1,0x2874e6],[-2.9,0xffd23a]].forEach(([x,c],i)=>k.box(1.15,.26,.6,.06,c,x,FL+.15+i*.28,back(1.9),{ry:.08*(i-1)}).box(.5,.05,.63,.01,0x9fe3f5,x+.1,FL+.2+i*.28,back(1.9),{ry:.08*(i-1)}));
  go(21);k.cyl(.26,.26,.5,0x8a5236,1.1,FL+.25,back(1.45)).cyl(.28,.28,.05,0x4a2358,1.1,FL+.35,back(1.45));flame(1.1,FL+.48,back(1.45),.85);puffs(3,0x6a4fa8,1.15,FL+1,back(1.6),.8,1.2);
  k.box(.7,.4,.6,.06,0xffb02e,2.9,FL+.25,back(1.9)).box(.36,.34,.4,.05,0x9fe3f5,2.98,FL+.6,back(1.9)).box(.14,1.5,.14,.03,0xff8a2a,2.35,FL+1,back(1.95),{rz:.55});
  go(23);mv(q=>q.cyl(.012,.012,.62,DARK,0,-.31,0).cyl(.2,.2,.09,0xe8342c,0,-.66,0).box(.5,.17,.28,.05,0x35c46a,0,-.8,0).box(.26,.13,.24,.04,0x9fe3f5,0,-.93,0).cyl(.07,.07,.3,DARK,-.15,-.72,0,{rx:1.5708}).cyl(.07,.07,.3,DARK,.15,-.72,0,{rx:1.5708}),(m,t)=>{m.position.set(1.95,FL+1.68,back(1.95));m.rotation.z=.32*Math.sin(t*1.5);m.rotation.y=.4*Math.sin(t*.7)});
  k.box(.62,.06,.1,.02,0xcfd8de,-1.6,FL+.05,near(1.6),{ry:.5}).ring(.1,.035,0xcfd8de,-1.88,FL+.05,near(1.46),{rx:1.5708});for(let i=0;i<4;i++)k.cyl(.07,.07,.06,[0xcfd8de,0xffb02e][i%2],3.1+.22*i,FL+.04,near(1.25+.3*(i%2)));
  k.box(.3,.04,.3,.01,0xe8501e,-3.3,FL+.03,near(1.45)).cyl(.03,.12,.36,0xff6a24,-3.3,FL+.22,near(1.45)).cyl(.07,.095,.08,WHITE,-3.3,FL+.23,near(1.45));
  go(26);mv(q=>q.box(.34,.16,.6,.06,0x35d6c8,0,.17,0).box(.26,.14,.26,.05,0x9fe3f5,0,.3,-.04).cyl(.02,.02,.2,GOLD,0,.4,-.1).box(.2,.09,.03,.01,GOLD,0,.52,-.1).cyl(.09,.09,.4,DARK,0,.09,.18,{rz:1.5708}).cyl(.09,.09,.4,DARK,0,.09,-.18,{rz:1.5708}),(m,t)=>{const a=t*1.6;m.position.set(.4+.55*Math.cos(a),FL,near(2.5)+.36*Math.sin(a));m.rotation.y=-a+.5})},
 camp(){rim(.7,(x,z,ry,n)=>rk.box(.34,.05,.09,.02,n%2?0xf1e6c8:0xa8703c,x,-.02,z,{ry}).ball(.05,n%2?0xf1e6c8:0xa8703c,x+.17*Math.cos(ry),-.01,z-.17*Math.sin(ry)));corners((x,z)=>rk.ball(.12,0xf1e6c8,x,.03,z).ball(.032,DARK,x-.045,.06,z+.09).ball(.032,DARK,x+.045,.06,z+.09));
  for(let i=0;i<13;i++)disc(.13,0x15124a,-4.4+i*.72,near(1.05)+.13*(i%2?1:-1),{w:.8,d:1.25});
  disc(.95,0x1b1650,0,back(1.7),{w:1.3});for(let i=0;i<9;i++)k.ball(.13,0xb7b3a5,Math.sin(i*.7)*.62,FL+.06,back(1.7)+Math.cos(i*.7)*.5);
  go(30);flame(0,FL+.02,back(1.62),1);k.ball(.34,0x2b2730,0,FL+.62,back(1.75),{s:[1.15,.85,1]}).ring(.33,.05,0x4d4a55,0,FL+.84,back(1.75),{rx:1.5708}).cyl(.32,.32,.03,0x7dff4a,0,FL+.83,back(1.75));for(const e of[-1,1])k.cyl(.03,.03,1,0x6b4526,e*.52,FL+.5,back(1.75),{rz:e*.18});
  go(30);flit(4,q=>q.ball(.075,0xa8ff5a,0,0,0),(m,t,i)=>{const u=(t*.55+i/4)%1;m.position.set(.18*Math.sin(i*2.4),FL+.85+u*.55,back(1.75)+.14*Math.cos(i*2.4));m.scale.setScalar(u<.85?.4+u:.01)});
  go(32);for(const e of[-1,1]){k.cyl(.035,.045,1.05,0x6b4526,e*2,FL+.52,back(1.35)).cyl(.09,.05,.14,0x4d4a55,e*2,FL+1.08,back(1.35));flame(e*2,FL+1.12,back(1.35),.5);k.cyl(.16,.16,.85,0x8a5a30,e*1.15,FL+.16,back(1.25),{rz:1.5708,ry:e*.5}).cyl(.12,.12,.87,0xe6c08c,e*1.15,FL+.16,back(1.25),{rz:1.5708,ry:e*.5})}
  go(33);k.cyl(.04,.04,1.5,0x4a2f1c,-3.05,FL+.75,back(1.6));for(let i=0;i<3;i++)mv(q=>q.box(.3,.46-.1*i,.03,.01,i%2?0xff62a0:0xd9367f,.14,0,0),(m,t)=>{m.position.set(-3+i*.27,FL+1.2+.05*Math.sin(t*4-i),back(1.6)+.06*Math.sin(t*4-i*1.1));m.rotation.y=.4*Math.sin(t*4-i*1.1)});
  const cap=(x,z,s,c)=>{k.cyl(.07*s,.09*s,.22*s,0xfff0dc,x,FL+.11*s,z).ball(.2*s,c,x,FL+.25*s,z,{s:[1,.65,1]});for(let i=0;i<4;i++)k.ball(.035*s,WHITE,x+Math.sin(i*1.57)*.13*s,FL+.33*s,z+Math.cos(i*1.57)*.13*s)};
  cap(3,back(1.2),1.2,0xff35b5);cap(3.4,back(1.45),.8,0xffb02e);cap(-2.5,near(1.6),.9,0xff35b5);cap(-2.1,near(1.75),.6,0xffb02e);cap(2.9,near(1.5),1,0x35d6c8);
  k.box(.3,.05,.3,.02,0x8a5a30,1.1,FL+.04,near(1.6),{ry:.4}).cyl(.03,.03,.5,0xf1e6c8,1.1,FL+.1,near(1.6),{rz:1.5708,ry:.6});for(const e of[-1,1])k.ball(.05,0xf1e6c8,1.1+e*.2,FL+.1,near(1.6)-e*.14);
  go(37);flit(3,q=>q.ball(.04,0xf6ff7a,0,0,0),(m,t,i)=>{m.position.set(-3+i*1.5+.5*Math.sin(t*.7+i*2),FL+.65+.3*Math.sin(t*1.1+i),(i%2?near(1.3):back(1))+.2*Math.cos(t*.9+i));m.scale.setScalar(.35+.75*Math.max(0,Math.sin(t*2.2+i*1.9)))});
  go(38);disc(.8,0x3a2a86,-.6,near(2.45),{w:1.35,d:.7});mv(q=>{q.ball(.36,0x8a5a3c,0,.2,0,{s:[1.5,.85,.95]}).ball(.23,0xa06c48,.58,.18,.06).cyl(.11,.12,.12,0xd98b7c,.76,.16,.14,{rx:1.5708,ry:.9}).cyl(0,.07,.13,0x8a5a3c,.5,.4,.02).cyl(.02,.02,.16,0x4a2f1c,-.58,.26,0,{rz:1});for(const e of[-1,1])q.box(.09,.02,.03,.005,DARK,.62+e*.07,.33,.19)},(m,t)=>{m.position.set(-.6,FL,near(2.45));m.scale.set(1,1+.09*Math.sin(t*1.8),1+.04*Math.sin(t*1.8))});
  go(38);flit(3,q=>q.box(.16,.03,.035,.005,WHITE,0,0,-.07).box(.16,.03,.035,.005,WHITE,0,0,.07).box(.19,.03,.035,.005,WHITE,0,0,0,{ry:.75}),(m,t,i)=>{const u=(t*.3+i/3)%1;m.position.set(.15+u*.7,FL+.4+u*.5,near(2.3)-u*.45);m.scale.setScalar(.5+u*.9-(u>.85?(u-.85)*8:0))})},
 grave(){rim(.8,(x,z,ry,n)=>n%3?rk.box(.3,.05,.06,.02,0xd9f2e2,x,-.02,z,{ry}).ball(.045,0xd9f2e2,x+.16*Math.cos(ry),-.02,z-.16*Math.sin(ry)).ball(.045,0xd9f2e2,x-.16*Math.cos(ry),-.02,z+.16*Math.sin(ry)):rk.ball(.09,0x4fae7a,x,-.03,z,{s:[1.3,.5,1]}));corners((x,z)=>rk.cyl(.075,.09,.16,0xf6f1dc,x,.04,z));
  go(41);corners((x,z,a,b)=>mv(q=>q.cyl(0,.05,.15,0xffc23a,0,.07,0),(m,t)=>{m.position.set(x,.12,z);m.scale.y=1+.35*Math.sin(t*10+a*2+b);m.rotation.z=.2*Math.sin(t*5+a)}));
  for(let i=0;i<9;i++)disc(.27,i%2?0x2b6478:0x24566a,-3.9+i*.98,near(1.1)+.12*Math.sin(i*2),{w:1.2,d:.8});
  const stone=(x,z,c,ry)=>k.box(.5,.55,.14,.06,c,x,FL+.27,z,{ry}).cyl(.25,.25,.14,c,x,FL+.55,z,{rx:1.5708}).box(.3,.04,.16,.01,0x1c4554,x,FL+.5,z,{ry}).box(.22,.04,.16,.01,0x1c4554,x,FL+.38,z,{ry});
  stone(-.9,back(1.45),0x4f93a0,.12);stone(2.5,back(1.4),0x4f93a0,-.15);
  // an open grave with someone waving, and a coffin with a lid that won't stay shut
  disc(.5,0x07202e,.65,back(1.35),{w:1.3});k.ball(.24,0x6a4a3a,1.4,FL+.03,back(1.4),{s:[1.2,.7,1]});
  go(47);mv(q=>q.cyl(.075,.09,.55,0xa9ecc4,0,.2,0).ball(.12,0xa9ecc4,0,.52,0).ball(.04,0xa9ecc4,-.1,.63,0,{s:[1,2,1]}).ball(.04,0xa9ecc4,-.03,.67,0,{s:[1,2,1]}).ball(.04,0xa9ecc4,.05,.66,0,{s:[1,2,1]}).ball(.04,0xa9ecc4,.13,.56,0,{s:[1.6,1,1]}),(m,t)=>{const u=t%9;m.position.set(.65,FL-.1-(u>7?.75*Math.sin((u-7)/2*3.14):0),back(1.35));m.rotation.z=.38*Math.sin(t*3.6)});
  k.box(.55,.22,1.05,.04,0x8a5236,-2.6,FL+.13,back(1.7),{ry:.5}).box(.42,.04,.88,.01,0x07202e,-2.6,FL+.24,back(1.7),{ry:.5}).ball(.13,0xf6f1dc,-2.62,FL+.28,back(1.72)).ball(.032,0x59ffb0,-2.63,FL+.33,back(1.62)).ball(.032,0x59ffb0,-2.54,FL+.33,back(1.63));
  go(49);mv(q=>q.box(.57,.07,1.07,.02,0xa86a44,.28,.03,0).box(.06,.02,.5,.005,GOLD,.28,.075,0).box(.26,.02,.06,.005,GOLD,.28,.075,-.1),(m,t)=>{m.position.set(-2.6-.26*Math.cos(.5),FL+.26,back(1.7)+.26*Math.sin(.5));m.rotation.set(0,.5,0);m.rotateZ(.12+.55*Math.max(0,Math.sin(t*1.1))**2+.04*Math.sin(t*15)*(Math.sin(t*1.1)>0))});
  go(50);flit(2,q=>q.ball(.1,0x9affd0,0,0,0).cyl(0,.09,.24,0x59f0b0,0,.14,0),(m,t,i)=>{m.position.set(-3.2+i*2.1+.6*Math.sin(t*.5+i*2),FL+.75+.22*Math.sin(t*1.3+i*1.7),i===3?near(1.4):back(1.1+.25*i));m.scale.setScalar(.75+.2*Math.sin(t*3+i))});
  go(51);for(let i=0;i<2;i++)mv(q=>q.ball(.3,0x3d7f92,0,0,0,{s:[2.2,.3,.8]}).ball(.2,0x4f98a8,.35,.05,.05,{s:[1.8,.35,.8]}),(m,t)=>{const s=(t*.22+i*2.6)%11;m.position.set(-5.5+s,FL+.07,i%2?near(1.6):back(.95));m.scale.setScalar(Math.min(1,s,11-s)+.01)},1);
  pump(k,.21,2.6,FL+.2,near(1.55));pump(k,.14,3.05,FL+.14,near(1.7));disc(.75,0x0a1c2a,-.4,near(2.45),{w:1.5,d:.6});k.ball(.2,0xf6f1dc,.35,FL+.16,near(2.42)).ball(.055,DARK,.28,FL+.25,near(2.27)).ball(.055,DARK,.44,FL+.25,near(2.27)).box(.18,.07,.1,.02,0xf6f1dc,.36,FL+.08,near(2.25));for(let i=0;i<3;i++)k.box(.05,.06,.42-.06*i,.02,0xf6f1dc,-.02-i*.16,FL+.07,near(2.45));k.box(.5,.05,.05,.02,0xf6f1dc,-.15,FL+.08,near(2.45));
  go(53);mv(q=>{q.box(.42,.06,.06,.02,0xf6f1dc,.2,0,0).ball(.06,0xf6f1dc,0,0,0);for(let i=0;i<4;i++)q.box(.15,.035,.03,.01,0xf6f1dc,.5,0,-.08+i*.055,{ry:.25-i*.17})},(m,t)=>{m.position.set(-.05,FL+.12,near(2.72));m.rotation.set(0,-.4+(Math.sin(t*.5)>0?.5*Math.sin(t*6):0),.35)});k.box(.36,.05,.08,.02,0xf6f1dc,-2,FL+.05,near(1.6),{ry:.6}).ball(.05,0xf6f1dc,-2.16,FL+.05,near(1.5)).ball(.05,0xf6f1dc,-1.84,FL+.05,near(1.7))},
 neon(){const x0=X-.125,z0=Z-.125;for(const e of[-1,1])k.box(2*x0,.045,.05,.015,0xff62c8,0,-.02,e*z0).box(.05,.045,2*z0,.015,0x19e3ff,e*x0,-.02,0);corners((x,z)=>rk.cyl(.1,.12,.12,0x5b61a8,x,0,z).ball(.075,0xffe03a,x,.08,z));
  go(55);const L=4*(x0+z0);for(let i=0;i<1;i++)mv(q=>q.ball(.055,WHITE,0,0,0,{s:[1.5,.7,1.5]}),(m,t)=>{let s=(t*1.7+i*L/4)%L,p;if(s<2*x0)p=[-x0+s,-z0];else if((s-=2*x0)<2*z0)p=[x0,-z0+s];else if((s-=2*z0)<2*x0)p=[x0-s,z0];else p=[-x0,z0-(s-2*x0)];m.position.set(p[0],.01,p[1])});
  for(const z of[near(1.05),back(1.2)]){slab(16,.95,0x0b0926,0,z,0,.015);for(let i=0;i<13;i++)slab(.5,.06,0xffe03a,-6+i,z,0,.03)}for(let i=0;i<6;i++)slab(.13,.8,0xdfe8ff,-2.6+i*.24,near(1.05),0,.035);
  for(const[x,z,c]of[[1.6,near(1.75),0xff62c8],[-1.1,near(1.7),0x19e3ff],[3,back(1.9),0x59ff9a]]){disc(.3,0x2a2470,x,z,{w:1.8});disc(.18,c,x,z,{w:2,d:.5,y:.03})}
  // noodle bar with steam, a turning sign, lights that change
  go(59);k.box(1.5,.5,.5,.05,0xe8342c,-1.6,FL+.25,back(2)).box(1.6,.07,.6,.02,0xffe9c4,-1.6,FL+.53,back(2)).box(1.7,.09,.8,.03,0x19e3ff,-1.6,FL+1.15,back(2),{rx:.18});for(const e of[-1,1])k.cyl(.03,.03,.7,DARK,-1.6+e*.72,FL+.85,back(1.75));for(let i=0;i<3;i++)k.cyl(.12,.07,.1,[0xffffff,0xffb02e,0xffffff][i],-2.05+i*.45,FL+.62,back(1.9)).ball(.1,0xff5a3a,-2.15+i*.55,FL+1,back(1.6));puffs(3,0xcfd6ff,-1.6,FL+.8,back(1.75),.55,.7);
  go(60);k.cyl(.04,.05,1,0x5b61a8,.8,FL+.5,back(1.95));mv(q=>q.box(.75,.42,.09,.04,0xff62c8,0,0,0).box(.6,.28,.12,.02,0x17123f,0,0,0).ball(.09,0xffe03a,0,.02,.06).ball(.09,0xffe03a,0,.02,-.06).box(.34,.05,.14,.01,0x59ff9a,0,-.09,0),(m,t)=>{m.position.set(.8,FL+1.15,back(1.95));m.rotation.y=.5*Math.sin(t*.4)+t*.7});
  go(61);k.cyl(.035,.045,.95,0x5b61a8,2.3,FL+.48,back(1.85)).box(.2,.52,.16,.04,0x0b0926,2.3,FL+1.05,back(1.85));for(let i=0;i<3;i++)mv(q=>q.ball(.075,[0xff3b4a,0xffc23a,0x4dff8a][i],0,0,0),(m,t)=>{m.position.set(2.3,FL+1.21-i*.16,back(1.75));const on=[2,1,0][[0,0,0,1,2,2,2,1][Math.floor(t)%8]]===2-i;m.scale.setScalar(on?1.25:.45)});
  k.box(.3,.34,.26,.05,0x59ff9a,-3.1,FL+.18,near(1.7)).box(.34,.06,.3,.02,0x2f9a8c,-3.1,FL+.38,near(1.7)).box(.24,.2,.2,.03,0xffb02e,3,FL+.11,near(1.7),{ry:.5}).cyl(.11,.11,.3,0xe8342c,3.35,FL+.16,near(1.55));
  go(63);for(let i=0;i<7;i++)mv(q=>q.box(.34,.04,.1,.01,i%2?0x19e3ff:0xff62c8,.1,0,-.1,{ry:-.75}).box(.34,.04,.1,.01,i%2?0x19e3ff:0xff62c8,.1,0,.1,{ry:.75}),(m,t)=>{const v=Math.max(0,Math.sin(t*3.4-i*.8));m.position.set(-2.4+i*.8,FL+.03+.05*v,near(2.45));m.scale.setScalar(.55+.6*v)})},
 desert(){rim(.55,(x,z,ry,n)=>rk.cyl(.045,.045,.4,n%2?0xe9c98a:0xc99a58,x,-.015,z,{rz:1.5708,ry:ry+.12}));corners((x,z)=>rk.ball(.11,0xfff4dc,x,.01,z,{s:[.95,.8,1]}).ball(.03,DARK,x-.045,.06,z+.09).ball(.03,DARK,x+.045,.06,z+.09));
  for(let r=0;r<3;r++)for(let i=0;i<9;i++)slab(.75,.07,0xc98842,-4.4+i*1.1+(r%2)*.5,[near(1.15),near(1.65),back(.9)][r]+.08*Math.sin(i*2),.12*(i%2?1:-1));
  // watering hole, wind pump, a circling vulture and a dust devil
  go(67);disc(.85,0xf4d08c,-2.1,back(1.65),{w:1.35,d:.8});disc(.68,0x2fc4d8,-2.1,back(1.65),{w:1.35,d:.8,y:.035});for(let i=0;i<2;i++)mv(q=>q.put(new T.RingGeometry(.86,1,20),0xc8f8ff,0,0,0,{rx:-1.5708}),(m,t)=>{const u=(t*.4+i*.5)%1;m.position.set(-2.1,FL+.05,back(1.65));m.scale.set(.1+u*.62,1,.06+u*.38)});
  const palm=(x,z,s)=>{for(let i=0;i<4;i++)k.cyl(.07*s,.09*s,.32*s,i%2?0x9a6b35:0x7e5528,x+.05*i*i*s*.5,FL+(.15+i*.28)*s,z,{rz:-.12*i});for(let i=0;i<6;i++){const a=i*1.05;k.ball(.36*s,i%2?0x3f9a55:0x55b568,x+.24*s+Math.sin(a)*.3*s,FL+1.2*s,z+Math.cos(a)*.3*s,{ry:a,s:[.32,.14,1]})}k.ball(.07*s,0x6b4526,x+.24*s,FL+1.1*s,z+.1*s)};palm(-3.1,back(1.8),1.05);
  for(const e of[-1,1])k.cyl(.03,.045,1.5,0x8a5a3a,2.3+e*.2,FL+.75,back(1.8),{rz:e*.13});for(const y of[.4,.8])k.box(.45-.18*y,.05,.05,.01,0x8a5a3a,2.3,FL+y,back(1.8));k.cyl(.035,.035,.24,0x8a5a3a,2.3,FL+1.53,back(1.7),{rx:1.5708}).cyl(.25,.25,.22,0x7f8fa0,2.95,FL+.11,back(1.5)).cyl(.22,.22,.02,0x2fc4d8,2.95,FL+.22,back(1.5));
  go(70);mv(q=>{for(let i=0;i<6;i++){const a=i*1.047;q.box(.13,.42,.03,.01,i%2?0xfff4dc:0xe8503a,Math.sin(a)*.27,Math.cos(a)*.27,0,{rz:-a,ry:0})}q.ball(.08,GOLD,0,0,.03)},(m,t)=>{m.position.set(2.3,FL+1.55,back(1.6));m.rotation.z=-t*2.1});
  go(71);mv(q=>q.ball(.13,0x3a2b33,0,0,0,{s:[.9,.7,1.7]}).ball(.07,0xff9a8a,0,.04,.24).cyl(0,.03,.1,0xffc23a,0,.02,.33,{rx:1.5708}).box(1.05,.025,.24,.01,0x4d3a44,0,.03,0).box(.24,.025,.2,.01,0x3a2b33,0,.02,-.26),(m,t)=>{const a=t*.75;m.position.set(.4+1.7*Math.cos(a),FL+2.1,back(2)+.45*Math.sin(a));m.rotation.set(0,-a,.28)},'fly');
  go(72);mv(q=>{for(let i=0;i<5;i++)q.ring(.09+.07*i,.035,i%2?0xf0c078:0xd9a45c,.03*Math.sin(i*2),.1+.17*i,0,{rx:1.5708})},(m,t)=>{m.position.set(.6+1.1*Math.sin(t*.45),FL,back(1.3)+.18*Math.cos(t*.7));m.rotation.y=t*7;m.rotation.z=.1*Math.sin(t*3)},1);
  for(let i=0;i<4;i++)k.ring(.2-.02*i,.035,0xfff4dc,1.7+i*.2,FL,near(1.6),{ry:1.5708});k.cyl(.02,.09,.32,0x3f9a55,-2.7,FL+.16,near(1.6)).ball(.17,0x4fae62,-2.7,FL+.14,near(1.6)).ball(.06,0xff62a0,-2.7,FL+.33,near(1.6)).ball(.13,0xb87350,-1.2,FL+.05,near(1.7),{s:[1.4,.7,1]}).ball(.09,0xa4603f,-.95,FL+.04,near(1.6));
  go(74);for(let i=0;i<9;i++)mv(q=>{const c=i%2?0xff8a5a:0x7a3f8a,r=i>6?.1:.135;q.ball(r,c,0,.08,0,{s:[1.35,.75,1]});if(!i){eyes(q,.17,.0,.06,.04);q.box(.02,.02,.2,.004,0xff2b4a,0,.07,.2)}},(m,t)=>{const w=t*.45-i*.082,s=2.4*Math.sin(w),d=Math.cos(w);m.position.set(s,FL,near(2.45)+.2*Math.sin(s*4.2)*1);m.rotation.y=d>0?1.5708:-1.5708;m.scale.setScalar(1-.05*i)})},
 bunker(){rim(.3,(x,z,ry,n)=>rk.box(.15,.03,.17,.005,n%2?0xffc21f:0x1d262e,x,-.03,z,{ry:ry+.0}));corners((x,z)=>rk.cyl(.09,.09,.06,0xcfd8de,x,-.01,z).box(.12,.03,.025,.005,DARK,x,.03,z,{ry:.6}));
  // rug, drain, mouse hole, fan, dripping pipe, siren
  slab(2.5,.95,0xb0483a,-1.5,near(1.25),.03,.02);slab(2.2,.7,0xf0b52c,-1.5,near(1.25),.03,.05);slab(1.95,.48,0xb0483a,-1.5,near(1.25),.03,.08);disc(.3,0x2a3b44,1.9,near(1.45));for(let i=-2;i<3;i++)slab(.04,.42,0x8fa7ae,1.9+i*.1,near(1.45),0,.03);
  go(78);k.box(1.1,.5,.45,.04,0x9a6235,-2.9,FL+.27,back(1.5)).box(1.16,.06,.5,.02,0x7a4e28,-2.9,FL+.54,back(1.5));k.box(.5,.32,.3,.05,0xe0503a,-3,FL+.73,back(1.5)).box(.18,.16,.03,.01,0xffe9c4,-3.08,FL+.74,back(1.34)).cyl(.012,.012,.42,0xcfd8de,-2.78,FL+1.05,back(1.5),{rz:-.3});puffs(2,0xf4f8ff,-2.55,FL+.75,back(1.45),.32,.45);k.cyl(.08,.07,.12,0xffffff,-2.55,FL+.63,back(1.45));
  go(79);k.box(.09,.6,.09,.02,0x55787a,-.18,FL+.3,back(2)).box(.09,.6,.09,.02,0x55787a,.38,FL+.3,back(2)).box(.85,.07,.42,.02,0x55787a,.1,FL+.04,back(2)).box(.75,.75,.16,.04,0x3c5058,.1,FL+.9,back(2)).cyl(.31,.31,.18,0x1d2b32,.1,FL+.9,back(1.97),{rx:1.5708});mv(q=>{for(let i=0;i<4;i++)q.box(.12,.27,.03,.01,0xcfd8de,Math.sin(i*1.571)*.14,Math.cos(i*1.571)*.14,0,{rz:-i*1.571,ry:0});q.ball(.06,0xffc21f,0,0,.02)},(m,t)=>{m.position.set(.1,FL+.9,back(1.84));m.rotation.z=t*4});
  go(80);k.cyl(.16,.18,.1,0x3c5058,1.35,FL+.66,back(1.6)).box(.36,.6,.36,.04,0x64898a,1.35,FL+.3,back(1.6));mv(q=>q.ball(.14,0xff3b2a,0,.05,0,{s:[1,1.2,1]}).box(.3,.09,.05,.01,0xffd8a0,0,.07,.0),(m,t)=>{m.position.set(1.35,FL+.76,back(1.6));m.rotation.y=t*5});
  go(81);const px=Math.min(3.3,X-.55),wz=-6*F,pz=back(1.6),dz=back(1.2);disc(.34,0x3a8fb0,px,dz,{w:1.4});
  k.cyl(.07,.07,pz-wz,0xc9713a,px,FL+.09,(pz+wz)/2,{rx:1.5708}).cyl(.12,.12,.06,0x8a4a22,px,FL+.09,wz+.12,{rx:1.5708}).cyl(.1,.1,.08,0x8a4a22,px,FL+.09,(pz+wz)/2,{rx:1.5708}).ball(.1,0xa85a2a,px,FL+.1,pz).cyl(.07,.07,.75,0xc9713a,px,FL+.45,pz).ball(.1,0xa85a2a,px,FL+.84,pz).cyl(.07,.07,dz-pz,0xc9713a,px,FL+.84,(pz+dz)/2,{rx:1.5708}).ball(.09,0xa85a2a,px,FL+.84,dz).cyl(.06,.08,.16,0x8a4a22,px,FL+.74,dz).ring(.12,.03,0xe8342c,px,FL+.98,(pz+dz)/2,{rx:1.5708}).cyl(.02,.02,.14,0xcfd8de,px,FL+.92,(pz+dz)/2);
  mv(q=>q.ball(.045,0x7fdcff,0,0,0,{s:[1,1.5,1]}),(m,t)=>{const u=t*.7%1;m.position.set(px,FL+.62-.6*u*u,dz)},1);mv(q=>q.put(new T.RingGeometry(.82,1,18),0xbff0ff,0,0,0,{rx:-1.5708}),(m,t)=>{const u=t*.7%1;m.position.set(px,FL+.035,dz);m.scale.set(.05+u*.42,1,.05+u*.28)},1);
  k.box(.34,.04,.2,.01,0xd9a45c,2.9,FL+.04,near(1.6),{ry:.3}).box(.02,.02,.17,.004,0xcfd8de,2.84,FL+.08,near(1.6),{ry:.3}).box(.1,.07,.09,.01,0xffd23a,2.98,FL+.09,near(1.58),{ry:.5});for(let i=0;i<3;i++)k.cyl(.1,.1,.22,TINS[i],.55+i*.25,FL+.11,near(1.65)).cyl(.105,.105,.03,0xdfe6ea,.55+i*.25,FL+.22,near(1.65));
  // Trevor's train set
  const tx=a=>[1.6*Math.cos(a)-.1,near(2.5)+.38*Math.sin(a)];for(let i=0;i<26;i++){const[x,z]=tx(i*.2417);k.box(.07,.03,.24,.008,0x7a4e28,x,FL+.03,z,{ry:Math.atan2(1.6*Math.cos(i*.2417+1.5708),.38*Math.sin(i*.2417+1.5708))+1.5708})}
  go(85);for(let i=0;i<4;i++)mv(q=>{q.box(.2,.14,.3,.04,[0xe0503a,0x2f8fd0,0xf0b52c,0x4fa35a][i],0,.17,0);for(const z of[-.09,.09])q.cyl(.05,.05,.23,DARK,0,.07,z,{rz:1.5708});if(!i)q.cyl(.05,.04,.16,DARK,0,.31,.08).box(.18,.14,.12,.02,0xffe9c4,0,.29,-.08);else if(i===2)q.ball(.07,0x8d86a6,0,.28,0).ball(.04,0xffa8c0,-.05,.35,0).ball(.04,0xffa8c0,.05,.35,0);else q.ball(.075,TINS[i],0,.26,0)},(m,t)=>{let a=t*.9;for(let j=0;j<i;j++)a-=.35/Math.hypot(1.6*Math.sin(a),.38*Math.cos(a));const[x,z]=tx(a),[x2,z2]=tx(a+.02);m.position.set(x,FL+.03,z);m.rotation.y=Math.atan2(x2-x,z2-z)})},
 garden(){rim(.72,(x,z,ry,n)=>{if(n%2)rk.ball(.075,0x6fbf4a,x,-.03,z,{s:[1.5,.5,1.2]});else{const c=[WHITE,0xff8ab8,0xffd23a][n%3];for(let i=0;i<5;i++)rk.ball(.042,c,x+Math.sin(i*1.257)*.06,-.01,z+Math.cos(i*1.257)*.06,{s:[1,.6,1]});rk.ball(.036,n%3===2?0xff8a2a:0xffc21f,x,.01,z)}});corners((x,z)=>rk.cyl(.1,.08,.12,0xc2603c,x,.02,z).ball(.1,0x5cb04a,x,.12,z));
  for(let i=0;i<9;i++)disc(.27,i%2?0xc9bda4:0xb8aa8e,-3.9+i*.98,near(1.05)+.13*Math.sin(i*2.2),{w:1.15,d:.85});
  // vegetable patch, pond with a duck, whirligig, washing line, butterflies, sprinkler
  slab(2.1,1,0x8a5a34,-2.2,back(1.55),0);for(let r=0;r<2;r++)for(let i=0;i<4;i++){const x=-2.95+i*.5,z=back(1.3+r*.5);r?k.ball(.13,0x7fd05a,x,FL+.1,z,{s:[1,.8,1]}).ball(.09,0xb4f07a,x,FL+.17,z):k.cyl(.07,0,.16,0xff8420,x,FL+.05,z).cyl(0,.06,.2,0x4c9a39,x,FL+.2,z)}
  disc(.8,0xb7a98c,.4,back(1.5),{w:1.3,d:.8});disc(.66,0x3fb4e0,.4,back(1.5),{w:1.3,d:.8,y:.035});disc(.12,0x5cb04a,.05,back(1.35),{y:.045});disc(.1,0x5cb04a,.75,back(1.7),{y:.045});
  go(91);mv(q=>q.ball(.13,0xffd21f,0,.09,0,{s:[1,.8,1.3]}).ball(.09,0xffd21f,0,.23,.1).cyl(0,.035,.09,0xff7a1a,0,.22,.21,{rx:1.5708}),(m,t)=>{const a=t*.6;m.position.set(.4+.5*Math.cos(a),FL+.04+.015*Math.sin(t*3),back(1.5)+.27*Math.sin(a));m.rotation.y=-a});
  for(const x of[1.8,3.6])k.cyl(.03,.035,1.15,0x9a6235,x,FL+.57,back(1.6));k.box(1.8,.018,.018,.004,WHITE,2.7,FL+1.1,back(1.6));
  go(93);[[2.1,q=>q.box(.34,.22,.03,.01,0xff62a0,0,-.12,0).box(.14,.14,.03,.01,0xff62a0,-.1,-.27,0).box(.14,.14,.03,.01,0xff62a0,.1,-.27,0).ball(.03,WHITE,-.08,-.12,.02).ball(.03,WHITE,.07,-.18,.02)],[2.68,q=>q.box(.4,.46,.03,.01,0xf4f8ff,0,-.24,0).box(.41,.06,.035,.01,0x2f7dc8,0,-.3,0)],[3.2,q=>q.box(.1,.3,.04,.02,0x2f7dc8,0,-.15,0).box(.2,.1,.04,.02,0x2f7dc8,.05,-.31,0)]].forEach(([x,b],i)=>mv(b,(m,t)=>{m.position.set(x,FL+1.09,back(1.6));m.rotation.x=.3*Math.sin(t*2.4+i)+.12*Math.sin(t*5+i*2)}));
  go(94);k.cyl(.022,.022,.75,0x9a6235,-.75,FL+.37,back(1.2));mv(q=>{for(let i=0;i<5;i++){const a=i*1.257;q.ball(.13,[0xff62a0,0xffd23a,0x2fc4d8,0x7fd05a,0xff8a2a][i],Math.sin(a)*.16,Math.cos(a)*.16,0,{s:[.8,.8,.25]})}q.ball(.05,WHITE,0,0,.04)},(m,t)=>{m.position.set(-.75,FL+.8,back(1.13));m.rotation.z=-t*(2+.8*Math.sin(t*.6))});
  go(95);k.cyl(.05,.07,.12,0x2f7dc8,2.5,FL+.06,near(1.6));flit(5,q=>q.ball(.045,0x8fe0ff,0,0,0),(m,t,i)=>{const u=(t*1.1+i/5)%1,a=t*1.3-u;m.position.set(2.5+Math.sin(a)*u*.7,FL+.14+1.1*u*(1-u)*1.6,near(1.6)+Math.cos(a)*u*.3);m.scale.setScalar(1-u*.5)});
  go(96);flit(1,q=>q.box(.13,.02,.11,.01,0xff8a2a,.09,0,0).box(.13,.02,.11,.01,0xff8a2a,-.08,0,0).ball(.03,DARK,0,.01,.02,{s:[1,1,3]}),(m,t,i)=>{m.position.set(-2+i*1.8+.8*Math.sin(t*.6+i*2),FL+.65+.2*Math.sin(t*2+i),(i===1?near(1.2):back(1.1))+.2*Math.cos(t*.8+i));m.scale.x=.25+.85*Math.abs(Math.sin(t*9+i));m.rotation.y=t*.6+i*2},'fly');
  for(const[x,z]of[[-3.1,near(1.55)],[-2.75,near(1.7)],[3.4,near(1.5)]])k.cyl(.02,.02,.28,0x4c9a39,x,FL+.14,z).ball(.1,0xff8ab8,x,FL+.3,z,{s:[1,.7,1]}).ball(.05,0xffd23a,x,FL+.36,z);
  // Trevor's deckchair and parasol, and a robot mower
  for(let i=0;i<5;i++)k.box(.16,.04,.85,.01,i%2?0xfffaf0:0x2fa8d8,.05+i*.16,FL+.16,near(2.5),{rx:.22});for(const x of[-.05,.79])k.box(.05,.05,1,.01,0x9a6235,x,FL+.16,near(2.5),{rx:.22});
  go(100);slab(2.3,.85,0x8fc257,-1.6,near(2.45));mv(q=>q.box(.36,.16,.44,.08,0xe8503a,0,.14,0).box(.2,.05,.2,.02,DARK,0,.24,-.03).ball(.045,WHITE,-.09,.2,.2).ball(.045,WHITE,.09,.2,.2).cyl(.08,.08,.42,DARK,0,.08,-.1,{rz:1.5708}),(m,t)=>{const v=Math.cos(t*.6);m.position.set(-1.6+.85*Math.sin(t*.6),FL+.03,near(2.45)+.18*Math.sin(t*.3));m.rotation.y=1.5708*Math.max(-1,Math.min(1,v*5))+.05*Math.sin(t*14)})}
 })[id]?.();
 const rm=rk.mesh(true,.004);rm.position.y=.035;H.add(k.mesh(true,.008),rm)}
/* One small thing at a time: either one visitor or one piece of scenery stirs, then everything rests for a while.
   Each piece eases into motion and out again and stops where it is, so nothing jumps. */
function liveLife(dt,still){const on=!!(set.edge&&!still&&set.anim);if(!on){if(liveOn){act=null;for(const l of live)if(l.shy)l.m.visible=false}liveOn=false;return}liveOn=true;if(!act)return;
 act.t+=dt;const a=act.t,L=act.life,e=Math.max(0,Math.min(1,a/1.6,(L-a)/1.6)),k=e*e*(3-2*e);
 for(const l of live){if(l.g!==act.g)continue;l.t+=dt*.55*(l.shy?1:k);l.m.scale.set(1,1,1);l.f(l.m,l.t);if(l.shy==='fly')l.m.position.x+=(1-k)*(a<L/2?-8:8);else if(l.shy)l.m.scale.multiplyScalar(k+.001);l.m.visible=a<L||!l.shy}
 if(a>=L){act=null;edgeT=clock+rnd(6,11)}}
function stir(){const G1=[...new Set(live.map(l=>l.g))].filter(g=>g!==lastAct);if(G1.length&&Math.random()<.6){lastAct=G1[Math.random()*G1.length|0];act={g:lastAct,t:0,life:rnd(7,9)}}else invite()}
/* More visitors. line = a procession, chase = the last one is after the others, pop = up out of the ground, glide = slides along */
const cheese=(k,x,y,z)=>k.cyl(.17,.17,.13,0xffd23a,x,y,z,{s:[1,1,.75]}).ball(.035,0xe09a1a,x-.07,y+.05,z+.1).ball(.03,0xe09a1a,x+.07,y+.02,z+.11);
const ratOn=(k,y)=>{k.ball(.17,0x8d86a6,0,y+.16,-.02,{s:[.9,1.1,1]}).ball(.13,0x9d96b6,0,y+.4,.08).ball(.085,0xffa8c0,-.11,y+.52,.04,{s:[1,1,.4]}).ball(.085,0xffa8c0,.11,y+.52,.04,{s:[1,1,.4]}).ball(.03,0xff6f91,0,y+.38,.22);eyes(k,y+.44,.18,.055,.042)};
const henny=(k,s,c)=>{k.ball(.2*s,c,0,.25*s,0,{s:[.9,.9,1.2]}).ball(.12*s,c,0,.47*s,.14*s).cyl(0,.045*s,.11*s,0xff9a1f,0,.46*s,.28*s,{rx:1.5708}).cyl(0,.11*s,.22*s,c,0,.36*s,-.24*s,{rx:-.7});if(s>.7)k.ball(.045,0xe8342c,0,.6,.1).ball(.045,0xe8342c,0,.61,.17).ball(.035,0xe8342c,0,.38,.25);for(const e of[-1,1])k.cyl(.018*s,.018*s,.14*s,0xff9a1f,e*.07*s,.06*s,0).ball(.03*s,DARK,e*.06*s,.5*s,.23*s)};
Object.assign(GUESTS,{
 thief:k=>{GUESTS.rat(k);cheese(k,0,.52,-.02)},
 skater:k=>{k.box(.26,.045,.7,.02,0xff35b5,0,.13,0);for(const z of[-.22,.22])k.cyl(.055,.055,.26,0xffe03a,0,.06,z,{rz:1.5708});ratOn(k,.14);k.box(.27,.05,.05,.01,0xe8342c,0,.6,.02)},
 rider:k=>{k.box(.34,.06,.66,.03,0x19e3ff,0,.2,0).ball(.07,0xff62c8,0,.13,.2).ball(.07,0xff62c8,0,.13,-.2);ratOn(k,.23)},
 tinrat:k=>{k.cyl(.17,.17,.5,0xe0503a,0,.2,0,{rx:1.5708}).cyl(.175,.175,.04,0xdfe6ea,0,.2,.26,{rx:1.5708});ratOn(k,.32)},
 hen:k=>henny(k,1,0xc9713a),chick:k=>henny(k,.55,0xffdf4a),
 cat:k=>{k.ball(.17,0x7a68b8,0,.26,0,{s:[.85,.95,1.7]}).ball(.15,0x7a68b8,0,.45,.27).cyl(0,.06,.14,0x7a68b8,-.08,.6,.26).cyl(0,.06,.14,0x7a68b8,.08,.6,.26).cyl(.03,.045,.5,0x7a68b8,0,.5,-.32,{rx:-.3}).ball(.03,0xff8ab8,0,.42,.42);for(const x of[-.08,.08])for(const z of[-.16,.16])k.cyl(.035,.04,.18,0x7a68b8,x,.09,z);eyes(k,.49,.38,.06,.045,0xd8ff5a)},
 imp:k=>{k.box(.24,.24,.2,.07,0xc01f86,0,.24,0).ball(.18,0x9ad02a,0,.5,.03).cyl(0,.06,.26,0x9ad02a,-.22,.54,0,{rz:1.3}).cyl(0,.06,.26,0x9ad02a,.22,.54,0,{rz:-1.3}).box(.16,.03,.04,.01,DARK,0,.42,.19).cyl(.035,.02,.34,0x7a5230,.2,.45,.12,{rx:.6});for(const e of[-1,1])k.box(.09,.13,.13,.03,0x4a2f1c,e*.07,.07,.02);eyes(k,.54,.16,.075,.055,0xfff0a0)},
 snail:k=>{k.ball(.13,0xe9c98a,0,.08,.04,{s:[.8,.55,2.4]}).ball(.21,0xff8a5a,0,.26,-.06,{s:[.7,1,1]}).ring(.12,.035,0xffd0a0,.14,.26,-.06,{ry:1.5708}).ring(.12,.035,0xffd0a0,-.14,.26,-.06,{ry:1.5708});for(const e of[-1,1])k.cyl(.012,.015,.18,0xe9c98a,e*.05,.23,.3).ball(.04,WHITE,e*.05,.33,.3).ball(.02,DARK,e*.05,.33,.335)},
 ghosty:k=>{ghost(k,.24,.62,0xd8ffe8);boo(k,.42,.22)},
 mole:k=>{k.ball(.2,0x5a4152,0,.24,0,{s:[1,1.5,1]}).ball(.07,0xff8ab8,0,.36,.2).ball(.065,0xffb8c8,-.17,.2,.12).ball(.065,0xffb8c8,.17,.2,.12).cyl(.21,.21,.07,0xffc21f,0,.52,0).ball(.17,0xffc21f,0,.54,0,{s:[1,.7,1]}).ball(.05,0xfff4c8,0,.56,.17);eyes(k,.43,.15,.07,.035)},
 worm:k=>{k.ball(.13,0xff8a9a,0,.1,0).ball(.13,0xff9aa8,.02,.26,0).ball(.14,0xff8a9a,0,.43,.02).box(.1,.02,.03,.005,DARK,0,.38,.15);eyes(k,.49,.11,.055,.045)},
 mound:k=>{k.ball(.3,0x7a4e34,0,-.02,0,{s:[1.15,.42,.9]});for(let i=0;i<5;i++)k.ball(.055,0x5f3b28,Math.sin(i*1.3)*.3,.04,Math.cos(i*1.3)*.22)},
 scorpion:k=>{k.ball(.14,0xb0392b,0,.12,0,{s:[1,.65,1.6]});for(let i=0;i<4;i++)k.ball(.06-.006*i,0xc94a38,0,.17+.13*i,-.25-.05*Math.sin(i*1.2));k.cyl(0,.045,.13,0xffd23a,0,.63,-.18,{rx:1.1});for(const e of[-1,1]){k.cyl(.025,.03,.24,0xb0392b,e*.17,.12,.24,{rx:1.3,rz:-e*.5}).ball(.085,0xc94a38,e*.22,.14,.38,{s:[.8,.7,1.3]});for(let i=0;i<3;i++)k.cyl(.015,.015,.2,0x7f281e,e*.17,.07,-.12+.12*i,{rz:e*1})}eyes(k,.21,.19,.05,.035)},
 ostrich:k=>{k.ball(.21,0x3a2b33,0,.52,-.04,{s:[.95,.85,1.2]}).cyl(.035,.05,.5,0xffb8a0,0,.8,.18,{rx:.15}).ball(.085,0xffb8a0,0,1.08,.23).cyl(0,.045,.14,0xffb02e,0,1.06,.35,{rx:1.5708}).ball(.13,WHITE,0,.6,-.3);for(const e of[-1,1])k.cyl(.022,.025,.42,0xffb8a0,e*.08,.2,0).ball(.05,0xff9a8a,e*.08,.02,.05,{s:[1,.5,1.5]}).ball(.032,DARK,e*.06,1.11,.29)},
 bot:k=>{k.box(.42,.3,.5,.09,0xf4f8ff,0,.26,0).box(.36,.05,.4,.02,0xff62c8,0,.43,0).box(.3,.12,.04,.02,0x17123f,0,.28,.25).ball(.035,0x59ff9a,-.07,.28,.28).ball(.035,0x59ff9a,.07,.28,.28).cyl(.012,.012,.36,0x5b61a8,-.15,.6,-.16).box(.14,.09,.02,.005,0xffb02e,-.08,.74,-.16);for(const e of[-1,1])for(const z of[-.15,.15])k.cyl(.08,.08,.06,DARK,e*.21,.08,z,{rz:1.5708})}});
Object.assign(CAST,{
 scrap:'peek:rat roll:tyre run:rat glide:skater line:thief+rat chase:thief+cat',
 camp:'peek:owl hop:frog roll:hedgehog chase:hen+imp slow:snail line:imp+imp',
 grave:'hands hands peek:skelly fly:bat roll:pumpkin drift:ghosty run:cat pop:worm line:ghosty+ghosty',
 neon:'peek:robot fly:drone drive:hover glide:rider run:bot chase:rider+bot',
 desert:'peek:meerkat roll:weed run:lizard run:scorpion chase:lizard+ostrich line:meerkat+meerkat',
 bunker:'peek:rat run:rat roll:tin run:thief glide:tinrat chase:thief+hen line:rat+rat',
 garden:'peek:gnome run:lizard roll:weed line:hen+chick+chick+chick pop:mole slow:snail chase:thief+hen'});
function visitor(kind,who,e,X,Z,add,up){const lane=Z+(kind==='chase'||kind==='glide'?rnd(.85,1):rnd(.62,.85)),names=who.split('+');
 if(kind==='pop'){const P=new T.Group,m=guest(who),d=guest('mound'),x=rnd(-X+1,X-1);P.add(m,d);add(P,6,(u,t)=>{const b=up(u,.06),two=u<.5?u*2:u*2-1,k=up(two,.16);P.position.set(x,FL,lane);m.rotation.x=-.4;d.scale.setScalar(b+.01);m.position.y=-.95+.95*k*b;m.rotation.y=.9*Math.sin(t*2.6)*(u<.5?1:-1)});return}
 const gap=kind==='chase'?1.25:.8,n=names.length,P=new T.Group;P.position.set(0,FL,lane);P.rotation.x=-.42;const G1=names.map(w=>{const q=new T.Group;q.add(guest(w));P.add(q);return q}),run=kind==='chase'||kind==='run',tail=(n-1)*gap,D=2*(X+3.2)+tail,life={line:11+n*.5,chase:7.5,glide:6,slow:18,drift:11}[kind];
 add(P,life,(u,t)=>{G1.forEach((q,i)=>{q.position.set(-e*(X+3.2)+e*(u*D-i*gap),.06,0);q.rotation.set(0,1.5708*e,0);q.scale.setScalar(.82);const f=kind==='chase'?13:8,s=Math.sin(t*f+i*1.3);
  if(kind==='glide'){q.rotation.z=.1*Math.sin(t*4);q.position.y+=u>.45&&u<.55?.14*Math.sin((u-.45)/.1*3.14):0}
  else if(kind==='slow'){q.scale.z=.82*(1+.1*Math.sin(t*2.4))}
  else if(kind==='drift'||names[i]==='ghosty'){q.position.y+=.2+.12*Math.sin(t*2.4+i);q.rotation.z=.1*Math.sin(t*2+i);q.rotation.y=1.5708*e*(.3+.25*Math.sin(t))}
  else{q.position.y+=.045*Math.abs(s);q.rotation.z=.06*s;if(kind==='chase'&&i===n-1)q.position.x+=e*.28*Math.sin(t*2.2)}})})}
function clearEdge(){if(edge)for(const g of guests)edge.remove(g.m);guests=[]}
function invite(){const id=lookId(W),L=CAST[id].split(' '),[kind,who='']=L[Math.random()*L.length|0].split(':'),X=BW/2+.25,Z=BH/2+.25,e=Math.random()<.5?1:-1,add=(m,life,f)=>{m.visible=false;edge.add(m);guests.push({m,t:0,life,f})},up=(u,a=.14)=>{const k=u<a?u/a:u>1-a?(1-u)/a:1;return k*k*(3-2*k)};
 if(guests.some(g=>g.kind===kind+who)||G.story&&kind==='peek')return;const n0=guests.length;
 if(['line','chase','glide','slow','drift','pop'].includes(kind))visitor(kind,who,e,X,Z,add,up);else
 if(kind==='hands'){const spot=Math.random(),side=spot<.4?0:spot<.8?1:2,at0=side?rnd(-Z+1,Z-1):rnd(-X+.9,X-.9),creep=rnd(.4,.9)*e,c=GLOVE[id];
  for(const s of[-1,1]){const m=hand(c,s<0),P=new T.Group;P.add(m);P.rotation.y=side===0?0:side===1?1.5708*e:Math.PI;
   add(P,5.2,(u,t)=>{const k=up(u,.1+.03*(s+1)),step=Math.max(0,Math.min(1,(u-.25)/.5)),w=at0+creep*step+s*.27+.05*Math.sin(t*7+s)*(step>0&&step<1?1:0);m.position.y=-.02-.75*(1-k)+(step>0&&step<1?.05*Math.abs(Math.sin(t*7+s*1.5)):0);
    if(side===0)P.position.set(w,0,Z);else if(side===1)P.position.set(X*e,0,w);else P.position.set(w,0,-Z);m.userData.f.rotation.x=(step<=0||step>=1)?.28*Math.max(0,Math.sin(t*13+s)):0})}}
 else if(kind==='peek'){const m=guest(who),x=rnd(-X+.6,X-.6);add(m,4.2,(u,t)=>{const k=up(u,.12);m.position.set(x,-1.05+.95*k+.02*Math.sin(t*6),-Z-.42);m.rotation.y=.75*Math.sin(Math.max(0,u-.2)*11)*(u<.8?1:0);m.scale.setScalar(1.15)})}
 else{const back=kind==='fly'||Math.random()<.3,z=back?-Z-1.1:Z+rnd(.6,.95),from=-e*(X+3.2),m=guest(who),P=new T.Group;P.add(m);let L2=null;if(who==='bat'){L2=[guest('wing'),guest('wing')];L2[1].scale.x=-1;P.add(...L2)}
  const life={roll:8,run:5,hop:7.5,fly:7.5,drive:5.5}[kind];add(P,life,(u,t)=>{const x=from+e*u*2*(X+3.2);P.position.set(x,-.36,z);
   if(kind==='roll'){m.rotation.z=-x/.3;P.position.y=-.06+(who==='weed'?.35*Math.abs(Math.sin(t*3.2)):.05*Math.abs(Math.sin(t*5)))}
   else if(kind==='run'){P.rotation.y=1.5708*e;P.position.y+=.05*Math.abs(Math.sin(t*22));m.rotation.y=.16*Math.sin(t*22)}
   else if(kind==='hop'){P.rotation.y=1.5708*e;const h=t*1.6%1;P.position.y+=h<.6?.5*Math.sin(h/.6*3.14):0;P.scale.setScalar(1.3)}
   else if(kind==='drive'){P.rotation.y=e>0?0:Math.PI;P.position.y=-.02+.04*Math.sin(t*8);P.rotation.z=.06*Math.sin(t*5)}
   else{P.position.y=.95+.28*Math.sin(t*2.6);P.rotation.z=.12*Math.sin(t*3);if(L2){const a=.7*Math.sin(t*17);L2[0].rotation.z=a;L2[1].rotation.z=-a}else m.rotation.x=.12}})}
 for(let i=n0;i<guests.length;i++)guests[i].kind=kind+who}
function edgeLife(dt,still){if(!edge)return;liveLife(dt,still);edge.rotation.y=va;const on=set.edge&&!still&&set.anim&&!cine;if(!on){if(guests.length)clearEdge();return}
 if(clock>edgeT&&!act&&!guests.length){edgeT=clock+rnd(1,2);stir()}
 for(let i=guests.length;i--;){const g=guests[i];g.t+=dt;const u=g.t/g.life;if(u>=1){edge.remove(g.m);guests.splice(i,1);if(!guests.length)edgeT=clock+rnd(6,11);continue}g.f(u,g.t);g.m.visible=true}}
function scenery(id,D){const w={scrap:3,camp:1,grave:2}[id]??id,g=new T.Group,k=new Kit,add=(m,x,z,ry=0,s=1)=>{m.position.set(x,0,z);m.rotation.y=ry;m.scale.setScalar(s);g.add(m)};
 const floor=new T.Mesh(new T.PlaneGeometry(60,60),flatToon(D.ground));floor.rotation.x=-1.5708;floor.position.y=-.36;floor.receiveShadow=true;g.add(floor);
 const F=BW>6?1.3:1;k.box((BW+.5)/F,.3/F,(BH+.5)/F,.12,D.rim,0,-.19/F,0);g.scale.setScalar(F);floor.position.y=-.36/F;
 const Y=-.35;
 if(w===0||w===3){for(let i=0;i<9;i++)k.box(.09,.02,rnd(.8,2),.005,0x8f3fc0,(i%2?1:-1)*rnd(3.4,5),Y,-6+i*1.5,{ry:rnd(-.5,.5)});
  for(const[x,z,n]of[[-3.3,-5,3],[-2.3,-5.6,2],[3.9,1,1]])for(let i=0;i<n;i++)k.ring(.34,.17,0x2b2730,x+i*.06,-.2+i*.3,z,{rx:1.5708});
  for(const[x,z,c]of[[.2,-5.3,0x2f9a8c],[1,-5.5,0xe8342c],[-4,3.6,0x2f9a8c]])k.cyl(.33,.33,.95,c,x,.12,z).cyl(.35,.35,.06,0x4a2358,x,.3,z).cyl(.35,.35,.06,0x4a2358,x,-.05,z);
  k.cyl(.17,.2,1.7,0x3f8f4a,3,.45,-5.2).cyl(.12,.12,.5,0x3f8f4a,3.35,.5,-5.2,{rz:1.57}).cyl(.11,.12,.6,0x3f8f4a,3.6,.75,-5.2).cyl(.1,.1,.4,0x3f8f4a,2.7,.8,-5.2,{rz:1.57}).cyl(.1,.1,.45,0x3f8f4a,2.52,1,-5.2);
  for(const[x,z]of[[3.75,-3.6],[-3.8,1.2],[3.8,2.6],[-3.7,-2.5]])k.box(.36,.05,.36,.02,0xe8501e,x,-.32,z).cyl(.03,.14,.42,0xff6a24,x,-.1,z).cyl(.085,.11,.1,WHITE,x,-.08,z);
  for(let i=0;i<5;i++)k.box(.5,.28,.26,.04,[0xe8342c,0x2874e6,0xffd23a,0x35a85a,0xff8a2a][i],-3+i*1.5,-.2,4.5+(i%2)*.4,{ry:i*.9})}
 if(w===1){const tree=(x,z,s)=>{k.cyl(.1*s,.14*s,.6*s,0x6b4526,x,Y+.3*s,z);[0,1,2].forEach(i=>k.cyl(0,(.62-.14*i)*s,.75*s,i%2?0x5a2fa8:0x46228c,x,Y+(.75+.38*i)*s,z))};
  tree(-3.4,-5.2,1.3);tree(3.6,-5.4,1.5);tree(2.5,-6.2,1.1);tree(-4.2,-3.4,.9);tree(4.2,-2.9,.9);tree(-4,4.4,.8);tree(4.1,4.6,.9);
  k.cyl(0,1,1.5,0xd9367f,-1.1,.4,-5.6).cyl(.03,.03,.7,0x4a2f1c,-1.1,1.4,-5.6).box(.5,.28,.03,.01,0xb3261e,-.83,1.6,-5.6).box(.3,.6,.1,.02,0x3b2414,-1.1,0,-4.92,{rx:-.55});
  for(let i=0;i<7;i++)k.cyl(0,.11,.6,0x8a5a30,.3+i*.24,-.05,-5.1+Math.sin(i)*.05);
  for(let i=0;i<26;i++){const e=i%2?1:-1,x=e*rnd(3.6,6),z=rnd(-4,6);k.cyl(0,.06,.24,0x7a3fd0,x,Y+.1,z).cyl(0,.05,.18,0xff5cc4,x+.08,Y+.08,z+.04)}
  for(const[x,z]of[[-3.8,-1],[3.9,.6],[-3.9,2.4],[1,4.6]])k.ball(.24,0xb7b3a5,x,Y+.08,z,{s:[1.2,.8,1]}).ball(.14,0xa09c8e,x+.26,Y+.05,z+.1)}
 if(w===2){const grave=(x,z,ry)=>k.box(.55,.7,.18,.08,0x2f6a78,x,Y+.3,z,{ry}).cyl(.27,.27,.18,0x2f6a78,x,Y+.65,z,{rx:1.57,rz:0,ry:0}).box(.06,.3,.2,.01,0x1c4554,x,Y+.5,z).box(.2,.06,.2,.01,0x1c4554,x,Y+.56,z);
  grave(-1.5,-4.7,0);grave(0,-5.1,.1);grave(1.5,-4.7,-.1);grave(-4,.4,.4);grave(4,-1.6,-.4);grave(-3.9,-2.6,.3);grave(4,2.4,-.3);
  for(const e of[-1,1]){const x=e*3.3,z=-5.4;k.cyl(.12,.22,1.9,0x1a3d50,x,.6,z).cyl(.03,.09,1.2,0x1a3d50,x-e*.4,1.6,z,{rz:e*.9}).cyl(.03,.08,1,0x1a3d50,x+e*.35,1.5,z,{rz:-e*.7}).cyl(.02,.05,.6,0x1a3d50,x-e*.75,1.9,z+.1,{rz:e*.1})}
  for(let i=0;i<19;i++)k.cyl(.03,.03,.7,0x2b5c6c,-4.5+i*.5,-.02,-6.3).cyl(0,.05,.14,0x2b5c6c,-4.5+i*.5,.38,-6.3);k.box(9.2,.05,.05,.01,0x2b5c6c,0,.2,-6.3).box(9.2,.05,.05,.01,0x2b5c6c,0,-.14,-6.3);
  pump(k,.24,-3.75,-.1,3.7);pump(k,.18,-3.4,-.17,4.3);pump(k,.26,3.7,-.1,4.2);
  for(let i=0;i<5;i++)k.ball(.5,0x14405a,-4.6+i*2.3,-.42,-5.7+(i%2),{s:[2.4,.35,1]})}
 if(id==='neon')neonCity(k,Y);if(id==='desert')desertLand(k,Y);if(id==='bunker')bunkerLand(k,Y);if(id==='garden')gardenLand(k,Y);
 dressing(typeof id==='number'?'scrap':id,g,F);g.add(k.mesh(true,.035));return g}

function badge(t,s,c){const e=document.createElement('canvas');e.width=e.height=96;const x=e.getContext('2d');x.lineJoin='round';x.beginPath();x.arc(48,48,43,0,7);x.fillStyle=s?'#1c1c26':'#fffaf0';x.fill();x.lineWidth=7;x.strokeStyle=c;x.stroke();x.fillStyle=s?'#fff':'#1c1c26';
 const P={z:'M48 20c-15 0-24 10-24 24 0 8 3 12 8 15v12h9v-8h4v8h6v-8h4v8h9V59c5-3 8-7 8-15 0-14-9-24-24-24zM38 40a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM58 40a6 6 0 1 1 0 12 6 6 0 0 1 0-12z',p:'M48 22a11 11 0 0 1 7 19c5 9 6 17 11 24H30c5-7 6-15 11-24a11 11 0 0 1 7-19zM28 67h40v7H28z',r:'M28 24h9v7h6v-7h10v7h6v-7h9v17l-7 5v16h-26V46l-7-5zM27 65h42v9H27z',n:'M34 74c0-16 13-18 12-28l-12 6-7-8 13-14 2-9 8 6c14 3 20 16 19 47z',b:'M48 18a6 6 0 0 1 4 10c9 7 14 15 11 23-1 4-5 7-7 12h-16c-2-5-6-8-7-12-3-8 2-16 11-23a6 6 0 0 1 4-10zM29 66h38v8H29z',q:'M22 30l12 14 5-20 9 18 9-18 5 20 12-14-8 34H30zM29 67h38v7H29z',k:'M44 16h8v7h7v8h-7v7c14-6 24 2 20 12-2 5-7 8-8 14H32c-1-6-6-9-8-14-4-10 6-18 20-12v-7h-7v-8h7zM30 67h36v8H30z'};
 x.fill(new Path2D(P[t]),t==='z'?'evenodd':'nonzero');const tx=new T.CanvasTexture(e);tx.encoding=T.sRGBEncoding;const m=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,transparent:true}));m.scale.setScalar(.5);m.renderOrder=5;return m}
let view=0,va=0,scen=null; // which side sits at the bottom of the screen, and how far the board has turned
const rest=s=>{const near=s===view;return(W===3?(near?Math.PI-.3:-.12):near?(W?-.85:Math.PI-.55):-.3)+(view?Math.PI:0)};
const cache={};
function makePiece(p,q){const lt=p.lt||p.t,ls=p.ls??p.s,odd=W===3&&ls&&foe,[aw,as]=AR[ls],key=''+aw+lt+as+(odd||''),M=cache[key]||(cache[key]=odd?larger(FOES[foe].build(lt),lt==='p'?1.28:1.16):build[aw](lt,as));const g=new T.Group,inn=new T.Group,body=M.body.clone();inn.add(body);let arm=null;if(M.arm){arm=M.arm.clone();inn.add(arm)}const fid=new T.Group;fid.add(inn);g.add(fid);let rg=null;if(M.rig){rg={car:M.rig==='car',b:{},p:{},w:[],at:null,roll:0};body.traverse(n=>{if(n.name==='wheel')rg.w.push(n);else if(n.name)rg.p[n.name]=n})}
 const ek=(cache.eyes||(cache.eyes=(()=>{const g=new T.Group,m=new T.MeshBasicMaterial({color:lin(0xffe23a)}),d=new T.MeshBasicMaterial({color:lin(0x120c05)});for(const x of[-.12,.12]){const a=new T.Mesh(new T.SphereGeometry(.09,12,8),m);a.position.set(x,.5,.2);a.scale.set(1,.75,.6);const b=new T.Mesh(new T.SphereGeometry(.04,8,8),d);b.position.set(x,.5,.25);g.add(a,b)}return g})())).clone();ek.visible=false;g.add(ek);
 const c=['#ff7414','#16b4e8','#6fb92c','#ff8a2a','#3fc494','#ff8420','#2aa8ff','#ff3fb0'][AR[p.s][0]*2+AR[p.s][1]],bd1=W===3&&p.s&&foe?FOES[foe].badge:c,bd=badge(S&&S.md==='swap'?SWAP[p.t]:p.t,p.s,bd1);dyn.add(bd);if(p.t==='z')inn.traverse(n=>{if(n.isMesh&&n.material!==ink&&n.material.color){const a=n.material,b=a.clone();b.onBeforeCompile=a.onBeforeCompile;b.customProgramCacheKey=a.customProgramCacheKey;b.color=lin(0x86e86a);n.material=b}});
 g.position.copy(at(q));g.rotation.y=rest(p.s);dyn.add(g);const o={g,fid,inn,arm,ek,bd,ls,t:p.t,s:p.s,rg,h:M.h,ph:Math.random()*6,dark:false};objs.set(p.id,o);return o}
function drop(o,id){dyn.remove(o.g,o.bd);if(o.tag)dyn.remove(o.tag);o.bd.material.map.dispose();o.bd.material.dispose();if(objs.get(id)===o)objs.delete(id)}

/* Moves the parts of a full model: arms and head follow the attack moves, wheels roll with the distance travelled. */
function pose(o,still){const r=o.rg,p=r.p,a=o.arm.rotation.x,w=still?0:clock+o.ph,P=o.g.position,to=(j,x,y,z)=>{if(!j)return;const e=j.rotation,v=o.j&&o.j[j.name]||o.fj&&o.fj[j.name],b=r.b[j.name]||(r.b[j.name]=Object.assign(j.position.clone(),{s:j.scale.x})),k=v?.6:.35;if(v){x=v.x||0;y=v.y||0;z=v.z||0}else{e.y%=6.2832;if(e.y>3.1416)e.y-=6.2832;else if(e.y<-3.1416)e.y+=6.2832}e.x+=(x-e.x)*k;e.y+=((y||0)-e.y)*k;e.z+=((z||0)-e.z)*k;j.position.set(b.x,b.y+(v&&v.dy||0),b.z+(v&&v.dz||0));j.scale.setScalar(b.s*(v&&v.s||1))};
 const d=r.at?Math.min(.5,r.at.distanceTo(P)):0;(r.at||(r.at=new T.Vector3)).copy(P);const cheer=(o.win||o.wave)&&!still;
 if(r.car){to(p.yaw,0,busy||o.win||o.s!==view?0:-2.2);r.go=(r.go||0)*.86+Math.min(1,d*14)*.14;for(const q of r.w)q.rotation.x+=d/q.userData.r+(a<-.1?.5:0);if(p.key){const v=o.fj&&o.fj.key;if(v)p.key.rotation.z=v.z;else p.key.rotation.z+=still?0:.03+.4*r.go}
  to(p.chassis,cheer?-.45-.12*Math.sin(w*9):-.55*r.go+Math.min(0,a*.42)+.012*Math.sin(w*31));const n=o.t==='n'?1:.45;to(p.head,n*(a*.42+.07*Math.sin(w*2.1)+.3*r.go),o.t==='n'?.16*Math.sin(w*.9):0,.05*Math.sin(w*1.4))}
 else{to(p.yaw,0,busy||o.win||o.s!==view?0:-2.2);const g=Math.min(1,d*14),b=Math.sin(w*1.7),up=cheer?-1.9+.35*Math.sin(w*9):0;const L='pnb'.includes(o.t),swing=g*Math.sin(clock*18),big=Math.max(-1.9,Math.min(.45,a*(o.t==='b'?1:1.5))),small=Math.max(-1.1,Math.min(.35,a*.7)),q=o.t==='n'?.25:.5;
  if(o.shrug){to(p.armR,-.5,0,-1.1);to(p.armL,-.5,0,1.1)}else to(p.armR,up||(L?small:big)+.09*b-q*swing,0,-.05*b);if(!o.shrug)to(p.armL,(up&&o.t==='b'?up*.5:up)||(L?big:small)-.09*b+q*swing,0,.05*b);to(p.mount,-.3*g+a*.25+.07*Math.sin(w*2.3)+(cheer?-.25:0),.1*Math.sin(w*1.2),0);to(p.head,a*.16+.05*Math.sin(w*1.7+1),.2*Math.sin(w*.8),.06*Math.sin(w*1.1))}}

const ringG=new T.RingGeometry(.36,.46,28),dotG=new T.CircleGeometry(.15,20),mat=c=>new T.MeshBasicMaterial({color:lin(c),transparent:true,opacity:.95,depthWrite:false});
const goG=new T.CircleGeometry(.2,24),goE=new T.CircleGeometry(.27,24),hitG=new T.RingGeometry(.33,.47,32),hitE=new T.RingGeometry(.29,.51,32),mEdge=mat(0x170826),mUnder=new T.MeshBasicMaterial({color:lin(0xc6ff3a),transparent:true,opacity:.6,depthWrite:false});
const mGo=mat(0xc6ff3a),mHit=mat(0xff2d1e),mSel=mat(0xffffff),mLast=new T.MeshBasicMaterial({color:lin(0xffffff),transparent:true,opacity:.35,depthWrite:false}),mCur=mat(0xffe03a);
const flat=(g,m,q,y=.03)=>{const o=new T.Mesh(g,m);o.rotation.x=-1.5708;o.position.copy(at(q));o.position.y=y;o.renderOrder=1;return o};
const curM=flat(new T.RingGeometry(.4,.5,4,1,.785),mCur,0,.04);curM.visible=false;scene.add(curM);
const tileG=softBox(.97,.16,.97,.05);
let spin=[];const swirl=q=>{const g=[];for(let a=0;a<3;a++)for(let i=0;i<12;i++){const u=i/12,f=(r,e)=>[Math.cos(a*2.094+u*3+e)*r,Math.sin(a*2.094+u*3+e)*r,0],r1=.38-.32*u,r2=.38-.32*(u+1/12),A=f(r1,0),B=f(r1,.3),C=f(r2,.25),E=f(r2,.52);g.push(...A,...B,...C,...B,...E,...C)}const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(g,3));const m=mat(0x59ff9a);m.side=T.DoubleSide;const o=flat(G,m,q,.05);spin.push(o);return o};
function setup(w){spin=[];epoch++;cine=null;rush=false;delete document.body.dataset.fight;tw.length=0;bits.forEach(b=>b.m.parent&&b.m.parent.remove(b.m));bits.length=0;W=w;crowdOff();document.body.dataset.w=w;dyn.clear();objs.clear();blkMesh=[null,null];land(w)}
/* The board and everything round it; can be swapped in the middle of a match */
function land(w){spin=[];const D=lookFor(w);if(world){scene.remove(world);scen&&scen.traverse(n=>n.geometry&&n.geometry.dispose())}live=[];liveOn=true;act=null;U.neon.value=lin(D.neon);U.streak.value=D.streak;guests=[];edge=new T.Group;
 scene.background=lin(D.ground);hemi.color=lin(D.sky);hemi.intensity=D.hemi*1.05;sun.color=lin(D.sun);sun.intensity=D.dir*1.25;
 world=new T.Group;scen=scenery(lookId(w),D);world.add(scen,edge);tiles=[];for(let q=0;q<BW*BH;q++){const m=new T.Mesh(tileG,tileToon(D.tiles[((q/BW|0)+q%BW)%2]));m.position.copy(at(q));m.position.y=-.08;m.receiveShadow=true;world.add(m);tiles.push(m)}
 if(holes())tun(S).forEach(q=>{const k=new Kit;k.put(new T.CylinderGeometry(.44,.46,.16,24,1,true),0x6a35c9,0,.05,0).ring(.42,.05,0x59ff9a,0,.12,0,{rx:1.5708});const m=k.mesh();m.position.copy(at(q));world.add(m,flat(new T.CircleGeometry(.4,24),mat(0x1b0b3a),q,.035),swirl(q))});
 scene.add(world);layFloor()}
function sync(){for(const[id,o]of[...objs]){const q=S.b.findIndex(p=>p&&p.id===id);if(q<0||S.b[q].t!==o.t||S.b[q].s!==o.s)drop(o,id)}
 S.b.forEach((p,q)=>{if(!p)return;let o=objs.get(p.id)||makePiece(p,q);o.g.position.copy(at(q));o.g.rotation.set(0,rest(p.s),0);o.inn.rotation.set(0,0,0);o.inn.position.set(0,0,0);o.inn.scale.set(1,1,1);if(o.arm)o.arm.rotation.set(0,0,0);o.j=null;o.g.visible=true;o.inn.visible=true});
 S.blk.forEach((q,i)=>{if(q<0&&blkMesh[i]){dyn.remove(blkMesh[i]);blkMesh[i]=null}else if(q>=0&&!blkMesh[i])blkMesh[i]=barrier(q)});shade()}
function barrier(q){const k=new Kit;for(const e of[-1,1])k.box(.13,.13,.95,.04,0x8a5a30,0,.3,0,{ry:e*.78,rx:.5}).box(.13,.13,.95,.04,0xa56e3c,0,.3,0,{ry:e*.78,rx:-.5});k.box(.6,.3,.08,.04,0xffc92e,0,.42,.32).box(.12,.12,.1,.02,0xb3261e,-.16,.42,.33,{rz:.78}).box(.12,.12,.1,.02,0xb3261e,.16,.42,.33,{rz:.78});const m=k.mesh();m.position.copy(at(q));dyn.add(m);return m}
const fog=()=>foggy(W,G.md,G.fog),eyesOf=()=>solo()?G.side:G.mode==='pass'?view:0;
function shade(){lit=over||!fog()?null:lights(S,eyesOf());const D=lookFor(W),dk=D.dk;tiles.forEach((m,q)=>{const on=!lit||lit.has(q);m.material.color=lin((on?D.tiles:dk)[((q/BW|0)+q%BW)%2])});if(S.lifts)upstairs();
 S.b.forEach((p,q)=>{if(p)hide(objs.get(p.id),p.s!==eyesOf()&&lit&&!lit.has(q))});dress()}
function hide(o,d){if(o){o.dark=!!d;o.inn.visible=!d;o.ek.visible=!!d}}

/* ---------- Animation ---------- */
let SC=scene;const tw=[],bits=[],turnQ=new T.Quaternion,turnE=new T.Euler;
const ez={io:t=>t<.5?2*t*t:1-(2-2*t)**2/2,in:t=>t*t,out:t=>1-(1-t)**2,back:t=>1+2.7*(t-1)**3+1.7*(t-1)**2,lin:t=>t};
const tween=(ms,f,e='io')=>new Promise(r=>tw.push({t:0,ms:calm.matches?Math.min(ms,140):ms,f,e:ez[e],r}));
const wait=ms=>tween(ms,()=>{});
const turn=(o,y,ms=180)=>{const a=o.g.rotation.y;let d=(y-a)%6.2832;if(d>3.1416)d-=6.2832;if(d<-3.1416)d+=6.2832;return tween(ms,t=>o.g.rotation.y=a+d*t)};
const head=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const bitG=[new T.IcosahedronGeometry(.062,0),new T.SphereGeometry(.075,10,8),new T.OctahedronGeometry(.085)],bitM={},matOf=c=>bitM[c]||(bitM[c]=flatToon(c));
function burst(p,cs,n=14,v=3,up=4,g=1){if(calm.matches)n=4;for(let i=0;i<n;i++){const m=new T.Mesh(bitG[g],matOf(cs[i%cs.length])),a=Math.random()*6.28,s=Math.random()*v;m.castShadow=true;m.position.copy(p);m.position.y+=.25;m.scale.setScalar(rnd(.6,1.5));SC.add(m);bits.push({m,x:Math.sin(a)*s,y:rnd(up*.4,up),z:Math.cos(a)*s,l:rnd(.5,.95)})}}
/* Soft round smoke that swells and shrinks away */
function puffs(p,n=8,v=1.5){if(calm.matches)n=3;for(let i=0;i<n;i++){const m=new T.Mesh(bitG[1],matOf(i%3?0xfff4e6:0xd9c8f0)),a=i/n*6.283+rnd(-.3,.3),l=rnd(.4,.65);m.position.set(p.x+Math.sin(a)*.15,p.y+rnd(.08,.4),p.z+Math.cos(a)*.15);SC.add(m);bits.push({m,smoke:rnd(1.5,2.7),x:Math.sin(a)*v,y:rnd(.3,.9),z:Math.cos(a)*v,l,L:l})}}
/* Breaking a piece: its own painted model is cut into chunks, so the debris is really bits of that figure */
function cut(g,n){const K=g.userData.cut||(g.userData.cut={});if(K[n])return K[n];const P=g.attributes.position,I=g.index,N=(I?I.count:P.count)/3,at3=i=>I?I.getX(i):i,C=new Float32Array(N*3);
 for(let t=0;t<N;t++)for(let k=0;k<3;k++){const q=at3(t*3+k);C[t*3]+=P.getX(q)/3;C[t*3+1]+=P.getY(q)/3;C[t*3+2]+=P.getZ(q)/3}
 const E=g.userData.ends;if(E)for(let i=0,a=0;i<E.length;a=E[i++]){let x=0,y=0,z=0;const k=E[i]-a;for(let t=a;t<E[i];t++){x+=C[t*3]/k;y+=C[t*3+1]/k;z+=C[t*3+2]/k}for(let t=a;t<E[i];t++){C[t*3]=x;C[t*3+1]=y;C[t*3+2]=z}} // simple figures split between their parts, never through them
 const L=[],D=new Float32Array(N).fill(1e9),own=new Uint8Array(N);let s=Math.random()*N|0;for(let k=0;k<n;k++){L.push([]);let far=-1,nx=s;for(let t=0;t<N;t++){const d=(C[t*3]-C[s*3])**2+(C[t*3+1]-C[s*3+1])**2+(C[t*3+2]-C[s*3+2])**2;if(d<D[t]){D[t]=d;own[t]=k}if(D[t]>far){far=D[t];nx=t}}s=nx}
 for(let t=0;t<N;t++)L[own[t]].push(at3(t*3),at3(t*3+1),at3(t*3+2));
 return K[n]=L.filter(l=>l.length>8).map(l=>{const q=new T.BufferGeometry();for(const a in g.attributes)q.setAttribute(a,g.attributes[a]);q.setIndex(l);const b=new T.Box3,V=new T.Vector3;for(const i of l)b.expandByPoint(V.fromBufferAttribute(P,i));const c=b.getCenter(new T.Vector3);q.boundingSphere=new T.Sphere(c.clone(),b.getSize(V).length()/2);return{g:q,c,r:q.boundingSphere.radius}})}
function twoSided(m){if(m.userData.two)return m.userData.two;const d=new T.MeshToonMaterial({map:m.map,vertexColors:m.vertexColors,gradientMap:ramp,side:T.DoubleSide});d.color.copy(m.color);const key=m.customProgramCacheKey();for(const k of['art','flat'])if(m.userData[k])d.userData[k]=m.userData[k];d.customProgramCacheKey=()=>key;m.userData.two=sketch(d);return d}
function fling(src,q,mat,from,v,up,life){const G=new T.Group,M=new T.Mesh(q.g,mat);M.castShadow=true;M.position.copy(q.c).negate();G.add(M);src.matrixWorld.decompose(G.position,G.quaternion,G.scale);G.position.copy(q.c).applyMatrix4(src.matrixWorld);scene.add(G);
 const k=G.scale.y,out=G.position.clone().sub(from);out.y=0;if(out.length()<.05)out.set(rnd(-1,1),0,rnd(-1,1));out.normalize();bits.push({m:G,chunk:G.scale.clone(),h:Math.max(.04,q.r*k*.45),x:out.x*rnd(.5,1)*v+rnd(-.4,.4),y:rnd(.55,1)*up,z:out.z*rnd(.5,1)*v+rnd(-.4,.4),ax:rnd(-9,9),az:rnd(-9,9),l:rnd(.8,1.15)*life})}
const solids=v=>{const L=[];v.inn.updateWorldMatrix(true,true);v.inn.traverse(n=>{if(n.isMesh&&n.material.isMeshToonMaterial)L.push(n)});return L};
function shatter(v,d,force=1){const L=solids(v),c=v.g.position.clone();c.y+=.1;if(!calm.matches)for(const n of L){const nm=n.parent.name,whole=v.rg&&nm!=='body'&&nm!=='chassis',Q=cut(n.geometry,whole?1:v.rg?7:10),m=whole?n.material:twoSided(n.material);for(const q of Q)fling(n,q,m,c,2.1*force,4.2*force,1.7)}
 v.g.visible=false;puffs(c,9,1.7)}
function chips(v,n=6){if(calm.matches)return;const L=solids(v);if(!L.length)return;const c=v.g.position;for(let i=0;i<n;i++){const s=L[Math.random()*Math.min(L.length,3)|0],Q=cut(s.geometry,40).filter(q=>q.r<.3);if(Q.length)fling(s,Q[Math.random()*Q.length|0],twoSided(s.material),c,2.6,4,.9)}}
let shake=0;const cs={x:0,z:0,k:0,t:0},uv={k:1,x:0,z:0},LOW=.66,AX=new T.Vector3(1,0,0),lowQ=new T.Quaternion;let camRun=0,uvRun=0,camMoving=0;
function placeCam(sx=0,sy=0){const D=base.length(),e0=Math.atan2(base.y,base.z),e=e0-Math.max(0,e0-LOW)*Math.max(cs.t,Math.min(1,(uv.k-1)/1.3)*.85);cam.position.set(0,Math.sin(e)*D,Math.cos(e)*D).applyAxisAngle(UP,va).add(look.set(cs.x+uv.x+sx,sy,cs.z+uv.z));cam.quaternion.setFromAxisAngle(UP,va).multiply(lowQ.setFromAxisAngle(AX,-e));cam.zoom=(1+cs.k*.7)*uv.k}
/* the fun moments: down low and close, only with animations on Full */
const close=()=>set.anim===2&&!calm.matches&&G.mode!=='home';
const push=(p,k,ms)=>{if(calm.matches||G.mode==='home'&&k)return Promise.resolve();const low=k>.3&&close();if(low)k=Math.max(k,.95);const id=++camRun,a={...cs},b={x:p.x*.75,z:p.z*(low?.85:.6),k};camMoving=clock+ms/1000;return tween(ms,t=>{if(id!==camRun)return;cs.x=a.x+(b.x*k-a.x)*t;cs.z=a.z+(b.z*k-a.z)*t;cs.k=a.k+(b.k-a.k)*t;cs.t=a.t+((low?1:0)-a.t)*t})};
const lineUp=()=>{if(!close()||G.les||screen)return;Object.assign(cs,{x:0,z:(view?-1:1)*(BH/2-1.6),k:.75,t:1});push({x:0,z:0},0,1500)};
function pow(word,p){if(G.mode==='home')return;const e=$('pow'),v=p.clone();v.y+=1.1;v.project(cam);const w=innerWidth;e.textContent=word;e.style.fontSize=Math.min(54,w/word.length*1.2)+'px';const hw=e.offsetWidth/2,x=Math.max(hw*1.2+12,Math.min(w-hw*1.2-12,(v.x+1)/2*w)),y=(1-v.y)/2*innerHeight;
 e.getAnimations().forEach(a=>a.cancel());const b=`translate(${x-hw}px,${y-60}px) `;e.animate(calm.matches?[{opacity:1,transform:b},{opacity:1,transform:b},{opacity:0,transform:b}]:[{opacity:0,transform:b+'scale(.2) rotate(-14deg)'},{opacity:1,transform:b+'scale(1.2) rotate(-6deg)',offset:.18},{opacity:1,transform:b+'scale(1) rotate(-6deg)',offset:.75},{opacity:0,transform:b+'scale(1.05) rotate(-6deg)'}],{duration:1000})}
/* iPhones play this kind of sound through the ringer, so the silent switch mutes it. Asking for 'playback' (newer iPhones), and keeping a
   silent clip running (older ones), moves it to the media volume, like a video. */
let hush=null;const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
const silence=()=>{const n=4000,b=new DataView(new ArrayBuffer(44+n)),t=(o,s)=>[...s].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));t(0,'RIFF');b.setUint32(4,36+n,true);t(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,8000,true);b.setUint16(32,1,true);b.setUint16(34,8,true);t(36,'data');b.setUint32(40,n,true);for(let i=0;i<n;i++)b.setUint8(44+i,128);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))};
function loudspeaker(){const on=(set.sound||set.music)&&!document.hidden;try{if(navigator.audioSession)navigator.audioSession.type=on?'playback':'auto'}catch(e){}
 if(!isIOS)return;if(!on){if(hush)hush.pause();return}if(!hush){hush=new Audio(silence());hush.loop=true;hush.setAttribute('playsinline','')}if(hush.paused){const p=hush.play();if(p)p.catch(()=>{})}}
/* If the usual way stays blocked after several taps, play the music with an ordinary audio player instead */
let plain=null,blocked=0;
function plainMusic(){const k=set.music&&!document.hidden&&blocked>4&&(!AC||AC.state!=='running')?tuneFor():'';if(!k){if(plain)plain.pause();return}
 if(!plain){plain=new Audio();plain.loop=true}if(plain.k!==k){plain.k=k;plain.src=TUNES[k]}plain.volume=tuneVol();if(plain.paused)plain.play().catch(()=>{})}
/* Every effect goes through one loud channel with a limiter, and the music dips under the big ones */
let bus=null;const out=()=>{if(!bus){const c=AC.createDynamicsCompressor(),i=AC.createGain();c.threshold.value=-10;c.knee.value=6;c.ratio.value=12;c.attack.value=.002;c.release.value=.16;i.gain.value=2.4;i.connect(c);c.connect(AC.destination);bus=i}return bus};
/* The music plays at one steady level everywhere and nothing turns it down: on a real iPhone it did not always come back up */
const dip=()=>{},level=()=>{if(tune&&tune.g.gain.value!==MUSIC)tune.g.gain.value=MUSIC};
let AC;const audio=()=>{if(!sound&&!set.music)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext);if(AC.state!=='running')AC.resume().then(music).catch(()=>{});loudspeaker()}catch(e){}};
/* Levels that bring the home-made noises up to the recordings */
const BOOST={bump:2.2,bonk:2.8,splat:2.5,thud:1.9,clang:1.6,boing:1.9,burst:2.5,fling:1.9,whistle:1.4,fuse:1.2,launch:2,saucer:1.7,ribbit:1.9,growl:1.9,swish:1.7,gulp:1.7,squeak:3,foot:3,creak:4,moan:.8,zap:1.3};
function snd(k,vol=1){const B=(BOOST[k]||1)*vol;if(!sound||G.mode==='home'&&!stage||!AC||AC.state!=='running')return;const t=AC.currentTime,tone=(a,b,d,ty='sine',v=.25,w=0)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.setValueAtTime(a,t+w);o.frequency.exponentialRampToValueAtTime(b,t+w+d);g.gain.setValueAtTime(v*B,t+w);g.gain.exponentialRampToValueAtTime(.001,t+w+d);o.connect(g).connect(out());o.start(t+w);o.stop(t+w+d)};
 const noise=(d,v,cut=2600)=>{const b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=(Math.random()*2-1)*(1-i/c.length)**2;const s=AC.createBufferSource(),g=AC.createGain();g.gain.value=v*B;s.buffer=b;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;s.connect(f).connect(g).connect(out());s.start()};
 ({tap:()=>tone(420,620,.08,'triangle',.18),step:()=>W&&W!==3?tone(180,90,.09,'triangle',.2):(tone(62,118,.34,'sawtooth',.13),tone(124,230,.3,'triangle',.12),noise(.3,.1,420)),bump:()=>{noise(.3,.6,1100);tone(170,45,.28,'square',.2);tone(210,120,.3,'triangle',.25)},stomp:()=>{noise(.35,.7,900);tone(150,40,.4,'sine',.6);tone(240,90,.22,'triangle',.25)},spin:()=>{noise(.45,.22);tone(900,300,.4,'sawtooth',.06)},launch:()=>{tone(200,1500,.6,'triangle',.2);noise(.2,.35)},scare:()=>W&&W!==3?tone(520,130,.6,'triangle',.25):(tone(392,390,.35,'square',.1),tone(494,492,.35,'square',.1)),zap:()=>{noise(.2,.25);tone(1500,180,.35,'sawtooth',.1);tone(150,95,.18,'square',.14,.6)},gulp:()=>{tone(320,70,.25,'sine',.45);tone(95,60,.35,'sawtooth',.14,.55)},pop:()=>tone(260,880,.14,'sine',.3),check:()=>{for(const w of[0,.34]){tone(620,600,.15,'square',.16,w);tone(622,600,.15,'triangle',.4,w);tone(440,425,.17,'square',.16,w+.16);tone(441,425,.17,'triangle',.4,w+.16)}dip(.9)},win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,f,.2,'triangle',.2,i*.13))
 ,cluck:()=>{const f=rnd(.92,1.1);for(const[w,a,b,d,v]of[[0,430,560,.07,.2],[.13,470,600,.07,.2],[.28,520,980,.2,.26]]){tone(a*f,b*f,d,'sawtooth',v*.55,w);tone(a*2*f,b*2*f,d,'triangle',v*.5,w)}},siren:()=>{for(let i=0;i<3;i++){tone(420,840,.3,'triangle',.16,i*.6);tone(840,420,.3,'triangle',.16,i*.6+.3)}},whistle:()=>tone(1500,260,.6,'sine',.22),slip:()=>{tone(500,1300,.22,'sine',.22);tone(1300,300,.4,'sine',.22,.22)},fling:()=>{tone(320,1500,.5,'sine',.22);noise(.2,.2,1800)},squeak:()=>{tone(340,620,.18,'triangle',.24);tone(620,560,.05,'triangle',.12,.18)},
 clang:()=>{noise(.06,.7,5200);for(const[f,d,v]of[[523,1.1,.3],[1391,.8,.2],[2217,.5,.12],[3070,.3,.08]])tone(f,f*.995,d,'sine',v)},splat:()=>{noise(.09,.9,1500);noise(.35,.4,700);tone(190,60,.14,'sine',.4)},boing:()=>{tone(170,430,.09,'triangle',.3);tone(430,240,.1,'triangle',.24,.09);tone(240,350,.12,'triangle',.14,.19)},
 burst:()=>{noise(.07,1,6000);tone(500,90,.07,'square',.18)},fuse:()=>{noise(.7,.22,7000)},saucer:()=>{for(let i=0;i<5;i++){tone(520,900,.09,'sine',.16,i*.18);tone(900,520,.09,'sine',.16,i*.18+.09)}},ribbit:()=>{tone(150,240,.09,'sawtooth',.2);tone(170,300,.14,'sawtooth',.24,.13)},
 growl:()=>{tone(130,60,.6,'sawtooth',.34);tone(137,58,.6,'sawtooth',.3);noise(.5,.3,600)},moan:()=>{tone(300,520,.45,'sine',.24);tone(520,240,.7,'sine',.24,.45)},bonk:()=>{tone(780,420,.09,'triangle',.45);tone(390,210,.12,'sine',.35)},thud:()=>{noise(.16,.8,420);tone(115,42,.26,'sine',.6)},swish:()=>noise(.28,.45,3200),
 foot:()=>{noise(.05,.22,500);tone(120,70,.06,'sine',.16)},creak:()=>{for(let i=0;i<9;i++)tone(300+i*22,250+i*22,.045,'sawtooth',.07,i*.05)}})[k]?.()}

const TEAM=[[0xff7414,0x16b4e8],[0x9bd42a,0xff8a2a],[0xc9f7dc,0xff8420],[0x2aa8ff,0xff3fb0]];
async function travel(o,to,hop){const a=o.g.position.clone(),d=a.distanceTo(to),kind=kindOf(o),t0=o.t==='z'?'p':o.t,sx=(to.z-a.z)/(d||1),sz=-(to.x-a.x)/(d||1),far=d>1.6;if(kind==='car'){if(clock-revved>.5)hit('engine',.3+d*.09,.45)||snd('step')}else if(kind==='ghost')fx('whoosh',.4);const alt=altStyle(o,d,hop);let puff=0,foot=-1,trod=-9;const big='rk'.includes(t0)?.95:t0==='q'||t0==='n'?.8:.6,light=W===3&&foe&&o.ls&&t0!=='r',tread=()=>{if(clock-trod>(light?.16:.3)){trod=clock;light?fx('step',.7):hit('stomp',0,big)||snd('thud',big)}}; // the recording peaks .3 s in, so one stomp fits a short step
 let skid=kind==='car'&&!hop&&d>2.4&&!o.dark&&skids++%2===0; // brakes on for every other long drive
 const n=Math.max(1,Math.round(d*(t0==='p'?2.2:t0==='r'?1:1.4))),dust=(t,gap,c=2)=>{if(t>puff){puff+=gap;const p=o.g.position.clone();p.y-=.2;burst(p,[0xffffff,0xf0dcc0],c,.6,.8)}},side=x=>{o.g.position.x+=sx*x;o.g.position.z+=sz*x};
 await tween(hop?430:(200+d*85)*(t0==='r'||t0==='k'?1.25:far&&(t0==='q'||t0==='b')?1.15:1),t=>{o.g.position.lerpVectors(a,to,t);const e=Math.sin(t*3.1416),I=o.inn;if(hop){if(kind==='foot'?foot<0&&t>.3:foot<0){foot=0;kind==='foot'?tread():fx('boing',.6)}o.g.position.y=e*1.15;I.rotation.x=-Math.sin(t*6.283)*.25;if(alt)alt(o,I,t,e,n);return}
  if(kind==='car'){if(skid&&t>.45){skid=false;hit('skid',.75)}I.rotation.x=-Math.sin(t*6.283)*.13;dust(t,.22);
   if(alt)alt(o,I,t,e,n);else if(t0==='p')I.position.y=Math.abs(Math.sin(t*3.1416*n*1.5))*.05;                                  // putt-putt
   else if(t0==='b'&&far){side(.26*Math.sin(t*12.566)*e);I.rotation.y=.45*Math.cos(t*12.566)*e}       // slalom
   else if(t0==='q'&&far){I.rotation.y=t*t*(3-2*t)*6.283;I.rotation.z=.14*e;dust(t,.12)}              // handbrake spin
   else if(t0==='r'){I.position.y=.04*Math.abs(Math.sin(t*30));dust(t,.14,3)}                         // heavy rumble
   else if(t0==='k'){I.rotation.z=.09*Math.sin(t*3.1416*n*2);I.position.y=.06*Math.abs(Math.sin(t*3.1416*n*2))}} // royal wobble
  else if(kind==='ghost'&&'pbqk'.includes(t0)){I.position.y=e*.25;if(t0==='q'&&far)I.rotation.y=t*6.283;if(t0==='b'){side(.22*Math.sin(t*9.42)*e);I.rotation.z=.25*Math.sin(t*9.42)*e}if(t0==='p')I.rotation.x=.3*e} // drift and swoop
  else{const s=Math.sin(t*3.1416*n),b=Math.abs(s);if((t*n|0)!==foot&&t<1){foot=t*n|0;if(!alt||t0!=='b')tread();else if(!foot)fx('whoosh',.4)}o.g.position.y=b*(t0==='r'?.24:t0==='p'?.13:.16);I.rotation.z=s*(t0==='k'?.2:t0==='p'?.16:.12);
   if(alt)alt(o,I,t,e,n);else if(t0==='q'&&far)I.rotation.y=t*t*(3-2*t)*6.283;else if(t0==='b'&&far)I.rotation.y=.35*Math.sin(t*9.42);else if(t0==='k')I.rotation.x=-.12*e;
   if(t0==='r'&&!calm.matches&&t>puff&&b<.25&&t>.1){puff=t+.6/n;shake=Math.max(shake,.05);puffs(o.g.position,3,.8)}}});
 o.g.position.copy(to);o.g.position.y=0;o.inn.rotation.set(0,0,0);o.inn.position.set(0,0,0);if(alt){o.inn.scale.set(1,1,1);o.j=null}if(hop){if(kind!=='foot')fx('thud',.6);await squash(o)}}
const squash=(o,k=.3,ms=170)=>tween(ms,t=>{const s=Math.sin(t*3.1416)*k;o.inn.scale.set(1+s*.6,1-s,1+s*.6)});
async function through(o,m,v){const p=at(m.t);await tween(240,t=>{o.inn.scale.setScalar(1-.95*t);o.inn.rotation.y=t*7;o.g.position.y=-.15*t},'in');hit('wormhole')||snd('pop');burst(p,[0x59ff9a,0x6a35c9],8,1.6,2.6);
 o.g.position.copy(at(m.l));o.g.visible=false;await wait(260);o.g.visible=true;burst(at(m.l),[0x59ff9a,0x6a35c9],12,2,3.4);
 const f=v&&hitFx.launch2(o,v);await tween(330,t=>{o.inn.scale.setScalar(.05+.95*t);o.inn.rotation.y=(1-t)*7;o.g.position.y=Math.sin(Math.min(1,t)*3.1416)*.9},'back');o.g.position.y=0;await f;await squash(o)}
const zigM=new T.MeshBasicMaterial({color:lin(0xfff48a)});
function bolt(a,b){const g=new T.Group;let p=a.clone();for(let i=1;i<7;i++){const q=a.clone().lerp(b,i/6);if(i<6)q.add(new T.Vector3(rnd(-.16,.16),rnd(-.16,.16),rnd(-.1,.1)));const m=new T.Mesh(new T.CylinderGeometry(.035,.035,p.distanceTo(q),6),zigM);m.position.copy(p).lerp(q,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.clone().sub(p).normalize());g.add(m);p=q}dyn.add(g);return g}
const hitFx={
 async fly(v,d,ms=720,h=2.2,spin=9){const a=v.g.position.clone();await tween(ms,t=>{v.g.position.set(a.x+d.x*2.3*t,Math.sin(t*2.9)*h,a.z+d.z*2.3*t);v.inn.rotation.set(-spin*t,spin*.4*t,0)},'lin');shatter(v,d)},
 async bump(o,v,d,c){const a=o.g.position.clone();await tween(210,t=>{o.g.position.copy(a).addScaledVector(d,-.28*t);if(o.arm)o.arm.rotation.x=-1.2*t;o.inn.rotation.x=-.18*t});await tween(110,t=>{o.g.position.copy(a).addScaledVector(d,-.28+.5*t);if(o.arm)o.arm.rotation.x=-1.2+2.7*t;o.inn.rotation.x=-.18+.5*t},'in');
  c('bump');await Promise.all([hitFx.fly(v,d),tween(260,t=>{o.inn.rotation.x=.32*(1-t);if(o.arm)o.arm.rotation.x=1.5*(1-t)})])},
 async stomp(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone();await squash(o,.35,200);await tween(330,t=>{o.g.position.lerpVectors(a,b,t);o.g.position.y=2*Math.sin(t*1.5708)},'out');await tween(130,t=>{o.g.position.y=2-1.45*t;const k=Math.max(0,t-.6)*2.5;v.inn.scale.set(1+.22*k,1-.55*k,1+.22*k)},'in');c('stomp');await squash(o,.3,150);shatter(v,d);await tween(150,t=>o.g.position.y=.55*(1-t),'in');await squash(o,.3,200)},
 async spin(o,v,d,c){const a=o.g.position.clone(),y=o.g.rotation.y;let done=0;if(o.arm)o.arm.rotation.x=1.3;const f=[];await tween(620,t=>{o.g.rotation.y=y+t*12.566;o.g.position.copy(a).addScaledVector(d,Math.sin(t*3.1416)*.35);if(t>.45&&!done){done=1;c('spin');f.push((async()=>{const q=v.g.position.clone();await tween(850,u=>{v.g.rotation.y+=.55;v.g.position.set(q.x+d.x*2.3*u+d.z*Math.sin(u*5)*.8,Math.sin(u*3)*1.1,q.z+d.z*2.3*u-d.x*Math.sin(u*5)*.8)},'lin');shatter(v,d)})())}});if(o.arm)o.arm.rotation.x=0;await Promise.all(f)},
 async launch(o,v,d,c){const a=o.g.position.clone();await tween(420,t=>{o.g.position.copy(a).addScaledVector(d,-.5*t);o.inn.rotation.z=Math.sin(t*40)*.06;if(Math.random()<.4)burst(o.g.position.clone().addScaledVector(d,-.5),[0xff7a1a,0xffd23a],2,1,1.4)});o.inn.rotation.z=0;await tween(120,t=>o.g.position.copy(a).addScaledVector(d,-.5+.85*t),'in');c('launch');await hitFx.launch2(o,v)},
 async launch2(o,v){const b=v.g.position.clone();await tween(800,t=>{v.g.position.set(b.x*(1-t*.6),t*8,b.z+t*1.5);v.inn.rotation.set(t*15,t*8,0);v.inn.scale.setScalar(1-.8*t)},'out');v.g.visible=false;burst(v.g.position,[0xffffff,0xffe03a],8,1.5,1.5,2)},
 async scare(o,v,d,c){await tween(260,t=>o.inn.scale.setScalar(1+.5*t),'back');c('scare');const b=v.g.position.clone();await tween(420,t=>{v.g.position.y=Math.sin(Math.min(1,t*1.6)*3.1416)*.7;v.inn.rotation.z=Math.sin(t*50)*.16});v.g.position.y=0;tween(220,t=>o.inn.scale.setScalar(1.5-.5*t));
  const e=b.x+d.x>=0?1:-1;await turn(v,e*1.5708,90);await tween(620,t=>{v.g.position.set(b.x+e*(4.6-Math.abs(b.x))*t+e*Math.abs(b.x)*0,Math.abs(Math.sin(t*22))*.2,b.z);v.inn.rotation.z=Math.sin(t*22)*.2;v.inn.scale.setScalar(t<.75?1:1-(t-.75)*3.9)},'in');v.g.visible=false},
 async zap(o,v,d,c){await tween(320,t=>{if(o.arm)o.arm.rotation.x=-.9*t;o.inn.position.y=.25*t});const a=o.g.position.clone();a.y=1.1;const b=v.g.position.clone();b.y=.5;c('zap');for(let i=0;i<4;i++){const g=bolt(a,b);v.inn.scale.setScalar(i%2?1.2:.85);await wait(70);dyn.remove(g)}
  v.inn.visible=false;puffs(v.g.position,10,1.4);burst(v.g.position,[0xb7f7a0,0xd9b3ff],6,2,2.5,2);const fr=Math.random()<.5,f=fr?frog():Math.random()<.5?duck():shroom();v.g.add(f);v.g.rotation.y=0;await wait(120);fx(fr?'frog':'squeak');await wait(300);tween(200,t=>{o.inn.position.y=.25*(1-t);if(o.arm)o.arm.rotation.x=-.9*(1-t)});
  const p=v.g.position.clone(),e=p.x+d.x>=0?1:-1;await turn(v,e*1.5708,120);await tween(900,t=>{v.g.position.set(p.x+e*(4.2-Math.min(Math.abs(p.x),2.5))*t,Math.abs(Math.sin(t*12.57))*.7,p.z);f.scale.setScalar(t<.85?1:(1-t)*6.6+.01)},'lin');v.g.visible=false},
 async juggle(o,v,d,c){const b=v.g.position.clone(),a=o.g.position.clone();for(let i=0;i<3;i++){await tween(110,t=>o.g.position.copy(a).addScaledVector(d,.45*Math.sin(t*3.14)));if(i)fx('boing');else c('bump');burst(b,[0xffffff,0xffe03a],4,1.5,2);await tween(430-i*40,t=>{v.g.position.y=Math.sin(t*3.1416)*(1.1+i*.45);v.inn.rotation.x=-t*6.283*(i+1)},'lin')}await tween(120,t=>o.g.position.copy(a).addScaledVector(d,.5*t),'in');fx('fling');fx('punch',.8);shake=calm.matches?0:.14;await hitFx.fly(v,d,650,2.8,16)},
 async balloon(o,v,d,c){await tween(260,t=>{o.inn.rotation.x=-.25*Math.sin(t*3.14)});for(let i=0;i<3;i++){fx('squeak',1,i<2&&.2);const a=1+i*.38;await tween(230,t=>v.inn.scale.set(a+.38*t+.12*Math.sin(t*6.3),a+.3*t,a+.38*t+.12*Math.sin(t*6.3)),'back')}
  await tween(520,t=>{v.g.position.y=1.1*t;v.inn.rotation.z=Math.sin(t*9)*.22});c('stomp');v.inn.scale.setScalar(1.15);shatter(v,d,1.3);await squash(o,.3,240)},
 async hammer(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone();for(let i=0;i<3;i++){await tween(190,t=>{o.g.position.lerpVectors(i?b:a,b,t);o.g.position.y=(i?.75-i*.2:0)+Math.sin(t*3.14)*1.1+(i?0:.75*t);o.inn.rotation.x=.25*t},'lin');if(i===2)c('stomp');else{fx('hammer');shake=calm.matches?0:.08;burst(b,[0xffffff,0xe9d6a8],5,2,1.5)}v.inn.scale.set(1.08+.08*i,[.78,.6,.45][i],1.08+.08*i);await tween(110,t=>o.inn.scale.set(1+.2*Math.sin(t*3.14),1-.25*Math.sin(t*3.14),1+.2*Math.sin(t*3.14)))}
  shatter(v,d);await tween(160,t=>{o.g.position.y=.35*(1-t);o.inn.rotation.x=.25*(1-t)})},
 async toss(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone();await tween(200,t=>{o.g.position.copy(a).addScaledVector(d,.3*t);o.inn.rotation.x=.5*t});await tween(230,t=>{o.inn.rotation.x=.5-1.1*t;v.g.position.lerpVectors(b,a,t);v.g.position.y=Math.sin(t*1.57)*1.5;v.inn.rotation.x=t*3},'lin');c('launch');const p=v.g.position.clone();
  await Promise.all([tween(300,t=>{o.inn.rotation.x=-.6*(1-t);o.g.position.copy(a).addScaledVector(d,.3*(1-t))}),tween(780,t=>{v.g.position.set(p.x-d.x*3.2*t,p.y+Math.sin(t*3)*1.6-p.y*t*t,p.z-d.z*3.2*t);v.inn.rotation.x=3+t*14},'lin')]);shatter(v,d)},
 async gulp(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone();await tween(260,t=>{o.inn.scale.set(1+.15*t,1+.45*t,1+.15*t);o.inn.rotation.x=.3*t});await tween(260,t=>{v.g.position.lerpVectors(b,a,t*.85);v.g.position.y=Math.sin(t*3.1416)*.6+t*.4;v.inn.scale.setScalar(1-.92*t);v.inn.rotation.y=t*8},'in');v.g.visible=false;c('gulp');
  await tween(520,t=>{const s=Math.sin(t*9.42)*.22*(1-t);o.inn.scale.set(1.5-.5*t+s,1.1-.1*t-s,1.5-.5*t+s);o.inn.rotation.x=.3*(1-t)});v.inn.scale.setScalar(1);v.g.position.copy(a).setY(.5);chips(v,5);puffs(a.clone().setY(.6),4,.8)}};

/* ================= THE STORY =================
   Characters, the bunker set, two silly armies, short scenes, the wasteland map and the chapter's levels.
   Every spoken line has an id; voice/<id>.mp3 is played when the file is there. */

/* ---------- People: soft shapes on joints, so heads, arms, wings and legs all move ---------- */
const partOf=(f,x=0,y=0,z=0)=>{const k=new Kit;f(k);const m=k.mesh();m.position.set(x,y,z);return m};
const joint=(par,name,x,y,z)=>{const j=new T.Group;j.name=name;j.position.set(x,y,z);par.add(j);return j};
/* The painted people: one mesh per moving part, 1.8 times life size in the file. e=-1 mirrors a left-hand part for the right */
const PEEP={trevor:{},mate:{},clive:{}},loadPeople=()=>Promise.all(['trevor','mate','clive'].map(async n=>{for(let i=0;i<3;i++)try{const[j,r]=await Promise.all([fetch(`art/rig-${n}.json`).then(r=>r.json()),fetch(`art/rig-${n}.webp`)]);if(!r.ok)throw Error('no picture for '+n);const im=new Image;im.src=URL.createObjectURL(await r.blob());await im.decode();const x=new T.Texture(im);x.encoding=T.sRGBEncoding;x.anisotropy=4;x.flipY=false;x.needsUpdate=true;PEEP[n]=parts(j,x);return}catch(e){}})); // a failed download never stops the game from opening
const skinned=(q,e=1)=>{if(!q)return new T.Group;const m=new T.Mesh(q.g,q.m);m.scale.set(e/1.8,1/1.8,1/1.8);m.castShadow=m.receiveShadow=true;return m};
const neat=f=>{const k=new Kit;f(k);return k.mesh(false,0)};   // small parts without the thick marker outline
const rimInk=new T.MeshBasicMaterial({color:lin(0x2a1a22),side:T.BackSide});
/* Two eyes with pupils that look about and eyelids that really close. The lid is half a shell turning over the ball */
function peepers(h,y,z,x,r,p,lid){const ey=joint(h,'eyes',0,y,z);
 ey.add(neat(k=>{for(const e of[-1,1])k.ball(r,0xfffaf0,e*x,0,0)}));for(const e of[-1,1]){const o=new T.Mesh(new T.SphereGeometry(r*1.07,14,10),rimInk);o.position.x=e*x;ey.add(o)}
 joint(ey,'pup',0,0,0).add(neat(k=>{for(const e of[-1,1])k.ball(p,DARK,e*x,0,r-p*.45,{s:[1,1.1,.6]})}));
 for(const e of[-1,1]){const l=joint(ey,e<0?'lidR':'lidL',e*x,0,0);l.add(neat(k=>k.put(new T.SphereGeometry(r*1.1,16,8,0,6.2832,0,1.5708),lid)),neat(k=>k.ring(r*1.09,r*.07,0x3a2228,0,0,0,{rx:1.5708})))}}
const PEOPLE={
 /* Trevor, Mate and Clive are painted models (art/rig-trevor, art/rig-mate, art/rig-clive, made by make-3d/sculpt3.py). Eyes, lids, mouths and props are added here */
 trevor(){const P=PEEP.trevor,g=new T.Group,b=joint(g,'body',0,.2,0),SKIN=0xe9a585;
  for(const e of[-1,1])joint(g,e<0?'legR':'legL',e*.13,.28,0).add(skinned(P.leg,e));
  b.add(skinned(P.body));const h=joint(b,'hd',0,.54,0);h.add(skinned(P.head));
  peepers(h,.250,.176,.0605,.062,.0205,SKIN);
  for(const e of[-1,1])joint(h,e<0?'browR':'browL',e*.060,.305,.212).add(skinned(P.brow,e));
  joint(h,'mouth',0,.074,.196).add(neat(k=>k.ball(.05,0x5a1a24,0,0,0,{s:[1.15,.62,.42]}).box(.072,.02,.012,.005,0xfff6e2,0,.016,.018).ball(.026,0xd9656a,0,-.018,.008,{s:[1.2,.5,.6]})));
  const sn=joint(h,'snorkel',0,0,0);sn.add(neat(k=>{k.box(.34,.15,.09,.05,0x19b8e8,0,.245,.205).box(.28,.1,.04,.03,0xbdf3ff,0,.245,.245).cyl(.022,.022,.42,0xff5a2a,.29,.33,.07).ball(.022,0xff5a2a,.29,.12,.07).cyl(.02,.02,.24,0xff5a2a,.18,.10,.14,{rz:1.35,ry:.6}).cyl(.032,.032,.09,WHITE,.29,.53,.07)}));sn.visible=false;
  for(const e of[-1,1]){const s=e<0?'R':'L',a=joint(b,'arm'+s,e*.2778,.4389,0);a.add(skinned(P.upper,e));const f=joint(a,'fore'+s,0,-.1833,0);f.add(skinned(P.fore,e));
   const c=joint(a,'band1'+s,0,0,0);c.add(skinned(P.band,e));c.visible=false;const d=joint(f,'band2'+s,0,-.06,0);d.add(neat(k=>k.ring(.098,.034,0xff62c8,0,0,0,{rx:1.5708}).ball(.018,WHITE,0,0,.135)));d.visible=false;
   if(e>0){const m=joint(f,'mug',.0,-.225,.075);m.add(neat(k=>k.cyl(.062,.056,.125,0xf4ecd8,0,0,.02).ring(.061,.007,0x2f4fa8,0,.062,.02,{rx:1.5708}).cyl(.054,.054,.01,0x8a4a22,0,.056,.02).ring(.032,.010,0xf4ecd8,-.0,0,-.05,{ry:1.5708})));m.visible=false}}
  return g},
 mate(){const P=PEEP.mate,g=new T.Group,b=joint(g,'body',0,.16,0);
  for(const e of[-1,1])joint(g,e<0?'legR':'legL',e*.08,.17,0).add(skinned(P.leg,e));
  b.add(skinned(P.body));const h=joint(b,'hd',0,.3,.13);h.add(skinned(P.head));
  peepers(h,.121,.066,.047,.046,.018,0xdfa98c);
  joint(h,'mouth',0,.066,.07).add(neat(k=>k.cyl(0,.030,.085,0xd98a1c,0,-.006,.035,{rx:1.5708,s:[1,1,.55]}).ball(.018,0xb8393a,0,.004,.012,{s:[1,.4,1.4]})));
  for(const e of[-1,1])joint(b,e<0?'armR':'armL',e*.185,.22,0).add(skinned(P.wing,e));
  return g},
 clive(){const P=PEEP.clive,g=new T.Group,b=joint(g,'body',0,.6,0);
  for(const e of[-1,1])joint(g,e<0?'legR':'legL',e*.053,.6,0).add(skinned(P.leg,e));
  b.add(skinned(P.body));const h=joint(b,'hd',0,.506,-.006);h.add(skinned(P.head));
  peepers(h,.250,.100,.0445,.040,.0135,0xdc9a80);
  for(const e of[-1,1])joint(h,e<0?'browR':'browL',e*.0433,.297,.115).add(skinned(P.brow,e));
  joint(h,'mouth',0,.113,.108).add(neat(k=>k.ball(.026,0x5a1a24,0,0,0,{s:[1.25,.5,.4]})));
  for(const e of[-1,1]){const s=e<0?'R':'L',a=joint(b,'arm'+s,e*.125,.428,0);a.add(skinned(P.upper,e));const f=joint(a,'fore'+s,0,-.2,0);f.add(skinned(P.fore,e));
   if(e>0){const c=joint(f,'board',0,-.235,0),m=skinned(P.board);m.position.set(.035,.045,-.022);c.add(m)}
   else f.add((m=>{m.position.set(0,-.25,.02);m.rotation.set(1.15,0,.25);return m})(neat(k=>k.cyl(.0105,.0105,.17,0xd3273a,0,0,0).cyl(.002,.0095,.03,0xc3ccd8,0,.1,0).cyl(.0115,.0115,.02,0xc3ccd8,0,-.085,0))))}
  return g}};
const UPR=new T.Quaternion().setFromEuler(new T.Euler(-.12,-.25,-.14)); // how Clive's clipboard sits, whatever the arm does
const TALL={trevor:1.05,mate:.75,clive:1.5};
/* One character on stage. `mood` picks a pose; every joint eases towards it, so moods blend into each other */
class Doll{constructor(who,par,x=0,z=0,ry=0,s=1){this.who=who;this.g=PEOPLE[who]();this.j={};this.g.traverse(n=>{if(n.name)this.j[n.name]=n});this.g.position.set(x,0,z);this.g.rotation.y=ry;this.g.scale.setScalar(s);par.add(this.g);this.mood='idle';this.ph=Math.random()*6;this.t=0;this.blink=rnd(1,3);this.talk=0;this.lift=0;this.walk=0;this.base={};for(const n in this.j)this.base[n]=this.j[n].position.clone()}
 say(on){this.talk=on?1:0}
 set(m){this.mood=m;this.t=0}
 step(dt,still){this.t+=dt;const j=this.j,w=still?0:clock+this.ph,t=this.t,hen=this.who==='mate',e=Math.min(1,dt*11),P={body:[0,0,0],hd:[0,0,0],armR:[0,0,0],armL:[0,0,0],legR:[0,0,0],legL:[0,0,0],foreR:[-.5,0,0],foreL:[-.5,0,0],browR:[0,0,0],browL:[0,0,0]},big=this.who==='trevor',stiff=this.who==='clive';let brow=0,by=0,lid=hen?.08:-.95,up=0,sq=1+.012*Math.sin(w*2.6),lookY=.18*Math.sin(w*.55)*Math.sin(w*.21+1);
  const b=Math.sin(w*1.8);P.hd[1]=lookY*1.4;P.hd[2]=.03*b;P.armR[2]=-.16+.03*b;P.armL[2]=.16-.03*b;if(big){P.armR[2]=-.36+.03*b;P.armL[2]=.36-.03*b}
  if(hen){const c=w%2.7;P.hd[1]=.55*Math.sin(Math.floor(w*1.3)*2.4);P.hd[0]=c<.5?.75*Math.sin(c/.5*6.283)**2:0;P.armR[2]=-.1;P.armL[2]=.1}
  if(stiff){const jot=Math.sin(w*.8)>.1;lid=-.2;P.armR=[.1,0,-.5];P.foreR=jot?[-1.75,0,.75+.07*Math.sin(w*11)]:[-2.2,0,.3];P.hd[0]=jot?.2:-.13}
  const M=this.mood;
  if(M==='cheer'){up=(hen?.22:.2)*Math.abs(Math.sin(w*7));P.armR=[-2.75+.3*Math.sin(w*14),0,-.35];P.armL=[-2.75-.3*Math.sin(w*14),0,.35];if(hen){P.armR=[0,0,-1.2-.7*Math.sin(w*20)];P.armL=[0,0,1.2+.7*Math.sin(w*20)]}P.hd=[-.18,.2*Math.sin(w*7),.1*Math.sin(w*7)]}
  if(M==='panic'){up=.05*Math.abs(Math.sin(w*15));P.armR=[-2.5+.5*Math.sin(w*17),0,-.5];P.armL=[-2.5-.5*Math.sin(w*17),0,.5];P.body[2]=.09*Math.sin(w*15);P.hd=[0,.6*Math.sin(w*6),0];if(hen){P.armR=[0,0,-1-.8*Math.sin(w*26)];P.armL=[0,0,1+.8*Math.sin(w*26)]}}
  if(M==='sad'){P.hd=[.5,0,.05*b];P.body[0]=.16;P.armR[0]=.15;P.armL[0]=.15;}
  if(M==='cross'){P.hd=[.12,.05*Math.sin(w*22),0];P.body[0]=.14;P.armR=[-.2,0,-.75];P.armL=[-.2,0,.75];if(hen){up=.05*Math.abs(Math.sin(w*13));P.armR=[0,0,-.8-.25*Math.sin(w*24)];P.armL=[0,0,.8+.25*Math.sin(w*24)];P.hd=[.25,.1*Math.sin(w*19),0]}}
  if(M==='shrug'){P.armR=[-.5,0,-1.15];P.armL=[-.5,0,1.15];P.hd[2]=.24}
  if(M==='lookup'){P.hd=[-.55,.1*b,0]}
  if(M==='listen'){P.hd=[-.05,.6,.28];if(!hen)P.armL=[-2.3,0,.5]}
  if(M==='think'){P.hd=[.22,.1*b,.1];if(!hen){P.armR=[-1.95,.5,.25]}}
  if(M==='reach'){P.armR=[-2.9,0,-.1];P.armL=[-2.9,0,.1];P.hd=[-.45,0,0]}
  if(M==='climb'){const c=Math.sin(w*9);P.armR=[-2.5+.5*c,0,0];P.armL=[-2.5-.5*c,0,0];P.legR[0]=-.6*c;P.legL[0]=.6*c;P.hd=[-.35,0,0]}
  if(M==='pull'){const c=Math.sin(w*5);P.armR=[-1.5,0,.15];P.armL=[-1.5,0,-.15];P.body[0]=-.22-.12*c;P.hd=[-.1,0,.08*Math.sin(w*21)];P.legR[0]=-.35;P.legL[0]=.15}
  if(M==='read'){P.armR=[-1.35,.35,.1];P.armL=[-1.35,-.35,-.1];P.hd=[.28,.12*Math.sin(w*1.7),0]}
  if(M==='point'){P.armR=[-1.55,-.25,-.1+.06*Math.sin(w*12)];P.hd=[0,-.15,0]}
  if(M==='sit'){P.legR[0]=P.legL[0]=-1.45;P.armR=[-.75,.2,0];P.armL=[-.75,-.2,0];P.hd[0]=.22}
  if(M==='doff'){const k=Math.sin(Math.min(1,t/1.2)*3.14);P.armR=[-2.7*k,0,.25*k]}
  if(big){const f=(a,b=a)=>{P.foreR=a.slice();P.foreL=b.slice()};
   if(M==='cheer'){f([-.35,0,0]);by=.02;lid=-1.2}
   if(M==='panic'){f([-.5,0,0]);by=.035;lid=-1.3}
   if(M==='sad'){f([-.15,0,0]);brow=-.25;lid=-.25}
   if(M==='cross'){f([-.2,0,1.75],[-.2,0,-1.75]);P.armR=[.1,0,-1];P.armL=[.1,0,1];brow=.75;lid=-.35}
   if(M==='shrug'){f([-1.1,0,-.5],[-1.1,0,.5]);P.armR=[-.3,0,-.75];P.armL=[-.3,0,.75];brow=-.15;by=.015}
   if(M==='listen'){f([-.4,0,0],[-1.2,0,-.5])}
   if(M==='think'){P.armR=[-.25,0,-2.2+.04*Math.sin(w*9)];P.foreR=[0,0,-1.55+.12*Math.sin(w*9)];P.hd=[.06,.12+.08*b,-.1];by=.012;lid=-.8}
   if(M==='reach'||M==='pull')f([-.1,0,0]);
   if(M==='climb')f([-.5,0,0]);
   if(M==='read'){f([-.6,0,-.12],[-.6,0,.12]);P.armR=[-1.02,0,-.12];P.armL=[-1.02,0,.12]}
   if(M==='point')P.foreR=[-.05,0,0];
   if(M==='sit')f([-.7,0,0]);
   const mug=this.mug&&(M==='idle'||M==='think'||M==='point')&&!this.walk;j.mug.visible=!!mug;if(mug){const sip=Math.max(0,Math.sin(w*.7)-.82)*5.5;P.armL=[-.42-.5*sip,0,.3-.1*sip];P.foreL=[-1.35-.55*sip,0,-.45];j.mug.rotation.set(1.77+.55*sip,0,.15)}
   P.browR[2]=-brow;P.browL[2]=brow}
  if(stiff){P.armL=[.15,0,.35];P.foreL=[-1.85,0,-.72];   // the clipboard never leaves that arm
   if(M==='cheer'){P.foreR=[-.3,0,0];by=.012;lid=-.8}
   if(M==='panic'){P.foreR=[-.5,0,0];by=.016;lid=-1.2}
   if(M==='sad'){P.armR=[.1,0,-.14];P.foreR=[-.25,0,0];P.hd[0]=.34;brow=-.3;lid=-.2}
   if(M==='cross'){P.armR=[.1,0,-.95];P.foreR=[-.2,0,1.7];brow=.5;lid=-.3}
   if(M==='shrug'){P.armR=[-.3,0,-.75];P.foreR=[-1.1,0,-.5];by=.012;brow=-.1}
   if(M==='think'||M==='listen'){P.armR=[.1,0,-.5];P.foreR=[-2.3,0,.35]}
   if(M==='point')P.foreR=[-.05,0,0];
   if(M==='doff'){const k=Math.sin(Math.min(1,t/1.2)*3.14);P.armR=[0,0,-.3-1.85*k];P.foreR=[-.4*(1-k),0,-1.15*k];P.hd=[.22*k,0,.1*k]}
   P.browR[2]=-brow;P.browL[2]=brow}
  if(hen){if(M==='cheer'||M==='panic')lid=-.7;if(M==='cross')lid=.3;if(M==='lookup'||M==='listen')lid=-.25;if(M==='sad')lid=.5}
  if(this.walk){const c=Math.sin(clock*11);up=.05*Math.abs(c);P.legR[0]=.75*c;P.legL[0]=-.75*c;if(stiff){P.foreR=[-1.9,0,.2];P.hd[0]=-.13}else if(!hen){P.armR[0]=-.6*c;P.armL[0]=.6*c}P.body[2]=.06*c;if(hen)P.hd[0]=.18*Math.sin(clock*22)}
  if(this.talk&&!still){const v=Math.abs(Math.sin(w*13)*Math.sin(w*5.3+1));P.hd[0]+=-.1*v;P.hd[2]+=.07*Math.sin(w*4.1);if(!hen){if(M==='idle'){P.armR=[-.75-.4*Math.sin(w*4.3),.2,-.25];if(big){P.armR=[-.35-.25*Math.sin(w*4.3),0,-.42];P.foreR=[-1.15-.3*Math.sin(w*4.3+.8),0,0]}if(stiff){P.armR=[-.15-.2*Math.sin(w*4.3),0,-.5];P.foreR=[-1.9-.3*Math.sin(w*4.3+.8),0,.1]}}if(big||stiff)by=Math.max(by,(big?.014:.008)*v);sq+=.012*v}this.open=v}else this.open=(this.open||0)*.7;
  for(const n in P)if(j[n]){const r=j[n].rotation,q=still?1:e;r.x+=(P[n][0]-r.x)*q;r.y+=(P[n][1]-r.y)*q;r.z+=(P[n][2]-r.z)*q}
  if(stiff)j.board.quaternion.copy(j.armL.quaternion).multiply(j.foreL.quaternion).invert().multiply(UPR);
  this.up=(this.up||0)+(up-(this.up||0))*(still?1:Math.min(1,dt*22));this.g.position.y=this.lift+this.up*this.g.scale.y;j.body.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));
  if(hen)j.mouth.rotation.x=.7*this.open;else j.mouth.scale.set(1,.35+1.5*this.open,1);
  if(clock>this.blink)this.blink=clock+rnd(1.8,4.5);const bl=this.blink-clock<.11;
  if(j.lidR){const q=still?1:Math.min(1,dt*(bl?60:16)),l=bl&&!still?1.5:lid;this.lid=(this.lid??lid)+(l-(this.lid??lid))*q;for(const n of['lidR','lidL'])j[n].rotation.set(this.lid,0,(n==='lidL'?1:-1)*(hen?-.16:M==='cross'?.3:0));
   const gx=still?0:Math.sin(Math.floor(w*.8)*2.7)*.35,k=this.who==='mate'?.012:.015;j.pup.position.x+=((this.gaze??0)*k+gx*k-j.pup.position.x)*q;j.pup.position.y+=((M==='lookup'||M==='reach'?.012:M==='sad'||M==='read'?-.012:0)-j.pup.position.y)*q;
   if(j.browR)for(const n of['browR','browL'])j[n].position.y+=(this.base[n].y+by-j[n].position.y)*(still?1:e)}
  else j.eyes.scale.y=bl&&!still?.12:M==='panic'?1.25:1}}

/* ---------- Two armies for the bunker chapter: they stand in for the orcs, so every board and rule still works ---------- */
function henPiece(t){const k=new Kit,a=new Kit,Wt=0xfffaf0,CR=0xf1e2c4,BK=0xf59a1f,RD=0xe0342c;let h=.8,ax=.2,ay=.34,wing=true;
 const legs=(y=.12,x=.07)=>{for(const e of[-1,1])k.cyl(.02,.02,y,BK,e*x,y/2,0).box(.09,.025,.12,.01,BK,e*x,.012,.03)};
 const hen=(y,r,c=Wt,hy=y+r*1.35,hz=r*.45)=>{k.ball(r,c,0,y,0,{s:[1,.95,1.1]}).ball(r*.62,c,0,hy,hz,{s:[.95,1.05,.95]}).cyl(r*.45,r*.7,r*.6,c,0,(y+hy)/2+r*.15,hz*.7).cyl(0,r*.24,r*.62,BK,0,hy-r*.05,hz+r*.75,{rx:1.5708}).ball(r*.2,RD,0,hy-r*.42,hz+r*.52,{s:[.8,1.3,.6]});for(const s of[-.35,0,.35])k.cyl(.01,r*.38,r*1.2,s?CR:c,s*r,y+r*.7,-r*.95,{rx:-.75,rz:-s*.6});eyes(k,hy+r*.12,hz+r*.42,r*.36,r*.2)};
 const comb=(y,z,r)=>{for(let i=0;i<3;i++)k.ball(r*(1-.12*i),RD,0,y-.05*r*i,z+r*.5-i*r*1.1,{s:[.6,1.2,1]})};
 if(t==='p'){for(const e of[-1,1])k.box(.09,.03,.13,.012,BK,e*.07,.015,.03);k.ball(.2,0xffd93a,0,.2,0,{s:[1,.95,.95]}).ball(.155,0xffe15c,0,.43,.03).cyl(0,.045,.1,0xff7a1a,0,.41,.2,{rx:1.5708});eyes(k,.47,.15,.075,.042);k.cyl(.2,.16,.14,Wt,0,.09,-.005).ball(.03,0xffd93a,.02,.6,.02).ball(.024,0xffd93a,-.03,.59,0);for(let i=0;i<7;i++)k.cyl(0,.055,.08,Wt,Math.sin(i*.9)*.175,.18,Math.cos(i*.9)*.165);h=.62;ax=.19;ay=.27}
 if(t==='n'){k.ball(.25,0xff62c8,0,.24,-.02,{s:[1,.95,1.15]}).ball(.13,0xff62c8,0,.52,.3).ball(.07,0xff62c8,0,.5,.42,{s:[1.1,.8,1]});for(const e of[-1,1])k.cyl(.02,.045,.17,0xff8fd8,e*.08,.68,.26,{rz:-e*.25}).cyl(.02,.02,.1,0x7a2a5c,e*.17,.55,.24,{rz:1.57}).cyl(.03,.03,.2,BK,e*.2,.33,.05,{rx:-.5});eyes(k,.56,.39,.06,.035);hen(.6,.17,Wt,.86,.04);comb(.99,.04,.045);h=1.08;ay=.62;ax=.17}
 if(t==='b'){legs(.13);hen(.32,.2,0xf6d9b8,.68,.06);comb(.82,.05,.045);k.cyl(.014,.014,.62,0x5a3a63,.24,.68,.1).cyl(.02,.4,.17,0x2aa8ff,.24,1.05,.1).cyl(0,.025,.08,GOLD,.24,1.17,.1);for(let i=0;i<8;i++)k.ball(.03,i%2?WHITE:0x2aa8ff,.24+Math.sin(i*.785)*.38,.965,.1+Math.cos(i*.785)*.38);h=1.2;ay=.38}
 if(t==='r'){for(const x of[-.2,.2])for(const z of[-.16,.16])k.cyl(.035,.045,.16,0x6b4526,x,.08,z);k.box(.56,.42,.48,.04,0xc9713a,0,.36,0);for(const y of[.24,.36,.48])k.box(.58,.018,.5,.004,0x8f4a22,0,y,0);k.box(.72,.07,.4,.02,0x8a2f2f,0,.68,.16,{rx:.62}).box(.72,.07,.4,.02,0x8a2f2f,0,.68,-.16,{rx:-.62}).cyl(.13,.13,.03,DARK,0,.4,.245,{rx:1.5708}).box(.28,.02,.2,.008,0x8f4a22,0,.18,.34,{rx:.5});k.ball(.1,Wt,0,.42,.26).cyl(0,.035,.09,BK,0,.4,.38,{rx:1.5708});eyes(k,.45,.33,.045,.03);comb(.525,.27,.03);h=.95;wing=false}
 if(t==='q'){legs(.16,.08);hen(.4,.23,Wt,.8,.07);k.ball(.09,0xc678ff,-.16,.58,.14).ball(.09,0xb45cf5,.16,.58,.14).ball(.1,0xc678ff,0,.55,.23).ball(.09,0xb45cf5,-.2,.6,0).ball(.09,0xc678ff,.2,.6,0).ball(.1,0xb45cf5,0,.62,-.13);crown(k,1.0,.11,.05);for(const e of[-1,1])k.box(.05,.02,.02,.005,DARK,e*.12,.88,.19,{rz:e*.5});k.ball(.026,GOLD,-.14,.72,.09).ball(.026,GOLD,.14,.72,.09);h=1.2;ay=.46;ax=.23}
 if(t==='k'){legs(.15,.1);hen(.42,.28,Wt,.9,.08);comb(1.12,.08,.06);k.box(.5,.44,.06,.03,0xd3273a,0,.4,-.32,{rx:-.2}).ring(.2,.05,WHITE,0,.68,.03,{rx:1.45}).ball(.05,GOLD,0,.6,.27);crown(k,1.14,.15,-.03);h=1.4;ay=.48;ax=.28}
 if(!wing)return{body:k.mesh(),h};const r={p:.09,n:.1,b:.12,q:.14,k:.17}[t],wc=t==='p'?0xffcf1f:CR;for(const e of[-1,1])a.ball(r,wc,e*ax,-r*.5,-.02,{s:[.4,1,1.2]});const am=a.mesh();am.position.set(0,ay+.06,0);return{body:k.mesh(),arm:am,h}}
function council(t){const k=new Kit,a=new Kit,HI=0xd8f23a,SU=0x5b6478,SK=0xf3c9a6,OR=0xff6a24,NV=0x2a3550;let h=1;
 const cap=(y,r,z=0)=>k.cyl(r*1.05,r*.95,r*.5,NV,0,y+r*.5,z).cyl(r*.95,r,r*.35,0x1b2338,0,y+r*.12,z).box(r*1.4,.03,r*.8,.01,0x14192a,0,y+.01,z+r*.95,{rx:.25});
 const clerk=(o,m)=>figure({skin:SK,cloth:HI,belt:0xeef2f6,boot:0x241f2c,w:.32,h:.34,hr:.18,...o,more:(K,y,r,w,by)=>{K.cyl(.01,.035,.2,0xd3273a,0,by+.03,w*.42,{s:[1,1,.5]});m&&m(K,y,r)}});
 if(t==='p'){k.box(.42,.06,.42,.03,OR,0,.03,0).cyl(.05,.17,.5,OR,0,.31,0).cyl(.112,.137,.1,WHITE,0,.29,0).cyl(.066,.09,.09,WHITE,0,.46,0);eyes(k,.4,.1,.06,.05);k.box(.09,.02,.03,.006,DARK,0,.29,.135);h=.62;for(const e of[-1,1])a.cyl(.02,.02,.16,DARK,e*.17,-.05,.04,{rz:e*.7}).ball(.04,WHITE,e*.23,-.11,.05);const am=a.mesh();am.position.set(0,.32,0);return{body:k.mesh(),arm:am,h}}
 if(t==='n'){k.ball(.13,0x2b2730,0,.14,-.28,{s:[.6,1,1]}).ball(.13,0x2b2730,0,.14,.34,{s:[.6,1,1]}).box(.2,.12,.62,.05,0xe9edf2,0,.24,0).box(.3,.36,.09,.05,0xe9edf2,0,.42,.3,{rx:-.25}).box(.3,.05,.1,.02,0x2aa8ff,0,.36,.35,{rx:-.25}).box(.24,.08,.3,.035,DARK,0,.35,-.14).cyl(.02,.02,.42,DARK,0,.63,.23,{rz:1.57}).ball(.055,0xfff3b0,0,.52,.36);
  k.box(.28,.3,.22,.09,HI,0,.54,-.1).box(.29,.04,.23,.01,0xeef2f6,0,.5,-.1).ball(.155,SK,0,.83,-.08).ball(.175,WHITE,0,.88,-.1).box(.3,.03,.02,.01,0x2aa8ff,0,.9,.07);eyes(k,.83,.05,.06,.038);h=1.1;a.cyl(.035,.035,.3,HI,0,-.06,.15,{rx:1.25}).ball(.045,SK,0,-.02,.3);const am=a.mesh();am.position.set(-.17,.62,-.08);return{body:k.mesh(),arm:am,h}}
 if(t==='b'){const m=clerk({cloth:HI,h:.44,tap:.75,arm:A=>A.cyl(.02,.02,.95,WHITE,0,.18,.1).cyl(.19,.19,.04,OR,0,.72,.1,{rx:1.5708}).cyl(.16,.16,.05,0xffe03a,0,.72,.1,{rx:1.5708}).box(.2,.045,.06,.01,DARK,0,.72,.1)},(K,y,r)=>{K.cyl(r*1.05,r*.95,.1,NV,0,y+r*.95,0).cyl(r*1.7,r*1.7,.025,NV,0,y+r*.7,0)});m.h=1.25;return m}
 if(t==='r'){k.box(.52,.78,.46,.045,0x8b98a8,0,.45,0).box(.56,.05,.5,.02,0x6d7a8a,0,.05,0).box(.56,.05,.5,.02,0x6d7a8a,0,.86,0);for(const y of[.22,.46,.7])k.box(.44,.2,.03,.015,0xa7b3c2,0,y,.235);for(const y of[.18,.42])k.box(.16,.035,.05,.012,0x4a5566,0,y,.26);eyes(k,.72,.25,.1,.055);k.box(.26,.03,.05,.01,DARK,0,.6,.26);for(const[x,z,r]of[[-.1,-.05,.2],[.09,.04,-.3]])k.box(.24,.05,.3,.01,WHITE,x,.92,z,{ry:r});k.box(.2,.04,.26,.01,0xffe9a8,0,.97,0,{ry:.5});h=1.05;return{body:k.mesh(),h}}
 if(t==='q'){const m=clerk({cloth:0xb03a7a,h:.46,tap:.72,w:.36,hr:.2,arm:A=>A.cyl(.03,.045,.26,0x7a4a2a,0,.12,.1).ball(.06,0x7a4a2a,0,.27,.1).box(.24,.1,.24,.025,0x3c4054,0,-.05,.1).box(.22,.03,.22,.01,0xd3273a,0,-.11,.1)},(K,y,r)=>{K.ball(r*1.08,0xc9ced8,0,y+.04,-.05).ball(.11,0xc9ced8,0,y+r*1.15,-.04).box(r*.75,.02,.02,.005,DARK,0,y+.03,r*1.05);for(const e of[-1,1])K.ring(.055,.01,0xd3273a,e*r*.42,y+r*.12,r*1.08);crown(K,y+r*1.05,.12,.06)});m.h=1.3;return m}
 const m=clerk({cloth:SU,w:.42,h:.5,hr:.21,arm:A=>A.box(.3,.4,.03,.012,0x9a6235,0,.12,.14).box(.24,.32,.02,.006,WHITE,0,.1,.16).box(.12,.05,.03,.01,0xc3ccd8,0,.29,.165)},(K,y,r)=>{K.box(.45,.34,.36,.1,HI,0,.42,0,{tap:.94}).box(.46,.05,.37,.02,0xeef2f6,0,.36,0).cyl(.012,.045,.24,0xd3273a,0,.44,.2,{s:[1,1,.5]});K.cyl(.03,.05,.13,0xe9a987,0,y-.03,r*1.1,{rx:1.4});for(const e of[-1,1])K.ring(.062,.012,DARK,e*r*.42,y+r*.12,r*1.02);K.cyl(r,r*.95,.1,NV,0,y+r*.72,0).box(.3,.025,.16,.01,0x14192a,0,y+r*.6,r*.9,{rx:.25});crown(K,y+r*1.05,.15)});m.h=1.45;return m}
const FOES={hens:{build:henPiece,sides:['Cars','Hens'],team:0xffd93a,badge:'#ffd93a',names:{p:'Chick',n:'Bouncy hen',b:'Brolly hen',r:'Hen house',q:'Posh hen',k:'Big Mate'},
  bag:{p:'bump banana juggle pie boogie',n:'stomp launch juggle pancake',b:'ufo trapdoor toss spin balloon',r:'gulp anvil pancake hammer',q:'launch boogie spin toss juggle',k:'scare anvil pie balloon trapdoor'},
  cry:{bump:'PECK!',spin:'FLAPPY!',juggle:'EGG AND SPOON!',balloon:'POP!',stomp:'SPLAT!',launch:'BA-GAWK!',zap:'BOK!',toss:'WHEEE!',hammer:'PECK PECK PECK!',scare:'BA-GAWK!',gulp:'GULP!',anvil:'BIG EGG!',banana:'WHOOPSIE!',boogie:'CHICKEN DANCE!',ufo:'BYE BYE!',trapdoor:'MIND THE GAP!',pie:'EGG PIE!',rocket:'FLY, MY PRETTY!',pancake:'OMELETTE!'}},
 council:{build:council,sides:['Cars','Council'],team:0xd8f23a,badge:'#d8f23a',names:{p:'Traffic cone',n:'Moped warden',b:'Lollipop warden',r:'Filing cabinet',q:'Head of Stamping',k:'Clipboard Clive'},
  bag:{p:'bump banana juggle balloon pie',n:'stomp launch bump rocket pancake',b:'ufo trapdoor spin toss launch',r:'gulp anvil pancake stomp',q:'hammer pancake anvil boogie toss',k:'scare trapdoor hammer anvil pie'},
  cry:{bump:'TICKETED!',spin:'WRONG WAY!',juggle:'RED TAPE!',balloon:'POP!',stomp:'NO WAITING!',launch:'TOWED AWAY!',zap:'FINED!',toss:'NEXT!',hammer:'STAMP STAMP STAMP!',scare:'YOU CAN\u2019T PARK THERE!',gulp:'FILED!',anvil:'HEAVY FINE!',banana:'WET FLOOR!',boogie:'OFFICE PARTY!',ufo:'RELOCATED!',trapdoor:'DEPARTMENT CLOSED!',pie:'LUNCH BREAK!',rocket:'EXPRESS POST!',pancake:'APPROVED!'}}};
const ORCS={names:WORLDS[3].names[1],sides:WORLDS[3].sides,team:0xff3fb0};let foe='';
/* The simple figures are a little small next to the cars, so they are stood on tiptoe */
const larger=(M,k)=>{const w=m=>{const g=new T.Group;m.scale.setScalar(k);g.add(m);return g};if(M.arm){const p=M.arm.position.clone().multiplyScalar(k);M.arm.position.set(0,0,0);M.arm=w(M.arm);M.arm.position.copy(p)}M.body=w(M.body);M.h*=k;return M};

/* ---------- More ways to go: props that turn up for one gag ---------- */
const prop=(f,shade=true)=>{const k=new Kit;f(k);const m=k.mesh();dyn.add(m);return m};
const NEWHITS={
 async anvil(o,v,d,c){const b=v.g.position.clone(),sh=new T.Mesh(new T.CircleGeometry(.5,24),mat(0x120c18));sh.rotation.x=-1.5708;sh.position.copy(b).setY(.05);dyn.add(sh);
  const m=prop(k=>k.box(.8,.26,.42,.05,0x4a4f63,0,.62,0).box(.34,.3,.3,.04,0x3c4054,0,.38,0).box(.62,.2,.42,.05,0x4a4f63,0,.12,0).cyl(.02,.17,.4,0x4a4f63,.56,.64,0,{rz:-1.5708}));m.position.copy(b).setY(8);m.visible=false;
  fx('fall');await tween(620,t=>{sh.scale.setScalar(.15+.95*t);swingArm(o,-1.5*Math.sin(t*3.14));v.inn.rotation.x=-.35*t},'in');m.visible=true;await tween(230,t=>{m.position.y=8-7.75*t;m.rotation.z=.2*(1-t)},'lin');v.inn.rotation.x=0;v.inn.scale.set(1.35,.16,1.35);c('stomp');dyn.remove(sh);
  await tween(240,t=>{m.position.y=.25+.45*Math.sin(t*3.14);m.rotation.z=.16*Math.sin(t*3.14)},'lin');await wait(330);shatter(v,d);await tween(260,t=>m.scale.setScalar(1-t+.001),'in');dyn.remove(m)},
 async banana(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone(),m=prop(k=>{for(let i=0;i<4;i++){const r=i*1.571+.4;k.ball(.1,i%2?0xffd91f:0xf5c400,Math.sin(r)*.15,.06,Math.cos(r)*.15,{s:[.75,.45,1.9],ry:r})}k.cyl(.035,.055,.17,0xffe45a,0,.14,0).ball(.035,0x5a3a14,0,.23,0)});
  await tween(170,t=>swingArm(o,-1.4*t));const q=b.clone().addScaledVector(d,-.12);await tween(420,t=>{m.position.lerpVectors(a,q,t);m.position.y=.5*(1-t)+1.1*Math.sin(t*3.14);m.rotation.y=t*12;swingArm(o,-1.4+2.2*Math.min(1,t*2.5))},'lin');m.position.y=.03;fx('splat',.35);await wait(200);swingArm(o,0);
  c('spin');await tween(780,t=>{v.g.position.copy(b).addScaledVector(d,.35*t);v.g.position.y=1.7*Math.sin(t*3.05);v.inn.rotation.x=-t*10.2;m.position.addScaledVector(d,-.02);m.position.y=.03+.5*Math.sin(Math.min(1,t*1.6)*3.14);m.rotation.y+=.4},'lin');fx('thud');shatter(v,d);await tween(180,t=>m.scale.setScalar(1-t+.001));dyn.remove(m)},
 async boogie(o,v,d,c){const a=o.g.position.clone(),y=o.g.rotation.y,vy=v.g.rotation.y;for(let i=0;i<4;i++){const e=i%2?1:-1;fx('cowbell');await tween(230,t=>{const s=Math.sin(t*3.14);for(const x of[o,v]){x.inn.rotation.z=e*.3*s;x.g.position.y=.22*s;swingArm(x,-1.6*s)}if(i>1){o.g.rotation.y=y+(i-2+t)*3.1416;v.g.rotation.y=vy-(i-2+t)*3.1416}},'lin')}
  await tween(150,t=>o.g.position.copy(a).addScaledVector(d,-.25*t));await tween(110,t=>{o.g.position.copy(a).addScaledVector(d,-.25+.6*t);o.inn.rotation.z=.4*t},'in');c('bump');await Promise.all([hitFx.fly(v,d,720,2,11),tween(260,t=>o.inn.rotation.z=.4*(1-t))])},
 async ufo(o,v,d,c){const b=v.g.position.clone(),m=prop(k=>{k.ball(.62,0x9aa3c7,0,0,0,{s:[1.25,.3,1.25]}).ball(.34,0x7ff0ff,0,.16,0,{s:[1,.85,1]});for(let i=0;i<8;i++)k.ball(.075,i%2?0xffe03a:0xff62c8,Math.sin(i*.785)*.68,-.03,Math.cos(i*.785)*.68)}),bm=new T.Mesh(new T.CylinderGeometry(.2,.62,1,20,1,true),new T.MeshBasicMaterial({color:lin(0xb6ff7a),transparent:true,opacity:.45,side:T.DoubleSide,depthWrite:false}));
  m.position.copy(b).setY(7);fx('ufo');await tween(520,t=>{m.position.y=7-4.8*t;m.position.x=b.x+Math.sin(t*9)*.7*(1-t);m.rotation.y=t*6;swingArm(o,-1.7*t)},'out');dyn.add(bm);bm.position.copy(b).setY(1.25);bm.scale.y=2.4;c('zap');
  await tween(900,t=>{m.rotation.y+=.12;v.g.position.y=2.2*t*t;v.inn.rotation.y=t*13;v.inn.rotation.z=.3*Math.sin(t*20);v.inn.scale.setScalar(1-.85*Math.max(0,t-.45)/.55);bm.material.opacity=.35+.15*Math.sin(t*50)},'lin');v.g.visible=false;dyn.remove(bm);fx('gulp');await tween(180,t=>m.scale.set(1+.2*Math.sin(t*3.14),1-.3*Math.sin(t*3.14),1+.2*Math.sin(t*3.14)));fx('whoosh');
  const e=b.x>=0?1:-1;await tween(520,t=>{m.position.set(b.x+e*7*t,2.5+4*t,b.z-2*t);m.rotation.z=-e*.5*t;swingArm(o,-1.7*(1-t))},'in');dyn.remove(m)},
 async trapdoor(o,v,d,c){const b=v.g.position.clone(),h=new T.Mesh(new T.CircleGeometry(.47,28),mat(0x07030d));h.rotation.x=-1.5708;h.position.copy(b).setY(.045);h.material.opacity=1;dyn.add(h);await tween(160,t=>swingArm(o,-1.2*t));fx('creak');await tween(260,t=>{h.scale.setScalar(t+.001);v.g.position.y=.28*t;swingArm(o,-1.2*(1-t))},'back');
  await tween(800,t=>{v.inn.rotation.y=.8*Math.sin(t*12.57);v.g.position.y=.28+.05*Math.sin(t*38);v.inn.rotation.x=t>.7?.3*(t-.7)/.3:0},'lin');v.inn.rotation.set(0,0,0);c('launch');await tween(430,t=>{v.g.position.y=.28-3.2*t;v.inn.scale.set(1-.35*t,1+.5*t,1-.35*t);v.inn.rotation.y=t*5},'in');v.g.visible=false;await wait(220);puffs(b,6,1);fx('thud');await tween(180,t=>h.scale.setScalar(1-t+.001));dyn.remove(h)},
 async pie(o,v,d,c){const a=o.g.position.clone().setY(.75),b=v.g.position.clone(),q=b.clone().addScaledVector(d,-.24).setY(.62),m=prop(k=>k.cyl(.3,.22,.11,0xd99a4a,0,0,0).ball(.25,0xfff6e6,0,.07,0,{s:[1,.6,1]}).ball(.06,0xe8352e,0,.25,0));m.position.copy(a);await tween(220,t=>{swingArm(o,-1.5*t);o.inn.rotation.x=-.2*t;m.position.copy(a).setY(.75+.3*t)});
  await tween(240,t=>{m.position.lerpVectors(a,q,t);m.position.y+=.35*Math.sin(t*3.14)+.3*(1-t);m.rotation.set(d.z*1.4*t,0,-d.x*1.4*t);swingArm(o,-1.5+2.5*t);o.inn.rotation.x=-.2+.5*t},'in');dyn.remove(m);c('bump');burst(q,[0xfff6e6,0xffffff,0xffe9c4],14,2.4,2.6,1);
  const f=new Kit;f.ball(.27,0xfff6e6,0,.6,.2,{s:[1,.9,.55]}).ball(.12,0xffffff,-.16,.45,.22).ball(.1,0xfff6e6,.17,.72,.2).ball(.05,0xe8352e,.03,.72,.36);const cr=f.mesh();v.inn.add(cr);
  await Promise.all([tween(300,t=>{swingArm(o,1-t);o.inn.rotation.x=.3*(1-t)}),tween(980,t=>{const r=.2*Math.sin(t*3.14);v.g.position.set(b.x+Math.sin(t*11)*r,Math.abs(Math.sin(t*16))*.08,b.z+Math.cos(t*11)*r);v.inn.rotation.y=t*9;v.inn.rotation.z=.25*Math.sin(t*18)},'lin')]);await tween(260,t=>{v.inn.rotation.x=-1.5*t},'in');fx('thud');v.inn.remove(cr);shatter(v,d)},
 async rocket(o,v,d,c){const b=v.g.position.clone(),k=new Kit;k.cyl(.13,.13,.62,0xe8352e,0,.62,-.3).cyl(.01,.19,.24,0xffe03a,0,1.04,-.3).cyl(.12,.17,.1,0x3c4054,0,.28,-.3).box(.05,.24,.2,.02,0x2aa8ff,.15,.36,-.3).box(.05,.24,.2,.02,0x2aa8ff,-.15,.36,-.3);const m=k.mesh();v.inn.add(m);v.inn.updateWorldMatrix(true,true);
  await tween(200,t=>{m.scale.setScalar(t+.001);swingArm(o,-1.2*t)},'back');fx('fuse',1,.6);const tail=()=>{const p=new T.Vector3(0,.22,-.3).applyMatrix4(v.inn.matrixWorld);p.y-=.2;return p};await tween(640,t=>{v.inn.rotation.z=.07*Math.sin(t*70);swingArm(o,-1.2*(1-t));if(Math.random()<.5)burst(tail(),[0xffe03a,0xff7a1a],2,1.2,1)},'lin');c('launch');
  await tween(820,t=>{v.g.position.set(b.x+Math.sin(t*14)*.5*t,6.4*t*t,b.z+Math.cos(t*14)*.4*t);v.inn.rotation.y=t*14;if(Math.random()<.6)burst(tail(),[0xff7a1a,0xffd23a,0xffffff],2,.8,.5)},'lin');v.g.visible=false;v.inn.remove(m);fx('fireworks');for(const e of[0,.5])burst(v.g.position.clone().setY(3.4+e),[0xff62c8,0xffe03a,0x59ff9a,0x2aa8ff,0xffffff],16,4.5,4,2);await wait(260)},
 async pancake(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone();await tween(220,t=>o.g.position.copy(a).addScaledVector(d,-.3*t));await tween(260,t=>{o.g.position.copy(a).addScaledVector(d,-.3+1.12*t);o.g.position.y=.32*Math.max(0,t-.5)*2;const k=Math.max(0,t-.4)/.6;v.inn.scale.set(1+.4*k,1-.9*k,1+.4*k)},'in');c('stomp');
  for(let i=0;i<2;i++){fx('thud',.7);await tween(210,t=>{o.g.position.copy(b).addScaledVector(d,(i?.22:-.22)*Math.sin(t*3.14));o.g.position.y=.12;o.inn.rotation.z=(i?.1:-.1)*Math.sin(t*3.14)},'lin')}await tween(260,t=>{o.g.position.lerpVectors(b,a,t);o.g.position.y=.12*(1-t)+.3*Math.sin(t*3.14)});await wait(180);
  fx('twang');v.inn.scale.set(1.4,1,.05);await tween(260,t=>{v.inn.rotation.x=-1.5*(1-t)},'back');await tween(980,t=>{v.g.position.set(b.x+Math.sin(t*9)*.55*t,3.8*t*t,b.z+d.z*t);v.inn.rotation.z=.5*Math.sin(t*9);v.inn.rotation.y=.6*Math.sin(t*6);v.inn.scale.set(1.4*(1-.7*t),1-.7*t,.05)},'lin');v.g.visible=false}};
Object.assign(hitFx,NEWHITS);const ASIDE=new Set(['anvil','banana','ufo','trapdoor','pie','rocket']);

/* ================= OWN MOVES: every painted car and orc has its own captures, ways of travelling and habits =================
   o.j holds joints a gag or a move is steering, o.fj the same for idle habits: {joint:{x,y,z turns, dy,dz slides, s size}}. pose() reads them. */
const jnt=(o,n,v)=>{if(o.rg&&o.rg.p[n])(o.j||(o.j={}))[n]=v},fjnt=(o,n,v)=>{if(o.rg&&o.rg.p[n])(o.fj||(o.fj={}))[n]=v};
const bump3=t=>Math.sin(Math.max(0,Math.min(1,t))*3.1416),ease2=t=>t*t*(3-2*t);
/* turn a figure about its middle, not its feet */
const abQ=new T.Quaternion,abE=new T.Euler,abV=new T.Vector3;
function about(I,x,y,z,h=.45){I.rotation.set(x,y,z);abQ.setFromEuler(abE.set(x,y,z));abV.set(0,h,0).applyQuaternion(abQ);I.position.set(-abV.x,h-abV.y,-abV.z)}
const bye=async(m,ms=180)=>{await tween(ms,t=>m.scale.setScalar(1.001-t),'in');m.parent&&m.parent.remove(m);m.traverse(n=>n.geometry&&n.geometry.dispose())};
const aim=(o,v)=>v.g.position.clone().sub(o.g.position).setY(0).normalize();
const slide=(o,a,d,x,y,ms,e)=>tween(ms,t=>o.g.position.copy(a).addScaledVector(d,x+(y-x)*t),e);
const soot=(p,d,n=3)=>{if(calm.matches)n=1;for(let i=0;i<n&&bits.length<90;i++){const m=new T.Mesh(bitG[1],matOf(i%2?0x4a4458:0x6d667c)),l=rnd(.4,.7);m.position.set(p.x+rnd(-.25,.25),p.y+rnd(.15,.75),p.z+rnd(-.25,.25));SC.add(m);bits.push({m,smoke:rnd(2,3.6),x:d.x*1.6+rnd(-.4,.4),y:rnd(.2,.8),z:d.z*1.6+rnd(-.4,.4),l,L:l})}};
const flatten=(v,k)=>v.inn.scale.set(1+.4*k,1-.88*k,1+.4*k),jolt=(k=.12)=>{shake=calm.matches?0:k};
const OWNHITS={
 /* ----- Cars ----- */
 // Bubble car: the ball on its roof is on a spring
 async popnut(o,v,d,c){const h=o.rg&&o.rg.p.head,k=h?o.rg.p.yaw.scale.x:.6,b0=h?h.position.y:.8,L=o.g.position.distanceTo(v.g.position)/k,vh=(v.h||1)/k,K=new Kit;for(let i=0;i<9;i++)K.ring(.13,.028,0xc9d2dc,0,.055+i*.11,0,{rx:1.45});const sp=K.mesh(false,0);if(h){o.rg.p.chassis.add(sp);sp.position.copy(h.position)}else dyn.add(sp);sp.scale.y=.01;
  const go=(y,z)=>{jnt(o,'head',{x:Math.atan2(z,Math.max(.2,y))*.8,dy:y,dz:z});sp.rotation.x=Math.atan2(z,y);sp.scale.y=Math.max(.01,Math.hypot(y,z)/1)};
  await squash(o,.3,200);fx('boing');await tween(300,t=>go(1.35*t,-.35*t),'back');const top=Math.max(.05,vh-b0+.05);
  for(let i=0;i<2;i++){const y0=i?1.15:1.35,z0=i?L*.5:-.35,low=top-(i?vh*.72:vh*.3);await tween(150,t=>go(y0+(low-y0)*t*t,z0+(L-z0)*t),'lin');if(i)c('popnut');else fx('bonk');jolt(.1);flatten(v,i?1:.35);if(!i)await tween(210,t=>go(low+(1.15-low)*t,L-L*.5*t),'out')}
  await wait(150);shatter(v,d);const y1=top-vh*.72;await tween(330,t=>go(y1*(1-t)+.5*bump3(t),L*(1-t)),'io');o.j=null;sp.parent.remove(sp);fx('boing',.5);await squash(o,.2,170)},
 // Bubble car: turns its exhaust on them
 async backfire(o,v,d,c){const y=o.g.rotation.y,b=v.g.position.clone(),src=()=>o.g.position.clone().addScaledVector(d,.35);await turn(o,y+3.1416,200);hit('engine',.8,.8)||snd('step');let n=0;
  await tween(700,t=>{o.inn.position.x=.025*Math.sin(t*90);o.inn.rotation.x=.12*t;if(t>n){n+=.1;soot(src(),d,3)}v.inn.rotation.z=.14*Math.sin(t*34)*t;v.inn.scale.y=1-.1*Math.abs(Math.sin(t*16))*t},'lin');fx('fuse',.6,.25);await tween(240,t=>{o.inn.scale.set(1+.14*t,1-.16*t,1+.14*t);v.inn.rotation.z=.1*Math.sin(t*20)});
  o.inn.scale.set(1,1,1);o.inn.position.x=0;soot(src(),d,7);burst(src(),[0xff7a1a,0xffe03a,0xffffff],10,3,2);c('backfire');const a=o.g.position.clone();await Promise.all([hitFx.fly(v,d,680,1.8,13),tween(420,t=>{o.g.position.copy(a).addScaledVector(d,-.16*bump3(t));o.inn.rotation.x=.12*(1-t)})]);await turn(o,y,180)},
 // Pony: about turn, both back wheels
 async buck(o,v,d,c){const y=o.g.rotation.y,a=o.g.position.clone();await turn(o,y+3.1416,220);await tween(220,t=>{o.inn.rotation.x=-.3*t;jnt(o,'head',{x:-.3*t})});fx('whoosh',.7);
  await tween(150,t=>{o.inn.rotation.x=-.3+1.15*t;o.g.position.copy(a).addScaledVector(d,.2*t).setY(.18*t);jnt(o,'head',{x:-.3+.9*t})},'in');c('buck');await Promise.all([hitFx.fly(v,d,820,3,14),(async()=>{await wait(90);await tween(260,t=>{o.inn.rotation.x=.85*(1-t);o.g.position.copy(a).addScaledVector(d,.2*(1-t)).setY(.18*(1-t));jnt(o,'head',{x:.6*(1-t)})},'in');fx('thud',.5);for(let i=0;i<2;i++)await tween(130,t=>jnt(o,'head',{x:-.35*bump3(t)}),'lin');o.j=null})()]);await turn(o,y,200)},
 // Pony: grabs them in its teeth and gives them a good shake
 async chomp(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone(),sx=d.z,sz=-d.x;await tween(230,t=>{o.g.position.copy(a).addScaledVector(d,-.15*t);jnt(o,'head',{x:-.55*t})});await tween(130,t=>{o.g.position.copy(a).addScaledVector(d,-.15+.3*t);jnt(o,'head',{x:-.55+1.2*t})},'in');c('chomp');
  await tween(200,t=>{v.g.position.copy(b).addScaledVector(d,-.12*t).setY(.45*t);v.inn.rotation.x=.5*t;jnt(o,'head',{x:.65-.5*t})});let n=0;await tween(800,t=>{const s=Math.sin(t*25.1);if(t*4>n){n++;fx('whoosh',.45)}jnt(o,'head',{x:.15,y:.6*s,z:.12*s});v.g.position.set(b.x-d.x*.12+sx*.38*s,.45+.06*Math.abs(s),b.z-d.z*.12+sz*.38*s);v.inn.rotation.z=-.55*s},'lin');
  fx('fling');const p=v.g.position.clone();await Promise.all([tween(300,t=>jnt(o,'head',{x:.15-1.1*bump3(t)})),tween(760,t=>{v.g.position.set(p.x+d.x*2.6*t,p.y+3.1*bump3(t)-p.y*t,p.z+d.z*2.6*t);v.inn.rotation.set(.5-13*t,3*t,0)},'lin')]);o.j=null;shatter(v,d)},
 // Mitre car: the hat trick
 async hat(o,v,d,c){const h=o.rg&&o.rg.p.head,k=h?o.rg.p.yaw.scale.x:.6,L=o.g.position.distanceTo(v.g.position)/k,b0=h?h.position.y:.8;await turn(o,head(o.g.position,v.g.position),60);const at1=(y,z,q={})=>jnt(o,'head',{dy:y,dz:z,...q});
  await squash(o,.22,170);fx('boing',.8);await tween(330,t=>at1(1.5*t,L*.35*t,{y:6.283*t}),'out');await tween(260,t=>at1(1.5+.35*bump3(t),L*(.35+.65*t),{y:6.283}),'lin');await tween(170,t=>{at1(1.5-(1.5+b0)*t,L,{y:6.283,s:1+.35*t});const q=Math.max(0,t-.35)/.65;v.inn.scale.set(1-.45*q,1-.55*q,1-.45*q)},'in');fx('thud',.8);jolt(.07);
  for(let i=0;i<3;i++){fx('bonk',.4);await tween(150,t=>{const e=(i%2?1:-1)*bump3(t);at1(-b0+.3*bump3(t),L,{y:6.283,z:.3*e,s:1.35});v.g.position.y=.12*bump3(t)},'lin')}v.g.visible=false;await wait(120);c('hat');
  burst(v.g.position,[0xff62c8,0xffe03a,0x59ff9a,0xffffff],10,2.4,3.6,2);await tween(260,t=>at1(-b0+(1.5+b0)*t,L,{y:6.283,x:-.5*bump3(t),s:1.35-.35*t}),'out');await tween(380,t=>at1(1.5*(1-t)+.4*bump3(t),L*(1-t),{y:6.283*(1-t)}),'io');o.j=null;fx('thud',.4);await squash(o,.18,160)},
 // Mitre car: tips forward and drills with its hat
 async drill(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone();await tween(200,t=>o.g.position.copy(a).addScaledVector(d,-.35*t));fx('creak',.6);await tween(240,t=>about(o.inn,1.35*t,0,0,.35),'back');let sp=0;hit('engine',.7,.9)||snd('step');
  await tween(420,t=>{sp=18*t*t;about(o.inn,1.35,0,0,.35);jnt(o,'head',{y:sp});o.g.position.copy(a).addScaledVector(d,-.35-.3*t)},'lin');await tween(170,t=>{jnt(o,'head',{y:sp+6*t});o.g.position.copy(a).addScaledVector(d,-.65+.45*t)},'in');sp+=6;c('drill');
  await tween(620,t=>{jnt(o,'head',{y:sp+16*t});v.inn.rotation.y=-24*t*t;v.g.position.copy(b).setY(.75*t);v.inn.rotation.z=.2*Math.sin(t*30);if(Math.random()<.35)burst(b.clone().setY(.4),[0xffe03a,0xffffff],2,2.4,2.4,2)},'lin');shatter(v,d,1.35);await tween(260,t=>{about(o.inn,1.35*(1-t),0,0,.35);o.g.position.copy(a).addScaledVector(d,-.2*(1-t));jnt(o,'head',{})},'back');o.inn.position.set(0,0,0);o.j=null},
 // Tower truck: loads them in the top and lights the fuse
 async cannon(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone(),H=(o.h||1.3)*.92;fx('whoosh');await tween(420,t=>{v.g.position.lerpVectors(b,a,t);v.g.position.y=H*t+.75*bump3(t);v.inn.scale.setScalar(1-.68*t);v.inn.rotation.x=-6.283*t},'lin');v.g.visible=false;fx('gulp',.6);await squash(o,.2,170);
  fx('fuse',1,.5);await tween(560,t=>{const s=1+.1*t*t+.03*Math.sin(t*60)*t;jnt(o,'head',{x:.38*t,z:.05*Math.sin(t*50),s});o.inn.rotation.x=-.1*t;if(Math.random()<.4)burst(a.clone().setY(H*.8),[0xffe03a,0xff7a1a],1,1,1.4)},'lin');
  v.g.visible=true;const p=a.clone().addScaledVector(d,.3).setY(H);v.g.position.copy(p);soot(p,d,6);burst(p,[0xff7a1a,0xffe03a,0xffffff],10,3,2.5);c('cannon');jolt(.2);
  await Promise.all([tween(420,t=>{const r=bump3(t);jnt(o,'head',{x:.38*(1-t)-.5*r,dy:-.12*r});o.inn.rotation.x=-.1*(1-t)-.22*r;o.g.position.copy(a).addScaledVector(d,-.2*r)}),tween(720,t=>{v.g.position.set(p.x+d.x*3.4*t,p.y+1.7*bump3(t)-p.y*t*t,p.z+d.z*3.4*t);v.inn.scale.setScalar(.35+.65*Math.min(1,t*2));v.inn.rotation.set(-16*t,4*t,0)},'lin')]);o.j=null;shatter(v,d)},
 // Tower truck: TIMBER
 async timber(o,v,d,c){const a=o.g.position.clone();fx('creak');for(let i=0;i<3;i++)await tween(190,t=>{const e=(i%2?-1:1)*(.08+.06*i)*bump3(t);o.inn.rotation.x=e*1.6;jnt(o,'head',{x:e*1.6})},'lin');fx('fall',.8,.3);v.inn.rotation.x=0;
  await tween(520,t=>{o.inn.rotation.x=1.42*t;jnt(o,'head',{x:.12*t});const k=Math.max(0,t-.72)/.28;flatten(v,k);v.inn.rotation.z=t<.7?.1*Math.sin(t*50):0},'in');c('timber');jolt(.24);puffs(v.g.position,8,2.2);await tween(180,t=>o.inn.rotation.x=1.42-.16*bump3(t),'lin');await wait(280);fx('boing',.7);
  await tween(420,t=>{o.inn.rotation.x=1.42*(1-t);jnt(o,'head',{x:.12*(1-t)+.15*Math.sin(t*14)*(1-t)});if(t>.12&&v.g.visible)shatter(v,d)},'back');o.j=null;o.g.position.copy(a)},
 // Winged queen: takes off, picks them up, lets go
 async swoop(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone(),y=o.g.rotation.y,flap=t=>{const s=Math.sin(t*28);jnt(o,'head',{z:.1*s,dy:.06*s});o.inn.rotation.z=.07*s};fx('whoosh');await tween(380,t=>{o.g.position.copy(a).addScaledVector(d,-.35*t).setY(1.5*t);o.inn.rotation.x=-.35*bump3(t);flap(t)},'out');
  await tween(260,t=>{o.g.position.copy(a).addScaledVector(d,-.35+(a.distanceTo(b)+.35)*t).setY(1.5-.45*t);o.inn.rotation.x=.3*bump3(t);flap(t)},'in');fx('squeak');const D=(v.h||1)*.95;await tween(620,t=>{const q=1.05+1.05*t;o.g.position.copy(b).setY(q);v.g.position.copy(b).setY(Math.max(0,q-D));flap(t*2);v.inn.rotation.z=.16*Math.sin(t*22);o.g.rotation.y=y+6.283*ease2(t);v.inn.rotation.y=6.283*ease2(t)});
  fx('fall',.8,.35);const v0=v.g.position.y;v.inn.rotation.set(0,0,0);await tween(300,t=>{v.g.position.y=v0*(1-t*t);v.inn.rotation.x=1.2*t;v.inn.scale.set(1-.12*t,1+.2*t,1-.12*t);flap(t)},'in');c('swoop');jolt(.2);shatter(v,d,1.35);await tween(560,t=>{o.g.position.copy(b).lerp(a,t).setY(2.1*(1-t));o.inn.rotation.x=.25*bump3(t);flap(t)},'io');o.inn.rotation.set(0,0,0);o.j=null;fx('thud',.4);await squash(o,.2,170)},
 // Winged queen: doughnuts round them until they drop
 async donut(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone(),r=a.distanceTo(b),A=Math.atan2(a.x-b.x,a.z-b.z),y=o.g.rotation.y,K=new Kit;for(let i=0;i<5;i++)K.put(new T.OctahedronGeometry(.08),i%2?0xffffff:0xffe03a,Math.sin(i*1.257)*.32,0,Math.cos(i*1.257)*.32);const st=K.mesh();st.visible=false;dyn.add(st);st.position.copy(b).setY((v.h||1)+.18);hit('skid',1.1)||fx('whoosh');let n=0;
  await turn(o,y+1.1,110);await tween(1150,t=>{const e=A+12.566*t,R=r-.16*bump3(t);o.g.position.set(b.x+Math.sin(e)*R,0,b.z+Math.cos(e)*R);o.g.rotation.y=y+1.1+12.566*t;o.inn.rotation.z=.16*bump3(t);v.inn.rotation.y=-16*t*t;if(t>n){n+=.07;const p=o.g.position.clone();puffs(p,1,.5)}},'lin');o.inn.rotation.z=0;turn(o,y,160);st.visible=true;fx('cowbell',.5);
  await tween(620,t=>{st.rotation.y=9*t;v.inn.rotation.z=.32*Math.sin(t*15)*(1-.3*t);v.inn.rotation.x=.18*Math.cos(t*15)},'lin');await tween(230,t=>{v.inn.rotation.z=1.5*t;v.inn.rotation.x*=1-t},'in');c('donut');shatter(v,d);await bye(st,120)},
 // Dome king: lifts the lid
 async dome(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone(),H=(o.h||1.4)*.55;fx('creak',.8);await tween(280,t=>jnt(o,'head',{dy:1.15*t,x:-.55*t,dz:-.25*t}),'back');await tween(140,t=>v.inn.scale.y=1-.25*t);fx('boing');await tween(460,t=>{v.g.position.lerpVectors(b,a,t);v.g.position.y=H*t+1.1*bump3(t);v.inn.scale.setScalar(.85-.6*t);v.inn.rotation.x=-6.283*t},'lin');
  await tween(130,t=>jnt(o,'head',{dy:1.15*(1-t),x:-.55*(1-t),dz:-.25*(1-t)}),'in');v.g.visible=false;c('dome');for(let i=0;i<4;i++){fx('bonk',.4);await tween(125,t=>{const e=(i%2?1:-1)*bump3(t);jnt(o,'head',{dy:.22*bump3(t),z:.2*e});o.inn.rotation.z=.08*e;o.inn.scale.set(1+.1*bump3(t),1-.08*bump3(t),1+.1*bump3(t))},'lin')}
  await wait(110);hit('burp')||fx('gulp');v.inn.scale.setScalar(1);v.inn.rotation.set(0,0,0);v.g.position.copy(a).setY(H);await tween(110,t=>jnt(o,'head',{dy:.7*t,x:-.5*t}),'out');chips(v,7);puffs(a.clone().setY(H+.3),5,.9);await tween(260,t=>jnt(o,'head',{dy:.7*(1-t),x:-.5*(1-t)}),'in');o.j=null;await squash(o,.12,150)},
 // Dome king: rolls out the red carpet, then takes it back
 async carpet(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone(),L=a.distanceTo(b)+.95,g=new T.Group,K=new Kit;K.box(.94,.035,1,.01,0xd3273a,0,.02,.5).box(.06,.04,1,.01,GOLD,-.41,.022,.5).box(.06,.04,1,.01,GOLD,.41,.022,.5);const rug=K.mesh(true,0),R=new Kit;R.cyl(.15,.15,.96,0xb01c30,0,0,0,{rz:1.5708}).cyl(.06,.06,1,GOLD,0,0,0,{rz:1.5708});const roll=R.mesh(true,0);g.add(rug,roll);g.position.copy(a);g.rotation.y=Math.atan2(d.x,d.z);dyn.add(g);
  hit('horn',.5,.8)||fx('cowbell');await tween(560,t=>{rug.scale.z=.1+L*t;const s=1-.75*t;roll.position.set(0,.13*s+.02,.1+L*t);roll.scale.set(1,s,s);roll.rotation.x=14*t;const q=Math.max(0,Math.min(1,t*2.2-.75));v.g.position.y=.05+.22*bump3(q);v.inn.rotation.z=.1*Math.sin(q*12)},'io');v.g.position.y=.05;v.inn.rotation.z=0;
  await tween(420,t=>{v.inn.rotation.x=.3*bump3(t);v.inn.rotation.y=.25*Math.sin(t*6.283);jnt(o,'head',{x:.3*bump3(t)})});fx('whoosh');fx('slip',.8);const from=.1+L;tween(170,t=>{rug.scale.z=from*(1-t)+.02;roll.position.z=from*(1-t);o.inn.rotation.x=-.3*t},'in').then(()=>bye(g,100));
  await tween(640,t=>{v.g.position.copy(b).setY(.05+1.55*bump3(t));about(v.inn,-10.6*t,0,0,.45)},'lin');c('carpet');jolt(.2);v.inn.position.set(0,0,0);shatter(v,d,1.1);await tween(200,t=>o.inn.rotation.x=-.3*(1-t));o.j=null},
 /* ----- Orcs ----- */
 // Goblin: into the pot
 async soup(o,v,d,c){const b=v.g.position.clone(),K=new Kit;K.cyl(.5,.4,.44,0x3c4054,0,.26,0).ring(.49,.05,0x565d73,0,.48,0,{rx:1.5708}).cyl(.46,.46,.03,0x8fd63a,0,.485,0);for(const e of[-1,1])K.ring(.09,.028,0x565d73,e*.56,.36,0);for(let i=0;i<5;i++)K.ball(.05,i%2?0xff7a1a:0xd4ff7a,Math.sin(i*1.9)*.3,.5,Math.cos(i*1.9)*.3);const p=K.mesh();dyn.add(p);p.position.copy(b);p.scale.setScalar(.01);
  fx('boing');await tween(330,t=>{v.g.position.y=1.3*Math.sin(t*1.5708);p.scale.setScalar(.01+.99*Math.min(1,t*1.4))},'out');await tween(190,t=>{v.g.position.y=1.3-1.15*t;v.inn.scale.setScalar(1-.28*t)},'in');fx('splat',.8);burst(b.clone().setY(.4),[0x8fd63a,0xd4ff7a],9,2,2.8,1);let n=0;
  await tween(980,t=>{const e=t*12.566;v.g.position.set(b.x+.14*Math.sin(e),.15-.12*t,b.z+.14*Math.cos(e));v.inn.rotation.y=e;jnt(o,'armL',{x:-1.35+.18*Math.sin(e),y:.45*Math.cos(e)});jnt(o,'armR',{x:-1.1+.18*Math.cos(e),y:.3*Math.sin(e)});o.inn.rotation.x=.16;p.rotation.z=.03*Math.sin(e*2);if(t>n){n+=.14;burst(b.clone().setY(.35),[0x8fd63a,0xd4ff7a],1,.7,1.8,1)}},'lin');
  await tween(240,t=>{v.g.position.y=.03-.85*t;v.inn.scale.setScalar(.72-.35*t)},'in');v.g.visible=false;c('soup');burst(b.clone().setY(.4),[0x8fd63a,0xd4ff7a,0xffffff],8,1.8,3.2,1);await tween(330,t=>{jnt(o,'armL',{x:-1.35-.75*t});jnt(o,'head',{x:-.35*t});o.inn.rotation.x=.16*(1-t)});hit('burp')||fx('gulp');
  await Promise.all([bye(p,260),tween(380,t=>{o.g.position.y=.22*Math.abs(Math.sin(t*6.283));jnt(o,'armL',{x:-2.1*(1-t)})},'lin')]);o.g.position.y=0;o.j=null},
 // Goblin: a very big spoon makes a see-saw
 async spoon(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone(),m=a.clone().lerp(b,.5),g=new T.Group,K=new Kit,L=a.distanceTo(b)/2;K.ball(.34,0xa9703c,0,.02,L,{s:[1,.28,1.15]}).ball(.25,0x6b4526,0,.075,L,{s:[1,.16,1.15]}).cyl(.05,.065,L*1.75,0xa9703c,0,.02,-L*.25,{rx:1.5708}).ball(.09,0xa9703c,0,.02,-L*1.12);const s=K.mesh(true,0),F=new Kit;F.cyl(.03,.2,.2,0x8b98a8,0,.1,0);const f=F.mesh(true,0);g.add(s,f);g.position.copy(m);g.rotation.y=Math.atan2(d.x,d.z);dyn.add(g);
  const tilt=q=>{s.position.y=.2;s.rotation.x=q};tilt(.22);g.scale.setScalar(.01);await tween(260,t=>{g.scale.setScalar(.01+.99*t);v.g.position.y=.08*t;o.g.position.copy(a).addScaledVector(d,-.12*t)},'back');fx('boing');await tween(420,t=>{o.g.position.copy(a).addScaledVector(d,-.12*(1-t)).setY(1.75*Math.sin(t*1.5708));jnt(o,'armL',{x:-2.2*t});jnt(o,'armR',{x:-2.2*t});v.inn.rotation.y=.5*Math.sin(t*9)},'out');
  await tween(200,t=>o.g.position.y=1.75-1.4*t,'in');c('spoon');jolt(.16);await Promise.all([tween(120,t=>{tilt(.22-.5*t);o.g.position.y=.35-.25*t},'out').then(()=>squash(o,.3,200)),hitFx.launch2(o,v)]);o.j=null;await Promise.all([bye(g),tween(170,t=>o.g.position.y=.1*(1-t))])},
 // Boar rider: backs up and charges
 async joust(o,v,d,c){const a=o.g.position.clone();hit('grunt',0,.8);await tween(330,t=>{o.g.position.copy(a).addScaledVector(d,-.45*t);jnt(o,'armL',{x:-.9*t});jnt(o,'mount',{x:-.3*bump3(t)});o.inn.rotation.x=-.12*t});for(let i=0;i<2;i++){fx('step',.8);await tween(120,t=>jnt(o,'mount',{x:.22*bump3(t)}),'lin')}
  fx('whoosh');await tween(230,t=>{o.g.position.copy(a).addScaledVector(d,-.45+.62*t).setY(.1*Math.abs(Math.sin(t*9.42)));o.inn.rotation.x=-.12+.42*t;jnt(o,'armL',{x:-.9-.4*t})},'in');c('joust');jolt(.2);burst(v.g.position,[0xffe03a,0xffffff],8,3,3,2);
  await Promise.all([hitFx.fly(v,d,760,2.4,17),tween(480,t=>{o.g.position.copy(a).addScaledVector(d,.17+.7*t).setY(.16*Math.abs(Math.sin(t*9.42)));o.inn.rotation.x=.3*(1-t);jnt(o,'armL',{x:-1.3-.9*bump3(t)})},'out')]);o.inn.rotation.x=0;o.g.position.y=0;o.j=null},
 // Boar rider: lasso
 async lasso(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone(),r=a.distanceTo(b),A=Math.atan2(d.x,d.z),K=new Kit;K.ring(.42,.035,0xe8c27a,0,0,0,{rx:1.5708});const ring=K.mesh(true,0),Q=new Kit;Q.cyl(.022,.022,1,0xe8c27a,0,.5,0);const rope=Q.mesh(false,0);dyn.add(ring,rope);const hand=new T.Vector3,up=new T.Vector3(0,1,0),w=new T.Vector3,tie=()=>{hand.copy(o.g.position).setY((o.h||1.4)*.9);w.copy(ring.position).sub(hand);rope.position.copy(hand);rope.scale.y=w.length()+.01;rope.quaternion.setFromUnitVectors(up,w.normalize())};
  let n=0;await tween(720,t=>{const e=t*18.85;ring.position.set(a.x+.22*Math.sin(e),(o.h||1.4)+.42,a.z+.22*Math.cos(e));ring.rotation.set(.18*Math.sin(e),e,.18*Math.cos(e));ring.scale.setScalar(.35+.65*t);jnt(o,'armL',{x:-2.4+.25*Math.sin(e),z:.25*Math.cos(e)});tie();if(t>n){n+=.33;fx('whoosh',.5)}},'lin');
  const s0=ring.position.clone(),e0=b.clone().setY((v.h||1)*.5);await tween(260,t=>{ring.position.lerpVectors(s0,e0,t);ring.position.y+=.75*bump3(t);ring.rotation.set(0,0,0);jnt(o,'armL',{x:-2.4+1.4*t});tie()},'lin');c('lasso');await tween(150,t=>{ring.scale.set(1-.3*t,1,1-.3*t);v.inn.scale.set(1-.1*t,1+.1*t,1-.1*t);tie()});
  let m=0;await tween(860,t=>{const q=ease2(Math.min(1,t*1.15)),e=A+9.42*q;v.g.position.set(a.x+Math.sin(e)*r*1.1,1.15*Math.min(1,t*3),a.z+Math.cos(e)*r*1.1);v.inn.rotation.z=.9*Math.min(1,t*3);v.g.rotation.y+=.2;o.g.rotation.y=e;ring.position.copy(v.g.position);ring.position.y+=(v.h||1)*.5;tie();if(t>m){m+=.3;fx('whoosh',.5)}},'lin');
  dyn.remove(ring,rope);fx('fling');const p=v.g.position.clone(),e=p.x>=a.x?1:-1;await Promise.all([turn(o,head(a,b),260),tween(260,t=>jnt(o,'armL',{x:-1*(1-t)})),tween(720,t=>{v.g.position.set(p.x+e*3.2*t,p.y+1.6*bump3(t)-p.y*t*t,p.z-.8*t);v.inn.rotation.set(-13*t,5*t,.9)},'lin')]);o.j=null;shatter(v,d)},
 // Goblin bishop: a giant crook comes on from the wings
 async crook(o,v,d,c){const b=v.g.position.clone(),e=Math.abs(d.x)>.3?Math.sign(d.x):b.x>0||b.x===0&&Math.random()<.5?1:-1,h=(v.h||1)*.55,K=new Kit;K.cyl(.05,.05,5,0xd9a441,2.95,0,0,{rz:1.5708});for(let i=0;i<=10;i++){const q=-.2+i*.36;K.ball(.075,i%2?0xd9a441:0xffc92e,.45-.0+Math.sin(q)*-.0+.42*Math.cos(q)-.42,0,.42*Math.sin(q)-.0)}const m=K.mesh(true,0),g=new T.Group;m.rotation.x=.25;g.add(m);if(e<0)g.rotation.y=3.1416;dyn.add(g);
  g.position.set(b.x+e*5,h,b.z);await Promise.all([tween(240,t=>{jnt(o,'armL',{x:-1.5*t});jnt(o,'armR',{x:-.9*t})}),(async()=>{fx('creak',.7);await tween(520,t=>g.position.x=b.x+e*(5-5*t),'out')})()]);
  await tween(420,t=>{v.inn.rotation.y=e*.9*Math.sin(Math.min(1,t*1.5)*1.57)*(t<.8?1:(1-t)*5);v.inn.scale.y=1+.12*bump3((t-.5)*2)});await tween(150,t=>{g.position.x=b.x-e*.14*t;v.g.position.x=b.x-e*.14*t});c('crook');
  await tween(620,t=>{const x=b.x-e*.14+e*7*t;g.position.set(x,h+1*Math.min(1,t*5),b.z);v.g.position.set(x,Math.min(1,t*5),b.z);v.inn.rotation.z=-e*(.55+.25*Math.sin(t*30));if(t>.3)jnt(o,'armR',{x:-1.6,z:-.4*Math.sin(t*22)})},'in');v.g.visible=false;dyn.remove(g);await tween(200,t=>{jnt(o,'armL',{x:-1.5*(1-t)});jnt(o,'armR',{x:-1.6*(1-t)})});o.j=null},
 // Goblin bishop: shrinks them, then flicks what is left
 async shrink(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone();await tween(300,t=>{jnt(o,'armL',{x:-1.8*t});jnt(o,'armR',{x:-1.8*t});o.inn.position.y=.2*t});const g=bolt(a.clone().setY(1.3),b.clone().setY(.5));c('shrink');await wait(110);dyn.remove(g);
  for(let i=0;i<3;i++){const s0=[1,.72,.48][i],s1=[.72,.48,.27][i];if(i)fx('squeak',.8);await tween(170,t=>v.inn.scale.setScalar(s0+(s1-s0)*t+.12*Math.sin(t*9)*(1-t)),'lin');puffs(b,2,.7)}for(let i=0;i<3;i++){fx('squeak',.5,.1);await tween(150,t=>{v.g.position.set(b.x+.1*Math.sin(i*2+t*3),.24*bump3(t),b.z);v.inn.rotation.y=(i+t)*2.1},'lin')}
  const p=v.g.position.clone();await tween(320,t=>{o.inn.position.y=.2*(1-t);o.g.position.copy(a).addScaledVector(d,.22*t);o.inn.rotation.x=.4*t;jnt(o,'armL',{x:-1.8+1.1*t});jnt(o,'armR',{x:-1.8+1.6*t})});await tween(90,t=>jnt(o,'armL',{x:-.7-1.1*t}),'in');fx('bonk');burst(p.clone().setY(.1),[0xffffff,0xd9b3ff],5,2,2,2);
  await Promise.all([tween(640,t=>{v.g.position.set(p.x+d.x*3.6*t,.1+2.3*bump3(t),p.z+d.z*3.6*t);v.inn.rotation.set(-26*t,0,0)},'lin'),tween(360,t=>{o.g.position.copy(a).addScaledVector(d,.22*(1-t));o.inn.rotation.x=.4*(1-t);jnt(o,'armL',{x:-1.8*(1-t)});jnt(o,'armR',{x:-.2*(1-t)})})]);o.j=null;v.g.visible=false;fx('burst',.5);burst(v.g.position,[0xd9b3ff,0xffffff,0x59ff9a],8,2,2.4,2)},
 // Barrel orc: lies down and rolls
 async barrel(o,v,d,c){const a=o.g.position.clone(),r=a.distanceTo(v.g.position);await tween(180,t=>o.g.position.copy(a).addScaledVector(d,-.2*t));await tween(260,t=>about(o.inn,0,0,1.5708*t,.42),'back');fx('thud',.7);let hitIt=0;const lay=x=>{about(o.inn,x*3.1,0,1.5708,.42)};let q=0;
  await tween(520,t=>{const x=-.2+(r+.62)*t;o.g.position.copy(a).addScaledVector(d,x);const on=1-Math.min(1,Math.abs(x-r)/.42);o.g.position.y=.12*on;lay(x+.2);flatten(v,Math.max(q,q=Math.max(q,Math.min(1,Math.max(0,x-r+.5)*1.7))));if(!hitIt&&x>r-.4){hitIt=1;c('barrel')}},'in');fx('thud',.6);
  await tween(480,t=>{const x=r+.42-(r+.42)*t;o.g.position.copy(a).addScaledVector(d,x).setY(.12*(1-Math.min(1,Math.abs(x-r)/.42)));lay(x+.2)},'io');const x0=.2*3.1;await tween(280,t=>about(o.inn,x0*(1-t),0,1.5708*(1-t),.42),'back');o.inn.position.set(0,0,0);o.inn.rotation.set(0,0,0);shatter(v,d);await tween(420,t=>{o.inn.rotation.z=.16*Math.sin(t*14)*(1-t);jnt(o,'head',{y:.5*Math.sin(t*14)*(1-t)})},'lin');o.j=null},
 // Barrel orc: a very big hug
 async hug(o,v,d,c){const a=o.g.position.clone(),r=a.distanceTo(v.g.position),near=r-.56;await tween(320,t=>{jnt(o,'armR',{x:-1.2*t,z:-1*t});jnt(o,'armL',{x:-1.2*t,z:1*t});o.inn.rotation.x=-.12*t;o.g.position.y=.08*bump3(t)},'back');fx('step');await tween(260,t=>{o.g.position.copy(a).addScaledVector(d,near*t);o.inn.rotation.x=-.12+.2*t});
  for(let i=0;i<3;i++){fx('squeak',.8+.1*i);const k=.14+.1*i;await tween(270,t=>{const s=bump3(t);jnt(o,'armR',{x:-1.35,y:.55+.35*s});jnt(o,'armL',{x:-1.35,y:-.55-.35*s});v.inn.scale.set(1-k*(.4+.6*s),1+k*1.3*s,1-k*(.4+.6*s));v.inn.rotation.z=.08*Math.sin(t*20);o.inn.rotation.z=.05*Math.sin(t*6.283)},'lin')}
  await tween(200,t=>v.inn.scale.set(.66-.2*t,1.1+.55*t,.66-.2*t));v.inn.scale.set(1,1,1);c('hug');jolt(.16);shatter(v,d,1.35);await tween(360,t=>{jnt(o,'armR',{x:-1.35*(1-t),y:.6*(1-t),z:-.9*bump3(t)});jnt(o,'armL',{x:-1.35*(1-t),y:-.6*(1-t),z:.9*bump3(t)});jnt(o,'head',{z:.25*Math.sin(t*9)});o.inn.rotation.x=.08*(1-t)});o.inn.rotation.set(0,0,0);o.j=null},
 // Warrior queen: one slap, and they screw themselves into the floor
 async slap(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone(),y=o.g.rotation.y;await tween(300,t=>{o.g.rotation.y=y-.9*t;jnt(o,'armR',{x:-1.3*t,z:-1.1*t});jnt(o,'head',{x:-.2*t})});await tween(120,t=>{o.g.rotation.y=y-.9+1.9*t;o.g.position.copy(a).addScaledVector(d,.2*t);jnt(o,'armR',{x:-1.5,z:-1.1+1.3*t})},'in');c('slap');fx('hammer',.6);let n=0;tween(320,t=>{o.g.rotation.y=y+1*(1-t);jnt(o,'armR',{x:-1.5*(1-t)})});
  const hole=new T.Mesh(new T.CircleGeometry(.46,24),mat(0x120817));hole.rotation.x=-1.5708;hole.position.copy(b).setY(.045);hole.scale.setScalar(.01);dyn.add(hole);await tween(950,t=>{v.inn.rotation.y=46*t;v.inn.rotation.z=.16*Math.sin(t*22)*(1-t);const k=Math.max(0,t-.35)/.65;hole.scale.setScalar(.01+Math.min(1,k*2.4));v.g.position.y=.05-1.75*k*k;v.inn.scale.set(1-.25*k,1,1-.25*k);if(t>n){n+=.08;burst(b,[0xd9c8f0,0x8a5a30,0xffffff],2,2.4,2.6);if(n>.4&&n<.5)fx('plunge',.8)}},'lin');v.g.visible=false;
  puffs(b,5,1);await tween(300,t=>{hole.scale.setScalar(1.001-t);o.g.position.copy(a).addScaledVector(d,.2*(1-t));jnt(o,'armR',{z:-.9*bump3(t),x:-.5*bump3(t)});jnt(o,'armL',{z:.9*bump3(t),x:-.5*bump3(t)})});dyn.remove(hole);hole.geometry.dispose();o.j=null},
 // Warrior queen: a clap of thunder
 async clap(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone();await tween(420,t=>{jnt(o,'armR',{x:-1.3*t,z:-1.25*t});jnt(o,'armL',{x:-1.3*t,z:1.25*t});jnt(o,'head',{x:-.3*t});o.inn.rotation.x=-.18*t;o.g.position.y=.12*t});await tween(110,t=>{jnt(o,'armR',{x:-1.45,z:-1.25*(1-t),y:.5*t});jnt(o,'armL',{x:-1.45,z:1.25*(1-t),y:-.5*t});o.inn.rotation.x=-.18+.4*t;o.g.position.y=.12*(1-t)},'in');
  c('clap');jolt(.26);const R=[0,1].map(()=>{const m=new T.Mesh(new T.TorusGeometry(.3,.05,8,28),mat(0xfff48a));m.position.copy(a).addScaledVector(d,.35).setY(.6);m.rotation.y=Math.atan2(d.x,d.z);dyn.add(m);return m});await tween(300,t=>{R.forEach((m,i)=>{const u=Math.max(0,t-i*.25);m.scale.setScalar(.4+3*u);m.position.copy(a).addScaledVector(d,.35+1.5*u).setY(.6);m.visible=u>0&&u<.9});v.inn.scale.set(1,1-.15*t,1+.5*t);v.inn.rotation.x=-.5*t;v.g.position.copy(b).addScaledVector(d,.22*t);v.inn.position.x=.05*Math.sin(t*60)},'lin');
  R.forEach(m=>{dyn.remove(m);m.geometry.dispose()});v.inn.position.x=0;shatter(v,d,1.7);await tween(300,t=>{jnt(o,'armR',{x:-1.45*(1-t),y:.5*(1-t)});jnt(o,'armL',{x:-1.45*(1-t),y:-.5*(1-t)});o.inn.rotation.x=.22*(1-t)});o.j=null},
 // Belly king: bounces them on his tummy
 async belly(o,v,d,c){const a=o.g.position.clone(),b=v.g.position.clone(),r=a.distanceTo(b);await tween(320,t=>{o.inn.rotation.x=-.32*t;o.inn.scale.set(1+.16*t,1,1+.26*t);jnt(o,'armR',{x:-.3*t,z:-1.1*t});jnt(o,'armL',{x:-.3*t,z:1.1*t});o.g.position.copy(a).addScaledVector(d,-.15*t)});
  for(let i=0;i<3;i++){await tween(110,t=>{o.g.position.copy(a).addScaledVector(d,-.15+.42*t);o.inn.rotation.x=-.32-.08*t},'in');if(i<2){if(i)fx('boing');else c('belly');jolt(.08);const h=1.1+.5*i;tween(430,t=>{o.g.position.copy(a).addScaledVector(d,.27-.42*t);const s=Math.sin(t*16)*.12*(1-t);o.inn.scale.set(1.16+s,1-s*.5,1.26+s)});await tween(430,t=>{v.g.position.copy(b).setY(h*bump3(t));v.inn.rotation.x=-6.283*t},'lin')}}
  fx('fling');fx('boing',.8);jolt(.18);await Promise.all([hitFx.fly(v,d,780,3.2,18),tween(420,t=>{o.g.position.copy(a).addScaledVector(d,.27*(1-t));o.inn.rotation.x=-.4*(1-t);const s=Math.sin(t*18)*.14*(1-t);o.inn.scale.set(1+.16*(1-t)+s,1-s*.5,1+.26*(1-t)+s);jnt(o,'armR',{z:-1.1*(1-t)});jnt(o,'armL',{z:1.1*(1-t)})})]);o.inn.scale.set(1,1,1);o.j=null},
 // Belly king: what a comfy chair
 async sit(o,v,d,c){const y=o.g.rotation.y,a=o.g.position.clone(),b=v.g.position.clone();await turn(o,y+3.1416,260);await tween(140,t=>o.inn.scale.set(1+.1*t,1-.16*t,1+.1*t));fx('whoosh',.6);await tween(320,t=>{o.g.position.lerpVectors(a,b,t);o.g.position.y=1.25*Math.sin(t*1.5708);o.inn.scale.set(1,1,1);jnt(o,'armR',{x:-1.6*t,z:-.6*t});jnt(o,'armL',{x:-1.6*t,z:.6*t})},'out');
  await tween(150,t=>{o.g.position.y=1.25-1.12*t;flatten(v,Math.max(0,t-.3)/.7)},'in');c('sit');jolt(.24);await squash(o,.3,220);for(let i=0;i<2;i++){fx('squeak',.6);await tween(240,t=>{o.inn.rotation.z=(i%2?-.15:.15)*bump3(t);jnt(o,'armR',{x:-.4,z:-.5-.2*bump3(t)});jnt(o,'armL',{x:-.4,z:.5+.2*bump3(t)});jnt(o,'head',{z:(i%2?.2:-.2)*bump3(t),x:-.15})},'lin')}
  await tween(300,t=>{o.g.position.lerpVectors(b,a,t);o.g.position.y=.13*(1-t)+.5*bump3(t)});o.g.position.y=0;o.j=null;shatter(v,d);await turn(o,y,220)}};
Object.assign(hitFx,OWNHITS);for(const k of['hat','soup','crook','shrink','lasso','carpet','drill','backfire'])ASIDE.add(k);
/* own capture and what it shouts, best first */
const OWN=[{p:'popnut backfire',n:'buck chomp',b:'hat drill',r:'timber cannon',q:'swoop donut',k:'dome carpet'},{p:'soup spoon',n:'joust lasso',b:'crook shrink',r:'barrel hug',q:'slap clap',k:'belly sit'}];
const OWNCRY={popnut:'BOING!',backfire:'BACKFIRE!',buck:'GIDDY UP!',chomp:'CHOMP!',hat:'TA-DA!',drill:'WHIRRRR!',timber:'TIMBER!',cannon:'KABOOM!',swoop:'BOMBS AWAY!',donut:'DIZZY!',dome:'ROYAL LUNCH!',carpet:'MIND THE RUG!',soup:'SOUP TIME!',spoon:'CATAPULT!',joust:'CHAAARGE!',lasso:'YEE-HAW!',crook:'OFF YOU GO!',shrink:'TEENY TINY!',barrel:'BARREL ROLL!',hug:'BIG HUG!',slap:'HOW RUDE!',clap:'THUNDERCLAP!',belly:'BELLY BOUNCE!',sit:'COMFY!'};
/* every other capture is one of its own, and the shared ones fill the gaps */
const mixIn=(own,all)=>all.flatMap((k,i)=>[own[i%own.length],k]);
/* A second way of getting about, taken in turns with the usual one. n = steps, e = 0..1..0 */
const ALT=[{
 p:(o,I,t,e,n)=>{const s=Math.sin(t*3.1416*n*1.5);I.position.y=.2*Math.abs(s);I.rotation.x=-.22*Math.cos(t*3.1416*n*3)*Math.min(1,e*3);jnt(o,'head',{dy:.32*Math.abs(s)})},            // kangaroo petrol
 b:(o,I,t,e)=>{const k=Math.min(1,e*1.8);I.rotation.z=.62*k;I.position.y=.1*k;jnt(o,'head',{z:-.55*k+.1*Math.sin(t*25)*k})},                                                           // up on two wheels
 r:(o,I,t,e)=>{I.position.y=.04*Math.abs(Math.sin(t*30));jnt(o,'head',{y:6.283*ease2(t),dy:.16*e})},                                                                                   // looks all round
 q:(o,I,t,e)=>{const s=Math.sin(t*30);I.position.y=.75*Math.min(1,e*1.3)+.05*s*e;I.rotation.z=.09*s*e;jnt(o,'head',{z:-.1*s*e,dy:.05*s*e})},                                           // takes off
 k:(o,I,t,e,n)=>{const s=Math.abs(Math.sin(t*3.1416*n*1.5));jnt(o,'head',{dy:.42*s*Math.min(1,e*3),z:.12*Math.sin(t*3.1416*n*1.5)});I.rotation.x=-.06*e;I.position.y=.03*s},             // the lid rattles
 n:(o,I,t)=>{about(I,-6.283*ease2(t),0,0,.5)}},{                                                                                                                                        // backflip
 p:(o,I,t,e,n)=>{about(I,6.283*Math.max(1,Math.round(n/2))*t,0,0,.36);jnt(o,'armL',{x:-.8});jnt(o,'armR',{x:-.8})},                                                                  // roly-poly
 b:(o,I,t,e)=>{o.g.position.y=.42*Math.min(1,e*1.4);I.rotation.y=6.283*ease2(t);I.rotation.z=0;jnt(o,'armL',{x:-1.7*e});jnt(o,'armR',{x:-1.7*e})},                                   // floats
 r:(o,I,t,e)=>{I.rotation.y=6.283*t;I.rotation.z=.2*e;jnt(o,'armR',{z:-1.1*e});jnt(o,'armL',{z:1.1*e})},                                                                             // barrel waltz
 q:(o,I,t,e,n)=>{const y=1.5708*Math.min(1,t*6,(1-t)*6);about(I,0,y,-6.283*Math.max(1,Math.round(n/2))*ease2(t),.55);jnt(o,'armL',{x:-2.6*e,z:.4*e});jnt(o,'armR',{x:-2.6*e,z:-.4*e})}, // cartwheel
 k:(o,I,t,e,n)=>{const s=Math.abs(Math.sin(t*3.1416*n)),q=Math.max(0,.3-s)*Math.min(1,e*4);o.g.position.y=.42*s;I.rotation.z=0;I.scale.set(1+.5*q,1-.7*q,1+.5*q);jnt(o,'armR',{z:-1*s});jnt(o,'armL',{z:1*s})}, // boing, boing
 n:(o,I,t,e)=>{I.rotation.y=6.283*ease2(t);jnt(o,'armL',{x:-2.3*e});jnt(o,'mount',{x:-.35*e})}}];                                                                                    // twirl in the air
/* a piece starts its turns at a point fixed for the visit, and counts them in `used`, so a replay shows the same thing again */
const dice=Math.random()*2|0,half=k=>[...k].reduce((a,c)=>a+c.charCodeAt(0),dice)%2;function altStyle(o,d,hop){if(!o.rg||set.anim!==2||calm.matches||d<.9)return null;const f=ALT[o.rg.car?0:1][o.t];if(!f||!!hop!==(o.t==='n'))return null;const k='go'+o.s+o.t;return(used[k]=(used[k]??half(k))+1)%2?f:null}
/* Habits only the painted figures have */
const OWNFID={
 nut:[1100,(f,u,o)=>{const s=u<.25?u*4:Math.max(0,1-(u-.25)/.6);fjnt(o,'head',{dy:.55*Math.abs(s*Math.cos((u-.25)*15)),z:.2*Math.sin(u*20)*s});f.scale.y=1-.08*bump3(u*3)}],
 windup:[1500,(f,u,o)=>{const k=u<.6?0:1;fjnt(o,'key',{z:-14*ease2(Math.min(1,u/.6))});f.position.x=k*.03*Math.sin(u*150);f.position.y=k*.1*Math.abs(Math.sin((u-.6)*31))}],
 whinny:[1300,(f,u,o)=>{const s=bump3(u);fjnt(o,'head',{x:-.75*s,z:.22*Math.sin(u*34)*s});f.rotation.x=-.14*s}],
 graze:[2400,(f,u,o)=>{const s=Math.min(1,u*5,(1-u)*5);fjnt(o,'head',{x:.75*s+.08*Math.sin(u*38)*s,y:.2*Math.sin(u*9)*s})}],
 tiphat:[1500,(f,u,o)=>{const s=bump3(u);fjnt(o,'head',{dy:.6*s,x:.35*s});f.rotation.x=.16*s}],
 periscope:[2000,(f,u,o)=>{const s=Math.min(1,u*5,(1-u)*5);fjnt(o,'head',{y:6.283*ease2(u),dy:.28*s});f.scale.y=1-.07*s}],
 turret:[2300,(f,u,o)=>{fjnt(o,'head',{y:1.2*Math.sin(u*6.283),x:.12*bump3(u)})}],
 pump:[1300,(f,u,o)=>{const s=bump3(u);fjnt(o,'head',{dy:.32*Math.abs(Math.sin(u*9.42)),s:1+.06*s});f.scale.set(1+.05*s,1-.05*s,1+.05*s)}],
 flutter:[1500,(f,u,o)=>{const s=bump3(u),w=Math.sin(u*44);f.position.y=.42*s+.03*w*s;f.rotation.z=.07*w*s;fjnt(o,'head',{z:-.12*w*s})}],
 preen:[2000,(f,u,o)=>{const s=Math.min(1,u*5,(1-u)*5);f.rotation.y=.55*Math.sin(u*6.283);fjnt(o,'head',{x:-.18*s,y:-.4*Math.sin(u*6.283),z:.12*s})}],
 lid:[1300,(f,u,o)=>{const s=Math.abs(Math.sin(u*12.57))*(1-u*.4);fjnt(o,'head',{dy:.4*s,z:.16*Math.sin(u*12.57)});if(Math.random()<.08&&bits.length<60)puffs(o.g.position.clone().setY(.7),1,.4)}],
 harrumph:[1200,(f,u,o)=>{const s=bump3(u);fjnt(o,'head',{y:.55*Math.sin(u*25)*s});f.position.y=.05*Math.abs(Math.sin(u*25))*s}],
 taste:[1900,(f,u,o)=>{const s=Math.min(1,u*4,(1-u)*4);fjnt(o,'armL',{x:-1.7*s,y:-.35*s});fjnt(o,'head',{x:-.25*s,z:.12*Math.sin(u*22)*s});f.position.y=u>.6?.12*Math.abs(Math.sin((u-.6)*23)):0}],
 jig:[1700,(f,u,o)=>{const s=Math.min(1,u*6,(1-u)*6),w=Math.sin(u*25);fjnt(o,'armL',{x:-1.1*s-.9*w*s});fjnt(o,'armR',{x:-1.1*s+.9*w*s});f.position.y=.12*Math.abs(w)*s;f.rotation.y=.35*w*s}],
 giddy:[1500,(f,u,o)=>{const s=bump3(u),w=Math.sin(u*28);fjnt(o,'mount',{x:-.35*Math.abs(w)*s});fjnt(o,'armL',{x:-2.2*s});f.position.y=.12*Math.abs(w)*s;f.rotation.x=-.12*w*s}],
 salute:[1600,(f,u,o)=>{const s=Math.min(1,u*5,(1-u)*5);fjnt(o,'armL',{x:-2.4*s,z:.15*Math.sin(u*20)*s});fjnt(o,'head',{x:-.22*s})}],
 bless:[1900,(f,u,o)=>{const s=bump3(u);fjnt(o,'armL',{x:-1.8*s});fjnt(o,'armR',{x:-1.8*s});fjnt(o,'head',{x:-.3*s});f.position.y=.16*s}],
 mutter:[2000,(f,u,o)=>{const s=Math.min(1,u*5,(1-u)*5);fjnt(o,'head',{x:.25*s,y:.35*Math.sin(u*19)*s,z:.12*Math.sin(u*31)*s});fjnt(o,'armR',{x:-.6*s+.3*Math.sin(u*25)*s})}],
 muscles:[1800,(f,u,o)=>{const s=Math.min(1,u*4,(1-u)*4),w=Math.abs(Math.sin(u*12.57));fjnt(o,'armR',{x:-1.2*s-.6*w*s,z:-.95*s});fjnt(o,'armL',{x:-1.2*s-.6*w*s,z:.95*s});f.scale.set(1+.07*s*w,1+.03*s,1+.07*s*w)}],
 drumroll:[1500,(f,u,o)=>{const s=Math.min(1,u*5,(1-u)*5),w=Math.sin(u*44);fjnt(o,'armR',{x:-.7*s-.45*w*s,y:.4*s});fjnt(o,'armL',{x:-.7*s+.45*w*s,y:-.4*s});f.position.x=.012*w*s}],
 hairflick:[1500,(f,u,o)=>{const s=bump3(u*1.2);fjnt(o,'head',{x:-.35*s,y:-.9*Math.sin(Math.min(1,u*1.2)*6.283)*.6,z:.25*s});fjnt(o,'armR',{z:-.8*s,x:-.6*s})}],
 airpunch:[1500,(f,u,o)=>{const L=Math.floor(u*4)%2,w=bump3(u*4%1);fjnt(o,'armR',{x:-1.6*(L?.35:w)});fjnt(o,'armL',{x:-1.6*(L?w:.35)});f.rotation.y=(L?-.3:.3)*w;f.position.y=.06*w}],
 bellyrub:[2100,(f,u,o)=>{const s=Math.min(1,u*5,(1-u)*5),e=u*18.85;fjnt(o,'armR',{x:-.7*s+.16*Math.sin(e)*s,y:.45*s+.2*Math.cos(e)*s});fjnt(o,'head',{x:-.2*s});f.scale.set(1+.05*Math.sin(e)*s,1,1+.09*Math.cos(e)*s)}],
 crownfix:[1700,(f,u,o)=>{const s=Math.min(1,u*4,(1-u)*4);fjnt(o,'armR',{x:-2.5*s,z:.25*s+.1*Math.sin(u*25)*s});fjnt(o,'head',{z:.18*Math.sin(u*19)*s,x:.1*s})}]};
const OWNHABIT=[{p:'nut windup',n:'whinny graze',b:'tiphat periscope',r:'turret pump',q:'flutter preen',k:'lid harrumph'},{p:'taste jig',n:'giddy salute',b:'bless mutter',r:'muscles drumroll',q:'hairflick airpunch',k:'bellyrub crownfix'}];
const ownHabits=o=>o.rg&&OWNHABIT[o.rg.car?0:1][o.t]?.split(' ')||[];
/* A piece you pick up says hello with one of its own habits */
const hello=q=>{const p=q>=0&&S.b[q],o=p&&objs.get(p.id),h=o?ownHabits(o):[];if(h.length&&set.anim===2&&!busy&&!over&&!o.do)fidget(o,h[Math.random()*h.length|0])};

// Each figure keeps its own signature hit first, then draws from its gang's bag without repeating itself
const BAG=[
 {p:'bump spin banana juggle balloon pie boogie',n:'stomp launch rocket juggle pancake bump',b:'spin zap ufo launch trapdoor toss',r:'pancake stomp anvil hammer bump balloon',q:'launch boogie spin ufo toss rocket juggle',k:'scare anvil hammer pie balloon trapdoor stomp'},
 {p:'bump pie hammer banana toss boogie scare',n:'bump stomp rocket juggle pancake launch',b:'zap trapdoor balloon ufo spin toss',r:'stomp anvil hammer toss pancake launch',q:'spin boogie juggle rocket hammer pie toss',k:'launch gulp anvil hammer trapdoor scare'},
 {p:'scare banana balloon trapdoor juggle pie bump',n:'stomp bump rocket launch pancake scare',b:'zap ufo balloon trapdoor juggle spin',r:'gulp anvil hammer stomp pancake scare',q:'launch ufo zap boogie toss juggle rocket',k:'gulp trapdoor scare anvil hammer pie balloon'}];
const CRY=[{bump:'BONK!',spin:'SKREEE!',juggle:'KEEPY-UPPY!',balloon:'POP!',stomp:'CRUNCH!',launch:'VROOM!',zap:'KZZAP!',toss:'WHEEE!',hammer:'BANG BANG!',scare:'HONK!',gulp:'GULP!',anvil:'CLANG!',banana:'WHOOPSIE!',boogie:'BOOGIE BUMP!',ufo:'BEAM ME UP!',trapdoor:'MIND THE GAP!',pie:'SPLAT!',rocket:'TO THE MOON!',pancake:'PANCAKE!'},
 {bump:'THWACK!',spin:'WHIRL!',juggle:'HUP HUP!',balloon:'POP!',stomp:'SPLAT!',launch:'YEET!',zap:'RIBBIT!',toss:'WHEEE!',hammer:'THUNK!',scare:'RAAARGH!',gulp:'BURP!',anvil:'CLONK!',banana:'WHOOOPS!',boogie:'STOMP DANCE!',ufo:'BYE BYE!',trapdoor:'DOWN YOU GO!',pie:'PIE FACE!',rocket:'FIZZ-BANG!',pancake:'SQUISH!'},
 {bump:'CLATTER!',spin:'SPOOKY!',juggle:'WOO WOO!',balloon:'POP!',stomp:'THUD!',launch:'WOOOO!',zap:'EEK!',toss:'BEGONE!',hammer:'BURIED!',scare:'BOO!',gulp:'GULP!',anvil:'BONG!',banana:'SLIPPERY!',boogie:'GRAVE RAVE!',ufo:'SPOOKED!',trapdoor:'DOWN BELOW!',pie:'PUMPKIN PIE!',rocket:'WHOOOSH!',pancake:'FLAT AS A BAT!'}];
const used={};let revved=-9,skids=0,engines=0,grunts=0;
function choose(p){const pt=p.lt||p.t,ps=p.ls??p.s,F=W===3&&ps&&foe?FOES[foe]:null,[aw,as]=AR[ps],g=aw===3?as:aw,own=!F&&aw===3&&art[pt+as]&&OWN[as][pt],key=''+aw+pt+as+(F?foe:''),L0=(F?F.bag:BAG[g])[pt].split(' '),L=own?mixIn(own.split(' '),L0):L0,n=used[key]=(used[key]??(own&&half(key)?1:-1))+1;if(n%L.length===0&&n)used['s'+key]=1+Math.floor(Math.random()*(L.length-1));const k=L[(n+(used['s'+key]||0))%L.length];return[k,OWNCRY[k]||(F?F.cry:CRY[g])[k]]}
async function play(m){const E9=epoch,L9={S0:S,m,used:{...used},since,by:S.turn};await play9(m);if(E9===epoch&&S.ev&&S.ev.length)await bagNews(E9);if(E9===epoch&&!replaying)lastPlay=L9.by===me()&&G.mode==='ai'?null:{...L9,S1:S,sq:[...mLastSq]}}
async function play9(m){busy=true;if(!replaying)keep(remember(turned(S,m)));if(m.x)return playTrick(m);if(m.sn){const p=S.b[m.f],o=objs.get(p.id);clearMarks();buttons();news=fog()?'':sidesName(p.s)+' sneezed.';say(nameOf(p)+' sneezed!','');await turn(o,rest(p.s),80);await sneeze(o,m.f);const a=S,b=remember(turned(S,m));seenL.push(print(b));await mishaps(a,b,m);mLastSq=[m.f];sync();return}
 if(m.sp){clearMarks();buttons();const a=S,hush1=a.may&&!knowsLoot(),E2=epoch;await yearAct(m);if(E2!==epoch)return;const b=remember(apply(a,m));seenL.push(print(b));await mishaps(a,b,m);if(E2!==epoch)return;mLastSq=m.sp==='pass'||m.sp==='fake'?[m.f,m.t]:m.sp==='loot'&&hush1?[]:[m.t];sync();return}
 clearMarks();buttons();const p=S.b[m.f],o=objs.get(p.id),vp=m.c>=0?S.b[m.c]:null,v=vp&&objs.get(vp.id),end=at(m.t),to=m.c>=0&&m.t===m.l?at(m.c):end,tun=m.t!==m.l;
 const unseen=lit&&p.s!==eyesOf()&&!v&&!lit.has(m.f)&&!lit.has(m.l);if(fog()&&!unseen){hide(o,false);if(v)hide(v,false)}
 news=v?`${WORLDS[W].sides[p.s]} took your ${nameOf(vp).toLowerCase()}.`:unseen||fog()?'Something moved in the dark.':G.md==='assassin'?sidesName(p.s)+' moved a '+KIND[p.t]+'.':'';if(unseen)say('Something moved in the dark','');
 if(v)say(nameOf(p)+' attacks!');
 if(!set.anim){if(!v)isCar(p)||ofArmy(p,2,0)||foe&&p.s?fx('step'):hit('stomp',0,.6)||fx('step');else if(!isCar(vp)||!crush())fx('punch');if(v)v.g.visible=false;if(!unseen||fog())await tween(140,t=>o.g.position.lerpVectors(at(m.f),end,t));if(tun)o.g.position.copy(at(m.l))}
 else if(v&&!tun){const big=bigMoment(m);const d=to.clone().sub(at(m.f)).normalize(),mid=to.clone();turn(v,head(to,at(m.f)));if(isCar(p)&&(big||engines++%3===0)){revved=clock;hit('engine')}else if(isOrc(p)&&(big||grunts++%2===0))hit('grunt');else if(isHen(p))cluck();if(!big)push(mid,.55,420);await turn(o,head(at(m.f),to));
  const[k,word]=choose(p),near=to.clone().addScaledVector(d,-.82);
  if(!big&&ASIDE.has(k)&&Math.abs(d.z)>.6){const px=-d.z,pz=d.x,free=s=>{const x=near.x+px*s,z=near.z+pz*s;return Math.abs(x)<BW/2&&!(S.walls||[]).concat(S.beast??[],S.giant??[]).some(i=>Math.hypot(at(i).x-x,at(i).z-z)<.75)&&!S.b.some((e,i)=>e&&i!==m.f&&i!==m.c&&Math.hypot(at(i).x-x,at(i).z-z)<.55)},s=free(.62)?.62:free(-.62)?-.62:0;near.x+=px*s;near.z+=pz*s} // step aside so the gag can be seen
  if(near.distanceTo(o.g.position)>.25)await travel(o,near,p.t==='n');await turn(o,head(near,to),90);
  if(big)await duel(o,v,d);await hitFx[k](o,v,d,()=>{landing(k,p,vp,big);pow(word,to);shake=calm.matches?0:.16;chips(v);puffs(to,6,1.6);burst(to,[0xffd23a,0xff9a2a],5,3,4.5,2);navigator.vibrate?.(30);react(m.c,p.s,vp.t)});
  if(k==='gulp'&&isOrc(p))hit('burp');
  if(o.g.position.distanceTo(to)>.05)await travel(o,to,false);if(end.distanceTo(to)>.05)await travel(o,end,false);if(big)await cineOut();else push(to,0,380)}
 else{await turn(o,head(at(m.f),to),150);const rk=m.rf>=0&&objs.get(S.b[m.rf].id);await Promise.all([travel(o,to,p.t==='n'),rk?travel(rk,at(m.rt),true):0]);if(tun){if(v){push(at(m.l),.5,300);setTimeout(()=>{if(objs.has(vp.id)){pow('SURPRISE!',at(m.l));shake=.14}},300)}await through(o,m,v);if(v)push(to,0,350)}}
 lastT=p.t;if(p.s===me()){if(v&&tun)award('gap');if(p.t==='p'&&apply(S,m).b[m.l]?.t==='q')award('crown')}
 const S0=S,S1=remember(turned(S,m));if(!replaying)noteSecrets(S0,m,S1);seenL.push(print(S1));if(S1.md==='plague'&&S1.b[m.l]&&p.sick&&!S1.b[m.l].sick&&p.s===me())award('med');await mishaps(S0,S1,m);if(S.b[m.l]&&S.b[m.l].t!==p.t){burst(at(m.l),[GOLD,0xffffff],20,2,4);fx('crown')}
 mLastSq=[m.f,m.l];sync();if(v)crowdSee(p.s,vp.t);if(S.md==='zombie'&&v&&S.b[m.f]&&S.b[m.f].t==='z'&&!calm.matches){const z=objs.get(S.b[m.f].id);if(!z.dark){pow('BRAAAINS!',at(m.f));fx('ghost');burst(at(m.f),[0x86e86a,0x6a4a3a],10,1.4,3);await tween(520,t=>{z.g.position.y=-.9*(1-t);z.inn.rotation.z=.3*Math.sin(t*14)*(1-t)},'back');z.g.position.y=0}}}
let mLastSq=[],lastPlay=null,replaying=false;
/* The last move: a blue frame where it left, a blue square where it landed, and an arrow between them. Shape as well as colour, so it reads either way */
const mLand=new T.MeshBasicMaterial({color:lin(0x19c8ff),transparent:true,opacity:.62,depthWrite:false}),mLeft=mat(0x19c8ff),frameG=new T.ShapeGeometry((()=>{const s=new T.Shape,h=new T.Path,a=.48,b=.39;s.moveTo(-a,-a);s.lineTo(a,-a);s.lineTo(a,a);s.lineTo(-a,a);h.moveTo(-b,-b);h.lineTo(-b,b);h.lineTo(b,b);h.lineTo(b,-b);s.holes.push(h);return s})()),chevG=new T.ShapeGeometry(new T.Shape([[-.17,-.13],[0,.13],[.17,-.13],[.17,.03],[0,.29],[-.17,.03]].map(([x,y])=>new T.Vector2(x,y-.08))));
function trail(add,f,l){const a=at(f),b=at(l),d=b.clone().sub(a),L=d.length(),n=Math.max(1,Math.round(L/.62)-1),r=Math.atan2(-d.x,-d.z);for(let i=1;i<=n;i++){const p=a.clone().addScaledVector(d,i/(n+1));for(const[g,k,y]of[[mEdge,1.35,.02],[mLeft,1,.024]]){const m=add(chevG,g,f,y);m.position.x=p.x;m.position.z=p.z;m.rotation.z=r;m.scale.setScalar(k)}}}
/* Replay: puts the board back as it was before the other side's move and plays that move again. Nothing about the game changes */
const canReplay=()=>!!lastPlay&&!over&&!busy&&!G.les&&S.turn===me()&&lastPlay.S1===S&&!(G.mode==='pass'&&(secret()||set.spin));
async function replay(){if(!canReplay())return;const E=epoch,now=S,L=lastPlay,seen=[...seenL],nw=news,wasSince=since,tricks={...set.story},ach={...set.ach};busy=true;if(peek)setPeek(false);sel=-1;opts=[];blocking=false;cursor=-1;curM.visible=false;for(const k in used)delete used[k];Object.assign(used,L.used);since=L.since;replaying=true;
 S=L.S0;mLastSq=[];cloudy=null;clearMarks();sync();buttons();say('Watch again',nw||'This is the last move.');await hold(set.anim===2?320:180);if(E!==epoch){replaying=false;return}await play(L.m);replaying=false;if(E!==epoch)return;
 S=now;seenL=seen;news=nw;since=wasSince;lastPlay={...L,S1:now};mLastSq=L.sq;cloudy=null;busy=false;sync();status();mark();buttons();keep();$('replay').focus({preventScroll:true})}
$('replay').onclick=()=>{audio();replay()};

/* ---------- Something to look at between captures ---------- */
/* Each figure sits in its own `fid` group, so idle moments never fight with moves, turns or attacks */
const FID={
 hop:[620,(f,u)=>{f.position.y=.26*Math.abs(Math.sin(u*6.283))}],
 look:[1700,(f,u)=>{f.rotation.y=.75*Math.sin(u*6.283)*Math.min(1,u*6,(1-u)*6)}],
 shimmy:[900,(f,u)=>{f.rotation.z=.16*Math.sin(u*25)*Math.sin(u*3.14)}],
 stretch:[1300,(f,u)=>{const s=Math.sin(u*3.14)**2;f.scale.set(1-.1*s,1+.24*s,1-.1*s);f.rotation.x=-.1*s}],
 twirl:[820,(f,u)=>{const e=u*u*(3-2*u);f.rotation.y=e*6.283;f.position.y=.12*Math.sin(u*3.14)}],
 nap:[3200,(f,u)=>{const n=Math.min(1,u/.7);if(u<.8){f.rotation.z=.32*n*n;f.position.y=-.02*n}else{const k=(u-.8)/.2;f.rotation.z=.32*(1-k);f.position.y=.32*Math.sin(k*3.14)}}],
 wave:[1500,(f,u,o)=>{o.wave=u<.95;f.rotation.z=.08*Math.sin(u*18)}],
 rev:[1300,(f,u,o)=>{f.position.x=.02*Math.sin(u*160);f.rotation.x=-.05*Math.sin(u*3.14);if(Math.random()<.12){const p=o.g.position,y=o.g.rotation.y;bits.length<60&&puffs(new T.Vector3(p.x-Math.sin(y)*.38,0,p.z-Math.cos(y)*.38),1,.4)}}],
 wheelie:[1100,(f,u)=>{const s=Math.sin(u*3.14);f.rotation.x=-.5*s;f.position.y=.12*s}],
 bounce:[1500,(f,u)=>{const e=Math.min(1,(1-u)*4);f.position.y=.12*Math.abs(Math.sin(u*15.7))*e;f.rotation.z=.13*Math.sin(u*15.7)*e;f.rotation.x=.07*Math.cos(u*15.7)*e}],
 rear:[1150,(f,u)=>{const s=Math.sin(u*3.14);f.rotation.x=-.42*s;f.position.y=.1*s;f.rotation.z=.05*Math.sin(u*30)*s}],
 drift:[2100,(f,u)=>{const s=Math.sin(u*3.14);f.position.y=.42*s;f.rotation.y=u*u*(3-2*u)*6.283;f.rotation.z=.1*Math.sin(u*12)*s}],
 boo:[760,(f,u)=>{const s=Math.sin(u*3.14);f.scale.setScalar(1+.28*s);f.rotation.x=.2*s}],
 gasp:[640,(f,u)=>{f.position.y=.34*Math.sin(Math.min(1,u*1.7)*3.14);f.rotation.z=.12*Math.sin(u*38)*(1-u);f.scale.y=1+.14*Math.sin(u*3.14)}],
 yay:[900,(f,u,o)=>{o.wave=u<.95;f.position.y=.3*Math.abs(Math.sin(u*9.42))}],
 shiver:[1e9,(f,u,o)=>{const t=clock,h=t%2.4;f.position.x=.035*Math.sin(t*55);f.rotation.z=.08*Math.sin(t*47);f.rotation.y=.6*Math.sin(t*5);f.position.y=h<.7?.3*Math.abs(Math.sin(h/.7*6.283)):0;f.scale.y=.95+.03*Math.sin(t*20);o.wave=h<.9}]};
Object.assign(FID,OWNFID);
/* Two or three habits per figure, so a rook never fidgets like a pawn */
const HABIT={car:{p:'rev bounce look',n:'rear shimmy hop',b:'bounce twirl look',r:'rev stretch bounce',q:'twirl wheelie wave',k:'bounce wave nap'},
 foot:{p:'hop look shimmy',n:'rear look hop',b:'stretch twirl wave',r:'nap stretch shimmy',q:'twirl wave look',k:'nap wave stretch'},
 ghost:{p:'drift boo look',n:'rear shimmy boo',b:'drift twirl boo',r:'nap stretch shimmy',q:'drift twirl boo',k:'nap boo stretch'}};
let yawned=0,nextFid=3,scared=-1;const kindOf=o=>ofArmy(o,0)||ofArmy(o,3,0)?'car':ofArmy(o,2,0)?'ghost':'foot';
const fidget=(o,k)=>{if(o&&!calm.matches&&!o.dark&&!o.win&&!o.sad&&FID[k]){o.do={k,t:clock};if(k==='nap'&&(ofArmy(o,1,0)||ofArmy(o,3,1)&&!foe)&&clock>yawned){yawned=clock+25;hit('yawn')}}};
function react(q,side,taken){if(calm.matches||!set.anim)return;S.b.forEach((p,i)=>{if(!p||i===q)return;const o=objs.get(p.id);if(!o||o.dark)return;const n=Math.hypot(at(i).x-at(q).x,at(i).z-at(q).z);if(p.s!==side&&n<1.6)fidget(o,'gasp');else if(p.s===side&&n<2.4&&Math.random()<(taken==='q'||taken==='r'?.9:.4))fidget(o,'yay')})}
const PARTY=['wave','dance','spin'];
function life(still){
 if(!still&&!busy&&!over&&!cine&&set.anim&&clock>nextFid&&S){nextFid=clock+(set.anim===2?rnd(1.6,3.6):rnd(4,7));const L=[...objs.values()].filter(o=>!o.dark&&!o.do&&o.g.visible);if(L.length){const o=L[Math.random()*L.length|0],h0=ownHabits(o),h=h0.length&&Math.random()<.65?h0:HABIT[kindOf(o)][o.t==='z'?'p':o.t].split(' ');fidget(o,h[Math.random()*h.length|0])}}
 objs.forEach((o,id)=>{const f=o.fid;f.position.set(0,0,0);f.rotation.set(0,0,0);f.scale.set(1,1,1);o.wave=0;o.fj=null;if(still||o.dark)return;
  if(o.win){const p=o.g.position,c=clock;if(o.party==='wave')f.position.y=.55*Math.max(0,Math.sin(c*4.5-p.x*.9))**2;else if(o.party==='dance'){f.rotation.z=.2*Math.sin(c*7);f.position.y=.12*Math.abs(Math.sin(c*7));f.rotation.y=.4*Math.sin(c*3.5)}else f.rotation.y=(c*3+p.z)%6.283>4?(c*3+p.z)%6.283*2.75-11:0;return}
  if(o.sad){const k=Math.min(1,(clock-o.sad)*1.6);const sob=Math.sin(clock*9+o.ph)*Math.max(0,Math.sin(clock*1.3+o.ph));{f.rotation.x=(o.rg?.3:.42)*k;f.rotation.z=.03*sob*k;f.scale.set(1+.05*k,1-(.16+.025*sob)*k,1+.05*k);if(o.rg)o.fj={head:{x:.62*k+.06*sob,y:.16*Math.sin(clock*1.6+o.ph)*k},armR:{x:.3*k,z:.1*k},armL:{x:.3*k,z:-.1*k},chassis:{x:.16*k}};if(o.t==='k'&&o.sulk==='cloud'){f.rotation.y=Math.PI*k;f.position.x=.012*Math.sin(clock*9)}}return}
  if(id===scared&&!busy&&!over){FID.shiver[1](f,0,o);return}
  const D=o.do;if(!D)return;const u=(clock-D.t)*1000/FID[D.k][0];if(u>=1||busy&&D.k!=='gasp'&&D.k!=='yay'){o.do=null;return}FID[D.k][1](f,Math.max(0,u),o)});
 if(over&&cloudy)cloudy();if(gloom&&(!over||gloom.E!==epoch)){dyn.remove(gloom.m);gloom=null}if(over&&gloom)weep(still)}
/* A sad face over the beaten king (or whoever is left), and tears all round */
let gloom=null;const sadFace=()=>{const e=document.createElement('canvas');e.width=e.height=128;const x=e.getContext('2d'),I='#170826';x.lineCap=x.lineJoin='round';x.lineWidth=8;x.strokeStyle=I;x.fillStyle='#8fd0ff';x.beginPath();x.arc(64,64,54,0,7);x.fill();x.stroke();x.fillStyle=I;for(const s of[-1,1]){x.beginPath();x.ellipse(64+s*20,58,6,8,0,0,7);x.fill();x.beginPath();x.moveTo(64+s*10,38);x.lineTo(64+s*30,46);x.stroke()}x.beginPath();x.arc(64,104,20,Math.PI*1.2,Math.PI*1.8);x.stroke();
 x.fillStyle='#fff';x.lineWidth=5;x.beginPath();x.moveTo(90,70);x.quadraticCurveTo(104,92,90,96);x.quadraticCurveTo(76,92,90,70);x.fill();x.stroke();const t=new T.CanvasTexture(e);t.encoding=T.sRGBEncoding;const m=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false}));m.renderOrder=12;return m};
function grieve(won){const left=S.b.map((p,q)=>[p,q]).filter(([p])=>p&&p.s!==won&&objs.get(p.id)&&!objs.get(p.id).dark);if(!left.length)return;const[p]=left.find(([p])=>p.t==='k')||left.find(([p])=>p.t==='q')||left[0],m=sadFace();m.scale.setScalar(.01);dyn.add(m);gloom={m,id:p.id,ids:left.map(([p])=>p.id),E:epoch,t:clock}}
function weep(still){const o=objs.get(gloom.id),g=gloom.m;if(!o)return;const a=still?1:Math.min(1,Math.max(0,clock-gloom.t-.35)*3),s=.62*a*(a<1?1+.5*Math.sin(a*3.14):1);g.scale.setScalar(s+.01);g.position.copy(o.g.position);g.position.y+=(o.sulk==='fall'?.9:o.sulk==='cloud'?(o.h||1)-.1:(o.h||1)+.42)+(still?0:.04*Math.sin(clock*2.4));g.position.x+=(o.sulk==='cloud'?.72:.1)*(view?-1:1);
 if(still||bits.length>50||Math.random()>.3)return;const w=objs.get(Math.random()<.45?gloom.id:gloom.ids[Math.random()*gloom.ids.length|0]);if(!w||!w.sad)return;const r=w.g.rotation.y+(w.t==='k'&&w.sulk==='cloud'?3.14:0),e=Math.random()<.5?-1:1,m=new T.Mesh(bitG[1],matOf(0x4ab4ff));m.position.copy(w.g.position);m.position.y+=(w.h||1)*.68;m.position.x+=Math.sin(r)*.22+Math.cos(r)*.1*e;m.position.z+=Math.cos(r)*.22-Math.sin(r)*.1*e;m.scale.set(.75,1.15,.75);scene.add(m);bits.push({m,x:Math.sin(r)*.5+Math.cos(r)*e*.9,y:1.7,z:Math.cos(r)*.5-Math.sin(r)*e*.9,l:.7})}
/* The end of a game: winners party one of three ways, with fireworks; a trapped king falls over, sulks under a rain cloud, or sobs */
let cloudy=null;
function finale(won,topple){const party=PARTY[Math.random()*3|0],sulk=['fall','cloud','sob'][Math.random()*3|0],E=epoch;cloudy=null;if(gloom)dyn.remove(gloom.m);gloom=null;grieve(won);
 S.b.forEach((p,q)=>{const o=p&&objs.get(p.id);if(!o)return;o.do=null;if(p.s===won){burst(at(q),[GOLD,0xffffff,TEAM[W][p.s]],8,1.5,5);o.win=1;o.party=party;return}if(!calm.matches){o.sad=clock;o.sulk=sulk}
  if(p.t==='k'&&topple){if(sulk==='fall'||calm.matches){o.sulk='fall';tween(600,t=>objs.get(p.id)&&(o.inn.rotation.z=1.45*t),'back')}else if(sulk==='cloud'){const c=prop(k=>k.ball(.26,0x8d90b5,0,0,0,{s:[1.2,.8,1]}).ball(.2,0x7a7da6,-.28,-.03,0).ball(.21,0x9da0c4,.27,-.02,0).ball(.17,0xa9acd0,.06,.15,0));c.position.copy(at(q)).setY(1.75);c.scale.setScalar(.01);const t0=clock;cloudy=()=>{const s=Math.min(1,(clock-t0)*2);c.scale.setScalar(s+.01);c.position.x=at(q).x+.05*Math.sin(clock*2);if(s===1&&Math.random()<.35){const m=new T.Mesh(bitG[1],matOf(0x4ab4ff));m.position.copy(c.position).add(new T.Vector3(rnd(-.35,.35),-.45,rnd(-.15,.15)));m.scale.set(.5,1.1,.5);scene.add(m);bits.push({m,x:0,y:-1,z:0,l:.5})}}}}});
 if(!calm.matches)(async()=>{for(let i=0;i<7;i++){await hold(i?420:250);if(E!==epoch||!over)return;const p=new T.Vector3(rnd(-BW/2,BW/2),rnd(1.8,3.2),rnd(-BH/2,0));burst(p,[[0xff62c8,0xffffff],[0xffe03a,0xff7a1a],[0x59ff9a,0x2aa8ff]][i%3],14,4,4.5,2);if(i===0)fx('fireworks',.7);else if(i%2===0)fx('burst',.6)}})()}

/* ---------- Turns and controls ---------- */
// G is the game being played: mode 'home' (demo behind the menu), 'ai', 'pass' or 'watch'
let G={mode:'home',w:3,side:0,level:2,fog:false},screen='',saved=null,news='',seenL=[];
const set={sound:true,music:true,radio:'auto',look:'auto',edge:true,symbols:true,spin:true,anim:matchMedia('(prefers-reduced-motion: reduce)').matches?0:2,owned:[],ach:{},won:{},voice:true,les:{done:{}},story:{won:{},sec:{},tries:{},seen:{},den:{},scrap:0}};let lastT='';
const solo=()=>G.mode==='ai'||G.mode==='net',me=()=>G.mode==='pass'?S.turn:solo()?G.side:G.les?G.side|0:-1,watching=()=>G.mode==='watch'||G.mode==='home',sidesName=x=>WORLDS[W].sides[x];
const store={get(){try{return JSON.parse(localStorage.getItem('quirky-chess')||'null')}catch(e){return null}},put(){try{localStorage.setItem('quirky-chess',JSON.stringify({set,saved}))}catch(e){}}};
const say=(a,b)=>{$('msg').textContent=a;if(b!==undefined)$('tip').textContent=b};
const glowInk=new T.ShaderMaterial({side:T.BackSide,vertexShader:'attribute vec3 o;void main(){vec4 v=modelViewMatrix*vec4(position+o*.075,1.),p=projectionMatrix*v;v.z-=.14;v=projectionMatrix*v;p.z=v.z/v.w*p.w;gl_Position=p;}',fragmentShader:'void main(){gl_FragColor=vec4(.78,1.,.23,1.);}'});let lit1=[];
const halo=new T.ShaderMaterial({side:T.BackSide,vertexShader:'void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec2 d=normalize((projectionMatrix*vec4(normalMatrix*normal,0.)).xy+vec2(1e-5));p.xy+=d*.0075*p.w*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);vec4 b=modelViewMatrix*vec4(position,1.);b.z-=.28;b=projectionMatrix*b;p.z=b.z/b.w*p.w;gl_Position=p;}',fragmentShader:'void main(){gl_FragColor=vec4(.78,1.,.23,1.);}'});
const unglow=()=>{for(const n of lit1)n.parent&&n.parent.remove(n);lit1=[]},glow=q=>{const o=S.b[q]&&objs.get(S.b[q].id);if(!o)return;const all=[];o.g.traverse(n=>{if(n.isMesh&&n.visible)all.push(n)});const inked=all.filter(n=>n.material===ink);
 if(inked.length)for(const n of inked){if(n.parent.parent===o.ek)continue;const h=new T.Mesh(n.geometry,glowInk);n.add(h);lit1.push(h)}else for(const n of all){if(o.ek&&(n.parent===o.ek||!n.geometry.attributes.normal))continue;const h=new T.Mesh(n.geometry,halo);n.add(h);lit1.push(h)}};
const clearMarks=()=>{unglow();document.body.classList.remove('danger');marks.forEach(m=>dyn.remove(m));marks=[]};
const tipNow=()=>storyTip()||modeTip()+bigTip();
function mark(){clearMarks();const add=(...a)=>{const m=flat(...a);dyn.add(m);marks.push(m);return m};if(!busy)alarm(add);if(peek&&(S.vip||S.spy)){const q=S.b.findIndex(p=>p&&p.id===secretId(me()));if(q>=0){add(new T.PlaneGeometry(.96,.96),goldM,q,.035);add(ringG,mSel,q,.05).userData.pulse=1}}mLastSq.forEach((q,i)=>{if(lit&&!lit.has(q))return;const to=i===mLastSq.length-1;add(new T.PlaneGeometry(.96,.96),to?mLand:mLast,q,.014);add(frameG,mLeft,q,.018)});if(mLastSq.length>1&&sel<0&&mLastSq.every(q=>!lit||lit.has(q)))trail(add,...mLastSq);if(sel>=0){add(new T.PlaneGeometry(.96,.96),mUnder,sel,.02);glow(sel)}
 for(const m of opts){if(m.sp){const k=add(hitE,mEdge,m.t,.03),j=add(hitG,mGo,m.t,.034);j.renderOrder=2;k.userData.pulse=j.userData.pulse=1;if(!S.b[m.t]){add(goE,mEdge,m.t,.03);add(goG,mGo,m.t,.034).renderOrder=2}continue}const hit=m.c>=0&&m.c===m.t,y=.13*(holes()&&tun(S).includes(m.t))+.03;add(hit?hitE:goE,mEdge,m.t,y).userData.pulse=1;const x=add(hit?hitG:goG,m.c>=0?mHit:mGo,m.t,y+.004);x.renderOrder=2;if(m.t!==m.l){add(hitE,mEdge,m.l,.15);add(hitG,m.c>=0?mHit:mGo,m.l,.154).renderOrder=2}x.userData.pulse=1}
 if(bag)bagMarks(add);if(blocking)S.b.forEach((_,q)=>{if(canBlock(S,q))add(dotG,mSel,q)});if(ticketing)S.b.forEach((_,q)=>{if(canTicket(S,q)){add(goE,mEdge,q,.03);add(goG,gold2,q,.034).renderOrder=2;add(hitG,gold2,q,.034).renderOrder=2}})}
function buttons(){const x=me(),mine=x===S.turn&&!busy&&!over;$('markb').hidden=!(S.vip||S.spy&&G.mode==='pass'&&S.spy[x]>=0)||x<0||over;$('markb').disabled=!mine;$('markb').textContent=S.spy?'Hold to see your turncoat':G.mode==='pass'?'Hold to see your marked piece':'Show my marked piece';$('blk').hidden=W!==1||!!S.md||x<0;$('snz').hidden=!snzMove()||busy||over;if(x>=0){$('blk').textContent=blocking?'Cancel':`Block (${S.left[x]} left)`;$('blk').disabled=!mine||!blocking&&(S.left[x]<1||S.blk[x]>=0||inCheck(S,x))}$('blk').setAttribute('aria-pressed',blocking);if(bag)$('blk').hidden=true;bagButtons(x,mine);
 $('replay').hidden=!solo()&&G.mode!=='pass'||G.mode==='pass'&&(set.spin||secret())||over||!S.ply;$('replay').disabled=!canReplay();$('undo').hidden=x<0||G.mode==='pass'&&secret()||G.mode==='net'&&!(x===S.turn&&S.blk[x]>=0);$('undo').disabled=busy||over||!hist.length;$('hint').hidden=!S||!hintable();$('hint').disabled=busy||S.turn!==x;$('stop').hidden=G.mode!=='watch';spBtn();lesButtons();caseButtons();$('acts').hidden=[...$('acts').children].every(b=>b.hidden)}
function pick(q){if(q>=0&&q!==sel)hello(q);sel=q;opts=q<0?S?picking():[]:legal(S).filter(m=>m.f===q&&!m.sn&&!m.sp);if(q>=0)ticketing=false;mark();buttons()}
/* ---------- Check: impossible to miss, with or without animations and sound ---------- */
let told='';
/* Who is threatening the king to move, and which of them the player can see. Fog only ever says "something in the dark". */
function threat(){if(!S||over||G.mode==='home'||!inCheck(S,S.turn))return null;const k=kingAt(S,S.turn),o=objs.get(S.b[k].id);if(!o||o.dark)return null;
 const all=moves(S,1-S.turn).filter(m=>m.c===k),seen=all.filter(m=>{const a=objs.get(S.b[m.f].id);return a&&!a.dark});return{k,all,seen,floor:pit(S,S.turn,k)}}
const dangM=new T.MeshBasicMaterial({color:lin(0xff1f2e),transparent:true,opacity:.85,depthWrite:false}),lineM=new T.MeshBasicMaterial({color:lin(0xff1f2e),transparent:true,opacity:.9,depthWrite:false});
function streak(a,b,gap){const d=b.clone().sub(a),L=d.length()-.28-gap;if(L<.1)return null;d.normalize();const n=[d.z,-d.x],P=[],p=(u,w)=>P.push(a.x+d.x*u+n[0]*w,0,a.z+d.z*u+n[1]*w),h=.34,s=.28,e=s+L-h;for(const[u1,w1,u2,w2]of[[s,.085,Math.max(s,e),.085]]){p(u1,-w1);p(u2,-w2);p(u2,w2);p(u1,-w1);p(u2,w2);p(u1,w1)}p(e,-.24);p(e+h,0);p(e,.24);
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));lineM.side=T.DoubleSide;const m=new T.Mesh(g,lineM);m.position.y=.06;m.renderOrder=2;return m}
function alarm(add){const t=threat();document.body.classList.toggle('danger',!!t&&S.turn===me());if(!t)return;
 add(new T.PlaneGeometry(.98,.98),dangM,t.k,.04).userData.alarm=1;const add2=m=>{if(m){dyn.add(m);marks.push(m);m.userData.alarm=2}};
 for(const m of t.seen){if(m.t===t.k)add2(streak(at(m.f),at(t.k),.3));else{add2(streak(at(m.f),at(m.t),0));} } // through a wormhole, point at the way in
 const c=new Kit;c.cyl(.11,.06,.34,0xff1f2e,0,.33,0).ball(.075,0xff1f2e,0,.06,0);const e=c.mesh();e.position.copy(at(t.k));e.position.y=(objs.get(S.b[t.k].id).h||1)+.28;e.userData.alarm=3;e.userData.y=e.position.y;add2(e);e.userData.alarm=3}
function alarmFrame(still){const u=still?1:.5+.5*Math.sin(clock*7);dangM.opacity=.5+.45*u;lineM.opacity=.55+.4*u;if(!still)for(const m of marks)if(m.userData.alarm===3){m.position.y=m.userData.y+.12*Math.abs(Math.sin(clock*5));m.rotation.z=.12*Math.sin(clock*9)}
 if(!still&&scared>=0&&!busy&&!over&&Math.random()<.09){const o=objs.get(scared);if(o&&!o.dark&&G.mode!=='home'){const m=new T.Mesh(bitG[1],matOf(0x6fd0ff)),s=Math.random()<.5?-1:1;m.position.copy(o.g.position);m.position.y+=(o.h||1)*.85;m.scale.set(.6,.9,.6);scene.add(m);bits.push({m,x:s*rnd(.8,1.5),y:rnd(1.5,2.6),z:rnd(-.3,.3),l:.6})}}}
function shout(word){const e=$('shout');e.textContent=word;e.style.fontSize=Math.min(104,innerWidth/word.length*1.35)+'px';e.getAnimations().forEach(a=>a.cancel());e.animate(calm.matches?[{opacity:1,transform:'none'},{opacity:1,transform:'none',offset:.85},{opacity:0,transform:'none'}]:[{opacity:0,transform:'scale(2.4) rotate(-9deg)'},{opacity:1,transform:'scale(.92) rotate(-5deg)',offset:.14},{opacity:1,transform:'scale(1.05) rotate(-5deg)',offset:.24},{opacity:1,transform:'scale(1) rotate(-5deg)',offset:.8},{opacity:0,transform:'scale(1.1) rotate(-5deg)'}],{duration:calm.matches?1700:1500})}
/* Once per position: the big word, the alarm and a shake */
function announce(){const t=threat();if(!t){told='';return}const key=epoch+':'+S.ply;if(told===key)return;told=key;shout(t.all.length?'CHECK!':'LOOK OUT!');snd('check');if(!calm.matches)shake=.12;navigator.vibrate?.([60,60,120])}
function checkTip(t){if(!t.all.length)return yearCheck()?yearCheck():S.md==='maze'?'The beast is about to pounce on your king. Move the king!':S.md==='spikes'?'Spikes are about to come up under your king. Move the king!':'The floor is about to fall from under your king. Move the king!';
 const extra=t.floor?' And that square is about to be very bad news.':'';if(t.all.length>1)return'More than one enemy is after your king. Get the king out of there!'+extra;if(!t.seen.length)return'Something in the dark is after your king. Move the king, or get in the way.'+extra;
 const m=t.seen[0],p=S.b[m.f],n=nameOf(p).toLowerCase(),far=m.t!==m.l||Math.max(Math.abs((m.f/BW|0)-(t.k/BW|0)),Math.abs(m.f%BW-t.k%BW))>1&&(S.md==='swap'?SWAP[p.t]:p.t)!=='n';return`The ${n} is about to take your king! Move the king${far?', get in the way,':''} or take the ${n}.`+extra}
const prompt=()=>{if(G.cs)return;if(G.les)return lesPrompt();const ch=inCheck(S,S.turn);scared=ch?S.b[kingAt(S,S.turn)]?.id??-1:-1;announce();const th=ch&&S.turn===me()&&threat();if(th){say(!th.all.length?'Move your king!':G.mode==='pass'?`Check! ${sidesName(S.turn)}, save your king`:'Check! Save your king',checkTip(th));return}if(watching())say(sidesName(S.turn)+' to move'+(ch?', in check':''),tipNow());else if(G.mode==='pass')say(ch?`Check! ${sidesName(S.turn)}, save your king`:sidesName(S.turn)+' to move',tipNow());else if(S.turn===me())say(ch?'Check! Save your king':'Your turn',tipNow())};
function status(){const v=G.quit||verdict(S,seenL);if(!v){prompt();return}
 over=true;sync();const mate=v.win>=0,won=v.win,you=solo(),kings=S.b.filter(p=>p&&p.t==='k').length===2&&!lostKings(S),topple=['mate','pit','boom','squash'].includes(v.how);
 const head=!mate?'It\u2019s a draw':you?(won===G.side?'You win!':sidesName(won)+' win!'):sidesName(won)+' win!',why=(v.how==='mate'&&you&&won!==G.side?'Your king is trapped.':HOW[v.how](v))+(G.mode==='home'||G.story||G.daily?'':bothWays(v));if(crowd){crowd.T=1e9;crowd.d.forEach((d,i)=>d.set(!mate?'shrug':i===won?'cheer':'sad'))}
 say(head,why);if(mate){hit('win')||snd('win');finale(won,topple);const lk=S.b.findIndex(p=>p&&p.t==='k'&&p.s!==won);if(lk>=0&&close()&&!cine)push(at(lk),1,650)}
 endAwards(mate,won,v.how);learn(won);if(G.mode!=='home'){if(G.mode!=='net')saved=null;store.put()}const brew=!mate&&kings&&G.mode!=='home';if(brew)tea();
 const E=epoch;hold(G.mode==='home'?5000:mate||!brew?1900:calm.matches?900:3800).then(async()=>{while(E===epoch&&(screen==='pause'||screen==='set'||screen==='how'||screen==='look'||screen==='idea'||screen==='piece'||screen==='slides'))await hold(200);if(E!==epoch)return;if(G.mode==='home')start({...G});else if(G.story)storyOver(v,head,why);else if(G.daily)dailyOver(v,why);else{offerShare($('ovshare'),G.mode!=='watch'&&won>=0&&(G.mode==='pass'||won===me())&&{top:G.mode==='pass'?'Battle won':G.mode==='net'?'Beat a friend':'Beat the computer'+(G.str>=4.5?` on ${stepOf(G.str)} of ${STEPS.length}`:''),title:head,line:why,who:AR[won]},'over');$('overh').textContent=head;$('overp').textContent=why+(brew?' The kings are having a cup of tea.':'');G.next=S.md==='mate3'?won===0?G.n+1:G.n:undefined;$('again').textContent=G.swap?'Swap sides':S.md==='mate3'?won===0?'Next puzzle':'Try that one again':G.mode==='net'?'Another game, other side':'Play again';$('change').hidden=G.mode==='net';lbOffer($('ovback'));show('over')}})}
/* The computer thinks in the background where the browser allows it, so the animation never freezes */
let mind=null,asks={},askId=0;
(async()=>{try{const t=await(await fetch('rules.js')).text(),w=new Worker(URL.createObjectURL(new Blob([t],{type:'text/javascript'})));w.onmessage=e=>{mind=w;const f=asks[e.data.id];delete asks[e.data.id];f&&f(e.data)};w.onerror=()=>{mind=null};w.postMessage({id:0,s:remember(fresh(0)),level:1,o:{ms:30}})}catch(e){mind=null}})();
function ask(s,level,o){const here=()=>brain(s,level,{...o,ms:Math.min(o.ms,300)});if(!mind)return Promise.resolve(here());
 return new Promise(r=>{const id=++askId;let done=0;const end=x=>{if(!done){done=1;r(x)}};asks[id]=end;setTimeout(()=>{if(!done){mind=null;end(here())}},o.ms+5000);mind.postMessage({id,s,level,o})})}
async function next(){if(G.cs)return caseNext();if(G.les)return lesNext();const E=epoch;busy=true;if(!legal(S).length&&(S.blk[0]>=0||S.blk[1]>=0)){S={...S,blk:[-1,-1]};sync()}buttons();keep();
 if(G.mode==='pass'&&!over){if(!verdict(S,seenL)){if(secret()){await hold(news?900:0);if(E!==epoch)return;await handover();if(E!==epoch)return}else if(set.spin&&view!==S.turn){await hold(250);if(E!==epoch)return;await swing(S.turn);if(E!==epoch)return}else if((S.vip||S.spy||S.may)&&!set.spin&&view){setView(0);sync()}}}
 busy=false;ticketing=false;if(!over)opts=verdict(S,seenL)?[]:picking();status();mark();buttons();keep();music();if((S.vip||S.spy&&G.mode==='pass')&&S.ply<2&&!over&&S.turn===me())setPeek(true,5500);if(over||S.turn===me())return;if(G.mode==='net')return netNext();
 busy=true;buttons();if(!watching())say(sidesName(S.turn)+' are thinking',tipNow());
 const w=watching(),[x]=await Promise.all([ask(S,w?2:G.level,{fog:fog(),seen:seenL,showy:w,...(!w&&G.str?{str:G.str}:{}),ms:!w&&G.str?G.md==='normal'&&S.big&&!fog()?3000:S.big||G.str>7?1700:900:!w&&G.level===5?3000:S.big&&G.level===3?1700:900}),hold(w?(set.anim?450:900):0)]);if(E!==epoch)return;if(G.silly&&!inCheck(S,S.turn)&&Math.random()<G.silly){const L=legal(S);x.m=L[Math.random()*L.length|0]}while(screen==='pause'||screen==='set'||screen==='how'||screen==='look'||screen==='idea'||screen==='piece'||screen==='slides'){await hold(200);if(E!==epoch)return}
 if(x.free){await usePerk(...x.free);await hold(900);if(E!==epoch)return}if(x.tk>=0){await putTicket(x.tk);await hold(900);if(E!==epoch)return}if(x.q>=0){await placeBlock(x.q);await hold(300);if(E!==epoch)return}await play(x.m);if(E!==epoch)return;next()}
async function placeBlock(q){const i=S.turn;S=withBlock(S,q);const m=blkMesh[i]=barrier(q);say(i!==me()?sidesName(i)+' dropped a roadblock':'Roadblock down. Now make your move',WORLDS[1].tip);await tween(330,t=>m.position.y=3.5*(1-t),'in');snd('stomp');shake=calm.matches?0:.1;puffs(at(q),7,1.5)}
async function tapSq(q){audio();if(G.cs)return caseTap(q);if(G.les&&LT.phase!=='go'){if(LT.phase==='talk')lesPress();return}const x=me();if(busy||over||screen||x!==S.turn)return;if(peek)setPeek(false);const E=epoch;
 if(blocking){if(canBlock(S,q)&&legal(withBlock(S,q)).length){const before=S;blocking=false;busy=true;clearMarks();await placeBlock(q);if(E!==epoch)return;hist.push(before);busy=false;mark();buttons();keep()}else say('Pick a square with a dot');return}
 if(ticketing)return ticketTap(q);if(bag)return bagTap(q);
 const m=opts.find(m=>m.t===q)||opts.find(m=>m.l===q&&!m.sp)||opts.find(m=>m.c===q);if(m)return commit(m);if(opts.length&&PICKS.includes(opts[0].sp)){say('Pick one with a ring first',tipNow());snd('tap');return}
 const p=S.b[q],D=WORLDS[W];if(p&&p.s===x&&(q!==sel||G.les)){pick(q);snd('tap');if(!G.les)say(nameOf(p),(p.sick>0?p.t==='k'?'Sick! Can\u2019t take anyone until cured. ':`Sick: ${p.sick} ${p.sick>1?'turns':'turn'} left. The red cross cures it. `:S.vip&&S.vip[x]===p.id&&solo()?'This is your marked piece. Guard it! ':yearNote(p))+(iced(p)?'':movesLike(p))+(iced(p)?'':opts.length?(opts.some(m=>m.c>=0)?'Red ring: smash them. Green dot: move there.':'Tap a green dot to move there.'):'No moves from here right now.'));const o=objs.get(p.id);turn(o,.25+(view?Math.PI:0),220);squash(o,.25,240)}
 else{pick(-1);if(p&&p.s!==x){const o=objs.get(p.id);o&&o.dark?say('Something is watching you','Move next to it to see what it is.'):say(nameOf(p),`An enemy ${KIND[p.t]}. Pick one of your own figures to attack it.`)}else if(p||!mazeTap(q)&&!yearTap(q))prompt()}
 S.b.forEach((n,i)=>{if(n&&n.s===x&&i!==sel){const o=objs.get(n.id);if(Math.abs(o.g.rotation.y-rest(x))>.01)turn(o,rest(x))}})}
const ray=new T.Raycaster,pl=new T.Plane(new T.Vector3(0,1,0),0);
function hitSq(x,y){ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);let best=-1,bd=1e9;const P=new T.Vector3;
 // where bodies overlap on screen, take the one whose middle is nearest the finger
 S.b.forEach((p,q)=>{if(!p)return;if(!G.cs&&p.s!==me()&&!ticketing&&!bag&&!opts.some(m=>m.c===q||m.t===q))return;const o=objs.get(p.id),a=at(q),r=ray.ray.intersectBox(new T.Box3(new T.Vector3(a.x-.4,0,a.z-.4),new T.Vector3(a.x+.4,o.h*.9,a.z+.4)),P);if(r){P.set(a.x,o.h*.42,a.z).project(cam);const d=Math.hypot((P.x+1)/2*innerWidth-x,(1-P.y)/2*innerHeight-y);if(d<bd){bd=d;best=q}}});
 const g=ray.ray.intersectPlane(pl,new T.Vector3);let f=-1;if(g){const c=Math.round(g.x+(BW-1)/2),r=Math.round(g.z+(BH-1)/2);if(c>=0&&c<BW&&r>=0&&r<BH)f=r*BW+c}
 if(f>=0&&(blocking||bag&&!S.b[f]&&bagTargets().includes(f)||opts.some(m=>m.t===f&&!(m.sp&&S.b[f]))))return f;return best>=0?best:f}
for(const n of['click','pointerup','keydown'])addEventListener(n,e=>{if(!S&&e.key!=='Tab'&&e.target.id!=='title')e.stopPropagation()},true); // nothing to press until the figures have loaded
const MAXZ=2.6,ptr=new Map;let pinch=null,down1=null,holdT=0,tapped=null;
const onFloor=(x,y)=>{ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);return ray.ray.intersectPlane(pl,new T.Vector3)};
const settle=()=>{const c=(v,m)=>Math.max(-m,Math.min(m,v)),f=1-1/uv.k;uv.x=c(uv.x,BW/2*f+.2*f);uv.z=c(uv.z,BH/2*f+.4*f);$('wide').hidden=uv.k<1.05||!!screen};
const recam=()=>{placeCam();cam.updateProjectionMatrix();cam.updateMatrixWorld()};
/* keep the spot under the fingers where it is while the zoom changes */
function zoomAt(x,y,k){uvRun++;recam();const a=onFloor(x,y);uv.k=Math.max(1,Math.min(MAXZ,k));recam();const b=onFloor(x,y);if(a&&b){uv.x+=a.x-b.x;uv.z+=a.z-b.z}settle();recam()}
function panBy(x0,y0,x,y){uvRun++;const a=onFloor(x0,y0),b=onFloor(x,y);if(a&&b){uv.x+=a.x-b.x;uv.z+=a.z-b.z}settle();recam()}
function whole(ms=320){if(uv.k===1)return;const id=++uvRun,a={...uv};$('wide').hidden=true;tween(ms,t=>{if(id!==uvRun)return;uv.k=a.k+(1-a.k)*t;uv.x=a.x*(1-t);uv.z=a.z*(1-t)})}
$('wide').onclick=()=>{audio();whole();cv.focus({preventScroll:true})};
const canZoom=()=>!screen&&!stage&&!cine&&S&&G.mode!=='home',two=()=>{const[a,b]=[...ptr.values()];return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(20,Math.hypot(a.x-b.x,a.y-b.y))}};
cv.addEventListener('pointerdown',e=>{ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});clearTimeout(holdT);if(ptr.size===2&&canZoom()){pinch={...two(),k:uv.k};down1=null;return}if(ptr.size>1){down1=null;return}
 down1={id:e.pointerId,x:e.clientX,y:e.clientY,q:!screen&&!cine&&S&&!stage&&camMoving>clock?hitSq(e.clientX,e.clientY):-1,pan:false};if(canZoom())holdT=setTimeout(()=>{if(!down1||down1.pan||!canZoom())return;const q=hitAny(down1.x,down1.y);if(q>=0&&openPiece(q))down1=null},420)});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const x0=p.x,y0=p.y;p.x=e.clientX;p.y=e.clientY;if(pinch&&ptr.size>1&&canZoom()){const n=two();panBy(pinch.x,pinch.y,n.x,n.y);zoomAt(n.x,n.y,pinch.k*n.d/pinch.d);pinch.x=n.x;pinch.y=n.y;return}
 if(down1&&Math.hypot(p.x-down1.x,p.y-down1.y)>8){clearTimeout(holdT);if(uv.k>1.05&&canZoom()&&!down1.pan){down1.pan=true;panBy(down1.x,down1.y,p.x,p.y);return}}if(down1&&down1.pan&&canZoom())panBy(x0,y0,p.x,p.y)});
const lift=e=>{ptr.delete(e.pointerId);clearTimeout(holdT);if(pinch){if(ptr.size<2){pinch=null;if(uv.k<1.12)whole(160)}return true}return false};
for(const n of['pointercancel','lostpointercapture'])cv.addEventListener(n,e=>{if(ptr.has(e.pointerId)){lift(e);down1=null}});
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{if(!canZoom())return;e.preventDefault();zoomAt(e.clientX,e.clientY,uv.k*Math.exp(-e.deltaY*.0016))},{passive:false});
cv.addEventListener('pointerup',e=>{const was=down1,x=e.clientX,y=e.clientY;if(lift(e)||!was||was.id!==e.pointerId){down1=null;return}down1=null;if(was.pan)return;if(screen==='map'&&stage){tapPeg(x,y);return}if(screen)return;if(cine){if(cine.fight)rush=true;return}
 const twice=tapped&&e.timeStamp-tapped.t<380&&Math.hypot(x-tapped.x,y-tapped.y)<34;tapped={x,y,t:e.timeStamp};if(twice&&uv.k>1.05){tapped=null;whole();return}
 const q=was.q>=0&&camMoving>clock?was.q:hitSq(x,y);cursor=-1;curM.visible=false;if(q>=0)tapSq(q)});
/* any piece under the finger, either side */
function hitAny(x,y){ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);let best=-1,bd=1e9;const P=new T.Vector3;S.b.forEach((p,q)=>{const o=p&&objs.get(p.id);if(!o||!o.g.visible)return;const a=at(q);if(ray.ray.intersectBox(new T.Box3(new T.Vector3(a.x-.42,0,a.z-.42),new T.Vector3(a.x+.42,o.h*.95,a.z+.42)),P)){P.set(a.x,o.h*.42,a.z).project(cam);const d=Math.hypot((P.x+1)/2*innerWidth-x,(1-P.y)/2*innerHeight-y);if(d<bd){bd=d;best=q}}});return best}
/* ---------- A piece up close ---------- */
let spot=null;const HOWTO={p:'Goes forwards one square. Takes on the slant.',n:'Jumps in an L shape: two squares one way, then one to the side.',b:'Slides on the slant, as far as it likes.',r:'Slides in straight lines, as far as it likes.',q:'Slides any way, as far as she likes.',k:'One square, any way.'},WORTH={p:1,n:3,b:3,r:5,q:9};
function openPiece(q){const p=S.b[q],o=p&&objs.get(p.id);if(!o||o.dark||G.les&&LT.phase!=='go'||over)return false;audio();unglow();const sc=new T.Scene,g=new T.Group,l=new T.DirectionalLight(0xffffff,.8);l.position.set(-3,6,6);sc.add(new T.HemisphereLight(0xffffff,0x9a7ad0,.75),l);sc.background=lin(0x3b1a86);
 const f=new T.Mesh(new T.CircleGeometry(1.05,48),new T.MeshBasicMaterial({color:lin(0x24105c)}));f.rotation.x=-1.5708;sc.add(f);const n=o.inn.clone(true);n.position.set(0,0,0);n.rotation.set(0,0,0);n.scale.set(1,1,1);n.visible=true;g.add(n);sc.add(g);
 const mine=G.mode==='pass'?null:p.s===me(),t1=S.md==='swap'?SWAP[p.t]:p.t,big=WORTH[t1]&&(!S.md||S.md==='normal');const kind=KIND[p.t],nick=nameOf(p),same=nick.toLowerCase()===kind;$('pch').textContent=kind[0].toUpperCase()+kind.slice(1);$('pck').textContent=`${(mine===null?sidesName(p.s):mine?'Yours':'Theirs')+(same?'':', in the shape of '+(/^[aeiou]/i.test(nick)?'an ':'a ')+nick.toLowerCase())}${S.md==='swap'&&t1!==p.t?', moving like a '+KIND[t1]+' today':''}${big?`. Worth ${WORTH[t1]===1?'1 point':WORTH[t1]+' points'}`:''}`;$('pcm').textContent=p.t==='z'?'Shuffles one square, any way it likes.':HOWTO[t1]+(t1==='p'&&S.big?' Two squares on its first go.':t1==='k'&&S.md!=='lose'?' Keep him safe!':'');
 spot={sc,g,c:new T.PerspectiveCamera(26,1,.1,60),h:Math.max(.8,o.h),yaw:.45,auto:true,first:true};navigator.vibrate?.(12);show('piece');return true}
function spotFrame(dt){const s=spot,W1=innerWidth,H1=innerHeight,dock=$('s-piece').offsetHeight,room=Math.max(.3,(H1-dock)/H1),c=s.c;if(s.auto&&!calm.matches)s.yaw+=dt*.55;s.g.rotation.y=s.yaw;const tn=Math.tan(.2269)*2,d=Math.max(s.h*1.5/(tn*room),1.75/(tn*W1/H1));c.aspect=W1/H1;c.position.set(0,s.h*.5+d*.3,d*.954);c.lookAt(0,s.h*.47,0);c.setViewOffset(W1,H1,0,dock/2,W1,H1);c.updateProjectionMatrix();R.render(s.sc,c)}
const closePiece=()=>{if(!spot)return;spot=null;show('');if(S&&!busy)mark();settle();cv.focus({preventScroll:true})};$('pcx').onclick=()=>{audio();closePiece()};
/* turn it with a finger; a tap outside the card goes back */
{let a=null;addEventListener('pointerdown',e=>{if(spot){spot.first=false;a=$('s-piece').contains(e.target)?null:{x:e.clientX,x0:e.clientX}}},true);addEventListener('pointermove',e=>{if(spot&&a){spot.auto=false;spot.yaw+=(e.clientX-a.x)*.012;a.x=e.clientX}},true);
 addEventListener('pointerup',e=>{ptr.delete(e.pointerId);if(!spot||spot.first)return;if(a&&Math.abs(e.clientX-a.x0)<8)closePiece();a=null},true)}
cv.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='i'&&!screen&&!cine&&cursor>=0&&S.b[cursor])openPiece(cursor)});
cv.addEventListener('keydown',e=>{if(screen)return;if(cine){if(cine.fight&&(e.key==='Enter'||e.key===' ')){e.preventDefault();rush=true}return}let d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-BW,ArrowDown:BW}[e.key];if(d){e.preventDefault();if(view)d=-d;if(cursor<0)cursor=Math.max(0,S.b.findIndex(p=>p&&p.s===me()));else{const n=cursor+d;if(n>=0&&n<BW*BH&&(Math.abs(d)>1||(n/BW|0)===(cursor/BW|0)))cursor=n}const a=at(cursor);curM.position.set(a.x,.05,a.z);curM.visible=true;const p=S.b[cursor];if(!busy)say(p?(objs.get(p.id).dark?'Eyes in the dark':nameOf(p)):'Empty square')}else if((e.key==='Enter'||e.key===' ')&&cursor>=0){e.preventDefault();tapSq(cursor)}});

/* ---------- Game modes: names, rules in a line, and what each one adds to the board ---------- */
const MODES=[
 {id:'',n:'World\u2019s own twist',d:'Swirly holes, road closures or creeping about in the dark'},
 {id:'normal',n:'Classic chess',d:'The real thing. Full board, no funny business',tip:'Proper chess, all the usual rules. Trap that king!'},
 {id:'mate3',n:'Win in three',d:'Three turns to trap the king. Tick tock!',tip:'Keep shouting check until he\u2019s got nowhere left to run!'},
 {id:'pawn',n:'Pawns only',d:'The little ones are the heroes. Only a pawn can win it!',tip:'Get a pawn to the far side, or trap the king with one. Nobody else is allowed to finish it!'},
 {id:'assassin',n:'Secret assassin',d:'Somebody\u2019s got a secret. Bash the marked piece to win!',tip:'Look after your marked piece and hunt down theirs. It\u2019s a knight, bishop or rook. Forgotten yours? Button\u2019s below.'},
 {id:'mob',n:'Mob against the king',d:'One king against an angry mob. Hardly fair!',tip:'The mob has to trap the king. The king\u2019s lot have to flatten the whole mob! Can\u2019t move? You lose.'},
 {id:'spikes',n:'Spikes',d:'Holes in the floor. Very pointy holes. OUCH!',tip:''},
 {id:'crumble',mon:9,n:'Crumbling board',d:'The floor\u2019s falling to bits. Don\u2019t look down!',tip:'Cracked squares count down, then WHOOPS! Don\u2019t be standing on one.'},
 {id:'plague',mon:3,n:'Plague',d:'Achoo! Everyone\u2019s catching it. Find the medicine!',tip:'Stop next to a poorly piece and you\u2019ve caught it! The green number is how many turns it\u2019s got left. Yikes.'},
 {id:'zombie',mon:1,n:'Zombies',d:'Bash them and up they get. On YOUR side! Braaains...',tip:'Bash a piece and up it gets as YOUR zombie! Zombies shuffle one square, any way. Bash one again and it stays down.'},
 {id:'tick',mon:2,n:'Tick Tock',d:'That pawn’s got a bomb. Run!',tip:''},
 {id:'cops',mon:4,n:'Cops and Robbers',d:'Grab the loot and leg it. Or nick whoever has it!',tip:''},
 {id:'shelf',mon:6,n:'Shifty Floor',d:'The floor slides about and takes you with it. Wheeee!',tip:''},
 {id:'park',mon:8,n:'No Parking',d:'Sit still too long and you get towed away',tip:''},
 {id:'turn',mon:10,n:'Turncoat',d:'One of theirs secretly works for you. Shhh!',tip:''},
 {id:'giant',mon:12,n:'The Giant',d:'It’s big, it’s sleepy and it doesn’t look where it’s going',tip:''},
 {id:'maze',mon:5,n:'Escape the maze',d:'Get your king out! The walls move and the beast is hungry',tip:''},
 {id:'lose',mon:7,n:'Opposite Day: lose to win',d:'Everything\u2019s backwards. Get rid of the lot to win!',tip:'Lose ALL your pieces to win! If you can take something you have to, sorry. Kings are nothing special today.'},
 {id:'swap',mon:11,n:'Opposite Day: mixed-up moves',d:'Everyone\u2019s forgotten how they move. What a muddle!',tip:'Rooks and bishops have swapped moves. Knights and queens have too! Check the badges, they show how each one moves today.'}];
/* ---------- A year of modes: what the six new ones look like and say ----------
   MODES says which month each one is for. window.quirkyMonth = how many months have been released: 0 at launch, 1 a month later and so on. Left out, everything is open. */
const MONTHS=window.quirkyMonth??12,isOut=md=>(modeOf(md).mon||0)<=MONTHS;
const OPTS={tick:['Big bomb','The bang reaches two squares. Chaos!'],cops:['Secret loot','They\u2019ve all got a sack. Only one\u2019s real. Who\u2019s fibbing?'],maze:['Runner version','Forget the king! Pick a runner and get that out instead']};
const optOf=g=>!!(g.opt&&OPTS[g.md]&&g.mode!=='net');
const PICKS=['arm','loot','run'],picking=()=>S.turn===me()&&!over?legal(S).filter(m=>PICKS.includes(m.sp)):[];
let ticketing=false;
const secretId=x=>S.vip?S.vip[x]:S.spy?S.spy[x]:-1,knowsLoot=()=>!S.may||over||watching()||me()===0||S.may.length===1;
const low=p=>nameOf(p).toLowerCase(),turnsText=n=>n+(n===1?' turn':' turns');
/* ---- Things a piece can carry ---- */
const GEAR={bomb:()=>{const k=new Kit;k.ball(.19,0x2b2730,0,0,0).ball(.06,0x8a8194,-.07,.08,.13).cyl(.05,.06,.07,0x6a6478,0,.19,0).cyl(.018,.018,.14,0xe9c48a,.03,.28,0,{rz:-.4});const g=k.mesh(true,.01),s=new T.Mesh(new T.SphereGeometry(.05,8,6),mat(0xffb01a));s.position.set(.07,.36,0);g.add(s);g.userData.spark=s;return g},
 sack:()=>{const k=new Kit;k.ball(.2,0xd9b98a,0,0,0,{s:[1,.95,1]}).cyl(.1,.04,.1,0xd9b98a,0,.22,0).ring(.055,.022,0x8a5a30,0,.17,0,{rx:1.5708}).box(.15,.15,.03,.01,0xffc92e,0,0,.18);return k.mesh(true,.015)},
 ticket:()=>{const k=new Kit;k.box(.22,.28,.03,.01,0xffe03a,0,0,0,{rz:.15}).box(.14,.03,.035,.005,0x221033,.005,.06,.002,{rz:.15}).box(.14,.03,.035,.005,0x221033,0,0,.002,{rz:.15}).box(.22,.06,.034,.005,0xd3202c,.015,.1,.002,{rz:.15});return k.mesh(true,.005)},
 flag:()=>{const k=new Kit;k.cyl(.02,.02,.7,0xf4e9d2,0,.3,0).box(.34,.22,.03,.01,0x59ff9a,.18,.52,0).box(.1,.22,.035,.01,0xffffff,.18,.52,0);return k.mesh(true,.01)}};
const iced=p=>!!p&&!!p.boom&&p.boom-S.ply<3;
function iceOn(g,h){const m=new T.Mesh(new T.BoxGeometry(.74,h+.1,.74),new T.MeshBasicMaterial({color:lin(0x3cc8ff),transparent:true,opacity:.5,depthWrite:false})),e=new T.LineSegments(new T.EdgesGeometry(m.geometry),new T.LineBasicMaterial({color:lin(0xffffff)}));m.add(e);m.position.y=(h+.1)/2-(h+.16);m.renderOrder=4;g.add(m);return g}
function yearKey(p){if(p.boom)return'bomb'+Math.ceil((p.boom-S.ply)/2);if(p.tix)return'tix'+p.tix;if(S.run&&S.run[p.s]===p.id)return'run';
 if(S.md==='cops'&&!p.s&&S.loot>=0){if(p.id===S.loot&&knowsLoot())return'loot';if(S.may&&!over)return'sack'}
 if(S.spy){const mine=S.spy.findIndex(i=>i===p.id);if(mine>=0&&(over||watching()||solo()&&mine===G.side||peek&&mine===me()))return'spy'}return''}
function yearWear(o,p){const k=yearKey(p),put=(g,y,z=0,x=0)=>{g.position.set(x,y,z);o.gear=g;o.g.add(g)};
 if(p.boom){const n=Math.ceil((p.boom-S.ply)/2);o.tag=label(n<2?'!':String(n-1),n<2?'#ff2d1e':n<3?'#ff9a2a':'#ffe03a',n<2?'#fff':'#221033');put(iced(p)?iceOn(GEAR.bomb(),o.h):GEAR.bomb(),o.h+.16)}
 else if(p.tix){o.tag=label(String(p.tix),p.tix<2?'#ff2d1e':'#ffe03a',p.tix<2?'#fff':'#221033');put(GEAR.ticket(),o.h*.55,.33,.1)}
 else if(k==='run'){o.tag=label('\u2605','#59ff9a');put(GEAR.flag(),o.h*.55,-.28)}
 else if(k==='loot'||k==='sack'){if(k==='loot')o.tag=label('\u00a3','#ffe03a');put(GEAR.sack(),o.h*.5,-.34)}
 else if(k==='spy')o.tag=label('?','#b98cff');
 if(o.tag)dyn.add(o.tag)}
/* ---- The floor ---- */
const gold2=mat(0xffe03a),stepM=mat(0xff2d1e),footM=mat(0x170826);
function giantFigure(){const g=new T.Group,k=new Kit,B=0x6f8fd8,L=0xa9c2f5,C=0xe8556a;
 k.ball(.44,B,0,.55,0,{s:[1.06,1.05,.95]}).ball(.33,L,0,.48,.17,{s:[1,.95,.75]}).ball(.31,B,0,1.12,.04,{s:[1.1,.92,1]});
 for(const e of[-1,1]){k.ball(.17,B,e*.24,.1,.12,{s:[1,.62,1.5]}).ball(.14,B,e*.48,.55,.08,{s:[.8,1.75,.9]}).ball(.1,0xf2b6a0,e*.3,1.06,.16,{s:[.5,.5,.5]}).box(.15,.03,.03,.01,DARK,e*.12,1.15,.335,{rz:e*.12});for(const t of[-.07,0,.07])k.ball(.04,L,e*.24+t,.07,.36)}
 k.ball(.085,0xf2a0a0,0,1.06,.35).ball(.06,DARK,0,.95,.31,{s:[1.5,.8,.6]}).cyl(.2,.33,.16,C,0,1.34,0).cyl(.09,.2,.2,0xffffff,.03,1.5,-.02,{rz:-.15}).cyl(.02,.1,.2,C,.1,1.65,-.05,{rz:-.5}).ball(.075,0xffffff,.2,1.72,-.06);
 g.add(k.mesh(true,.02));g.scale.setScalar(.95);const G=new T.Group;G.add(g);G.userData.in=g;return G}
function footprint(){const g=new T.Group,add=(r,x,z,sz=1)=>{for(const[m,e,y]of[[footM,.03,.02],[stepM,0,.024]]){const o=new T.Mesh(new T.CircleGeometry(r+e,20),m);o.rotation.x=-1.5708;o.scale.y=sz;o.position.set(x,y,z);o.renderOrder=1;g.add(o)}};add(.22,0,.12,1.25);add(.085,-.2,-.24);add(.075,-.07,-.33);add(.075,.06,-.34);add(.065,.18,-.28);return g}
function layYear(){const g=new T.Group,Y=floorFx.year={g,md:S.md,arrows:[]};world.add(g);
 if(S.md==='giant'){Y.giant=giantFigure();Y.foot=footprint();Y.z=label('z','#ffffff');g.add(Y.giant,Y.foot,Y.z)}
 if(S.md==='cops'){const t=flat(new T.PlaneGeometry(BW,.16),mat(0x59ff9a),0,.02);t.position.set(0,.02,-BH/2+.08);g.add(t)}
 if(S.md==='shelf')for(let i=0;i<Math.max(BW,BH);i++){const o=new T.Group;for(const[m,s,y]of[[footM,1.5,.03],[gold2,1.12,.034]]){const a=new T.Mesh(arrowG,m);m.side=T.DoubleSide;a.rotation.x=-1.5708;a.position.y=y;a.scale.setScalar(s);a.renderOrder=1;o.add(a)}g.add(o);Y.arrows.push(o)}
 placeYear()}
function placeYear(){const Y=floorFx.year;if(!Y||Y.md!==S.md)return;
 if(Y.giant&&!Y.busy){Y.giant.position.copy(at(S.giant));Y.giant.rotation.y=va;Y.foot.visible=!over;Y.foot.position.copy(at(S.prey));const d=at(S.prey).sub(at(S.giant));Y.foot.rotation.y=Math.atan2(-d.x,-d.z)}
 if(S.md==='shelf'){const l=strip(S.shelf),c=S.shelf.c!==undefined;Y.arrows.forEach((o,i)=>{o.visible=i<l.length&&!over;if(o.visible){o.userData.q=at(l[i]);o.userData.d=c?new T.Vector3(0,0,S.shelf.d):new T.Vector3(S.shelf.d,0,0);o.rotation.y=c?(S.shelf.d>0?Math.PI:0):-S.shelf.d*1.5708}})}}
/* Squares to light up: a bang in this round, a strip about to slide, or the giant's next step */
function yearWarn(){if(over)return[];if(S.md==='tick')return bombs(S).filter(q=>S.b[q].boom-S.ply<3).flatMap(q=>blast(S,q));if(S.md==='shelf'&&S.ply%SHIFT>3)return strip(S.shelf);return[]}
function yearFrame(dt,still){const Y=floorFx.year;if(Y&&S&&Y.md===S.md){const u=still?.5:clock%1.1/1.1;
  for(const o of Y.arrows)if(o.visible){o.position.copy(o.userData.q).addScaledVector(o.userData.d,still?0:(u-.5)*.34)}gold2.opacity=still?.95:1-.55*Math.abs(u-.5)*2;
  if(Y.giant){const soon=S.ply%STOMP>1;stepM.opacity=still?.9:soon?.55+.4*Math.sin(clock*8):.7;if(!Y.busy&&!still)Y.giant.userData.in.scale.set(.95+.02*Math.sin(clock*1.6),.95+.035*Math.sin(clock*1.6),.95+.02*Math.sin(clock*1.6));Y.z.visible=!Y.busy&&!soon&&!still&&!over;const v=clock%2.4/2.4;Y.z.position.set(Y.giant.position.x+.35+.2*v,1.5+.7*v,Y.giant.position.z);Y.z.scale.setScalar(.18+.2*v);Y.z.material.opacity=1-v}}
 objs.forEach(o=>{if(!o.gear)return;o.gear.visible=o.inn.visible&&o.g.visible&&!o.dark;const s=o.gear.userData.spark;if(s)s.scale.setScalar(still?1:.8+.7*Math.abs(Math.sin(clock*17)))})}
/* ---- Special moves, acted out ---- */
const gearless=o=>{if(o&&o.gear)o.gear.visible=false};
async function throwSack(a,b){const s=GEAR.sack(),p=at(a),q=at(b);dyn.add(s);fx('whoosh');await tween(430,t=>{s.position.lerpVectors(p,q,t);s.position.y=.7+1.1*Math.sin(t*3.14);s.rotation.x=t*7},'lin');dyn.remove(s);fx('thud',.6)}
async function yearAct(m){const p=S.b[m.f],o=objs.get(p.id),x=S.turn,Y=floorFx.year,who=sidesName(x),quick=calm.matches||!set.anim;
 if(m.sp==='arm'){news=who+' lit a bomb.';say(who+' lit a bomb!','');fx('fuse');fidget(o,'gasp');if(!quick)await hold(380)}
 else if(m.sp==='loot'){const known=!S.may||knowsLoot();news=who+' have the loot.';say(known?nameOf(p)+' has the loot!':'The loot is in one of those sacks','');if(!quick){if(known){const s=GEAR.sack();dyn.add(s);await tween(420,t=>{s.position.copy(at(m.f));s.position.y=4-3.2*t},'in');dyn.remove(s)}fx('thud')}}
 else if(m.sp==='pass'||m.sp==='fake'){const secretly=S.may&&!knowsLoot();news=who+' passed a sack.';say(secretly||m.sp==='pass'&&!S.may?who+' passed '+(S.may?'a sack':'the loot')+'!':m.sp==='fake'?'You pretended to pass it':'You passed the loot','');await turn(o,head(at(m.f),at(m.t)),120);if(!S.may)gearless(o);if(!quick)await throwSack(m.f,m.t);fidget(objs.get(S.b[m.t].id),'hop')}
 else if(m.sp==='turn'){const old=low(p);news=`The ${old} changed sides!`;say(news,'');pow('TURNCOAT!',at(m.f));fx('crown');if(!quick){burst(at(m.f),[0xb98cff,0xffffff,TEAM[W][x]],18,2,4);await tween(520,t=>{o.inn.rotation.y=t*12.57;o.inn.position.y=.5*Math.sin(t*3.14)})}}
 else if(m.sp==='poke'){news=who+' poked the giant.';say(who+' poked the giant!','');await turn(o,head(at(m.f),at(S.giant)),120);if(!quick){const a=at(m.f),d=at(S.giant).sub(a).multiplyScalar(.3);await tween(130,t=>o.g.position.copy(a).addScaledVector(d,t));pow('OI!',at(S.giant));fx('boing');Y.busy=1;await tween(420,t=>{Y.giant.rotation.z=.16*Math.sin(t*19)*(1-t);o.g.position.copy(a).addScaledVector(d,1-t)});Y.busy=0;Y.giant.rotation.z=0}}
 else if(m.sp==='run'){news=`${who} picked the ${low(p)} as their runner.`;say(news,'');pow('READY!',at(m.f));fx('cowbell');fidget(o,'hop');if(!quick)await hold(300)}}
/* What happens on its own at the end of a move */
async function yearMove(a,b,gonners){const E=epoch,Y=floorFx.year,quick=calm.matches||!set.anim,G1=gonners.map(p=>objs.get(p.id)).filter(Boolean);
 if(b.md==='tick'&&b.bang!==undefined&&a.b.some(p=>p&&p.boom===b.ply)){const c=at(b.bang),n=reach(b);hit('crush-long')||fx('burst');fx('burst');fx('anvil',.7);pow(b.opt?'KABOOOOM!':'KABOOM!',c);shake=quick?0:.4;navigator.vibrate?.([60,40,120]);
  if(!quick){const s=new T.Mesh(new T.SphereGeometry(1,18,12),new T.MeshBasicMaterial({color:lin(0xffc92e),transparent:true,opacity:.85,depthWrite:false}));s.position.copy(c);dyn.add(s);burst(c,[0xff7a1a,0xffe03a,0xffffff,0x3a3346],30,4+n,6);puffs(c,12,2.4+n);
   for(const o of G1){gearless(o);if(o.tag)o.tag.visible=false}tween(340,t=>{s.scale.setScalar(.2+(n+.55)*t);s.material.opacity=.85*(1-t)},'out').then(()=>dyn.remove(s));
   await Promise.all(G1.map(async o=>{const p0=o.g.position.clone(),d=p0.clone().sub(c).setY(0);if(d.length()<.1)d.set(rnd(-.3,.3),0,rnd(-.3,.3));d.normalize();await tween(520,t=>{o.g.position.copy(p0).addScaledVector(d,1.5*t);o.g.position.y=2.1*Math.sin(t*2.6);o.inn.rotation.x=t*9;o.inn.rotation.z=t*5},'lin');shatter(o,d);o.g.visible=false}))}
  else G1.forEach(o=>o.g.visible=false);if(E!==epoch)return}
 if(b.md==='tick')b.b.forEach((p,q)=>{if(p&&p.boom-b.ply===2){pow('FROZEN!',at(q));fx('creak')}});
 if(b.md==='shelf'&&b.ply%SHIFT===0){S=b;if(b.jam){pow('CLUNK!',at(strip(a.shelf)[strip(a.shelf).length>>1]));fx('anvil',.6);say('The floor jammed','It would have put a king in check.');shake=quick?0:.08;if(!quick)await wait(420)}
  else{fx('creak');shake=quick?0:.07;const go=[];b.b.forEach((p,q)=>{const o=p&&objs.get(p.id);if(!o)return;const z=at(q);if(o.g.position.distanceTo(z)>.3)go.push({o,a:o.g.position.clone(),z,far:o.g.position.distanceTo(z)>1.5})});const d=a.shelf.c!==undefined?new T.Vector3(0,0,a.shelf.d):new T.Vector3(a.shelf.d,0,0),L=strip(a.shelf).map(q=>tiles[q]),home=L.map(t=>t.position.clone());
   await tween(quick?140:620,t=>{L.forEach((m,i)=>m.position.copy(home[i]).addScaledVector(d,t>.98?0:t));for(const g of go){if(!g.far)g.o.g.position.lerpVectors(g.a,g.z,t);else if(t<.5){g.o.g.position.copy(g.a).addScaledVector(d,t*1.3);g.o.g.position.y=-2.4*t*t;g.o.inn.scale.setScalar(Math.max(.01,1-1.8*t))}else{g.o.g.position.copy(g.z).addScaledVector(d,-(1-t)*1.3);g.o.g.position.y=-2.4*(1-t)**2;g.o.inn.scale.setScalar(Math.max(.01,1-1.8*(1-t)))}}});L.forEach((m,i)=>m.position.copy(home[i]));fx('thud');if(go.some(g=>g.far))pow('WHEEE!',go.find(g=>g.far).z)}if(E!==epoch)return}
 if(b.md==='park')for(const o of G1){const p=o.g.position.clone();say('Towed away!','It had two turns to move.');pow('TOWED!',p);fx('creak');gearless(o);if(quick){o.g.visible=false;continue}const k=new Kit;k.cyl(.02,.02,6,0x3a3346,0,3.2,0).ring(.12,.035,0xffc92e,0,.1,0);const h=k.mesh(true,0);dyn.add(h);await tween(300,t=>{h.position.copy(p);h.position.y=p.y+o.h+5*(1-t)},'in');fx('anvil',.5);await tween(900,t=>{const y=5.5*t*t;h.position.y=p.y+o.h+y;o.g.position.y=p.y+y;o.inn.rotation.z=.25*Math.sin(t*12)},'lin');dyn.remove(h);o.g.visible=false;if(E!==epoch)return}
 if(b.md==='giant'&&b.giant!==a.giant){const x=at(a.giant),y=at(b.giant),F=Y.giant,o=G1[0],z=quick?0:1,k=b.how==='squash'&&objs.get(b.b[b.giant]?.id);Y.busy=1;Y.foot.visible=false;F.rotation.y=head(x,y);if(z)await tween(260,t=>{F.position.y=.5*t;F.rotation.z=.12*t});fx('whoosh');await tween(z?300:140,t=>{F.position.lerpVectors(x,y,t);F.position.y=z*(.5+.7*Math.sin(t*3.14)-.5*t);F.rotation.z=.12*(1-t)},'in');hit('stomp')||fx('thud');shake=quick?0:.22;puffs(y,10,2);
  for(const v of[o,k])if(v){pow('SPLAT!',y);fx('splat');gearless(v);if(z)await tween(140,t=>v.inn.scale.set(1+.7*t,Math.max(.04,1-t),1+.7*t));v.g.visible=false;navigator.vibrate?.(40)}Y.busy=0;if(E!==epoch)return}
 if(b.won&&b.how==='loot'){const p=at(holder(b));pow('GOT AWAY!',p);fx('crown');if(!quick)burst(p,[0xffe03a,0xffc92e,0x59ff9a],26,2.6,4.5)}else if(b.won&&b.how==='nabbed'){pow('NICKED!',at(a.b.findIndex(p=>p&&p.id===a.loot)));hit('horn')||fx('cowbell')}
 else if(S!==b&&a.may&&b.may&&b.ply%RATTLE===0&&b.loot>=0){const q=holder(b);pow('RATTLE!',at(q));fx('cowbell');fidget(objs.get(b.loot),'shimmy')}
 S=b;if(b.may&&b.ply%RATTLE===0&&!b.won)say('The loot rattled!','Now everybody knows who has it, until the next pass.');dress()}
/* ---- Buttons ---- */
function spBtn(){const x=me(),b=$('spb'),t=$('tkb');b.hidden=t.hidden=true;if(!S||over||x<0||x!==S.turn||busy||G.les||G.cs)return;
 if(S.md==='park'){const n=S.tix[x];t.hidden=!n;t.textContent=ticketing?'Cancel':`Ticket (${n} left)`;t.disabled=!ticketing&&!S.b.some((_,q)=>canTicket(S,q));t.setAttribute('aria-pressed',ticketing);return}
 if(!YEAR.includes(S.md))return;const l=legal(S).filter(m=>m.sp&&!PICKS.includes(m.sp));
 if(S.md==='giant'){if(S.pokes[x]>0){b.hidden=false;b.disabled=!l.length;b.textContent=opts.some(m=>m.sp)?'Cancel':`Poke (${S.pokes[x]} left)`}}
 else if(S.md==='turn'){if(S.spy[x]>=0){b.hidden=false;b.disabled=!l.length;b.textContent='Call turncoat'}}
 else if(S.md==='cops'&&sel>=0){const k=l.find(m=>m.f===sel);if(k){b.hidden=false;b.disabled=false;b.textContent=opts.some(m=>m.sp)?'Cancel':k.sp==='pass'?'Pass the loot':'Pretend to pass'}}}
$('spb').onclick=()=>{audio();if(busy||over||S.turn!==me())return;const l=legal(S).filter(m=>m.sp&&!PICKS.includes(m.sp));if(opts.some(m=>m.sp)){pick(-1);prompt();return}
 if(S.md==='turn'){if(l.length)commit(l[0]);return}if(S.md==='giant'){sel=-1;opts=l;mark();buttons();say('Where should the giant step next?','Tap a square. You can\u2019t send it at a king.');return}
 const k=l.filter(m=>m.f===sel);if(!k.length)return;opts=k;mark();buttons();say(k[0].sp==='pass'?'Who gets the loot?':'Who do you pretend to pass to?','Tap a piece with a green ring. It uses your turn.')};
$('tkb').onclick=()=>{audio();if(busy||over||S.turn!==me())return;ticketing=!ticketing;pick(-1);if(ticketing)say('Who is parked badly?','Tap one with a yellow ring. They haven\u2019t moved for three turns. You still get your move.');else prompt();buttons()};
async function putTicket(q){const i=S.turn,p=S.b[q];S=withTicket(S,q);fx('thud');dress();pow('TICKET!',at(q));const o=objs.get(p.id);if(set.anim&&!calm.matches)fidget(o,'gasp');
 say(i===me()?`The ${low(p)} has a ticket. Now make your move`:`${sidesName(i)} gave your ${low(p)} a ticket`,i===me()?'It must move within two turns or it gets towed.':'Move it within two turns or it gets towed.')}
async function ticketTap(q){if(!canTicket(S,q)){say('Pick one with a yellow ring','It can only go on someone who hasn\u2019t moved for three turns.');return}const old=S,E=epoch;ticketing=false;busy=true;clearMarks();await putTicket(q);if(E!==epoch)return;hist.push(old);busy=false;mark();buttons();keep()}
/* ---- Words ---- */
function yearTip(){const x=me(),md=S.md;
 if(md==='maze'){if(picking().length)return'Pick your runner: a knight, bishop or rook. Get it to the EXIT to win. Lose it and that\u2019s that!';return''}
 if(md==='tick'){if(picking().length)return'Bomb time! Tap the pawn who gets it. It has four moves, then it freezes. Then BANG!';const q=bombs(S).find(q=>S.b[q].boom-S.ply<3);if(q!==undefined)return(iced(S.b.find(p=>p&&p.boom&&p.s===x))?'Your bomb pawn\u2019s frozen stiff! ':'It\u2019s about to blow! ')+'Get off the orange squares!';const mine=S.b.find(p=>p&&p.boom&&p.s===x),go=mine?Math.ceil((mine.boom-S.ply)/2)-1:0;if(go)return go<2?'Last move for your bomb pawn! After this it freezes, so park it somewhere nasty.':`Tick, tock... Your bomb pawn has ${go} moves left, then it freezes and BANG! Keep your king well away.`;return bombs(S).length?'Tick, tock... The number is how many moves that pawn has left. Then it freezes, and BANG! Bash the pawn to stop it, and keep your king well away.':S.ply<6?'Three turns of peace and quiet. Then you each hand a pawn a bomb.':'No bombs just now. Enjoy it while it lasts.'}
 if(md==='cops'){const left=Math.ceil((LATE(S)-S.ply)/2);if(picking().length)return'Robbers! Who\u2019s carrying the loot? Tap one.';if(x===0||x<0&&!S.turn)return S.ply<4?'Get the loot to the green line and you\u2019re away! It\u2019s heavy, so two squares at most. Or chuck it to whoever\u2019s next to you.':`Get the loot to the green line. ${turnsText(left)} left.`;return S.may?S.may.length===1?`That\u2019s the real loot! Get them! ${turnsText(left)} left.`:`Somebody\u2019s fibbing. The real loot rattles every five turns. ${turnsText(left)} left.`:`Stop, thief! Grab whoever has the \u00a3 before they reach the green line. ${turnsText(left)} left.`}
 if(md==='shelf'){const n=Math.ceil((SHIFT-S.ply%SHIFT)/2);return n<2?'Hold on tight! The arrow squares slide at the end of this turn.':`The arrow squares slide in ${n} turns, and everyone on them goes too.`}
 if(md==='park'){const k=x<0?-1:ticketed(S,x);if(k>=0)return`Your ${low(S.b[k])} has a ticket. ${S.b[k].tix>1?'Move it within two turns':'Move it now'}, or it\u2019s getting towed!`;return S.ply<8?'Keep moving! From turn five, anyone sitting about can get a parking ticket.':'Anyone been sat there for three turns? Slap a ticket on them. You get two.'}
 if(md==='turn'){if(x<0)return'There\u2019s a traitor on each side. Trust nobody!';const q=S.b.findIndex(p=>p&&p.id===S.spy[x]&&p.s!==x);if(S.spy[x]<0)return'Your turncoat\u2019s gone. Keep an eye on your own lot, though...';if(q<0)return'';const n=Math.ceil((SPYFROM(S)[x]-S.ply)/2);return(solo()?`The ${low(S.b[q])} marked ? secretly works for you. Shhh!`:'One of theirs secretly works for you. Shhh! Hold the button to see who.')+(n>0?` You can call it over in ${turnsText(n)}.`:S.turn!==x||legal(S).some(m=>m.sp)?' Call it over whenever you like. It only works once!':inCheck(S,x)?' It can\u2019t help while you are in check.':' Not right now, because it would put their king in check.')+(S.ply<4?' One of yours works for them!':'')}
 if(md==='giant'){const f=S.ply%STOMP,p=S.b[S.prey];if(f>1)return p&&p.t!=='k'&&(x<0||p.s===x)?`The giant is about to step on the ${low(p)}!`:'Here it comes! The giant steps on the red footprint at the end of this turn.';return S.ply<2?'Nobody can bash the giant. Every second turn it stomps on the red footprint. Stand next to it and you can poke it!':'The giant\u2019s having a doze. Got somebody next to it? Give it a poke and pick where it treads.'}
 return''}
const yearCheck=()=>S.md==='tick'?'Your king\u2019s too close to that bomb! Run, or bash the pawn that has it!':S.md==='giant'?'The giant\u2019s about to squash your king. Shift!':'';
function yearTap(q){const p=S.b[q];if(S.md==='giant'&&q===S.giant){say('The giant','Nobody can take it or walk through it. It doesn\u2019t belong to anyone.');snd('tap');return true}return false}
const yearNote=p=>p.boom?iced(p)?'Frozen stiff, fingers in its ears! It can\u2019t move now. Get everyone else away!':`It has a bomb. ${Math.ceil((p.boom-S.ply)/2)-1<2?'One more move':Math.ceil((p.boom-S.ply)/2)-1+' more moves'}, then it freezes. `:p.tix?'It has a parking ticket. ':S.md==='cops'&&!p.s&&p.id===S.loot&&knowsLoot()?'It has the loot, so it moves two squares at most. ':S.run&&S.run[p.s]===p.id?'Your runner. It moves two squares at most. ':'';
const kingName=x=>'The '+WORLDS[W].names[x].k.toLowerCase();
const YHOW={boom:v=>v.win<0?'Both kings were caught in the bang.':kingName(1-v.win)+' was caught in the bang.',squash:v=>'The giant stepped on '+kingName(1-v.win).toLowerCase()+'.',loot:()=>`The robbers got away with the loot in ${turnsText(Math.ceil(S.ply/2))}.`,nabbed:()=>`The cops got the loot back in ${turnsText(Math.ceil(S.ply/2))}.`,late:()=>'The robbers ran out of time.',ranout:v=>sidesName(v.win)+' got their runner out of the maze.',caught:v=>sidesName(1-v.win)+' lost their runner.',eaten:v=>'The beast ate the runner for '+sidesName(1-v.win)+'.'};
function yearWhy(s,m){const n=x=>nameOf(s.b[x]).toLowerCase();return{arm:()=>`Give the bomb to this ${n(m.f)}.`,loot:()=>`Let the ${n(m.f)} carry the loot.`,run:()=>`Make the ${n(m.f)} your runner.`,pass:()=>`Pass the loot to the ${n(m.t)}.`,fake:()=>'Pretend to pass it.',turn:()=>'Call in your turncoat now.',poke:()=>'Poke the giant and send it here.'}[m.sp]()}
/* ---- Cops and Robbers is played twice, so both sides get a go as the robbers ---- */
function bothWays(v){G.swap=null;if(S.md!=='cops'||!solo()&&G.mode!=='pass'||G.mode==='net')return'';const r={home:v.win===0,t:Math.ceil(S.ply/2),you:solo()&&!G.side},L=[...(G.legs||[]),r];if(L.length<2){G.swap={legs:L};return' Now swap sides.'+(r.home?' Can the others do it faster?':' Can the others do better?')}
 const[a,b]=L,w=a.home===b.home?a.home&&a.t!==b.t?a.t<b.t?0:1:-1:a.home?0:1,say1=r=>r.home?'away in '+turnsText(r.t):'caught';return` First robbers: ${say1(a)}. Second robbers: ${say1(b)}. `+(w<0?'That makes the match a draw.':solo()?(L[w].you?'You win the match!':'The computer wins the match.'):(w?'The second':'The first')+' robbers win the match.')}
const bigTip=()=>S.big&&S.md!=='normal'&&!YEAR.includes(S.md)&&S.ply<2?' On the full board, pawns can move two squares on their first go.':'';
const modeOf=id=>MODES.find(m=>m.id===(id||'')),NOFOG=['mate3','assassin','plague',...YEAR],foggy=(w,md,on)=>on&&!NOFOG.includes(md||'')||w===2&&!md;
const nameOf=p=>p.t==='z'?'Zombie '+WORLDS[W].names[p.ls][p.lt].toLowerCase():WORLDS[W].names[p.s][p.t],secret=()=>fog()||(G.md==='assassin'||G.md==='turn')&&(!S||S.ply<2)||G.md==='cops'&&optOf(G); // assassin only needs a private look on each player's first turn
const holeless=s=>s.w===0||s.w===3;
const movesLike=p=>S.frz&&splatted(S,p)?'Covered in custard, so it misses this go. ':p.t==='z'?'Shuffles one square any way. ':`Moves like a ${KIND[S.md==='swap'?SWAP[p.t]:p.t]}. `;
let floorFx={};
function modeTip(){const m=modeOf(S.md);if(xNews&&xNews.ply===S.ply&&S.xt)return xNews.t;if(S.air&&S.ply<S.air.at)return'Custard bombs are about to hit the yellow circles!'+(S.turn===me()&&S.air.s!==me()?' Last chance to move.':'');if(S.shape&&S.ply<6&&!fog())return SHAPETIP[S.shape];if(!S.md)return fog()&&W!==2?'You only see eyes in the dark until you creep right up to them. Could be anyone...':S.shape&&holeless(S)?SHAPETIP[S.shape]:WORLDS[W].tip;
 if(S.md==='spikes'){const f=S.ply%6;return f<2?'Shhh, the spikes are asleep. You\u2019re safe... for now.':f<4?'They\u2019re RUMBLING! Get off those holes before this round ends, or ouch!':'Spikes are up! Nobody\u2019s getting past those this round.'}
 if(YEAR.includes(S.md))return yearTip();if(S.md==='maze')return S.opt&&yearTip()||mazeTip();
 if(S.md==='crumble'){const C=cracked(S),n=C.length?fallIn():0,x=me(),p=C.map(q=>S.b[q]).find(p=>p&&p.t!=='k'&&(x<0||p.s===x));if(!C.length)return S.ply<S.wait?`${Math.ceil((S.wait-S.ply)/2)} ${S.wait-S.ply>2?'turns':'turn'} till the floor starts falling to bits! Cracks and a number show who\u2019s next.`:'Phew, that\u2019s all that\u2019s falling. The rest will hold!';
  return(n>1?'Uh-oh! The cracked squares fall in 2 turns.':'The cracked squares go after THIS turn!')+(p?` Get the ${nameOf(p).toLowerCase()} off!`:' Keep off them!')}
 if(S.md==='mate3')return`Turn ${Math.min(3,(S.ply>>1)+1)} of 3. `+m.tip;if(S.md==='normal'&&G.fog)return'You only see enemies right next to you. But those yellow eyes give them away!';if(S.md==='mob')return(solo()?G.side?'You are the mob. ':'You have the king. ':'')+m.tip;return m.tip}
/* Things that live on the floor, built once a game and then nudged into place each move */
/* A square that is about to fall: black cracks edged in white (so they show on every board and without colour), a striped edge, and the turns left.
   n = 2: cracked. n = 1: in pieces, falls at the end of this round. */
const crackT={};function crackTex(n){if(crackT[n])return crackT[n];const e=document.createElement('canvas');e.width=e.height=192;const x=e.getContext('2d');let s=n===1?7:3;const R=()=>(s=s*16807%2147483647)/2147483647;
 x.fillStyle=n===1?'#ff5a2a':'#ffb02e';x.fillRect(0,0,192,192);
 x.save();x.beginPath();x.rect(0,0,192,192);x.rect(20,20,152,152);x.clip('evenodd');x.fillStyle='#170826';for(let i=-200;i<400;i+=34){x.beginPath();x.moveTo(i,0);x.lineTo(i+17,0);x.lineTo(i-175,192);x.lineTo(i-192,192);x.fill()}x.restore();
 const L=[],cx=96,cy=96,arms=n===1?8:5;for(let i=0;i<arms;i++){const a=i/arms*6.283+.3+R()*.4,P=[[cx+(R()-.5)*8,cy+(R()-.5)*8]];for(let k=1;k<=5;k++){const d=k*(n===1?21:18),b=a+(R()-.5)*.7;P.push([cx+Math.sin(b)*d,cy+Math.cos(b)*d])}L.push(P);const q=P[2],b=a+(R()<.5?.9:-.9);L.push([q,[q[0]+Math.sin(b)*24,q[1]+Math.cos(b)*24],[q[0]+Math.sin(b+.4)*44,q[1]+Math.cos(b+.4)*44]])}
 x.lineJoin='round';x.lineCap='round';for(const[c,w]of[['#fff',n===1?17:13],['#170826',n===1?10:7]]){x.strokeStyle=c;x.lineWidth=w;for(const P of L){x.beginPath();P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.stroke()}}
 if(n===1){x.fillStyle='#170826';x.beginPath();for(let i=0;i<9;i++){const a=i/9*6.283,d=14+R()*13;x.lineTo(cx+Math.sin(a)*d,cy+Math.cos(a)*d)}x.fill()}
 const tx=new T.CanvasTexture(e);tx.encoding=T.sRGBEncoding;return crackT[n]=tx}
const crackG=new T.PlaneGeometry(.95,.95).rotateX(-Math.PI/2),crackM={},crackMat=n=>crackM[n]||(crackM[n]=new T.MeshBasicMaterial({map:crackTex(n)})),fallIn=()=>Math.ceil((4-S.ply%4)/2);
function showCracks(soon){const M=floorFx.cracks=floorFx.cracks||new Map;for(const[q,c]of M)if(!soon.includes(q)){c.num.visible=false;if(!floorFx.tiles[q]){tiles[q].remove(c.m);world.remove(c.num);M.delete(q)}}
 if(!soon.length)return;const n=fallIn();for(const q of soon){let c=M.get(q);if(!c){c={m:new T.Mesh(crackG,crackMat(n)),num:new T.Sprite(mazeNum(n))};c.m.raycast=c.num.raycast=()=>{};c.m.position.y=.102;c.num.scale.setScalar(.4);c.num.renderOrder=7;tiles[q].add(c.m);world.add(c.num);M.set(q,c)}
  c.m.material=crackMat(n);c.num.material=mazeNum(n);c.num.visible=!over;const p=at(q),d=Math.cos(va)<0?-1:1;c.num.position.set(p.x-.33*d,.16,p.z-.3*d)}}
function layFloor(){floorFx={spikes:[],tiles:tiles.map(()=>0)};if(S.shape)layShape();if(S.md==='maze')layMaze();if(YEAR.includes(S.md))layYear();
 if(S.md==='spikes')for(const q of spk(S)){const base=flat(new T.CircleGeometry(.4,24),mat(0x160a26),q,.02),rim=flat(new T.RingGeometry(.4,.47,28),mat(0x8a8194),q,.025),k=new Kit;for(const[x,z]of[[0,0],[.2,.12],[-.2,.12],[.12,-.2],[-.13,-.2]])k.cyl(0,.085,.62,0xe3e6ee,x,.31,z);const m=k.mesh(true,.01);m.position.copy(at(q));m.position.y=-.7;world.add(base,rim,m);floorFx.spikes.push({m,rim,q})}
 if(S.md==='plague')for(const q of meds(S)){const p=flat(new T.CircleGeometry(.42,28),mat(0xffffff),q,.02),a=flat(new T.PlaneGeometry(.5,.17),mat(0xe8352e),q,.03),b=flat(new T.PlaneGeometry(.17,.5),mat(0xe8352e),q,.031);world.add(p,a,b)}}
const cloudG=new T.SphereGeometry(.07,8,6);let cloudM=null;
function label(txt,bg,fg='#221033'){const e=document.createElement('canvas');e.width=e.height=96;const x=e.getContext('2d');x.beginPath();x.arc(48,48,42,0,7);x.fillStyle=bg;x.fill();x.lineWidth=7;x.strokeStyle='#170826';x.stroke();x.fillStyle=fg;
 if(txt==='\u25ce'){for(const[r,c]of[[34,'#e8352e'],[23,'#fff'],[12,'#e8352e']]){x.beginPath();x.arc(48,48,r,0,7);x.fillStyle=c;x.fill()}}else{x.font='bold 58px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,48,52)}
 const tx=new T.CanvasTexture(e);tx.encoding=T.sRGBEncoding;const m=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,transparent:true}));m.scale.setScalar(.42);m.renderOrder=6;return m}
function wear(o,key,make){if(o.wear===key)return;if(o.tag){dyn.remove(o.tag);o.tag=null}if(o.cloud){o.g.remove(o.cloud);o.cloud=null}if(o.gear){o.g.remove(o.gear);o.gear=null}o.wear=key;if(key)make()}
/* Secret assassin: your marked piece is shown on your first turn, then only when you ask */
let peek=false,peekT=0;
function setPeek(v,ms=0){clearTimeout(peekT);if(v===peek)return;peek=v;dress();mark();if(v){const p=S.b.find(p=>p&&p.id===secretId(me()));if(!p)return;if(S.spy)say('Your turncoat: '+nameOf(p),'It\u2019s the one in gold. It looks like an enemy, but it works for you.');else say('Your marked piece: '+nameOf(p),'It\u2019s the one in gold. Lose it and you lose the game, so don\u2019t let on!');fidget(objs.get(p.id),'yay');if(ms)peekT=setTimeout(()=>{if(peek&&!busy&&!over)setPeek(false)},ms)}else if(!busy&&!over)prompt()}
const goldM=mat(0xffd21f);
function dress(){S.b.forEach(p=>{if(!p)return;const o=objs.get(p.id);if(!o)return;const mineMark=S.vip&&S.vip[p.s]===p.id&&(over||G.mode==='watch'||peek&&p.s===me());
  wear(o,p.sick>0?'s'+(p.t==='k'?'k':p.sick):mineMark?'v':yearKey(p),()=>{if(!(p.sick>0)&&!mineMark)return yearWear(o,p);if(p.sick>0){o.tag=label(p.t==='k'?'!':String(p.sick),'#8dff5a');cloudM=cloudM||flatToon(0x8dff5a);o.cloud=new T.Group;for(let i=0;i<4;i++){const c=new T.Mesh(cloudG,cloudM);o.cloud.add(c)}o.g.add(o.cloud)}else o.tag=label('\u25ce','#fff');dyn.add(o.tag)})});
 const lost=S.md==='crumble'?gone(S):[],soon=cracked(S).concat(yearWarn());placeMaze();placeYear();tiles.forEach((m,q)=>{floorFx.tiles[q]=lost.includes(q)?2:soon.includes(q)?1:0;if(floorFx.tiles[q]===1)m.material.color=lin(lit&&!lit.has(q)?0x7a3a1a:0xff8a2a)});if(S.md==='crumble')showCracks(soon);dressExtras()}
function floorFrame(dt,still){const up=S&&spikesUp(S),soon=S&&spikesNext(S);if(floorFx.spikes)for(const x of floorFx.spikes){const y=up?0:soon?-.52+(still?0:.05*Math.sin(clock*22+x.q)):-.75;x.m.position.y+=(y-x.m.position.y)*Math.min(1,dt*(up?26:8));x.m.visible=x.m.position.y>-.7;x.rim.material.color.copy(lin(up||soon?0xff2d1e:0x8a8194))}
 if(floorFx.tiles)floorFx.tiles.forEach((f,q)=>{const m=tiles[q];if(!m)return;if(f===2){if(m.visible){m.userData.v=(m.userData.v||0)+9*dt;m.position.y-=m.userData.v*dt;m.rotation.x+=1.4*dt;if(m.position.y<-5||still)m.visible=false}}else{const hot=f===1&&S.ply%4>1;m.rotation.z=f&&!still?(hot?.075*Math.sin(clock*27+q):.035*Math.sin(clock*13+q)):0;m.rotation.x=hot&&!still?.05*Math.sin(clock*23+q*2):0;m.position.y=f===1?hot?-.12:-.095:-.08;if(hot&&!still&&!over&&Math.random()<dt*.7){const p=at(q);puffs(new T.Vector3(p.x+rnd(-.35,.35),-.1,p.z+rnd(-.35,.35)),1,.35)}}});
 objs.forEach(o=>{if(o.tag){o.tag.visible=!o.dark&&o.g.visible&&!cine&&o.inn.visible;o.tag.position.set(o.g.position.x-.28*Math.cos(va),o.g.position.y+o.h*.95,o.g.position.z+.1)}if(o.cloud){o.cloud.visible=!o.dark;o.cloud.children.forEach((c,i)=>{const a=(still?0:clock*1.6)+i*1.57;c.position.set(Math.sin(a)*.3,o.h*.75+.1*Math.sin(a*2),Math.cos(a)*.3);c.scale.setScalar(.8+.4*Math.sin(a*1.7))})}})}
/* Pieces lost to the floor or the lurgy, not to another piece */
async function mishaps(a,b,m){const here=new Set(b.b.filter(Boolean).map(p=>p.id)),v=m.c>=0?a.b[m.c].id:-1,gonners=[];a.b.forEach((p,q)=>{if(p&&!here.has(p.id)&&p.id!==v)gonners.push(p)});
 if(YEAR.includes(b.md))return yearMove(a,b,gonners);S=b;if(a.air&&b.air!==a.air)await bombsLand(a,b);if(b.md==='maze')return mazeMove(a,b,gonners);const wasLit=lit;shadeFloor();if(b.md==='crumble'){if(gone(a).length!==gone(b).length)hit('crack');else if(!cracked(a).length&&cracked(b).length){hit('crack');pow('CRACK!',at(cracked(b)[0]))}}if(b.md==='spikes'&&b.ply%6===4){if(!hit('spikes'))snd('stomp');shake=calm.matches?0:.1}if(!gonners.length)return;
 if(calm.matches){fx('thud');return}
 await Promise.all(gonners.map(async p=>{const o=objs.get(p.id);if(!o)return;const pos=o.g.position.clone(),seen=!wasLit||p.s===eyesOf()||wasLit.has(a.b.indexOf(p));if(!seen)return;hide(o,false);
  if(b.md==='spikes'){pow('SPIKED!',pos);await tween(260,t=>{o.g.position.y=1.5*Math.sin(t*1.57);o.inn.rotation.z=t*2});shatter(o,new T.Vector3(0,0,0));puffs(pos,5,1.2)}
  else if(a.air){fx('splat');await tween(260,t=>o.inn.scale.set(1+.5*t,1-.9*t,1+.5*t),'in');puffs(pos,5,1.2);o.g.visible=false}
  else if(b.md==='crumble'){pow('WHOOPS!',pos);fx('plunge');await tween(170,t=>o.g.position.y=.35*Math.sin(t*3.14));await tween(620,t=>{o.g.position.y=-6*t*t;o.inn.rotation.x=t*4},'lin');o.g.visible=false}
  else{pow('ATISHOO!',pos);fx('squeak');await tween(420,t=>{o.inn.rotation.z=1.5*t},'back');puffs(pos,6,.8);burst(pos,[0x8dff5a],6,1,2,1);await tween(240,t=>o.inn.scale.setScalar(Math.max(.01,1-t)),'in');o.g.visible=false}
 }))}
const shadeFloor=()=>dress();
/* ---------- Escape the maze: junk walls that slide, a door only a king can use, and the beast ---------- */
const mazeRed=mat(0xff2d1e),mazeGo=mat(0x59ff9a),mazeArrow=mat(0xffffff);
/* The sign over the door: a countdown, then a green EXIT */
function signFace(m,n){if(m.userData.n===n)return;m.userData.n=n;const e=m.userData.e,x=e.getContext('2d'),on=n<=0;x.clearRect(0,0,256,150);x.lineWidth=10;x.strokeStyle='#170826';x.fillStyle=on?'#59ff9a':'#d3202c';x.beginPath();x.rect(8,8,240,on?84:134);x.fill();x.stroke();x.fillStyle=on?'#0c2a18':'#fff';x.textAlign='center';x.textBaseline='middle';x.font='bold 64px system-ui,sans-serif';x.fillText('EXIT',128,53);if(!on){x.font='bold 40px system-ui,sans-serif';x.fillText('in '+n,128,112)}m.material.map.needsUpdate=true}
function doorSign(){const e=document.createElement('canvas');e.width=256;e.height=150;const tx=new T.CanvasTexture(e);tx.encoding=T.sRGBEncoding;const m=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,transparent:true}));m.scale.set(.92,.54,1);m.renderOrder=7;m.userData.e=e;return m}
const arrowG=(()=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-.09,-.26,0,.09,-.26,0,.09,.02,0,-.09,-.26,0,.09,.02,0,-.09,.02,0,-.24,.02,0,.24,.02,0,0,.3,0],3));return g})();
const clawG=(()=>{const P=[];for(const x of[-.2,0,.2]){const l=x?.27:.36;P.push(x-.06,l,0,x-.02,-l,0,x+.07,l*.7,0)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));return g})();
function junkWall(i){const k=new Kit,c=[0x8a5a3c,0x5f7f8c,0x9a4a35,0x6f6a8c][i%4],d=[0x6b4028,0x466270,0x743425,0x534f6e][i%4];k.box(.9,.5,.9,.05,c,0,.25,0);for(const e of[-.29,0,.29])k.box(.1,.46,.94,.02,d,e,.25,0);k.box(.94,.09,.94,.03,[0xc98a4e,0x86b3bd,0xd0694a,0x9d94c9][i%4],0,.5,0).box(.94,.092,.1,.02,d,0,.501,-.2).box(.94,.092,.1,.02,d,0,.501,.24).box(.94,.07,.94,.03,0x3a3346,0,.05,0);for(const x of[-.36,.36])for(const z of[-.36,.36])k.ball(.045,GOLD,x,.55,z);return k.mesh(true,.012)}
function beastFigure(){const g=new T.Group,k=new Kit,F=0x7a2fd0,L=0xb98cff;k.ball(.36,F,0,.46,0,{s:[1.08,.95,1]}).ball(.25,L,0,.36,.17,{s:[1,.8,.8]});for(const e of[-1,1]){k.ball(.11,F,e*.2,.09,.08,{s:[1,.8,1.4]}).ball(.09,F,e*.37,.4,.12,{s:[.8,1.5,.9]}).cyl(0,.085,.3,0xffe9b8,e*.24,.87,-.02,{rz:-e*.5});for(const x of[-.05,0,.05])k.cyl(0,.022,.09,WHITE,e*.2+x,.06,.27,{rx:1.4}).cyl(0,.02,.09,WHITE,e*.37+x*.8,.24,.2,{rx:2.8})}
 for(let i=0;i<5;i++)k.cyl(0,.075,.2,0x4f1a94,0,.86-i*.13,-.12-i*.075,{rx:-.5-i*.25});k.ball(.13,WHITE,0,.68,.27).ball(.065,DARK,0,.67,.375).ball(.022,WHITE,.03,.7,.43);for(const e of[-1,1])k.ball(.07,0xffe03a,e*.2,.62,.27).ball(.033,DARK,e*.2,.615,.33);g.add(k.mesh(true,.015));
 const m=new Kit;m.ball(.2,0x3a0d2a,0,0,0,{s:[1.15,.42,.6]});for(let i=0;i<5;i++)m.cyl(.034,0,.1,WHITE,-.15+i*.075,.03,.1);const j=m.mesh(false,0);j.position.set(0,.42,.27);g.add(j);g.scale.setScalar(.88);const G=new T.Group;G.add(g);G.userData.jaw=j;return G}
/* How many turns until the walls slide, drawn once per number */
const mazeNums={},mazeNum=n=>mazeNums[n]||(mazeNums[n]=label(String(n),n>1?'#ffe03a':'#ff2d1e',n>1?'#221033':'#fff').material),slideIn=()=>Math.ceil((SLIDE-S.ply%SLIDE)/2);
function layMaze(){const g=new T.Group,M=floorFx.maze={g,walls:[],doors:[],gate:0};world.add(g);
 for(let i=0;i<S.walls.length;i++){const m=junkWall(i),a=new T.Mesh(arrowG,mazeArrow);mazeArrow.side=mazeRed.side=T.DoubleSide;a.rotation.order='YXZ';a.rotation.x=-1.5708;a.position.y=.575;a.renderOrder=1;m.add(a);m.userData.arrow=a;const c=new T.Sprite(mazeNum(4));c.scale.setScalar(.4);c.position.set(.3,.82,0);c.renderOrder=6;m.add(c);m.userData.num=c;g.add(m);M.walls.push(m)}
 for(const q of exits(S)){const p=at(q),k=new Kit;for(const e of[-1,1])k.box(.13,1.02,.13,.03,0x3a3346,-.42,.5,e*.42);k.box(.17,.17,1.0,.04,0xffc92e,-.42,1.06,0);const fr=k.mesh(true,.01),s=new Kit;s.box(.07,.92,.72,.02,0xc4262e,0,.46,0);for(const y of[.2,.46,.72])s.box(.1,.05,.72,.01,0x7a141c,0,y,0);const sh=s.mesh(true,0);sh.position.x=-.42;fr.position.copy(p);fr.add(sh);const pad=flat(new T.PlaneGeometry(.95,.95),mat(0xff2d1e),q,.012);pad.material.opacity=.4;g.add(fr,pad);M.doors.push({sh,pad})}
 M.sign=doorSign();{const e=exits(S).map(at),z=e.reduce((n,p)=>n+p.z,0)/e.length;M.sign.position.set(e[0].x-.12,1.42,z)}M.warn=label('!','#ff2d1e','#fff');g.add(M.sign,M.warn);M.beast=beastFigure();g.add(M.beast);M.claw=new T.Group;const ring=flat(ringG,mazeRed,0,.03),cl=flat(clawG,mazeRed,0,.032);ring.position.set(0,.03,0);cl.position.set(0,.032,0);M.claw.add(ring,cl);g.add(M.claw);placeMaze()}
/* Puts everything where the state says. Also called by undo and when a saved game is opened */
function placeMaze(){const M=floorFx.maze;if(!M||!S.walls)return;S.walls.forEach((q,i)=>{const m=M.walls[i],p=S.plan.find(p=>p[0]===q),a=m.userData.arrow;m.position.copy(at(q));m.rotation.z=0;m.userData.to=p?p[1]:-1;m.userData.from=q;a.visible=m.userData.num.visible=!!p&&!over;m.userData.num.material=mazeNum(slideIn());m.userData.num.position.x=Math.cos(va)<0?-.3:.3;if(p){const d=p[1]-q;a.rotation.y=d===1?-1.5708:d===-1?1.5708:d>0?Math.PI:0}});
 M.beast.position.copy(at(S.beast));M.beast.rotation.y=va;signFace(M.sign,Math.ceil((DOOR-S.ply)/2));{const e=S.prey>=0&&S.b[S.prey],o=e&&objs.get(e.id);M.warn.userData.on=S.prey>=0&&!over&&(!o||!o.dark);if(S.prey>=0){M.warn.position.copy(at(S.prey));M.warn.position.y=o&&!o.dark?o.h+.25:.45}}M.claw.visible=S.prey>=0&&!over;if(S.prey>=0){M.claw.position.copy(at(S.prey));M.claw.rotation.y=va}M.gate=doorOpen(S)?1:0}
const mazeSoon=()=>S.ply>=6&&S.ply%PROWL>1; // the beast steps at the end of this round
function mazeFrame(dt,still){const M=floorFx.maze;if(!M||!S||!S.walls)return;const soon=mazeSoon(),u=still?1:.5+.5*Math.sin(clock*7);mazeRed.opacity=soon?.55+.45*u:.5;const last=S.ply%SLIDE>=SLIDE-2;mazeArrow.opacity=last?.5+.5*u:.85;
 if(!busy&&!over){ // at the start the walls give a shove towards where they are going; in the last turn before they slide, they rattle
  if(S.ply===0&&!screen&&G.mode!=='home'&&!(M.demo>1)){if(M.demo===undefined)M.demo=-.5;const was=M.demo;M.demo+=dt/1.3;if(was<0&&M.demo>=0){fx('creak');pow('THESE WALLS MOVE!',new T.Vector3(0,0,0))}}
  const k=S.ply===0&&M.demo>0&&M.demo<1&&!still?M.demo:0;for(const m of M.walls){if(m.userData.to<0)continue;const a=at(m.userData.from),z=at(m.userData.to);m.position.lerpVectors(a,z,k?.3*Math.sin(k*3.14):0);const r=still?0:k?.03*Math.sin(clock*40):last?.045*Math.sin(clock*34)*Math.max(0,Math.sin(clock*3)):0;m.rotation.z=r;m.position.y=Math.abs(r)*.5}}
 for(const d of M.doors){const y=M.gate?.95:0;d.sh.position.y+=(y-d.sh.position.y)*Math.min(1,dt*5);d.sh.visible=d.sh.position.y<.85;d.pad.material.color.copy(M.gate?mazeGo.color:mazeRed.color);d.pad.material.opacity=M.gate?.55+.3*u:.4}
 M.warn.visible=M.warn.userData.on&&!M.eat&&!busy&&soon;M.warn.scale.setScalar(.42+(still?0:.08*u));if(!busy&&!M.eat){M.beast.rotation.y=va+(still?0:.25*Math.sin(clock*.9))}const b=M.beast;if(!M.eat&&!still){b.scale.set(1+.02*Math.sin(clock*3),1+.035*Math.sin(clock*3+1),1+.02*Math.sin(clock*3));b.userData.jaw.scale.y=1+(soon?.7*u:.15*Math.sin(clock*2))}}
async function mazeMove(a,b,gonners){const M=floorFx.maze,E=epoch;
 if(b.free||b.how==='ranout'){const p=at(b.b.findIndex(p=>p&&(b.free?p.t==='k'&&p.s===b.free-1:p.id===b.run[b.won-1])));pow('FREEDOM!',p);fx('crown');if(!calm.matches)burst(p,[0x59ff9a,0xffe03a,0xffffff],24,2.6,4.5);dress();return}
 if(!M){dress();return}M.claw.visible=false;M.demo=9;M.walls.forEach(m=>{m.userData.arrow.visible=m.userData.num.visible=false;m.rotation.z=0;if(m.userData.from>=0)m.position.copy(at(m.userData.from))});if(b.ply%SLIDE===SLIDE-2)fx('creak',.8);
 if(b.beast!==a.beast||b.maul){const x=at(a.beast),y=at(a.prey),B=M.beast,j=B.userData.jaw,o=gonners.length&&objs.get(gonners[0].id),seen=o&&!o.dark;B.rotation.y=head(x,y);M.eat=1;if(calm.matches||!set.anim){if(o)o.g.visible=false;await tween(140,t=>B.position.lerpVectors(x,y,t));if(o)fx('gulp')}
  else{if(o){fx('roar');await tween(260,t=>{B.scale.set(1-.12*t,1+.2*t,1-.12*t);j.scale.y=1+2.4*t});if(seen)fidget(o,'gasp');await tween(230,t=>{B.position.lerpVectors(x,y,t);B.position.y=.7*Math.sin(t*3.14);B.scale.setScalar(1+.2*t)},'in');o.g.visible=false;pow('CHOMP!',y);fx('gulp');shake=.13;puffs(y,7,1.5);
     for(let i=0;i<3;i++)await tween(150,t=>{const s=Math.sin(t*3.14);B.scale.set(1.2+.12*s,1.2-.2*s,1.2+.12*s);j.scale.y=1+1.4*s},'lin');if(!hit('burp'))fx('gulp');await tween(200,t=>B.scale.setScalar(1.2-.2*t))}
   else{fx('step');await tween(420,t=>{B.position.lerpVectors(x,y,t);B.position.y=.12*Math.abs(Math.sin(t*6.28));B.rotation.z=.12*Math.sin(t*6.28)});B.rotation.z=0}}
  M.eat=0;if(E!==epoch)return}
 const go=b.walls.map((q,i)=>q!==a.walls[i]?i:-1).filter(i=>i>=0),stuck=b.ply%SLIDE?[]:a.plan.filter(p=>b.walls.includes(p[0])&&a.walls.includes(p[0])&&(b.b[p[1]]||p[1]===b.beast));
 if(stuck.length){fx('thud');pow('BLOCKED!',at(stuck[0][0]))}
 if(go.length){fx('creak');shake=calm.matches?0:.05;await tween(520,t=>go.forEach(i=>{M.walls[i].position.lerpVectors(at(a.walls[i]),at(b.walls[i]),t);M.walls[i].position.y=.05*Math.abs(Math.sin(t*25))*(1-t)}));fx('thud');if(!calm.matches)go.forEach(i=>puffs(at(b.walls[i]),3,.8));if(E!==epoch)return}
 if(!doorOpen(a)&&doorOpen(b)){M.gate=1;const p=at(exits(b)[0]);pow('DOOR\u2019S OPEN!',new T.Vector3(p.x+1.2,0,p.z));fx('creak');fx('cowbell');if(!calm.matches)for(const q of exits(b))burst(at(q),[0x59ff9a,0xffffff],10,1.8,3);await wait(500);if(E!==epoch)return}
 dress()}
function mazeTip(){const n=Math.ceil((DOOR-S.ply)/2),x=me(),e=S.prey>=0?S.b[S.prey]:null;if(e&&(S.opt||e.t!=='k')&&mazeSoon()&&(x<0||e.s===x))return`The beast is about to eat the ${nameOf(e).toLowerCase()}!`+(x<0?'':' Move it, or let it go.');
 if(S.ply<2)return S.opt?'Get your runner to the EXIT! And watch out, these walls MOVE. Arrows say where, numbers say when.':'Get your king to the EXIT! And watch out, these walls MOVE. Arrows say where, numbers say when.';
 const w=!S.plan.length||slideIn()>2?'':slideIn()>1?' The walls slide in 2 turns.':' Walls with arrows slide after this turn, unless something\u2019s in the way!';return(n>0?`${n} ${n>1?'turns':'turn'} till the door opens.`:S.opt?'The door\u2019s OPEN! Leg it! First runner there wins.':'The door\u2019s OPEN! Leg it! First king there escapes.')+(w||(n>0?' Keep off the claw mark, the beast\u2019s going there next!':S.opt?'':' You can\u2019t go in if an enemy is aiming at it.'))}
function mazeTap(q){if(S.md!=='maze')return false;if(q===S.beast)say('The beast','Nobody can take it. It steps onto the claw mark next, and eats whoever is there. '+'It is after the '+sidesName(S.hunt)+' right now.');else if(S.walls.includes(q))say('Junk wall','Nobody can go through it, but knights can jump over. '+(S.plan.some(p=>p[0]===q)?`This one slides the way its arrow points in ${slideIn()} ${slideIn()>1?'turns':'turn'}.`:'Walls slide every four turns, and this one is staying put for now.'));else if(exits(S).includes(q))say('The way out',S.opt?(doorOpen(S)?'Only a runner can use it. Get yours here to win.':'Locked for now. Only a runner can use it.'):doorOpen(S)?'Only a king can use it. Get yours here to win.':'Locked for now. Only a king can use it.');else return false;snd('tap');return true}
async function sneeze(o,q){const n=near(q);if(calm.matches){hit('sneeze')||snd('bump');return}await tween(520,t=>{o.inn.rotation.x=-.45*t;o.inn.scale.set(1+.12*t,1+.16*t,1+.12*t)});pow('ACHOO!',o.g.position);hit('sneeze')||snd('scare');shake=.12;for(const k of n)burst(at(k).setY(.1),[0x8dff5a,0xc9ff9a],3,.9,2,1);puffs(o.g.position,8,2.6);await tween(120,t=>{o.inn.rotation.x=-.45+1.05*t;o.inn.scale.set(1.12-.12*t,1.16-.16*t,1.12-.12*t)},'in');await tween(320,t=>o.inn.rotation.x=.6*(1-t))}
const HOW={...YHOW,quit:v=>sidesName(1-v.win)+' gave up.',mate:v=>`${foe&&!v.win?WORLDS[W].names[1].k:'The '+WORLDS[W].names[1-v.win].k.toLowerCase()} is trapped.`,escape:v=>(foe&&v.win?WORLDS[W].names[1].k:'The '+WORLDS[W].names[v.win].k.toLowerCase())+' got out of the maze.',pit:v=>S.md==='tick'?kingName(1-v.win)+' had nowhere to run from the bomb.':S.md==='giant'?kingName(1-v.win)+' had nowhere to hide from the giant.':S.md==='maze'?`The ${WORLDS[W].names[1-v.win].k.toLowerCase()} had nowhere to hide from the beast.`:S.md==='spikes'?`The ${WORLDS[W].names[1-v.win].k.toLowerCase()} had nowhere to stand but the spikes.`:`The ${WORLDS[W].names[1-v.win].k.toLowerCase()} ran out of floor.`,vip:()=>'The marked piece has been found and flattened.',cleared:()=>'The whole mob is gone.',cornered:v=>sidesName(1-v.win)+' had no way to move.',crown:()=>'A pawn made it to the far side.',held:()=>'The king survived all three turns.',empty:v=>sidesName(v.win)+' got rid of everybody.',stuckwin:v=>sidesName(v.win)+' can\u2019t move, which wins it today.',
 stuck:()=>sidesName(S.turn)+' can\u2019t move.',quiet:()=>'Nobody has taken anything for ages.',nopawns:()=>'There are no pawns left to win it.',bare:()=>'There is nobody left to finish it.',again:()=>'The same position came up three times.'};
const FOGD='Normal moves, but enemies hide in the dark';function drawModes(){$('model').innerHTML=MODES.filter(m=>isOut(m.id)&&(pickG.mode!=='net'||m.id!=='mate3'&&!YEAR.includes(m.id))).sort((a,b)=>!!YEAR.includes(b.id)-!!YEAR.includes(a.id)).map(m=>`<button data-md="${m.id}" aria-pressed="${pickG.md===m.id}"><b>${m.id==='normal'?'Fog chess':m.n}</b><span>${window.quirkyPlan&&m.mon?'<i class="mon">Month '+m.mon+'</i> ':''}${m.id==='normal'?FOGD:m.d}</span></button>`).join('')}
const lookName=()=>LOOKS[set.look]?LOOKS[set.look].n:'Matches the gang';
function drawLooks(){$('lookl').innerHTML=[['auto',{n:'Match the gang',d:'Each gang on its own patch'}],...Object.entries(LOOKS)].map(([id,l])=>`<button data-look="${id}" aria-pressed="${(LOOKS[set.look]?set.look:'auto')===id}"><b>${l.n}</b></button>`).join('')}
const openLook=from=>{audio();lookBack=from;drawLooks();show('look');$('lookdone').textContent=from==='pause'?'Back to the pause menu':'Use this board'};
$('lookb').onclick=()=>openLook('setup');$('lookp').onclick=()=>openLook('pause');$('lookdone').onclick=()=>{if(lookBack==='setup')drawSetup();show(lookBack)};
$('lookl').onclick=e=>{const b=e.target.closest('button');if(!b)return;set.look=b.dataset.look;store.put();delete G.look;drawLooks();$('lookl').querySelector('[aria-pressed=true]').focus({preventScroll:true});land(W);shade();music();snd('tap');edgeT=clock+.6};
$('modeb').onclick=()=>{audio();drawModes();show('modes');const b=$('model').querySelector('[aria-pressed=true]');b&&b.scrollIntoView({block:'center'})};
$('model').onclick=e=>{const b=e.target.closest('button');if(!b)return;{const was=pickG.md==='normal';pickG.md=b.dataset.md;if(pickG.md==='normal')pickG.fog=true;else if(was)pickG.fog=false}delete pickG.n;delete pickG.legs;if(pickG.md==='mate3')pickG.side=0;drawSetup();show('setup');preview()};$('modeback').onclick=()=>show('setup');
$('snz').onclick=()=>{const m=snzMove();if(m&&!busy&&!over)commit(m)};
const snzMove=()=>S.md==='plague'&&sel>=0&&S.turn===me()?legal(S).find(m=>m.sn&&m.f===sel):null;
async function commit(m){if(G.les)return lesMove(m);if(peek)setPeek(false);const E=epoch;whole();if(!set.tipHold&&S.ply>3&&!G.les){set.tipHold=1;cheerFor('Take a closer look','Hold a finger on a piece, or pinch to zoom in')}hist.push(S);PM.set(S,m);if(G.mode==='net')netSend(m);sel=-1;opts=[];buttons();await play(m);if(E!==epoch)return;next()}

/* ---------- Extras on the screen: board shapes, army tricks, missions, crates, head starts ---------- */
const SHAPEN={alley:{n:'The Alley',d:'Long, thin and nowhere to hide'},doughnut:{n:'The Doughnut',d:'Big hole in the middle. Mind the gap'},hourglass:{n:'The Hourglass',d:'Everyone squeezes through the middle'},islands:{n:'Two Islands',d:'Two bridges and a lot of water'},stamp:{n:'The Postage Stamp',d:'Tiny. Over before the kettle boils'},floors:{n:'Two Floors',d:'Upstairs, downstairs and two lifts'}};
const SHAPETIP={alley:'It\u2019s a long way down the alley. Pawns can take two steps on their first go.',doughnut:'Nobody can cross the hole except knights. They just jump it.',hourglass:'It\u2019s tight in the middle. Only knights can hop over the gaps.',islands:'Use the bridges, or send a knight over the water.',stamp:'No room to swing a cat. Look out from the very first move!',floors:'Stop on a lift and you come out on the other floor. If an enemy is standing there, you flatten them.'};
const TRK={
 nitro:{n:'Nitro',d:'One piece gets two goes in a row.',ask:'Who gets the nitro?',how:'Tap one of yours, then where it ends up. No bumping into people.',pow:'NITRO!'},
 shove:{n:'Big Shove',d:'Barge an enemy one square back.',ask:'Who\u2019s doing the shoving?',how:'Tap one of yours, then the enemy next to it. There has to be room behind them.',pow:'OI! BUDGE!'},
 swap:{n:'Lane Swap',d:'Two of your pieces trade places.',ask:'Who\u2019s swapping?',how:'Tap one, then the other. Pawns and kings stay put.',pow:'AFTER YOU!'},
 armour:{n:'Scrap Armour',d:'One piece can\u2019t be taken for two turns.',ask:'Who wants a saucepan hat?',how:'Nobody can take that piece for two turns. It all falls off if it moves.',pow:'CLONK!'},
 squires:{n:'Forward, Squires!',d:'Up to three pawns take a step.',ask:'Who\u2019s marching?',how:'Tap up to three pawns, then press March!',pow:'FORWARD!'},
 walk:{n:'Walk Through Walls',d:'A queen, rook or bishop floats through everyone.',ask:'Who\u2019s going through?',how:'Tap a queen, rook or bishop, then an empty square on the other side.',pow:'\u2019SCUSE ME!'},
 grow:{n:'Grow Back',d:'A lost pawn sprouts again.',ask:'Where shall we plant it?',how:'Tap an empty square in your pawns\u2019 starting row.',pow:'POP!'}};
const PERK={block:{n:'Roadblock',d:'Shut one empty square for their next go. You still get your move.',ask:'Where does the roadblock go?',how:'Tap an empty square. You still get your move.'},spy:{n:'Spy drone',d:'Light up a patch of the dark. You still get your move.',ask:'Where shall we look?',how:'Tap a square to light up everything around it. You still get your move.'},
 custard:{n:'Custard drone',d:'Splat an enemy. They miss a go wiping it off.',ask:'Who gets the custard?',how:'Anyone but a king or queen, as long as you\u2019re not already attacking them.'},
 drop:{n:'Parachute',d:'A lost knight or bishop drops back in.',ask:'Where do they land?',how:'Tap an empty square in your back row.'},
 air:{n:'Air strike',d:'Custard bombs on three squares in a row, after their next go.',ask:'Where\u2019s the middle one?',how:'Tap the middle square, then one next to it to point the line. It hits yours too!'}};
const MISN={half:'Get a pawn into their half, and keep it there for a turn.',out:'Get every knight and bishop off its starting square.',five:'Move five different pieces. No slacking!',row:'Get three pawns side by side, out of their starting row.',bcheck:'Check their king with a bishop.',ncheck:'Check their king with a knight.',revenge:'Take the piece that just took one of yours.',ptake:'Take something with a pawn.',giant:'Take a rook or queen with a pawn, knight or bishop.',safe:'Lose nobody for ten turns in a row.',mid:'Keep two pieces on the four middle squares for three turns.',nearly:'Get a pawn one step from the far side.'};
const HARD=['','Easy','Medium','Hard'],SHORT={n:'a knight',r:'a rook',q:'the queen'};
const roomy=g=>['ai','pass','watch'].includes(g.mode)&&!g.story&&!g.daily&&!g.les&&!g.cs&&(!g.md||g.md==='normal'&&!!g.fog);
const exOf=g=>g.ex||set.ex||{};
function furnish(s){if(G.mode==='home')return G.setup&&G.shape?withExtras(s,{shape:G.shape}):s;if(!roomy(G))return s;G.ex={...exOf(G)};return withExtras(s,{shape:G.shape,ex:G.ex,hs:G.hs,dark:foggy(G.w,G.md,G.fog)},[0,1].map(i=>armyId(G.w,i,G.army)))}
/* ---- The set-up screen: one row for the board's shape, one for the extras ---- */
const shapePic=id=>{const Z=SHAPES[id],R=Z?Z.rows:['rnbqkbnr','pppppppp','........','........','........','........','PPPPPPPP','RNBQKBNR'],X=R[0].length,Y=R.length,k=60/Math.max(X,Y);let o='';R.forEach((r,y)=>[...r].forEach((c,x)=>{if(c!=='#')o+=`<rect x="${(x*k).toFixed(1)}" y="${(y*k).toFixed(1)}" width="${k.toFixed(1)}" height="${k.toFixed(1)}" fill="${Z&&Z.lifts&&Z.lifts[y*X+x]!==undefined?'#ff35b5':(x+y)%2?'#7a4bd0':'#e6d8ff'}"/>`}));return`<svg viewBox="0 0 ${(X*k).toFixed(1)} ${(Y*k).toFixed(1)}" aria-hidden="true">${o}</svg>`};
function drawShape(){$('shapel').innerHTML=['',...Object.keys(SHAPES)].map(id=>`<button data-shape="${id}" aria-pressed="${(pickG.shape||'')===id}">${shapePic(id)}<div><b>${id?SHAPEN[id].n:'Ordinary'}</b><span>${id?SHAPEN[id].d:'A proper chess board'}</span></div></button>`).join('')}
function exLine(g){const e=exOf(g),l=[e.ab&&'tricks',e.mi&&'missions',e.cr&&'crates',g.hs&&'head start'].filter(Boolean).join(', ');return l?l[0].toUpperCase()+l.slice(1):'None'}
function drawRows(){const g=pickG,on=roomy(g);$('shaper').hidden=$('exr').hidden=!on;if(!on)return;$('shapen').textContent=g.shape?SHAPEN[g.shape].n:'Ordinary';$('exn').textContent=exLine(g);if(g.shape)$('sizeb').hidden=$('mixb').hidden=true;if(g.shape&&(g.w===0||g.w===3)&&!g.md)$('matchnote').hidden=false;else $('matchnote').hidden=true}
function drawExtras(){const g=pickG,e=exOf(g),T1=i=>TRK[TRICKS[armyId(g.w,i,g.army)]]?.n||'',N=i=>armyName(g.w,i,g.army),you=i=>g.mode==='ai'?i===g.side?'You':'The computer':N(i);
 for(const k of['ab','mi','cr'])$('x'+k).setAttribute('aria-checked',!!e[k]);$('xabt').textContent=`One sneaky trick each. ${N(0)} get ${T1(0)}, ${N(1)} get ${T1(1)}`;
 press($('hsw'),g.hs?g.hs[0]+1:0);[...$('hsw').children].forEach((b,i)=>b.textContent=i?you(i-1):'Nobody');$('hsp').hidden=!g.hs;press($('hsp'),g.hs?'nrq'.indexOf(g.hs[1]):-1);$('hst').textContent=g.hs?(you(g.hs[0])==='You'?'You start':you(g.hs[0])+' start'+(g.mode==='ai'?'s':''))+' without '+SHORT[g.hs[1]]+'.':'One of you much better? They can start a piece short.'}
const setEx=(k,v)=>{pickG.ex={...exOf(pickG),[k]:v};set.ex=pickG.ex;store.put()};
$('shapeb').onclick=()=>{audio();drawShape();show('shape')};$('shapedone').onclick=()=>{drawSetup();show('setup');preview()};
$('shapel').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.shape)pickG.shape=b.dataset.shape;else delete pickG.shape;snd('tap');drawShape();$('shapel').querySelector('[aria-pressed=true]').focus({preventScroll:true});preview()};
$('exb').onclick=()=>{audio();drawExtras();show('extras')};$('exdone').onclick=()=>{drawSetup();show('setup')};
for(const k of['ab','mi','cr'])$('x'+k).onclick=()=>{audio();setEx(k,!exOf(pickG)[k]);drawExtras()};
[...$('hsw').children].forEach((b,i)=>b.onclick=()=>{audio();if(i)pickG.hs=[i-1,pickG.hs?pickG.hs[1]:'q'];else delete pickG.hs;drawExtras()});
[...$('hsp').children].forEach((b,i)=>b.onclick=()=>{audio();pickG.hs=[pickG.hs[0],'nrq'[i]];drawExtras()});
/* ---- The odd-shaped floor ---- */
const gapT={};function gapTex(wet){if(gapT[wet])return gapT[wet];const e=document.createElement('canvas');e.width=e.height=96;const x=e.getContext('2d');x.fillStyle=wet?'#1f8fd6':'#0d0620';x.fillRect(0,0,96,96);if(wet){x.strokeStyle='#bfeaff';x.lineWidth=6;x.lineCap='round';for(const[a,b]of[[12,26],[50,52],[16,78]]){x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+8,b-11,a+16,b);x.quadraticCurveTo(a+24,b+10,a+32,b);x.stroke()}}else{const g=x.createRadialGradient(48,48,6,48,48,64);g.addColorStop(0,'#000');g.addColorStop(1,'#2a1160');x.fillStyle=g;x.fillRect(0,0,96,96)}const t=new T.CanvasTexture(e);t.encoding=T.sRGBEncoding;return gapT[wet]=t}
function liftTex(c,up,l){const e=document.createElement('canvas');e.width=e.height=128;const x=e.getContext('2d');x.fillStyle='#170826';x.fillRect(0,0,128,128);x.fillStyle=c;x.fillRect(10,10,108,108);x.fillStyle='#170826';x.beginPath();const s=up?1:-1;x.moveTo(64,64-44*s);x.lineTo(104,64);x.lineTo(80,64);x.lineTo(80,64+40*s);x.lineTo(48,64+40*s);x.lineTo(48,64);x.lineTo(24,64);x.fill();x.fillStyle='#fff';x.font='700 34px "Permanent Marker",cursive';x.textAlign='center';x.fillText(l,64,up?92:62);const t=new T.CanvasTexture(e);t.encoding=T.sRGBEncoding;return t}
function layShape(){const wet=S.shape==='islands',m=new T.MeshBasicMaterial({map:gapTex(wet)}),k=new Kit,g=new T.Group;let n=0;for(const q of S.holes){tiles[q].visible=false;const p=flat(new T.PlaneGeometry(1,1),m,q,-.005);p.renderOrder=0;g.add(p);
  for(const[a,e]of[[1,0],[-1,0],[0,1],[0,-1]]){const r=(q/BW|0)+a,c=q%BW+e;if(r<0||c<0||r>=BH||c>=BW||S.holes.includes(r*BW+c))continue;const o=at(q);for(let i=0;i<4;i++)k.box(a?.25:.07,.07,a?.07:.25,.01,(i+n)%2?0x170826:wet?0xffe9b0:0xffd23a,o.x+e*.46+(a?(i-1.5)*.25:0),-.015,o.z+a*.46+(a?0:(i-1.5)*.25));n++}}
 if(S.holes.length)g.add(k.mesh());
 if(S.lifts)for(const q of Object.keys(S.lifts).map(Number)){const up=q%BW<5,a=q%BW===0||q%BW===6,f=flat(new T.PlaneGeometry(.9,.9),new T.MeshBasicMaterial({map:liftTex(a?'#ffe03a':'#59ff9a',up,a?'A':'B')}),q,.012);g.add(f)}
 world.add(g)}
const upstairs=()=>tiles.forEach((m,q)=>{if(q%BW>5)m.material.color.lerp(lin(0xff9a3a),.3)});
/* ---- What pieces wear, and where the bombs will land ---- */
let xMarks=[],strikeM=null,midM=null,custM=null;
const potKit=()=>{const k=new Kit;k.cyl(.2,.17,.2,0xb9c6d2,0,0,0).cyl(.215,.215,.03,0x8795a3,0,-.1,0).cyl(.025,.025,.34,0x221033,.32,-.04,0,{rz:1.5708});return k.mesh()},lidKit=()=>{const k=new Kit;k.cyl(.2,.2,.04,0x9fb0bd,0,0,0,{rx:1.5708}).ball(.045,0xffd23a,0,0,.04);return k.mesh()};
const custKit=()=>{const k=new Kit;k.ball(.2,0xffe14a,0,.02,0,{s:[1.2,.6,1.2]}).ball(.09,0xffe14a,.17,-.1,.08,{s:[.8,1.5,.8]}).ball(.08,0xfff0a0,-.15,-.12,.1,{s:[.8,1.7,.8]}).ball(.07,0xffd23a,.02,-.13,.19,{s:[.8,1.6,.8]}).ball(.05,0xff2d5e,.03,.16,0);return k.mesh()};
function dressExtras(){for(const m of xMarks)m.parent&&m.parent.remove(m);xMarks=[];if(!S.xt)return;S.b.forEach(p=>{const o=p&&objs.get(p.id);if(!o)return;const k=S.frz&&p.id===S.frz[0]&&S.ply<=S.frz[1]?'custard':armoured(S,p)?'pots':'';if(o.xk===k||!o.xk&&!k)return;if(o.xg)o.g.remove(o.xg);o.xg=null;o.xk=k;if(!k)return;const g=o.xg=new T.Group;if(k==='custard'){const c=custKit();c.position.y=o.h*.95;g.add(c)}else{const a=potKit();a.position.y=o.h+.02;a.rotation.y=.6;g.add(a);for(const e of[-1,1]){const l=lidKit();l.position.set(e*.27,o.h*.42,.2);l.rotation.y=e*.7;g.add(l)}}o.g.add(g)});
 const add=(g,m,q,y)=>{const o=flat(g,m,q,y);dyn.add(o);xMarks.push(o);return o};
 if(S.air&&!over){strikeM=strikeM||mat(0xffd400);for(const q of S.air.q){add(hitE,mEdge,q,.022);add(hitG,strikeM,q,.026).userData.pulse=1;add(dotG,strikeM,q,.026)}}
 const x=G.mode==='ai'?G.side:-1;if(x>=0&&!over&&S.ms&&S.ms[x].some(m=>m.id==='mid'&&!m.done)){midM=midM||new T.MeshBasicMaterial({color:lin(0xffe03a),transparent:true,opacity:.55,depthWrite:false});for(const q of middle(S))add(frameG,midM,q,.012)}
 S.b.forEach(p=>{const o=p&&objs.get(p.id);if(o&&o.xg)o.xg.visible=!o.dark})}
/* ---- Reaching into the bag: tap the button, then the piece, then the square ---- */
let bag=null,xNews=null; // xNews: what the other side just got up to, until you move
const gossip=(t,ply=S.ply)=>{if(!replaying)xNews={ply,t:(xNews&&xNews.ply===ply?xNews.t+' ':'')+t}};
const myTrick=x=>S.xt&&S.xt.ab&&x>=0?S.xt.ab[x]:'',turnsIn=n=>n===1?'next turn':`in ${n} turns`;
const bagTargets=()=>!bag?[]:bag.free?bag.l:bag.sel<0||bag.k==='squires'?[...new Set(bag.l.map(m=>m.f))]:bag.l.filter(m=>m.f===bag.sel).map(m=>m.t);
function bagMarks(add){if(bag.sel>=0){add(new T.PlaneGeometry(.96,.96),mUnder,bag.sel,.02);if(S.b[bag.sel])glow(bag.sel)}for(const q of bag.picked||[]){add(new T.PlaneGeometry(.96,.96),mUnder,q,.02);glow(q)}for(const q of bagTargets()){if(bag.k==='air'&&bag.sel<0)add(dotG,mSel,q,.03);else{const on=S.b[q]&&(!lit||lit.has(q)||S.b[q].s===eyesOf());add(on?hitE:goE,mEdge,q,.03).userData.pulse=1;const a=add(on?hitG:goG,mCur,q,.034);a.renderOrder=2;a.userData.pulse=1}}}
function openBag(k,pk){if(busy||over||S.turn!==me())return;blocking=false;const free=k==='block'||k==='spy',T1=pk===undefined?TRK[k]:PERK[k];pick(-1);bag={k,pk,free,sel:-1,l:free?freeSpots(S,k):tricks(S,k,pk),picked:k==='squires'?[]:null};
 if(!bag.l.length){bag=null;say(T1.n+(inCheck(S,me())?': not while you\u2019re in check':S.freed===S.ply?': one at a time!':': nowhere to use it right now'),inCheck(S,me())?'Sort your king out first.':S.freed===S.ply?'You\u2019ve already used something this turn.':'Keep it for later.');mark();buttons();return}
 say(T1.ask,T1.how);snd('tap');mark();buttons()}
const shutBag=()=>{bag=null;mark();prompt();buttons()};
async function bagTap(q){const k=bag.k,T1=bag.pk===undefined?TRK[k]:PERK[k];if(bag.free){if(!bag.l.includes(q)){say('Pick a marked square',T1.how);return}const old=S,E=epoch;bag=null;busy=true;clearMarks();await usePerk(k,q);if(E!==epoch)return;hist.push(old);busy=false;mark();buttons();keep();say(k==='spy'?'There they are. Now make your move':'Roadblock down. Now make your move',k==='spy'?'The light goes out after their next go.':'Nobody can cross it on their next go.');return}
 if(k==='squires'){if(!bag.l.some(m=>m.f===q)){say('Pawns with room in front only',T1.how);return}const i=bag.picked.indexOf(q);if(i>=0)bag.picked.splice(i,1);else if(bag.picked.length<3)bag.picked.push(q);else return say('Three\u2019s the limit','Press March!');snd('tap');mark();buttons();return}
 if(bag.sel<0||!bag.l.some(m=>m.f===bag.sel&&m.t===q)){const mine=bag.l.filter(m=>m.f===q);if(!mine.length){say('Pick a marked one',T1.how);return}if(mine.length===1&&mine[0].t===q){const m=mine[0];bag=null;return commit(m)}bag.sel=bag.sel===q?-1:q;snd('tap');if(bag.sel>=0)say(k==='shove'?'And who\u2019s getting shoved?':k==='swap'?'Swap with who?':k==='air'?'Which way does the line go?':'Where to?',T1.how);mark();buttons();return}
 const m=bag.l.find(m=>m.f===bag.sel&&m.t===q);bag=null;commit(m)}
function trickPress(){audio();if(bag){if(bag.picked&&bag.picked.length){const m=squires(S,bag.l.filter(m=>bag.picked.includes(m.f)));if(!m){say('Not that lot','That would leave a king in check. Try different pawns.');return}bag=null;commit(m);return}shutBag();return}openBag(myTrick(me()))}
function bagButtons(x,mine){const t=$('trk'),b=$('misb'),L=$('xline');L.hidden=!S.xt||over||G.mode==='home';t.hidden=!(S.xt&&x>=0&&!over&&(S.xt.ab||bag));b.hidden=!(S.ms&&x>=0&&!over&&!bag);if(!S.xt)return;
 const st=i=>{const k=S.xt.ab[i],n=trickIn(S,i);return S.xab[i]?'used':n?turnsIn(n):'ready'};
 if(!t.hidden){const k=myTrick(x);t.setAttribute('aria-pressed',!!bag);t.textContent=bag?bag.picked&&bag.picked.length?'March!':'Cancel':S.xab[x]?TRK[k].n.replace('!','')+': used':trickIn(S,x)?`${TRK[k].n.replace('!','')} ${turnsIn(trickIn(S,x))}`:TRK[k].n.replace('!','')+'!';t.disabled=!mine||!bag&&!trickReady(S,x)}
 if(!b.hidden){const n=S.ms[x].filter(m=>m.done).length,r=S.ms[x].filter(m=>m.done&&!m.used).length;b.textContent=r?`Missions: ${r===1?'perk':r+' perks'} ready!`:`Missions ${n} of 3`;b.disabled=!mine;b.classList.toggle('hot',!!r)}
 if(!L.hidden){const o=x<0?[0,1]:[1-x],l=[];if(S.xt.ab)for(const i of o)l.push(`${sidesName(i)}: ${TRK[S.xt.ab[i]]?.n.replace('!','')} ${st(i)}`);if(S.ms)for(const i of o){const r=S.ms[i].filter(m=>m.done&&!m.used);if(r.length)l.push(`${l.length?'':sidesName(i)+': '}${r.map(m=>PERK[m.pk].n.toLowerCase()).join(' and ')} ready`)}if(S.xt.cr)l.push(S.drops>1?'no crates left':`${2-S.drops} ${S.drops?'crate':'crates'}`);L.textContent=l.join(' \u00b7 ');L.hidden=!l.length}}
function drawBag(){const x=me(),P=S.mp[x],prog=m=>m.done?'':m.id==='safe'?`${Math.min(10,P.safe)} of 10`:m.id==='five'?`${Math.min(5,P.moved.length)} of 5`:m.id==='mid'?`${P.mid} of 3. Yellow frames`:'';$('bagh').textContent=G.mode==='pass'?`${sidesName(x)}\u2019 missions. No peeking!`:'Your secret missions';
 $('bagp').textContent=canSwap(S,x)?'Finish one, win a perk. Don\u2019t fancy one? You can swap one before your first move.':'Finish one, win a perk.';
 $('bagl').innerHTML=S.ms[x].map((m,i)=>`<li class="${m.done?'got':''}"><div><i>${HARD[m.v]}</i><b>${m.done?'\u2713 ':''}${MISN[m.id]}</b><span>${m.used?'Perk used: '+PERK[m.pk].n:`${prog(m)?prog(m)+(prog(m).endsWith('frames')?' show you where. ':'. '):''}<b>${PERK[m.pk].n}:</b> ${PERK[m.pk].d}`}</span></div>${m.done&&!m.used?`<button data-use="${i}">Use it</button>`:canSwap(S,x)?`<button data-swap="${i}">Swap</button>`:''}</li>`).join('')}
$('trk').onclick=trickPress;$('misb').onclick=()=>{audio();if(busy||over||S.turn!==me())return;pick(-1);drawBag();show('bag')};
const closeBag=()=>{show('');prompt();mark();cv.focus({preventScroll:true})};$('bagdone').onclick=closeBag;
$('bagl').onclick=e=>{const b=e.target.closest('button');if(!b)return;audio();if(b.dataset.swap!==undefined){S=swapMission(S,me(),+b.dataset.swap);snd('tap');drawBag();keep();$('bagh').focus({preventScroll:true});dressExtras();return}const i=+b.dataset.use,m=S.ms[me()][i];closeBag();openBag(m.pk,i)};
/* ---- Acting it out ---- */
function flyer(load){const g=new T.Group,k=new Kit;k.box(.34,.14,.34,.05,0xff35b5,0,0,0).ball(.07,0x19e3ff,0,-.02,.18);for(const a of[-1,1])for(const e of[-1,1])k.box(.05,.04,.34,.01,0x221033,a*.2,.03,e*.2,{ry:a*e*.78});g.add(k.mesh());const r=new Kit;for(const a of[-1,1])for(const e of[-1,1])r.cyl(.15,.15,.015,0xfff4e6,a*.3,.1,e*.3);g.add(r.mesh());if(load){const c=custKit();c.position.y=-.2;c.scale.setScalar(.8);g.add(c);g.userData.load=c}dyn.add(g);return g}
async function flyOver(list,hitOne,load=true){const d=flyer(load),z=(view?-1:1),a=at(list[0]).add(new T.Vector3(-3.4,2.4,-z*1.4)),b=at(list[list.length-1]).add(new T.Vector3(3.4,2.7,z*1.2));fx('whoosh',.7);let from=a;for(const q of list){const to=at(q).setY(1.9);await tween(list[0]===q?430:170,t=>{d.position.lerpVectors(from,to,t);d.rotation.z=-.25*(1-t);d.position.y+=.05*Math.sin(t*20)},'out');from=to;if(load){const c=custKit();dyn.add(c);await tween(190,t=>c.position.copy(at(q)).setY(1.7-1.5*t),'in');dyn.remove(c);fx('splat');burst(at(q),[0xffe14a,0xfff0a0],12,2.2,3)}hitOne&&hitOne(q)}
 tween(420,t=>{d.position.lerpVectors(from,b,t);d.rotation.z=-.3*t},'in').then(()=>dyn.remove(d))}
async function chute(q,box){const o=objs.get(S.b[q].id);if(!o)return;if(calm.matches||!set.anim){fx('thud');return}const c=new T.Group,k=new Kit;k.put(new T.SphereGeometry(.52,16,8,0,6.2832,0,1.5708),0xff35b5,0,1.15,0,{s:[1,.7,1]});for(const a of[-1,1])for(const e of[-1,1])k.cyl(.012,.012,.85,0xfff4e6,a*.2,.85,e*.2,{rz:a*-.32,rx:e*.32});if(box)k.box(.62,.5,.62,.04,0xa56e3c,0,.25,0).box(.66,.08,.66,.02,0x6b4526,0,.25,0).box(.2,.2,.02,.01,0xffe03a,0,.3,.33);c.add(k.mesh());dyn.add(c);const p=at(q);if(box)o.inn.visible=false;fx('fall',.5);
 await tween(950,t=>{const y=4.2*(1-t);c.position.set(p.x+.25*Math.sin(t*7)*(1-t),y,p.z);c.rotation.z=.12*Math.sin(t*7)*(1-t);if(!box){o.g.position.copy(c.position);o.inn.rotation.z=c.rotation.z}},'out');o.g.position.copy(p);o.inn.rotation.z=0;fx('thud');puffs(p,6,1.3);dyn.remove(c);
 if(box){o.inn.visible=!o.dark;burst(p,[0xa56e3c,0x6b4526,0xffe03a],12,2.4,3.6);pow('SPECIAL DELIVERY!',p);o.inn.scale.setScalar(.1);await tween(300,t=>o.inn.scale.setScalar(.1+.9*t),'back')}else await squash(o,.3)}
async function usePerk(k,q){const x=S.turn,mine=x===me();S=withPerk(S,k,q);if(k==='block'){const m=blkMesh[x]=barrier(q);if(!mine){news=sidesName(x)+' dropped a roadblock.';say(news,'Nobody can cross it on this go.');gossip(news+' Nobody can cross it on this go.',S.ply+1)}await tween(330,t=>m.position.y=3.5*(1-t),'in');snd('stomp');shake=calm.matches?0:.1;puffs(at(q),7,1.5);sync();return}
 if(!mine){news=sidesName(x)+' sent up a spy drone.';say(news,'They can see a bit more than usual.');gossip(news+' They can see a bit more than usual.',S.ply+1);fx('whoosh',.6);await wait(600);return}
 if(!calm.matches&&set.anim)await flyOver([q],null,false);fx('beam');shade();mark()}
/* A trick or a perk that takes the turn */
async function playTrick(m){const S0=S,x=S.turn,k=m.x,T1=m.pk>=0?PERK[k]:TRK[k],b=remember(turned(S,m)),mine=x===me(),dim=lit&&x!==eyesOf(),who=sidesName(x),o=S.b[m.f]&&objs.get(S.b[m.f].id),slow=set.anim&&!calm.matches;clearMarks();buttons();news=`${who} used ${T1.n}.`;say(mine?T1.n+'!':news,dim?'You can\u2019t see where.':'');
 const B=m.to!==undefined?S.b[m.t]:null,to=at(m.l);
 if(dim){fx(k==='custard'||k==='air'?'splat':'whoosh');const hurt=B||k==='custard'&&S.b[m.t];if(hurt&&slow){const v=objs.get(hurt.id);if(k==='shove'){pow(T1.pow,at(m.t));await tween(300,t=>v.g.position.lerpVectors(at(m.t),at(m.to),t),'out')}else await flyOver([m.t])}else await wait(slow?500:150)}
 else if(!slow){fx('pop');if(!calm.matches)await wait(200)}
 else if(k==='nitro'){hit('engine')||fx('rocket');pow(T1.pow,at(m.f));burst(at(m.f),[0xff7a1a,0xffe03a,0xff2d1e],14,2.4,2);let trail9=0;const P=[at(m.f),at(m.via[0]),at(m.via[1]),at(m.via[2]),at(m.l)];for(let i=0;i<4;i++){const a=P[i],c=P[i+1],d=a.distanceTo(c);if(d<.05)continue;if(i===1||i===3){o.g.position.copy(c);burst(c,[0x59ff9a,0x6a35c9],8,1.6,2.6);continue}o.g.rotation.y=head(a,c);await tween(130+d*55,t=>{o.g.position.lerpVectors(a,c,t);o.inn.rotation.x=-.16;if(t>trail9%1+.12||t<.05){burst(o.g.position,[0xff7a1a,0xffe03a],2,.5,1)}},'lin')}o.inn.rotation.x=0;hit('skid',.6);puffs(to,7,1.5);await squash(o,.3)}
 else if(k==='shove'){const v=objs.get(B.id),a=at(m.f),c=at(m.t),e=at(m.to),d=c.clone().sub(a);await turn(o,head(a,c),120);isOrc(S.b[m.f])&&hit('grunt');await tween(160,t=>o.g.position.copy(a).addScaledVector(d,-.18*t),'out');await tween(110,t=>o.g.position.copy(a).addScaledVector(d,-.18+.62*t),'in');pow(T1.pow,c);fx('bonk');shake=.12;puffs(c,5,1.3);await Promise.all([tween(420,t=>{v.g.position.lerpVectors(c,e,t);v.inn.rotation.x=-.35*Math.sin(t*3.14)},'out'),tween(300,t=>o.g.position.copy(a).addScaledVector(d,.44*(1-t)),'io')]);hit('skid',.5);puffs(e,4,1)}
 else if(k==='swap'){const v=objs.get(S.b[m.t].id),a=at(m.f),c=at(m.t),n=new T.Vector3(c.z-a.z,0,a.x-c.x).normalize().multiplyScalar(.55);hit('horn',.35,.5)||fx('boing');pow(T1.pow,a.clone().lerp(c,.5));o.g.rotation.y=head(a,c);v.g.rotation.y=head(c,a);await tween(620,t=>{const s=Math.sin(t*3.1416);o.g.position.lerpVectors(a,c,t).addScaledVector(n,s);v.g.position.lerpVectors(c,a,t).addScaledVector(n,-s);o.g.position.y=v.g.position.y=.25*s});puffs(a,4,1);puffs(c,4,1);fx('thud',.6)}
 else if(k==='armour'){const p=potKit();dyn.add(p);await tween(330,t=>{p.position.copy(at(m.t)).setY(3.4-(3.4-o.h)*t);p.rotation.y=t*8},'in');dyn.remove(p);fx('anvil');pow(T1.pow,at(m.t));shake=.07;S=b;dressExtras();await squash(o,.25)}
 else if(k==='squires'){fx('crown',.5);pow(T1.pow,at(m.f));await Promise.all(m.mv.map(async([f,t],i)=>{const v=objs.get(S.b[f].id);await wait(1+i*110);await travel(v,at(t),false)}))}
 else if(k==='walk'){fx('ghost');pow(T1.pow,at(m.f));const a=at(m.f),d=a.distanceTo(to),near1=S.b.map((p,q)=>p&&q!==m.f?[objs.get(p.id),at(q)]:null).filter(Boolean);o.g.rotation.y=head(a,to);await tween(420+d*120,t=>{o.g.position.lerpVectors(a,to,t).setY(.5*Math.sin(t*3.1416));o.inn.scale.set(.78,1.18+.06*Math.sin(t*22),.78);o.inn.visible=(t*26|0)%3>0;for(const[v,c]of near1){const s=Math.hypot(c.x-o.g.position.x,c.z-o.g.position.z);v.inn.rotation.z=s<.6?.14*Math.sin(t*60):0}});o.inn.visible=true;o.inn.scale.set(1,1,1);for(const[v]of near1)v.inn.rotation.z=0;puffs(to,5,1)}
 else if(k==='custard'){pow('SPLAT!',at(m.t));await flyOver([m.t],()=>{const v=objs.get(S.b[m.t].id);S=b;dressExtras();squash(v,.4)})}
 else if(k==='air'){fx('beam');S=b;dressExtras();for(const q of m.sq)puffs(at(q),2,.5);await wait(350)}
 S=b;seenL.push(print(b));mLastSq=k==='air'||k==='grow'||k==='drop'||k==='custard'||k==='armour'?[m.t]:m.to!==undefined?[m.t,m.to]:[m.f,m.l];if(dim)mLastSq=[];sync();
 if(m.add&&!dim){const n=objs.get(S.b[m.t].id);if(k==='drop')await chute(m.t,false);else if(slow){fx('gulp');const p=at(m.t),v=new Kit;v.cyl(.03,.05,.5,0x2f9e3f,0,.25,0).ball(.08,0x59c94a,.1,.3,0,{s:[1.4,.4,1]}).ball(.08,0x59c94a,-.1,.18,0,{s:[1.4,.4,1]});const g=v.mesh();g.position.copy(p);dyn.add(g);n.inn.visible=false;await tween(380,t=>g.scale.set(1,.05+.95*t,1),'back');dyn.remove(g);n.inn.visible=true;pow(T1.pow,p);burst(p,[0x6b4526,0x59c94a],10,1.6,2.8);fx('burst',.5);await tween(260,t=>n.inn.scale.setScalar(.1+.9*t),'back')}}
 if(k==='air'){say(mine?'Bombs away, after their next go':'Custard bombs on the way!','Everyone on the yellow circles gets flattened after the next go. Kings are safe.')}
 if(!mine||G.mode==='pass')gossip(news+(k==='air'?' Anyone on the yellow circles gets flattened after this go!':dim?' You can\u2019t see where.':''));await bombsLand(S0,b)}
// Custard from the sky: who was under it
async function bombsLand(a,b){if(!a.air||b.air===a.air)return;const sq=a.air.q,gone2=a.b.filter(p=>p&&!b.b.some(n=>n&&n.id===p.id));if(calm.matches||!set.anim){fx('splat');return}pow('INCOMING!',at(sq[1]));await flyOver(sq,()=>{shake=.1})}
/* What a real turn brought besides the move: a finished mission, or a crate */
async function bagNews(E){const ev=S.ev||[];for(const e of ev){if(e.k==='mission'){if(replaying)continue;const m=S.ms[e.s][e.i],mine=solo()?e.s===G.side:true,P=PERK[m.pk];if(watching())continue;if(!(mine&&solo()))gossip(`${sidesName(e.s)} finished a mission and won ${/^a/i.test(P.n)?'an':'a'} ${P.n.toLowerCase()}.`);cheerFor(mine&&solo()?'Mission done!':`${sidesName(e.s)} finished a mission`,mine&&solo()?`You\u2019ve won: ${P.n}`:`They\u2019ve won: ${P.n}`)}
  else if(e.k==='crate'){const o=objs.get(S.b[e.q].id);if(lit&&e.s!==eyesOf()&&!lit.has(e.q)){news+=(news?' ':'')+sidesName(e.s)+' got a supply crate.';say('You heard a thump','Somebody just got a supply crate.');gossip('You heard a thump. Somebody just got a supply crate.');fx('thud');await wait(500);continue}const n=nameOf(S.b[e.q]).toLowerCase();say(`A crate for ${sidesName(e.s)}!`,`${solo()&&e.s===G.side?'You\u2019re':'They\u2019re'} well behind, so a ${n} is back in the game.`);gossip(`A supply crate! ${sidesName(e.s)} get a ${n} back.`);if(!replaying)news+=(news?' ':'')+`${sidesName(e.s)} got a ${n} back in a supply crate.`;await chute(e.q,true);if(E!==epoch)return;await wait(set.anim?500:150)}}}

/* ---------- Starting, saving, turning the board ---------- */
const bigOf=g=>!!sizes(g.md||'').includes(1)&&(g.md==='normal'&&!g.small||!!g.big);
function start(g,s){if(g.mode!=='net')hangUp();peek=false;clearTimeout(peekT);G={...g};closeStage();if(G.foe==='hens')loadHens();recruit(G.foe,G.w,G.army);ticketing=false;if(G.md==='mate3'&&G.n===undefined)G.n=Math.random()*MATES.length|0;S=s||G.cs&&caseState(G.cs)||G.les&&lesState(G.les)||without(dealt(G.daily,()=>fresh(G.w,G.md,G.n,bigOf(G),G.mode==='home'&&!G.setup?2:canMix(G.md||'')&&G.mix?1:0,optOf(G)?1:0)),G.gone);if(G.thin&&!s)S.b=S.b.map((p,q)=>p&&'pk'.includes(p.t)&&!G.thin.includes(q)?p:null);if(!s)S=furnish(S);bag=xNews=null;resize(S);setup(G.w);seatCrowd();if(foe==='hens')loadHens();if(!S.mem)S=remember(S);hist=[];seenL=[...(G.seen||[])];news='';sel=-1;opts=[];mLastSq=[];lastPlay=null;replaying=false;over=blocking=false;cursor=-1;curM.visible=false;cs.x=cs.z=cs.k=cs.t=0;camRun++;uvRun++;uv.k=1;uv.x=uv.z=0;$('wide').hidden=true;if(!s)Promise.resolve().then(()=>{if(S&&!S.ply)lineUp()});setView(solo()||G.les===200?G.side:G.mode==='pass'&&(set.spin||secret())?S.turn:0);sync();$('where').textContent=G.cs?CASES[G.cs-1].t:G.les?lesName():G.daily?dailyOf(G.daily).n:G.story?LV().t:S.md?gameName(G).split(': ').pop().replace(/^./,c=>c.toUpperCase()):S.shape?SHAPEN[S.shape].n:WORLDS[W].tab;$('where').hidden=false;drawAsk();fit();next()}
/* ---------- How strong the computer plays ----------
   set.skill is how well this player plays, 1 to 10. It starts from what they say and moves a little after each game, never during one. */
const STEPS=['Sleepy hen','Garden gnome','Sunday driver','Tea break champion','Bus driver','Allotment king','Shed genius','Chess club captain','Retired spy','Somebody\u2019s gran'],SAID=[1,3,6];
const oneTo10=x=>Math.round(Math.max(1,Math.min(STEPS.length,x))*10)/10,skillNow=()=>set.skill||2.5,stepOf=x=>Math.round(oneTo10(x)),stepName=x=>STEPS[stepOf(x)-1];
const POSTCARD=x=>x<3?2:x<6?5:17; // the story's puzzle, easier or harder
function pitch(g){if(g.mode!=='ai'||g.daily||g.les)return g;const x=skillNow(),str=g.story?oneTo10(x+(g.story===1?-.5:g.story===5?.5:0)):g.hand?g.str:x,o={...g,str,level:str<3?1:str<5?2:str<7.5?3:str<9.5?4:5,silly:0};if(g.story&&g.md==='mate3')o.n=POSTCARD(x);return o}
function learn(won){if(G.mode!=='ai'||!G.str||set.skill===undefined||['mate3','mob'].includes(G.md))return;const me1=G.side,x=set.skill,k=(set.games||0)<5?1.6:1,worth=c=>S.b.reduce((a,p)=>a+(p&&p.s===c?{p:1,n:3,b:3,r:5,q:9}[p.t]||0:0),0);let d=0;
 if(won===me1){set.lost=0;set.wins=(set.wins||0)+1;if(G.str>=x-1.1){d=.35+(S.ply<50||worth(me1)-worth(1-me1)>8?.35:0)+(set.wins>1?.2:0);if(G.undone||G.hinted>2)d*=.4}}
 else if(won>=0){set.wins=0;set.lost=(set.lost||0)+1;if(set.lost>1&&G.str<=x+1.1)d=-.6}else set.lost=0;
 if(G.md&&!['normal','pawn'].includes(G.md))d*=.5;set.games=(set.games||0)+1;set.skill=oneTo10(x+d*k);store.put()}
function drawSkill(){press($('skills'),set.said??-1);$('skilln').textContent=set.skill===undefined?'The computer will play to match.':`The computer is on ${stepOf(set.skill)} of ${STEPS.length}, ${stepName(set.skill)}. It adjusts a little after each game.`}
function saySkill(i){set.said=i;set.skill=SAID[i];set.asked=1;set.games=set.wins=set.lost=0;store.put();drawSkill()}
function drawStr(){const x=stepOf(pickG.hand?pickG.str:skillNow()),r=$('strr');r.max=STEPS.length;r.value=x;r.style.setProperty('--at',(x-1)/(STEPS.length-1)*100+'%');$('strn').textContent=`${x} of ${STEPS.length}: ${STEPS[x-1]}`;r.setAttribute('aria-valuetext',$('strn').textContent);$('strm').hidden=!pickG.hand;$('strw').hidden=!!pickG.hand}
$('strr').oninput=()=>{pickG.hand=1;pickG.str=+$('strr').value;drawStr()};$('strm').onclick=()=>{pickG.hand=0;delete pickG.str;drawStr();$('strr').focus({preventScroll:true})};
[...$('skills').children].forEach((b,i)=>b.onclick=()=>{saySkill(i);pickG.hand=0;delete pickG.str;if(!$('s-setup').hidden)drawStr()});
/* ---------- Got an idea? ---------- */
const IDEAS={to:""};
function drawIdea(){$('ideab').hidden=!IDEAS.to;$('ideacopy').hidden=true}
$('ideab').onclick=()=>{audio();$('ideasay').textContent='';drawIdea();show('idea')};$('ideaback').onclick=()=>{$('ideat').blur();show('set')};$('ideat').oninput=()=>{$('ideasay').textContent='';drawIdea()};
$('ideago').onclick=()=>{if(!$('ideat').value.trim()){$('ideasay').textContent='Write your idea in the box first.';$('ideat').focus();return}audio();const a=document.createElement('a');a.href=`mailto:${IDEAS.to}?subject=${encodeURIComponent('Quirky Chess: I have an idea')}&body=${encodeURIComponent($('ideat').value.trim())}`;a.click();$('ideasay').textContent=`Your email should open with the idea in it. If it doesn\u2019t, copy the idea and send it to ${IDEAS.to}`;$('ideacopy').textContent='Copy my idea';$('ideacopy').hidden=false};
$('ideacopy').onclick=async()=>{try{await navigator.clipboard.writeText($('ideat').value.trim())}catch(e){$('ideat').focus();$('ideat').select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}if(!ok){$('ideasay').textContent='Your idea is selected. Press and hold it to copy.';return}}$('ideacopy').textContent='\u2713 Copied'};
function play1(g,s){const how=s?'':slideId(g);if(how&&how!=='normal'&&SLIDES[how]&&!(set.how=set.how||{})[how]&&g.mode!=='net'){set.how[how]=1;store.put();return openSlides(how,()=>play1(g,s),'Let\u2019s play!','Skip')}{const x=s?'':exFirst(g);if(x)return openSlides(x,()=>play1(g,s),'Let’s play!','Skip')}turnabout++;audio();show('');if(!s)g=pitch(g);start(g,s);cv.focus({preventScroll:true})}
/* A move is saved the moment it starts, so leaving or reloading while it is still being acted out cannot undo it */
let pend=null;function keep(after){pend=after||null;if(G.mode==='ai'||G.mode==='pass'){saved=over?null:{g:G,s:pend||S};store.put()}window.claude?.hot?.snapshot?.(()=>stage?{v:screen,n:lvl}:over||!real()?{v:G.story?'map':'home'}:{w:W,s:pend||S,g:G})}
const setView=v=>{view=v;va=v?Math.PI:0};
async function swing(v){pick(-1);objs.forEach(o=>o.bd.visible=false);const a=va,b=v?Math.PI:0;view=v;S.b.forEach(p=>{if(p){const o=objs.get(p.id);turn(o,rest(p.s),600)}});if(!calm.matches)await tween(620,t=>va=a+(b-a)*t);va=b}
async function handover(){const n=sidesName(S.turn);$('handh').textContent=news?`Pass the phone to ${n}`:`${n} go first`;$('handp').textContent=news||'Only look when it\u2019s your turn. The board stays hidden in between.';$('handgo').textContent='Ready. Show the board';show('hand');setView(S.turn);sync();mark();await new Promise(r=>$('handgo').onclick=()=>{audio();r()});news='';show('');cv.focus({preventScroll:true})}

/* ---------- Menus ---------- */
const DOCKED=['home','ask','setup','friend','pal','code','move','over','look','match','done','army','daily','shape','extras','bag'];let lookBack='setup';let back='home',pickG={mode:'ai',w:3,side:0,level:2,fog:false,md:'normal',big:false,mix:false};const classic=g=>g.md==='normal'&&!g.fog,gameName=g=>g.md==='normal'&&g.fog?'Fog chess':modeOf(g.md).n;
function show(id){screen=id;if((id==='over'||id==='done')&&cs.k)push({x:0,z:0},0,500);if(id)$('wide').hidden=true;$('radio').hidden=true;$('radiob').setAttribute('aria-expanded',false);$('radiob').hidden=!!id&&id!=='hand'&&id!=='pause'&&id!=='set'&&id!=='how'&&id!=='slides';music();if(SL&&id!=='slides'){SL.stop?.();SL=null}drawAsk();for(const p of document.querySelectorAll('.panel'))p.hidden=p.id!=='s-'+id;document.body.dataset.screen=id;tabs();if(id==='set'){drawSkill();drawIdea()}for(const e of[cv,document.querySelector('header'),document.querySelector('footer')])e.inert=!!id;if(id){const h=document.querySelector(`#s-${id} [tabindex="-1"]`);h&&h.focus({preventScroll:true});$('s-'+id).scrollTop=0}if(!id||DOCKED.includes(id))fit()}
const dailies=()=>Object.keys(book().won).length;const newbie=()=>!saved&&!set.played&&!wonIn()&&!dailies()&&!Object.keys(set.ach).length&&!Object.keys(set.story.tries).length&&!lesDone();
const gameLine=g=>g.daily?`Today’s challenge: ${dailyOf(g.daily).n}`:g.story?`Level ${g.story}: ${LEVELS[g.story-1].t}`:`${g.md?gameName(g):WORLDS[g.w].tab}, ${g.mode==='pass'?'with a friend':'against the computer'}`;
/* When this phone first opened the game, and first opened it after each mode came out. Only noted for now; nothing uses it yet */
function noteDates(){const n=Date.now();let d=0;if(!set.first){set.first=n;d=1}set.met=set.met||{};for(const m of MODES)if(m.mon&&isOut(m.id)&&!set.met[m.id]){set.met[m.id]=n;d=1}if(d)store.put()}
function drawHome(){noteDates();const w=wonIn(),all=w>=LEVELS.length,first=newbie(),day=book().won[today()],n=run(),L=LEVELS[w],put=(b,a,c)=>{b.innerHTML='<b></b><span></span>';b.firstChild.textContent=a;b.lastChild.textContent=c};
 const big=saved?'saved':!all?'story':!day?'day':'ai',go=$('goon');put(go,first?'Start the story':big==='day'?'Today’s challenge':big==='ai'?'Play the computer':'Carry on',saved?gameLine(saved.g):big==='story'?(w?gameLine({story:w+1}):'Chapter 1: The Bunker'):big==='day'?dailyOf(today()).n:'Classic or quirky');
 go.onclick=()=>{audio();if(big==='saved'){const v=saved;play1(v.g,v.s)}else if(big==='story')w?openLevel(w+1):openMap();else if(big==='day')openDaily();else setupFor('ai')};
 put($('gostory'),'Story',all?'Chapter 1 won':saved&&!saved.g.story?(w?'Level '+(w+1)+': '+L.t:'Chapter 1: The Bunker'):'Map and bunker');
 put($('godaily'),'Today’s challenge',day?'✓ Done. '+(n>1?daysRow(n):'New one tomorrow'):n>1?daysRow(n):'New');put($('goai'),'Play the computer','Classic or quirky');put($('gopass'),'Play a friend',SERVER?'Online or on one phone':'Two people, one phone');
 $('gostory').hidden=first;$('godaily').hidden=first||big==='day';$('goai').hidden=big==='ai';const cd=Object.keys(set.cases||{}).length;put($('gocase2'),'Detective cases',cd?cd+' of '+CASES.length+' solved':'Who took the queen?');$('gocase2').hidden=first;$('tiles').className=first?'one':big==='day'||big==='ai'?'':'odd';tabs()}
const TABS={home:'gohome',shop:'goshop',ach:'goach',les:'goles'};
function tabs(){for(const k in TABS){const b=$(TABS[k]);if(k===screen)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}document.body.classList.toggle('tabbed',!!TABS[screen]&&!(screen==='shop'&&shopBack))}
function home(){fromShop=false;shopBack='';drawHome();show('home');start({mode:'home',w:3,side:0,level:2,fog:false});anyMoves()}
const press=(box,i)=>[...box.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
function drawSetup(){if(!isOut(pickG.md)||pickG.mode==='net'&&YEAR.includes(pickG.md))pickG.md='';const g=pickG,md=g.md||'',cl=classic(g);{const o=g.mode!=='net'&&OPTS[md];$('optb').hidden=!o;if(o){$('optn').textContent=o[0];$('optt').textContent=o[1];$('optb').setAttribute('aria-checked',!!g.opt)}}press($('kinds'),cl?0:1);$('modeb').hidden=cl;$('sizeb').hidden=md==='normal'||sizes(md).length<2;press($('sizes'),g.big?1:0);$('mixb').hidden=cl||!canMix(md);$('lookn').textContent=lookName();press($('mixs'),g.mix?1:0);$('seth').textContent={ai:'Play the computer',pass:SERVER?'Share this phone':'Play a friend',net:SERVER?'Play '+palName(pal(palId)):'',watch:'Watch a battle'}[g.mode];$('gowatch').hidden=g.mode==='pass'||g.mode==='net';$('setsay').hidden=true;$('begin').textContent=g.mode==='net'?'Start the game':'Start the battle';$('gowatch').textContent=g.mode==='watch'?'Play':'Watch';$('gowatch').setAttribute('aria-label',g.mode==='watch'?'Play the computer yourself':'Watch the computer play itself');$('setp').hidden=g.mode!=='pass';press($('worlds'),md&&g.army?-1:ORDER.indexOf(g.w));$('armyn').textContent=armyName(g.w,0,g.army)+' v '+armyName(g.w,1,g.army);$('moden').textContent=gameName(g);$('moded').textContent=md==='normal'?FOGD:modeOf(md).d;$('moded').hidden=!md;$('modei').hidden=!md;drawMatch();
 $('sideb').hidden=g.mode!=='ai'&&g.mode!=='net'||md==='mate3';$('levelb').hidden=g.mode!=='ai';[...$('sides').children].forEach((b,i)=>b.textContent=armyName(g.w,i,g.army)+(md==='mob'?i?' (the mob)':' (the king)':md==='cops'?i?' (the cops)':' (the robbers)':i?'':' (go first)'));press($('sides'),g.side);drawStr();
 const always=g.w===2&&!md,never=NOFOG.includes(md);$('fogb').hidden=never||md==='normal';$('fogb').setAttribute('aria-checked',always||g.fog);$('fogb').disabled=always;$('fogt').textContent=always?'Always on in this world':'You only see enemies next to your pieces';drawRows()}
function preview(){const w=pickG.w,md=pickG.md||'';if((G.shape||'')===(roomy(pickG)&&pickG.shape||'')&&W===w&&G.mode==='home'&&(G.md||'')===md&&bigOf(G)===bigOf(pickG)&&''+(G.army||'')===''+(pickG.army||'')&&G.setup&&!!G.mix===!!pickG.mix&&G.setup)return;start({mode:'home',setup:true,w,md,shape:roomy(pickG)?pickG.shape:undefined,army:pickG.army,big:pickG.big,mix:pickG.mix,opt:pickG.opt,side:0,level:2,fog:false})}
function setupFor(mode,g){pickG={...pickG,...g,mode};drawSetup();show('setup');preview()}
$('worlds').innerHTML=ORDER.map(i=>`<button><b>${WORLDS[i].tab}</b><span>${['Wormholes','Roadblocks','Lanterns in the dark','Wormholes'][i]}</span></button>`).join('');
[...$('worlds').children].forEach((b,i)=>b.onclick=()=>{audio();pickG.w=ORDER[i];delete pickG.army;drawSetup();preview()});
[...$('mixs').children].forEach((b,i)=>b.onclick=()=>{pickG.mix=!!i;drawSetup();preview()});
[...$('sizes').children].forEach((b,i)=>b.onclick=()=>{pickG.big=!!i;drawSetup();preview()});
[...$('sides').children].forEach((b,i)=>b.onclick=()=>{pickG.side=i;drawSetup()});
[...$('kinds').children].forEach((b,i)=>b.onclick=()=>{audio();if(classic(pickG)===!i)return;delete pickG.n;Object.assign(pickG,i?{md:'',fog:false}:{md:'normal',fog:false,mix:false});drawSetup();preview()});$('fogb').onclick=()=>{pickG.fog=!pickG.fog;drawSetup()};$('optb').onclick=()=>{audio();pickG.opt=!pickG.opt;drawSetup();G.setup=false;preview()};
$('gohome').onclick=()=>{audio();if(G.mode!=='home'||G.setup||stage)home();else{drawHome();show('home')}};$('goai').onclick=()=>{audio();setupFor('ai')};$('gopass').onclick=()=>{audio();setupFor('pass')};$('gowatch').onclick=()=>{audio();setupFor(pickG.mode==='watch'?'ai':'watch')};
$('begin').onclick=()=>pickG.mode==='net'?(audio(),newRoom()):play1({...pickG});$('setback').onclick=()=>pickG.mode==='net'?openPal(palId):SERVER&&pickG.mode==='pass'?openFriends():home();
$('menu').onclick=()=>{audio();$('restart').textContent='Start again';$('gomap').hidden=!G.story;$('restart').hidden=G.mode==='net';$('giveup').hidden=G.mode!=='net'||over;show('pause')};$('resume').onclick=()=>{show('');cv.focus({preventScroll:true})};
$('restart').onclick=()=>{if($('restart').dataset.sure!=='1'){$('restart').dataset.sure='1';$('restart').textContent='Lose this game and start again?';setTimeout(()=>{$('restart').dataset.sure='';$('restart').textContent='Start again'},8000)}else{$('restart').dataset.sure='';play1({...G,undone:0})}};$('gomap').onclick=()=>openMap();
$('quit').onclick=home;$('again').onclick=()=>G.mode==='net'?netAgain():G.swap?play1({...G,...G.swap,swap:null,side:1-G.side}):play1({...G,n:G.next,legs:null});$('change').onclick=()=>setupFor(G.mode,G);$('tomenu').onclick=home;$('stop').onclick=()=>{const b=fromShop;home();if(b){drawShop();show('shop')}};press($('anims'),2-set.anim);[...$('anims').children].forEach((b,i)=>b.onclick=()=>{set.anim=2-i;apply1();store.put();if(calm.matches&&cine&&cine.fight)rush=true});
for(const b of document.querySelectorAll('[data-open]'))b.onclick=()=>{audio();back=screen;show(b.dataset.open)};
for(const b of document.querySelectorAll('[data-back]'))b.onclick=()=>show(back);
addEventListener('keydown',e=>{if(e.key!=='Escape'||!S)return;if(!screen)$('menu').click();else if(screen==='pause')$('resume').click();else if(screen==='set'||screen==='how')show(back);else if(screen==='setup')$('setback').click();else if(screen==='friend')home();else if(['pal','code','mine','move'].includes(screen))openFriends();else if(screen==='modes')show('setup');else if(screen==='shop')$('shopback').click();else if(screen==='army')$('armydone').click();else if(screen==='match')$('matchdone').click();else if(screen==='shape')$('shapedone').click();else if(screen==='extras')$('exdone').click();else if(screen==='bag')closeBag();else if(screen==='ach')$('achback').click();else if(screen==='ask')$('askskip').click();else if(screen==='idea')$('ideaback').click();else if(screen==='piece')closePiece();else if(screen==='daily')home();else if(screen==='share')$('shback').click();else if(screen==='map')home();else if(screen==='level'||screen==='den')openMap();else if(screen==='scene')$('scskip').click()});
$('markb').onclick=e=>{if(solo()&&!$('markb').disabled)peek?setPeek(false):setPeek(true,3500)};
{const b=$('markb'),on=()=>{if(G.mode==='pass'&&!b.disabled)setPeek(true)},off=()=>{if(G.mode==='pass'&&peek)setPeek(false)}; // two people, one phone: it only shows while held
 b.addEventListener('pointerdown',e=>{try{b.setPointerCapture(e.pointerId)}catch(x){}on()});for(const n of['pointerup','pointercancel','lostpointercapture','blur','keyup'])b.addEventListener(n,off);b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat)on()});b.addEventListener('contextmenu',e=>e.preventDefault())}
$('undo').onclick=()=>{if(busy||over||!hist.length)return;const s=hist.pop();G.undone=1;seenL.length=Math.max(0,seenL.length-(S.ply-s.ply));epoch++;S=s;over=false;blocking=false;bag=xNews=null;objs.forEach(o=>{o.win=o.sad=0;o.do=null});cloudy=null;mLastSq=[];lastPlay=null;ticketing=false;if(G.mode==='pass'&&set.spin)setView(S.turn);pick(-1);sync();status();mark();buttons();keep()};
$('blk').onclick=()=>{audio();bag=null;blocking=!blocking;pick(-1);if(blocking)say('Where does the roadblock go?','Tap an empty square. It stays shut until your next turn.');else prompt();buttons()};
for(const[k,id]of[['sound','snd'],['music','mus'],['symbols','sym'],['spin','spin'],['edge','edge'],['voice','voi']]){$(id).onclick=()=>{set[k]=!set[k];apply1();audio();loudspeaker();store.put()}}
/* Sound check: three notes at full volume, then says in words what the phone reports */
$('sndtest').onclick=async()=>{const say=t=>$('sndsay').textContent=t;say('Playing three notes...');try{AC=AC||new(window.AudioContext||window.webkitAudioContext);const go=AC.resume();if(navigator.audioSession)try{navigator.audioSession.type='playback'}catch(e){}
 if(isIOS&&!hush)hush=Object.assign(new Audio(silence()),{loop:true});if(hush&&hush.paused)hush.play().catch(()=>{});await Promise.race([go,new Promise(y=>setTimeout(y,1500))]);
 if(AC.state!=='running'){blocked=9;const a=new Audio(TUNES.menu),e=await a.play().then(()=>'',e=>e.name||'blocked');if(!e)setTimeout(()=>a.pause(),4000);say(e?'This phone is blocking sound here. Try opening the game in Safari. (Code: '+AC.state+', '+e+')':'Playing music a second way. Did you hear it? (Code: '+AC.state+')');return}
 [523,659,784].forEach((f,i)=>{const o=AC.createOscillator(),n=AC.createGain(),t=AC.currentTime+i*.3;o.type='triangle';o.frequency.value=f;n.gain.setValueAtTime(.7,t);n.gain.exponentialRampToValueAtTime(.001,t+.28);o.connect(n).connect(AC.destination);o.start(t);o.stop(t+.3)});
 const f=await fetch(TUNES.menu).then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(d=>new Promise((y,n)=>AC.decodeAudioData(d,y,n))).then(()=>'').catch(e=>String(e&&e.name||e||'unknown'));
 say(f?'The notes played, but the music file would not load. (Code: '+f+')':'The game is playing sound. If you heard nothing, turn the volume up with the side buttons and check for Bluetooth headphones or speakers.')}catch(e){say('Sound could not start. (Code: '+(e&&e.name||'unknown')+')')}loudspeaker()};
function apply1(){document.body.classList.toggle('moving',!!set.anim);sound=set.sound;symbols=set.symbols;$('snd').setAttribute('aria-checked',set.sound);$('mus').setAttribute('aria-checked',set.music);music();drawRadio();$('sym').setAttribute('aria-checked',set.symbols);$('spin').setAttribute('aria-checked',set.spin);$('edge').setAttribute('aria-checked',set.edge);$('voi').setAttribute('aria-checked',set.voice);press($('anims'),2-set.anim);drawSkill()}

/* ---------- Close-ups: the odd zoomed-in battle, and tea after a draw ---------- */
let cine=null,rush=false,since=0,dockT=0,dockB=0;const hold=ms=>new Promise(r=>setTimeout(r,ms)),cineM=new T.Matrix4,cineQ=new T.Quaternion,cineP=new T.Vector3;
const flatCam=()=>new T.Vector3(Math.sin(va),0,Math.cos(va));
function cineCam(){const u=cine.u,el=cine.el,D=Math.max(cine.min||4.4,cine.half/(.268*cam.aspect));cineP.copy(cine.f).addScaledVector(cine.dir,D*Math.cos(el));cineP.y+=D*Math.sin(el);cineM.lookAt(cineP,cine.f,UP);cineQ.setFromRotationMatrix(cineM);
 cam.position.lerp(cineP,u);cam.quaternion.slerp(cineQ,u);cam.position.x+=rnd(-shake,shake)*u*.7;cam.position.y+=rnd(-shake,shake)*u*.7;cam.zoom=1+((1+cs.k*.7)*uv.k-1)*(1-u);cam.setViewOffset(innerWidth,innerHeight,0,off*(1-u)+(dockB-dockT)/2*u,innerWidth,innerHeight)}
const only=(...keep)=>{objs.forEach(o=>o.g.visible=!keep.length||keep.includes(o));blkMesh.forEach(m=>m&&(m.visible=!keep.length));if(floorFx.maze)floorFx.maze.g.visible=!keep.length;if(floorFx.year)floorFx.year.g.visible=!keep.length};
// Queens, the winning blow, and now and then a surprise
function bigMoment(m){if(set.anim!==2||G.mode==='home'||m.c<0||m.t!==m.l)return false;since++;const vd=verdict(apply(S,m)),big=S.b[m.c].t==='q'&&S.md!=='lose'||vd&&vd.win>=0||since>5&&Math.random()<.25;if(big)since=0;return big}
const lean1=(o,x)=>{o.inn.rotation.x=x},swingArm=(o,x)=>{if(o.arm)o.arm.rotation.x=x};
const MOVES={
 async strike(x,y,d){const a=x.g.position.clone(),b=y.g.position.clone();await tween(230,t=>{x.g.position.copy(a).addScaledVector(d,-.24*t);swingArm(x,-1.3*t);lean1(x,-.22*t)});await tween(110,t=>{x.g.position.copy(a).addScaledVector(d,-.24+.42*t);swingArm(x,-1.3+2.3*t);lean1(x,-.22+.5*t)},'in');
  fx('punch');shake=.07;burst(b,[0xffffff,0xffe03a],6,2,2.5);await tween(150,t=>{y.g.position.copy(b).addScaledVector(d,.26*t);y.g.position.y=.18*Math.sin(t*3.14);lean1(y,-.4*t)},'out');await tween(260,t=>{x.g.position.copy(a).addScaledVector(d,.18*(1-t));swingArm(x,1-t);lean1(x,.28*(1-t));y.g.position.copy(b).addScaledVector(d,.26*(1-t));lean1(y,-.4*(1-t))})},
 async dodge(x,y,d){const a=x.g.position.clone(),b=y.g.position.clone();await tween(200,t=>{x.g.position.copy(a).addScaledVector(d,-.22*t);swingArm(x,-1.3*t);lean1(x,-.2*t)});fx('whoosh');fx('boing',.6);await tween(420,t=>{const k=Math.min(1,t*1.6);x.g.position.copy(a).addScaledVector(d,-.22+.72*Math.sin(k*1.57));swingArm(x,-1.3+2.4*k);lean1(x,-.2+.75*k);y.g.position.y=1.15*Math.sin(t*3.14);y.inn.rotation.y=t*6.283},'lin');y.inn.rotation.y=0;y.g.position.copy(b);
  await Promise.all([squash(y,.3,220),tween(320,t=>{x.g.position.copy(a).addScaledVector(d,.5*(1-t));swingArm(x,1.1*(1-t));lean1(x,.55*(1-t))})])},
 async clash(x,y,d){const a=x.g.position.clone(),b=y.g.position.clone(),go=k=>{x.g.position.copy(a).addScaledVector(d,k);y.g.position.copy(b).addScaledVector(d,-k)};await tween(260,t=>{go(-.24*t);for(const o of[x,y]){swingArm(o,-1.4*t);lean1(o,-.25*t)}});for(let i=0;i<2;i++){await tween(110,t=>{go((i?0:-.24)+(i?.13:.37)*t);for(const o of[x,y]){swingArm(o,-1.4+1.8*t);lean1(o,-.25+.5*t)}},'in');const c=a.clone().lerp(b,.5);c.y=.45;if(kindOf(x)==='car'&&kindOf(y)==='car')hit('crush-1',.3,.7)||snd('clang');else fx(i?'bonk':'punch');shake=.1;burst(c,[0xffe03a,0xffffff,0xff9a2a],9,2.6,2.6,2);await tween(170,t=>{go(.13*(1-t));for(const o of[x,y]){swingArm(o,.4-1.8*t);lean1(o,.25-.5*t)}},'out')}
  await tween(220,t=>{for(const o of[x,y]){swingArm(o,-1.4*(1-t));lean1(o,-.25*(1-t))}})},
 async taunt(x,y){for(let i=0;i<2;i++){fx('boing',.7);await tween(210,t=>{x.g.position.y=.3*Math.sin(t*3.14);x.inn.rotation.z=(i?-.22:.22)*Math.sin(t*3.14);swingArm(x,-1.5*Math.sin(t*3.14))},'lin');x.g.position.y=0}await tween(260,t=>y.inn.rotation.z=.16*Math.sin(t*18.8)*(1-t),'lin')}};
async function duel(o,v,d){const f=o.g.position.clone().lerp(v.g.position,.5),dir=new T.Vector3(d.z,0,-d.x),c=dir.dot(flatCam());if(c<-.01||c<=.01&&Math.random()<.5)dir.negate();dir.addScaledVector(d,-.18).normalize();f.y=.5;clearMarks();
 const who=x=>{const p=S.b.find(p=>p&&objs.get(p.id)===x);return p?nameOf(p):''};say(who(o)+' v '+who(v).toLowerCase(),'Tap to skip the fight');cine={f,dir,half:1.3,el:.3,u:0,fight:1};document.body.dataset.fight=1;
 const A=o.g.position.clone(),A2=A.clone().addScaledVector(d,-.2);await tween(420,t=>{cine.u=t;o.g.position.lerpVectors(A,A2,t)});only(o,v);const back=d.clone().negate();
 const bag=['dodge','strike','clash','taunt'].sort(()=>Math.random()-.5).slice(0,3);if(bag[2]==='taunt')bag.reverse();
 for(const k of bag){const flip=k==='strike'||k==='dodge'&&Math.random()<.5;await MOVES[k](flip?v:o,flip?o:v,flip?back:d)}
 await tween(130,t=>o.g.position.lerpVectors(A2,A,t))}
async function cineOut(ms=420){if(!cine)return;await wait(180);only();await tween(ms,t=>{if(cine)cine.u=1-t});cineOff();sync()}
function cineOff(){rush=false;delete document.body.dataset.fight;if(cine){cine=null;only();fit()}}
async function tea(){const E=epoch,ks=[0,1].map(s=>objs.get(S.b.find(p=>p&&p.t==='k'&&p.s===s).id)),dir=flatCam(),r=new T.Vector3(dir.z,0,-dir.x);clearMarks();since=0;
 cine={f:new T.Vector3(0,.42,0),dir,half:1.45,el:.3,u:0};objs.forEach(o=>{if(!ks.includes(o)&&o.g.visible)puffs(o.g.position,2,.6)});only(...ks);
 const from=ks.map(o=>o.g.position.clone()),to=[-1,1].map(e=>r.clone().multiplyScalar(e*(view?-1:1)*.82));ks.forEach((o,i)=>{turn(o,head(to[i],to[1-i].clone().multiplyScalar(.5).addScaledVector(dir,.9)),500)});
 const k=new Kit;k.cyl(.34,.36,.07,0xa56e3c,0,.34,0).cyl(.07,.1,.34,0x8a5a30,0,.17,0).ball(.12,0xff62c8,0,.48,-.08).cyl(.05,.05,.04,0xffc92e,0,.6,-.08).cyl(.025,.035,.16,0xff62c8,.14,.52,-.08,{rz:-.9}).ring(.06,.02,0xff62c8,-.13,.49,-.08);const table=k.mesh();table.rotation.y=va;dyn.add(table);
 const cups=[-1,1].map((e,i)=>{const c=new Kit;c.cyl(.065,.045,.09,0xffffff,0,0,0).cyl(.055,.055,.01,0x9a5a24,0,.045,0).ring(.03,.011,0xffffff,e*.075,0,0);const m=c.mesh(true,0);m.userData.home=r.clone().multiplyScalar(e*(view?-1:1)*.2).addScaledVector(dir,.12).setY(.42);m.position.copy(m.userData.home);dyn.add(m);return m});
 await tween(700,t=>{cine.u=t;table.scale.setScalar(Math.max(.01,t));cups.forEach(c=>c.scale.setScalar(Math.max(.01,t)));ks.forEach((o,i)=>o.g.position.lerpVectors(from[i],to[i],t))});if(E!==epoch)return;
 if(calm.matches)return;const live=()=>E===epoch;
 const shrug=async o=>{o.shrug=1;await tween(260,t=>{o.inn.scale.set(1+.05*t,1+.07*t,1+.05*t);o.inn.rotation.z=.14*t},'back');await wait(480);await tween(260,t=>{o.inn.scale.set(1.05-.05*t,1.07-.07*t,1.05-.05*t);o.inn.rotation.z=.14*(1-t)});o.shrug=0};
 const sip=async i=>{const c=cups[i],o=ks[i],a=c.userData.home,b=o.g.position.clone().addScaledVector(dir,.3);b.addScaledVector(r,-Math.sign(o.g.position.dot(r))*.2);b.y=o.t&&o.h*.5;await tween(520,t=>{c.position.lerpVectors(a,b,t);c.position.y+=.12*Math.sin(t*3.14)});snd('tap');await tween(520,t=>{lean1(o,-.16*Math.sin(t*3.14));c.rotation.z=.3*Math.sin(t*3.14)});await tween(420,t=>c.position.lerpVectors(b,a,t))};
 await shrug(ks[0]);if(!live())return;await shrug(ks[1]);if(!live())return;await Promise.all(ks.map(shrug));
 for(let n=0;live()&&n<200;n++){const p=table.position.clone().addScaledVector(dir,-.08);p.y=.62;puffs(p,1,.05);if(n%4===3)await Promise.all(ks.map(shrug));else if(n%4===2)await Promise.all([sip(0),sip(1)]);else await sip(n%2);await wait(500)}}

/* ---------- The pretend shop: prices are Mark's, nothing is really sold ---------- */
const SHOP=[{id:'cars',w:3,s:0,n:'Cars',d:'Yours from the start',free:1},{id:'orcs',w:3,s:1,n:'Orcs',d:'Yours from the start',free:1},{id:'road',w:0,s:0,n:'Road gang',d:'Bubble cars and a royal limo'},{id:'scrap',w:1,s:0,n:'Scrap orcs',d:'Goblins, a troll and a boar'},{id:'knights',w:1,s:1,n:'Knights',d:'Squires, a wizard and an old king'},{id:'ghosts',w:2,s:0,n:'Ghosts',d:'A bone horse and a grumpy grave'},{id:'pumpkins',w:2,s:1,n:'Pumpkins',d:'A scarecrow and a haunted crypt'}];
let pics=null,fromShop=false;
function snapArmies(){pics={};const sc=new T.Scene,c=new T.PerspectiveCamera(30,innerWidth/innerHeight,.1,60),l=new T.DirectionalLight(0xffffff,.85),el=R.domElement,W0=W,n0=U.neon.value;l.position.set(-3,6,6);sc.add(new T.HemisphereLight(0xffffff,0x9a8ab0,.7),l);
 const rw=Math.min(el.width,el.height*1.6),rh=rw*.5,D=1.72/(.268*rw/el.height);c.position.set(0,D*.3+.56,D*.95);c.lookAt(0,.56,0);
 for(const a of SHOP){W=a.w;U.neon.value=lin(WORLDS[W].neon);sc.background=lin(WORLDS[W].tiles[1]);const g=new T.Group;['n','k','q'].forEach((t,i)=>{const key=W+t+a.s,M=cache[key]||(cache[key]=build[W](t,a.s)),b=new T.Group;b.add(M.body.clone());if(M.arm)b.add(M.arm.clone());b.position.x=(i-1)*.98;b.rotation.y=-(i-1)*.25-.1;g.add(b)});sc.add(g);R.render(sc,c);
  const e=document.createElement('canvas');e.width=400;e.height=200;e.getContext('2d').drawImage(el,(el.width-rw)/2,(el.height-rh)/2,rw,rh,0,0,400,200);pics[a.id]=e.toDataURL('image/jpeg',.85);sc.remove(g)}
 W=W0;U.neon.value=n0}
const owns=id=>set.owned.includes(id);
function drawShop(note=''){if(!pics)snapArmies();const buy=(id,p,cls='')=>owns(id)?id==='all'?`<p class="own">\u2713 Yours</p>`:`<button data-play="${id}" class="main">Play as ${SHOP.find(a=>a.id===id).n}</button>`:`<button data-buy="${id}" class="${cls}" aria-label="Pretend to buy ${id==='all'?'the full game':SHOP.find(a=>a.id===id).n} for ${p}">${p}</button>`;
 $('shopfull').innerHTML=buy('all','\u00a32.50','main');$('armies').innerHTML=SHOP.map(a=>`<li><img src="${pics[a.id]}" alt=""><div><h3>${a.n}</h3><p>${a.d}</p></div><div class="row">${a.free?'<p class="own">\u2713 Yours</p>':buy(a.id,'\u00a31')}<button data-see="${a.w}" aria-label="Watch ${a.n} fight">Watch</button></div></li>`).join('');$('shopnote').textContent=note;$('shopclear').hidden=!set.owned.length}
$('s-shop').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;audio();if(b.dataset.play)playAs(b.dataset.play);else if(b.dataset.buy){set.owned=[...set.owned,b.dataset.buy];store.put();snd('win');drawShop(b.dataset.buy==='all'?'Pretend bought. No money was taken.':'Pretend bought. '+SHOP.find(a=>a.id===b.dataset.buy).n+' are yours, on any board. No money was taken.');const y=$('shopnote');y.focus({preventScroll:true})}else if(b.dataset.see){fromShop=true;play1({mode:'watch',w:+b.dataset.see,side:0,level:2,fog:false})}else if(b.id==='shopclear'){set.owned=[];store.put();drawShop('The shop is back to how it started.')}});
$('goshop').onclick=()=>{audio();drawShop();show('shop')};$('shopback').onclick=()=>{if(shopBack==='army'){shopBack='';openArmy()}else $('gohome').click()};

/* ---------- Achievements ---------- */
const ACH=[['sleuth','Bean Detective','Solve every case in Trevor\u2019s case book'],['star','Star Pupil','Finish all twelve of Trevor\u2019s lessons'],['bunker','Above Ground','Finish the bunker chapter of the story'],['win','Off the Starting Line','Beat the computer for the first time'],['hard','Giant Toppler','Beat the computer at 5 or more out of 10'],['gap','Mind the Gap','Take a piece through a wormhole'],['block','Road Closed','Win a game where you used a roadblock'],['fog','Who Turned Out the Lights?','Win a game in fog'],['pawn','Small But Mighty','Trap the king with a pawn'],['crown','Promotion Day','Get a pawn to the far side'],['tea','Tea Break','Finish a game in a draw'],['pass','Good Sports','Finish a game of pass and play'],['tour','World Tour','Win in all four worlds'],['med','Just What the Doctor Ordered','Cure a sick piece in Plague'],['three','Three Is Plenty','Solve a Win in three puzzle'],['crowd','Crowd Control','Beat the mob with the king\u2019s side'],['maze','Fresh Air','Get out of the maze'],['y-tick','Bomb Disposal','Win a game of Tick Tock'],['y-cops','Clean Getaway','Win a go at Cops and Robbers'],['y-shelf','Sea Legs','Win on the Shifty Floor'],['y-park','Traffic Warden','Win a game of No Parking'],['y-turn','Double Agent','Win a game of Turncoat'],['y-giant','Friends in High Places','Win with the giant on the board'],['lose','Champion Loser','Win on Opposite Day by losing everything']];
let toasts=[],toasting=false;const real=()=>G.mode==='pass'||solo();
function award(id){if(!real()||set.ach[id])return;set.ach[id]=1;store.put();toasts.push(ACH.find(a=>a[0]===id)[1]);if(!toasting)popToast()}
async function popToast(){toasting=true;while(toasts.length){{const q=toasts.shift();$('toastk').textContent=Array.isArray(q)?q[0]:'Achievement';$('toastt').textContent=Array.isArray(q)?q[1]:q}$('toast').hidden=false;snd('win');await hold(3200);$('toast').hidden=true;await hold(250)}toasting=false}
function endAwards(mate,won,how){if(!real())return;if(G.mode==='pass')award('pass');if(!mate){award('tea');return}if(G.mode==='net'&&won!==G.side)return;
 set.played=1;store.put();if(G.mode==='ai'){if(won!==G.side)return;award('win');if(G.level>2)award('hard')}
 if(fog())award('fog');if(W===1&&S.left[won]<2)award('block');if(lastT==='p'&&how==='mate')award('pawn');if(S.md==='mate3'&&!won)award('three');if(S.md==='mob'&&!won)award('crowd');if(S.md==='lose')award('lose');if(how==='escape'||how==='ranout')award('maze');if(YEAR.includes(S.md)&&(G.mode!=='pass'))award('y-'+S.md);set.won[W]=1;store.put();if([0,1,2,3].every(w=>set.won[w]))award('tour')}
$('goach').onclick=()=>{audio();const n=ACH.filter(a=>set.ach[a[0]]).length;$('achn').textContent=`${n} of ${ACH.length} earned`;$('achl').innerHTML=ACH.map(([id,a,b])=>`<li class="${set.ach[id]?'got':''}"><b aria-hidden="true">${set.ach[id]?'\u2605':'\u2606'}</b><div><h3>${a}</h3><p>${b}</p></div>${set.ach[id]?`<button data-share="${id}" aria-label="Earned. Share ${a}">Share</button>`:'<i>Not yet</i>'}</li>`).join('');show('ach')};$('achback').onclick=()=>$('gohome').click();

/* ---------- Music: one track at a time, loud-ish in the menus, quiet under play ---------- */
const TUNES={menu:'music/menu.mp3',car:'music/cars.mp3',orc:'music/orcs.mp3',surf:'music/graveyard-surf.mp3',neon:'music/neon-static.mp3',blues:'music/wasteland-blues.mp3'},FADES={surf:2,neon:2,blues:2},MUSIC=.36;
const early=(async()=>{try{const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,d=await(await fetch(TUNES.menu)).arrayBuffer();return await new Promise((y,n)=>new O(2,44100,44100).decodeAudioData(d,y,n))}catch(e){return null}})();
let tune=null,tuneWant='',tuneBad={},turnabout=0;
const inPlay=()=>G.mode!=='home',BOARDTUNE={scrap:'car',camp:'orc',grave:'surf',neon:'neon',desert:'blues'},tuneFor=()=>stage||screen==='home'||!inPlay()&&!['setup','look','army'].includes(screen)?'menu':screen!=='look'&&inPlay()&&TUNES[set.radio]?set.radio:BOARDTUNE[lookId(W)]||'menu';
const tuneVol=()=>MUSIC;
function music(){if(AC&&!AC.onstatechange)AC.onstatechange=()=>music();plainMusic();const on=set.music&&AC&&AC.state==='running'&&!document.hidden,want=on?tuneFor():'';if(tune&&tune.k===want){level();return}
 if(tune){const o=tune;tune=null;o.g.gain.cancelScheduledValues(AC.currentTime);o.g.gain.setTargetAtTime(0,AC.currentTime,.25);setTimeout(()=>{try{o.n.stop();o.n.disconnect();o.g.disconnect()}catch(e){}},1200)}
 if(want===tuneWant)return;tuneWant=want;if(!want||tuneBad[want]>4){if(want)tuneWant=want;return}
 (async()=>{try{let buf=want==='menu'?await early:null;if(!buf){const r=await fetch(TUNES[want]);if(!r.ok)throw 0;const d=await r.arrayBuffer();buf=await new Promise((y,n)=>AC.decodeAudioData(d,y,n))}if(tuneWant!==want||tune)return;const n=AC.createBufferSource(),g=AC.createGain();n.buffer=buf;n.loop=true;const F=FADES[want];if(F){const len=F*buf.sampleRate|0,L=buf.length;for(let c=0;c<buf.numberOfChannels;c++){const x=buf.getChannelData(c);for(let i=0;i<len;i++)x[L-len+i]+=x[i]}n.loopStart=len/buf.sampleRate;n.loopEnd=buf.duration} // the start plays over the fading end, so it never goes quiet
 g.gain.value=0;n.connect(g);g.connect(AC.destination);n.start();tune={k:want,n,g};tuneWant='';hiss(false);drawRadio();level()}catch(e){tuneBad[want]=(tuneBad[want]||0)+1;tuneWant='';hiss(false);drawRadio()}})()}
/* Recorded effects Mark picked; anything not loaded falls back to the built-in blips */
const HITS={burp:.75,'crush-1':.5,'crush-2':.5,'crush-long':.5,spikes:.6,engine:.4,skid:.4,horn:.5,grunt:.55,yawn:.35,stomp:.55,wormhole:.45,sneeze:.6,crack:.9,win:.5,fall:.35,plunge:.38,slip:.4,fling:.36,squeak:.28,anvil:.95,splat:.8,boing:.75,twang:.8,burst:1.6,fuse:.4,rocket:.65,fireworks:1.4,ufo:.5,beam:.36,zap:.42,frog:.8,roar:.65,ghost:.42,punch:1,bonk:.95,hammer:1,thud:.95,whoosh:.75,gulp:.8,step:.5,creak:.42,cowbell:.65,crown:.45},LONG={'crush-long':1.6,win:3.5,engine:1},hits={};let hitsAsked=false;
function loadHits(){if(hitsAsked||!AC||!set.sound)return;hitsAsked=true;for(const k in HITS)fetch(`sfx/${k}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>new Promise((y,n)=>AC.decodeAudioData(d,y,n))).then(b=>hits[k]=b).catch(()=>{})}
let crushes=0;const crush=()=>hit(crushes++%2?'crush-2':'crush-1'); // Mark's two picks take turns
function hit(k,cut=0,vol=1){if(!sound||G.mode==='home'&&!stage||!AC||AC.state!=='running'||!hits[k])return false;const n=AC.createBufferSource(),g=AC.createGain();g.gain.value=HITS[k]*vol;n.buffer=hits[k];n.connect(g);g.connect(out());n.start();if(cut){g.gain.setTargetAtTime(0,AC.currentTime+cut,.09);n.stop(AC.currentTime+cut+.6)}if(vol===1)dip(LONG[k]||.6);return true}
/* Every noise has a name for what is happening. The recording plays if there is one, otherwise the closest sound the game can make itself */
const STAND={fall:'whistle',plunge:'whistle',slip:'slip',fling:'fling',squeak:'squeak',anvil:'clang',splat:'splat',boing:'boing',twang:'boing',burst:'burst',fuse:'fuse',rocket:'launch',fireworks:'burst',ufo:'saucer',beam:'saucer',zap:'zap',frog:'ribbit',roar:'growl',ghost:'moan',punch:'bump',bonk:'bonk',hammer:'bonk',thud:'thud',whoosh:'swish',gulp:'gulp',step:'foot',creak:'creak',cowbell:'bonk',crown:'win'};
const fx=(k,vol=1,cut=0)=>hit(k,cut,vol)||snd(STAND[k],vol);
/* The noise at the moment it lands. Metal only crunches when metal is actually being hit or squashed */
const CRUNCHY=new Set(['bump','stomp','hammer','pancake','anvil','popnut','buck','chomp','drill','timber','joust','barrel','hug','slap','sit','swoop','carpet']),LAND={bump:'punch',spin:'whoosh',juggle:'boing',balloon:'burst',stomp:'thud',launch:'fling',zap:'zap',toss:'fling',hammer:'hammer',gulp:'gulp',anvil:'anvil',banana:'slip',boogie:'bonk',ufo:'beam',trapdoor:'plunge',pie:'splat',rocket:'rocket',pancake:'thud',popnut:'bonk',backfire:'burst',buck:'punch',chomp:'bonk',hat:'crown',drill:'punch',timber:'thud',cannon:'burst',swoop:'thud',donut:'thud',dome:'gulp',carpet:'thud',soup:'gulp',spoon:'twang',joust:'punch',lasso:'twang',crook:'slip',shrink:'zap',barrel:'thud',hug:'burst',slap:'punch',clap:'burst',belly:'boing',sit:'thud'};
function landing(k,p,vp,big){if(k==='scare'){if(isCar(p))hit('horn')||snd('scare');else if(isHen(p))cluck(1.4);else if(foe&&p.s)fx('cowbell');else fx(isOrc(p)?'roar':ofArmy(p,2,0)?'ghost':'roar');return}
 if(k==='anvil'){fx('anvil');if(hits.anvil)snd('clang',.6)}if(isCar(vp)&&CRUNCHY.has(k)){(big?hit('crush-long'):crush())||snd('bump');return}
 if(k==='anvil')return;if(k==='stomp'&&isOrc(p)&&hit('stomp'))return;fx(LAND[k]||'punch')}
const lookOf=p=>p.ls??p.s,isCar=p=>ofArmy(p,0)||ofArmy(p,3,0),isOrc=p=>ofArmy(p,1,0)||ofArmy(p,3,1)&&!foe,isHen=p=>W===3&&lookOf(p)===1&&foe==='hens';let burps=0;
/* ---------- Radio: pick the music during a match. To add a track, put it in TUNES and give it a station here ---------- */
const STATIONS=[{id:'auto',f:87,n:'Game\u2019s choice',d:'Music that suits the board'},{id:'menu',f:91.4,n:'Bunker FM',d:'The main menu tune'},{id:'car',f:97.8,n:'Exhaust FM',d:'Engines and open roads'},{id:'orc',f:103.2,n:'Grunt FM',d:'Drums from the scrapyard'},{id:'surf',f:94.6,n:'Graveyard FM',d:'Playing Graveyard Surf'},{id:'neon',f:101,n:'Neon FM',d:'Playing Neon Static'},{id:'blues',f:105.6,n:'Dust FM',d:'Playing Wasteland Blues'}].sort((a,b)=>a.f-b.f);
let hissing=null;
function hiss(on){if(!on){if(hissing){const h=hissing;hissing=null;const t=Math.max(AC.currentTime,h.t+.4);h.g.gain.setTargetAtTime(0,t,.06);h.n.stop(t+.5);h.o.stop(t+.5)}return}
 if(!AC||AC.state!=='running'||hissing)return;const len=AC.sampleRate,b=AC.createBuffer(1,len,AC.sampleRate),c=b.getChannelData(0);let a=.5;for(let i=0;i<len;i++){if(i%900===0)a=Math.random()<.25?1:rnd(.15,.6);c[i]=(Math.random()*2-1)*a}
 const n=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),o=AC.createOscillator(),w=AC.createGain(),t=AC.currentTime;n.buffer=b;n.loop=true;f.type='bandpass';f.frequency.value=1700;f.Q.value=.6;g.gain.value=.16;w.gain.value=.05;o.frequency.setValueAtTime(rnd(500,900),t);o.frequency.linearRampToValueAtTime(rnd(1300,2100),t+.25);o.frequency.linearRampToValueAtTime(rnd(300,700),t+.6);w.gain.setTargetAtTime(0,t+.5,.05);
 n.connect(f).connect(g).connect(AC.destination);o.connect(w).connect(g);n.start();o.start();const h=hissing={n,o,g,t};setTimeout(()=>{if(hissing===h)hiss(false)},8000)}
const station=()=>STATIONS.find(s=>s.id===set.radio)||STATIONS[0];
function drawRadio(){const s=station(),on=set.music,k=tuneFor();$('rname').textContent=on?s.n:'Radio off';$('rline').textContent=!on?'Turn it on for some music':tuneBad[k]&&!(tune&&tune.k===k)?'No signal. Try another station':tuneWant?'Tuning in...':s.d;$('needle').style.left=(on?(s.f-86)/20*100:0)+'%';$('ronoff').textContent=on?'Turn off':'Turn on';$('rprev').disabled=$('rnext').disabled=!on;$('radio').classList.toggle('off',!on);$('radiob').setAttribute('aria-label',on?'Radio, playing '+s.n:'Radio, off')}
$('stops').innerHTML=STATIONS.map(s=>`<i style="left:${(s.f-86)/20*100}%"></i>`).join('');
const openRadio=v=>{$('radio').hidden=!v;$('radiob').setAttribute('aria-expanded',v);if(v)drawRadio()};
const retune=d=>{const i=STATIONS.indexOf(station());set.radio=STATIONS[(i+d+STATIONS.length)%STATIONS.length].id;tuneBad={};audio();if(!tune||tune.k!==tuneFor())hiss(true);else{hiss(true);hiss(false)}music();drawRadio();store.put()};
$('radiob').onclick=()=>openRadio($('radio').hidden);$('rclose').onclick=()=>{openRadio(false);$('radiob').focus({preventScroll:true})};$('rprev').onclick=()=>retune(-1);$('rnext').onclick=()=>retune(1);
$('ronoff').onclick=()=>{set.music=!set.music;if(set.music){audio();hiss(true)}else hiss(false);apply1();loudspeaker();store.put()};
$('radio').onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();$('rclose').click()}};cv.addEventListener('pointerdown',()=>openRadio(false));
const wakeSound=()=>{if(!set.music&&!set.sound)return;audio();loadHits();blocked=AC&&AC.state==='running'?0:blocked+1;music()};
for(const n of['pointerup','touchend','click','keydown'])addEventListener(n,wakeSound);
document.addEventListener('visibilitychange',()=>{if(!AC)return;loudspeaker();if(document.hidden){AC.suspend();}else AC.resume().then(music).catch(()=>{})});

/* ---------- The stage: scenes, the map and the bunker are drawn here instead of the board ---------- */
let stage=null,sTok=0;const lerp=(a,b,t)=>a+(b-a)*t;
const mixC=(c,f)=>{const r=c>>16&255,g=c>>8&255,b=c&255,l=(r*.3+g*.59+b*.11)*.62+66,m=v=>Math.round(lerp(l,v,f));return m(r)<<16|m(g)<<8|Math.min(255,m(b)+Math.round(14*(1-f)))};
class Tinted extends Kit{constructor(f){super();this.f=f}put(g,c,...r){return super.put(g,mixC(c,this.f),...r)}}
function openStage(kind,o={}){epoch++;shush();busy=true;cine=null;rush=false;tw.length=0;bits.forEach(b=>b.m.parent&&b.m.parent.remove(b.m));bits.length=0;crowd=null;delete document.body.dataset.fight;recruit('',W);document.body.dataset.w=3;
 const s=new T.Scene,h=new T.HemisphereLight(0xffffff,0x8a7a6a,.66),l=new T.DirectionalLight(0xffffff,.66);l.position.set(-4,8,5);l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-6,right:6,top:7,bottom:-7,near:1,far:24});l.shadow.bias=-.002;l.shadow.normalBias=.02;s.add(h,l,l.target);
 stage={kind,s,h,l,dolls:[],tick:[],shot:null,now:null,refs:{}};SC=s;SETS[kind](stage,o);return stage}
const shush=()=>{for(const n of ACTIVE)try{n.stop()}catch(e){}ACTIVE.clear()};
function closeStage(){shush();stage=null;SC=scene;rush=false}
/* at = what to look at, w/h = how much must fit round it, el = how high the camera sits, az = how far round */
function look2(at,w,h,el=.16,az=0,cut=false){stage.shot={at:new T.Vector3(...at),w,h,el,az};if(cut||calm.matches)stage.now=null}
function stageFrame(dt,still){const s=stage;for(const d of s.dolls)d.step(dt,still);for(const f of s.tick)f(dt,still);if(!still)U.tm.value=Math.floor(clock*7)%50*.37;
 const w=innerWidth,H=innerHeight,p=document.querySelector('.panel:not([hidden])'),bot=p?p.offsetHeight:0,hv=Math.max(120,H-bot),g=s.shot,D=Math.max(g.w/(.268*w/H),g.h/(.268*hv/H)),t={x:g.at.x,y:g.at.y,z:g.at.z,D,el:g.el,az:g.az};
 if(!s.now)s.now=t;else for(const k in t)s.now[k]+=(t[k]-s.now[k])*Math.min(1,dt*3.2);const n=s.now;shake*=.88;
 cam.position.set(n.x+Math.sin(n.az)*Math.cos(n.el)*n.D+rnd(-shake,shake),n.y+Math.sin(n.el)*n.D+rnd(-shake,shake),n.z+Math.cos(n.az)*Math.cos(n.el)*n.D);cam.up.set(0,1,0);cam.lookAt(n.x,n.y,n.z);cam.zoom=1;cam.setViewOffset(w,H,0,bot/2,w,H);cam.updateProjectionMatrix();R.render(s.s,cam)}
const addDoll=(who,x,z,ry=0,sc=1)=>{const d=new Doll(who,stage.s,x,z,ry,sc);stage.dolls.push(d);return d};
const solid=(f,x=0,y=0,z=0,line=true)=>{const k=new Kit;f(k);const m=k.mesh(line);m.position.set(x,y,z);stage.s.add(m);return m};
const ground=(c,y=0)=>{const f=new T.Mesh(new T.PlaneGeometry(60,60),flatToon(c));f.rotation.x=-1.5708;f.position.y=y;f.receiveShadow=true;stage.s.add(f)};
const paper=(w,h,draw,W2=256,H2=Math.round(256*h/w))=>{const c=document.createElement('canvas');c.width=W2;c.height=H2;const x=c.getContext('2d');draw(x,W2,H2);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}));return m};
const ink2=(x,t,s,cx,cy,c='#221033')=>{x.fillStyle=c;x.font=`${s}px "Permanent Marker","Marker Felt",cursive`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,cx,cy)};
const SETS={
 /* Inside the bunker */
 room(s,o){const den=o.den||set.story.den,r=s.refs;s.s.background=lin(0x3c5460);s.h.color=lin(0xfff3dc);s.l.color=lin(0xffe9c4);U.neon.value=lin(0xffc45a);U.streak.value=.03;ground(0x6f8790);
  solid(k=>{const shelf=bunkerWall(k,0,-1.75,9,den,3.1);shelf(-.35,7,.95,0);denBits(k,0,-1.75,9,den);k.box(9,2.4,.3,.04,0x64898a,0,4.3,-1.95);
   for(const e of[-1,1])k.cyl(.03,.03,2.75,0xcfd8de,1.45+e*.22,1.37,-1.2);for(let i=0;i<8;i++)k.cyl(.024,.024,.44,0xcfd8de,1.45,.3+i*.32,-1.2,{rz:1.5708});
   k.cyl(.46,.46,.5,0x5b6a7c,1.45,2.95,-.95).ring(.45,.05,0xffc21f,1.45,2.71,-.95,{rx:1.5708});
   k.box(1.25,1.5,.1,.03,0x9aa7b5,-2.35,.75,-1.6).box(1.4,.12,.18,.03,0xffc21f,-2.35,1.55,-1.58);for(let i=0;i<6;i++)k.box(1.2,.03,.13,.005,0x74828f,-2.35,.17+i*.24,-1.57);k.box(.24,.05,.09,.02,DARK,-2.35,.32,-1.52);
   if(den.pool)pool(k,2.55,0,-.55,.95);else k.ring(.42,.13,0xff7a2a,2.6,1.35,-1.5,{s:[1,1.35,1]});if(den.throne)throne(k,-1.45,0,-1.1,.85);
   k.box(.62,.5,.5,.03,0xb97b42,.55,.25,-1.05).box(.65,.07,.53,.015,0x7a4e28,.55,.4,-1.05).box(.65,.07,.53,.015,0x7a4e28,.55,.12,-1.05);
   k.cyl(.17,.17,.05,0x4a5566,-.9,2.5,-1.5)});
  const board=paper(.62,.46,(x,w,h)=>{x.fillStyle='#22403a';x.fillRect(0,0,w,h);x.strokeStyle='#9a6235';x.lineWidth=14;x.strokeRect(0,0,w,h);ink2(x,'Mate   412',36,w/2,h*.33,'#fff');ink2(x,'Trevor   3',36,w/2,h*.68,'#fff')});board.position.set(-1.35,1.75,-1.52);
  /* Says what Trevor was expecting, before anyone speaks */
  const cal=paper(.92,.92,(x,w,h)=>{x.fillStyle='#fffaf0';x.fillRect(0,0,w,h);x.fillStyle='#1f7fd6';x.fillRect(0,0,w,h*.42);ink2(x,'FLOOD',62,w/2,h*.14,'#fff');ink2(x,'DAY!',52,w/2,h*.32,'#ffe03a');for(let i=0;i<12;i++){const cx=w*(.14+(i%4)*.24),cy=h*(.52+(i>>2)*.17);if(i<11){x.strokeStyle='#d3273a';x.lineWidth=7;x.beginPath();x.moveTo(cx-13,cy-12);x.lineTo(cx+13,cy+12);x.moveTo(cx+13,cy-12);x.lineTo(cx-13,cy+12);x.stroke()}else{x.fillStyle='#1f7fd6';x.beginPath();x.moveTo(cx,cy-22);x.quadraticCurveTo(cx+24,cy+8,cx,cy+18);x.quadraticCurveTo(cx-24,cy+8,cx,cy-22);x.fill()}}x.strokeStyle='#170826';x.lineWidth=10;x.strokeRect(0,0,w,h)});cal.position.set(-.15,1.95,-1.5);cal.rotation.z=-.05;s.s.add(cal);r.cal=cal;if(den.throne)board.position.y=2;s.s.add(board);
  const sir=new T.Group;sir.position.set(-.9,2.42,-1.5);s.s.add(sir);const red=new T.Mesh(new T.SphereGeometry(.12,14,10),new T.MeshBasicMaterial({color:lin(0x7a1f24)}));sir.add(red);const beam=new T.Mesh(new T.ConeGeometry(.55,2.6,20,1,true),new T.MeshBasicMaterial({color:lin(0xff2b3a),transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));beam.geometry.translate(0,-1.3,0);beam.rotation.z=1.5708;const bp=new T.Group;bp.add(beam);sir.add(bp);r.siren=false;
  s.tick.push((dt,still)=>{const on=r.siren;red.material.color=lin(on&&(still||Math.sin(clock*4)>-.3)?0xff3a48:0x7a1f24);beam.material.opacity=on?.2:0;if(!still)bp.rotation.y+=dt*4;s.h.color.lerp(lin(on?0xffb0a0:0xfff3dc),.08)});
  const lid=new T.Group;lid.position.set(1.45,3.0,-1.38);lid.add(partOf(k=>k.cyl(.42,.42,.07,0x8d9cad,0,0,.43).ring(.12,.025,0xffc21f,0,-.06,.43,{rx:1.5708})));s.s.add(lid);r.lid=lid;
  const ray=new T.Mesh(new T.CylinderGeometry(.36,.62,2.9,20,1,true),new T.MeshBasicMaterial({color:lin(0xfff2b8),transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));ray.position.set(1.45,1.4,-.9);s.s.add(ray);r.ray=ray;
  const pile=solid(k=>k.cyl(.02,.75,.42,0xe8b765,0,.2,0).ball(.45,0xdca654,.25,.02,.1,{s:[1.2,.4,1]}).ball(.4,0xe8b765,-.3,.02,.05,{s:[1.2,.4,1]}),1.45,0,-.7);pile.scale.setScalar(.001);r.pile=pile;
  r.pour=0;s.tick.push(()=>{if(r.pour&&!calm.matches)for(let i=0;i<4;i++){const m=new T.Mesh(bitG[1],matOf([0xf0c274,0xe2ab58,0xffdc9a][i%3]));m.position.set(1.45+rnd(-.2,.2),2.9,-.8+rnd(-.2,.2));m.scale.setScalar(rnd(.5,1.1));SC.add(m);bits.push({m,x:rnd(-.25,.25),y:-2,z:rnd(-.1,.3),l:.75})}});
  if(o.table!==false){const tx=-.35,tz=.15;solid(k=>{k.box(.95,.07,.7,.025,0x9a6235,0,.5,0);for(const x of[-.38,.38])for(const z of[-.26,.26])k.cyl(.035,.03,.48,0x7a4e28,x,.24,z);for(let i=0;i<16;i++)k.box(.13,.02,.13,.004,(i+(i>>2))%2?0x2a8f8a:0xfff4d8,-.195+(i%4)*.13,.545,-.195+(i>>2)*.13);k.cyl(.02,.04,.12,WHITE,-.19,.61,.19).cyl(.02,.04,.14,DARK,.07,.62,-.19).cyl(.02,.04,.12,WHITE,.07,.61,.06).cyl(.02,.04,.12,DARK,-.06,.61,-.06).ball(.03,WHITE,-.19,.68,.19).ball(.035,DARK,.07,.7,-.19)},tx,0,tz);
   solid(k=>k.cyl(.2,.17,.3,0xe0503a,0,.15,0).cyl(.205,.205,.04,0xdfe6ea,0,.29,0),tx-.78,0,tz);solid(k=>k.cyl(.2,.2,.42,0x2f8fd0,0,.21,0).cyl(.207,.207,.04,0xdfe6ea,0,.41,0),tx+.76,0,tz)}
  if(den.disco){const m=solid(k=>discoBall(k,0,0,0,.24),.1,2.1,-.4);s.tick.push((dt,st)=>{if(!st)m.rotation.y+=dt*1.3});if(!calm.matches){const dots=[];for(let i=0;i<14;i++){const d=new T.Mesh(new T.CircleGeometry(.07,12),new T.MeshBasicMaterial({color:lin(BULB[i%5]),transparent:true,opacity:.6,depthWrite:false}));s.s.add(d);dots.push(d)}s.tick.push(()=>dots.forEach((d,i)=>d.position.set(3.4*Math.sin(clock*.35+i*2.1),1.4+1.1*Math.sin(i*1.7+clock*.22),-1.56)))}}
  look2([0,1.05,-.4],2.05,1.45,.13,0,true)},
 /* Up top: what used to be Trevor's garden */
 garden(s,o){const r=s.refs;s.s.background=lin(0x7fd0f0);s.h.color=lin(0xfff2dc);s.l.color=lin(0xfff0cf);U.neon.value=lin(0xfff2b8);U.streak.value=.04;ground(0xe9bd78);
  solid(k=>{for(const[x,z,q,h]of[[-4.5,-9,1.7,2.4],[-1.7,-11,1.3,3.1],[3.2,-10,2,2],[6,-9,1.5,2.7]])k.cyl(q*.72,q,h,0xd0704a,x,h/2,z).cyl(q*.7,q*.8,.2,0xe99a66,x,h*.62,z);for(const[x,z,q]of[[-3.6,-4.6,1.6],[3.8,-5.2,2],[0,-6.4,1.8]])k.ball(q,0xdca458,x,-.35,z,{s:[1.9,.45,1]});
   fence(k,0,-3.3,-1.9,23);gnome(k,-1.75,0,-1.25,1);k.cyl(.035,.035,1,0x7a4e28,2.1,.5,-1.35);
   k.box(.5,.05,.7,.01,0x2aa8ff,-2.3,.32,-.6,{rx:-.5,ry:.5}).box(.05,.5,.05,.01,0x9a6235,-2.5,.2,-.8).box(.05,.5,.05,.01,0x9a6235,-2.1,.2,-.6);
   for(let i=0;i<9;i++){const x=-2.2+i*.52,z=-1.55+.12*(i%3);k.cyl(.012,.016,.28,0x7f8f3a,x,.13,z,{rz:.3*(i%3-1)}).ball(.05,[0xff62a0,0xffd23a,WHITE][i%3],x-.08*(i%3-1),.28,z)}
   k.ball(.95,0xd49a52,.75,-.1,-.85,{s:[1.2,.42,.85]}).cyl(.42,.48,.34,0x7f8fa0,.75,.36,-.85).cyl(.36,.36,.03,0x1b2430,.75,.535,-.85)});
  const sign=paper(.95,.5,(x,w,h)=>{x.fillStyle='#fffaf0';x.fillRect(0,0,w,h);x.strokeStyle='#170826';x.lineWidth=10;x.strokeRect(0,0,w,h);ink2(x,'KEEP OFF',40,w/2,h*.33,'#d3273a');ink2(x,'THE GRASS',40,w/2,h*.7,'#d3273a')});sign.position.set(2.1,1,-1.3);sign.rotation.z=.07;s.s.add(sign);
  const lid=new T.Group;lid.position.set(.75,.55,-1.27);lid.add(partOf(k=>k.cyl(.44,.44,.07,0x9fb0c0,0,.02,.42).ring(.12,.025,0xffc21f,0,.075,.42,{rx:1.5708})));s.s.add(lid);r.lid=lid;const sunB=new T.Mesh(new T.CircleGeometry(.7,30),new T.MeshBasicMaterial({color:lin(0xfff6c8)}));sunB.position.set(-1.9,4.4,-13);s.s.add(sunB);
  look2([.2,.85,-.4],1.9,1.25,.12,0,true)},
 /* The wasteland, chapter by chapter. Places you have not won back yet are grey */
 map(s,o){s.s.background=lin(0x8a6f86);s.h.color=lin(0xfff2e4);U.neon.value=lin(0xfff2b8);U.streak.value=.03;ground(0xa08a90,-.25);Object.assign(s.l.shadow.camera,{left:-7,right:7});s.l.position.set(-4,9,6);s.refs.land=[];
  for(let i=0;i<6;i++)drawLand(s,i,i?0:o.won??wonIn());const k=new Kit;for(let i=0;i<5;i++){const a=LANDS[i],b=LANDS[i+1];for(let q=1;q<6;q++){const t=q/6,x=lerp(a[0],b[0],t)+.35*Math.sin(t*3.14)*(i%2?-1:1),z=lerp(a[1],b[1],t);if(Math.hypot(x-a[0],z-a[1])>1.45&&Math.hypot(x-b[0],z-b[1])>1.45)k.cyl(.11,.13,.06,0xf4ead2,x,-.2,z)}}s.s.add(k.mesh());
  s.refs.pegs=LEVELS.map((L,i)=>{const[x,z]=pegAt(i),g=new T.Group;g.position.set(x,.02,z);s.s.add(g);return g});drawPegs(s,o.won??wonIn());
  look2([.1,.1,3.1],2.35,2.2,.74,0,true)}};
/* ---------- The map ---------- */
const LANDS=[[-.15,4],[1.35,1.55],[-1.35,-.35],[1.3,-2.3],[-1.2,-4.2],[1,-6.3]],pegAt=i=>[[-1.25,4.75],[-.62,5.12],[.1,5.2],[.8,4.95],[1.12,4.3]][i];
const LANDKIT=[
 k=>{hatchMound(k,-.55,.08,.1,.62);fence(k,.06,-.95,-.85,9,0,.17);gnome(k,.55,.06,-.35,.62);k.cyl(.02,.02,.5,0x7a4e28,.2,.3,-.55).box(.4,.2,.04,.01,WHITE,.2,.55,-.53);dinghy(k,.72,.15,.2,{s:[.75,.55,.55]});k.cyl(.02,.02,.7,0x5b6a7c,-.95,.4,-.25).box(.12,.08,.2,.02,0x5b6a7c,-.95,.76,-.2)},
 k=>{k.box(.42,.03,2.3,.01,0x5a5460,.1,.07,0,{ry:.5});for(let i=-2;i<3;i++)k.box(.05,.035,.24,.005,0xfff2b8,.1+i*.21,.075,i*.38,{ry:.5});k.cyl(.55,.75,.8,0xc2603c,-.75,.4,-.55).cyl(.54,.6,.1,0xe08a55,-.75,.55,-.55);for(const[x,z]of[[.95,-.4],[-.6,.7]])k.cyl(.08,.09,.6,0x3f9a55,x,.35,z).cyl(.05,.05,.24,0x3f9a55,x+.15,.38,z,{rz:1.57}).cyl(.05,.05,.24,0x3f9a55,x+.25,.48,z);
  k.box(.34,.14,.6,.05,0x2aa8ff,.62,.2,.55,{ry:.5}).box(.26,.13,.3,.05,0x9fe3f5,.62,.32,.53,{ry:.5})},
 k=>{for(const[x,z,n]of[[-.7,-.4,4],[-.25,-.7,3],[.75,.45,2]])for(let i=0;i<n;i++)k.ring(.2,.1,0x3a3542,x+.04*i,.14+i*.18,z,{rx:1.5708});for(const[x,z,c]of[[.4,-.55,0xe8342c],[.75,-.4,0x2f9a8c],[-.75,.4,0xffb02e]])k.cyl(.17,.17,.5,c,x,.3,z).cyl(.18,.18,.04,0x4a2358,x,.38,z);k.cyl(0,.5,.75,0xd9367f,.15,.42,.2).cyl(.02,.02,.4,0x4a2f1c,.15,.9,.2).box(.26,.15,.02,.005,0x9ad02a,.29,1.02,.2)},
 k=>{for(const[x,z,r]of[[-.7,-.3,.1],[-.1,-.6,-.1],[.55,-.35,.15],[-.4,.45,0]])k.box(.3,.4,.1,.04,0x4f8f9a,x,.25,z,{ry:r}).cyl(.15,.15,.1,0x4f8f9a,x,.45,z,{rx:1.57});k.cyl(.07,.13,.95,0x2b5265,.8,.5,.2).cyl(.02,.05,.5,0x2b5265,.62,1,.2,{rz:.8}).cyl(.02,.05,.45,0x2b5265,.98,.95,.2,{rz:-.8});pump(k,.18,.25,.2,.55)},
 k=>{for(const[x,z,h,c]of[[-.65,-.5,1.3,0x4a3fa0],[-.15,-.7,1.7,0x3a55b0],[.4,-.55,1.1,0x6a3fa8],[.8,-.2,1.45,0x3f4fae],[-.8,.2,.8,0x4a3fa0]]){k.box(.4,h,.4,.03,c,x,h/2+.05,z);for(let i=0;i<h*4;i++)k.box(.08,.09,.02,.005,[0xffe03a,0x19e3ff,0xff62c8][i%3],x+(i%2?.09:-.09),.25+(i>>1)*.36,z+.205)}k.ring(.2,.04,0xff62c8,.3,.6,.4)},
 k=>{k.cyl(.75,.55,.12,0x2f7dc8,0,.1,-.1).ring(.72,.09,0xb9c4d0,0,.14,-.1,{rx:1.5708}).cyl(.3,.36,.3,0xe0342c,0,.28,-.1).ring(.13,.04,GOLD,0,.52,-.1);for(let i=0;i<4;i++)k.ring(.11,.035,GOLD,.18+i*.2,.6+.1*Math.sin(i),-.1,{ry:i%2?1.57:0});k.box(.5,.5,.4,.03,0xf4e3c0,.75,.33,-.6).cyl(0,.42,.35,0xc2603c,.75,.75,-.6,{ry:.785})}];
const LANDC=[0x9ac25a,0xf0b45c,0xb08adf,0x57b8a0,0x5a62d8,0x5fd0f0];
function drawLand(s,i,won){const old=s.refs.land[i];if(old)s.s.remove(old);const f=i?0:won/LEVELS.length*.9+.1,k=new Tinted(i?0:won?f:.12);k.cyl(1.42,1.3,.3,LANDC[i],0,-.1,0).cyl(1.34,1.36,.06,mixC(LANDC[i],1),0,.045,0);LANDKIT[i](k);if(i){k.box(.34,.28,.12,.04,0xffffff,.0,.22,1.05).ring(.1,.03,0xffffff,0,.4,1.05)}const m=k.mesh();m.position.set(LANDS[i][0],0,LANDS[i][1]);s.s.add(m);s.refs.land[i]=m;return m}
function drawPegs(s,won){s.refs.pegs.forEach((g,i)=>{g.clear();const done=i<won,next=i===won;g.add(partOf(k=>k.cyl(.2,.24,.12,done?0x59d07a:next?0xffe03a:0x9a93a0,0,.06,0)));const b=label(done?'\u2713':String(i+1),done?'#8dff9a':next?'#ffe03a':'#cfc8d4');b.position.set(0,.2,.12);b.scale.setScalar(next?.52:.42);g.add(b);g.userData.next=next})}
const wonIn=()=>LEVELS.filter((L,i)=>set.story.won[i+1]).length;
/* ---------- Voices: one recording per line. List the ones that exist in VOICES; anything else is captions only ---------- */
const VOICES=new Set(['k0a','k0b','k10w','k11w','k12b','k12w','k12x','k1b','k1w','k2w','k3w','k4w','k6w','k7a','k7b','k7w','k7x','k7y','k8a','k8w','k9a','k9b','k9w','o1','o2','o3','o4','g1','g2','g3','p1','p2','p3','p4','c1','c2','c3','c4','c5','c6','d1','d6','d2','d3','d4','d5','e1','e2','e3','e4','w1','w2','w3','w4','w5','w6','w7','l1','l2','l3','w8','w9','w10','w11','w12','w13','w14']),spoken={},ACTIVE=new Set;
const fetchVoice=id=>!VOICES.has(id)||!AC?Promise.resolve(null):spoken[id]||(spoken[id]=fetch(`voice/${id}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>new Promise((y,n)=>AC.decodeAudioData(d,y,n))).catch(()=>{delete spoken[id];return null}));
/* Plays a line; answers with how long it lasts, or 0 when there is nothing to hear */
async function speak(id){for(const n of ACTIVE)try{n.stop()}catch(e){}ACTIVE.clear();const tok=sTok;if(set.voice&&AC&&AC.state!=='running'&&!document.hidden)await Promise.race([AC.resume().catch(()=>{}),new Promise(y=>setTimeout(y,400))]);if(!set.voice||!AC||AC.state!=='running'||tok!==sTok)return 0;const b=await Promise.race([fetchVoice(id),new Promise(y=>setTimeout(y,1500))]);if(!b||tok!==sTok)return 0;const n=AC.createBufferSource(),g=AC.createGain();n.buffer=b;g.gain.value=.6;if(BOKS.has(id)){g.gain.value=1.15;n.playbackRate.value=.88}n.connect(g);g.connect(out());n.start();ACTIVE.add(n);n.onended=()=>ACTIVE.delete(n);let more=0;if(BOKS.has(id)&&id!=='g2'){const m=AC.createBufferSource();more=.3;m.buffer=b;m.playbackRate.value=.94;m.connect(g);m.start(AC.currentTime+more);ACTIVE.add(m);m.onended=()=>ACTIVE.delete(m)}dip(b.duration+more);return(b.duration+more)*1000}

/* Mate's own recordings double as the hens' noises in a match; the made-up cluck is only a stand-in */
const BOKS=new Set(['o3','g2','p4','d4','e3']),HENS=['o3','g2','e3'];let henN=0;
function cluck(v=1){const b=set.voice&&hens[HENS[henN++%3]];if(!b)return snd('cluck',v);if(!sound||G.mode==='home'&&!stage||!AC||AC.state!=='running')return;const n=AC.createBufferSource(),g=AC.createGain();n.buffer=b;g.gain.value=.95*Math.max(.8,Math.min(1.3,v));n.playbackRate.value=.88;n.connect(g).connect(out());n.start()}
const hens={},loadHens=()=>HENS.forEach(id=>fetchVoice(id).then(b=>{if(b)hens[id]=b})),boks=(id,v)=>{if(!VOICES.has(id)||!set.voice)cluck(v)};
/* ---------- Scenes ---------- */
const WHO={trevor:'Trevor',mate:'Mate',clive:'Clipboard Clive'};
const gone1=(d,x,z,ms=700,face)=>(async()=>{const p=d.g.position,a=p.x,b=p.z,y0=d.g.rotation.y;let q=Math.atan2(x-a,z-b)-y0;q=Math.atan2(Math.sin(q),Math.cos(q));if(!calm.matches)d.walk=1;await tween(ms,t=>{p.x=lerp(a,x,t);p.z=lerp(b,z,t);d.g.rotation.y=y0+q*Math.min(1,t*4)},'lin');d.walk=0;if(face!==undefined)await facing(d,face)})();
const facing=(d,y,ms=220)=>{const a=d.g.rotation.y,q=Math.atan2(Math.sin(y-a),Math.cos(y-a));return tween(ms,t=>d.g.rotation.y=a+q*t)};
/* Clive does every job at the council, and wears a hat for each */
const HATS=[k=>k.ball(.2,0xffb81f,0,0,0,{s:[1.05,.75,1.15]}).cyl(.25,.26,.035,0xffb81f,0,0,.03,{s:[1,1,1.12]}).box(.06,.05,.4,.02,0xffd75e,0,.14,0),k=>k.cyl(.33,.35,.03,0xe9c878,0,0,0).cyl(.15,.19,.17,0xf3d98f,0,.09,0).cyl(.195,.2,.05,0x3fae5a,0,.035,0)],HATY=[.375,.475];
const hatOn=async(c,i,drop=true)=>{const h=new T.Group,q=partOf(HATS[i]);q.scale.setScalar(.7);h.add(q);h.position.y=HATY[i];h.rotation.z=i?-.12:.07;c.j.hd.add(h);if(!drop)return;await tween(260,t=>h.position.y=HATY[i]+1.1*(1-t),'in');fx('bonk',.5,.1);squashHat(h)};
const squashHat=h=>tween(200,t=>h.scale.set(1+.18*Math.sin(t*3.14),1-.3*Math.sin(t*3.14),1+.18*Math.sin(t*3.14)));
const popOn=async(d,...n)=>{for(const i of n){const j=d.j[i];if(!j)continue;j.visible=true;fx('squeak',.6,.2);await tween(150,t=>j.scale.setScalar(.2+.8*t),'back')}};
const wear2=(d,...n)=>n.forEach(i=>d.j[i]&&(d.j[i].visible=true));
const hop=(d,h=.35,ms=300)=>{const b=d.lift||0;return tween(ms,t=>d.lift=b+h*Math.sin(t*3.14)).then(()=>d.lift=b)};
const lidTo=(r,a,ms=350,e='back')=>{const x=r.lid.rotation.x;return tween(ms,t=>r.lid.rotation.x=lerp(x,a,t),e)};
const honk=()=>hit('horn',.35,.35)||snd('scare',.5);
const card=()=>{const m=paper(.36,.25,(x,w,h)=>{x.fillStyle='#fffaf0';x.fillRect(0,0,w,h);x.strokeStyle='#170826';x.lineWidth=8;x.strokeRect(0,0,w,h);x.fillStyle='#d3273a';x.fillRect(w-62,18,42,50);ink2(x,'Your move,',38,w*.42,h*.42);ink2(x,'dear.',38,w*.42,h*.7)});stage.s.add(m);return m};
const ringProp=()=>solid(k=>k.ring(.25,.06,GOLD,0,0,0));
const SCENES={
 open:{set:'room',cast(s){const t=addDoll('trevor',-.5,1.12,.25),m=addDoll('mate',.55,-1.02,-.35);m.lift=.5;solid(k=>dinghy(k,0,.2,0,{s:[1,.8,.7]}),-1.75,0,-.75);return{t,m}},beats:[
  {id:'o1',who:'trevor',text:'This is it, Mate. The great flood! Twenty years I\u2019ve been getting ready for this.',pre:async({s,t,m})=>{s.refs.siren=true;look2([0,1.05,.3],1.75,1.4,.1);t.set('panic');m.set('panic');snd('siren',.6);await wait(1000);t.set('idle');await popOn(t,'band1R','band1L');await wait(120);await popOn(t,'snorkel');await popOn(t,'band2R','band2L');fx('boing',.4);await hop(t);m.set('idle')},act:async({t})=>{look2([0,.92,.4],1.5,1.12,.09);await wait(300)}},
  {id:'o2',who:'trevor',text:'That\u2019s not water. That\u2019s sand.',pre:async({s,t,m})=>{const r=s.refs;look2([1.05,1.6,-.7],1.35,1.45,.06);await gone1(t,1.35,.85,560);await gone1(t,1.45,-.72,480,Math.PI);t.set('climb');await tween(900,k=>t.lift=1.08*k,'lin');t.set('reach');fx('creak',.8);lidTo(r,-1.9,500);tween(500,k=>r.ray.material.opacity=.22*k);await wait(420);r.siren=false;fx('whoosh',.8);r.pour=1;t.set('panic');
    const hat=partOf(k=>k.cyl(.01,.27,.36,0xf0c274,0,.17,0).ball(.25,0xe2ab58,0,.03,0,{s:[1.1,.4,1.1]}),0,.47,0);t.j.hd.add(hat);hat.scale.setScalar(.01);await tween(1500,k=>{hat.scale.set(Math.min(1,k*1.6)+.01,k+.01,Math.min(1,k*1.6)+.01);r.pile.scale.setScalar(.05+.95*k)},'out');r.pour=0;t.set('idle');s.hat=hat;fx('thud',.5);await facing(t,.15,260);look2([1.2,1.75,-.7],.95,.75,.02)},act:async({t})=>{await wait(900)}},
  {id:'o3',who:'mate',text:'Bok.',pre:async({m})=>{look2([.6,.98,-1],.78,.55,.42);await facing(m,.1,200);boks('o3')},act:async({m})=>{await hop(m,.12,220);await wait(300)}},
  {id:'o4',who:'trevor',text:'We\u2019ll give it an hour. Your move.',pre:async({s,t,m})=>{const r=s.refs;look2([.3,1.1,-.3],1.7,1.35,.1);t.set('reach');await facing(t,Math.PI,150);lidTo(r,0,300,'in').then(()=>{fx('thud');shake=calm.matches?0:.05});tween(300,k=>r.ray.material.opacity=.22*(1-k));await wait(330);t.set('climb');const h=s.hat;await tween(600,k=>t.lift=1.08*(1-k),'lin');t.set('idle');if(h){burst(new T.Vector3(1.45,.9,-.7),[0xf0c274,0xe2ab58],14,1.6,2,1);t.j.hd.remove(h)}t.j.hd.rotation.z=0;
    const p=m.g.position,a=p.clone(),mz=m.lift;tween(620,k=>{p.x=lerp(a.x,.41,k);p.z=lerp(a.z,.15,k);m.lift=lerp(mz,.42,k)+.4*Math.sin(k*3.14)}).then(()=>facing(m,-1.57,150));await gone1(t,1.25,1.0,460);await gone1(t,-1.25,1.05,700);hop(t,.4,260);await gone1(t,-1.22,.17,270,1.57);t.set('sit');t.lift=.16;look2([-.4,.76,.1],1.45,.98,.2)},act:async({m})=>{await wait(700);m.set('cheer');cluck(.6);await wait(500);m.set('idle')}}]},
 garage:{set:'room',cast(s){const t=addDoll('trevor',-1.6,.0,0),m=addDoll('mate',-.3,.95,-.7);wear2(t,'band1R','band1L');return{t,m}},beats:[
  {id:'g1',who:'trevor',text:'The garage door\u2019s jammed, Mate. All the big pieces are stuck inside.',pre:async({t})=>{look2([-1.3,.95,.2],1.75,1.2,.1);t.g.position.set(-2.3,0,-.95);t.g.rotation.y=Math.PI;t.set('pull');for(let i=0;i<2;i++){fx('creak',.7);await wait(480)}honk();await wait(300);t.set('panic');fx('slip',.6);const a=t.g.position.clone();await tween(420,k=>{t.g.position.set(lerp(a.x,-1.62,k),0,lerp(a.z,.95,k));t.lift=.4*Math.sin(k*3.14);t.g.rotation.x=-1.2*k},'lin');t.lift=.12;fx('thud');puffs(new T.Vector3(-1.62,.05,.8),6,1);await wait(350);t.set('idle');await tween(260,k=>{t.g.rotation.x=-1.2*(1-k);t.lift=.12*(1-k)});await facing(t,.7)},act:async()=>{await wait(500);honk()}},
  {id:'g2',who:'mate',text:'Bok bok.',pre:async({m})=>{look2([-.3,.55,.95],.75,.55,.06);await facing(m,-.9,200);boks('g2')},act:async({m})=>{await wait(500)}},
  {id:'g3',who:'trevor',text:'Yes, I did build the garage. Pawns it is, then.',pre:async({t})=>{look2([-.98,.88,.9],1.45,1.05,.08);await wait(450);t.set('shrug');await wait(250)},act:async({t})=>{await wait(1100);t.set('cheer');await wait(600);t.set('idle')}}]},
 post:{set:'room',cast(s){const t=addDoll('trevor',1.12,.4,-.2),m=addDoll('mate',.12,1.05,.5);wear2(t,'band1R','band1L');s.card=card();s.card.visible=false;return{t,m}},beats:[
  {id:'p1',who:'trevor',text:'Post! In an apocalypse! Now that\u2019s service.',pre:async({s,t,m})=>{const r=s.refs,c=s.card;look2([.75,1.4,0],1.6,1.45,.08);t.set('lookup');fx('creak',.7);await lidTo(r,-1.5,420);tween(200,k=>r.ray.material.opacity=.35*k);c.visible=true;m.set('lookup');await tween(1700,k=>{const q=1-k;c.position.set(1.3-.18*k+.32*Math.sin(k*11)*q,2.75-1.62*k,-.75+1.15*k);c.rotation.set(-1.2+.25*Math.sin(k*9),.4*Math.sin(k*7),.5*Math.sin(k*11)*q)},'lin');fx('bonk',.4);t.set('idle');await hop(t,.12,180);lidTo(r,0,300,'in').then(()=>fx('thud',.6));tween(300,k=>r.ray.material.opacity=.35*(1-k));m.set('idle');
    t.set('read');const a=c.position.clone(),b=new T.Vector3(1.05,.66,.8);await tween(320,k=>{c.position.lerpVectors(a,b,k);c.rotation.set(-.35-.5*(1-k),-.2,0)});look2([.72,.85,.7],1.4,1.02,.06)},act:async()=>wait(600)},
  {id:'p2',who:'trevor',text:'\u201cYour move, dear. G. Ster.\u201d',pre:async({s})=>{const c=s.card;look2([1.05,.72,.8],.52,.42,.12);await wait(350)},act:async()=>wait(900)},
  {id:'p3',who:'trevor',text:'All these years of chess by post, and I\u2019ve never won once. You be G. Ster, Mate.',pre:async({s,t,m})=>{look2([.62,.85,.7],1.4,1.05,.08);s.card.visible=false;t.set('sad');await facing(m,.9,200)},act:async({t})=>{await wait(1500);t.set('point');await facing(t,-.9,220);await wait(700)}},
  {id:'p4',who:'mate',text:'Bok?',pre:async({m,t})=>{look2([.05,.55,1.05],.72,.52,.05);t.set('idle');boks('p4');await facing(m,.1,200);m.j.hd.rotation.z=.5},act:async()=>wait(500)}]},
 ticket:{set:'garden',cast(s){const t=addDoll('trevor',.75,-.78,0),c=addDoll('clive',-2.9,-.2,1.2);wear2(t,'band1R','band1L');t.lift=-.95;return{t,c}},beats:[
  {id:'c1',who:'trevor',text:'Sand. Sand everywhere. Who\u2019s had the sea?',pre:async({s,t})=>{const r=s.refs;look2([.55,.9,-.7],1.35,1.05,.1);await wait(350);fx('creak',.8);await lidTo(r,-1.9,480);await tween(420,k=>t.lift=lerp(-.95,.3,k),'back');t.set('lookup');await facing(t,.8,350);await facing(t,-.6,450);t.set('idle');await facing(t,.05,200)},act:async({t})=>{t.set('shrug');await wait(1200);t.set('idle')}},
  {id:'c2',who:'clive',text:'Clive, from the council. Is this your bunker, sir? You can\u2019t park that here.',pre:async({t,c})=>{look2([.05,.95,-.5],1.6,1.15,.09);await gone1(c,-.45,-.3,1300,.75);t.set('idle');await facing(t,-.9,250)},act:async({c})=>wait(600)},
  {id:'c3',who:'trevor',text:'It\u2019s a bunker. It doesn\u2019t move.',pre:async({t})=>{look2([.65,1.15,-.7],.95,.72,.06);t.set('shrug');await wait(200)},act:async({t})=>{await wait(900);t.set('idle')}},
  {id:'c4',who:'clive',text:'Then it\u2019s been here a very long time. That\u2019s a very big fine.',pre:async({s,c})=>{look2([-.35,1.05,-.3],1.05,.85,.05);await wait(200)},act:async({s,c})=>{const f=paper(.3,.42,(x,w,h)=>{x.fillStyle='#ffe03a';x.fillRect(0,0,w,h);x.strokeStyle='#170826';x.lineWidth=12;x.strokeRect(0,0,w,h);ink2(x,'BIG',84,w/2,h*.33);ink2(x,'FINE',84,w/2,h*.68,'#d3273a')});stage.s.add(f);f.visible=false;await wait(1100);f.visible=true;f.position.set(-.3,.8,.1);look2([.15,.8,-.4],1.3,1,.07);c.set('point');await tween(420,k=>f.position.set(lerp(-.3,.58,k),lerp(.8,.42,k)+.25*Math.sin(k*3.14),lerp(.1,-.3,k)));f.rotation.z=-.12;fx('punch',.7);shake=calm.matches?0:.04;await wait(300);c.set('idle')}},
  {id:'c5',who:'trevor',text:'Play you for it?',pre:async({t})=>{look2([.6,1.1,-.6],1,.75,.06);t.set('think');await wait(400)},act:async({t})=>{t.set('cheer');await wait(500);t.set('idle')}},
  {id:'c6',who:'clive',text:'I\u2019ll need to see a permit for the chessboard.',pre:async({c})=>{look2([-.4,1.15,-.3],.85,.68,.04);await facing(c,.2,250)},act:async()=>wait(600)}]},
 council:{set:'garden',cast(s){const t=addDoll('trevor',1.0,.25,-.9),c=addDoll('clive',-.75,-.1,.7),m=addDoll('mate',1.85,.45,-1);wear2(t,'band1R','band1L');s.ring=ringProp();s.ring.position.set(-.18,.98,.28);const p=c;s.tick.push((dt,st)=>{if(s.ring&&!s.free){s.ring.rotation.y=st?0:.5*Math.sin(clock*1.7)}});return{t,c,m}},beats:[
  {id:'d1',who:'clive',text:'Me again, sir. I\u2019m Planning today. And Gardens. There\u2019ve been cuts.',pre:async({t})=>{look2([-.45,1.2,0],1.15,1.05,.05);await wait(300)},act:async({c})=>{const v=ACTIVE.size;await wait(v?3540:1500);await hatOn(c,0);await wait(v?1740:900);await hatOn(c,1) /* the hats land in the gaps in the recording */}},
  {id:'d6',who:'clive',text:'No permission. No permit. And one suspicious ring.',pre:async({t})=>{look2([-.35,1.1,0],1.25,1.1,.06);await wait(300)},act:async({s})=>{for(let i=0;i<3;i++){await wait(650);fx('step',.8)}await hop({set lift(v){s.ring.position.y=.98+v}},.2,350)}},
  {id:'d2',who:'trevor',text:'That\u2019s my towel ring!',pre:async({t})=>{look2([1.32,.9,.3],1.3,.95,.05);t.set('cross');await wait(150)},act:async()=>wait(700)},
  {id:'d3',who:'clive',text:'It\u2019s evidence now, sir. So is the garden.',pre:async({s,t,c})=>{look2([.05,1.0,0],1.7,1.2,.07);t.set('sad');await wait(150)},act:async()=>wait(700)},
  {id:'d4',who:'mate',text:'BOK!',pre:async({m})=>{look2([1.85,.5,.45],.62,.48,.03);m.set('cross');boks('d4',1.4);shake=calm.matches?0:.05;await hop(m,.35,260)},act:async()=>wait(500)},
  {id:'d5',who:'trevor',text:'Right. Full board. Winner keeps the garden.',pre:async({t,m})=>{look2([.55,.95,.1],2.15,1.3,.07);t.set('point');await wait(200)},act:async({m})=>{await wait(900);m.set('idle')}}]},
 end:{set:'garden',cast(s){const t=addDoll('trevor',.75,.35,-.6),c=addDoll('clive',-.7,.0,.8),m=addDoll('mate',1.6,.6,-.8);wear2(t,'band1R','band1L');c.set('sad');hatOn(c,0,false);hatOn(c,1,false);s.ring=ringProp();s.ring.position.set(.75,1.55,.5);t.set('reach');s.dust=solid(k=>{for(let i=0;i<7;i++)k.ball(.3+.12*(i%3),0xf3dcb0,-.9+i*.3,.12*(i%2),0,{s:[1.2,.9,.7]})},-1.6,.35,-8,false);s.dust.visible=false;return{t,c,m}},beats:[
  {id:'e1',who:'clive',text:'Most irregular. I shall be back to inspect. Every room. Every week.',pre:async({m,c})=>{look2([-.1,1,.1],1.55,1.12,.07);m.set('cheer');cluck();c.set('sad');await wait(700);m.set('idle')},act:async({c})=>{await wait(1600);c.set('doff');await wait(900);c.set('idle');gone1(c,-3.4,.3,1500)}},
  {id:'e2',who:'trevor',text:'Got my garden. Got my towel ring. Weighs a ton, this thing.',pre:async({s,t})=>{look2([1.1,1.05,.4],1.25,.98,.05);t.set('cheer');s.tick.push(()=>{if(!s.low)s.ring.position.set(t.g.position.x,1.55+t.up,.5)});await wait(500);t.set('reach')},act:async({s,t})=>{await wait(1500);s.low=1;t.set('pull');fx('slip',.5);await tween(380,k=>s.ring.position.set(.7,lerp(1.55,.07,k),lerp(.5,.8,k)),'in');s.ring.rotation.x=1.57;fx('anvil',.35);shake=calm.matches?0:.05;puffs(new T.Vector3(.7,0,.75),5,.8);await wait(400);t.set('idle')}},
  {id:'e3',who:'mate',text:'Bok.',pre:async({m})=>{look2([1.55,.55,.6],.68,.5,.04);honk();await wait(500);m.set('listen');boks('e3',.7)},act:async()=>wait(400)},
  {id:'e4',who:'trevor',text:'Was that a horn?',pre:async({s,t,m})=>{s.dust.visible=true;look2([.45,1.05,-.4],1.8,1.2,.05);t.set('listen');facing(t,-2.5,500);facing(m,-2.4,400);tween(3800,k=>{s.dust.position.set(-1.6+.9*k,.45,-8+1.2*k);s.dust.scale.setScalar(.6+.8*k)});await wait(700)},act:async()=>{await wait(700);honk()}}]}};
/* Runs a scene line by line. A voiced scene moves on by itself; without a voice it waits for Next */
async function playScene(id,then){loadHens();const sc=SCENES[id],tok=++sTok;openStage(sc.set,{den:set.story.den,table:sc.set==='room'});const c=sc.cast(stage);c.s=stage;stage.cast=c;let press=null,skip=false;$('scnext').onclick=()=>{rush=true;press&&press()};$('scskip').onclick=()=>{skip=true;rush=true;press&&press()};$('scsay').textContent='';$('scwho').textContent='';show('scene');sc.beats.forEach(b=>fetchVoice(b.id));
 for(const b of sc.beats){const last=b===sc.beats[sc.beats.length-1];$('scnext').textContent=last?'Continue':'Next';if(id==='end'&&last)$('scnext').textContent='Back to the map';const speaker=c[b.who[0]];$('scwho').textContent=$('scsay').textContent='';press=null;if(b.pre){await b.pre(c);if(tok!==sTok)return}rush=false;if(skip)break; // the joke is only written up once it has happened
  let hurry=false;const pressed=new Promise(r=>press=()=>{hurry=true;r()});$('scwho').textContent=WHO[b.who];$('scwho').dataset.who=b.who;$('scsay').textContent=b.text;
  const ms=await speak(b.id);if(tok!==sTok)return;if(!ms&&set.voice&&BOKS.has(b.id))snd('cluck',1.2);speaker.say(true);const acting=Promise.resolve(b.act&&b.act(c)),read=Math.min(3200,900+b.text.length*48),talk=hold(ms?Math.max(ms,Math.min(read,1500)):read).then(()=>{speaker.say(false)});
  if(!hurry){const flows=ms||set.voice&&VOICES.size&&AC&&AC.state==='running',own=flows?Promise.all([talk,acting]).then(()=>hold(last?1e9:450)):new Promise(()=>{});await Promise.race([own,pressed])}
  if(tok!==sTok)return;rush=hurry;speaker.say(false);await acting;rush=false;if(tok!==sTok)return;if(skip)break}
 rush=false;sTok++;for(const n of ACTIVE)try{n.stop()}catch(e){}ACTIVE.clear();then()}

/* ---------- Levels ---------- */
const LEVELS=[
 {t:'Check, Mate',d:'Nothing to do in a bunker but play the hen. She plays like a hen. Classic chess, full board.',d2:'Nothing to do in a bunker but play the hen. She has had twenty years to practise. Classic chess, full board.',goal:'Trap Big Mate, the hen king.',sec:'Win without losing your queen.',scene:'open',foe:'hens',who:'mate',g:{md:'normal',level:1,silly:.45,look:'bunker'},ok:(v,s)=>!s.lost},
 {t:'Little Legs',d:'The big pieces are stuck in the garage, so the pawns have to do it. This is where it gets quirky.',goal:'Get a pawn to the far side first.',sec:'Win with at least four pawns left.',scene:'garage',foe:'hens',who:'mate',g:{md:'pawn',small:1,thin:[8,11],level:1,silly:.25,look:'bunker'},ok:(v,s)=>s.b.filter(p=>p&&!p.s&&p.t!=='k').length>3},
 {t:'The Postcard',d:'An old game, by post, against somebody called G. Ster. For once, Trevor can win it.',goal:'Trap the king within three turns.',sec:'Solve it first time, without Undo or a hint.',scene:'post',foe:'hens',who:'mate',g:{md:'mate3',n:2,level:3,look:'bunker'},ok:()=>!set.story.tries[3]&&!G.undone},
 {t:'Mind the Step',d:'Trevor finally goes outside, and gets a parking ticket for the bunker.',goal:'Beat the council and tear up the fine.',sec:'Check the king with your bishop.',scene:'ticket',foe:'council',who:'clive',g:{md:'normal',small:1,level:1,silly:.25,look:'garden'},ok:(v,s)=>!!s.bish},
 {t:'The Man from the Council',d:'Clive does every job at the council now. He has taken the garden and the towel ring as evidence.',goal:'Beat him on the full board to get them back.',sec:'Castle your king.',scene:'council',after:'end',boss:1,foe:'council',who:'clive',g:{md:'normal',level:1,silly:.1,look:'garden'},ok:(v,s)=>!!s.castled}];
/* Notes for the secret missions ride along in the game state, so Undo takes them back too */
function noteSecrets(a,m,b){if(!G.story)return;for(const k of['lost','bish','castled'])if(a[k])b[k]=1;const had=!!(b.bish||b.castled);if(m.c>=0&&a.b[m.c].t==='q'&&!a.b[m.c].s)b.lost=1;if(!a.turn){if(m.rf>=0)b.castled=1;if(inCheck(b,1)){const k=kingAt(b,1);if(moves(b,0).some(x=>x.c===k&&b.b[x.f].t==='b'))b.bish=1}}
 if(!had&&!set.story.sec[G.story]&&(G.story===4&&b.bish||G.story===5&&b.castled))cheerFor('Secret mission','Now win the game to keep it')}
const cheerFor=(a,b)=>{toasts.push([a,b]);if(!toasting)popToast()};
const LV=()=>LEVELS[G.story-1],storyTip=()=>G.story&&S.ply<2?`${LV().goal} Secret mission: ${LV().sec.charAt(0).toLowerCase()+LV().sec.slice(1)}`:'';
let lvl=1,crowd=null;
function openMap(fresh1){audio();const w=wonIn(),was=fresh1?w-1:w;openStage('map',{won:was});drawMap(was);show('map');const s=stage,at1=Math.min(was,LEVELS.length-1),[x,z]=pegAt(at1),t=addDoll('trevor',x+.02,z-.4,.2,.68),m=addDoll('mate',x-.4,z-.42,.4,.6);t.lift=m.lift=.07;stage.mover=t;
 if(!fresh1){if(w===LEVELS.length)t.set('cheer');return}(async()=>{const tok=++sTok;await wait(500);if(tok!==sTok)return;t.set('cheer');m.set('cheer');const l=drawLand(s,0,w);fx('crown',.7);burst(new T.Vector3(LANDS[0][0],.4,LANDS[0][1]),[GOLD,0xffffff,0x59ff9a],18,2.6,3.6,2);drawPegs(s,w);drawMap(w);await tween(420,k=>l.scale.setScalar(1+.12*Math.sin(k*3.14)));l.scale.setScalar(1);await wait(500);if(tok!==sTok||w>=LEVELS.length)return;t.set('idle');m.set('idle');const[a,b]=pegAt(w);gone1(m,a-.4,b-.42,1000,.4);await gone1(t,a+.02,b-.4,900,.2);if(tok!==sTok)return;t.set('cheer');await wait(700);t.set('idle')})()}
function drawMap(w){const st=set.story;$('scrap').textContent=`${st.scrap} scrap`;$('mapl').innerHTML=LEVELS.map((L,i)=>{const n=i+1,won=st.won[n],now=n===w+1,lock=n>w+1;return`<li><button data-l="${n}" ${lock?'disabled':''} class="${now?'main':''}"><i>${n}</i><b>${L.t}</b><span>${lock?'Locked':now?'Play':st.sec[n]?'\u2605 Won, and the secret':won===2?'\u2713 Drawn':'\u2713 Won'}</span></button></li>`}).join('');$('mapn').textContent=w>=LEVELS.length?'Chapter won! Next stop, the highway. That chapter is still being built.':'Finish all five to reach the highway.'}
/* The first visit plays the scene, then shows what the level asks for */
function openLevel(n){lvl=n;loadHens();const L=LEVELS[n-1],st=set.story;if(!st.seen[n]){audio();playScene(L.scene,()=>{st.seen[n]=1;store.put();openLevel(n)});return}sTok++;openStage(L.g.look==='garden'?'garden':'room',{table:false});const t=addDoll('trevor',-.62,.35,.45),o=addDoll(L.who,.62,.3,-.45,L.who==='mate'?1.15:1);if(n===5){hatOn(o,0,false);hatOn(o,1,false)}wear2(t,'band1R','band1L');t.mug=true;const s=stage;let nx=clock+1.2,who=0;s.tick.push((dt,still)=>{if(still||clock<nx)return;nx=clock+rnd(1.4,2.4);const d=who++%2?t:o;d.set(d===t?['think','think','point','cross'][Math.random()*4|0]:st.won[n]===1?['sad','cross','sad','shrug'][Math.random()*(L.who==='mate'?2:4)|0]:['cheer','cross','point','shrug'][Math.random()*(L.who==='mate'?2:4)|0]);hold(d===t?1500:900).then(()=>d.set('idle'))});look2([0,.85,0],1.5,1.05,.09,0,true);
 $('lvh').textContent=`${n}. ${L.t}`;$('lvd').textContent=skillNow()>=5&&L.d2||L.d;$('lvg').textContent=L.goal;$('lvs').textContent=L.sec;$('lvsn').textContent=st.sec[n]?'\u2605 Secret mission, done':'Secret mission, 15 extra scrap';$('lvscene').hidden=false;lesOffer(n);show('level')}
function beginLevel(n){closeStage();play1({mode:'ai',w:3,side:0,fog:false,story:n,foe:LEVELS[n-1].foe,...LEVELS[n-1].g})}
/* Trevor and his rival watch from the back of the board, and react to everything */
function seatCrowd(){if(crowd)crowd.g.parent&&crowd.g.parent.remove(crowd.g);crowd=null;if(!G.story&&!G.les&&!G.cs)return;const g=new T.Group,L=G.les||G.cs?LEVELS[0]:LV(),z=-BH/2-1.1,x=BW/2-.3,f=BW>6?.82:.92,me1=new Doll('trevor',g,-x,z,.35,f),him=new Doll(L.who,g,x,z,-.35,L.who==='mate'?f*1.15:f*.85);wear2(me1,'band1R','band1L');me1.lift=him.lift=-.36;scene.add(g);crowd={g,d:[me1,him],T:0}}
function crowdSee(side,taken){if(!crowd)return;const big='qr'.includes(taken);crowd.d[side].set('cheer');crowd.d[1-side].set(big?'panic':side?'cross':'sad');crowd.T=clock+(big?2.4:1.7);if(crowd.d[side].who==='mate'||crowd.d[1-side].who==='mate')cluck(.6)}
function crowdFrame(dt,still){if(!crowd)return;crowd.g.visible=!cine;if(crowd.T&&clock>crowd.T&&!over){crowd.T=0;crowd.d.forEach(d=>d.set('idle'))}if(!crowd.T&&!over&&S&&!busy)crowd.d[S.turn].mood==='idle'&&S.turn===0&&clock%14>11?crowd.d[0].set('think'):crowd.d[0].mood==='think'&&clock%14<11&&crowd.d[0].set('idle');for(const d of crowd.d)d.step(dt,still)}
/* What Trevor says at the end. Each level's first win has its own line; the rest take turns, so no joke wears out */
const QUIPS={w1:'Checkmate! Or as I like to say, check, Mate!',w2:'Little legs! Big finish!',w3:'One-nil to me, G. Ster. It only took twenty years.',w4:'That\u2019s one fine I won\u2019t be paying.',w5:'My garden. My rules. My gnome.',w6:'Still got it.',w7:'Did you see that, Mate? Tell me you saw that.',w8:'Put the kettle on, Mate. We\u2019ve won.',w9:'Twenty years of planning. And this wasn\u2019t even in the plan.',w10:'I\u2019d like to thank the hen.',w11:'Write that one down, Mate. Oh. You can\u2019t write.',w12:'And that\u2019s why you always pack a spare king.',w13:'Somebody take a photo. Quickly, before I lose one.',w14:'I meant to do that. All of it. Even the bad bits.',l1:'Best of three?',l2:'I was only warming up.',l3:'I was distracted. By the hen.'};
const WINS=['w1','w6','w7','w8','w9','w10','w11','w12','w13','w14'];
/* A shuffled pack: every line is heard once before any comes round again, and never the same one twice running */
function deal(key,all){const st=set.story;let p=(st[key]||[]).filter(x=>all.includes(x));if(!p.length){p=[...all];for(let i=p.length;i>1;){const j=Math.random()*i--|0;[p[i],p[j]]=[p[j],p[i]]}if(p[p.length-1]===st[key+'L'])p.unshift(p.pop())}const x=p.pop();st[key]=p;st[key+'L']=x;return x}
function quip(n,win,first){return win?first&&n>1?'w'+n:deal('wins',WINS):deal('loses',['l1','l2','l3'])}
function storyOver(v,head,why){const n=G.story,L=LV(),st=set.story,win=v.win===0,tie=v.win<0&&!L.boss,first=(win||tie)&&!st.won[n],sec=win&&L.ok(v,S),newSec=sec&&!st.sec[n],got=(first?win?10:5:win&&st.won[n]===2?5:0)+(newSec?15:0);if(win||tie){st.won[n]=win?1:st.won[n]||2;if(sec)st.sec[n]=1;st.scrap+=got}else st.tries[n]=(st.tries[n]||0)+1;store.put();
 const say1=v.win<0?'':quip(n,win,first),said=say1?` \u201c${QUIPS[say1]}\u201d`:'';store.put();if(say1)speak(say1);else shush();$('dnh').textContent=win?'You win!':v.win<0?'It\u2019s a draw':'Not this time';$('dnp').textContent=win?why+said:v.win<0?why+(tie?' That will do. On you go.':' You need a win to get the garden back.'):why+said;$('dns').hidden=!win;$('dns').textContent=sec?`\u2605 Secret mission done${newSec?'':', again'}! ${L.sec}`:`Secret mission missed: ${L.sec}`;$('dnc').hidden=!got;$('dnc').textContent=`+${got} scrap. You have ${st.scrap}.`;
 offerShare($('dnshare'),win&&{top:'Level '+n+' won',title:L.t,line:said.trim().replace(/[\u201c\u201d]/g,'')||why},'done');const go1=$('dngo'),re=$('dnre');go1.textContent=win||tie?(L.after&&first?'What happens next':'Back to the map'):'Try again';re.textContent=win||tie?'Play it again':'Back to the map';const again=()=>play1({...G,undone:0}),map=()=>{crowdOff();if(win&&L.after&&first){award2('bunker');playScene(L.after,()=>openMap(true))}else openMap(first)};go1.onclick=win||tie?map:again;re.onclick=win||tie?again:()=>{crowdOff();openMap()};lbOffer($('dnback'));show('done')}
const crowdOff=()=>{if(crowd&&crowd.g.parent)crowd.g.parent.remove(crowd.g);crowd=null};
const award2=id=>{if(!set.ach[id]){set.ach[id]=1;store.put();cheerFor('Achievement',ACH.find(a=>a[0]===id)[1])}};
/* ---------- Doing up the bunker ---------- */
function openDen(){audio();sTok++;openStage('room',{table:true});const t=addDoll('trevor',set.story.den.throne?.72:-.68,1.02,set.story.den.throne?-.4:.5),m=addDoll('mate',set.story.den.throne?-1.45:.41,set.story.den.throne?-1.05:.15,set.story.den.throne?.3:-.6);m.lift=set.story.den.throne?.3:.42;if(set.story.den.disco){t.set('cheer');m.set('cheer')}look2([.05,1.15,-.6],2.35,1.45,.12,0,true);drawDen();show('den');return{t,m}}
function drawDen(){const st=set.story;$('denn').textContent=`${st.scrap} scrap`;$('denl').innerHTML=DEN.map(d=>`<li><button data-d="${d.id}" ${st.den[d.id]||st.scrap<d.c?'disabled':''}><b>${d.n}</b><span>${st.den[d.id]?'\u2713 In the bunker':`${d.c} scrap${st.scrap<d.c?`, ${d.c-st.scrap} to go`:''}`}</span></button></li>`).join('')}
$('denl').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=DEN.find(x=>x.id===b.dataset.d),st=set.story;if(!d||st.den[d.id]||st.scrap<d.c)return;st.scrap-=d.c;st.den[d.id]=1;store.put();const c=openDen();c.t.set('cheer');c.m.set('cheer');fx('crown');burst(new T.Vector3(0,1.4,-.6),[GOLD,0xffffff,0xff62c8],24,3,3.4,2);$('densay').textContent=`${d.n}: ${d.d}.`;$('denh').focus({preventScroll:true})};
$('mapl').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){audio();openLevel(+b.dataset.l)}};
$('gostory').onclick=()=>openMap();$('mapback').onclick=home;$('goden').onclick=()=>{$('densay').textContent='Win levels and secret missions to earn scrap.';openDen()};$('denback').onclick=()=>openMap();$('lvback').onclick=()=>openMap();$('lvgo').onclick=()=>beginLevel(lvl);$('lvscene').onclick=()=>{audio();const L=LEVELS[lvl-1];playScene(L.scene,()=>openLevel(lvl))};
function tapPeg(x,y){let b=-1,bd=44;stage.refs.pegs.forEach((g,i)=>{const v=g.position.clone();v.y+=.25;v.project(cam);const d=Math.hypot((v.x+1)/2*innerWidth-x,(1-v.y)/2*innerHeight-y);if(d<bd){bd=d;b=i}});if(b>=0&&b<=wonIn()){audio();openLevel(b+1)}}

/* ---------- Armies: any army you own can fight on any board ---------- */
const ARMY={cars:[3,0],orcs:[3,1],road:[0,0],scrap:[1,0],knights:[1,1],ghosts:[2,0],pumpkins:[2,1]},PAIR=[['road','road'],['scrap','knights'],['ghosts','pumpkins'],['cars','orcs']],HOME=WORLDS.map((D,w)=>({names:[...D.names],sides:[...D.sides],team:[...TEAM[w]]}));
let AR=[[3,0],[3,1]];
/* f = a story gang, w = the world, a = armies picked for the first and second side */
function recruit(f,w=3,a){foe=FOES[f]?f:'';WORLDS.forEach((D,i)=>{D.names=[...HOME[i].names];D.sides=[...HOME[i].sides];TEAM[i]=[...HOME[i].team]});AR=[[w,0],[w,1]];
 if(foe){const F=FOES[foe];WORLDS[3].names[1]=F.names;WORLDS[3].sides=[...F.sides];TEAM[3][1]=F.team}
 else if(a)a.forEach((id,i)=>{const A=ARMY[id];if(!A||PAIR[w][i]===id)return;const[v,z]=id==='road'?[0,i]:A;AR[i]=[v,z];WORLDS[w].names[i]=HOME[v].names[z];WORLDS[w].sides[i]=SHOP.find(x=>x.id===id).n;TEAM[w][i]=HOME[v].team[z]})}
const ofArmy=(o,w,z)=>{const a=AR[o.ls??o.s];return a[0]===w&&(z===undefined||a[1]===z)};
const armyId=(w,i,a)=>a&&a[i]||PAIR[w][i],armyName=(w,i,a)=>a&&a[i]&&a[i]!==PAIR[w][i]?SHOP.find(x=>x.id===a[i]).n:HOME[w].sides[i],hasArmy=id=>SHOP.find(a=>a.id===id).free||owns(id)||!shopOpen();
const shopOpen=()=>getComputedStyle($('goshop')).display!=='none'&&!$('goshop').hidden; // the phone apps have no shop yet, so everything can be picked there
function drawArmy(){if(!pics)snapArmies();const g=pickG;$('armyl').innerHTML=[0,1].map(i=>{const cur=armyId(g.w,i,g.army);return`<p class="lab" id="arl${i}">${i?'Against':'Goes first'}</p><div class="crew" role="group" aria-labelledby="arl${i}">`+SHOP.map(a=>{const ok=hasArmy(a.id)||cur===a.id;return`<button data-i="${i}" data-army="${a.id}" aria-pressed="${cur===a.id}" class="${ok?'':'shut'}"><img src="${pics[a.id]}" alt=""><b>${a.n}</b>${ok?'':'<span>Shop, \u00a31</span>'}</button>`}).join('')+'</div>'}).join('')}
/* The four ready-made matches, and a way through to mixing any two armies */
function drawMatch(){const g=pickG,md=g.md||'',mixed=!!g.army;$('l7').textContent=md?'Armies':'World';$('matchh').textContent=md?'Pick the armies':'Pick a world';$('s-match').classList.toggle('slim',!!md);$('matchdone').textContent=md?'Use these armies':'Use this world';
 $('mixown').setAttribute('aria-pressed',mixed);$('mixown').innerHTML='<b>Mix your own</b><span>'+(mixed?armyName(g.w,0,g.army)+' v '+armyName(g.w,1,g.army):'Any army against any other')+'</span>'}
const openMatch=()=>{audio();drawSetup();show('match')},openArmy=()=>{audio();drawArmy();show('army')};
$('armyb').onclick=openMatch;$('mixown').onclick=openArmy;$('matchdone').onclick=()=>{drawSetup();show('setup')};$('armydone').onclick=()=>{drawSetup();show('setup');preview()};
$('armyl').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,id=b.dataset.army,g=pickG;if(b.classList.contains('shut')){audio();shopBack='army';drawShop();show('shop');return}
 const p=[armyId(g.w,0,g.army),armyId(g.w,1,g.army)];if(p[1-i]===id&&id!=='road')p[1-i]=p[i];p[i]=id;g.army=p[0]===PAIR[g.w][0]&&p[1]===PAIR[g.w][1]?undefined:p;snd('tap');const y=$('armyl').parentNode.scrollTop;drawArmy();$('armyl').querySelector(`[data-i="${i}"][data-army="${id}"]`).focus({preventScroll:true});$('armyl').parentNode.scrollTop=y};
let shopBack='';
const playAs=id=>{fromShop=false;const w=pickG.w;setupFor('ai',{side:0,army:[id,id==='orcs'?'cars':'orcs'],w:id==='orcs'||id==='cars'?3:w,...(pickG.md==='mate3'?{md:'normal'}:{})})};

/* ---------- Daily challenge: one a day, the same for everybody, worked out from the date ---------- */
const today=()=>{const d=new Date;return Math.floor((d-d.getTimezoneOffset()*6e4)/864e5)};
const DAILY0=[
 {n:'Trevor investigates',d:'Somebody has taken the queen again. Find the clues, rule out the innocent and catch the thief.',md:'case'},
 {n:'Three moves to midnight',d:'A puzzle. Trap the king within three turns.',md:'mate3'},
 {n:'The queen\u2019s day off',d:'Classic chess, but your queen is at the spa. Manage without her.',md:'normal',gone:'q',level:1,silly:.15,look:'desert'},
 {n:'Who\u2019s got the biscuits?',d:'One enemy piece is secretly marked. Find it and flatten it, and look after yours.',md:'assassin',level:1,look:'camp'},
 {n:'Champion loser',d:'Get rid of all your pieces first. If you can take something, you have to.',md:'lose',level:1,look:'neon'},
 {n:'Tight corner',d:'A puzzle. Trap the king within three turns.',md:'mate3'},
 {n:'Mind your feet',d:'Spikes come up every third turn. Trap the king without getting pricked.',md:'spikes',level:1,look:'grave'},
 {n:'The great pawn race',d:'Only a pawn can win it. Get one to the far side.',md:'pawn',level:1,look:'garden'},
 {n:'Who took the queen?',d:'The queen has vanished. Question the suspects, check the clues and work out who did it.',md:'case'},
 {n:'They keep getting up',d:'Anyone you take comes back as your zombie. The same goes for them.',md:'zombie',level:1,look:'grave'},
 {n:'The kettle\u2019s nearly boiled',d:'A puzzle. Trap the king within three turns.',md:'mate3'},
 {n:'One king, many problems',d:'You have a king. They have a mob. Take every last one of them.',md:'mob',level:1,look:'camp'},
 {n:'Everyone\u2019s confused',d:'The pieces have swapped moves with each other. The badges tell you who does what.',md:'swap',level:1,look:'neon'},
 {n:'The floor is leaving',d:'Squares fall away as you play. Trap the king before you run out of board.',md:'crumble',level:1,look:'scrap'},
 {n:'Towers for repair',d:'Classic chess, but both your rooks are in the garage.',md:'normal',gone:'r',level:1,silly:.15,look:'bunker'},
 {n:'The case of the missing queen',d:'Ketchup everywhere, and no queen. One of the orcs did it. The way the pieces move tells you which.',md:'case'},
 {n:'Something\u2019s going round',d:'One piece on each side is poorly, and it is catching. Trap the king.',md:'plague',level:1,look:'garden'},
 {n:'Mind the beast',d:'Get your king to the exit. Something hungry lives in this maze.',md:'maze',level:1,look:'bunker'}];
const DAILY=DAILY0.filter(c=>c.md==='case'||isOut(c.md));
const dailyOf=d=>DAILY[(d%DAILY.length+DAILY.length)%DAILY.length],hashed=n=>{let t=(n+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return(t^t>>>14)>>>0};
/* The same day always deals the same board: chance is swapped for a fixed list of numbers while it is set up */
function dealt(day,f){if(!day)return f();const r=Math.random;let n=hashed(day*977);Math.random=()=>(n=hashed(n))/4294967296;try{return f()}finally{Math.random=r}}
function without(s,gone){if(!gone)return s;return{...s,b:s.b.map(p=>p&&!p.s&&gone.includes(p.t)?null:p),...(s.cast&&gone.includes('r')?{cast:[0,0,s.cast[2],s.cast[3]]}:{})}}
const book=()=>set.daily||(set.daily={won:{},best:0});
const run=()=>{const w=book().won,t=today();let d=w[t]?t:t-1,n=0;while(w[d]){n++;d--}return n};
const daysRow=n=>n===1?'1 day in a row':n+' days in a row';
const beginDaily=()=>beginDailyFor(today()),beginDailyFor=d=>{const c=dailyOf(d);if(c.md==='case'){const n=csOfDay(d);return play1({mode:'case',cs:n,daily:d,w:3,side:0,md:'normal',look:CASES[n-1].look,fog:false})}play1({mode:'ai',w:3,side:0,fog:false,daily:d,level:c.level||3,silly:c.silly||0,md:c.md,gone:c.gone,big:c.md==='normal',...(c.md==='mate3'?{n:hashed(d*31)%40}:{}),look:c.look||['scrap','desert','neon'][d%3]})};
function drawDaily(){const t=today(),c=dailyOf(t),b=book(),done=b.won[t],n=run(),left=Math.ceil((864e5-(Date.now()-new Date().getTimezoneOffset()*6e4)%864e5)/36e5);
 $('dayd').textContent=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});$('dayn').textContent=c.n;$('dayt').textContent=c.d;
 $('dayw').innerHTML=[6,5,4,3,2,1,0].map(i=>{const d=t-i,w=b.won[d],l='SMTWTFS'[(d+4)%7];return`<li class="${w?'got':''}${i?'':' now'}" aria-label="${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][(d+4)%7]}, ${w?'won':'not won'}"><i>${l}</i><b aria-hidden="true">${w?'\u2713':i?'\u00b7':'?'}</b></li>`}).join('');
 $('dayr').textContent=done?`Done for today. The next one is in ${left} ${left===1?'hour':'hours'}. ${daysRow(n)[0].toUpperCase()+daysRow(n).slice(1)}.`:n?`${daysRow(n)}. Win today to keep it going.`:'Win for 20 scrap, and start a run of days.';
 $('daygo').textContent=done?'Play it again':'Play';$('daygo').className=done?'':'main';$('dayshare').hidden=!done}
const openDaily=()=>{audio();if(G.mode!=='home')home();drawDaily();show('daily')};
$('godaily').onclick=openDaily;$('dayback').onclick=()=>home();$('daygo').onclick=beginDaily;
$('dayshare').onclick=()=>{const n=run();shareCard({top:'Daily challenge',title:dailyOf(today()).n,line:n>1?daysRow(n)[0].toUpperCase()+daysRow(n).slice(1)+'!':'Done and dusted.'},'daily')};
function dailyOver(v,why){const d=G.daily,c=dailyOf(d),b=book(),win=v.win===0,first=win&&!b.won[d];if(first){b.won[d]=1;for(const k in b.won)if(k<d-400)delete b.won[k];set.story.scrap+=20;b.best=Math.max(b.best||0,run())}
 const say1=G.cs||v.win<0?'':quip(0,win,false),n=run();store.put();if(say1)speak(say1);else shush();
 $('dnh').textContent=win?G.cs?'Case closed!':'You win!':v.win<0?'It\u2019s a draw':'Not this time';$('dnp').textContent=why+(say1?` \u201c${QUIPS[say1]}\u201d`:v.win<0?' You need a win for this one.':'');$('dns').hidden=!win;$('dns').textContent=`Daily challenge done. ${daysRow(n)[0].toUpperCase()+daysRow(n).slice(1)}.`+(b.best>n?` Your best is ${b.best}.`:'');
 $('dnc').hidden=!first;$('dnc').textContent=`+20 scrap. You have ${set.story.scrap}.`;$('dngo').textContent=win?'Main menu':'Try again';$('dnre').textContent=win?'Play it again':'Main menu';const again=()=>play1({...G,undone:0});$('dngo').onclick=win?home:again;$('dnre').onclick=win?again:home;
 offerShare($('dnshare'),win&&{top:'Daily challenge',title:c.n,line:n>1?daysRow(n)[0].toUpperCase()+daysRow(n).slice(1)+'!':say1?QUIPS[say1]:'Done and dusted.'},'done');show('done')}

/* ---------- Sharing: a picture card, handed to the phone's own share menu ---------- */
let shareNow=null,cardBack='home';
const offerShare=(b,c,back)=>{b.hidden=!c;if(c)b.onclick=()=>shareCard(c,back)};
/* A portrait for the card: Trevor and Mate cheering, or the winning army's king, queen and knight */
function portrait(who,w,h){const sc=new T.Scene,c=new T.PerspectiveCamera(26,w/h,.1,60),l=new T.DirectionalLight(0xffffff,.8),n0=U.neon.value;l.position.set(-3,6,6);sc.add(new T.HemisphereLight(0xffffff,0x9a7ad0,.75),l);U.neon.value=lin(0xff62c8);sc.background=lin(0x3b1a86);
 const floor=new T.Mesh(new T.CircleGeometry(2.1,40),new T.MeshBasicMaterial({color:lin(0x24105c)}));floor.rotation.x=-1.5708;sc.add(floor);
 const c0=clock;if(who){const[aw,as]=who;['q','k','n'].forEach((t,i)=>{const key=''+aw+t+as,M=cache[key]||(cache[key]=build[aw](t,as)),b=new T.Group;b.add(M.body.clone());if(M.arm)b.add(M.arm.clone());b.position.set((i-1)*.95,0,i===1?.25:0);b.rotation.y=-(i-1)*.3;sc.add(b)})}
 else{const t=new Doll('trevor',sc,-.32,0,.15,1.25),m=new Doll('mate',sc,.72,.12,-.35,1.25);wear2(t,'band1R','band1L');t.set('cheer');m.set('cheer');clock=1.12;for(let i=0;i<40;i++){t.step(.05,false);m.step(.05,false)}}
 c.position.set(0,1.15,who?4.7:4.9);c.lookAt(0,who?.6:.93,0);R.setPixelRatio(1);R.setSize(w,h,false);U.px.value=1;R.render(sc,c);const e=document.createElement('canvas');e.width=w;e.height=h;e.getContext('2d').drawImage(R.domElement,0,0,w,h);clock=c0;U.neon.value=n0;fit();return e}
function wrapped(x,text,max){const out=[];let l='';for(const w of text.split(' ')){const t=l?l+' '+w:w;if(x.measureText(t).width>max&&l){out.push(l);l=w}else l=t}out.push(l);return out}
function paintCard(c){const W1=1080,H1=1350,e=document.createElement('canvas');e.width=W1;e.height=H1;const x=e.getContext('2d'),F='"Permanent Marker","Marker Felt",cursive',P='"Patrick Hand","Chalkboard SE",sans-serif';
 x.drawImage(portrait(c.who,1080,800),0,170);x.fillStyle='#170826';x.fillRect(0,0,W1,190);const g=x.createLinearGradient(0,190,0,300);g.addColorStop(0,'#170826');g.addColorStop(1,'#17082600');x.fillStyle=g;x.fillRect(0,190,W1,110);
 const ink=(t,s,y,fill,line=0,f=F)=>{x.font=`${s}px ${f}`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';if(line){x.lineWidth=line;x.strokeStyle='#170826';x.strokeText(t,W1/2,y)}x.fillStyle=fill;x.fillText(t,W1/2,y)};
 ink('Quirky chess',112,112,'#ff2f9e');ink('Quirky chess',112,104,'#ffe03a');
 x.fillStyle='#fff0dc';x.strokeStyle='#170826';x.lineWidth=10;x.beginPath();x.moveTo(-20,942);x.lineTo(1100,918);x.lineTo(1100,1370);x.lineTo(-20,1370);x.closePath();x.fill();x.stroke();
 ink(c.top,46,990,'#8a1a5c',0,P);let s=84;x.font=`${s}px ${F}`;let T1=wrapped(x,c.title,960);while(T1.length>2&&s>48){s-=6;x.font=`${s}px ${F}`;T1=wrapped(x,c.title,960)}T1.forEach((l,i)=>ink(l,s,1078+(i-(T1.length-1)/2)*s*1.02+(T1.length>1?14:0),'#221033'));
 x.font=`50px ${P}`;const L=wrapped(x,c.line,960);L.slice(0,3).forEach((l,i)=>ink(l,50,(T1.length>1?1222:1190)+i*56,'#221033',0,P));return e}
async function shareCard(c,back){audio();cardBack=back;const e=paintCard(c),url=e.toDataURL('image/jpeg',.9),text=`${c.top}: ${c.title}. ${c.line} Quirky Chess`;shareNow={url,text,file:null};const bin=atob(url.split(',')[1]),u=new Uint8Array(bin.length);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(i);
 try{shareNow.file=new File([u],'quirky-chess.jpg',{type:'image/jpeg'})}catch(x){}$('shpic').src=url;$('shpic').alt=text;let can=!!window.quirkyShare;try{can=can||!!(navigator.canShare&&shareNow.file&&navigator.canShare({files:[shareNow.file]}))}catch(x){}
 $('shgo').hidden=!can;$('shsay').textContent=can?'':HOLD;show('share')}
const HOLD='Press and hold the picture to save it or send it. On a computer, right-click it.';
$('shgo').onclick=async()=>{if(!shareNow)return;try{if(window.quirkyShare)await window.quirkyShare(shareNow.url,shareNow.text);else await navigator.share({files:[shareNow.file],text:shareNow.text})}catch(x){if(x&&x.name==='AbortError')return;$('shgo').hidden=true;$('shsay').textContent='The share menu is blocked here. '+HOLD}}; // the apps can provide quirkyShare(picture, words)
$('shback').onclick=()=>{$('shpic').removeAttribute('src');if(cardBack==='daily')drawDaily();show(cardBack)};
$('achl').addEventListener('click',e=>{const b=e.target.closest('[data-share]');if(!b)return;const a=ACH.find(a=>a[0]===b.dataset.share);shareCard({top:'Achievement earned',title:a[1],line:'How it\u2019s done: '+a[2][0].toLowerCase()+a[2].slice(1)+'.'},'ach')});

/* ---------- Playing friends online ----------
   Each player gets a made-up name, a picture and a friend code from the server. Friends are added by code and have to say yes. Then a game is one tap away,
   live or a move at a time. The server holds the games and judges every move. Nicknames stay on this phone.
   SERVER is empty until there is one, and then none of this shows. SITE is the web address for invite links, if there is one. */
const SERVER=window.quirkyServer||'',SITE=window.quirkySite||'';
const NAMES1='Soggy,Grumpy,Wobbly,Sneaky,Rusty,Giddy,Muddy,Cheeky,Jolly,Dusty,Bouncy,Sleepy,Fizzy,Lumpy,Nosy,Squeaky,Windy,Crusty,Dizzy,Itchy,Plucky,Shiny,Bossy,Peckish'.split(','),NAMES2='Teapot,Turnip,Badger,Trombone,Wellies,Crumpet,Caravan,Hedgehog,Pickle,Bobble Hat,Custard,Lawnmower,Pigeon,Trifle,Wheelbarrow,Kettle,Gnome,Marrow,Parsnip,Biscuit Tin,Goose,Umbrella,Doorbell,Sausage'.split(','); // the server knows names by number, so these lists must not change
const madeUp=n=>`${NAMES1[n%24]} ${NAMES2[n/24|0]}`,spell=c=>c.slice(0,3)+'-'+c.slice(3),safeText=t=>String(t).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
/* Kept apart from the rest of the saves, and read afresh each time, so two open windows cannot undo each other.
   key: this player's own. last: what the server said last. nick: names given to friends. saw: how far each game was watched. owed: a move not yet taken by the server */
const chums={get(){let o;try{o=JSON.parse(localStorage.getItem('quirky-chess-friends'))}catch(e){}return{nick:{},saw:{},owed:{},...o}},put(o){try{localStorage.setItem('quirky-chess-friends',JSON.stringify(o))}catch(e){}},change(f){const o=this.get();f(o);this.put(o);return o}};
const pals=()=>chums.get().last,pal=id=>pals()?.friends.find(f=>f.id===id),palName=f=>f?chums.get().nick[f.id]||madeUp(f.name):'Your friend';
const WHYNOT={line:'Can\u2019t get through. Check you\u2019re connected to the internet.',code:'Nobody has that code. Check it with your friend.',self:'That\u2019s your own code. Type your friend\u2019s.',already:'You\u2019re friends already.',many:'That\u2019s too many friends or requests for now.',busy:'Too many tries. Wait a minute, then have another go.',gone:'They\u2019re not on your list any more.',key:'You\u2019ve moved to another phone, so this one is signed out.'},whyNot=r=>WHYNOT[r.no]||'That didn\u2019t work. The game may need an update.';
/* Ask the server for something. Nearly every answer is the whole list, which is kept */
async function tellServer(what,o={}){const key=chums.get().key,c=new AbortController,t=setTimeout(()=>c.abort(),9000);let r;try{r=await(await fetch(SERVER+'/'+what,{method:'POST',body:JSON.stringify({key,...o}),signal:c.signal})).json()}catch(e){return{no:'line'}}finally{clearTimeout(t)}
 if(r.no==='key'){if(chums.get().key===key)chums.put({});return r}if(r.me&&(r.key||chums.get().key===key))chums.change(s=>{if(r.key)s.key=r.key;s.last={me:r.me,friends:r.friends,asks:r.asks,sent:r.sent,blocked:r.blocked};const have=new Set(r.friends.map(f=>f.id));for(const k of['saw','owed'])for(const id in s[k])if(!have.has(id))delete s[k][id]});return r}

/* The line to the server: opened with a game, closed on leaving it, redialled if the signal drops */
let net=null;
function hangUp(){if(!net)return;const n=net;net=null;clearTimeout(n.redial);clearInterval(n.beat);if(n.ws){n.ws.onclose=n.ws.onmessage=null;n.ws.close()}}
function ring(id){hangUp();const o=chums.get();net={id,key:o.key,seat:o.last.me.id<id?0:1,owed:o.owed[id]||null,here:[false,false],up:false,tries:0,inbox:[]};dial(net)}
function dial(n){clearTimeout(n.redial);if(n.ws){n.ws.onclose=n.ws.onmessage=null;n.ws.close()}let ws;try{ws=n.ws=new WebSocket(SERVER.replace(/^http/,'ws')+'/line')}catch(e){return lost(n)}
 n.heard=Date.now();ws.onopen=()=>ws.send(JSON.stringify({t:'hello',key:n.key,id:n.id}));ws.onclose=e=>net===n&&lost(n,e.code);
 ws.onmessage=e=>{if(net!==n)return;n.heard=Date.now();if(e.data!=='pong')heard(n,JSON.parse(e.data))};
 clearInterval(n.beat);n.beat=setInterval(()=>{if(Date.now()-n.heard>25000)return dial(n);if(ws.readyState===1)ws.send('ping')},10000)}
function lost(n,code){clearInterval(n.beat);n.up=false;if(code===4003)return leaveFor(WHYNOT.key);if(code===4004)return goneAway(n);if(code===4001)return leaveFor('Your game is open somewhere else now.');n.redial=setTimeout(()=>net===n&&dial(n),Math.min(15000,700*2**n.tries++));netSay()}
addEventListener('online',()=>net&&!net.up&&dial(net));document.addEventListener('visibilitychange',()=>{if(!document.hidden&&net&&(!net.up||Date.now()-net.heard>12000))dial(net)});
const goneAway=n=>leaveFor(`Your game with ${palName(pal(n.id))} has gone. One of you ended it, or nobody played for a long time.`);
function leaveFor(why){hangUp();home();openFriends(why)}
const post1=()=>{const n=net;if(n&&n.up&&n.owed)n.ws.send(JSON.stringify(n.owed))};

const owe=(n,m)=>{n.owed=m;chums.change(o=>m?o.owed[n.id]=m:delete o.owed[n.id])};
function heard(n,m){
 if(m.t==='here'){n.here=m.here;return netSay()}
 if(m.t==='bye')return goneAway(n);
 if(m.t==='no'){owe(n,null);n.force=true;return}
 if(m.t==='ok'){if(n.owed&&n.owed.ply===m.ply-1){owe(n,null);if(G.mode!=='net')dial(n)}return}
 if(m.t==='move'){n.inbox.push(m);return netNext()}
 if(m.t!=='game')return;
 n.up=true;n.tries=0;n.here=m.here;
 // a move made with no signal goes as soon as the line is back
 if(n.owed&&n.owed.game===m.game&&n.owed.ply===m.ply&&!m.over){post1();return netSay()}else if(n.owed){owe(n,null)}
 const same=G.mode==='net'&&G.game===m.game&&!n.force;n.force=false;
 if(same&&m.over&&m.over.how==='quit'){if(!over){G.quit=m.over;epoch++;busy=false;blocking=false;pick(-1);if(cine)cineOff();show('');sync();status();mark();buttons()}return}
 const at1=S?S.ply+(busy&&pend?1:0):-1; // counting a move still being acted out
 if(same&&at1===m.ply)return netSay();
 if(same&&at1===m.ply-1&&m.last&&m.last.side!==G.side){if(!n.inbox.some(x=>x.ply===m.ply-1))n.inbox.push({...m.last,game:m.game,ply:m.ply-1,S:m.S,over:m.over});return netNext()}
 showNet(m)}

/* Put the server's game on the board. A move the player has not watched yet is acted out */
function showNet(m){const n=net;if(!n)return;const saw=chums.get().saw[n.id]||[0,0],fresh1=m.last&&m.last.side!==m.side&&(saw[0]!==m.game||saw[1]<m.ply);
 n.inbox=fresh1?[{...m.last,game:m.game,ply:m.ply-1,S:m.S,over:m.over}]:[];show('');
 const g={mode:'net',pal:n.id,game:m.game,side:m.side,...m.setup,seen:fresh1?m.seen.slice(0,-1):m.seen,quit:!fresh1&&m.over&&m.over.how==='quit'?m.over:undefined};start(g,fresh1?m.P:m.S);cv.focus({preventScroll:true})}
/* ---------- How it works: a few moving slides for every kind of game ----------
   SLIDES.id = [{t:'One short line.', w:5, h:3, on:{A:[type,side,x,y]}, sq:{'2,1':'crack2'}, go:[step, step]}]
   x runs left to right, y top to bottom, side 0 is you. type is a chess letter, 'z' for a zombie (['z',side,x,y,was,wasSide]), 'wall', 'beast' or 'eyes'.
   Steps: ['to',name,x,y] ['gone',name] ['add',name,[type,side,x,y]] ['sq','x,y',kind or ''] ['pow',text,x,y] ['num',name,text] ['wait']; several at once = an array of them.
   SLIDES.id.more = the small print for the help pages. The id is the mode's id; worm, block and fog are the worlds' own twists. */
const SLIDESQ={
 worm:'<circle cx="50" cy="50" r="41" fill="#170826" stroke="#4dffa0" stroke-width="9"/><path d="M50 50c0-14 22-14 22 4s-34 24-42 2 18-40 40-32" fill="none" stroke="#4dffa0" stroke-width="5" stroke-linecap="round"/>',
 block:'<rect x="8" y="34" width="84" height="32" rx="5" fill="#ffe03a" stroke="#170826" stroke-width="5"/><path d="M20 36l16 28M42 36l16 28M64 36l16 28" stroke="#170826" stroke-width="9"/><path d="M20 66v22M80 66v22" stroke="#170826" stroke-width="8"/>',
 crack2:'<rect width="100" height="100" fill="#ffb02e"/><path d="M50 50L30 22 34 4M50 50l30-12 16 2M50 50l8 24-10 22M50 50L22 62 6 84M34 30l-22 6M60 72l24 12" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><path d="M50 50L30 22 34 4M50 50l30-12 16 2M50 50l8 24-10 22M50 50L22 62 6 84M34 30l-22 6M60 72l24 12" fill="none" stroke="#170826" stroke-width="5" stroke-linejoin="round"/>',
 crack1:'<rect width="100" height="100" fill="#ff5a2a"/><path d="M50 50L30 22 34 2M50 50l30-12 18 2M50 50l8 24-10 24M50 50L22 62 4 86M34 30L6 38M60 72l30 16M50 50l10-30 14-18M50 50L8 54M50 50l42 16M28 60l6 36" fill="none" stroke="#fff" stroke-width="11" stroke-linejoin="round"/><path d="M50 50L30 22 34 2M50 50l30-12 18 2M50 50l8 24-10 24M50 50L22 62 4 86M34 30L6 38M60 72l30 16M50 50l10-30 14-18M50 50L8 54M50 50l42 16M28 60l6 36" fill="none" stroke="#170826" stroke-width="7" stroke-linejoin="round"/>',
 hole:'<rect width="100" height="100" fill="#0d0418"/>',
 spike0:'<circle cx="50" cy="50" r="40" fill="#170826" stroke="#8a8194" stroke-width="7"/>',
 spike1:'<circle cx="50" cy="50" r="40" fill="#170826" stroke="#ff2d1e" stroke-width="9"/><path d="M28 62l6-16 6 16zM44 54l6-16 6 16zM60 62l6-16 6 16z" fill="#e3e6ee"/>',
 spike2:'<circle cx="50" cy="50" r="40" fill="#170826" stroke="#ff2d1e" stroke-width="9"/><path d="M16 74l13-62 13 62zM37 86l13-76 13 76zM58 74l13-62 13 62z" fill="#e3e6ee" stroke="#170826" stroke-width="4" stroke-linejoin="round"/>',
 med:'<circle cx="50" cy="50" r="42" fill="#fff" stroke="#170826" stroke-width="4"/><path d="M40 20h20v20h20v20H60v20H40V60H20V40h20z" fill="#e8352e"/>',
 claw:'<circle cx="50" cy="50" r="40" fill="none" stroke="#ff2d1e" stroke-width="7"/><path d="M30 26l9 48 5-46zM47 22l6 56 7-56zM66 28l-3 46 11-44z" fill="#ff2d1e"/>',
 shut:'<rect width="100" height="100" fill="#8e1f3c"/><path d="M0 50h100M50 0v100" stroke="#5c1027" stroke-width="5"/><rect x="6" y="32" width="88" height="36" rx="5" fill="#d3202c" stroke="#170826" stroke-width="5"/><text x="50" y="60" font-size="27" font-weight="700" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif">SHUT</text>',
 exit:'<rect width="100" height="100" fill="#59ff9a"/><rect x="6" y="32" width="88" height="36" rx="5" fill="#fff" stroke="#170826" stroke-width="5"/><text x="50" y="60" font-size="29" font-weight="700" text-anchor="middle" fill="#0c2a18" font-family="system-ui,sans-serif">EXIT</text>',
 dark:'<rect width="100" height="100" fill="#120624" opacity=".86"/>',
 go:'<circle cx="50" cy="50" r="20" fill="#3dff7c" stroke="#170826" stroke-width="5"/>',
 mark:'<circle cx="50" cy="50" r="42" fill="none" stroke="#e8352e" stroke-width="10"/><circle cx="50" cy="50" r="24" fill="none" stroke="#e8352e" stroke-width="9"/>',
 hit:'<rect x="4" y="4" width="92" height="92" fill="none" stroke="#ff2d1e" stroke-width="9"/>'};
const dk=(...a)=>Object.fromEntries(a.map(k=>[k,'dark']));
const SLIDES={
 normal:[
  {t:'Trap the other king and you win. That\u2019s the whole job!',w:5,h:4,on:{K:['k',1,2,0],R:['r',0,0,1],Q:['q',0,4,3]},go:[['to','Q',4,0],[['sq','2,0','hit'],['pow','CHECKMATE!',2,0]],['wait']]},
  {t:'Land on an enemy to bash it off the board. Lovely.',w:5,h:4,on:{N:['n',0,1,3],P:['p',1,2,1]},go:[[['gone','P'],['to','N',2,1],['pow','WALLOP!',2,1]],['wait']]},
  {t:'King in trouble? Drop everything and save him!',w:5,h:4,on:{K:['k',0,2,3],R:['r',1,0,0]},go:[[['to','R',2,0],['sq','2,3','hit'],['pow','CHECK!',2,3]],['wait'],[['to','K',3,3],['sq','2,3','']],['wait']]}],
 worm:[
  {t:'See those swirly holes? They\u2019re joined up!',w:5,h:4,sq:{'1,1':'worm','3,2':'worm'},on:{R:['r',0,1,3]},go:[['to','R',1,1],[['gone','R'],['pow','SLURP!',1,1]],[['add','R',['r',0,3,2]],['pow','POP!',3,2]],['wait']]},
  {t:'Stop on one and out you pop from the other. Ta-da!',w:5,h:4,sq:{'0,0':'worm','4,3':'worm'},on:{B:['b',0,2,2]},go:[['to','B',0,0],['gone','B'],[['add','B',['b',0,4,3]],['pow','TA-DA!',4,3]],['wait']]},
  {t:'Enemy parked on the other end? You land right on its head!',w:5,h:4,sq:{'1,2':'worm','3,1':'worm'},on:{R:['r',0,1,3],P:['n',1,3,1]},go:[['to','R',1,2],['gone','R'],[['gone','P'],['add','R',['r',0,3,1]],['pow','SPLAT!',3,1]],['wait']]}],
 block:[
  {t:'Fed up with someone charging at you? Shut the road!',w:5,h:4,on:{R:['r',1,2,0],K:['k',0,2,3]},go:[[['sq','2,2','block'],['pow','ROAD CLOSED!',2,2]],['wait']]},
  {t:'Nobody gets through. Not even you, so think on.',w:5,h:4,sq:{'2,2':'block'},on:{R:['r',1,2,0],K:['k',0,2,3]},go:[['to','R',2,1],[['pow','BONK!',2,1]],['to','R',2,0],['wait']]},
  {t:'It lasts one turn and you only get two. Don\u2019t waste them!',w:5,h:4,sq:{'2,2':'block'},on:{R:['r',1,2,0],K:['k',0,1,3]},go:[['wait'],[['sq','2,2',''],['pow','POOF!',2,2]],['to','R',2,3],['wait']]}],
 fog:[
  {t:'Who turned the lights out?! You only see right next to you.',w:5,h:4,sq:dk('0,0','1,0','2,0','3,0','4,0','0,1','4,1','0,2','4,2','0,3','4,3'),on:{N:['n',0,2,2],E:['eyes',1,0,0],F:['eyes',1,4,1]},go:[['wait'],['to','E',1,0],['wait']]},
  {t:'Eyes in the dark? That\u2019s an enemy. Could be anyone...',w:5,h:4,sq:dk('0,0','1,0','2,0','3,0','4,0','0,1','1,1','2,1','3,1','4,1','0,2','4,2','0,3','4,3'),on:{P:['p',0,2,3],E:['eyes',1,2,0]},go:[['to','E',2,1],['pow','GULP!',2,1],['wait']]},
  {t:'Creep closer and you\u2019ll see who it is. Uh-oh.',w:5,h:4,sq:dk('0,0','1,0','2,0','3,0','4,0','0,1','1,1','2,1','3,1','4,1','0,2','4,2','0,3','4,3'),on:{P:['p',0,2,3],E:['eyes',1,1,1]},go:[[['to','P',2,2],['sq','1,1',''],['sq','2,1',''],['sq','3,1',''],['gone','E'],['add','Q',['q',1,1,1]],['pow','UH-OH!',1,1]],['wait']]}],
 mate3:[
  {t:'Three turns. That\u2019s all you get. Tick tock!',w:5,h:4,on:{K:['k',1,3,0],R:['r',0,0,3],Q:['q',0,1,2]},go:[[['to','R',0,1],['pow','ONE!',0,1]],['to','K',2,0],[['to','Q',1,1],['pow','TWO!',1,1]],['to','K',3,0],['wait']]},
  {t:'Keep shouting CHECK so the king has to keep running!',w:5,h:4,on:{K:['k',1,2,0],R:['r',0,0,3],Q:['q',0,4,2]},go:[[['to','R',0,0],['sq','2,0','hit'],['pow','CHECK!',2,0]],[['to','K',2,1],['sq','2,0','']],['wait']]},
  {t:'Trap him by turn three or he gets away laughing.',w:5,h:4,on:{K:['k',1,2,0],R:['r',0,0,1],Q:['q',0,4,3]},go:[[['to','Q',4,0],['sq','2,0','hit'],['pow','THREE! GOT HIM!',2,0]],['wait']]}],
 pawn:[
  {t:'The little ones are the heroes today. Only a pawn can win it!',w:5,h:4,on:{P:['p',0,1,2],P2:['p',0,2,2],P3:['p',0,3,2],Q:['q',0,2,3]},go:[['pow','HOORAY!',2,2],['wait']]},
  {t:'Get one to the far side and you\u2019ve won. Run, little one!',w:5,h:4,on:{P:['p',0,1,3],R:['r',1,4,1]},go:[['to','P',1,2],['to','P',1,1],[['to','P',1,0],['pow','MADE IT!',1,0]],['wait']]},
  {t:'Or trap the king with a pawn. Nobody else is allowed to!',w:5,h:4,on:{K:['k',1,0,0],R:['r',0,1,3],P:['p',0,1,2],N:['n',0,2,2]},go:[[['to','P',1,1],['sq','0,0','hit'],['pow','BY A PAWN!',1,1]],['wait']]}],
 assassin:[
  {t:'Psst. One of yours is secretly marked. Don\u2019t let on!',w:5,h:4,sq:{'1,3':'mark'},on:{N:['n',0,1,3],R:['r',0,0,3],B:['b',0,3,3]},go:[['pow','SHHH!',1,3],[['sq','1,3','']],['wait']]},
  {t:'Lose that one and it\u2019s all over. Look after it!',w:5,h:4,sq:{'1,3':'mark'},on:{N:['n',0,1,3],R:['r',1,1,0]},go:[[['to','R',1,3],['gone','N'],['pow','NOOO!',1,3]],['wait']]},
  {t:'They\u2019ve got one as well. Work out who it is and bash it!',w:5,h:4,on:{B:['b',1,3,0],R2:['r',1,4,0],N2:['n',1,1,0],Q:['q',0,0,3]},go:[[['to','Q',3,0],['gone','B'],['sq','3,0','mark'],['pow','GOT YOU!',3,0]],['wait']]}],
 mob:[
  {t:'One king against a whole mob. That\u2019s hardly fair!',w:5,h:4,on:{K:['k',0,2,3],Q:['q',0,1,3],A:['p',1,0,0],B:['p',1,1,0],C:['n',1,2,0],D:['p',1,3,0],E:['r',1,4,0]},go:[[['to','A',0,1],['pow','CHARGE!',2,0]],['wait']]},
  {t:'The mob has to trap the king. They don\u2019t even have one!',w:5,h:4,on:{K:['k',0,2,3],A:['r',1,0,0],B:['r',1,4,1],C:['p',1,2,0]},go:[['to','B',4,2],[['to','A',0,3],['sq','2,3','hit'],['pow','TRAPPED!',2,3]],['wait']]},
  {t:'The king\u2019s side has to flatten every last one of them.',w:5,h:4,on:{Q:['q',0,0,3],K:['k',0,2,3],A:['p',1,0,1],B:['p',1,2,1]},go:[[['to','Q',0,1],['gone','A'],['pow','ONE!',0,1]],[['to','Q',2,1],['gone','B'],['pow','ALL GONE!',2,1]],['wait']]}],
 spikes:[
  {t:'Nice quiet holes in the floor. What could go wrong?',w:5,h:4,sq:{'1,1':'spike0','3,2':'spike0'},on:{N:['n',0,2,3]},go:[['to','N',1,1],['wait']]},
  {t:'When they rumble, GET OFF! You\u2019ve got one turn.',w:5,h:4,sq:{'1,1':'spike1','3,2':'spike1'},on:{N:['n',0,1,1]},go:[['pow','RUMBLE!',3,2],['to','N',2,3],[['sq','1,1','spike2'],['sq','3,2','spike2'],['pow','PHEW!',2,3]],['wait']]},
  {t:'Too slow? OUCH! And nobody can cross while they\u2019re up.',w:5,h:4,sq:{'1,1':'spike1','3,2':'spike1'},on:{P:['p',1,3,2],R:['r',0,1,3]},go:[[['sq','1,1','spike2'],['sq','3,2','spike2'],['gone','P'],['pow','OUCH!',3,2]],['to','R',1,2],['wait'],[['sq','1,1','spike0'],['sq','3,2','spike0']]]}],
 crumble:[
  {t:'Uh-oh. Whose idea was it to play up here?',w:5,h:4,on:{N:['n',0,2,2],P:['p',1,4,1]},go:[[['sq','0,0','crack2'],['sq','4,1','crack2'],['num','P','2'],['pow','CRACK!',4,1]],['wait']]},
  {t:'Cracked squares count down. Two... one...',w:5,h:4,sq:{'0,0':'crack2','4,1':'crack2'},on:{N:['n',0,2,2],P:['p',1,4,1]},go:[['num','P','2'],['wait'],[['sq','0,0','crack1'],['sq','4,1','crack1'],['num','P','1']],['wait']]},
  {t:'Then WHOOPS, down they go! So don\u2019t be standing there.',w:5,h:4,sq:{'0,0':'crack1','4,1':'crack1'},on:{N:['n',0,2,2],P:['p',1,4,1]},go:[['num','P','1'],[['sq','0,0','hole'],['sq','4,1','hole'],['gone','P'],['pow','WHOOPS!',4,1]],['wait']]}],
 plague:[
  {t:'Achoo! Someone\u2019s poorly. Stop next to them and you catch it!',w:5,h:4,on:{P:['p',1,1,1],N:['n',0,4,2]},go:[['num','P','5'],['to','N',2,1],[['num','N','4'],['pow','ATISHOO!',2,1]],['wait']]},
  {t:'The green number is how many turns they\u2019ve got left. Yikes.',w:5,h:4,on:{P:['p',1,2,1]},go:[['num','P','3'],['num','P','2'],['num','P','1'],[['gone','P'],['pow','BLEUGH!',2,1]],['wait']]},
  {t:'Quick, get to the medicine square. All better!',w:5,h:4,sq:{'3,1':'med'},on:{R:['r',0,3,3]},go:[['num','R','2'],[['to','R',3,1],['num','R','']],['pow','ALL BETTER!',3,1],['wait']]},
  {t:'Feeling mean? Tap your sick one twice and sneeze on everybody!',w:5,h:4,on:{P:['p',0,2,2],A:['n',1,1,1],B:['r',1,3,1]},go:[['num','P','3'],[['pow','ACHOO!',2,2],['num','A','4'],['num','B','4']],['wait']]}],
 zombie:[
  {t:'Bash an enemy piece... and it\u2019s not over!',w:5,h:4,on:{N:['n',0,1,3],P:['p',1,2,1]},go:[[['gone','P'],['to','N',2,1],['pow','WALLOP!',2,1]],['wait']]},
  {t:'Up it gets! Only now it\u2019s YOUR zombie.',w:5,h:4,on:{N:['n',0,2,1]},go:[[['add','Z',['z',0,1,3,'p',1]],['pow','BRAAAINS!',1,3]],['wait']]},
  {t:'It\u2019s slow, mind. One square at a time. Braaains...',w:5,h:4,on:{Z:['z',0,0,3,'p',1],K:['k',1,4,0]},go:[['to','Z',1,2],['to','Z',2,2],['to','Z',3,1],['wait']]},
  {t:'Bash it again and it stays down. Probably.',w:5,h:4,on:{Z:['z',0,2,2,'p',1],R:['r',1,2,0]},go:[[['gone','Z'],['to','R',2,2],['pow','STAY DOWN!',2,2]],['wait']]}],
 maze:[
  {t:'Get your king to the EXIT and leg it! First one out wins.',w:5,h:4,sq:{'0,1':'exit'},on:{K:['k',0,2,2],W:['wall',0,2,1],W2:['wall',0,3,2]},go:[['to','K',1,2],[['to','K',0,1],['pow','FREEDOM!',0,1]],['wait']]},
  {t:'The door\u2019s shut for eight turns though. Typical.',w:5,h:4,sq:{'0,1':'shut'},on:{K:['k',0,1,2],W:['wall',0,2,1],W2:['wall',0,3,2]},go:[['wait'],[['sq','0,1','exit'],['pow','DOOR\u2019S OPEN!',0,1]],['wait']]},
  {t:'And the walls MOVE! Arrows say where, numbers say when.',w:5,h:4,on:{K:['k',0,1,3],W:['wall',0,1,1,1],W2:['wall',0,3,1,-1]},go:[[['num','W','2'],['num','W2','2']],[['num','W','1'],['num','W2','1']],[['to','W',2,1],['to','W2',3,2],['num','W',''],['num','W2',''],['pow','RUMBLE!',2,1]],['wait']]},
  {t:'Oh, and there\u2019s a beast. It eats whoever\u2019s on its claw mark!',w:5,h:4,sq:{'3,2':'claw'},on:{B:['beast',1,3,1],P:['p',1,3,2],K:['k',0,1,3]},go:[['wait'],[['to','B',3,2],['gone','P'],['sq','3,2',''],['pow','CHOMP!',3,2]],['wait']]}],
 lose:[
  {t:'Everything\u2019s backwards! Lose ALL your pieces to win.',w:5,h:4,on:{R:['r',0,1,3],P:['n',1,0,0]},go:[['to','R',1,2],[['gone','R'],['to','P',1,2],['pow','YES! I LOST!',1,2]],['wait']]},
  {t:'If you can take something, you have to. Sorry!',w:5,h:4,on:{B:['b',0,0,3],P:['p',1,2,1]},go:[['sq','2,1','hit'],[['gone','P'],['to','B',2,1],['sq','2,1',''],['pow','OH NO!',2,1]],['wait']]},
  {t:'So leave your bits lying about and make THEM grab it.',w:5,h:4,on:{Q:['q',0,2,3],P:['p',1,1,1]},go:[['to','Q',2,2],[['gone','Q'],['to','P',2,2],['pow','TEE HEE!',2,2]],['wait']]}],
 swap:[
  {t:'Everyone\u2019s forgotten how they move. What a muddle!',w:5,h:4,on:{R:['r',0,1,3],B:['b',0,3,3]},go:[['pow','ERM...',1,3],['pow','WHO AM I?',3,3],['wait']]},
  {t:'Rooks go slanty. Bishops go straight. Obviously.',w:5,h:4,on:{R:['r',0,0,3],B:['b',0,4,3]},go:[['to','R',2,1],['to','B',4,0],['wait']]},
  {t:'Queens hop like knights, and knights zoom about like queens!',w:5,h:4,on:{Q:['q',0,1,3],N:['n',0,4,3]},go:[[['to','Q',2,1],['pow','BOING!',2,1]],[['to','N',4,0],['pow','WHEEE!',4,0]],['to','N',0,0],['wait']]},
  {t:'Lost? The badge shows how each one moves today.',w:5,h:4,on:{R:['r',0,1,2],Q:['q',0,3,2]},go:[['wait'],['wait']]}]};
/* The small print, for the help pages */
Object.entries({normal:'If a king can\u2019t move but nobody\u2019s attacking him, it\u2019s a draw and everyone has tea. Pawns can go two squares on their first go, and one that reaches the far side turns into a queen. The king can also hide behind a rook: move him two squares towards it, as long as neither has moved yet.',
 worm:'You have to stop on the wormhole. Just whizzing over the top does nothing. If one of your own pieces is sitting on the other end, you stay where you are.',
 block:'Tap Block, then an empty square. Putting up a roadblock doesn\u2019t use up your go. It comes down when your next turn starts.',
 fog:'The computer can\u2019t see in the dark either, so no cheating. Your king still shouts if he\u2019s in check.',
 mate3:'The king\u2019s side wins if he\u2019s still standing after your third turn. Always on the small board.',
 pawn:'Your other pieces can help, they just can\u2019t finish it. If all the pawns get bashed, it\u2019s a draw.',
 assassin:'It\u2019s always a knight, bishop or rook. Forgotten which? There\u2019s a button for that. Trapping the king still wins too.',
 mob:'If the mob can\u2019t move, the king\u2019s side wins. If the king can\u2019t move at all, the mob wins.',
 spikes:'Round and round it goes: one turn asleep, one turn rumbling, one turn up. Kings have to get off before the spikes come up.',
 crumble:'The first cracks show up after four turns, and then squares drop every two turns. Nobody can stand on a hole or slide across one.',
 plague:'A freshly sneezed-on piece has four turns left. A poorly king won\u2019t die, but he can\u2019t bash anyone until he\u2019s better. Two sick pieces start the game, one each.',
 zombie:'Your zombie gets up on the square your piece came from, and can go any way it likes. Trap the king to win, as usual. Zombies that get bashed really do stay down.',
 maze:'Only kings fit through the door, and not if an enemy is aiming at it. Walls slide every four turns unless something\u2019s in the way. Nobody can bash the beast. You can still win by trapping the king.',
 lose:'Kings are nothing special today, so nobody shouts check. If you can\u2019t move at all, you win!',
 swap:'Kings and pawns still remember what they\u2019re doing. Trap the king to win, as usual.'}).forEach(([k,v])=>SLIDES[k].more=v);
/* Which slides belong to a game, if any */
const slideId=g=>g&&g.md==='maze'&&optOf(g)&&g.mode!=='home'?'runner':!g||['home','lesson','case','watch'].includes(g.mode)?'':g.md&&g.md!=='normal'?SLIDES[g.md]?g.md:'':g.fog?'fog':g.md==='normal'||g.shape&&roomy(g)&&g.w%3===0?EXSEE(g)[0]||'':['worm','block','fog','worm'][g.w]||'';
const TWIST={runner:['Maze: Runner version','Forget the king! Get your runner out'],worm:['Wormholes','In on one side, out on the other'],block:['Roadblocks','Shut a square for a turn'],fog:['Fog of war','Who turned the lights out?'],shape:['Odd-shaped boards','There’s a bit missing!'],floors:['Two Floors','Mind the lift doors'],tricks:['Army tricks','One sneaky trick each'],mytricks:['New here? Quick look!',''],missions:['Secret missions','Do the job, win a goody'],crates:['Supply crates','Help for whoever’s losing']};
const slideName=id=>TWIST[id]?.[0]||modeOf(id)?.n||id;
/* Little pictures of the real figures, seen from the playing camera. Made when first needed, then kept */
const minis={};function mini(t,s,lt,ls){const key=[t,s,lt||'',ls??'',W,foe||''].join();if(minis[key])return minis[key];
 if(t==='eyes')return minis[key]='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 162"><g fill="#ffe23a"><ellipse cx="47" cy="92" rx="15" ry="11"/><ellipse cx="83" cy="92" rx="15" ry="11"/></g><g fill="#120c05"><circle cx="49" cy="93" r="6"/><circle cx="81" cy="93" r="6"/></g></svg>');
 const sc=new T.Scene,l=new T.DirectionalLight(0xffffff,.85),g=new T.Group,w=260,h=324;l.position.set(-3,6,6);sc.add(new T.HemisphereLight(0xffffff,0x9a7ad0,.75),l);
 if(t==='wall')g.add(junkWall(lt===undefined?0:1));else if(t==='beast')g.add(beastFigure());
 else{const was=view;const o=miniPiece({t,s,lt,ls});view=0;g.add(o);g.rotation.y=rest(s);view=was}
 sc.add(g);const c=new T.OrthographicCamera(-.65,.65,.81,-.81,.1,40);c.position.set(0,6,6.4);c.lookAt(0,.36,0);
 const rt=new T.WebGLRenderTarget(w*2,h*2);rt.texture.encoding=T.sRGBEncoding;const col=R.getClearColor(new T.Color),al=R.getClearAlpha();R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(sc,c);const px=new Uint8Array(w*h*16);R.readRenderTargetPixels(rt,0,0,w*2,h*2,px);R.setRenderTarget(null);R.setClearColor(col,al);rt.dispose();
 const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=w*2;a.height=h*2;b.width=w;b.height=h;const x=a.getContext('2d'),I=x.createImageData(w*2,h*2);for(let y=0;y<h*2;y++)I.data.set(px.subarray((h*2-1-y)*w*8,(h*2-y)*w*8),y*w*8);x.putImageData(I,0,0);b.getContext('2d').drawImage(a,0,0,w,h);return minis[key]=b.toDataURL('image/png')}
function miniPiece(p){const keep=new Map(objs),o=makePiece({...p,id:'mini'},0),g=new T.Group;dyn.remove(o.g,o.bd);objs.clear();keep.forEach((v,k)=>objs.set(k,v));o.inn.position.set(0,0,0);o.g.position.set(0,0,0);o.g.rotation.set(0,0,0);g.add(o.g);return g}
const tags={};const miniBadge=(t,s)=>{const k=t+s+W+(foe||'');if(tags[k])return tags[k];const b=badge(t,s,s?'#ff3fb0':'#2aa8ff'),u=b.material.map.image.toDataURL();b.material.map.dispose();b.material.dispose();return tags[k]=u};
/* One slide, looping on a little board. Returns a way to stop it */
function playSlide(box,S1,id){let dead=false,timers=[];const w=S1.w||5,h=S1.h||4,P={},Q={},still=calm.matches||!set.anim;box.innerHTML='';const up=.42;box.style.aspectRatio=`${w}/${h+up}`;box.classList.toggle('still',still);
 const pct=(v,n)=>(v/n*100)+'%',Y=y=>pct(y+up,h+up),cell=(x,y,c)=>{const e=document.createElement('i');e.className=c;e.style.cssText=`left:${pct(x,w)};top:${Y(y)};width:${pct(1,w)};height:${pct(1,h+up)}`;return e};
 const D=LOOKS[lookId(W)]||LOOKS.scrap,hex=n=>'#'+n.toString(16).padStart(6,'0');for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=cell(x,y,'t');e.style.background=hex(D.tiles[(x+y)%2]);box.append(e)}
 const sq=(k,v)=>{Q[k]?.remove();delete Q[k];if(v){const[x,y]=k.split(',').map(Number),e=cell(x,y,'s');e.innerHTML=`<svg viewBox="0 0 100 100">${SLIDESQ[v]||''}</svg>`;box.append(e);Q[k]=e}};
 const put=(e,x,y)=>{e.style.left=pct(x,w);e.style.top=Y(y);e.style.zIndex=10+y},add=(n,[t,s,x,y,a,b])=>{P[n]?.remove();const e=cell(x,y,'p'),m=new Image;m.alt='';m.src=mini(t,s,a,b);if(t==='z')m.style.filter='brightness(1.7) saturate(1.3)';e.append(m);put(e,x,y);
  if(t==='wall'&&a){const r=document.createElement('u');r.textContent=a>0?'\u279c':'\u2b07';e.append(r)}else if('pnbrqkz'.includes(t)){const g=new Image;g.className='b';g.alt='';g.src=miniBadge(id==='swap'?SWAP[t]:t,s);e.append(g)}box.append(e);P[n]=e};
 const act=a=>{const[k,n,x,y]=a;if(k==='to')P[n]&&put(P[n],x,y);else if(k==='gone'){const e=P[n];if(e){delete P[n];e.classList.add('gone');timers.push(setTimeout(()=>e.remove(),still?0:420))}}else if(k==='add')add(n,x),P[n].classList.add('new');else if(k==='sq')sq(n,x);
  else if(k==='num'){const e=P[n];if(!e)return;e.querySelector('em')?.remove();if(x){const m=document.createElement('em');m.textContent=x;if(x==='1')m.className='last';e.append(m)}}
  else if(k==='pow'){box.querySelector('b')?.remove();const b=document.createElement('b');b.textContent=n;b.style.cssText=`left:${Math.max(24,Math.min(76,(x+.5)/w*100))}%;top:${Math.max(9,(y+up-.05)/(h+up)*100)}%;font-size:${n.length>11?22:28}px`;box.append(b);const bw=b.offsetWidth/2+8,cw=box.clientWidth;b.style.left=Math.max(bw,Math.min(cw-bw,(x+.5)/w*cw))+'px';timers.push(setTimeout(()=>b.remove(),1500))}};
 const reset=()=>{for(const n in P)P[n].remove(),delete P[n];for(const k in Q)sq(k,'');box.querySelectorAll('.p,b').forEach(e=>e.remove());for(const k in S1.sq||{})sq(k,S1.sq[k]);for(const n in S1.on||{})add(n,S1.on[n])};
 const later=(f,ms)=>timers.push(setTimeout(()=>!dead&&f(),ms));
 const run=()=>{timers=[];reset();let i=0;const step=()=>{const s=S1.go?.[i++];if(!s)return later(run,700);(Array.isArray(s[0])?s:[s]).forEach(act);later(step,950)};later(step,850)};run();
 return()=>{dead=true;timers.forEach(clearTimeout)}}
/* The panel: shown before the first game of a kind, from the ? button, and from the help pages */
let SL=null;
function openSlides(id,end,word='Got it!',skip=''){SL={id,n:0,end,word,stop:null,foe,w:W};if(!objs.size||!SLIDES[id])return end();$('slh').textContent=slideName(id);$('slx').textContent=skip||'Close';const m=$('slm');m.textContent=SLIDES[id].more||'';m.hidden=!!skip;show('slides');drawSlide()}
function drawSlide(){const A=SLIDES[SL.id],s=A[SL.n],last=SL.n===A.length-1;SL.stop?.();SL.stop=playSlide($('slb'),s,SL.id);$('slt').textContent=s.t;$('sln').innerHTML=A.map((_,i)=>`<i${i===SL.n?' class="on"':''}></i>`).join('');$('sln').setAttribute('aria-label',`Slide ${SL.n+1} of ${A.length}`);$('slp').disabled=!SL.n;$('slg').textContent=last?SL.word:'Next'}
function endSlides(){const s=SL;if(!s)return;SL=null;s.stop?.();$('slb').innerHTML='';s.end()}
const turnSlide=d=>{if(!SL)return;const n=SL.n+d;if(n<0)return;if(n>=SLIDES[SL.id].length)return endSlides();SL.n=n;snd('tap');drawSlide()};
$('slg').onclick=()=>{audio();turnSlide(1)};$('slp').onclick=()=>{audio();turnSlide(-1)};$('slx').onclick=()=>{audio();endSlides()};
{let x0=null;const b=$('slb');b.addEventListener('pointerdown',e=>x0=e.clientX);b.addEventListener('pointerup',e=>{if(x0===null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>40){if(d>0||SL.n<SLIDES[SL.id].length-1)turnSlide(d<0?1:-1)}})}
addEventListener('keydown',e=>{if(screen!=='slides')return;if(e.key==='Escape')endSlides();else if(e.key==='ArrowRight'&&SL.n<SLIDES[SL.id].length-1)turnSlide(1);else if(e.key==='ArrowLeft')turnSlide(-1)});
/* ---- How-it-works slides for the extras ---- */
Object.assign(SLIDESQ,{liftA:'<rect width="100" height="100" fill="#ffe03a" stroke="#170826" stroke-width="7"/><path d="M50 14l30 34H62v38H38V48H20z" fill="#170826"/>',liftB:'<rect width="100" height="100" fill="#ffe03a" stroke="#170826" stroke-width="7"/><path d="M50 86l30-34H62V14H38v38H20z" fill="#170826"/>',
 wet:'<rect width="100" height="100" fill="#1f8fd6"/><path d="M12 34q10-14 20 0t20 0M44 66q10-14 20 0t20 0" fill="none" stroke="#bfeaff" stroke-width="7" stroke-linecap="round"/>',
 cust:'<ellipse cx="50" cy="52" rx="40" ry="30" fill="#ffe14a" stroke="#170826" stroke-width="5"/><circle cx="50" cy="30" r="8" fill="#ff2d5e"/>',boom:'<circle cx="50" cy="50" r="40" fill="none" stroke="#170826" stroke-width="16"/><circle cx="50" cy="50" r="40" fill="none" stroke="#ffd400" stroke-width="9"/><circle cx="50" cy="50" r="13" fill="#ffd400" stroke="#170826" stroke-width="4"/>',
 pots:'<circle cx="50" cy="50" r="43" fill="#b9c6d2" stroke="#170826" stroke-width="5"/><circle cx="50" cy="50" r="28" fill="none" stroke="#5b6b78" stroke-width="5"/>',box:'<rect x="12" y="18" width="76" height="68" rx="5" fill="#a56e3c" stroke="#170826" stroke-width="5"/><path d="M12 42h76M50 18v68" stroke="#6b4526" stroke-width="8"/>'});
const TRKS={
 nitro:{t:'Nitro! One of yours gets two goes in a row. Hold on tight!',w:5,h:4,on:{R:['r',0,0,3],P:['p',0,1,2]},go:[[['to','R',0,1],['pow','NITRO!',0,1]],['to','R',4,1],['wait']]},
 shove:{t:'Big Shove! Barge an enemy back a square. Rude, but it works.',w:5,h:4,on:{R:['r',0,1,2],N:['n',1,2,2]},go:[[['to','N',3,2],['pow','OI! BUDGE!',2,2]],['wait']]},
 swap:{t:'Lane Swap! Two of yours trade places. After you! No, after you!',w:5,h:4,on:{R:['r',0,0,3],B:['b',0,3,1]},go:[[['to','R',3,1],['to','B',0,3],['pow','AFTER YOU!',2,2]],['wait']]},
 armour:{t:'Scrap Armour! Pans on. Nobody can take it for two turns.',w:5,h:4,on:{N:['n',0,2,2],R:['r',1,2,0]},go:[[['sq','2,2','pots'],['pow','CLONK!',2,2]],['to','R',2,1],[['to','R',2,0],['pow','BONK!',2,1]],['wait']]},
 squires:{t:'Forward, Squires! Up to three pawns march at once.',w:5,h:4,on:{A:['p',0,1,3],B:['p',0,2,3],C:['p',0,3,3]},go:[[['to','A',1,2],['to','B',2,2],['to','C',3,2],['pow','FORWARD!',2,2]],['wait']]},
 walk:{t:'Walk Through Walls! Float past everyone to an empty square.',w:5,h:4,on:{R:['r',0,2,3],P:['p',0,2,2],Q:['p',1,2,1]},go:[[['to','R',2,0],['pow','\u2019SCUSE ME!',2,1]],['wait']]},
 grow:{t:'Grow Back! One of your lost pawns pops up again. Muddy, but fine.',w:5,h:4,on:{K:['k',0,2,3],A:['p',0,1,2],B:['p',0,3,2]},go:[['wait'],[['add','P',['p',0,2,2]],['pow','POP!',2,2]],['wait']]}};
const TRKRULE=[{t:'You get it once a game, after five turns. Use it instead of a move.',w:5,h:4,on:{K:['k',0,2,3],N:['n',0,1,2],P:['p',1,3,0]},go:[['pow','3... 2... 1...',2,1],['pow','READY!',2,1],['wait']]},{t:'It can\u2019t bash anyone or give check. Sneaky, not unfair!',w:5,h:4,on:{K:['k',1,2,0],R:['r',0,0,3]},go:[['sq','2,0','hit'],[['sq','2,0',''],['pow','NO CHANCE!',2,0]],['wait']]}];
Object.assign(SLIDES,{tricks:[...Object.values(TRKS),...TRKRULE],
 missions:[
  {t:'Psst! Three secret jobs, just for you. Finish one, win a goody.',w:5,h:4,on:{B:['b',0,0,3],K:['k',1,3,0]},go:[[['to','B',1,2],['sq','3,0','hit'],['pow','JOB DONE!',1,2]],['wait']]},
  {t:'Custard drone! Splat an enemy and they miss a go wiping it off.',w:5,h:4,on:{N:['n',1,2,1],P:['p',0,2,3]},go:[[['sq','2,1','cust'],['pow','SPLAT!',2,1]],['wait'],['sq','2,1','']]},
  {t:'Parachute! A lost knight or bishop drops back in. Hello again!',w:5,h:4,on:{K:['k',0,2,3],P:['p',0,2,2]},go:[['wait'],[['add','N',['n',0,1,3]],['pow','GERONIMO!',1,3]],['wait']]},
  {t:'Air strike! Anyone still there after their next go gets flattened.',w:5,h:4,on:{A:['p',1,1,1],B:['n',1,3,1]},go:[[['sq','1,1','boom'],['sq','2,1','boom'],['sq','3,1','boom'],['pow','RUN!',2,1]],['to','B',4,3],[['gone','A'],['sq','1,1','cust'],['sq','2,1','cust'],['sq','3,1','cust'],['pow','SPLAT!',2,1]],['wait']]}],
 crates:[
  {t:'Getting hammered? Help is on its way. Look up!',w:5,h:4,on:{K:['k',0,2,3],Q:['q',1,1,0],R:['r',1,3,0]},go:[['wait'],[['sq','0,3','box'],['pow','THUD!',0,3]],['wait']]},
  {t:'There\u2019s one of your lost pieces in there. Back in the game!',w:5,h:4,sq:{'0,3':'box'},on:{K:['k',0,2,3],Q:['q',1,1,0],R:['r',1,3,0]},go:[['wait'],[['sq','0,3',''],['add','N',['n',0,0,3]],['pow','MISSED ME?',0,3]],['wait']]},
  {t:'Only two crates a game, and whoever\u2019s losing gets them.',w:5,h:4,sq:{'1,2':'box','3,2':'box'},on:{},go:[['wait'],['sq','1,2',''],['sq','3,2',''],['pow','ALL GONE!',2,2],['wait']]}],
 shape:[
  {t:'There\u2019s a bit missing! Nobody can stand there or slide across.',w:5,h:4,sq:{'2,1':'hole','2,2':'hole'},on:{R:['r',0,0,2]},go:[['to','R',1,2],['pow','WHOA!',1,2],['wait']]},
  {t:'Knights don\u2019t care. Up and over they go!',w:5,h:4,sq:{'2,1':'hole','2,2':'hole'},on:{N:['n',0,1,2]},go:[[['to','N',3,1],['pow','WHEEE!',3,1]],['wait']]},
  {t:'Pawn stuck at the edge? It can shuffle round the corner.',w:5,h:4,sq:{'2,1':'hole','2,2':'hole'},on:{P:['p',0,2,3]},go:[['wait'],['to','P',1,2],['to','P',1,1],['wait']]}],
 floors:[
  {t:'Two floors, two lifts. Mind the doors!',w:5,h:4,sq:{'2,0':'hole','2,1':'hole','2,2':'hole','2,3':'hole','0,1':'liftA','3,1':'liftB'},on:{R:['r',0,0,3]},go:[['to','R',0,1],[['gone','R'],['pow','DING!',0,1]],[['add','R',['r',0,3,1]],['pow','GOING UP!',3,1]],['wait']]},
  {t:'Somebody in the way up there? You land right on them!',w:5,h:4,sq:{'2,0':'hole','2,1':'hole','2,2':'hole','2,3':'hole','1,2':'liftA','4,2':'liftB'},on:{B:['b',0,0,3],P:['p',1,4,2]},go:[['to','B',1,2],['gone','B'],[['gone','P'],['add','B',['b',0,4,2]],['pow','SORRY!',4,2]],['wait']]},
  {t:'Same job as ever. Find the king, wherever he\u2019s hiding!',w:5,h:4,sq:{'2,0':'hole','2,1':'hole','2,2':'hole','2,3':'hole'},on:{K:['k',1,1,0],R:['r',0,0,3],Q:['q',0,4,3]},go:[[['to','R',0,0],['sq','1,0','hit'],['pow','GOT HIM!',1,0]],['wait']]}]});
SLIDES.missions.more='The easy jobs win a roadblock, or a spy drone in the fog. Those two are free: you still get your move. Everything else takes your turn. Air strikes and custard never touch a king.';SLIDES.crates.more='A crate drops when you\u2019re five points or more behind for two turns running. Pawn 1, knight or bishop 3, rook 5, queen 9. Eight or more behind and it\u2019s a rook. You\u2019ll always have lost more than you get back, so no throwing pieces away!';
const EXSEE=g=>!roomy(g)||g.mode==='watch'?[]:[g.shape==='floors'?'floors':['doughnut','hourglass','islands'].includes(g.shape)?'shape':'',exOf(g).ab&&'tricks',exOf(g).mi&&'missions',exOf(g).cr&&'crates'].filter(Boolean);
// Before a first game with new extras: one slide for each, and the two tricks you are about to meet. The rest is in the help pages
function exFirst(g){const L=EXSEE(g).filter(k=>!(set.how=set.how||{})[k]);if(!L.length)return'';for(const k of L)set.how[k]=1;store.put();const A=[0,1].map(i=>TRICKS[armyId(g.w,i,g.army)]);if(g.mode==='ai'&&g.side)A.reverse();
 SLIDES.mytricks=L.flatMap(k=>k==='tricks'?[...new Set(A)].map(k=>TRKS[k]).filter(Boolean).concat(TRKRULE[0]):SLIDES[k].slice(0,1));return'mytricks'}
/* The ? beside the message, for a reminder in the middle of a game */
const drawAsk=()=>{$('askb').hidden=!slideId(G)||G.mode==='home'};
$('askb').onclick=()=>{audio();openSlides(slideId(G),()=>{show('');cv.focus({preventScroll:true})},'Back to the game')};
/* Help for everything, under Learn. A new mode with SLIDES turns up here by itself */
function openModes(){audio();const ids=['normal','worm','block','fog',...MODES.map(m=>m.id).filter(i=>i&&i!=='normal'&&SLIDES[i]&&isOut(i)).flatMap(i=>i==='maze'?[i,'runner']:i),'shape','floors','tricks','missions','crates'];$('modl').innerHTML=ids.map(i=>`<button data-i="${i}"><b>${slideName(i)}</b><span>${TWIST[i]?.[1]||modeOf(i).d}</span></button>`).join('');show('howall')}
$('gomodes').onclick=openModes;$('modback').onclick=()=>{audio();openLessons()};$('modl').onclick=e=>{const b=e.target.closest('button');if(!b)return;audio();openSlides(b.dataset.i,()=>{const t=b.dataset.i;openModes();$('modl').querySelector(`[data-i="${t}"]`)?.focus()},'Got it!')};
addEventListener('keydown',e=>{if(e.key==='Escape'&&screen==='howall')$('modback').click()});

const PAUSED=['pause','set','how','look','idea','slides'];
/* Their turn: act out what has come in, or wait */
async function netNext(){const n=net;if(!n||G.mode!=='net'||busy||over||S.turn===G.side)return;n.inbox=n.inbox.filter(m=>m.game===G.game&&m.ply>=S.ply);const m=n.inbox.find(m=>m.ply===S.ply);if(!m)return netSay();const E=epoch;busy=true;buttons();
 while(PAUSED.includes(screen)){await hold(200);if(E!==epoch)return}
 if(m.q>=0){await placeBlock(m.q);if(E!==epoch)return}
 const mv=legal(S).find(x=>x.f===m.f&&x.t===m.to);if(!mv){busy=false;n.force=true;return dial(n)}
 await play(mv);if(E!==epoch)return;netSaw();next()}
const netSaw=()=>net&&chums.change(o=>o.saw[net.id]=[G.game,S.ply]);
function netSay(){if(!net||G.mode!=='net'||over||screen||busy)return;const mine=S.turn===G.side,o=net.here[1-net.seat];if(mine){if(sel<0&&!net.up)$('tip').textContent='No signal just now. You can still move, and it will be sent when you\u2019re back.';return}
 say(`Waiting for ${palName(pal(net.id))}`,!net.up?'No signal just now. Trying again.':net.owed?'Sending your move.':o?'They\u2019re here, looking at the board.':'They\u2019re away. Your game is kept, so you can leave and come back.')}
/* Called as the player's own move starts, so closing the game cannot lose it */
function netSend(m){const n=net;if(!n)return;owe(n,{t:'move',game:G.game,ply:S.ply,f:m.f,to:m.t,q:S.blk[S.turn]});chums.change(o=>o.saw[n.id]=[G.game,S.ply+1]);post1()}
function netAgain(){if(!net)return;if(!net.up)return say('No signal just now.');net.ws.send(JSON.stringify({t:'again',game:G.game}))}
$('giveup').onclick=()=>{const b=$('giveup');if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Give up and let them win?';setTimeout(()=>{b.dataset.sure='';b.textContent='Give up'},8000);return}b.dataset.sure='';b.textContent='Give up';show('');if(net&&net.up)net.ws.send(JSON.stringify({t:'quit',game:G.game}));else say('No signal just now.','Try again in a moment.')};

/* A friend's picture is one of the chess figures: six cars, then six orcs */
const faces={};function face(i){if(faces[i])return faces[i];const sc=new T.Scene,c=new T.PerspectiveCamera(26,1,.1,60),l=new T.DirectionalLight(0xffffff,.8),n0=U.neon.value,z=i>5?1:0,t='pnbrqk'[i%6];l.position.set(-3,6,6);sc.add(new T.HemisphereLight(0xffffff,0x9a7ad0,.75),l);U.neon.value=lin(0xff62c8);sc.background=lin([0x3b1a86,0x7a2f8f,0x1f6a7a][i%3]);
 const key='3'+t+z,M=cache[key]||(cache[key]=build[3](t,z)),b=new T.Group;b.add(M.body.clone());if(M.arm)b.add(M.arm.clone());b.rotation.y=.35;sc.add(b);const x=new T.Box3().setFromObject(b),h=x.max.y-x.min.y,y=(x.max.y+x.min.y)/2;c.position.set(0,y+.5,Math.max(h,.8)*2.7);c.lookAt(0,y,0);
 R.setPixelRatio(1);R.setSize(160,160,false);U.px.value=1;R.render(sc,c);const e=document.createElement('canvas');e.width=e.height=160;e.getContext('2d').drawImage(R.domElement,0,0);U.neon.value=n0;fit();return faces[i]=e.toDataURL('image/png')}
const faceOf=f=>`<img alt="" src="${face(f.pic)}">`;

/* The friends list */
const myMove=f=>f.game&&!f.game.over&&f.game.turn===f.game.side?1:0,gameName1=g=>g.md?gameName(g):WORLDS[g.w].tab;
const standing=f=>{const g=f.game;return!g?'Tap to play':chums.get().owed[f.id]?'Open it to send your move':gameName1(g.setup)+'. '+(g.over?g.over.win<0?'A draw':g.over.win===g.side?'You won':'They won':myMove(f)?'<strong>Your move</strong>':'Their move')};
let clubT=0,palId='';const fill=(b,h)=>{if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h}};
function drawFriends(){const o=chums.get(),v=o.key&&o.last;$('frme').hidden=$('fradd').hidden=!v;$('frstart').hidden=$('frmoved').hidden=$('frintro').hidden=!!v;if(!v){fill($('frl'),'');fill($('fra'),'');return}
 fill($('frme'),`${faceOf(v.me)}<div><b>${madeUp(v.me.name)}</b><span>That\u2019s you. Friend code ${spell(v.me.code)}</span></div>`);
 fill($('fra'),v.asks.map(f=>`<li>${faceOf(f)}<div><b>${madeUp(f.name)}</b><span>wants to be friends. Do you know them?</span></div><button data-yes="${f.id}">Yes</button><button data-no="${f.id}">No</button></li>`).join(''));
 fill($('frl'),[...v.friends].sort((a,b)=>myMove(b)-myMove(a)||!!b.game-!!a.game).map(f=>`<li><button data-id="${f.id}">${faceOf(f)}<div><b>${safeText(palName(f))}</b><span>${standing(f)}</span></div></button></li>`).join('')+v.sent.map(f=>`<li class="sent">${faceOf(f)}<div><b>${madeUp(f.name)}</b><span>Hasn\u2019t answered yet</span></div><button data-no="${f.id}">Cancel</button></li>`).join('')||'<li class="none">No friends yet. Add one with their code, or send them yours.</li>')}
const CLUB=['friend','pal','code','mine'];
async function refresh(){clearTimeout(clubT);if(!chums.get().key)return;const r=await tellServer('me');if(!CLUB.includes(screen))return;if(r.no==='key')return openFriends(whyNot(r));if(r.no)$('frn').textContent=whyNot(r);else if($('frn').textContent===WHYNOT.line)$('frn').textContent='';if(screen==='friend')drawFriends();else if(screen==='pal'){if(!pal(palId))return openFriends(WHYNOT.gone);drawPal()}clearTimeout(clubT);clubT=setTimeout(()=>CLUB.includes(screen)&&!document.hidden?refresh():0,6000)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&CLUB.includes(screen))refresh()});
function openFriends(note=''){hangUp();$('frn').textContent=note;drawFriends();show('friend');refresh()}
/* One request at a time, with its answer said on the screen it came from */
let asking=false;async function request(what,o,say1){if(asking)return{no:'wait'};asking=true;const r=await tellServer(what,o);asking=false;if(r.no==='key'){openFriends(whyNot(r));return r}$(say1).textContent=r.no?whyNot(r):'';return r}
/* Buttons that cannot be taken back need a second tap */
function sure(b,ask1,f){const was=b.textContent;b.onclick=()=>{audio();if(b.dataset.sure){delete b.dataset.sure;b.textContent=was;return f()}b.dataset.sure=1;b.textContent=ask1;setTimeout(()=>{if(b.dataset.sure){delete b.dataset.sure;b.textContent=was}},8000)}}
$('frback').onclick=home;$('frsame').onclick=()=>{audio();setupFor('pass')};$('frme').onclick=()=>{audio();openMine()};
$('frstart').onclick=async()=>{audio();const r=await request('start',{},'frn');if(!r.no){drawFriends();if(invited)takeInvite();else{refresh();$('frt').focus()}}};
$('fra').onclick=$('frl').onclick=async e=>{const b=e.target.closest('button');if(!b||asking)return;audio();const{id,yes,no}=b.dataset;if(id){const f=pal(id);if(f)f.game&&!f.game.over?openRoom(id):openPal(id);return}
 b.disabled=true;const r=await request(yes?'accept':'remove',{id:yes||no},'frn');b.disabled=false;if(screen==='friend')drawFriends();if(yes&&!r.no)$('frn').textContent=`You and ${palName(pal(yes))} are friends. Tap them to play.`};
const openRoom=id=>{audio();home();show('');say(`Finding your game with ${palName(pal(id))}`,'');ring(id)};

/* Adding someone */
function openCode(c=''){const v=pals();if(!v||!chums.get().key){invited=c||null;return openFriends(c?'A friend has sent you their code. First, get your own name.':'')}$('codem').textContent=spell(v.me.code);$('codet').value=c?spell(c):'';$('codesay').textContent=c?'This is the code your friend sent you.':'';show('code');refresh()}
$('fradd').onclick=()=>{audio();openCode()};$('codeback').onclick=()=>openFriends();$('codet').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')$('codego').click();if(e.key==='Escape')openFriends()};
$('codego').onclick=async()=>{audio();const c=$('codet').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==6){$('codesay').textContent='A friend code has six letters and numbers.';return}const n=pals().friends.length,r=await request('add',{code:c},'codesay');if(!r.no&&screen==='code')openFriends(r.friends.length>n?'You\u2019re friends now. Tap them to play.':'Asked. They\u2019ll see it when they open the game.')};
const inviteWords=v=>`Play me at Quirky Chess! ${SITE?`Tap to add me: ${SITE}/add/#${v.me.code}  or in`:'In'} the game, tap Play a friend, then Add a friend, and type my code ${spell(v.me.code)}. I\u2019m called ${madeUp(v.me.name)}.`;
$('codesend').onclick=async()=>{audio();const t=inviteWords(pals());try{if(window.quirkyShareText)await window.quirkyShareText(t);else if(navigator.share)await navigator.share({text:t});else throw 0}catch(e){if(e&&e.name==='AbortError')return;try{await navigator.clipboard.writeText(t);$('codesay').textContent='Copied. Paste it into a message to your friend.'}catch(x){$('codesay').textContent='Tell your friend the code above.'}}};

/* One friend */
function drawPal(){const f=pal(palId),g=f.game;fill($('palc'),`${faceOf(f)}<div><b>${madeUp(f.name)}</b><span>${standing(f).replace('Tap to play','No game yet')}</span></div>`);$('palh').textContent=palName(f);$('palgo').textContent=g?g.over?'Play again':'Open the game':'Play a game';$('palsee').hidden=!g||!g.over}
function openPal(id){if(!pal(id))return openFriends(WHYNOT.gone);palId=id;$('palnick').value=chums.get().nick[id]||'';$('palsay').textContent='';drawPal();show('pal');refresh()}
$('palback').onclick=()=>openFriends();$('palgo').onclick=()=>{const g=pal(palId)?.game;if(g&&!g.over)return openRoom(palId);audio();setupFor('net',pickG.md==='mate3'?{md:'normal',fog:false}:{})};$('palsee').onclick=()=>openRoom(palId);
$('palnick').oninput=()=>{const n=$('palnick').value.trim().slice(0,20);chums.change(o=>n?o.nick[palId]=n:delete o.nick[palId]);$('palh').textContent=palName(pal(palId))};$('palnick').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')$('palnick').blur();if(e.key==='Escape')openFriends()};
sure($('palout'),'Remove and end the game?',async()=>{const n=palName(pal(palId)),r=await request('remove',{id:palId},'palsay');if(!r.no)openFriends(`${n} is off your list.`)});
sure($('palblock'),'Block them?',async()=>{const n=palName(pal(palId)),r=await request('block',{id:palId},'palsay');if(!r.no)openFriends(`${n} is blocked and can\u2019t ask again. You have a new friend code, so the old one won\u2019t work.`)});
async function newRoom(){const b=$('begin'),g=pickG,id=palId;b.textContent='Starting\u2026';const r=await request('play',{id,setup:{w:g.w,md:g.md||'',big:bigOf(g),mix:!!g.mix,fog:!!g.fog,army:g.army},side:g.side},'setsay');b.textContent='Start the game';$('setsay').hidden=!r.no;if(!r.no&&screen==='setup')openRoom(id)}

/* Your own card */
function drawMine(){const v=pals();$('mineh').textContent=madeUp(v.me.name);fill($('minep'),Array.from({length:12},(_,i)=>`<button data-pic="${i}" aria-label="${(i>5?'Orc ':'Car ')+KIND['pnbrqk'[i%6]]}" aria-pressed="${v.me.pic===i}"><img alt="" src="${face(i)}"></button>`).join(''));$('minec').textContent=`Your friend code is ${spell(v.me.code)}.`;$('mineblh').hidden=!v.blocked.length;fill($('minebl'),v.blocked.map(f=>`<li>${faceOf(f)}<div><b>${madeUp(f.name)}</b></div><button data-un="${f.id}">Unblock</button></li>`).join(''))}
function openMine(){$('minesay').textContent='';$('mineres').hidden=true;drawMine();show('mine')}const onMine=async(what,o)=>{const r=await request(what,o,'minesay');if(!r.no&&screen==='mine')drawMine();return r};
$('mineback').onclick=()=>openFriends();$('minep').onclick=e=>{const b=e.target.closest('button');if(b)onMine('card',{pic:+b.dataset.pic})};$('minename').onclick=()=>{audio();onMine('card',{name:1})};
sure($('minenew'),'Stop the old code working?',async()=>{const r=await onMine('card',{code:1});if(!r.no)$('minesay').textContent='You have a new friend code. Your friends are still your friends.'});
$('minesafe').onclick=async()=>{audio();const r=await onMine('rescue',{});if(!r.rescue)return;$('mineres').hidden=false;$('minerc').textContent=r.rescue.match(/.{4}/g).join(' ');$('mineres').scrollIntoView({block:'center'})};
$('minebl').onclick=e=>{const b=e.target.closest('button');if(b)onMine('unblock',{id:b.dataset.un})};
sure($('minebye'),'Delete your name, friends and games?',async()=>{const r=await request('forget',{},'minesay');if(!r.no){chums.put({});openFriends('Deleted. The server\u2019s nightly copies clear within a week.')}});
/* A new phone */
$('frmoved').onclick=()=>{audio();$('movet').value='';$('movesay').textContent='';show('move')};$('moveback').onclick=()=>openFriends();$('movet').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')$('movego').click();if(e.key==='Escape')openFriends()};
$('movego').onclick=async()=>{audio();const r=await request('move',{rescue:$('movet').value},'movesay');if(r.no==='code')$('movesay').textContent='That rescue code doesn\u2019t work. Check each letter. Each one works only once.';if(!r.no)openFriends('Welcome back! Your friends and games are here. Make a new rescue code when you can: tap your name.')};

/* A link from a friend brings their code with it, from the page's address or from the phone app */
const codeIn=t=>{const m=/#([BCDFGHJ-NP-TV-XZ2-9]{6})$/i.exec(t||'');return m&&m[1].toUpperCase()};let invited=SERVER?codeIn(location.hash):null;
window.quirkyOpen=url=>{const c=codeIn(url);if(!SERVER||!c)return;if(!$('title').hidden||$('load')){invited=c;return}home();openCode(c)};
const takeInvite=()=>{const c=invited;invited=null;try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}openCode(c)};
/* The main menu says so when a friend is waiting */
async function anyMoves(){if(!SERVER||!chums.get().key)return;const r=await tellServer('me');if(r.no||screen!=='home')return;const n=r.friends.filter(myMove).length,t=r.asks.length?'Someone wants to be friends':n>1?`Your move in ${n} games`:n?'It\u2019s your move':'';if(t)$('gopass').lastChild.textContent=t}
if(SERVER)$('gopass').onclick=()=>{audio();openFriends()};

/* ---------- Hint: the computer's own thinking, lent to the player ---------- */
const hintable=()=>G.mode==='ai'&&!G.daily&&!fog()&&!S.vip&&!over;
let hintAt=null;
function whyMove(s,m){const p=s.b[m.f],n=apply(s,m),x=s.turn,name=q=>nameOf(q).toLowerCase(),me1=name(p),v=verdict(n,[]);if(m.sn)return`Let your ${me1} sneeze.`;
 if(s.md==='maze'){if(n.free===x+1)return'Out you go! Your king escapes and you win.';if(s.prey===m.f)return`The beast is after your ${me1}. This gets it out of the way.`;if(p.t==='k'&&!inCheck(s,x)&&wayOut(n)[m.l]<wayOut(s)[m.f])return'That gets your king closer to the way out.'}
 if(v&&v.win===x)return`Your ${me1} can finish it right now.`;const worth={p:1,z:1,n:3,b:3,r:5,q:9,k:99},hit1=(t,q,side)=>moves(t,side).some(k=>k.c===q),safe=!hit1(n,m.l,1-x),was=hit1({...s,turn:1-x},m.f,1-x);
 if(S.md==='lose')return m.c>=0?`You have to take something, and this is the best of it.`:`Offer up your ${me1}. Losing it helps you.`;
 if(m.c>=0){const q=s.b[m.c];return safe?`Take their ${name(q)}. Nobody can take you back.`:worth[q.t]>=worth[p.t]?`Take their ${name(q)}. It is worth the swap.`:`Take their ${name(q)}. It opens them up.`}
 if(m.rf>=0)return'Castle. Your king gets tucked away safely.';if(inCheck(s,x))return`Your king is in trouble. This gets him out.`;if(inCheck(n,1-x))return`This puts their king in check.`;
 if(was&&safe&&p.t!=='k')return`Your ${me1} is about to be taken. Move it somewhere safe.`;const fork=moves(n,x).filter(k=>k.f===m.l&&k.c>=0&&worth[n.b[k.c].t]>=3);if(safe&&fork.length)return`From there your ${me1} threatens their ${name(n.b[fork.sort((a,b)=>worth[n.b[b.c].t]-worth[n.b[a.c].t])[0].c])}.`;
 if(p.t==='p'){const guard=moves({...n,turn:x,b:n.b.map((k,q)=>k&&q!==m.l&&k.s===x?{...k,s:1-x}:k)},x).find(k=>k.f===m.l&&k.c>=0&&n.b[k.c].t!=='k');return s.ply<2?'Pawns first. It makes room for the others behind.':guard?`From there it guards your ${name(s.b[guard.c]||n.b[guard.c])}.`:s.ply<12?['It gives your bigger pieces somewhere to go.','It claims a bit more of the board for you.','A quiet move, but it leaves you nice and solid.'][(s.ply>>1)%3]:`Push your ${me1} on. It gets stronger the further it goes.`};return s.ply<12&&'nb'.includes(p.t)?`Get your ${me1} into the game early.`:p.t==='k'?'A better spot for your king.':`Your ${me1} can do more from there.`}
async function hint(){if(!hintable()||busy||S.turn!==me())return;audio();const E=epoch,s=S;busy=true;buttons();say('Trevor is having a think','He has been wrong before.');const[x]=await Promise.all([ask(s,s.md==='normal'&&s.big?5:3,{fog:false,seen:seenL,ms:900,noBlock:1}),hold(500)]);if(E!==epoch||S!==s)return;busy=false;if(!x||!x.m)return buttons();G.hinted=(G.hinted||0)+1;if(G.story)G.undone=1;
 const m=legal(s).find(k=>k.f===x.m.f&&k.t===x.m.t&&k.l===x.m.l&&k.sp===x.m.sp)||x.m;if(m.sp){sel=-1;opts=PICKS.includes(m.sp)?picking():[m];mark();buttons();const r=flat(ringG,mSel,m.t,.06);r.userData.pulse=1;r.scale.multiplyScalar(1.2);dyn.add(r);marks.push(r);snd('tap');say('Trevor\u2019s hint',yearWhy(s,m));return}pick(m.f);opts=opts.filter(k=>k.t===m.t&&k.l===m.l);mark();const r=flat(ringG,mSel,m.t,.06);r.userData.pulse=1;r.scale.multiplyScalar(1.12);dyn.add(r);marks.push(r);opts=legal(s).filter(k=>k.f===m.f&&!k.sn&&!k.sp);snd('tap');say('Trevor\u2019s hint',whyMove(s,m));buttons()}
$('hint').onclick=hint;

/* ---------- Trevor's lessons: twelve small boards, one idea each. The hens sit still unless a lesson says so ---------- */
/* say = what Trevor teaches (spoken), go = the task, hint = words only, win = spoken when it is done, lines = every right way to do it */
const LES=[
 {t:'Little Legs First',k:'The pawn',fen:'8/8/8/3p4/8/8/4P3/8',say:['This is a pawn, in the shape of a wind-up car. It goes forwards, one square at a time. Two on its first go, because it\u2019s excited.','But it can only bump things on the slant. Don\u2019t ask me why. I didn\u2019t build the roads.'],go:'Take the other pawn in two moves. Theirs is in the shape of a chick.',hint:'Two squares forward first. Then their pawn is one step away, on the slant.',win:'Lovely driving. No indicators, but lovely.',lines:['e2e4 e4d5']},
 {t:'The Big Straight One',k:'The rook',fen:'8/8/p5p1/8/8/8/8/R7',say:['This is a rook, in the shape of a fortress truck. It goes in straight lines, as far as it likes. Forwards, backwards, sideways. Never on the slant. It\u2019s got a bad back.'],go:'Take both pawns in two moves.',hint:'One pawn is straight ahead. After that, look sideways.',win:'Two chicks, two moves. And you didn\u2019t hit the shed. I always hit the shed.',lines:['a1a6 a6g6']},
 {t:'Slanty Pants',k:'The bishop',fen:'8/4p3/2p5/6p1/8/8/8/2B5',say:['This is a bishop, in the shape of a lantern racer. It only goes on the slant, as far as it likes. So if it starts on a dark square, it stays on dark squares forever.'],go:'Take the two pawns it can reach. One pawn is safe for life. Can you spot which?',hint:'Look at the colour the bishop is on. Now look at the colour under each pawn.',win:'Got them! And that last one\u2019s on a light square, so we\u2019ll never catch it. Look at its little face.',lines:['c1g5 g5e7'],dance:1},
 {t:'She Does Everything',k:'The queen',fen:'8/8/3p4/8/8/1p4p1/8/3Q4',say:['This is the queen. Ours has got a spanner. She goes straight like a rook, or slanty like a bishop, as far as she likes. She also fixed the boiler.'],go:'Take all three pawns in three moves.',hint:'After each pawn, stop and look all the way round. There\u2019s always another one in line.',win:'Three in a row! She\u2019s your best piece, so look after her. I lost mine down the back of the sofa.',lines:['d1d6 d6g3 g3b3','d1b3 b3g3 g3d6']},
 {t:'Hop It',k:'The knight',fen:'8/8/8/3p4/8/8/PPPP4/RNB5',say:['This is a knight, in the shape of a wild pony. It goes two squares one way, then one to the side, like a big letter L. And it jumps over anything in the way.'],go:'The knight is boxed in. Jump out, then take their pawn.',hint:'Two forwards, one to the side. Land in the middle, and their pawn is one more jump away.',win:'Nobody ever sees the knight coming. I bought this one, and I didn\u2019t see it coming.',lines:['b1c3 c3d5']},
 {t:'Mind the King',k:'The king',fen:'3r1r2/8/8/8/8/8/8/4K3',say:['This is the king. You can tell by the moustache. He goes one step at a time, in any direction. If he\u2019s trapped, you\u2019ve lost, so he never steps anywhere he could be taken.'],go:'Those two hen houses are their rooks. They\u2019re watching the squares on both sides of him. Find his one safe step.',hint:'Rooks move in straight lines. Which square can neither of them see?',win:'Safe as houses. Well. Not those houses.',lines:['e1e2'],bok:1},
 {t:'Check!',k:'Getting out of trouble',fen:'4r3/7k/8/1B6/8/8/8/4K3',say:['Check means your king could be taken next. Don\u2019t panic. I\u2019ll do the panicking.','There are three ways out. Move him, block the way, or take whoever\u2019s causing it.'],go:'Their rook, the hen house, is checking your king. Get him out of it.',hint:'Your bishop can reach their rook. That\u2019s the best way out, because then it\u2019s gone.',win:'Took it! Best way out there is.',lines:['b5e8','b5e2','e1d1','e1d2','e1f1','e1f2'],also:{b5e2:['x','Good block! There\u2019s an even better one. Want another go?'],e1:['y','Nice sidestep! There\u2019s an even better one. Want another go?']}},
 {t:'Check, Mate',k:'Checkmate',fen:'6k1/5ppp/8/8/8/8/8/4R1K1',say:['Checkmate is check with no way out. He can\u2019t move, can\u2019t block, can\u2019t take. That\u2019s how you win.'],go:'Their king is stuck behind his own pawns. Trap him in one move.',hint:'His pawns are blocking him in. Send your rook all the way to the end.',win:'Checkmate! That\u2019s the whole game, that is. The rest is just getting there.',lines:['e1e8'],mate:1},
 {t:'The Tea Party',k:'Stalemate',fen:'7k/8/6K1/8/8/8/4Q3/8',say:['I\u2019m winning this one. Watch and learn.','Ah. He\u2019s not in check, but he can\u2019t move. That\u2019s stalemate. Nobody wins, and now there\u2019s a tea party.'],demo:'e2e6',go:'Same board, your turn. Win it properly, in one move.',hint:'He has to be in check as well as trapped. Send your queen to the far end.',win:'That\u2019s how I meant to do it. Before you win, always check he\u2019s in check.',lines:['e2e8'],mate:1},
 {t:'Going Up in the World',k:'A pawn becomes a queen',fen:'7k/6pp/1P6/8/8/8/8/6K1',say:['Get a pawn all the way to the far side and it turns into a queen. No paperwork. Don\u2019t tell the council.'],go:'Drive your pawn to the far side and see what happens.',hint:'Straight on. Two more steps.',win:'A new queen, and checkmate! Not bad for something that runs on elastic.',lines:['b6b7 b7b8'],mate:1},
 {t:'Into the Garage',k:'Castling',fen:'6k1/5ppp/8/8/8/8/5PPP/4K2R',cast:1,say:['Your king\u2019s out in the open. Move him two squares towards the rook, and the rook hops over him. Two pieces, one move.'],go:'Tuck the king away. Move him two squares towards the rook.',hint:'Tap the king, then the square next to the rook.',win:'Parked. That\u2019s called castling, and it\u2019s the only time you get two moves for one.',small:'You can castle if neither piece has moved yet, nothing is between them, and the king isn\u2019t in check, passing through check or ending in it.',lines:['e1g1']},
 {t:'The Free Dinner',k:'Is it guarded?',fen:'6k1/5ppp/4p3/3p3n/8/8/5PPP/3Q2K1',say:['I count everything in beans. A pawn is one tin. A knight or a bishop, three. A rook, five. The queen, nine tins.','So before you take something, ask who takes you back.'],go:'Your queen can take a pawn or a knight. Only one of them is a free dinner.',hint:'Another pawn is guarding the first one, on the slant. Who\u2019s guarding the knight?',win:'Three tins, and nobody took you back. That\u2019s most of chess, that is.',lines:['d1h5'],trap:{d1d5:['e6d5','Nine tins for one. I\u2019ve made worse deals, but not many.']}}];
const lesSq=a=>(8-+a[1])*8+a.charCodeAt(0)-97,lesNm=q=>'abcdefgh'[q%8]+(8-(q>>3)),lesMv=m=>lesNm(m.f)+lesNm(m.t),lesDone=()=>LES.filter((L,i)=>set.les.done[i+1]).length;
const LIT={k1a:[['','e2']],k1b:[['','e2']],k2a:[['','a1']],k3a:[['','c1']],k4a:[['','d1']],k5a:[['','b1']],k6a:[['','e1']],k7a:[['','e1'],['could be','e1 e8']],k7b:[['','e1'],['block','b5'],['or take','b5 e8']],k8a:[['','g8']],k9a:[['','e2']],k9b:[['','h8']],k10a:[['','b6']],k11a:[['','e1'],['towards','e1 h1'],['and the rook','h1'],['Two pieces','e1 h1']],k12a:[['',''],['A pawn','f2 g2 h2'],['A knight','h5'],['A rook',''],['The queen','d1']]},
 SEE=[0,'e2 d5','a1 a6 g6','c1 g5 e7 c6','d1 d6 g3 b3','b1 d5','e1 d8 f8','e1 e8','e1 g8','e2 h8','b6','e1 h1','d1 d5 h5'],lesAG=new T.ShapeGeometry(new T.Shape([[0,0],[.25,.27],[.1,.27],[.1,.56],[-.1,.56],[-.1,.27],[-.25,.27]].map(a=>new T.Vector2(...a)))),lesAB=new T.ShapeGeometry(new T.Shape([[0,-.1],[.37,.33],[.17,.33],[.17,.63],[-.17,.63],[-.17,.33],[-.37,.33]].map(a=>new T.Vector2(...a)))),lesAM=c=>new T.MeshBasicMaterial({color:lin(c),depthTest:false,transparent:true,side:T.DoubleSide}),lesInk=lesAM(0x170826),lesMine=lesAM(0xffe03a),lesFoe=lesAM(0xff5a3c);
/* A glow, a ring and a bobbing arrow over each piece being talked about: gold for yours, red for theirs */
function lesLight(sqs){clearMarks();for(const a of sqs.split(' ')){const q=a?lesSq(a):-1,p=S.b[q],o=p&&objs.get(p.id);if(!o)continue;glow(q);const r=flat(ringG,p.s?mHit:mCur,q,.05),c=new T.Group,i=new T.Mesh(lesAB,lesInk),j=new T.Mesh(lesAG,p.s?lesFoe:lesMine);i.renderOrder=8;j.renderOrder=9;c.add(i,j);r.userData.pulse=1;c.position.copy(at(q));c.position.y=c.userData.bob=o.h*o.g.scale.y+.16;c.quaternion.copy(cam.quaternion);dyn.add(r,c);marks.push(r,c)}}
/* Moves the light along with the words. Returns the way to stop it */
function lesFollow(id,text,ms){let on=true;const E=epoch,L=LIT[id]||[];for(const[w,q]of L)hold(Math.max(0,Math.max(0,text.indexOf(w))/text.length*ms-300)).then(()=>{if(on&&E===epoch&&!over&&LT.phase==='talk')lesLight(q)});return()=>{on=false}}
let LT={path:[],phase:''},lesPress=()=>{},lesFrom=0;
function lesState(n){if(n>100)return coState(n);const L=LES[n-1],b=[];let id=0;for(const c of L.fen.replace(/\//g,''))if(c>='1'&&c<='8')for(let i=+c;i--;)b.push(null);else b.push({t:c.toLowerCase(),s:c===c.toLowerCase()?1:0,id:id++});return{w:3,b,turn:0,blk:[-1,-1],left:[0,0],quiet:0,ply:0,big:1,md:'normal',cast:[L.cast?1:0,0,0,0],ep:-1}}
function openLesson(n,go){if(n===200)return openLB(0);if(n>100)return openCo(n,0,go);shush();play1({mode:'lesson',les:n,go,w:3,side:0,foe:'hens',md:'normal',look:'bunker',fog:false})}
/* Every new board arrives here instead of the usual turn-taking */
function lesNext(){if(coOn())return coNext();LT={path:[],phase:'talk'};busy=false;keep();mark();if(G.go)lesGo();else lesTalk()}
/* One line of Trevor's. It moves on by itself when it was heard; without a voice it waits for Next */
async function lesLine(id,text,head='Trevor'){const E=epoch,p=new Promise(r=>lesPress=r);say(head,text);buttons();const d=crowd&&crowd.d[0];if((LIT[id]||[])[0]&&LT.phase==='talk')lesLight(LIT[id][0][1]);const ms=await speak(id);if(E!==epoch)return false;const stop=lesFollow(id,text,ms||900+text.length*45);d&&d.say(true);if(!ms)hold(900+text.length*45).then(()=>d&&d.say(false));await Promise.race([p,ms?hold(ms+700):new Promise(()=>{})]);stop();d&&d.say(false);return E===epoch}
async function lesTalk(){const L=LES[G.les-1],E=epoch;for(let i=0;i<L.say.length;i++){if(i&&L.demo){LT.phase='show';buttons();await play(moves(S,0).find(m=>lesMv(m)===L.demo));if(E!==epoch)return;tea();await hold(calm.matches?300:1500);if(E!==epoch)return;LT.phase='talk'}
  if(!await lesLine(`k${G.les}${'ab'[i]}`,L.say[i])||LT.phase!=='talk')return}
 if(L.demo)openLesson(G.les,1);else lesGo()}
const lesSkip=()=>{if(LT.phase==='talk'){if(LES[G.les-1].demo)openLesson(G.les,1);else lesGo()}};
function lesGo(){shush();LT.phase='go';lesPress();busy=false;lesPrompt();mark();lesLight(SEE[G.les]);buttons()}
function lesPrompt(){if(coOn())return coPrompt();if(LT.phase!=='go')return;const L=LES[G.les-1];announce();say(LT.path.length?'Good! Keep going':'Your move',L.go)}
function lesHint(){const L=LES[G.les-1],l=L.lines.find(x=>x.startsWith(LT.path.join(' ')))||L.lines[0],m=l.split(' ')[LT.path.length],q=lesSq(m);pick(q);const o=objs.get(S.b[q].id);squash(o,.25,240);snd('tap');say('Hint',L.hint)}
async function lesMove(m){if(coOn())return coMove(m);const L=LES[G.les-1],E=epoch,a=lesMv(m),way=[...LT.path,a].join(' '),ok=L.lines.filter(x=>x===way||x.startsWith(way+' '));sel=-1;opts=[];
 if(ok.length){LT.path.push(a);await play(m);if(E!==epoch)return;if(ok.includes(way))return lesWin(a);S={...S,turn:0,ep:-1};busy=false;pick(-1);lesPrompt();return}
 const trap=L.trap&&L.trap[a],n=apply(S,m),stuck=kingAt(S,1)>=0&&!inCheck(n,1)&&!legal(n).length;
 if(trap||stuck){LT.phase='show';await play(m);if(E!==epoch)return;
  if(trap){await hold(350);if(E!==epoch)return;await play(moves(S,1).find(x=>lesMv(x)===trap[0]));if(E!==epoch)return;busy=false;LT.phase='talk';if(!await lesLine(`k${G.les}x`,trap[1],'Oh dear'))return}
  else{tea();say('More tea!','He can\u2019t move, but he isn\u2019t in check, so nobody wins. Have another go.');buttons();await hold(calm.matches?2500:4600);if(E!==epoch)return}
  return openLesson(G.les,1)}
 busy=true;clearMarks();buttons();const o=objs.get(S.b[m.f].id),p=o.g.position.clone(),t=at(m.t);fx('boing',.5);const hopTo=(x,y)=>tween(230,k=>{o.g.position.lerpVectors(x,y,k);o.g.position.y=.35*Math.sin(k*3.14)});const mid=p.clone().lerp(t,m.c>=0?.55:1);await hopTo(p,mid);if(E!==epoch)return;await hopTo(mid,p);if(E!==epoch)return;busy=false;sync();pick(-1);say('Not quite',L.hint)}
function lesWin(a){const n=G.les,L=LES[n-1],E=epoch;LT.phase='done';LT.more=0;over=true;busy=false;clearMarks();document.body.classList.remove('danger');set.les.done[n]=1;store.put();
 if(L.mate){hit('win')||snd('win');finale(0,true)}else{fx('crown',.7);const q=lesSq(a.slice(2));burst(at(q),[GOLD,0xffffff,0x59ff9a],18,2,4.5);S.b.forEach(p=>{if(p&&!p.s)fidget(objs.get(p.id),'yay')})}
 if(L.dance)S.b.forEach(p=>{if(p&&p.s){const o=objs.get(p.id);o.do=null;o.win=1;o.party='dance'}});
 if(crowd){crowd.T=0;crowd.d[0].set('cheer');crowd.d[1].set('idle')}
 let id='w',text=L.win;if(L.also){const v=L.also[a]||L.also[a.slice(0,2)];if(v){[id,text]=v;LT.more=1}}
 lesPress=()=>{};say(LT.more?'Phew!':'Well done!',text+(L.small?' '+L.small:''));buttons();const d=crowd&&crowd.d[0];speak(`k${n}${id}`).then(ms=>{if(E!==epoch)return;d&&d.say(true);hold(ms||2400).then(()=>{if(E!==epoch)return;d&&d.say(false);d&&d.set('idle');if(L.bok&&crowd){cluck(.6);crowd.d[1].set('cheer');hold(900).then(()=>E===epoch&&crowd&&crowd.d[1].set('idle'))}})})}
const lesAfter=()=>{for(let i=1;i<=LES.length;i++){const n=(G.les-1+i)%LES.length+1;if(!set.les.done[n])return n}return G.les%LES.length+1};
/* The two buttons under the words. No other match button belongs in a lesson */
function lesButtons(){const on=!!G.les,a=$('les1'),b=$('les2'),P=LT.phase;document.body.classList.toggle('lesson',on);a.hidden=b.hidden=true;if(!on)return;for(const c of $('acts').children)if(c!==a&&c!==b)c.hidden=true;
 const put=(e,t,f)=>{e.hidden=false;e.textContent=t;e.onclick=()=>{audio();f()}};a.disabled=b.disabled=busy&&P==='go';if(coOn())return coButtons(put,a,b);
 if(P==='talk'){put(a,'Next',()=>lesPress());if(!over&&!LT.path.length&&S.ply===0)put(b,'Skip to my go',lesSkip)}
 else if(P==='go'){put(a,'Hint',lesHint);put(b,'Say it again',()=>openLesson(G.les))}
 else if(P==='done'){const fin=lesDone()===LES.length&&!set.les.grad;
  if(fin)put(a,'Get your certificate',lesGrad);else if(lesFrom)put(a,'Back to the level',()=>{const n=lesFrom;lesFrom=0;shush();crowdOff();openLevel(n)});else put(a,lesDone()===LES.length?'All lessons':'Next lesson',()=>lesDone()===LES.length?openLessons():openLesson(lesAfter()));
  if(LT.more)put(b,'Another go',()=>openLesson(G.les,1));else if(a.textContent!=='All lessons')put(b,'All lessons',()=>openLessons())}}
/* The list */
function openLessons(pg){const back=G.les;audio();shush();lesFrom=0;if(G.mode!=='home'||stage)home();lesPage=pg>=0?pg:back?back>1000?2:back>100?1:0:lesPage;press($('lespg'),lesPage);$('gomodes').hidden=false;if(lesPage){lesPage===2?chList():coList();return show('les')}const d=lesDone();$('lesn').textContent=d===LES.length?'All twelve done. Trevor has run out of things to teach you.':d?`${d} of ${LES.length} done. Do them in any order.`:'New to chess? One idea at a time, about a minute each. Nobody can lose.';
 $('lesc').hidden=d<LES.length;$('lesc').textContent=set.les.grad?'See your certificate again':'Get your certificate';let now=0;$('lesl').innerHTML=LES.map((L,i)=>{const ok=set.les.done[i+1],m=!ok&&!now&&(now=1);return`<li><button data-n="${i+1}" class="${m?'main':''}"><i>${i+1}</i><b>${L.t}<span>${L.k}</span></b><em>${ok?'\u2713 Done':m?'Start':''}</em></button></li>`}).join('');show('les')}
/* What a story level offers someone who hasn't met the idea yet */
function lesOffer(n){if(skillNow()>=5){$('lvles').hidden=true;return}const o={1:[0,'New to chess? Try Trevor\u2019s lessons'],2:[10,'Lesson: a pawn becomes a queen'],5:[11,'Lesson: how to castle']}[n],b=$('lvles');b.hidden=!o||(o[0]?!!set.les.done[o[0]]:lesDone()===LES.length);if(b.hidden)return;b.textContent=o[1];b.onclick=()=>{audio();if(!o[0]){if(lesDone())openLessons();else openLesson(1)}else{lesFrom=n;openLesson(o[0])}}}
/* ---------- Playing better: Trevor's coaching boards, numbered from 101, and the look back after a game (200) ----------
   say = spoken, see = lit while he says it, go = the task, hint = words only, win = spoken when it is done.
   ok = right first moves, cost = they stop it but lose something (and the reply), slow = only puts it off, bad = what the hens do about a wrong one.
   line = a set routine, both sides' moves in order; why = one reason for each of yours; guide = play it once with arrows, then again from memory */
const COA=[{"sec":"A habit to get into","t":"Before you move","k":"Three questions to ask","steps":[{"fen":"6k1/5pp1/7p/8/3b4/8/5PPP/R5K1","ok":["a1a4","a1d1","a1a2","a1a8","a1a3","a1b1","a1c1","a1a5","a1e1","a1a6","a1f1"],"say":["Before I move, I ask three questions. Number one. What are they after?"],"see":["d4 a1"],"go":"Their bishop is looking at one of your pieces. Move it somewhere safe.","hint":"Look along the slant from their bishop, all the way to the corner.","oops":"Their bishop could see your rook all along. Look down the slant, and move the rook.","win":"Safe. They look at you, you look back. That\u2019s question one.","bad":{"g1h1":"d4a1","g1f1":"d4a1","a1a7":"d4a7","h2h3":"d4a1","g2g3":"d4a1","h2h4":"d4a1","g2g4":"d4a1"}},{"fen":"3r2k1/5pp1/8/7p/3N4/8/5PPP/3Q2K1","ok":["h2h3","d1d3","g1f1","g2g4","g2g3","h2h4","d1a4","f2f4","d1d2","g1h1","f2f3","d1a1","d1h5"],"say":["Number two. What does this piece look after? If I move it, who\u2019s left on their own?"],"see":["d1 d4"],"go":"Your queen is guarding your knight from their rook. Make a move that keeps the knight guarded.","hint":"The queen can stay in line with the knight, or you can move something else.","oops":"That left one of them on its own, and their rook noticed. Keep the queen in line with the knight.","win":"Still guarded. I left my sandwiches unguarded once. Once.","bad":{"d4e6":"d8d1","d4c6":"d8d1","d4f5":"d8d1","d4b5":"d8d1","d4f3":"d8d1","d4b3":"d8d1","d4e2":"d8d1","d4c2":"d8d1","d1g4":"h5g4","d1f3":"d8d4","d1b3":"d8d4","d1e2":"d8d4","d1c2":"d8d4","d1f1":"d8d4","d1e1":"d8d4","d1c1":"d8d4","d1b1":"d8d4"}},{"fen":"6k1/5pp1/4p2p/3p4/n7/8/5PPP/3Q2K1","ok":["d1a4"],"say":["Number three. Is it free, or is it a trap? I learned that one from a pie."],"see":["d5 a4"],"go":"Your queen can take a pawn or a knight. One is guarded and one is free. Take the free one.","hint":"The pawn has a friend behind it, on the slant. Who is guarding the knight?","oops":"The other pawn was guarding it, so they took your queen. Look for the one with nobody behind it.","win":"Free knight. So that\u2019s all three. What are they after, what am I leaving, and is it free? Ask them every time.","bad":{"d1d5":"e6d5"}}]},
 {"sec":"Spot the danger","t":"The back door","k":"Stop checkmate in one","steps":[{"fen":"4r1k1/5ppp/8/8/8/8/R4PPP/6K1","ok":["a2a1","g1f1","h2h3","g2g3","f2f3","h2h4","g2g4","f2f4"],"say":["They\u2019ve got you in checkmate next turn. I\u2019ve seen it happen. Mostly to me."],"see":["e8 g1"],"go":"Stop it! Find the move that saves you.","hint":"Your king is stuck behind his own pawns. Give him a way out, or get your rook back home.","win":"Lovely. A king needs a back door. Mine\u2019s got a cat flap.","best":"h2h3","cost":{"a2a8":"e8a8","a2e2":"e8e2"},"bad":{"a2a7":"e8e1","a2a6":"e8e1","a2a5":"e8e1","a2a4":"e8e1","a2a3":"e8e1","a2d2":"e8e1","a2c2":"e8e1","a2b2":"e8e1","g1h1":"e8e1"},"turns":1,"threat":["e8e1"]}]},
 {"sec":"Spot the danger","t":"Take the troublemaker","k":"Stop checkmate in one","steps":[{"fen":"6k1/5pp1/7p/8/5nq1/P7/1PQ2PPP/2B2RK1","ok":["c1f4","g2g3","f2f3"],"say":["Their queen is staring at the pawn in front of your king. She\u2019s brought a friend."],"see":["g4 g2"],"go":"Stop it! Find the move that saves you.","hint":"The queen needs the knight behind her. Which of your pieces can reach it?","win":"No friend, no checkmate. She\u2019ll have to go home and think about it.","best":"c1f4","cost":{"c2c8":"g4c8","c2h7":"g8h7","c2g6":"f4e2","c2c6":"f4d3","c2e4":"f4h3"},"bad":{"c2c7":"g4g2","c2f5":"g4g2","c2c5":"g4g2","c2c4":"g4g2","c2a4":"g4g2","c2d3":"g4g2","c2c3":"g4g2","c2b3":"g4g2","c2e2":"g4g2","c2d2":"g4g2","c2d1":"g4g2","c2b1":"g4g2","g1h1":"g4g2","f1e1":"g4g2","f1d1":"g4g2","c1e3":"g4g2","c1d2":"g4g2","a3a4":"g4g2","h2h3":"g4g2","b2b3":"g4g2","h2h4":"g4g2","b2b4":"g4g2"},"turns":1,"threat":["g4g2"]}]},
 {"sec":"Spot the danger","t":"Get there first","k":"Stop checkmate in one","steps":[{"fen":"6k1/5ppp/8/8/5nq1/8/P4PPP/3R2K1","ok":["d1d8"],"say":["Same trouble, and this time you can\u2019t take the knight. But hang on. Whose go is it?"],"see":["g4 f4"],"go":"It is your go. What could you do to them before they do it to you?","hint":"Their king is stuck behind his own pawns too. Look at your rook.","win":"Ha! Always look for your own checkmate first. Then panic.","best":"d1d8","bad":{"g1h1":"g4g2","g1f1":"g4d1","d1d7":"g4g2","d1d6":"g4g2","d1d5":"g4g2","d1d4":"g4g2","d1d3":"g4g2","d1d2":"g4g2","d1f1":"g4g2","d1e1":"g4g2","d1c1":"g4g2","d1b1":"g4g2","d1a1":"g4g2","h2h3":"g4g2","g2g3":"g4d1","f2f3":"g4g2","a2a3":"g4g2","h2h4":"g4g2","a2a4":"g4g2"},"turns":1,"threat":["g4g2"]}]},
 {"sec":"Spot the danger","t":"The early queen","k":"Stop checkmate in one","steps":[{"fen":"rnb1k1nr/pppp1ppp/8/2b1p3/4P2q/P1N5/1PPP1PPP/R1BQKBNR","ok":["g1h3","d1f3","d1e2","g2g3","d2d4"],"say":["Everybody falls for this one. Their queen and their bishop are both after the same pawn."],"see":["h4 c5 f2"],"go":"Stop it! Find the move that saves you.","hint":"The pawn beside your king needs another guard, or the queen needs something in her way.","win":"That\u2019s the oldest trick in the book, and you\u2019ve read the book now.","best":"g2g3","cost":{"e1e2":"b8c6"},"bad":{"c3d5":"h4f2","c3b5":"h4f2","c3a4":"h4f2","c3e2":"c5f2","c3a2":"h4f2","c3b1":"h4f2","g1f3":"h4f2","g1e2":"c5f2","f1a6":"h4f2","f1b5":"h4f2","f1c4":"h4f2","f1d3":"h4f2","f1e2":"h4f2","d1h5":"h4f2 e1d1 f2f1","d1g4":"h4f2 e1d1 f2f1","a1a2":"h4f2","a1b1":"h4f2","a3a4":"h4f2","h2h3":"h4f2","d2d3":"h4f2","b2b3":"h4f2","g2g4":"h4f2","b2b4":"h4f2"},"turns":1,"threat":["h4f2"]}]},
 {"sec":"Spot the danger","t":"Two rooks marching","k":"Stop checkmate in two","steps":[{"fen":"6k1/1B3ppp/8/8/1r4P1/r6P/4K3/7R","ok":["e2d2","h1e1","h1d1","h1c1"],"say":["Two turns from now they\u2019ve got you in checkmate. One rook pushes you to the edge, the other one finishes it."],"see":["b4 a3"],"go":"Stop it! Find the move that saves you.","hint":"The last rook has to slide along your back row. Put your own rook in the way.","win":"You saw that two turns off. I can\u2019t see my own feet two turns off.","best":"h1d1","cost":{"b7f3":"b4b2","e2e1":"b4b7","e2d1":"a3d3","h1b1":"b4b1"},"slow":["b7e4","e2f1"],"bad":{"b7c8":"b4b2 e2f1 a3a1","b7a8":"b4b2 e2f1 a3a1","b7c6":"b4b2 e2f1 a3a1","b7a6":"b4b2 e2f1 a3a1","b7d5":"b4b2 e2f1 a3a1","b7g2":"b4b2 e2f1 a3a1","e2f2":"b4b2 f2g1 a3a1","h1h2":"b4b2 e2f1 a3a1","h1g1":"b4b2 e2f1 a3a1","h1f1":"b4b2 e2e1 a3a1","h1a1":"b4b2 e2f1 a3a1","g4g5":"b4b2 e2f1 a3a1","h3h4":"b4b2 e2f1 a3a1"},"turns":2,"threat":["b4b2","a3a1"]}]},
 {"sec":"Spot the danger","t":"Count the guards","k":"Stop checkmate in two","steps":[{"fen":"3r2k1/3r1pp1/7p/8/8/1P6/P4PPP/R2R2K1","ok":["d1d7","d1f1","d1e1","d1c1","d1b1"],"say":["They\u2019ve got two rooks lined up on one of yours. Count who\u2019s attacking, then count who\u2019s guarding. And mind your king."],"see":["d8 d7 d1"],"go":"Stop it! Find the move that saves you.","hint":"Take one of their rooks before they use both. Yours can reach it.","win":"One off before they got going. That\u2019s just counting, that is. Dangerous stuff, counting.","best":"d1d7","cost":{"g1f1":"d7d1","d1d6":"d7d6","d1d5":"d7d5","d1d4":"d7d4","d1d3":"d7d3","d1d2":"d7d2","h2h3":"d7d1","g2g3":"d7d1","f2f3":"d7d1","h2h4":"d7d1","g2g4":"d7d1","f2f4":"d7d1"},"bad":{"g1h1":"d7d1 a1d1 d8d1","a1c1":"d7d1 c1d1 d8d1","a1b1":"d7d1 b1d1 d8d1","b3b4":"d7d1 a1d1 d8d1","a2a3":"d7d1 a1d1 d8d1","a2a4":"d7d1 a1d1 d8d1"},"turns":2,"threat":["d7d1","d8d1"]}]},
 {"sec":"Set routines","t":"The Italian start","k":"When you go first","steps":[{"fen":"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR","line":["e2e4","e7e5","g1f3","b8c6","f1c4","f8c5","e1g1","g8f6","d2d3"],"guide":1,"turn":0,"say":["Pawn in the middle. Knights and bishops out. King tucked up safe. Do that every time and you\u2019ll start better than I ever have."],"see":["","",""],"nm":["King\u2019s pawn, two squares","Out comes a knight","Out comes a bishop","Castle","Queen\u2019s pawn, one square"],"why":["It takes the middle, and lets your bishop and queen out.","It attacks their pawn in the middle.","It points at the weak pawn beside their king.","Move your king two squares towards the rook. Now he is tucked away.","It guards your pawn and lets the other bishop out."],"win":"That\u2019s a proper start, that is. If they do something odd, don\u2019t worry. Middle, pieces out, king safe."}]},
 {"sec":"Set routines","t":"The answer","k":"When they go first","steps":[{"fen":"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR","line":["e7e5","e2e4","g8f6","b1c3","f8c5","g1f3","d7d6","f1c4","e8g8","e1g1"],"guide":1,"turn":1,"say":["They\u2019ve gone first. Don\u2019t panic. You do the same three things. Middle, pieces out, king safe."],"see":["","",""],"nm":["King\u2019s pawn, two squares","Out comes a knight","Out comes the other knight","Out comes a bishop","Castle"],"why":["They took the middle, so you take your share of it.","It guards the pawn they just attacked.","It attacks their pawn in the middle.","It points at the weak pawn beside their king, just like theirs does.","Move your king two squares towards the rook. Both kings are safe now."],"win":"You went second and you\u2019re level. That\u2019s all you want from a start."}]},
 {"sec":"Set routines","t":"The London","k":"Much the same every time","steps":[{"fen":"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR","line":["d2d4","d7d5","c1f4","g8f6","e2e3","e7e6","g1f3","f8d6","f4g3","e8g8","f1d3"],"guide":1,"turn":0,"say":["This one\u2019s called the London. You can play nearly the same moves whatever they do, which suits me, because I can only remember six things."],"see":["","",""],"nm":["Queen\u2019s pawn, two squares","Bishop out early","King\u2019s pawn, one square","Out comes a knight","Tuck the bishop back","Out comes the other bishop"],"why":["It takes the middle, and your queen guards it.","Get it out now, before your own pawns shut it in.","It props up the middle and lets the other bishop out.","It guards the middle, and you are nearly ready to castle.","Their bishop is asking for a swap. Step back, and a pawn can take back.","It points at the pawns beside their king. Castle next."],"win":"Six moves and you hardly had to look up. Castle next, and you\u2019re ready."}]},
 {"sec":"Classic checkmates","t":"The ladder","k":"Two rooks","steps":[{"fen":"8/4k3/R7/1R6/8/8/8/6K1","line":["b5b7","e7f8","a6a8"],"say":["Two rooks. One holds the door, the other one climbs past it. Like going up a ladder."],"see":["a6 b5"],"go":"Checkmate in two moves. Push the king to the edge, then finish it.","hint":"The lower rook jumps past the higher one. Each time, the other rook stops the king coming back.","win":"Left foot, right foot, checkmate. Best ladder I\u2019ve ever been up. Only one that didn\u2019t fall over."}]},
 {"sec":"Classic checkmates","t":"Nose to nose","k":"Queen and king","steps":[{"fen":"7k/8/5K2/8/8/8/8/6Q1","line":["g1g7"],"say":["Put your queen right next to their king. He\u2019d love to take her. But look who\u2019s stood behind her."],"see":["g1 f6"],"go":"Checkmate in one. Your king has to guard the queen.","hint":"Find a square next to their king that your own king can guard.","win":"He can\u2019t take her, because your king would take him back. Teamwork. I\u2019ve heard of it."}]},
 {"sec":"Classic checkmates","t":"All in a line","k":"Queen and bishop","steps":[{"fen":"5rk1/5ppp/8/8/8/3Q4/2B5/6K1","line":["d3h7"],"say":["Queen in front, bishop behind, both looking down the same slant. What\u2019s at the end of it?"],"see":["d3 c2"],"go":"Checkmate in one. Use them both on the same pawn.","hint":"Follow the slant from your bishop, through your queen, to the pawn beside their king.","win":"He can\u2019t take her, the bishop\u2019s watching. And he can\u2019t run, his own rook\u2019s in the way."}]},
 {"sec":"Classic checkmates","t":"Boxed in","k":"The knight on its own","steps":[{"fen":"6rk/6pp/8/6N1/8/8/8/6K1","line":["g5f7"],"say":["Their king\u2019s in the corner with his own lot all round him. He can\u2019t move an inch. I\u2019ve had family Christmases like that."],"see":["h8 g8 g7 h7"],"go":"Checkmate in one. Only your knight can get in there.","hint":"The knight jumps. Find the square where it checks the king.","win":"Nobody near him, and it\u2019s still checkmate. That\u2019s called a smothered mate. Sounds cosy. It isn\u2019t."}]}];
const COSAY={km1:'And that\u2019s checkmate. I did say. Have another go.',km2:'You\u2019re alive. But it cost you. Want to try for both?',km3:'That only puts it off. They\u2019ll be back.'},coOn=()=>G.les>100,coL=()=>G.les>1000?CH.get(G.les):COA[G.les-101],coStep=()=>coL().steps[G.st|0],coM=a=>legal(S).find(m=>lesMv(m)===a),lesName=()=>G.les===200?'Looking back':coOn()?coL().t:LES[G.les-1].t;
const coGreen=new T.MeshBasicMaterial({color:lin(0x35e07a),transparent:true,opacity:.95,depthWrite:false});
function coState(n){if(n===200)return LB.list[G.st].s;const d=(n>1000?CH.get(n):COA[n-101]).steps[G.st|0],b=[];let id=0;for(const c of d.fen.replace(/\//g,''))if(c>='1'&&c<='8')for(let i=+c;i--;)b.push(null);else b.push({t:c.toLowerCase(),s:c===c.toLowerCase()?1:0,id:id++});return{w:3,b,turn:d.turn||0,blk:[-1,-1],left:[0,0],quiet:0,ply:0,big:1,md:'normal',cast:d.cast||(d.guide?[1,1,1,1]:[0,0,0,0]),ep:-1}}
function openCo(n,st=0,go=0,mem=0){shush();play1({mode:'lesson',les:n,st,go,mem,w:3,side:0,foe:'hens',md:'normal',look:'bunker',fog:false})}
/* An arrow on the floor from one square to another: red for theirs, green for yours */
function coArrow(mv,mine){const a=at(lesSq(mv)),b=at(lesSq(mv.slice(2))),m=streak(a,b,0);if(!m)return;if(mine)m.material=coGreen;dyn.add(m);marks.push(m)}
function coNext(){LT={path:[],phase:'talk',i:0};busy=false;mark();if(G.les===200)return G.go?lbGo():lbTalk();if(G.go)coGo();else coTalk()}
async function coTalk(){const d=coStep(),E=epoch,n=G.les,k=G.st|0;for(let i=0;i<(d.say||[]).length;i++){lesLight((d.see||[])[i]||'');if(!await lesLine(`k${n}${'abcdef'[k*2+i]}`,d.say[i])||LT.phase!=='talk')return}if(E===epoch)coGo()}
async function coGo(){const d=coStep(),E=epoch;shush();LT.phase='go';lesPress();
 if(d.line&&S.turn!==0){busy=true;buttons();await hold(500);if(E!==epoch)return;await coTheirs();if(E!==epoch)return}
 busy=false;coPrompt();coLook();buttons()}
/* What is lit when it is your go */
function coLook(){const d=coStep();sel=-1;opts=[];mark();if(d.line){if(d.guide&&!G.mem){const m=d.line[LT.i];lesLight(m.slice(0,2));coArrow(m,1)}}else if(d.lit)lesLight(d.lit)}
const coNo=()=>coStep().line.slice(0,LT.i).filter((x,i)=>(i+(coStep().turn||0))%2===0).length;
function coPrompt(){if(LT.phase!=='go')return;if(G.les===200)return lbPrompt();const d=coStep();announce();if(d.guide)return G.mem?say(LT.i>1?'Good! Keep going':'Now from memory',LT.i>1?'What comes next?':'Same routine, no arrows. Stuck? Press Hint.'):say(d.nm[coNo()],d.why[coNo()]);say(LT.i?d.mates?'Now finish it':'Good! Keep going':d.mates?`Checkmate in ${d.mates===1?'one':'two'}`:d.turns?`Checkmate in ${d.turns===1?'one turn':'two turns'}`:'Your move',d.mates&&LT.i?'One more move, and make it checkmate.':d.go)}
async function coTheirs(){const d=coStep(),E=epoch,a=d.line[LT.i],m=coM(a);if(!m)throw Error('lesson '+G.les+': '+a);LT.i++;await play(m);if(E===epoch)await hold(set.anim?250:100)}
function coHint(){if(G.les===200)return;const d=coStep();LT.h=(LT.h||0)+1;snd('tap');
 if(d.line){const a=d.line[LT.i];coLook();lesLight(a.slice(0,2));if(d.guide||LT.h>1)coArrow(a,1);return say('Hint',d.guide?d.why[coNo()]:d.hint)}
 if(d.threat&&LT.h===1){mark();d.threat.forEach(a=>coArrow(a));return say('Here\u2019s the danger',d.turns===1?'See that? That\u2019s what they\u2019re plotting! Press Hint again for more help.':'One, then the other. Sneaky! Press Hint again for more help.')}
 const a=LT.i?lesMv(legal(S).find(m=>coMates(m))):d.best||d.ok[0];pick(lesSq(a));squash(objs.get(S.b[lesSq(a)].id),.25,240);say('Hint',LT.i?'This one can finish it!':d.hint)}
const coMates=m=>{const n=apply(S,m);return!legal(n).length&&inCheck(n,n.turn)};
/* A move that isn't in the plan: the piece starts off, then thinks better of it */
async function coBack(m,head,text){const E=epoch;busy=true;clearMarks();buttons();const o=objs.get(S.b[m.f].id),p=o.g.position.clone(),t=at(m.t),mid=p.clone().lerp(t,m.c>=0?.55:1);fx('boing',.5);const hopTo=(x,y)=>tween(230,k=>{o.g.position.lerpVectors(x,y,k);o.g.position.y=.35*Math.sin(k*3.14)});await hopTo(p,mid);if(E!==epoch)return;await hopTo(mid,p);if(E!==epoch)return;busy=false;sync();if(G.les===200){mark()}else coLook();say(head,text);buttons()}
async function coMove(m){if(G.les===200)return lbMove(m);const d=coStep(),E=epoch,a=lesMv(m);sel=-1;opts=[];
 if(d.line){if(a!==d.line[LT.i])return coBack(m,'Not that one',d.guide?G.mem?'Nope, that\u2019s not the next one. Stuck? Press Hint.':'Ooh, creative! But this routine follows the arrow.':d.hint);
  LT.i++;LT.h=0;clearMarks();await play(m);if(E!==epoch)return;if(LT.i<d.line.length){await hold(set.anim?300:100);if(E!==epoch)return;await coTheirs();if(E!==epoch)return}
  if(LT.i>=d.line.length)return coWin();busy=false;coPrompt();coLook();buttons();return}
 if(d.mates===2&&LT.i){if(!coMates(m))return coBack(m,'Not quite','It has to be checkmate this time. Have another look.');await play(m);if(E!==epoch)return;return coWin()}
 if(d.ok.includes(a)){await play(m);if(E!==epoch)return;if(d.mates===2){const r=coM(d.reply)||legal(S)[0];await hold(400);if(E!==epoch)return;await play(r);if(E!==epoch)return;LT.i=1;LT.h=0;busy=false;coPrompt();mark();buttons();return}return coWin()}
 const cost=(d.cost||{})[a];if(cost){LT.phase='show';await play(m);if(E!==epoch)return;const r=coM(cost);if(r&&r.c>=0){await hold(300);if(E!==epoch)return;clearMarks();coArrow(cost);await hold(700);if(E!==epoch)return;await play(r);if(E!==epoch)return}return coSoSo()}
 const bad=(d.bad||{})[a];if(!bad||d.soft&&legal(apply(S,m)).find(x=>lesMv(x)===bad.slice(0,4)).c<0)return coBack(m,'Not quite',(d.slow||[]).includes(a)?COSAY.km3+' '+(d.no||d.hint):d.no||d.hint);
 const run=d.turns?coRun(apply(S,m),bad):bad.split(' ');LT.phase='show';await play(m);if(E!==epoch)return;
 for(const x of run){const r=coM(x);if(!r)throw Error('lesson '+G.les+' after '+a+': '+x);await hold(300);if(E!==epoch)return;if(S.turn){clearMarks();coArrow(x);await hold(calm.matches?500:900);if(E!==epoch)return}await play(r);if(E!==epoch)return}
 LT.phase='wrong';busy=false;over=true;clearMarks();coArrow(run[run.length-1]);buttons();if(crowd){crowd.d[0].set('sad')}if(d.turns){say('Checkmate!',COSAY.km1);speak('km1')}else say('Oh dear',d.oops||d.hint)}
/* Their way to checkmate after a wrong move. A list may give only their first move: the rest is found here */
function coRun(s,bad){const out=[];for(const a of bad.split(' ')){const m=legal(s).find(m=>lesMv(m)===a);if(!m)return out;out.push(a);s=apply(s,m)}const l=legal(s);if(l.length&&s.turn===0){const r=l.find(m=>m.c>=0)||l[0],n=apply(s,r),w=legal(n).find(x=>coMates2(n,x));out.push(lesMv(r));if(w)out.push(lesMv(w))}return out}
const coMates2=(s,m)=>{const n=apply(s,m);return!legal(n).length&&inCheck(n,n.turn)};
/* It stops the danger, but at a price */
function coSoSo(){const E=epoch;coTick();LT.phase='done';LT.more=1;over=true;busy=false;clearMarks();say('That works, but\u2026',COSAY.km2);buttons();speak('km2')}
const coTick=()=>{set.les.done[G.les]=1;store.put()},coLast=()=>G.les===200||(G.st|0)>=coL().steps.length-1;
function coWin(){const L=coL(),d=coStep(),n=G.les,k=G.st|0,E=epoch;LT.phase='done';LT.more=0;over=true;busy=false;clearMarks();document.body.classList.remove('danger');
 const again=d.guide&&!G.mem,mate=!legal(S).length&&inCheck(S,1);if(coLast()&&!again)coTick();
 if(mate){hit('win')||snd('win');finale(0,true)}else{fx('crown',.7);S.b.forEach(p=>{if(p&&!p.s)fidget(objs.get(p.id),'yay')})}
 if(crowd){crowd.T=0;crowd.d[0].set('cheer');crowd.d[1].set('idle')}
 if(again){say('That\u2019s the routine!','Now try it again without the arrows. That\u2019s how it sticks.');return buttons()}
 lesPress=()=>{};say('Well done!',d.win);buttons();const o=crowd&&crowd.d[0];(n>1000?shush():0,speak(`k${n}${'wxy'[k]}`)).then(ms=>{if(E!==epoch)return;o&&o.say(true);hold(ms||2400).then(()=>{if(E===epoch&&o){o.say(false);o.set('idle')}})})}
const coDone=()=>COA.filter((L,i)=>set.les.done[101+i]).length,coAfter=()=>{if(G.les>1000){const l=[...CH.keys()],i=l.indexOf(G.les);for(let k=1;k<=l.length;k++){const n=l[(i+k)%l.length];if(!set.les.done[n])return n}return 0}for(let i=1;i<=COA.length;i++){const n=(G.les-101+i)%COA.length+101;if(!set.les.done[n])return n}return 0};
function coButtons(put,a,b){const P=LT.phase,n=G.les;if(n===200)return lbButtons(put,a,b);const d=coStep();
 if(P==='talk'){put(a,'Next',()=>lesPress());put(b,'Skip to my go',()=>{if(LT.phase==='talk')coGo()})}
 else if(P==='go'){put(a,'Hint',coHint);if(d.say)put(b,'Say it again',()=>openCo(n,G.st))}
 else if(P==='wrong'){put(a,'Try again',()=>openCo(n,G.st,1,G.mem));put(b,n>1000?'All puzzles':'All lessons',()=>openLessons())}
 else if(P==='done'){const x=coAfter();if(d.guide&&!G.mem)put(a,'From memory',()=>openCo(n,G.st,1,1));else if(LT.more)put(a,'Another go',()=>openCo(n,G.st,1));else if(!coLast())put(a,'Next board',()=>openCo(n,(G.st|0)+1));else if(x)put(a,n>1000?'Next puzzle':'Next lesson',()=>openCo(x));else put(a,n>1000?'All puzzles':'All lessons',()=>openLessons());
  if(!a.textContent.startsWith('All '))if(LT.more&&x)put(b,n>1000?'Next puzzle':'Next lesson',()=>openCo(x));else put(b,n>1000?'All puzzles':'All lessons',()=>openLessons())}}
/* The weekly puzzles, read from challenges.json. New ones are added to the end of that file and turn up here by themselves.
   You are always the cars, at the bottom: a puzzle for the other side is turned over, squares in its words included */
const CH=new Map,chTurn=a=>a[0]+(9-a[1])+a[2]+(9-a[3]),CHK={'stop-mate':o=>`Stop checkmate in ${o.turns===2?'two':'one'}`,'find-mate':o=>`Checkmate in ${o.turns===2?'two':'one'}`,'save-piece':()=>'Save your piece','win-piece':()=>'Win a piece'};
function chMake(o){const f=o.side==='b',mv=a=>f?chTurn(a):a.slice(0,4),line=l=>l.split(' ').map(mv).join(' '),F=o.fen.split(' '),obj=(x,g)=>Object.fromEntries(Object.entries(x||{}).map(([k,v])=>[mv(k),g(v)])),but=o.but||[],stop=o.kind==='stop-mate',find=o.kind==='find-mate',
 fen=f?F[0].split('/').reverse().join('/').replace(/[a-z]/gi,c=>c<'a'?c.toLowerCase():c.toUpperCase()):F[0],has=c=>F[2].includes(c)?1:0,d={fen,cast:f?[has('k'),has('q'),has('K'),has('Q')]:[has('K'),has('Q'),has('k'),has('q')],ok:o.accept.filter(a=>!but.includes(a)).map(mv),best:mv(o.best[0]),slow:(o.slow||[]).map(mv),win:(o.explain||'').replace(/\b([a-h])([1-8])\b/g,(x,a,b)=>f?a+(9-b):x),no:'Nope! Have another look round the board.',hint:'Psst. It\u2019s this one.'};
 d.go=stop?'Stop it! Find the move that saves you.':find?o.turns===2?'Find the first move.':'Find the move that finishes it.':o.kind==='save-piece'?'One of your pieces is in danger. Save it.':'They have left something for you to win. Find it.';
 if(stop){d.turns=o.turns;d.threat=o.threat.split(' ').map(mv).filter((x,i)=>i%2===0);d.cost=Object.fromEntries(but.map(a=>[mv(a),(o.cost||{})[a]?mv(o.cost[a]):'none']));d.bad=obj(Object.fromEntries(Object.entries(o.bad||{}).filter(([a])=>!(o.slow||[]).includes(a))),line)}else if(find){d.mates=o.turns||1;d.reply=mv(o.line.split(' ')[1]||'a1a1')}else if(o.kind==='save-piece'){d.soft=1;d.bad=obj(o.bad,v=>mv(v.split(' ')[0]));d.oops='Ouch! They took one of yours. Have another go.'}
 return{t:'Puzzle '+ +o.id.slice(3),k:CHK[o.kind](o),lv:o.level,steps:[d]}}
const chGot=fetch('challenges.json').then(r=>r.ok?r.json():[]).then(l=>{for(const o of l)if(CHK[o.kind])try{CH.set(1000+ +o.id.slice(3),chMake(o))}catch(e){}}).catch(()=>{}).then(()=>{$('lespg').children[2].hidden=!CH.size});
function chList(){const l=[...CH].reverse(),d=l.filter(([n])=>set.les.done[n]).length;$('lesn').textContent=`${d} of ${l.length} done. More on the way!`;$('lesc').hidden=true;$('gomodes').hidden=true;let now=0;
 $('lesl').innerHTML=l.map(([n,L])=>{const ok=set.les.done[n],m=!ok&&!now&&(now=1);return`<li><button data-n="${n}" class="${m?'main':''}"><i>${n-1000}</i><b>${L.k}<span>${['','Gentle','Trickier','Hard'][L.lv]||''}</span></b><em>${ok?'\u2713 Done':m?'Start':''}</em></button></li>`}).join('')}
/* The second page of the list */
let lesPage=0;
function coList(){const d=coDone();$('lesn').textContent=d===COA.length?'All done. You are officially harder to beat than Trevor.':d?`${d} of ${COA.length} done. Do them in any order.`:'Know how the pieces move? Good. Now let\u2019s win something! Nobody can lose in here.';$('lesc').hidden=true;$('gomodes').hidden=true;let now=0,sec='';
 $('lesl').innerHTML=COA.map((L,i)=>{const ok=set.les.done[101+i],m=!ok&&!now&&(now=1),h=L.sec!==sec?`<li class="lsec"><h3>${sec=L.sec}</h3></li>`:'';return`${h}<li><button data-n="${101+i}" class="${m?'main':''}"><i>${i+1}</i><b>${L.t}<span>${L.k}</span></b><em>${ok?'\u2713 Done':m?'Start':''}</em></button></li>`}).join('')}
[...$('lespg').children].forEach((b,i)=>b.onclick=()=>{audio();lesPage=i;openLessons(i);$('s-les').scrollTop=0;b.focus({preventScroll:true})});

/* ---------- Looking back: after a classic game, the one or two moves that cost the most ---------- */
let LB=null,lbRun=0;const PM=new WeakMap,lbCap=v=>Math.max(-1000,Math.min(1000,v)),lbKin=q=>KIND[q.t];
const lbCan=()=>G.mode==='ai'&&G.md==='normal'&&!!S.big&&!fog()&&!S.vip&&hist.filter(s=>PM.has(s)&&s.big).length>=4;
/* How good a position is for the side that has just moved, and the best answer to it */
async function lbAfter(n,ms){const v=verdict(n,[]);if(v)return{v:v.win<0?0:v.win===1-n.turn?1e4:-1e4};const x=await ask(n,5,{fog:false,seen:[],ms,noBook:1});return{v:-x.v,m:x.m}}
async function lbThink(tell){const run=++lbRun,me1=G.side,H=hist.filter(s=>PM.has(s)&&s.turn===me1),all=[],cut=H.length>45?H.slice(-45):H,ms=Math.max(50,Math.min(140,5000/cut.length/2));
 for(let i=0;i<cut.length;i++){const s=cut[i],m=PM.get(s);tell(i/cut.length);const x=await ask(s,5,{fog:false,seen:[],ms,noBook:1});if(run!==lbRun)return null;const y=await lbAfter(apply(s,m),ms);if(run!==lbRun)return null;const same=x.m&&x.m.f===m.f&&x.m.t===m.t;all.push({s,m,i,best:x.m,v0:x.v,v1:y.v,same,drop:same?0:lbCap(x.v)-lbCap(y.v)})}
 const top=[...all].sort((a,b)=>b.drop-a.drop).slice(0,3).filter(a=>a.drop>=110),out=[];
 for(const a of top){const x=await ask(a.s,5,{fog:false,seen:[],ms:400,noBook:1});if(run!==lbRun)return null;const y=await lbAfter(apply(a.s,a.m),350);if(run!==lbRun)return null;if(!x.m||x.m.f===a.m.f&&x.m.t===a.m.t)continue;const w=await lbAfter(apply(a.s,x.m),250);if(run!==lbRun)return null;const v0=Math.max(w.v,Math.min(x.v,w.v+60));a.best=x.m;a.v0=v0;a.v1=y.v;a.re=y.m;a.drop=lbCap(v0)-lbCap(y.v);if(a.drop>=150)out.push(a)}
 out.sort((a,b)=>b.drop-a.drop);const list=out.slice(0,2).sort((a,b)=>a.i-b.i);
 const good=all.filter(a=>a.same&&a.s.ply>3&&!list.includes(a)).map(a=>({...a,w:(a.m.c>=0?{p:1,n:3,b:3,r:5,q:9}[a.s.b[a.m.c].t]||0:0)+(a.v0>9000?20:0)+(a.m.rf>=0?2:0)})).sort((a,b)=>b.w-a.w)[0]||null;
 if(good)good.good=1;return{list:good?[...list,good]:list,n:list.length,g:G,run}}
/* What the other side did next in the real game, else their best answer */
function lbReply(a){const n=apply(a.s,a.m),h=hist[hist.indexOf(a.s)+1]||(over?S:null);if(h){const k=print(h);for(const m of legal(n))if(print(apply(n,m))===k)return m}return a.re?legal(n).find(m=>m.f===a.re.f&&m.t===a.re.t):null}
async function lookBackNow(btn){audio();const E=epoch,was=btn.textContent;btn.disabled=true;let r=null;try{r=await lbThink(f=>{btn.textContent=`Trevor is going through it\u2026 ${Math.round(f*90)}%`})}catch(e){console.error(e)}btn.disabled=false;btn.textContent=was;if(E!==epoch||!r||!btn.offsetParent)return;
 if(!r.list.length){btn.textContent='Nothing to tell you off for. Well played!';btn.disabled=true;return}for(const a of r.list)a.reply=a.good?null:lbReply(a);LB=r;openLB(0)}
function lbOffer(btn){btn.hidden=!lbCan();btn.disabled=false;btn.textContent='Look back with Trevor';btn.onclick=()=>lookBackNow(btn)}
function openLB(i,go=0){const g=LB.g;shush();play1({mode:'lesson',les:200,st:i,go,w:g.w,side:g.side,foe:g.foe,army:g.army,md:'normal',look:g.look,fog:false,from:g.story?1:0},LB.list[i].s)}
const lbA=()=>LB.list[G.st],lbSame=(m,a)=>legal(S).find(x=>x.f===m.f&&x.t===m.t&&(x.l===m.l||a));
async function lbTalk(){const a=lbA(),E=epoch,p=lbKin(a.s.b[a.m.f]);
 if(a.good){if(!await lesLine('kb4',(LB.n?'One more thing. ':'')+`You did this, and it was the best move on the board. I\u2019d have missed it.`,'This was good'))return;LT.phase='show';buttons();await play(lbSame(a.m,1));if(E!==epoch)return;LT.phase='done';over=true;busy=false;say('Lovely move',a.m.c>=0?`That won their ${lbKin(a.s.b[a.m.c])}.`:a.m.rf>=0?'Castling at the right time.':`A very good move with your ${p}.`);S.b.forEach(q=>{if(q&&q.s===G.side)fidget(objs.get(q.id),'yay')});return buttons()}
 if(!await lesLine('kb1',G.st?'And there was this bit.':'Lovely game. Apart from this bit. Shall we look at this bit?','Looking back'))return;
 LT.phase='show';clearMarks();coArrow(lesMv(a.m),1);say('You played this','Your '+p+' went here.');buttons();await hold(1200);if(E!==epoch)return;await play(lbSame(a.m,1));if(E!==epoch)return;
 const r=a.reply&&lbSame(a.reply,1);let t='It gave them the better game.';if(r){await hold(500);if(E!==epoch)return;clearMarks();coArrow(lesMv(r));say('Then they did this','');await hold(900);if(E!==epoch)return;t=r.c>=0?`That cost you your ${lbKin(S.b[r.c])}.`:a.v1<-9000?'That let them trap your king.':'It gave them the better game.';await play(r);if(E!==epoch)return;if(!legal(S).length&&inCheck(S,S.turn))t='That let them checkmate you.'}
 LT.phase='wrong';over=true;busy=false;buttons();say('And then\u2026',t+' What would have been better?')}
function lbGo(){LT.phase='go';lesPress();busy=false;sel=-1;opts=[];mark();lbPrompt();buttons()}
function lbPrompt(){announce();say('Your go again','Same moment, second chance! Find something better.')}
async function lbMove(m){const a=lbA(),E=epoch;sel=-1;opts=[];if(m.f===a.m.f&&m.t===a.m.t)return coBack(m,'That\u2019s what you did last time','Try something else, or press Show me.');
 const best=m.f===a.best.f&&m.t===a.best.t;let v=a.v0;if(!best){busy=true;clearMarks();buttons();say('Trevor is checking that','');v=(await lbAfter(apply(S,m),450)).v;if(E!==epoch)return}
 if(lbCap(v)<lbCap(a.v0)-90)return coBack(m,lbCap(v)>lbCap(a.v1)+90?'Better than last time':'That has the same trouble','There is a stronger move here. Have another go, or press Show me.');
 const t=best?whyMove(S,m):'That is a good move too.';await play(m);if(E!==epoch)return;lbEnd('Much better!',t)}
function lbEnd(h,t){LT.phase='done';over=true;busy=false;clearMarks();fx('crown',.7);say(h,t);buttons()}
async function lbShow(){const a=lbA(),E=epoch,m=lbSame(a.best,1),t=whyMove(S,m);LT.phase='show';busy=true;clearMarks();coArrow(lesMv(m),1);say('Try this',t);buttons();await hold(1300);if(E!==epoch)return;await play(m);if(E!==epoch)return;lbEnd('This was better',t)}
function lbButtons(put,a,b){const P=LT.phase,i=G.st,out=()=>{const s=G.from;LB=null;shush();crowdOff();s?openMap():home()};
 if(P==='talk')put(a,'Next',()=>lesPress());else if(P==='wrong'){put(a,'Let me try',()=>openLB(i,1));put(b,'Show me',()=>{openLB(i,1);Promise.resolve().then(()=>LT.phase==='go'&&lbShow())})}
 else if(P==='go'){put(a,'Show me',lbShow);put(b,'What happened?',()=>openLB(i))}
 else if(P==='done'){if(i<LB.list.length-1){put(a,'Next bit',()=>openLB(i+1));put(b,G.from?'Back to the map':'Main menu',out)}else put(a,G.from?'Back to the map':'Main menu',out)}}
/* The certificate, on the back of a bean tin label */
SCENES.grad={set:'room',cast(s){const t=addDoll('trevor',.95,.1,-.2),m=addDoll('mate',.05,.75,.5);wear2(t,'band1R','band1L');s.cert=paper(.62,.44,(x,w,h)=>{x.fillStyle='#f4e3c0';x.fillRect(0,0,w,h);x.strokeStyle='#e0342c';x.lineWidth=16;x.strokeRect(8,8,w-16,h-16);ink2(x,'STAR PUPIL',62,w/2,h*.27,'#d3273a');ink2(x,'knows everything',38,w/2,h*.52);ink2(x,'Trevor knows',38,w/2,h*.68);ink2(x,'(best before 2009)',26,w/2,h*.85)},512);s.cert.position.set(.84,.6,.54);s.cert.rotation.set(-.3,-.2,0);stage.s.add(s.cert);return{t,m}},beats:[
 {id:'k0a',who:'trevor',text:'That\u2019s everything I know. It took me twenty years. It took you one cup of tea.',pre:async({s,t})=>{t.set('read');look2([.84,.64,.54],.62,.5,.1);fx('crown',.7);await wait(900);look2([.8,.9,.2],1.15,.88,.06);await wait(200)},act:async()=>wait(700)},
 {id:'k0b',who:'trevor',text:'Now go and play Mate. She\u2019s won 412 games. I\u2019ve won three.',pre:async({t})=>{look2([.5,.85,.3],1.3,.95,.08);t.set('point');await facing(t,-.9,220)},act:async({t})=>{await wait(1500);t.set('sad')}},
 {id:'o3',who:'mate',text:'Bok.',pre:async({m})=>{$('scnext').textContent='Play Mate';look2([.05,.5,.75],.72,.52,.05);await facing(m,.1,200);boks('o3')},act:async({m})=>{await hop(m,.12,220)}}]};
function lesGrad(){const first=!set.les.grad;set.les.grad=1;lesFrom=0;if(first)set.story.scrap+=10;store.put();shush();crowdOff();if(first){award2('star');cheerFor('Trevor gives you','10 scrap for your bunker')}playScene('grad',()=>openLevel(1))}
$('goles').onclick=()=>openLessons();$('lesback').onclick=()=>{audio();show('home')};$('lesc').onclick=()=>{audio();lesGrad()};$('lesl').onclick=e=>{const b=e.target.closest('button');if(b){audio();openLesson(+b.dataset.n)}};
addEventListener('keydown',e=>{if(e.key==='Escape'&&screen==='les')$('lesback').click()});
/* The pause menu, in a lesson's words */
{const m=$('menu').onclick,g=$('gomap').onclick,r=$('restart').onclick,q=$('quit').onclick,kept=$('quit').querySelector('span');
 $('menu').onclick=()=>{m();const on=!!G.les;$('gomap').textContent=on?'All lessons':'Back to the map';if(on){$('gomap').hidden=false;$('restart').textContent='Start this lesson again'}if(kept)kept.hidden=on};
 $('gomap').onclick=()=>G.les?openLessons():g();$('restart').onclick=()=>G.les?openLesson(G.les):r();$('quit').onclick=()=>{shush();lesFrom=0;q()}}

/* ---------- Who took the queen? Detective cases, solved from how chess pieces move ---------- */
/* map: capitals are Trevor's cars, small letters are the suspects, * is where the queen was. Squares are [row, column] from the top left.
   sus = suspects in reading order: [name, alibi, what the alibi claims (fib cases only)].
   n = the thief made exactly n moves (see csRoutes for stop and lamps); otherwise,
   what the thief must fit: one legal move to the queen, or all = everyone could reach her (the words say so); via = two moves with a stop there; over = went across it; clean = did not; shade = colour they set off from (0 light); fib = the only one whose claim is false.
   check.js proves that each case has exactly one answer, and that no clue is spare */
const CASES=[
 {t:'The Empty Chair',k:'Who can reach?',look:'bunker',dots:1,map:'...... ...b.. ..p... ..*..r ...... .P..P. ......',
  say:['The lights went out. When they came back on, the queen was gone. Nothing left but ketchup.','One of that lot did it, Mate. One chess move, there and back in the dark. Tap them and see who could reach her.'],
  sus:[['Brother Kevin','I was on my own slanty bit. Humming.'],['Nigel','She was right in front of me. Then she wasn\u2019t.'],['Big Barry','I never left this row. Ask the wall.']],
  hint:'Tap each one and look at the dots. Whose dots touch the ketchup?',end:'All right, it was me. She was sat on my sandwich.',found:'The queen was behind the bins, finishing it.'},
 {t:'Always a Pony',k:'Who is blocked?',look:'garden',map:'..r... .....b ..Pn.. ...N.. ..*... ...p.. ......',
  say:['Another queen gone. We\u2019re getting through them.','This time, look at who\u2019s in the way. You can\u2019t grab what you can\u2019t get to.'],
  sus:[['Big Barry','Straight down? With all that traffic?'],['Brother Kevin','There was a pony in my way. There\u2019s always a pony.'],['Brenda','What traffic? I just went over the, um. What traffic?'],['Nigel','I only go forwards. Mum says it\u2019s a strength.']],
  hint:'Trucks, queens and racers all stop when something is in the way. One kind of piece doesn\u2019t.',end:'I jumped. I always jump. I wanted a go of her spanner.',found:'The queen was up on the shelf. She\u2019d fixed it.'},
 {t:'Ketchup on the Carpet',k:'Follow the drips',look:'desert',map:'...... .....q ...... ..n... p..... .*...r ......',
  say:['Every single one of them could have reached her. Typical.','But look. Drips! Somebody was in a hurry with the ketchup.'],
  over:[[3,3]],all:1,clue:['Drips on the floor. The thief went right over that square.'],
  sus:[['Lady Gertrude','I was nowhere near that drip. What drip?'],['Brenda','I jump over drips. They ruin my socks.'],['Nigel','I did wave at her.'],['Big Barry','I went for a roll along the bottom. Then I had a roll. Cheese.']],
  hint:'Draw a line from each suspect to the ketchup. Whose line goes through the drips?',end:'She put ketchup on a scone. I had to step in.',found:'The queen was in the pantry, guarding the scones.'},
 {t:'Wet Paint',k:'Light and dark squares',look:'garden',map:'...... ..nk.. ...P.. q..*.. ...... .b.... ...r..',
  say:['Who paints a floor on a day like this? Clive. Clive does.','Still, it helps. There\u2019s pale paint in the ketchup.'],
  shade:0,clue:['Pale paint in the ketchup. The thief set off from a light square.'],
  sus:[['Brenda','Every jump, I land on the other colour. It drives me mad.'],['King Gurgle','One step at a time, me. It\u2019s my knees.'],['Lady Gertrude','I always stand on dark squares. Light ones show the crumbs.'],['Brother Kevin','I\u2019ve never touched a dark square in my life. Wait. Is that bad?'],['Big Barry','If it was me, there\u2019d be a dent.']],
  hint:'First, find everyone standing on a light square. Then see which of them can reach her.',end:'I only wanted to ask if she likes humming.',found:'She does. They were in the shed, doing the high bits.'},
 {t:'The One Fibber',k:'Check their stories',look:'bunker',map:'.....q ...... ..p... ..*..r .n..R. ....b. ......',
  say:['I\u2019ve taken statements. Mate wrote them down. Well, she stood on them.','They\u2019re all telling the truth except one. And the one who\u2019s fibbing did it.'],
  fib:1,clue:['Only the thief is fibbing. Check each story against the board.'],
  sus:[['Lady Gertrude','I had a clear run at her. But I was doing my nails.','can'],['Nigel','She was right in front of me. I only grab on the slant.','ahead'],['Big Barry','I could have got her easily. I just couldn\u2019t be bothered.','can'],['Brenda','I can\u2019t land there from here. I tried once. I fell off.','cant'],['Brother Kevin','I couldn\u2019t get to her. That truck\u2019s in my way.','blocked']],
  hint:'Saying \u201cI could have done it\u201d isn\u2019t a crime. Look for somebody who says they couldn\u2019t, but could.',end:'The truck was not in my way. I\u2019ve let myself down.',found:'The queen was in the truck. She says it needs a service.'},
 {t:'The Sandwich Stop',k:'Two moves',look:'camp',map:'...... ...... .*..q. ...p.. r..... ...... ..n..b',
  say:['Crumbs, Mate! Not \u201coh, crumbs\u201d. Actual crumbs.','So the thief made two moves. One to the sandwich, and then one to the queen.'],
  via:[4,3],clue:['The thief made two chess moves this time.','Crumbs. They stopped there after the first move, then went to the ketchup.'],
  sus:[['Lady Gertrude','I could have gone straight there. Why would I stop for egg?'],['Nigel','I like a sandwich. I don\u2019t like going back for things.'],['Big Barry','I had one bite. That\u2019s not illegal.'],['Brenda','I hopped over for the crusts. That\u2019s all.'],['Brother Kevin','I\u2019m not a sandwich person. I\u2019m more of a soup.']],
  hint:'Who could get to the crumbs in one move? Now pretend they\u2019re stood there. Who could go on to the ketchup?',end:'It was egg and cress. I\u2019m only an orc.',found:'The queen had the other half. She says it needed ketchup.'},
 {t:'The King Would Notice',k:'Nobody leaves the king in danger',look:'grave',map:'...k.. ..nb.. ...... B*...r p..... ...... ...R..',
  say:['Now then. Two of these are standing guard. If they step away, their king\u2019s in check.','And nobody\u2019s allowed to do that. Not even for ketchup.'],
  pin:1,clue:['Nobody may leave King Gurgle in check, not even for a second.'],
  sus:[['King Gurgle','Nobody left my side. I\u2019d have felt the draught.'],['Brenda','If I\u2019d jumped, that racer would have had the king.'],['Brother Kevin','I was stood between the king and a truck. It\u2019s a living.'],['Big Barry','Nobody asked me to guard anything. I just stood here.'],['Nigel','Backwards? Me? I get dizzy.']],
  hint:'Take a suspect away in your head. Can one of our cars now see the king?',end:'I was bored! They all had jobs!',found:'The queen has given Barry a job. Barry is a door now.'},
 {t:'The Great Trifle Disaster',k:'Everything at once',look:'scrap',map:'...... k.q..R .n.... ...p.. ..*..r ...... ....b.',
  say:['This is the big one, Mate. Six suspects. One trifle.','Take your time. I\u2019ll put the kettle on. You keep an eye on that custard.'],
  shade:1,clean:[[4,3]],pin:1,clue:['Nobody may leave King Gurgle in check.','Dark paint in the ketchup. They set off from a dark square.','A perfect trifle. Nobody went over that square.'],
  sus:[['King Gurgle','I was asleep. With a spoon.'],['Lady Gertrude','I was shielding the king. From a truck. In heels.'],['Brenda','I like a trifle. I like a queen. I\u2019m saying nothing.'],['Nigel','I\u2019m on a light square. It\u2019s nice. You should visit.'],['Big Barry','A trifle wouldn\u2019t survive me. Look at it. Not a wobble.'],['Brother Kevin','Light squares only. It\u2019s a whole thing with me.']],
  hint:'One clue at a time. Rule out everybody on a light square first.',end:'I wanted the cherry! I got the wrong end of the table!',found:'The queen ate the cherry. The queen always gets the cherry.'},
 {t:'Three Little Moves',k:'One sandwich on the way',look:'garden',n:3,map:'...... ...r.. .p.p.. ..N... ..n... P.*..P .....b',
  say:['Three moves, Mate. Somebody put some effort in.','They all had time to get to her. But only one of them could have stopped for that sandwich on the way.'],
  stop:{2:[4,1]},clue:['Crumbs. That\u2019s where the thief was after the second move.'],
  sus:[['Big Barry','I was here all night. You\u2019d have felt it through the floor.'],['Nigel','I\u2019m only little. It\u2019d take me ages.'],['Other Nigel','People always blame me. I\u2019m the other Nigel.'],['Brenda','I was right next to her. Do you know how far that is for a knight? Miles.'],['Brother Kevin','I don\u2019t eat between meals. I barely eat during them.']],
  hint:'Work backwards. Who could go from the sandwich to the ketchup in one move? Then, who could get to the sandwich in two?',end:'Nobody ever suspects a Nigel.',found:'The queen was teaching the other Nigel to drive.'},
 {t:'Headlights',k:'Stay out of the light',look:'desert',n:3,map:'..b... ....R. p.pr.. ....P. .P..B. .*.... .n....',
  say:['I left the headlights on. All night. That\u2019s going to be a flat battery.','But it means the thief had to sneak. They may have gone past the lights, but they never once stopped in one.'],
  lamps:1,clue:['Headlights. The thief went past them, but never stopped on a lit square.'],
  sus:[['Brother Kevin','I don\u2019t like bright lights. They show up my robe.'],['Nigel','I\u2019m scared of the dark. And the light. Mostly the light.'],['Other Nigel','It was the other one. Whichever one you\u2019re not asking.'],['Big Barry','I can\u2019t sneak. I\u2019ve had complaints.'],['Brenda','I was right behind her. That\u2019s the hardest place to get there from!']],
  hint:'One move at a time. Find the dark squares each suspect could stop on, then go again from there.',end:'Hop, hop, hop. I was so quiet! I\u2019m never quiet!',found:'The queen was outside, changing the battery.'},
 {t:'The Long Way Round',k:'Sandwich first, then sneak',look:'camp',n:3,map:'...... ...... .p..n. ..bq.r ...P.. ..*... .N.R..',
  say:['Egg again. One bite, right at the start. Then two more moves.','And the headlights were on, so no stopping in the light. I bought a bigger battery.'],
  stop:{1:[4,5]},lamps:1,clue:['Crumbs. That\u2019s where the thief was after the first move.','Headlights. They never stopped on a lit square.'],
  sus:[['Nigel','I go in a straight line. There\u2019s no long way round in a straight line.'],['Brenda','You don\u2019t stand on food. I was brought up properly.'],['Brother Kevin','I was just up the road from her. Why would I go round the houses?'],['Lady Gertrude','Three moves? Darling, I\u2019d have done it in two.'],['Big Barry','I don\u2019t do corners.']],
  hint:'Start at the sandwich. Who could get there in one move? Then find two more moves that stay in the dark.',end:'I did a corner! I\u2019m quite proud of it, actually.',found:'The queen let Barry have a go of the indicators.'},
 {t:'The Midnight Feast',k:'The hardest one',look:'neon',n:3,map:'.b.... .rp.p. ...... .B...n ...*.. .R.N.. q.....',
  say:['Last one. It\u2019s got everything. Crumbs, paint, headlights. I\u2019ve had to sit down.','Three moves. Take it slowly. Mate\u2019s already worked it out, but she\u2019s not saying.'],
  stop:{1:[1,0]},lamps:1,shade:0,clue:['Crumbs. They were there after the first move.','Headlights. They never stopped on a lit square.','Pale paint. They set off from a light square.'],
  sus:[['Brother Kevin','I was up at the back, thinking about soup.'],['Big Barry','That sandwich was right next to me. I was very brave about it.'],['Nigel','I can\u2019t go sideways for a sandwich. I\u2019ve asked.'],['Other Nigel','I saw the other Nigel do nothing. All night. He\u2019s very good at it.'],['Brenda','I was looking after the pony. I am mostly pony.'],['Lady Gertrude','I was at the far end, minding my own crown.']],
  hint:'Do the paint first, it\u2019s quick. Then the sandwich. Save the headlights for whoever is left.',end:'There can only be one queen at a midnight feast.',found:'There were two. They had a lovely time.'}];
const csAt=a=>a[0]*6+a[1],csPal=q=>((q/6|0)+q%6)%2;
/* Everything the solver needs, worked out from the map. The suspects are side 1; the queen herself is put back for the solving */
function csBoard(C){const b=[];let id=0,x=-1;for(const c of C.map.replace(/ /g,''))if(c==='*'){x=b.length;b.push({t:'q',s:0,id:99})}else b.push(c==='.'?null:{t:c.toLowerCase(),s:c===c.toLowerCase()?1:0,id:id++});return{x,s:{w:3,b,turn:1,blk:[-1,-1],left:[0,0],quiet:0,ply:0,md:'normal'},who:b.map((p,q)=>p&&p.s?q:-1).filter(q=>q>=0)}}
const csPath=(f,t)=>{const r=(t/6|0)-(f/6|0),c=t%6-f%6,n=Math.max(Math.abs(r),Math.abs(c));if(r&&c&&Math.abs(r)!==Math.abs(c))return[];return[...Array(Math.max(0,n-1))].map((_,i)=>f+(i+1)*(Math.sign(r)*6+Math.sign(c)))};
const csGo=(s,f,t,free)=>(free?moves(s,1):legal(s)).find(m=>m.f===f&&m.t===t);
/* Longer jobs: every way for a suspect to reach the queen in exactly C.n moves, everybody else standing still and nobody squashed on the way.
   stop = {after which move: square}; lamps = never stopping on a square our cars could take on (their headlights) */
const csLit=B=>new Set([...csShine(B)].filter(q=>!B.s.b[q]||q===B.x));
function csShine(B){const v=new Set,b=B.s.b.map((p,q)=>q===B.x?null:p);b.forEach((p,q)=>{if(!p||p.s)return;if(p.t==='p'){const r=q/6|0,c=q%6;if(r)for(const e of[-1,1])if(c+e>=0&&c+e<6)v.add((r-1)*6+c+e)}else for(const m of moves({...B.s,b},0))if(m.f===q)v.add(m.t)});return v}
function csRoutes(C,B,q,o={}){const out=[],lit=C.lamps&&!o.lamps?csLit(B):null,stop=o.stop?{}:C.stop||{};const go=(s,f,way)=>{const k=way.length+1;for(const m of moves(s,1)){if(m.f!==f)continue;if(k===C.n?m.t!==B.x:m.c>=0||lit&&lit.has(m.t)||stop[k]&&csAt(stop[k])!==m.t)continue;if(!safe(s,m))continue;if(k===C.n)out.push([...way,m.t]);else go({...apply(s,m),turn:1},m.t,[...way,m.t])}};go(B.s,q,[]);return out}
/* Why it can't have been this one: a list of [clue, reason]. Empty means they fit */
function csAlibi(C,B,q){const{s,x}=B,p=s.b[q],N=csNames(C,B),out=[],K=KIND1[p.t],shut=t=>csPath(q,t).find(k=>s.b[k]);
 const cant=(S1,f,t,w)=>{const r=(t/6|0)-(f/6|0),c=t%6-f%6,line=!r||!c,slant=Math.abs(r)===Math.abs(c),b=csPath(f,t).find(k=>S1.b[k]&&k!==q),bn=b>=0&&(S1.b[b].s?N[b]:'our '+CARS1[S1.b[b].t]);
  if(p.t==='p')return r<=0?`Pawns never go backwards, and ${w} is behind.`:!c&&t===x?`${w[0].toUpperCase()+w.slice(1)} is straight ahead, and pawns only grab on the slant.`:`That\u2019s too far for a pawn. One step on the slant is all it gets.`;
  if(p.t==='n')return`A knight goes two one way and one to the side. None of those jumps lands on ${w}.`;if(p.t==='k')return`Kings only go one step. ${w[0].toUpperCase()+w.slice(1)} is too far away.`;
  if(p.t==='b'&&!slant)return csPal(f)!==csPal(t)?`Bishops stay on one colour for life, and ${w} is on the other one.`:`Bishops only go on the slant, and ${w} isn\u2019t in line.`;
  if(p.t==='r'&&!line)return`Rooks only go in straight lines, and ${w} isn\u2019t in line.`;if(p.t==='q'&&!line&&!slant)return`Even a queen needs a line, and ${w} isn\u2019t on one.`;return`The way to ${w} is blocked by ${bn}.`};
 if(C.n){const W3=['','one move','two moves','three moves'][C.n],go=o=>csRoutes(C,B,q,o).length,k=+Object.keys(C.stop||{})[0]||0,M=k?csAt(C.stop[k]):-1,mv=i=>i===1?'one move':i===2?'two moves':'three moves';
  if(!go({lamps:1,stop:1}))out.push(['reach',p.t==='b'&&csPal(q)!==csPal(x)?'Bishops stay on one colour for life, and the ketchup is on the other one.':p.t==='n'&&(csPal(q)+C.n)%2!==csPal(x)?`Knights change colour with every jump. After ${W3}, ${N[q]} would be on the wrong colour for the ketchup.`:p.t==='p'&&x<=q?'Pawns never go backwards, and the ketchup is behind.':`${N[q]} can\u2019t get to the ketchup in exactly ${W3}.`]);
  else{const got=!k||csRoutes({n:k},{...B,x:M},q).length;
   if(k&&!go({lamps:1}))out.push(['stop',got?`${N[q]} could reach the crumbs in time, but couldn\u2019t get from there to the ketchup in ${mv(C.n-k)}.`:`${N[q]} couldn\u2019t be at the crumbs after ${mv(k)}.`]);
   else if(C.lamps&&!go({}))out.push(['lamps',k?`${N[q]} could have had the sandwich, but not without stopping in the headlights ${k===1?'afterwards':'first'}.`:`Every way in for ${N[q]} means stopping in the headlights.`])}}
 else if(C.via){const m=csAt(C.via),a=csGo(s,q,m);if(!a)out.push(['via',cant(s,q,m,'the crumb square')]);else{const n={...apply(s,a),turn:1};if(!csGo(n,m,x))out.push(['via',`${N[q]} could reach the crumbs, but couldn\u2019t go on from there. `+cant(n,m,x,'the ketchup')])}}
 else if(!csGo(s,q,x,1))out.push(['reach',cant(s,q,x,'the ketchup')]);
 else if(!csGo(s,q,x)){const n=apply(s,csGo(s,q,x,1)),k=kingAt(n,1),by=moves(n,0).find(m=>m.c===k);out.push(['pin',`If ${N[q]} had left, our ${CARS1[n.b[by.f].t]} would have had King Gurgle in check.`])}
 for(const o of C.over||[])if(!csPath(q,x).includes(csAt(o)))out.push(['over',p.t==='n'?'Knights jump. They don\u2019t go over the squares in between, so no drips.':`${N[q]} could reach her, but not by going over the drips.`]);
 for(const o of C.clean||[])if(p.t!=='n'&&csPath(q,x).includes(csAt(o)))out.push(['clean',`${N[q]} would have gone straight through the trifle.`]);
 if(C.shade!==undefined&&csPal(q)!==C.shade)out.push(['shade',`${N[q]} set off from a ${C.shade?'light':'dark'} square. The paint is ${C.shade?'dark':'pale'}.`]);
 if(C.fib){const cl=C.sus[B.who.indexOf(q)][2];if(csTrue(B,q,cl))out.push(['fib',`${N[q]} was telling the truth. `+{can:'Yes, the way was clear. But owning up to that isn\u2019t a fib.',cant:p.t==='n'?'None of those knight jumps lands on the ketchup.':'There is no way there from that square.',ahead:'The ketchup is straight ahead, and pawns only grab on the slant.',blocked:'Something really is in the way.'}[cl]])}
 return out}
/* Is what they say about the board true? */
function csTrue(B,q,cl){const go=!!csGo(B.s,q,B.x);return cl==='can'?go:cl==='cant'?!go:cl==='blocked'?!go&&csPath(q,B.x).some(k=>B.s.b[k]):cl==='ahead'?!go&&q%6===B.x%6&&B.x>q:null}
const KIND1={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'},CARS1={p:'wind-up car',n:'pony',b:'racer',r:'truck',q:'queen',k:'king'};
const csNames=(C,B)=>Object.fromEntries(B.who.map((q,i)=>[q,C.sus[i][0]]));
const csThief=(C,B)=>B.who.filter(q=>!csAlibi(C,B,q).length);
/* On the board. G.cs is the case number; CT is what the player has worked out so far. Nothing is saved until a case is solved */
let CT={phase:'',out:new Set,wrong:0,hints:0},CB=null,csPress=()=>{};
const csDone=()=>CASES.filter((C,i)=>(set.cases||{})[i+1]).length,csC=()=>CASES[G.cs-1],csName=q=>csNames(csC(),CB)[q],csObj=q=>objs.get(S.b[q].id);
const csOfDay=d=>{const n=DAILY.length,L=CASES.filter(C=>!C.n).length,k=DAILY.slice(0,(d%n+n)%n).filter(c=>c.md==='case').length;return(Math.floor(d/n)*DAILY.filter(c=>c.md==='case').length+k)%L+1}; // the three-move cases are for the case book only
function caseState(n){CB=csBoard(CASES[n-1]);return{...CB.s,turn:0,b:CB.s.b.map((p,q)=>q===CB.x?null:p)}}
function openCase(n,go){shush();play1({mode:'case',cs:n,go,w:3,side:0,md:'normal',look:CASES[n-1].look,fog:false})}
/* Every new case arrives here instead of the usual turn-taking */
function caseNext(){CT={phase:'talk',out:new Set,wrong:0,hints:0,line:0};$('tip').style.minHeight='';busy=false;csScene();mark();G.go?csLook():csTalk()}
async function csTalk(){const E=epoch,C=csC();for(;CT.line<C.say.length;CT.line++){const p=new Promise(r=>csPress=r),d=crowd&&crowd.d[0];say('Detective Trevor',C.say[CT.line]);buttons();if(d){d.say(true);hold(900+C.say[CT.line].length*45).then(()=>d.say(false))}await p;if(E!==epoch||CT.phase!=='talk')return}csLook()}
const csRules=()=>{const C=csC();return[...(C.n?['The thief made exactly three moves. Nobody else moved or got squashed.']:C.via?[]:['The thief got to the ketchup in one chess move.']),...(C.clue||[])]};
function csLook(){CT.phase='look';CT.sus=-1;sel=-1;opts=[];const L=csRules();say(CT.out.size||CT.wrong?`Who took the queen?${CT.wrong?' One guess left':''}`:'Who took the queen?',(L.length>1?L.map((t,i)=>`${i+1}. ${t}`).join('\n'):L[0])+(CT.out.size||CT.hints?'':'\nTap a suspect to question them.'));csRoom();mark();buttons()}
/* The card keeps the height of the longest clues, so the board doesn't jump about */
const csRoom=()=>{const e=$('tip');e.style.minHeight=Math.max(e.offsetHeight,parseFloat(e.style.minHeight)||0)+'px'};
const csHow={p:'One step at a time. Grabs on the slant, never straight ahead.',n:'Two squares one way, one to the side. Jumps over things.',b:'On the slant, as far as it likes, until something is in the way.',r:'Straight lines, as far as it likes, until something is in the way.',q:'Straight or on the slant, as far as she likes, until something is in the way.',k:'One step, any direction.'};
function caseTap(q){if(CT.phase==='talk')return csPress();if(CT.phase!=='look'||busy||screen)return;const p=S.b[q],C=csC(),is=l=>(l||[]).some(a=>csAt(a)===q);
 if(p&&p.s){snd('tap');CT.sus=sel=q;opts=C.dots?moves({...CB.s,turn:1},1).filter(m=>m.f===q):[];mark();const o=csObj(q);squash(o,.25,240);say(`${csName(q)}, the ${KIND1[p.t]}`,`\u201c${C.sus[CB.who.indexOf(q)][1]}\u201d\n${csHow[p.t]}`);buttons();return}
 if(p)say(`Our ${CARS1[p.t]}`,'Not a suspect. But it might have been in somebody\u2019s way.');
 else if(q===CB.x)say('Ketchup','This is where the queen was. It\u2019s definitely ketchup. Mate checked.');
 else if(is(C.over))say('Ketchup drips','The thief went right over this square. Something that jumps wouldn\u2019t leave these.');
 else if(is(C.via&&[C.via]))say('Crumbs','Egg and cress. The thief stopped here after the first move.');
 else if(is(Object.values(C.stop||{})))say('Crumbs',`Egg and cress. The thief was here after the ${C.stop[1]?'first':'second'} move.`);
 else if(C.lamps&&csLit(CB).has(q))say('Headlights','One of our cars is pointing this way. The thief went past, but never stopped here.');
 else if(is(C.clean))say('A trifle','Not a wobble out of place. Nobody has been through here.');
 else return csLook();CT.sus=sel=-1;opts=[];snd('tap');mark();buttons()}
/* Small pictures on the floor, and a cross over anyone ruled out */
function csDecal(q,f,s=.9){const e=document.createElement('canvas');e.width=e.height=160;const x=e.getContext('2d');x.translate(80,80);x.lineJoin=x.lineCap='round';x.lineWidth=6;x.strokeStyle='#170826';f(x);const tx=new T.CanvasTexture(e);tx.encoding=T.sRGBEncoding;const m=new T.Mesh(new T.PlaneGeometry(s,s),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));m.rotation.x=-1.5708;m.position.copy(at(q));m.position.y=.024;m.renderOrder=1;dyn.add(m);return m}
const csBlob=(x,r,pts,c)=>{x.beginPath();for(let i=0;i<=90;i++){const a=i/90*6.283,k=r*(1+.16*Math.sin(a*pts)+.07*Math.sin(a*3+1));x.lineTo(Math.cos(a)*k,Math.sin(a)*k)}x.fillStyle=c;x.fill();x.stroke()};
function csScene(){const C=csC();csDecal(CB.x,x=>{csBlob(x,60,7,'#e02020');x.fillStyle='#ff8d7a';x.beginPath();x.ellipse(-26,-28,13,7,-.6,0,7);x.fill();
  x.strokeStyle='#fff';x.lineWidth=7;x.setLineDash([11,9]);x.beginPath();for(const[a,b]of[[-24,36],[-28,-14],[-13,4],[0,-26],[13,4],[28,-14],[24,36],[-24,36]])x.lineTo(a,b);x.stroke()},1.08); // the chalk outline is a crown
 for(const o of C.over||[])csDecal(csAt(o),x=>{for(const[a,b,r]of[[-26,20,17],[14,-18,21],[34,30,11],[-10,-44,9]]){x.save();x.translate(a,b);csBlob(x,r,5,'#e02020');x.restore()}});
 if(C.lamps)for(const q of csLit(CB))csDecal(q,x=>{x.strokeStyle='#170826';x.fillStyle='#ffd21f';for(const w of[19,9]){x.lineWidth=w;x.strokeStyle=w>9?'#170826':'#ffd21f';for(let i=0;i<8;i++){const a=i*.7854;x.beginPath();x.moveTo(Math.cos(a)*42,Math.sin(a)*42);x.lineTo(Math.cos(a)*58,Math.sin(a)*58);x.stroke()}}x.lineWidth=6;x.strokeStyle='#170826';x.beginPath();x.arc(0,0,29,0,7);x.fill();x.stroke()},.72);
 for(const q of[...(C.via?[C.via]:[]),...Object.values(C.stop||{})].map(csAt))csDecal(q,x=>{x.fillStyle='#fff';x.beginPath();x.arc(0,0,58,0,7);x.fill();x.stroke();x.fillStyle='#f3c56b';x.beginPath();x.moveTo(-32,24);x.lineTo(30,24);x.lineTo(-32,-34);x.closePath();x.fill();x.stroke();x.fillStyle='#59b83a';x.fillRect(-22,6,30,8);x.fillStyle='#c98a35';for(const[a,b]of[[26,-26],[38,-8],[10,-38],[42,14]]){x.beginPath();x.arc(a,b,6,0,7);x.fill()}if(C.n){x.fillStyle='#170826';x.beginPath();x.arc(46,44,25,0,7);x.fill();x.fillStyle='#fff';x.font='bold 36px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(C.stop[1]?'1':'2',46,47)}},1);
 for(const o of C.clean||[]){const k=new Kit;k.cyl(.3,.22,.2,0xbfe9ff,0,.12,0).cyl(.29,.27,.08,0xff5a7a,0,.12,0).cyl(.31,.31,.07,0xffe27a,0,.24,0).ball(.2,0xfff8ea,0,.29,0,{s:[1.2,.55,1.2]}).ball(.07,0xe8202c,0,.44,0);const m=k.mesh();m.position.copy(at(csAt(o)));dyn.add(m)}}
function csMark(q,on){const o=csObj(q);if(o.tag){dyn.remove(o.tag);o.tag=null}if(on){CT.out.add(q);o.tag=label('\u2715','#e8352e','#fff');o.tag.scale.setScalar(.56);dyn.add(o.tag)}else CT.out.delete(q)}
function csRule(){const q=CT.sus;if(q<0)return;audio();const on=!CT.out.has(q);csMark(q,on);snd('tap');csLook()}
/* First hint is Trevor's advice, after that he rules somebody out and says why */
function csHint(){const C=csC();CT.sus=sel=-1;opts=[];mark();snd('tap');CT.hints++;if(CT.hints===1){say('Trevor\u2019s hint',C.hint);buttons();return}
 const th=csThief(C,CB)[0],q=CB.who.find(q=>q!==th&&!CT.out.has(q));if(CT.out.has(th)){csMark(th,false);say('Trevor\u2019s hint',`Don\u2019t cross off ${csName(th)} just yet. Have another look.`)}else if(q===undefined)say('Trevor\u2019s hint','There\u2019s only one left! Tap them and accuse.');else{csMark(q,true);fidget(csObj(q),'yay');say(`It wasn\u2019t ${csName(q)}`,csAlibi(C,CB,q)[0][1])}buttons()}
async function csAccuse(){const q=CT.sus,C=csC(),E=epoch;if(q<0||busy)return;const why=csAlibi(C,CB,q);sel=-1;opts=[];CT.sus=-1;clearMarks();
 if(why.length){CT.wrong++;csMark(q,true);const o=csObj(q);snd('bump');fidget(o,'yay');if(crowd)crowd.d[0].set('shrug');hold(1600).then(()=>E===epoch&&crowd&&crowd.d[0].set('idle'));
  if(CT.wrong<2){say(`It wasn\u2019t ${csName(q)}!`,why[0][1]+' One more guess.');CT.phase='talk';CT.again=1;csPress=()=>{CT.again=0;csLook()};buttons();return}
  CT.phase='done';CT.lost=G.lost=1;over=true;say('The thief got away!',`It wasn\u2019t ${csName(q)}. ${why[0][1]}`);buttons();if(G.daily)hold(3800).then(()=>{if(E===epoch&&!screen)dailyOver({win:1},`It wasn\u2019t ${csName(q)}. Have another look at the clues.`)});return}
 /* Right: they show how they did it */
 busy=true;CT.phase='show';buttons();CB.who.forEach(k=>{if(k!==q&&!CT.out.has(k))csMark(k,true)});say(`It was ${csName(q)}!`,'Go on, then. Show us how you did it.');const o=csObj(q),home=at(q),hop=S.b[q].t==='n',legs=C.n?csRoutes(C,CB,q)[0]:[...(C.via?[csAt(C.via)]:[]),CB.x];hit('horn')||snd('check');o.g.position.copy(home);await hold(calm.matches?300:900);if(E!==epoch)return;
 let from=home;for(const t of legs){await turn(o,head(from,at(t)),160);if(E!==epoch)return;await travel(o,at(t),hop);if(E!==epoch)return;from=at(t);await hold(260);if(E!==epoch)return}
 fx('splat');burst(at(CB.x),[0xe02020,0xff5a4a],16,2,3.5);await hold(350);if(E!==epoch)return;for(const t of[...legs.slice(0,-1).reverse(),q]){await travel(o,at(t),hop);if(E!==epoch)return}await turn(o,rest(1),200);if(E!==epoch)return;
 /* and the queen turns out to be fine */
 S={...S,b:S.b.map((p,k)=>k===CB.x?{t:'q',s:0,id:99}:p)};const Q=makePiece(S.b[CB.x],CB.x);Q.g.position.y=3;await tween(420,t=>Q.g.position.y=3*(1-t),'in');if(E!==epoch)return;puffs(at(CB.x),7,1.2);fx('crown',.8);squash(Q,.3,260);Q.win=1;Q.party='wave';o.sad=1;busy=false;over=true;CT.phase='done';
 if(crowd){crowd.T=0;crowd.d[0].set('cheer')}hit('win')||snd('win');const clean=!CT.wrong&&!CT.hints&&!G.lost;set.cases=set.cases||{};set.cases[G.cs]=Math.max(set.cases[G.cs]||0,clean?2:1);store.put();if(csDone()===CASES.length)award2('sleuth');
 say(clean?'Case closed, first time!':'Case closed!',`${csName(q)}: \u201c${C.end}\u201d\n${C.found}`);buttons();if(G.daily)hold(6500).then(()=>{if(E===epoch&&!screen)csDaily()})}
const csDaily=()=>dailyOver({win:0},csC().found);
/* The buttons under the words. No other match button belongs in a case */
function caseButtons(){const on=!!G.cs;if(!on)$('tip').style.minHeight='';const B=['cs1','cs2','cs3'].map($),P=CT.phase;document.body.classList.toggle('case',on);for(const b of B)b.hidden=true;if(!on)return;for(const c of $('acts').children)if(!B.includes(c))c.hidden=true;let i=0;const put=(t,f)=>{const b=B[i++];b.hidden=false;b.style.visibility='';b.textContent=t;b.onclick=()=>{audio();f()}};
 if(P==='talk'){put(CT.again?'Look again':'Next',()=>csPress());if(!CT.again)put('Skip to the clues',csLook)}
 else if(P==='look'){if(CT.sus>=0){put('Accuse!',csAccuse);put(CT.out.has(CT.sus)?'Put back':'Rule out',csRule);put('Clues',csLook)}else{put('Hint',csHint);if($('msg').textContent.startsWith('Who took'))put('Say it again',()=>{CT.phase='talk';CT.line=0;csTalk()});else put('Clues',csLook)}}
 else if(P==='show'){put('Next',()=>{});B[0].style.visibility='hidden'}
 else if(P==='done'){if(G.daily)put('Carry on',CT.lost?()=>dailyOver({win:1},'Have another look at the clues.'):csDaily);else{if(CT.lost)put('Try again',()=>play1({...G,go:1}));else if(csDone()<CASES.length)put('Next case',()=>{let n=G.cs;do n=n%CASES.length+1;while(set.cases[n]);openCase(n)});put('All cases',openCases)}}}
/* The case book */
function openCases(){audio();shush();if(G.mode!=='home'||stage)home();const d=csDone();$('casen').textContent=d===CASES.length?'Every case closed. Trevor has bought himself a pipe. It blows bubbles.':d?`${d} of ${CASES.length} solved. A star means first time, with no hints.`:'Somebody keeps taking the queen. Work out who, from how the pieces move. Easy ones first.';let now=0;
 $('casel').innerHTML=CASES.map((C,i)=>{const v=(set.cases||{})[i+1],m=!v&&!now&&(now=1);return(C.n&&!CASES[i-1].n?'<li class="lab">Harder: the thief makes three moves</li>':'')+`<li><button data-n="${i+1}" class="${m?'main':''}"><i>${i+1}</i><b>${C.t}<span>${C.k}</span></b><em>${v===2?'\u2605 Solved':v?'\u2713 Solved':m?'Start':''}</em></button></li>`}).join('');show('cases')}
let caseHome=false;$('gocases').onclick=()=>{caseHome=false;openCases()};$('gocase2').onclick=()=>{caseHome=true;openCases()};$('caseback').onclick=()=>{if(caseHome){audio();home()}else openDaily()};$('casel').onclick=e=>{const b=e.target.closest('button');if(b){audio();openCase(+b.dataset.n)}};
addEventListener('keydown',e=>{if(e.key==='Escape'&&screen==='cases')$('caseback').click()});
/* The pause menu, in a case's words */
{const m=$('menu').onclick,g=$('gomap').onclick,r=$('restart').onclick,kept=$('quit').querySelector('span');
 $('menu').onclick=()=>{m();if(!G.cs)return;$('gomap').hidden=!!G.daily;$('gomap').textContent='All cases';$('restart').textContent='Start this case again';if(kept)kept.hidden=true};
 $('gomap').onclick=()=>G.cs?openCases():g();$('restart').onclick=()=>G.cs?play1({...G,go:0}):r()}

/* ---------- Camera and loop ---------- */
const DIRS=[2.2,1.8,1.4,.98].map(y=>new T.Vector3(0,y,1).normalize());let base=new T.Vector3,off=0;const UP=new T.Vector3(0,1,0),baseQ=new T.Quaternion;
function fit(){const w=innerWidth,h=innerHeight,top=document.querySelector('header').offsetHeight,dock=DOCKED.includes(screen)?$('s-'+screen):document.querySelector('footer'),bot=dock.offsetHeight+(screen==='home'?$('bar').offsetHeight:0);dockT=top;dockB=bot;R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(w,h,false);U.px.value=R.getPixelRatio();cam.aspect=w/h;cam.zoom=1;
 const pts=[];const X=BW/2+.2,Z=BH/2;for(const x of[-X,X]){pts.push([x,-.2,Z+.25],[x,1.15,.1-Z],[x,0,-Z-.2])}
 const room=h-top-bot-6;cam.clearViewOffset();const need=D=>{for(let d=9;d<46;d+=.25){base.copy(D).multiplyScalar(d);cam.position.copy(base);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();let a=1e9,b=-1e9,mx=0;for(const p of pts){const v=new T.Vector3(...p).project(cam),y=(1-v.y)/2*h;a=Math.min(a,y);b=Math.max(b,y);mx=Math.max(mx,Math.abs(v.x))}off=(a+b)/2-(top+(h-bot))/2;if(mx<.985&&b-a<room)return d}return 46};{const ds=DIRS.map(D=>need(D)),lo=Math.min(...ds);need(DIRS[ds.findIndex(d=>d<=lo*1.04)])}
 baseQ.copy(cam.quaternion);
 cam.setViewOffset(w,h,0,off,w,h)}
{const f=()=>{document.body.classList.toggle('bigtext',$('probe').offsetHeight>23);const h=$('bar').offsetHeight;if(h)document.body.style.setProperty('--bar',h+'px')},ro=new ResizeObserver(f);ro.observe($('bar'));ro.observe($('probe'));f()}
addEventListener('resize',fit);{const ro=new ResizeObserver(fit);for(const e of[document.querySelector('footer'),document.querySelector('header')])ro.observe(e)}document.fonts?.ready.then(fit);
let last=0,clock=0;const look=new T.Vector3;
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);last=t;clock+=dt;
 for(const a of tw.slice()){a.t+=dt*1000*(rush?8:set.anim===1?1.9:1);const u=Math.min(1,a.t/a.ms);a.f(a.e(u));if(u>=1){const i=tw.indexOf(a);if(i>=0)tw.splice(i,1);a.r()}}
 for(let i=bits.length;i--;){const b=bits[i];b.l-=dt;if(b.l<=0){b.m.parent&&b.m.parent.remove(b.m);bits.splice(i,1);continue}
  if(b.smoke){const u=1-b.l/b.L,p=b.m.position;p.x+=b.x*dt*(1-u);p.z+=b.z*dt*(1-u);p.y+=b.y*dt;b.m.scale.setScalar(b.smoke*Math.sin(Math.min(1,u*1.15+.12)*3.1)+.01);continue}
  if(b.chunk){b.y-=13*dt;const p=b.m.position,on=Math.abs(p.x)<BW/2+.2&&Math.abs(p.z)<BH/2+.2,fl=(on?0:-.36)+b.h;p.x+=b.x*dt;p.y+=b.y*dt;p.z+=b.z*dt;if(p.y<fl&&b.y<0&&p.y>fl-.3){p.y=fl;b.y=b.y<-1.2?b.y*-.42:0;const f=.62;b.x*=f;b.z*=f;b.ax*=f;b.az*=f}turnQ.setFromEuler(turnE.set(b.ax*dt,0,b.az*dt));b.m.quaternion.premultiply(turnQ);b.m.scale.copy(b.chunk).multiplyScalar(Math.min(1,b.l*3.3)+.001);continue}b.y-=11*dt;const p=b.m.position;p.x+=b.x*dt;p.y+=b.y*dt;p.z+=b.z*dt;if(p.y<.04&&b.y<0){p.y=.04;b.y*=-.4}b.m.rotation.x+=9*dt;b.m.scale.setScalar(Math.min(1.3,b.l*2.6)+.01)}
 if(stage){stageFrame(dt,calm.matches);return}cam.up.set(0,1,0);crowdFrame(dt,calm.matches);const still=calm.matches,lean=(W===3?-.3:0)*Math.cos(va)*(cine?1-cine.u:1);life(still);edgeLife(dt,still);objs.forEach(o=>{o.g.rotation.x=o.rg?lean*.5:lean;const s=still?0:Math.sin(clock*2.6+o.ph);const b=o.inn.children[0];b.scale.y=1+s*.018;if(!still&&o.win&&o.party==='spin')b.position.y=Math.abs(Math.sin(clock*6+o.ph))*.35;else b.position.y=ofArmy(o,2,0)&&'pbq'.includes(o.t)?.05+s*.035:0;if(o.rg)pose(o,still);if(o.dark){const bl=(clock+o.ph)%3.4<.12;o.ek.scale.y=bl?.1:1;o.ek.position.y=bl?.45:0}
  o.bd.scale.setScalar(.5/Math.pow(cam.zoom,.65));o.bd.visible=symbols&&!cine&&!o.dark&&!busy&&o.g.visible;o.bd.position.set(o.g.position.x+.3*Math.cos(va),.12,o.g.position.z+.36*Math.cos(va))});
 alarmFrame(still);floorFrame(dt,still);mazeFrame(dt,still);yearFrame(dt,still);marks.forEach(m=>{if(m.userData.bob&&!still)m.position.y=m.userData.bob+Math.abs(Math.sin(clock*4))*.14;if(m.userData.pulse&&!still)m.scale.setScalar(1+Math.sin(clock*6)*.09)});
 spin.forEach(m=>{if(!still)m.rotation.z=clock*2.4});if(!still)U.tm.value=Math.floor(clock*7)%50*.37;
 shake*=.88;placeCam(rnd(-shake,shake),rnd(-shake,shake));if(scen)scen.rotation.y=va;sun.position.set(-5,9,4).applyAxisAngle(UP,va);if(cine)cineCam();cam.updateProjectionMatrix();if(!document.body.classList.contains('titled')||warmN++<4)spot?spotFrame(dt):R.render(scene,cam)}let warmN=0; // nothing behind the title picture needs drawing once warmed up
/* Title screen: one button the size of the screen, because phones only allow sound after a real button press */
const titleOn=()=>{document.body.classList.add('titled');drawNews();$('title').hidden=false;$('title').focus({preventScroll:true})};
const brandNew=()=>!set.asked&&!saved&&!wonIn()&&!lesDone()&&!dailies()&&!Object.keys(set.ach||{}).length&&!Object.keys(set.story.seen).length&&G.mode==='home'&&screen==='home';
let askNew=false,after=null;const askFirst=(f,isNew)=>{askNew=!!isNew;after=f;$('asknew').textContent=isNew||!lesDone()?'Trevor will teach you, one idea at a time':'The computer will go easy on you';show('ask')};
const said=i=>()=>{audio();const n=askNew||!i&&!lesDone();saySkill(i);n?i?openLevel(1):openLesson(1):after()};$('askno').onclick=said(0);$('askyes').onclick=said(1);$('asklot').onclick=said(2);$('askskip').onclick=()=>{audio();set.asked=1;set.skill=2.5;store.put();(askNew?home:after)()};
/* anyone who came in through a half-finished game is asked when they next start one */
for(const id of['goai','gostory']){const f=$(id).onclick;$(id).onclick=()=>set.skill===undefined?(audio(),askFirst(f)):f()}
/* ---------- News on the title screen: our own things only, never anyone else's ----------
   One notice at a time. To add one, add a line; it ships with the update, so no server is needed.
   id:  never reuse or change it: it is how the phone remembers the notice was opened
   mon: shown once this month of the year of modes is out (same number as in MODES). Left out, it shows from the start
   days: only between these dates each year, ['12-01','12-31'], for seasonal specials
   t:   what it says, about 55 characters at most
   go:  where a tap leads: {md:'tick'} sets up that mode. Or 'daily', 'cases', 'lessons', 'story', 'army' */
const NEWS=[
 {id:'giant',mon:12,t:'A giant! Massive. Half asleep. Mind your pieces!',go:{md:'giant'}},
 {id:'swap',mon:11,t:'Everyone\u2019s forgotten how to move. Even the horses!',go:{md:'swap'}},
 {id:'turn',mon:10,t:'One of their lot secretly works for you. Sneaky!',go:{md:'turn'}},
 {id:'crumble',mon:9,t:'The floor is falling to bits. Keep moving!',go:{md:'crumble'}},
 {id:'park',mon:8,t:'No Parking! Sit still too long and you get towed.',go:{md:'park'}},
 {id:'lose',mon:7,t:'Opposite Day! Lose the lot and you win.',go:{md:'lose'}},
 {id:'shelf',mon:6,t:'The floor slides about now. Hold on to your king!',go:{md:'shelf'}},
 {id:'maze',mon:5,t:'Your king is lost in a maze. With a beast. Oops!',go:{md:'maze'}},
 {id:'cops',mon:4,t:'Somebody\u2019s nicked the loot! Call the cops!',go:{md:'cops'}},
 {id:'plague',mon:3,t:'Somebody sneezed. Now everyone\u2019s gone green!',go:{md:'plague'}},
 {id:'tick',mon:2,t:'Your pawn has a bomb on its head. Run!',go:{md:'tick'}},
 {id:'zombie',mon:1,t:'Take a piece and it gets back up. Zombies!',go:{md:'zombie'}},
 {id:'cases',t:'Who took the queen? Trevor needs a detective.',go:'cases'}];
const newsGo={daily:()=>openDaily(),cases:()=>{caseHome=true;openCases()},lessons:()=>openLessons(),story:()=>$('gostory').onclick(),army:()=>openArmy()};
const newsNow=()=>{const d=new Date,t=String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),out=typeof MONTHS==='undefined'?0:MONTHS,seen=set.news||{};
 const L=NEWS.filter(n=>(n.mon||0)<=out&&(n.go.md?MODES.some(m=>m.id===n.go.md):newsGo[n.go])&&(!n.days||(n.days[0]<=n.days[1]?t>=n.days[0]&&t<=n.days[1]:t>=n.days[0]||t<=n.days[1])));
 L.sort((a,b)=>!!b.days-!!a.days||(b.mon||0)-(a.mon||0));return L.find(n=>!seen[n.id])||L[Math.floor(d/864e5)%L.length]};
let newsOn=null;
/* not for brand new players, a half-finished game or someone arriving by an invite: they have somewhere to be */
function drawNews(){newsOn=screen==='home'&&G.mode==='home'&&!invited&&!brandNew()&&newsNow()||null;$('news').hidden=!newsOn;document.body.classList.toggle('hasnews',!!newsOn);if(!newsOn)return;const b=document.createElement('b'),i=document.createElement('i');b.textContent=(set.news||{})[newsOn.id]?'':'NEW!';i.textContent=newsOn.t;$('news').replaceChildren(b,i)}
$('news').onclick=()=>{const n=newsOn;if(!n)return;$('title').hidden=true;document.body.classList.remove('titled');fit();wakeSound();set.news={...set.news,[n.id]:1};store.put();
 const f=()=>{audio();n.go.md?setupFor('ai',{md:n.go.md,fog:false,opt:false}):newsGo[n.go]()};set.skill===undefined?askFirst(f):f()};
$('title').onclick=()=>{$('title').hidden=true;document.body.classList.remove('titled');fit();wakeSound();if(invited&&screen==='home')return takeInvite();if(set.skill===undefined&&screen==='home'&&G.mode==='home')return askFirst(home,brandNew());$('s-home').querySelector('button:not([hidden])')?.focus({preventScroll:true})};
const go=async d=>{const d0=store.get();if(d0){Object.assign(set,d0.set);set.story={won:{},sec:{},tries:{},seen:{},den:{},scrap:0,...set.story};saved=d0.saved}const mid=d&&d.v&&d.v!=='home'||d&&d.s&&(!d.g||d.g.mode==='ai'||d.g.mode==='pass');document.body.dataset.w=3;if(!mid){document.body.dataset.screen='home';titleOn()}wakeSound(); // plays at once where the browser allows it; phones wait for the first tap
 await Promise.all([loadArt(),loadPeople()]);$('load').remove();requestAnimationFrame(frame);apply1();if(d&&d.v&&d.v!=='home'){d.v==='level'||d.v==='scene'&&!set.story.won[5]?openLevel(d.n):d.v==='den'?openDen():openMap()}else if(d&&d.s&&(!d.g||d.g.mode==='ai'||d.g.mode==='pass')){show('');start(d.g||{mode:'ai',w:d.w,side:0,level:2,fog:!!d.fog},d.s)}else{home();if(!$('title').hidden)titleOn()}};window.claude?.hot?.ready?window.claude.hot.ready(go):go(window.claude?.hot?.data);
/* ---- How-to-play slides for the year of modes. Runner is for the maze when its switch is on. ---- */
{const Q=(x,y,k)=>['sq',x+','+y,k],N=(a,n)=>['num',a,String(n)],
 R='<path d="M22 40h30V22l30 28-30 28V60H22z" fill="#ffe03a" stroke="#221033" stroke-width="6"/>',
 foot='<path d="M34 92c-12 0-10-18-6-30 3-10-4-20 4-28 10-9 30-4 32 12 2 15-8 46-30 46z" fill="#ff2d1e" stroke="#221033" stroke-width="5"/><g fill="#ff2d1e" stroke="#221033" stroke-width="4"><circle cx="30" cy="22" r="9"/><circle cx="48" cy="15" r="8"/><circle cx="64" cy="19" r="7"/><circle cx="76" cy="29" r="6"/></g>';
Object.assign(SLIDESQ,{
 yice:'<rect x="5" y="5" width="90" height="90" rx="8" fill="#8fe6ff" stroke="#fff" stroke-width="6"/><path d="M18 44L44 18M58 84L84 58" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
 yhot:'<rect x="4" y="4" width="92" height="92" rx="8" fill="#ff8a1e" opacity=".75"/>',
 yright:R,
 ydown:`<g transform="rotate(90 50 50)">${R}</g>`,
 ygoal:'<rect x="0" y="0" width="100" height="100" fill="#3ddc68" opacity=".6"/>',
 yticket:'<rect x="6" y="6" width="88" height="88" rx="8" fill="#ffe03a" stroke="#221033" stroke-width="6"/><path d="M12 76L76 12M30 90L90 30" stroke="#221033" stroke-width="8"/>',
 yspy:'<circle cx="50" cy="50" r="44" fill="#ffc92e" stroke="#221033" stroke-width="6"/>',
 yfoot:foot,
 ygiant:'<rect x="14" y="26" width="72" height="68" rx="26" fill="#8a7bd8" stroke="#221033" stroke-width="6"/><circle cx="50" cy="30" r="25" fill="#a99bf0" stroke="#221033" stroke-width="6"/><path d="M36 29h9M55 29h9M42 42q8 5 16 0" stroke="#221033" stroke-width="5" fill="none" stroke-linecap="round"/>'});
const row=(y,k)=>Object.fromEntries([0,1,2,3,4].map(x=>[x+','+y,k])),col=(x,k)=>Object.fromEntries([1,2,3].map(y=>[x+','+y,k])),ring=(x,y)=>{const o={};for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)o[(x+a)+','+(y+b)]='yhot';return o};
Object.assign(SLIDES,{
tick:[
 {t:'One of your pawns gets a bomb. You pick who. Sorry, little fella!',w:5,h:4,on:{A:['p',0,1,2],B:['p',0,2,2],C:['p',0,3,2],K:['k',0,0,3]},go:[['pow','TICK...',3,2],N('C',4)]},
 {t:'It can run about for four moves. Then it freezes, fingers in its ears!',w:5,h:4,on:{A:['p',0,2,3]},go:[N('A',2),[['to','A',2,2],N('A',1)],[['to','A',2,1],N('A','!'),Q(2,1,'yice'),['pow','FROZEN!',2,1]]]},
 {t:'One turn later... KABOOM! Everyone next to it goes.',w:5,h:4,on:{A:['p',0,2,2],B:['n',1,1,1],C:['p',1,3,1]},sq:ring(2,2),go:[[N('A','!'),Q(2,2,'yice')],['pow','KABOOM!',2,2],[['gone','A'],['gone','B'],['gone','C'],Q(2,2,'yhot')]]},
 {t:'King caught in the bang? You lose. Leg it, Your Majesty!',w:5,h:4,on:{A:['p',1,1,1],K:['k',0,2,2]},sq:ring(1,1),go:[N('A','!'),['to','K',3,2],['pow','KABOOM!',1,1],['gone','A'],['pow','PHEW!',3,2]]},
 {t:'Or bash the pawn with the bomb. Psssst. Panic over!',w:5,h:4,on:{A:['p',1,3,1],R:['r',0,0,1]},go:[N('A',2),[['to','R',3,1],['gone','A']],['pow','FIZZLE',3,1]]}],
cops:[
 {t:'You\u2019re the robbers. Get the loot to the green bit and you\u2019re away!',w:5,h:5,on:{A:['r',0,2,4],B:['p',1,1,1],C:['n',1,4,1]},sq:row(0,'ygoal'),go:[N('A','\u00a3'),['to','A',2,2],['to','A',2,0],['pow','WE\u2019RE RICH!',2,0]]},
 {t:'Loot\u2019s heavy. Two squares at most. Cops coming? Chuck it to a mate!',w:5,h:5,on:{A:['n',0,1,3],B:['b',0,2,3],C:['r',1,1,0]},sq:{},go:[N('A','\u00a3'),['pow','CATCH!',2,3],[N('A',''),N('B','\u00a3')]]},
 {t:'Cops, grab whoever\u2019s got the loot. Nicked! Game over.',w:5,h:5,on:{A:['n',0,3,3],C:['r',1,3,0]},sq:{},go:[N('A','\u00a3'),[['to','C',3,3],['gone','A']],['pow','NICKED!',3,3]]},
 {t:'Robbers get 30 turns. Then swap sides and see who does it better.',w:5,h:5,on:{A:['b',0,1,4],C:['k',1,3,0]},sq:row(0,'ygoal'),go:[N('A',30),['pow','SWAP!',2,2],[['gone','A'],['gone','C']],[['add','A',['b',1,1,4]],['add','C',['k',0,3,0]]]]},
 {t:'Secret loot: they\u2019ve all got a sack. Only one\u2019s real. Who\u2019s fibbing?',w:5,h:5,on:{A:['n',0,1,3],B:['b',0,2,3],D:['r',0,4,4]},go:[[N('A','?'),N('B','?'),N('D','?')],['pow','NOT ME!',1,3],['pow','ME NEITHER!',4,4]]}],
shelf:[
 {t:'The floor moves! And it takes everyone with it. Wheeee!',w:5,h:5,on:{A:['p',0,1,2],B:['n',1,3,2]},sq:row(2,'yright'),go:[['pow','RUMBLE...',2,2],[['to','A',2,2],['to','B',4,2]]]},
 {t:'Slide off one end? Up you pop at the other. Ta-da!',w:5,h:5,on:{B:['b',0,4,2]},sq:row(2,'yright'),go:[['gone','B'],['add','B',['b',0,0,2]],['pow','TA-DA!',0,2]]},
 {t:'The arrows show what\u2019s off next. It goes every three turns.',w:5,h:5,on:{A:['r',0,3,1],B:['p',1,3,2]},sq:col(3,'ydown'),go:[N('A',3),N('A',2),N('A',1),[N('A',''),['to','A',3,2],['to','B',3,3],['pow','WHOOSH!',3,2]]]},
 {t:'If it would put a king in check, it jams. Ker-clunk!',w:5,h:5,on:{K:['k',1,2,0],R:['r',0,1,2]},sq:row(2,'yright'),go:[['pow','KER-CLUNK!',2,2]]}],
park:[
 {t:'Has somebody sat there for three turns? Slap a parking ticket on them!',w:5,h:4,on:{A:['r',1,3,1],P:['p',0,0,3]},go:[['pow','OI!',3,1],Q(3,1,'yticket')]},
 {t:'Now they\u2019ve got two turns to shift it. Off you pop!',w:5,h:4,on:{A:['r',1,3,1]},sq:{'3,1':'yticket'},go:[N('A',2),N('A',1),[['to','A',0,1],N('A',''),Q(3,1,''),['pow','PHEW!',0,1]]]},
 {t:'Still there? Towed away! Beep, beep, bye.',w:5,h:4,on:{A:['q',1,3,1]},sq:{'3,1':'yticket'},go:[N('A',2),N('A',1),['pow','TOWED!',3,1],[['gone','A'],Q(3,1,'')]]},
 {t:'You get two tickets each, and it\u2019s still your go after. Kings park free.',w:5,h:4,on:{K:['k',1,2,0],A:['b',1,3,1],P:['p',0,1,3]},go:[['pow','NO CHANCE!',2,0],Q(3,1,'yticket'),['to','P',1,2]]}],
turn:[
 {t:'Psst. One of their pieces secretly works for you. Shhh!',w:5,h:4,on:{A:['n',1,1,0],B:['k',1,3,0],C:['b',1,2,0]},go:[Q(2,0,'yspy'),['pow','SHHH!',2,0]]},
 {t:'Call it in, and ta-da! It swaps sides, right under their nose.',w:5,h:4,on:{C:['b',1,2,1],P:['p',1,0,1]},sq:{'2,1':'yspy'},go:[['pow','SURPRISE!',2,1],['gone','C'],['add','C',['b',0,2,1]]]},
 {t:'Only works once, and it uses your turn. So pick your moment!',w:5,h:4,on:{C:['r',0,1,1],Q:['q',1,4,1]},go:[['pow','NOW!',1,1],[['to','C',4,1],['gone','Q']]]},
 {t:'Oh, and one of YOURS works for them. Trust nobody!',w:5,h:4,on:{A:['n',0,1,3],B:['b',0,2,3],R:['r',0,4,3]},go:[['pow','NOT ME!',1,3],['pow','ER...',4,3]]}],
giant:[
 {t:'There\u2019s a giant on the board. Nobody told it you were playing.',w:5,h:5,on:{A:['p',0,1,4],B:['p',1,3,0]},sq:{'2,2':'ygiant'},go:[['pow','YAWN...',2,2]]},
 {t:'See the red footprint? That\u2019s where it\u2019s stepping next. Shift!',w:5,h:5,on:{A:['n',1,3,2]},sq:{'2,2':'ygiant','3,2':'yfoot'},go:[['pow','THUD...',2,2],[['gone','A'],Q(3,2,'ygiant'),Q(2,2,'')],['pow','SQUISH!',3,2]]},
 {t:'Stand next to it and give it a poke. Now it goes where YOU want!',w:5,h:5,on:{A:['n',0,2,3],B:['r',1,1,1]},sq:{'2,2':'ygiant','3,3':'yfoot'},go:[['pow','POKE!',2,2],[Q(3,3,''),Q(1,1,'yfoot')],[['gone','B'],Q(1,1,'ygiant'),Q(2,2,'')],['pow','SQUISH!',1,1]]},
 {t:'Three pokes each. And if it steps on your king, you\u2019ve lost. Splat.',w:5,h:5,on:{K:['k',0,2,3]},sq:{'2,2':'ygiant','2,3':'yfoot'},go:[['pow','UH-OH!',2,3],['to','K',3,4],[Q(2,3,'ygiant'),Q(2,2,'')],['pow','PHEW!',3,4]]}],
runner:[
 {t:'Forget the king! Pick a knight, bishop or rook to be your runner.',w:5,h:4,on:{A:['n',0,1,3],B:['b',0,2,3],C:['r',0,4,3]},go:[['pow','ME! ME!',1,3],Q(1,3,'yspy')]},
 {t:'Two squares at a time. Get it out of the EXIT and you win!',w:5,h:4,on:{A:['r',0,0,2]},sq:{'4,2':'exit'},go:[['to','A',2,2],['to','A',4,2],['pow','FREEDOM!',4,2]]},
 {t:'If anyone gets your runner, you lose. That includes the beast. Gulp.',w:5,h:4,on:{A:['b',0,3,2],Q:['q',1,0,2]},go:[[['to','Q',3,2],['gone','A']],['pow','GOTCHA!',3,2]]}]});
Object.entries({
tick:'The bombs turn up on your fourth turn. A pawn with one gets four moves. On the fifth turn it\u2019s frozen stiff, and then it goes bang. Bomb gone? You hand out another a bit later. Your own bomb can catch your own king! If one bang gets both kings, it\u2019s a draw. Big bomb reaches two squares instead of one.',
cops:'Passing uses your turn. The cops leave their queen at home, or the robbers never stand a chance. Anyone can carry the loot, even the king. With secret loot, the real one rattles every five turns, so the cops get a clue.',
shelf:'Only the middle of the board slides. The two rows at each end stay put. Kings get taken for a ride too!',
park:'Tickets start on your fifth turn, one at a time, and you can hand one out before you move. If a piece can\u2019t move, or its king is in trouble, it gets let off for now.',
turn:'It\u2019s always a knight, bishop or rook. You have to wait a few turns before you can call it. It can\u2019t give check the moment it turns, and it won\u2019t help while your own king is in check.',
giant:'It steps every second turn. You can only poke it straight after it\u2019s moved, once per step, and you can\u2019t send it at a king. Nobody can walk through it or bash it.',
runner:'Trapping kings doesn\u2019t matter here. The door opens after eight turns, the walls still move and the beast\u2019s still hungry.'}).forEach(([k,v])=>SLIDES[k].more=v);
for(const k of['tick','cops','shelf','park','turn','giant','runner'])for(const s of SLIDES[k])s.go.push(['wait']);}
}
