// Course coordinates are metres downhill, seconds, and metres right of lane centre.
import {ANY,TRICKS,STYLES,FLIP,SPIN,FREE,calm,fresh,perform,grade,settle,near,upright} from './tricks.mjs';
export {TRICKS};
export const FINISH = 1050;
export const LANE = 3.65;
// Two big jumps, four small ones with a wooden landing, and dirt kickers where
// the bends run straight for a moment.
export const JUMPS = [238, 805];
export const FLIGHT = 34;
export const SKILLS = [92, 410, 604, 951];
export const HITS = [...JUMPS,...SKILLS].sort((a,b)=>a-b).map(s=>{
  const judged=JUMPS.includes(s);
  return {s,judged,flight:judged?FLIGHT:22,ramp:judged?13:9,height:judged?4.4:2.45,big:judged?1.25:1.1};
});
// None right behind a section gate (70, 167, 373, 546, 879): riders would fly into its beam.
export const KICKS = [140,186,460,560,658,710,911,1000].map(s=>({s,judged:false,kick:true,flight:15,ramp:6.5,height:1.5,big:1}));
export const LIPS = [...HITS,...KICKS].sort((a,b)=>a.s-b.s);
// The last jumps decide: from this one on every trick and every named combo is new once more.
export const FINALE = LIPS.length-3;
export const SPEED_LINES = [
  [31,1.25],[64,-1.25],[127,-1.25],[172,1.4],[214,-1.15],
  [298,1.4],[337,-1.35],[393,1.1],[448,1.25],[505,-1.2],[544,1.3],[587,-1.2],
  [643,-1.25],[694,1.15],[748,1.38],[777,-1.4],[859,-1.1],[896,1.3],[988,-1.25],[1030,1.35]
];
export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const mix = (a,b,t) => a + (b-a)*t;
export function smooth(t) { t = clamp(t); return t*t*(3-2*t); }
export const RIDERS = ['Preston','Yuki'];

// Smooth S bends with straight approaches over each jump.
const bends = [
  [1,42,12],[42,80,-17],[126,168,16],[168,219,-27],
  [290,352,31],[352,397,-19],[446,490,-17],[490,545,24],[545,591,-19],
  [641,691,23],[691,744,-27],[744,786,12],[857,900,18],[900,936,-14],
  [987,1029,11]
];
export function center(s) {
  let x=0;
  for (const [a,b,shift] of bends) x+=shift*smooth((s-a)/(b-a));
  return x;
}
export const heading = s => Math.atan2(center(s+1)-center(s-1),2);
export const bend = s => clamp((heading(s+6)-heading(s-6))*1.75,-1,1);
export const base = s => -.135*s + .58*Math.cos(s*.094) + .22*Math.cos(s*.18);
// The dirt deck is lower than the airborne trajectory. The parabola is
// tangent to the takeoff and landing at both ends of every jump.
function profile(list,s,air) {
  for(const h of list) {
    const d=s-h.s;
    if(d < -h.ramp)break;
    if(d<0)return h.height*(1+d/h.ramp)**2;
    if(d<h.flight) {
      if(air)return h.height*(1+2/h.ramp*d*(1-d/h.flight));
      // A kicker is one long table, so nobody can fall short of its landing.
      if(h.kick)return h.height*(1-.13*Math.sin(Math.PI*d/h.flight));
      return h.height*Math.max(0,1-d/(h.judged?5:4),1-(h.flight-d)/(h.judged?8:5));
    }
    if(d<h.flight+h.ramp)return h.height*(1-(d-h.flight)/h.ramp)**2;
  }
  return 0;
}
/** The path through the air on every jump at an ordinary pace. */
export const feature = s=>profile(LIPS,s,true);
/** Heights over base(s): the wooden jumps, and the kickers: level as far as wheels go (2.47 m), then down a steep side. */
export const surface = s=>profile(HITS,s,false);
export const kick = (s,x=0)=>{const k=profile(KICKS,s,false);return k&&k*clamp((3-Math.abs(x))/.375);};
const dirt = s=>surface(s)+kick(s);
export function bank(s,x) {
  const edge=clamp((Math.abs(x)-1.45)/1.55);
  return edge**2*(.21+Math.max(0,-Math.sign(x)*bend(s))*1.26);
}
export const height = (s,x=0) => base(s)+feature(s)+bank(s,x);
export const pitch = (s,x=0) => Math.atan2(height(s+.55,x)-height(s-.55,x),1.1);

