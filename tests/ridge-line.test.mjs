import assert from 'node:assert/strict';
import test from 'node:test';
import {createAssets} from '../app/ridge-rivals/render/assets.mjs';
import {BYTES,createLine,createWatch} from '../app/ridge-rivals/render/line.mjs';

// ---- the rule: when is High too much for the line?
/** Loads High over a line with this speed (MB a second, second by second). What every level needs comes first. asleep: from when and how long the computer slept.
    busy: when it is building something. Nobody asks then, and the first time afterwards half of what came meanwhile is not counted yet. Tells after how many seconds of loading Balanced takes over, or undefined. */
function change(speed,{asleep:[from,long]=[1e9,0],busy=[],step=.5,here=0}={}) {
  const watch=createWatch(),all=BYTES.every+BYTES.high;
  for(let t=0,got=here,day=0,seen=0,late=false;t<900;t+=step){
    if(busy.some(([a,b])=>t>=a&&t<b))late=true;
    else{seen=late?(seen+got)/2:got;late=false;if(watch(5000+(t+day)*1000,Math.min(seen,BYTES.every),Math.max(0,seen-BYTES.every)))return t;}
    if(got>=all)return;
    for(let u=t;u<t+step-1e-6;u+=.1)got=Math.min(all,got+speed(u)*1e5);
    if(!day&&t>=from)day=long;
  }
}
const steady=n=>()=>n;
test('on a slow line Balanced takes over after a few seconds, and a line that brings High in half a minute keeps it',()=>{
  for(const n of [.03,.1,.25,.5,1])assert.equal(change(steady(n)),8,n+' MB a second');
  for(const n of [1.4,2,4,30])assert.equal(change(steady(n)),undefined,n+' MB a second');
});
test('what only looks like a slow line keeps High',()=>{
  const good=(n,...gaps)=>t=>gaps.some(([a,b])=>t>=a&&t<b)?0:n;
  assert.equal(change(good(3,[2,7])),undefined,'nothing at all for five seconds');
  assert.equal(change(good(2.5,[3,6],[9,12])),undefined,'three seconds, twice');
  assert.equal(change(good(2,[1,2.7])),undefined,'the sound comes first after an early start');
  assert.equal(change(t=>t<1.5?0:Math.min(10,.2*2**(t-1.5))),undefined,'far away: it takes seconds to get going');
  assert.equal(change(good(3,[5,9]),{asleep:[4,3600]}),undefined,'the computer slept, and the network needs four seconds to come back');
  assert.equal(change(steady(5),{here:BYTES.every+BYTES.high}),undefined,'everything is here already');
  for(const [from,to] of [[1,9],[3,20],[.5,120]])assert.equal(change(good(3,[from,to])),undefined,`nothing at all from ${from} to ${to} seconds: Balanced would not come either`);
});
test('a computer that builds the ridge for seconds at a time does not take a good line for a slow one',()=>{
  const slow=[[[1.2,9.2],[10.4,11.2]],[[.6,4],[4.8,9.4],[10.6,15]],[[2,5],[5.7,8.2],[9.4,12],[13.2,16]]];
  for(const busy of slow){assert.equal(change(steady(1.9),{busy}),undefined,JSON.stringify(busy));const at=change(steady(.6),{busy});assert.ok(at>=8&&at<=13,JSON.stringify(busy)+': '+at+' s');}
  // At the start as well: what has piled up by the first look is no speed.
  const at=change(steady(1.05),{busy:[[0,1.4]]});assert.ok(at<=10,at+' s');
  // The time passes all the same. Three seconds without work are enough to know the line.
  const late=change(steady(1.05),{busy:[[0,1.9],[2.1,4.8],[5.1,7.3]]});assert.ok(late<=11.5,late+' s');
  // One break in the line while it is building: after it the line gets three seconds to show what it can do.
  for(const [speed,from,to,...spell] of [[2,2,9,.5,2.5],[2,3,12,1.5,3.5],[2.5,2,10,.5,3.5],[2.5,3,9,.5,3.5],[3,3,9,.5,3.5]])assert.equal(change(t=>t>=from&&t<to?0:speed,{busy:[spell]}),undefined,`${speed} MB a second, nothing from ${from} to ${to} s, busy from ${spell.join(' to ')} s`);
});
test('in a tab in the background browsers look less often, which does not mean that the computer is busy',()=>{
  // Safari: the longer it is hidden the longer it takes. Somebody has gone elsewhere after three seconds, because it takes so long.
  const behind=speed=>{const watch=createWatch();for(let t=0;t<40;t+=t<3?.5:Math.max(1,t-3)){const got=Math.min(BYTES.every+BYTES.high,speed*t*1e6);if(watch(t*1000,Math.min(got,BYTES.every),Math.max(0,got-BYTES.every),0,t>3))return t;}};
  for(const speed of [.3,.6,.9])assert.ok(behind(speed)<20,`${speed} MB a second: ${behind(speed)} s`);assert.equal(behind(2.5),undefined);
});
test('a slow line is known by what comes over it, not by its best moments',()=>{
  // Networks that let the first megabytes through quickly: phones, hotels, some cables.
  for(const [quick,then] of [[1,.8],[3,.5],[8,.4],[12,.6]]){let got=0;const at=change(()=>{const n=got<quick?8:then;got+=n/10;return n;});assert.ok(at>=8&&at<14,`${quick} MB at once, then ${then} MB a second: ${at} s`);}
  // Three seconds of 1.9 MB, then nothing for four.
  const at=change(t=>t%7<3?1.9:0);assert.ok(at>=8&&at<20,at+' s');
  // Three seconds of 2.6 MB, then nothing for eight. One such break is forgiven, but not one after the other.
  const long=change(t=>t%11<3?2.6:0);assert.ok(long>20&&long<24,long+' s');
  // A day later: what every level needs is in the browser's memory and comes at once.
  const day=stored=>{const watch=createWatch();for(let t=0;t<30;t+=.5){const own=t*.9e6,every=t<1?0:BYTES.every;if(watch(t*1000,every,own,stored?every:0))return t;}};
  assert.ok(day(true)<9,day(true)+' s');assert.equal(day(false),undefined,'that is why the loader tells it');
});
test('a line that gets slow on the way changes as well, as long as that saves a good part of the wait',()=>{
  const later=change(t=>t<3?4:.2);assert.ok(later>8&&later<16,later+' s');
  assert.equal(change(t=>t<4?8:.1),undefined,'three quarters of High are here');
  // The second visit after a change: what every level needs is in the browser's memory, the rest of High is not.
  const again=change(steady(.25),{here:BYTES.every});assert.ok(again<=8,again+' s');
  // A hidden page is asked once a second at most, and once a minute later on: then nothing can be told.
  assert.equal(change(steady(.25),{step:1}),8);assert.equal(change(steady(.25),{step:60}),undefined);
});

