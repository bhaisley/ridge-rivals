import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advance, base, between, cpu, EMPTY, FINALE, FINISH, FLIGHT, HITS, JUMPS, KICKS, LEAD, LIPS, kick, level, newRun,
  RIDERS, scoreRun, SPEED_LINES, stand, standings, surface, feature,
} from '../app/ridge-rivals/race.mjs';
import {
  ANY, CHAIN, COMBOS, GRADES, STEP, STYLES, TOP, TRICKS, factor, grade, named, parts, tally, trick, worth,
} from '../app/ridge-rivals/tricks.mjs';

const dt=1/120;
const pedal={...EMPTY,gas:1};
const near=(a,b,by,text)=>assert.ok(Math.abs(a-b)<=by,`${text||''} ${a} is not within ${by} of ${b}`);
// The same dice every time.
const dice=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const BIG=LIPS.findIndex(l=>l.judged),WOOD=LIPS.findIndex(l=>!l.judged&&!l.kick),KICK=LIPS.findIndex(l=>l.kick);

/** A rider on the ramp of a jump, at a usual pace. */
function ramp(lip,{easy=true,speed=17.5,push=false}={}) {
  const r=newRun('Preston',1,[easy,easy])[0],l=LIPS[lip];
  return Object.assign(r,{s:l.s-(push?.9*l.ramp:.05),speed,next:lip,down:!!push,load:push?1:0});
}
/** Rides to the next landing. act(r) gives what is pressed in the air, before it everything rests. Returns the note of the jump. */
function fly(r,act=()=>({}),push=false) {
  const n=r.airs.length;
  for(let i=0;i<8/dt&&r.airs.length===n;i++)advance(r,{...pedal,...(r.air?act(r):{jump:push})},dt,i*dt);
  assert.equal(r.airs.length,n+1,'lands');
  return r.airs.at(-1);
}
/** Rides along the ground for some time. */
function roll(r,seconds,input=pedal) { for(let i=0;i<seconds/dt;i++)advance(r,input,dt,0); }
/** One press: true from a moment in the air on, for so long. */
const press=(r,from,long)=>r.flown>=from&&r.flown<from+long;
const flat=(from,long)=>r=>({flip:press(r,from,long)?1:0});
/** By hand: turns so often and lets go so many turns before upright. */
const by=(turns,early=.2,key='flip',way=1)=>{let done=false;return r=>{done||=Math.abs(r[key])>=turns-early;return {[key]:done||r.flown<.05?0:way};};};
function ride(r,input) {
  let i=0;for(;i<150/dt&&(r.raw===null||r.air);i++)advance(r,input(r,i*dt),dt,i*dt);
  assert.ok(Number.isInteger(r.raw)&&r.raw>0,'finishes with a time in milliseconds');
  return r;
}
const sum=(list,f)=>list.reduce((n,x)=>n+f(x),0);

// ---- the course

test('all jumps line up with their takeoffs and landings',()=>{
  assert.equal(FINISH,1050);
  assert.deepEqual(HITS.filter(h=>h.judged).map(h=>h.s),JUMPS);
  assert.equal(HITS.length,6);assert.equal(KICKS.length,8);assert.equal(LIPS.length,14);
  const deck=s=>surface(s)+kick(s);let previous=0;
  for(const l of LIPS){
    assert.ok(l.s-l.ramp>previous,'metre '+l.s+' starts behind the landing before it');
    near(deck(l.s-l.ramp),0,1e-9);near(deck(l.s+l.flight+l.ramp),0,1e-9);
    for(const end of [l.s,l.s+l.flight]){
      near(feature(end),deck(end),1e-9);
      // Wheels leave and meet the ground along the slope.
      near((feature(end+.001)-feature(end))/.001,(feature(end)-feature(end-.001))/.001,.001);
    }
    for(let d=.25;d<l.flight;d+=.25)assert.ok(feature(l.s+d)>deck(l.s+d),'metre '+(l.s+d)+' is above the ground');
    previous=l.s+l.flight+l.ramp;
  }
  assert.ok(previous<FINISH);
  assert.equal(HITS.find(h=>h.judged).flight,FLIGHT);
});

test('arrows lie on the trail where wheels can touch them',()=>{
  for(const [s,x] of SPEED_LINES){
    assert.ok(Math.abs(x)<1.72,'inside the lane, before the soft edge');
    assert.ok(!LIPS.some(l=>s>=l.s&&s<=l.s+l.flight),'arrow at '+s+' lies under a jump');
  }
});

test('air: usual pace, full push, slow riders, taps and long hops',()=>{
  const time=(lip,o)=>fly(ramp(lip,o),undefined,o?.push);
  for(const [lip,plain,push] of [[BIG,2,2.45],[WOOD,1.3,1.6],[KICK,.88,1.09]]){
    near(time(lip).air,plain,.04,'plain');near(time(lip,{push:true}).air,push,.05,'pushed');
  }
  // Nobody falls short, however slow, and nobody hangs in the air for ages.
  for(const speed of [1,6,9,12,17.5,22,25])for(const push of [false,true])LIPS.forEach((l,i)=>{
    const a=time(i,{speed,push});
    assert.ok(a.s>=l.s+l.flight-1e-6&&a.s<=l.s+l.flight+l.ramp,`metre ${l.s} at ${speed} m/s lands at ${a.s}`);
    assert.ok(a.air<4,'air '+a.air);
  });
  const hop=hold=>{const r=Object.assign(newRun()[0],{s:300,speed:17.5,next:LIPS.findIndex(l=>l.s>300)});for(let i=0;i<hold/dt;i++)advance(r,{...pedal,jump:true},dt,0);return fly(r);};
  assert.ok(hop(.03).air<.5&&hop(.03).hop);near(hop(.5).air,.93,.03,'full hop');
  assert.ok(hop(.1).air<hop(.2).air&&hop(.2).air<hop(.3).air,'the longer the push, the higher');
  // The boards over a section gate hang 4.3 m high, and a rider upside down reaches 2.7 m above the wheels.
  for(let s=10;s<FINISH-10;s+=7)for(const speed of [10,17.5,24]){
    if(LIPS.some(l=>s>l.s-l.ramp-speed&&s<l.s+l.flight+l.ramp))continue;
    const r=Object.assign(newRun()[0],{s,speed,next:LIPS.findIndex(l=>l.s>s)});if(r.next<0)r.next=LIPS.length;let top=0;
    for(let i=0;i<2.5/dt&&!r.airs.length;i++){advance(r,{...pedal,jump:i<50},dt,0);if(r.air&&r.lip<0)top=Math.max(top,stand(r)-base(r.s));}
    assert.ok(top<1.6,`a hop at metre ${s} lifts the wheels ${top.toFixed(2)} m`);
  }
});

