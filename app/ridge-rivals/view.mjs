// Puts the whole picture together: the ridge, both riders, the pups, the
// cameras that follow them, and the light each kind of shot is taken in.
import * as T from 'three';
import {createKit} from './render/kit.mjs';
import {center,base,stand,level,kick,heading,newRun,LANE,HITS,clamp,smooth} from './race.mjs';
import {ramp} from './course.mjs';
import {createLand,lightMap} from './land.mjs';
import {createFlora} from './flora.mjs';
import {createWater} from './water.mjs';
import {createMountains} from './mountains.mjs';
import {createSigns} from './signs.mjs';
import {createTimber} from './timber.mjs';
import {createLife} from './life.mjs';
import {createDust} from './dust.mjs';
import {loadRiders} from './riders.mjs';
import {loadPups} from './pups.mjs';
import {createPace} from './pace.mjs';

const vec=(...v)=>new T.Vector3(...v);
// Air and wind: clear-air extinction and forward lobe, mist (density, scale
// height, base height at the summit, fall of the valley), its colour and beams,
// fog in the valley (density, scale height, height, patchiness), breeze.
const AIR={
  race:{uHaze:[.0000145,.0000235,.0000475,.72],uMist:[.00055,26,-37,.135],uMistC:[.36,.42,.53,.12],uBank:[.0016,42,-235,110],uWindV:[.8,.6,.75,.9]},
  gallery:{uHaze:[.0000145,.0000235,.0000475,.72],uMist:[.00030,15,-42,.135],uMistC:[.34,.42,.55,0],uBank:[.0010,42,-215,90],uWindV:[.8,.6,.45,.7]}
};
// Extra sky light in the shade of the race, where dust and leaves pass it on.
const FILL=[1.36,1.40,1.46];
// Brightest cloud in the panorama, as a share of sunlight.
const CLOUDS=.9133547;

