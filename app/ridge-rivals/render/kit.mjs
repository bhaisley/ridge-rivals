// What scene modules build with. One kit belongs to one canvas; nothing here
// is global, so two games on a page cannot disturb each other.
import * as T from 'three';
import {createPipeline,PRESETS} from './pipeline.mjs';
import {createAssets} from './assets.mjs';
export {PRESETS};

export function createKit(canvas,{base='/ridge-rivals/',quality='high',reduced=false,line}={}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'});
  renderer.autoClear=false;renderer.outputColorSpace=T.LinearSRGBColorSpace;renderer.toneMapping=T.NoToneMapping;renderer.setPixelRatio(1);
  const most=renderer.capabilities.getMaxAnisotropy(),pipe=createPipeline(renderer,{quality,reduced}),preset=pipe.preset;
  const assets=createAssets(base,{anisotropy:Math.min(most,preset.aniso),scale:preset.texture,limit:quality==='high'?.5:preset.texture,renderer,glx:pipe.glx,line});
  const {scene,surface,shadows,scatter,shared}=pipe,ticks=[],still=new T.Group();still.name='still';scene.add(still);
  // Nearly everything under here never moves. The few things that do are looked for again when a stretch gets something new.
  const loosen=g=>{
    if(g.held!==g.children.length){g.held=g.children.length;g.loose=g.children.filter(o=>o.matrixAutoUpdate&&!chunks.includes(o));}
    for(let i=0;i<g.loose.length;i++)g.loose[i].updateMatrixWorld();
  };
  still.updateMatrixWorld=()=>{loosen(still);for(let i=0;i<chunks.length;i++)loosen(chunks[i]);};
  const kit={T,canvas,renderer,pipe,scene,air:pipe.air,assets,surface,scatter,shared,reduced,quality,time:0,dt:0,slack:0,
    /** Adds a mesh that casts and receives shadows. Options: parent, cast (false or {from,to}: shadow maps 0 rider .. 3 horizon), still (never moves). */
    add(mesh,{parent,cast=true,still:fixed=false}={}) {
      (parent||(fixed?still:scene)).add(mesh);
      if(mesh.material?.userData?.params?.dynamic)pipe.moving.add(mesh);
      if(fixed){mesh.updateMatrixWorld(true);mesh.matrixAutoUpdate=false;}
      if(cast)shadows.add(mesh,cast===true?{}:cast);
      return mesh;
    },
    remove(mesh){mesh.removeFromParent();pipe.moving.delete(mesh);shadows.remove(mesh);mesh.home?.remove(mesh);},
    mesh(geometry,material,options){return kit.add(new T.Mesh(geometry,material),options);},
    /** Calls fn(time, dt) before every frame. Returns a function that stops it. */
    onFrame(fn){ticks.push(fn);return ()=>{const i=ticks.indexOf(fn);if(i>=0)ticks.splice(i,1);};},
    tick(time,dt){kit.time=time;kit.dt=dt;for(const f of ticks)f(time,dt);},
    /** Part of the course that is only drawn near the camera. start, end: metres along the course. */
    chunk(start,end,distance=245) {
      const g=new T.Group();g.userData.span=[start-distance,end+64];chunks.push(g);still.add(g);return g;
    },
    see(camera){const s=-camera.matrixWorld.elements[14];for(const g of chunks)g.visible=s>=g.userData.span[0]-kit.slack&&s<=g.userData.span[1]+kit.slack;},
    limb:(geometry,material,options)=>limb(kit,geometry,material,options),
    skin:(geometry,material,options)=>skin(kit,geometry,material,options),
    shells:(geometry,options)=>shells(kit,geometry,options),
    texture(size,paint,{srgb=true,repeat=true}={}) {
      const c=document.createElement('canvas');c.width=size[0]??size;c.height=size[1]??size;paint(c.getContext('2d'),c.width,c.height);
      const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;return t;
    },
    dispose(){assets.stop();for(const s of [...surface.all])s.dispose();pipe.dispose();renderer.dispose();if(!renderer.getContext().isContextLost())renderer.forceContextLoss();}
  };
  const chunks=[];
  return kit;
}

