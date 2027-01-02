/* ---------- Rules: chess on small boards, one twist per world, and the game modes ----------
   A state carries w (world) and md (mode). With no md, the world's own twist applies. */
let BW=6,BH=7;const VAL={p:100,n:300,b:310,r:480,q:900,k:100000,z:210};
const resize=s=>{BW=s.X||(s.big?8:6);BH=s.Y||(s.big?8:7)}; // board size of the game being played
const TUN=[24,17],TUN8=[32,31],tun=s=>s.big?TUN8:TUN,hole=s=>!s.md&&!s.shape&&(s.w===0||s.w===3); // wormholes, in the two car worlds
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
/* Escape the maze: walls that slide about, a beast on the prowl, and a way out only a king can use.
   walls: squares that are shut. plan: which walls slide next, as [from,to]. beast: where it is. prey: the square it steps on next. hunt: whose pieces it is after.
   Everything it is going to do is worked out from the state, so the player, the search and undo all see the same thing. */
const DOOR=16,PROWL=4,SLIDE=8,exits=s=>s.md!=='maze'?[]:s.big?[24,32]:[18],doorOpen=s=>s.ply>=DOOR;
const chance=n=>{n=Math.imul(n^n>>>15,n|1);n^=n+Math.imul(n^n>>>7,n|61);return((n^n>>>14)>>>0)/4294967296};
const steps=q=>{const r=q/BW|0,c=q%BW,o=[];if(r)o.push(q-BW);if(r<BH-1)o.push(q+BW);if(c)o.push(q-1);if(c<BW-1)o.push(q+1);return o};
function joined(w,n){const seen=new Set([0]),l=[0];while(l.length)for(const q of steps(l.pop()))if(!w.includes(q)&&!seen.has(q)){seen.add(q);l.push(q)}return seen.size===n-w.length} // every open square can be walked to
const inMaze=q=>{const r=q/BW|0;return r>1&&r<BH-2};
function planWalls(s){const plan=[],ex=exits(s),n=s.b.length;let w=s.walls.slice();const want=s.big?4:2;for(let k=0;k<40&&plan.length<want;k++){const R=j=>chance(s.seed+s.ply*977+k*131+j),i=R(1)*w.length|0,f=w[i];if(plan.some(p=>p[1]===f))continue;
  const l=steps(f).filter(q=>inMaze(q)&&!w.includes(q)&&!ex.includes(q)&&q!==s.beast&&!plan.some(p=>p[0]===q));if(!l.length)continue;const to=l[R(2)*l.length|0],v=w.slice();v[i]=to;if(joined(v,n)){plan.push([f,to]);w=v}}return plan}
// The beast walks towards the nearest piece of the side it is hunting
function sniff(s){const ex=exits(s),from=new Map([[s.beast,-1]]),l=[s.beast];for(let i=0;i<l.length;i++){let q=l[i];if(q!==s.beast&&s.b[q]&&s.b[q].s===s.hunt){while(from.get(q)!==s.beast)q=from.get(q);return q}
  const o=steps(q).filter(x=>!from.has(x)&&!s.walls.includes(x)&&!ex.includes(x));if(chance(s.seed+s.ply*31+q)<.5)o.reverse();for(const x of o){from.set(x,q);l.push(x)}}return -1}
function mazeTurn(n){let moved=false;if(n.ply%PROWL===0&&n.ply>=8&&n.prey>=0){const v=n.b[n.prey];if(v&&v.t==='k'&&!n.opt)n.maul=v.s+1;else if(v){n.b[n.prey]=null;n.quiet=0;if(v.s===n.hunt)n.hunt=1-n.hunt}n.beast=n.prey;moved=true}
 if(n.ply%SLIDE===0){const w=n.walls.slice();for(const[f,t]of n.plan)if(!n.b[t]&&t!==n.beast&&!w.includes(t)){const v=w.slice();v[v.indexOf(f)]=t;if(joined(v,n.b.length))w.splice(0,w.length,...v)}n.walls=w;n.plan=planWalls(n);moved=true}
 if(moved)n.prey=sniff(n)}