export function createView(canvas,{base:root='/ridge-rivals/',quality='high',line}={}) {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kit=createKit(canvas,{base:root,quality,reduced,line}),{pipe,renderer}=kit,{frame,sky}=pipe;
  const cameras=[0,1].map(()=>new T.PerspectiveCamera(56,1,.08,14000));
  const anchor=vec(),aim=vec(),temp=vec(),last=[vec(),vec()],focus=[vec(),vec()],wake=[[0,-999,0,0],[0,-999,0,0]];
  const light={},props=[],models={},dogs=[],push=[0,0];
  let w=0,h=0,ratio=0,still=0,open=false,gone=false,mountains=null,signs=null,dust=null,progress=0,onprogress=null,scenery='',act='';

  kit.assets.onprogress=v=>{progress=Math.max(progress,v*.9);onprogress?.(progress);};
  async function load() {
    // Everything is asked for at the start; the loader lets a few files through at a time.
    const [clouds,land,flora,far,boards,timber,life,rider,pups]=await Promise.all([
      kit.assets.texture('textures/sky/clouds.webp',{repeat:true}),
      createLand(kit),createFlora(kit),createMountains(kit),createSigns(kit),createTimber(kit),createLife(kit),loadRiders(kit),loadPups(kit)]);
    if(gone)return;
    kit.assets.settle();
    // The sky lights everything, so its clouds go up first.
    sky.setClouds(pipe.glx.raw(clouds),CLOUDS);
    pipe.glx.begin();light.race=sky.light('race',-62,28,[1.08,.965,.80]);light.gallery=sky.light('gallery',-135,28,[1.09,.955,.78]);pipe.glx.end();
    for(const c of light.race.sh)FILL.forEach((k,i)=>{c[i]*=k;});
    mountains=far;signs=boards;signs.held=true;props.push(signs,timber,life);
    // The roof of the covered bridge keeps the light out like a row of crowns.
    lightMap(kit,[...flora.crowns,...[306,312,318,324,330,336].map(s=>[center(s),-s,5.5,.25])]);createWater(kit,land.arrays);dust=createDust(kit);
    for(const name of ['Preston','Yuki'])models[name]=rider(kit.scene,name);
    dogs.push(pups.build(true,kit.scene),pups.build(false,kit.scene));
    for(const m of Object.values(models))pipe.shadows.body(m.root,1.6*m.size,.86*m.size);
    for(const d of dogs)pipe.shadows.body(d.root,.62,.32);
    pipe.thin();await pipe.compile(cameras[0]);
    // Drive down the ridge once behind the title, so that nothing has to be
    // sent to the graphics card in the middle of a race.
    const riders=newRun(),held=[];open=true;
    // Parts that only show up close must go up too: nothing is culled, and half a step ahead and behind counts as seen.
    for(const s of [kit.scene,pipe.shadows.scene])s.traverse(o=>{if(o.isMesh&&o.frustumCulled){o.frustumCulled=false;held.push(o);}});
    kit.slack=40;pipe.scatter.warm=true;
    for(const s of [0,...Array.from({length:13},(_,i)=>50+i*80),-1]){
      if(gone)return;
      riders.forEach(r=>{r.s=Math.max(0,s);});draw(riders,s<0?'lobby':'race',true,0,0);
      progress=Math.min(.995,progress+.007);onprogress?.(progress);await new Promise(r=>setTimeout(r));
    }
    if(gone)return;
    kit.slack=0;pipe.scatter.warm=false;for(const o of held)o.frustumCulled=true;
    pipe.cut();still=0;progress=1;onprogress?.(1);
  }
  const ready=load();ready.catch(()=>{});

  function size() {
    const width=canvas.clientWidth,height=canvas.clientHeight,high=quality==='high';
    // A phone gets more pixels for its small screen, a large window on Balanced no more than it has points.
    const area=Math.max(1,width*height),scale=Math.min(devicePixelRatio,high?1.6:clamp(Math.sqrt(850000/area),1,1.6),Math.sqrt((high?2850000:1280000)/area));
    const W=Math.max(2,Math.round(width*scale)),H=Math.max(2,Math.round(height*scale));
    if(width===w && height===h && scale===ratio)return false;
    w=width;h=height;ratio=scale;renderer.setSize(W,H,false);return true;
  }

  const pace=createPace(renderer.getContext(),share=>pipe.setScale(pipe.preset.scale*share,()=>pace.settle()));
  function mood(name) {
    if(scenery===name)return;scenery=name;
    for(const [k,v] of Object.entries(AIR[name]))frame.put(k,...v);
    mountains.setGallery?.(name==='gallery');
  }

  /** race: seconds on the race clock. fast: how many times faster than usual the race goes by. */
  function draw(riders,phase,solo,time,dt,meet=false,inspect='',detail='Face',race=0,fast=1) {
    if(!open||gone)return;
    const lineup=inspect && detail==='Lineup';
    if(lineup)inspect='';
    const portrait=inspect && detail==='Face';
    const paused=phase==='paused'||phase==='results'||phase==='swap',resized=size();
    // A few more frames settle the picture, then it holds until something changes.
    if(!paused||resized)still=0;
    if(paused && ++still>14)return;
    // On a screen too fast for this machine some beats are left out.
    if(!paused&&phase!=='lobby'&&dt>0&&!(dt=pace.take(dt,fast)))return;
    const lobby=phase==='lobby',split=!lobby&&!solo,stacked=split && w<h;
    const t=reduced?0:time,s0=lobby?0:riders[0].s,lamp=lobby?light.gallery:light.race;
    // A new start gets a clean picture, even a few metres from where the last race was left.
    if(phase!==act){act=phase;if(phase==='countdown')pipe.cut();}
    renderer.info.reset();mood(lobby?'gallery':'race');
    for(const p of props)p.update?.(time,s0,lobby);
    signs.clock(race);
    kit.tick(time,dt);
    const watch=lobby&&!(inspect&&!portrait)?cameras[0]:null;
    for(let i=0;i<2;i++) {
      const r=riders[i],model=models[r.name],g=model.root,dog=dogs[i];
      const s=lobby?0:r.s;
      g.visible=!meet&&(!inspect||r.name===inspect);
      const x=inspect?LANE:lobby?LANE+(r.name==='Preston'?-1.01:1.01):center(s)+LANE*r.lane+r.x;
      const y=lobby?base(0)+.004:stand(r)+.006;
      const slope=inspect&&!portrait?0:lobby?.09:Math.atan(Math.tan(level(r))*Math.cos(heading(s)));
      g.position.set(x,y,-s);
      g.rotation.set(slope,inspect&&!portrait?-Math.PI/2:lobby?(r.name==='Preston'?4.01:2.29):-heading(s)-r.vx*.033,-r.lean,'YXZ');
      if(inspect && !portrait)model.pose({...r,gas:1,cadence:5,crank:t*4.6,wheel:t*16},t);
      else model.pose(r,t,lobby,watch,portrait?(.132+.15*Math.sin(t*.78))*(r.name==='Yuki'?1:-1):0);
      focus[i].set(x,y+.8*model.size,-s);
      const k=wake[i];k[0]=x;k[1]=y;k[2]=-s;k[3]=lobby||r.air?0:clamp(r.speed/14);
      if(!lobby&&!reduced)dust.rider(i,r,g.position,model.size,time,dt);
      const pupX=LANE+(i?1:-1)*.335;
      dog.root.visible=lobby&&!inspect;
      if(dog.root.visible){dog.root.position.set(pupX,base(-.86)+.012,.86);dog.root.scale.setScalar(i?.9:.96);dog.pose(t);}
    }
    dust.flush(time);
    if(lobby)focus[0].set(LANE,base(0)+(meet?.35:.8),meet?.8:0);
    pace.start();pipe.begin();
    // A rival behind the lens or far ahead costs as much as one beside us.
    const chase=(i,camera)=>{const o=riders[1-i],gap=o.s+camera.position.z;kit.see(camera);models[riders[i].name].root.visible=true;models[o.name].root.visible=gap>-7&&gap<280;};
    for(let i=0;i<(split?2:1);i++) {
      const camera=cameras[i],r=riders[i],s=r.s;
      const W=renderer.domElement.width,H=renderer.domElement.height,half=stacked?H>>1:W>>1;
      const box=!split?[0,0,W,H]:stacked?[0,i?0:H-half,W,half]:[i?W-half:0,0,half,H];
      let lens=null;
      camera.clearViewOffset();camera.aspect=box[2]/box[3];
      // Widen the lens on narrow screens. Moving uphill would put the
      // gallery camera inside the dirt or behind the starting arch.
      const wider=(fov,aspect)=>T.MathUtils.radToDeg(2*Math.atan(
        Math.tan(T.MathUtils.degToRad(fov/2))*Math.max(1,aspect/camera.aspect)));
      if(inspect) {
        const model=models[inspect],size=model.size;
        camera.fov=wider(29,portrait?.90:1.09);
        if(portrait) {
          model.head.getWorldPosition(aim);
          const distance=1.43*size;
          camera.position.set(aim.x+.048*Math.sin(t*.5),aim.y+.025,aim.z+distance);
          lens={focus:distance-.10*size,range:.10,strength:9};
          aim.y-=.047*size;
        } else {
          aim.set(LANE,base(0)+.75*size,0);
          camera.position.set(LANE,base(0)+.87*size,4.2*size);
          lens={focus:4.1*size,range:.14,strength:7};
        }
        camera.lookAt(aim);
        camera.setViewOffset(w,h,0,h*.042,w,h);
      } else if(lineup) {
        camera.fov=wider(32,1.62);
        camera.position.set(LANE+.12*Math.sin(t*.36),2.07,4.37);
        camera.lookAt(LANE,1.45,0);lens={focus:4.2,range:.18,strength:7};
      } else if(lobby) {
        const small=w<740||w/h<1.07;
        const distance=meet?2.42:small?7.48:4.93+Math.max(0,1.6-w/h)*2.55;
        camera.fov=meet?wider(36,1.73):36;
        camera.position.set(LANE+(meet?.05:.13)*Math.sin(t*.36),meet?1.31:2.15,distance);
        camera.lookAt(LANE,meet?1.29:1.58,meet?.8:0);
        camera.setViewOffset(w,h,meet?0:small?0:-w*.205,meet?-h*.03:small?h*.282:0,w,h);
        lens={focus:meet?1.55:distance-.2,range:meet?.16:.2,strength:7};
      } else {
        // The higher the jump, the further the camera swings out to show it.
        const air=Math.sin(Math.PI*r.air)*smooth((r.to-r.from-9)/15);
        const swing=reduced?0:air*air;
        // On the way up the lens stays low, so that the rider rises over the horizon. It is up again in time to show the landing.
        const up=reduced||r.lip<0?0:air*smooth(r.air/.12)*(1-smooth((r.air-.40)/.40));
        const theta=heading(s)*.31+heading(s+4)*.44+heading(s+9)*.25;
        const wide=solo && camera.aspect>1.24;
        const gate=clamp(1-s/11)**2;
        const side=r.lane*(1.12+swing*2.65+(wide?.81:0)*(1-swing))*(1-.89*gate);
        const model=models[r.name],size=model.size;
        const x=center(s)+r.lane*LANE+r.x,y=stand(r);
        let distance=(4.52-.95*swing+(camera.aspect<1?.46:0))*size+gate*2.21,open=0;
        // Speed widens the lens: in within a fifth of a second, out with the boost.
        push[i]=phase==='countdown'||dt===0?r.boost:push[i]+(r.boost-push[i])*(1-Math.exp(-dt*(r.boost>push[i]?11:5)));
        const fov=(camera.aspect<1?60:54)+(reduced?0:Math.min(push[i],1.6)*2.1)-swing*4;
        // A landing gives a little.
        const hard=r.airs.at(-1)?.hop?.55:1,thud=reduced||r.air?0:.10*hard*size*Math.sin(Math.PI*Math.min(1,r.impact/hard));
        aim.set(x+Math.sin(theta)*1.8-r.lane*(wide?1.41:.33),y+size*(1.18-.17*air)+gate*.54-.6*thud,-s-Math.cos(theta)*1.8);
        const place=()=>{
          const behind=distance*Math.cos(theta),cross=distance*Math.sin(theta),ground=base(s-behind)+ramp(s-behind)+kick(s-behind);
          // Rise behind the edge of a judged landing, which would hide the rider otherwise.
          const edge=HITS.reduce((m,h)=>h.judged?Math.max(m,clamp((s-h.s-h.flight+1.5)/2)*clamp((h.s+h.flight+5.4-s)/1.6)):m,0);
          anchor.set(x-cross+side*Math.cos(theta),Math.max(y+(2.42-.35*air-1.6*up)*size,ground+(1.78+1.1*edge)*size)-thud,-s+behind+side*Math.sin(theta));
        };
        place();
        if(wide){
          // A rival who rides level would slip out of the frame in every bend: step back, open the lens and turn a little.
          const o=riders[1-i],dx=aim.x-anchor.x,dz=aim.z-anchor.z,ox=center(o.s)+LANE*o.lane+o.x-anchor.x,oz=-o.s-anchor.z;
          const off=Math.atan2(dx*oz-dz*ox,dx*ox+dz*oz),over=Math.abs(off)-Math.atan(Math.tan(fov*Math.PI/360)*camera.aspect)+.087;
          const miss=.5*(over+Math.sqrt(over*over+.008))*smooth((o.s-s+2.5)/2.5)*(1-swing);
          distance+=Math.min(3.4*miss,1.6);open=Math.min(14*miss,6);place();
          const turn=Math.min(.6*miss,.3)*Math.sign(off),c=Math.cos(turn),n=Math.sin(turn),ax=aim.x-anchor.x,az=aim.z-anchor.z;
          aim.x=anchor.x+ax*c-az*n;aim.z=anchor.z+ax*n+az*c;
        }
        // A glance across the lake while the left lane runs along it.
        if(r.lane<0){const v=-.24*smooth((s-884)/22)*smooth((928-s)/8),c=Math.cos(v),n=Math.sin(v),ax=aim.x-anchor.x,az=aim.z-anchor.z;aim.x=anchor.x+ax*c-az*n;aim.z=anchor.z+ax*n+az*c;}
        // Alone the rider stays a little lower in the picture: over the head is the landing cue.
        if(swing)aim.lerp(temp.set(x,y+(wide?1.3:.91)*size,-s),swing);
        // Past the top of a jump the eye wanders to where it comes down.
        const seek=reduced||r.lip<0?0:.18*smooth((r.air-.40)/.25)*(1-smooth((r.air-.80)/.2));
        if(seek){temp.set(center(r.to)+LANE*r.lane+r.x,base(r.to)+ramp(r.to)+kick(r.to),-r.to);aim.lerp(temp,seek*anchor.distanceTo(aim)/anchor.distanceTo(temp));}
        // The camera trails its place by a twentieth of a second. Solved exactly, so that neither the frame rate nor a late frame moves the bike in the picture.
        if(reduced||phase==='countdown'||dt===0&&!paused||camera.position.distanceTo(anchor)>7)camera.position.copy(anchor);
        else if(dt>0){temp.subVectors(anchor,last[i]).divideScalar(18*dt);camera.position.add(temp).sub(last[i]).multiplyScalar(Math.exp(-18*dt)).add(anchor).sub(temp);}
        last[i].copy(anchor);
        const margin=6.22+3*swing,horizon=center(-camera.position.z);
        camera.position.x=clamp(camera.position.x,horizon-margin,horizon+margin);
        camera.fov=fov+open;
        camera.lookAt(aim);
        // A crash shakes the picture as briefly as it shakes the bike.
        if(r.wobble&&!reduced)camera.rotateZ(.011*clamp(r.wobble)*Math.sin(time*31));
      }
      camera.updateProjectionMatrix();
      if(!lobby){
        // Dust hangs under the roof of the covered bridge, and the sun draws beams through the gaps.
        const z=-camera.position.z,k=clamp((z-294)/8)*clamp((341-z)/8),m=AIR.race.uMist,c=AIR.race.uMistC;
        frame.put('uMist',m[0]+.00245*k,m[1],m[2],m[3]);frame.put('uMistC',c[0],c[1],c[2],c[3]+.33*k);
      }
      pipe.draw(i,camera,{box,light:lamp,focus:focus[lobby?0:i],near:portrait?1.15:inspect?1.9:0,gallery:lobby,portrait:!!portrait,time:t,dt,lens,wake,before:lobby?see:chase});
    }
    pipe.end();pace.end(!lobby&&!paused&&dt>0);
  }
  const see=(_,camera)=>kit.see(camera);

  return {draw,ready,kit,
    /** Something has changed during a pause: a few more pictures. */
    wake(){still=0;},
    /** True while frames can be drawn. */
    get live(){return open&&!gone;},get weak(){return pace.weak;},
    /** The line is too slow for High. Asked every half second while it loads. */
    slow:()=>kit.assets.slow(),
    get progress(){return progress;},set onprogress(f){onprogress=f;},
    stats(){
      const {render,memory}=renderer.info;
      return {quality,dpr:ratio,scale:pipe.scale,gpu:+pace.cost.toFixed(2),calls:render.calls,triangles:render.triangles,textures:memory.textures,geometries:memory.geometries};
    },
    dispose(){gone=true;pace.dispose();kit.dispose();}};
}