test('height and pitch run on without a jump over the whole course',()=>{
  for(const way of [0,1]){
    const R=dice(5+way),r=newRun()[0];let y=stand(r)-base(r.s),p=level(r),hold=0,on=false;
    for(let i=0;i<150/dt&&(r.raw===null||r.air);i++){
      if(--hold<0){hold=R()*60;on=R()<.5;}
      advance(r,{...pedal,jump:way&&on},dt,i*dt);
      const h=stand(r)-base(r.s),q=level(r);
      assert.ok(Math.abs(h-y)<.25,`wheels jump by ${(h-y).toFixed(2)} at metre ${r.s.toFixed(1)}`);
      assert.ok(Math.abs(q-p)<.2,`the bike tips by ${(q-p).toFixed(2)} at metre ${r.s.toFixed(1)}`);y=h;p=q;
    }
  }
});

test('a plain ride with the pedal down takes about 57 seconds and jumps everything',()=>{
  const r=ride(newRun()[0],()=>pedal);
  assert.ok(r.raw>54000&&r.raw<61000,'time '+r.raw);
  assert.equal(r.airs.length,LIPS.length);assert.deepEqual(r.airs.map(a=>a.lip),LIPS.map((_,i)=>i));
  assert.equal(r.score,0);assert.ok(r.airs.every(a=>a.points===0&&!a.tricks&&!a.hop));
});

// ---- riders, lanes, clock

test('the same riders stay in their player slots, change lanes and start each run with nothing',()=>{
  for(const name of RIDERS){
    const start=newRun(name,1);
    Object.assign(start[0],{score:5000,chain:4,chainT:2});start[0].airs.push({});start[0].used[3]=2;start[0].paid.push('x');start[0].done.x=1;start[0].list.push({});
    const swap=newRun(name,2);
    assert.equal(swap[0].name,name);assert.notEqual(swap[1].name,name);
    assert.deepEqual(swap.map(r=>r.name),start.map(r=>r.name));
    assert.deepEqual(start.map(r=>r.lane),[-1,1]);assert.deepEqual(swap.map(r=>r.lane),[1,-1]);
    for(const r of swap){
      assert.ok(r.raw===null&&r.s===0&&r.score===0&&r.chain===0&&r.chainT===0&&r.best===null&&r.count===0&&r.longest===0);
      assert.ok(!r.airs.length&&!r.list.length&&!r.paid.length&&!Object.keys(r.used).length&&!Object.keys(r.done).length);
    }
    for(const k of ['airs','list','paid','used','done'])assert.notEqual(swap[0][k],swap[1][k],'riders share '+k);
  }
  assert.deepEqual(newRun('Yuki',1,[true,false]).map(r=>r.easy),[true,false]);
});

test('finish interpolation tells riders apart who cross a millisecond apart in the same step',()=>{
  const racers=newRun();
  for(const [i,r] of racers.entries()){r.speed=17;r.s=FINISH-r.speed*(.002+i*.001);r.next=LIPS.length;advance(r,pedal,dt,23);}
  assert.deepEqual(racers.map(r=>r.raw),[23002,23003]);
  advance(racers[0],pedal,dt,24);assert.equal(racers[0].raw,23002,'the clock stops once');
});

test('steering through an arrow adds momentum once, braking or running wide costs speed',()=>{
  const [line,offset]=SPEED_LINES[0],setup=x=>Object.assign(newRun()[0],{s:line-.02,speed:17,x});
  const hit=setup(offset),miss=setup(0);
  for(const r of [hit,miss])advance(r,pedal,dt,0);
  assert.equal(hit.hit,1);assert.equal(miss.hit,0);
  assert.ok(hit.speed>miss.speed&&hit.boost>0&&!miss.boost);
  advance(hit,pedal,dt,dt);assert.equal(hit.hit,1);
  const wide=setup(2.4),braked=setup(0);
  advance(wide,pedal,dt,0);advance(braked,{...EMPTY,brake:1},dt,0);
  assert.ok(wide.speed<miss.speed&&braked.speed<miss.speed);
  // A clean line is worth seconds over the whole course.
  const steer=aim=>ride(newRun()[0],r=>{const next=SPEED_LINES.find(([s])=>s>=r.s),x=aim&&next&&next[0]-r.s<25?next[1]:0;return {...pedal,steer:Math.max(-1,Math.min(1,(x-r.x)*2-r.vx*.2))};});
  assert.ok(steer(true).raw<steer(false).raw-2000,'arrows save more than two seconds');
});

test('coasting stops the cranks, flight holds the pedals and the wheels keep rolling',()=>{
  const r=newRun()[0];roll(r,2);const full=r.crank;roll(r,1,EMPTY);
  assert.ok(r.crank>=full&&r.cadence===0);
  const stopped=r.crank,wheel=r.wheel;roll(r,.5,EMPTY);
  assert.equal(r.crank,stopped);assert.ok(r.wheel>wheel);
  while(!r.air)advance(r,pedal,dt,0);
  const takeoff=r.crank;while(r.air)advance(r,pedal,dt,0);
  assert.equal(r.crank,takeoff);advance(r,pedal,dt,0);assert.ok(r.crank>takeoff);
});

test('even with the brakes on at the edge of the lane everybody arrives',()=>{
  const r=newRun()[0];let i=0;for(;r.raw===null&&i<300/dt;i++)advance(r,{...EMPTY,brake:1,steer:1},dt,i*dt);
  assert.ok(r.raw&&r.raw<240000,'time '+r.raw);
});

// ---- tricks

test('all thirteen tricks are there, the mixed ones worth both of their parts',()=>{
  assert.deepEqual(TRICKS.map(t=>t.name).sort(),['Barspin','360','Backflip','Frontflip','Tailwhip','Whip','No-hander','Nothing','Superman','Saran wrap','Flat spin 360','Cork spin','Tsunami'].sort());
  const p=name=>TRICKS[trick(name)].points;
  assert.equal(p('Flat spin 360'),p('Frontflip')+p('360'));assert.equal(p('Cork spin'),p('Backflip')+p('360'));
  assert.equal(new Set(STYLES).size,8);assert.ok(STYLES.every(k=>['hold','whirl'].includes(TRICKS[k].kind)));
  for(const t of TRICKS)assert.ok(t.points>0&&t.points%50===0,t.name);
  // Two turns pay more than twice one turn, half a spin less than half.
  for(const id of ['Backflip','Frontflip'].map(trick))assert.ok(worth({id,n:2,hold:0})>2*worth({id,n:1,hold:0})&&worth({id,n:3,hold:0})>worth({id,n:2,hold:0})+worth({id,n:1,hold:0}));
  const spin=n=>worth({id:trick('360'),n,hold:0});
  assert.equal(spin(2),p('360'));for(let n=1;n<8;n++)assert.ok(spin(n+1)>spin(n));assert.ok(spin(1)<.5*spin(2));
  for(const id of STYLES)assert.ok(worth({id,n:1,hold:1})>=worth({id,n:1,hold:0}));
});