const ways=new WeakMap; // how many king steps from each square to the door, for one set of walls
function wayOut(s){let d=ways.get(s.walls);if(d)return d;d=Array(s.b.length).fill(99);const l=[...exits(s)];l.forEach(q=>d[q]=0);for(let i=0;i<l.length;i++)for(const q of near(l[i]))if(d[q]===99&&!s.walls.includes(q)){d[q]=d[l[i]]+1;l.push(q)}ways.set(s.walls,d);return d}
const PULL=[0,120,70,42,24,12,4],pull=(s,q)=>(PULL[wayOut(s)[q]]||0)*(s.ply>=DOOR-6?1:.3);
const shuffle=a=>{for(let i=a.length;i--;){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const sizes=md=>md==='mate3'?[0]:[0,1]; // which boards a mode can be played on: small, full
/* Back rows. Proper: the usual order (the small board has room for one knight and one bishop). Shuffled: mixed up, the same for both sides */
const PROPER=['rnbqkr','rnbqkbnr'],canMix=md=>md!=='mate3'&&md!=='mob'&&md!=='swap';
const rowsOf=r=>{const X=r.length,e='.'.repeat(X);return[r,'p'.repeat(X),...Array(X===8?4:3).fill(e),'P'.repeat(X),r.toUpperCase()]};
function mixed(big){const base=PROPER[big?1:0];for(;;){const r=shuffle([...base]).join('');if(r!==base&&(!big||(r.indexOf('b')+r.lastIndexOf('b'))%2))return r}} // bishops stay on opposite colours
/* mix: 0 proper places, 1 shuffled, 2 the part-played board behind the title */
/* ---------- A year of modes: Tick Tock, Cops and Robbers, Shifty Floor, No Parking, Turncoat and The Giant ----------
   A move with sp is something other than walking: arm (light a bomb), loot (pick who starts with it), pass and fake (hand it on, or pretend to), turn (call in your spy), poke (the giant).
   f is the piece it belongs to and t the square to tap. s.won = side + 1, or 3 for a draw, is set when a mode ends the game itself; s.how says why. */
const YEAR=['tick','cops','shelf','park','turn','giant','hurry'];
const racing=s=>s.md==='maze'&&!!s.opt; // Escape the maze, Runner version: run[x] is the id of side x's runner
const lostKings=s=>s.md==='lose'||s.md==='cops'||racing(s); // kings are nobody special
const turnOf=(s,side)=>s.turn===side?s.ply:s.ply+1; // when this side next moves
/* Tick Tock */
const FUSE=10,reach=s=>s.opt?2:1,bombs=s=>{const o=[];if(s.md==='tick')for(let q=0;q<s.b.length;q++)if(s.b[q]&&s.b[q].boom)o.push(q);return o};
const inBlast=(s,q,k)=>{const n=reach(s);return Math.abs((q/BW|0)-(k/BW|0))<=n&&Math.abs(q%BW-k%BW)<=n};
const blast=(s,q)=>s.b.map((_,k)=>k).filter(k=>inBlast(s,q,k));
const armDue=(s,x)=>s.md==='tick'&&s.turn===x&&s.ply>=s.arm[x]&&!s.b.some(p=>p&&p.s===x&&p.boom)&&s.b.some(p=>p&&p.s===x&&p.t==='p');
/* Cops and Robbers: side 0 robs. The cops start without their queen, or they win nine times in ten. loot is the id of whoever has it, may is everyone the cops think might */
const LATE=s=>60,holder=s=>s.b.findIndex(p=>p&&p.id===s.loot),RATTLE=10;
/* Shifty Floor: only the middle moves. shelf is the next strip to go: {r or c, d} */
const SHIFT=6,inner=q=>{const r=q/BW|0;return r>1&&r<BH-2};
const strip=f=>f.r!==undefined?Array.from({length:BW},(_,c)=>f.r*BW+c):Array.from({length:BH-4},(_,r)=>(r+2)*BW+f.c);
function planShelf(s){const R=k=>chance(s.seed+s.ply*613+k*97),d=R(1)<.5?1:-1;return R(2)<.6?{r:2+(R(3)*(BH-4)|0),d}:{c:R(3)*BW|0,d}}
function slideFloor(s){const f=s.shelf,l=strip(f),n=l.length,was=[0,1].map(x=>inCheck(s,x)),b=s.b.slice();l.forEach((q,i)=>b[l[(i+f.d+n)%n]]=s.b[q]);const t={...s,b,...(s.big?{ep:-1}:{})};return[0,1].some(x=>!was[x]&&inCheck(t,x))?null:t}
/* No Parking: a ticket says how many of its owner's turns a piece has left */
const ticketed=(s,x)=>s.b.findIndex(p=>p&&p.s===x&&p.tix),idle=s=>s.ply-6;
const canMove=(s,x,q)=>{const t={...s,md:'normal'};return moves(t,x).some(m=>m.f===q&&!inCheck(apply(t,m),x))};
const canTicket=(s,q)=>{const p=s.b[q];return s.md==='park'&&s.tix[s.turn]>0&&s.ply>=8&&!!p&&p.s!==s.turn&&p.t!=='k'&&(p.mv||0)<=idle(s)&&ticketed(s,1-s.turn)<0&&canMove(s,1-s.turn,q)};
function withTicket(s,q){const n={...s,b:s.b.slice(),tix:s.tix.slice(),dropped:q};n.b[q]={...n.b[q],tix:2};n.tix[s.turn]--;return n}
/* Turncoat: spy[x] is the id of the enemy piece that works for side x, or -1 once it has shown itself */
const SPYFROM=s=>s.big?[10,9]:[12,7]; // the side that moves second may call its spy first, which makes up for not starting
/* The Giant walks every four half-turns, onto its footprint. It can only be poked in the first round of the four, so everybody gets a turn to run after a poke, and only once before each step, or the side that moves second always has the last word. Kings are warned like any other check */
const STOMP=4,pokeAt=s=>{const o=[];if(s.md==='giant'&&s.pokes[s.turn]>0&&s.ply%STOMP<2&&!s.poked)for(const q of near(s.giant))if(q!==s.prey&&!(s.b[q]&&s.b[q].t==='k'))o.push(q);return o};
function planGiant(s){const l=near(s.giant).filter(q=>q!==s.trod),w=l.map(q=>s.b[q]?s.b[q].t==='k'?1:2.2:1);let n=chance(s.seed+s.ply*389)*w.reduce((a,c)=>a+c,0);for(let i=0;i<l.length;i++)if((n-=w[i])<0)return l[i];return l[0]}
function freshYear(s,opt){const b=s.b,n=b.length,X=s.big?8:6,Y=s.big?8:7;resize(s);s.seed=Math.random()*1e9|0;if(opt)s.opt=1;
 if(s.md==='tick')s.arm=[6,6]; // tested: staggering the two sides, or a three-square bang, gave one side a clear edge
 if(s.md==='cops'){s.loot=-1;s.cast=[0,0,0,0];if(opt)s.may=[];b[b.findIndex(p=>p&&p.s&&p.t==='q')]=null}
 if(s.md==='shelf')s.shelf=planShelf(s);
 if(s.md==='park')s.tix=[2,2];
 if(s.md==='turn')s.spy=[1,0].map(x=>shuffle(b.filter(p=>p&&p.s===x&&'nbr'.includes(p.t)))[0].id);
 if(s.md==='giant'){s.giant=(Y>>1)*X+(X>>1)-(Math.random()*2|0);if(s.big&&Math.random()<.5)s.giant-=X;s.trod=-1;s.pokes=[3,3];s.prey=planGiant(s)}}
/* Everything that is not walking */
function extras(s,side){const o=[],b=s.b,md=s.md;if(s.turn!==side)return o;
 if(md==='tick'){if(armDue(s,side))b.forEach((p,q)=>{if(p&&p.s===side&&p.t==='p')o.push({f:q,t:q,l:q,c:-1,sp:'arm'})})}
 else if(md==='cops'&&!side){if(s.loot<0)b.forEach((p,q)=>{if(p&&!p.s)o.push({f:q,t:q,l:q,c:-1,sp:'loot'})});
  else b.forEach((p,f)=>{if(!p||p.s)return;const real=p.id===s.loot;if(real||s.opt)for(const q of near(f))if(b[q]&&!b[q].s)o.push({f,t:q,l:f,c:-1,sp:real?'pass':'fake'})})}
 else if(md==='turn'&&s.ply>=SPYFROM(s)[side]&&s.spy[side]>=0&&!inCheck(s,side)){const q=b.findIndex(p=>p&&p.id===s.spy[side]&&p.s!==side);if(q>=0){const m={f:q,t:q,l:q,c:-1,sp:'turn'};if(!inCheck(apply(s,m),1-side))o.push(m)}}
 else if(racing(s)){if(s.run[side]<0)b.forEach((p,q)=>{if(p&&p.s===side&&'nbr'.includes(p.t))o.push({f:q,t:q,l:q,c:-1,sp:'run'})})}
 else if(md==='giant'){const f=near(s.giant).find(q=>b[q]&&b[q].s===side);if(f!==undefined)for(const t of pokeAt(s))o.push({f,t,l:f,c:-1,sp:'poke'})}
 return o}
function special(s,n,m){const x=s.turn;
 if(m.sp==='arm')n.b[m.f]={...n.b[m.f],boom:n.ply+FUSE};
 else if(m.sp==='loot'){n.loot=n.b[m.f].id;if(s.may)n.may=n.b.filter(p=>p&&!p.s).map(p=>p.id)}
 else if(m.sp==='pass'||m.sp==='fake'){const a=n.b[m.f].id,c=n.b[m.t].id;if(m.sp==='pass')n.loot=c;if(s.may&&s.may.includes(a)&&!s.may.includes(c))n.may=[...s.may,c]}
 else if(m.sp==='turn'){n.b[m.f]={...n.b[m.f],s:x};n.spy=n.spy.slice();n.spy[x]=-1;n.quiet=0}
 else if(m.sp==='run'){n.run=n.run.slice();n.run[x]=n.b[m.f].id}
 else if(m.sp==='poke'){n.prey=m.t;n.poked=1;n.pokes=n.pokes.slice();n.pokes[x]--}
 if(!lostKings(s))n.blk[n.turn]=-1}
/* What the mode does once a move is finished */
function yearTurn(s,n,m,v){const md=s.md,x=s.turn;
 if(racing(s)){if(v&&s.run[v.s]===v.id){n.won=x+1;n.how='caught'}else if(!m.sp&&n.b[m.l].id===s.run[x]&&exits(s).includes(m.l)){n.won=x+1;n.how='ranout'}else{const e=s.prey>=0?n.b[s.prey]:null;mazeTurn(n);if(e&&!n.b.includes(e)&&n.run[e.s]===e.id){n.won=2-e.s;n.how='eaten'}}return}
 if(md==='tick'){const q=n.b.findIndex(p=>p&&p.boom===n.ply);if(q>=0){let hit=0;for(const k of blast(s,q)){const p=n.b[k];if(p&&p.t==='k')hit|=1<<p.s;else n.b[k]=null}n.quiet=0;n.bang=q;if(hit){n.won=hit===3?3:hit===1?2:1;n.how='boom'}}else if(n.bang!==undefined)delete n.bang;
  for(const y of[0,1])if(s.b.some(p=>p&&p.s===y&&p.boom)&&!n.b.some(p=>p&&p.s===y&&p.boom)){n.arm=n.arm.slice();n.arm[y]=n.ply+4}}
 else if(md==='cops'){if(v&&v.id===s.loot&&x){n.won=2;n.how='nabbed';return}
  if(s.may&&!m.sp){const p=n.b[m.l],d=Math.max(Math.abs((m.f/BW|0)-(m.t/BW|0)),Math.abs(m.f%BW-m.t%BW));if(!x&&d>2&&p&&s.b[m.f].t!=='n'||v&&!v.s){const o=v&&!v.s?v.id:p.id;n.may=s.may.filter(i=>i!==o)}}
  const h=holder(n);if(h>=0&&h<BW){n.won=1;n.how='loot'}else if(n.ply>=LATE(s)){n.won=2;n.how='late'}
  if(s.may&&n.ply%RATTLE===0)n.may=[n.loot]}
 else if(md==='shelf'){if(n.ply%SHIFT===0){const t=slideFloor(n);if(t){n.b=t.b;if(s.big)n.ep=-1}n.jam=t?0:1;n.shelf=planShelf(n)}}
 else if(md==='park'){const q=m.sp?-1:m.l;if(q>=0&&n.b[q]){n.b[q]={...n.b[q],mv:n.ply};delete n.b[q].tix}if(m.rf>=0&&n.b[m.rt])n.b[m.rt]={...n.b[m.rt],mv:n.ply,tix:undefined};delete n.dropped;
  const k=ticketed(s,x);if(k>=0&&k!==m.f&&n.b[k]&&n.b[k].tix&&!inCheck(s,x)&&canMove(s,x,k)){const p=n.b[k];if(p.tix>1)n.b[k]={...p,tix:p.tix-1};else{n.b[k]=null;n.quiet=0}}}
 else if(md==='turn'){if(v&&s.spy.includes(v.id))n.spy=n.spy.map(i=>i===v.id?-1:i)}
 else if(md==='giant'){if(n.ply%STOMP===0){const p=n.b[n.prey];if(p&&p.t==='k'){n.won=2-p.s;n.how='squash'}else if(p){n.b[n.prey]=null;n.quiet=0}n.trod=n.giant;n.giant=n.prey;delete n.poked;n.prey=planGiant(n)}}}
/* The floor can threaten a king in these modes too */
function yearPit(s,x,k){const mine=s.turn===x;
 if(s.md==='tick'){for(const q of bombs(s)){const L=s.b[q].boom-s.ply;if(inBlast(s,q,k)&&(s.b[q].s===x?mine&&L===1:mine?L===2:L===1))return true}return false}
 if(s.md==='giant'){const f=s.ply%STOMP;return s.prey===k&&(f===3||!x&&f===2)}
 return false}
/* Moves for the search: bombs must be lit when they are due */
function gen(s){const l=moves(s,s.turn);if(!s.seed||s.md==='maze'&&!s.opt)return l;const e=extras(s,s.turn);if(e.length&&(e[0].sp==='loot'||e[0].sp==='run'||e[0].sp==='arm'&&!inCheck(s,s.turn)))return e;
 return e.length?l.concat(e.filter(m=>m.sp!=='fake')):l}
/* What the modes add to a position, seen from side 0 */
function yearScore(s){const b=s.b;let v=0;
 if(s.md==='tick'){for(const q of bombs(s)){const L=s.b[q].boom-s.ply,w=L<=2?.75:L<=4?.3:L<=6?.14:.06;for(const k of blast(s,q)){const p=b[k];if(p&&k!==q)v-=(p.s?-1:1)*w*(p.t==='k'?700:VAL[p.t])}}}
 else if(s.md==='giant'&&s.prey>=0){const p=b[s.prey],f=STOMP-s.ply%STOMP;if(p)v-=(p.s?-1:1)*(p.t==='k'?60:VAL[p.t]*(f>2?.12:.4))}
 else if(s.md==='park')for(const p of b)if(p&&p.tix)v-=(p.s?-1:1)*VAL[p.t]*.12;
 return v}
function copScore(s){const b=s.b,h=holder(s);let v=0;for(let i=0;i<b.length;i++){const p=b[i];if(!p)continue;const r=i/BW|0,c=i%BW,w=(p.t==='k'?280:VAL[p.t])*.35;v+=p.s?-w:w;
  if(p.s&&h>=0){const hr=h/BW|0,d=Math.max(Math.abs(hr-r),Math.abs(h%BW-c));v-=Math.max(0,5-d)*6+(r<hr?8:0)}else if(!p.s&&h>=0&&i!==h)v+=(BH-1-r)*6+(near(h).includes(i)?14:0)}
 if(h>=0){const r=h/BW|0,hold=b[h].t;v+=[0,900,560,340,200,110,45,0][r]+({p:-20,n:15,b:5,r:10,q:25,k:10}[hold]||0);v-=Math.max(0,s.ply-LATE(s)*.4)*r*3}
 return v}
function runScore(s){let v=0;const b=s.b;for(let i=0;i<b.length;i++){const p=b[i];if(!p)continue;const r=i/BW|0,c=i%BW;let w=p.t==='k'?280:VAL[p.t];if(p.t==='p')w+=(p.s?r:BH-1-r)*4;else if(p.id===s.run[p.s]){w+=pull(s,i)*2.5;if(i===s.prey)w-=150}else{w+=12-3*(Math.abs(r-(BH-1)/2)+Math.abs(c-(BW-1)/2));const d=wayOut(s)[i];if(d<3)w+=18-d*5}v+=p.s?-w:w}return v}
const wonBy=s=>s.won===3?0:s.won-1===s.turn?90000:-90000;
/* Who do the cops think has it? Anyone who might, but more likely somebody near home */
function guessLoot(s){const l=[];s.b.forEach((p,q)=>{if(p&&s.may.includes(p.id))l.push([p.id,(BH-(q/BW|0))**2])});let n=Math.random()*l.reduce((a,c)=>a+c[1],0);for(const[i,w]of l)if((n-=w)<0)return i;return l.length?l[0][0]:-1}
/* What the computer is not supposed to know */
function blinkered(s){if(s.md==='turn')return{...s,spy:s.spy.map((v,x)=>x===s.turn?v:-1)};if(s.may&&s.turn&&s.loot>=0)return{...s,loot:guessLoot(s),may:undefined};return s}
/* Is there an enemy piece that a ticket would really bother? */
function thinkTicket(s,m,ms=400){if(s.md!=='park'||s.tix[s.turn]<1||s.ply<8||inCheck(s,s.turn))return -1;const list=[];for(let q=0;q<s.b.length;q++)if(q!==m.c&&canTicket(s,q))list.push(q);if(!list.length)return -1;
 const n=apply(s,m),y=n.turn,l=moves(n,y).filter(k=>safe(n,k));if(!l.length)return -1;nodes=0;stopAt=Date.now()+ms;let best=-1,bv=70;try{const val=new Map(l.map(k=>[k,-search(apply(n,k),1,-1e9,1e9)])),top=Math.max(...val.values());
  for(const q of list){if(!n.b[q])continue;let a=-1e9;for(const[k,v]of val)if(k.f===q&&v>a)a=v;const w=Math.min(VAL[n.b[q].t]*.9,top-a);if(w>bv){bv=w;best=q}}}catch(e){if(e!==tick)throw e}return best}
function fresh(w,md='',n,big=md==='normal',mix=0,opt=0){let id=0;big=big&&sizes(md).includes(1);const b=[],rows=md==='mob'?big?MOB8:MOB:md==='mate3'?MATES[(n??Math.random()*MATES.length|0)%MATES.length].match(/.{6}/g):mix===2&&!big?START[w]:rowsOf(mix===1?mixed(big):PROPER[big?1:0]);
 rows.forEach(r=>{for(const c of r)b.push(c==='.'?null:{t:c.toLowerCase(),s:c===c.toLowerCase()?1:0,id:id++})});
 const s={w,b,turn:0,blk:[-1,-1],left:w===1&&!md?[2,2]:[0,0],quiet:0,ply:0};if(big){s.big=1;s.cast=md==='swap'||md==='lose'?[0,0,0,0]:md==='mob'?[1,1,0,0]:[1,1,1,1];s.ep=-1}if(big&&mix===1){const k=b[60].t==='k';s.cast=s.cast.map((c,i)=>c&&k&&b[[63,56,7,0][i]].t==='r'?1:0)}if(!md)return s;s.md=md;if(YEAR.includes(md)){freshYear(s,opt);return s}const X=big?8:6,Y=big?8:7;
 if(md==='plague')for(const x of[0,1]){const q=b.map((p,q)=>p&&p.s===x&&p.t==='p'?q:-1).filter(q=>q>=0).sort((a,c)=>Math.abs(a%X-X/2+.4)-Math.abs(c%X-X/2+.4))[0];b[q]={...b[q],sick:5}}
 if(md==='assassin')s.vip=[0,1].map(x=>shuffle(b.filter(p=>p&&p.s===x&&'nbr'.includes(p.t)))[0].id);
 if(md==='crumble'){const ring=q=>{const r=q/X|0,c=q%X;return Math.min(r,c,Y-1-r,X-1-c)+Math.random()*.8},k=new Map([...Array(X*Y).keys()].map(q=>[q,ring(q)]));s.order=[...k.keys()].sort((a,c)=>k.get(a)-k.get(c)).slice(0,big?45:28);s.gi=0;s.step=big?3:2;s.wait=8}
 if(md==='maze'){if(opt){s.opt=1;s.run=[-1,-1];if(big)s.cast=[0,0,0,0]}s.seed=Math.random()*1e9|0;resize(s);const n=X*Y,ex=exits(s),mid=Y>>1,pairs=[],flip=q=>(Y-1-(q/X|0))*X+q%X;for(let q=2*X;q<(Y%2?mid+1:mid)*X;q++)if(!ex.includes(q))pairs.push(q);
  for(;;){const w=[];s.beast=(big?mid-(Math.random()*2|0):mid)*X+(X>>1)-(Math.random()*2|0);for(const q of shuffle([...pairs])){const a=q===flip(q)?[q]:[q,flip(q)];if(w.length+a.length<=(big?10:5)&&!a.includes(s.beast))w.push(...a)}if(joined(w,n)){s.walls=w;break}}
  s.hunt=big?s.beast>=mid*X?1:0:Math.random()*2|0;s.plan=planWalls(s);s.prey=sniff(s)}
 return s}
function moves(s,side){const out=[],b=s.b,md=s.md||'',sh=[s.blk[0],s.blk[1],...(s.holes||[])];if(md==='crumble')sh.push(...gone(s));else if(spikesUp(s))sh.push(...spk(s));else if(md==='maze')sh.push(...s.walls,s.beast);else if(md==='giant')sh.push(s.giant);const when=md==='tick'?turnOf(s,side):0,heavy=md==='cops'&&!side?s.loot:s.run?s.run[side]:-2;const ex=exits(s);
 const T=tun(s);
 let weak=false;const add=(f,t)=>{let l=t,c=-1;const v=b[t];if(!v&&ex.includes(t)&&(s.opt?b[f].id!==s.run[b[f].s]:b[f].t!=='k'||!doorOpen(s)))return;if(s.opt&&ex.includes(t)&&!doorOpen(s))return;if(v){if(v.s===side||weak)return;c=t}
  else if(s.lifts&&s.lifts[t]!==undefined){const o=s.lifts[t],e=b[o];if(!e)l=o;else if(e.s!==side){l=o;c=o}}
  else if(!md&&hole(s)&&(t===T[0]||t===T[1])){const o=t===T[0]?T[1]:T[0],e=b[o];if(!e)l=o;else if(e.s!==side){l=o;c=o}}
  if(c>=0&&s.pots&&armoured(s,b[c]))return;
  out.push({f,t,l,c})};
 const shut=q=>sh.includes(q);
 for(let f=0;f<b.length;f++){const p=b[f];if(!p||p.s!==side||p.boom&&p.boom-when<2||s.only>=0&&f!==s.only||s.frz&&splatted(s,p))continue;const r=f/BW|0,c=f%BW,t=md==='swap'?SWAP[p.t]:p.t;weak=p.t==='k'&&p.sick>0;
  const go=(dr,dc)=>{const R=r+dr,C=c+dc;return R<0||C<0||R>=BH||C>=BW||shut(R*BW+C)?-1:R*BW+C};
  if(t==='p'){const d=side?1:-1;let q=go(d,0);if(q>=0&&!b[q]){add(f,q);if(s.big&&r===(side?1:6)){q=go(2*d,0);if(q>=0&&!b[q])add(f,q)}else if(s.two&&r===(side?1:BH-2)){q=go(2*d,0);if(q>=0&&!b[q])add(f,q)}}
   if(s.holes&&s.holes.includes((r+d)*BW+c))for(const e of[-1,1]){q=go(d,e);if(q>=0&&!b[q])add(f,q)}
   for(const e of[-1,1]){q=go(d,e);if(q<0)continue;if(b[q]){if(b[q].s!==side)add(f,q)}else if(s.big&&q===s.ep&&b[q-d*BW]&&b[q-d*BW].s!==side)out.push({f,t:q,l:q,c:q-d*BW})}}
  else if(t==='n'){for(const[a,e]of[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]){const q=go(a,e);if(q>=0)add(f,q)}}
  else{const one=t==='k'||t==='z',most=p.id===heavy?2:9;for(let a=-1;a<2;a++)for(let e=-1;e<2;e++){if(!a&&!e||t==='r'&&a&&e||t==='b'&&!(a&&e))continue;
   for(let i=1;;i++){const q=go(a*i,e*i);if(q<0)break;add(f,q);if(b[q]||one||i>=most)break}}
   if(t==='k'&&s.big&&f===(side?4:60)&&!p.sick){const rook=q=>b[q]&&b[q].t==='r'&&b[q].s===side,free=(...a)=>a.every(q=>!b[q]&&!shut(q));if(s.cast[side*2]&&rook(f+3)&&free(f+1,f+2))out.push({f,t:f+2,l:f+2,c:-1,rf:f+3,rt:f+1});if(s.cast[side*2+1]&&rook(f-4)&&free(f-1,f-2,f-3))out.push({f,t:f-2,l:f-2,c:-1,rf:f-4,rt:f-1})}}
  if(md==='plague'&&p.sick>0&&near(f).some(q=>b[q]&&!b[q].sick))out.push({f,t:f,l:f,c:-1,sn:1})}
 if(md==='lose'&&out.some(m=>m.c>=0))return out.filter(m=>m.c>=0);
 return out}
function near(q){const r=q/BW|0,c=q%BW,o=[];for(let a=-1;a<2;a++)for(let e=-1;e<2;e++)if((a||e)&&r+a>=0&&r+a<BH&&c+e>=0&&c+e<BW)o.push((r+a)*BW+c+e);return o}
function apply(s,m){if(m.x)return splash(applyTrick(s,m));const n={...s,b:s.b.slice(),blk:s.blk.slice(),turn:1-s.turn,quiet:s.quiet+1,ply:s.ply+1};let p=n.b[m.f];const x=s.turn,v=m.c>=0?n.b[m.c]:null,md=s.md;
 if(m.sp){if(s.big)n.ep=-1;special(s,n,m);yearTurn(s,n,m,null);return n}
 n.b[m.f]=null;if(v||p.t==='p')n.quiet=0;if(v)n.b[m.c]=null;
 if(p.t==='p'&&(m.l<BW||m.l>=BW*(BH-1))){p={...p,t:'q'};if(p.boom)delete p.boom;if(md==='pawn')n.crowned=x+1}
 n.b[m.l]=p;n.blk[n.turn]=-1;
 if(s.big){n.ep=p.t==='p'&&m.l===m.t&&Math.abs(m.t-m.f)===16?(m.t+m.f)/2:-1;if(m.rf>=0){n.b[m.rt]=n.b[m.rf];n.b[m.rf]=null}for(const q of[m.f,m.t,m.l])if(q===0||q===4||q===7||q===56||q===60||q===63){n.cast=n.cast.slice();if(q===4||q===7)n.cast[2]=0;if(q===4||q===0)n.cast[3]=0;if(q===60||q===63)n.cast[0]=0;if(q===60||q===56)n.cast[1]=0}}
 if(s.pots&&s.pots[x]&&s.pots[x][0]===p.id){n.pots=s.pots.slice();n.pots[x]=null}if(s.air)splash(n);
 if(s.gate!==undefined&&!x&&p.t==='k'&&m.l===s.gate){n.won=1;n.how='gate'}if(s.hush&&!x&&v&&v.t==='q'){n.won=1;n.how='hush'}
 if(!md)return n;
 if(md==='plague'){for(let q=0;q<n.b.length;q++){const o=n.b[q];if(o&&o.s===x&&o.sick>0&&o.t!=='k')n.b[q]=o.sick>1?{...o,sick:o.sick-1}:null}
  if(m.sn){for(const q of near(m.f))if(n.b[q]&&!n.b[q].sick)n.b[q]={...n.b[q],sick:n.b[q].s===x?4:4};n.quiet=0}
  else if(n.b[m.l]){if(meds(s).includes(m.l)){if(n.b[m.l].sick)n.b[m.l]={...n.b[m.l],sick:0}}else if(!n.b[m.l].sick&&near(m.l).some(q=>n.b[q]&&n.b[q].sick>0))n.b[m.l]={...n.b[m.l],sick:4}}}
 else if(md==='zombie'){if(v&&v.t!=='z'&&v.t!=='k')n.b[m.f]={t:'z',s:x,id:1000+v.id,lt:v.t,ls:v.s}}
 else if(md==='spikes'){if(n.ply%6===4)for(const q of spk(s))if(n.b[q]&&n.b[q].t!=='k'){n.b[q]=null;n.quiet=0}}
 else if(md==='crumble'){if(n.ply%4===0&&n.ply>s.wait&&cracked(n).length){for(const q of cracked(n))if(n.b[q]&&n.b[q].t!=='k'){n.b[q]=null;n.quiet=0}n.gi+=s.step}}
 else if(racing(s))yearTurn(s,n,m,v);
 else if(md==='maze'){if(p.t==='k'&&exits(s).includes(m.l))n.free=x+1;mazeTurn(n)}
 else if(YEAR.includes(md))yearTurn(s,n,m,v);
 else if(md==='assassin'){if(v&&s.vip[v.s]===v.id)n.out=v.s+1}
 return n}
const kingAt=(s,x)=>s.b.findIndex(p=>p&&p.t==='k'&&p.s===x);
// The floor itself can threaten a king: spikes about to rise, or a tile about to fall
function pit(s,x,k){if(s.seed&&s.md!=='maze')return yearPit(s,x,k);if(s.md==='maze'){const f=s.ply%PROWL;return s.maul===x+1||s.ply>4&&s.prey===k&&(f===3||!x&&f===2)}if(s.md==='spikes'){const f=s.ply%6;return spk(s).includes(k)&&(f===3||f===(x?4:2))}if(s.md==='crumble')return gone(s).includes(k)||cracked(s).includes(k)&&(s.ply%4===3||!x&&s.ply%4===2);return false}
const inCheck=(s,x)=>{if(lostKings(s))return false;const k=kingAt(s,x);return k>=0&&(pit(s,x,k)||moves(s,1-x).some(m=>m.c===k))};
const unhurt=(s,m)=>{const n=apply(s,m);return n.won?n.won===3||n.won-1===s.turn:!inCheck(n,s.turn)};
const safe=(s,m)=>unhurt(s,m)&&(m.rf===undefined||!inCheck(s,s.turn)&&!inCheck(apply(s,{f:m.f,t:m.rt,l:m.rt,c:-1}),s.turn));
const legal=s=>{const l=(s.md==='cops'||s.md==='tick'?gen(s).concat(s.opt&&s.md==='cops'&&s.loot>=0?extras(s,s.turn).filter(m=>m.sp==='fake'):[]):gen(s)).filter(m=>safe(s,m));if(s.md==='tick'&&!l.length)return moves(s,s.turn).filter(m=>safe(s,m));return s.md==='pawn'?l.filter(m=>{if(s.b[m.f].t==='p')return true;const n=apply(s,m);return!inCheck(n,n.turn)||moves(n,n.turn).some(x=>safe(n,x))}):l};
const count=(s,x)=>s.b.reduce((n,p)=>n+(p&&p.s===x?1:0),0);
/* Has the game ended? null, or {win: side or -1 for a draw, how} */
function verdict(s,seen=[]){const x=s.turn,md=s.md||'';if(s.won)return{win:s.won===3?-1:s.won-1,how:s.how};if(s.out)return{win:2-s.out,how:'vip'};if(s.free)return{win:s.free-1,how:'escape'};if(s.crowned)return{win:s.crowned-1,how:'crown'};
 if(md==='mob'&&!count(s,1))return{win:0,how:'cleared'};const l=legal(s);
 if(lostKings(s)&&md!=='lose'&&!l.length)return{win:1-x,how:'cornered'};if(md==='cops')return l.length?null:{win:1-x,how:'cornered'};
 if(md==='lose')return!l.length?{win:x,how:count(s,x)?'stuckwin':'empty'}:s.quiet>=60?{win:-1,how:'quiet'}:null;
 if(!l.length)return inCheck(s,x)?{win:1-x,how:pit(s,x,kingAt(s,x))?'pit':'mate'}:md==='mate3'?{win:1,how:'held'}:md==='mob'?{win:1-x,how:'cornered'}:{win:-1,how:'stuck'};
 if(md==='mate3'&&s.ply>=5)return{win:1,how:'held'};if(s.last&&s.ply>=s.last)return{win:0,how:'dawn'};if(s.by&&s.ply>=s.by)return{win:1,how:'woke'};
 if(s.quiet>=(s.shape?60:s.big?md==='normal'?100:60:36))return{win:-1,how:'quiet'};if(md==='pawn'&&!s.b.some(p=>p&&p.t==='p'))return{win:-1,how:'nopawns'};
 const r=s.b.filter(p=>p&&p.t!=='k');if(md!=='mob'&&md!=='maze'&&s.gate===undefined&&(!r.length||s.big&&r.length===1&&'nb'.includes(r[0].t)))return{win:-1,how:'bare'};
 if((s.big||s.shape)&&seen.length){const k=print(s);if(seen.filter(y=>y===k).length>2)return{win:-1,how:'again'}}return null}
/* What a position is worth to the side to move, in every mode: material, then what a person would look at.
   Pieces out and active, pawns that can run, a tucked-in king while there are big pieces about and a busy one after, and the board's own dangers. */
const FP=[new Int8Array(13),new Int8Array(13)],FN=[new Int8Array(13),new Int8Array(13)],BIG=[0,0],MAT=[0,0],KSQ=[0,0],FALLS=new WeakMap; // furthest-back pawn and pawns by file, big pieces, all pieces, kings
const fallAt=s=>{let a=FALLS.get(s.order);if(!a){a=new Int16Array(BW*BH).fill(999);s.order.forEach((q,i)=>{if(i<s.order.length-3)a[q]=i});FALLS.set(s.order,a)}return a};
const kind=(s,p)=>s.md==='swap'?SWAP[p.t]:p.t; // on mixed-up day a piece is worth what it moves like
function score(s){const b=s.b,md=s.md;if(md==='cops')return(s.turn?-1:1)*copScore(s);if(racing(s))return(s.turn?-1:1)*runScore(s);if(md==='lose'){let v=0;for(const p of b)if(p)v+=(p.s===s.turn?-1:1)*(100+(p.t==='k'?150:VAL[p.t])*.25);return v}
 for(let x=0;x<2;x++){FP[x].fill(99);FN[x].fill(0);BIG[x]=MAT[x]=0;KSQ[x]=-1}
 for(let i=0;i<b.length;i++){const p=b[i];if(!p)continue;const x=p.s;if(p.t==='k')KSQ[x]=i;else{const w=VAL[kind(s,p)];MAT[x]+=w;if(p.t==='p'){const c=i%BW+1,r=i/BW|0,up=x?r:BH-1-r;FN[x][c]++;if(up<FP[x][c])FP[x][c]=up}else BIG[x]+=w}}
 if(md!=='mob'&&md!=='maze'&&!MAT[0]&&!MAT[1])return 0;
 const full=s.big?3900:2470,R=(BH-1)/2,C=(BW-1)/2,falls=md==='crumble'?fallAt(s):null;let v=0;
 for(let i=0;i<b.length;i++){const p=b[i];if(!p)continue;const x=p.s,r=i/BW|0,c=i%BW,up=x?r:BH-1-r,mid=Math.abs(r-R)+Math.abs(c-C),late=1-Math.min(1,BIG[1-x]/full);let t=kind(s,p),w=md==='mob'&&t==='k'?0:VAL[t];
  if(p.t==='p'){const o=FP[1-x],f=c+1,opp=BH-1-up;// an enemy pawn at height h stands h rows from its own side, so it is in the way if that is beyond this one
   const free=!(o[f]<opp)&&!(o[f-1]<opp)&&!(o[f+1]<opp);if(md==='pawn')w+=up*up*14+(free?up*up*12:0);else{w+=up*(4+5*late)+(Math.abs(c-C)<1&&up>1?10:0);if(free)w+=up*up*(2+4*late)}
   if(FN[x][f]>1)w-=9;if(!FN[x][f-1]&&!FN[x][f+1])w-=9}
  else if(t==='n')w+=16-7*mid-(up?0:8);else if(t==='b')w+=10-3*mid-(up?0:10);
  else if(t==='r'){w+=!FN[x][c+1]?FN[1-x][c+1]?9:18:0;if(up===BH-2)w+=14}
  else if(t==='q')w+=8-2*mid;else if(t==='z')w+=10-3*mid+up*3;
  else if(md==='maze')w+=pull(s,i);
  else{// the king: at home behind its pawns, then out to help
   let hide=-14*up+(Math.abs(c-C)>1?12:0);if(up<2)for(let e=-1;e<2;e++){const q=i+(x?BW:-BW)+e,k=b[q];if(c+e>=0&&c+e<BW)hide+=k&&k.s===x&&k.t==='p'?9:FN[x][c+e+1]?0:-9}
   w+=hide*(1-late)-7*mid*late;const lead=MAT[1-x]-MAT[x];if(lead>250&&BIG[x]<700&&KSQ[1-x]>=0){const k=KSQ[1-x],d=Math.max(Math.abs((k/BW|0)-r),Math.abs(k%BW-c));w-=mid*14+(BW-d)*9}}
  if(p.t!=='k'){if(p.sick>0){w*=.35+.1*p.sick;let d=9;for(const q of meds(s))d=Math.min(d,Math.max(Math.abs((q/BW|0)-r),Math.abs(q%BW-c)));w-=d*4}
   if(md==='spikes'&&spk(s).includes(i))w-=12}
  else if(p.sick>0)w-=60;
  if(falls){const k=falls[i];if(k<999){const n=Math.max(0,((k-s.gi)/s.step|0)*4-s.ply%4+Math.max(0,s.wait-s.ply));if(n<16)w-=p.t==='k'?(16-n)*5:VAL[t]*.02*(16-n)*(n<5?1.5:.5)}}
  v+=x===s.turn?w:-w}
 // a lead is worth less the longer nothing happens, so the side that is winning gets on with it
 if(s.gate!==undefined&&KSQ[0]>=0)v+=(s.turn?1:-1)*16*Math.max(Math.abs((KSQ[0]/BW|0)-(s.gate/BW|0)),Math.abs(KSQ[0]%BW-s.gate%BW));
 if(s.seed&&md!=='maze')v+=(s.turn?-1:1)*yearScore(s);
 return v*(1-.5*s.quiet/restAt(s))}
const restAt=s=>s.shape?60:s.big?s.md==='normal'?100:60:s.md==='lose'?60:36;
/* ---------- The computer player ----------
   1 easy: looks one move ahead and often drifts. 2 medium: sees simple traps. 3 hard: searches as deep as it can in its time. */
let nodes=0,stopAt=0,quiets=[];
const worth=(s,m)=>m.c>=0?VAL[kind(s,s.b[m.c])]*10-VAL[kind(s,s.b[m.f])]:m.sn?80:0;
// What a move wins on the spot, if anything
function prize(s,m){const md=s.md,v=m.c>=0?s.b[m.c]:null;if(md==='lose')return 0;if(md==='cops')return v&&s.turn&&v.id===s.loot?90000:!s.turn&&(m.sp==='pass'?m.t<BW:!m.sp&&s.b[m.f].id===s.loot&&m.l<BW)?90000:0;if(racing(s))return v&&v.id===s.run[v.s]||s.b[m.f].id===s.run[s.turn]&&exits(s).includes(m.l)?90000:0;if(v&&v.t==='k')return md==='pawn'&&s.b[m.f].t!=='p'?2500:90000;if(!md)return 0;
 if(md==='pawn'&&s.b[m.f].t==='p'&&(m.l<BW||m.l>=BW*(BH-1)))return 89000;if(!v)return 0;if(md==='assassin'&&s.vip[v.s]===v.id)return 88000;if(md==='mob'&&!s.turn&&count(s,1)===1)return 88000;return 0}
const tick=()=>{if((++nodes&255)===0&&Date.now()>stopAt)throw tick};
const mauled=s=>(s.maul-1===s.turn?-1:1)*90000;
function calmDown(s,a,z,n){tick();if(s.won)return wonBy(s);if(s.maul)return mauled(s);if(s.free)return moves(s,s.turn).some(m=>m.c>=0&&s.b[m.c].t==='k')?90000:-88000;const v=score(s);if(s.md==='lose')return v;if(v>=z||n>5)return v;if(v>a)a=v;const ms=moves(s,s.turn).filter(m=>m.c>=0);for(const m of ms){const g=prize(s,m);if(g)return g}
 ms.sort((x,y)=>worth(s,y)-worth(s,x));for(const m of ms){const w=-calmDown(apply(s,m),-z,-a,n+1);if(w>a)a=w;if(a>=z)break}return a}
function search(s,d,a,z,ply=0){if(s.won)return wonBy(s)+(s.won===3?0:s.won-1===s.turn?d:-d);if(d<=0)return calmDown(s,a,z,0);tick();if(s.maul)return mauled(s);if(s.quiet>=restAt(s))return 0;const ms=gen(s);for(const m of ms){const g=prize(s,m);if(g)return g+d}if(s.free)return -88000-d;if(!ms.length)return s.md==='cops'||racing(s)?-90000-d:s.md==='lose'?90000+d:s.md==='mob'?-87000-d:0;
 const k=quiets[ply];if(k||ms.length)ms.sort((x,y)=>(worth(s,y)+(k&&same(y,k)?50:0))-(worth(s,x)+(k&&same(x,k)?50:0)));let best=-1e9;
 for(const m of ms){const v=-search(apply(s,m),d-1,-z,-Math.max(a,best),ply+1);if(v>best)best=v;if(best>=z){if(m.c<0)quiets[ply]=m;break}}
 if((best<-80000||s.md==='pawn'&&best<=-2400&&best>-2600)&&s.md!=='lose'&&!lostKings(s)&&s.md!=='mob'&&!inCheck(s,s.turn)&&!s.vip&&(s.md!=='maze'||!ms.some(m=>safe(s,m))))return 0;return best}
const print=s=>s.turn+s.b.map(p=>p?p.t+p.s+(p.sick||''):'.').join('')+(s.walls?s.walls.join()+'/'+s.beast:s.md==='giant'?'/'+s.giant:s.md==='cops'?'/'+s.loot:'');
// In the dark it only knows what its own lights show, plus where it last saw each enemy, like a person would
function remember(s){const mem=[0,1].map(x=>{const v=lights(s,x),old=s.mem?s.mem[x]:null,n={};s.b.forEach((p,q)=>{if(p&&p.s!==x)n[p.id]=!old||v.has(q)?q:old[p.id]??q});return n});return{...s,mem}}
function dimmed(s){const x=s.turn,v=lights(s,x),mem=s.mem?s.mem[x]:{},b=s.b.map((p,q)=>p&&p.s!==x&&!v.has(q)?null:p);s.b.forEach((p,q)=>{if(p&&p.s!==x&&!v.has(q)){const g=mem[p.id];if(g!==undefined&&!b[g]&&!v.has(g))b[g]=p}});return{...s,b}}
/* Mate in three: a run of checks that cannot be escaped */
function forced(s,n){for(const m of legal(s)){const a=apply(s,m);if(!inCheck(a,a.turn))continue;const l=legal(a);if(!l.length)return m;if(n>1&&l.length<9&&l.every(r=>forced(apply(a,r),n-1)))return m}return null}
function hold3(s){const left=3-Math.ceil(s.ply/2),l=shuffle(legal(s));let best=l[0],bv=-1;for(const m of l){const n=apply(s,m);let v=9;for(let k=1;k<=left;k++)if(forced(n,k)){v=k;break}if(v>bv){bv=v;best=m}}return best}
// Going straight back to where you just came from looks lost, so it needs a good reason
function dither(s,seen){const other=1-s.turn,w=seen[seen.length-3],mine=t=>t.slice(1).split('/')[0].replace(new RegExp('[a-z]'+other+'\\d?','g'),'.').replace(/\d+(,\d+)+$/,'');if(!w||s.md==='cops')return()=>0;const old=mine(w);return n=>mine(print(n))===old?-30:0}
function think(s,level=2,o={}){resize(s);const real=legal(s);if(!real.length)return null;
 if(s.md==='mate3'){if(s.turn)return level===1&&Math.random()<.4?real[Math.random()*real.length|0]:hold3(s);const m=forced(s,3-s.ply/2);if(m)return m}
 if(s.vip)s={...s,vip:s.vip.map((v,x)=>x===s.turn?v:-1)}; // it may not peek at your marked piece
 s=blinkered(s);{const r=real.filter(m=>m.sp!=='fake');if(r.length)real.splice(0,real.length,...r)}
 if(s.md==='maze'){const m=real.find(m=>s.b[m.f].t==='k'&&exits(s).includes(m.l));if(m)return m} // the door is right there
 const v0=o.fog?dimmed(s):s,ms=real.map(m=>({m,q:o.fog?{...m,c:v0.b[m.l]&&v0.b[m.l].s!==s.turn?m.l:-1}:m,v:0}));shuffle(ms);
 const seen=o.seen||[],back=dither(s,seen),stale=n=>back(n)+(seen.includes(print(n))?-45:0),noise=()=>level===1?(Math.random()-.5)*260:level===2?(Math.random()-.5)*50:o.showy?Math.random()*30:s.big&&s.ply<8?Math.random()*24:0,hunt=m=>s.vip&&m.c>=0&&'nbr'.includes(s.b[m.c].t)?170:0,taste=m=>(o.showy&&m.c>=0?70:0)+hunt(m);
 if(level===1&&Math.random()<.2)return ms[0].m;
 nodes=0;stopAt=Date.now()+(o.ms||900);quiets=[];let best=ms[0];
 const top=level===1?1:level===2?2:o.deep||14;for(let d=1;d<=top;d++){let a=-1e9,b=null;try{for(const x of ms){const g=prize(v0,x.q);if(g>80000)return x.m;const n=apply(v0,x.q),add=stale(n)+taste(x.m)+noise();const w=-search(n,d-1,-1e9,-(a-add),1)+add;x.v=w;if(w>a){a=w;b=x}}}catch(e){if(e!==tick)throw e;if(b&&b!==best&&a>best.v)best=b;break}
  if(b)best=b;if(a>80000||ms.length===1)break;if(level===3){ms.sort((x,y)=>y.v-x.v);const i=ms.indexOf(best);ms.splice(i,1);ms.unshift(best)}}
 return best.m}
const same=(a,b)=>a.f===b.f&&a.t===b.t&&a.l===b.l&&a.sp===b.sp;
const canBlock=(s,q)=>!s.b[q]&&!(s.holes&&s.holes.includes(q))&&!(s.lifts&&s.lifts[q]!==undefined)&&!(hole(s)&&tun(s).includes(q))&&s.left[s.turn]>0&&s.blk[s.turn]<0&&q!==s.blk[1-s.turn];
function withBlock(s,q){const n={...s,blk:s.blk.slice(),left:s.left.slice()};n.blk[s.turn]=q;n.left[s.turn]--;return n}
function thinkBlock(s,m){stopAt=Date.now()+4000;if(!s.left[s.turn]||s.ply<2||inCheck(s,s.turn))return -1;const base=search(apply(s,m),1,-1e9,1e9);let bq=-1,bv=base-200;
 for(let q=0;q<s.b.length;q++){if(!canBlock(s,q))continue;const n=withBlock(s,q);if(!legal(n).some(x=>same(x,m)))continue;const v=search(apply(n,m),1,-1e9,1e9);if(v<bv){bv=v;bq=q}}return bq}
function lights(s,side=0){const v=new Set;s.b.forEach((p,i)=>{if(p&&p.s===side){v.add(i);for(const q of near(i))v.add(q)}});if(s.drone&&s.drone[2]===side&&s.ply<=s.drone[1])for(const q of[s.drone[0],...near(s.drone[0])])v.add(q);return v}
function brain1(s,level,o={}){const r=brain0(s,level,o);if(s.md==='park'&&r.m&&!o.noBlock&&(o.str||level)>1)r.tk=thinkTicket(s,r.m,Math.min(400,o.ms||400));
 if(s.may&&!s.turn&&r.m&&!r.m.sp&&s.loot>=0&&Math.random()<.14){const h=holder(s),l=legal(s).filter(m=>m.sp==='fake');if(l.length&&!moves({...s,turn:1},1).some(m=>m.c===h))r.m=l[Math.random()*l.length|0]}return r}
function brain0(s,level,o={}){resize(s);if(o.str)return strong(s,o);if(level>3&&s.md==='normal'&&s.big&&!o.fog){const x=expert(),m=x.think(s,level===4?{...o,cap:1600}:o);return{m,q:-1,v:x.info.v,d:x.info.d}}level=Math.min(level,3);const m=think(s,level,o);return{m,q:m&&level>1&&!o.noBlock?thinkBlock(s,m):-1}}
/* ---------- Ten strengths ----------
   brain(s,level,{str:1..10}) in every mode; a fraction such as 6.3 mixes steps 6 and 7. Steps 1 to 6 play like a person: each turn some enemy
   pieces go unnoticed (miss), some of their own good moves never cross their mind (skip) and they judge positions loosely (rough).
   look: moves ahead. book: opening moves known. cap: positions the classic engine may look at. deep: moves ahead in the quirky games.
   ms: the longest to think, on classic chess; the quirky games use less. */
const STRENGTHS=[
 {ms:900,miss:.7,skip:.5,rough:190,look:2,book:1},
 {ms:900,miss:.34,skip:.27,rough:78,look:2,book:3},
 {ms:900,miss:.17,skip:.14,rough:43,look:2,book:5},
 {ms:900,miss:.17,skip:.13,rough:40,look:3,book:6},
 {ms:1200,miss:.035,skip:.035,rough:17,look:3,book:8},
 {ms:1500,miss:.015,skip:.015,rough:12,look:3,cap:280},
 {ms:1500,cap:1100,deep:3},
 {ms:1500,cap:1700,deep:4},
 {ms:2500,cap:6000,deep:5},
 {ms:3000,deep:14}];
const plainChess=(s,o)=>s.md==='normal'&&s.big&&!o.fog;
function strong(s,o){const N=STRENGTHS.length,x=Math.max(1,Math.min(N,+o.str||1)),i=Math.min(N,Math.floor(x)+(Math.random()<x%1?1:0)),P=STRENGTHS[i-1],classic=plainChess(s,o),ms=Math.min(P.ms,classic?3000:s.big?1700:900);let m;
 o={...o,ms};if(s.md==='mate3')m=think(s,i<3?1:3,o);else if(P.look&&!(classic&&P.cap))m=classic&&s.ply<P.book&&expert().known(s)||person(s,s.md==='lose'&&i>2?{...P,look:P.look+2}:P,o);else if(classic)m=expert().think(s,{...o,cap:P.cap});else m=think(s,3,{...o,deep:P.deep+(s.md==='lose'?4:s.big?0:1)});
 return{m,q:m&&i>2&&!o.noBlock?thinkBlock(s,m):-1,step:i}}
const bell=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.2832*Math.random());
function person(s,P,o){const real=legal(s);if(real.length<2)return real[0]||null;const me=s.turn;if(s.vip)s={...s,vip:s.vip.map((v,x)=>x===me?v:-1)};s=blinkered(s);{const r=real.filter(m=>m.sp!=='fake');if(r.length)real.splice(0,real.length,...r)}
 if(s.md==='maze'){const m=real.find(m=>s.b[m.f].t==='k'&&exits(s).includes(m.l));if(m)return m}
 if(s.gate!==undefined&&!me){const m=real.find(m=>s.b[m.f].t==='k'&&m.l===s.gate);if(m)return m}
 const v0=o.fog?dimmed(s):s,seen=o.seen||[],back=dither(s,seen),lose=s.md==='lose',rough=P.rough*(lose?.5:1),last=s.b.reduce((n,p)=>n+(p?1:0),0)<9?.6:1;
 // which enemy pieces they have not noticed this turn: pawns are the easiest to see coming, knights and long shots the hardest
 const blind=new Set;for(const p of v0.b)if(p&&p.s!==me&&Math.random()<P.miss*last*({p:.75,k:.6,n:1.15}[p.t]||1))blind.add(p.id);
 nodes=0;stopAt=Date.now()+o.ms;quiets=[];let best=null,top=-1e9;const list=shuffle(real.map(m=>({m,q:o.fog?{...m,c:v0.b[m.l]&&v0.b[m.l].s!==me?m.l:-1}:m})));
 for(const{m,q}of list){const far=Math.max(Math.abs((m.f/BW|0)-(m.t/BW|0)),Math.abs(m.f%BW-m.t%BW));if(best&&Math.random()<P.skip*(q.c>=0?far<2?.35:.8:1))continue;
  const g=prize(v0,q);let w;if(g>80000)w=g;else{const n=apply(v0,q),add=back(n)+(seen.includes(print(n))?-45:0)+(s.vip&&m.c>=0&&'nbr'.includes(s.b[m.c].t)?170:0)+bell()*rough;
   try{w=answer(n,q,P.look,top-add)+add}catch(e){if(e!==tick)throw e;if(best)break;w=0}}
  if(!best||w>top){top=w;best=m}}
 return best;
 // the worst the other side can do, as far as this player can see
 function answer(n,q,d,floor){if(n.maul||n.free||n.how==='gate'||n.how==='hush')return-search(n,1,-1e9,1e9);const rs=moves(n,n.turn);if(!rs.length)return-search(n,1,-1e9,1e9);let a=-1e9,any=false;
  for(const r of rs){if(r.c>=0&&n.b[r.f]&&blind.has(n.b[r.f].id)&&!(q.c>=0&&r.c===q.l&&Math.random()>P.miss*.4))continue;any=true;const g=prize(n,r);if(g>80000)return-g;const w=g||-search(apply(n,r),d-2,-1e9,-a,2);if(w>a)a=w;if(-a<=floor)return-a}
  if(!any)return-score(n);if(a<-80000&&!lose&&s.md!=='mob'&&s.md!=='maze'&&!s.vip&&!inCheck(n,n.turn))return 0;return-a}}
/* ---------- Extras: board shapes, army abilities, missions with perks, supply crates and head starts ----------
   All optional. A game without them has no s.shape and no s.xt, and every line below is then skipped.
   s.shape, s.X, s.Y, s.holes, s.lifts, s.two: the board. s.xt: {ab:[army trick of each side], mi, cr}: what is switched on.
   Tricks are moves with an x (the kind), so undo, replay and saving treat them like any other move. They are never in legal(); ask tricks().
   Only real turns go through turned(), which also keeps the missions and crates; the search uses plain apply(). */
const SHAPES={
 alley:{X:6,Y:10,two:1,rows:['rnbqkr','pppppp','......','......','......','......','......','......','PPPPPP','RNBQKR']},
 doughnut:{X:8,Y:8,two:1,rows:['rnbqkbnr','pppppppp','........','...##...','...##...','........','PPPPPPPP','RNBQKBNR']},
 hourglass:{X:8,Y:8,two:1,rows:['rnbqkbnr','pppppppp','#......#','##....##','##....##','#......#','PPPPPPPP','RNBQKBNR']},
 islands:{X:8,Y:8,two:1,rows:['rnbqkbnr','pppppppp','........','#..##..#','#..##..#','........','PPPPPPPP','RNBQKBNR']},
 stamp:{X:5,Y:5,rows:['rnbqk','ppppp','.....','PPPPP','RNBQK']},
 floors:{X:10,Y:7,rows:['rbkn##nqbr','pppp##pppp','....##....','....##....','....##....','PPPP##PPPP','RBKN##NQBR'],lifts:{30:36,36:30,33:39,39:33}}};
const PRICE={p:1,n:3,b:3,r:5,q:9,k:0},TRICKS={cars:'nitro',orcs:'shove',road:'swap',scrap:'armour',knights:'squires',ghosts:'walk',pumpkins:'grow'};
const MISSIONS={half:1,out:1,five:1,row:1,bcheck:2,ncheck:2,revenge:2,ptake:2,giant:3,safe:3,mid:3,nearly:3};
const RIPE=5; // tricks unlock after this many turns of your own
const lead=(s,x)=>{let n=0;for(const p of s.b)if(p)n+=(p.s===x?1:-1)*PRICE[p.t];return n};
const middle=s=>{const c=BW>>1,r=BH>>1;return BH%2?[-2,-1,0,1].map(e=>r*BW+c+e):[(r-1)*BW+c-1,(r-1)*BW+c,r*BW+c-1,r*BW+c]};
const noStop=s=>[s.blk[0],s.blk[1],...(s.holes||[]),...(hole(s)?tun(s):[]),...(s.lifts?Object.keys(s.lifts).map(Number):[])];
/* g: {shape, ex:{ab,mi,cr}, hs:[side that starts short, 'n'|'r'|'q']}, armies: [id,id] */
function withExtras(s,g,armies=[]){const Z=SHAPES[g.shape],e=g.ex||{};
 if(Z){let id=0;const b=[],holes=[];for(const c of Z.rows.join('')){if(c==='#')holes.push(b.length);b.push('.#'.includes(c)?null:{t:c.toLowerCase(),s:c===c.toLowerCase()?1:0,id:id++})}
  s={w:s.w,md:s.md,b,turn:0,blk:[-1,-1],left:s.left,quiet:0,ply:0,shape:g.shape,X:Z.X,Y:Z.Y,holes};if(!s.md)delete s.md;if(Z.two)s.two=1;if(Z.lifts)s.lifts=Z.lifts}
 resize(s);if(g.hs){const[x,t]=g.hs,q=s.b.findIndex(p=>p&&p.s===x&&p.t===t);if(q>=0){s={...s,b:s.b.slice()};s.b[q]=null}}
 if(!e.ab&&!e.mi&&!e.cr)return s;
 s={...s,xt:{ab:e.ab?[0,1].map(x=>TRICKS[armies[x]]||['nitro','shove'][x]):null,mi:e.mi?1:0,cr:e.cr?1:0,even:lead(s,0)},xab:[0,0],lost:[[],[]],seed:s.seed??(Math.random()*1e9|0)};
 if(e.cr){s.short=[0,0];s.drops=0}
 if(e.mi){const hm={};s.b.forEach((p,q)=>{if(p&&'nb'.includes(p.t))hm[p.id]=q});s.hm=hm;s.mp=[0,1].map(()=>({moved:[],safe:0,mid:0}));s.swp=[0,0];s.ms=[0,1].map(x=>[1,2,3].map(v=>newMission(s,v,[],!!g.dark)))}
 return s}
function newMission(s,v,not,dark){const no=noStop(s),l=Object.keys(MISSIONS).filter(k=>MISSIONS[k]===v&&!not.includes(k)&&!(k==='mid'&&middle(s).some(q=>no.includes(q)))&&!(k==='half'&&BH<6)&&!(k==='row'&&BH<6)&&!(k==='nearly'&&BH<7));
 return{id:l[Math.random()*l.length|0],v,pk:v===1?dark?'spy':'block':v===2?'custard':Math.random()<.5?'drop':'air',done:0,used:0}}
const canSwap=(s,x)=>!!s.ms&&!s.swp[x]&&s.ply<=x;
function swapMission(s,x,i){const o=s.ms[x][i],n={...s,swp:s.swp.slice(),ms:s.ms.slice()};n.swp[x]=1;n.ms[x]=s.ms[x].slice();n.ms[x][i]={...newMission(s,o.v,[o.id],o.pk==='spy'),pk:o.pk};return n}
const gos=(s,x)=>(s.ply+1-x)>>1; // turns this side has had
const trickIn=(s,x)=>Math.max(0,RIPE-gos(s,x));
const armoured=(s,p)=>{const a=s.pots&&s.pots[p.s];return!!a&&a[0]===p.id&&s.ply<=a[1]};
const splatted=(s,p)=>!!s.frz&&s.frz[0]===p.id&&s.ply===s.frz[1];
const perkOf=(s,x,k)=>s.ms?s.ms[x].findIndex(m=>m.done&&!m.used&&m.pk===k):-1;
// May this side reach into the bag at all this turn?
const handsFree=(s,x)=>!!s.xt&&s.turn===x&&s.freed!==s.ply&&!inCheck(s,x);
const trickReady=(s,x)=>!!(s.xt&&s.xt.ab)&&!s.xab[x]&&!trickIn(s,x);
function applyTrick(s,m){const x=s.turn,n={...s,b:s.b.slice(),blk:s.blk.slice(),turn:1-x,quiet:0,ply:s.ply+1};n.blk[n.turn]=-1;if(s.big)n.ep=-1;
 const L=(m.mv||[]).map(([f])=>s.b[f]);for(const[f]of m.mv||[])n.b[f]=null;(m.mv||[]).forEach(([,t],i)=>n.b[t]=L[i]);
 if(s.pots)n.pots=s.pots.map(a=>a&&L.some(p=>p.id===a[0])?null:a);
 if(s.cast)for(const a of m.mv||[])for(const q of a){if(![0,4,7,56,60,63].includes(q))continue;n.cast=n.cast.slice();if(q===4||q===7)n.cast[2]=0;if(q===4||q===0)n.cast[3]=0;if(q===60||q===63)n.cast[0]=0;if(q===60||q===56)n.cast[1]=0}
 if(m.x==='armour'){n.pots=(n.pots||[null,null]).slice();n.pots[x]=[s.b[m.t].id,s.ply+3]}
 if(m.add){n.b[m.t]={t:m.add,s:x,id:2000+s.ply};n.lost=s.lost.slice();n.lost[x]=s.lost[x].slice();n.lost[x].splice(n.lost[x].lastIndexOf(m.add),1)}
 if(m.x==='custard')n.frz=[s.b[m.t].id,s.ply+1];
 if(m.x==='air')n.air={q:m.sq,at:s.ply+2,s:x};
 if(m.pk>=0)return spend(n,x,m.pk);n.xab=s.xab.slice();n.xab[x]=s.ply+1;return n}
function spend(n,x,i){n.ms=n.ms.slice();n.ms[x]=n.ms[x].slice();n.ms[x][i]={...n.ms[x][i],used:1};return n}
// The bombs land once the other side has had its go
function splash(n){if(!n.air||n.ply<n.air.at)return n;for(const q of n.air.q)if(n.b[q]&&n.b[q].t!=='k'){n.b[q]=null;n.quiet=0}n.air=null;return n}
// Never a check, never your own king in trouble, and the other side can always answer
const fair=(s,m)=>{const n=apply(s,m);return!inCheck(n,0)&&!inCheck(n,1)&&legal(n).length>0};
const endRow=(t,x)=>x?t>=BW*(BH-1):t<BW;
/* Every way to use one trick or perk now. Each has f (tap first) and t (tap second); f===t needs one tap. Forward, Squires! comes one pawn at a time: join them with squires(). */
function rawTricks(s,k){const x=s.turn,b=s.b,out=[],no=noStop(s),shut=[s.blk[0],s.blk[1],...(s.holes||[])],step=(q,a,e)=>{const r=(q/BW|0)+a,c=q%BW+e;return r<0||c<0||r>=BH||c>=BW?-1:r*BW+c},free=q=>q>=0&&!b[q]&&!no.includes(q),M=(f,t,o)=>out.push({f,t,l:t,c:-1,x:k,...o}),D8=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
 if(k==='nitro'){const all=moves(s,x).filter(m=>m.c<0&&m.rf===undefined&&b[m.f].t!=='k'&&!(b[m.f].t==='p'&&endRow(m.l,x)));const near1=new Set(all.map(m=>m.f*200+m.l)),got=new Set;
  for(const a of all){const n={...s,b:b.slice()};n.b[a.f]=null;n.b[a.l]=b[a.f];if(s.big)n.ep=-1;for(const m of moves({...n,only:a.l},x)){const key=a.f*200+m.l;if(m.c>=0||m.rf!==undefined||m.l===a.f||near1.has(key)||got.has(key)||b[a.f].t==='p'&&endRow(m.l,x))continue;got.add(key);M(a.f,m.l,{mv:[[a.f,m.l]],via:[a.t,a.l,m.t]})}}}
 else if(k==='shove')b.forEach((p,f)=>{if(p&&p.s===x&&p.t!=='k')for(const[a,e]of D8){const v=step(f,a,e),t=v<0?-1:step(v,a,e);if(v<0||!b[v]||b[v].s===x||b[v].t==='k'||shut.includes(v)||!free(t)||b[v].t==='p'&&(t<BW||t>=BW*(BH-1)))continue;M(f,v,{mv:[[v,t]],to:t})}});
 else if(k==='swap')b.forEach((p,f)=>{if(p&&p.s===x&&!'pk'.includes(p.t))b.forEach((o,t)=>{if(o&&o.s===x&&t!==f&&!'pk'.includes(o.t)&&o.t!==p.t)M(f,t,{mv:[[f,t],[t,f]]})})});
 else if(k==='armour')b.forEach((p,f)=>{if(p&&p.s===x&&p.t!=='k')M(f,f)});
 else if(k==='squires')b.forEach((p,f)=>{if(!p||p.s!==x||p.t!=='p')return;const t=step(f,x?1:-1,0);if(free(t)&&!endRow(t,x))M(f,t,{mv:[[f,t]]})});
 else if(k==='walk')b.forEach((p,f)=>{if(!p||p.s!==x||!'qrb'.includes(p.t))return;for(const[a,e]of D8){if(p.t==='r'&&a&&e||p.t==='b'&&!(a&&e))continue;let over=0;for(let q=step(f,a,e);q>=0&&!shut.includes(q);q=step(q,a,e)){if(b[q])over++;else if(over&&!no.includes(q))M(f,q,{mv:[[f,q]]})}}});
 else if(k==='grow'){if(s.lost[x].includes('p'))for(let c=0;c<BW;c++){const t=(x?1:BH-2)*BW+c;if(free(t))M(t,t,{add:'p'})}}
 else if(k==='custard'){const hit=new Set(moves(s,x).map(m=>m.c));b.forEach((p,t)=>{if(p&&p.s!==x&&'nbrp'.includes(p.t)&&!hit.has(t))M(t,t)})}
 else if(k==='drop'){const t=[...s.lost[x]].reverse().find(t=>'nb'.includes(t));if(t)for(let c=0;c<BW;c++){const q=(x?0:BH-1)*BW+c;if(free(q))M(q,q,{add:t})}}
 else if(k==='air')b.forEach((_,f)=>{for(const[a,e]of D8){const t=step(f,a,e),o=step(f,-a,-e),sq=[o,f,t];if(t<0||o<0||s.holes&&sq.some(q=>s.holes.includes(q)))continue;M(f,t,{sq})}});
 return out}
function tricks(s,k,pk){const x=s.turn;if(!handsFree(s,x))return[];if(pk===undefined?!trickReady(s,x)||s.xt.ab[x]!==k:!(s.ms&&s.ms[x][pk]&&s.ms[x][pk].done&&!s.ms[x][pk].used&&s.ms[x][pk].pk===k))return[];
 const l=rawTricks(s,k);if(pk!==undefined)for(const m of l)m.pk=pk;return k==='air'?l:l.filter(m=>fair(s,m))}
function squires(s,l){const m={f:l[0].f,t:l[0].t,l:l[0].l,c:-1,x:'squires',mv:l.flatMap(a=>a.mv)};return fair(s,m)?m:null}
/* Perks that are a free extra: a roadblock, or a look at a patch of the dark. You still make your move */
const freeSpots=(s,k)=>{const x=s.turn;if(!handsFree(s,x)||perkOf(s,x,k)<0)return[];const no=noStop(s);return s.b.map((p,q)=>q).filter(q=>k==='spy'?!(s.holes&&s.holes.includes(q)):s.blk[x]<0&&!s.b[q]&&!no.includes(q)&&legal(withPerk(s,k,q)).length>0&&openStill(s,q))};
const openStill=(s,q)=>{const n=withPerk(s,'block',q);return!inCheck(n,1-s.turn)};
function withPerk(s,k,q){const x=s.turn,n=spend({...s,blk:s.blk.slice(),freed:s.ply},x,perkOf(s,x,k));if(k==='block')n.blk[x]=q;else n.drone=[q,s.ply+1,x];return n}
/* A real turn: the move, then lost pieces, missions and crates. ev says what happened, for the screen */
function turned(s,m){let n=apply(s,m);if(!s.xt)return n;const x=s.turn,y=1-x,ev=[],alive=new Set(n.b.filter(Boolean).map(p=>p.id)),gone1=s.b.filter(p=>p&&!alive.has(p.id));
 n={...n,ev,lost:n.lost.slice()};for(const p of gone1)n.lost[p.s]=[...n.lost[p.s],p.t];
 if(s.ms){const v=!m.x&&m.c>=0?s.b[m.c]:null,p=m.x?null:s.b[m.f],P={...s.mp[x]},Q={...s.mp[y]},ends=q=>q/BW|0,far=(q,z)=>z?ends(q)>=BH/2:ends(q)<(BH-1)/2;n.took=v?p.id:-1;
  if(p&&!P.moved.includes(p.id))P.moved=[...P.moved,p.id];if(m.x&&m.mv)for(const[f]of m.mv)if(s.b[f].s===x&&!P.moved.includes(s.b[f].id))P.moved=[...P.moved,s.b[f].id];
  P.safe=gone1.some(p=>p.s===x)?0:P.safe+1;if(gone1.some(p=>p.s===y))Q.safe=0;const mids=middle(s);P.mid=mids.filter(q=>n.b[q]&&n.b[q].s===x).length>1?P.mid+1:0;n.mp=x?[Q,P]:[P,Q];
  const chk=t=>!m.x&&moves(n,x).some(a=>n.b[a.f].t===t&&a.c>=0&&n.b[a.c].t==='k');
  const ok={half:z=>z===y&&s.b.some((p,q)=>p&&p.s===y&&p.t==='p'&&far(q,y)&&n.b[q]===p),
   out:z=>z===x&&n.b.filter(p=>p&&p.s===x&&'nb'.includes(p.t)).length>1&&!n.b.some((p,q)=>p&&p.s===x&&s.hm[p.id]===q),
   five:z=>z===x&&P.moved.length>4,
   row:z=>z===x&&n.b.some((p,q)=>q%BW<BW-2&&(q/BW|0)!==(x?1:BH-2)&&[0,1,2].every(i=>n.b[q+i]&&n.b[q+i].s===x&&n.b[q+i].t==='p')),
   bcheck:z=>z===x&&chk('b'),ncheck:z=>z===x&&chk('n'),revenge:z=>z===x&&!!v&&s.took===v.id,ptake:z=>z===x&&!!v&&p.t==='p',
   giant:z=>z===x&&!!v&&'rq'.includes(v.t)&&'pnb'.includes(p.t),safe:z=>z===x&&P.safe>9,mid:z=>z===x&&P.mid>2,
   nearly:z=>z===x&&n.b.some((p,q)=>p&&p.s===x&&p.t==='p'&&(q/BW|0)===(x?BH-2:1))};
  for(const z of[x,y])n.ms[z].forEach((o,i)=>{if(!o.done&&ok[o.id](z)){n.ms=n.ms.slice();n.ms[z]=n.ms[z].slice();n.ms[z][i]={...o,done:1};ev.push({k:'mission',s:z,i})}})}
 if(s.short){n.short=s.short.slice();const behind=-(lead(n,y)-(y?-1:1)*s.xt.even);n.short[y]=behind>=5?n.short[y]+1:0;
  if(n.short[y]>1&&n.drops<2&&!inCheck(n,y)&&legal(n).length){const L=n.lost[y],t=behind>=8&&L.includes('r')?'r':[...L].reverse().find(t=>'nb'.includes(t));
   if(t){const no=noStop(n),sq=[...Array(BW).keys()].map(c=>(y?0:BH-1)*BW+c).filter(q=>!n.b[q]&&!no.includes(q));for(let i=0;sq.length;i++){const q=sq.splice(chance(n.seed+n.ply*53+i)*sq.length|0,1)[0],b=n.b.slice();b[q]={t,s:y,id:3000+n.ply};if(inCheck({...n,b},1-y))continue;
    const l=L.slice();l.splice(l.lastIndexOf(t),1);n.b=b;n.lost[y]=l;n.drops++;n.short[y]=0;ev.push({k:'crate',s:y,q,t});break}}}}
 return n}
/* ---------- The computer and its bag of tricks ----------
   It picks its move as usual, then asks whether a trick, a perk or finishing a mission would do better. Weak players use theirs when they feel like it. */
function bagged(s,level,o,x0){const x=s.turn,str=o.str||[1,2,4,7,9][level-1]||4,v0=o.fog?dimmed(s):s,D=str<3?1:str<6.5?2:3,out={...x0};if(!x0.m||!handsFree(s,x))return out;
 const back=stopAt;nodes=0;stopAt=Date.now()+Math.min(600,(o.ms||900)*.6);quiets=[];
 const val=(m,d)=>-search(apply(v0,m),d-1,-1e9,1e9,1);
 try{const k0={...x0.m,c:o.fog?(v0.b[x0.m.l]&&v0.b[x0.m.l].s!==x?x0.m.l:-1):x0.m.c};if(k0.c>=0&&v0.b[k0.c]&&v0.b[k0.c].t==='k')return out;
  let base=val(k0,D);if(base>2500)return out;
  const kinds=[];if(trickReady(s,x))kinds.push([s.xt.ab[x],undefined]);if(s.ms)s.ms[x].forEach((m,i)=>{if(m.done&&!m.used&&['custard','drop','air'].includes(m.pk))kinds.push([m.pk,i])});
  let best=null,bv=base;for(const[k,pk]of kinds){let l=tricks(s,k,pk);if(!l.length)continue;
   if(k==='air'){l=l.filter(m=>m.f<m.t).map(m=>({m,g:m.sq.reduce((n,q)=>{const p=v0.b[q];return n+(p&&p.t!=='k'?(p.s===x?-1.3:1)*PRICE[p.t]:0)},0)})).filter(a=>a.g>3).sort((a,b)=>b.g-a.g).slice(0,5).map(a=>a.m)}
   if(k==='squires'&&l.length>1){const one=l.map(m=>({m,v:val(m,1)})).sort((a,b)=>b.v-a.v).slice(0,6).map(a=>a.m),c=[];for(let i=0;i<one.length;i++)for(let j=i+1;j<one.length;j++){c.push([one[i],one[j]]);for(let h=j+1;h<one.length;h++)c.push([one[i],one[j],one[h]])}l=l.concat(c.map(a=>squires(s,a)).filter(Boolean))}
   if(str<3){if(Math.random()<.12){out.m=l[Math.random()*l.length|0];return out}continue}
   const top=l.map(m=>({m,v:val(m,1)})).sort((a,b)=>b.v-a.v).slice(0,7),need=k==='drop'||k==='grow'?0:k==='custard'?25:Math.max(12,60-s.ply);
   for(const a of top){const v=val(a.m,k==='air'?Math.max(3,D):D)-need;if(v>bv){bv=v;best=a.m}}}
  if(best){out.m=best;out.q=-1;return out}
  // a mission that can be finished right now for next to nothing
  if(s.ms&&str>=3&&s.ms[x].some(m=>!m.done)){let m2=null,b2=base-45;for(const m of legal(s)){if(!turned(s,m).ev.some(e=>e.k==='mission'&&e.s===x))continue;const v=val(o.fog&&m.c>=0&&!(v0.b[m.c])?{...m,c:-1}:m,D);if(v>b2){b2=v;m2=m}}if(m2){out.m=m2;out.q=-1}}
  if(!o.fog||perkOf(s,x,'spy')<0){const sp=out.q>=0||s.ply<8?[]:freeSpots(s,'block');let q=-1,bq=val(out.m,1)+(str<3?40:110);for(const c of sp){const n=withPerk(v0,'block',c);if(!legal(n).some(a=>same(a,out.m)))continue;const v=-search(apply(n,out.m),0,-1e9,1e9,1);const w=-search(apply(n,out.m),1,-1e9,1e9,1);if(Math.min(v,w)>bq){bq=Math.min(v,w);q=c}}if(q>=0)out.free=['block',q]}
 }catch(e){if(e!==tick)throw e}finally{stopAt=back}
 return out}
// In the dark it sends the spy drone up first, and then thinks with what it has seen
function spyFirst(s){const x=s.turn;if(!s.ms||!handsFree(s,x)||perkOf(s,x,'spy')<0)return-1;const v=lights(s,x),k=(x?BH-1:0);let best=-1,bv=3;for(let q=0;q<s.b.length;q++){if(s.holes&&s.holes.includes(q))continue;let n=0;for(const a of[q,...near(q)])if(!v.has(a))n++;n+=Math.random()*3-Math.abs(q%BW-BW/2+.5)*.3;if(n>bv){bv=n;best=q}}return best}
function brain(s,level,o={}){if(!s.xt||o.noBlock)return brain1(s,level,o);resize(s);let spy=-1;if(o.fog){spy=spyFirst(s);if(spy>=0)s=withPerk(s,'spy',spy)}const r=bagged(s,level,o,brain1(s,level,o));if(spy>=0)r.free=['spy',spy];return r}
if(typeof document==='undefined'&&typeof postMessage==='function')onmessage=e=>{const{id,s,level,o}=e.data;postMessage({id,...brain(s,level,o)})};

/* ---------- Expert: the strong computer player for classic full-board chess ----------
   Written for this game, so nobody else's licence applies. Used only by levels 4 (Tough: the same player, held to a small number of positions so it can be beaten, equally strong on any phone) and 5 (Expert) on normal 8x8 chess without fog.
   expert().think(state, {ms, seen}) gives back one of the moves from legal(state).
   Inside: squares are rank*16+file (rank 0 is the side that moves first), pieces are 1-6 pawn to king, +8 for the second side.
   Pawns only ever become queens, as in the game. */
const makeExpert=()=>{
const INF=32000,MATE=31000,MAXP=96;
const B=new Uint8Array(128),PL=new Uint8Array(32),AT=new Uint8Array(128); // board, piece lists (16 a side, king first), place in list
const G=new Int32Array(24),N0=0,N1=1,TURN=2,EP=3,CAST=4,HALF=5,K0=6,K1=7,MG=8,EG=9,PH=10,RP=11,NODES=12,P0=13,P1=14,PLY=15,SOFT=16,CAP=17; // counts, turn, en passant, castling, hash keys, running score
let endAt=0,abortable=false,onEval=null;const STOP={};
const KN=[14,-14,18,-18,31,-31,33,-33],DIAG=[15,17,-15,-17],ORTH=[1,-1,16,-16],ALL=[15,17,-15,-17,1,-1,16,-16];
const DIRS=[[],[],KN,DIAG,ORTH,ALL,ALL].map(a=>Int8Array.from(a));
const PHASE=Uint8Array.of(0,0,1,1,2,4,0,0,0,0,1,1,2,4,0,0),SV=Int32Array.of(0,100,320,330,500,950,20000,0,0,100,320,330,500,950,20000,0);
/* hash numbers, always the same so games can be repeated in tests */
let seed=0x2545f491;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed|0};
const Z0=new Int32Array(16*128),Z1=new Int32Array(16*128);for(let i=0;i<2048;i++){Z0[i]=rnd();Z1[i]=rnd()}
const ZC0=new Int32Array(16),ZC1=new Int32Array(16),ZE0=new Int32Array(128),ZE1=new Int32Array(128);for(let i=1;i<16;i++){ZC0[i]=rnd();ZC1[i]=rnd()}for(let i=1;i<128;i++){ZE0[i]=rnd();ZE1[i]=rnd()}const ZT0=rnd(),ZT1=rnd();
const CM=new Uint8Array(128).fill(15);CM[4]=12;CM[7]=14;CM[0]=13;CM[0x74]=3;CM[0x77]=11;CM[0x70]=7;

/* ---- What a position is worth. M is the middle game value of each feature and E the endgame value ---- */
const F={mat:0,pst:8,mobN:392,mobB:404,mobR:420,mobQ:436,pair:466,dbl:467,iso:468,back:469,conn:470,pass:478,passB:486,passK:494,passO:495,open:496,semi:497,seventh:498,out:499,pthreat:500,mthreat:501,shield:502,kopen:505,ks:506,tempo:538,rthreat:539,free:540,N:548};
const M=new Int16Array(F.N),E=new Int16Array(F.N);
/*WEIGHTS*/
(()=>{const set=(i,m,e)=>{M[i]=m;E[i]=e};[[85,105],[330,300],[345,320],[480,540],[990,970],[0,0]].forEach((a,i)=>set(F.mat+i+1,...a));
 for(let t=1;t<7;t++)for(let q=0;q<64;q++){const r=q>>3,f=q&7,c=3.5-Math.max(Math.abs(f-3.5),Math.abs(r-3.5)),cf=3.5-Math.abs(f-3.5),d=7-(Math.abs(f-3.5)+Math.abs(r-3.5));let m=0,e=0;
  if(t===1){m=(cf-1.5)*(r>1?6:2)+(r-1)*4+(r===1&&(f===3||f===4)?-18:0)+(r===3&&cf>2?12:0);e=(r-1)*7}
  if(t===2){m=d*7-26-(r===0?12:0);e=d*6-22}if(t===3){m=d*3-8-(r===0?12:0)+(r===1&&(f===1||f===6)?10:0);e=d*3-9}
  if(t===4){m=cf*3-5;e=r>4?6:0}if(t===5){m=d-3-(r===0?2:0);e=d*4-14}if(t===6){m=r===0?(f<3||f>5?22:f===4||f===3||f===5?-6:0):-18*r;e=c*14-24}
  set(F.pst+(t-1)*64+q,m,e)}
 const mob=(i,n,k,m,e,z)=>{for(let j=0;j<n;j++)set(i+j,(Math.sqrt(j)-z)*m,(Math.sqrt(j)-z)*e)};mob(F.mobN,9,0,16,18,2);mob(F.mobB,14,0,16,18,2.3);mob(F.mobR,15,0,10,22,2.4);mob(F.mobQ,28,0,7,14,3);
 set(F.pair,28,50);set(F.dbl,-8,-22);set(F.iso,-13,-14);set(F.back,-8,-9);[0,0,4,8,14,30,60,0].forEach((v,r)=>set(F.conn+r,v+4,v));[0,0,2,8,28,60,110,0].forEach((v,r)=>set(F.pass+r,v*.7,v*1.4));[0,0,0,-4,-14,-30,-50,0].forEach((v,r)=>set(F.passB+r,v*.6,v));set(F.passK,0,3);set(F.passO,0,-2);
 set(F.open,28,10);set(F.semi,12,8);set(F.seventh,8,20);set(F.out,24,14);set(F.pthreat,-48,-40);set(F.mthreat,30,24);set(F.shield,14,0);set(F.shield+1,6,0);set(F.shield+2,-16,0);set(F.kopen,-16,0);for(let i=0;i<32;i++)set(F.ks+i,-Math.min(420,i*i*.62),-i*.8);set(F.tempo,16,8);set(F.rthreat,30,20)})();
/*END*/
const PM=new Int16Array(16*128),PE=new Int16Array(16*128);
function bake(){for(let t=1;t<7;t++)for(let q=0;q<128;q++){if(q&0x88)continue;const w=F.pst+(t-1)*64+(q>>4)*8+(q&7),b=F.pst+(t-1)*64+(7-(q>>4))*8+(q&7);PM[t<<7|q]=M[F.mat+t]+M[w];PE[t<<7|q]=E[F.mat+t]+E[w];PM[(t+8)<<7|q]=-M[F.mat+t]-M[b];PE[(t+8)<<7|q]=-E[F.mat+t]-E[b]}}bake();
const DIST=new Uint8Array(256),NEAR=new Uint8Array(256);for(let a=0;a<128;a++)for(let b=0;b<128;b++)if(!((a|b)&0x88)){const d=Math.max(Math.abs((a>>4)-(b>>4)),Math.abs((a&7)-(b&7)));DIST[a-b+128]=d;NEAR[a-b+128]=d<2?1:0}
const PA=[new Uint8Array(160),new Uint8Array(160)],LO=new Int8Array(20),HI=new Int8Array(20),FC=new Uint8Array(20); // pawn attacks, and pawns by file (index file+1, +10 for the second side)
const KU=new Int32Array(2),KA=new Int32Array(2),MOBI=Int32Array.of(0,0,F.mobN,F.mobB,F.mobR,F.mobQ,0),KWT=Int32Array.of(0,0,2,2,3,4,0);
function evaluate(){let mg=G[MG],eg=G[EG];let ph=G[PH];
 PA[0].fill(0);PA[1].fill(0);LO.fill(9);HI.fill(-1);FC.fill(0);KU[0]=KU[1]=KA[0]=KA[1]=0;let pawns=0,bish0=0,bish1=0,bc=0,big0=0,big1=0;
 for(let c=0;c<2;c++){const n=G[c],P=PA[c];for(let i=1;i<n;i++){const q=PL[c<<4|i],t=B[q]&7;if(t===1){pawns++;const x=(c?10:0)+(q&7)+1,r=q>>4;FC[x]++;if(r<LO[x])LO[x]=r;if(r>HI[x])HI[x]=r;const a=c?q-16:q+16;const f=q&7;if(f>0)P[a-1]=1;if(f<7)P[a+1]=1}}}
 for(let c=0;c<2;c++){const sg=c?-1:1,n=G[c],own=c?10:0,opp=c?0:10,up=c?-16:16,me8=c<<3,PO=PA[1-c],PM_=PA[c],k=PL[c<<4],ek=PL[(1-c)<<4];let np=0,wt=0;
  for(let i=1;i<n;i++){const q=PL[c<<4|i],t=B[q]&7,f=q&7,r=c?7-(q>>4):q>>4,x=own+f+1;
   if(t===1){np++;const y=opp+f+1,iso=!FC[x-1]&&!FC[x+1],ahead=q+up;
    if(c?LO[x]<(q>>4):HI[x]>(q>>4)){mg+=sg*M[F.dbl];eg+=sg*E[F.dbl];}
    if(iso){mg+=sg*M[F.iso];eg+=sg*E[F.iso];}
    else if(PO[ahead]&&!PM_[q]&&(c?!(HI[x-1]>=(q>>4))&&!(HI[x+1]>=(q>>4)):!(LO[x-1]<=(q>>4))&&!(LO[x+1]<=(q>>4)))){mg+=sg*M[F.back];eg+=sg*E[F.back];}
    if(PM_[q]||f<7&&B[q+1]===(me8|1)||f>0&&B[q-1]===(me8|1)){mg+=sg*M[F.conn+r];eg+=sg*E[F.conn+r];}
    const R=q>>4;if(c?LO[y-1]>=R&&LO[y]>=R&&LO[y+1]>=R:HI[y-1]<=R&&HI[y]<=R&&HI[y+1]<=R){if(!(c?LO[x]<R:HI[x]>R)){mg+=sg*M[F.pass+r];eg+=sg*E[F.pass+r];
      if(B[ahead]){mg+=sg*M[F.passB+r];eg+=sg*E[F.passB+r];}
      if(r>2){const w=r-2,a=sg*w*DIST[ahead-ek+128],b=sg*w*DIST[ahead-k+128];mg+=a*M[F.passK];eg+=a*E[F.passK];mg+=b*M[F.passO];eg+=b*E[F.passO];}}}
    continue}
   if(PO[q]){mg+=sg*M[F.pthreat];eg+=sg*E[F.pthreat];}
   if(c)big1+=t<4?1:t===4?2:4;else big0+=t<4?1:t===4?2:4;
   let m=0,z=0;const D=DIRS[t],slide=t!==2;
   for(let j=0;j<D.length;j++){const d=D[j];let s=q+d;while(!(s&0x88)){const v=B[s];if(NEAR[s-ek+128])z++;if(!PO[s]&&(v===0||v>>3!==c))m++;if(v){if(v>>3!==c){const w=v&7;if(t<4&&(w===4||w===5)){mg+=sg*M[F.mthreat];eg+=sg*E[F.mthreat];}else if(t===4&&w===5){mg+=sg*M[F.rthreat];eg+=sg*E[F.rthreat];}}break}if(!slide)break;s+=d}}
   const mi=MOBI[t]+m;mg+=sg*M[mi];eg+=sg*E[mi];if(z){KA[1-c]++;KU[1-c]+=KWT[t]+z}
   if(t===2){if(r>2&&r<6&&PM_[q]){const y=opp+f+1,R=q>>4;if(c?!(LO[y-1]<R)&&!(LO[y+1]<R):!(HI[y-1]>R)&&!(HI[y+1]>R)){mg+=sg*M[F.out];eg+=sg*E[F.out];}}}
   else if(t===3){if(c)bish1++;else bish0++;bc^=((q>>4)+f&1)+1;wt++;if(wt===2){mg+=sg*M[F.pair];eg+=sg*E[F.pair];}}
   else if(t===4){if(!FC[x]){if(!FC[opp+f+1]){mg+=sg*M[F.open];eg+=sg*E[F.open];}else{mg+=sg*M[F.semi];eg+=sg*E[F.semi];}}if(r===6){mg+=sg*M[F.seventh];eg+=sg*E[F.seventh];}}
  }
  const kf=k&7,kr=k>>4,f0=kf<1?1:kf>6?6:kf;for(let f=f0-1;f<=f0+1;f++){const x=own+f+1,g=c?(HI[x]<0?9:kr-HI[x]):(LO[x]>7?9:LO[x]-kr),h=g===1?0:g===2?1:2;mg+=sg*M[F.shield+h];eg+=sg*E[F.shield+h];if(!FC[x]){mg+=sg*M[F.kopen];eg+=sg*E[F.kopen];}}
 }
 for(let c=0;c<2;c++)if(KA[c]>1){const sg=c?-1:1,u=KU[c]>31?31:KU[c];mg+=sg*M[F.ks+u];eg+=sg*E[F.ks+u];}
 {const sg=G[TURN]?-1:1;mg+=sg*M[F.tempo];eg+=sg*E[F.tempo];}
 if(ph>24)ph=24;let v=(mg*ph+eg*(24-ph))/24;
 const up=v>0?0:1,up8=up*10;let sp=0;for(let f=1;f<9;f++)sp+=FC[up8+f];
 if(!sp){const a=up?big1:big0,b=up?big0:big1;if(a-b<2&&!(a>=4&&b<1))v/=8;else if(!pawns||b===0&&G[1-up]===1){const lk=PL[(1-up)<<4],sk=PL[up<<4],r=lk>>4,f=lk&7,edge=Math.max(r<4?3-r:r-4,f<4?3-f:f-4)*18+(r<4?3-r:r-4)*4+(f<4?3-f:f-4)*4;let w=edge+(7-DIST[lk-sk+128])*10;if(a===2&&bish0+bish1===1&&G[up]===3&&(up?bish1:bish0)===1){const light=bc===2;const c1=light?Math.min(DIST[lk-7+128],DIST[lk-0x70+128]):Math.min(DIST[lk+128],DIST[lk-0x77+128]);w+=(7-c1)*22}v+=up?-w:w}}
 else if(bish0===1&&bish1===1&&bc===3&&big0===1&&big1===1)v=v*.55;
 v=v|0;return G[TURN]?-v:v}
/*ENDEVAL*/

/* ---- Moving pieces ---- from | to<<7 | kind<<14: 1 en passant, 2 castling, 3 pawn's first double step, 4 new queen */
const U=new Int32Array(1024*8),RK0=new Int32Array(1600),RK1=new Int32Array(1600);
function put(p,q){const c=p>>3,i=G[c]++;B[q]=p;PL[c<<4|i]=q;AT[q]=i;touch(p,q,1)}
function touch(p,q,s){const x=p<<7|q;G[K0]^=Z0[x];G[K1]^=Z1[x];G[MG]+=s*PM[x];G[EG]+=s*PE[x]}
function take(p,q){const c=p>>3,n=--G[c],i=AT[q],l=PL[c<<4|n];B[q]=0;PL[c<<4|i]=l;AT[l]=i;touch(p,q,-1);G[PH]-=PHASE[p]}
function shift(p,a,b){const i=AT[a];B[a]=0;B[b]=p;PL[(p>>3)<<4|i]=b;AT[b]=i;touch(p,a,-1);touch(p,b,1)}
function make(m){const f=m&127,t=m>>7&127,k=m>>14,p=B[f],c=G[TURN],u=G[PLY]*8;const v=k===1?B[t+(c?16:-16)]:B[t];
 U[u]=v;U[u+1]=G[EP];U[u+2]=G[CAST];U[u+3]=G[HALF];U[u+4]=G[K0];U[u+5]=G[K1];U[u+6]=G[MG];U[u+7]=G[EG];RK0[G[RP]]=G[K0];RK1[G[RP]++]=G[K1];G[PLY]++;
 G[HALF]++;if(v){take(v,k===1?t+(c?16:-16):t);G[HALF]=0}if((p&7)===1)G[HALF]=0;
 shift(p,f,t);G[EP]=0;if(k){if(k===4){touch(p,t,-1);B[t]=c<<3|5;touch(c<<3|5,t,1);G[PH]+=4}else if(k===2){const a=t>f?t+1:t-2,b=t>f?t-1:t+1;shift(c<<3|4,a,b)}else if(k===3)G[EP]=(f+t)>>1}
 G[CAST]&=CM[f]&CM[t];G[TURN]=1-c;G[K0]^=ZT0;G[K1]^=ZT1}
function unmake(m){const f=m&127,t=m>>7&127,k=m>>14;G[PLY]--;G[RP]--;const c=G[TURN]=1-G[TURN],u=G[PLY]*8,v=U[u],i=AT[t];
 if(k===4){B[t]=c<<3|1;G[PH]-=4}else if(k===2){const a=t>f?t+1:t-2,b=t>f?t-1:t+1,j=AT[b];B[b]=0;B[a]=c<<3|4;PL[c<<4|j]=a;AT[a]=j}
 B[f]=B[t];B[t]=0;PL[c<<4|i]=f;AT[f]=i;if(v){const q=k===1?t+(c?16:-16):t,d=1-c,n=G[d]++;B[q]=v;/* back in at the end */PL[d<<4|n]=q;AT[q]=n;G[PH]+=PHASE[v]}
 G[EP]=U[u+1];G[CAST]=U[u+2];G[HALF]=U[u+3];G[K0]=U[u+4];G[K1]=U[u+5];G[MG]=U[u+6];G[EG]=U[u+7]}
function hit(q,by){ // is square q attacked by that side?
 const b=by<<3,pd=by?16:-16;let s=q+pd-1;if(!(s&0x88)&&B[s]===(b|1))return true;s=q+pd+1;if(!(s&0x88)&&B[s]===(b|1))return true;
 for(let i=0;i<8;i++){s=q+KN[i];if(!(s&0x88)&&B[s]===(b|2))return true}
 if(DIST[PL[by<<4]-q+128]===1)return true;
 for(let i=0;i<8;i++){const d=ALL[i];s=q+d;while(!(s&0x88)){const v=B[s];if(v){if(v>>3===by){const t=v&7;if(t===5||t===(i<4?3:4))return true}break}s+=d}}return false}
const checked=()=>hit(PL[G[TURN]<<4],1-G[TURN]);
const MV=new Int32Array(MAXP*2*256),SC=new Int32Array(MAXP*2*256);
function gen(o,caps){const c=G[TURN],n=G[c],up=c?-16:16;let e=o;
 for(let i=0;i<n;i++){const q=PL[c<<4|i],t=B[q]&7;
  if(t===1){const last=c?1:6,r=q>>4;let s=q+up;if(!B[s]){if(r===last)MV[e++]=q|s<<7|4<<14;else if(!caps){MV[e++]=q|s<<7;if(r===(c?6:1)&&!B[s+up])MV[e++]=q|(s+up)<<7|3<<14}}
   for(let d=-1;d<2;d+=2){const x=s+d;if(x&0x88)continue;const v=B[x];if(v){if(v>>3!==c)MV[e++]=q|x<<7|(r===last?4<<14:0)}else if(x===G[EP]&&x)MV[e++]=q|x<<7|1<<14}}
  else{const D=DIRS[t],slide=t>2&&t<6;for(let j=0;j<D.length;j++){const d=D[j];let s=q+d;while(!(s&0x88)){const v=B[s];if(v){if(v>>3!==c)MV[e++]=q|s<<7;break}if(!caps)MV[e++]=q|s<<7;if(!slide)break;s+=d}}
   if(t===6&&!caps){const cr=G[CAST]>>(c*2);if(cr&3&&!hit(q,1-c)){if(cr&1&&!B[q+1]&&!B[q+2]&&!hit(q+1,1-c))MV[e++]=q|(q+2)<<7|2<<14;if(cr&2&&!B[q-1]&&!B[q-2]&&!B[q-3]&&!hit(q-1,1-c))MV[e++]=q|(q-2)<<7|2<<14}}}}
 return e}
/* Who comes out ahead if both sides keep taking on this square? */
const GAIN=new Int32Array(40),SQS=new Uint8Array(40),PCS=new Uint8Array(40);
function cheapest(q,c){const b=c<<3,pd=c?16:-16;let s=q+pd-1;if(!(s&0x88)&&B[s]===(b|1))return s;s=q+pd+1;if(!(s&0x88)&&B[s]===(b|1))return s;for(let i=0;i<8;i++){s=q+KN[i];if(!(s&0x88)&&B[s]===(b|2))return s}
 let best=-1,bt=9;for(let i=0;i<8;i++){const d=ALL[i];s=q+d;while(!(s&0x88)){const v=B[s];if(v){if(v>>3===c){const t=v&7;if((t===5||t===(i<4?3:4))&&t<bt){bt=t;best=s;if(t===3)return s}}break}s+=d}}
 if(best>=0)return best;const k=PL[c<<4];return B[k]===(b|6)&&DIST[k-q+128]===1?k:-1}
function see(m){const f=m&127,t=m>>7&127,k=m>>14;if(k===2)return 0;let c=G[TURN],n=0,sq=f,at=SV[B[f]];GAIN[0]=k===1?100:SV[B[t]];const v0=B[t];
 for(;;){SQS[n]=sq;PCS[n]=B[sq];B[sq]=0;n++;c=1-c;sq=cheapest(t,c);if(sq<0)break;GAIN[n]=at-GAIN[n-1];at=SV[B[sq]];if(at===20000){const w=B[sq];B[sq]=0;const back=cheapest(t,1-c);B[sq]=w;if(back>=0)break}if(n>30)break}
 let j=n;for(let i=n-1;i>=0;i--)B[SQS[i]]=PCS[i];B[t]=v0;while(--j>0)GAIN[j-1]=-Math.max(-GAIN[j-1],GAIN[j]);return GAIN[0]}

/* ---- Looking ahead ---- */
const TB=18,TS=1<<TB,TK=new Int32Array(TS*2),TK1=new Int32Array(TS*2),TM=new Int32Array(TS*2),TD=new Int32Array(TS*2);let age=0; // remembered positions: two to a slot
const KIL=new Int32Array(MAXP*2+8),HIS=new Int32Array(16*128),CNT=new Int32Array(16*128),EVS=new Int32Array(MAXP+8),LAST=new Int32Array(MAXP+8);
const s64=q=>(q>>4)<<3|q&7,pi=(p,q)=>((p&7)-1+(p>>3)*6)*64+s64(q);
const CHN=768,CHH=new Int16Array(CHN*CHN); // what worked as an answer to the last move
const LMR=new Uint8Array(64*64);for(let d=1;d<64;d++)for(let i=1;i<64;i++)LMR[d<<6|i]=Math.max(0,.65+Math.log(d)*Math.log(i)/2.1);
function tick(){const n=++G[NODES];if(abortable&&(n>=G[CAP]||(n&1023)===0&&Date.now()>=endAt))throw STOP}
function drawn(){if(G[HALF]>=100)return true;const a=G[K0],b=G[K1],n=G[RP];for(let i=n-2,e=Math.max(0,n-G[HALF]);i>=e;i-=2)if(RK0[i]===a&&RK1[i]===b)return true;
 const c=G[N0]+G[N1];if(c<4&&G[PH]<2){if(c===2)return true;const x=G[N0]===2?PL[1]:PL[17],t=B[x]&7;return t===2||t===3}return false}
const key0=()=>G[K0]^ZC0[G[CAST]]^ZE0[G[EP]],key1=()=>G[K1]^ZC1[G[CAST]]^ZE1[G[EP]];
function find(k0,k1){let i=(k0&TS-1)<<1;if(TK[i]===k0&&TK1[i]===k1)return i;i|=1;return TK[i]===k0&&TK1[i]===k1?i:-1}
function save(k0,k1,m,v,d,fl,ply){if(v>MATE-200)v+=ply;else if(v<200-MATE)v-=ply;let i=(k0&TS-1)<<1;if(!(TK[i]===k0&&TK1[i]===k1)){const od=TD[i]>>16&127,oa=TD[i]>>>25;if(oa===age&&od>d)i|=1}if(!m&&TK[i]===k0&&TK1[i]===k1)m=TM[i];TK[i]=k0;TK1[i]=k1;TM[i]=m;TD[i]=(v+32768)|d<<16|fl<<23|age<<25}
function best1(o,e,i){let b=i;for(let j=i+1;j<e;j++)if(SC[j]>SC[b])b=j;const m=MV[b],s=SC[b];MV[b]=MV[i];SC[b]=SC[i];MV[i]=m;SC[i]=s;return m}
function qs(a,z,ply){tick();if(drawn())return 0;if(ply>=MAXP-1)return evaluate();
 const k0=key0(),k1=key1(),h=find(k0,k1);let tm=0;if(h>=0){tm=TM[h];const d=TD[h];let v=(d&65535)-32768;const fl=d>>23&3;if(v>MATE-200)v-=ply;else if(v<200-MATE)v+=ply;if(z-a===1&&(fl===3||fl===1&&v>=z||fl===2&&v<=a))return v}
 const chk=checked();let best=-INF,ev=-INF,a0=a,bm=0;if(!chk){best=ev=evaluate();if(best>=z)return best;if(best>a)a=best}
 const o=(MAXP+ply)*256,e=gen(o,!chk);for(let i=o;i<e;i++){const m=MV[i],v=B[m>>7&127];SC[i]=m===tm?1e8:v?1e6+SV[v]*16-(B[m&127]&7):m>>14===4?1e6+9000:HIS[B[m&127]<<7|m>>7&127]}
 let n=0;for(let i=o;i<e;i++){const m=best1(o,e,i);if(!chk){const t=m>>7&127,v=SV[B[t]],q=m>>14;if(q!==4&&ev+v+(q===1?100:0)+180<=a){if(ev+v+180>best)best=ev+v+180;continue}if((SV[B[m&127]]>v||q===4)&&see(m)<0)continue}
  make(m);if(hit(PL[(1-G[TURN])<<4],G[TURN])){unmake(m);continue}n++;const v=-qs(-z,-a,ply+1);unmake(m);if(v>best){best=v;if(v>a){a=v;bm=m;if(v>=z)break}}if(chk&&best>200-MATE&&n>3)break}
 if(chk&&!n)return ply-MATE;save(k0,k1,bm,best,0,best>=z?1:best>a0?3:2,ply);return best}
function bump(T,i,b){T[i]+=b-(T[i]*Math.abs(b)>>14)}
function search(a,z,d,ply,cut){const pv=z-a>1;if(ply){if(drawn())return 0;if(a<ply-MATE)a=ply-MATE;if(z>MATE-ply-1)z=MATE-ply-1;if(a>=z)return a}
 const chk=checked();if(chk&&ply<MAXP/2)d++;if(d<=0)return qs(a,z,ply);tick();if(ply>=MAXP-2)return evaluate();
 const k0=key0(),k1=key1(),h=find(k0,k1);let tm=0,tv=0,td=-1,tf=0;if(h>=0){tm=TM[h];const x=TD[h];tv=(x&65535)-32768;td=x>>16&127;tf=x>>23&3;if(tv>MATE-200)tv-=ply;else if(tv<200-MATE)tv+=ply;if(!pv&&td>=d&&(tf===3||tf===1&&tv>=z||tf===2&&tv<=a))return tv}
 let ev=-INF,imp=false;if(!chk){ev=evaluate();EVS[ply]=ev;imp=ply>1&&ev>EVS[ply-2];if(h>=0&&(tf===3||tf===1&&tv>ev||tf===2&&tv<ev))ev=tv}else EVS[ply]=ply>1?EVS[ply-2]:0;
 const c=G[TURN];if(!pv&&!chk&&z>200-MATE&&z<MATE-200){
  if(d<8&&ev-85*(d-(imp?1:0))>=z)return ev;
  if(d<4&&ev+280*d<=a){const v=qs(a,z,ply);if(v<=a)return v}
  if(d>2&&ev>=z&&LAST[ply]!==0){let big=false;for(let i=1,n=G[c];i<n;i++)if((B[PL[c<<4|i]]&7)>1){big=true;break}
   if(big){const R=3+(d/4|0)+Math.min(3,(ev-z)/200|0),ep=G[EP],hf=G[HALF];RK0[G[RP]]=G[K0];RK1[G[RP]++]=G[K1];G[TURN]=1-c;G[K0]^=ZT0;G[K1]^=ZT1;G[EP]=0;G[HALF]=0;LAST[ply+1]=0;const v=-search(-z,1-z,d-R,ply+1,!cut);G[TURN]=c;G[K0]^=ZT0;G[K1]^=ZT1;G[EP]=ep;G[HALF]=hf;G[RP]--;if(v>=z)return v>MATE-200?z:v}}}
 if(!tm&&d>3)d--;
 const o=ply*256,e=gen(o,false),k1_=KIL[ply*2],k2_=KIL[ply*2+1],prev=LAST[ply],pc=prev>0?CNT[prev-1]:0,cb=prev>0?pi((prev-1)>>7,(prev-1)&127)*CHN:-1;KIL[ply*2+2]=KIL[ply*2+3]=0;
 for(let i=o;i<e;i++){const m=MV[i],p=B[m&127],t=m>>7&127,v=B[t],k=m>>14;SC[i]=m===tm?1e9:v||k===1?((SV[v]>=SV[p]||see(m)>=0)?1e8:-1e8)+(k===1?100:SV[v])*64-(p&7)+(HIS[p<<7|t]>>6):k===4?1e8+90000:m===k1_?9e7:m===k2_?8e7:m===pc?7e7:HIS[p<<7|t]+(cb>=0?CHH[cb+pi(p,t)]:0)}
 let best=-INF,bm=0,n=0,quiet=0;const a0=a;
 for(let i=o;i<e;i++){const m=best1(o,e,i),f=m&127,t=m>>7&127,k=m>>14,p=B[f],q=!B[t]&&k!==1&&k!==4,sc=SC[i];
  if(ply&&best>200-MATE&&!chk){if(q){if(!pv&&d<9&&quiet>=(3+d*d>>(imp?0:1)))continue;if(d<8&&n&&ev+90+95*d<=a)continue;if(d<6&&n&&see(m)<-45*d)continue}else if(d<6&&sc<0&&see(m)<-90*d)continue}
  make(m);if(hit(PL[c<<4],1-c)){unmake(m);continue}n++;if(q)quiet++;LAST[ply+1]=(p<<7|t)+1;let v;
  if(n===1)v=-search(-z,-a,d-1,ply+1,false);else{let r=0;if(d>2&&n>(pv?3:2)&&(q||sc<0)){r=LMR[(d>63?63:d)<<6|(n>63?63:n)];if(!q)r>>=1;else{if(!pv)r+=cut?1:0;if(pv&&r)r--;if(!imp)r++;r-=sc>6e7?1:Math.max(-2,Math.min(2,sc/9000|0))}if(r<0)r=0;if(r>d-2)r=d-2}
   v=-search(-a-1,-a,d-1-r,ply+1,true);if(v>a&&r)v=-search(-a-1,-a,d-1,ply+1,!cut);if(v>a&&v<z)v=-search(-z,-a,d-1,ply+1,false)}
  unmake(m);
  if(v>best){best=v;if(v>a){a=v;bm=m;if(!ply)root=m,rootV=v;if(v>=z){const b=Math.min(1600,d*d*16+32*d);if(q){if(KIL[ply*2]!==m){KIL[ply*2+1]=KIL[ply*2];KIL[ply*2]=m}if(prev>0)CNT[prev-1]=m}
     for(let j=o;j<=i;j++){const y=MV[j],yt=y>>7&127,yp=B[y&127],yq=!B[yt]&&y>>14!==1&&y>>14!==4,g=j===i?b:-b;if(yq!==q&&j!==i)continue;bump(HIS,yp<<7|yt,g);if(yq&&cb>=0)bump(CHH,cb+pi(yp,yt),g)}break}}}}
 if(!n)return chk?ply-MATE:0;save(k0,k1,bm,best,d>127?127:d,best>=z?1:best>a0?3:2,ply);return best}
let root=0,rootV=0,info={};
function clear(){G.fill(0);B.fill(0)}
function load(s,seen){clear();const T={p:1,n:2,b:3,r:4,q:5,k:6};const hist=[];
 const lay=(get)=>{const later=[];for(let i=0;i<64;i++){const p=get(i);if(!p)continue;const q=(7-(i>>3))<<4|i&7,x=p.s<<3|T[p.t];if(p.t==='k')put(x,q);else later.push([x,q])}later.forEach(a=>{put(...a);G[PH]+=PHASE[a[0]]})};
 for(const w of seen||[]){clear();let j=1;const l=[];for(let i=0;i<64;i++)if(w[j]==='.'){l.push(null);j++}else{l.push({t:w[j],s:+w[j+1]});j+=2}lay(i=>l[i]);if(w[0]==='1'){G[K0]^=ZT0;G[K1]^=ZT1}hist.push([G[K0],G[K1]])}
 clear();lay(i=>s.b[i]);G[TURN]=s.turn;if(s.turn){G[K0]^=ZT0;G[K1]^=ZT1}
 if(hist.length&&hist[hist.length-1][0]===G[K0]&&hist[hist.length-1][1]===G[K1])hist.pop();
 hist.slice(-1200).forEach(([a,b],i)=>{RK0[i]=a;RK1[i]=b;G[RP]=i+1});G[HALF]=s.quiet||0;G[EP]=s.ep>=0?(7-(s.ep>>3))<<4|s.ep&7:0;const c=s.cast||[0,0,0,0];G[CAST]=c[0]|c[1]<<1|c[2]<<2|c[3]<<3}
/* Search deeper and deeper until time is up. Stops early when the choice has settled */
function run(ms,maxD=60,cap=2e9){const t0=Date.now();endAt=t0+ms;age=age+1&127;G[NODES]=0;G[CAP]=cap;KIL.fill(0);LAST.fill(-1);for(let i=0;i<HIS.length;i++)HIS[i]>>=1;let best=0,val=0,same=0,d=1,n=0;abortable=false;
 const e=gen(0,false);for(let i=0;i<e;i++){make(MV[i]);if(!hit(PL[(1-G[TURN])<<4],G[TURN])){n++;best=MV[i]}unmake(MV[i])}if(!n)return 0;
 const keep=[B,PL,AT,G].map(a=>a.slice());
 try{for(;d<=maxD;d++){let w=d>4?22:INF,a=Math.max(-INF,val-w),z=Math.min(INF,val+w),v;for(;;){root=0;v=search(a,z,d,0,false);if(v<=a&&a>-INF){a=Math.max(-INF,a-w);w*=3;if(w>600)a=-INF}else if(v>=z&&z<INF){if(root)best=root;z=Math.min(INF,z+w);w*=3;if(w>600)z=INF}else break}
   if(root){same=root===best?same+1:0;best=root}const drop=v<val-30;val=v;abortable=true;const t=Date.now()-t0;if(Math.abs(v)>MATE-200&&d>MATE-Math.abs(v)+2)break;if(n===1&&d>4)break;if(t>ms*(drop?.9:same>5?.42:same>2?.55:.75))break}}
 catch(x){if(x!==STOP)throw x;const nn=G[NODES];[B,PL,AT,G].forEach((a,i)=>a.set(keep[i]));G[NODES]=nn;if(root)best=root}
 info={d,v:val,nodes:G[NODES],ms:Date.now()-t0};return best}
/*BOOK*/
/* Well-known openings, typed in by hand */
const BOOK=`e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3
e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f6e4 d2d4 b7b5 a4b3 d7d5 d4e5 c8e6
e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4 d2d4 e4d6 b5c6 d7c6 d4e5 d6f5
e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5c6 d7c6 e1g1 f7f6 d2d4 e5d4 f3d4
e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 a7a6
e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7 e1g1 e8g8 f1e1 d7d6
e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 c6a5 c4b5 c7c6 d5c6 b7c6
e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 b1c3 f8b4 d4c6 b7c6 f1d3 d7d5
e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 f8c5 c1e3 d8f6 c2c3 g8e7
e2e4 e7e5 g1f3 b8c6 b1c3 g8f6 f1b5 f8b4 e1g1 e8g8 d2d3 d7d6
e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5 f1d3 b8c6 e1g1 f8e7
e2e4 e7e5 f2f4 e5f4 g1f3 g7g5 h2h4 g5g4 f3e5 g8f6
e2e4 e7e5 b1c3 g8f6 f1c4 b8c6 d2d3 f8b4
e2e4 e7e5 f1c4 g8f6 d2d3 c7c6 g1f3 d7d5
e2e4 e7e5 d2d4 e5d4 d1d4 b8c6 d4e3 g8f6
e2e4 e7e5 d1h5 b8c6 f1c4 g7g6 h5f3 g8f6
e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5 d4b3 c8e6
e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 f1e2 e7e5 d4b3 f8e7 e1g1 e8g8
e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6 c1e3 f8g7 f2f3 e8g8 d1d2 b8c6
e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5 d4b5 d7d6 c1g5 a7a6 b5a3 b7b5
e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g7g6 b1c3 f8g7 c1e3 g8f6 f1c4 e8g8
e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 b8c6 b1c3 d8c7 c1e3 a7a6
e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 a7a6 f1d3 g8f6 e1g1 d8c7
e2e4 c7c5 g1f3 b8c6 f1b5 g7g6 e1g1 f8g7 f1e1 e7e5
e2e4 c7c5 g1f3 d7d6 f1b5 c8d7 b5d7 d8d7 e1g1 b8c6
e2e4 c7c5 c2c3 g8f6 e4e5 f6d5 d2d4 c5d4 g1f3 b8c6
e2e4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 d2d3 d7d6
e2e4 c7c5 d2d4 c5d4 c2c3 g8f6 e4e5 f6d5
e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7 g5e7 d8e7
e2e4 e7e6 d2d4 d7d5 b1c3 f8b4 e4e5 c7c5 a2a3 b4c3 b2c3 g8e7
e2e4 e7e6 d2d4 d7d5 b1d2 g8f6 e4e5 f6d7 f1d3 c7c5 c2c3 b8c6
e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6
e2e4 e7e6 d2d4 d7d5 e4d5 e6d5 g1f3 g8f6 f1d3 f8d6 e1g1 e8g8
e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 h2h4 h7h6 g1f3 b8d7
e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2 c6c5
e2e4 c7c6 d2d4 d7d5 e4d5 c6d5 c2c4 g8f6 b1c3 e7e6 g1f3 f8e7
e2e4 c7c6 b1c3 d7d5 g1f3 c8g4 h2h3 g4f3 d1f3 e7e6
e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6 g1f3 c7c6 f1c4 c8f5
e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 g1f3 c8g4 f1e2 e7e6
e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 g1f3 f8g7 f1e2 e8g8 e1g1
e2e4 g7g6 d2d4 f8g7 b1c3 d7d6 g1f3 g8f6 f1e2 e8g8
d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 b8d7
d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c4d5 e6d5 c1g5 c7c6 e2e3 f8e7
d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5 e2e3 e7e6 f1c4 f8b4
d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 e7e6 e2e3 b8d7 f1d3 d5c4 d3c4 b7b5
d2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5 e1g1 a7a6
d2d4 d7d5 g1f3 g8f6 c1f4 e7e6 e2e3 c7c5 c2c3 b8c6
d2d4 d7d5 c1f4 g8f6 e2e3 c7c5 c2c3 b8c6 b1d2 e7e6 g1f3
d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5 g1f3 c7c5 e1g1
d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 d1c2 e8g8 a2a3 b4c3 c2c3 b7b6
d2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8b7 f1g2 f8e7 e1g1 e8g8
d2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3 f8e7 c1f4 e8g8 e2e3 c7c5
d2d4 g8f6 c2c4 e7e6 g2g3 d7d5 f1g2 f8e7 g1f3 e8g8 e1g1 d5c4
d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5 e1g1 b8c6 d4d5 c6e7
d2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7 g1f3 c7c5
d2d4 g8f6 c1f4 d7d5 e2e3 e7e6 g1f3 f8d6 f4g3 e8g8
d2d4 g8f6 g1f3 g7g6 c1f4 f8g7 e2e3 e8g8 f1e2 d7d6 h2h3
d2d4 g8f6 c1g5 f6e4 g5f4 d7d5 e2e3 c7c5
d2d4 f7f5 g2g3 g8f6 f1g2 e7e6 g1f3 f8e7 e1g1 e8g8 c2c4 d7d6
c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5 c4d5 f6d5 f1g2 d5b6
c2c4 c7c5 g1f3 g8f6 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7
c2c4 g8f6 b1c3 e7e6 g1f3 d7d5 d2d4 f8e7
g1f3 d7d5 g2g3 g8f6 f1g2 c7c6 e1g1 c8g4 d2d3 b8d7
g1f3 g8f6 c2c4 g7g6 g2g3 f8g7 f1g2 e8g8 e1g1 d7d6 d2d4 b8d7
g1f3 d7d5 d2d4 g8f6 c2c4 e7e6 b1c3 f8e7
b2b3 e7e5 c1b2 b8c6 e2e3 d7d5 f1b5 f8d6
f2f4 d7d5 g1f3 g8f6 e2e3 g7g6 f1e2 f8g7
g2g3 d7d5 f1g2 g8f6 g1f3 c7c6
b1c3 d7d5 e2e4 d5d4 c3e2 e7e5`.split('\n');
const toGame=m=>({f:(7-((m&127)>>4))*8+(m&7),l:(7-((m>>7&127)>>4))*8+(m>>7&7)}),name=m=>'abcdefgh'[m&7]+((m>>4&7)+1)+'abcdefgh'[m>>7&7]+((m>>11&7)+1);
let book=null;
function open(){if(!book){book=new Map;const keep=[B,PL,AT,G].map(a=>a.slice());const st=fresh(0,'normal',0,true);for(const line of BOOK){load(st);for(const w of line.split(' ')){const k=key0()+':'+key1();const e=gen(0,false);let m=0;for(let i=0;i<e;i++)if(name(MV[i])===w){m=MV[i];break}if(!m){if(typeof process!=='undefined')console.log('BAD BOOK LINE',line,w);break}if(!book.has(k))book.set(k,[]);book.get(k).push(m);make(m);G[PLY]=0}}[B,PL,AT,G].forEach((a,i)=>a.set(keep[i]))}
 const l=book.get(key0()+':'+key1());return l?l[Math.random()*l.length|0]:0}
function think(s,o={}){const l=legal(s);if(l.length<2)return l[0]||null;load(s,o.seen);let m=o.noBook?0:open();if(!m)m=run(o.ms||3000,60,o.cap);else info={book:1,d:0,v:0};const g=toGame(m);return l.find(x=>x.f===g.f&&x.l===g.l)||null}
/* The next move of an opening it knows, or null */
function known(s){load(s);const m=open();if(!m)return null;const g=toGame(m);return legal(s).find(x=>x.f===g.f&&x.l===g.l)||null}
return{think,known,load,run,evaluate,bake,M,E,F,G,B,PL,gen,make,unmake,hit,see,name,MV,open,BOOK,get info(){return info},fresh(){TK.fill(0);TK1.fill(0);TD.fill(0);TM.fill(0);HIS.fill(0);CHH.fill(0);CNT.fill(0)}}};
let expertOne=null;const expert=()=>expertOne||(expertOne=makeExpert()); // built the first time it is needed
