// Course coordinates are metres downhill, seconds, and metres right of lane centre.
// Times in the judges' report are integer milliseconds.
export const FINISH = 420;
export const LANE = 3.65;
export const JUMPS = [118, 304];
export const FLIGHT = 34;
export const SPEED_LINES = [[32, 1.25], [76, -1.25], [177, 1.25], [215, -1.2], [260, 1.3], [357, -1.25], [394, 1.2]];
export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const mix = (a,b,t) => a + (b-a)*t;
export function smooth(t) { t = clamp(t); return t*t*(3-2*t); }
export const RIDERS = ['Preston','Yuki'];
// One shared game scale for both riders, informed by appendices B and C.
// [name, base points, ideal release as a fraction of airtime, tolerance]
export const TRICKS = [
  ['Backflip', 100, .68, .14], ['Frontflip', 135, .81, .075],
  ['Tailwhip', 125, .75, .10], ['Whip', 30, .46, .23],
  ['No-hander', 75, .56, .19], ['Nothing', 90, .6, .17],
  ['Superman', 95, .64, .17], ['Saran wrap', 110, .70, .13],
  ['Flat spin 360', 120, .74, .105], ['Cork spin', 140, .83, .065],
  ['Tsunami', 130, .79, .09], ['Barspin', 85, .60, .17], ['360', 115, .71, .12]
].map(([name,points,target,window])=>({name,points,target,window}));

// Smooth S bends with straight approaches over each jump.
const bends = [[1,52,12],[52,108,-25],[159,208,19],[208,243,-10],[243,293,21],[340,382,-23],[382,419,9]];
export function center(s) {
  let x=0;
  for (const [a,b,shift] of bends) x+=shift*smooth((s-a)/(b-a));
  return x;
}
export const heading = s => Math.atan2(center(s+1)-center(s-1),2);
export const bend = s => clamp((heading(s+6)-heading(s-6))*1.75,-1,1);
export const base = s => -.135*s + .58*Math.cos(s*.094) + .22*Math.cos(s*.18);
export function feature(s) {
  for(const lip of JUMPS) {
    const d=s-lip;
    if(d>=-13 && d<0) return 4.4*(1+d/13)**2;
    if(d>=0 && d<FLIGHT) return 4.4+Math.min(d,FLIGHT-d)*.68*(1-Math.min(d,FLIGHT-d)/FLIGHT);
    if(d>=FLIGHT && d<FLIGHT+13) return 4.4*(1-(d-FLIGHT)/13)**2;
  }
  return 0;
}
export function bank(s,x) {
  const edge=clamp((Math.abs(x)-1.45)/1.55);
  return edge**2*(.21+Math.max(0,-Math.sign(x)*bend(s))*1.26);
}
export const height = (s,x=0) => base(s)+feature(s)+bank(s,x);
export const pitch = (s,x=0) => Math.atan2(height(s+.55,x)-height(s-.55,x),1.1);
export const laneName = lane => lane < 0 ? 'Left' : 'Right';