test('every style move goes all the way out and comes back before an easy landing',()=>{
  for(const id of STYLES)for(const lip of [BIG,WOOD,KICK]){
    const r=ramp(lip);let peak=0,middle=false,asked=false;
    const note=fly(r,q=>{const v=TRICKS[id].kind==='hold'?q.reach:q.whirl;peak=Math.max(peak,v);middle||=v>.2&&v<.8;const move=!asked&&q.flown>.05?id:-1;if(move>=0)asked=true;return {move};});
    assert.ok(middle&&peak>.98,TRICKS[id].name+' on '+LIPS[lip].s+' reaches '+peak);
    assert.deepEqual(note.names,[TRICKS[id].name]);assert.equal(note.grade,'Landed');
    assert.ok(note.points>0&&r.style===-1&&r.reach===0&&r.whirl===0&&r.air===0);
  }
});

test('flips, spins and tricks run at the same time, and one button never repeats itself',()=>{
  const r=ramp(BIG,{push:true}),note=fly(r,q=>({flip:q.flown<1.9?1:0,spin:q.flown<1.9?1:0,jump:Math.floor(q.flown*8)%2===1}),true);
  assert.match(note.names[0]+note.names.join(),/cork (360|540|720|900)/i);assert.ok(note.tricks>=4,'tricks '+note.names.join(' + '));
  assert.equal(new Set(note.list).size,note.list.length);
  // Pressed again and again over a run, the button goes through all eight.
  const all=newRun()[0];ride(all,q=>({...pedal,jump:q.air?Math.floor(q.flown*7)%2===1:false}));
  assert.deepEqual([...new Set(all.airs.flatMap(a=>a.list))].sort(),[...STYLES].sort());
});

test('easy: every press is a whole turn, held keys turn on, nothing ends in a crash',()=>{
  for(const lip of [BIG,WOOD,KICK]){
    for(const [act,name] of [[flat(.1,.05),'Backflip'],[r=>({flip:press(r,.1,.05)?-1:0}),'Frontflip'],[r=>({spin:press(r,.1,.05)?1:0}),'360'],[r=>({spin:press(r,.1,.05)?-1:0}),'360']]){
      const r=ramp(lip),note=fly(r,act);
      assert.deepEqual([note.names,note.grade],[[name],'Landed'],'metre '+LIPS[lip].s);
      near(r.flip,0,.07);near(r.spin,0,.07);
    }
  }
  assert.deepEqual(fly(ramp(BIG,{push:true}),flat(.05,3),true).names,['Double backflip']);
  // One turn each way counts as two tricks.
  assert.deepEqual(fly(ramp(BIG),r=>({flip:press(r,.1,.05)?1:press(r,.5,.05)?-1:0})).names,['Backflip','Frontflip']);
  // The latest possible press starts nothing that could not end.
  for(let late=.02;late<.9;late+=.04){
    const r=ramp(KICK),note=fly(r,q=>{const left=(q.to-q.s)/q.speed;return left<late?{flip:1,spin:1,jump:true}:{};});
    assert.equal(note.grade,'Landed');near(r.flip,0,.08);near(r.spin-Math.round(r.spin*2)/2,0,.08);assert.equal(r.style,-1);
  }
});

test('easy: a second tap that comes too late for a second flip asks for no trick',()=>{
  for(const lip of [KICK,WOOD,BIG])for(const push of [false,true])for(const way of [1,-1])for(let gap=.15;gap<.7;gap+=.05){
    const note=fly(ramp(lip,{push}),r=>({flip:press(r,.1,.08)||press(r,.1+gap,.08)?way:0}),push);
    assert.match(note.names.join(' + '),/^(Double b|Double f|B|F)(ack|ront)flip$/,`${LIPS[lip].s} m, ${push?'push, ':''}taps ${gap.toFixed(2)} s apart`);
  }
});

test('by hand the moment of letting go decides: perfect, clean, sketchy, crash',()=>{
  const land=(early,lip=BIG)=>{const r=ramp(lip,{easy:false});return [fly(r,by(1,early)),r];};
  const [perfect,p]=land(.2),[crash,c]=land(-.3);
  assert.equal(perfect.grade,'Perfect');assert.deepEqual(perfect.names,['Backflip']);assert.equal(perfect.lost,0);
  assert.equal(crash.grade,'Crash');assert.equal(crash.points,0);assert.ok(crash.lost>0);
  assert.equal(perfect.points,Math.round(2*TRICKS[trick('Backflip')].points*2*p.airs[0].big/10)*10||perfect.points);
  assert.ok(p.speed>c.speed*1.7&&c.wobble>1&&!p.wobble);assert.equal(c.chain,0);assert.equal(c.boost,0);
  // From early to late every grade comes up, best in the middle.
  const grades=[];for(let e=.5;e>-.35;e-=.02)grades.push(land(e,WOOD)[0].grade);
  const rank=g=>['Crash','Sketchy','Clean','Perfect'].indexOf(g),top=grades.indexOf('Perfect'),last=grades.lastIndexOf('Perfect');
  assert.ok(top>0&&last<grades.length-1,grades.join());for(const g of ['Crash','Sketchy','Clean','Perfect'])assert.ok(grades.includes(g),g);
  for(let i=1;i<=top;i++)assert.ok(rank(grades[i])>=rank(grades[i-1]),grades.join());
  for(let i=last+1;i<grades.length;i++)assert.ok(rank(grades[i])<=rank(grades[i-1]),grades.join());
});

test('by hand turning goes on for as long as the key is held, and a jump without a turn is just landed',()=>{
  const turned=r=>{fly(r,q=>{r.most=Math.max(r.most||0,Math.abs(q.flip));return {flip:1};});return r.most;};
  assert.ok(turned(ramp(BIG,{easy:false}))>2.4);
  const plain=ramp(WOOD,{easy:false});let asked=false;
  assert.equal(fly(plain,q=>{const move=!asked&&q.flown>.05?trick('Barspin'):-1;asked||=move>=0;return {move};}).grade,'Landed');
  assert.equal(fly(ramp(KICK,{easy:false})).grade,'Landed');
  // A move that is still going on at the landing goes wrong.
  assert.equal(fly(ramp(KICK,{easy:false}),q=>({move:q.flown>.5&&q.style<0?trick('Saran wrap'):-1,hold:true})).grade,'Crash');
  // Half a spin lands backwards: clean at best, and runs out on the ground.
  const half=ramp(WOOD,{easy:false}),note=fly(half,by(.5,.2,'spin'));
  assert.deepEqual([note.names,note.grade],[['180'],'Clean']);assert.ok(Math.abs(half.spin)>.3);roll(half,.8);near(half.spin,0,.02);
});

