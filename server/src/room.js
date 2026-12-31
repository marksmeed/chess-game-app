/* A room is two friends and the game they are playing. No names, no chat, nothing about who they are.
   This file knows nothing about networks or storage: it takes a room and a message, and says what to send. */
import{fresh,legal,apply,verdict,withBlock,canBlock,resize,print,sizes,canMix}from'./rules.mjs';

export const MODES=['','normal','pawn','assassin','mob','spikes','crumble','plague','zombie','maze','lose','swap'];
const ARMIES=['cars','orcs','road','scrap','knights','ghosts','pumpkins'],NOFOG=['mate3','assassin','plague'];
const DAY=864e5;
export const LETTERS='BCDFGHJKLMNPQRSTVWXZ23456789',CODE=new RegExp(`^[${LETTERS}]{6}$`); // no vowels, so no code spells a word
export const newCode=()=>{let c='';while(c.length<6){const n=crypto.getRandomValues(new Uint8Array(1))[0];if(n<252)c+=LETTERS[n%28]}return c};
const newKey=()=>[...crypto.getRandomValues(new Uint8Array(24))].map(n=>n.toString(16).padStart(2,'0')).join('');
const hash=async k=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(k)))].map(n=>n.toString(16).padStart(2,'0')).join('');

/* Only known choices get through; anything else in a set-up is dropped */
export function cleanSetup(g){if(!g||typeof g!=='object')return null;const md=g.md??'';if(!MODES.includes(md)||![0,1,2,3].includes(g.w))return null;
 const o={w:g.w,md,big:md==='normal'||!!g.big&&sizes(md).includes(1),mix:!!g.mix&&canMix(md)&&(md!=='normal'||!!g.fog),fog:!!g.fog&&!NOFOG.includes(md)};
 if(Array.isArray(g.army)&&g.army.length===2&&g.army.every(a=>ARMIES.includes(a)))o.army=[...g.army];return o}

function deal(room,setup,sides){const s=fresh(setup.w,setup.md,undefined,setup.big,setup.mix?1:0);
 Object.assign(room,{setup,sides,game:(room.game||0)+1,S:s,P:null,last:null,seen:[],over:null})}
export async function create(setup,side,now){const key=newKey(),room={keys:[await hash(key),null],made:now,used:now};deal(room,setup,side?[1,0]:[0,1]);return{room,key}}
export async function join(room,now){if(room.keys[1])return null;const key=newKey();room.keys[1]=await hash(key);room.used=now;return key}
export async function seatOf(room,key){if(typeof key!=='string'||key.length!==48)return-1;return room.keys.indexOf(await hash(key))} // which of the two friends this is
/* Invites nobody took go after three days, and games nobody touches after sixty */
export const expires=room=>room.used+(room.keys[1]?60:3)*DAY;

export const summary=(room,seat)=>({game:room.game,setup:room.setup,side:room.sides[seat],turn:room.S.turn,ply:room.S.ply,joined:!!room.keys[1],over:room.over});
export const whole=(room,seat,here)=>({t:'game',...summary(room,seat),S:room.S,P:room.P,last:room.last,seen:room.seen,here});

/* here: which friends are connected. Gives back {save, send:[[seat, message]], nudge: seat to poke, bye} */
export function handle(room,seat,m,here,now){const other=1-seat,out={save:false,send:[],nudge:-1},no=why=>{out.send.push([seat,{t:'no',why}],[seat,whole(room,seat,here)]);return out},side=room.sides[seat];
 const tell=()=>{for(const x of[0,1])if(here[x])out.send.push([x,whole(room,x,here)])};
 if(!m||typeof m!=='object')return no('odd');
 if(m.t==='leave')return{save:false,send:here[other]?[[other,{t:'bye'}]]:[],nudge:-1,bye:true};
 if(m.t==='again'){if(!room.over||m.game!==room.game)return(out.send.push([seat,whole(room,seat,here)]),out);
  deal(room,room.setup,[...room.sides].reverse());room.used=now;out.save=true;tell();poke();return out}
 if(m.game!==room.game||room.over)return no('old');
 if(m.t==='quit'){room.over={win:1-side,how:'quit'};room.used=now;out.save=true;tell();return out}
 if(m.t!=='move')return no('odd');
 const l=room.last;if(l&&m.ply===room.S.ply-1&&l.side===side&&l.f===m.f&&l.to===m.to&&l.q===(m.q??-1)){out.send.push([seat,{t:'ok',ply:room.S.ply}]);return out} // sent twice after a dropped signal
 if(room.S.turn!==side)return no('turn');if(m.ply!==room.S.ply)return no('old');
 let s=room.S;resize(s);const q=m.q??-1,sq=n=>Number.isInteger(n)&&n>=0&&n<s.b.length;if(!sq(m.f)||!sq(m.to)||q!==-1&&!sq(q))return no('move');
 if(q>=0){if(s.w!==1||s.md||!canBlock(s,q))return no('move');s=withBlock(s,q)}
 const mv=legal(s).find(x=>x.f===m.f&&x.t===m.to);if(!mv)return no('move');
 let n=apply(s,mv);room.P=room.S;room.last={side,f:m.f,to:m.to,q};room.seen.push(print(n));
 if(!legal(n).length&&(n.blk[0]>=0||n.blk[1]>=0))n={...n,blk:[-1,-1]}; // a roadblock may not leave someone with no move at all
 room.S=n;room.over=verdict(n,room.seen);room.used=now;out.save=true;
 out.send.push([seat,{t:'ok',ply:n.ply}]);if(here[other])out.send.push([other,{t:'move',game:room.game,ply:n.ply-1,...room.last,S:n,over:room.over}]);
 poke();return out;
 function poke(){const x=room.over?other:room.sides.indexOf(room.S.turn);if(room.keys[x]&&!here[x])out.nudge=x}}
