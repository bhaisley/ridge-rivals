import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advance, cpu, cycle, EMPTY, FINISH, FLIGHT, HITS, JUMPS, surface, feature, judge, newRun,
  RIDERS, scoreRun, SPEED_LINES, standings, TRICKS,
} from '../app/ridge-rivals/race.mjs';

const dt=1/120;
const pedal={...EMPTY,gas:1};
function ride(r,input) {
  for (let i=0; i<120/dt && r.raw===null; i++) advance(r,input(r),dt,i*dt);
  assert.ok(Number.isInteger(r.raw) && r.raw>0,'rider finished with a millisecond time');
  assert.equal(r.jumps.length,2);
  return r;
}
function report(run,left,right) {
  return scoreRun(newRun('Preston',run).map((r,i)=>{
    const [raw,...bonuses]=i?right:left;
    return {...r,raw,jumps:bonuses.map(bonus=>({bonus}))};
  }));
}

test('the slower clock is capped before style deductions, even when style reverses the result',()=>{
  const scores=report(1,[20000,0,0],[24200,1500,1250]);
  assert.deepEqual(scores.map(r=>r.raw),[20000,24200]);
  assert.deepEqual(scores.map(r=>r.capped),[20000,22250]);
  assert.deepEqual(scores.map(r=>r.adjusted),[20000,19500]);
  assert.equal(standings([scores]).winner,1);
  const close=report(2,[22249,0,0],[20000,0,0]);
  assert.deepEqual(close.map(r=>r.capped),[22249,20000]);
});

test('an exact aggregate tie goes to the second adjusted run, but a 1 ms lead stands',()=>{
  const first=report(1,[30000,0,0],[33000,1500,0]);
  assert.deepEqual(first.map(r=>r.name),['Preston','Yuki']);
  assert.deepEqual(first.map(r=>r.capped),[30000,32250]);
  assert.deepEqual(first.map(r=>r.adjusted),[30000,30750]);
  const second=report(2,[30000,0,0],[30250,1000,0]);
  assert.deepEqual(second.map(r=>r.adjusted),[30000,29250]);
  assert.deepEqual(standings([first,second]),{totals:[60000,60000],winner:1,tiebreak:true});
  const closer=report(2,[30000,0,0],[30251,1000,0]);
  assert.deepEqual(standings([first,closer]),{totals:[60000,60001],winner:0,tiebreak:false});
});

test('the same riders stay in their player slots while changing lanes and resetting trick history',()=>{
  for (const name of RIDERS) {
    const start=newRun(name,1);
    start[0].jumps.push({id:3});
    const swap=newRun(name,2);
    assert.equal(swap[0].name,name);
    assert.notEqual(swap[1].name,name);
    assert.deepEqual(swap.map(r=>r.name),start.map(r=>r.name));
    assert.deepEqual(start.map(r=>r.lane),[-1,1]);
    assert.deepEqual(swap.map(r=>r.lane),[1,-1]);
    assert.ok(swap.every(r=>r.raw===null && !r.jumps.length && r.s===0));
  }
});

test('all requested tricks can be selected, locked during flight, and judged for execution',()=>{
  const names=['Barspin','360','Backflip','Frontflip','Tailwhip','Whip','No-hander',
    'Nothing','Superman','Saran wrap','Flat spin 360','Cork spin','Tsunami'];
  assert.deepEqual(TRICKS.map(t=>t.name).sort(),names.sort());
  const r=newRun()[0];
  cycle(r,-1);
  assert.equal(r.selected,TRICKS.length-1);
  for(const [id,t] of TRICKS.entries()) {
    cycle(r,1);
    assert.equal(r.selected,id);
    r.air=.25;
    cycle(r,1);
    assert.equal(r.selected,id);
    r.air=0;
    const perfect=judge(id,0,t.target,false,0);
    const clean=judge(id,0,t.target-.6*t.window,false,0);
    const offLine=judge(id,0,t.target,false,2.4);
    assert.equal(perfect.grade,'Perfect');
    assert.equal(perfect.bonus,Math.min(150,t.points+10)*10);
    assert.ok(perfect.bonus>clean.bonus && clean.bonus>0);
    assert.ok(perfect.bonus>offLine.bonus);
    assert.equal(judge(id,0,0,false,0).bonus,0);
    assert.equal(judge(id,0,1,false,0).bonus,0);
    const repeat=judge(id,0,t.target,true,0);
    assert.equal(repeat.score,Math.max(0,perfect.score-50));
    assert.equal(repeat.bonus,Math.max(0,perfect.bonus-500));
  }
  assert.equal(Math.max(...TRICKS.map((t,id)=>judge(id,0,t.target,false,0).bonus)),1500);
});