// Slope of the trail from d metres behind to d metres ahead. Up to a lip the ramp counts, not
// the drop behind it, and from the edge of a landing on not the gap before it.
function slope(s,next,d) {
  const lip=LIPS[next],last=LIPS[next-1],edge=last?last.s+last.flight:0;
  const a=edge<=s?Math.max(s-d,edge):s-d,b=lip?.s>=s?Math.min(s+d,lip.s-1e-9):s+d;
  return (dirt(b)-dirt(a))/(b-a);
}
// A flight is a parabola over the course: h metres above base() at the start,
// slope m, bend k. m0 and m1 are the slopes the wheels leave and meet.
const GRAVITY=12.6;
function launch(r,lip,charge) {
  // A ramp throws even a slow rider as far as its landing. Speed and push make a jump count for more.
  // Slow riders are in the air for longer: speed weighs so much that nobody gains by braking before a ramp.
  const big=r.aid*(lip?lip.big:.4)*(1+.1*charge)*clamp((r.speed/17.5)**2,.5,1.2);if(lip)r.speed=Math.max(r.speed,12);
  if(lip===LIPS[FINALE])Object.assign(r,{used:{},done:{},paid:[]});
  const from=lip?lip.s:r.s,h=dirt(from),v=Math.max(6,r.speed),m0=lip?2*lip.height/lip.ramp:slope(from,r.next,.3);let m,k,to;
  if(lip){
    // More speed and more push carry further down the landing.
    const q=clamp(.62*charge+(v-15.5)*.045,0,.82),L=lip.flight+q*lip.ramp;
    m=m0*(1+.22*charge);k=(h+m*L-lip.height*(1-q)**2)/(L*L);to=from+L;
  } else {
    m=m0+(2.3+3.6*charge)/v;k=GRAVITY/(2*v*v);
    let d=1;while(h+m*d-k*d*d>dirt(from+d))d+=.25;
    while(h+m*d-k*d*d<dirt(from+d))d-=.02;
    to=from+d;
  }
  Object.assign(r,calm(),{flip:r.flip,spin:r.spin,from,to,h,m,k,m0,m1:lip?-m0*(1-(to-from-lip.flight)/lip.ramp):slope(to,r.next,.3),
    air:1e-6,big,lip:lip?LIPS.indexOf(lip):-1,pop:0,load:0,cadence:0,
    // Seconds until a button that is still down asks for a trick. Pressed only just before the lip it was meant for one.
    held:r.down?lip&&r.load&&r.load<.4?.035:.2:0,flown:0});
}
const path = (r,s)=>{const d=s-r.from;return r.h+r.m*d-r.k*d*d;};
/** Height of a rider's wheels in the world. */
export const stand = r=>base(r.s)+bank(r.s,r.x)+(r.air?path(r,r.s):surface(r.s)+kick(r.s,r.x));
/** Which way the bike points, up or down, before any trick: along its path, and with both wheels to the ground at either end. */
export function level(r) {
  const fall=(base(r.s+.55)-base(r.s-.55)+bank(r.s+.55,r.x)-bank(r.s-.55,r.x))/1.1;
  if(!r.air)return Math.atan(fall+slope(r.s,r.next,.55));
  const d=r.s-r.from,m=r.m-2*r.k*d;
  return Math.atan(fall+mix(mix(r.m0,m,smooth(r.air/.16)),r.m1,smooth((r.air-.58)/.4)));
}

