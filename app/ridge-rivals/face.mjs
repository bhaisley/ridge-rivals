// Two sculpted faces. Skin, eyelids, eyes, lashes, brows and teeth come from
// models/faces.rrm; everything that moves (gaze, blinks, brows) happens in the
// vertex shader from a handful of numbers per frame, always a function of time.
//   const faces=await loadFaces(kit),f=faces.build('preston',headBone,{body});
//   f.update({time,look:[x,y],blink,effort}) every frame. body: the object that carries the torso; the root of
//   the neck stays in its collar. Hair and helmet hang on f.root, which is head space.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};

// How far the lids rest closed, upper and lower: smiling eyes stand a little narrower than they were sculpted.
const WINDOW=new T.Vector4(.52,.34,.115,.80);
const REST={preston:[-.12,.12,.16],yuki:[-.04,.12,.28]};

// Lids are shells around the eyeball: each vertex knows the angle it turns
// through for a full blink. Brows carry the skin under them along.
const LIDS=/* glsl */`
uniform vec4 uLid[2];    // now, last frame: upper right, upper left, lower right, lower left (0 open, 1 shut)
uniform vec4 uBrow;      // lift in metres: right, left, and the same last frame
uniform vec4 uLidEye;    // eye centre, height of the brow
uniform vec4 uGaze[2];   // yaw, pitch, convergence (below zero: the eyes rest turned outwards, as real ones do)
uniform vec4 uBall;      // radius of the eyeball and the iris, half width and middle of the opening on the ball
in vec2 aLid;in vec3 aLidN;
out float vShut;         // how far this bit of lid has unrolled
void rrFace(inout vec3 p,inout vec3 n,float was){
  if(was<.5)vShut=0.;
  float left=step(p.x,0.),x=abs(p.x);
  vec2 q=vec2((x-uLidEye.x)/.036,(p.y-uLidEye.w)/.0125);
  p.y+=(was<.5?mix(uBrow.x,uBrow.y,left):mix(uBrow.z,uBrow.w,left))*exp(-dot(q,q))*step(p.z,-.03);
  if(aLid.x!=0.){
    vec4 u=was<.5?uLid[0]:uLid[1];
    vec2 a=left>.5?u.yw:u.xz;
    float w=aLid.x<0.?a.x:a.y,k=1.+aLid.y*w,y=p.y-uLidEye.y,z=uLidEye.z-p.z,f=atan(y,z)+aLid.x*w,r=length(vec2(y,z))*k;
    p=vec3((left>.5?-1.:1.)*((x-uLidEye.x)*k+uLidEye.x),uLidEye.y+r*sin(f),uLidEye.z-r*cos(f));
    n=normalize(mix(n,aLidN,clamp(w,0.,1.)));
    if(was<.5)vShut=clamp(w,0.,1.)*smoothstep(.02,.14,abs(aLid.x));
    // The dome of the eye lifts the lid that slides over it.
    vec4 g=was<.5?uGaze[0]:uGaze[1];float yaw=g.x-(left>.5?-1.:1.)*g.z;
    vec3 d=p-vec3(left>.5?-uLidEye.x:uLidEye.x,uLidEye.yz);r=length(d);d/=r;
    float o=acos(clamp(dot(d,vec3(sin(yaw)*cos(g.y),sin(g.y),-cos(yaw)*cos(g.y))),-1.,1.))/(1.16*asin(uBall.y/uBall.x));
    if(o<1.)p+=d*.0019*(1.-o*o)*(1.-o*o)*(1.-smoothstep(uBall.x+.0032,uBall.x+.0096,r));
  }
}`;

// The neck is rooted in the collar: down there it follows the torso, at the skull it
// follows the head. aNeck: how firmly the torso holds a point, and the slope of that.
const NECK=/* glsl */`
uniform mat4 uBody[2];   // the torso in the world, now and last frame
uniform mat4 uCollar;    // sculpted pose: head space to torso space
in vec4 aNeck;
void rrNeck(inout vec3 p,inout vec3 n,float was){
  if(aNeck.w<=0.)return;
  mat4 M=modelMatrix,B=uBody[0];
  if(was>.5){M=modelViewMatrix;B=uBody[1];}   // the kit keeps last frame's world matrix here
  B=B*uCollar;
  mat3 A=transpose(mat3(M))/dot(M[0].xyz,M[0].xyz),J=mat3(1.-aNeck.w)+A*mat3(B)*aNeck.w;
  vec3 d=A*((B*vec4(p,1.)).xyz-M[3].xyz)-p,c=d*J;
  n=normalize(J*(n-aNeck.xyz*(dot(c,n)/max(1.+dot(aNeck.xyz,c),.25))));p+=d*aNeck.w;
}`;

