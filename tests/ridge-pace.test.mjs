import test from 'node:test';
import assert from 'node:assert/strict';
import {createPace,createRhythm,STEPS} from '../app/ridge-rivals/pace.mjs';
import {createTargets} from '../app/ridge-rivals/render/targets.mjs';

// In the game a new resolution is made ready piece by piece, so it comes some pictures after it was asked for.
const PIECES=14;
function pieces(set,pace) {
  let left=0,next=1;
  return {ask(s){next=s;left=PIECES;return false;},draw(){if(left&&!--left){set(next);pace().settle();}}};
}

// A screen with a fixed beat and a machine that needs gpu ms per frame at full resolution and cpu ms of processor time.
// Runs for some seconds and tells how even the pictures came in the last three.
function screen({hz,gpu,cpu=2,seconds=30,noise=.06,timer=true,spike=null}) {
  let now=0,scale=1,seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647,results=[];
  const gl={QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,getExtension:()=>timer?{TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}:null,createQuery:()=>({}),beginQuery(){},endQuery(){},
    getQueryParameter:(q,k)=>k===1?true:q.ms*1e6,getParameter:()=>false,deleteQuery(){}};
  const changes=[],later=pieces(s=>{scale=s;},()=>pace),pace=createPace(gl,s=>{changes.push([now,s]);return later.ask(s);},()=>now),beat=1000/hz;let at=0,shown=0,busy=0;const query=gl.createQuery;let mine=null;gl.createQuery=()=>mine=query();
  while(at<seconds*1000){
    // The next beat at which the machine is free again.
    const start=at;at=Math.max(at+beat,Math.ceil((busy-1e-6)/beat)*beat);now=at;
    const dt=pace.take((at-start)/1000);if(!dt)continue;
    mine=null;pace.start();later.draw();const c=cpu*(1+noise*(random()-.5)*2);let g=gpu*scale*scale*(1+noise*(random()-.5)*2);if(spike&&at>spike[0]*1000&&at<spike[1]*1000)g+=spike[2];
    if(mine)mine.ms=g;now=at+c;pace.end(true);
    // Processor and graphics card work side by side, the slower one sets the pace.
    busy=at+Math.max(c,g);results.push([at,at-shown]);shown=at;
  }
  const end=results.filter(r=>r[0]>seconds*1000-3000).map(r=>r[1]),common=end.slice().sort((a,b)=>a-b)[end.length>>1];
  return {rate:1000/common,uneven:end.filter(g=>Math.abs(g-common)>1).length/end.length,scale,every:pace.every,step:pace.step,changes:changes.length};
}

