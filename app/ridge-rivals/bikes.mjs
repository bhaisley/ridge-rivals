// The two mountain bikes: Preston's KESTREL Talon, a brushed aluminium
// full-suspension trail bike, and Yuki's PAWPRINT Zoomie, a slate blue hardtail.
// Modelled in work/aaa/art/bikes. Every part of both bikes shares one material:
// a palette slot per vertex picks its finish, two tiny maps give metal its brush
// lines and rubber its grain, and baked masks say where trail dirt collects.
import * as T from 'three';
import {fuse,shades,cast,spend,rows} from './gear.mjs';

const tau=2*Math.PI,TEETH=44,SAMPLES=8,TREAD=tau/28; // the tread pattern repeats 28 times round a tyre, near and far
// A whole bike is one draw. Every vertex knows its part: 32 times its place in this list is added to its palette slot.
// The links of the chain follow with numbers of their own.
const PARTS=['frame','front','wheel_front','wheel_rear','crank','pedal','pedal'],MANY=PARTS.length,HALF=12*MANY;

// Vertex colour: R occlusion, G trail dirt, B a slightly different finish per part, A worn edges.
// uInk: colour, lacquer roughness. uFinish: roughness, metalness, lacquer, relief (1 brushed, 2 rubber and castings, 3 paint).
// Spokes and hoses are thinner than a pixel or two almost everywhere. Each of their vertices knows the centre line
// (its direction sits in UV) and the true radius (the fraction of the palette slot). The tube turns into a ribbon that
// faces the camera and is never less than 1.3 pixels wide, so no row of pixels can miss it. The more it had to be
// widened, the more of what lies beside it, taken from the last picture, is mixed in.
const LOOK={
  vertexHead:/* glsl */`in float aPal;out float vPal;out vec3 vObj;out vec3 vWire;
uniform vec4 uPart[${6*MANY}]; // where the parts are: three rows each, now and then last frame
uniform vec4 uSpin; // spokes: extra turn now and last frame, how faint they are
uniform highp sampler2D uPath;uniform vec4 uRun; // the chain: samples round the path, links advanced now and last frame
vec3 rrPart(int o,vec4 v){return vec3(dot(uPart[o],v),dot(uPart[o+1],v),dot(uPart[o+2],v));}
vec3 rrPath(float s){
  float i=floor(s),n=uRun.x;
  return mix(texelFetch(uPath,ivec2(int(mod(i,n)),0),0).xyz,texelFetch(uPath,ivec2(int(mod(i+1.,n)),0),0).xyz,s-i);
}
vec3 rrAxis(vec2 e){
  e/=.98;vec3 d=vec3(e,1.-abs(e.x)-abs(e.y));
  if(d.z<0.)d.xy=(1.-abs(d.yx))*vec2(d.x>=0.?1.:-1.,d.y>=0.?1.:-1.);return normalize(d);
}`,
  deform:/* glsl */`
float part=floor((aPal+.02)/32.),pal=aPal-32.*part,slot=floor(pal+.02),thin=(pal-slot)*.02;
int now=part<${MANY-.5}?3*int(part):0;
if(was<.5)vWire=vec3(0.);
if(part>${MANY-.5}){
  // The shader hangs each link between two points of the path, so the chain runs without touching a buffer.
  float run=(part-${MANY}.+(was<.5?uRun.y:uRun.z))*${SAMPLES}.;
  vec3 a=rrPath(run),b=rrPath(run+${SAMPLES}.),d=normalize(b-a),u=normalize(cross(d,vec3(1.,0.,0.))),x=cross(u,d);
  p=(a+b)*.5+x*p.x+u*p.y+d*p.z;n=x*n.x+u*n.y+d*n.z;
}else if(thin>.0002){
  vec3 axis=rrAxis(uv),c=p-n*thin;float faint=0.;
  if(slot==RR_SPOKE||slot==RR_NIPPLE){
    float a=was<.5?uSpin.x:uSpin.y;mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
    c.yz=turn*c.yz;axis.yz=turn*axis.yz;n.yz=turn*n.yz;faint=uSpin.z;
  }
  p=c+n*thin;
  #ifndef RR_DEPTH
    vec3 at=(modelMatrix*vec4(rrPart(now,vec4(c,1.)),1.)).xyz,e=(uEye.xyz-at)*mat3(modelMatrix),v=normalize(uPart[now].xyz*e.x+uPart[now+1].xyz*e.y+uPart[now+2].xyz*e.z);
    // One pixel at this distance, in metres of the bike's own scale.
    float px=2.*(uVP[0].w*at.x+uVP[1].w*at.y+uVP[2].w*at.z+uVP[3].w)*uMisc[1].y*uPort.w/length(modelMatrix[1].xyz);
    vec3 side=cross(axis,v);side/=max(length(side),1e-4);
    vec3 face=cross(side,axis);float s=dot(n,side)<0.?-1.:1.,wide=max(thin,LEAST*px),real=smoothstep(1.3,2.,thin/px);
    if(was<.5)vWire=vec3(mix(s*wide,dot(n,side)*thin,real)/px,thin/px,1.-faint);
    p=mix(c+side*(s*wide)+face*thin,p,real);n=normalize(mix(face*.75+side*(s*.66),n,real));
  #endif
}
int place=was<.5?now:now+${3*MANY};p=rrPart(place,vec4(p,1.));n=rrPart(place,vec4(n,0.));`,
  vary:/* glsl */`vPal=aPal-32.*floor((aPal+.02)/32.);vObj=normal;`,
  fragmentHead:/* glsl */`
in float vPal;in vec3 vObj;in vec3 vWire;
uniform vec4 uInk[RR_SLOTS];uniform vec4 uFinish[RR_SLOTS];uniform vec4 uSoil;uniform vec4 uMud;
uniform sampler2D uMetal;uniform sampler2D uGrain;uniform sampler2D uGrime;
#ifndef RR_MIRROR
uniform sampler2D uPastC;
#endif`,
  surface:/* glsl */`
int slot=int(vPal+.02);vec4 ink=uInk[slot],finish=uFinish[slot];
float odd=vCol.b-.5,relief=finish.w;
s.albedo=ink.rgb;s.rough=finish.x*(1.+.18*odd);s.metal=finish.y;s.coat=finish.z;s.coatRough=ink.a;
// Brush lines run along each tube and round every turned part. On discs (V = -2) they are true circles.
vec2 uv=vUv;
if(vUv.y<-1.)uv=abs(vObj.x)>.7?vec2(length(vLocal.yz)+vUv.x,.05*vLocal.y/length(vLocal.yz)):vLocal.xy+vLocal.z;
vec3 lines=rrTex(uMetal,uv*vec2(19.,3.7)).xyz-.5,grain=rrTex(uGrain,uv*21.).xyz-.5;
float brushed=relief>.5&&relief<1.5?.45+.55*finish.z:0.,rubber=relief>1.5&&relief<2.5?1.:0.,paint=relief>2.5?1.:0.;
vec2 bump=lines.xy*brushed*.62+grain.xy*(rubber*1.15+paint*.16);
s.normal=normalize(rrFrame(G,vWorld,uv)*vec3(bump,1.));
s.rough+=lines.z*brushed*.34+grain.z*(rubber*.22+paint*.12);
s.albedo*=1.+lines.z*brushed*.22+grain.z*rubber*.35;
// Paint and rubber go pale where they rub.
s.albedo=mix(s.albedo,s.albedo*1.45+.006,vCol.a*(1.-s.metal)*.6);
// Trail dirt: a film of dust, dried splashes, packed mud in the nooks. Projected on the
// part along its flattest axis; the choice is dithered, which hides the seams.
vec3 o=vObj*vObj;o*=o;o/=o.x+o.y+o.z;float pick=rrNoiseAt(gl_FragCoord.xy+19.);
vec2 at=pick<o.x?vLocal.zy:pick<o.x+o.y?vLocal.xz:vLocal.xy;
vec3 px=fwidth(vLocal);float lod=log2(max(max(px.x,max(px.y,px.z))*2560.,1.));
vec3 dirt=textureLod(uGrime,at*2.5,lod).rgb;
float load=vCol.g*uSoil.w,nook=1.-vCol.r;
float film=smoothstep(.62-load*.78,1.22-load*.72,dirt.g*.72+dirt.b*.28+nook*.10),splash=dirt.r*smoothstep(.10,.50,load);
float cover=saturate(max(film*.88,splash*.92))*(1.-.35*vCol.a);
vec3 earth=mix(uSoil.rgb,uMud.rgb,saturate(splash*.8+nook*.75))*(.78+.44*dirt.b);
s.albedo=mix(s.albedo,earth,cover);s.rough=mix(s.rough,.94,cover);s.metal*=1.-cover;s.coat*=1.-cover;
// Knobs are polished by the trail, dust and all: against a low sun they shine.
if(slot==RR_TREAD){s.rough=min(s.rough,.60);s.f0=.055;}
// vWire: distance from the centre line and true radius, in pixels, and how much of the line to show.
vec2 across=vec2(dFdx(vWire.x),dFdy(vWire.x));
if(vWire.y>0.){
  float here=min(1.35*vWire.y/LEAST,1.)*vWire.z; // a little more than its true share, or it would look too faint
  if(here<1.){
    // Close up, what lies behind is out of focus, so look further to both sides; in the race stay right beside the line.
    across/=max(length(across),1e-4);vec2 mid=gl_FragCoord.xy-across*vWire.x;vec3 back=vec3(0.);float gap=3.2*smoothstep(.45,.7,vWire.y/LEAST);
    for(int i=0;i<6;i++)back+=textureLod(uPastC,(mid+across*(float(i/2)*gap+1.9)*(i%2==0?1.:-1.))*uPort.zw,0.).rgb/6.;
    s.glow=min(back,vec3(24.))*(1.-here);s.albedo*=here;s.f0*=here;s.coat*=here;
  }
  s.metal=0.;
}`
};

