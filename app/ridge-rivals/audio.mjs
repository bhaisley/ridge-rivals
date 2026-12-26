// Source loops and impacts are synthesized offline. Web Audio retimes and
// mixes each bike independently. Only unlock(), from a gesture, starts audio.
// Everything with a pitch is tuned to the music: a track has a root, and all
// notes come from the five-note scale on it, which no chord of the track fights.
import {CHAIN,STEP,TOP,tally} from './tricks.mjs';
import {LIPS} from './race.mjs';
const rolling = ['dirt','air','chain','hub','scrub'];
const effects = [...rolling,'landing','sweep','bell','wood','glass','shine','thump','push','catch','tumble','cheer'];
const unit = n => Math.max(0,Math.min(1,n));
// root: semitones from the C6 of the samples. start: where on its scale a combo
// begins. beat: seconds from the start of the loop to its first beat.
// Keep the original three indices stable for players with a saved soundtrack.
export const TRACKS = [
  {id:'low-gravity',name:'Low Gravity',genre:'Hip-hop',root:-16,start:2,bpm:144,beat:.08,level:1.16},
  {id:'neon-summit',name:'Neon Summit',genre:'K-pop',root:-13,start:0,bpm:132,beat:-.025,level:1.06},
  {id:'high-line',name:'High Line',genre:'Skate punk',root:-10,start:-1,bpm:150,beat:.085,level:1},
  {id:'full-send',name:'Full Send',rider:'Preston',genre:'Hip-hop',root:-9,start:-1,bpm:101.01,beat:.28,level:1.05},
  {id:'sparkle-crown',name:'Sparkle Crown',rider:'Yuki',genre:'Pop',root:-14,start:1,bpm:89.15,beat:.01,level:1.04},
];
const FIVE=[0,2,4,7,9],scale=n=>FIVE[(n+5)%5]+12*Math.floor(n/5);
// The tricks of a jump climb this scale step by step. The higher the multiplier
// already is, the higher a jump begins. At its top every jump begins on another
// step: a very long combo stays a melody and never gets stuck up there.
const FULL=(TOP-1)/STEP,HIGH=[6,4,7,5],climb=(chain,i,jump)=>Math.min(10,(chain<FULL?Math.round(6*chain/FULL):HIGH[jump%HIGH.length])+i);
// Semitones from C6 of the samples that stand on another note.
const TUNED={bell:2,shine:-13};
// The end of a match, in sixteenths of the music: [when, semitones, chord below].
const FANFARE=[[0,12,[0,4]],[2,7],[3,9],[4,12,[4]],[6,14],[8,16,[0,7]],[11,14],[12,16],[14,19,[0,7,12]]];
// How close a rider is to losing the combo, 0 to 1: it fades before the next
// ramp can save it, or a jump goes by without a trick.
const danger=r=>r.chain<2||r.raw!==null?0:r.air>0?r.list.length?0:unit((r.air-.35)/.65):
  r.chainT<CHAIN*.45 && (LIPS[r.next]?.s??1e4)-r.s>r.chainT*r.speed?1-r.chainT/(CHAIN*.45):0;
// Single sounds at the same time. Beyond that small ones are left out.
const VOICES=26;

