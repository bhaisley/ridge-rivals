// The riders' clothes and protection: tee, body armour, pack, shorts or
// leggings, guards, gloves and shoes. Torso, gloves and shoes are rigid; arms
// and legs bend on the GPU. One rider's clothes are a single draw.
//   const gear=await loadGear(kit),{limbs}=gear.build('preston',{body,local});
//   limbs: [left,right] of {d,glove,shoe,arm(a,b),leg(a,b),a,b}. Place body, glove and shoe,
//   then call arm(shoulder,wrist) and leg(hip,ankle) with points in the space of local.
import * as T from 'three';
import {SKIN_LIGHT} from './face.mjs';
import {coarsen} from './render/coarse.mjs';

// Several parts as one mesh, so that they cost one draw. parts: [{g, add:{attribute:offset}, flip}]. The attributes are those of
// the first part, nought where another has none; flip turns the triangles over, for mirrored copies. Returns a function that makes a
// geometry of the triangles pick(part, i) gives, all of them on the same corners; ranged(lists) makes several that also share one index.
export function fuse(parts) {
  const at=[],shared={};let n=0;for(const q of parts){at.push(n);n+=q.g.attributes.position.count;}
  for(const [k,{array,itemSize:s,normalized}] of Object.entries(parts[0].g.attributes)){
    const all=new array.constructor(n*s);
    parts.forEach(({g,add},i)=>{
      const a=g.attributes[k],d=add?.[k],o=at[i]*s,end=o+g.attributes.position.count*s;
      if(a)all.set(a.array,o);if(d)for(let j=o;j<end;j+=s)all[j]+=d;
    });
    shared[k]=new T.BufferAttribute(all,s,normalized);
  }
  const ranged=lists=>{
    const index=new (n>65535?Uint32Array:Uint16Array)(lists.flat().reduce((m,a)=>m+(a?a.length:0),0)),ix=new T.BufferAttribute(index,1);let o=0;
    return lists.map(list=>{
      const from=o,g=new T.BufferGeometry();
      list.forEach((a,i)=>{if(a)for(let j=0,v=at[i],u=parts[i].flip?2:1;j<a.length;j+=3){index[o++]=a[j]+v;index[o++]=a[j+u]+v;index[o++]=a[j+3-u]+v;}});
      for(const k in shared)g.setAttribute(k,shared[k]);
      // A range also tells simplify() in render/shadows.mjs to leave it alone: the parts lie on top of each other until the shader has placed them.
      g.setIndex(ix);g.setDrawRange(from,o-from);return g;
    });
  };
  return Object.assign((pick=q=>q.g.index.array)=>ranged([parts.map(pick)])[0],{ranged});
}
// What stands in for a fused mesh in the shadow maps from..to: every part as coarse as the map allows, by the same rule as simplify().
// pick(part, map): whether the part is worth its place there. Returns [map, geometry] pairs for cast(). Call before spend().
export function shades(kit,parts,make,{to=3,pick=()=>true}={}) {
  const sets=parts.map(q=>[q.g.index.array]),lists=[];
  for(let k=0;k<=to;k++){
    if(k)parts.forEach(({g},i)=>{const s=sets[i],was=s[k-1];if(s[0].length<900){s[k]=was;return;}const c=coarsen(g,[0,11,40,150][k]*3/kit.pipe.preset.shadow).index.array;s[k]=c.length<was.length*.8?c:was;});
    lists.push(sets.map((s,i)=>pick(parts[i],k)?s[k]:null));
  }
  return make.ranged(lists).map((g,k)=>[k,g]);
}
// Hangs the stand-ins on a mesh. They are in no scene of their own. Returns a function that takes them away again.
export function cast(kit,mesh,list) {
  const all=list.map(([k,g])=>{
    const m=new T.Mesh(g,mesh.material);g.boundingSphere=mesh.geometry.boundingSphere;m.name=mesh.name;m.frustumCulled=false;m.matrixAutoUpdate=false;m.parent=mesh.parent;m.matrixWorld=mesh.matrixWorld;
    kit.pipe.shadows.add(m,{from:k,to:k});return m;
  });
  return ()=>{for(const m of all)kit.pipe.shadows.remove(m);};
}
// The parts have been copied and their own arrays can go.
export function spend(parts) {for(const {g} of parts)for(const a of [g.index,...Object.values(g.attributes)])a.array=new a.array.constructor(0);}
// The first three rows of a matrix, for a table of vec4.
export const rows=(to,o,{elements:e})=>{for(let i=0;i<3;i++)for(let k=0;k<4;k++)to[o++]=e[4*k+i];};