const linear=(hex,a)=>{const c=new T.Color(hex);return new T.Vector4(c.r,c.g,c.b,a);};

// The game poses the fork and the frame as two bodies that turn about one point. In truth they are joined by
// the leaning steering axis. Ordinary steering is close enough as it is, and the hands count on it, but in a
// barspin, whip or tailwhip the stem would leave the head tube. So once `mover` has turned far, `part` inside
// it takes the nearest pose that has only turned about the steering axis, as seen from `still`.
const REST=new T.Vector3(0,-.83,.42),AXIS=new T.Vector3(0,1,.35).normalize(),CROSS=new T.Vector3(0,-.0893,0); // CROSS: a point on the axis
function joint(mover,part,still) {
  const turn=new T.Quaternion(),back=new T.Quaternion(),at=new T.Vector3();
  part.updateMatrix=()=>{
    const y=mover.rotation.y,w=T.MathUtils.smoothstep(Math.abs(y-tau*Math.round(y/tau)),.2,.6);
    part.position.copy(REST);part.quaternion.identity();
    if(w){
      back.copy(mover.quaternion).invert().multiply(still.quaternion);turn.copy(back).invert();
      turn.setFromAxisAngle(AXIS,2*Math.atan2(turn.y*AXIS.y+turn.z*AXIS.z,turn.w));
      at.subVectors(REST,CROSS).applyQuaternion(turn).add(CROSS).applyQuaternion(back);
      part.position.lerp(at,w);part.quaternion.slerp(back.multiply(turn),w);
    }
    T.Object3D.prototype.updateMatrix.call(part);
  };
}
const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;};

