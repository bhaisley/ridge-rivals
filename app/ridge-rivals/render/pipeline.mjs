// Draws one view from start to finish: shadows, surfaces, occlusion, haze,
// temporal resolve, lens and film. Working targets are shared between the two
// split-screen views; anything that remembers past frames belongs to a view.
import * as T from 'three';
import {createGL,createFrame} from './gl.mjs';
import {createSurface} from './surface.mjs';
import {createShadows} from './shadows.mjs';
import {createScatter} from './scatter.mjs';
import {createDraw} from './draw.mjs';
import {createSky} from './sky.mjs';
import {createTargets} from './targets.mjs';
import * as P from './post.mjs';

export const PRESETS={
  high:{scale:1,shadow:2048,soft:true,taps:9,slices:2,steps:4,contact:10,shafts:12,mirror:true,seep:true,blur:14,bloom:6,detail:1,aniso:8,texture:1},
  balanced:{scale:.8,shadow:1024,soft:false,taps:5,slices:1,steps:4,contact:7,shafts:7,mirror:false,seep:false,blur:8,bloom:5,detail:.72,aniso:4,texture:.5}
};
const FAR=new Float32Array([1]),NONE=new Float32Array(4);
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};
const JITTER=Array.from({length:16},(_,i)=>[halton(i+1,2)-.5,halton(i+1,3)-.5]);

