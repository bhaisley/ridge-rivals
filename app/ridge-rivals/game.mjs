import {RIDERS,LIPS,FINALE,FINISH,LEAD,EMPTY,clamp,advance,between,cpu,standings,scoreRun,newRun} from './race.mjs';
import {TRICKS,STYLES,COMBOS,GRADES,CHAIN,TOP,BACK,FRONT,TURN,factor,grade,named,near,parts,perform,tally,trick} from './tricks.mjs';
import {createControls,devices} from './controls.mjs';
import {createView} from './view.mjs';
import {createLine} from './render/line.mjs';
import {createRhythm} from './pace.mjs';
import {createAudio,createRumble,TRACKS} from './audio.mjs';
import {createFullscreen} from './fullscreen.mjs';

const seconds = ms => (ms/1000).toFixed(3);
const points = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,',');
const times = n => '×'+(+n.toFixed(2));
const count = (n,word) => n+' '+word+(n===1?'':'s');

// ---- pictures
const icon=(box,path)=>`<svg viewBox="0 0 ${box}" fill="currentColor" aria-hidden="true">${path}</svg>`;
const medal=icon('52 30','<path d="M0 28 20 2l7 10 8-12 17 28H40l-7-12-4 7-9-11L9 28Z"/><path d="m13 28 7-10 7 10Z"/>');
const paw=icon('25 23','<ellipse cx="4" cy="10" rx="2.4" ry="3.5"/><ellipse cx="9" cy="5" rx="2.6" ry="4"/><ellipse cx="16" cy="5" rx="2.6" ry="4"/><ellipse cx="21" cy="10" rx="2.4" ry="3.5"/><path d="M6 16Q12 5 19 16Q23 24 13 21Q2 24 6 16"/>');
const crown=icon('26 19','<path d="M4 19 0 4.5l7.3 4.3L13 0l5.7 8.8L26 4.5 22 19Z"/>');
const star=icon('20 19','<path d="m10 0 3 6.4 7 .9-5.1 4.8L16.2 19 10 15.6 3.8 19l1.3-6.9L0 7.3l7-.9Z"/>');
const audioBars=icon('24 24','<path d="M1 9h3v6H1zM6 4h3v16H6zM11 1h3v22h-3zM16 6h3v12h-3zM21 9h3v6h-3z"/>');
const corners=on=>icon('24 24','<path fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" d="'+
  (on?'M3 9h6V3M15 3v6h6M3 15h6v6M15 21v-6h6':'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6')+'"/>');
const screenLabel=on=>on?'Exit full screen':'Full screen';
const screenContent=on=>corners(on)+'<span>'+screenLabel(on)+'</span>';
const check=icon('20 16','<path d="m0 8.6 3.3-3.3 4 4L16.6 0 20 3.3 7.3 16Z"/>');
const cross=icon('18 18','<path d="m3.2 0 5.8 5.8L14.8 0 18 3.2 12.2 9l5.8 5.8-3.2 3.2L9 12.2 3.2 18 0 14.8 5.8 9 0 3.2Z"/>');
const alert=icon('20 18','<path fill-rule="evenodd" d="M10 0 20 18H0ZM8.7 6v6h2.6V6Zm0 7.3v2.5h2.6v-2.5Z"/>');
// A bike and its rider from the side, around the middle of the box. The landing cue turns it like the real one.
const bike='<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11.5" cy="33.5" r="7.8"/><circle cx="36.5" cy="33.5" r="7.8"/><path d="m11.5 33.5 7-10h13l5 10M18.5 23.5l6 10 7-10-1.5-4.5h5M18 21l8-9 6 7"/><circle cx="29" cy="8" r="4" fill="currentColor"/></svg>';

// ---- buttons
// What they are called on every device. Racer turns the bike with other buttons than the ones that steer it.
const shape=path=>`<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="${path}"/></svg>`;
const CROSS=shape('m1.3 1.3 7.4 7.4M8.7 1.3 1.3 8.7'),CIRCLE=shape('M9.2 5a4.2 4.2 0 1 1 0-.01'),SQUARE=shape('M1.2 1.2h7.6v7.6H1.2Z'),TRIANGLE=shape('M5 .9 9.4 8.8H.6Z');
// Five presses of Shift open a system window on Windows, and this key gets hammered. There the other one is named.
const TRICKKEY=/^Win/.test(globalThis.navigator?.platform||'')?'/':'Right Shift';
export const BUTTONS={
  wasd:{gas:['W'],steer:['A','D'],brake:['S'],jump:['Space'],back:['S'],front:['W'],spin:['A','D'],trick:['Space'],pause:['Esc'],racer:{back:['G'],front:['T'],spin:['F','H']}},
  arrows:{gas:['↑'],steer:['←','→'],brake:['↓'],jump:[TRICKKEY],back:['↓'],front:['↑'],spin:['←','→'],trick:[TRICKKEY],pause:['Esc'],racer:{back:['K'],front:['I'],spin:['J','L']}},
  xbox:{gas:['RT'],steer:['Stick'],brake:['LT'],jump:['A'],back:['Stick ↓'],front:['Stick ↑'],spin:['Stick ← →'],push:'Push',trick:['A'],pause:['Menu'],leave:['B'],racer:{back:['A'],front:['Y'],spin:['X','B'],trick:['RB']}},
  ps:{gas:['R2'],steer:['Stick'],brake:['L2'],jump:[CROSS],back:['Stick ↓'],front:['Stick ↑'],spin:['Stick ← →'],push:'Push',trick:[CROSS],pause:['Options'],leave:[CIRCLE],racer:{back:[CROSS],front:[TRIANGLE],spin:[SQUARE,CIRCLE],trick:['R1']}},
  switch:{gas:['ZR'],steer:['Stick'],brake:['ZL'],jump:['B'],back:['Stick ↓'],front:['Stick ↑'],spin:['Stick ← →'],push:'Push',trick:['B'],pause:['+'],leave:['A'],racer:{back:['B'],front:['X'],spin:['Y','A'],trick:['R']}},
  touch:{gas:['Pedal'],steer:['◀','▶'],brake:['Brake'],jump:['Jump'],back:['Backflip'],front:['Frontflip'],spin:['◀','▶'],trick:['Trick'],pause:['Ⅱ'],ground:{back:['Brake'],trick:['Jump']}} // ground: what they say there
};
// Keys are read by their place. What is printed there differs: W is Z in France. Chrome and Edge can tell.
let print=k=>k;
const printed=Promise.resolve(globalThis.navigator?.keyboard?.getLayoutMap?.()).then(map=>{
  if(!map)return;print=k=>(map.get({',':'Comma','.':'Period','/':'Slash'}[k]||'Key'+k)||k).toUpperCase();
  for(const b of [BUTTONS.wasd,BUTTONS.arrows])for(const o of [b,b.racer])for(const n in o)if(Array.isArray(o[n]))o[n]=o[n].map(k=>/^[A-Z,./]$/.test(k)?print(k):k);
}).catch(()=>{});
const caps=(list,between=' ')=>list.map(k=>`<kbd>${k}</kbd>`).join(between);
const action=(id,label,style='')=>`<button type="button" data-action="${id}" class="${style}">${label}</button>`;
const options=(id,values,selected,more='')=>`<div class="rr-options">${values.map(v=>{const [value,label]=[v].flat();
  return `<button type="button" data-action="${id}" data-value="${value}" ${more} aria-pressed="${value===selected}">${label??value}</button>`;}).join('')}</div>`;
// Who lands the bike, and with which buttons it turns.
const WAYS={Easy:'Lands for you. Just tap for tricks.',Manual:'You land the bike. Good landings pay more.',Racer:'Like Manual, with extra buttons for every trick.'};