const EYE_VERTEX=/* glsl */`
uniform vec4 uGaze[2];   // yaw, pitch, convergence
uniform vec4 uLidEye;
uniform vec4 uBall;
uniform vec4 uMid;       // height of the line between the corners, its slope
uniform float uRest;     // how far the eyes are raised when they look straight ahead
in float aSide;
out vec3 vDir;out vec3 vAxis;out vec3 vAim;out vec3 vSee;out float vSide;
mat3 rrGaze(vec4 g){
  float a=-(g.x-aSide*g.z),c=cos(a),s=sin(a),d=cos(g.y),e=sin(g.y);
  return mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,d,e,0.,-e,d);
}
// Where the lids hide it anyway the ball draws back, so that it never shows through the temple.
vec3 rrSink(vec3 d){
  float s=(d.x*aSide-uBall.w)/uBall.z;vec2 q=vec2(s*(s>0.?1.:.92),(atan(d.y,-d.z)-uMid.x-uMid.y*s)*1.45);
  return d*(1.-.24*smoothstep(1.17,1.55,d.z<0.?length(q):2.));
}`;
const EYE_FRAGMENT=/* glsl */`
uniform vec4 uLid[2];
uniform vec4 uBall;      // radius, iris radius, half width of the opening, its middle
uniform vec4 uMid;       // the line between the corners
uniform vec4 uOpen;      // upper lid above it, lower lid below it: a+b*e+c*e*e, times (1-e*e)^d
uniform vec4 uBend;
uniform vec4 uWindow;    // the window of light in a portrait: up, sideways, size, strength
in vec3 vDir;in vec3 vAxis;in vec3 vAim;in vec3 vSee;in float vSide;
float rrLidCurve(float e,vec4 k){return pow(max(1.-e*e,0.),k.w)*(k.x+e*(k.y+e*k.z));}`;
const EYE_SURFACE=/* glsl */`
  float inIris=0.,closed=0.,moist=1.;{
  vec3 d=normalize(vDir);float R=uBall.x,ri=uBall.y;
  // The iris is a shallow dish behind a clear dome: look it up where the bent ray lands.
  float r=length(vLocal.xy)/ri,deep=.0024*max(1.-r*r,0.);
  vec3 see=normalize(vSee);
  vec2 q=vLocal.xy-see.xy/max(-see.z,.35)*deep*.74;
  float m=min(length(q)/R,1.),an=vLocal.z<0.?asin(m):RRPI-asin(m),a1=1.15*asin(ri/R),front=step(vLocal.z,0.);
  s.albedo=rrTex(uMap,q/max(length(q),1e-6)*(an<a1?.36*an/a1:.36+.14*(an-a1)/(1.8326-a1))+.5).rgb;
  float iris=front*(1.-smoothstep(.90,1.05,r));
  // The clear dome gathers the light on the far side of the iris.
  vec3 over=normalize(cross(vec3(0.,1.,0.),vAxis));float across=sign(dot(uSun.xyz,over))*dot(G,over)*R/ri;
  float lens=smoothstep(.35,-.80,vLocal.y/ri+across*.55)*smoothstep(1.02,.72,r);
  s.albedo*=mix(vec3(.80,.80,.83),vec3(.78)+vec3(1.35,1.02,.70)*lens,iris);
  vec3 side=G-vAxis*dot(G,vAxis);
  s.normal=normalize(mix(G,vAxis*.7+V*.45-side*1.1,iris));
  // Shade from the lids, worked out from the same curves that shaped them.
  float e=clamp((R*d.x*vSide-uBall.w)/uBall.z,-1.,1.),mid=uMid.x+uMid.y*e,U=mid+rrLidCurve(e,uOpen),L_=mid-rrLidCurve(e,uBend);
  vec2 w=vSide<0.?uLid[0].yw:uLid[0].xz;
  float C=L_+.15*(U-L_);U-=(U-C)*w.x;L_+=(C-L_)*w.y;
  float el=atan(d.y,-d.z),du=max((U-el)*R,0.),dl=max((el-L_)*R,0.);
  float lid=exp(-du/.0038),low=exp(-dl/.0015),corner=smoothstep(.45,1.,abs(e));
  s.ao*=(1.-.78*lid)*(1.-.40*low)*(1.-.52*corner);
  s.shade*=(1.-.74*exp(-du/.0030))*(1.-.42*corner);
  s.albedo*=mix(vec3(1.),vec3(.93,.70,.62),.75*lid*(1.-iris)+.45*low*(1.-iris)+.35*corner);
  float shut=exp(-max(U-L_,0.)*R/.0013);s.albedo=mix(s.albedo,vec3(.42,.19,.145),shut);s.ao=mix(s.ao,.6,shut);
  // Tear film: a thin bright rim where the ball meets the lower lid.
  float tear=exp(-dl/.00040);moist=1.-.85*max(low,lid);
  G=normalize(G+vec3(0.,1.,0.)*tear*.25);
  // Brown eyes would go black in the shade; let some light glow through the iris.
  s.glow+=iris*s.albedo*s.ao*(uSunC.rgb*(.012+.030*lens)+rrIrradiance(normalize(V+vec3(0.,.7,0.)))*.07);
  s.f0=mix(.03,.003,iris);s.rough=mix(.42,.38,iris);s.coat=mix(.8,.45,iris);s.coatRough=mix(.085,.05,iris);
  inIris=iris;closed=shut;}
`;

