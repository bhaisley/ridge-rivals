import {TRICKS} from './race.mjs';

// IDs describe input devices, independent of which rider or lane they control.
// Face positions follow standard gamepad order: bottom, right, left, top.
const keyboards = [
  {id:'wasd', label:'WASD', gas:'KeyW', brake:'KeyS', left:'KeyA', right:'KeyD',
    prev:'KeyQ', next:'KeyE', tricks:['Space'], faces:['KeyG','KeyH','KeyF','KeyT']},
  {id:'arrows', label:'Arrows', gas:'ArrowUp', brake:'ArrowDown', left:'ArrowLeft', right:'ArrowRight',
    prev:'Comma', next:'Period', tricks:['Slash','ShiftRight'], faces:['KeyK','KeyL','KeyJ','KeyI']},
];
const codes = new Map();
for (const layout of keyboards) {
  for (const code of [layout.gas,layout.brake,layout.left,layout.right,layout.prev,layout.next,...layout.tricks,...layout.faces]) {
    codes.set(code,layout);
  }
}

function gamepads(source) {
  try {
    return source?.getGamepads?.() || [];
  } catch {
    // An embedded page can have the Gamepad API disabled by its host.
    return [];
  }
}

const available = pad => pad && pad.connected !== false && pad.mapping === 'standard';
const padId = pad => 'pad'+pad.index;
function padLabel(pad) {
  const name = /dualsense|054c.*(0ce6|0df2)/i.test(pad.id) ? 'DualSense'
    : /xbox|xinput|045e/i.test(pad.id) ? 'Xbox'
    : /playstation|dualshock|054c/i.test(pad.id) ? 'PlayStation' : 'Gamepad';
  return name+' '+(pad.index+1);
}

export function devices(source=globalThis.navigator) {
  const list=keyboards.map(({id,label})=>({id,label}));
  // Keep the browser index. Slot 1 must stay assigned if slot 0 disconnects.
  for (const pad of gamepads(source)) {
    if (available(pad)) list.push({id:padId(pad),label:padLabel(pad)});
  }
  return list;
}

const amount = button => Math.min(1,Math.max(0,button?.value ?? Number(!!button?.pressed)));
const pressed = button => button?.pressed || amount(button) >= .5;
const LB=1<<4, RB=1<<5, LT=1<<6, RT=1<<7, MENU=1<<9, TRIGGERS=LT|RT;
// Keep analogue trigger jitter from registering a second squeeze.
function buttonMask({buttons},previous=0) {
  let mask=0;
  for (let i=0;i<=9;i++) {
    const bit=1<<i;
    const threshold=(previous&bit) ? .25 : .55;
    const active=(bit&TRIGGERS) ? amount(buttons[i])>=threshold : pressed(buttons[i]);
    if (active) mask|=bit;
  }
  return mask;
}

function samplePad({buttons,axes}, down) {
  const axis=axes[0] || 0;
  const stick=Math.sign(axis)*Math.min(1,Math.max(0,(Math.abs(axis)-.14)/.86));
  const left=pressed(buttons[14]),right=pressed(buttons[15]);
  return {
    gas:amount(buttons[7]), brake:amount(buttons[6]), // RT / R2, LT / L2
    steer:left||right ? Number(right)-Number(left) : stick || 0,
    trick:pressed(buttons[0]), // A / Cross
    cycle:Number(!!(down&RB))-Number(!!(down&LB)), pause:!!(down&MENU),
  };
}

const moves=Object.fromEntries(TRICKS.map(({name},i)=>[name,i]));
const sequences=[
  [null,'Flat spin 360','Cork spin','Frontflip'],
  ['Flat spin 360',null,'360','Tsunami'],
  ['Cork spin','360',null,'Saran wrap'],
  ['Backflip','Tsunami','Saran wrap',null],
];
function direction(x,y,both) {
  if (Math.max(Math.abs(x),Math.abs(y))<.5) return null;
  if (Math.abs(x)>=Math.abs(y)) return both?'Tailwhip':'Whip';
  if (y<0) return both?'No-hander':'Barspin';
  return both?'Superman':'Nothing';
}