// ---- the guide
// Everything it says about points and buttons is asked of the rules and the controls themselves, so it stays true when they are tuned.
const once=new Proxy({},{get:()=>1}); // a rider who has done everything once: nothing is new, nothing is worn out
const price=(id,n=1,more={})=>parts({list:[{id,n,hold:0}],used:once,done:once,paid:[],chain:0,big:1,mixT:0,...more})[0].points;
/** What a small hop counts for next to an ordinary jump. */
function hopWeight() {
  const weigh=place=>{const r=newRun()[0];Object.assign(r,{speed:17.5,...place});for(let i=0;i<240&&!r.air;i++)advance(r,{...EMPTY,gas:1,jump:i<3},1/120,0);return r.big;};
  return weigh({s:130,next:1})/weigh({s:LIPS.find(l=>l.kick).s-1,next:LIPS.findIndex(l=>l.kick)});
}
/** Presses every button in the air and notes which trick answers: {wasd:{[trick]:['G']},...}. */
export function answers(racer) {
  const [LB,RB,LT,RT]=[4,5,6,7],keys=(codes,names)=>codes.map((c,i)=>[c,names[i]]),pads=(sides,faces)=>['pad0',keys([0,1,2,3],faces),keys(racer?[LT,RT]:[LB,RB],sides),keys([12,14,13],['↑','←','↓'])];
  const rows={
    wasd:['wasd',keys(['KeyG','KeyH','KeyF','KeyT'],[...'GHFT'].map(print)),keys(['KeyQ','KeyE'],[...'QE'].map(print)),keys(['KeyW','KeyA','KeyS'],[...'WAS'].map(print))],
    arrows:['arrows',keys(['KeyK','KeyL','KeyJ','KeyI'],[...'KLJI'].map(print)),keys(['Comma','Period'],[',','.'].map(print)),keys(['ArrowUp','ArrowLeft','ArrowDown'],['↑','←','↓'])],
    xbox:pads(racer?['LT','RT']:['LB','RB'],[...'ABXY']),ps:pads(racer?['L2','R2']:['L1','R1'],[CROSS,CIRCLE,SQUARE,TRIANGLE]),switch:pads(racer?['ZL','ZR']:['L','R'],[...'BAYX'])
  };
  const pad={index:0,mapping:'standard',id:'',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))};
  const c=createControls({addEventListener(){},removeEventListener(){}},{getGamepads:()=>[pad]}),air={racer,air:1},found={};
  const push=(code,on)=>{if(typeof code==='number')pad.buttons[code]={value:+on,pressed:on};else c[on?'press':'release'](code);};
  for(const [device,[id,faces,mods,ways]] of Object.entries(rows)){
    found[device]={};
    for(const set of racer?[[0],[1],[0,1]]:[[],[0],[1]])for(const last of racer?ways:faces){
      const all=[...set.map(k=>mods[k]),last];c.clear();c.read(id,air);
      for(const [code] of all)push(code,true);
      const {move}=c.read(id,air);for(const [code] of all)push(code,false);
      if(move>=0)(found[device][move]??=[]).push(caps(all.map(k=>k[1]),' + '));
    }
  }
  c.dispose();return found;
}
const maker=label=>({PlayStation:'ps',DualSense:'ps',Switch:'switch'})[label?.match(/PlayStation|DualSense|Switch/)?.[0]]||'xbox';
/** The columns of the guide: keys or screen, and two makers of controllers. Those that are here, by their labels, or else Xbox and PS5. */
export const columns=(touch,labels)=>{const two=[...new Set([...labels.map(maker),'xbox','ps'])].slice(0,2);return [...(touch?['touch']:['wasd','arrows']),...['xbox','ps','switch'].filter(k=>two.includes(k))];};
const PAGES=['Ride','Tricks','Combos','Points','Racer'],DEVICES={wasd:'WASD',arrows:'Arrows',xbox:'Xbox',ps:'PS5',switch:'Switch',touch:'Touch'};
const table=(head,rows,style='')=>`<table class="${style}"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>i?`<td>${c}</td>`:`<th>${c}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
const steps=(list,kind='ul')=>`<${kind} class="rr-steps">${list.map(([a,b])=>`<li><b>${a}</b> ${b}</li>`).join('')}</${kind}>`;
/** Two blocks for each page: side by side where there is room. ids: the devices this player may have. */
const GUIDE={
  Ride(ids){
    const row=(label,key)=>[label,...ids.map(d=>caps(BUTTONS[d][key]))],more=`Pays up to ${times(GRADES.Perfect)}.`;
    return [`${steps([['Hold jump on the ramp.','Let go at the top. A longer push flies higher.'],['Press again in the air.','What you still hold from the ground does not flip or spin.'],
      ['Flip, spin and do tricks.','All at the same time, in one jump.'],['No ramp?','Hold jump and let go for a small hop.']],'ol')}
    ${table(['Way to ride',''],[['Easy',`Tap for one whole turn, hold for more. The bike always lands. Pays ${times(GRADES.Landed)}.`],['Manual',`The bike turns while you hold. Let go just before it is level. ${more}`],
      ['Racer',`Lands like Manual, with more buttons. ${more}`]],'rr-said')}`,
    `${table(['',...ids.map(d=>DEVICES[d])],[row('Pedal','gas'),row('Steer','steer'),row('Brake','brake'),row('Jump','jump'),row('Pause','pause'),['<em>In the air</em>',...ids.map(()=>'')],row('Backflip','back'),row('Frontflip','front'),row('Spin','spin'),row('Next trick','trick')],'rr-keys')}
    <p>${ids.includes('arrows')?`${TRICKKEY==='/'?'':`${caps([print('/')])} works like ${caps([TRICKKEY])}. `}${caps([print('M')])} skips tracks. ${caps([print('V')])} toggles full screen. ${caps([print('P')])} pauses the race. `:''}The right stick of a controller flips and spins, too.</p>`];
  },
  Tricks(ids){
    const keys=answers(false),own=ids.filter(d=>keys[d]),hold=trick('Superman'),both='at the same time';
    return [`${table(['Turn the bike','','Points'],[['Backflip','Over backward',points(price(BACK))],['Frontflip','Over forward',points(price(FRONT))],['360','Once around',points(price(TURN,2))],['180','Half around, lands backward',points(price(TURN,1))],
      ['Cork 360','Backflip and 360 '+both,points(price(BACK)+price(TURN,2))],['Flat spin 360','Frontflip and 360 '+both,points(price(FRONT)+price(TURN,2))]],'rr-prices')}
    ${steps([['More turns in one jump','pay more: two '+times(price(BACK,2)/price(BACK))+', three '+times(price(BACK,3)/price(BACK))+'.'],['The trick button','does every style move. Each tap is the next one.'],
      ['Hold it longer','for Superman, Nothing, No-hander, Tsunami and Whip. That pays up to '+times(+(price(hold,1,{list:[{id:hold,n:1,hold:9}]})/price(hold)).toFixed(1))+'.'],['Barspin, Tailwhip and Saran wrap','go around again while you hold. Every extra round pays half.']])}`,
    table(['Style moves',...own.map(d=>DEVICES[d]),'Points'],STYLES.map(k=>[TRICKS[k].name,...own.map(d=>keys[d][k]?.[0]||''),points(price(k))]),'rr-keys rr-moves')];
  },
  Combos(){
    return [`<div class="rr-example"><div class="rr-combo on"><b>${times(factor(4))}</b><span>4 tricks</span><i></i></div></div>
    ${steps([['Every trick makes the next one worth more:',`${times(factor(1))}, ${times(factor(2))}, ${times(factor(3))} and so on, up to ${times(TOP)}.`],['The bar is your time.',`On the ground a combo lives for ${CHAIN} seconds.`],
      ['Hop and do a trick','to fill the bar again. Only tricks off a ramp make the combo longer.'],['It ends','when the bar is empty, when you crash, or when you land without a trick.']])}`,
    `${table(['Named combos','In one jump','Points'],COMBOS.map(c=>[c.name,c.parts.map(k=>TRICKS[k].name).join(' + '),'+'+points(c.points)]),'rr-prices')}<p>Each name pays once in a run, and once more on the last three jumps. It gives you a boost.</p>`];
  },
  Points(){
    const fresh=price(BACK,1,{done:{},used:{}})/price(BACK),lips=[...new Map(LIPS.map(l=>[l.big,l])).values()].sort((a,b)=>b.big-a.big);
    return [`${table(['Landing','','Points'],[['Perfect','Level, with hands and feet back on',times(GRADES.Perfect)],['Clean','Nearly level, or backward',times(GRADES.Clean)],['Landed','No flip or spin, or riding Easy',times(GRADES.Landed)],
      ['Sketchy','Crooked, off the trail, or a trick not finished',times(GRADES.Sketchy)],['Crash','Pays nothing and slows you down','0']],'rr-prices')}
    ${table(['Jump','','Points'],[...lips.map(l=>[l.judged?'Big jump':l.kick?'Dirt jump':'Wooden jump',count(LIPS.filter(o=>o.big===l.big).length,'time')+' in a run',times(l.big)]),['Hop','Anywhere',times(hopWeight())]],'rr-prices')}`,
    steps([['New','means the first time in this run. It pays '+times(fresh)+'. On the last three jumps everything is new again.'],['Again and again','the same trick pays less and less. Mix them!'],
      ['First across the line?',`You get ${100*LEAD.first} percent on top, and ${100*LEAD.second} more for each second you are ahead, up to ${100*LEAD.most}.`],
      ['Boost:','ride over the arrows on the trail, land a jump perfectly, or do a named combo.'],['Two runs count.','You swap lanes in between.'],['The most points win.','Or pick Fastest time in the menu, then only the clock counts.'],['Big against small?','With two players the menu can give one of you more points for every trick.']])];
  },
  Racer(ids){
    const keys=answers(true),own=ids.filter(d=>keys[d]),row=(label,key)=>[label,...own.map(d=>caps(BUTTONS[d].racer[key]||BUTTONS[d][key]))];
    return [`<p>For players who want every trick on its own button. You land the bike yourself.${ids.includes('touch')?' Racer needs a controller.':''}</p>
    ${table(['Turn',...own.map(d=>DEVICES[d])],[row('Backflip','back'),row('Frontflip','front'),row('Spin','spin'),row('Next trick','trick')],'rr-keys')}
    <p>For a style move hold the first buttons, then push the direction. Left and right do the same.</p>`,
    table(['Style moves',...own.map(d=>DEVICES[d])],STYLES.map(k=>[TRICKS[k].name,...own.map(d=>keys[d][k]?.[0]||'')]),'rr-keys')];
  }
};

// ---- results
/** What the runs so far come to for one rider. */
function career(runs,i) {
  const list=runs.map(r=>r[i]),sum=key=>list.reduce((n,r)=>n+r[key],0);
  return {name:list[0].name,tricks:sum('tricks'),count:sum('count'),speed:sum('speed'),total:sum('total'),raw:sum('raw'),perfect:sum('perfect'),crashes:sum('crashes'),
    chain:Math.max(...list.map(r=>r.chain)),named:[...new Set(list.flatMap(r=>r.named))],best:list.map(r=>r.best).filter(Boolean).sort((a,b)=>b.points-a.points)[0],
    news:{...Object.assign({},...list.map(r=>r.news)),named:list.flatMap(r=>r.news?.named||[])}};
}
/** goal: Points or Time. robot: the rider the CPU played, or -1. keys(i): the buttons of a rider, those for each style move with them. found(name): the named combos a rider has ever landed. note: something to add. */
function report(runs,goal,robot,keys,found,note) {
  const {totals,times:clocks,winner,tiebreak}=standings(runs,goal),last=runs.length===2,both=[0,1].map(i=>career(runs,i)),fast=goal==='Time';
  const name=i=>both[i].name,why=(tiebreak?`Same ${fast?'time':'points'}, but `:'')+(fast!==tiebreak?seconds(Math.abs(clocks[0]-clocks[1]))+' seconds faster.':points(Math.abs(totals[0]-totals[1]))+' points '+(tiebreak?'more.':'ahead.'));
  const words=winner<0?['It’s a tie!','Same points and same time. '+(last?'Race again?':'One more run!')]:
    [name(winner)+(last?' wins!':' leads'),why+(!last?' One more run!':winner===robot?' You can catch the CPU!':'')];
  // better: which of two values is the better one, to be read first.
  const line=(label,show,value,less=false)=>{const v=both.map(value),better=v[0]===v[1]?-1:v[0]>v[1]!==less?0:1;
    const cell=i=>`<td class="${better===i?'rr-better':''}">${show(both[i],i)}</td>`;return `<tr>${cell(0)}<th scope="row">${label}</th>${cell(1)}</tr>`;};
  const hero=i=>`<div class="rr-hero ${name(i)} ${winner===i?'won':''}"><span class="rr-badge ${name(i)}"></span><div><b>${name(i)}${i===robot?' <i>CPU</i>':runs[0][i].aid>1&&!fast?` <i>${times(runs[0][i].aid)}</i>`:''}</b><strong>${fast?seconds(clocks[i])+' s':points(totals[i])}</strong>
    ${both[i].news[fast?'time':'run']?`<em>${star} New best run</em>`:''}</div>${winner===i?crown:''}</div>`;
  // One thing to try next: how tricks work, or a named combo that is still missing.
  const hint=(q,i)=>{
    if(i===robot)return '';
    const k=keys(i),c=COMBOS.find(c=>!found(q.name).includes(c.name))||COMBOS.find(c=>!q.named.includes(c.name)),press=t=>t===BACK?caps(k.back):t===FRONT?caps(k.front):t===TURN?caps(k.spin.slice(-1)):k.moves[t]?.[0]||'';
    if(!last&&q.crashes>q.count)return `<p class="rr-swap"><b>Tip for ${q.name}:</b> press ${caps(k.pause)} in run 2 and pick Easy. It lands for you!</p>`;
    if(!last&&q.count<4)return `<p class="rr-swap"><b>Tip for ${q.name}:</b> in the air press ${caps(k.back)} to flip and ${caps(k.trick)} for tricks!</p>`;
    // On a screen one button does all the style moves in turn. Tapped twice or three times it brings the one that is asked for, sooner or later.
    const one=!Object.keys(k.moves).length,turn=c?.parts.filter(t=>!STYLES.includes(t)).map(press).join(' ');
    return c?`<p class="rr-swap"><b>${q.name}, try this:</b> ${one?`${turn} ${caps(Array(turn?2:3).fill(k.trick).flat())}`:c.parts.map(t=>`${TRICKS[t].name} ${press(t)}`).join(' and ')} in one jump. That ${one?'can be':'is'} a <b>${c.name}</b>!</p>`:'';
  };
  return `<p class="rr-kicker">${medal} Corgi Ridge • ${last?'Final results':'Run 1 done'}</p>
    <h2>${words[0]}</h2><p>${words[1]}</p><div class="rr-heroes">${hero(0)}${hero(1)}</div>
    <table><tbody>${last?runs.map((run,n)=>line('Run '+(n+1),(_,i)=>fast?seconds(run[i].raw)+' s':points(run[i].total),(_,i)=>fast?run[i].raw:run[i].total,fast)).join(''):''}
    ${line('Tricks',q=>`${points(q.tricks)}<small>${count(q.count,'trick')}</small>`,q=>q.tricks)}
    ${line('Speed bonus',q=>q.speed?'+'+points(q.speed):'0',q=>q.speed)}
    ${fast?line('Points',q=>points(q.total),q=>q.total):line('Time',q=>seconds(q.raw)+' s',q=>q.raw,true)}
    ${line('Best jump',q=>q.best?`${points(q.best.points)}${q.news.jump?` <em>${star} New best</em>`:''}<small>${q.best.names.join(' + ')}</small>`:'–',q=>q.best?.points||0)}
    ${line('Longest combo',q=>count(q.chain,'trick'),q=>q.chain)}${line('Named combos',q=>`${q.named.length} of ${COMBOS.length}${q.news.named.length?` <em>${star} ${q.news.named.length} new</em>`:''}`,q=>q.named.length)}
    ${both.some(q=>q.perfect)?line('Perfect landings',q=>q.perfect,q=>q.perfect):''}${both.some(q=>q.crashes)?line('Crashes',q=>q.crashes,q=>q.crashes,true):''}</tbody></table>${both.map(hint).join('')}
    ${last?'':`<p class="rr-swap"><b>Lanes swap.</b> ${name(0)} rides right, ${name(1)} rides left. Your buttons stay the same.</p>`}${note?`<p class="rr-swap">${note}</p>`:''}
    <div class="rr-row rr-foot">${action(last?'start':'next',last?'Race again <span>↻</span>':'Start run 2 <span>➜</span>','rr-go')}${action('menu','Main menu')}</div>
    ${last&&winner!==robot&&winner>=0?`<div class="rr-confetti" aria-hidden="true">${Array.from({length:26},(_,i)=>`<i style="--x:${(i*61%100)}%;--d:${(i*37%90)/60}s;--r:${i*97%360}deg"></i>`).join('')}</div>`:''}`;
}