test('all 13 tricks reach full pose progress and return to neutral after landing',()=>{
  for (const [selected,t] of TRICKS.entries()) {
    const r={...newRun()[0],s:JUMPS[0]-.1,speed:17,selected,hits:[{judged:false}]};
    let midPose=false,peak=false;
    for (let i=0; i<3/dt && !r.jumps.length; i++) {
      advance(r,{...pedal,trick:r.air<t.target},dt,i*dt);
      midPose ||= r.trick>.2 && r.trick<.8;
      peak ||= r.trick===1;
    }
    assert.ok(midPose && peak,t.name);
    assert.equal(r.trick,0);
    assert.equal(r.air,0);
    assert.equal(r.jumps[0].name,t.name);
    assert.equal(r.jumps[0].grade,'Perfect');
  }
});

test('finish interpolation distinguishes riders crossing one millisecond apart on the same tick',()=>{
  const racers=newRun();
  for(const [i,r] of racers.entries()) {
    r.speed=17;
    r.s=FINISH-r.speed*(.002+i*.001);
    advance(r,pedal,dt,23);
  }
  assert.deepEqual(racers.map(r=>r.raw),[23002,23003]);
});

test('two actual jumps score the hold and release, flag a repeat, and penalize missed landings',()=>{
  const perfect=ride(newRun()[0],r=>({
    ...pedal,trick:r.s>=JUMPS[r.jumps.length]-1 && r.air<TRICKS[r.selected].target
  }));
  const late=ride(newRun()[0],()=>({...pedal,trick:true}));
  const noTrick=ride(newRun()[0],()=>pedal);
  assert.deepEqual(perfect.jumps.map(j=>j.repeated),[false,true]);
  assert.ok(perfect.jumps.every(j=>j.grade==='Perfect'));
  assert.ok(late.jumps.every(j=>j.grade==='Too late' && j.bonus===0));
  assert.ok(noTrick.jumps.every(j=>j.id===-1 && j.bonus===0));
  assert.ok(perfect.raw<noTrick.raw && noTrick.raw<late.raw);
  assert.ok(perfect.s>JUMPS[1]+FLIGHT && perfect.s>=FINISH);
  const finish=perfect.raw;
  advance(perfect,pedal,dt,finish/1000);
  assert.equal(perfect.raw,finish);
});

test('steering through a speed line adds momentum once, and braking or running wide costs speed',()=>{
  const [line,offset]=SPEED_LINES[0];
  const setup=x=>({...newRun()[0],s:line-.02,speed:17,x});
  const hit=setup(offset),miss=setup(0);
  for (const r of [hit,miss]) advance(r,pedal,dt,0);
  assert.equal(hit.hit,1);
  assert.equal(miss.hit,0);
  assert.ok(hit.speed>miss.speed && hit.boost>0);
  advance(hit,pedal,dt,dt);
  assert.equal(hit.hit,1);
  const wide=setup(2.4),braked=setup(0);
  advance(wide,pedal,dt,0);
  advance(braked,{...EMPTY,brake:1},dt,0);
  assert.ok(wide.speed<miss.speed);
  assert.ok(braked.speed<miss.speed);
});

