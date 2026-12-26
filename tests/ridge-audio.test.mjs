import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createAudio,createRumble,TRACKS} from '../app/ridge-rivals/audio.mjs';
import {newRun} from '../app/ridge-rivals/race.mjs';
import {CHAIN} from '../app/ridge-rivals/tricks.mjs';

// A stand-in for the browser's sound that only takes notes. Time moves by hand.
// The standalone copy keeps its published files in docs instead of public.
const folder=[new URL('../public/ridge-rivals/audio/',import.meta.url),new URL('../docs/audio/',import.meta.url)].find(u=>existsSync(u));
function stage() {
  const seen={now:0,shots:[],calls:0,loops:0,open:0,echoes:[],rolling:[]};
  const param=value=>({value,setTargetAtTime(v){seen.calls++;this.value=v;}});
  const node=()=>({gain:param(1),pan:param(0),frequency:param(0),Q:param(1),delayTime:param(0),threshold:param(0),knee:param(0),ratio:param(1),attack:param(0),release:param(0),
    connect(to){this.to=to;return to;},disconnect(){}});
  class Sound {
    state='running';destination=node();get currentTime(){return seen.now;}
    createGain(){return node();}createStereoPanner(){return node();}createBiquadFilter(){return node();}createDelay(){const n=node();seen.echoes.push(n.delayTime);return n;}createDynamicsCompressor(){return node();}
    createBufferSource(){const s=Object.assign(node(),{playbackRate:param(1),start(at){if(s.loop){seen.loops++;seen.rolling.push({name:s.buffer.name,level:s.to.gain,through:s.to.to});}else seen.shots.push({name:s.buffer.name,at,rate:s.playbackRate.value,level:s.to.gain.value,end:at+s.buffer.duration/s.playbackRate.value});},stop(at){const q=seen.shots.at(-1);if(q&&!s.loop)q.end=Math.min(q.end,at);}});return s;}
    async decodeAudioData(data){return {name:data.name,duration:TRACKS.some(t=>t.id===data.name)?105:1};}
    async resume(){}async close(){this.state='closed';}
  }
  globalThis.window={AudioContext:Sound};
  globalThis.document={hidden:false,addEventListener(){seen.open++;},removeEventListener(){seen.open--;}};
  globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>({name:String(url).split('/').pop().replace(/\.\w+$/,'')})});
  return seen;
}
const settle=()=>new Promise(r=>setTimeout(r,5));
async function race(solo=false,track=0) {
  const seen=stage(),audio=createAudio('/audio/'),riders=newRun();
  audio.selectTrack(track);audio.unlock();await settle();
  const frame=(phase='race',dt=1/60)=>{seen.now+=dt;audio.update(riders,phase,solo,0);};
  frame();seen.shots.length=0;
  return {seen,audio,riders,frame,names:()=>seen.shots.map(s=>s.name)};
}
const jump=(r,ids)=>{Object.assign(r,{air:.5,from:r.s-10,to:r.s+10,speed:16,flown:.5});for(const id of ids){r.list.push({id,n:1,hold:0});r.count++;}};
const land=(r,note)=>{r.airs.push({grade:'Landed',points:2000,names:[],named:[],tricks:r.list.length,air:.95,hop:false,judged:false,chain:r.chain,list:r.list.map(e=>e.id),...note});if(note?.grade!=='Crash')r.chain+=r.list.length;r.list=[];r.air=0;};