/** Lets the totals of the results run up, and the rest of the card follow. */
function celebrate(ui) {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const rise={easing:'cubic-bezier(.2,.8,.3,1)',fill:'backwards'},crown=ui.querySelector('.rr-hero>svg'),big=[...ui.querySelectorAll('.rr-hero strong')].map(el=>({el,text:el.textContent}));
  ui.querySelectorAll('.rr-results tr').forEach((row,k)=>row.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{...rise,duration:260,delay:500+k*70}));
  for(const el of ui.querySelectorAll('.rr-hero em'))el.animate([{opacity:0,transform:'scale(2)'},{opacity:1,transform:'none'}],{...rise,duration:300,delay:1050});
  crown?.animate([{opacity:0,transform:'translateY(-40px) rotate(-60deg) scale(2)'},{opacity:1,transform:'rotate(-7deg)'}],{...rise,duration:420,delay:820});
  const from=performance.now(),run=now=>{
    const k=clamp((now-from)/900),part=1-(1-k)**3;
    for(const {el,text} of big)el.textContent=k===1?text:text.includes('.')?(parseFloat(text)*part).toFixed(3)+' s':points(Math.round(+text.replace(/,/g,'')*part/10)*10);
    if(k<1&&big[0]?.el.isConnected)requestAnimationFrame(run);
  };
  run(from);
}

// ---- the race display
const ROWS=8; // lines for one jump: its tricks, and named combos among them
const VERDICT={Perfect:star,Clean:check,Landed:check,Sketchy:alert,Crash:cross};
// What a jump that landed by itself is called, by its points at least.
const PRAISE=[[1500,'Nice!'],[3000,'Great!'],[6000,'Awesome!'],[12000,'Unreal!']],HUGE=6000;
const LANDING={good:[check,'Good'],risky:[alert,'Almost'],crash:[cross,'Not yet']};
// The first lessons, in this order. easy: every tap is a whole turn, otherwise the bike turns for as long as the button is held.
export const LESSONS={
  go:k=>`Hold ${caps(k.gas)} to go!`,
  jump:(k,r)=>r.load>.2?'Let go at the top!':`Hold ${caps(k.jump)} on the ramp`,
  flip:(k,r)=>r.air?`${r.easy?k.push||'Tap':'Hold'} ${caps(k.back)} to flip!`:`In the air ${caps((k.ground||k).back)} is a backflip`,
  land:()=>'Let go just before it is level',
  spin:(k,r)=>r.air?`${r.easy?k.push||'Tap':'Hold'} ${caps(k.spin,' or ')} to spin!`:`In the air ${caps(k.spin)} spin the bike`,
  trick:(k,r)=>r.air?`Tap ${caps(k.trick)} for a trick!`:`In the air ${caps((k.ground||k).trick)} does tricks`,
  mix:(k,r)=>r.air?`${caps(k.back)} and ${caps(k.trick)}!`:`Do two at once: ${caps(k.back)} and ${caps(k.trick)}`,
  more:(k,r)=>r.air?`${caps(k.back)} ${caps(k.spin.slice(-1))} ${caps(k.trick)} together!`:`Now three in one jump: ${caps(k.back)} ${caps(k.spin.slice(-1))} ${caps(k.trick)}`,
  hold:(k,r)=>r.air?`Hold ${caps(k.trick)} for more points!`:`In the air hold ${caps(k.trick)} longer for more points`,
  combo:(k,r)=>r.air?`Now a trick: ${caps(k.trick)}`:r.load>.2?'Let go to hop!':`Hold ${caps(k.jump)} to hop and do a trick!`,
  finale:()=>'Last 3 jumps: tricks pay double again!'
};
// What went wrong with a landing, for those who land by themselves. past: turned too far, short: not far enough.
const TIPS={past:'Too far! Let go sooner.',short:'Not enough! Hold longer.',loose:'Finish the trick before you land.',off:'Land on the trail.'};
// The button on the screen that a lesson asks for.
const ASKED={go:'gas',jump:'trick',flip:'brake',spin:'right',trick:'trick',mix:'trick',more:'trick',hold:'trick',combo:'trick'};
const AIR=['flip','spin','trick','mix','more','hold']; // what there is to learn in the air

/**
 * What players see while they race. draw() reads the riders' numbers about thirty times a second and touches the page
 * only where something changed. Everything moves by transform and opacity, so nothing but a few words is ever laid out.
 * race: the state of the game, read through getters.
 */