// The kit's skin, with a softer turn into shade: light seeps a little past the
// terminator (red furthest) and the coarse shadow a head throws on itself fades out there.
// The hands and neck can share it: kit.surface({...,skin:{},after:SKIN_LIGHT}).
export const SKIN_LIGHT=/* glsl */`{
  float away=rrShadow(vWorld+L*.032+G*.004,G,gl_FragCoord.yx),lit=mix(away,seen,smoothstep(.03,.24,nl));
  vec3 reach=vec3(.21,.115,.078)*(seep?.55:1.),turn=.5*(nl+sqrt(nl*nl+reach*reach))*smoothstep(-.12,.05,nl);
  direct+=uSunC.rgb*s.shade*base/RRPI*(pow(vec3(lit),vec3(.78,.96,1.))*turn-bleed*soft);
  // Thin parts glow when the sun reaches their far side.
  direct+=uSunC.rgb*s.back*uBack.w*(away-bleed)*pow(saturate(dot(V,-normalize(L+N*.35))),3.)*smoothstep(.3,.8,s.ao);
}`;

// Catch lights: a broad soft reflection of the sun, and of the sky over the viewer's shoulder when the sun is behind.
const EYE_LIGHT=/* glsl */`{
  vec3 e=reflect(-V,normalize(G+vAim));float keep=(1.-closed)*(.25+.75*inIris)*moist;
  // One clean window of light: the silk in a portrait, the sun in the race.
  // In a portrait it sits where a photographer would put it: above the pupil, on the side of the light, clear of the lid;
  // a second, dim one lies opposite, where the reflector stands.
  vec3 Q=normalize(cross(vec3(0.,1.,0.),V))*sign(dot(L,normalize(cross(vec3(0.,1.,0.),V)))),K=normalize(mix(L+vec3(0.,.22,0.),V+vec3(0.,uWindow.x,0.)+Q*uWindow.y,rrStudio)),X=normalize(cross(K,vec3(0.,1.,0.)));vec2 q=vec2(dot(e,X),dot(e,cross(X,K)))/mix(.12,uWindow.z,rrStudio);
  q*=q;float sun=(1.-smoothstep(mix(.62,.45,rrStudio),1.,dot(q,q)))*step(0.,dot(e,K));
  vec3 K2=normalize(V-vec3(0.,.42,0.)-Q*.36),X2=normalize(cross(K2,vec3(0.,1.,0.)));vec2 q2=vec2(dot(e,X2)/.17,dot(e,cross(X2,K2))/.085);
  sun+=rrStudio*.10*(1.-smoothstep(.2,1.,dot(q2,q2)))*step(0.,dot(e,K2));
  direct+=uSunC.rgb*sun*mix(mix(.05,.62,seen),uWindow.w,rrStudio)*keep;
  float shade=1.-saturate(dot(L,V)*3.+.4)*seen;
  indirect+=rrIrradiance(vec3(0.,1.,0.))*smoothstep(.966,.988,dot(e,normalize(V+vec3(0.,.85,0.)+.55*cross(V,vec3(0.,1.,0.)))))*shade*.16*keep;
}`;