export function createAudio(baseURL, onTrack=()=>{}) {
  let ctx, master, fx, stage, song, thin, closed=false, volume=.80, music=.45;
  let phase='lobby', lastBeat=0, voices=[], cheered=-9, loud=0, finale=null;
  let selected=0, playing=null, pending=null, preview=false;
  const samples={}, bikes=[], crowd=[];
  const previous=new WeakMap();
  // Only schedule changes the listener could hear. Smooth small simulation
  // steps and pause/mute transitions on the audio clock.
  function slide(param,value,tau=.042) {
    const old=previous.get(param);
    if(old===value || (value!==0 && Math.abs(old-value)<.002)) return;
    previous.set(param,value);
    param.setTargetAtTime(value,ctx.currentTime,tau);
  }
  function gain(parent,level=0) {
    const node=ctx.createGain();
    node.gain.value=level;
    node.connect(parent);
    return node;
  }
  function side(parent,where) {
    const pan=ctx.createStereoPanner();
    pan.pan.value=where;
    pan.connect(parent);
    return pan;
  }
  function squeeze(parent,threshold,knee,ratio,attack,release) {
    const node=ctx.createDynamicsCompressor();
    Object.entries({threshold,knee,ratio,attack,release}).forEach(([k,v])=>{node[k].value=v;});
    node.connect(parent);
    return node;
  }
  function play(name,parent,level,rate=1,delay=0,loop=false,offset=0) {
    const buffer=samples[name],now=ctx.currentTime;
    if(!buffer) return;
    if(!loop) {
      // While the browser holds the sound back, nothing may pile up for later.
      if(level<.004 || ctx.state!=='running' && voices.length>3) return;
      const from=now+delay;
      voices=voices.filter(v=>v.to>now);
      if(level<.3 && voices.filter(v=>v.from<=from&&v.to>from).length>=VOICES) return;
      voices.push({from,to:from+buffer.duration/rate});
    }
    const source=ctx.createBufferSource();
    const trim=gain(parent,level);
    source.buffer=buffer;
    source.loop=loop;
    source.playbackRate.value=rate;
    source.connect(trim);
    source.start(now+delay,offset);
    source.onended=()=>{source.disconnect();trim.disconnect();};
    return {source,rate:source.playbackRate,level:trim.gain};
  }
  // The track that is heard. n: semitones above its root.
  const key=()=>TRACKS[playing?playing.index:selected];
  const tuned=(name,n)=>2**((key().root+n-(TUNED[name]||0))/12);
  // damp: how fast a hand on the bar would quiet it. Low notes ring long without.
  function note(name,parent,n,level,delay=0,damp=0) {
    const sound=play(name,parent,level,tuned(name,n),delay),from=ctx.currentTime+delay+.03,to=from+7*damp;
    if(!sound || !damp || to>voices.at(-1).to) return;
    sound.level.setTargetAtTime(0,from,damp);
    sound.source.stop(voices.at(-1).to=to);
  }
  // Where the music is, counted in parts of a beat.
  const count=parts=>{
    if(!playing)return ctx.currentTime*2.4*parts;
    // A complete song can end between beats. Sync again at the loop point.
    const elapsed=(ctx.currentTime-playing.since)%playing.source.buffer.duration;
    return (elapsed-key().beat)*key().bpm/60*parts;
  };
  function mix() {
    if(!ctx || closed) return;
    slide(master.gain,(phase==='paused'&&!preview)||document.hidden ? 0 : .95,.016);
    slide(fx.gain,phase==='paused'?0:volume*.76);
    slide(song.gain,music*(phase==='race'?.92:.68),.1);
    // Whoever starts again or leaves for the menu takes the applause along.
    slide(stage.gain,phase==='lobby'||phase==='countdown'?0:1,.12);
  }
  async function load(name,file,request) {
    try {
      const response=await fetch(baseURL+file,{signal:request?.signal});
      if(!response.ok) throw new Error(String(response.status));
      const data=await response.arrayBuffer();
      if(closed || request?.signal.aborted) return;
      const sample=await ctx.decodeAudioData(data);
      if(closed || request?.signal.aborted) return;
      samples[name]=sample;
      if(name==='music') {
        // Leave the old track running until the next track is actually ready.
        // Release outgoing tracks after crossfading instead of caching a playlist.
        const old=playing;
        playing=play(name,song,0,1,0,true);
        playing.index=selected;
        playing.since=ctx.currentTime;
        delete samples.music;
        slide(playing.level,TRACKS[selected].level,old?.16:.04);
        if(old) {
          slide(old.level,0,.12);
          old.source.stop(ctx.currentTime+.7);
        }
      } else if(rolling.includes(name)) {
        bikes.forEach((bike,i)=>{bike[name]=play(name,bike.bus,0,1,0,true,i*1.29);});
        // The same wind again, through a filter that follows the turning bike.
        if(name==='air') bikes.forEach((bike,i)=>{bike.rush=play(name,bike.filter,0,1.3,0,true,2.1+i*.83);});
      }
    } catch(error) {
      if(!closed && !request?.signal.aborted) console.warn('Ridge Rivals audio unavailable',file,error);
    } finally {
      if(request&&request===pending){pending=null;if(!closed)onTrack();}
    }
  }
  function selectTrack(index) {
    if(closed || !Number.isInteger(index) || !TRACKS[index]) return selected;
    if(index===selected && pending) return selected;
    selected=index;
    pending?.abort();
    pending=null;
    if(ctx && music>0 && playing?.index!==selected) {
      pending=new AbortController();
      load('music',TRACKS[selected].id+'.mp3',pending);
    }
    return selected;
  }
  function unlock() {
    if(closed) return;
    if(!ctx) {
      const Audio=window.AudioContext || window.webkitAudioContext;
      if(!Audio) return;
      try { ctx=new Audio(); } catch { return; }
      // The effects are held together among themselves, so that two riders who
      // land at once do not push the music away. A limiter guards the sum.
      master=gain(squeeze(ctx.destination,-4,4,16,.002,.09));
      fx=gain(squeeze(master,-14,10,5,.004,.14));
      // In a big jump the music loses its bass. It comes back with the landing.
      thin=ctx.createBiquadFilter();
      thin.type='highpass';
      thin.frequency.value=10;
      thin.connect(master);
      song=gain(thin);
      stage=gain(fx,1);
      for(let i=0;i<2;i++) {
        const pan=side(fx,0),bus=gain(pan),filter=ctx.createBiquadFilter();
        filter.type='bandpass';
        filter.Q.value=1.1;
        filter.connect(bus);
        // Trick notes have a way of their own to the bike's bus, past an echo that opens in big jumps.
        const tune=gain(bus,1),echo=ctx.createDelay(1),soft=ctx.createBiquadFilter(),send=gain(echo);
        soft.frequency.value=2400;
        tune.connect(send);
        echo.connect(soft);
        soft.connect(gain(echo,.36));
        soft.connect(bus);
        bikes.push({bus,pan:pan.pan,filter,tune,echo:echo.delayTime,send:send.gain,rider:null,lift:0});
        crowd.push(side(stage,i?.45:-.45));
      }
      ctx.onstatechange=onTrack;
      document.addEventListener('visibilitychange',mix);
      mix();
      for(const name of effects) load(name,name+'.wav');
      selectTrack(selected);
    }
    if(ctx.state!=='running') ctx.resume().catch(()=>{});
  }

  function layer(node,level,rate) {
    if(node) {
      slide(node.level,level);
      slide(node.rate,rate,.064);
    }
  }
  // The people at the big landings and at the finish. much: 0 to 1, where: -1 to 1.
  function cheer(much,where=0,delay=0) {
    const now=ctx.currentTime;
    if(much<=0 || now-cheered<1.1 && much<=loud) return;
    cheered=now;
    loud=much;
    // One sound, slower and faster, makes two groups on both sides of the trail.
    crowd.forEach((place,i)=>play('cheer',place,(.035+.095*much)*(1+(i?.4:-.4)*where),(i?1.07:.93)*(.98+.04*much),delay+i*.07));
  }
  // How a jump ended, told apart by its shape: four notes running up, two up,
  // one chord, or a rattle and a trill that hangs in the air. much: 0 to 1, how
  // many points it was worth.
  function verdict(b,jump,much) {
    const v=b.voice,p=b.bus,at=.085,level=.17+.12*much;
    if(jump.grade==='Perfect') {
      [7,12,16,19].forEach((n,i)=>note(v,p,n,level*(1+.1*i),at+i*.058,.3));
      note('shine',p,0,.12+.12*much,at+.15);
    } else if(jump.grade==='Clean') {
      note(v,p,12,level,at,.12);
      note(v,p,19,level*1.15,at+.09,.3);
    } else if(jump.grade==='Sketchy') {
      [0,.075,.17].forEach((t,i)=>play('catch',p,.42-.08*i,.95-.1*i,at-.03+t));
      [4,2,4,2,4,2].forEach((n,i)=>note('wood',p,n,level*(1.15-.13*i),at+i*.066,.045));
    } else {
      // Landing by itself is worth a chord that grows with the points.
      const chord=much>.7?[0,7,12,16]:much>.4?[0,7,12]:[0,7];
      chord.forEach((n,i)=>note(v,p,n,level*(1-.08*i),at+i*.012,.22));
      if(much>.7) note('shine',p,0,.10,at+.08);
    }
    if(jump.named.length) note('shine',p,7,.09,at+.24);
  }
  // Notes for what has been done in the air since the last look.
  function tricks(b,r,k) {
    // A trick can count in the very step of the landing. Then its jump is already in the books.
    const fresh=r.count-b.tricks,many=r.air>0?r.list.length:r.airs.at(-1).tricks,chain=r.air>0?r.chain:Math.max(0,r.chain-many),from=key().start;
    const step=i=>climb(chain,Math.max(0,i),r.airs.length-(r.air>0?0:1));
    let turns=0;
    for(const e of r.list) turns+=e.n;
    if(fresh>0) {
      let n=0;
      for(let i=0;i<fresh;i++) {
        n=step(many-fresh+i);
        note(b.voice,b.tune,scale(from+n),k*.18*(.92+.16*Math.random()),i*.05,.4);
        // An octave below makes it fuller, the longer the combo is.
        note(b.voice,b.tune,scale(from+n)-12,k*.10*unit((chain+many-1)/FULL),i*.05,.16);
      }
      if(k===1) {
        // A move that is new in this run glints.
        const last=r.list.at(-1);
        if(last && !r.used[last.id]) note('shine',b.bus,0,.125,.03);
        const named=tally(r).named.length;
        if(named>b.named) [1,2,4].forEach((up,i)=>note('glass',b.tune,scale(from+Math.min(n,8)+up),.13+.02*i,.11+i*.055,.2));
        b.named=named;
      }
    } else if(turns>b.turns) {
      // Once more around: the same note again, lighter and an octave up or down.
      const n=step(many-1);
      note(b.voice,b.tune,scale(from+n)+(n>4?-12:12),k*.115,0,.2);
    }
    b.turns=turns;
  }
  function ride(b,r,i,solo,other) {
    if(b.rider!==r) Object.assign(b,{rider:r,voice:r.name==='Yuki'?'glass':'wood',airborne:r.air>0,hit:r.hit,landed:r.airs.length,
      tricks:r.count,turns:0,named:0,style:-1,charge:0,combo:r.chain,up:2,done:r.raw!==null,tick:null,fell:-99});
    const moving=unit(r.speed/18), contact=r.air>0?0:1;
    const force=contact*r.gas*(1-r.brake), loose=unit((Math.abs(r.x)-1.6)*1.3);
    const skid=unit(r.brake+Math.abs(r.lean)*.65+Math.abs(r.vx)*.07+loose*.36);
    const distance=Math.abs(r.s-other.s),rival=solo&&i===1,k=rival?.5:1,where=solo?0:i?1:-1,roll=solo?.76:.66;
    // Centre the human in solo, soften the distant opponent. In split screen
    // the stereo image follows the player's viewport even after lane swap.
    slide(b.pan,solo?(i?r.lane*.65:0):(i?.52:-.52),.09);
    slide(b.bus.gain,rival?.32/(1+distance*.095):solo?1:.74,.05);
    layer(b.dirt, roll*contact*moving*(.51+loose*.23),.42+.75*moving);
    layer(b.air, roll*(moving*moving*(contact?.26:.63)+(r.boost>0?.13:0)),.62+moving*.45+(r.air?.17:0));
    layer(b.chain, roll*moving*force*.32,.42+moving*.63);
    layer(b.hub, roll*moving*(1-force)*.59, Math.max(.14,r.speed/13.85));
    layer(b.scrub, roll*contact*skid*moving*.54,.69+moving*.42);
    // Air rushing past in a turn: one gust each time around, higher in spins than in flips.
    const flip=Math.abs(r.flipV),spin=Math.abs(r.spinV),whirl=r.whirlV*.55,turn=contact?0:unit((flip+spin*.8+whirl)/1.5);
    if(b.rush) {
      slide(b.rush.level,turn*(2-1.1*Math.cos(2*Math.PI*(flip>spin?r.flip:r.spin))),.035);
      if(turn) slide(b.filter.frequency,380+520*flip+860*spin+520*whirl,.05);
    }

    // High up in a big jump the world grows quiet and wide: 0 to 1, from a good second of air upwards.
    b.lift=contact||rival||(r.to-r.from)/r.speed<1.15?0:Math.min(1,r.flown/.25,(r.to-r.s)/r.speed/.09);
    // The echo keeps time with the music, three quarters of a beat. Set on the ground, while it is still empty.
    if(!b.lift) slide(b.echo,45/key().bpm,.001);
    slide(b.send,b.lift*.34);

    // Each bike has its own sound, and no two impacts are quite alike.
    const variation=(i?1.075:1)*(.97+.06*Math.random()),landed=r.airs.length>b.landed;
    if(contact) {
      // A small click tells that the knees are bent all the way.
      if(r.load===1 && b.charge<1 && !rival) play('catch',b.bus,.20,1.55);
      b.charge=Math.max(r.load,r.pop);
    } else if(!b.airborne) {
      const hop=r.lip<0,push=unit((hop?.25:.40+.35*(r.big/r.aid-1))+.45*b.charge);
      play('push',b.bus,.18+.42*push,(1.28-.36*push)*variation);
      play('sweep',b.bus,.12+.36*push,(.95-.28*push)*variation);
    }
    if(r.air>0||r.count>b.tricks) tricks(b,r,k);
    // Hands and feet are back where they belong.
    if(!contact && b.style>=0 && r.style<0) play('catch',b.bus,.21*k,1.08*variation);
    if(landed) {
      const jump=r.airs.at(-1),weight=unit(jump.air/2.3),much=unit(Math.log2(Math.max(1,jump.points)/600)/5);
      play('landing',b.bus,.28+.52*weight,(1.18-.28*weight)*variation);
      play('thump',b.bus,.85*weight**1.5,(1.22-.34*weight)*variation);
      if(jump.grade==='Crash') {
        // The joke wears off when it is told too often.
        const now=ctx.currentTime;
        play('tumble',b.bus,now-b.fell<9?.60:.95,variation*(.95+.12*Math.random()),.03);
        b.fell=now;
      }
      else if(jump.tricks) {
        if(!rival) verdict(b,jump,much);
        // People stand by the two big landings.
        if(jump.judged) cheer(unit(Math.log2(Math.max(1,jump.points)/500)/5.3)*(rival?.5/(1+distance*.06):1),where,.16);
      }
      b.turns=0;
      b.named=0;
    }
    if(b.hit<r.hit) play('sweep',b.bus,landed?.30:.58,1.19*variation,landed?.06:0);
    if(!rival) {
      // The multiplier is halfway up, or all the way: a small flourish after the landing.
      const up=Math.floor(2*unit(r.chain/FULL));
      if(up>b.up) (up>1?[12,16,19,24,28]:[7,12,16]).forEach((n,j)=>note('glass',b.bus,n,.15+.012*j,.44+j*.062,.35));
      b.up=up;
      // A combo that ends without a crash says goodbye, the longer the nicer.
      if(b.combo>=5 && !r.chain && !(landed && r.airs.at(-1).grade==='Crash')) {
        const list=b.combo>=FULL?[19,16,12,7,4,0]:b.combo>=FULL/2?[16,12,7,0]:[12,7,0];
        list.forEach((n,j)=>note('glass',b.bus,n,.15-.008*j,(landed?.12:0)+j*.095));
        if(b.combo>=FULL) note('shine',b.bus,-12,.09,list.length*.095);
      }
      // About to be lost: a soft clock on the beat of the music, twice as fast at last.
      // Counted in half beats all along, or the change of pace would tick by itself.
      const risk=danger(r),half=risk?Math.floor(count(2)):null;
      if(risk && b.tick!==null && half!==b.tick && (risk>.55 || half%2===0)) play('catch',b.bus,.20+.16*risk,half%2?2.4:2);
      b.tick=half;
    }
    if(r.raw!==null && !b.done) {
      const first=other.raw===null||r.raw<other.raw;
      if(!rival) (first?[7,12,16,19,24]:[7,12]).forEach((n,j)=>note(b.voice,crowd[solo?j%2:i],n,.17+.015*j,j*.075));
      cheer((first?.85:.5)*(rival?.5:1),where,.05);
    }
    b.tricks=r.count;
    b.airborne=r.air>0;
    b.style=r.air>0?r.style:-1;
    b.hit=r.hit;
    b.landed=r.airs.length;
    b.combo=r.chain;
    b.done=r.raw!==null;
  }
  // The end of a match, on the next beat of the music. won: a player has won. best: a best run was beaten.
  function celebrate({won=true,best=false}) {
    const sixteenth=15/key().bpm,now=count(4),start=(Math.ceil(now/4+.1)*4-now)*sixteenth;
    if(won||best) {
      for(const [at,n,chord] of FANFARE) {
        const when=start+at*sixteenth,last=at===14;
        note('glass',crowd[1],n,last?.34:.27,when);
        note('wood',crowd[0],n,last?.30:.22,when);
        note('wood',crowd[0],n-12,.15,when,.25);
        chord?.forEach(c=>note('wood',crowd[c%2],c,.10,when,.3));
        if(chord) play('thump',fx,last?.36:.22,1.1,when);
      }
      note('shine',fx,0,.20,start+14*sixteenth);
      cheer(won?1:.7,0,start+13*sixteenth);
    } else {
      [[0,7],[3,9],[6,12]].forEach(([at,n])=>{note('wood',crowd[0],n-12,.20,start+at*sixteenth,.4);note('glass',crowd[1],n,.19,start+at*sixteenth);});
      cheer(.35,0,start+5*sixteenth);
    }
    if(best) record(start+19*sixteenth);
  }
  // A new best runs up the whole scale.
  function record(delay) {
    for(let i=0;i<=10;i++) note(i%2?'glass':'wood',crowd[i%2],scale(i),.15+.010*i,delay+i*.052,.3);
    note('shine',fx,0,.24,delay+.47);
  }

  function update(riders,next,solo,countdown) {
    if(!ctx || closed) return;
    const changed=next!==phase;
    const resumed=phase==='paused' || phase==='resume';
    phase=next;
    if(changed) mix();
    // resume: the three counts before a race goes on after a pause.
    if(phase==='countdown' || phase==='resume') {
      if(changed && (!resumed || phase==='resume')) lastBeat=0;
      if(changed && !resumed) for(const b of bikes) b.rider=null;
      // The fifth three times, then the root: every start is a small cadence.
      const beat=Math.ceil(countdown);
      if(beat>0 && beat!==lastBeat) note('bell',fx,7,.32);
      lastBeat=beat;
    }
    if(phase==='race') {
      if(changed && !resumed) {
        note('bell',fx,12,.42);
        note('bell',fx,19,.20);
        cheer(.22,0,.1);
      } else if(changed) note('bell',fx,12,.30);
      ride(bikes[0],riders[0],0,solo,riders[1]);
      ride(bikes[1],riders[1],1,solo,riders[0]);
      const lift=solo?bikes[0].lift:(bikes[0].lift+bikes[1].lift)/2;
      slide(thin.frequency,lift>0?10*2**(4.6*lift):10,lift>0?.06:.012);
    } else if(changed) {
      for(const b of bikes) {
        slide(b.bus.gain,0,.085);
        if(b.rush) slide(b.rush.level,0);
      }
      slide(thin.frequency,10,.05);
      if(phase==='swap') {
        note('bell',fx,7,.30);
        note('bell',fx,12,.30,.16);
        if(finale?.best) record(.45);
      } else if(phase==='results') celebrate(finale||{won:!solo});
      if(phase!=='paused' && phase!=='resume') finale=null;
    }
  }
  return {
    unlock, update, selectTrack,
    trackIndex() {return selected;},
    trackState() {
      if(!music)return 'Muted';
      if(!ctx||ctx.state!=='running')return 'Tap a track to play';
      if(pending)return 'Loading…';
      return playing?.index===selected?'Playing':'Unavailable · tap to retry';
    },
    preview(on) {preview=on;mix();},
    /** The browser holds the sound back until somebody presses a key or clicks. */
    silent() {return !!ctx && ctx.state!=='running';},
    nextTrack() {return selectTrack((selected+1)%TRACKS.length);},
    levels(effectsLevel,musicLevel) {
      const muted=!music;
      volume=unit(effectsLevel);music=unit(musicLevel);
      if(!music&&pending){pending.abort();pending=null;}
      if(muted&&music)selectTrack(selected);
      mix();
    },
    /** Before the phase becomes swap or results: {won: a player (not the CPU) has won, best: a best run was beaten}. */
    ending(how) {finale=how;},
    /** A small prize for player i in the middle of a run: the best jump ever. */
    star(i) {
      const b=bikes[i];
      if(!b || closed) return;
      [12,14,16,19,21,24].forEach((n,j)=>note('glass',b.bus,n,.15+.012*j,.5+j*.055,.35));
      note('shine',b.bus,0,.14,.62);
    },
    dispose() {
      closed=true;
      if(ctx)ctx.onstatechange=null;
      pending?.abort();
      document.removeEventListener('visibilitychange',mix);
      if(ctx) ctx.close().catch(()=>{});
    }
  };
}

/** Rumble for controllers: a light bump for every landing, more for a crash,
 *  nothing outside the race. Call it once per frame with the riders, the
 *  device of each player ('pad0', 'wasd', ...) and the phase of the game. */
export function createRumble(source=globalThis.navigator) {
  const who=[],landed=[];
  function shake(id,strong,weak,duration) {
    if(!/^pad\d/.test(id)) return;
    try {
      const motor=source.getGamepads()[Number(id.slice(3))]?.vibrationActuator;
      motor?.playEffect?.('dual-rumble',{duration,strongMagnitude:strong,weakMagnitude:weak})?.catch?.(()=>{});
    } catch { /* No rumble in this browser or for this controller. */ }
  }
  return (riders,ids,phase)=>{
    for(let i=0;i<ids.length;i++) {
      const r=riders[i],n=r.airs.length;
      if(phase==='race' && who[i]===r && n>landed[i]) {
        const jump=r.airs[n-1],weight=unit(jump.air/2.3);
        if(jump.grade==='Crash') shake(ids[i],.75,.55,340);
        else shake(ids[i],.10+.28*weight,.16+.24*weight,50+70*weight);
      }
      who[i]=r;
      landed[i]=n;
    }
  };
}
