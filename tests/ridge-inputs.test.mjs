import assert from 'node:assert/strict';
import test from 'node:test';
import {createControls,devices} from '../app/ridge-rivals/controls.mjs';
import {advance,cycle,newRun,JUMPS,TRICKS} from '../app/ridge-rivals/race.mjs';

const neutral={gas:0,brake:0,steer:0,trick:false,cycle:0,pause:false};
function pad(index,id) {
  const buttons=Array.from({length:17},()=>({value:0,pressed:false}));
  return {
    index,id,buttons,axes:[0,0,0,0],mapping:'standard',connected:true,
    press(i,value=1) { buttons[i]={value,pressed:value>=.5}; },
  };
}
function rig(pads=[]) {
  const target=new EventTarget(), source={getGamepads:()=>pads};
  const controls=createControls(target,source);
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
    for(let tick=0; tick<120*45 && racers.some(r=>r.raw===null); tick++) {
      for (const [i,r] of racers.entries()) {
        const lip=JUMPS[r.jumps.length];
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
      assert.deepEqual(r.jumps.map(j=>j.id),[i,i]);
      assert.ok(r.jumps.every(j=>!j.failed));
    }
  }
});
