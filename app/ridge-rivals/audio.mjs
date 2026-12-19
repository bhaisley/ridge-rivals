// Source loops and impacts are synthesized offline. Web Audio retimes and
// mixes each bike independently. Only unlock(), from a gesture, starts audio.
const rolling = ['dirt','air','chain','hub','scrub'];
const effects = [...rolling,'landing','sweep','bell'];
const unit = n => Math.max(0,Math.min(1,n));
export const TRACKS = [
  {id:'low-gravity',name:'Low Gravity',genre:'Hip-hop'},
  {id:'neon-summit',name:'Neon Summit',genre:'K-pop'},
  {id:'high-line',name:'High Line',genre:'Skate punk'},
];

export function createAudio(baseURL) {
  let ctx, master, fx, song, closed=false, volume=.80, music=.45;
  let phase='lobby', lastBeat=0;
  let selected=0, playing=null, pending=null;
  const samples={}, bikes=[];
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
  function play(name,parent,level,rate=1,delay=0,loop=false,offset=0) {
    const buffer=samples[name];
    if(!buffer) return;
    const source=ctx.createBufferSource();
    const trim=gain(parent,level);
    source.buffer=buffer;
    source.loop=loop;
    source.playbackRate.value=rate;
    source.connect(trim);
    source.start(ctx.currentTime+delay,offset);
    source.onended=()=>{source.disconnect();trim.disconnect();};
    return {source,rate:source.playbackRate,level:trim.gain};
  }
  function mix() {
    if(!ctx || closed) return;
    slide(master.gain,phase==='paused' || document.hidden ? 0 : 1,.016);
    slide(fx.gain,volume);
    slide(song.gain,music*(phase==='race'?.66:.49),.1);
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
        delete samples.music;
        slide(playing.level,1,old?.16:.04);
        if(old) {
          slide(old.level,0,.12);
          old.source.stop(ctx.currentTime+.7);
        }
      } else if(rolling.includes(name)) {
        bikes.forEach((bike,i)=>{bike[name]=play(name,bike.bus,0,1,0,true,i*1.29);});
      }
    } catch(error) {
      if(!closed && !request?.signal.aborted) console.warn('Ridge Rivals audio unavailable',file,error);
    } finally {
      if(request===pending) pending=null;
    }
  }
  function selectTrack(index) {
    if(closed || !Number.isInteger(index) || !TRACKS[index]) return selected;
    if(index===selected && pending) return selected;
    selected=index;
    pending?.abort();
    pending=null;
    if(ctx && playing?.index!==selected) {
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
      const compressor=ctx.createDynamicsCompressor();
      compressor.threshold.value=-10;
      compressor.knee.value=8;
      compressor.ratio.value=8;
      compressor.attack.value=.003;
      compressor.release.value=.15;
      compressor.connect(ctx.destination);
      master=gain(compressor);
      fx=gain(master);
      song=gain(master);
      for(let i=0;i<2;i++) {
        const pan=ctx.createStereoPanner();
        pan.connect(fx);
        bikes.push({bus:gain(pan),pan:pan.pan,airborne:false,hit:0,landed:0});
      }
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
  function ride(b,r,i,solo,other) {
    const moving=unit(r.speed/18), contact=r.air>0?0:1;
    const force=contact*r.gas*(1-r.brake), loose=unit((Math.abs(r.x)-1.6)*1.3);
    const skid=unit(r.brake+Math.abs(r.lean)*.65+Math.abs(r.vx)*.07+loose*.36);
    const distance=Math.abs(r.s-other.s);
    // Centre the human in solo, soften the distant opponent. In split screen
    // the stereo image follows the player's viewport even after lane swap.
    slide(b.pan,solo?(i?r.lane*.65:0):(i?.52:-.52),.09);
    slide(b.bus.gain,solo?(i?.32/(1+distance*.095):1):.74,.05);
    layer(b.dirt, contact*moving*(.51+loose*.23),.42+.75*moving);
    layer(b.air, moving*moving*(contact?.26:.63)+(r.boost>0?.13:0),.62+moving*.45+(r.air?.17:0));
    layer(b.chain, moving*force*.32,.42+moving*.63);
    layer(b.hub, moving*(1-force)*.59, Math.max(.14,r.speed/13.85));
    layer(b.scrub, contact*skid*moving*.54,.69+moving*.42);
    const variation=i?1.075:1;
    if(!b.airborne && r.air>0) play('sweep',b.bus,.67,.69*variation);
    if(b.hit<r.hit) play('sweep',b.bus,.73,1.19*variation);
    if(r.hits.length>b.landed) {
      const jump=r.hits.at(-1);
      const scale=jump.judged?1:.75;
      play('landing',b.bus,scale*(jump.failed?1.38:1.13),jump.failed?.81:variation);
      if(jump.bonus) play('bell',b.bus,.18,jump.grade==='Perfect'?1.5:1,.11);
    }
    b.airborne=r.air>0;
    b.hit=r.hit;
    b.landed=r.hits.length;
  }

  function update(riders,next,solo,countdown) {
    if(!ctx || closed) return;
    const changed=next!==phase;
    const resumed=phase==='paused';
    phase=next;
    if(changed) mix();
    if(phase==='countdown') {
      if(changed && !resumed) {
        lastBeat=0;
        for(const b of bikes) {b.hit=0;b.landed=0;b.airborne=false;}
      }
      const beat=Math.ceil(countdown);
      if(beat>0 && beat!==lastBeat) play('bell',fx,.32,.67);
      lastBeat=beat;
    }
    if(phase==='race') {
      if(changed && !resumed) play('bell',fx,.48,1.34);
      ride(bikes[0],riders[0],0,solo,riders[1]);
      ride(bikes[1],riders[1],1,solo,riders[0]);
    } else if(changed) {
      for(const b of bikes) slide(b.bus.gain,0,.085);
      if(phase==='results'||phase==='swap') {
        play('bell',fx,.37,.75);
        play('bell',fx,.34,1,.1);
        if(phase==='results') play('bell',fx,.34,1.5,.22);
      }
    }
  }
  return {
    unlock, update, selectTrack,
    trackIndex() {return selected;},
    nextTrack() {return selectTrack((selected+1)%TRACKS.length);},
    levels(effectsLevel,musicLevel) {volume=unit(effectsLevel); music=unit(musicLevel); mix();},
    dispose() {
      closed=true;
      pending?.abort();
      document.removeEventListener('visibilitychange',mix);
      if(ctx) ctx.close().catch(()=>{});
    }
  };
}