export function judge(id, start, release, repeated, offset) {
  const {name,points,target,window}=TRICKS[id];
  const error = (release-start-target)/window;
  const rough = Math.abs(offset)>2.15;
  const failed = start < 0 || Math.abs(error)>1.55+1e-9 || release>.964;
  const grade = start<0?'Straight air':failed?(error<0?'Too early':'Too late'):
    rough?'Off line':Math.abs(error)<.35?'Perfect':Math.abs(error)<=1+1e-9?'Clean':'Scrappy';
  const execution = Math.round(clamp(10-12*Math.abs(error)-(rough?9:0),-10,10));
  const score = failed?0:clamp(points+execution-(repeated?50:0),0,150);
  return {id:start<0?-1:id, name:start<0?'Straight air':name, repeated, grade, execution, score, bonus:score*10, failed};
}
export function scoreRun(riders) {
  const best = Math.min(...riders.map(r=>r.raw));
  return riders.map(({raw,jumps,lane,name})=>{
    const capped=Math.min(best+2250,raw);
    const bonus=jumps.reduce((sum,j)=>sum+j.bonus,0);
    return {name,lane,jumps,raw,capped,bonus,adjusted:capped-bonus};
  });
}
export function standings(runs) {
  const totals=[0,1].map(i=>runs.reduce((sum,r)=>sum+r[i].adjusted,0));
  const tied=totals[0]===totals[1];
  const diff=tied?runs.at(-1)[0].adjusted-runs.at(-1)[1].adjusted:totals[0]-totals[1];
  return {totals,tiebreak:tied && !!diff,winner:diff===0?-1:diff<0?0:1};
}
export function rider(name,lane,selected=0) {
  return {name,lane,selected,s:0,x:0,vx:0,speed:0,lean:0,raw:null,jumps:[],air:0,started:-1,released:-1,
    trick:0,steer:0,gas:0,brake:0,boost:0,hit:0,feedback:0,impact:0,wheel:0,crank:0};
}
export function newRun(first='Preston',run=1) {
  const lane=run===1?-1:1;
  return [rider(first,lane),rider(RIDERS.find(n=>n!==first),-lane)];
}
export function cycle(r,dir) {
  if(!r.air && r.raw===null) r.selected=(r.selected+dir+TRICKS.length)%TRICKS.length;
}
export const EMPTY = {gas:0,brake:0,steer:0,trick:false};
export function cpu(r,level,run) {
  const n = ['Easy','Medium','Hard'].indexOf(level);
  const index = r.jumps.length;
  const combos = [[3,4,11,3],[0,6,12,5],[1,9,10,1]];
  const id = combos[n][(run-1)*2 + Math.min(index,1)];
  if (!r.air) r.selected=id;
  const next=SPEED_LINES.find(([s])=>s>=r.s);
  const target=next && next[0]-r.s < 20+n*5 ? next[1] : 0;
  const drift=.45*Math.sin(.14*r.s+run);
  const steer=clamp((target-r.x)*.92-r.vx*.12 + [drift,.3*drift,0][n] + bend(r.s)*[0,.12,.26][n],-1,1);
  const release=TRICKS[id].target + [index?-.22:.18,index?.09:-.06,index?.02:-.015][n];
  return {gas:[.48,.82,.985][n],brake:0,steer,trick:!!(index<2 && r.s>JUMPS[index]-4 && r.air<release)};
}
// One fixed step for humans and AI alike. Missing a line costs momentum,
// and the slower inside/outside line reverses on the second run.
export function advance(r,input,dt,clock) {
  if(r.raw!==null) {
    r.speed*=Math.exp(-dt*1.5);
    r.s+=r.speed*dt; r.wheel+=r.speed*dt/.37;
    r.lean*=Math.exp(-dt*6);
    return;
  }
  const prev=r.s, turn=bend(prev);
  r.steer=input.steer; r.brake=input.brake; r.gas=input.gas;
  r.boost=Math.max(0,r.boost-dt); r.feedback=Math.max(0,r.feedback-dt);
  r.impact=Math.max(0,r.impact-dt*2.6);
  if(!r.air) {
    const limit=clamp((Math.abs(r.x)-1.72)/.68);
    const target=12.7 + 5.25*input.gas - 7*input.brake + (r.boost>0?3.2:0)
      -limit*4.4 - Math.abs(input.steer)*.48 + turn*r.lane*.52;
    r.speed+=clamp(target-r.speed,-10,9)*dt*(input.brake?2.1:1.22);
    r.vx+=(input.steer*4.6 - turn*r.speed*.067 - r.x*.48-r.vx)*Math.min(1,dt*8);
    r.crank+=input.gas*r.speed*dt*.56;
  } else r.vx*=Math.exp(-dt*6);
  r.x=clamp(r.x+r.vx*dt,-2.47,2.47);
  r.lean+=((turn*.45+input.steer*.29)*(r.air?0:1)-r.lean)*Math.min(1,dt*7);
  r.s+=r.speed*dt; r.wheel+=r.speed*dt/.37;
  for(const [s,side] of SPEED_LINES) if(prev<s && r.s>=s && Math.abs(r.x-side)<.84) {
    r.boost=1.4; r.hit++; r.speed+=1.65;
  }
  const lip=JUMPS[r.jumps.length];
  if(r.s>=lip) {
    r.air=clamp((r.s-lip)/FLIGHT);
    if(input.trick && r.started<0 && r.air<.65) r.started=r.air;
    if(r.started>=0 && r.released<0 && !input.trick) r.released=r.air;
    if(r.started>=0) {
      const elapsed=(r.released<0?r.air:r.released)-r.started;
      const t=TRICKS[r.selected];
      const duration=t.target-t.window;
      r.trick=clamp(elapsed/duration);
      if(r.released>=0) r.trick=mix(r.trick,1,smooth((r.air-r.released)/.13));
    }
    if(r.air>=1) {
      const repeated=r.started>=0 && r.jumps[0]?.id===r.selected;
      const j=judge(r.selected,r.started,r.released<0?1:r.released,repeated,r.x);
      r.jumps.push(j);
      if(j.failed && j.id!==-1) r.speed*=.65;
      if(j.grade==='Perfect') r.speed+=.75;
      r.feedback=2.1; r.impact=1; r.air=0; r.started=-1; r.released=-1; r.trick=0;
    }
  }
  if(r.s>=FINISH) r.raw=Math.round((clock+dt-(r.s-FINISH)/r.speed)*1000);
}
