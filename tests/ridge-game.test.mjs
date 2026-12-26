import assert from 'node:assert/strict';
import test from 'node:test';
import {advance,clamp,EMPTY,LIPS,newRun} from '../app/ridge-rivals/race.mjs';
import {STYLES} from '../app/ridge-rivals/tricks.mjs';
import {answers,BUTTONS,columns,createDisplay,LESSONS,mount,remember} from '../app/ridge-rivals/game.mjs';

// ---- what the race display says. Elements that remember only their classes and words are enough for it.
const MANY={'.rr-line':8,'.rr-side':2,'.rr-track i':2,'[data-touch]':0};
function element() {
  const on=new Set(),kids={},all=s=>kids[s]??=Array.from({length:MANY[s]??1},element);
  return {on,style:{},dataset:{},innerHTML:'',textContent:'',get children(){return all('child').concat(all('child 2'));},classList:{toggle:(n,v)=>v?on.add(n):on.delete(n)},
    querySelectorAll:all,querySelector:s=>all(s)[0],animate:()=>({cancel(){}}),getAnimations:()=>[],getBoundingClientRect:()=>({left:0,top:0,width:0,height:0})};
}
/** One run with Easy. play(r) gives what is pressed. Tells how long each hint stood on the ground and in hops: [{text,s,long}]. */
function hints(play) {
  const ui=element(),riders=newRun(),r=riders[0],list=[],real=performance.now;let now=0,shown=null;
  const race={riders,runs:[],run:1,clock:0,countdown:0,hold:0,view:{live:true,progress:1},goal:'Points',solo:true,slots:[0],best:{Preston:{},Yuki:{}},song:'',star(){},keys:()=>BUTTONS.wasd,touch:()=>false,pupil:()=>'one'};
  globalThis.matchMedia=()=>({matches:false});performance.now=()=>now;
  try{
    const display=createDisplay(ui,race);display.build();const row=ui.querySelector('.rr-player').querySelector('.rr-hint');
    for(let i=0;r.raw===null&&i<120*90;i++){
      advance(r,{...EMPTY,gas:1,steer:clamp(-r.x),...play(r)},1/120,race.clock);race.clock+=1/120;now+=1000/120;if(i%4)continue;
      display.draw(now);const text=row.on.has('on')&&(!r.air||r.lip<0)?row.innerHTML.replace(/<.*?>/g,''):'';
      if(text!==shown?.text){shown=text?{text,s:r.s,long:0}:null;if(shown)list.push(shown);}else if(shown)shown.long+=1/30;
    }
  }finally{performance.now=real;delete globalThis.matchMedia;}
  return list;
}
// Pushes at every ramp, flips once in every jump, and with hops saves the combo by one with a trick where there is room.
const rider=(more={})=>r=>{const lip=LIPS[r.next],far=lip?(lip.s-r.s)/Math.max(6,r.speed):99,t=r.flown;
  return r.air?r.lip<0?{jump:t>.1&&t<.2}:{flip:t>.2&&t<.3?1:0,...more.air?.(t)}:{jump:far<.5||more.hops&&r.chainT>0&&r.chainT<2.2&&far>1.3&&r.load<.95};};

