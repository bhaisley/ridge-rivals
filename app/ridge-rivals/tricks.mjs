// What a rider does in the air: flips and spins of the whole bike, style moves
// on top of them, and what all of it is worth after the landing.
// Angles are whole turns, times are seconds. Nothing here knows the course.
const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));

// flip and spin turn rider and bike together. A whirl goes once around, and on
// for as long as its button is held. A hold stretches out until the button is
// let go. time: one round of a whirl, or the way out and back of a hold.
// A flat spin is a frontflip and a 360 at once, a cork a backflip and a 360: they are worth both.
export const TRICKS=[
  ['Backflip',250,'flip'],['Frontflip',300,'flip'],['Tailwhip',300,'whirl',.66],['Whip',100,'hold',.42],
  ['No-hander',200,'hold',.46],['Nothing',250,'hold',.52],['Superman',250,'hold',.54],['Saran wrap',350,'whirl',.80],
  ['Flat spin 360',600,'spin'],['Cork spin',550,'spin'],['Tsunami',350,'hold',.60],['Barspin',200,'whirl',.52],['360',300,'spin']
].map(([name,points,kind,time=0])=>({name,points,kind,time}));
export const trick=name=>TRICKS.findIndex(t=>t.name===name);
export const BACK=trick('Backflip'),FRONT=trick('Frontflip'),TURN=trick('360');
// Style moves in the order in which the one-button trick runs through them.
export const STYLES=['Barspin','No-hander','Tailwhip','Superman','Nothing','Saran wrap','Tsunami','Whip'].map(trick);
/** Asks for the one-button trick instead of a certain move. */
export const ANY=-2;

// Moves that have a name of their own when they come in one jump. Each pays once per run, and grows with the chain like a trick.
export const COMBOS=[
  ['Truckdriver',['360','Barspin'],250],['Flipwhip',['Backflip','Tailwhip'],300],['Superflip',['Backflip','Superman'],250],
  ['Tsunami flip',['Frontflip','Tsunami'],400],['Look, no hands',['Backflip','No-hander'],250],['Whip three',['360','Tailwhip'],300],
  ['Bar to whip',['Barspin','Tailwhip'],250],['Wrap star',['Saran wrap','Superman'],350],['Free fall',['Frontflip','Nothing'],300]
].map(([name,parts,points])=>({name,parts:parts.map(trick),points}));

// The first of a kind in a run pays double. Every repeat pays less.
const FRESH=[2,1,.7,.5,.35,.25];
// Each trick of a chain raises the next one.
export const STEP=.1,TOP=2.5;
export const factor=n=>Math.min(TOP,1+STEP*n);
// Seconds on the ground until a chain is lost.
export const CHAIN=3.6;
export const GRADES={Perfect:2,Clean:1.5,Landed:1,Sketchy:.5,Crash:0};
const grow=n=>n+.2*n*(n-1); // two turns pay 2.4 times one, three 4.2 times

/** Points of one entry before anything multiplies them. n: turns, half turns of a spin, rounds. hold: seconds at full stretch. */
export function worth({id,n,hold}) {
  const {points,kind}=TRICKS[id];
  if(kind==='spin')return points*(n<2?.4*n:grow(n/2));
  // Whoever just holds the button gets half of the move for every further round, whoever does a move again half of it as well. Four different moves are worth more.
  if(kind==='hold')return points*(1+.5*(n-1)+clamp(.9*(hold-.12),0,1.35));
  if(kind==='whirl')return points*(1+.5*(n-1));
  return points*grow(n);
}
const COUNT=['','','Double ','Triple ','Quad ','Five times ','Six times ','Seven times '];
const name=e=>{const {name,kind}=TRICKS[e.id];return kind==='spin'?String(e.n*180):(COUNT[e.n]||'')+(e.n>1&&COUNT[e.n]?name.toLowerCase():name);};
const tens=n=>Math.round(n/10)*10;
/** What the display shows of a jump, first trick first: [{name, points, first}]. A flip and a spin at once are one move with a name of its own. */
export function parts(r) {
  const all=r.list.map((e,i)=>({e,i,name:name(e),raw:worth(e)*factor(r.chain+i)}));
  const find=kind=>all.find(a=>TRICKS[a.e.id].kind===kind),flip=find('flip'),spin=find('spin');
  if(mixed(r)&&flip&&spin){
    const [a,b]=flip.i<spin.i?[flip,spin]:[spin,flip];
    const both=flip.e.id===BACK?'Cork ':'Flat spin ';a.name=(flip.e.n>1?COUNT[flip.e.n]+both.toLowerCase():both)+spin.e.n*180;a.raw+=b.raw;all.splice(all.indexOf(b),1);
  }
  return all.map(({name,raw})=>{const n=r.done[name]||0;return {name,points:tens(raw*FRESH[Math.min(FRESH.length-1,n)]*(r.big||1)),first:!n};});
}
/** The named combos in a jump that have not been paid yet: [{name, points}]. They grow with the chain like every trick. Half a spin is no 360. */
export function named(r) {
  const high=factor(r.chain+r.list.length-1)*(r.big||1);
  return COMBOS.filter(c=>!r.paid.includes(c.name)&&c.parts.every(k=>r.list.some(e=>e.id===k&&(k!==TURN||e.n>1)))).map(c=>({name:c.name,points:tens(c.points*high)}));
}