// ---- the loader
const soon=()=>new Promise(done=>setTimeout(done,5));
/** Stands in for the network. asked: every request, with what the test does to its answer. */
async function online(play) {
  const {fetch}=globalThis,asked=[];
  globalThis.fetch=(path,{signal,priority})=>new Promise((answer,fail)=>{
    let body;const one={path,priority,over:false,reply:(status=200)=>answer(new Response(new ReadableStream({start(c){body=c;}}),{status,headers:{'content-length':'100'}})),
      send:data=>body.enqueue(typeof data==='string'?new TextEncoder().encode(data):data),end:()=>body.close()};
    signal.addEventListener('abort',()=>{one.over=true;fail(signal.reason);try{body?.error(signal.reason);}catch{}});asked.push(one);
  });
  try{await play(asked);}finally{globalThis.fetch=fetch;}
}
const text=c=>'"'+c.repeat(98)+'"',paths=list=>list.map(o=>o.path);

test('when the level changes on the way, what both levels need keeps coming and is not asked for twice',()=>online(async asked=>{
  const line=createLine(),old=createAssets('',{line}),jobs=[old.texture('textures/sky.avif'),old.json('a.json'),old.json('b.json'),old.json('c.json')];await soon();
  assert.deepEqual(paths(asked),['a.json','b.json','c.json','textures/sky.avif'],'what both need goes first');
  assert.ok(asked.every(o=>o.priority==='low'),'the pictures of the menu come before the ridge');
  for(const o of asked)o.reply();await soon();const [a,b,c,sky]=asked;
  a.send(text('a').slice(0,40));b.send(text('b'));b.end();await soon();assert.equal(await jobs[2],'b'.repeat(98));
  old.stop();await soon();assert.deepEqual(asked.map(o=>o.over),[false,false,false,true],'only what High alone needs is stopped');
  const next=createAssets('',{line,scale:.5}),seen=[];next.onprogress=v=>seen.push(v);
  const again=[next.texture('textures/sky.avif'),next.json('a.json'),next.json('b.json'),next.json('c.json')];again[0].catch(()=>{});await soon();
  assert.deepEqual(paths(asked).slice(4),['textures/half/sky.avif']);assert.ok(seen.at(-1)>=.3,'the bar knows what has come: '+seen.at(-1));
  a.send(text('a').slice(40));a.end();c.send(text('c'));c.end();
  assert.deepEqual(await Promise.all(again.slice(1)),['a','b','c'].map(k=>k.repeat(98)));
  assert.deepEqual((await Promise.allSettled(jobs)).map(j=>j.status),['rejected','rejected','fulfilled','rejected'],'the old ridge gets nothing any more');
  assert.equal(sky.over,true);
}));
test('a model that is just being unpacked when the ridge is given up is not built for nobody',()=>online(async asked=>{
  const Unpack=globalThis.DecompressionStream,old=createAssets(''),job=old.pack('a.rrm');await soon();
  globalThis.DecompressionStream=class extends Unpack{constructor(kind){super(kind);old.stop();}};
  try{
    const zipped=await new Response(new Blob(['this is no model']).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    asked[0].reply();await soon();asked[0].send(new Uint8Array(zipped));asked[0].end();
    await assert.rejects(job,/abort/,'it would say that this is no model, had it tried to build it');
  }finally{globalThis.DecompressionStream=Unpack;}
}));
test('a file that was given up as the level changed gets new tries, and at the end of the game nothing keeps coming',()=>online(async asked=>{
  const line=createLine(),old=createAssets('',{line}),lost=old.json('a.json');await soon();old.stop();
  const next=createAssets('',{line}),job=next.json('a.json');await soon();assert.equal(asked.length,1);
  asked[0].reply(404);await assert.rejects(lost);await soon();assert.equal(asked.length,2);
  asked[1].reply();await soon();asked[1].send(text('a'));asked[1].end();assert.equal(await job,'a'.repeat(98));
  const more=[next.json('b.json'),next.json('c.json')];await soon();next.stop();line.stop();
  assert.ok((await Promise.allSettled(more)).every(j=>j.status==='rejected'));assert.deepEqual(asked.slice(2).map(o=>o.over),[true,true]);
}));
test('Balanced gives way to nobody: there everything comes in the order it is asked for, and the bar moves evenly',()=>online(async asked=>{
  const names=['textures/a.avif','b.rrm','textures/c.avif','d.json'];
  for(const [scale,order] of [[.5,names.map(n=>n.replace('textures/','textures/half/'))],[1,['b.rrm','d.json','textures/a.avif','textures/c.avif']]]){
    const from=asked.length,a=createAssets('',{scale,lanes:1});for(const n of names)(n.endsWith('.avif')?a.texture(n):n.endsWith('.rrm')?a.pack(n):a.json(n)).catch(()=>{});
    await soon();for(let i=from;i<from+4;i++){asked[i].reply();await soon();asked[i].end();await soon();}
    assert.deepEqual(paths(asked).slice(from),order);a.stop();
  }
}));
test('a request that hangs is made anew for the next ridge, and one that is only slow is not',()=>online(async asked=>{
  let now=1e5;performance.now=()=>now;const wait=(ridge,s)=>{for(let i=0;i<s*2;i++)ridge.slow(now+=500);};
  try{
    const line=createLine(),old=createAssets('',{line}),jobs=['a.json','b.json'].map(n=>old.json(n));for(const j of jobs)j.catch(()=>{});await soon();const [a,b]=asked;a.reply();b.reply();await soon();
    // For six seconds only b gets something.
    wait(old,6);b.send(text('b').slice(0,40));await soon();old.stop();
    const next=createAssets('',{line}),again=['a.json','b.json'].map(n=>next.json(n));await soon();assert.deepEqual([a.over,b.over],[true,false]);assert.deepEqual(paths(asked).slice(2),['a.json']);
    wait(next,4);next.stop();const last=createAssets('',{line}),end=['a.json','b.json'].map(n=>last.json(n));await soon();assert.equal(asked.length,3,'four seconds may be a break in the line');
    asked[2].reply();await soon();asked[2].send(text('a'));asked[2].end();b.send(text('b').slice(40));b.end();
    assert.deepEqual(await Promise.all(end),['a','b'].map(c=>c.repeat(98)));assert.ok((await Promise.allSettled(again)).every(j=>j.status==='rejected'));
  }finally{delete performance.now;}
}));
test('a computer that was too busy to listen takes no file for one that hangs',()=>online(async asked=>{
  let now=1e4;performance.now=()=>now;const line=createLine(),jobs=[];let ridge=createAssets('',{line});const ask=()=>{const job=ridge.json('a.json');job.catch(()=>{});jobs.push(job);};ask();await soon();asked[0].reply();
  for(let i=0;i<4;i++)ridge.slow(now+=500);
  // Eight seconds of building. Somebody picks the other level before the page has looked at anything, or just after.
  try{for(const looked of [false,true]){now+=8000;if(looked)ridge.slow(now);ridge.stop();ridge=createAssets('',{line});ask();await soon();assert.equal(asked.length,1,looked?'just after':'before');}}finally{delete performance.now;}
  ridge.stop();line.stop();
}));
test('once the ridge stands, nothing of its files is kept',()=>online(async asked=>{
  const line=createLine(),a=createAssets('',{line}),job=a.json('a.json'),f=line.file('a.json',true);await soon();asked[0].reply();await soon();asked[0].send(text('a'));asked[0].end();await job;
  assert.ok(f.job,'until then the next ridge could take it over');a.settle();assert.equal(f.job,null,'its bytes are let go');
  const next=line.file('a.json',true);assert.deepEqual([next.job,next.done,next.got],[null,false,0],'and a ridge that comes later starts from nothing');
}));
test('what waits for its turn is never asked for after the ridge has been given up',()=>online(async asked=>{
  const old=createAssets(''),jobs=Array.from({length:60},(_,i)=>old.texture(`textures/${i}.avif`));await soon();assert.equal(asked.length,8);old.stop();
  assert.ok((await Promise.allSettled(jobs)).every(j=>j.status==='rejected'));assert.equal(asked.length,8);assert.ok(asked.every(o=>o.over));
}));
test('only High can be too much for a line, and what the browser had already is no speed',()=>online(async asked=>{
  // A byte every half second.
  const slow=async o=>{const n=asked.length,a=createAssets('',o);a.texture('textures/sky.avif').catch(()=>{});await soon();asked[n].reply();for(let t=0;t<20000;t+=500){asked[n].send('x');await soon();if(a.slow(t)){a.stop();return t;}}a.stop();};
  assert.equal(await slow({}),8000);assert.equal(await slow({scale:.5}),undefined,'Balanced');assert.equal(await slow({limit:.5}),undefined,'High without packed textures loads the half-size files');
  const {getEntriesByName}=performance;globalThis.document={hidden:true};
  try{
    for(const [sent,count] of [[0,0],[300,0],[4e5+300,4e5]]){
      performance.getEntriesByName=()=>[{transferSize:sent,encodedBodySize:4e5}];const n=asked.length,seen=[],a=createAssets('',{watch:(...x)=>{seen.push(x);}});a.json('a.json').catch(()=>{});await soon();
      asked[n].reply();await soon();asked[n].send('x'.repeat(4e5));asked[n].end();await soon();a.slow(1);const [,every,own,stored,hidden]=seen[0];assert.deepEqual([every,own,every-stored,hidden],[4e5,0,count,true],sent+' bytes over the line');
    }
  }finally{performance.getEntriesByName=getEntriesByName;delete globalThis.document;}
}));
