import assert from 'node:assert/strict';
import test from 'node:test';
import {createControls,devices} from '../app/ridge-rivals/controls.mjs';
import {advance,cycle,newRun,FINISH,HITS,TRICKS} from '../app/ridge-rivals/race.mjs';

const neutral={gas:0,brake:0,steer:0,trick:false,cycle:0,pause:false};
function pad(index,id) {
  const buttons=Array.from({length:17},()=>({value:0,pressed:false}));
  return {
    index,id,buttons,axes:[0,0,0,0],mapping:'standard',connected:true,
    press(i,value=1) { buttons[i]={value,pressed:value>=.5}; },
  };
}
function rig(pads=[],now) {
  const target=new EventTarget(), source={getGamepads:()=>pads};
  const controls=createControls(target,source,now);
  function send(type,code,options={}) {
    const event=Object.assign(new Event(type,{cancelable:true}),{code,...options});
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }
  return {...controls,source,down:(key,opts)=>send('keydown',key,opts),
    up:key=>send('keyup',key),blur:()=>send('blur')};
}

test('shared keyboard keeps simultaneous steering, brakes and trick holds independent',()=>{
  const {down,up,read,clear}=rig();
  for (const key of ['KeyW','KeyA','KeyE','Space','ArrowDown','ArrowRight','Comma','Slash']) down(key);
  assert.deepEqual(read('arrows'),{...neutral,brake:1,steer:1,trick:true,cycle:-1});
  assert.deepEqual(read('wasd'),{...neutral,gas:1,steer:-1,trick:true,cycle:1});
  down('KeyD');down('ShiftRight');up('Slash');up('Space');up('KeyW');down('KeyS');
  assert.deepEqual(read('wasd'),{...neutral,brake:1});
  assert.deepEqual(read('arrows'),{...neutral,brake:1,steer:1,trick:true});
  clear();
  assert.deepEqual(read('wasd'),neutral);
  assert.deepEqual(read('arrows'),neutral);
});

test('quick taps are buffered, keyboard repeat ignored, focus loss clears held keys',()=>{
  const {down,up,read,blur,dispose}=rig();
  assert.equal(down('KeyQ',{metaKey:true}),false);
  assert.equal(down('Escape'),false);
  down('KeyQ');down('KeyQ',{repeat:true});up('KeyQ');down('KeyQ');up('KeyQ');
  down('Period');up('Period');
  assert.equal(read('wasd').cycle,-1);
  assert.equal(read('arrows').cycle,1);
  assert.equal(read('wasd').cycle,-1);
  assert.equal(read('wasd').cycle,0);
  down('ArrowLeft');down('KeyD');down('Space');blur();
  assert.deepEqual(read('wasd'),neutral);
  assert.deepEqual(read('arrows'),neutral);
  dispose();
  assert.equal(down('KeyW'),false);
  assert.deepEqual(read('wasd'),neutral);
});

test('two simulated Xbox and DualSense standard slots retain separate axes, triggers and edges',()=>{
  const xbox=pad(0,'Xbox Wireless Controller'), ps=pad(2,'Wireless Controller (Vendor: 054c Product: 0ce6)');
  const slots=[xbox,null,ps];
  const {source,read,clear}=rig(slots);
  assert.deepEqual(devices(source).slice(2),[{id:'pad0',label:'Xbox 1'},{id:'pad2',label:'DualSense 3'}]);
  xbox.axes[0]=-.57; xbox.press(7,.72); xbox.press(4); xbox.press(0);
  ps.axes[0]=1; ps.press(6,.33); ps.press(5); ps.press(9);
  const a=read('pad0');
  assert.ok(Math.abs(a.steer+.5)<1e-6);
  assert.deepEqual(a,{...neutral,gas:.72,steer:a.steer,trick:true,cycle:-1});
  assert.deepEqual(read('pad2'),{...neutral,brake:.33,steer:1,cycle:1,pause:true});
  assert.equal(read('pad0').cycle,0);
  assert.deepEqual(read('pad2'),{...neutral,brake:.33,steer:1});
  clear();
  assert.equal(read('pad2').pause,false);
  ps.press(9,0); ps.press(5,0); ps.press(0); ps.axes[0]=.09;
  assert.deepEqual(read('pad2'),{...neutral,brake:.33,trick:true});
  ps.press(9); ps.press(14); ps.press(4);
  assert.deepEqual(read('pad2'),{...neutral,brake:.33,trick:true,steer:-1,pause:true,cycle:-1});
  slots[0]=null;
  assert.equal(read('pad0'),null);
  assert.equal(read('pad2').trick,true);
  assert.deepEqual(devices(source).map(d=>d.id),['wasd','arrows','pad2']);
  ps.connected=false;
  assert.equal(read('pad2'),null);
  slots[0]=xbox;
  assert.equal(read('pad0').gas,.72);
});