test('by hand a first turn that is nearly complete on the wheels counts, a turn cut off by the other key as well',()=>{
  let seen=0;
  for(const key of ['flip','spin'])for(const lip of [KICK,WOOD,BIG])for(let from=.02;from<1.6;from+=.01){
    let at=0;const r=ramp(lip,{easy:false}),note=fly(r,q=>{at=Math.abs(q[key]);return q.flown>from?{[key]:1}:{};});
    if(at>.8&&at<.87){seen++;assert.deepEqual([note.names,note.grade],[[key==='flip'?'Backflip':'360'],'Sketchy'],`${LIPS[lip].s} m, ${key} ${at.toFixed(2)}`);assert.ok(note.points>0&&r.chain===1);}
  }
  assert.ok(seen>5,'tried '+seen);
  for(const key of ['flip','spin']){let back=false;const note=fly(ramp(BIG,{easy:false,push:true}),q=>{back||=q[key]>.9;return {[key]:back?q[key]>-.8?-1:0:1};},true);assert.ok(note.names.length+note.names.filter(n=>/720|ouble/.test(n)).length>1,key+': '+note.names.join());}
});

test('the same move once more in one jump adds to it, for less than the first time',()=>{
  for(const name of ['Superman','Barspin','Tailwhip'])for(const easy of [true,false]){
    const go=times=>{const r=ramp(BIG,{easy,push:true});for(const k of STYLES)r.done[TRICKS[k].name]=r.done['Double '+TRICKS[k].name.toLowerCase()]=1;let n=0;return fly(r,q=>{const move=n<times&&q.flown>.05+.95*n?trick(name):-1;if(move>=0)n++;return {move};},true);};
    const one=go(1),two=go(2);assert.deepEqual([one.names,two.names],[[name],['Double '+name.toLowerCase()]]);assert.ok(two.points>1.3*one.points&&two.points<1.9*one.points,`${name}: ${one.points}, twice ${two.points}`);
  }
});

test('tap, tap, tap is three tricks, however quick',()=>{
  for(const easy of [true,false])for(const every of [.1,.15,.3]){
    const note=fly(ramp(BIG,{easy,push:true}),q=>({jump:q.flown>.05&&q.flown<.05+3*every&&(q.flown-.05)%every<.04}),true);
    assert.equal(note.tricks,3,`${easy?'Easy':'Manual'}, every ${every} s: ${note.names.join(' + ')}`);assert.equal(note.grade,'Landed');
  }
  // By hand only the one-button trick lines up like that: it never starts what no longer fits.
  let n=0;const keys=['Tailwhip','Superman','Nothing'].map(trick),note=fly(ramp(KICK,{easy:false}),q=>({move:n<3&&q.flown>.05+.06*n?keys[n++]:-1}));assert.ok(note.tricks<3,note.names.join(' + '));
});

test('landing too close to the edge of the lane is sketchy at best',()=>{
  const r=ramp(BIG,{easy:false});r.x=2.4;assert.equal(fly(r,by(1)).grade,'Sketchy');
  const e=ramp(BIG);e.x=2.4;assert.equal(fly(e,flat(.1,.05)).grade,'Landed');
});

test('grade tells on the way what a landing now would be',()=>{
  const r=ramp(BIG,{easy:false}),seen=new Set();fly(r,q=>{seen.add(grade(q));return by(1)(q);});
  assert.ok(seen.has('Crash')&&seen.has('Perfect'));
});

test('easy: no tap goes unanswered, and what comes too late for a trick is none',()=>{
  const hop=hold=>{const r=Object.assign(newRun()[0],{s:300,speed:17.5,next:LIPS.findIndex(l=>l.s>300)});for(let i=0;i<hold/dt;i++)advance(r,{...pedal,jump:true},dt,0);return r;};
  for(const [say,make] of [['big',()=>ramp(BIG)],['wood',()=>ramp(WOOD)],['kicker',()=>ramp(KICK)],['hop',()=>hop(.42)],['small hop',()=>hop(.05)]])for(const act of [{flip:1},{flip:-1},{spin:1},{spin:-1},{jump:true},{move:trick('Tailwhip')},{flip:1,spin:1}]){
    const air=fly(make()).air;
    for(let at=.04;at<air-.17;at+=.05){
      const r=make();let seen=0,far=0;const note=fly(r,q=>{seen=Math.max(seen,Math.abs(q.flip),Math.abs(q.spin),q.reach,Math.min(1,q.whirl));const on=press(q,at,'move' in act?dt:.08);far=q.style>=0?Math.max(q.reach,Math.abs(q.whirl-Math.round(q.whirl))):0;return on?act:{};});
      assert.ok(seen>.12,`${say}, ${JSON.stringify(act)} after ${at.toFixed(2)} s: nothing to see`);
      assert.equal(note.grade,'Landed');near(r.flip,0,.08,'flip');assert.ok(Math.abs(r.spin)<.08||Math.abs(Math.abs(r.spin)-.5)<.08,'spin '+r.spin);assert.ok(far<.12&&r.style===-1,'lands in the middle of a move');
      assert.equal(note.tricks>0,note.points>0);if(say==='small hop')assert.ok(!note.tricks||note.list.every(k=>STYLES.includes(k)));
    }
  }
});

test('what is left of the last turn is no trick of the next jump',()=>{
  // Lands half around right before the next lip and keeps the key down.
  for(const easy of [true,false])for(const spin of [-.54,.5,.42,-.4]){const r=ramp(KICK,{easy});r.spin=spin;let first=9;fly(r,q=>{if(q.list.length)first=Math.min(first,q.flown);return {spin:1};});assert.ok(first>.2,'counted after '+first);
    const q=ramp(KICK,{easy});q.spin=spin;assert.equal(fly(q).tricks,0);assert.equal(q.chain,0);}
});

test('by hand: a key that was only meant for steering or pedalling swings back, a longer one is half a spin',()=>{
  for(const lip of [KICK,WOOD,BIG])for(const act of [{spin:1},{spin:-1},{flip:1},{flip:-1}])for(const hold of [.03,.08,.12,.15]){
    let most=0;const r=ramp(lip,{easy:false}),note=fly(r,q=>{most=Math.max(most,Math.abs(q.spin),Math.abs(q.flip));return q.flown<hold?act:{};}),say=`${LIPS[lip].s} m ${JSON.stringify(act)} for ${hold} s`;
    assert.ok(most>.004,say);assert.equal(note.tricks,0,say);assert.notEqual(note.grade,'Crash',say);
  }
  for(const lip of [KICK,WOOD,BIG]){const note=fly(ramp(lip,{easy:false}),q=>q.flown<.27?{spin:1}:{});assert.deepEqual([note.names[0],note.grade==='Crash'],['180',false],LIPS[lip].s+' m');}
});

