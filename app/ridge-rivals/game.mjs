import {RIDERS,TRICKS,JUMPS,FINISH,clamp,cycle,advance,cpu,standings,scoreRun,newRun,laneName} from './race.mjs';
import {createControls,devices} from './controls.mjs';
import {createView} from './view.mjs';
import {createAudio} from './audio.mjs';

const seconds = ms => (ms/1000).toFixed(3);
const medal = '<svg viewBox="0 0 52 30" fill="currentColor" aria-hidden="true"><path d="M0 28 20 2l7 10 8-12 17 28H40l-7-12-4 7-9-11L9 28Z"/><path d="m13 28 7-10 7 10Z"/></svg>';
const paw = '<svg viewBox="0 0 25 23" fill="currentColor" aria-hidden="true"><ellipse cx="4" cy="10" rx="2.4" ry="3.5"/><ellipse cx="9" cy="5" rx="2.6" ry="4"/><ellipse cx="16" cy="5" rx="2.6" ry="4"/><ellipse cx="21" cy="10" rx="2.4" ry="3.5"/><path d="M6 16Q12 5 19 16Q23 24 13 21Q2 24 6 16"/></svg>';
const action=(id,label,style='')=>`<button type="button" data-action="${id}" class="${style}">${label}</button>`;
const options=(id,values,selected)=>`<div class="rr-options">${values.map(v=>`<button data-action="${id}" data-value="${v}" aria-pressed="${v===selected}">${v}</button>`).join('')}</div>`;
const keyHints={
  wasd:['W','A D','S','Q / E','Space'],
  arrows:['↑','← →','↓',', / .','Right Shift'],
  pad:['RT / R2','Stick','LT / L2','LB RB / L1 R1','A / ×'],
  touch:['Pedal','◀ ▶','Brake','− / +','Trick']
};
const hints=id=>keyHints[id]||keyHints.pad;
const guide=`<p class="rr-kicker">Corgi Ridge • Speed & style</p><h2>How to race</h2>
<p>Pedal downhill and steer onto the turquoise arrows for a boost. Stay off the high edges. Both jumps launch you automatically.</p>
<table><thead><tr><th>Action</th><th>WASD</th><th>Arrows</th><th>Xbox / PS5</th></tr></thead>
<tbody>${['Pedal','Steer','Brake','Pick trick','Hold trick'].map((s,i)=>`<tr><th>${s}</th><td>${keyHints.wasd[i]}</td><td>${keyHints.arrows[i]}${i===4?' or /':''}</td><td>${keyHints.pad[i]}</td></tr>`).join('')}</tbody></table>
<p>Use <b>Esc</b> or <b>Menu / Options</b> to pause. Choose each controller in the rider menu after pressing one of its buttons.</p>
<h3>Hold on the ramp. Release in green.</h3><p>Pick a trick on the ground. Hold just before the lip, then release inside the green band. Aim for its center for a perfect score. More difficult moves have narrower windows.</p>
<div class="rr-tricks">${TRICKS.map(t=>`<span>${t.name} <b>${t.points}</b></span>`).join('')}</div>
<p>Each point saves 0.01 s. Execution adds or subtracts up to 10 points. Repeating a move on the same run costs 50 points. A missed trick earns zero.</p>
<h3>Lowest combined time wins</h3><p>Each run caps the speed gap at 2.250 s before subtracting up to 1.500 s per jump. Riders swap lanes after run one. The second run breaks a tie.</p>`;
function report(runs) {
  const {totals,tiebreak,winner}=standings(runs);
  const name=i=>runs[0][i].name;
  const line=(label,fn,cls='')=>`<tr class="${cls}"><th>${label}</th>${[0,1].map(i=>`<td>${fn(i)}</td>`).join('')}</tr>`;
  const summary=runs.length===2;
  return `<p class="rr-kicker">${medal} Corgi Ridge • ${summary?'Final results':'Run 1 complete'}</p>
    <h2>${winner<0?'Dead heat':name(winner)+(summary?' wins!':' leads')}</h2>
    <p>${tiebreak?'Run 2 breaks the tie.':winner<0?'Equal adjusted times.':seconds(Math.abs(totals[0]-totals[1]))+' s '+(summary?'overall margin':'ahead after tricks')}</p>
    <table><thead>${line('Rider',name)}</thead><tbody>
    ${runs.map((run,n)=>line('Run '+(n+1)+' • raw',i=>laneName(run[i].lane)+' · '+seconds(run[i].raw))+
      line('After gap cap',i=>seconds(run[i].capped))+
      [0,1].map(k=>line('Jump '+(k+1),i=>{
        const j=run[i].jumps[k];return `<b>${j.name}</b> −${seconds(j.bonus)}<small>${j.grade}${j.repeated?' • Repeat −50':''}</small>`;
      })).join('')+line('Adjusted',i=>seconds(run[i].adjusted)+' s','rr-total')).join('')}
    ${summary?line('Combined',i=>seconds(totals[i])+' s','rr-total'):''}</tbody></table>
    <p class="rr-note">Speed gap capped at 2.250 s, then up to 1.500 s off each jump. Lowest total wins. Run 2 breaks ties.</p>
    ${summary?'':`<h3>Lanes swapped</h3><p>${name(0)} rides right. ${name(1)} rides left. Your controls stay the same.</p>`}
    <div class="rr-row">${action(summary?'start':'next',summary?'Race again ↻':'Start run 2 →','rr-go')}${action('menu','Main menu')}</div>`;
}