function weldSeam(lids,head) {
  // The two meshes share a border; give it bit-identical positions and normals.
  const p=lids.attributes.position,n=lids.attributes.normal,a=lids.attributes.aLid,P=head.attributes.position,N=head.attributes.normal,cell=.0004,map=new Map();
  const key=(x,y,z)=>x*73856093^y*19349663^z*83492791;
  for(let i=0;i<P.count;i++){const k=key(Math.round(P.getX(i)/cell),Math.round(P.getY(i)/cell),Math.round(P.getZ(i)/cell));if(!map.has(k))map.set(k,[]);map.get(k).push(i);}
  for(let i=0;i<p.count;i++){
    if(Math.abs(a.getX(i))>1e-3)continue;
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let best=-1,far=4e-8;
    for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(let w=-1;w<2;w++)for(const j of map.get(key(Math.round(x/cell)+u,Math.round(y/cell)+v,Math.round(z/cell)+w))||[]){
      const d=(P.getX(j)-x)**2+(P.getY(j)-y)**2+(P.getZ(j)-z)**2;if(d<far){far=d;best=j;}
    }
    if(best>=0){p.setXYZ(i,P.getX(best),P.getY(best),P.getZ(best));n.setXYZ(i,N.getX(best),N.getY(best),N.getZ(best));}
  }
}
// Plain float copies, so meshes packed with different precisions can be merged.
function floats(g,names) {
  const o=new T.BufferGeometry(),count=g.attributes.position.count;
  for(const [name,size,fill] of names){
    const s=g.attributes[name],a=new Float32Array(count*size);
    for(let i=0;i<count;i++)for(let k=0;k<size;k++)a[i*size+k]=s?s.getComponent(i,k):fill==='normal'?g.attributes.normal.getComponent(i,k):fill??0;
    o.setAttribute(name,new T.BufferAttribute(a,size));
  }
  o.setIndex(Array.from(g.index.array));return o;
}
function eyes(g,at) {
  const both=[1,-1].map(d=>{const o=floats(g,[['position',3],['normal',3],['uv',2],['aSide',1,d]]);return o;});
  const o=mergeGeometries(both);o.boundingSphere=new T.Sphere(new T.Vector3(0,at[1],at[2]),.13);return o;
}