// Most points win. The first across the line earns a share of the points on top, more for every second of the lead.
export const LEAD={first:.05,second:.02,most:.10};
export function scoreRun(riders) {
  return riders.map((r,i)=>{
    const lead=riders[1-i].raw-r.raw;
    const speed=lead>0?Math.round(r.score*Math.min(LEAD.most,LEAD.first+lead*LEAD.second/1000)/10)*10:0;
    return {name:r.name,lane:r.lane,aid:r.aid,raw:r.raw,tricks:r.score,speed,total:r.score+speed,best:r.best,count:r.count,
      named:[...new Set(r.airs.flatMap(j=>j.named))],perfect:r.airs.filter(j=>j.grade==='Perfect').length,crashes:r.airs.filter(j=>j.grade==='Crash').length,chain:r.longest};
  });
}
/** goal: 'Points', or 'Time' for a plain race. */
export function standings(runs,goal='Points') {
  const sum=key=>[0,1].map(i=>runs.reduce((n,r)=>n+r[i][key],0));
  const totals=sum('total'),times=sum('raw'),points=totals[0]-totals[1],time=times[1]-times[0];
  const [first,second]=goal==='Time'?[time,points]:[points,time],diff=first||second;
  return {totals,times,tiebreak:!first&&!!diff,winner:diff===0?-1:diff>0?0:1};
}
// aid: what all points of this rider are multiplied by, so that big and small can ride against each other.
// luck: which of all possible races the CPU rides.
export function rider(name,lane,easy=true,aid=1) {
  return {name,lane,easy,aid,luck:Math.random(),mind:null,s:0,x:0,vx:0,speed:0,lean:0,raw:null,
    air:0,from:0,to:0,h:0,m:0,k:0,m0:0,m1:0,big:1,lip:-1,flown:0,
    next:0,load:0,pop:0,down:false,held:0,ready:true,wobble:0,longest:0,
    steer:0,gas:0,brake:0,boost:0,hit:0,feedback:0,impact:0,wheel:0,crank:0,cadence:0,...calm(),...fresh()};
}
export function newRun(first='Preston',run=1,easy=[true,true],aid=[1,1]) {
  const lane=run===1?-1:1;
  return [rider(first,lane,easy[0],aid[0]),rider(RIDERS.find(n=>n!==first),-lane,easy[1],aid[1])];
}
// jump: the trick button. On the ground it bends the knees, and letting go
// jumps. In the air every press is the next trick. move: a certain style move
// asked for in this step, or -1. hold: its button is still down.
export const EMPTY = {gas:0,brake:0,steer:0,jump:false,flip:0,spin:0,move:-1,hold:false};