export async function loadBikes(kit) {
  const [{meshes,meta},metal,grain,grime]=await Promise.all([
    kit.assets.pack('models/bikes.rrm'),
    ...['metal','grain','grime'].map(n=>kit.assets.texture(`textures/bikes/${n}.avif`,{repeat:true}))
  ]);
  const models={},slot=n=>meta.palette.indexOf(n),ball=new T.Sphere(new T.Vector3(),2.3);let base;
  const defines={LEAST:'.64',RR_SLOTS:String(meta.palette.length),RR_SPOKE:slot('spoke').toFixed(1),RR_NIPPLE:slot('nipple').toFixed(1),RR_TREAD:String(slot('tread'))};
  for(const [name,info] of Object.entries(meta.bikes)){
    const uniforms={
      uInk:{value:info.look.map(([color,,,coat])=>linear(color,coat>.8?.07:.13))},
      uFinish:{value:info.look.map(([,rough,metalness,coat,relief])=>new T.Vector4(rough,metalness,coat,relief))},
      uSpin:{value:new T.Vector4()},uSoil:{value:linear(0x8f6f4e,1)},uMud:{value:linear(0x5d4029,1)},
      uMetal:{value:metal},uGrain:{value:grain},uGrime:{value:grime}
    };
    const {count,sub,path}=info.chain,data=new Float32Array(path.length*4);
    path.forEach((p,i)=>data.set(p,i*4));
    const track=new T.DataTexture(data,path.length,1,T.RGBAFormat,T.FloatType);track.needsUpdate=true;
    Object.assign(uniforms,{uPath:{value:track},uRun:{value:new T.Vector4(count*sub,0,0,0)},uPart:{value:new Float32Array(2*HALF)}});
    const paint=base?kit.surface.variant(base,uniforms):(base=kit.surface({name:'bike',masks:true,clearcoat:1,dynamic:true,...LOOK,uniforms,defines}));
    const level=end=>[...PARTS,...Array.from({length:count},(_,i)=>i%2?'link_in':'link')].map((p,i)=>({g:meshes[`${name}_${p}${end}`],add:{aPal:32*i}}));
    // The light one is good enough for every shadow.
    const parts=level(''),light=level('_1'),near=fuse(parts)(),dark=shades(kit,light,fuse(light),{to:2}),far=dark[0][1];near.boundingSphere=far.boundingSphere=ball;
    models[name]={paint,near,far,shades:dark};spend(parts);spend(light);
  }

  /** The same handles the old bicycle() returned, plus dispose(). name: 'preston' or 'yuki'. */
  function build(name,root) {
    const model=models[name.toLowerCase()];
    const bike=group(root,0,.83,-.42),frame=group(bike,0,-.83,.42);
    const fork=group(root,0,.83,-.42),bars=group(fork,0,-.83,.42);
    const wheels=[group(bars,0,.375,-.59),group(frame,0,.375,.59)];joint(fork,bars,bike);joint(bike,frame,fork);
    const shown=wheels.map(w=>group(w)),ghosts=wheels.map(w=>group(w.parent,...w.position));
    const cranks=group(frame,0,.36,.115),platforms=[],pedals=[],holders=[frame,bars,...shown,cranks];
    for(const s of [-1,1]){
      const platform=group(cranks,s*.17,0,s*.14),body=group(platform);
      if(s<0)body.rotation.y=Math.PI;
      holders.push(body);platforms.push(platform);pedals.push(group(platform,0,.013,0));
    }
    // Places of the parts and of the chain on its path.
    const table=new Float32Array(2*HALF),run=model.paint.uniforms.uRun.value.clone(),spin=new T.Vector4(),paint=kit.surface.variant(model.paint,{uPart:{value:table},uRun:{value:run},uSpin:{value:spin}});
    // Detail near the camera, a light version further away. The parts are placed from the middle of the bike.
    const lod=new T.LOD();lod.position.set(0,.42,0);root.add(lod);
    lod.addLevel(kit.mesh(model.near,paint,{parent:lod,cast:false}),0);lod.addLevel(kit.mesh(model.far,paint,{parent:lod,cast:false}),13,.06);
    const lift=cast(kit,lod.children[0],model.shades);
    // A turning wheel jumps by several knobs between two frames, and the eye joins up the nearest ones: they flicker,
    // stand still or run backwards. So the wheel shown turns by whole repeats of its tread plus one small step, which
    // stays close to its true speed while the knobs always creep forwards. Motion is worked out from the ghosts
    // (see place()). Slowly, those turn like the wheel, and the picture settles on every
    // letter. Fast, they take only the small step: knobs stay sharp, for one looks like the next, while letters and mud
    // melt into rings. Spokes creep at a rate of their own: slowly, for each one
    // that comes out from behind a stay takes some ten frames to settle. In a fast wheel they grow a little fainter.
    const mod=v=>v%tau;let angle=0,from=0,age=0;
    const now={off:0,ghost:0,spoke:0},last={...now};
    function roll(fresh) {
      if(fresh){from=angle;Object.assign(last,now);age++;}
      angle=wheels[0].rotation.x;
      const dt=kit.dt||1/60,far=angle-from,turn=age<4||Math.abs(far)>2.5?0:far,size=Math.abs(turn),way=Math.sign(turn),rate=size/dt;
      const step=Math.min(size,.19*TREAD),show=step+(size>step?TREAD*Math.floor(size/TREAD):0),seen=rate>20.5?step:show;
      const fast=T.MathUtils.smoothstep(rate,20.5,27),ease=T.MathUtils.lerp(.076,.016,T.MathUtils.smoothstep(size,.08,.24)),creep=Math.min(size,T.MathUtils.lerp(ease,.7*dt,fast));
      now.off=mod(last.off+way*show-turn);now.ghost=mod(last.ghost+way*seen);now.spoke=mod(last.spoke+way*(creep-show));
      spin.set(now.spoke,now.spoke+way*(seen-creep),.2*fast,0);
      for(let i=0;i<2;i++){
        shown[i].rotation.x=now.off;ghosts[i].rotation.x=now.ghost;
      }
    }
    // Once a frame, when everything stands where it will be drawn: the parts as seen from the middle of the bike.
    const back=new T.Matrix4(),m=new T.Matrix4(),seat=ghosts.map(()=>[new T.Matrix4(),new T.Matrix4()]);let step_=true,first=true;const spun=new T.Matrix4();
    function place() {
      if(step_){step_=false;table.copyWithin(HALF,0,HALF);for(const q of seat)q[1].copy(q[0]);}
      back.copy(lod.matrixWorld).invert();
      for(let i=0;i<MANY;i++){
        rows(table,12*i,m.multiplyMatrices(back,holders[i].matrixWorld));const q=seat[i-2];if(!q)continue;
        // A straight smear would tear a spinning wheel apart: last frame it stood where its ghost stood.
        q[0].multiplyMatrices(back,ghosts[i-2].matrixWorld);if(age>2)rows(table,HALF+12*i,spun.copy(q[0]).invert().premultiply(q[1]).multiply(m));
      }
      if(first){first=false;table.copyWithin(HALF,0,HALF);}
    }
    lod.updateMatrixWorld=function(force){T.Object3D.prototype.updateMatrixWorld.call(this,force);place();};
    let pulled=0,before=0,stamp=-1,idle=0,reach=0,ticks=0,rolled=-1;
    function setCrank(phase) {
      cranks.rotation.x=-phase;platforms[0].rotation.x=platforms[1].rotation.x=phase;
      // Motion vectors need last frame's chain too, whether the hook below runs before or after the pose.
      const next=phase/tau*TEETH;
      roll(ticks!==rolled);rolled=ticks;
      if(kit.time!==stamp||next===pulled){stamp=kit.time;before=pulled;}
      if(Math.abs(next-before)>9)before=next;
      idle=0;pulled=next;run.y=pulled-2*Math.floor(pulled/2);run.z=run.y-(pulled-before);
      const r=kit.quality==='balanced'?3.7:13; // the garage shows the fine bike, the race never comes closer than 4.5 m
      if(r!==reach){reach=r;lod.levels[1].distance=r;}
    }
    const stop=kit.onFrame(()=>{ticks++;step_=true;if(idle++){run.z=run.y;spin.y=spin.x;}});
    setCrank(0);
    return {bike,fork,wheels,cranks,setCrank,pedals,
      dispose(){
        stop();lift();for(const mesh of [...lod.children])kit.remove(mesh);
        for(const g of [bike,fork,lod])g.removeFromParent();paint.dispose();
      }};
  }
  return {build,models,meta};
}

/** Lab page. bike=preston|yuki|both|none, crank, steer, spin (metres a second), race=1 to stand on the trail, light1=1 for LOD 1. */
