import {trick} from './tricks.mjs';

// IDs describe input devices, independent of which rider or lane they control.
// Face positions follow standard gamepad order: bottom, right, left, top.
const layouts = [
  {id:'wasd', label:'WASD', gas:'KeyW', brake:'KeyS', left:'KeyA', right:'KeyD',
    mods:['KeyQ','KeyE'], jump:['Space'], faces:['KeyG','KeyH','KeyF','KeyT']},
  {id:'arrows', label:'Arrows', gas:'ArrowUp', brake:'ArrowDown', left:'ArrowLeft', right:'ArrowRight',
    mods:['Comma','Period'], jump:['Slash','ShiftRight'], faces:['KeyK','KeyL','KeyJ','KeyI']},
  // Buttons on the screen, one set for each player. The game presses them by name.
  ...[0,1].map(i=>({id:'touch'+i, touch:true, gas:i+':gas', brake:i+':brake', left:i+':left', right:i+':right',
    mods:[], jump:[i+':trick'], faces:[]})),
];
const codes = new Map();
for (const layout of layouts) {
  for (const code of [layout.gas,layout.brake,layout.left,layout.right,...layout.mods,...layout.jump,...layout.faces]) codes.set(code,layout);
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
    : /playstation|dualshock|054c/i.test(pad.id) ? 'PlayStation'
    : /nintendo|057e|joy-?con|^pro controller/i.test(pad.id) ? 'Switch' : 'Gamepad';
  return name+' '+(pad.index+1);
}