function fly(r,input,dt) {
  const left=Math.max(0,(r.to-r.s)/Math.max(1,r.speed));let ask=input.move??-1;
  r.flown+=dt;
  // Held since the ramp, the button asks for a trick of its own accord. In the same step as a style button it waits for its turn.
  const press=input.jump&&(!r.down||r.held&&r.flown>r.held),both=press&&ask!==-1;
  if(press){if(!both)ask=ANY;r.held=0;}
  if(!input.jump)r.held=0;
  perform(r,input.flip||0,input.spin||0,ask,!!(input.jump&&!r.held||input.hold),dt,left);
  if(both&&r.queue===-1)r.queue=ANY;
}
function land(r) {
  const lip=LIPS[r.lip],how=grade(r,Math.abs(r.x)>2.2);
  const note=settle(r,how,{lip:r.lip,s:r.to,judged:!!lip?.judged,hop:!lip,air:r.flown});
  r.longest=Math.max(r.longest,r.chain);
  // What is left of a turn runs out on the ground: a small rest goes back, half a spin goes on around.
  const flip=near(r.flip),rest=near(r.spin),spin=Math.abs(rest)>.3&&rest*r.spin>0?rest-Math.sign(r.spin):rest;
  Object.assign(r,calm(),{flip,spin,air:0,flown:0,ready:!r.down,impact:lip?1:.55,feedback:2.1});
  if(how==='Crash'){r.speed*=.5;r.wobble=1.25;r.boost=0;}
  else if(note.points){
    // A landed trick pushes on a little. A named combo or a perfect landing off a ramp is worth a real boost.
    r.speed+=.3;
    if(note.named.length||how==='Perfect'&&lip){r.boost=Math.max(r.boost,1.5);r.speed+=1.1;r.hit++;}
    if(how==='Sketchy')r.wobble=.5;
  }
}
/** One fixed step for people and CPU alike. */
export function advance(r,input,dt,clock) {
  const over=r.raw!==null,prev=r.s,turn=bend(prev);
  r.steer=over?0:input.steer;r.brake=over?0:input.brake;r.gas=over?0:input.gas;
  r.boost=Math.max(0,r.boost-dt);r.feedback=Math.max(0,r.feedback-dt);
  r.impact=Math.max(0,r.impact-dt*2.6);r.wobble=Math.max(0,r.wobble-dt);
  if(!input.jump)r.ready=true;
  if(!r.air) {
    // The bike comes upright again after an unfinished turn.
    r.flip*=Math.exp(-dt*13);r.spin=upright(r.spin,dt);
    if(over)r.speed*=Math.exp(-dt*1.5);
    else {
      const limit=clamp((Math.abs(r.x)-1.72)/.68),shaky=r.wobble>.5?.5:1;
      const target=Math.max(5,12.7 + 5.25*input.gas*shaky - 7*input.brake + (r.boost>0?3.2:0)
        -limit*4.4 - Math.abs(input.steer)*.48 + turn*r.lane*.52);
      r.speed+=clamp(target-r.speed,-10,9)*dt*(input.brake?2.1:1.22);
      r.vx+=(input.steer*4.6 - turn*r.speed*.067 - r.x*.48-r.vx)*Math.min(1,dt*8);
      if(r.chainT){r.chainT=Math.max(0,r.chainT-dt);if(!r.chainT)r.chain=0;}
    }
    // Smooth the drivetrain into a freewheel without reversing its direction.
    const cadence=r.gas*(1-r.brake)*Math.min(10.5,r.speed*.56);
    r.cadence+=(cadence-r.cadence)*Math.min(1,dt*16);
    if(r.cadence<.01)r.cadence=0;
    r.crank+=r.cadence*dt;
    // Knees bend while the button is down. Let go on a ramp, the push waits for the lip.
    // Nobody jumps while a crash still shakes the bike, or while it stands across the trail.
    if(input.jump&&r.ready&&!over&&r.wobble<=.5)r.load=Math.min(1,r.load+dt/.38);
    else if(r.load&&Math.abs(r.spin)<.12){
      const lip=LIPS[r.next],d=lip?lip.s-prev:99;
      if(d<lip?.ramp)r.pop=Math.max(r.pop,r.load*(1-.5*d/lip.ramp));
      // A tap right after a landing was still meant for the air. The knees give a little, and the combo lives on.
      else if(!over&&r.speed>6&&!(r.feedback>1.6&&r.load<.45))launch(r,null,r.load);
      r.load=0;
    }
  } else {r.vx*=Math.exp(-dt*6);fly(r,input,dt);}
  r.down=!!input.jump;
  r.x=clamp(r.x+r.vx*dt,-2.47,2.47);
  r.lean+=((turn*.45+r.steer*.29)*(r.air||over?0:1)-r.lean)*Math.min(1,dt*7);
  r.s+=r.speed*dt;r.wheel+=r.speed*dt/.37;
  if(r.air){r.air=clamp((r.s-r.from)/(r.to-r.from),1e-6);if(r.s>=r.to)land(r);}
  else if(!over)for(const [s,side] of SPEED_LINES) if(prev<s && r.s>=s && Math.abs(r.x-side)<.84) {
    r.boost=Math.max(r.boost,1); r.hit++; r.speed+=1.65;
  }
  const lip=LIPS[r.next];
  if(lip && r.s>=lip.s && !r.air){r.next++;launch(r,lip,Math.max(r.pop,r.load));r.air=clamp((r.s-r.from)/(r.to-r.from),1e-6);}
  if(!over && r.s>=FINISH) r.raw=Math.round((clock+dt-(r.s-FINISH)/r.speed)*1000);
}