test('every sound the game asks for is there, and the new ones are small',()=>{
  const code=readFileSync(new URL('../app/ridge-rivals/audio.mjs',import.meta.url),'utf8'),names=[...new Set([...code.match(/const rolling = \[(.*?)\]/)[1].matchAll(/'(\w+)'/g),...code.match(/const effects = \[(.*?)\]/)[1].matchAll(/'(\w+)'/g)].map(m=>m[1]))];
  assert.ok(names.length>=16);
  for(const n of names)assert.ok(existsSync(new URL(n+'.wav',folder)),n);
  for(const t of TRACKS)assert.ok(existsSync(new URL(t.id+'.mp3',folder)),t.id);
  const size=['wood','glass','shine','thump','push','catch','tumble','cheer'].reduce((n,f)=>n+readFileSync(new URL(f+'.wav',folder)).length,0);
  assert.ok(size<700000,'new sounds together: '+size);
});
test('the five songs load on demand and skip in a circle, including the two rider songs',async()=>{
  const seen=stage(),audio=createAudio('/audio/'),asked=[],realFetch=globalThis.fetch;
  globalThis.fetch=(url,opts)=>{if(url.endsWith('.mp3'))asked.push(url);return realFetch(url,opts);};
  assert.deepEqual(TRACKS.map(t=>t.id),['low-gravity','neon-summit','high-line','full-send','sparkle-crown']);
  audio.selectTrack(3);assert.equal(asked.length,0);
  audio.unlock();await settle();
  assert.equal(audio.trackState(),'Playing');
  assert.deepEqual(asked,['/audio/full-send.mp3']);
  const first=seen.rolling.find(q=>q.name==='full-send');
  assert.equal(first.level.value,TRACKS[3].level);
  assert.equal(audio.nextTrack(),4);assert.equal(audio.trackState(),'Loading…');
  assert.equal(first.level.value,TRACKS[3].level,'first song continues during the next download');
  await settle();assert.equal(first.level.value,0);
  assert.equal(seen.rolling.at(-1).name,'sparkle-crown');
  assert.equal(audio.nextTrack(),0);await settle();assert.equal(seen.rolling.at(-1).name,'low-gravity');
  assert.equal(audio.selectTrack(99),0);assert.equal(asked.length,3);
  audio.dispose();
});
test('muted music stays off the network and paused previews respect tab visibility',async()=>{
  const seen=stage(),audio=createAudio('/audio/'),asked=[],realFetch=globalThis.fetch;
  globalThis.fetch=(url,opts)=>{if(url.endsWith('.mp3'))asked.push(url);return realFetch(url,opts);};
  audio.levels(.8,0);audio.unlock();audio.selectTrack(4);await settle();
  assert.equal(audio.trackState(),'Muted');assert.deepEqual(asked,[]);
  audio.levels(.8,.5);await settle();assert.deepEqual(asked,['/audio/sparkle-crown.mp3']);
  const master=seen.rolling.at(-1).through.to.to;
  audio.update(newRun(),'paused',true,0);assert.equal(master.gain.value,0);
  audio.preview(true);assert.ok(master.gain.value>0);
  document.hidden=true;audio.preview(true);assert.equal(master.gain.value,0);
  document.hidden=false;audio.preview(false);assert.equal(master.gain.value,0);
  audio.dispose();
});
test('a superseded song cannot start after a quick second choice',async()=>{
  const seen=stage(),audio=createAudio('/audio/'),normal=globalThis.fetch;
  let finish;
  globalThis.fetch=(url,options)=>url.endsWith('full-send.mp3')?
    new Promise(resolve=>{finish=()=>resolve(normal(url,options));}):normal(url,options);
  audio.selectTrack(3);audio.unlock();audio.selectTrack(4);
  await settle();finish();await settle();
  assert.equal(audio.trackIndex(),4);assert.equal(audio.trackState(),'Playing');
  assert.deepEqual(seen.rolling.filter(q=>TRACKS.some(t=>q.name===t.id)).map(q=>q.name),['sparkle-crown']);
  audio.dispose();
});
test('nothing is scheduled while nothing changes',async()=>{
  const {seen,riders,frame}=await race();
  for(const r of riders)Object.assign(r,{speed:15,gas:1});
  for(let i=0;i<30;i++)frame();
  const calls=seen.calls;for(let i=0;i<600;i++)frame();
  assert.equal(seen.calls,calls);assert.equal(seen.shots.length,0);
  frame('paused');const paused=seen.calls;for(let i=0;i<300;i++)frame('paused');assert.equal(seen.calls,paused);
});
test('each new trick answers with a higher note of the track\'s own scale',async()=>{
  for(let track=0;track<TRACKS.length;track++){
    const {seen,riders:[r],frame}=await race(false,track);r.s=100;
    jump(r,[]);frame();seen.shots.length=0;let last=0;
    for(const id of [0,2,4,6]){
      r.list.push({id,n:1,hold:0});r.count++;const from=seen.shots.length;frame();
      const top=Math.max(...seen.shots.slice(from).filter(s=>s.name==='wood').map(s=>s.rate));
      assert.ok(top>last);last=top;
      for(const s of seen.shots.slice(from).filter(s=>s.name==='wood'||s.name==='glass')){
        const step=(12*Math.log2(s.rate)-TRACKS[track].root)%12;
        assert.ok([0,2,4,7,9].some(n=>Math.abs(((step-n+18)%12)-6)<.01),'off the scale: '+step);
      }
    }
    // The same trick held for another turn says so too.
    const n=seen.shots.length;r.list[0].n=2;frame();assert.equal(seen.shots.length,n+1);frame();assert.equal(seen.shots.length,n+1);
  }
});
test('air rushes past in flips and spins, faster turns sound higher, and it is still on the ground',async()=>{
  const {seen,riders:[r],frame}=await race(),rush=seen.rolling.find(q=>q.name==='air'&&q.through.type==='bandpass');
  Object.assign(r,{s:100,speed:16});frame();assert.equal(rush.level.value,0);
  Object.assign(r,{air:.3,from:90,to:120,flown:.5});frame();assert.equal(rush.level.value,0,'no turn, no rush');
  const hear=turn=>{Object.assign(r,{flipV:0,spinV:0,flip:0,spin:0},turn);frame();return [rush.level.value,rush.through.frequency.value];};
  for(const way of ['flip','spin']){
    const slow=hear({[way+'V']:.5}),fast=hear({[way+'V']:-1.3}),over=hear({[way+'V']:-1.3,[way]:.5});
    assert.ok(slow[0]>.1&&fast[0]>slow[0]&&fast[1]>slow[1]+200,way);assert.ok(over[0]>1.5*fast[0],'one gust each time around');
  }
  Object.assign(r,{air:0});frame();assert.equal(rush.level.value,0);
});
test('the echo of the very first big jump is in time with the music',async()=>{
  for(let track=0;track<TRACKS.length;track++){
    // The first picture of a jump can still say that nobody has flown yet.
    const {seen,riders:[r],frame}=await race(false,track);Object.assign(r,{s:100,speed:16});frame();Object.assign(r,{air:.001,from:100,to:135,flown:0});frame();Object.assign(r,{air:.2,s:107,flown:.4});frame();
    assert.ok(Math.abs(seen.echoes[0].value-45/TRACKS[track].bpm)<1e-9,'echo after '+seen.echoes[0].value);
  }
});
test('a long combo never climbs out of the ears',async()=>{
  for(let track=0;track<TRACKS.length;track++){
    const {seen,riders:[r],frame}=await race(false,track);r.s=100;const top=[];
    for(let k=0;k<24;k++){for(const id of [0,2,3,4,6,7,11]){if(!r.air)jump(r,[id]);else{r.list.push({id,n:1,hold:0});r.count++;}const from=seen.shots.length;frame();top.push(...seen.shots.slice(from).filter(s=>s.name==='wood').map(s=>1046.5*s.rate));}land(r);frame();}
    assert.ok(Math.max(...top)<2100,'highest note '+Math.max(...top));assert.ok(Math.min(...top)>240,'lowest note '+Math.min(...top));
  }
});
test('every grade has a sound of its own, once, and a crash has no chord',async()=>{
  const shapes=new Set();
  for(const grade of ['Perfect','Clean','Landed','Sketchy','Crash']){
    const {seen,riders:[r],frame,names}=await race();r.s=100;jump(r,[0,2]);frame();seen.shots.length=0;
    land(r,{grade,points:grade==='Crash'?0:3000});frame();
    const heard=names();assert.equal(heard.filter(n=>n==='landing').length,1);assert.equal(heard.filter(n=>n==='tumble').length,grade==='Crash'?1:0);
    if(grade==='Crash')assert.ok(!heard.includes('wood')&&!heard.includes('shine'));
    shapes.add(seen.shots.map(s=>s.name+':'+Math.round(12*Math.log2(s.rate))).slice(2).join());
    const n=heard.length;for(let i=0;i<20;i++)frame();assert.equal(names().length,n,'heard only once');
  }
  assert.equal(shapes.size,5);
});
test('a fading combo ticks a few times, then says goodbye. After a crash it is silent',async()=>{
  const {seen,riders:[r],frame,names}=await race();Object.assign(r,{s:100,next:1,speed:15,chain:9,chainT:CHAIN});frame();seen.shots.length=0;
  while(r.chainT){r.chainT=Math.max(0,r.chainT-1/60);if(!r.chainT)r.chain=0;frame();}
  const at=seen.shots.filter(s=>s.name==='catch').map(s=>s.at),ticks=at.length;assert.ok(ticks>=3&&ticks<=7,'ticks '+ticks);
  // On the beat: the gaps are whole numbers of half beats, give or take a frame, and none comes in between.
  const half=30/TRACKS[0].bpm;for(let i=1;i<at.length;i++){const gap=(at[i]-at[i-1])/half;assert.ok(gap>.9&&Math.abs(gap-Math.round(gap))<.1,'gap '+gap);}assert.ok(names().filter(n=>n==='glass').length>=3);
  const other=await race();const q=other.riders[0];q.s=100;q.chain=9;q.chainT=2;jump(q,[1]);other.frame();land(q,{grade:'Crash',points:0});q.chain=0;q.chainT=0;other.seen.shots.length=0;other.frame();
  assert.ok(!other.names().includes('glass'));
});
test('no warning when the next ramp comes in time, but one in a jump without a trick',async()=>{
  const {riders:[r],frame,names}=await race();Object.assign(r,{s:175,next:1,speed:15,chain:9,chainT:1.5});
  for(let i=0;i<40;i++){r.chainT-=1/60;frame();}assert.ok(!names().includes('catch'));
  Object.assign(r,{air:.01,from:186,to:201,flown:.1});for(let i=0;i<50;i++){r.air+=.018;frame();}assert.ok(names().includes('catch'));
  const calm=await race(),q=calm.riders[0];Object.assign(q,{s:100,next:1,speed:15,chain:9});jump(q,[1]);q.air=.01;for(let i=0;i<50;i++){q.air+=.018;calm.frame();}assert.ok(!calm.names().includes('catch'));
});
test('the end of a match: a fanfare for the winner, more for a best run, a kind word for the loser, prizes on request',async()=>{
  const count=async(how,phase='results')=>{const {seen,audio,riders,names}=await race(true);seen.shots.length=0;if(how)audio.ending(how);audio.update(riders,phase,true,0);const n=names();for(let i=0;i<9;i++)audio.update(riders,phase,true,0);assert.equal(names().length,n.length,'once');return n;};
  const lost=await count({won:false}),won=await count({won:true}),best=await count({won:true,best:true});
  assert.ok(won.length>lost.length&&best.length>won.length);assert.ok(lost.includes('cheer'));assert.ok(won.includes('thump')&&!lost.includes('thump'));assert.deepEqual(await count(null),lost);
  assert.ok((await count({best:true},'swap')).length>(await count(null,'swap')).length);
  const {audio,names}=await race();audio.star(1);assert.ok(names().length>=6);audio.star(7);
});
test('the CPU is heard, but does not celebrate',async()=>{
  const {riders:[,r],frame,names}=await race(true);r.s=100;r.chain=9;jump(r,[0,2]);frame();land(r,{grade:'Perfect',points:9000});frame();
  assert.ok(names().includes('landing'));assert.ok(!names().includes('shine'));
});
test('new riders start with clean ears, also after a pause',async()=>{
  const {seen,audio,riders,frame,names}=await race();riders[0].s=100;riders[0].chain=9;jump(riders[0],[0,2,4]);frame();land(riders[0]);frame();
  const next=newRun('Preston',2);seen.now+=1;audio.update(next,'swap',false,0);seen.now+=1;audio.update(next,'paused',false,3);audio.update(next,'countdown',false,3);seen.shots.length=0;
  audio.update(next,'race',false,0);assert.ok(!names().includes('glass'),'the old combo says nothing in the new run');seen.shots.length=0;
  audio.update(next,'race',false,0);assert.deepEqual(names(),[]);
  jump(next[0],[0]);audio.update(next,'race',false,0);assert.ok(names().includes('push')&&names().includes('wood'));
});
test('nothing piles up while the browser holds the sound back',async()=>{
  const seen=stage(),audio=createAudio('/audio/'),riders=newRun(),made=[],Real=window.AudioContext;window.AudioContext=class extends Real{constructor(){super();this.state='suspended';made.push(this);}};
  audio.unlock();await settle();
  for(let k=0;k<50;k++){jump(riders[0],[k%13]);audio.update(riders,'race',false,0);land(riders[0]);audio.update(riders,'race',false,0);}
  assert.ok(seen.shots.length<=5,'waiting: '+seen.shots.length);assert.deepEqual(made.map(c=>c.state),['suspended']);
});
test('leaving closes the sound and lets go of the page',async()=>{
  const {seen,audio,frame}=await race();assert.equal(seen.open,1);audio.dispose();assert.equal(seen.open,0);const n=seen.calls;frame();assert.equal(seen.calls,n);
});