test('easy: a late press takes nothing away from a move that runs or waits',()=>{
  const once=(q,at)=>q.flown>=at&&q.flown-dt<at;
  for(const lip of [KICK,WOOD,BIG]){
    const air=fly(ramp(lip)).air;
    for(let at=.3;at<air-.17;at+=.04)for(const late of [{flip:1},{spin:-1}]){
      const two=act=>fly(ramp(lip),q=>({move:once(q,.05)?trick('Tailwhip'):once(q,.15)?trick('Superman'):-1,...(press(q,at,.08)?act:{})})),pose=act=>fly(ramp(lip),q=>({move:q.flown<.05&&q.style<0&&!q.list.length?trick('Superman'):-1,hold:true,...(press(q,at,.08)?act:{})}));
      assert.ok(two(late).tricks>=two({}).tricks,`${LIPS[lip].s} m: ${JSON.stringify(late)} after ${at.toFixed(2)} s takes a waiting move away`);
      assert.ok(pose(late).points>=pose({}).points,`${LIPS[lip].s} m: ${JSON.stringify(late)} after ${at.toFixed(2)} s cuts a held pose short`);
    }
  }
});

test('the trick button and a style key in the very same step are two tricks',()=>{
  for(const easy of [true,false])for(const lip of [WOOD,BIG])for(const name of ['Tailwhip','Superman','Whip']){
    const note=fly(ramp(lip,{easy}),q=>q.flown>=.1&&q.flown-dt<.1?{jump:true,move:trick(name)}:{});assert.equal(note.tricks,2,`${easy?'Easy':'Manual'}, ${LIPS[lip].s} m, ${name}: ${note.names.join(' + ')}`);assert.equal(note.names[0],name);
  }
});

// ---- points

test('the lines on the screen add up to the points of the jump, and the jumps to the score',()=>{
  const R=dice(11),r=newRun('Preston',1,[true,true])[0];let now={},hold=0,checked=0;
  ride(r,q=>{
    if(q.air&&q.list.length){const t=tally(q);assert.equal(t.points,sum(parts(q),p=>p.points)+sum(named(q),p=>p.points));assert.deepEqual(t.named,named(q).map(c=>c.name));checked++;}
    if(--hold<0){hold=R()*30;now={jump:R()<.5,flip:Math.floor(R()*3)-1,spin:Math.floor(R()*3)-1};}return {...pedal,...now};
  });
  assert.ok(checked>500);assert.equal(r.score,sum(r.airs,a=>a.points));assert.ok(r.airs.every(a=>a.points%10===0));
  assert.equal(r.best.points,Math.max(...r.airs.map(a=>a.points)));
});

test('the sum of a jump hardly ever runs backwards while tricks grow, not even with the same ones all the time',()=>{
  const drops=act=>{let was=0,n=-1,down=0,far=0;ride(newRun()[0],q=>{
    if(q.airs.length!==n){n=q.airs.length;was=far=0;}
    if(q.air){const now=tally(q).points;if(now<was)far=Math.max(far,was-now);if(far>30&&was>=0){down++;was=-1;}else if(was>=0)was=now;}
    return {...pedal,...(q.air?act(q):{})};
  });return down;};
  assert.ok(drops(()=>({flip:1,spin:1}))<=1);assert.equal(drops(()=>({spin:1})),0);assert.equal(drops(()=>({flip:1})),0);
  let all=0;for(let seed=1;seed<=10;seed++){const R=dice(seed*5);let turn=[0,0],n=-1;all+=drops(q=>{if(n!==q.airs.length){n=q.airs.length;turn=[Math.floor(R()*3)-1,Math.floor(R()*3)-1];}return {flip:turn[0],spin:turn[1],jump:Math.floor(q.flown*5)%2===1};});}
  assert.ok(all<=4,`${all} times in ten runs`);
});

test('grades multiply, push and speed make a jump count for more',()=>{
  assert.deepEqual(GRADES,{Perfect:2,Clean:1.5,Landed:1,Sketchy:.5,Crash:0});
  const flip=o=>fly(ramp(BIG,o),flat(.1,.05),o.push).points;
  assert.ok(flip({push:true})>flip({})&&flip({speed:20})>flip({speed:16})&&flip({speed:16})>flip({speed:12}));
  const wood=fly(ramp(WOOD),flat(.1,.05)).points,small=fly(ramp(KICK),flat(.1,.05)).points;
  assert.ok(flip({})>wood&&wood>small);
});

test('the first time of a trick pays double, repeats pay less and less, other names count anew',()=>{
  const r=ramp(KICK),pay=(act=flat(.1,.05),lip=KICK)=>{Object.assign(r,{s:LIPS[lip].s-.05,speed:17.5,next:lip,chain:0,chainT:0,air:0});const before=parts(r);assert.deepEqual(before,[]);return fly(r,act).points;};
  const list=Array.from({length:8},()=>pay());
  near(list[0],2*list[1],10,'first');for(let i=1;i<list.length;i++)assert.ok(list[i]<=list[i-1],list.join());
  assert.ok(list.at(-1)<=.2*list[0]&&list.at(-1)>0);
  const fresh=pay(r2=>({flip:press(r2,.1,.05)?-1:0}));assert.ok(fresh>list[1],'a frontflip is something else');
  // A double backflip is not a backflip.
  let first;const big=ramp(BIG,{push:true});big.done.Backflip=5;fly(big,q=>{const p=parts(q).find(p=>/double backflip/i.test(p.name));if(p)first=p.first;return flat(.05,3)(q);},true);assert.equal(first,true);
});

test('holding one button is worth less than doing different moves, riding slowly less than riding fast',()=>{
  for(const name of ['Barspin','Tailwhip','Saran wrap']){const id=trick(name),n=k=>worth({id,n:k,hold:0});assert.ok(n(2)>n(1)&&n(3)>n(2)&&n(4)<=2.5*n(1),name);}
  const jump=act=>{const r=ramp(BIG,{push:true});for(const k of STYLES)r.done[TRICKS[k].name]=1;return fly(r,act,true).points;};
  const held=jump(q=>({move:q.flown<.06&&q.style<0?trick('Barspin'):-1,hold:true})),taps=jump(q=>({jump:Math.floor(q.flown*7)%2===1}));assert.ok(held<.8*taps,`held ${held}, tapped ${taps}`);
  // Slow riders stay up for longer. That must not be worth the brakes: the same time in the air pays less.
  const at=speed=>{const r=ramp(BIG,{speed}),note=fly(r,()=>({flip:1,spin:1}));return note.points;};assert.ok(at(12.5)<at(17.5)*1.02&&at(15)<at(17.5)*1.02,[12.5,15,17.5,20].map(at).join());
  // And however slow, a trick is never worth nothing.
  for(const speed of [6.5,8,17.5]){const r=Object.assign(newRun()[0],{s:300,speed,next:LIPS.findIndex(l=>l.s>300)});for(const k of STYLES)r.done[TRICKS[k].name]=9;for(let i=0;i<.4/dt;i++)advance(r,{...EMPTY,jump:true},dt,0);assert.ok(fly(r,q=>({move:q.flown<.05?trick('Whip'):-1})).points>=10,'at '+speed);}
});