test('unmapped or blocked gamepads leave the two keyboard layouts playable',()=>{
  const unknown=pad(0,'Unknown');
  unknown.mapping='';
  const {read,source,down}=rig([unknown]);
  assert.equal(read('pad0'),null);
  assert.equal(devices(source).length,2);
  source.getGamepads=()=>{throw new Error('blocked');};
  assert.equal(read('pad0'),null);
  assert.equal(devices(source).length,2);
  down('ArrowUp');
  assert.deepEqual(read('arrows'),{...neutral,gas:1});
});

test('mixed keyboard and simulated controller execute different tricks through both lane assignments',()=>{
  const ps=pad(1,'DualSense');
  const {read,down,up,clear}=rig([null,ps]);
  for (const run of [1,2]) {
    const racers=newRun('Preston',run);
    assert.equal(racers[0].lane,run===1?-1:1);
    clear();
    down('KeyW'); ps.press(7);
    ps.press(5);
    const keys=['wasd','pad1'];
    for(let tick=0; tick<120*(FINISH/10) && racers.some(r=>r.raw===null); tick++) {
      for (const [i,r] of racers.entries()) {
        const lip=HITS[r.hits.length]?.s;
        const hold=r.s>=lip-1 && r.air<TRICKS[r.selected].target;
        if (i===0) { if (hold) down('Space'); else up('Space'); }
        else ps.press(0,Number(hold));
        const input=read(keys[i]);
        if(input.cycle)cycle(r,input.cycle);
        advance(r,input,1/120,tick/120);
      }
      ps.press(5,0);
    }
    for (const [i,r] of racers.entries()) {
      assert.ok(r.raw>0);
      assert.equal(r.hits.length,HITS.length);
      assert.ok(r.hits.every(j=>!j.failed));
      assert.deepEqual(r.jumps.map(j=>j.id),[i,i]);
      assert.ok(r.jumps.every(j=>!j.failed));
    }
  }
});

const approach={direct:true,inZone:false,air:0};
const ramp={direct:true,inZone:true,air:0};
const air={direct:true,inZone:false,air:.41};
const faceMoves=[
  [0,3,'Frontflip'],[3,0,'Backflip'],[2,1,'360'],[1,2,'360'],
  [0,1,'Flat spin 360'],[0,2,'Cork spin'],[3,2,'Saran wrap'],[3,1,'Tsunami'],
];
const stickMoves=[
  [1,0,'Whip','Tailwhip'],[-1,0,'Whip','Tailwhip'],
  [0,-1,'Barspin','No-hander'],[0,1,'Nothing','Superman'],
];
function expectMove(input,name) {
  assert.equal(input.trick,name!==null);
  assert.equal(input.cycle,0);
  if(name===null) assert.equal(input.move,null);
  else assert.equal(TRICKS[input.move]?.name,name);
}

test('Racer accepts all face sequences on standard pads and independent keyboard diamonds',()=>{
  for(const [first,second,name] of faceMoves) {
    const ps=pad(2,'DualSense');
    const {read,down,up}=rig([null,null,ps]);
    const wasd=['KeyG','KeyH','KeyF','KeyT'], arrows=['KeyK','KeyL','KeyJ','KeyI'];
    down(wasd[first]);up(wasd[first]);down(wasd[second]);
    down(arrows[first]);ps.press(first);
    expectMove(read('arrows',ramp),null);
    expectMove(read('pad2',ramp),null);
    up(arrows[first]);down(arrows[second]);ps.press(first,0);ps.press(second);
    for(const device of ['wasd','arrows','pad2']){
      expectMove(read(device,ramp),name);
      expectMove(read(device,air),name);
    }
    up(wasd[second]);ps.press(second,0);
    expectMove(read('wasd',air),null);
    expectMove(read('pad2',air),null);
    expectMove(read('arrows',air),name);
    up(arrows[second]);
    expectMove(read('arrows',air),null);
  }
});