test('between two jumps there is time to read the next lesson',()=>{
  const seen=hints(rider()).filter(h=>h.s>150&&h.s<240&&/spin/.test(h.text));
  assert.ok(seen.length>=2,'the spin is taught before the third and the fourth jump');
  for(const h of seen)assert.ok(h.long>.45,`"${h.text}" at ${Math.round(h.s)} m stood for ${h.long.toFixed(2)} s`);
});
test('everybody hears of the finale, also who hops there to save a combo',()=>{
  for(const hops of [false,true]){
    const long=Math.max(0,...hints(rider({hops,air:t=>({jump:t>.3&&t<.4||t>.6&&t<.7})})).filter(h=>/^Last 3 jumps/.test(h.text)).map(h=>h.long));
    assert.ok(long>.75,`the hint stood for ${long.toFixed(2)} s ${hops?'with':'without'} hops`);
  }
});
test('at the line the time of the run stands alone: what went wrong on the last jump is told before, not beside it',()=>{
  const ui=element(),riders=newRun('Preston',1,[false,false]),r=riders[0],real=performance.now;let now=0,told=0,done=0,both=0;
  const race={riders,runs:[],run:1,clock:0,countdown:0,hold:0,view:{live:true,progress:1},goal:'Points',solo:true,slots:[0],best:{Preston:{},Yuki:{}},song:'',star(){},keys:()=>BUTTONS.wasd,touch:()=>false,pupil:()=>'one'};
  globalThis.matchMedia=()=>({matches:false});performance.now=()=>now;
  try{
    const display=createDisplay(ui,race);display.build();const row=ui.querySelector('.rr-player'),hint=row.querySelector('.rr-hint'),end=row.querySelector('.rr-done');
    // By hand, a backflip on the last jump that is let go a little too early. Then three seconds behind the line.
    for(let i=0,rest=0;rest<360&&i<120*90;i++){
      advance(r,{...EMPTY,gas:1,steer:clamp(-r.x),flip:r.lip===LIPS.length-1&&r.flown>.1&&r.flip<.66?1:0},1/120,race.clock);race.clock+=1/120;now+=1000/120;if(r.raw!==null)rest++;if(i%4)continue;
      display.draw(now);const h=hint.on.has('on'),e=end.on.has('on');if(h&&!e&&/Hold longer/.test(hint.innerHTML))told+=1/30;if(e)done+=1/30;if(h&&e)both+=1/30;
    }
  }finally{performance.now=real;delete globalThis.matchMedia;}
  assert.equal(r.airs.at(-1).grade,'Sketchy');assert.ok(told>.5,`the reason stood for ${told.toFixed(2)} s`);assert.ok(done>1,`the time stood for ${done.toFixed(2)} s`);
  assert.equal(both,0,`both in one row for ${both.toFixed(2)} s`);
});

test('while the graphics are built anew the race display shows the same number as the menu',()=>{
  const ui=element(),view={live:false,progress:.1},race={riders:newRun(),runs:[],run:1,clock:0,countdown:0,hold:0,view,loading:()=>'64%',goal:'Points',solo:true,slots:[0],best:{Preston:{},Yuki:{}},song:'',star(){},keys:()=>BUTTONS.wasd,touch:()=>false,pupil:()=>'one'};
  globalThis.matchMedia=()=>({matches:false});
  try{
    const display=createDisplay(ui,race);display.build();const count=()=>{display.draw(0);return ui.querySelector('.rr-player').querySelector('.rr-count').textContent;};
    assert.equal(count(),'64%');view.progress=1;assert.equal(count(),'…');view.live=true;race.hold=2.4;assert.equal(count(),'3');
  }finally{delete globalThis.matchMedia;}
});