export function devices(source=globalThis.navigator) {
  const list=layouts.filter(l=>!l.touch).map(({id,label})=>({id,label}));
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
const dead = v => Math.sign(v)*Math.min(1,Math.max(0,(Math.abs(v)-.14)/.86)) || 0;

// Style moves by button. Simple: the four face buttons, and four more with a
// shoulder button (Q or E on a keyboard) held.
const FACES={
  plain:['Superman','Tailwhip','Barspin','No-hander'].map(trick),
  left:['Superman','Saran wrap','Whip','Nothing'].map(trick),
  right:['Tsunami','Saran wrap','Whip','Nothing'].map(trick)
};
// Racer: one or both triggers with a direction.
const TRIGGER={
  [RT]:{up:'Barspin',side:'Whip',down:'Nothing'},
  [LT]:{up:'Tsunami',side:'Saran wrap',down:'Nothing'},
  [LT|RT]:{up:'No-hander',side:'Tailwhip',down:'Superman'}
};
// was: the direction so far. It gives way only to a clearly different one, so a thumb between two of them does not flicker.
const way=(x,y,was)=>{const a=Math.abs(x),b=Math.abs(y);return Math.max(a,b)<(was?.35:.5)?'':a*(!was?1:was==='side'?1.4:.7)>=b?'side':y<0?'up':'down';};

// Whatever steered or pedalled up to the lip does nothing in the air until it
// has been let go. Only what was pressed just before counts as meant for a trick.
// Never the pedal: many pump it right up to the lip.
const EARLY=150;

export function createControls(target=globalThis.window,source=globalThis.navigator,now=()=>performance.now(),racing=()=>false) {
  // down: keys that are pressed right now, whatever the game made of them.
  const held=new Map(), tapped=new Set(), states=new Map(), down=new Set(), menus=new Map();
  // queue: face buttons pressed and not answered yet. dir, trig, grab: Racer's direction, its triggers now and at the start of the move.
  const state=id=>{let s=states.get(id);if(!s)states.set(id,s={air:false,stale:new Set(),since:new Map(),mask:0,queue:[],dir:'',trig:0,grab:0,taken:false,face:null,wait:false});return s;};
  function press(code) {
    const layout=codes.get(code);
    if (!layout || held.has(code)) return;
    held.set(code,now());
    // Buffer fast taps that begin and end between animation frames.
    tapped.add(code);
    const face=layout.faces.indexOf(code);
    if (face!==-1) line(state(layout.id),face,held.has(layout.mods[0])?'left':held.has(layout.mods[1])?'right':'plain');
  }
  const line=({queue},face,set)=>{queue.push([face,set,now()]);if(queue.length>3)queue.shift();};
  const release=code=>{held.delete(code);};
  function keydown(event) {
    // Two people share these keys. A finger that lies on Ctrl or Alt must not make all the others dead while they race. In the menus the shortcuts of the browser stay free.
    if (!codes.has(event.code) || event.metaKey || (event.ctrlKey || event.altKey) && !racing() || event.defaultPrevented) return;
    if (event.target?.isContentEditable || event.target?.closest?.('input,textarea,select')) return;
    // A button in a menu means only Space. Any other key may be the pedal, held ready for the race.
    if (event.target?.closest?.('button,a')) { if (event.code!=='Space') down.add(event.code); return; }
    event.preventDefault();down.add(event.code);
    if (!event.repeat) press(event.code);
  }
  function keyup(event) { down.delete(event.code);release(event.code); }
  // Out of sight nobody tells when a key is let go.
  function blur() { down.clear();clear(); }
  let seen=-1; // when somebody last looked at the devices
  /** For a pause and a new start. What is still held goes on with what it did: pedalling, turning the bike, or nothing until it is pressed again. */
  function clear() {
    tapped.clear();
    for (const code of held.keys()) if (!down.has(code)) held.delete(code);
    // Pressed during the pause it starts nothing in the air. It may be the pedal, held ready.
    for (const code of down) if (!(held.get(code)<=seen)) held.set(code,-1e9);
    // A held Menu / Options must not reopen pause right after resuming.
    for (const pad of gamepads(source)) if (available(pad)) { state(padId(pad)).mask=buttonMask(pad);menus.set(padId(pad),look(pad)); }
  }
  // A gamepad in a menu. The d-pad and the left stick mean the same.
  const look=(pad,was)=>{
    const x=Number(pressed(pad.buttons[15]))-Number(pressed(pad.buttons[14]))||pad.axes[0]||0,y=Number(pressed(pad.buttons[13]))-Number(pressed(pad.buttons[12]))||pad.axes[1]||0,far=was?.x||was?.y?.35:.6;
    const side=Math.abs(x)>Math.abs(y);return {mask:buttonMask(pad,was?.mask),x:side&&Math.abs(x)>far?Math.sign(x):0,y:!side&&Math.abs(y)>far?Math.sign(y):0,next:was?.next??Infinity};
  };
  /** What every gamepad asks for in a menu: one step to the side or down {x,y}, press, back, start. busy: a face button is down. A direction that is held repeats. */
  function menu() {
    const list=[],time=now();
    for (const pad of gamepads(source)) {
      if (!available(pad)) continue;
      // The press that wakes a gamepad only introduces it.
      const id=padId(pad),was=menus.get(id)||look(pad),is=look(pad,was),edge=is.mask&~was.mask,turned=is.x!==was.x||is.y!==was.y,step=(is.x||is.y)&&(turned||time>=was.next);
      if(turned)is.next=time+420;else if(step)is.next=time+140;
      menus.set(id,is);
      list.push({id,x:step?is.x:0,y:step?is.y:0,press:!!(edge&1),back:!!(edge&2),start:!!(edge&MENU),busy:!!(is.mask&15)});
    }
    return list;
  }

  // Works out which of the named inputs are fresh. active: name => pressed. since: name => time of the press.
  function sift(s,context,names,active,since) {
    const air=!!context?.air;
    if(air&&!s.air){s.up=now();s.queue=s.queue.filter(q=>q[2]>=now()-EARLY);s.stale.clear();for(const n of names)if(active(n)&&(n==='gas'||since(n)<now()-EARLY))s.stale.add(n);}
    if(!air&&s.air){s.wait=active('brake');s.stale.clear();}
    s.air=air;
    for(const n of s.stale)if(!active(n)||since(n)>s.up)s.stale.delete(n);
    if(!active('brake'))s.wait=false;
    return n=>active(n)&&!s.stale.has(n)&&since(n)>=0;
  }
  // The same decisions for keys, screen and gamepads. raw: {gas,brake,steer,jump,any,x,y,down,trig}.
  function decide(s,context,raw,fresh) {
    const air=!!context?.air,input={gas:raw.gas,brake:s.wait?0:raw.brake,steer:raw.steer,jump:false,flip:0,spin:0,move:-1,hold:false,pause:!!raw.pause};
    if(!air){s.dir='';s.trig=0;s.face=null;s.queue=s.queue.filter(q=>raw.down(q[0]));s.rest&&=raw.jump;input.jump=raw.jump&&!s.rest;return input;}
    // The jump button that did something else in the air, a pose with a shoulder button or Racer's backflip, bends no knees after the landing until it is pressed again.
    input.brake=0;input.jump=raw.any;s.rest=raw.jump&&!raw.any;
    if(context.racer){
      s.queue.length=0;
      input.flip=Number(fresh('bottom'))-Number(fresh('top'));input.spin=Number(fresh('right'))-Number(fresh('left'));
      // Fingers never leave at once. A new direction or one more trigger asks for a move, a trigger that is let go first only ends it.
      const dir=raw.trig?way(raw.x,raw.y,s.dir):'',trig=dir?raw.trig:0;
      if(dir&&(dir!==s.dir||trig&~s.trig)){input.move=trick(TRIGGER[trig][dir]);s.grab=trig;}
      s.dir=dir;s.trig=trig;input.hold=!!dir&&trig===s.grab;
    } else {
      input.flip=raw.y;input.spin=raw.x;
      const next=s.queue.shift();
      if(next){s.face=next[0];input.move=FACES[next[1]][next[0]];}
      input.hold=s.face!==null&&raw.down(s.face);
    }
    return input;
  }

  function read(id,context) {
    seen=now();
    const layout=layouts.find(l=>l.id===id);
    if (layout) {
      const s=state(id),down=code=>held.has(code)||tapped.has(code),any=list=>list.some(down);
      const name={gas:layout.gas,brake:layout.brake,west:layout.left,east:layout.right,bottom:layout.faces[0],right:layout.faces[1],left:layout.faces[2],top:layout.faces[3]};
      const since=n=>held.get(name[n])??now(),fresh=sift(s,context,Object.keys(name),n=>down(name[n]),since);
      // Two opposite keys at once: in the air the later one counts, so that no press goes unanswered.
      const turn=(a,b)=>fresh(a)&&fresh(b)?Math.sign(since(a)-since(b)):Number(fresh(a))-Number(fresh(b));
      const x=turn('east','west'),y=turn('brake','gas');
      const jump=any(layout.jump),input=decide(s,context,{
        gas:Number(down(layout.gas)),brake:Number(down(layout.brake)),steer:Number(down(layout.right))-Number(down(layout.left)),
        jump:jump||!!context?.racer&&down(layout.faces[0]),any:jump,x,y,down:i=>held.has(layout.faces[i]),
        trig:(down(layout.mods[0])?LT:0)|(down(layout.mods[1])?RT:0)
      },fresh);
      for(const code of tapped)if(codes.get(code)===layout)tapped.delete(code);
      return input;
    }
    for (const pad of gamepads(source)) {
      if (!available(pad) || padId(pad)!==id) continue;
      const s=state(id),mask=buttonMask(pad,s.mask),edge=mask&~s.mask;s.mask=mask;
      const cross=i=>pressed(pad.buttons[i]),sx=Number(cross(15))-Number(cross(14))||dead(pad.axes[0]||0),sy=Number(cross(13))-Number(cross(12))||dead(pad.axes[1]||0);
      const rx=dead(pad.axes[2]||0),ry=dead(pad.axes[3]||0);
      // A direction counts from .35 on, and until the stick is clearly back: a thumb that trembles there does not press again and again.
      const lean=(n,v)=>v>(s.since.has(n)?.2:.35);
      const on={west:lean('west',-sx),east:lean('east',sx),up:lean('up',-sy),down:lean('down',sy),brake:amount(pad.buttons[6])>.3,trick:!!(mask&(LB|RB)),bottom:!!(mask&1),right:!!(mask&2),left:!!(mask&4),top:!!(mask&8)};
      for(const n in on)if(on[n]){if(!s.since.has(n))s.since.set(n,now());}else s.since.delete(n);
      const fresh=sift(s,context,Object.keys(on),n=>on[n],n=>s.since.get(n));
      // The right stick only ever turns the bike, so it needs no sifting.
      const push=(v,less,more)=>fresh(v<0?less:more)?Math.sign(v)*Math.max(.36,Math.abs(v)):0;
      const x=Math.abs(rx)>.35?rx:push(sx,'west','east'),y=Math.abs(ry)>.35?ry:push(sy,'up','down');
      // A stick runs in a round gate: in its corner about .66 is left each way. There it turns the bike both ways as fast as two keys do.
      const a=Math.abs(x),b=Math.abs(y),more=1+.52*Math.min(a,b)/(Math.max(a,b)||1),full=v=>Math.min(1,Math.max(-1,v*more));
      const set=mask&LB?'left':mask&RB?'right':'plain';
      // A pressed together with a shoulder button belongs to that move until it is let go, whichever of the two goes first.
      if(edge&1)s.taken=set!=='plain';
      if(!context?.racer)for(let i=0;i<4;i++)if(edge&(1<<i)&&(i||set!=='plain'))line(s,i,set);
      return decide(s,context,{
        gas:amount(pad.buttons[7]),brake:amount(pad.buttons[6]), // RT / R2, LT / L2
        steer:sx,jump:!!(mask&1),any:context?.racer?fresh('trick'):!!(mask&1)&&!s.taken, // A / Cross
        x:full(x),y:full(y),down:i=>!!(mask&(1<<i)),trig:mask&TRIGGERS,pause:!!(edge&MENU)
      },fresh);
    }
    states.delete(id);
    return null;
  }
  target.addEventListener('keydown',keydown);
  target.addEventListener('keyup',keyup);
  target.addEventListener('blur',blur);
  return {read,menu,clear,press,release,dispose(){
    target.removeEventListener('keydown',keydown);
    target.removeEventListener('keyup',keyup);
    target.removeEventListener('blur',blur);
    blur();
  }};
}
