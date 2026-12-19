// IDs describe input devices, independent of which rider or lane they control.
const keyboards = [
  {id:'wasd', label:'WASD', gas:'KeyW', brake:'KeyS', left:'KeyA', right:'KeyD',
    prev:'KeyQ', next:'KeyE', tricks:['Space']},
  {id:'arrows', label:'Arrows', gas:'ArrowUp', brake:'ArrowDown', left:'ArrowLeft', right:'ArrowRight',
    prev:'Comma', next:'Period', tricks:['Slash','ShiftRight']},
];
const codes = new Map();
for (const layout of keyboards) {
  for (const code of [layout.gas,layout.brake,layout.left,layout.right,layout.prev,layout.next,...layout.tricks]) {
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
// Standard mapping in Xbox / PlayStation order: LB / L1, RB / R1, Menu / Options.
function edgeButtons({buttons}) {
  return Number(pressed(buttons[4])) | (Number(pressed(buttons[5]))<<1) | (Number(pressed(buttons[9]))<<2);
}

function samplePad({buttons,axes}, down) {
  const axis=axes[0] || 0;
  const stick=Math.sign(axis)*Math.min(1,Math.max(0,(Math.abs(axis)-.14)/.86));
  const left=pressed(buttons[14]),right=pressed(buttons[15]);
  return {
    gas:amount(buttons[7]), brake:amount(buttons[6]), // RT / R2, LT / L2
    steer:left||right ? Number(right)-Number(left) : stick || 0,
    trick:pressed(buttons[0]), // A / Cross
    cycle:Number(!!(down&2))-Number(!!(down&1)), pause:!!(down&4),
  };
}

export function createControls(target=globalThis.window,source=globalThis.navigator) {
  const held=new Set(), cycles=new Map(), lastButtons=new Map();
  function keydown(event) {
    const layout=codes.get(event.code);
    if (!layout || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
    if (event.target?.isContentEditable || event.target?.closest?.('input,textarea,select,button,a')) return;
    event.preventDefault();
    if (event.repeat || held.has(event.code)) return;
    held.add(event.code);
    // Buffer fast taps that begin and end between animation frames.
    const direction=Number(event.code===layout.next)-Number(event.code===layout.prev);
    if (direction) cycles.set(layout.id,(cycles.get(layout.id)||0)+direction);
  }
  function keyup(event) { held.delete(event.code); }
  function clear() {
    held.clear();
    cycles.clear();
    lastButtons.clear();
    // A held Menu / Options must not reopen pause right after resuming.
    for (const pad of gamepads(source)) {
      if (available(pad)) lastButtons.set(padId(pad),edgeButtons(pad));
    }
  }
  function read(id) {
    const layout=keyboards.find(k=>k.id===id);
    if (layout) {
      const count=cycles.get(id)||0;
      if (count) cycles.set(id,count-Math.sign(count));
      return {
        gas:Number(held.has(layout.gas)), brake:Number(held.has(layout.brake)),
        steer:Number(held.has(layout.right))-Number(held.has(layout.left)),
        trick:layout.tricks.some(key=>held.has(key)), cycle:Math.sign(count), pause:false,
      };
    }
    for (const pad of gamepads(source)) {
      if (available(pad) && padId(pad)===id) {
        const buttons=edgeButtons(pad), down=buttons & ~(lastButtons.get(id)||0);
        lastButtons.set(id,buttons);
        return samplePad(pad,down);
      }
    }
    lastButtons.delete(id);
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
