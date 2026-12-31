/* ---------- Rules: chess on small boards, one twist per world, and the game modes ----------
   A state carries w (world) and md (mode). With no md, the world's own twist applies. */
let BW=6,BH=7;const VAL={p:100,n:300,b:310,r:480,q:900,k:100000,z:210};
const resize=s=>{BW=s.big?8:6;BH=s.big?8:7}; // board size of the game being played
const TUN=[24,17],TUN8=[32,31],tun=s=>s.big?TUN8:TUN,hole=s=>!s.md&&(s.w===0||s.w===3); // wormholes, in the two car worlds
const SPIKES=[13,16,20,21,25,28],MEDS=[18,23],spk=s=>s.big?[17,22,26,29,34,37,41,46]:SPIKES,meds=s=>s.big?[24,39]:MEDS,SWAP={r:'b',b:'r',n:'q',q:'n',k:'k',p:'p',z:'z'};
const START=[
 ["r.bqkr","pp..pp","..n...",".p.p..","..P.N.","PP.PPP","R.BQKR"],
 ["r.bqkr","ppp.pp","...n..",".p..p.","..NP..","PPP.PP","R.BQKR"],
 ["rnbqkr","p.p.pp",".p....","...p..","P.N.P.",".PP..P","R.BQKR"],
 ["r.bqkr","pp.ppp","..n...",".p..p.","..NP..","PPP.PP","R.BQKR"]];