export function createDisplay(ui,race) {
  const still=matchMedia('(prefers-reduced-motion: reduce)'),school={};
  // quiet: a picture that was there before, after a pause, comes back without any fuss.
  let halves=[],sides=[],clockText=null,leader,home=null,quiet=false;
  // What an element shows is remembered beside it. Asking the page would be slow.
  const node=el=>({el,said:null,moved:null,value:null,on:{}});
  const write=(n,v)=>{if(n.said!==v){n.said=v;n.el.textContent=v;}};
  const number=(n,v,sign='')=>{if(n.value!==v){n.value=v;write(n,sign+points(v));}};
  const move=(n,v)=>{if(n.moved!==v){n.moved=v;n.el.style.transform=v;}};
  const slide=(n,k)=>{if(n.value!==k){n.value=k;move(n,`scaleX(${k/100})`);}}; // k in percent
  const flag=(n,name,on)=>{if(n.on[name]!==on){n.on[name]=on;n.el.classList.toggle(name,on);}};
  const play=(n,frames,duration,more)=>{if(!quiet)return n.el.animate(still.matches?frames.map(({opacity=1,offset=null})=>({opacity,offset})):frames,{duration,easing:'cubic-bezier(.2,.8,.3,1)',...more});};
  const slam=n=>play(n,[{opacity:0,transform:'scale(2.1)'},{opacity:1,transform:'scale(.93)',offset:.55},{opacity:1,transform:'none'}],260);
  const pop=(n,size=1.24,duration=240)=>play(n,[{transform:`scale(${size})`},{transform:'none'}],duration);
  const total=i=>(race.runs[0]?.[i].total||0)+race.riders[i].score+(sides[i]?.bonus||0);

  function panel(i) {
    const r=race.riders[i],touch=race.touch(i);
    return `<section class="rr-player ${r.name} ${i?'rr-second':''} ${touch?'has-touch':''}">
      <div class="rr-mid"><div class="rr-combo"><b></b><span></span><i></i></div><div class="rr-cheer"></div><div class="rr-sum"></div><div class="rr-hint"></div>
        <div class="rr-level"><span class="rr-bike">${bike}</span><b></b><span></span><i></i></div><div class="rr-call"><b></b><span></span><i></i></div><div class="rr-done"><b>Finish!</b><span></span></div><div class="rr-count"></div></div>
      <div class="rr-list">${'<div class="rr-line"><b></b><span></span><em>New</em></div>'.repeat(ROWS)}</div>
      <div class="rr-speed"><strong>0</strong> km/h<i>Boost</i></div>${touch?pads(i):''}</section>`;
  }
  // On the ground and in the air the same buttons do different things, and say so.
  function pads(i) {
    const pad=(id,ground,air)=>`<button type="button" data-touch="${i}:${id}" class="rr-pad-${id}"><span>${ground}</span><span>${air}</span></button>`;
    return `<div class="rr-touch"><div>${pad('left','<b>◀</b>','<b>↺</b>Spin')}${pad('right','<b>▶</b>','<b>↻</b>Spin')}</div><div>${pad('brake','Brake','Back<br>flip')}${pad('gas','Pedal','Front<br>flip')}${pad('trick','Jump','Trick')}</div></div>`;
  }
  function side(i) {
    const {name}=race.riders[i];
    return `<div class="rr-side ${name}"><span class="rr-badge ${name}"></span><div><small><i>${race.slots.includes(i)?'P'+(i+1):'CPU'}</i> ${name}${race.riders[i].aid>1&&race.goal!=='Time'?` <b>${times(race.riders[i].aid)}</b>`:''} <em></em></small><strong></strong></div><span class="rr-crown">${crown}</span></div>`;
  }
  function build() {
    const {solo,slots,riders,run}=race;
    ui.innerHTML=`<div class="rr-hud ${solo?'rr-solo':'rr-split'}">${slots.map(panel).join('')}<div class="rr-board">${side(0)}<div class="rr-clock"><small>Run ${run} of 2</small><strong></strong></div>${side(1)}
        <div class="rr-track">${LIPS.map((l,i)=>`<b class="${l.judged?'main':l.kick?'kick':''} ${i<FINALE?'':'last'}" style="left:${(100*l.s/FINISH).toFixed(2)}%"></b>`).join('')}${riders.map(r=>`<i class="${r.name}"></i>`).join('')}</div></div>
      <div class="rr-tools"><button type="button" class="rr-song" title="Next song (${print('M')})" aria-label="Next song" data-action="skip">♫<span></span></button>${race.fullscreen||''}<button type="button" class="rr-pause" aria-label="Pause" title="Pause (${print('P')})" data-action="pause">Ⅱ</button></div>
      ${slots.map(()=>'<div class="rr-fly" aria-hidden="true"></div>').join('')}</div>`;
    // What nobody has tried so far is taught once more in the next run.
    if(race.countdown>0)for(const d of Object.values(school))for(const k in d)if(k.startsWith('seen_'))delete d[k];
    const all=(root,s)=>[...root.querySelectorAll(s)],flies=all(ui,'.rr-fly'),dots=all(ui,'.rr-track i');
    halves=all(ui,'.rr-player').map((el,k)=>{
      const i=slots[k],r=riders[i],q=s=>node(el.querySelector(s));
      return {i,box:node(el),keys:race.keys(i),done:school[race.pupil(i)]??={},fly:node(flies[k]),speed:q('.rr-speed strong'),
        combo:q('.rr-combo'),times:q('.rr-combo b'),tricks:q('.rr-combo span'),left:q('.rr-combo i'),cheer:q('.rr-cheer'),sum:q('.rr-sum'),hint:q('.rr-hint'),
        level:q('.rr-level'),bike:q('.rr-bike'),sign:q('.rr-level b'),say:q('.rr-level b+span'),time:q('.rr-level i'),call:q('.rr-call'),word:q('.rr-call span'),mark:q('.rr-call b'),factor:q('.rr-call i'),
        finish:q('.rr-done'),result:q('.rr-done span'),count:q('.rr-count'),lines:all(el,'.rr-line').map(el=>({box:node(el),title:node(el.children[0]),points:node(el.children[1]),name:''})),
        pads:all(el,'[data-touch]').map(b=>[b.dataset.touch.slice(2),node(b)]),
        // What was on the screen last: landings seen, names in the list, the sum that runs up, the landing being told.
        airs:r.airs.length,names:[],known:[],shown:0,goal:0,note:null,at:0,sent:true,chain:r.chain,kept:r.chain,pill:-1,over:0,glory:0,record:r.best?.points||0,tacho:0,
        taught:'',turned:false,asked:'',wish:'',wished:0,rest:performance.now(),tip:'',tipAt:0,tipTo:0,fault:'',push:0,flew:!!r.air,state:'',next:'',nextAt:0};
    });
    sides=all(ui,'.rr-side').map((el,i)=>({box:node(el),dot:node(dots[i]),score:node(el.querySelector('strong')),gap:node(el.querySelector('em')),crown:node(el.querySelector('.rr-crown')),at:-1,bonus:0,wait:0,shown:0,goal:0}));
    sides.forEach((s,i)=>{s.shown=s.goal=total(i);});
    clockText=node(ui.querySelector('.rr-clock strong'));leader=undefined;home=null;
    quiet=true;draw(performance.now());quiet=false;song();
  }
  /** Shows the name of the song for a while. */
  function song(text=race.song) {
    const el=ui.querySelector('.rr-song span');if(!el)return;
    el.textContent=text;el.animate([{opacity:0},{opacity:1,offset:.06},{opacity:1,offset:.88},{opacity:0}],{duration:5200});
  }

  // One moment of glory above everything else: a named combo, a best jump. The combo below it steps aside.
  function cheer(h,html) {
    if(quiet)return;
    h.cheer.el.innerHTML=html;h.glory=performance.now()+1420;
    play(h.cheer,[{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'scale(1.18)',offset:.1},{opacity:1,transform:'none',offset:.17},{opacity:1,transform:'none',offset:.84},{opacity:0,transform:'translateY(-.5em)'}],1700);
  }
  /** The tricks of the jump, one line each, and what they come to so far. */
  function list(h,r) {
    const lines=parts(r),extra=named(r);let news=false;h.goal=tally(r).points;
    if(h.leaving){h.leaving=false;for(const l of h.lines)l.gone?.cancel();}
    for(const c of extra)lines.push({...c,named:true});
    while(lines.length>ROWS)lines.shift();
    lines.forEach((p,k)=>{
      const l=h.lines[k];number(l.points,p.points);
      if(l.name===p.name)return;
      const grown=!!l.name;l.name=p.name;write(l.title,p.name);flag(l.box,'on',true);flag(l.box,'new',!!p.first);flag(l.box,'named',!!p.named);flag(l.box,'long',p.name.length>12);
      if(h.names.includes(p.name))return;
      // A trick that grows, from a 180 to a 360, stays in sight and swells. Only a new one slides in.
      news=true;if(grown)pop(l.box,1.16,200);else play(l.box,[{opacity:0,transform:`translateX(${h.i?2:-2}em) scale(1.3)`},{opacity:1,transform:'none'}],240);
    });
    for(let k=lines.length;k<h.names.length;k++){flag(h.lines[k].box,'on',false);h.lines[k].name='';}
    if(news){pop(h.sum,1.2,200);h.names=lines.map(p=>p.name);}else h.names.length=lines.length;
    const glory=extra.filter(c=>!h.known.includes(c.name));
    if(glory.length){h.known.push(...glory.map(c=>c.name));cheer(h,`${star} ${glory.map(c=>c.name).join(' + ')}!`);}
  }
  function landed(h,r,now) {
    const note=r.airs.at(-1),d=h.done,crash=note.grade==='Crash',best=(race.best[r.name]?.jump||0)*r.aid,top=h.lines.filter(l=>l.name&&!l.box.on.named).sort((a,b)=>b.points.value-a.points.value)[0]?.name;h.airs=r.airs.length;
    // In the air the eyes are on the rider. After the landing the names stay for a second, until the next jump needs the room.
    h.lines.forEach((l,k)=>{
      if(!l.name)return;
      l.gone=play(l.box,[{opacity:1,transform:'none'},{opacity:0,transform:crash?`translateY(2.4em) rotate(${k%2?-6:8}deg)`:`translateX(${h.i?-1.6:1.6}em)`}],crash?560:260,{delay:crash?k*30:1150,fill:'backwards'});
      flag(l.box,'on',false);l.name='';h.leaving=true;
    });
    h.names=[];h.known=[];
    if(h.taught&&!note.hop&&!d[h.taught])d['seen_'+h.taught]=(d['seen_'+h.taught]||0)+1;
    if(h.turned&&GRADES[note.grade]>1)d.land=true;
    if(note.hop&&note.tricks&&note.chain)d.combo=true;
    h.taught='';h.turned=false;
    // First the points are told, then the reason.
    if(crash||note.grade==='Sketchy'){h.tip=h.fault;h.tipAt=now+(crash&&!h.shown?0:750);h.tipTo=h.tipAt+2200;}
    if(!note.tricks&&!crash)return;
    h.note=note;h.at=now;h.sent=crash;h.goal=note.points;
    const praise=note.grade==='Landed'?PRAISE.filter(([least])=>note.points>=least).length:0;
    Object.assign(h.call.el.dataset,{grade:note.grade,praise});h.mark.el.innerHTML=VERDICT[note.grade];write(h.word,praise?PRAISE[praise-1][1]:note.grade);write(h.factor,crash||GRADES[note.grade]===1?'':times(GRADES[note.grade]));
    flag(h.call,'on',true);slam(h.call);
    if(crash){h.cheer.el.getAnimations().forEach(a=>a.cancel());h.glory=0;if(h.shown)play(h.sum,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(1.4em) rotate(-9deg)'}],760);h.shown=0;}
    else{
      sides[h.i].wait=now+1e6; // until the points arrive
      if(best&&note.points>Math.max(best,h.record)){h.record=note.points;cheer(h,star+' Best jump ever!');race.star(h.i);}
      else if(note.points>=HUGE&&top&&now>h.glory)cheer(h,`${star} ${top}!`);
    }
  }
  /** Sends the points of a jump up to the total, or the bonus for the first across the line. */
  function send(h,now,bonus) {
    if(!bonus)h.sent=true;h.shown=0;
    if(!home){const u=ui.getBoundingClientRect(),mid=({el})=>{const b=el.getBoundingClientRect();return [b.left+b.width/2-u.left,b.top+b.height/2-u.top];};home=[halves.map(h=>mid(h.sum)),sides.map(s=>mid(race.goal==='Time'?s.gap:s.score))];}
    const [x,y]=home[0][halves.indexOf(h)],[a,b]=home[1][h.i],at=(x,y,s)=>`translate(${x}px,${y}px) translate(-50%,-50%) scale(${s})`,ms=still.matches?0:420;
    if(ms){write(h.fly,'+'+points(bonus||h.note.points));play(h.fly,[{opacity:1,transform:at(x,y,1)},{opacity:1,transform:at(x,y+8,1.12),offset:.22},{opacity:.9,transform:at(a,b,.5)}],ms,{easing:'cubic-bezier(.5,0,.9,.6)'});}
    sides[h.i].wait=now+ms;if(bonus)sides[h.i].bonus=bonus;
  }
  const busy=r=>r.style!==-1||Math.max(Math.abs(r.flip),Math.abs(r.spin))>.12; // a trick is on its way
  /** Tricks since the combo began, what the next one is worth, and how long it lives. In the air the clock stands. */
  function combo(h,r,now) {
    const fly=r.air>0,own=r.list.length,n=r.chain+(r.lip>=0||!fly?own:0),on=n>0&&r.raw===null;
    if(on){
      const left=own?1:clamp(r.chainT/CHAIN),lip=LIPS[r.next],low=!own&&(fly?r.air>.35&&!busy(r):left<.45&&(!lip||lip.s-r.s>r.chainT*r.speed)),pill=n*4+(low?fly?1:2:0);
      if(h.pill!==pill){h.pill=pill;write(h.times,times(factor(n)));write(h.tricks,low?fly?'Do a trick!':'Hop + trick!':count(n,'trick'));flag(h.combo,'low',low);flag(h.combo,'max',factor(n)>=TOP);}
      slide(h.left,Math.round(100*left));
      if(n>h.chain)pop(h.combo);
      if(r.chain)h.kept=r.chain;h.chain=n;h.over=0;
    }else if(h.chain){
      if(h.asked==='combo')h.done.seen_combo=(h.done.seen_combo||0)+1;
      if(h.kept>1&&r.raw===null){write(h.times,'');write(h.tricks,`Combo over: ${count(h.kept,'trick')}`);slide(h.left,0);flag(h.combo,'low',false);flag(h.combo,'max',false);h.over=now+1700;}
      h.pill=-1;h.chain=h.kept=0;
    }
    flag(h.combo,'on',(on||now<h.over)&&now>h.glory);
  }
  // How the bike would come down if its buttons were let go in a moment. A turn runs on for a fifth of a round after that, and the eye
  // needs a while to tell the hand: a cue for the bike as it stands now would come too late, and whoever followed it would crash.
  const ghost={},SOON=.2;
  function forecast(r) {
    let left=(r.to-r.s)/Math.max(1,r.speed);Object.assign(ghost,r,{list:r.list.map(e=>({...e})),style:-1,queue:-1});
    for(let t=0;left>0;){const dt=t<.5?1/120:1/30,on=t<SOON;perform(ghost,on?r.flipDir:0,on?r.spinDir:0,-1,false,dt,left);t+=dt;left-=dt;}
    ghost.style=r.style;return grade(ghost,Math.abs(r.x)>2.2);
  }
  /** For riders who land by themselves: how the landing will go. The sign and the word tell it, the little bike shows how the real one stands. */
  function level(h,r) {
    if(r.easy||!r.air)return flag(h.level,'on',false);
    const flip=near(r.flip),spin=near(r.spin*2)/2,[off,turn,least]=Math.abs(flip)>Math.abs(spin)?[flip,r.flip,.5]:[spin,r.spin,.25];
    // What there will be to say if it goes wrong.
    h.fault=r.style!==-1&&Math.abs(off)<.1?'loose':Math.abs(off)>.09?off*turn>0&&Math.abs(turn)>least?'past':'short':'off';
    const on=r.air>.45&&(r.list.length>0||r.style!==-1||Math.abs(r.flip)>.04||Math.abs(r.spin)>.04);flag(h.level,'on',on);if(!on){h.state='';return;}
    const how=forecast(r),state=how==='Crash'?'crash':how==='Sketchy'?'risky':'good',c=Math.cos(r.spin*2*Math.PI);
    // While the bike still turns, good means: now. Half a spin is only told so when there is no time for the whole.
    const now=state==='good'&&(r.flipDir&&Math.abs(r.flip)>.4||r.spinDir&&Math.abs(r.spin)>.3)&&(Math.abs(near(ghost.spin))<.2||(r.to-r.s)/r.speed<.5);
    // Other words that would pass in a blink are left out.
    const word=now?'Let go!':LANDING[state][1],time=performance.now();if(word!==h.next){h.next=word;h.nextAt=time;}
    if(word!==h.state&&(now||quiet||!h.state||time-h.nextAt>80)){h.state=word;h.level.el.dataset.state=state;h.sign.el.innerHTML=LANDING[state][0];write(h.say,word);}
    // It faces the way the real one does on this lane, and turns its back in a spin.
    move(h.bike,`scaleX(${(r.lane*(c<0?-1:1)*Math.max(.3,Math.abs(c))).toFixed(2)}) rotate(${Math.round(-360*flip)}deg)`);
    slide(h.time,Math.round(100*clamp((1-r.air)/.55)));
  }
  // One lesson at a time: what this player has not done yet and could do now. Shown at three jumps it is over, too.
  function lesson(h,r,now) {
    const d=h.done,open=k=>!d[k]&&!(d['seen_'+k]>2);
    if(r.gas>.4&&r.speed>7)d.go=true;
    if(r.air&&!h.flew&&r.lip>=0){if(h.push>.4)d.jump=true;else d.seen_jump=(d.seen_jump||0)+1;}
    h.flew=r.air>0;h.push=r.air?0:Math.max(r.load,r.pop);
    for(const e of r.list){const {kind}=TRICKS[e.id];d[kind==='flip'||kind==='spin'?kind:'trick']=true;}
    if(r.list.length>1)d.mix=true;if(r.list.length>2)d.more=true;
    if(r.rounds>1||r.reach===1&&r.heldT>.6)d.hold=true;
    // A dirt jump is too short to ask for three, or for a long one.
    const next=lip=>AIR.find(k=>open(k)&&(!lip.kick||k!=='more'&&k!=='hold'))||'';
    if(r.raw!==null)return '';
    // A pedal that is still held from the last run or from before a pause does not count until it is pressed again.
    if(r.gas>.2||r.air||race.countdown>0)h.rest=now;
    if(!d.go||now-h.rest>1400)return race.countdown>0||race.clock>1?'go':''; // by then everybody who pedals has the speed
    // Everybody has to hear of the finale, also who hops there to save a combo.
    if(r.next===FINALE&&(!r.air||r.lip<0)&&LIPS[FINALE].s-r.s<64)return 'finale';
    if(r.air){
      // Whoever turns already has found the button. By hand the next thing to know is when to let go.
      if(Math.max(Math.abs(r.flip),Math.abs(r.spin))>.12){h.turned=true;return !r.easy&&open('land')?'land':'';}
      if((r.to-r.s)/Math.max(6,r.speed)<.45)return '';
      return r.lip>=0?next(LIPS[r.lip]):r.chain&&open('combo')?'combo':open('trick')?'trick':'';
    }
    const lip=LIPS[r.next];
    if(lip&&(lip.s-r.s)/Math.max(9,r.speed)<2.7)return open('jump')?'jump':next(lip);
    return r.chainT&&open('combo')?'combo':'';
  }
  function teach(h,r,now,hide) {
    // The next jump often comes at once. The reason may be read until the bike does something new.
    if(h.tip&&(now>h.tipTo||r.air&&busy(r)))h.tip='';
    const key=h.tip?now<h.tipAt?'':h.tip:lesson(h,r,now),id=hide||!key?'':key+(r.air?'+':r.load>.2?'-':'');if(r.air&&key)h.taught=key;
    // What is wanted only for a blink, while somebody hammers, cannot be read and stays away.
    if(id!==h.wish){h.wish=id;h.wished=now;}
    if(id===h.asked||id&&now-h.wished<110&&!quiet)return;
    if(id){h.hint.el.innerHTML=TIPS[key]||LESSONS[key](h.keys,r);if(!h.asked)play(h.hint,[{opacity:0,transform:'translateY(.6em)'},{opacity:1,transform:'none'}],200);}
    h.asked=id;flag(h.hint,'on',!!id);
    for(const [k,pad] of h.pads)flag(pad,'asked',!!id&&ASKED[key]===k);
  }
  function half(h,r,now,start) {
    const own=r.list.length;
    if(now>h.tacho){h.tacho=now+90;number(h.speed,Math.round(r.speed*3.6));} // faster than that nobody can read
    flag(h.box,'boost',r.boost>0);flag(h.box,'flying',r.air>0);
    if(h.count.said!==start){write(h.count,start);if(start)play(h.count,[{opacity:0,transform:'scale(1.8)'},{opacity:1,transform:'none'}],280);}
    if(r.airs.length!==h.airs)landed(h,r,now);
    if(own)list(h,r);
    // Half a second to read what the landing made of the points, then they fly.
    if(h.note&&!h.sent&&(own||now-h.at>620))send(h,now);
    if(h.note&&(own||now-h.at>(r.air?900:1500))){h.note=null;flag(h.call,'on',false);}
    const summing=own>0||!!h.note&&!h.sent;
    if(summing){const d=h.goal-h.shown;h.shown=quiet||Math.abs(d)<12?h.goal:h.shown+d*.34;number(h.sum,Math.round(h.shown/10)*10);}
    flag(h.sum,'on',summing);combo(h,r,now);level(h,r);
    const done=r.raw!==null&&!summing&&!h.note;
    if(done){
      if(!h.finish.on.on)slam(h.finish);
      // The lead of the first across the line grows until the other one is there, too. Then it flies to the total.
      const {riders,clock}=race,bonus=scoreRun(riders.map(o=>o.raw===null?{...o,raw:clock*1000}:o))[h.i].speed;
      write(h.result,seconds(r.raw)+' s'+(bonus?' · First! +'+points(bonus):''));
      if(bonus&&!sides[h.i].bonus&&riders.every(o=>o.raw!==null&&!o.air))send(h,now,bonus);
    }
    flag(h.finish,'on',done);
    // Between two jumps there is little time to read. A hint waits only until the points have flown, or the names of several tricks beside it have gone. At the finish it makes room for the time.
    teach(h,r,now,done||summing||!!h.note&&!h.tip&&now-h.at<(h.note.names.length>1?1150:750));
  }
  function board(now) {
    const {riders,goal,clock,runs}=race,fast=goal==='Time',over=riders.every(r=>r.raw!==null&&!r.air);
    sides.forEach((s,i)=>{
      if(over&&!s.bonus&&!halves.some(h=>h.i===i))s.bonus=scoreRun(riders)[i].speed; // nobody watches the CPU's points fly
      const real=total(i);
      if(s.goal!==real&&now>=s.wait){if(real>s.goal&&!fast)pop(s.score,1.24,420);s.goal=real;}
      const d=s.goal-s.shown;if(d)s.shown=Math.abs(d)<25?s.goal:s.shown+d*.22;
      const at=Math.round(1000*clamp(riders[i].s/FINISH));if(s.at!==at){s.at=at;move(s.dot,`translateX(${at/10}%)`);}
    });
    // Seconds at an even pace, so that the lead does not tremble with every turn of the pedals.
    const at=(r,i)=>(runs[0]?.[i].raw||0)/1000+(r.raw!==null?r.raw/1000:clock+(FINISH-r.s)/16),shown=s=>Math.round(s.shown/10)*10;
    const ahead=fast?at(riders[1],1)-at(riders[0],0):shown(sides[0])-shown(sides[1]),by=Math.abs(ahead),first=by<(fast?.05:1)?-1:ahead>0?0:1;
    // What decides the match is large. In a race for time the points stand beside the name.
    sides.forEach((s,i)=>{
      if(!fast){number(s.score,shown(s));const gap=first<0?0:first===i?by:-by;if(s.gap.value!==gap){s.gap.value=gap;write(s.gap,gap?points(by)+(gap>0?' ahead':' behind'):'');}}
      else{number(s.gap,shown(s));write(s.score,first<0?'0.0 s':first===i?'1st':'+'+by.toFixed(1)+' s');}
    });
    if(first!==leader){sides.forEach((s,i)=>{flag(s.box,'leads',first===i);if(first===i&&leader!==undefined)play(s.crown,[{transform:'scale(2.2) rotate(-20deg)',opacity:0},{transform:'none',opacity:1}],380);});leader=first;}
  }
  function draw(now) {
    if(!halves.length)return;
    const {view,countdown,hold,clock,riders}=race,tenth=Math.floor(clock*10);
    if(clockText.value!==tenth){clockText.value=tenth;write(clockText,(tenth/10).toFixed(1));}
    const start=!view.live?view.progress<1?race.loading():'…':countdown>0||hold?String(Math.ceil(countdown||hold)):clock<.7?'GO!':'';
    for(const h of halves)half(h,riders[h.i],now,start);
    board(now);
  }
  return {build,draw,song,clear(){halves=[];sides=[];},resize(){home=null;}};
}

/** Keeps the best run and jump of each rider somebody has ridden, and notes in the result what was beaten. The first of all beats nobody. ridden: the numbers of those riders. */
export function remember(result,best,ridden) {
  for(const i of ridden){
    const r=result[i],b=best[r.name],news=r.news={};
    // With help from the menu a run counts for what it would have been without.
    const own=n=>Math.round(n/r.aid/10)*10,total=own(r.total),jump=own(r.best?.points||0);
    if(total>(b.run||0)){news.run=!!b.run;b.run=total;}
    if(!(r.raw>=b.time)){news.time=!!b.time;b.time=r.raw;}
    if(jump>(b.jump||0)){news.jump=!!b.jump;b.jump=jump;b.tricks=r.best.names;}
    news.named=r.named.filter(c=>!b.combos.includes(c));b.combos.push(...news.named);
  }
  return result;
}

/** make builds the ridge (createView, see view.mjs). The tests put something simpler there. */
export function mount(root, audioBase, home='', make=createView) {
  root.innerHTML='<canvas aria-label="Mountain bike race on Corgi Ridge"></canvas><section class="rr-ui"></section><p class="rr-aloud" role="status"></p><div class="rr-notice" role="status"></div>';
  // aloud: a screen reader reads out what changes in there. A line that is only just put on the page it may miss.
  const ui=root.querySelector('.rr-ui'),aloud=root.querySelector('.rr-aloud');let canvas=root.querySelector('canvas');
  const artwork=new URL('../art/',new URL(audioBase,document.baseURI));
  const cover=new URL('corgi-ridge.webp?v=8',artwork).href;
  root.style.setProperty('--cover','url("'+cover+'")');
  const controls=createControls(undefined,undefined,undefined,()=>running()),audio=createAudio(audioBase,updateTrack),rumble=createRumble();
  const touch=matchMedia('(pointer: coarse)').matches,LEVELS=['Easy','Medium','Hard','Pro'],AIDS=[1,1.5,2,3,5,8];
  const load=(key,otherwise)=>{try{return JSON.parse(localStorage.getItem(key))??otherwise;}catch{return otherwise;}};
  const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
  const cfg={mode:touch?'Solo':'2 players',goal:'Points',rider:'Preston',level:'Medium',ids:touch?['touch','touch']:['wasd','arrows'],styles:['Easy','Easy'],aid:[1,1],effects:.8,music:.45,rotate:load('ridge-rotate',true)!==false,quality:touch?'balanced':'high'};
  // Everything chosen last time, as far as it still makes sense.
  {
    const p=load('ridge-sound',{}),was=load('ridge-setup',{});
    for(const key of ['music','effects'])if(Number.isFinite(p[key]))cfg[key]=clamp(p[key]);
    for(const [key,values] of [['mode',['2 players','Solo']],['goal',['Points','Time']],['rider',RIDERS],['level',LEVELS]])if(values.includes(was[key]))cfg[key]=was[key];
    if([0,1].every(i=>WAYS[was.styles?.[i]]))cfg.styles=was.styles.slice(0,2);
    if([0,1].every(i=>AIDS.includes(was.aid?.[i])))cfg.aid=was.aid.slice(0,2);
    if([0,1].every(i=>/^(wasd|arrows|touch|pad\d)$/.test(was.ids?.[i]))&&(was.ids[0]!==was.ids[1]||was.ids[0]==='touch'))cfg.ids=was.ids.slice(0,2);
  }
  // own: the inputs somebody has picked. A controller that joined by itself is not kept: next time it may lie in a drawer.
  let own=cfg.ids.slice();
  const settle=()=>save('ridge-setup',{mode:cfg.mode,goal:cfg.goal,rider:cfg.rider,level:cfg.level,ids:own,styles:cfg.styles,aid:cfg.aid});
  // Best run (points and time), best jump and all named combos of each rider, on this device: {Preston:{run,time,jump,tricks:[…],combos:[…]}}.
  const best={},kept=Object(load('ridge-best',{}));
  for(const name of RIDERS){
    const was=Object(kept[name]),b=best[name]={};for(const key of ['run','time','jump'])if(was[key]>0&&Number.isFinite(was[key]))b[key]=was[key];
    if(b.jump&&Array.isArray(was.tricks))b.tricks=was.tricks.slice(0,8).map(t=>String(t).replace(/[^\w ,-]/g,''));
    b.combos=COMBOS.map(c=>c.name).filter(c=>Array.isArray(was.combos)&&was.combos.includes(c));
  }
  audio.levels(cfg.effects,cfg.music);
  const savedTrack=load('ridge-track',null);
  audio.selectTrack(Number.isInteger(savedTrack)&&TRACKS[savedTrack]?savedTrack:TRACKS.findIndex(s=>s.rider==='Preston'));
  // chosen: the player picked the graphics level. bold: the game starts with High here anyway.
  let chosen=false;const keep=level=>{try{localStorage.setItem('ridge-quality',level);}catch{}};
  try{const q=localStorage.getItem('ridge-quality');if(q==='high'||q==='balanced'){cfg.quality=q;chosen=true;}}catch{}
  const bold=cfg.quality==='high';
  // slow: the line was too slow for High (2: nobody needs to be told any more). That holds for a week: Balanced is in the browser's
  // memory then, while every new try with High takes nine seconds and up to 8 MB for nothing.
  let slow=0;
  if(!chosen&&cfg.quality==='high'&&Math.abs(Date.now()-load('ridge-slow',0))<7*864e5){cfg.quality='balanced';slow=1;}
  const song=()=>TRACKS[audio.trackIndex()];
  // The screen has no buttons for Racer.
  const way=i=>cfg.ids[i]==='touch'&&cfg.styles[i]==='Racer'?'Manual':cfg.styles[i];
  // Riders who land by themselves, by player. The CPU does so on its lowest level.
  const easy=()=>[way(0)==='Easy',solo()?cfg.level==='Easy':way(1)==='Easy'];
  // The choice of a rider counts in Solo. With two players everybody keeps the seat, and with it the help, whoever rode alone in between. Help is for Most points.
  const first=()=>solo()?cfg.rider:RIDERS[0];
  const fresh=()=>newRun(first(),run,easy(),solo()||cfg.goal==='Time'?undefined:cfg.aid);
  function track(index){
    const chosen=index===undefined?audio.nextTrack():audio.selectTrack(index);
    save('ridge-track',chosen);
    display.song();
  }
  function updateTrack(){
    const state=ui.querySelector('.rr-song-status');
    if(state)state.textContent=audio.trackState();
  }
  let inspect='Preston',detail='Face',page='Ride',told=0,eased=false; // told: runs whose results have been celebrated. eased: High was too much for this device
  let phase='lobby',overlay='',came='',prior='',reason='',riders=newRun(),runs=[],run=1;
  // The ridge loads behind the title. Start may be pressed early; the race
  // then begins as soon as everything is there.
  // failed: what went wrong, in words for the player. made: the graphics
  // level the ridge was built for. lost: when the graphics last went away.
  // from: where the loading bar stood when the level changed by itself. It goes on from there.
  const idle={live:false,progress:0,draw(){},stats:()=>({}),dispose(){}};
  let view=idle,loaded=false,failed='',eager=false,losses=0,lost=-1e9,made='',from=0,line=createLine();
  // quiet: until then no button leaves the results. Somebody may still be hammering for a last trick.
  // hold: counts left before the race goes on after a pause, so that everybody finds the buttons again.
  const COUNT=.6;let hold=0;
  let quiet=0,countdown=0,clock=0,t=0,last=0,acc=0,rest=0,raf,menuTimer=0,available='',hudTime=0;
  const clean=new AbortController();
  const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:clean.signal});
  let noticeTimer;
  const notice=text=>{
    const el=root.querySelector('.rr-notice');el.textContent=text;
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{el.textContent='';},4000);
  };
  // Update only the button. Rebuilding the HUD here would drop held touch inputs.
  const full=createFullscreen(root,document,listen,on=>{
    display.resize();
    for(const b of ui.querySelectorAll('[data-action="fullscreen"]')){
      b.title=screenLabel(on)+' ('+print('V')+')';b.setAttribute('aria-label',screenLabel(on));b.innerHTML=screenContent(on);
    }
  },()=>notice('Full screen was blocked. Click the full screen button in the game.'));
  const fullButton=()=>full.supported?`<button type="button" class="rr-full" data-action="fullscreen" aria-label="${screenLabel(full.active())}" title="${screenLabel(full.active())} (${print('V')})">${screenContent(full.active())}</button>`:'';
  const solo=()=>cfg.mode==='Solo',running=()=>phase==='countdown'||phase==='race';
  const slots=()=>solo()?[0]:[0,1];
  const choices=()=>[...devices(),{id:'touch',label:'Touch'}];
  const done=()=>from+(1-from)*view.progress,percent=()=>Math.floor(done()*100)+'%';
  const startLabel=()=>failed?'Try again <span>↻</span>':loaded?'Start race <span>➜</span>':(eager?'Starting soon':'Loading the ridge')+' <span>'+percent()+'</span>';
  const waiting=()=>failed?`<div class="rr-wait"><p>${failed}</p>${action('start',startLabel(),'rr-go')}</div>`:
    '<p class="rr-wait rr-loading">Loading the ridge <span>'+percent()+'</span></p>';
  const missing=()=>slots().find(i=>!choices().some(d=>d.id===cfg.ids[i]));
  const reset=()=>{controls.clear();fingers.clear();document.activeElement?.blur();};
  const device=i=>cfg.ids[i]==='touch'?'touch'+i:cfg.ids[i];
  const kind=i=>cfg.ids[i].startsWith('pad')?maker(devices().find(d=>d.id===cfg.ids[i])?.label):cfg.ids[i];
  const keys=i=>{const b=BUTTONS[kind(i)];return way(i)==='Racer'?{...b,...b.racer}:b;};
  const rider=i=>phase==='paused'?riders[i].name:i?RIDERS.find(n=>n!==first()):first();
  const display=createDisplay(ui,{
    get riders(){return riders;},get runs(){return runs;},get run(){return run;},get clock(){return clock;},get countdown(){return countdown;},get hold(){return hold;},get view(){return view;},loading:()=>percent(),
    get goal(){return cfg.goal;},get solo(){return solo();},get slots(){return slots();},get best(){return best;},get song(){return song().name+' · '+song().genre;},
    get fullscreen(){return fullButton();},
    keys,star:i=>audio.star(i),touch:i=>cfg.ids[i]==='touch',pupil:i=>[i,kind(i),way(i)].join()
  });
  function bindings(){
    return slots().map(i=>{
      const id=cfg.ids[i],k=keys(i),list=choices(),name=rider(i),b=best[name];
      return `<div class="rr-binding ${name}"><div><span class="rr-badge ${name}" aria-hidden="true"></span><b>${name}</b><i>P${i+1}</i>
        ${solo()||cfg.goal==='Time'||phase!=='lobby'?'':`<label class="rr-aid" title="All points of ${name} count this many times"><span>Points</span><select aria-label="${name}: points" data-aid="${i}">${AIDS.map(n=>`<option value="${n}" ${cfg.aid[i]===n?'selected':''}>${times(n)}</option>`).join('')}</select></label>`}
        <select aria-label="${name}: buttons" data-slot="${i}">${list.some(d=>d.id===id)?'':'<option selected disabled>Not connected</option>'}
        ${list.map(d=>`<option value="${d.id}" ${id===d.id?'selected':''}>${d.label}</option>`).join('')}</select></div>
        ${options('way',Object.keys(WAYS).filter(w=>id!=='touch'||w!=='Racer'),way(i),`data-player="${i}"`)}<p>${WAYS[way(i)]}</p>
        ${id==='touch'?'':`<small>${caps(k.gas)} pedal ${caps(k.steer)} steer ${caps(k.brake)} brake ${caps(k.jump)} jump</small>`}
        ${(cfg.goal==='Time'?b.time:b.run)&&phase==='lobby'?`<small class="rr-best">${star} ${cfg.goal==='Time'?`Fastest run <b>${seconds(b.time)} s</b>`:`Best run <b>${points(b.run)}</b>`}${b.jump?` Best jump <b title="${b.tricks?.join(' + ')||''}">${points(b.jump)}</b>`:''}${b.combos.length?` Combos <b title="${b.combos.join(', ')}">${b.combos.length}/${COMBOS.length}</b>`:''}</small>`:''}</div>`;
    }).join('');
  }
  const utilities=()=>`<div class="rr-actions"><button type="button" data-action="playlist" aria-label="Music, ${song().name}" class="rr-radio">${audioBars}<span>Music<b>${cfg.music?song().name:'Muted'}</b></span></button>${fullButton()}</div>`;
  const slider=key=>`<label class="rr-slider"><span>${key==='music'?'Music':'Bike & effects'}</span><output>${Math.round(cfg[key]*100)}%</output>
    <input aria-label="${key}" type="range" data-level="${key}" min="0" max="100" value="${Math.round(cfg[key]*100)}"></label>`;
  // Show the two rider songs first. Stored indices and skip order stay the same.
  const order=TRACKS.map((_,i)=>i).sort((a,b)=>Number(!!TRACKS[b].rider)-Number(!!TRACKS[a].rider));
  const playlist=()=>`<div class="rr-playlist" role="group" aria-label="Choose a song">${order.map(i=>{
    const {name,genre,rider}=TRACKS[i],current=audio.trackIndex()===i;
    return `<button type="button" data-action="song" data-value="${i}" aria-pressed="${current}">
      ${rider?`<span class="rr-badge ${rider}" aria-hidden="true"></span>`:`<span class="rr-disc">${[medal,star,paw][i]}</span>`}
      <span class="rr-title">${name}<small>${rider?rider+' · ':''}${genre}</small></span>
      ${current?`<span class="rr-song-status" role="status">${audio.trackState()}</span>${audioBars}`:'<span class="rr-listen" aria-hidden="true">▶</span>'}
    </button>`;
  }).join('')}</div>
    <div class="rr-choose"><small>Run 2</small>${options('rotate',['Next track','Same track'],cfg.rotate?'Next track':'Same track')}</div>`;
  const music=()=>`<p class="rr-kicker">Corgi Ridge</p><h2>Music</h2>
    <p>Pick a track to listen.${touch?' Tap ♫ during a race to skip.':` Press ${caps([print('M')])} during a race to skip.`}</p>
    ${playlist()}${slider('music')}`;
  const sound=()=>`<p class="rr-kicker">Sound & display</p><h2>Settings</h2>
    <div class="rr-set"><div><h3>Soundtrack</h3>${playlist()}</div><div>
    ${slider('effects')}${slider('music')}
    <h3>Display</h3>${fullButton()||'<p>Full screen is unavailable in this browser.</p>'}
    <h3>Graphics</h3>${options('quality',['High','Balanced'],cfg.quality==='high'?'High':'Balanced')}
    <p>${slow?'Your connection is slow. Balanced loads half as much, so the game starts sooner. High adds softer shadows, reflections and finer detail. It takes longer to load.':
      'High adds softer shadows, reflections and finer detail. Balanced keeps the race smooth on slower devices and loads half as much. A change loads the ridge again.'}</p></div></div>`;
  const guide=()=>`<h2>How to play</h2>${options('page',PAGES,page)}<div class="rr-page">${GUIDE[page](columns(touch,devices().slice(2).map(d=>d.label))).map(block=>`<div>${block}</div>`).join('')}</div>`;
  const SLOW='Slow connection: the graphics are on Balanced. High is in Settings.',note=()=>slow===1&&!chosen&&made==='balanced'?`<p class="rr-note">${SLOW}</p>`:'';
  function lobby(){
    const lone=missing(),warning=lone!==undefined?`<p class="rr-warning">${rider(lone)}: press a button on the controller, or choose another input.</p>`:'';
    const choose=(label,...of)=>`<div class="rr-choose"><small>${label}</small>${options(...of)}</div>`;
    return `<div class="rr-cover" aria-hidden="true"></div><div class="rr-intro"><div class="rr-setup">
      <div class="rr-kicker">${medal} Speed & style</div><h1>RIDGE<span>RIVALS</span></h1>
      <div class="rr-course"><b>Corgi Ridge</b><span>${points(FINISH)} m &nbsp; / &nbsp; 2 runs &nbsp; / &nbsp; ${LIPS.length} jumps</span></div>
      ${choose('Players','mode',['2 players','Solo'],cfg.mode)}
      ${solo()?choose('Rider','rider',RIDERS,cfg.rider)+choose('CPU','level',LEVELS,cfg.level):''}
      ${choose('To win','goal',[['Points','Most points'],['Time','Fastest time']],cfg.goal)}
      ${warning}${failed?'<p class="rr-warning">'+failed+'</p>':''}
      <div class="rr-inputs">${bindings()}</div>
      ${action('start',startLabel(),loaded||failed?'rr-go':'rr-go rr-loading')}
      <div class="rr-row">${action('guide','How to play')}${action('settings','Settings')}</div>
      ${home?`<a class="rr-back" href="${home}">← Back to games</a>`:''}
      </div>${utilities()}<div class="rr-show">${note()}${action('garage','Riders & bikes','rr-pups')}${action('pups',paw+' Meet the pups','rr-pups')}</div></div>`;
  }
  const dialog=(html,cls='')=>`<div class="rr-dim"><div class="rr-card ${cls}" role="dialog">${html}</div></div>`;
  // Names a control, so the keyboard finds it again after everything is
  // redrawn. The mouse leaves the focus free: Enter then starts the race.
  let typed=false;
  // Controllers are neither key nor mouse: without this the screen would go dark in the middle of a match. lit: when anything last happened on the page.
  let lamp=null,lit=0;
  function light(on) {
    if(!on){lamp?.then(l=>l?.release());lamp=null;}
    else if(!lamp){const mine=lamp=navigator.wakeLock?.request('screen').then(l=>{l.onrelease=()=>{if(lamp===mine)lamp=null;};return l;},()=>{if(lamp===mine)lamp=null;});}
  }
  const mark=el=>typed&&el&&ui.contains(el)?Object.entries(el.dataset).map(([k,v])=>`[data-${k}="${CSS.escape(v)}"]`).join(''):'';
  function paint(){
    const held=mark(document.activeElement),top=ui.querySelector('.rr-intro')?.scrollTop,scroll=ui.querySelector('.rr-card')?.scrollTop;
    render();fill();name();
    if(top)ui.querySelector('.rr-intro')?.scrollTo(0,top);
    if(scroll&&overlay)ui.querySelector('.rr-card')?.scrollTo(0,scroll);
    if(held)ui.querySelector(held)?.focus({preventScroll:true});
    lit=performance.now();light(phase!=='lobby');
  }
  // With a controller in somebody's hands the big button names the one that does the same.
  function name(){
    const go=ui.querySelector(overlay?'[data-action=back]':'.rr-go:not(.rr-loading)'),i=slots().find(i=>cfg.ids[i].startsWith('pad')&&choices().some(d=>d.id===cfg.ids[i]));
    if(!go||i===undefined||go.querySelector('kbd'))return;
    const cap=' '+caps(BUTTONS[kind(i)][overlay?'leave':'jump'])+' ',arrow=go.querySelector('span');if(arrow)arrow.insertAdjacentHTML('beforebegin',cap);else go.insertAdjacentHTML('beforeend',cap);
  }
  // The loading bar, after every step and every repaint.
  const fill=()=>{for(const bar of ui.querySelectorAll('.rr-loading')){bar.style.setProperty('--done',done()*100+'%');bar.querySelector('span').textContent=percent();}};
  function render(){
    // Behind the title nothing is drawn, so nothing old may show through.
    audio.preview(overlay==='playlist'||overlay==='settings');
    display.clear();canvas.style.visibility=phase==='lobby'&&!overlay?'hidden':'';
    if(overlay==='pups')ui.innerHTML=`${loaded?'':waiting()}<div class="rr-pet-view"><h2>Shuki & Taco</h2><p>Shuki wears blue. Taco wears red.</p>${action('back','Back to the ridge','rr-go')}</div>`;
    else if(overlay==='garage')ui.innerHTML=`${loaded?'':waiting()}${detail==='Bike'?`<div class="rr-bike-name ${inspect}"><span class="rr-badge ${inspect}"></span><span>${inspect}<b>${inspect==='Preston'?'Transition':'Prevelo'}</b></span></div>`:''}<div class="rr-studio">${detail==='Lineup'?'':options('inspect',RIDERS,inspect)}${options('detail',['Face','Bike','Lineup'],detail)}${action('back','Done')}</div>`;
    else if(overlay)ui.innerHTML=dialog(`${overlay==='guide'?guide():overlay==='playlist'?music():sound()}<div class="rr-row rr-foot">${action('back','Done','rr-go')}</div>`,overlay==='guide'?'rr-guide':overlay==='playlist'?'rr-music':'rr-settings');
    else if(phase==='lobby')ui.innerHTML=lobby();
    else if(phase==='paused')ui.innerHTML=dialog(`<p class="rr-kicker">Corgi Ridge • Run ${run}</p><h2>Paused</h2>${utilities()}
      ${reason||failed?'<p class="rr-warning">'+(failed||reason)+'</p>':''}${bindings()}${loaded||failed?action('resume',failed?'Try again <span>↻</span>':'Resume <span>➜</span>','rr-go'):action('resume','Rebuilding the ridge <span>'+percent()+'</span>','rr-go rr-loading')}
      <div class="rr-row">${action('guide','How to play')}${action('settings','Settings')}${action('menu','Main menu')}</div>`);
    else if(phase==='swap'||phase==='results') {ui.innerHTML=dialog(report(runs,cfg.goal,solo()?1:-1,i=>({...keys(i),moves:answers(way(i)==='Racer')[kind(i)]||{}}),name=>best[name].combos,eased?'The graphics now run on Balanced, to keep the ride smooth.':''),'rr-results');if(told!==runs.length){told=runs.length;celebrate(ui);}}
    else {hudTime=0;display.build();}
  }
  function pause(message='',by) {
    if(!running())return;
    prior=phase;phase='paused';hold=0;reason=message;reset();guard(by);paint();
  }
  function doAction(id,value,player,button) {
    if(id==='fullscreen'){full.toggle();if(!typed)button?.blur();return;}
    if(id==='song')track(Number(value));
    audio.unlock();
    if(id==='skip'){track();document.activeElement?.blur();return;}
    if(id==='rotate'){cfg.rotate=value==='Next track';save('ridge-rotate',cfg.rotate);}
    else if(id==='back'){overlay='';if(made!==cfg.quality){losses=0;renew();build();}paint();if(typed)ui.querySelector(`[data-action=${came}]`)?.focus();return;}
    else if(['guide','settings','playlist','pups','garage'].includes(id)){overlay=came=id;page='Ride';}
    else if(id==='page')page=value;
    else if(id==='inspect')inspect=value;
    else if(id==='detail')detail=value;
    else if(['mode','rider','level','goal'].includes(id)){cfg[id]=value;settle();if(id==='mode'){for(const d of spare)met.delete(d);spare.clear();}}
    else if(id==='way'){cfg.styles[player]=value;settle();}
    else if(id==='quality'){
      // Built when the card closes. A pick is kept at once, for whoever leaves before the ridge has loaded. Only High on a device that
      // starts with Balanced has to load first, unless it stands already: one that is too much for it must not come back.
      cfg.quality=value.toLowerCase();chosen=true;if(bold||cfg.quality==='balanced'||loaded&&made===cfg.quality)keep(cfg.quality);
    }
    else if(id==='pause')return pause();
    else if(failed&&(id==='resume'||id==='start'&&phase==='lobby')){losses=0;renew();build();}
    else if(id==='resume') {
      if(!loaded)return;
      if(missing()!==undefined){reason='Reconnect your controller or choose another input.';paint();return;}
      // Whoever has let go of the button during the pause does not hop when it is over.
      reset();for(const r of riders)if(!r.air)r.load=0;
      phase=prior;if(phase==='race')hold=3;view.wake();
    } else if(id==='menu'&&['paused','swap'].includes(phase)&&button&&!(performance.now()-button.dataset.sure>600)) {
      // One wrong press does not throw a match away: the button asks first. The second half of a double click is no answer.
      button.dataset.sure=performance.now();button.textContent='End this race?';return;
    } else if(id==='menu') {reset();phase='lobby';run=1;riders=fresh();runs=[];reason='';}
    else if(id==='start'&&!loaded&&phase==='lobby'){eager=true;reset();}
    else if(id==='start'||id==='next') {
      if(id==='next'&&cfg.rotate)track();
      if(missing()!==undefined){
        if (id==='next') {
          countdown=3;clock=0;acc=0;rest=0;phase='countdown';
          pause('Controller disconnected. Choose an input to start run 2.');
        } else {phase='lobby';paint();}
        return;
      }
      if(id==='start'){runs=[];told=0;run=1;riders=fresh();if(slow&&!document.hidden)slow=2;}
      eased=false;
      if(!eager)reset(); // a pedal held since an early start keeps counting
      phase='countdown';clock=0;rest=0;acc=0;countdown=3;
      if(failed)return pause();
    }
    paint();
  }
  const choose=b=>{if(b&&performance.now()>quiet)doAction(b.dataset.action,b.dataset.value,Number(b.dataset.player),b);};
  // Browsers make a click only of a finger that is alone on the glass. In a race a thumb lies on the pedal, so any other finger counts by itself, if it went down and up on the same button.
  const others=new Map();let poked=null; // poked: such a press. Should a browser make a click of it all the same, it is the same press.
  listen(ui,'click',e=>{if(!poked||e.timeStamp-poked.timeStamp>400||Math.hypot(e.clientX-poked.clientX,e.clientY-poked.clientY)>30)choose(e.target.closest('[data-action]'));});
  listen(ui,'pointerup',e=>{
    const b=others.get(e.pointerId);others.delete(e.pointerId);
    if(b?.contains(document.elementFromPoint(e.clientX,e.clientY))){poked=e;choose(b);}
  });
  listen(ui,'change',e=>{
    const el=e.target;if(el.dataset.aid){cfg.aid[el.dataset.aid]=Number(el.value);settle();}
    if(el.dataset.slot===undefined)return;
    const i=Number(el.dataset.slot);
    // A keyboard half or a controller serves one player. The screen has buttons for both.
    if(el.value!=='touch'&&cfg.ids[1-i]===el.value)cfg.ids[1-i]=cfg.ids[i];
    cfg.ids[i]=el.value;own=cfg.ids.slice();settle();spare.clear();reason=missing()===undefined?'':'Choose an input for each rider.';paint();
  });
  listen(ui,'input',e=>{
    const el=e.target,key=el.dataset.level;if(!key)return;
    cfg[key]=Number(el.value)/100;el.previousElementSibling.textContent=el.value+'%';
    audio.unlock();audio.levels(cfg.effects,cfg.music);updateTrack();
    save('ridge-sound',{effects:cfg.effects,music:cfg.music});
  });
  // Fingers on the screen. Each may slide from one button to the next, or lie on two of them at once: a thumb on the pedal reaches Jump without letting go.
  const fingers=new Map(),REACH=13;
  function feel(e,down) {
    const f=fingers.get(e.pointerId),now=new Set();
    if(!f)return;
    if(down)for(const [code,b] of f.pads)if(Math.hypot(Math.max(b.left-e.clientX,0,e.clientX-b.right),Math.max(b.top-e.clientY,0,e.clientY-b.bottom))<REACH)now.add(code);
    const before=f.on;f.on=now;
    for(const code of now)if(!before.has(code))controls.press(code);
    for(const code of before)if(![...fingers.values()].some(o=>o.on.has(code)))controls.release(code);
    for(const [code,,el] of f.pads)el.classList.toggle('down',[...fingers.values()].some(o=>o.on.has(code)));
    if(!down)fingers.delete(e.pointerId);
  }
  listen(ui,'pointerdown',e=>{
    typed=false;ui.classList.remove('by-pad');
    if(e.pointerType==='touch'&&(fingers.size||!e.isPrimary))others.set(e.pointerId,e.target.closest('[data-action]'));
    const box=e.target.closest('.rr-touch');if(!box)return;
    e.preventDefault();try{box.setPointerCapture(e.pointerId);}catch{} // the finger may be gone already
    fingers.set(e.pointerId,{on:new Set(),pads:[...box.querySelectorAll('[data-touch]')].map(el=>[el.dataset.touch,el.getBoundingClientRect(),el])});
    feel(e,true);
  });
  // A press on a button beside the race must not take the keys away from the riders.
  listen(ui,'mousedown',e=>{if(running())e.preventDefault();});
  listen(ui,'pointermove',e=>{if(fingers.has(e.pointerId))feel(e,true);});
  for(const ev of ['lostpointercapture','pointerup','pointercancel'])listen(ui,ev,e=>feel(e,false));
  listen(ui,'contextmenu',e=>{if(e.target.closest('.rr-touch'))e.preventDefault();});
  // In Safari a controller is no permission to play sound. A race it started stays silent until the first key or click.
  for(const ev of ['keydown','click'])listen(window,ev,()=>{if(phase!=='lobby')audio.unlock();});
  let struck=-1e9; // when a key went down last. Whoever still hammers beside Enter does not want to leave the results.
  listen(window,'keydown',e=>{
    typed=true;
    // Tab would move the focus to a button beside the race, and from then on no key would reach the riders.
    if(running()&&e.code==='Tab'){e.preventDefault();return;}
    if(e.repeat)return;
    const now=performance.now(),calm=now-struck>700||['lobby','paused'].includes(phase);struck=now;
    if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target?.closest?.('select,input,textarea,[contenteditable]')){
      if(e.code==='KeyV'&&full.supported){e.preventDefault();full.toggle();return;}
      if(e.code==='KeyM'&&running()){doAction('skip');return;}
      if(e.code==='KeyP'&&!overlay&&(running()||phase==='paused')){
        if(phase==='paused')doAction('resume');else pause();return;
      }
    }
    if(e.code==='Escape'){
      if(full.active()){full.toggle();return;} // Some browsers deliver Escape to the game.
      if(overlay)doAction('back');else if(phase==='paused')doAction('resume');else pause();
    } else if(e.code==='Enter'&&!overlay&&!e.target?.closest?.('button,select,input,a')&&!running()&&now>quiet&&calm) {
      doAction(phase==='paused'?'resume':phase==='swap'?'next':'start');
    }
  });
  listen(window,'blur',()=>pause());
  // Cmd lies beside Space: Cmd+W, Cmd+R or a step back must not throw a match away without a question.
  listen(window,'beforeunload',e=>{if(!['lobby','results'].includes(phase)){e.preventDefault();e.returnValue=true;}});
  listen(window,'resize',()=>display.resize());
  listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  function read(i){
    const v=controls.read(device(i),{racer:way(i)==='Racer',air:riders[i].air});
    // One thumb cannot hold the pedal and bend the knees: on the screen Jump pedals, too.
    if(v?.jump&&cfg.ids[i]==='touch'&&!riders[i].air)v.gas=1;
    return v;
  }
  // ---- controllers in the menus: the d-pad or the stick moves the focus, A presses, B goes back, Menu takes the big button.
  const met=new Set(),spare=new Set(); // spare: those that found no seat, in Solo
  // A pause and the cards after a run come up while somebody may still be doing tricks. wary: controllers that count for nothing until their buttons have been left alone for a while, and when one was down last. Not the one that paused.
  const wary=new Map(),guard=by=>{wary.clear();for(const p of controls.menu())if(p.id!==by)wary.set(p.id,performance.now());};
  /** Whoever wakes a controller in the lobby wants to ride with it. It takes the place of one that is missing, or of a keyboard. */
  function join(id,pressed) {
    if(met.has(id)) {
      // One that is here already has to be pressed to take the place of one that has gone. That press does nothing else.
      const i=pressed&&!slots().some(i=>cfg.ids[i]===id)?missing():undefined;if(i===undefined)return false;
      if(cfg.ids[1-i]===id)cfg.ids[1-i]=cfg.ids[i];cfg.ids[i]=id;reason='';paint();return true;
    }
    met.add(id);if(cfg.ids.includes(id))return false;
    const all=choices().map(d=>d.id),i=slots().find(i=>!all.includes(cfg.ids[i]))??slots().find(i=>!cfg.ids[i].startsWith('pad'));
    if(i!==undefined){cfg.ids[i]=id;paint();}else spare.add(id);
    return false;
  }
  function seek(x,y) {
    const all=[...ui.querySelectorAll('button,select,input,a[href]')].filter(el=>el.offsetWidth),was=all.find(el=>el===document.activeElement);
    if(!was)return (ui.querySelector('.rr-go')||all[0])?.focus();
    if(x&&was.type==='range'){was.value=Number(was.value)+5*x;was.dispatchEvent(new Event('input',{bubbles:true}));return;}
    // The nearest one on that side. What lies straight ahead is nearer than what lies aside.
    const a=was.getBoundingClientRect();let best=null,low=1e9;
    for(const el of all){
      const b=el.getBoundingClientRect(),[ahead,aside,off]=x?[x>0?b.left-a.right:a.left-b.right,Math.max(0,b.top-a.bottom,a.top-b.bottom),b.top+b.bottom-a.top-a.bottom]:[y>0?b.top-a.bottom:a.top-b.bottom,Math.max(0,b.left-a.right,a.left-b.right),b.left+b.right-a.left-a.right];
      const far=ahead+3*aside+.05*Math.abs(off);if(el!==was&&ahead>-6&&far<low){low=far;best=el;}
    }
    best?.focus();
  }
  function press() {
    const el=document.activeElement;
    if(!ui.contains(el))return doAction(overlay?'back':phase==='paused'?'resume':phase==='swap'?'next':'start');
    if(el.tagName!=='SELECT')return el.click();
    do el.selectedIndex=(el.selectedIndex+1)%el.length;while(el.selectedOptions[0].disabled);
    el.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function browse(now) {
    for(const p of controls.menu()){
      if(now-wary.get(p.id)>700)wary.delete(p.id);else if(p.busy&&wary.has(p.id))wary.set(p.id,now);
      if(phase==='lobby'&&!overlay&&join(p.id,p.busy))continue;
      const free=!wary.has(p.id);
      if(now<=quiet||!(p.x||p.y||p.start&&(free||phase!=='paused')||free&&(p.back||p.press)))continue;
      typed=true;ui.classList.add('by-pad');
      if(p.x||p.y)seek(p.x,p.y);
      else if(p.start)doAction(overlay?'back':phase==='paused'?'resume':phase==='swap'?'next':'start');
      else if(p.back){if(overlay)doAction('back');else if(phase==='paused')doAction('resume');}
      else press();
      if(running())return;
    }
  }
  // On a fast screen some frames have no step. Presses then wait in the controls for the next one, two at once as well.
  const step=1/120,before=newRun(),shown=newRun(),away=[0,0]; // away: seconds since a player last pressed anything
  // Nobody waits long at the finish for the CPU, or for a bike that nobody rides: what is left of the run goes by at four times the speed.
  const hurry=()=>phase==='race'&&!hold&&riders.some(r=>r.raw===null)&&riders.some(r=>r.raw!==null&&clock-r.raw/1000>2.5)&&riders.every((r,i)=>r.raw!==null||i&&solo()||away[i]>3)?4:1;
  function tick(dt) {
    if(!countdown&&!hold&&acc+dt<step){acc+=dt;return;}
    const inputs=slots().map(read);
    if(inputs.some(v=>!v))return pause('Controller disconnected. Reconnect it or select another input.');
    const by=inputs.findIndex(v=>v.pause);if(by!==-1)return pause('',cfg.ids[by]);
    if(countdown>0){countdown=Math.max(0,countdown-dt);if(!countdown){phase='race';if(audio.silent())display.song(touch?'Tap for sound':'Press a key for sound');}return;}
    if(hold){hold=Math.max(0,hold-dt/COUNT);return;}
    acc+=dt;const ways=easy();
    while(acc>=step) {
      riders.forEach((r,i)=>{if(!r.air)r.easy=ways[i];Object.assign(before[i],r);});
      advance(riders[0],inputs[0],step,clock);
      advance(riders[1],solo()?cpu(riders[1],cfg.level):inputs[1],step,clock);
      inputs.forEach((v,i)=>{away[i]=v.gas||v.brake||v.steer||v.jump||v.flip||v.spin||v.move!==-1?0:away[i]+step;v.move=-1;});
      clock+=step;acc-=step;
      if(riders.every(r=>r.raw!==null&&!r.air)) {
        rest+=step;
        if(rest>1.6) {
          // A bike that rolled down by itself sets no best time.
          runs.push(remember(scoreRun(riders),best,slots().filter(i=>away[i]<clock)));save('ridge-best',best);reset();
          audio.ending({won:!solo()||standings(runs,cfg.goal).winner===0,best:slots().some(i=>runs.at(-1)[i].news?.[cfg.goal==='Time'?'time':'run'])});
          phase=run===1?'swap':'results';
          // High is too much for this device: the next run gets Balanced, unless somebody picked High.
          if(view.weak&&cfg.quality==='high'&&!chosen){cfg.quality='balanced';eased=true;renew();build();}
          if(phase==='swap'){run=2;riders=fresh();}
          quiet=performance.now()+900;guard();
          paint();return;
        }
      }
    }
  }
  const rhythm=createRhythm();
  function loop(now) {
    // After a standstill, a computer that slept for example, nobody is ready.
    if(phase==='race'&&now-last>2000)pause();
    const fast=hurry(),dt=(last?Math.min(rhythm((now-last)/1000),.12):0)*fast;last=now;
    // While the picture is being prepared nobody can steer, so the race waits.
    if(running()){if(view.live&&loaded)tick(dt);}
    else {
      if(now>menuTimer){
        menuTimer=now+400;if(now-lit>300000)light(false); // five minutes on a card: nobody is there
        const ids=choices().map(d=>d.id).join();
        if(ids!==available){available=ids;if(missing()===undefined)reason='';if(!overlay && ['lobby','paused'].includes(phase))paint();}
      }
      browse(now);
    }
    // While the counts run down the picture stands still, as in the pause before.
    const still=phase==='paused'||hold>0;if(!still)t+=dt;
    if(running()&&now>hudTime){const t0=meter&&performance.now();display.draw(now);if(meter){meter.ms+=performance.now()-t0;meter.calls++;}hudTime=now+32;}
    if(phase!=='lobby'||overlay){
      // The clock on the arch stops with the first rider across the line.
      const time=phase==='lobby'?0:riders.reduce((t,r)=>r.raw===null?t:Math.min(t,r.raw/1000),clock);
      // Between two steps of the race the riders are drawn in between.
      if(phase==='race')riders.forEach((r,i)=>{if(!clock)Object.assign(before[i],r);between(shown[i],before[i],r,acc/step);});
      view.draw(phase==='race'||phase==='paused'&&prior==='race'?shown:riders,still?'paused':phase,solo(),t,still?0:dt,overlay==='pups',overlay==='garage'?inspect:'',detail,time,fast);
    }
    audio.update(riders,hold?'resume':phase,solo(),countdown||hold);rumble(riders,slots().map(i=>cfg.ids[i]),phase);
    raf=requestAnimationFrame(loop);
  }
  const clear=()=>!overlay||overlay==='pups'||overlay==='garage';
  // A fresh canvas for a fresh ridge. The match lives in plain numbers and
  // carries on where it was.
  function renew(){
    // Whatever was wrong with the files, now they are asked for anew.
    if(failed){line.stop();line=createLine();}
    const old=view,next=canvas.cloneNode(false);view=idle;loaded=false;failed='';from=0;old.dispose();canvas.replaceWith(next);canvas=next;
  }
  const fail=text=>{failed=text;if(running())pause();else if(clear())paint();};
  function build(tries=0){
    loaded=false;canvas.style.opacity='0';aloud.textContent='';made=cfg.quality;let mine;const seen=canvas;
    try{mine=make(canvas,{base:new URL('../',artwork).href,quality:cfg.quality,line});}
    catch(error){
      // Right after a crash browsers refuse to start 3D graphics for a moment, also on a page that was loaded again.
      if(window.WebGL2RenderingContext&&tries<(losses?4:3))setTimeout(()=>{if(!clean.signal.aborted&&canvas===seen)build(tries+1);},700*2**tries);
      else{console.error(error);fail('This browser could not start its 3D graphics. Close other tabs, then try again.');}
      return;
    }
    view=mine;const current=()=>view===mine&&!clean.signal.aborted;
    mine.onprogress=()=>{if(current())fill();};
    // High would take too long on this line: the rest comes as Balanced, unless somebody picked High or is just choosing.
    // Nothing on the page is drawn anew, so no press gets lost.
    const watch=setInterval(()=>{
      if(!current()||loaded||failed)clearInterval(watch);
      else if(mine.slow()&&cfg.quality==='high'&&!chosen&&overlay!=='settings'){
        const was=done();cfg.quality='balanced';slow=1;save('ridge-slow',Date.now());renew();from=was;build();ui.querySelector('.rr-show')?.insertAdjacentHTML('afterbegin',note());aloud.textContent=SLOW;
      }
    },500);
    mine.ready.then(()=>{
      if(!current())return;
      if(chosen&&made===cfg.quality)keep(made); // not while the card is open and the other level has been picked there
      loaded=true;canvas.style.opacity='';const go=eager&&phase==='lobby'&&!overlay,bar=ui.querySelector('.rr-setup .rr-loading');
      if(go){doAction('start');if(document.hidden||!document.hasFocus())pause();}
      else if(bar){bar.innerHTML=startLabel();bar.classList.remove('rr-loading');name();}
      else if(!running()&&clear())paint();
      eager=false;
    },error=>{
      if(!current()||canvas.getContext('webgl2')?.isContextLost())return;
      console.error(error);fail('The ridge did not finish loading. Check your connection and try again.');
    });
    // A driver restart or a sleeping laptop takes the graphics away. The race
    // is paused while the ridge is built again, more simply if that repeats.
    listen(canvas,'webglcontextlost',()=>{
      if(!current())return;
      if(running())pause('The graphics had to restart. Your race is safe.');
      const now=performance.now();losses=now-lost<120000?losses+1:1;lost=now;
      if(losses>1)cfg.quality='balanced';
      renew();
      if(losses>3)failed='3D graphics keep stopping on this device. Close other tabs or programs, then try again.';else build();
      if(clear())paint();
    });
  }
  // Read-only diagnostic snapshot for repeatable browser checks. meter: time spent in the race display.
  const meter=new URLSearchParams(location.search).has('stats')?{calls:0,ms:0}:null;
  if(meter)root.snapshot=()=>({
    phase,run,countdown,clock,loaded,live:view.live,riders:structuredClone(riders),runs:structuredClone(runs),stats:view.stats(),display:{...meter}
  });
  build();paint();raf=requestAnimationFrame(loop);
  printed.then(()=>{if(!clean.signal.aborted&&!running())paint();});
  return ()=>{cancelAnimationFrame(raf);clean.abort();clearTimeout(noticeTimer);full.dispose();light(false);controls.dispose();audio.dispose();view.dispose();line.stop();delete root.snapshot;root.replaceChildren();};
}