test('a machine that keeps up is left alone, on every kind of screen',()=>{
  for(const hz of [60,90,120,144,165]){const r=screen({hz,gpu:.55*1000/hz});assert.equal(r.scale,1,`${hz} Hz`);assert.equal(r.every,1,`${hz} Hz`);assert.ok(r.uneven<.02,`${hz} Hz: ${r.uneven}`);assert.equal(r.changes,0);}
});
test('a graphics card just too slow for a fast screen gets fewer pixels and keeps its full rate',()=>{
  const r=screen({hz:120,gpu:8.6});
  assert.ok(r.scale<1&&r.scale>=STEPS[2],`scale ${r.scale}`);assert.equal(r.every,1);assert.ok(r.uneven<.03,`uneven ${r.uneven}`);assert.ok(Math.abs(r.rate-120)<2);
});
test('far too slow for a fast screen: every second beat, evenly, at full resolution',()=>{
  for(const [hz,gpu] of [[120,13.5],[144,11.5],[165,10]]){
    const r=screen({hz,gpu});assert.ok(r.uneven<.03,`${hz} Hz: uneven ${r.uneven}`);assert.equal(r.scale,1,`${hz} Hz: scale ${r.scale}`);assert.ok(r.rate>48,`${hz} Hz: ${r.rate}`);
  }
});
test('a processor just too slow for a fast screen does not cost pixels',()=>{
  const r=screen({hz:120,gpu:4,cpu:8.7});assert.equal(r.scale,1);assert.equal(r.every,2);assert.ok(r.uneven<.03);assert.ok(Math.abs(r.rate-60)<1);
});
test('at 60 beats a weak graphics card steps down until it is even',()=>{
  const r=screen({hz:60,gpu:26});assert.ok(r.scale<1);assert.equal(r.every,1);assert.ok(r.uneven<.05,`uneven ${r.uneven}, scale ${r.scale}`);assert.ok(Math.abs(r.rate-60)<2,`rate ${r.rate}`);
});
test('a screen capped at 30 or 50 beats keeps its pixels',()=>{
  for(const hz of [30,50]){const r=screen({hz,gpu:9,seconds:40});assert.equal(r.scale,1,`${hz} Hz: ${r.scale}`);assert.equal(r.every,1);}
});
test('after a slow spell the picture returns to full rate and resolution, and does not swing to and fro',()=>{
  const r=screen({hz:120,gpu:4,spike:[5,12,6],seconds:90});
  assert.equal(r.every,1,`every ${r.every}`);assert.equal(r.scale,1,`scale ${r.scale}`);assert.ok(r.uneven<.02);assert.ok(r.changes<=6,`changes ${r.changes}`);
});
// A browser works ahead: one picture is drawn while the next one waits. From a card a little too slow most pictures then come in time and some late.
// busy(s): what other programs ask of the card in second s, in ms per picture.
function ahead({hz=60,gpu,fixed=.42,cpu=3,seconds=60,noise=.06,timer=true,busy=()=>0}) {
  let now=0,scale=1,seed=11,mine=null,changes=0,was=1;const random=()=>(seed=(seed*48271)%2147483647)/2147483647,beat=1000/hz;
  const gl={QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,getExtension:()=>timer?{TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}:null,createQuery:()=>mine={},beginQuery(){},endQuery(){},deleteQuery(){},
    getQueryParameter:(q,k)=>k===1?q.done<=now:q.ms*1e6,getParameter:()=>false};
  const later=pieces(s=>{scale=s;},()=>pace),pace=createPace(gl,s=>{changes++;return later.ask(s);},()=>now),ends=[],begun=[];let at=0,free=0,page=0,last=0;
  while(at<seconds*1000){
    at+=beat;while(at<page-1e-6||ends.filter(e=>e>at+1e-6).length>1)at+=beat;
    now=at;const dt=pace.take((at-last)/1000);last=at;if(pace.every!==was){was=pace.every;changes++;}if(!dt){page=at+.3;continue;}
    mine=null;pace.start();later.draw();const c=cpu*(1+noise*(random()*2-1)),g=(gpu+busy(at/1000))*(fixed+(1-fixed)*scale*scale)*(1+noise*(random()*2-1)),end=Math.max(Math.max(free,at+c*.6)+g,at+c);
    free=end;ends.push(end);if(ends.length>9)ends.shift();if(mine){mine.ms=g;mine.done=end;}
    now=page=at+c;pace.end(true);begun.push(at);
  }
  const gaps=begun.filter(t=>t>seconds*500).map((t,i,all)=>i?t-all[i-1]:beat);
  return {rate:1000/(gaps.reduce((a,b)=>a+b)/gaps.length),uneven:gaps.filter(g=>Math.abs(g-beat*pace.every)>.4*beat).length/gaps.length,scale,every:pace.every,weak:pace.weak,changes};
}
test('a card a little too slow is noticed by its late pictures and gets fewer pixels',()=>{
  for(const gpu of [18,20,22]){const r=ahead({gpu});assert.ok(r.scale<1,`${gpu} ms: scale ${r.scale}`);assert.ok(r.uneven<.05,`${gpu} ms: uneven ${r.uneven}`);assert.ok(r.rate>57,`${gpu} ms: ${r.rate}`);assert.equal(r.weak,false);}
  for(const gpu of [6,10,14]){const r=ahead({gpu});assert.equal(r.scale,1,`${gpu} ms: scale ${r.scale}`);assert.ok(r.uneven<.02);assert.equal(r.weak,false);}
});
test('only a card that is late with the fewest pixels, too, is called too weak for the level',()=>{
  assert.equal(ahead({gpu:40}).weak,true);assert.equal(ahead({gpu:40,seconds:8}).weak,false,'not after a few seconds');
  for(const hz of [60,120])assert.equal(ahead({hz,gpu:.5*1000/hz}).weak,false,hz+' Hz');
});
test('a screen that becomes slower shows every beat again',()=>{
  let now=0;const pace=createPace(null,()=>{},()=>now),run=(beat,cost,seconds)=>{let shown=0,beats=0,due=0;for(const end=now+seconds*1000;now<end;now+=beat){beats++;if(now<due){pace.take(0);continue;}if(pace.take(beat/1000)){shown++;pace.start();due=now+cost;pace.end(true);}}return shown/beats;};
  run(1000/120,13,20);run(1000/60,8,20);assert.equal(pace.every,1);assert.ok(run(1000/60,8,5)>.98);
});
test('without a timer for the graphics card a fast screen still comes to rest',()=>{
  for(const gpu of [4,8.6,13.5]){const r=screen({hz:120,gpu,timer:false,seconds:60});assert.ok(r.uneven<.03,`${gpu} ms: uneven ${r.uneven}`);assert.ok(r.rate>58,`${gpu} ms: ${r.rate}`);}
});
test('a card a quarter or a third too slow for a fast screen keeps the full rate, with or without a timer',()=>{
  for(const timer of [true,false])for(const hz of [90,120,144]){const r=ahead({hz,gpu:1.24*1000/hz,timer,seconds:70});assert.ok(r.uneven<.03&&Math.abs(r.rate-hz)<2,`${hz} Hz ${timer}: ${r.rate}/s, uneven ${r.uneven}, scale ${r.scale}`);}
});
test('a card that needs nearly two beats does not make a fast screen pass for a slow one: every second beat, evenly',()=>{
  for(const timer of [true,false])for(const [hz,beats] of [[120,1.9],[120,2.2],[144,1.9],[240,1.9]]){const r=ahead({hz,gpu:beats*1000/hz,timer,cpu:Math.min(3,.4*1000/hz)});assert.equal(r.every,2,`${hz} Hz, ${beats} beats, timer ${timer}`);assert.ok(r.uneven<.03,`${hz} Hz, ${beats} beats, timer ${timer}: uneven ${r.uneven}`);}
});
test('time stamps that shake do not make a slow screen pass for a fast one',()=>{
  let seed=5,now=0;const random=()=>(seed=(seed*48271)%2147483647)/2147483647,pace=createPace(null,()=>{},()=>now);
  for(let i=0;i<9000;i++)for(const d of random()<.07?[25,8.35]:[16.7]){now+=d;pace.take(d/1000);pace.start();pace.end(true);assert.equal(pace.every,1,`after ${i} pictures`);}
});
test('after something else has kept the card busy the full rate is back at once, without a timer, too',()=>{
  for(const timer of [true,false]){const r=ahead({hz:120,gpu:5,busy:s=>s>5&&s<15?14:0,seconds:32,timer});assert.equal(r.every,1,`timer ${timer}`);assert.ok(r.rate>100,`timer ${timer}: ${r.rate}`);}
});
test('a card a little too slow for a fast screen is back at the full rate after a disturbance, with fewer pixels',()=>{
  for(const hz of [120,144,165])for(const beats of [.9,1,1.1]){const beat=1000/hz,r=ahead({hz,gpu:beats*beat,cpu:Math.min(2,.3*beat),noise:.03,seconds:90,busy:s=>s>30&&s<31.2?1.4*beat:0});assert.equal(r.every,1,`${hz} Hz, ${beats} beats`);assert.ok(r.scale>=STEPS[2],`${hz} Hz, ${beats} beats: scale ${r.scale}`);}
});
test('disturbances that come again and again do not make the picture swing to and fro',()=>{
  for(const [every,length] of [[5,.2],[12,.3],[10,1]])for(const beats of [.4,.6]){const r=ahead({hz:120,gpu:beats*1000/120,cpu:2,noise:.03,seconds:200,busy:s=>s>5&&(s-5)%every<length?12:0});assert.ok(r.changes<20,`${length} s every ${every} s, ${beats} beats: ${r.changes} changes`);}
});
test('while the rest of a run goes by at four times the speed nothing passes for late, on any screen',()=>{
  for(const [hz,timer] of [[60,true],[60,false],[90,true],[120,true],[120,false],[144,true]]){
    let now=0,scale=1,drawn=0,beats=0,time=0;const beat=1000/hz,cost=(hz===60?.93:.45)*beat,name=`${hz} Hz${timer?'':' without a timer'}`;
    const gl={QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,getExtension:()=>timer?{TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}:null,createQuery:()=>({}),beginQuery(){},endQuery(){},deleteQuery(){},getQueryParameter:(q,k)=>k===1||cost*1e6,getParameter:()=>false};
    const pace=createPace(gl,s=>{scale=s;},()=>now);
    const ride=(seconds,speed)=>{drawn=beats=time=0;for(let i=0;i<seconds*hz;i++){now+=beat;beats++;const dt=pace.take(beat/1000*speed,speed);if(dt){drawn++;time+=dt;pace.start();now+=2;pace.end(true);now-=2;}}};
    ride(30,1);ride(.6,4);assert.ok(Math.abs(time-2.4)<.1,`${name}: ${time} s of the race in .6 s`);assert.equal(scale,1,`${name}: the picture keeps its size`);
    ride(5,1);assert.equal(drawn,beats,`${name}: every beat gets its picture afterwards`);assert.equal(scale,1,name);
  }
});
test('a short disturbance costs a fast screen no more the fourth time than the first, and never more than a few seconds',()=>{
  for(const timer of [true,false])for(const [ms,cost] of [[400,19],[1000,30]]){
    let now=0,t=0,last=0,free=0,mine=null;const beat=1000/120,half=[];
    const gl={QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,getExtension:()=>timer?{TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}:null,createQuery:()=>mine={ms:4},beginQuery(){},endQuery(){},deleteQuery(){},getQueryParameter:(q,k)=>k===1||q.ms*1e6,getParameter:()=>false};
    const pace=createPace(gl,()=>{},()=>now);
    for(let k=0;k<4;k++){
      let n=0;for(const from=t;t<from+170000;t+=beat){
        if(pace.every>1)n+=beat/1000;
        if(t<free)continue;
        now=t;const dt=pace.take((t-last)/1000),c=t-from<ms?cost:4;last=t;if(!dt)continue;
        mine=null;pace.start();if(mine)mine.ms=c;now=t+2;pace.end(true);free=t+c;
      }
      half.push(Math.round(n));
    }
    assert.ok(half.every(s=>s<6),`${ms} ms, ${timer?'with':'without'} a timer: seconds at half the rate ${half}`);
  }
});
test('the race clock keeps to the real time, also when pictures take now two and now three beats of a fast screen',()=>{
  for(const [hz,few,every] of [[165,2,3],[240,3,3],[120,3,3],[60,1,4]]){
    const rhythm=createRhythm(),beat=1/hz;for(let i=0;i<3*hz;i++)rhythm(beat); // the menu
    let real=0,race=0;for(let i=0;i<30*hz/few;i++){const gap=beat*(few+(i%every===0?1:0));real+=gap;race+=rhythm(gap);}
    assert.ok(Math.abs(race/real-1)<.01,`${hz} Hz: ${race.toFixed(2)} s on the clock in ${real.toFixed(2)} s`);
  }
});
test('time stamps that shake a little are evened out',()=>{
  const rhythm=createRhythm();let seed=7,last=0,odd=0,sum=0;const shake=()=>((seed=seed*16807%2147483647)/2147483647-.5)*.005;
  for(let i=1;i<=1200;i++){const now=i/60+shake(),d=rhythm(now-last);last=now;sum+=d;if(i>200&&Math.abs(d-1/60)>.001)odd++;}
  assert.ok(odd<20,odd+' uneven steps of 1000');assert.ok(Math.abs(sum-20)<.02,sum+' s');
});
test('late pictures on the way to a new resolution do not cost another step: after an attempt at more pixels it goes back to where it was',()=>{
  for(const [gpu,fixed,scale] of [[22,.1,STEPS[1]],[26,.2,STEPS[2]]]){const r=ahead({gpu,fixed,timer:false,seconds:20});assert.ok(r.changes>2,'there was an attempt');assert.equal(r.scale,scale,`${gpu} ms`);assert.ok(r.uneven<.06,`${gpu} ms: uneven ${r.uneven}`);}
});
test('a new resolution is made ready beside the old one, a piece per picture, and takes over when it is complete',()=>{
  let id=0,made=0;const alive=new Set(),thing=o=>{const t={...o,id:++id,dispose(){assert.ok(alive.delete(t),'thrown away once');}};alive.add(t);return t;};
  const wiped=new Set(),bound={id:0},glx={gl:{COLOR:1,DEPTH:2,clearBufferfv(){wiped.add(bound.id);}},state:{frame(id){bound.id=id;},depthMask(){}},
    texture(o){made++;return thing(o);},target:(color,depth)=>thing({color:[color].flat(),depth}),meshTarget:target=>thing({target})};
  const t=createTargets(glx,6,1),told=[];let there=0;
  assert.equal(t.fit(1200,800),true);t.eye(0);t.eye(1);assert.equal(t.fit(1200,800),false,'the same view again');const full=alive.size;
  const change=(scale,limit=30)=>{const now=t.setScale(scale,()=>{there++;told.push(scale);});if(now)return 0;const old=t.work;let n=0;while(t.work===old&&n<limit){made=0;t.step();n++;assert.ok(made<=1,`${made} textures in one picture`);assert.equal(t.scale===scale,t.work!==old,'the size and its pictures change together');}return n;};
  const n=change(.75);assert.ok(n>10&&n<20,`after ${n} pictures`);assert.equal(there,1);assert.equal(t.work.rw,900);assert.equal(t.work.rh,600);assert.equal(alive.size,full,'the old size is gone');
  assert.equal(t.eye(1).depth.length,2,'both views are ready');for(const k of ['tRun','tHdr','tHalf','tO1','tO2'])assert.ok(wiped.has(t.work[k].id),k+' has been wiped');for(const e of t.work.eyes)for(const g of e.g)assert.ok(wiped.has(g.id));
  assert.equal(t.setScale(.75),true,'nothing to do');
  // Another wish on the way, and back again: nothing half made is left over, and nobody is told.
  t.setScale(.64,()=>there++);t.step();t.step();assert.ok(alive.size>full);assert.equal(t.setScale(.75),true);assert.equal(alive.size,full);t.step();assert.equal(there,1);
  // Another window on the way: everything at once, in the size that was asked for.
  t.setScale(.87,()=>there++);t.step();assert.equal(t.fit(900,700),true);assert.equal(there,2);assert.equal(t.scale,.87);assert.equal(t.work.rw,783);
  t.dispose();assert.equal(alive.size,0);
});