test('a named combo pays once per run and grows with the chain',()=>{
  const act=()=>{let asked=false;return q=>{const move=!asked&&q.flown>.05?trick('Tailwhip'):-1;asked||=move>=0;return {move,flip:press(q,.1,.05)?1:0};};};
  const r=ramp(WOOD),one=fly(r,act());
  assert.deepEqual(one.named,['Flipwhip']);assert.ok(r.boost>1&&r.hit===1,'worth a boost');
  Object.assign(r,{s:LIPS[WOOD].s-.05,next:WOOD,speed:17.5});assert.deepEqual(fly(r,act()).named,[]);
  assert.deepEqual(r.paid,['Flipwhip']);
  const value=chain=>{const q=ramp(WOOD);Object.assign(q,{chain,chainT:chain?CHAIN:0});let v=0;const f=act();fly(q,x=>{v=named(x)[0]?.points||v;return f(x);});return v;};
  assert.ok(value(0)>0&&value(5)>value(0)&&value(200)===value(400));
  for(const c of COMBOS){assert.ok(c.points>0&&c.parts.length>1&&c.parts.every(k=>TRICKS[k]),c.name);}
  assert.equal(new Set(COMBOS.map(c=>c.name)).size,COMBOS.length);
  // Half a spin is no 360.
  for(const [half,name] of [[true,[]],[false,['Truckdriver']]]){let asked=false;const q=ramp(WOOD,{easy:false}),turn=by(half?.5:1,.2,'spin');assert.deepEqual(fly(q,x=>{const move=!asked&&x.flown>.05?trick('Barspin'):-1;asked||=move>=0;return {...turn(x),move};}).named,name);}
  // After a crash it can still be earned.
  const crash=ramp(WOOD,{easy:false}),f=act();assert.equal(fly(crash,q=>({...f(q),flip:q.flown<.4?1:0})).grade,'Crash');assert.deepEqual(crash.paid,[]);
});

test('on the last three jumps every trick and every named combo is new once more',()=>{
  assert.equal(FINALE,LIPS.length-3);
  const news=new Set(),r=ride(newRun()[0],q=>{if(q.air&&parts(q)[0]?.first)news.add(q.lip);return {...pedal,...(q.air?{move:q.flown<.06&&q.style<0?trick('Tailwhip'):-1,...flat(.1,.05)(q)}:{})};});
  assert.deepEqual([...news],[0,FINALE]);
  assert.deepEqual(r.airs.filter(a=>a.named.length).map(a=>[a.lip,...a.named]),[[0,'Flipwhip'],[FINALE,'Flipwhip']]);
  // The combo goes on through it.
  const on=ramp(FINALE);Object.assign(on,{chain:7,chainT:2});fly(on,flat(.1,.05));assert.equal(on.chain,8);
});

test('help from the menu multiplies the points of one rider and changes nothing else',()=>{
  const go=aid=>{const R=dice(9),r=newRun('Preston',1,[true,true],[aid,1])[0];let now={},hold=0;return ride(r,()=>{if(--hold<0){hold=R()*30;now={jump:R()<.5,flip:Math.floor(R()*3)-1,spin:Math.floor(R()*3)-1};}return {...pedal,...now};});};
  const one=go(1),same=r=>[r.raw,r.longest,r.count,...r.airs.map(a=>[a.names,a.named,a.grade,a.s])];
  for(const aid of [1.5,3,8]){const r=go(aid);assert.deepEqual(same(r),same(one));near(r.score/one.score,aid,.02*aid);assert.equal(scoreRun([r,newRun()[1]])[0].aid,aid);}
  assert.deepEqual(newRun('Yuki',2,[true,true],[1,3]).map(r=>[r.name,r.aid]),[['Yuki',1],['Preston',3]]);assert.deepEqual(newRun().map(r=>r.aid),[1,1]);
});

test('a combo grows on jumps, lives on in hops, and ends by the clock, a crash or a landing without a trick',()=>{
  assert.equal(factor(0),1);near(factor(1),1+STEP,1e-9);assert.equal(factor(1000),TOP);
  const r=ramp(KICK);fly(r,flat(.1,.05));
  assert.deepEqual([r.chain,r.chainT,r.longest],[1,CHAIN,1]);
  roll(r,1);near(r.chainT,CHAIN-1,.02);assert.equal(r.chain,1);
  // A hop with a trick winds the clock up again, but makes the combo no longer.
  const hop=(q,act)=>{for(let i=0;i<.4/dt;i++)advance(q,{...pedal,jump:true},dt,0);return fly(q,act);};
  Object.assign(r,{s:300,next:LIPS.findIndex(l=>l.s>300)});const before=r.chainT,h=hop(r,flat(.1,.05));
  assert.ok(h.hop&&h.points>0&&h.lip===-1);assert.deepEqual([r.chain,r.chainT],[1,CHAIN]);assert.ok(before<CHAIN);
  // The clock stands still in the air.
  const air=ramp(BIG);Object.assign(air,{chain:3,chainT:1});let clock=[];fly(air,q=>{clock.push(q.chainT);return flat(.1,.05)(q);});assert.ok(clock.every(t=>t===clock[0])&&clock[0]>.9);assert.equal(air.chain,4);
  roll(r,CHAIN+.05);assert.deepEqual([r.chain,r.chainT,r.longest],[0,0,1]);
  const empty=ramp(KICK);Object.assign(empty,{chain:5,chainT:2});fly(empty);assert.deepEqual([empty.chain,empty.chainT],[0,0]);
  const crash=ramp(KICK,{easy:false});Object.assign(crash,{chain:5,chainT:2});assert.equal(fly(crash,q=>({flip:q.flown<.4?1:0})).grade,'Crash');assert.equal(crash.chain,0);
  // Only tricks that were landed are counted.
  assert.deepEqual([crash.count,empty.count,air.count],[0,0,1]);
  // More tricks before it, more points for the same one.
  const pay=chain=>{const q=ramp(KICK);Object.assign(q,{chain,chainT:chain?2:0});return fly(q,flat(.1,.05)).points;};
  near(pay(10)/pay(0),factor(10),.05);
});

test('a tap that comes too late for the jump is no hop and leaves the combo alone, a real push or a later tap hops',()=>{
  for(const [wait,long,hops] of [[.02,.08,false],[.2,.12,false],[.33,.1,false],[.05,.3,true],[.8,.1,true]]){
    const r=ramp(KICK);fly(r,flat(.1,.05));roll(r,wait);roll(r,long,{...pedal,jump:true});advance(r,pedal,dt,0);
    assert.equal(r.air>0,hops,`${long} s, ${wait} s after the landing`);if(!hops){assert.ok(r.load===0);roll(r,.2);assert.deepEqual([r.chain,r.airs.length],[1,1]);}
  }
});