// All clothes of a rider are one mesh, and what moves them is one table: SIZE rows for now, then the same for last frame.
// Per limb (left and right arm, left and right leg) eight rows: root,stretch | joint,angle | upper direction,radius | lower direction,reach |
// across,side | how the torso holds it. Then the torso, hip,radius | knee,radius of the right and the left leg, both gloves, both shoes.
const LIMB=8,TORSO=32,THIGH=35,RIGID=39,SIZE=51;
// aBody: twice the part (0 torso, 1 to 4 limbs, 5 to 8 gloves and shoes) plus a share from 0 to 1.
const RIG=/* glsl */`
uniform vec4 uRig[${2*SIZE}];
uniform vec2 uLong; // half an arm, half a leg
in float aBody;
out float vFold;
vec3 rrPlace(int o,vec4 p){return vec3(dot(uRig[o],p),dot(uRig[o+1],p),dot(uRig[o+2],p));}
// Limb space: root at 0, straight down -Z, joint at -L, outside of the joint
// towards +Y, right side of the body. The joint is a circular arc, so nothing
// collapses. held: how firmly a vertex is held by the torso (shorts at the
// waist, sleeve at the armhole), which closes the seams in every pose.
vec3 rrLimb(vec3 p,inout vec3 n,float held,int o,float long_,bool now){
  vec4 J=uRig[o+1],A=uRig[o+2],B=uRig[o+3],X=uRig[o+4];float w=uRig[o].w;
  vec3 k=normalize(A.xyz-B.xyz),y=normalize(k-A.xyz*dot(k,A.xyz)),t=A.xyz,q;
  float s=-p.z-long_,r=B.w,f=1.;
  if(s<-r)q=J.xyz+t*(s*w);
  else if(s>r){t=B.xyz;y=normalize(k-t*dot(k,t));q=J.xyz+t*(s*w);}
  else{
    float h=J.w*(s+r)/(2.*r),c=cos(h),e=sin(h);
    vec3 m=J.xyz-t*(r*w)-y*A.w,u=y*c+t*e;
    t=t*c-y*e;y=u;q=m+y*A.w;f=max((A.w+p.y)*J.w/(2.*r),.12);
  }
  q+=X.xyz*p.x+y*p.y;
  vec3 g=normalize(X.xyz*n.x+y*n.y-t*n.z/f);
  if(now)vFold=clamp(1.-f,0.,1.);
  if(held>0.){q=mix(q,rrPlace(o+5,vec4(p,1.)),held);g=normalize(mix(g,rrPlace(o+5,vec4(n,0.)),held));}
  q.x*=X.w;g.x*=X.w;n=g;return q;
}
// The shirt's hem lies on the thighs: what a rising leg would pass through is
// lifted onto it. free: how freely the cloth moves (1 at the hem, 0 above the belt).
vec3 rrHem(vec3 p,inout vec3 n,float free,int o){
  if(free<.004)return p;
  for(int i=0;i<4;i+=2){
    vec4 H=uRig[o+i],K=uRig[o+i+1];
    vec3 d=K.xyz-H.xyz,q=p-H.xyz;
    float l=length(d),t=dot(q,d/=l);
    vec3 c=q-d*clamp(t,0.,l);
    // Upwards, not sideways: cloth rides up on a leg, it does not wrap under it.
    float m2=dot(c,c),R=mix(H.w,K.w,clamp(t/l,0.,1.)),e=R-sqrt(m2);
    if(e<=-.01)continue;
    vec3 u=normalize(vec3(0.,1.,0.)-d*d.y),w=normalize(u+c*(.55/max(sqrt(m2),.0001)));
    float h=dot(c,w),k=(sqrt(max(h*h+R*R-m2,0.))-h)*smoothstep(-.01,.006,e)*free*smoothstep(.005,.085,t);
    p+=w*max(k,0.);n=normalize(n+normalize(c+w*k)*max(k,0.)*14.);
  }
  return p;
}
void rrGear(inout vec3 p,inout vec3 n,float was){
  int part=int(aBody*.5+.0001),b=was<.5?0:${SIZE};float own=aBody-2.*float(part);
  if(was<.5)vFold=0.;
  if(part>0&&part<5){p=rrLimb(p,n,own,b+${LIMB}*(part-1),part<3?uLong.x:uLong.y,was<.5);return;}
  if(part==0)p=rrHem(p,n,own,b+${THIGH});
  int o=b+(part==0?${TORSO}:${RIGID}+3*(part-5));
  p=rrPlace(o,vec4(p,1.));n=normalize(rrPlace(o,vec4(n,0.)));
}`;
// Normal map blue tells cloth from rubber: cloth gets the knit and its fuzz.
const LOOK=/* glsl */`
  float cloth=rrTex(uNormal,vUv).b;
  vec3 knit=rrTex(uKnit,vUv*uKnitScale).rgb;
  s.normal=normalize(s.normal+F*vec3((knit.xy*2.-1.)*.42*cloth,0.));
  s.rough=clamp(s.rough+(knit.b-.5)*.30*cloth,.05,1.);
  s.albedo*=1.-(knit.b-.5)*.55*cloth;
  s.sheen=(s.albedo*.42+.006)*cloth;
  s.f0*=mix(1.,.72,cloth);
  s.ao*=1.-.55*smoothstep(.12,.85,vFold);`;