export function mount(root, audioBase, home='') {
  root.innerHTML='<canvas aria-label="Mountain bike race on Corgi Ridge"></canvas><section class="rr-ui"></section>';
  const canvas=root.querySelector('canvas'),ui=root.querySelector('.rr-ui');
  const view=createView(canvas),controls=createControls(),audio=createAudio(audioBase);
  const touch=matchMedia('(pointer: coarse)').matches;
  const cfg={mode:touch?'Solo':'2 players',rider:'Preston',level:'Medium',ids:[touch?'touch':'wasd','arrows'],effects:.8,music:.29,quality:touch?'balanced':'high'};
  try {const p=JSON.parse(localStorage.getItem('ridge-sound')||'{}');for(const key of ['music','effects'])if(Number.isFinite(p[key]))cfg[key]=clamp(p[key]);}catch{}
  view.setQuality(cfg.quality);audio.levels(cfg.effects,cfg.music);
  let phase='lobby',overlay='',prior='',reason='',riders=newRun(),runs=[],run=1;
  let countdown=0,clock=0,t=0,last=0,acc=0,settle=0,raf,menuTimer=0,available='',hud=[],hudTime=0;
  const touches=[new Set(),new Set()],clean=new AbortController();
  const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:clean.signal});
  const solo=()=>cfg.mode==='Solo',running=()=>phase==='countdown'||phase==='race';
  const slots=()=>solo()?[0]:[0,1];
  const choices=()=>[...devices(),{id:'touch',label:'Touch'}];
  const missing=()=>slots().find(i=>!choices().some(d=>d.id===cfg.ids[i]));
  const reset=()=>{controls.clear();touches.forEach(s=>s.clear());document.activeElement?.blur();};
  function bindings(){
    return slots().map(i=>{
      const id=cfg.ids[i],keys=hints(id),list=choices();
      const name=phase==='paused'?riders[i].name:i?RIDERS.find(n=>n!==cfg.rider):cfg.rider;
      return `<div class="rr-binding"><div><b><i class="${name}">P${i+1}</i> ${name}</b>
        <select aria-label="${name} controls" data-slot="${i}">
        ${list.some(d=>d.id===id)?'':'<option selected disabled>Disconnected</option>'}
        ${list.map(d=>`<option value="${d.id}" ${id===d.id?'selected':''}>${d.label}</option>`).join('')}</select></div>
        <small>${id==='touch'?'Steer with ◀ ▶ · Tap Pedal or Brake':keys[0]+' pedal · '+keys[1]+' steer · '+keys[2]+' brake'}<br>${keys[3]} pick trick · Hold ${keys[4]} on ramp</small></div>`;
    }).join('')+'<p class="rr-note">Press a controller button to connect, then select it above.</p>';
  }
  const sound=()=>`<p class="rr-kicker">Sound & display</p><h2>Settings</h2>
    ${['effects','music'].map(key=>`<label class="rr-slider"><span>${key==='music'?'Music • High Line':'Bike & effects'}</span><output>${Math.round(cfg[key]*100)}%</output>
    <input aria-label="${key}" type="range" data-level="${key}" min="0" max="100" value="${Math.round(cfg[key]*100)}"></label>`).join('')}
    <h3>Graphics</h3>${options('quality',['High','Balanced'],cfg.quality==='high'?'High':'Balanced')}
    <p>High gives sharper details. Balanced reduces the resolution for slower devices.</p>`;
  function lobby(){
    const warning=missing()!==undefined?'<p class="rr-warning">Controller disconnected. Choose an input.</p>':'';
    return `<div class="rr-intro"><div class="rr-setup">
      <div class="rr-kicker">${medal} Speed & style</div><h1>RIDGE<span>RIVALS</span></h1>
      <div class="rr-course"><b>Corgi Ridge</b><span>420 m &nbsp; / &nbsp; 2 runs &nbsp; / &nbsp; 2 jumps</span></div>
      ${options('mode',['2 players','Solo'],cfg.mode)}
      ${solo()?`<div class="rr-choose"><small>Rider</small>${options('rider',RIDERS,cfg.rider)}</div><div class="rr-choose"><small>CPU</small>${options('level',['Easy','Medium','Hard'],cfg.level)}</div>`:''}
      <div class="rr-inputs">${bindings()}</div>${warning}
      ${action('start','Start race <span>➜</span>','rr-go')}
      <div class="rr-row">${action('guide','How to play')}${action('settings','Settings')}</div>
      ${home?`<a class="rr-back" href="${home}">← Back to games</a>`:''}
      </div>${action('pups',paw+' Meet the pups','rr-pups')}</div>`;
  }
  function touchPanel(i){
    const btn=(id,label)=>`<button data-touch="${i}:${id}">${label}</button>`;
    return `<div class="rr-touch"><div>${btn('left','◀')}${btn('right','▶')}</div><div>${btn('prev','−')}${btn('next','+')}${btn('trick','Trick')}${btn('brake','Brake')}${btn('gas','Pedal')}</div></div>`;
  }
  function panel(i){
    const r=riders[i],keys=hints(cfg.ids[i]);
    return `<div class="rr-player ${r.name} ${cfg.ids[i]==='touch'?'has-touch':''}">
      <div class="rr-name"><i>P${i+1}</i> ${r.name} <small>${laneName(r.lane)} lane</small></div>
      <div class="rr-track"><i></i><b></b><b></b><em></em></div>
      <div class="rr-speed"><strong>0</strong> km/h</div>
      <div class="rr-call"></div>
      <div class="rr-trick"><div><span>${keys[3]} &nbsp; ‹</span><b></b><span>›</span></div><small></small>
        <div class="rr-timing"><i></i><em></em></div></div>
      <span class="rr-gap"></span>
      ${cfg.ids[i]==='touch'?touchPanel(i):''}</div>`;
  }
  const dialog=(html,cls='')=>`<div class="rr-dim"><div class="rr-card ${cls}" role="dialog">${html}</div></div>`;
  function paint(){
    hud=[];
    if(overlay==='pups')ui.innerHTML=`<div class="rr-pet-view"><h2>Shuki & Taco</h2><p>Shuki wears blue. Taco wears red.</p>${action('back','Back to the ridge','rr-go')}</div>`;
    else if(overlay)ui.innerHTML=dialog((overlay==='guide'?guide:sound())+action('back','Done','rr-go'));
    else if(phase==='lobby')ui.innerHTML=lobby();
    else if(phase==='paused')ui.innerHTML=dialog(`<p class="rr-kicker">Corgi Ridge • Run ${run}</p><h2>Paused</h2>
      ${reason?'<p class="rr-warning">'+reason+'</p>':''}${bindings()}${action('resume','Resume →','rr-go')}
      <div class="rr-row">${action('guide','Controls')}${action('settings','Settings')}${action('menu','Main menu')}</div>`);
    else if(phase==='swap'||phase==='results') ui.innerHTML=dialog(report(runs),'rr-results');
    else {
      ui.innerHTML=`<div class="rr-hud ${solo()?'':'rr-split'}">${slots().map(panel).join('')}</div>
        <div class="rr-clock">Run ${run} / 2 <strong></strong></div>${action('pause','Ⅱ','rr-pause')}
        <div class="rr-count"></div>`;
      ui.querySelector('.rr-pause').setAttribute('aria-label','Pause');
      hud=[...ui.querySelectorAll('.rr-player')].map(el=>Object.fromEntries(['.rr-track i','.rr-track em','.rr-speed strong','.rr-call','.rr-trick b','.rr-trick small','.rr-timing i','.rr-timing em','.rr-gap'].map(s=>[s,el.querySelector(s)])));
      hudTime=0;drawHud();
    }
  }
  const set=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
  function drawHud() {
    const count=ui.querySelector('.rr-count');
    if(!count)return;
    set(count,countdown>0?String(Math.ceil(countdown)):clock<.62?'GO!':'');
    set(ui.querySelector('.rr-clock strong'),seconds(Math.round(clock*1000))+' s');
    hud.forEach((nodes,i)=>{
      const r=riders[i],other=riders[1-i],pick=TRICKS[r.selected],next=JUMPS[r.jumps.length],gap=Math.round(r.s-other.s);
      const distance=Math.ceil(next-r.s),keys=hints(cfg.ids[i]);
      const status=r.jumps.at(-1);
      set(nodes['.rr-speed strong'],String(Math.round(r.speed*3.6)));
      nodes['.rr-track i'].style.width=clamp(r.s/FINISH)*100+'%';
      nodes['.rr-track em'].style.left=clamp(other.s/FINISH)*100+'%';
      set(nodes['.rr-gap'],(solo()?other.name+' · ':'')+(r.raw!==null?'Finished':gap===0?'Side by side':Math.abs(gap)+' m '+(gap>0?'ahead':'behind')));
      const message=r.raw!==null?seconds(r.raw)+' s • Finished':r.feedback?`${status.grade} ${status.repeated?'• Repeat ':''}−${seconds(status.bonus)} s`:
        r.air?(r.released>=0?'Landing…':r.started<0?'Hold '+keys[4]+'!':'Release in green!'):
        distance<29?'Hold '+keys[4]+' now':r.boost?'Speed boost!':'';
      set(nodes['.rr-call'],message);
      set(nodes['.rr-trick b'],r.jumps.length===2?'Finish':pick.name);
      set(nodes['.rr-trick small'],r.air?'Jump '+(r.jumps.length+1):r.jumps.length===2?Math.max(0,Math.ceil(FINISH-r.s))+' m remaining':
        (r.jumps[0]?.id===r.selected?'Repeat −50 • ':'')+'Jump '+(r.jumps.length+1)+' in '+distance+' m · Hold '+keys[4]);
      const band=nodes['.rr-timing i'];
      band.parentElement.hidden=r.jumps.length===2;
      band.style.left=(pick.target-pick.window)*100+'%';band.style.width=pick.window*200+'%';
      nodes['.rr-timing em'].style.left=(r.started<0?0:Math.max(0,(r.released<0?r.air:r.released)-r.started))*100+'%';
    });
  }
  function pause(message='') {
    if(!running())return;
    prior=phase;phase='paused';reason=message;reset();paint();
  }
  function doAction(id,value) {
    audio.unlock();
    if(id==='back')overlay='';
    else if(['guide','settings','pups'].includes(id))overlay=id;
    else if(['mode','rider','level'].includes(id))cfg[id]=value;
    else if(id==='quality'){cfg.quality=value.toLowerCase();view.setQuality(cfg.quality);}
    else if(id==='pause')return pause();
    else if(id==='resume') {
      if(missing()!==undefined){reason='Reconnect your controller or choose another input.';paint();return;}
      reset();phase=prior;
    } else if(id==='menu') {reset();phase='lobby';riders=newRun(cfg.rider);runs=[];reason='';}
    else if(id==='start'||id==='next') {
      if(missing()!==undefined){
        if (id==='next') {
          countdown=3;clock=0;acc=0;settle=0;phase='countdown';
          pause('Controller disconnected. Choose an input to start run 2.');
        } else {phase='lobby';paint();}
        return;
      }
      if(id==='start'){runs=[];run=1;riders=newRun(cfg.rider);}
      reset();phase='countdown';clock=0;settle=0;acc=0;countdown=3;
    }
    paint();
  }
  listen(ui,'click',e=>{const b=e.target.closest('[data-action]');if(b)doAction(b.dataset.action,b.dataset.value);});
  listen(ui,'change',e=>{
    const el=e.target;if(el.dataset.slot===undefined)return;
    const i=Number(el.dataset.slot);
    if(cfg.ids[1-i]===el.value)cfg.ids[1-i]=cfg.ids[i];
    cfg.ids[i]=el.value;reason=missing()===undefined?'':'Choose an input for each rider.';paint();
  });
  listen(ui,'input',e=>{
    const el=e.target,key=el.dataset.level;if(!key)return;
    cfg[key]=Number(el.value)/100;el.previousElementSibling.textContent=el.value+'%';
    audio.unlock();audio.levels(cfg.effects,cfg.music);
    try{localStorage.setItem('ridge-sound',JSON.stringify({effects:cfg.effects,music:cfg.music}));}catch{}
  });
  listen(ui,'pointerdown',e=>{
    const b=e.target.closest('[data-touch]');if(!b)return;
    e.preventDefault();b.setPointerCapture(e.pointerId);
    const [i,key]=b.dataset.touch.split(':');
    if(key==='prev'||key==='next')cycle(riders[i],key==='prev'?-1:1);
    else touches[i].add(key);
  });
  for(const ev of ['lostpointercapture','pointerup','pointercancel'])listen(ui,ev,e=>{
    const b=e.target.closest('[data-touch]');if(!b)return;
    const [i,key]=b.dataset.touch.split(':');touches[i].delete(key);
  });
  listen(window,'keydown',e=>{
    if(e.repeat)return;
    if(e.code==='Escape'){
      if(overlay)doAction('back');else if(phase==='paused')doAction('resume');else pause();
    } else if(e.code==='Enter'&&!overlay&&!e.target.closest('button,select,input,a')&&!running()) {
      doAction(phase==='paused'?'resume':phase==='swap'?'next':'start');
    }
  });
  listen(window,'blur',()=>pause());
  listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  function read(i) {
    if(cfg.ids[i]!=='touch')return controls.read(cfg.ids[i]);
    const p=touches[i];return {gas:+p.has('gas'),brake:+p.has('brake'),steer:+p.has('right')-p.has('left'),trick:p.has('trick')};
  }
  function tick(dt) {
    const inputs=slots().map(read);
    if(inputs.some(v=>!v))return pause('Controller disconnected. Reconnect it or select another input.');
    if(inputs.some(v=>v.pause))return pause();
    inputs.forEach((v,i)=>{if(v.cycle)cycle(riders[i],v.cycle);});
    if(countdown>0){countdown=Math.max(0,countdown-dt);if(!countdown)phase='race';return;}
    acc+=dt;
    const step=1/120;
    while(acc>=step) {
      advance(riders[0],inputs[0],step,clock);
      advance(riders[1],solo()?cpu(riders[1],cfg.level,run):inputs[1],step,clock);
      clock+=step;acc-=step;
      if(riders.every(r=>r.raw!==null)) {
        settle+=step;
        if(settle>.64) {
          runs.push(scoreRun(riders));reset();
          phase=run===1?'swap':'results';
          if(phase==='swap'){run=2;riders=newRun(cfg.rider,run);}
          paint();return;
        }
      }
    }
  }
  function loop(now) {
    const dt=last?Math.min((now-last)/1000,.12):0;last=now;
    if(running())tick(dt);
    else {
      if(now>menuTimer){
        menuTimer=now+400;
        const ids=choices().map(d=>d.id).join();
        if(ids!==available){available=ids;if(missing()===undefined)reason='';if(!overlay && ['lobby','paused'].includes(phase))paint();}
      }
      if(!overlay && slots().some(i=>cfg.ids[i].startsWith('pad')&&read(i)?.pause))
        doAction(phase==='paused'?'resume':phase==='swap'?'next':'start');
    }
    if(phase!=='paused')t+=dt;
    if(hud.length && now>hudTime){drawHud();hudTime=now+32;}
    view.draw(riders,phase,solo(),t,phase==='paused'?0:dt,overlay==='pups');
    audio.update(riders,phase,solo(),countdown);
    raf=requestAnimationFrame(loop);
  }
  // Read-only diagnostic snapshot for repeatable browser checks.
  if(new URLSearchParams(location.search).has('stats'))root.snapshot=()=>({
    phase,run,countdown,clock,riders:structuredClone(riders),runs:structuredClone(runs),stats:view.stats()
  });
  paint();raf=requestAnimationFrame(loop);
  return ()=>{cancelAnimationFrame(raf);clean.abort();controls.dispose();audio.dispose();view.dispose();delete root.snapshot;root.replaceChildren();};
}