// ---- the names of the buttons
const caps=text=>[...text.matchAll(/<kbd>(.*?)<\/kbd>/g)].map(m=>m[1]);
test('a lesson names the buttons as they are written at that moment, and a hop is taught like a jump: hold, then let go',()=>{
  const ground={air:0,load:0,easy:true},fly={...ground,air:.2};
  assert.deepEqual([LESSONS.flip(BUTTONS.touch,ground),LESSONS.trick(BUTTONS.touch,ground)].map(caps),[['Brake'],['Jump']]);
  assert.deepEqual([LESSONS.flip(BUTTONS.touch,fly),LESSONS.trick(BUTTONS.touch,fly)].map(caps),[['Backflip'],['Trick']]);
  assert.deepEqual([LESSONS.flip(BUTTONS.wasd,ground),LESSONS.trick(BUTTONS.xbox,ground)].map(caps),[['S'],['A']]);
  assert.match(LESSONS.combo(BUTTONS.wasd,ground),/^Hold .*hop/);assert.match(LESSONS.combo(BUTTONS.wasd,{...ground,load:.5}),/^Let go/);
});
test('the guide finds a button for every style move on every device, and a Switch controller has its letters elsewhere',()=>{
  for(const racer of [false,true]){
    const found=answers(racer);for(const device of ['wasd','arrows','xbox','ps','switch'])for(const id of STYLES)assert.ok(found[device][id]?.length,`${device} ${racer?'Racer ':''}${id}`);
    // The same places on both: where an Xbox controller says A, B, X, Y, this one says B, A, Y, X.
    const swap={A:'B',B:'A',X:'Y',Y:'X',LB:'L',RB:'R',LT:'ZL',RT:'ZR'};
    for(const id of STYLES)assert.deepEqual(found.xbox[id].map(t=>caps(t).map(k=>swap[k]||k)),found.switch[id].map(caps),String(id));
  }
  assert.deepEqual(BUTTONS.switch.jump,['B']);assert.deepEqual(BUTTONS.switch.leave,['A']);
});
test('the guide shows the controllers that are here, two at most, and Xbox and PS5 where there is none',()=>{
  const pads=[['Xbox 1'],['Controller 1'],[]],keys=['wasd','arrows'];
  for(const labels of pads)assert.deepEqual(columns(false,labels),[...keys,'xbox','ps'],String(labels));
  assert.deepEqual(columns(false,['DualSense 1']),[...keys,'xbox','ps']);assert.deepEqual(columns(false,['Switch 1']),[...keys,'xbox','switch']);
  assert.deepEqual(columns(false,['Switch 1','PlayStation 2']),[...keys,'ps','switch']);assert.deepEqual(columns(true,['Switch 1']),['touch','xbox','switch']);
});
test('keys are named by what is printed on them, where the browser can tell',async()=>{
  const print={KeyW:'z',KeyA:'q',KeyS:'s',KeyD:'d',KeyG:'g',KeyH:'h',KeyF:'f',KeyT:'t',KeyQ:'a',KeyE:'e',KeyI:'i',KeyJ:'j',KeyK:'k',KeyL:'l',KeyM:',',Comma:';',Period:':',Slash:'!'},was=Object.getOwnPropertyDescriptor(globalThis.navigator,'keyboard');
  Object.defineProperty(globalThis.navigator,'keyboard',{value:{getLayoutMap:async()=>new Map(Object.entries(print))},configurable:true});
  try{
    const french=await import('../app/ridge-rivals/game.mjs?french');await new Promise(done=>setTimeout(done,5));
    assert.deepEqual([french.BUTTONS.wasd.gas,french.BUTTONS.wasd.steer,french.BUTTONS.wasd.jump,french.BUTTONS.arrows.gas,french.BUTTONS.arrows.racer.spin],[['Z'],['Q','D'],['Space'],['↑'],['J','L']]);
    assert.ok(Object.values(french.answers(false).wasd).flat().some(t=>caps(t).includes('A')),'Q is where A is printed');
  }finally{if(was)Object.defineProperty(globalThis.navigator,'keyboard',was);else delete globalThis.navigator.keyboard;}
  assert.deepEqual(BUTTONS.wasd.gas,['W'],'and as everywhere else, where it cannot');
});
test('the button for the next song names its key as it is printed',async()=>{
  const was=Object.getOwnPropertyDescriptor(globalThis.navigator,'keyboard');Object.defineProperty(globalThis.navigator,'keyboard',{value:{getLayoutMap:async()=>new Map([['KeyM',',']])},configurable:true});globalThis.matchMedia=()=>({matches:false});
  try{
    const french=await import('../app/ridge-rivals/game.mjs?song');await new Promise(done=>setTimeout(done,5));const ui=element();
    french.createDisplay(ui,{riders:newRun(),runs:[],run:1,clock:0,countdown:0,hold:0,view:{live:true,progress:1},goal:'Points',solo:true,slots:[0],best:{Preston:{},Yuki:{}},song:'',star(){},keys:()=>french.BUTTONS.wasd,touch:()=>false,pupil:()=>'one'}).build();
    assert.match(ui.innerHTML,/title="Next song \(,\)"/);
  }finally{delete globalThis.matchMedia;if(was)Object.defineProperty(globalThis.navigator,'keyboard',was);else delete globalThis.navigator.keyboard;}
});

// ---- the bests
test('a bike that nobody rode sets no best time, and the first real ride beats nobody',()=>{
  const best={Preston:{combos:[]},Yuki:{combos:[]}},ride=(ridden,raw,total=0)=>remember(['Preston','Yuki'].map((name,i)=>({name,aid:1,raw:raw[i],total,best:null,named:[]})),best,ridden);
  ride([0],[58000,82600]);assert.equal(best.Preston.time,58000);assert.equal(best.Yuki.time,undefined,'nobody rode it');
  assert.equal(ride([0,1],[58000,58700])[1].news.time,false,'no star for the first ride');assert.equal(best.Yuki.time,58700);
  assert.equal(ride([0,1],[58000,57000])[1].news.time,true,'one for a faster ride');
});
test('with help a run counts for what it would have been without',()=>{
  const best={Preston:{combos:[]}},ride=(aid,total)=>remember([{name:'Preston',aid,raw:60000,total,best:{points:total/4,names:['Backflip']},named:['Cork spin']}],best,[0])[0].news;
  assert.deepEqual(ride(1,8000),{run:false,time:false,jump:false,named:['Cork spin']});assert.deepEqual([best.Preston.run,best.Preston.jump],[8000,2000]);
  assert.deepEqual(ride(8,16000),{named:[]},'2,000 with eightfold points are no record');assert.equal(ride(2,24000).run,true);assert.equal(best.Preston.run,12000);
});