export function createPipeline(renderer,{quality='high',reduced=false}={}) {
  const glx=createGL(renderer),{gl,state}=glx,frame=createFrame(gl);
  let q={...PRESETS[quality]},gone=false;
  const scene=new T.Scene(),air=new T.Scene();
  scene.matrixWorldAutoUpdate=false;air.matrixWorldAutoUpdate=false;
  const white=new T.DataTexture(new Uint8Array([255,20,0,200]),1,1);white.needsUpdate=true;
  const shared={uShadow:{value:null},uShadowZ:{value:null},uEnv:{value:null},uGround:{value:white},uPastC:{value:null},uPastZ:{value:null},
    uSky:{value:null},uHalf:{value:null},uScene:{value:null}};
  const defs=()=>({RR_TAPS:String(q.taps),RR_SOFT:q.soft?'':undefined,RR_TRACE:q.mirror?'':undefined,RR_SEEP:q.seep?'':undefined});
  const clean=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined));
  const surface=createSurface(shared,clean(defs()));
  const meshes=createDraw(glx,renderer,shared),solid=meshes.list(),thin=meshes.list();
  const shadows=createShadows(glx,renderer,frame,meshes),scatter=createScatter(scene,shadows.scene,meshes),sky=createSky(glx,frame);
  shadows.configure({size:q.shadow,soft:q.soft});scatter.detail=q.detail;

  let pass={};
  function passes() {
    for(const k in pass)pass[k].dispose();
    const mk=(name,src,defines={})=>glx.pass(name,src,{defines});
    pass={half:mk('half depth',P.HALF),occlude:mk('occlusion',P.OCCLUDE,{AO_SLICES:q.slices,AO_STEPS:q.steps,CONTACT_STEPS:q.contact,SHAFT_STEPS:q.shafts,RR_TAPS:q.taps}),
      soften:mk('soften',P.SOFTEN),skin:mk('skin',P.SKIN),composite:mk('composite',P.COMPOSITE),temporal:mk('temporal',P.TEMPORAL),
      circle:mk('circle of confusion',P.CIRCLE),bokeh:mk('bokeh',P.BOKEH),focus:mk('focus',P.FOCUS),
      streak:mk('shown motion',P.STREAK),tiles:mk('motion tiles',P.TILES),spread:mk('motion spread',P.SPREAD),blur:mk('motion blur',P.BLUR,{BLUR_TAPS:q.blur}),
      down:mk('bloom down',P.DOWN),up:mk('bloom up',P.UP),adapt:mk('exposure',P.ADAPT),
      finish:mk('finish',P.FINISH_),debug:mk('debug',P.DEBUG)};
  }
  passes();

  const views=[],lookups={};
  function wrapped(key,t) {const w=lookups[key];return lookups[key]=w?glx.rewrap(w,t):glx.wrap(t);}
  const targets=createTargets(glx,q.bloom,q.scale);
  function view(i) {
    return views[i]??={i,turn:0,keep:false,exp:[],past:[],vp:new T.Matrix4(),eye:new T.Vector3(),time:0,frame:0,
      drop(){for(const x of [...this.past.splice(0),...this.exp.splice(0)]){x.t.dispose();x.dispose();}this.keep=false;}};
  }
  // The finished pictures and the exposure of a view. They stay when the scene is drawn in another size.
  function memory(v,w,h) {
    if(!v.past.length)for(let k=0;k<2;k++){
      const p=glx.texture({w,h,format:'rgba16f'});p.t=glx.target(p);v.past.push(p);
      const e=glx.texture({w:1,h:1,format:'r16f',linear:false,data:null});e.t=glx.target(e);v.exp.push(e);
      state.frame(e.t.id);gl.clearBufferfv(gl.COLOR,0,NONE);
    }
  }
  const VP=new T.Matrix4(),JIT=new T.Matrix4(),INV=new T.Matrix4(),PJ=new T.Matrix4(),fwd=new T.Vector3(),eye=new T.Vector3();
  const api={glx,frame,renderer,scene,air,surface,shadows,scatter,sky,shared,meshes,debug:null,exposure:1,
    look:{bloom:.045,sharpen:.40,vignette:.30,grain:.5,shutter:.36,reach:[1.15,.55],contact:[.24,.10],
      // Race, gallery, portrait: size of the sun, portrait lights, share of the sun that passes the silk, exposure and its limits.
      // seep: how far light travels inside skin, in metres.
      disc:[.0085,.03,.16],studio:[0,.6,1],silk:[1,.9,.36],keys:[.17,.40,.36],range:[[.9,1.9],[.56,1.5],[.56,1.5]],seep:.006,
      // hue: how much of a bright colour survives the film curve. card: strength of the white reflector below the lens.
      // filter: polariser on the lens. valley: share of the sun that reaches the fog down there.
      hue:[.35,.55,.7],card:[0,.115,.38],filter:[.5,0,0],valley:.4},
    get preset(){return q;},get scale(){return targets.scale;},setScale:targets.setScale,
    cut(i){if(i===undefined)views.forEach(v=>{v.keep=false;});else if(views[i])views[i].keep=false;},
    // Call once per frame before the views.
    begin(){
      for(const c of scene.children)if(c.name!=='scatter')c.updateMatrixWorld();
      for(const c of air.children)c.updateMatrixWorld();
      meshes.frame();
    },
    /** box: [x,y,w,h] in canvas pixels. light: a sky view. focus: Vector3 for the closest shadow map.
     *  portrait: hang a silk in the sun and set up the portrait lights.
     *  near: half the width in metres that the closest map covers, when the shot needs a different one.
     *  before(i, camera): last chance to hide what this view cannot see. */
    draw(i,camera,{box,light,focus,near=0,gallery=false,portrait=false,time,dt,lens=null,wake=[],before}) {
      glx.begin();if(!i)targets.step();
      const [,,w,h]=box,v=view(i);if(targets.fit(w,h))for(const o of views)o.drop();
      const {wide,work:k}=targets,{rw,rh}=k,mine=targets.eye(i);memory(v,w,h);
      if(v.light!==light.name){v.light=light.name;v.keep=false;}
      camera.updateMatrixWorld();eye.setFromMatrixPosition(camera.matrixWorld);
      if(v.keep&&eye.distanceTo(v.eye)>4)v.keep=false;
      const turn=v.turn^=1,jit=JITTER[v.frame++%JITTER.length],jx=jit[0]*2/rw,jy=jit[1]*2/rh;
      const g=mine.g[turn],depth=mine.depth[turn],pastZ=mine.depth[turn^1],now=v.past[turn],past=v.past[turn^1];
      const P0=camera.projectionMatrix.elements;
      VP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      if(!v.keep){v.vp.copy(VP);v.eye.copy(eye);v.time=time-dt;}
      sky.apply(light);
      frame.set('uVPc',VP);frame.set('uVPp',v.vp);frame.set('uViewM',camera.matrixWorldInverse);
      PJ.copy(camera.projectionMatrix);PJ.elements[8]-=jx;PJ.elements[9]-=jy; // clip w is -z
      JIT.multiplyMatrices(PJ,camera.matrixWorldInverse);
      INV.copy(VP).invert();frame.set('uIVP',INV);
      frame.put('uEye',eye.x,eye.y,eye.z,time);frame.put('uEyeP',v.eye.x,v.eye.y,v.eye.z,v.time);
      frame.data[frame.at.uSun+3]=v.frame%4096;
      frame.put('uPort',rw,rh,1/rw,1/rh);frame.put('uJit',jx,jy,P0[14],-P0[10]);
      const mood=gallery?portrait?2:1:0;
      {const n=+gallery,L=api.look;frame.put('uMisc',L.reach[n],L.contact[n],L.disc[mood],L.studio[mood],0);frame.put('uMisc',focus.x,focus.y,focus.z,L.silk[mood],2);frame.put('uMisc',2.2,6.5,L.card[mood],0,3);frame.put('uMisc',L.filter[mood],L.valley,0,0,4);}frame.put('uMisc',1/P0[0],1/P0[5],P0[8],P0[9],1);
      for(let n=0;n<2;n++){const p=wake[n];frame.put('uPush',p?p[0]:0,p?p[1]:-999,p?p[2]:0,p?p[3]:0,n);}
      renderer.info.autoReset=false;

      // 1. Sun shadows.
      before?.(i,camera);meshes.next();meshes.walk(scene,camera,solid);
      camera.getWorldDirection(fwd);fwd.y=0;fwd.normalize();
      const atlas=shadows.draw(i,{sun:light.dir,focus,near,eye,look:fwd,gallery,cut:!v.keep,scatter});
      shared.uShadow.value=atlas.wrapD;shared.uShadowZ.value=atlas.wrapC;shared.uEnv.value=light.wrap||(light.wrap=glx.wrap(light.env));
      shared.uSky.value=light.skyWrap||(light.skyWrap=glx.wrap(light.sky));
      shared.uPastC.value=wrapped('pastC',past);shared.uPastZ.value=wrapped('pastZ',pastZ);
      frame.set('uVP',JIT);frame.upload();

      // 2. Surfaces into the G-buffer, then sky wherever nothing was drawn.
      const plants=scatter.view('v'+i,camera,!v.keep);meshes.send(plants);
      meshes.into(g,g.mesh,[0,0,rw,rh]);state.depthMask(true);
      for(let n=0;n<4;n++)gl.clearBufferfv(gl.COLOR,n,NONE);gl.clearBufferfv(gl.DEPTH,0,FAR);
      meshes.run(solid.sort(),camera,scene);meshes.run(plants,camera,scene,true);
      meshes.leave();glx.flat();
      sky.draw(g,light);

      // 3. Occlusion, contact shadows and light shafts at half resolution.
      const S=atlas.depth,half=k.tHalf;
      pass.half.run(half,{uZ:depth});
      pass.occlude.run(k.tO1,{uH:k.hz,uN:k.normal,uShadow:S,uSky:light.sky});
      pass.soften.run(k.tO2,{uO:k.tO1.color[0],uH:k.hz});
      // 4. Put the light together and look through the air.
      // Portraits: let the light inside the skin spread, across and then down.
      let lit=k.direct;
      if(portrait&&q.seep)[[1,0],[0,1]].forEach((d,n)=>{const t=k.skin[n];pass.skin.run(t,{uC:lit,uZ:depth,uN:k.normal,uAxis:[...d,api.look.seep]});lit=t.color[0];});
      pass.composite.run(k.tHdr,{uD:lit,uI:k.indirect,uZ:depth,uO:k.tO2.color[0],uH:k.hz,uN:k.normal,uSky:light.sky});
      const early=meshes.eager?air.children.filter(c=>!c.visible):[];for(const c of early)c.visible=true;
      if(air.children.some(c=>c.visible)){
        shared.uHalf.value=wrapped('half',k.hz);meshes.walk(air,camera,thin);meshes.send(thin.sort());
        meshes.into(k.tHdr,k.meshHdr,[0,0,rw,rh]);meshes.run(thin.sort(),camera,air);meshes.leave();glx.flat();
      }
      for(const c of early)c.visible=false;
      // 5. Resolve over time.
      const keep=v.keep&&!api.noHistory?1:0,U=lens&&q.mirror?[lens.focus,lens.range??.12,lens.strength??9]:[1,1,0];
      pass.temporal.run(now.t,{uC:k.hdr,uVel:k.vel,uZ:depth,uPast:past,uPastZ:pastZ,uKeep:keep,uOut:[w,h],uLens:U});
      let image=now;
      // 6. Lens.
      if(lens&&q.mirror){
        const L=wide.lens;
        pass.circle.run(L.a,{uC:image,uZ:depth,uLens:U});pass.bokeh.run(L.b,{uC:L.a.color[0]});
        pass.focus.run(L.out,{uC:image,uB:L.b.color[0]});image=L.out.color[0];
      }
      const shut=reduced||gallery||!keep?0:api.look.shutter*Math.min(1.4,dt>0?(1/60)/dt:0);
      if(shut>0){
        const U=[w*shut,h*shut,Math.min(w,h*1.8)*.028,0];
        pass.streak.run(k.tRun,{uVel:k.vel,uZ:depth});
        pass.tiles.run(wide.ttA,{uVel:k.run,uShut:U,uGrid:[wide.tw,wide.th]});pass.spread.run(wide.ttB,{uT:wide.tA});
        pass.blur.run(wide.tBlur,{uC:image,uVel:k.run,uZ:depth,uT:wide.tB,uShut:U,uOut:[w,h]});image=wide.blur;
      }
      // 7. Bloom and exposure.
      const {down,up}=wide;let from=image;down.forEach((t,n)=>{pass.down.run(t,{uC:from,uFirst:n?0:1});from=t.color[0];});
      const e=v.exp[turn],eWas=v.exp[turn^1];
      pass.adapt.run(e.t,{uC:down[down.length-1].color[0],uWas:eWas,uRate:keep?1-Math.exp(-dt*1.6):1,uKey:api.look.keys[mood],uRange:api.look.range[mood]});
      for(let n=up.length-1;n>=0;n--){pass.up.run(up[n],{uC:from,uBase:down[n].color[0],uK:.62});from=up[n].color[0];}
      // 8. Film.
      const D=api.debug;
      if(D){
        const m={direct:[k.direct,0],indirect:[k.indirect,0],hdr:[k.hdr,0],normal:[k.normal,1],rough:[k.normal,2],velocity:[k.vel,3],ao:[k.tO2.color[0],4],contact:[k.tO2.color[0],5],shafts:[k.tO2.color[0],6],depth:[k.vel,7],shadow:[atlas.color,4]}[D]||[k.hdr,0];
        pass.debug.run(glx.canvas,{uA:m[0],uZ:depth,uMode:m[1]},box);
      }else{
        const L=api.look;
        pass.finish.run(glx.canvas,{uC:image,uBloom:from,uExp:e,uLook:[L.bloom,L.sharpen,L.vignette,reduced?0:L.grain],uFrom:[box[0],box[1]],uHue:L.hue[mood]},box);
      }
      v.vp.copy(VP);v.eye.copy(eye);v.time=time;v.keep=true;
    },
    // Remember where everything stood, for next frame's motion vectors.
    end(){
      glx.end(); // three.js may be asked for something before the next frame
      for(const o of api.moving)(o.userData.was||(o.userData.was=new T.Matrix4())).copy(o.matrixWorld);
    },
    moving:new Set(),
    // Mesh data is only needed until the graphics card has it.
    thin(){
      shadows.simplify();
      const drop=function(){this.array=new this.array.constructor(0);};
      for(const s of [scene,air,shadows.scene])s.traverse(o=>{
        if(o.geometry&&!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
      });
      for(const s of [scene,air,shadows.scene])s.traverse(o=>{
        const g=o.geometry;if(!g)return;
        for(const a of [g.index,...Object.values(g.attributes)])if(a?.isBufferAttribute&&!a.isInterleavedBufferAttribute&&a.usage===T.StaticDrawUsage)a.onUpload(drop);
      });
    },
    // Compile everything up front so the first metres of a race never hitch.
    async compile(camera){
      scatter.prime();targets.fit(64,64);renderer.setRenderTarget(targets.eye(0).g[0].mesh);
      const wait=new Set();for(const s of [scene,shadows.scene,air])renderer.compile(s,camera).forEach(m=>wait.add(m));
      renderer.setRenderTarget(null);
      // The page may go away meanwhile, and its materials with it.
      while(!gone){
        for(const m of wait){const p=renderer.properties.get(m).currentProgram;if(!p||p.isReady())wait.delete(m);}
        if(!wait.size&&Object.values(pass).every(p=>p.ready))break;
        await new Promise(done=>setTimeout(done,10));
      }
      if(!gone){for(const p of Object.values(pass))p.prime();glx.tidy();}
    },
    dispose(){
      gone=true;
      for(const v of views)v.drop();targets.dispose();shadows.dispose();scatter.dispose();
      const done=new Set();
      for(const s of [scene,air])s.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)done.add(o.geometry);const m=o.material;if(m){done.add(m);for(const u of Object.values(m.uniforms||{}))if(u.value?.isTexture&&!u.value.userData.raw)done.add(u.value);}});
      done.forEach(x=>x.dispose());frame.dispose();glx.dispose();
    }};
  return api;
}