test('a boost stays special: arrows, named combos and perfect landings, not every trick',()=>{
  const plain=ramp(KICK),speed=plain.speed;fly(plain,flat(.1,.05));assert.equal(plain.boost,0);assert.equal(plain.hit,0);assert.ok(plain.speed>speed);
  const perfect=ramp(BIG,{easy:false});assert.equal(fly(perfect,by(1)).grade,'Perfect');assert.ok(perfect.boost>1);
  const clean=ramp(WOOD,{easy:false});assert.equal(fly(clean,by(.5,.2,'spin')).grade,'Clean');assert.equal(clean.boost,0);
});

test('nobody hops while a crash still shakes the bike',()=>{
  const r=ramp(KICK,{easy:false});assert.equal(fly(r,q=>({flip:q.flown<.4?1:0})).grade,'Crash');
  let wait=0;while(!r.air&&wait<3){advance(r,{...pedal,jump:Math.floor(wait*20)%2===0},dt,0);wait+=dt;}
  assert.ok(wait>.7&&wait<1.2,'first hop after '+wait);
});

test('tricks across the finish line count, once',()=>{
  const r=Object.assign(newRun()[0],{s:FINISH-12,speed:18,next:LIPS.length});
  for(let i=0;i<.4/dt;i++)advance(r,{...pedal,jump:true},dt,i*dt);
  const note=fly(r,flat(.1,.05));assert.ok(r.raw>0&&note.s>FINISH&&note.points>0);
  const was=[r.raw,r.score,r.airs.length];for(let i=0;i<4/dt;i++)advance(r,{...pedal,jump:i%30<15,flip:1},dt,9+i*dt);
  assert.deepEqual([r.raw,r.score,r.airs.length],was);assert.ok(!r.air&&r.score===note.points);
});

// ---- who wins

const pair=(left,right)=>scoreRun(newRun().map((r,i)=>({...r,raw:[left,right][i][0],score:[left,right][i][1]})));
test('the first across the line earns a share of the own points, more for a bigger lead, never a match of its own',()=>{
  const speed=(lead,score=60000)=>pair([50000,score],[50000+lead,60000])[0].speed;
  assert.equal(speed(1),Math.round(60000*(LEAD.first+.001*LEAD.second)/10)*10);
  assert.ok(speed(1)<speed(1000)&&speed(1000)<speed(2000));assert.equal(speed(60000),60000*LEAD.most);assert.equal(speed(5000),speed(90000));
  assert.ok(LEAD.first>=.03&&LEAD.most<=.12);assert.equal(speed(3000,0),0,'no tricks, no bonus');
  const s=pair([50000,40000],[51000,41000]);assert.equal(s[1].speed,0);assert.ok(s.every(q=>q.total===q.tricks+q.speed));
  assert.ok(pair([50000,1000],[50000,1000]).every(q=>q.speed===0),'side by side nobody is first');
  assert.equal(standings([pair([40000,20000],[60000,30000])]).winner,1,'being fast alone does not win');
});

test('most points win, or the fastest time; the other one breaks a tie',()=>{
  const runs=[pair([50000,30000],[52000,40000]),pair([51000,30000],[50500,20000])];
  const p=standings(runs),t=standings(runs,'Time');
  assert.deepEqual(p.times,[101000,102500]);assert.deepEqual(p.totals,runs[0].map((q,i)=>q.total+runs[1][i].total));
  assert.equal(p.winner,p.totals[0]>p.totals[1]?0:1);assert.equal(t.winner,0);assert.equal(p.tiebreak||t.tiebreak,false);
  const even=[[{raw:50000,total:900},{raw:49999,total:900}]];assert.deepEqual([standings(even).winner,standings(even).tiebreak],[1,true]);
  const same=[[{raw:50000,total:900},{raw:50000,total:800}]];assert.deepEqual([standings(same,'Time').winner,standings(same,'Time').tiebreak],[0,true]);
  assert.equal(standings([[{raw:5,total:7},{raw:5,total:7}]]).winner,-1);
});

test('the report counts perfect landings, crashes, tricks and the longest combo',()=>{
  const r=newRun('Preston',1,[false,false])[0];Object.assign(r,{raw:50000,longest:7,count:3,score:900,airs:[{grade:'Perfect',named:['Flipwhip','Superflip']},{grade:'Crash',named:[]},{grade:'Perfect',named:['Flipwhip']},{grade:'Clean',named:[]}]});
  const s=scoreRun([r,{...newRun()[1],raw:51000}])[0];
  assert.deepEqual([s.perfect,s.crashes,s.chain,s.count,s.tricks],[2,1,7,3,900]);assert.deepEqual(s.named,['Flipwhip','Superflip'],'each name once');
});

// ---- between two steps

test('the picture between two steps never shows what cannot be',()=>{
  const R=dice(3);
  for(const easy of [true,false]){
    const r=newRun('Preston',1,[easy,easy])[0],a={...r},o={...r};let now={},hold=0;
    for(let i=0;i<150/dt&&(r.raw===null||r.air);i++){
      if(--hold<0){hold=R()*40;now={jump:R()<.5,flip:Math.floor(R()*3)-1,spin:Math.floor(R()*3)-1,hold:R()<.5};}
      Object.assign(a,r);advance(r,{...pedal,...now},dt,i*dt);
      for(const k of [0,.5,.99]){
        between(o,a,r,k);
        assert.ok(o.s>=a.s&&o.s<=r.s&&o.air>=0&&o.air<=1&&o.reach>=0&&o.reach<=1&&o.load>=0&&o.load<=1&&o.whirl>=0);
        const lo=Math.min(stand(a),stand(r)),hi=Math.max(stand(a),stand(r)),y=stand(o);assert.ok(y>lo-.09&&y<hi+.09,`height at metre ${r.s.toFixed(1)}`);
        for(const key of ['flip','spin']){const d=Math.abs((o[key]-a[key])-Math.round(o[key]-a[key])),e=Math.abs((r[key]-a[key])-Math.round(r[key]-a[key]));assert.ok(d<=e+1e-6,key);}
      }
    }
  }
});

test('a slow rider who lands on the very edge is not seen down in the gap for one picture',()=>{
  const r=ramp(BIG,{speed:13}),a={...r},o={...r};let n=0;
  do{Object.assign(a,r);advance(r,EMPTY,dt,0);}while((!a.air||r.air)&&++n<900);
  assert.ok(a.air&&!r.air,'lands');
  for(const k of [0,.25,.5,.75,.99]){between(o,a,r,k);near(level(o),level(a),.1,`slope at ${k}:`);near(stand(o),stand(a),.12,`height at ${k}:`);}
});

test('what is left of a turn runs out, also when the next jump begins at once',()=>{
  const r=ramp(KICK,{easy:false});fly(r,by(.5,.2,'spin'));let last=r.spin;assert.ok(Math.abs(last)>.3);
  for(let i=0;i<200;i++){advance(r,{...pedal,jump:i%12<4},dt,0);const d=r.spin-last;assert.ok(Math.abs(d-Math.round(d))<.05,'spin jumps by '+d);last=r.spin;}
  near(last,0,.03);
});