const FULL=["rnbqkbnr","pppppppp","........","........","........","........","PPPPPPPP","RNBQKBNR"];
const MOB=["pnrpnp","pppppp","p.pp.p","......","......","PPPPPP","RNBQKR"];
const MOB8=["pnrppbnp","pppppppp","...pp...","........","........","........","PPPPPPPP","RNBQKBNR"];
const MATES=["....k...........P.pR...B.....PP.......RK..",".....Q........k....R......pK....P..P....R.","Q.R.........p.p.k......pP...pP........BK.R","...............Pkp..Q...P....P.P....R...KR","r..k.rQ....p................P...P.KPR....R","..k..rp......P.p.p.p...pB.....PP.K.P.R.QR.",".....Q........k.....p......p..PP.BPP..RQKR",".rb.kr...n.p.pPQ......p.PP.....P.RKP.RB...","...r......pp....k.pQ..P...r.KP.......N...R","....r..pr.p.p.....P.p..pb....P...kP.QK...R","..k.r....p.pbR.....p.PP..P....r.P.Q...R.K.","...r..p...kp..Q.p..R.......PP..P..P.R.B.K.","rnr.k.pN.....ppQp......BPP......P.KP.R...R","r....Rp.p.Q...k....p..p....pK.PP.....R....","r..k.r.p..p.pP.p..P..PPB.....N.PQ..PR...KR","...k.rr......Np.ppP..p.....P.Q..P.PPR...KR","..r.r......p.......pk.P.....QP.P..P..RB.KR","r.br...p..pppQ.pk.......B.PP.PP...K.R....R",".r..kr...p.pbQB.p.....P.qP..KP........n..R",".r....p.k....r..ppQ.p.....R.PPP...K....RB.",".....r.QNkpnp.p......bp.....P...PB.P....KR","...r............kp.R.p..B........Q.....K.R","...Q..........k..p......K.........p......R",".Q...r.p..ppp...k....p..P....PP..bPK.R.R..","..b.k...Q...pQ.rpp....p...R...P.P.P.R.K...","r.b.krp...p....P..Q.....P.P.p.....PRR...K.",".r.....pQbk..Pp....P.P..pP..BR....K.R.....",".Q....p...k..p...pN.P.rp.P.p...B.K.P.R...R","B.......pkp..p.n..p......P..P.PP......RQKR",".......Q...p.......pk.........PP.KPRRNB...",".r..r.pp.kpP...p..P....P.PBPK.......R..Q..",".....k...Q...P..ppPR.P......KP...B........","..Q....p.pkrr...p.p.....B.P..PP...P....RKR","...Q......p.p....p.P.N.k..........PP..R.KR","Q.r..k........B..pP...p.....K.....P...r...","..r.k......nB....Q.p........P.pP...KR.R...","...rk.p...pr...Q.pp.R.........PP..PK.....R","......p......p....PP..kp..B....P...Q...K..","....kr..p.p.Q.n..p.....P.PP.B......P...RKR",".R.....p..p..Pp.k..r.....Q...P.........K.R"];
const spikesUp=s=>s.md==='spikes'&&s.ply%6>3,spikesNext=s=>s.md==='spikes'&&(s.ply%6===2||s.ply%6===3);
const gone=s=>s.md==='crumble'?s.order.slice(0,s.gi):[],cracked=s=>s.md==='crumble'&&s.gi<s.order.length-3&&s.ply>=s.wait?s.order.slice(s.gi,s.gi+s.step):[];
const shuffle=a=>{for(let i=a.length;i--;){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const sizes=md=>md==='mate3'?[0]:[0,1]; // which boards a mode can be played on: small, full
/* Back rows. Proper: the usual order (the small board has room for one knight and one bishop). Shuffled: mixed up, the same for both sides */
const PROPER=['rnbqkr','rnbqkbnr'],canMix=md=>md!=='mate3'&&md!=='mob';
const rowsOf=r=>{const X=r.length,e='.'.repeat(X);return[r,'p'.repeat(X),...Array(X===8?4:3).fill(e),'P'.repeat(X),r.toUpperCase()]};
function mixed(big){const base=PROPER[big?1:0];for(;;){const r=shuffle([...base]).join('');if(r!==base&&(!big||(r.indexOf('b')+r.lastIndexOf('b'))%2))return r}} // bishops stay on opposite colours
/* mix: 0 proper places, 1 shuffled, 2 the part-played board behind the title */
function fresh(w,md='',n,big=md==='normal',mix=0){let id=0;big=big&&sizes(md).includes(1);const b=[],rows=md==='mob'?big?MOB8:MOB:md==='mate3'?MATES[(n??Math.random()*MATES.length|0)%MATES.length].match(/.{6}/g):mix===2&&!big?START[w]:rowsOf(mix===1?mixed(big):PROPER[big?1:0]);
 rows.forEach(r=>{for(const c of r)b.push(c==='.'?null:{t:c.toLowerCase(),s:c===c.toLowerCase()?1:0,id:id++})});
 const s={w,b,turn:0,blk:[-1,-1],left:w===1&&!md?[2,2]:[0,0],quiet:0,ply:0};if(big){s.big=1;s.cast=md==='swap'||md==='lose'?[0,0,0,0]:md==='mob'?[1,1,0,0]:[1,1,1,1];s.ep=-1}if(big&&mix===1){const k=b[60].t==='k';s.cast=s.cast.map((c,i)=>c&&k&&b[[63,56,7,0][i]].t==='r'?1:0)}if(!md)return s;s.md=md;const X=big?8:6,Y=big?8:7;
 if(md==='plague')for(const x of[0,1]){const q=b.map((p,q)=>p&&p.s===x&&p.t==='p'?q:-1).filter(q=>q>=0).sort((a,c)=>Math.abs(a%X-X/2+.4)-Math.abs(c%X-X/2+.4))[0];b[q]={...b[q],sick:5}}
 if(md==='assassin')s.vip=[0,1].map(x=>shuffle(b.filter(p=>p&&p.s===x&&'nbr'.includes(p.t)))[0].id);
 if(md==='crumble'){const ring=q=>{const r=q/X|0,c=q%X;return Math.min(r,c,Y-1-r,X-1-c)+Math.random()*.8},k=new Map([...Array(X*Y).keys()].map(q=>[q,ring(q)]));s.order=[...k.keys()].sort((a,c)=>k.get(a)-k.get(c)).slice(0,big?45:28);s.gi=0;s.step=big?3:2;s.wait=8}
 return s}
function moves(s,side){const out=[],b=s.b,md=s.md||'',sh=[s.blk[0],s.blk[1]];if(md==='crumble')sh.push(...gone(s));else if(spikesUp(s))sh.push(...spk(s));
 const T=tun(s);
 let weak=false;const add=(f,t)=>{let l=t,c=-1;const v=b[t];if(v){if(v.s===side||weak)return;c=t}
  else if(!md&&hole(s)&&(t===T[0]||t===T[1])){const o=t===T[0]?T[1]:T[0],e=b[o];if(!e)l=o;else if(e.s!==side){l=o;c=o}}
  out.push({f,t,l,c})};
 const shut=q=>sh.includes(q);
 for(let f=0;f<b.length;f++){const p=b[f];if(!p||p.s!==side)continue;const r=f/BW|0,c=f%BW,t=md==='swap'?SWAP[p.t]:p.t;weak=p.t==='k'&&p.sick>0;
  const go=(dr,dc)=>{const R=r+dr,C=c+dc;return R<0||C<0||R>=BH||C>=BW||shut(R*BW+C)?-1:R*BW+C};
  if(t==='p'){const d=side?1:-1;let q=go(d,0);if(q>=0&&!b[q]){add(f,q);if(s.big&&r===(side?1:6)){q=go(2*d,0);if(q>=0&&!b[q])add(f,q)}}
   for(const e of[-1,1]){q=go(d,e);if(q<0)continue;if(b[q]){if(b[q].s!==side)add(f,q)}else if(s.big&&q===s.ep&&b[q-d*BW]&&b[q-d*BW].s!==side)out.push({f,t:q,l:q,c:q-d*BW})}}
  else if(t==='n'){for(const[a,e]of[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]){const q=go(a,e);if(q>=0)add(f,q)}}
  else{const one=t==='k'||t==='z';for(let a=-1;a<2;a++)for(let e=-1;e<2;e++){if(!a&&!e||t==='r'&&a&&e||t==='b'&&!(a&&e))continue;
   for(let i=1;;i++){const q=go(a*i,e*i);if(q<0)break;add(f,q);if(b[q]||one)break}}
   if(t==='k'&&s.big&&f===(side?4:60)&&!p.sick){const rook=q=>b[q]&&b[q].t==='r'&&b[q].s===side,free=(...a)=>a.every(q=>!b[q]&&!shut(q));if(s.cast[side*2]&&rook(f+3)&&free(f+1,f+2))out.push({f,t:f+2,l:f+2,c:-1,rf:f+3,rt:f+1});if(s.cast[side*2+1]&&rook(f-4)&&free(f-1,f-2,f-3))out.push({f,t:f-2,l:f-2,c:-1,rf:f-4,rt:f-1})}}
  if(md==='plague'&&p.sick>0&&near(f).some(q=>b[q]&&!b[q].sick))out.push({f,t:f,l:f,c:-1,sn:1})}
 if(md==='lose'&&out.some(m=>m.c>=0))return out.filter(m=>m.c>=0);
 return out}
function near(q){const r=q/BW|0,c=q%BW,o=[];for(let a=-1;a<2;a++)for(let e=-1;e<2;e++)if((a||e)&&r+a>=0&&r+a<BH&&c+e>=0&&c+e<BW)o.push((r+a)*BW+c+e);return o}
function apply(s,m){const n={...s,b:s.b.slice(),blk:s.blk.slice(),turn:1-s.turn,quiet:s.quiet+1,ply:s.ply+1};let p=n.b[m.f];const x=s.turn,v=m.c>=0?n.b[m.c]:null,md=s.md;
 n.b[m.f]=null;if(v||p.t==='p')n.quiet=0;if(v)n.b[m.c]=null;
 if(p.t==='p'&&(m.l<BW||m.l>=BW*(BH-1))){p={...p,t:'q'};if(md==='pawn')n.crowned=x+1}
 n.b[m.l]=p;n.blk[n.turn]=-1;
 if(s.big){n.ep=p.t==='p'&&m.l===m.t&&Math.abs(m.t-m.f)===16?(m.t+m.f)/2:-1;if(m.rf>=0){n.b[m.rt]=n.b[m.rf];n.b[m.rf]=null}for(const q of[m.f,m.t,m.l])if(q===0||q===4||q===7||q===56||q===60||q===63){n.cast=n.cast.slice();if(q===4||q===7)n.cast[2]=0;if(q===4||q===0)n.cast[3]=0;if(q===60||q===63)n.cast[0]=0;if(q===60||q===56)n.cast[1]=0}}
 if(!md)return n;
 if(md==='plague'){for(let q=0;q<n.b.length;q++){const o=n.b[q];if(o&&o.s===x&&o.sick>0&&o.t!=='k')n.b[q]=o.sick>1?{...o,sick:o.sick-1}:null}
  if(m.sn){for(const q of near(m.f))if(n.b[q]&&!n.b[q].sick)n.b[q]={...n.b[q],sick:n.b[q].s===x?4:4};n.quiet=0}
  else if(n.b[m.l]){if(meds(s).includes(m.l)){if(n.b[m.l].sick)n.b[m.l]={...n.b[m.l],sick:0}}else if(!n.b[m.l].sick&&near(m.l).some(q=>n.b[q]&&n.b[q].sick>0))n.b[m.l]={...n.b[m.l],sick:4}}}
 else if(md==='zombie'){if(v&&v.t!=='z'&&v.t!=='k')n.b[m.f]={t:'z',s:x,id:1000+v.id,lt:v.t,ls:v.s}}
 else if(md==='spikes'){if(n.ply%6===4)for(const q of spk(s))if(n.b[q]&&n.b[q].t!=='k'){n.b[q]=null;n.quiet=0}}
 else if(md==='crumble'){if(n.ply%4===0&&n.ply>s.wait&&cracked(n).length){for(const q of cracked(n))if(n.b[q]&&n.b[q].t!=='k'){n.b[q]=null;n.quiet=0}n.gi+=s.step}}
 else if(md==='assassin'){if(v&&s.vip[v.s]===v.id)n.out=v.s+1}
 return n}
const kingAt=(s,x)=>s.b.findIndex(p=>p&&p.t==='k'&&p.s===x);
// The floor itself can threaten a king: spikes about to rise, or a tile about to fall
function pit(s,x,k){if(s.md==='spikes'){const f=s.ply%6;return spk(s).includes(k)&&(f===3||f===(x?4:2))}if(s.md==='crumble')return gone(s).includes(k)||cracked(s).includes(k)&&(s.ply%4===3||!x&&s.ply%4===2);return false}
const inCheck=(s,x)=>{if(s.md==='lose')return false;const k=kingAt(s,x);return k>=0&&(pit(s,x,k)||moves(s,1-x).some(m=>m.c===k))};
const safe=(s,m)=>!inCheck(apply(s,m),s.turn)&&(m.rf===undefined||!inCheck(s,s.turn)&&!inCheck(apply(s,{f:m.f,t:m.rt,l:m.rt,c:-1}),s.turn));
const legal=s=>{const l=moves(s,s.turn).filter(m=>safe(s,m));return s.md==='pawn'?l.filter(m=>{if(s.b[m.f].t==='p')return true;const n=apply(s,m);return!inCheck(n,n.turn)||moves(n,n.turn).some(x=>safe(n,x))}):l};
const count=(s,x)=>s.b.reduce((n,p)=>n+(p&&p.s===x?1:0),0);
/* Has the game ended? null, or {win: side or -1 for a draw, how} */
function verdict(s,seen=[]){const x=s.turn,md=s.md||'';if(s.out)return{win:2-s.out,how:'vip'};if(s.crowned)return{win:s.crowned-1,how:'crown'};
 if(md==='mob'&&!count(s,1))return{win:0,how:'cleared'};const l=legal(s);
 if(md==='lose')return!l.length?{win:x,how:count(s,x)?'stuckwin':'empty'}:s.quiet>=60?{win:-1,how:'quiet'}:null;
 if(!l.length)return inCheck(s,x)?{win:1-x,how:pit(s,x,kingAt(s,x))?'pit':'mate'}:md==='mate3'?{win:1,how:'held'}:md==='mob'?{win:1-x,how:'cornered'}:{win:-1,how:'stuck'};
 if(md==='mate3'&&s.ply>=5)return{win:1,how:'held'};
 if(s.quiet>=(s.big?md==='normal'?100:60:36))return{win:-1,how:'quiet'};if(md==='pawn'&&!s.b.some(p=>p&&p.t==='p'))return{win:-1,how:'nopawns'};
 const r=s.b.filter(p=>p&&p.t!=='k');if(md!=='mob'&&(!r.length||s.big&&r.length===1&&'nb'.includes(r[0].t)))return{win:-1,how:'bare'};
 if(s.big&&seen.length){const k=print(s);if(seen.filter(y=>y===k).length>2)return{win:-1,how:'again'}}return null}
function score(s){if(s.md==='lose'){let v=0;for(const p of s.b)if(p)v+=(p.s===s.turn?-1:1)*(100+(p.t==='k'?150:VAL[p.t])*.25);return v}
 let v=0;const R=(BH-1)/2,C=(BW-1)/2;for(let i=0;i<s.b.length;i++){const p=s.b[i];if(!p)continue;const r=i/BW|0,c=i%BW,up=p.s?r:BH-1-r;
 let x=VAL[p.t]+(p.t==='p'?s.md==='pawn'?up*up*14:up*9:p.t==='k'?s.big&&s.ply<40?-Math.abs(up)*12:0:10-3*(Math.abs(r-R)+Math.abs(c-C)));if(p.sick>0&&p.t!=='k')x*=.35+.1*p.sick;if(p.sick>0&&p.t==='k')x-=60;v+=p.s===s.turn?x:-x}return v}
/* ---------- The computer player ----------
   1 easy: looks one move ahead and often drifts. 2 medium: sees simple traps. 3 hard: searches as deep as it can in its time. */
let nodes=0,stopAt=0,quiets=[];
const worth=(s,m)=>m.c>=0?VAL[s.b[m.c].t]*10-VAL[s.b[m.f].t]:m.sn?80:0;
// What a move wins on the spot, if anything
function prize(s,m){const md=s.md,v=m.c>=0?s.b[m.c]:null;if(md==='lose')return 0;if(v&&v.t==='k')return md==='pawn'&&s.b[m.f].t!=='p'?2500:90000;if(!md)return 0;
 if(md==='pawn'&&s.b[m.f].t==='p'&&(m.l<BW||m.l>=BW*(BH-1)))return 89000;if(!v)return 0;if(md==='assassin'&&s.vip[v.s]===v.id)return 88000;if(md==='mob'&&!s.turn&&count(s,1)===1)return 88000;return 0}
const tick=()=>{if((++nodes&255)===0&&Date.now()>stopAt)throw tick};
function calmDown(s,a,z,n){tick();const v=score(s);if(s.md==='lose')return v;if(v>=z||n>5)return v;if(v>a)a=v;const ms=moves(s,s.turn).filter(m=>m.c>=0);for(const m of ms){const g=prize(s,m);if(g)return g}
 ms.sort((x,y)=>worth(s,y)-worth(s,x));for(const m of ms){const w=-calmDown(apply(s,m),-z,-a,n+1);if(w>a)a=w;if(a>=z)break}return a}
function search(s,d,a,z,ply=0){if(d<=0)return calmDown(s,a,z,0);tick();const ms=moves(s,s.turn);for(const m of ms){const g=prize(s,m);if(g)return g+d}if(!ms.length)return s.md==='lose'?90000+d:s.md==='mob'?-87000-d:0;
 const k=quiets[ply];if(k||ms.length)ms.sort((x,y)=>(worth(s,y)+(k&&same(y,k)?50:0))-(worth(s,x)+(k&&same(x,k)?50:0)));let best=-1e9;
 for(const m of ms){const v=-search(apply(s,m),d-1,-z,-Math.max(a,best),ply+1);if(v>best)best=v;if(best>=z){if(m.c<0)quiets[ply]=m;break}}
 if((best<-80000||s.md==='pawn'&&best<=-2400&&best>-2600)&&s.md!=='lose'&&s.md!=='mob'&&!inCheck(s,s.turn)&&!s.vip)return 0;return best}
const print=s=>s.turn+s.b.map(p=>p?p.t+p.s+(p.sick||''):'.').join('');
// In the dark it only knows what its own lights show, plus where it last saw each enemy, like a person would
function remember(s){const mem=[0,1].map(x=>{const v=lights(s,x),old=s.mem?s.mem[x]:null,n={};s.b.forEach((p,q)=>{if(p&&p.s!==x)n[p.id]=!old||v.has(q)?q:old[p.id]??q});return n});return{...s,mem}}
function dimmed(s){const x=s.turn,v=lights(s,x),mem=s.mem?s.mem[x]:{},b=s.b.map((p,q)=>p&&p.s!==x&&!v.has(q)?null:p);s.b.forEach((p,q)=>{if(p&&p.s!==x&&!v.has(q)){const g=mem[p.id];if(g!==undefined&&!b[g]&&!v.has(g))b[g]=p}});return{...s,b}}
/* Mate in three: a run of checks that cannot be escaped */
function forced(s,n){for(const m of legal(s)){const a=apply(s,m);if(!inCheck(a,a.turn))continue;const l=legal(a);if(!l.length)return m;if(n>1&&l.length<9&&l.every(r=>forced(apply(a,r),n-1)))return m}return null}
function hold3(s){const left=3-Math.ceil(s.ply/2),l=shuffle(legal(s));let best=l[0],bv=-1;for(const m of l){const n=apply(s,m);let v=9;for(let k=1;k<=left;k++)if(forced(n,k)){v=k;break}if(v>bv){bv=v;best=m}}return best}
function think(s,level=2,o={}){resize(s);const real=legal(s);if(!real.length)return null;
 if(s.md==='mate3'){if(s.turn)return level===1&&Math.random()<.4?real[Math.random()*real.length|0]:hold3(s);const m=forced(s,3-s.ply/2);if(m)return m}
 if(s.vip)s={...s,vip:s.vip.map((v,x)=>x===s.turn?v:-1)}; // it may not peek at your marked piece
 const v0=o.fog?dimmed(s):s,ms=real.map(m=>({m,q:o.fog?{...m,c:v0.b[m.l]&&v0.b[m.l].s!==s.turn?m.l:-1}:m,v:0}));shuffle(ms);
 const seen=o.seen||[],stale=n=>seen.includes(print(n))?-45:0,noise=()=>level===1?(Math.random()-.5)*260:level===2?(Math.random()-.5)*50:o.showy?Math.random()*30:s.big&&s.ply<8?Math.random()*24:0,hunt=m=>s.vip&&m.c>=0&&'nbr'.includes(s.b[m.c].t)?170:0,taste=m=>(o.showy&&m.c>=0?70:0)+hunt(m);
 if(level===1&&Math.random()<.2)return ms[0].m;
 nodes=0;stopAt=Date.now()+(o.ms||900);quiets=[];let best=ms[0];
 const top=level===1?1:level===2?2:14;for(let d=1;d<=top;d++){let a=-1e9,b=null;try{for(const x of ms){const g=prize(v0,x.q);if(g>80000)return x.m;const n=apply(v0,x.q),add=stale(n)+taste(x.m)+noise();const w=-search(n,d-1,-1e9,-(a-add),1)+add;x.v=w;if(w>a){a=w;b=x}}}catch(e){if(e!==tick)throw e;if(b&&b!==best&&a>best.v)best=b;break}
  if(b)best=b;if(a>80000||ms.length===1)break;if(level===3){ms.sort((x,y)=>y.v-x.v);const i=ms.indexOf(best);ms.splice(i,1);ms.unshift(best)}}
 return best.m}
const same=(a,b)=>a.f===b.f&&a.t===b.t&&a.l===b.l;
const canBlock=(s,q)=>!s.b[q]&&!(hole(s)&&tun(s).includes(q))&&s.left[s.turn]>0&&s.blk[s.turn]<0&&q!==s.blk[1-s.turn];
function withBlock(s,q){const n={...s,blk:s.blk.slice(),left:s.left.slice()};n.blk[s.turn]=q;n.left[s.turn]--;return n}
function thinkBlock(s,m){stopAt=Date.now()+4000;if(!s.left[s.turn]||s.ply<2||inCheck(s,s.turn))return -1;const base=search(apply(s,m),1,-1e9,1e9);let bq=-1,bv=base-200;
 for(let q=0;q<s.b.length;q++){if(!canBlock(s,q))continue;const n=withBlock(s,q);if(!legal(n).some(x=>same(x,m)))continue;const v=search(apply(n,m),1,-1e9,1e9);if(v<bv){bv=v;bq=q}}return bq}
function lights(s,side=0){const v=new Set;s.b.forEach((p,i)=>{if(p&&p.s===side){v.add(i);for(const q of near(i))v.add(q)}});return v}
function brain(s,level,o){resize(s);const m=think(s,level,o);return{m,q:m&&level>1&&!o.noBlock?thinkBlock(s,m):-1}}
if(typeof document==='undefined'&&typeof postMessage==='function')onmessage=e=>{const{id,s,level,o}=e.data;postMessage({id,...brain(s,level,o)})};