export const FLIP=1.32,SPIN=1.26,FREE=1.2; // turns a second at full swing, and how much faster it goes by hand
const WIND=.10,CATCH=.13;        // seconds to get going, and to stop after letting go
const LEVEL=1.5;                 // how fast a bike that is let go comes level
// With automatic landing the first turn and every move may hurry when the air is short, so that
// even a late press on a small jump is a whole trick. RUSH: turns a second at most, HASTE: how much faster a move.
const RUSH=2.8,SPARE=.16,BRISK=.05,HASTE=1.45;

/** Everything about a rider that begins anew with each jump. */
export const calm=()=>({flip:0,spin:0,flipV:0,spinV:0,flipGoal:0,spinGoal:0,flipDir:0,spinDir:0,flipMore:0,spinMore:0,flipTop:0,spinTop:0,flipOn:0,spinOn:0,tilt:0,mixT:0,
  style:-1,reach:0,back:0,whirl:0,whirlV:0,rounds:0,heldT:0,haste:1,queue:-1,wait:-1,late:0});
/** Everything that begins anew with each run. */
export const fresh=()=>({score:0,chain:0,chainT:0,used:{},done:{},paid:[],list:[],count:0,best:null,airs:[]});

export const near=a=>a-Math.round(a);
/** What is left of a spin after a landing runs out. */
export const upright=(a,dt)=>a-clamp(a*9,-2.6,2.6)*dt;
// A turn the other way counts for itself. The turns so far are kept with the trick.
function anew(r,key,dir) {
  const n=Math.round(r[key]);if(!n||n*dir>0||Math.abs(near(r[key]))>.18)return;
  r[key]-=n;r[key+'Goal']-=n;const spin=key==='spin',e=entry(r,spin?TURN:n>0?BACK:FRONT);e.was=e.n=Math.max(e.n,e.was+Math.abs(n)*(spin?2:1));
}
// One axis. push: -1 to 1. left: seconds until the landing.
function swing(r,key,push,top,dt,left) {
  const V=key+'V',G=key+'Goal',D=key+'Dir',M=key+'More',Q=key+'Top',O=key+'On',dir=Math.abs(push)>.35?Math.sign(push):0;let want;
  // Until a new turn begins the rest of the last one runs out, as on the ground. It is no part of the new one.
  if(!r[O]){r[key]=upright(r[key],dt);if(dir)r[M]=dir;if(Math.abs(r[key])>.12||!r[M]||!r.easy&&!dir)return;r[O]=1;r[Q]=top;}
  const a=r[key];
  if(dir&&dir!==r[D])r[M]=dir;r[D]=dir;
  if(r.easy){
    // Every press is one whole turn. Held, or pressed again on the way, another one follows if there is time to finish it.
    const gap=r[G]-a,next=dir||r[M];
    if(next&&Math.abs(gap)<.18&&(Math.abs(gap)<.02||Math.sign(gap)===next||Math.abs(r[V])<.1)){
      const v=r[V]*next,time=left-.12-(v<.3?.12:0),hurry=left-SPARE-(v<-.2?.05:0),way=1+gap*next;anew(r,key,next);
      if(time*top>way){r[G]+=next;r[Q]=top;}
      else if(!r[G]&&hurry*RUSH>way){r[G]+=next;r[Q]=Math.max(top,way/hurry);}
      else if(key==='spin'&&(time*top>way-.5||!r[G]&&r.lip>=0&&hurry*RUSH>way-.5)){r[G]+=next*.5;r[Q]=Math.max(top,(way-.5)/hurry);}
      else if(r[M])r.late=1;
      r[M]=0;
    }
    want=clamp((r[G]-r[key])*15,-r[Q],r[Q]);
  }else{
    // By hand: let go near upright, and the bike slowly comes level by itself. Spins may also stop halfway.
    // Let go within the first third of a turn it swings all the way back: that was steering or pedalling, no trick.
    const slip=Math.abs(a)<.3,off=slip?a:key==='spin'?near(a*2)/2:near(a);
    want=dir?push*top:slip||Math.abs(off)<.17?clamp(-off*LEVEL,-.3,.3):0;
  }
  r[V]+=(want-r[V])*Math.min(1,dt/(want&&(r.easy||dir)?r.easy&&r[Q]>top?BRISK:WIND:CATCH));r[key]+=r[V]*dt;
}
const need=(r,t)=>t.time/(r.easy?HASTE:1)+.07;
/** The one-button trick: what was done least so far, and fits. */
export function pick(r,left) {
  let best=-1,low=1e9;
  STYLES.forEach((k,i)=>{
    const n=(r.used[k]||0)*20+(r.list.some(e=>e.id===k)?200:0)+(r.style===k?200:0)+i;
    if(n<low&&need(r,TRICKS[k])<left){low=n;best=k;}
  });
  return best;
}
function entry(r,k) {
  let e=r.list.find(e=>e.id===k);if(!e){e={id:k,n:0,was:0,hold:0};r.list.push(e);r.count++;}
  return e;
}
// ask: a style move asked for in this step, ANY for the one-button trick, -1 for none.
function pose(r,ask,held,dt,left) {
  // Two presses may wait: tap, tap, tap is three tricks. By hand only the one button lines up like that, for it never starts what no longer fits.
  if(ask!==-1)r[r.queue!==-1&&(r.easy||ask===ANY&&r.queue===ANY)?'wait':'queue']=ask;
  const t=TRICKS[r.style],time=t?t.time/r.haste:0;
  if(t?.kind==='hold'){
    const out=time*.46,back=time*.54;
    // The small swing goes out and back in one movement.
    if(!r.rounds){r.heldT+=dt;const k=r.heldT/time;r.reach=k<1?Math.min(.6,2*time)*Math.sin(Math.PI*k):0;if(k>=1)r.style=-1;}
    else if(!r.back){
      r.reach=Math.min(1,r.reach+dt/out);
      if(r.reach===1){const e=entry(r,r.style);e.n=e.was+1;e.hold=Math.max(e.hold,r.heldT);r.heldT+=dt;if(!held||r.queue!==-1||r.easy&&left<back+.05)r.back=1;}
    }else if((r.reach=Math.max(0,r.reach-dt/back))===0)r.style=-1;
  }else if(t){
    const top=1/time*1.16,gap=r.rounds-r.whirl;
    if(held&&gap<.2&&r.queue===-1&&(!r.easy||left>(1+gap)*time+.08)&&r.rounds<4)r.rounds++;
    r.whirlV+=(Math.min(top,(r.rounds-r.whirl)*15)-r.whirlV)*Math.min(1,dt/.05);r.whirl+=r.whirlV*dt;
    const n=Math.floor(r.whirl+.1);if(n){const e=entry(r,r.style);e.n=Math.max(e.n,e.was+n);}
    if(r.rounds-r.whirl<.012){r.style=-1;r.whirl=0;r.whirlV=0;}
  }
  if(r.style===-1&&r.queue!==-1){
    const k=r.queue===ANY?pick(r,left):r.queue;r.queue=r.wait;r.wait=-1;
    // With automatic landing nothing starts that could not end in time.
    if(k>=0&&(!r.easy||need(r,TRICKS[k])<left)){
      // The same move again in one jump: its rounds add up.
      const again=r.list.find(e=>e.id===k);if(again)again.was=again.n;
      r.style=k;r.reach=0;r.back=0;r.whirl=0;r.whirlV=0;r.rounds=1;r.heldT=0;r.haste=r.easy?clamp(TRICKS[k].time/Math.max(.05,left-.09),1,HASTE):1;
    }
    // Too late for any of them: the bike swings out a little and comes back. No trick, but no press goes unanswered.
    else if(r.easy&&left>.14&&r.queue===-1){r.style=SWAY;r.reach=0;r.back=0;r.rounds=0;r.heldT=0;r.haste=TRICKS[SWAY].time/Math.min(.36,left-.06);}
  }
}
const SWAY=trick('Whip'),SWING=-3;
/** One step in the air. flip and spin: -1 to 1, back and right are positive. */
export function perform(r,flip,spin,ask,held,dt,left) {
  if(!r.easy)for(const [key,p] of [['flip',flip],['spin',spin]])if(Math.abs(p)>.35)anew(r,key,Math.sign(p));
  const k=r.easy?1:FREE;swing(r,'flip',flip,FLIP*k,dt,left);swing(r,'spin',spin,SPIN*k,dt,left);
  // What was left over from the last landing is no trick of this jump.
  const f=r.flipOn?Math.floor(Math.abs(r.flip)+.13):0,s=r.spinOn?Math.floor(Math.abs(r.spin)*2+.24):0;
  if(f){const e=entry(r,r.flip>0?BACK:FRONT);e.n=Math.max(e.n,e.was+f);}
  if(s){const e=entry(r,TURN);e.n=Math.max(e.n,e.was+s);}
  const both=Math.min(1,Math.abs(r.flipV)/.6)*Math.min(1,Math.abs(r.spinV)/.6);if(both>.5)r.mixT+=dt;
  // Off its axis the bike leans into the turn, and stands up again before the landing.
  r.tilt+=(both*(r.flipV>0?.62:1.05)*-Math.sign(r.spinV)*clamp((left-.12)/.35)-r.tilt)*Math.min(1,dt*7);
  // With automatic landing no press goes unanswered. Off a ramp one that comes too late for a turn is the next style
  // move while there is no trick yet. Later, and in a small hop, it just swings the bike out a little.
  // A move that runs or waits is not disturbed by it.
  if(r.late){if(ask===-1&&r.queue===-1&&r.style===-1)ask=r.lip<0||r.list.length||Math.round(r.flip)?SWING:ANY;r.late=0;}
  pose(r,ask,held,dt,left);
}
// A flip and a spin belong together once they have turned at the same time for this long.
const mixed=r=>r.mixT>.28;
const sum=list=>list.reduce((n,p)=>n+p.points,0);
/** Points so far, before the landing, and the named combos in them. r.big: how much this jump counts. */
export function tally(r) {
  const extra=named(r);return {points:sum(parts(r))+sum(extra),named:extra.map(c=>c.name)};
}
/** How the wheels meet the ground. off: too close to the edge of the lane. */
export function grade(r,off=false) {
  const f=r.flipOn?Math.abs(near(r.flip)):0,s=r.spinOn?Math.abs(near(r.spin*2))/2:0,odd=Math.round(r.spin*2)%2!==0,t=TRICKS[r.style];
  const loose=t?t.kind==='hold'?r.reach:Math.abs(near(r.whirl))*2.6:0;
  if(r.easy)return 'Landed';
  if(f>.21||s>.2||loose>.42)return 'Crash';
  if(f>.10||s>.095||loose>.1||off&&r.list.length)return 'Sketchy';
  // Without a turn there is nothing to land by hand.
  if(!r.list.some(e=>TRICKS[e.id].kind==='flip'||TRICKS[e.id].kind==='spin'))return 'Landed';
  return f<.05&&s<.055&&loose<.02&&!odd?'Perfect':'Clean';
}
/** Settles a jump: points, chain and memory. Returns the note that is kept of it. */
export function settle(r,how,about={}) {
  // Unfinished turns count for what they come to on the wheels, the first one as well.
  if(how!=='Crash'){if(r.flipOn&&Math.round(r.flip))entry(r,r.flip>0?BACK:FRONT);if(r.spinOn&&Math.round(r.spin*2))entry(r,TURN);}
  for(const e of r.list){const k=TRICKS[e.id].kind;if(k==='flip'&&e.id===(r.flip>0?BACK:FRONT))e.n=Math.max(e.n,e.was+Math.round(Math.abs(r.flip)));if(k==='spin')e.n=Math.max(e.n,e.was+Math.round(Math.abs(r.spin)*2));}
  const {points,named}=tally(r),crash=how==='Crash',n=r.list.length,names=parts(r).map(p=>p.name);
  const note={...about,grade:how,points:tens(points*GRADES[how]),lost:crash?points:0,names,named:crash?[]:named,tricks:n,chain:r.chain,list:r.list.map(e=>e.id)};
  // A crash ends the chain, and so does a landing without a trick. A hop keeps it alive, but only a jump makes it longer.
  if(crash)r.count-=n;
  if(crash||!n){r.chain=0;r.chainT=0;}
  else{
    r.score+=note.points;r.paid.push(...named);if(!about.hop)r.chain+=n;r.chainT=r.chain?CHAIN:0;
    for(const e of r.list)r.used[e.id]=(r.used[e.id]||0)+1;
    for(const k of names){
      r.done[k]=(r.done[k]||0)+1;
      // The smaller turns on the way to it wear out with it. Otherwise a 180 stays new, and pays more than the 360 it grows into.
      const [,kind,turn]=/^(.*?)(\d+)$/.exec(k)||[];for(let d=turn-180;d>0;d-=180)for(const q of [kind+d,d])r.done[q]=Math.max(r.done[q]||0,r.done[k]);
    }
    if(!r.best||note.points>r.best.points)r.best=note;
  }
  r.list=[];r.airs.push(note);
  return note;
}