// Pale cloth lights itself: where the sun does not reach, a warm part of it still
// arrives through and across the folds. Twice the cloth's own colour, so black stays black.
const BOUNCE=/* glsl */`{
  float gone=1.-seen*saturate(nl*3.);
  direct+=uSunC.rgb*s.shade*base*base*gone*(.55+.45*s.ao)*s.ao*(.20/RRPI);
  indirect*=mix(vec3(1.),vec3(1.14,1.,.78),gone*saturate(base.r*1.5));
}`;

// Arms, calves and neck are one person: times the bare skin of arms and legs (linear). `node work/aaa/art/gear/skin.mjs` prints the row that matches the face maps.
const SKIN={preston:[1.12,1,.84],yuki:[1.03,.83,.6]};
const {sqrt,max,min,tan,acos}=Math,hints={arm:new T.Vector3(.72,-.42,.97),leg:new T.Vector3(.14,.04,-1)},bends={arm:.29,leg:.28};
const mirror=new T.Matrix4().makeScale(-1,1,1);

/** Loads the clothes of both riders. */
export async function loadGear(kit) {
  const names=['preston','yuki'],[{meshes},knit,...maps]=await Promise.all([kit.assets.pack('models/gear.rrm'),
    kit.assets.texture('textures/gear/gear_weave_n.avif',{repeat:true}),...names.map(n=>kit.assets.maps('textures/gear/gear_'+n))]);
  const looks=Object.fromEntries(names.map((n,i)=>{
    const base={...maps[i],dynamic:true,vertexHead:RIG,deform:'rrGear(p,n,was);'};
    return [n,{
      cloth:kit.surface({...base,name:'gear',uniforms:{uKnit:{value:knit},uKnitScale:{value:62}},sheen:0x24282e,sheenRoughness:.5,after:BOUNCE,surface:LOOK,fragmentHead:'uniform sampler2D uKnit;uniform float uKnitScale;in float vFold;\n'}),
      skin:kit.surface({...base,name:'gear-skin',uniforms:{uSkinTone:{value:new T.Vector3(...SKIN[n])}},skin:{color:0xff6a42,strength:0},specular:.75,after:SKIN_LIGHT,fragmentHead:'uniform vec3 uSkinTone;in float vFold;\n',
        surface:'s.albedo*=uSkinTone;s.ao*=1.-.35*smoothstep(.2,.9,vFold);'})
    }];
  }));

  // One arm or leg: works out its rows of the table.
  function limb(name,kind,d,{body,rig}) {
    const {length:L,joint,bind}=meshes[name+'_'+kind].userData,o=4*LIMB*((kind==='leg'?2:0)+(d>0?1:0)),rest=new T.Matrix4().set(...bind[0],joint[0],...bind[1],joint[1],...bind[2],joint[2],0,0,0,1);
    const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3(),j=new T.Vector3(),up=new T.Vector3(),low=new T.Vector3(),x=new T.Vector3(),v=new T.Vector3(),back=new T.Matrix4(),hold=new T.Matrix4(),reach=L*bends[kind];
    const put=(i,{x,y,z},w)=>{rig[i]=x;rig[i+1]=y;rig[i+2]=z;rig[i+3]=w;};
    return (from,to)=>{
      // Solved for the right side; the shader mirrors the left.
      a.copy(from);b.copy(to);a.x*=d;b.x*=d;
      axis.subVectors(b,a);const span=axis.length();axis.divideScalar(span);
      pole.copy(hints[kind]).addScaledVector(axis,-hints[kind].dot(axis)).normalize();
      j.addVectors(a,b).multiplyScalar(.5).addScaledVector(pole,sqrt(max(.00016,L*L-span*span/4)));
      up.subVectors(j,a);const long=up.length();up.divideScalar(long);low.subVectors(b,j).normalize();x.crossVectors(axis,pole).normalize();
      const angle=max(.03,acos(min(1,up.dot(low)))),stretch=long/L;
      put(o,a,stretch);put(o+4,j,angle);put(o+8,up,reach*stretch/tan(angle/2));put(o+12,low,reach);put(o+16,x,d);
      body.updateMatrix();hold.copy(body.matrix);if(d<0)hold.premultiply(mirror).multiply(mirror);rows(rig,o+20,hold.multiply(rest));
      if(kind==='leg') {
        // hip and knee as the shirt sees them
        const t=4*(THIGH+(d>0?0:2));back.copy(body.matrix).invert();
        v.copy(a);v.x*=d;put(t,v.applyMatrix4(back),rig[t+3]);v.copy(j);v.x*=d;put(t+4,v.applyMatrix4(back),rig[t+7]);
      }
    };
  }

  const made={};
  function shapes(name) {
    if(made[name])return made[name];
    const parts=[],add=(k,part,d,skin)=>{const g=meshes[name+'_'+k];if(g)parts.push({g,skin,flip:d<0,add:{aBody:2*part}});};
    add('torso',0,1);for(const [k,kind] of ['arm','leg'].entries())for(const d of [-1,1])for(const skin of ['','_skin'])add(kind+skin,1+2*k+(d>0?1:0),d,!!skin);
    for(const [k,kind] of ['glove','shoe'].entries())for(const d of [-1,1])add(kind,5+2*k+(d>0?1:0),d);
    const make=fuse(parts),ball=new T.Sphere(new T.Vector3(0,1,.2),1.95),set={cloth:make(q=>q.skin?null:q.g.index.array),skin:make(q=>q.skin?q.g.index.array:null),shades:shades(kit,parts,make)};
    set.cloth.boundingSphere=set.skin.boundingSphere=ball;spend(parts);return made[name]=set;
  }

  return {
    /** name: 'preston' | 'yuki'. body carries the torso; everything is drawn in the space of local. */
    build(name,{body,local}) {
      const rig=new Float32Array(8*SIZE),live=new Float32Array(4*SIZE),get=k=>meshes[name+'_'+k].userData,[near,far]=get('torso').thigh,rider={body,rig:live},shape=shapes(name);
      // Hands, feet and body are groups that the pose moves; their matrices go into the table once a frame, just before it is drawn.
      const part=()=>{const g=new T.Group();local.add(g);return g;},limbs=[-1,1].map(d=>({d,glove:part(),shoe:part(),arm:limb(name,'arm',d,rider),leg:limb(name,'leg',d,rider),a:new T.Vector3(),b:new T.Vector3()}));
      const rigid=[limbs[0].glove,limbs[1].glove,limbs[0].shoe,limbs[1].shoe],M=new T.Matrix4();let fresh=true,turn=true;
      for(let i=0;i<4;i++)live[4*(THIGH+i)+3]=i%2?far:near;
      kit.onFrame(()=>{turn=true;});
      function table() {
        body.updateMatrix();rows(live,4*TORSO,body.matrix);
        for(let i=0;i<4;i++){const g=rigid[i];g.updateMatrix();rows(live,4*(RIGID+3*i),i%2?g.matrix:M.multiplyMatrices(g.matrix,mirror));}
        if(turn){turn=false;rig.copyWithin(4*SIZE,0,4*SIZE);}
        rig.set(live);if(fresh){fresh=false;rig.copyWithin(4*SIZE,0,4*SIZE);}
      }
      const u={uRig:{value:rig},uLong:{value:new T.Vector2(get('arm').length,get('leg').length)}};
      const put=k=>{const mesh=kit.mesh(shape[k],kit.surface.variant(looks[name][k],u,{shadowSide:T.DoubleSide}),{parent:local,cast:false});mesh.name=name+' '+k;return mesh;};
      const cloth=put('cloth');put('skin');cast(kit,cloth,shape.shades);
      cloth.updateMatrixWorld=function(force){T.Object3D.prototype.updateMatrixWorld.call(this,force);table();};
      body.userData.torso=name; // for the neck and the hair, which rest on it
      return {limbs};
    }
  };
}

/** Lab: ?rider=preston|yuki|both &pose=ride|idle &turn=degrees &spin=1 (turntable) &crank=radians &pedal=1 */