// ---- the CPU, and senseless riders

const rival=(name,lane,n,luck)=>{const r=newRun('Yuki',n,[name==='Easy',name==='Easy'])[lane];r.luck=luck;return ride(r,q=>cpu(q,name,n));};
test('the CPU gets better from level to level, rides both lanes and no two races alike',()=>{
  const levels=['Easy','Medium','Hard','Pro'],luck=Array.from({length:40},(_,i)=>(i*.618034)%1),middle=l=>l.sort((a,b)=>a-b)[l.length>>1];
  const fields=levels.map(name=>luck.map((v,i)=>rival(name,i%2,1+(i>>1)%2,v)));
  const points=fields.map(f=>middle(f.map(r=>r.score))),times=fields.map(f=>middle(f.map(r=>r.raw)));
  assert.ok(points[1]>2*points[0]&&points[2]>2*points[1]&&points[3]>1.3*points[2],'points '+points);assert.ok(times[0]>times[1]&&times[1]>times[2]&&times[2]>times[3],'times '+times);
  assert.ok(points[0]>2000&&points[3]<130000);
  for(const f of fields){
    assert.ok(new Set(f.map(r=>r.score)).size>f.length*.8,'different totals');
    for(const r of f){assert.ok(r.airs.filter(a=>a.grade==='Crash').length<=2);assert.ok(new Set(r.airs.flatMap(a=>a.names)).size>=4,'varied');}
  }
  assert.ok(fields[0].every(r=>r.airs.every(a=>a.grade==='Landed')));
  assert.ok(fields.slice(1).flat().some(r=>r.airs.some(a=>a.grade==='Crash'))&&fields[3].some(r=>r.airs.some(a=>a.grade==='Sketchy')),'nobody is flawless');
  assert.deepEqual(rival('Hard',1,1,.3).airs,rival('Hard',1,1,.3).airs,'the same luck is the same race');
});

test('no level dares more turns in one jump than it should, so that a lucky one decides no match',()=>{
  for(const [name,alone,both] of [['Easy',1,0],['Medium',2,1],['Hard',3,2],['Pro',4,3]])for(let i=0;i<40;i++){
    const r=newRun('Yuki',1+i%2,[name==='Easy',name==='Easy'])[i>>1&1];r.luck=(i*.618034)%1;let flip=0,spin=0;
    ride(r,q=>{
      if(q.air){flip=Math.max(flip,Math.abs(q.flip));spin=Math.max(spin,Math.abs(q.spin));}
      else{assert.ok(Math.max(flip,spin)<(flip>.6&&spin>.6?both:alone)+.5,`${name}: ${flip.toFixed(2)} flips, ${spin.toFixed(2)} spins`);flip=spin=0;}
      return cpu(q,name);
    });
  }
});

test('senseless input finds no hole',()=>{
  const plain=Object.keys(newRun()[0]).sort().join();
  for(let seed=1;seed<=30;seed++){
    const R=dice(seed*77),easy=seed%2===0,r=newRun('Preston',1+(seed>>2)%2,[easy,easy])[(seed>>1)%2],wild=seed%5===0;let now={},hold=0;
    let step=0;ride(r,q=>{
      if(++step%8===0)for(const k in q)if(typeof q[k]==='number'&&!Number.isFinite(q[k]))assert.fail(k+' is '+q[k]+', seed '+seed);
      if(wild||--hold<0){hold=R()*50;now={gas:R()<.85?1:0,brake:R()<.12?1:0,steer:R()*2-1,jump:R()<.5,flip:R()*2.4-1.2,spin:R()*2.4-1.2,move:R()<.3?STYLES[Math.floor(R()*8)]:R()<.1?ANY:-1,hold:R()<.4};for(const k of ['flip','spin'])now[k]=Math.max(-1,Math.min(1,now[k]));}
      else now.move=-1;
      return {...EMPTY,...now};
    });
    assert.equal(Object.keys(r).sort().join(),plain);
    assert.equal(r.score,sum(r.airs,a=>a.points));assert.equal(r.airs.filter(a=>a.lip>=0).length,LIPS.length);
    const late=r.airs.findIndex(a=>a.lip>=FINALE);for(const part of [r.airs.slice(0,late),r.airs.slice(late)]){const paid=part.flatMap(a=>a.named);assert.equal(new Set(paid).size,paid.length,'a combo is paid twice');}
    if(easy)assert.ok(r.airs.every(a=>a.grade==='Landed'));
    for(const a of r.airs){assert.ok(a.air>.05&&a.air<4,'air '+a.air);assert.ok(a.names.every(n=>n&&!/undefined|NaN/.test(n)),a.names.join());if(a.lip>=0){const l=LIPS[a.lip];assert.ok(a.s>=l.s+l.flight-1e-6&&a.s<=l.s+l.flight+l.ramp);}}
  }
});

test('hammering random keys loses clearly to a plan, and one trick alone goes nowhere',()=>{
  const middle=f=>Array.from({length:12},(_,i)=>f(i+1).score).sort((a,b)=>a-b)[6];
  const mash=seed=>{const R=dice(seed);let now={},hold=0;return ride(newRun()[0],()=>{if(--hold<0){hold=8+R()*14;const k=Math.floor(R()*6);now={jump:R()<.35,flip:k===0?1:k===1?-1:0,spin:k===2?1:k===3?-1:0};}return {...pedal,...now};});};
  // Bends the knees on every ramp, turns another way each time, adds tricks, saves the combo with a hop.
  const plan=(seed,way)=>{const R=dice(seed);let flip=0,spin=0,n=-1;return ride(newRun()[0],r=>{
    const lip=LIPS[r.next],far=lip?(lip.s-r.s)/Math.max(4,r.speed):9,left=(r.to-r.s)/r.speed;
    if(!r.air)return {...pedal,jump:far<.5||r.chainT>0&&r.chainT<1.8&&far>1.4&&r.load<.95};
    if(n!==r.airs.length){n=r.airs.length;const k=Math.floor(R()*6);flip=[1,-1,1,-1,1,0][k];spin=[1,-1,0,1,-1,1][k];}
    if(way==='one')return {...pedal,flip:left>.45?1:0};
    return {...pedal,flip:left>.45?flip:0,spin:left>.45?spin:0,jump:left>.4&&Math.floor(r.flown*5)%2===1};
  });};
  const wild=middle(mash),good=middle(s=>plan(s,'all')),one=middle(s=>plan(s,'one'));
  assert.ok(wild<.6*good,`hammering ${wild}, plan ${good}`);assert.ok(one<.3*good,`backflips only ${one}, plan ${good}`);assert.ok(wild>5000,'and is still fun');
});