// ---- the menu of the whole page. There are no 3D graphics here, so it never leaves the lobby. That is enough for the seats and the guide.
/** kept: what the browser has stored. make: stands in for the ridge, see ridges(). touch: a phone. said: what was put on the page without drawing the menu anew. aloud: what a screen reader reads out. */
function page(pads=[],{kept={},make,touch=false}={}) {
  const on={},was={},said=[],no=()=>{},note=(type,fn)=>(on[type]??=[]).push(fn),tab={baseURI:'http://localhost/',hidden:false,hasFocus:()=>true,addEventListener:no,removeEventListener:no};
  const ui={innerHTML:'',classList:{add:no,remove:no},querySelector:s=>s==='.rr-show'?{insertAdjacentHTML:(where,html)=>said.push(html)}:null,querySelectorAll:()=>[],contains:()=>false,addEventListener:note};
  const canvas={style:{},addEventListener:note,removeEventListener:no,getContext:()=>null,cloneNode:()=>canvas,replaceWith:no},aloud={textContent:''},root={style:{setProperty:no},replaceChildren:no,querySelector:s=>({canvas,'.rr-aloud':aloud})[s]||ui};
  let next,now=0,timers=[],beat;const fake=(on,name,value)=>{was[name]=[on,Object.getOwnPropertyDescriptor(on,name)];Object.defineProperty(on,name,{value,configurable:true,writable:true});};
  for(const [name,value] of Object.entries({window:{addEventListener:no,removeEventListener:no},document:tab,location:{search:''},localStorage:{getItem:k=>kept[k]??null,setItem:(k,v)=>{kept[k]=v;}},setInterval:(f,every)=>{timers.push(f);beat=every;return f;},clearInterval:f=>{timers=timers.filter(g=>g!==f);},
    matchMedia:()=>({matches:touch}),requestAnimationFrame:f=>{next=f;},cancelAnimationFrame:no}))fake(globalThis,name,value);
  fake(globalThis.navigator,'getGamepads',()=>pads);
  const say=console.error;console.error=no;const stop=mount(root,'/audio/','',make);console.error=say;
  const wait=()=>{for(let i=0;i<4;i++)next(now+=500);},fire=(type,target)=>{for(const f of [...on[type]])f({target});wait();};wait();
  return {tab,said,aloud:()=>aloud.textContent,lose:()=>fire('webglcontextlost'),html:()=>ui.innerHTML,watched:()=>timers.length,beat:()=>beat,tick(){for(const f of [...timers])f();},click:(action,value,more)=>fire('click',{closest:()=>({dataset:{action,value,...more}})}),pick:(slot,value)=>fire('change',{dataset:{slot},value}),
    seats:()=>[...ui.innerHTML.matchAll(/data-slot="\d">([^]*?)<\/select>/g)].map(m=>m[1].match(/value="(\w+)" selected/)?.[1]||'gone'),
    press(i,button){pads[i].buttons[button]={value:1,pressed:true};wait();pads[i].buttons[button]={value:0,pressed:false};wait();},
    close(){stop();for(const f of [...timers])f();for(const [name,[on,old]] of Object.entries(was))if(old)Object.defineProperty(on,name,old);else delete on[name];}};
}
const controller=(index,id='Xbox Wireless Controller')=>({index,id,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))});
test('music is available in the lobby and both track and rotation preferences survive a reload',()=>{
  const kept={},p=page([],{kept});
  try{
    assert.match(p.html(),/data-action="playlist"/);
    p.click('playlist');
    assert.equal(p.html().match(/data-action="song"/g).length,5);
    assert.match(p.html(),/data-value="3" aria-pressed="true"/);
    p.click('song','4');p.click('rotate','Same track');p.click('back');
    assert.match(p.html(),/Music, Sparkle Crown/);
  }finally{p.close();}
  const next=page([],{kept});
  try{
    next.click('settings');
    assert.match(next.html(),/data-value="4" aria-pressed="true"/);
    assert.match(next.html(),/data-value="Same track"[^>]*aria-pressed="true"/);
  }finally{next.close();}
  const old=page([],{kept:{'ridge-track':'0'}});
  try{assert.match(old.html(),/Music, Low Gravity/);}finally{old.close();}
});
test('a seat picked by hand stays, also when a second controller waits for one',()=>{
  const pads=[null,null],p=page(pads);
  try{
    p.click('mode','Solo');pads[0]=controller(0);pads[1]=controller(1);p.click('rider','Preston');assert.deepEqual(p.seats(),['pad0']);
    p.click('mode','2 players');assert.deepEqual(p.seats(),['pad0','pad1'],'the second controller gets the second seat');
    p.click('mode','Solo');p.pick(0,'wasd');p.click('mode','2 players');assert.deepEqual(p.seats(),['wasd','pad1']);
  }finally{p.close();}
  const two=[null,null],q=page(two);
  try{
    q.click('mode','Solo');two[0]=controller(0);two[1]=controller(1);q.click('rider','Preston');q.pick(0,'wasd');q.click('mode','2 players');
    assert.deepEqual(q.seats(),['wasd','arrows'],'nobody takes the seat of the rider who picked the keys');
  }finally{q.close();}
});
test('when a controller is gone, a button on another one takes its seat, as the menu says',()=>{
  const pads=[controller(0),controller(1)],p=page(pads);
  try{
    assert.deepEqual(p.seats(),['pad0','pad1']);p.click('mode','Solo');const first=pads[0];pads[0]=null;p.click('rider','Preston');
    assert.deepEqual(p.seats(),['gone']);assert.match(p.html(),/press a button on the controller/);
    p.press(1,0);assert.deepEqual(p.seats(),['pad1']);pads[0]=first;p.click('mode','2 players');assert.deepEqual(p.seats(),['pad1','pad0'],'the first one is back and has the other seat');
  }finally{p.close();}
});

