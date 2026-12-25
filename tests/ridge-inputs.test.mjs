import assert from 'node:assert/strict';
import test from 'node:test';
import {createControls,devices} from '../app/ridge-rivals/controls.mjs';
import {advance,newRun,LIPS} from '../app/ridge-rivals/race.mjs';
import {STYLES,TRICKS,trick} from '../app/ridge-rivals/tricks.mjs';

const neutral={gas:0,brake:0,steer:0,jump:false,flip:0,spin:0,move:-1,hold:false,pause:false};
const GROUND={air:0,racer:false},AIR={air:.4,racer:false},RAMP={air:0,racer:true},FLY={air:.4,racer:true};
const BIG=LIPS.findIndex(l=>l.judged),KICK=LIPS.findIndex(l=>l.kick);
function pad(index,id) {
  const buttons=Array.from({length:17},()=>({value:0,pressed:false}));
  return {
    index,id,buttons,axes:[0,0,0,0],mapping:'standard',connected:true,
    press(i,value=1) { buttons[i]={value,pressed:value>=.5}; },
  };
}
function rig(pads=[]) {
  let clock=0;
  const target=new EventTarget(),source={getGamepads:()=>pads},controls=createControls(target,source,()=>clock);
  function send(type,code,options={}) {
    const event=Object.assign(new Event(type,{cancelable:true}),{code,...options});
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }
  return {...controls,source,pads,down:(key,opts)=>send('keydown',key,opts),up:key=>send('keyup',key),blur:()=>send('blur'),
    wait:ms=>{clock+=ms;},time:ms=>{clock=ms;}};
}