export async function loadFaces(kit) {
  const names=['preston','yuki'];
  const [pack,...tex]=await Promise.all([kit.assets.pack('models/faces.rrm'),
    ...names.map(n=>kit.assets.maps('textures/faces/faces_'+n)),...names.map(n=>kit.assets.texture('textures/faces/faces_'+n+'_eye_c.avif',{srgb:true}))]);
  const {meshes,meta}=pack,kinds={};
  names.forEach((name,i)=>{
    const m=k=>meshes[name+'_'+k],info=meta[name],[ew,xc,c0,c1]=info.open;
    const skin=[['position',3],['normal',3],['uv',2],['aLid',2],['aLidN',3,'normal'],['aNeck',4]],hair=[...skin.slice(0,5),['color',4,1]];
    const head=floats(m('head'),skin),lids=floats(m('lids'),skin);weldSeam(lids,head);
    kinds[name]={info,maps:tex[i],iris:tex[i+2],ball:new T.Vector4(info.radius,info.iris,ew,xc),mid:new T.Vector4(c0,c1),open:new T.Vector4(...info.upper),bend:new T.Vector4(...info.lower),
      head:mergeGeometries([head,lids]),hair:mergeGeometries([floats(m('lashes'),hair),floats(m('brows'),hair)]),eye:eyes(m('eye'),info.eye),mouth:m('mouth')};
  });
  const face={vertexHead:LIDS,deform:'rrFace(p,n,was);',dynamic:true};
  const look={};
  for(const name of names){
    const k=kinds[name];
    look[name]={
      skin:kit.surface({name:'face-skin',...k.maps,skin:{color:0xff6a42,strength:.38},specular:.95,aoStrength:.88,after:SKIN_LIGHT,...face,vertexHead:LIDS+NECK,deform:'rrFace(p,n,was);rrNeck(p,n,was);',
        // The fold above the eye is painted and baked open; it smooths out as the lid comes down.
        fragmentHead:'in float vShut;\n',surface:'s.normal=normalize(mix(s.normal,G,.9*vShut));s.ao=mix(s.ao,max(s.ao,.92),vShut);'}),
      hair:kit.surface({name:'face-hair',vertexColors:true,roughness:.7,specular:.16,side:T.DoubleSide,...face}),
      eye:kit.surface({name:'face-eye',map:k.iris,clearcoat:1,clearcoatRoughness:.05,roughness:.4,dynamic:true,vertexHead:EYE_VERTEX,
        deform:'mat3 g=rrGaze(was<.5?uGaze[0]:uGaze[1]);p=rrSink(g*p)+vec3(uLidEye.x*aSide,uLidEye.yz);n=g*n;',
        vary:'mat3 g_=rrGaze(uGaze[0]);vSide=aSide;vDir=p-vec3(uLidEye.x*aSide,uLidEye.yz);vAxis=normalize(mat3(modelMatrix)*(g_*vec3(0.,0.,-1.)));vAim=normalize(mat3(modelMatrix)*(rrGaze(vec4(uGaze[0].x,uGaze[0].y-uRest,0.,0.))*vec3(0.,0.,-1.)))-vAxis;vSee=transpose(g_)*(transpose(mat3(modelMatrix))*(uEye.xyz-vWorld));',
        fragmentHead:EYE_FRAGMENT,surface:EYE_SURFACE,
        after:EYE_LIGHT}),
      mouth:kit.surface({name:'face-mouth',vertexColors:true,roughness:.24,dynamic:true,side:T.DoubleSide,surface:'s.ao*=vCol.a;s.shade*=smoothstep(.12,.9,vCol.a);s.glow+=s.albedo*uSunC.rgb*.035*vCol.a*smoothstep(.6,.3,vCol.b);'})
    };
  }

  // Without a body, the torso is looked for next to the head: gear.mjs marks the object that carries it with userData.torso.
  function build(name,parent,{body}={}) {
    const k=kinds[name],mat=look[name],[ex,ey,ez]=k.info.eye,[out,rise]=k.info.rest,[easy,snug,deep]=REST[name],seed=name==='yuki'?17.3:3.7;let fresh=true;
    const lid=[new T.Vector4(),new T.Vector4()],gaze=[new T.Vector4(),new T.Vector4()],brow=new T.Vector4();
    const u={uLid:{value:lid},uBrow:{value:brow},uLidEye:{value:new T.Vector4(ex,ey,ez,k.info.brow)},uGaze:{value:gaze},uBall:{value:k.ball}};
    const root=new T.Group();root.name=name+'-face';root.scale.setScalar(k.info.scale);parent?.add(root);
    const [lean,up,fore]=k.info.neck,s=k.info.scale,collar=new T.Matrix4().makeRotationX(-lean).multiply(new T.Matrix4().makeTranslation(0,up,fore)).multiply(new T.Matrix4().makeScale(s,s,s));
    // Stands in for the torso until there is one: the neck then keeps its sculpted pose.
    let torso=new T.Object3D(),wait=body?0:4;torso.matrixAutoUpdate=false;torso.matrix.copy(collar).invert();root.add(torso);
    const hold={value:[torso.matrixWorld,new T.Matrix4()]};
    const follow=o=>{torso.removeFromParent();torso=o;hold.value[0]=o.matrixWorld;fresh=true;};
    kit.mesh(k.head,kit.surface.variant(mat.skin,{...u,uBody:hold,uCollar:{value:collar}}),{parent:root});
    kit.mesh(k.hair,kit.surface.variant(mat.hair,u),{parent:root,cast:false});
    const ball=kit.mesh(k.eye,kit.surface.variant(mat.eye,{uLid:u.uLid,uLidEye:u.uLidEye,uGaze:u.uGaze,uBall:u.uBall,uMid:{value:k.mid},uRest:{value:rise},uOpen:{value:k.open},uBend:{value:k.bend},uWindow:{value:WINDOW}}),{parent:root,cast:false});
    kit.mesh(k.mouth,mat.mouth,{parent:root,cast:false});
    const rnd=(i,c)=>{const x=Math.sin(i*127.1+c*311.7+seed*91.3)*43758.5453;return x-Math.floor(x);};
    // Blinks come 2.5 to 6 s apart: 70 ms down, a moment shut, 200 ms up.
    function blinkAt(time) {
      let b=0;const c=Math.floor(time/4.25);
      for(let i=c-1;i<=c+1;i++){
        const t=time-(4.25*(i+.5)+(rnd(i,1)-.5)*1.75);
        if(t>0&&t<.31)b=Math.max(b,t<.07?ease(t/.07):t<.11?1:Math.pow(1-(t-.11)/.2,1.7));
      }
      return b;
    }
    // The gallery turns the head once more after the pose is set. The eyes keep looking at the camera all the same:
    // take that extra turn from the picture before this one and undo it.
    const posed=new T.Matrix4(),extra=new T.Matrix4(),aimed=new T.Vector3(),view=[0,0];
    function steady(to) {
      view[0]=to?.[0]||0;view[1]=to?.[1]||0;
      if(!to||fresh)return view;
      extra.copy(ball.matrixWorld).invert().multiply(posed);
      aimed.set(Math.sin(view[0])*Math.cos(view[1]),Math.sin(view[1]),-Math.cos(view[0])*Math.cos(view[1])).transformDirection(extra);
      if(Number.isFinite(aimed.x)){view[0]=Math.atan2(aimed.x,-aimed.z);view[1]=Math.asin(clamp(aimed.y,-1,1));}
      return view;
    }
    // Eyes jump between points of interest and rest there, with a little drift. Watched, they mostly look straight back.
    const aim=[0,0,0];
    function glance(time,watched) {
      const span=1.3,at=i=>span*(i+.5)+(rnd(i,2)-.5)*.9,to=(i,o)=>{const home=rnd(i,3)<(watched?.8:.42)?(watched?.06:.25):watched?.7:1;o[0]=(rnd(i,4)-.5)*.17*home;o[1]=(rnd(i,5)-.55)*.085*home;o[2]=rnd(i,6)<.16?1:0;};
      let i=Math.floor(time/span);if(time<at(i))i--;if(time>=at(i+1))i++;
      to(i-1,A);to(i,B);const f=ease((time-at(i))/.055),g=ease((time-at(i))/.22);
      aim[0]=A[0]+(B[0]-A[0])*f+.004*Math.sin(time*1.7+seed);aim[1]=A[1]+(B[1]-A[1])*f+.003*Math.sin(time*2.3+seed);aim[2]=A[2]+(B[2]-A[2])*g;
    }
    const A=[0,0,0],B=[0,0,0];
    function update({time=0,look:toward,blink=0,effort=0}={}) {
      if(wait>0){wait--;const o=parent?.parent?.children.find(o=>o.userData.torso===name);if(o){wait=0;follow(o);}}
      if(fresh)torso.updateWorldMatrix(true,false);
      hold.value[1].copy(hold.value[0]);
      lid[1].copy(lid[0]);gaze[1].copy(gaze[0]);brow.z=brow.x;brow.w=brow.y;
      glance(time,!!toward);const to=steady(toward),calm=1-.6*effort,yaw=clamp(to[0]+aim[0]*calm,-.42,.42),pitch=clamp(to[1]+aim[1]*calm,-deep,.3);
      const shut=clamp(Math.max(blink,blinkAt(time))),open=1-shut;
      // Upper lids ride on the eyeball; lower lids follow it a little and tighten with effort.
      const up=clamp(easy-pitch*(pitch<0?1.15:.75)+.15*effort-.03*aim[2],-.22,.75),low=clamp(snug+pitch*(pitch<0?1.4:.5)+.55*effort,-.6,1);
      const live=.012*Math.sin(time*.9+seed);
      lid[0].set(up+live+(1-up-live)*shut,up-live+(1-up+live)*shut,low*open+shut,low*open+shut);
      gaze[0].set(yaw,pitch+rise-.05*shut,-out,0);
      const lift=.0004*Math.sin(time*.63+seed)+.0003*Math.sin(time*1.41+seed*2)+.0021*aim[2]+.006*Math.max(pitch,0)-.0011*shut-.0021*effort;
      brow.x=lift+.0003*Math.sin(time*.8);brow.y=lift-.0003*Math.sin(time*.8)+.0008*aim[2];
      root.updateWorldMatrix(true,false);posed.copy(root.matrixWorld);
      if(fresh){fresh=false;lid[1].copy(lid[0]);gaze[1].copy(gaze[0]);brow.z=brow.x;brow.w=brow.y;}
    }
    if(body)follow(body);
    update();fresh=true;
    return {root,update,follow};
  }
  return {build,meta};
}