test('Racer leaves a held throttle alone and requires a fresh squeeze before acting on a direction',()=>{
  const xbox=pad(0,'Xbox');
  const {read,clear}=rig([xbox]);
  xbox.axes[0]=1;xbox.press(7);
  expectMove(read('pad0',approach),null);
  const pedaling=read('pad0',ramp);
  assert.equal(pedaling.gas,1);
  assert.equal(pedaling.steer,1);
  expectMove(pedaling,null);
  xbox.press(7,.44);expectMove(read('pad0',ramp),null);
  xbox.press(7);expectMove(read('pad0',air),null);
  xbox.press(6);
  const tail=read('pad0',air);
  expectMove(tail,'Tailwhip');
  assert.equal(tail.brake,0);
  xbox.press(6,0);
  const released=read('pad0',air);
  expectMove(released,null);
  assert.equal(released.gas,1);
  clear();
  expectMove(read('pad0',ramp),null);
});

test('Racer maps either trigger and both triggers in all stick directions without brake or steering drag',()=>{
  for(const [x,y,single,pair] of stickMoves) for(const buttons of [[6],[7],[6,7]]) {
    const xbox=pad(0,'Xbox');
    const {read}=rig([xbox]);
    read('pad0',approach);
    for(const i of buttons)xbox.press(i);
    xbox.axes[0]=x;xbox.axes[1]=y;
    const intent=read('pad0',ramp),name=buttons.length===1?single:pair;
    expectMove(intent,name);
    assert.equal(intent.brake,0);
    assert.equal(intent.steer,0);
    xbox.axes[0]=0;xbox.axes[1]=0;
    expectMove(read('pad0',air),name);
    xbox.press(buttons[0],0);
    expectMove(read('pad0',air),null);
  }
});

test('Racer keyboards can each hold distinct modifier tricks, then return to Simple cycling',()=>{
  const {read,down,up,clear}=rig();
  down('KeyW');down('ArrowUp');read('wasd',approach);read('arrows',approach);
  down('KeyQ');down('Comma');
  expectMove(read('wasd',ramp),'Barspin');
  expectMove(read('arrows',ramp),'Barspin');
  down('KeyE');down('KeyD');down('Period');up('ArrowUp');down('ArrowDown');
  expectMove(read('wasd',ramp),'Tailwhip');
  const superman=read('arrows',ramp);
  expectMove(superman,'Superman');
  assert.equal(superman.brake,0);
  assert.equal(superman.gas,1);
  up('KeyD');up('ArrowDown');
  expectMove(read('wasd',air),'Tailwhip');
  expectMove(read('arrows',air),'Superman');
  up('KeyE');up('Period');
  expectMove(read('wasd',air),null);expectMove(read('arrows',air),null);
  clear();down('KeyQ');down('Period');
  assert.equal(read('wasd',{direct:false}).cycle,-1);
  assert.equal(read('arrows').cycle,1);
});

test('Racer discards stale sequences on timeout, pad disconnect, blur and leaving a jump',()=>{
  let now=100;
  const xbox=pad(1,'Xbox');
  const {read,down,up,blur}=rig([null,xbox],()=>now);
  down('KeyT');up('KeyT');expectMove(read('wasd',ramp),null);
  now+=451;down('KeyG');expectMove(read('wasd',ramp),null);up('KeyG');
  blur();down('KeyT');expectMove(read('wasd',ramp),null);
  up('KeyT');down('KeyG');expectMove(read('wasd',air),'Backflip');
  expectMove(read('wasd',approach),null);expectMove(read('wasd',ramp),null);
  xbox.press(0);expectMove(read('pad1',ramp),null);
  xbox.connected=false;assert.equal(read('pad1',ramp),null);
  xbox.connected=true;xbox.press(0,0);xbox.press(3);
  expectMove(read('pad1',ramp),null);
});