// A limb modelled straight down -Z (root at 0, joint at -L, tip at -2L, the
// outside of the joint towards +Y) that bends on the GPU between two points.
const LIMB={
  vertexHead:/* glsl */`
uniform vec3 uLimb[8]; // now: root, joint, tip, side | last frame: the same
uniform vec4 uBone;    // segment length, mirrored, blend, pinch
vec3 rrBone(vec3 p,int o,inout vec3 n,bool turn){
  vec3 a=uLimb[o],b=uLimb[o+1],c=uLimb[o+2],x=uLimb[o+3];
  vec3 z1=normalize(a-b),z2=normalize(b-c),y1=cross(z1,x),y2=cross(z2,x);
  float L=uBone.x,t=-p.z/L,k=smoothstep(-uBone.z,uBone.z,t-1.),l1=length(b-a)/L,l2=length(c-b)/L;
  p.x*=uBone.y;
  // Blend the joint around its axis, and keep its volume on the way.
  float bend=acos(clamp(dot(z1,z2),-1.,1.)),mid=1.+uBone.w*(1.-abs(2.*k-1.))*bend;
  vec3 q1=a+x*p.x+y1*p.y*mid+z1*p.z*l1,q2=b+x*p.x+y2*p.y*mid+z2*(p.z+L)*l2;
  if(turn){vec3 m=n;m.x*=uBone.y;n=normalize(mix(x*m.x+y1*m.y+z1*m.z,x*m.x+y2*m.y+z2*m.z,k));}
  vec3 r=mix(q1,q2,k);
  // Linear blending cuts the corner; push the outside of the joint back out.
  vec3 out_=normalize(y1+y2+1e-4);r+=out_*max(p.y,0.)*(1.-abs(2.*k-1.))*(1.-cos(bend*.5))*1.1;
  return r;
}`,
  deform:/* glsl */`p=rrBone(p,was<.5?0:4,n,was<.5);`
};
function limb(kit,geometry,material,{length,mirror=false,blend=.3,pinch=.03,parent,cast=true}={}) {
  const now=Array.from({length:8},()=>new T.Vector3());
  const m=kit.surface.variant(material,{uLimb:{value:now},uBone:{value:new T.Vector4(length,mirror?-1:1,blend,pinch)}},
    {vertexHead:LIMB.vertexHead,deform:LIMB.deform,dynamic:true,side:mirror?T.BackSide:T.FrontSide,shadowSide:T.DoubleSide,defines:{...material.userData.params.defines,...(mirror&&{RR_FLIP:''})}});
  const mesh=new T.Mesh(geometry,m);mesh.frustumCulled=false;kit.add(mesh,{parent,cast});
  let fresh=true;const d=new T.Vector3(),k=new T.Vector3(),x=new T.Vector3();
  return {mesh,joint:now[1],
    // a, b: ends in the parent's space. hint: the way the joint points.
    pose(a,b,hint){
      for(let i=0;i<4;i++)now[i+4].copy(now[i]);
      d.subVectors(b,a);const span=Math.min(d.length(),length*1.998);d.normalize();
      k.copy(hint).addScaledVector(d,-hint.dot(d)).normalize();
      const out=Math.sqrt(Math.max(0,length*length-span*span/4));
      now[0].copy(a);now[2].copy(a).addScaledVector(d,span);now[1].copy(a).addScaledVector(d,span/2).addScaledVector(k,out);
      // x completes a right-handed frame with y along the hint and z back up the limb.
      now[3].copy(x.crossVectors(k,d.negate()).normalize());
      if(fresh){fresh=false;for(let i=0;i<4;i++)now[i+4].copy(now[i]);}
    }};
}

// Smooth skinning on the GPU. Geometry carries aBoneI and aBoneW (4 each);
// bones is a list of Object3D in rest pose order, rest their inverse bind matrices.
function skin(kit,geometry,material,{bones,rest,parent,cast=true}) {
  const n=bones.length,data=Array.from({length:n*2},()=>new T.Matrix4());
  const m=kit.surface.variant(material,{uBones:{value:data}},{dynamic:true,
    vertexHead:`uniform mat4 uBones[${n*2}];in vec4 aBoneI;in vec4 aBoneW;\n`+(material.userData.params.vertexHead||''),
    deform:`mat4 B=mat4(0.);int o=was<.5?0:${n};for(int i=0;i<4;i++)B+=uBones[int(aBoneI[i]+.5)+o]*aBoneW[i];
      p=(B*vec4(p,1.)).xyz;n=normalize(mat3(B)*n);\n`+(material.userData.params.deform||'')});
  const mesh=new T.Mesh(geometry,m);mesh.frustumCulled=false;kit.add(mesh,{parent,cast});let fresh=true;
  const inv=new T.Matrix4();
  return {mesh,material:m,bones,
    // Call after moving the bones; reads their world matrices relative to the mesh.
    update(){
      mesh.updateWorldMatrix(true,false);inv.copy(mesh.matrixWorld).invert();
      for(let i=0;i<n;i++){
        if(!fresh)data[i+n].copy(data[i]);
        bones[i].updateWorldMatrix(true,false);data[i].multiplyMatrices(inv,bones[i].matrixWorld).multiply(rest[i]);
        if(fresh)data[i+n].copy(data[i]);
      }
      fresh=false;
    }};
}

// Fur: the same surface drawn many times, each a little further out, keeping
// fewer and fewer strands. Returns one instanced mesh.
function shells(kit,geometry,{layers=28,material,parent,cast=false}) {
  const g=new T.InstancedBufferGeometry();g.index=geometry.index;for(const k in geometry.attributes)g.setAttribute(k,geometry.attributes[k]);
  g.setAttribute('aShell',new T.InstancedBufferAttribute(Float32Array.from({length:layers},(_,i)=>(i+1)/layers),1));g.instanceCount=layers;
  const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;return kit.add(mesh,{parent,cast});
}