test('controllers bump on a landing, more on a crash, and rest in the menu',()=>{
  const felt=[],pads=[null,{vibrationActuator:{playEffect:(kind,how)=>{felt.push({kind,...how});return Promise.reject(new Error('busy'));}}}];
  const rumble=createRumble({getGamepads:()=>pads}),riders=newRun(),ids=['wasd','pad1'],[a,b]=riders;
  const drop=(r,note)=>{r.airs.push({grade:'Landed',air:.9,...note});};
  rumble(riders,ids,'race');assert.equal(felt.length,0);
  drop(b);rumble(riders,ids,'race');rumble(riders,ids,'race');assert.equal(felt.length,1);
  drop(b,{air:2.2});rumble(riders,ids,'race');assert.ok(felt[1].strongMagnitude>felt[0].strongMagnitude);assert.ok(felt[1].strongMagnitude<.5);
  drop(b,{grade:'Crash'});rumble(riders,ids,'race');assert.ok(felt[2].strongMagnitude>felt[1].strongMagnitude&&felt[2].duration>felt[1].duration);
  drop(a);rumble(riders,ids,'race');assert.equal(felt.length,3,'a keyboard does not rumble');
  drop(b);rumble(riders,ids,'paused');rumble(riders,ids,'race');assert.equal(felt.length,3,'nothing outside the race, and nothing late');
  rumble(newRun(),ids,'race');assert.equal(felt.length,3);
  for(const source of [{},{getGamepads(){throw new Error('blocked');}},{getGamepads:()=>[]},{getGamepads:()=>[{},{}]}]){const q=createRumble(source),r=newRun();q(r,['pad0','pad1'],'race');drop(r[0]);q(r,['pad0','pad1'],'race');}
});