test('each CPU races both lanes under shared physics with increasing pace and trick bonuses',()=>{
  const levels=['Easy','Medium','Hard'];
  for(const run of [1,2]) {
    const rivals=levels.map(level=>ride(newRun('Yuki',run)[1],r=>cpu(r,level,run)));
    for(const r of rivals) {
      assert.equal(r.name,'Preston');
      assert.equal(r.lane,run===1?1:-1);
      assert.notEqual(r.jumps[0].id,r.jumps[1].id);
      assert.ok(r.jumps.every(j=>j.bonus>=0 && j.bonus<=1500));
    }
    const scores=scoreRun(rivals);
    for(let i=1;i<levels.length;i++) {
      assert.ok(scores[i].raw<scores[i-1].raw);
      assert.ok(scores[i].bonus>scores[i-1].bonus);
      assert.ok(scores[i].adjusted<scores[i-1].adjusted);
    }
  }
});

test('all six jumps line up with dirt takeoffs and landings on the longer course',()=>{
  assert.equal(FINISH,1050);
  assert.deepEqual(HITS.filter(hit=>hit.judged).map(hit=>hit.s),JUMPS);
  assert.equal(HITS.filter(hit=>!hit.judged).length,4);
  let previous=0;
  for(const hit of HITS){
    assert.ok(hit.s-hit.ramp>previous);
    assert.equal(surface(hit.s-hit.ramp),0);
    assert.equal(surface(hit.s+hit.flight+hit.ramp),0);
    for(const end of [hit.s,hit.s+hit.flight]){
      assert.equal(feature(end),surface(end));
      const slope=(feature(end+.001)-feature(end))/.001;
      const prev=(feature(end)-feature(end-.001))/.001;
      assert.ok(Math.abs(slope-prev)<.001);
    }
    for(let d=.25;d<hit.flight;d+=.25)assert.ok(feature(hit.s+d)>surface(hit.s+d));
    previous=hit.s+hit.flight+hit.ramp;
  }
  assert.ok(previous<FINISH);
  const plain=ride(newRun()[0],()=>pedal);
  assert.equal(plain.hits.length,6);
  assert.ok(plain.raw>48500 && plain.raw<73000,'pace is comparable over 2.5 times the old length');
});

test('optional trick landings earn speed without consuming the two judged deductions',()=>{
  const rideHits=extras=>ride(newRun()[1],r=>{
    const h=HITS[r.hits.length];
    return {...pedal,move:0,trick:Boolean(h && (extras||h.judged) && r.s>h.s-2 && r.air<TRICKS[0].target)};
  });
  const six=rideHits(true),two=rideHits(false);
  assert.ok(six.raw<two.raw);
  assert.ok(six.hits.filter(h=>!h.judged).every(h=>h.boost>0 && !h.bonus && !h.repeated));
  assert.deepEqual(six.jumps.map(j=>j.repeated),[false,true]);
  for(const r of [six,two])assert.equal(r.jumps[0].bonus,10*(TRICKS[0].points+r.jumps[0].execution));
  assert.equal(scoreRun([six,two])[0].bonus,six.jumps.reduce((v,j)=>v+j.bonus,0));
});

test('coasting stops the cranks, flight holds the pedal angle and wheels keep rolling',()=>{
  const r=newRun()[0];
  for(let i=0;i<240;i++)advance(r,pedal,dt,i*dt);
  const full=r.crank;
  for(let i=0;i<120;i++)advance(r,EMPTY,dt,i*dt);
  assert.ok(r.crank>=full && r.cadence===0);
  const stopped=r.crank,wheel=r.wheel;
  for(let i=0;i<60;i++)advance(r,EMPTY,dt,i*dt);
  assert.equal(r.crank,stopped);assert.ok(r.wheel>wheel);
  while(!r.air)advance(r,pedal,dt,0);
  const takeoff=r.crank;
  while(r.air)advance(r,pedal,dt,0);
  assert.equal(r.crank,takeoff);
  advance(r,pedal,dt,0);assert.ok(r.crank>takeoff);
});