// ---- hands on every device. up and down are the way the stick or the pedal keys point, L and R the buttons that change a move.
const KEYS={
  wasd:{gas:'KeyW',brake:'KeyS',up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',L:'KeyQ',R:'KeyE',push:'Space',trick:'Space',f0:'KeyG',f1:'KeyH',f2:'KeyF',f3:'KeyT'},
  arrows:{gas:'ArrowUp',brake:'ArrowDown',up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',L:'Comma',R:'Period',push:'Slash',trick:'ShiftRight',f0:'KeyK',f1:'KeyL',f2:'KeyJ',f3:'KeyI'}
};
function fingers(g,id,way) {
  if(KEYS[id])return (name,on)=>on?g.down(KEYS[id][name]):g.up(KEYS[id][name]);
  if(id.startsWith('touch'))return (name,on)=>(on?g.press:g.release)(id.at(-1)+':'+({up:'gas',down:'brake',push:'trick'}[name]||name));
  const p=g.pads.find(p=>p&&'pad'+p.index===id),racer=way==='Racer',button={gas:7,brake:6,push:0,trick:racer?5:0,f0:0,f1:1,f2:2,f3:3,L:racer?6:4,R:racer?7:5};
  return (name,on)=>name in button?p.press(button[name],Number(on)):p.axes[name==='left'||name==='right'?0:1]=on?name==='left'||name==='up'?-1:1:0;
}
/** The loop of the game without its picture: one look at the devices each frame, then the steps that are due. */
function play(g,seats,{fps=60,hands,until=()=>seats.every(s=>s.r.raw!==null&&!s.r.air)}) {
  const step=1/120;let acc=0,clock=0,now=0;
  for(let next=1/fps;!until()&&clock<150;next+=1/fps){
    // Fingers move between two frames as well.
    for(;now<next;now+=.002){g.time(now*1000);hands(now);}
    // A picture without a step does not look at the devices: presses wait there for the next one.
    acc+=1/fps;if(acc<step-1e-9)continue;
    const inputs=seats.map(s=>g.read(s.id,{air:s.r.air,racer:s.way==='Racer'}));
    for(;acc>=step-1e-9;acc-=step){
      seats.forEach((s,i)=>{advance(s.r,inputs[i],step,clock);inputs[i].move=-1;});clock+=step;
    }
  }
  assert.ok(clock<150,'comes to an end');
}
/** One flight off a jump, knees bent. act(seconds in the air, hand, rider) moves the fingers. */
function flight(id,way,act,{lip=BIG,fps=60,used={}}={}) {
  const g=rig(id.startsWith('pad')?[null,pad(1,'Xbox')]:[]),hand=fingers(g,id,way),r=newRun('Preston',1,[way==='Easy',true])[0];let off=0;
  Object.assign(r,{s:LIPS[lip].s-LIPS[lip].ramp,speed:17.5,next:lip,used:{...used}});hand('gas',true);hand('push',true);
  play(g,[{id,way,r}],{fps,until:()=>r.airs.length>0,hands:now=>{
    if(r.air&&!off){off=now;hand('push',false);hand('gas',false);}
    if(off)act(now-off,hand,r);
  }});
  return {note:r.airs[0],r};
}
/** Buttons down from one moment to another. */
const chord=(names,from=.12,long=.12)=>{const on=new Set();return (t,hand)=>names.forEach((n,i)=>{
  const start=from+i*.03,want=t>=start&&t<from+long+(names.length-1)*.03;if(want!==on.has(n)){if(want)on.add(n);else on.delete(n);hand(n,want);}
});};
/** Holds each direction until a turn is nearly complete, as it is done by hand. */
const turns=list=>{const state={};return (t,hand,r)=>list.forEach(([name,axis])=>{
  if(!state[name]&&t>.12){state[name]=1;hand(name,true);}else if(state[name]===1&&Math.abs(r[axis])>.8){state[name]=2;hand(name,false);}
});};

// How every trick is done. Simple is the same for Easy and Manual.
const SIMPLE={
  Backflip:[['down','flip']],Frontflip:[['up','flip']],360:[['right','spin']],'Cork 360':[['down','flip'],['right','spin']],'Flat spin 360':[['up','flip'],['left','spin']],
  Superman:['L','f0'],Tailwhip:['f1'],Barspin:['f2'],'No-hander':['f3'],'Saran wrap':['L','f1'],Whip:['R','f2'],Nothing:['L','f3'],Tsunami:['R','f0']
},RACER={
  Backflip:[['f0','flip']],Frontflip:[['f3','flip']],360:[['f1','spin']],'Cork 360':[['f0','flip'],['f1','spin']],'Flat spin 360':[['f3','flip'],['f2','spin']],
  Superman:['L','R','down'],Tailwhip:['L','R','right'],Barspin:['R','up'],'No-hander':['L','R','up'],'Saran wrap':['L','left'],Whip:['R','left'],Nothing:['R','down'],Tsunami:['L','up']
};
const how=recipe=>Array.isArray(recipe[0])?turns(recipe):chord(recipe);

test('all thirteen tricks can be done on every device, in all three ways to ride',()=>{
  const names=TRICKS.map(t=>t.name.replace('Cork spin','Cork 360')).sort();
  assert.deepEqual(Object.keys(SIMPLE).sort(),names);assert.deepEqual(Object.keys(RACER).sort(),names);
  for(const way of ['Easy','Manual','Racer'])for(const id of ['wasd','arrows','pad1'])for(const [name,recipe] of Object.entries(way==='Racer'?RACER:SIMPLE)){
    const {note}=flight(id,way,how(recipe));
    assert.deepEqual(note.names,[name],`${name}, ${id}, ${way}`);
    assert.ok(note.points>0,`${name}, ${id}, ${way}: ${note.grade}`);
    if(way==='Easy'||!Array.isArray(recipe[0]))assert.equal(note.grade,'Landed');else assert.match(note.grade,/Perfect|Clean/,`${name}, ${id}, ${way}`);
  }
});

test('on the screen five buttons do everything, for both players',()=>{
  for(const id of ['touch0','touch1'])for(const way of ['Easy','Manual']){
    for(const name of ['Backflip','Frontflip','360','Cork 360','Flat spin 360'])assert.deepEqual(flight(id,way,turns(SIMPLE[name])).note.names,[name],name+' '+id);
    // The one button takes the move that was done least so far.
    for(const k of STYLES)assert.deepEqual(flight(id,way,chord(['trick']),{used:Object.fromEntries(STYLES.map(s=>[s,s===k?0:3]))}).note.names,[TRICKS[k].name]);
  }
});

test('the one-button trick works on every device, and each press is another one',()=>{
  for(const [id,way] of [['wasd','Easy'],['wasd','Racer'],['arrows','Manual'],['arrows','Racer'],['pad1','Easy'],['pad1','Racer'],['touch0','Easy']]){
    const list=[chord(['trick'],.12,.08),chord(['trick'],.75,.08),chord(['trick'],1.4,.08)],{note}=flight(id,way,(...a)=>list.forEach(f=>f(...a)));
    assert.deepEqual(note.list,STYLES.slice(0,3),id+' '+way);
  }
  // The face button alone is a certain move on the keyboard, on a gamepad it is the one-button trick.
  assert.deepEqual(flight('wasd','Easy',chord(['f0'])).note.names,['Superman']);assert.deepEqual(flight('pad1','Easy',chord(['f0'])).note.names,[TRICKS[STYLES[0]].name]);
});

test('a pose lasts as long as its button is held, and pays for it',()=>{
  for(const [id,way,buttons] of [['wasd','Easy',['f3']],['arrows','Manual',['f3']],['pad1','Easy',['f3']],['wasd','Racer',['L','R','up']],['pad1','Racer',['L','R','up']],['touch0','Easy',['trick']]]){
    const used=Object.fromEntries(STYLES.map(k=>[k,k===trick('No-hander')?0:3])),short=flight(id,way,chord(buttons,.12,.08),{used}).note,long=flight(id,way,chord(buttons,.12,1),{used}).note;
    assert.deepEqual([short.names,long.names],[['No-hander'],['No-hander']]);assert.ok(long.points>short.points*1.4,`${id} ${way} ${short.points} ${long.points}`);
  }
});

// ---- keys that were already down

test('what is held since the ground does nothing in the air until it is pressed again',()=>{
  const {read,down,up,wait}=rig();
  for(const key of ['KeyW','KeyD','ArrowDown','ArrowLeft'])down(key);
  wait(400);assert.deepEqual(read('wasd',GROUND),{...neutral,gas:1,steer:1});assert.deepEqual(read('arrows',GROUND),{...neutral,brake:1,steer:-1});
  for(let i=0;i<40;i++){wait(16);for(const id of ['wasd','arrows']){const v=read(id,AIR);assert.deepEqual([v.flip,v.spin,v.brake],[0,0,0]);}}
  up('KeyD');wait(16);assert.equal(read('wasd',AIR).spin,0);down('KeyD');wait(16);assert.equal(read('wasd',AIR).spin,1);assert.equal(read('wasd',AIR).flip,0,'the pedal key still rests');
  up('KeyW');read('wasd',AIR);down('KeyW');assert.equal(read('wasd',AIR).flip,-1);
  // A tap that is over before the next look counts as well.
  up('ArrowDown');wait(16);read('arrows',AIR);down('ArrowDown');up('ArrowDown');assert.equal(read('arrows',AIR).flip,1);assert.equal(read('arrows',AIR).flip,0);
});

test('a direction pressed just before the lip is meant for the air, an older one is not',()=>{
  for(const [ms,flip] of [[20,1],[120,1],[200,0],[600,0]]){
    const {read,down,wait}=rig();read('wasd',GROUND);down('KeyS');wait(ms);assert.equal(read('wasd',AIR).flip,flip,ms+' ms before the lip');
    const ps=pad(0,'DualSense'),g=rig([ps]);g.read('pad0',GROUND);ps.axes[0]=1;g.read('pad0',GROUND);g.wait(ms);assert.equal(g.read('pad0',AIR).spin,flip,ms+' ms, stick');
  }
});

test('the pedal, pumped right up to the lip, flips nobody: a frontflip is pressed in the air',()=>{
  for(const id of ['wasd','arrows','touch1'])for(const ms of [0,20,70,140,400]){
    const g=rig(),hand=fingers(g,id,'Manual');g.read(id,GROUND);hand('gas',true);g.wait(ms);
    for(let i=0;i<30;i++){assert.equal(g.read(id,AIR).flip,0,`${id}, ${ms} ms before the lip`);g.wait(16);}
    hand('gas',false);g.wait(16);g.read(id,AIR);hand('gas',true);assert.equal(g.read(id,AIR).flip,-1,id);
  }
});

test('a direction still held at the landing does not brake, until it is pressed again',()=>{
  const {read,down,up,wait}=rig();
  read('wasd',AIR);down('KeyS');wait(16);assert.equal(read('wasd',AIR).flip,1);
  for(let i=0;i<30;i++){wait(16);assert.equal(read('wasd',GROUND).brake,0);}
  up('KeyS');wait(16);read('wasd',GROUND);down('KeyS');assert.equal(read('wasd',GROUND).brake,1);
  const xbox=pad(0,'Xbox'),g=rig([xbox]);g.read('pad0',FLY);xbox.press(6);g.read('pad0',FLY);assert.equal(g.read('pad0',RAMP).brake,0);xbox.press(6,0);g.read('pad0',RAMP);xbox.press(6,.8);assert.equal(g.read('pad0',RAMP).brake,.8);
});

test('a rider who only holds the pedal and steers does no trick, whoever holds the trick button does one',()=>{
  for(const id of ['wasd','arrows','pad1','touch1'])for(const way of ['Easy','Manual','Racer']){
    if(id==='touch1'&&way==='Racer')continue;
    const g=rig(id==='pad1'?[null,pad(1,'Xbox')]:[]),hand=fingers(g,id,way),r=newRun('Preston',1,[way==='Easy',true])[0];
    Object.assign(r,{s:LIPS[BIG].s-30,speed:17,next:BIG});hand('gas',true);hand('right',true);
    play(g,[{id,way,r}],{until:()=>r.airs.length>0,hands(){}});
    // On a gamepad the pedal trigger is also the button for a grab: with a fresh direction only.
    assert.deepEqual(r.airs[0].names,[],id+' '+way);assert.equal(r.airs[0].grade,'Landed');
  }
  const {note}=flight('wasd','Easy',(t,hand)=>{if(t<.02)hand('push',true);});assert.equal(note.tricks,1);
});

// ---- taps and frames

test('taps shorter than a frame are never lost, three moves in one frame come one after another',()=>{
  const {down,up,read}=rig();
  down('Space');up('Space');assert.equal(read('wasd',GROUND).jump,true);assert.equal(read('wasd',GROUND).jump,false);
  read('wasd',AIR);for(const k of ['KeyG','KeyH','KeyF']){down(k);up(k);}
  assert.deepEqual([1,2,3,4].map(()=>read('wasd',AIR).move),[trick('Superman'),trick('Tailwhip'),trick('Barspin'),-1]);
  down('KeyQ');down('KeyF');up('KeyF');up('KeyQ');assert.equal(read('wasd',AIR).move,trick('Whip'),'the shift key counts as it was at the press');
  // What was pressed on the ground is not saved up for the air.
  down('KeyT');up('KeyT');read('wasd',GROUND);assert.equal(read('wasd',AIR).move,-1);
});

test('the same fingers do the same tricks at 240, 144, 60, 30 and 12 pictures a second',()=>{
  const act=()=>{const list=[chord(['down'],.15,.05),chord(['left'],.2,.05),chord(['f2'],.15,.05),chord(['f3'],.9,.05)];return (...a)=>list.forEach(f=>f(...a));};
  for(const fps of [240,144,60,30,12])for(const id of ['wasd','arrows'])assert.deepEqual([...flight(id,'Easy',act(),{fps}).note.names].sort(),['Barspin','Cork 360','No-hander'],fps+' pictures');
  // Even a tap of three milliseconds.
  for(const fps of [240,144,60,30,12])assert.deepEqual(flight('wasd','Easy',chord(['down'],.2,.003),{fps}).note.names,['Backflip'],fps+' pictures');
});

// ---- the devices

test('shared keyboard keeps both players apart, whatever is pressed at once',()=>{
  const {down,up,read,clear}=rig();
  for(const key of ['KeyW','KeyA','Space','ArrowDown','ArrowRight','Slash'])down(key);
  assert.deepEqual(read('arrows',GROUND),{...neutral,brake:1,steer:1,jump:true});
  assert.deepEqual(read('wasd',GROUND),{...neutral,gas:1,steer:-1,jump:true});
  down('KeyD');down('ShiftRight');up('Slash');up('Space');up('KeyW');down('KeyS');
  assert.deepEqual(read('wasd',GROUND),{...neutral,brake:1});
  assert.deepEqual(read('arrows',GROUND),{...neutral,brake:1,steer:1,jump:true});
  for(const k of ['KeyA','KeyD','KeyS','ArrowDown','ArrowRight','ShiftRight'])up(k);clear();
  for(const id of ['wasd','arrows','touch0','touch1'])assert.deepEqual(read(id,GROUND),neutral);
  // One in the air, one on the ground.
  read('wasd',AIR);read('arrows',GROUND);down('KeyS');down('KeyG');down('ArrowDown');down('KeyK');
  assert.deepEqual(read('wasd',AIR),{...neutral,brake:0,flip:1,move:trick('Superman'),hold:true});assert.deepEqual(read('arrows',GROUND),{...neutral,brake:1});
});

test('keyboard repeat is ignored, shortcuts and text fields stay free, focus loss lets go of everything',()=>{
  const {down,up,read,blur,dispose}=rig();
  assert.equal(down('KeyW',{metaKey:true}),false);assert.equal(down('KeyW',{ctrlKey:true}),false);assert.equal(down('Escape'),false);assert.equal(down('KeyM'),false);
  assert.equal(down('KeyW'),true,'the page does not scroll');up('KeyW');read('wasd',GROUND);
  read('wasd',AIR);down('KeyG');down('KeyG',{repeat:true});down('KeyG',{repeat:true});
  assert.equal(read('wasd',AIR).move,trick('Superman'));assert.equal(read('wasd',AIR).move,-1);assert.equal(read('wasd',AIR).hold,true);
  down('ArrowLeft');down('KeyD');down('Space');blur();
  for(const id of ['wasd','arrows'])assert.deepEqual(read(id,GROUND),neutral);
  dispose();assert.equal(down('KeyW'),false);assert.deepEqual(read('wasd',GROUND),neutral);
});

test('two gamepads keep their own sticks, triggers and presses, also when one is unplugged',()=>{
  const xbox=pad(0,'Xbox Wireless Controller'),ps=pad(2,'Wireless Controller (Vendor: 054c Product: 0ce6)'),slots=[xbox,null,ps],{source,read,clear}=rig(slots);
  assert.deepEqual(devices(source),[{id:'wasd',label:'WASD'},{id:'arrows',label:'Arrows'},{id:'pad0',label:'Xbox 1'},{id:'pad2',label:'DualSense 3'}]);
  xbox.axes[0]=-.57;xbox.press(7,.72);xbox.press(0);
  ps.axes[0]=1;ps.press(6,.33);ps.press(9);
  const a=read('pad0',GROUND);assert.ok(Math.abs(a.steer+.5)<1e-6);
  assert.deepEqual(a,{...neutral,gas:.72,steer:a.steer,jump:true});
  assert.deepEqual(read('pad2',GROUND),{...neutral,brake:.33,steer:1,pause:true});
  assert.deepEqual(read('pad2',GROUND),{...neutral,brake:.33,steer:1},'Menu held pauses once');
  clear();assert.equal(read('pad2',GROUND).pause,false,'nor again after going on');
  ps.press(9,0);ps.press(0);ps.axes[0]=.09;assert.deepEqual(read('pad2',GROUND),{...neutral,brake:.33,jump:true},'a stick at rest does not steer');
  ps.press(9);ps.press(14);assert.deepEqual(read('pad2',GROUND),{...neutral,brake:.33,jump:true,steer:-1,pause:true},'the cross steers as well');
  // A press in the air belongs to one pad only.
  read('pad0',AIR);read('pad2',AIR);xbox.press(1);assert.equal(read('pad0',AIR).move,trick('Tailwhip'));assert.equal(read('pad2',AIR).move,-1);assert.equal(read('pad0',AIR).move,-1);
  slots[0]=null;assert.equal(read('pad0',GROUND),null);assert.equal(read('pad2',GROUND).jump,true);
  assert.deepEqual(devices(source).map(d=>d.id),['wasd','arrows','pad2'],'the other one keeps its place');
  ps.connected=false;assert.equal(read('pad2',GROUND),null);
  slots[0]=xbox;assert.equal(read('pad0',GROUND).gas,.72);
});

test('a trembling trigger is one press, the right stick turns the bike at any time',()=>{
  const xbox=pad(0,'Xbox'),{read}=rig([xbox]);
  read('pad0',FLY);xbox.axes[1]=-1;xbox.press(7,.6);assert.equal(read('pad0',FLY).move,trick('Barspin'));
  for(const v of [.5,.45,.56,.3,.6]){xbox.press(7,v);const now=read('pad0',FLY);assert.deepEqual([now.move,now.hold],[-1,true]);}
  xbox.press(7,.1);assert.equal(read('pad0',FLY).hold,false);xbox.press(7,1);assert.equal(read('pad0',FLY).move,trick('Barspin'));
  xbox.press(7,0);xbox.axes[1]=0;read('pad0',GROUND);xbox.axes[3]=1;xbox.axes[2]=-1;const v=read('pad0',AIR);assert.deepEqual([v.flip,v.spin],[1,-1]);
});

test('unmapped or blocked gamepads leave the two keyboard layouts playable',()=>{
  const unknown=pad(0,'Unknown');unknown.mapping='';
  const {read,source,down}=rig([unknown]);
  assert.equal(read('pad0',GROUND),null);assert.equal(devices(source).length,2);
  source.getGamepads=()=>{throw new Error('blocked');};
  assert.equal(read('pad0',GROUND),null);assert.equal(devices(source).length,2);
  down('ArrowUp');assert.deepEqual(read('arrows',GROUND),{...neutral,gas:1});
});

test('Racer: letting a direction go ends the grab, a new one with the triggers still down is the next',()=>{
  for(const id of ['wasd','arrows','pad0']){
    const xbox=pad(0,'Xbox'),g=rig([xbox]),hand=fingers(g,id,'Racer'),look=()=>g.read(id,FLY);
    look();hand('L',true);assert.equal(look().move,-1,'a trigger alone does nothing');hand('up',true);let v=look();assert.deepEqual([v.move,v.hold,v.flip,v.brake],[trick('Tsunami'),true,0,0],id);
    assert.deepEqual([look().move,look().hold],[-1,true]);hand('up',false);v=look();assert.deepEqual([v.move,v.hold],[-1,false]);
    hand('left',true);assert.equal(look().move,trick('Saran wrap'));hand('left',false);hand('L',false);look();
    // Without a trigger a direction does nothing at all: the face buttons turn the bike.
    hand('left',true);v=look();assert.deepEqual([v.move,v.flip,v.spin],[-1,0,0]);hand('f0',true);hand('f1',true);v=look();assert.deepEqual([v.move,v.flip,v.spin],[-1,1,1]);
    hand('f0',false);hand('f1',false);hand('f3',true);hand('f2',true);v=look();assert.deepEqual([v.flip,v.spin],[-1,-1]);
  }
});

test('Racer: the lower face button bends the knees on the ground and turns the bike in the air only after a new press',()=>{
  for(const id of ['wasd','pad0']){
    const g=rig([pad(0,'Xbox')]),hand=fingers(g,id,'Racer');
    hand('f0',true);assert.equal(g.read(id,RAMP).jump,true);g.wait(400);g.read(id,RAMP);assert.equal(g.read(id,FLY).flip,0);g.wait(300);assert.equal(g.read(id,FLY).flip,0);
    hand('f0',false);g.read(id,FLY);hand('f0',true);assert.equal(g.read(id,FLY).flip,1);
  }
});

test('a button that held a pose or turned the bike bends no knees after the landing until it is pressed again',()=>{
  for(const [id,way,buttons] of [['pad0','Easy',['L','f0']],['pad0','Manual',['R','f0']],['pad0','Racer',['f0']],['wasd','Racer',['f0']],['arrows','Racer',['f0']]]){
    const g=rig([pad(0,'Xbox')]),hand=fingers(g,id,way),read=air=>g.read(id,{air,racer:way==='Racer'}),say=[id,way,...buttons].join(' ');
    read(.4);for(const b of buttons)hand(b,true);const v=read(.4);assert.ok(v.move>=0||v.flip===1,say);read(.4);
    for(let i=0;i<30;i++){g.wait(16);assert.equal(read(0).jump,false,say);}
    hand('f0',false);read(0);hand('f0',true);assert.equal(read(0).jump,true,say+', pressed again');
  }
  // The trick button itself is the one to push off with: held through the landing it bends the knees for the next jump.
  for(const [id,way] of [['pad0','Easy'],['pad0','Racer'],['wasd','Easy'],['touch0','Easy']]){
    const g=rig([pad(0,'Xbox')]),hand=fingers(g,id,way),racer=way==='Racer';g.read(id,{air:.4,racer});hand('trick',true);assert.equal(g.read(id,{air:.4,racer}).jump,true);assert.equal(g.read(id,{air:0,racer}).jump,!(id==='pad0'&&racer));
  }
});

test('a stick in its round corner turns the bike both ways at full speed, straight ahead only one way',()=>{
  const xbox=pad(0,'Xbox'),{read}=rig([xbox]),look=(x,y)=>{xbox.axes=[0,0,0,0];read('pad0',AIR);xbox.axes=[x,y,0,0];const {flip,spin}=read('pad0',AIR);return [flip,spin];};
  for(const [x,y] of [[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]]){const [flip,spin]=look(x,y);assert.ok(flip*Math.sign(y)>.95&&spin*Math.sign(x)>.95,`${x}, ${y}: ${flip}, ${spin}`);assert.ok(Math.abs(flip)<=1&&Math.abs(spin)<=1);}
  assert.deepEqual(look(0,1),[1,0]);assert.deepEqual(look(-1,0),[0,-1]);assert.deepEqual(look(.2,.98)[1],0,'a little off is still straight');
  // On the ground it steers as it is.
  xbox.axes=[.707,.707,0,0];const {steer}=read('pad0',GROUND);assert.ok(steer>.6&&steer<.7,'steer '+steer);
});

// ---- whole races

test('keyboard and gamepad ride a whole match side by side through both lanes, each with tricks of its own',()=>{
  const plans=[['wasd','Easy',SIMPLE.Backflip,['f3']],['pad1','Manual',SIMPLE['360'],['f1']]];
  for(const run of [1,2]){
    const g=rig([null,pad(1,'DualSense')]),riders=newRun('Preston',run,[true,false]),seats=plans.map(([id,way],i)=>({id,way,r:riders[i]}));
    assert.deepEqual(riders.map(r=>r.lane),run===1?[-1,1]:[1,-1]);
    const hands=plans.map(([id,way])=>fingers(g,id,way)),state=riders.map(()=>({off:0,acts:[]}));hands.forEach(h=>h('gas',true));
    play(g,seats,{hands:now=>riders.forEach((r,i)=>{
      const s=state[i],hand=hands[i];
      if(r.air&&!s.off){s.off=now;s.big=LIPS[r.lip]?.judged;hand('gas',false);s.acts=[turns(plans[i][2]),...(s.big?[chord(plans[i][3],.3,.1)]:[])];}
      if(!r.air&&s.off){s.off=0;hand('gas',true);}
      if(s.off)s.acts.forEach(f=>f(now-s.off,hand,r));
    })});
    for(const [i,r] of riders.entries()){
      assert.ok(r.raw>45000&&r.raw<65000,'time '+r.raw);assert.equal(r.airs.length,LIPS.length);
      assert.ok(r.airs.every(a=>a.points>0),r.airs.map(a=>a.grade).join());
      assert.deepEqual([...new Set(r.airs.flatMap(a=>a.names))].sort(),i?['360','Tailwhip']:['Backflip','No-hander']);
    }
    assert.ok(riders[0].airs.every(a=>a.grade==='Landed'));const hand=riders[1].airs.map(a=>a.grade);assert.ok(!hand.includes('Crash')&&hand.filter(g=>/Perfect|Clean/.test(g)).length>=9,hand.join());
  }
});

test('a hop between the jumps works on every device',()=>{
  for(const id of ['wasd','arrows','pad1','touch0'])for(const way of ['Easy','Racer']){
    if(id==='touch0'&&way==='Racer')continue;
    const g=rig([null,pad(1,'Xbox')]),hand=fingers(g,id,way),r=newRun('Preston',1,[way==='Easy',true])[0];Object.assign(r,{s:300,speed:17,next:LIPS.findIndex(l=>l.s>300)});let start=0,off=0;const act=chord(['trick'],.1,.08);
    hand('gas',true);play(g,[{id,way,r}],{until:()=>r.airs.length>0,hands:now=>{
      if(!start){start=now;hand('push',true);}else if(now>start+.4&&!off&&!r.air)hand('push',false);if(r.air&&!off){off=now;hand('gas',false);}if(off)act(now-off,hand,r);
    }});
    const a=r.airs[0];assert.ok(a.hop&&a.points>0&&a.list[0]===STYLES[0],id+' '+way);
  }
});

test('a key let go and pressed again between two pictures is a fresh press',()=>{
  // Held since the ground it does nothing in the air. Whoever is quick enough to press it anew means it.
  const g=rig(),hand=fingers(g,'wasd','Easy'),read=air=>g.read('wasd',{air});
  hand('up',true);g.wait(400);read(0);g.wait(17);assert.equal(read(.1).flip,0,'held since the ground');
  g.wait(100);hand('up',false);g.wait(4);hand('up',true);g.wait(4);assert.equal(read(.2).flip,-1,'pressed again');
});

// ---- fingers are never exact

test('gamepad: whichever finger leaves first, no second trick begins',()=>{
  // Superman and Tsunami are a shoulder button and A, in Racer both triggers and a direction. They are let go 30 ms apart.
  const apart=(names,order)=>(t,hand)=>names.forEach((n,i)=>hand(n,t>=.12+i*.02&&t<.5+order.indexOf(n)*.03));
  for(const [way,names,want] of [['Easy',['L','f0'],'Superman'],['Manual',['R','f0'],'Tsunami'],['Racer',['L','R','down'],'Superman'],['Racer',['L','R','up'],'No-hander'],['Racer',['L','R','right'],'Tailwhip']])
    for(const order of [names,[...names].reverse(),[...names.slice(1),names[0]]])for(const id of way==='Racer'?['pad1','wasd']:['pad1'])
      assert.deepEqual(flight(id,way,apart(names,order),{lip:BIG}).note.names,[want],[id,way,want,'let go',...order].join(' '));
  // Two face buttons in the same picture are two moves.
  const xbox=pad(0,'Xbox'),{read}=rig([xbox]);read('pad0',AIR);xbox.press(1);xbox.press(3);assert.deepEqual([1,2,3].map(()=>read('pad0',AIR).move),[trick('Tailwhip'),trick('No-hander'),-1]);
});

test('gamepad: a stick that is held since the ground, or trembles, turns nothing',()=>{
  const {read,wait,pads}=rig([pad(0,'Xbox')]),p=pads[0],roll=(ctx,n,f)=>{const seen=new Set();for(let i=0;i<n;i++){f(i);wait(16);const v=read('pad0',ctx);seen.add([Math.sign(v.flip),Math.sign(v.spin),v.move].join());}return [...seen].join(' ');};
  for(const [axis,v] of [[1,1],[1,-1],[1,.6],[0,.8]]){p.axes=[0,0,0,0];roll(GROUND,20,()=>{p.axes[axis]=v;});assert.equal(roll(AIR,40,()=>{}),'0,0,-1',`axis ${axis} at ${v}`);p.axes[axis]=0;roll(AIR,2,()=>{});p.axes[axis]=v;assert.notEqual(roll(AIR,1,()=>{}),'0,0,-1','pressed again');}
  // Right at the edge of what counts, with a thumb that is never quite still.
  for(let at=.36;at<.56;at+=.02){p.axes=[0,0,0,0];roll(GROUND,20,()=>{});roll(GROUND,60,i=>{p.axes[0]=at+(i%2?.02:-.02);});if(at>.5||at<.42)assert.equal(roll(AIR,40,i=>{p.axes[0]=at+(i%2?.02:-.02);}),'0,0,-1','stick at '+at.toFixed(2));}
  // Racer: between two directions, and at half way.
  for(const [x,y] of [[.7,.7],[0,.57]]){p.axes=[0,0,0,0];p.press(6,0);read('pad0',FLY);p.press(6);let asked=0;for(let i=0;i<60;i++){p.axes[0]=x&&x+(i%2?.02:-.02);p.axes[1]=y+(i%3?.02:-.02);if(read('pad0',FLY).move>=0)asked++;}assert.equal(asked,1,`stick at ${x} ${y}`);}
  p.press(6,0);p.axes=[0,0,0,0];p.press(5);wait(400);read('pad0',RAMP);wait(400);read('pad0',RAMP);assert.equal(read('pad0',FLY).jump,false,'RB held since the ground');p.press(5,0);read('pad0',FLY);p.press(5);assert.equal(read('pad0',FLY).jump,true);
});

test('a style move or the trick button pressed right at the lip counts, a little early as well',()=>{
  // The step of the lip is known from a ride without a press.
  const lip=(()=>{let at=0;flight('wasd','Easy',()=>{at||=1;},{lip:KICK});return at;})();assert.equal(lip,1);
  for(const [key,want] of [['KeyH',trick('Tailwhip')],['KeyF',trick('Barspin')]])for(const ms of [120,60,5]){
    const {read,down,wait}=rig();read('wasd',GROUND);down(key);wait(ms);read('wasd',GROUND);assert.equal(read('wasd',AIR).move,want,ms+' ms before the lip');assert.equal(read('wasd',AIR).move,-1,'once');
  }
  const {read,down,up,wait}=rig();read('wasd',GROUND);down('KeyH');wait(300);read('wasd',GROUND);assert.equal(read('wasd',AIR).move,-1,'held for longer it was not meant for the air');up('KeyH');
  // Knees hardly bent yet: the press was for a trick. Held for longer it is a push first.
  for(const [load,flown] of [[.2,.06],[.9,.25]]){
    const r=newRun()[0];Object.assign(r,{s:LIPS[KICK].s-.05,speed:17.5,next:KICK,down:true,load});let at=0;for(let i=0;i<60&&!at;i++){advance(r,{...neutral,gas:1,jump:true},1/120,0);if(r.style>=0)at=r.flown;}assert.ok(at>0&&at<flown&&(load<.4||at>.19),`knees at ${load}: a trick after ${at}`);
  }
});

test('of two opposite keys the later one counts in the air, on the ground they cancel out',()=>{
  const {read,down,up,wait}=rig(),both=(a,b)=>{const v=read('wasd',AIR);assert.deepEqual([v.flip,v.spin],[a,b]);};read('wasd',AIR);
  down('KeyA');wait(50);both(0,-1);down('KeyD');wait(50);both(0,1);up('KeyD');both(0,-1);up('KeyA');both(0,0);
  down('KeyS');wait(50);both(1,0);down('KeyW');up('KeyW');both(-1,0);both(1,0);wait(400);down('KeyW');assert.deepEqual([read('wasd',GROUND).gas,read('wasd',GROUND).steer],[1,0]);down('KeyA');down('KeyD');assert.equal(read('wasd',GROUND).steer,0);
});

test('after a pause a pedal that is still held goes on, a held trick does not start by itself, and lost focus forgets both',()=>{
  const {read,down,up,clear,blur,wait}=rig();down('KeyW');down('ArrowUp');down('KeyD');wait(300);read('wasd',GROUND);
  clear();clear();assert.deepEqual(read('wasd',GROUND),{...neutral,gas:1,steer:1});assert.equal(read('arrows',GROUND).gas,1);
  // Paused in the air.
  read('wasd',AIR);clear();for(let i=0;i<5;i++){const v=read('wasd',AIR);assert.deepEqual([v.flip,v.spin],[0,0]);}
  up('KeyD');clear();assert.equal(read('wasd',GROUND).steer,0);up('KeyW');read('wasd',AIR);down('KeyW');assert.equal(read('wasd',AIR).flip,-1);
  blur();assert.deepEqual(read('wasd',GROUND),neutral);assert.deepEqual(read('arrows',GROUND),neutral);
});

test('a pause in the air changes nothing: what was held since the ground rests, a turn goes on, a pedal held ready starts no flip',()=>{
  for(const id of ['pad0','wasd','arrows'])for(const [way,turn,idle] of [['Easy','down','right'],['Manual','down','right'],['Racer','f0','f1']]){
    const g=rig([pad(0,'Xbox')]),hand=fingers(g,id,way),say=id+' '+way,read=air=>{g.wait(16);const v=g.read(id,{air,racer:way==='Racer'});return [v.flip,v.spin];};
    const pause=(during=()=>{})=>{g.clear();g.wait(500);during();g.wait(500);g.clear();};
    read(0);hand(idle,true);read(0);g.wait(400);assert.deepEqual(read(.1),[0,0],say);
    pause();for(let i=0;i<5;i++)assert.deepEqual(read(.2),[0,0],say+': held since the ground');
    hand(turn,true);assert.deepEqual(read(.3),[1,0],say);
    pause();for(let i=0;i<5;i++)assert.deepEqual(read(.3),[1,0],say+': in the middle of a turn');
    pause(()=>hand(turn,false));assert.deepEqual(read(.4),[0,0],say+': let go during the pause');
    hand(idle,false);read(.4);hand(idle,true);assert.deepEqual(read(.4),[0,1],say+': pressed again');hand(idle,false);read(.4);
    if(id!=='pad0'&&way!=='Racer'){pause(()=>hand('gas',true));assert.deepEqual(read(.5),[0,0],say+': pedal held ready');hand('gas',false);read(.5);hand('gas',true);assert.deepEqual(read(.5),[-1,0],say);}
  }
});

test('a finger that lies on Ctrl or Alt deadens no key while they race, in the menus the shortcuts stay free',()=>{
  let racing=true;const target=new EventTarget(),{read,dispose}=createControls(target,{getGamepads:()=>[]},()=>0,()=>racing);
  const send=(type,code,more)=>{const e=Object.assign(new Event(type,{cancelable:true}),{code,...more});target.dispatchEvent(e);return e.defaultPrevented;};
  for(const more of [{ctrlKey:true},{altKey:true},{ctrlKey:true,altKey:true}]){
    for(const key of ['KeyW','ArrowUp'])assert.equal(send('keydown',key,more),true,'kept from the browser');
    for(const id of ['wasd','arrows'])assert.equal(read(id,GROUND).gas,1,id);
    for(const key of ['KeyW','ArrowUp'])send('keyup',key,more);
    for(const id of ['wasd','arrows'])assert.equal(read(id,GROUND).gas,0,id);
  }
  assert.equal(send('keydown','KeyW',{metaKey:true}),false);
  racing=false;assert.equal(send('keydown','KeyF',{ctrlKey:true}),false);assert.equal(read('wasd',GROUND).gas,0);dispose();
});

test('a pedal held ready counts from the start, also when a button in the menu has the focus; Space means that button, and a list keeps all its keys',()=>{
  const button={closest:s=>/button/.test(s)?button:null},list={closest:s=>/select/.test(s)?list:null};
  for(const [on,key,gas,jump] of [[button,'KeyW',1,false],[button,'Space',0,false],[list,'KeyW',0,false],[undefined,'KeyW',1,false]]){
    const target=new EventTarget(),{read,clear,dispose}=createControls(target,{getGamepads:()=>[]},()=>0),say=`${key} on ${on===button?'a button':on===list?'a list':'the page'}`;
    const send=type=>{const e=Object.assign(new Event(type,{cancelable:true}),{code:key});if(on)Object.defineProperty(e,'target',{value:on});target.dispatchEvent(e);return e.defaultPrevented;};
    assert.equal(send('keydown'),!on,say+': the menu keeps its keys');clear();const v=read('wasd',GROUND);assert.deepEqual([v.gas,v.jump],[gas,jump],say);
    send('keyup');clear();assert.deepEqual(read('wasd',GROUND),neutral,say+', let go before the start');dispose();
  }
});

test('controllers are called by their makers, so the game can name the buttons as they are printed',()=>{
  const name=id=>devices({getGamepads:()=>[pad(0,id)]}).at(-1).label;
  for(const [id,label] of [['Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)','Xbox 1'],['DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)','DualSense 1'],
    ['Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)','Switch 1'],['057e-2009-Pro Controller','Switch 1'],['Joy-Con L+R (STANDARD GAMEPAD Vendor: 057e Product: 200e)','Switch 1'],['8BitDo Something','Gamepad 1']])assert.equal(name(id),label,id);
});