// ---- a slow line
/** Stands in for the ridge. made: every one the game has built, with the line it was given. late: that is too slow for High. */
function ridges() {
  const made=[];
  return {made,make(canvas,{quality,line}){
    const one={quality,line,asks:0,late:false,gone:false,live:false,weak:false,progress:0,draw(){},wake(){},stats:()=>({}),slow:()=>{one.asks++;return one.late;},dispose(){one.gone=true;}};
    one.ready=new Promise((yes,no)=>{one.finish=()=>{one.live=true;one.progress=1;yes();};one.fail=()=>no(new Error('The line is dead'));});one.ready.catch(()=>{});
    made.push(one);return one;
  }};
}
const soon=()=>new Promise(done=>setTimeout(done)),repaint=p=>p.click('level','Hard');
test('on a slow line the game goes to Balanced by itself and says so',()=>{
  const {made,make}=ridges(),p=page([],{make});let stopped=0;
  try{
    assert.equal(made[0].quality,'high');p.tick();assert.equal(made.length,1,'a good line');assert.equal(p.beat(),500,'a look that comes after more than 1.5 s means that the computer was busy');assert.doesNotMatch(p.html(),/Slow connection/);
    p.click('start');assert.match(p.html(),/Starting soon/);
    made[0].progress=.3;made[0].late=true;p.tick();assert.deepEqual(made.map(m=>[m.quality,m.gone]),[['high',true],['balanced',false]]);
    assert.equal(p.said.length,1);assert.match(p.said[0],/^<p class="rr-note">Slow connection/);assert.match(p.aloud(),/^Slow connection.*High is in Settings/);
    repaint(p);assert.match(p.html(),/Slow connection.*Balanced.*High is in Settings/);assert.match(p.html(),/Starting soon <span>30%/,'an early start still counts, and the bar stays where it was');
    made[1].progress=.5;repaint(p);assert.match(p.html(),/<span>6[45]%/,'from there it goes to the end');
    p.click('settings');assert.match(p.html(),/data-value="Balanced"[^>]*aria-pressed="true"/);assert.match(p.html(),/Your connection is slow/);p.click('back');
    made[1].late=true;p.tick();p.tick();assert.equal(made.length,2,'once');
    assert.ok(made[0].line);assert.equal(made[1].line,made[0].line,'what has come over the line is there for the next ridge');made[0].line.stop=()=>{stopped++;};
  }finally{p.close();}
  assert.equal(made[1].gone,true);assert.equal(stopped,1,'nothing keeps coming after the end');assert.equal(p.watched(),0,'and nobody watches the line');
});
test('whoever has picked High keeps High on any line',async()=>{
  const try3=p=>{for(let i=0;i<3;i++)p.tick();};
  // On an earlier visit.
  const old=ridges(),p=page([],{kept:{'ridge-quality':'high'},make:old.make});
  try{old.made[0].late=true;try3(p);assert.equal(old.made.length,1);}finally{p.close();}
  // Just now, although it was High all the time.
  const now=ridges(),q=page([],{make:now.make});
  try{q.click('settings');q.click('quality','High');q.click('back');now.made[0].late=true;try3(q);assert.equal(now.made.length,1);}finally{q.close();}
  // After the game had changed to Balanced.
  const kept={},back=ridges(),r=page([],{kept,make:back.make});
  try{
    back.made[0].progress=.3;back.made[0].late=true;r.tick();r.click('settings');r.click('quality','High');r.click('back');assert.deepEqual(back.made.map(m=>m.quality),['high','balanced','high']);
    assert.match(r.html(),/<span>0%/,'what somebody picks loads from the start');
    assert.equal(kept['ridge-quality'],'high','also for whoever leaves before it has loaded');
    assert.doesNotMatch(r.html(),/Slow connection/);assert.equal(r.aloud(),'');back.made[2].late=true;try3(r);assert.equal(back.made.length,3);
    back.made[2].finish();await soon();r.tick();assert.equal(kept['ridge-quality'],'high');assert.equal(r.watched(),0,'nobody watches the line any more');
  }finally{r.close();}
});
test('what was loading when somebody picked the other level is not kept in place of the pick',async()=>{
  for(const touch of [false,true]){
    const kept={},{made,make}=ridges(),p=page([],{kept,make,touch});
    try{
      if(!touch){made[0].late=true;p.tick();}
      p.click('settings');p.click('quality','High');made.at(-1).finish();await soon();
      assert.equal(kept['ridge-quality'],touch?undefined:'high','Balanced got ready under the open card');
      p.click('back');assert.equal(made.at(-1).quality,'high');made.at(-1).finish();await soon();assert.equal(kept['ridge-quality'],'high');
    }finally{p.close();}
  }
});
test('on a phone High is kept only once it has loaded, for it may be too much; Balanced is kept at once',async()=>{
  const kept={},{made,make}=ridges(),p=page([],{kept,make,touch:true}),pick=level=>{p.click('settings');p.click('quality',level);p.click('back');};
  try{
    assert.equal(made[0].quality,'balanced');pick('High');assert.equal(made[1].quality,'high');assert.equal(kept['ridge-quality'],undefined);made[1].finish();await soon();assert.equal(kept['ridge-quality'],'high');
    pick('Balanced');assert.equal(kept['ridge-quality'],'balanced');pick('High');assert.equal(kept['ridge-quality'],'balanced');
  }finally{p.close();}
  // High, then Balanced and High again on the open card: no new ridge is built for that, and it is High that counts. The second time it gets ready between the two.
  for(const between of [false,true]){
    const phone={},on=ridges(),r=page([],{kept:phone,make:on.make,touch:true});
    try{
      r.click('settings');r.click('quality','High');r.click('back');if(!between){on.made[1].finish();await soon();}
      r.click('settings');r.click('quality','Balanced');if(between){on.made[1].finish();await soon();}assert.equal(phone['ridge-quality'],'balanced');
      r.click('quality','High');r.click('back');assert.equal(on.made.length,2);assert.equal(phone['ridge-quality'],'high',between?'ready between the two':'ready before');
    }finally{r.close();}
  }
  // Nor may it come back on a computer whose player had picked Balanced, perhaps because of that.
  const old={'ridge-quality':'balanced'},big=ridges(),q=page([],{kept:old,make:big.make});
  try{q.click('settings');q.click('quality','High');q.click('back');assert.equal(big.made[1].quality,'high');assert.equal(old['ridge-quality'],'balanced');big.made[1].finish();await soon();assert.equal(old['ridge-quality'],'high');}finally{q.close();}
});
test('who picked High and got Balanced because the graphics broke down is not told of a slow line',()=>{
  const {made,make}=ridges(),p=page([],{make});
  try{
    made[0].late=true;p.tick();p.click('settings');p.click('quality','High');p.click('back');p.lose();assert.equal(made.at(-1).quality,'high');p.lose();
    assert.equal(made.at(-1).quality,'balanced');assert.doesNotMatch(p.html(),/Slow connection/);assert.equal(p.said.length,1);
  }finally{p.close();}
});
test('after a failure every file is asked for anew, and otherwise what has come stays',async()=>{
  const say=console.error;console.error=()=>{};
  // Try again, and another level.
  for(const again of [p=>p.click('start'),p=>{p.click('settings');p.click('quality','Balanced');p.click('back');}]){
    const {made,make}=ridges(),p=page([],{make});let stopped=0;
    try{
      made[0].line.stop=()=>{stopped++;};made[0].fail();await soon();assert.match(p.html(),/Try again/);assert.equal(stopped,0);again(p);
      assert.equal(made.length,2);assert.notEqual(made[1].line,made[0].line);assert.equal(stopped,1);assert.doesNotMatch(p.html(),/Try again/);
      p.click('settings');p.click('quality',made[1].quality==='high'?'Balanced':'High');p.click('back');assert.equal(made.length,3);assert.equal(made[2].line,made[1].line);
      p.lose();assert.equal(made.length,4);assert.equal(made[3].line,made[1].line);
    }finally{p.close();}
  }
  console.error=say;
});
test('the level does not change under somebody who is just looking at the settings, and not after the line has broken',async()=>{
  const kept={},{made,make}=ridges(),p=page([],{kept,make});
  try{
    p.click('settings');const {asks}=made[0];made[0].late=true;p.tick();assert.equal(made.length,1);assert.equal(made[0].asks,asks+1,'but the line is still measured');p.click('back');p.tick();assert.deepEqual(made.map(m=>m.quality),['high','balanced']);
    made[1].finish();await soon();assert.match(p.html(),/Start race/);assert.match(p.html(),/Slow connection/);assert.equal(kept['ridge-quality'],undefined,'nobody has picked it');
  }finally{p.close();}
  const dead=ridges(),q=page([],{make:dead.make}),say=console.error;console.error=()=>{};
  try{dead.made[0].fail();await soon();assert.match(q.html(),/did not finish loading/);dead.made[0].late=true;q.tick();assert.equal(dead.made.length,1);assert.match(q.html(),/did not finish loading/);}
  finally{console.error=say;q.close();}
});
test('after a race nobody needs to be told of the slow line any more',async()=>{
  const {made,make}=ridges(),p=page([],{make});
  try{
    made[0].late=true;p.tick();made[1].finish();await soon();repaint(p);assert.match(p.html(),/Slow connection/);
    // End this race? Yes: the second press comes late enough.
    p.click('start');p.click('pause');p.click('menu','',{sure:-1e9});assert.match(p.html(),/Start race/);assert.doesNotMatch(p.html(),/Slow connection/);
  }finally{p.close();}
  // The race started by itself, in a tab that nobody saw.
  const early=ridges(),q=page([],{make:early.make});
  try{
    q.click('start');q.tab.hidden=true;early.made[0].late=true;q.tick();early.made[1].finish();await soon();q.tab.hidden=false;
    q.click('menu','',{sure:-1e9});assert.match(q.html(),/Start race/);assert.match(q.html(),/Slow connection/);
    q.click('start');q.click('pause');q.click('menu','',{sure:-1e9});assert.doesNotMatch(q.html(),/Slow connection/);
  }finally{q.close();}
});
test('for a week after a slow visit the game starts on Balanced, unless somebody has picked High',()=>{
  const kept={},first=ridges(),p=page([],{kept,make:first.make});try{first.made[0].late=true;p.tick();}finally{p.close();}
  const start=more=>{const {made,make}=ridges(),q=page([],{kept:{...kept,...more},make});try{return [made[0].quality,/Slow connection/.test(q.html())];}finally{q.close();}};
  assert.deepEqual(start({}),['balanced',true]);assert.deepEqual(start({'ridge-quality':'high'}),['high',false]);
  for(const [days,level] of [[1,'balanced'],[6.9,'balanced'],[7.1,'high'],[-8,'high']])assert.deepEqual(start({'ridge-slow':String(Date.now()-days*864e5)}),[level,level==='balanced'],days+' days ago');
  assert.deepEqual(start({'ridge-slow':'nonsense'}),['high',false]);
});