// A per-device latch stays active until the second face button or the trigger
// chord is released. Recentring the stick alone must not end the trick.
function racer(state,input,context,mask,down,faces,vertical) {
  input.trick=false;
  input.cycle=0;
  input.move=null;
  if (!context.inZone && !context.air) {
    state.first=null;
    state.hold=0;
    state.armed=false;
    state.gas=input.gas;
    return input;
  }
  const triggers=mask&TRIGGERS;
  const fresh=down&TRIGGERS;
  if (state.hold && (mask&state.hold)!==state.hold) {
    state.hold=0;
    state.armed=false;
  }
  if (!state.hold) {
    for (const [face,at] of faces) {
      const combo=state.first!==null && at-state.at<=450 && sequences[state.first][face];
      if (combo && (mask&(1<<face))) {
        state.move=moves[combo];
        state.hold=1<<face;
        state.first=null;
        break;
      }
      state.first=face;
      state.at=at;
    }
  }
  if (!triggers) state.armed=false;
  if (fresh && !state.hold) state.armed=true;
  // Holding RT from the start is just pedaling. Adding LT in the zone arms a
  // two-trigger trick. Releasing LT then leaves RT available for the run-out.
  if (state.armed && (!state.hold || (!context.air && (state.hold&TRIGGERS)))) {
    const combo=direction(input.steer,vertical,triggers===TRIGGERS);
    if (combo) {
      state.hold=triggers;
      state.move=moves[combo];
      state.first=null;
    }
  }
  if (state.hold&TRIGGERS || state.armed) {
    input.brake=0;
    input.gas=Math.max(input.gas,state.gas);
    if (state.hold) input.steer=0;
  } else state.gas=input.gas;
  if (state.hold) {
    input.move=state.move;
    input.trick=true;
  }
  return input;
}

export function createControls(target=globalThis.window,source=globalThis.navigator,now=()=>performance.now()) {
  const held=new Set(), cycles=new Map(), lastButtons=new Map(), direct=new Map(), taps=new Map();
  function keydown(event) {
    const layout=codes.get(event.code);
    if (!layout || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
    if (event.target?.isContentEditable || event.target?.closest?.('input,textarea,select,button,a')) return;
    event.preventDefault();
    if (event.repeat || held.has(event.code)) return;
    held.add(event.code);
    const face=layout.faces.indexOf(event.code);
    if (face!==-1) {
      const queue=taps.get(layout.id) || [];
      queue.push([face,now()]);
      if (queue.length>4) queue.shift();
      taps.set(layout.id,queue);
    }
    // Buffer fast taps that begin and end between animation frames.
    const direction=Number(event.code===layout.next)-Number(event.code===layout.prev);
    if (direction) cycles.set(layout.id,(cycles.get(layout.id)||0)+direction);
  }
  function keyup(event) { held.delete(event.code); }
  function clear() {
    held.clear();
    cycles.clear();
    lastButtons.clear();
    direct.clear();
    taps.clear();
    // A held Menu / Options must not reopen pause right after resuming.
    for (const pad of gamepads(source)) {
      if (available(pad)) lastButtons.set(padId(pad),buttonMask(pad));
    }
  }
  function read(id,context) {
    if (!context?.direct) direct.delete(id);
    else if (!direct.has(id)) direct.set(id,{first:null,hold:0,armed:false,gas:0});
    const layout=keyboards.find(k=>k.id===id);
    if (layout) {
      const faces=taps.get(id) || [];
      taps.delete(id);
      const count=cycles.get(id)||0;
      if (count) cycles.set(id,count-Math.sign(count));
      const input={
        gas:Number(held.has(layout.gas)), brake:Number(held.has(layout.brake)),
        steer:Number(held.has(layout.right))-Number(held.has(layout.left)),
        trick:layout.tricks.some(key=>held.has(key)), cycle:Math.sign(count), pause:false,
      };
      if (!context?.direct) return input;
      cycles.delete(id);
      let mask=(held.has(layout.prev)?LT:0)|(held.has(layout.next)?RT:0);
      for(let i=0;i<4;i++) if(held.has(layout.faces[i]))mask|=1<<i;
      const down=mask&~(lastButtons.get(id)||0);
      lastButtons.set(id,mask);
      return racer(direct.get(id),input,context,mask,down,faces,input.brake-input.gas);
    }
    for (const pad of gamepads(source)) {
      if (available(pad) && padId(pad)===id) {
        const previous=lastButtons.get(id)||0;
        const buttons=buttonMask(pad,previous), down=buttons & ~previous;
        lastButtons.set(id,buttons);
        const input=samplePad(pad,down);
        if (!context?.direct) return input;
        const faces=[];
        for(let i=0;i<4;i++) if(down&(1<<i))faces.push([i,now()]);
        return racer(direct.get(id),input,context,buttons,down,faces,pad.axes[1]||0);
      }
    }
    lastButtons.delete(id);
    direct.delete(id);
    return null;
  }
  target.addEventListener('keydown',keydown);
  target.addEventListener('keyup',keyup);
  target.addEventListener('blur',clear);
  return {read,clear,dispose(){
    target.removeEventListener('keydown',keydown);
    target.removeEventListener('keyup',keyup);
    target.removeEventListener('blur',clear);
    clear();
  }};
}