// The picture falls between two steps. Everything that moves is drawn in between; what jumps, jumps.
const SMOOTH={s:9,x:1,vx:9,speed:9,lean:1,air:.5,flip:.3,spin:.3,tilt:1,reach:.5,whirl:.5,load:.5,wobble:.5,boost:.5,feedback:.5,impact:.5,wheel:9,crank:9,cadence:9,steer:3,flown:.5,flipV:9,spinV:9,chainT:1};
/** Writes the rider k of the way from step a to step b into out. */
export function between(out,a,b,k) {
  // In the step of a landing the rider flies until the wheels are down. What the landing sets to zero is still as it was.
  const up=a.air&&!b.air&&a.s+(b.s-a.s)*k<b.to;Object.assign(out,up?a:b);
  for(const key in SMOOTH){const d=b[key]-a[key];if(d&&Math.abs(d)<SMOOTH[key]&&(!up||b[key]))out[key]=a[key]+d*k;}
  return out;
}

// ---- the CPU rival: the same buttons as everybody, pressed a little late, with a plan for
// every jump and a mistake now and then. r.luck decides which race it rides this time.
// gas, line: share of the arrows it goes for, miss: metres beside them. push, hop: how often it bends its knees at a ramp,
// and saves a combo. idle: small jumps without a trick. turn: chance of a flip, of a spin, of both. moves: fewest and most
// style moves. hold: seconds a pose is stretched. wait: seconds until it starts. nerve: seconds kept in reserve before the
// landing, slip: turns it lets go too early or too late, greed: chance of one turn too many.
// most: turns at most of a flip or a spin alone, and of a cork or a flat spin.
const lipOf=r=>LIPS[r.lip];
const RIVALS={
  Easy:{gas:.68,line:.25,miss:.5,push:.15,hop:0,idle:.35,most:[1,0],turn:[.28,.22,0],moves:[1,1],hold:.1,wait:.4,nerve:.3,slip:0,greed:0},
  Medium:{gas:.84,line:.58,miss:.38,push:.57,hop:.44,idle:.09,most:[2,1],turn:[.38,.26,.11],moves:[1,1],hold:.21,wait:.28,nerve:.23,slip:.07,greed:.04},
  Hard:{gas:.92,line:.68,miss:.3,push:.74,hop:.78,idle:.03,most:[3,2],turn:[.35,.2,.34],moves:[1,2],hold:.3,wait:.2,nerve:.17,slip:.08,greed:.06},
  Pro:{gas:.96,line:.9,miss:.18,push:.95,hop:.9,idle:0,most:[4,3],turn:[.3,.2,.42],moves:[2,3],hold:.35,wait:.15,nerve:.12,slip:.05,greed:.05}
};
export function cpu(r,level) {
  const P=RIVALS[level],M=r.mind||={seed:1+Math.floor((r.luck||0)*2147483000),lip:-1,line:0,aim:0,push:0,save:0,landed:0,jump:null},input={...EMPTY,gas:P.gas};
  const roll=()=>(M.seed=M.seed*16807%2147483647)/2147483647,some=()=>(roll()+roll()+roll()-1.5)*2,lip=LIPS[r.next];
  if(!r.air){
    M.jump=null;
    const next=SPEED_LINES.find(([s])=>s>=r.s),far=lip?(lip.s-r.s)/Math.max(4,r.speed):99;
    if(next&&M.line!==next[0]){M.line=next[0];M.aim=roll()<P.line?next[1]+P.miss*some():.4*some();}
    if(M.lip!==r.next){M.lip=r.next;M.push=roll()<P.push?.44+.06*some():0;}
    if(M.landed!==r.airs.length){M.landed=r.airs.length;M.save=roll()<P.hop?1.1+1.2*roll():0;}
    const goal=next&&next[0]-r.s<28?M.aim:.3*Math.sin(.11*r.s+M.aim*9);
    input.steer=clamp((goal-r.x)*.92-r.vx*.12+bend(r.s)*.3*P.gas,-1,1);
    // Knees bend before the lip. In between a hop keeps the combo alive.
    if(far<M.push)input.jump=true;
    else if((r.chainT&&r.chainT<M.save&&far>1.5&&FINISH-r.s>30)||r.load&&far>.6)input.jump=r.load<.9;
    return input;
  }
  const left=(r.to-r.s)/r.speed;
  if(!M.jump){
    // In short air everybody is quicker. How much is dared differs from jump to jump, and is less after a crash.
    const falls=r.airs.filter(a=>a.grade==='Crash').length,air=(r.to-r.from)/r.speed,wait=P.wait*(.7+.6*roll())*Math.min(1,air/1.3),room=air-wait-.1-P.nerve*(.5+roll())-.1*falls,quick=r.easy?1:FREE,x=roll(),[a,b,c]=P.turn;
    let flips=Math.floor(room*FLIP*quick+.17),spins=Math.floor(room*SPIN*quick*2+.3),on=!lipOf(r)||lipOf(r).judged||roll()>=P.idle;if(falls<2&&roll()<P.greed)flips++;
    if(spins%2&&roll()<.75)spins--;
    if(!on||x>=a+c)flips=0;if(!on||x<a||x>=a+b+c)spins=0;
    const top=P.most[flips&&spins?1:0];flips=Math.min(flips,top);spins=Math.min(spins,top*2);
    M.jump={wait,next:wait*(.6+.8*roll()),left:on?P.moves[0]+Math.floor(roll()*(P.moves[1]-P.moves[0]+.99)):0,hold:0,
      flip:{goal:Math.max(0,flips)*(roll()<.6?1:-1),slip:falls<2?P.slip*some():0,done:0},spin:{goal:Math.max(0,spins)/2*(roll()<.5?1:-1),slip:falls<2?P.slip*some():0,done:0}};
  }
  const J=M.jump;
  if(r.flown>J.wait)for(const key of ['flip','spin']){
    const T=J[key],way=Math.sign(T.goal),goal=Math.abs(T.goal),a=r[key]*way,v=r[key+'V']*way;if(!goal)continue;
    if(r.easy){if(Math.abs(r[key+'Goal'])<goal)input[key]=way;continue;}
    // Lets go so that the bike comes to rest upright, and puts right what is crooked.
    if(!T.done){if(a<goal-.13*Math.max(v,.8)+T.slip)input[key]=way;else T.done=r.flown;}
    else if(r.flown>T.done+.35){const off=key==='spin'?near(a*2)/2:near(a);if(Math.abs(off)>.11&&v*off>-.3)input[key]=-way*Math.sign(off);}
  }
  if(J.left&&r.style===-1&&r.flown>J.next){
    // The move done least so far, and among equals any.
    const fit=STYLES.filter(k=>TRICKS[k].time/(r.easy?1.4:1)+.09+P.nerve*.3<left).sort((p,q)=>(r.used[p]||0)-(r.used[q]||0)),least=fit.filter(k=>(r.used[k]||0)===(r.used[fit[0]]||0)&&!r.list.some(e=>e.id===k));
    J.left--;J.next=r.flown+P.wait*(.5+roll());if(least.length){input.move=least[Math.floor(roll()*least.length)];J.hold=P.hold*2*roll();}
  }
  const t=TRICKS[r.style];input.hold=!!t&&(t.kind==='hold'?r.heldT<J.hold&&left>.55:J.hold>P.hold*1.4&&left>t.time*2.3);
  return input;
}
