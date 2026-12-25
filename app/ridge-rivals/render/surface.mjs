// One physically based surface for everything in the scene. Options switch
// features on; hooks add shape and colour. Every surface receives the same
// sun, shadows, sky light and reflections, and writes the same outputs:
//   0 direct light + emission   1 indirect light
//   2 normal, roughness         3 motion since the last frame
import * as T from 'three';
import {COMMON,ENV,BRDF,SHADOW,GROUND,WIND,MIRROR} from './glsl.mjs';

const VERTEX=/* glsl */`
uniform vec4 uUv;
uniform vec3 uWind;
uniform float uPushed;
#ifdef RR_SCATTER
in vec4 iPos;in vec4 iRot;in vec4 iTint;
flat out vec4 vTint;
#endif
#ifdef USE_COLOR_ALPHA
out vec4 vCol;
#endif
out vec3 vWorld;out vec3 vLocal;out vec3 vNorm;out vec2 vUv;out vec4 vNow;out vec4 vWas;
#ifdef RR_TANGENT
in vec4 tangent;out vec4 vTan;
#endif
#ifdef RR_HAIR
in vec3 aFlow;out vec3 vFlow;
#endif
//VERTEX_HEAD
void rrDeform(inout vec3 p,inout vec3 n,float t,float was){
//DEFORM
}
void rrMove(inout vec3 p,inout vec3 n,vec3 pivot,float t,float was){
#if defined(RR_WIND)&&defined(USE_COLOR_ALPHA)
  p+=rrWind(p,pivot,color,uWind,t);
#endif
#ifdef RR_PUSH
  p+=rrPush(pivot,color.g*uPushed);
#endif
//WORLD
}
vec3 rrNormal(mat3 b,vec3 n){n/=vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2]));return normalize(b*n);}
void main(){
  vUv=uv*uUv.xy+uUv.zw;vLocal=position;
  #ifdef USE_COLOR_ALPHA
  vCol=color;
  #endif
  vec3 p=position,n=normal,wp,wn,pivot;
  rrDeform(p,n,uTime,0.);
  #if defined(RR_SCATTER)
    vTint=iTint;pivot=iPos.xyz;wp=rrRotate(iRot,p*iPos.w)+pivot;wn=rrRotate(iRot,n);
  #else
    mat4 M=modelMatrix;
    #ifdef USE_INSTANCING
    M=M*instanceMatrix;
    #endif
    pivot=M[3].xyz;wp=(M*vec4(p,1.)).xyz;wn=rrNormal(mat3(M),n);
  #endif
  vec3 still=wp;
  rrMove(wp,wn,pivot,uTime,0.);
  #ifndef RR_DEPTH
    vec3 wq=wp;
    #if defined(RR_DYNAMIC)||defined(RR_DEFORMS)
      vec3 q=position,m=normal;rrDeform(q,m,uThen,1.);
      #if defined(RR_SCATTER)
        wq=rrRotate(iRot,q*iPos.w)+pivot;
      #else
        #ifdef RR_DYNAMIC
        mat4 O=modelViewMatrix; // last frame's world matrix (see onBeforeRender)
        #else
        mat4 O=modelMatrix;
        #endif
        #ifdef USE_INSTANCING
        O=O*instanceMatrix;
        #endif
        wq=(O*vec4(q,1.)).xyz;
      #endif
      rrMove(wq,m,pivot,uThen,1.);
    #elif defined(RR_MOVES)
      vec3 m=wn;wq=still;rrMove(wq,m,pivot,uThen,1.);
    #endif
    vNow=uVPc*vec4(wp,1.);vWas=uVPp*vec4(wq,1.);
    #ifdef RR_TANGENT
    vTan=vec4(normalize(mat3(modelMatrix)*tangent.xyz),tangent.w);
    #endif
    #ifdef RR_HAIR
    vFlow=mat3(modelMatrix)*aFlow;
    #endif
  #endif
  vWorld=wp;vNorm=wn;
  gl_Position=uVP*vec4(wp,1.);
  //VARY
  #ifdef RR_DEPTH
  gl_Position.z=max(gl_Position.z,-gl_Position.w);
  #endif
}`;

const HEAD=/* glsl */`
uniform vec4 uTint;
uniform vec4 uProps;   // roughness, metalness, occlusion, normal strength
uniform vec4 uCoat;    // clearcoat, its roughness, reflectance scale, vertex tint
uniform vec4 uSheen;   // cloth fuzz colour, roughness
uniform vec3 uGlow;
uniform vec4 uBack;    // light through leaves and skin
uniform vec4 uFine;    // detail scale, normal strength, roughness strength, albedo strength
uniform vec4 uDust;    // colour, amount
uniform vec4 uUv;
#ifdef RR_MAP
uniform sampler2D uMap;
#endif
#ifdef RR_NORMAL
uniform sampler2D uNormal;
#endif
#ifdef RR_ORM
uniform sampler2D uOrm;
#endif
#ifdef RR_GLOW
uniform sampler2D uGlowMap;
#endif
#ifdef RR_DETAIL
uniform sampler2D uDetail;
#endif
in vec3 vWorld;in vec3 vLocal;in vec3 vNorm;in vec2 vUv;in vec4 vNow;in vec4 vWas;
#ifdef USE_COLOR_ALPHA
in vec4 vCol;
#else
const vec4 vCol=vec4(1.);
#endif
#ifdef RR_SCATTER
flat in vec4 vTint;
#else
const vec4 vTint=vec4(1.);
#endif
#ifdef RR_TANGENT
in vec4 vTan;
#endif
#ifdef RR_HAIR
in vec3 vFlow;
#endif
struct Surface{
  vec3 albedo;float alpha;float rough;float metal;float ao;
  vec3 normal;        // world space, after normal maps
  vec3 glow;vec3 back;vec3 sheen;float sheenRough;
  float coat;float coatRough;float f0;
  float wet;          // 0 dry .. 1 standing water
  float shade;        // extra multiplier on sunlight
  float open;         // sky visibility
};
mat3 rrFrame(vec3 n,vec3 p,vec2 uv){
  vec3 a=dFdx(p),b=dFdy(p);vec2 u=dFdx(uv),v=dFdy(uv);
  vec3 x=cross(b,n),y=cross(n,a),t=x*u.x+y*v.x,s=x*u.y+y*v.y;
  float k=max(dot(t,t),dot(s,s));k=k>0.?inversesqrt(k):0.;return mat3(t*k,s*k,n);
}
vec4 rrTex(sampler2D m,vec2 uv){return texture(m,uv,uAir.w);}
void rrFade(){
  #ifdef RR_SCATTER
  // Levels of detail cross-fade through a dither that TAA smooths out.
  float f=vTint.a;
  if(f<1.){float d=rrNoiseAt(gl_FragCoord.xy);if(f>=0.?d>=f:d<1.+f)discard;}
  #endif
}
`;

const DEPTH=/* glsl */`
layout(location=0) out highp vec4 o0;
//FRAGMENT_HEAD
void main(){
  #if defined(RR_CUT)&&defined(RR_MAP)
  if(texture(uMap,vUv).a*uTint.a<RR_CUT)discard;
  #endif
  //DEPTH
  o0=vec4(gl_FragCoord.z);
}`;

const FRAGMENT=/* glsl */`
layout(location=0) out highp vec4 o0;
layout(location=1) out highp vec4 o1;
layout(location=2) out highp vec4 o2;
layout(location=3) out highp vec4 o3;
//FRAGMENT_HEAD
void main(){
  rrFade();
  // From here on the sun is what the silk lets through (uMisc[2]: centre, share; uMisc[3]: inner and outer radius).
  vec4 rrBeam=vec4(uSunC.rgb*mix(uMisc[2].w,1.,smoothstep(uMisc[3].x,uMisc[3].y,distance(vWorld.xz,uMisc[2].xz))),0.);
  #define uSunC rrBeam
  vec3 G=normalize(vNorm),V=normalize(uEye.xyz-vWorld);
  #ifdef DOUBLE_SIDED
  if(!gl_FrontFacing)G=-G;
  #endif
  Surface s;
  s.albedo=uTint.rgb;s.alpha=uTint.a;s.rough=uProps.x;s.metal=uProps.y;s.ao=1.;s.normal=G;s.glow=uGlow;s.back=uBack.rgb;
  s.sheen=uSheen.rgb;s.sheenRough=uSheen.w;s.coat=uCoat.x;s.coatRough=uCoat.y;s.f0=.04*uCoat.z;s.wet=0.;s.shade=1.;s.open=1.;
  #ifdef RR_MAP
    vec4 tex=rrTex(uMap,vUv);
    #ifdef RR_CUT
      // Hold leaf coverage as mips shrink, then sharpen the edge to a pixel.
      vec2 size=vec2(textureSize(uMap,0)),dx=dFdx(vUv*size),dy=dFdy(vUv*size);
      float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))),a=tex.a*uTint.a*(1.+lod*.22);
      a=(a-RR_CUT)/max(fwidth(a),.0001)+.5;
      if(a<.2+.6*rrNoiseAt(gl_FragCoord.yx))discard;
    #endif
    s.albedo*=tex.rgb;s.alpha*=tex.a;
  #endif
  #ifdef USE_COLOR_ALPHA
    #ifdef RR_MASKS
    s.ao*=vCol.r;
    #else
    s.albedo*=mix(vec3(1.),vCol.rgb,uCoat.w);
    #endif
  #endif
  #ifdef RR_SCATTER
  s.albedo*=vTint.rgb;
  #endif
  #ifdef RR_ORM
    vec3 orm=rrTex(uOrm,vUv).rgb;
    s.ao*=mix(1.,orm.r,uProps.z);s.rough*=orm.g;s.metal*=orm.b;
  #endif
  #if defined(RR_NORMAL)||defined(RR_DETAIL)
    #ifdef RR_TANGENT
      vec3 tn=normalize(vTan.xyz-G*dot(G,vTan.xyz));mat3 F=mat3(tn,cross(G,tn)*vTan.w,G);
    #else
      mat3 F=rrFrame(G,vWorld,vUv);
    #endif
    vec3 bump=vec3(0.,0.,1.);
    #ifdef RR_NORMAL
      vec4 nt=rrTex(uNormal,vUv);bump.xy=(nt.xy*2.-1.)*uProps.w;
      bump.z=sqrt(max(1.-dot(nt.xy*2.-1.,nt.xy*2.-1.),.05));
      #if defined(RR_LEAF)||defined(RR_SKIN)
      s.back*=nt.b;
      #endif
    #endif
    #ifdef RR_DETAIL
      vec4 fine=rrTex(uDetail,vUv/uUv.xy*uFine.x);
      bump.xy+=(fine.xy*2.-1.)*uFine.y;s.rough+=(fine.b-.5)*uFine.z;s.albedo*=1.+(fine.b-.5)*uFine.w;
    #endif
    #ifdef DOUBLE_SIDED
    if(!gl_FrontFacing)bump.xy=-bump.xy;
    #endif
    s.normal=normalize(F*bump);
  #endif
  #ifdef RR_GLOW
  s.glow*=rrTex(uGlowMap,vUv).rgb;
  #endif
  vec3 N=s.normal;
  //SURFACE
  #ifdef RR_DUST
    // Trail dust settles on upward faces and low, sheltered parts.
    float grit=rrFbm(vLocal.xz*23.+vLocal.y*17.),fall=uDust.w*smoothstep(.25,1.,grit*.7+.3*G.y+.35*(1.-s.ao));
    s.albedo=mix(s.albedo,uDust.rgb,fall);s.rough=mix(s.rough,.93,fall);s.metal*=1.-fall;s.coat*=1.-fall;
  #endif
  //LIGHT
  N=s.normal;
  float wet=saturate(s.wet);
  s.albedo*=mix(1.,.55,smoothstep(0.,.6,wet));s.rough=mix(s.rough,.06,wet*wet);s.f0=mix(s.f0,.02,wet);

  // Widen the highlight where the surface bends within a pixel.
  vec3 nx=dFdx(N),ny=dFdy(N);
  float rough=clamp(s.rough,.045,1.),bent=min(.5*(dot(nx,nx)+dot(ny,ny)),.18),a2=saturate(rough*rough*rough*rough+bent);
  rough=sqrt(sqrt(a2));
  vec3 base=s.albedo*(1.-s.metal),f0=mix(vec3(s.f0),s.albedo,s.metal);
  float nv=max(abs(dot(N,V)),.001);
  vec3 L=uSun.xyz,H=normalize(L+V);
  // A broad light still reaches a little past the edge, and lays a softer highlight.
  float nl=dot(N,L),nlc=nl>rrDisc?nl:nl<-rrDisc?0.:(nl+rrDisc)*(nl+rrDisc)/(4.*rrDisc),nh=saturate(dot(N,H)),vh=saturate(dot(V,H));
  float wide=sqrt(a2)+.35*(rrDisc-.0085);wide*=min(wide,1.);
  vec3 direct=vec3(0.),indirect=vec3(0.);
  #ifdef RR_SKIN
    // What the skin mirrors, sun and surroundings, apart from the light that enters it.
    vec3 shine=vec3(0.),glint=vec3(0.);
    #ifdef RR_SEEP
      bool seep=rrStudio>.9;
    #else
      const bool seep=false;
    #endif
  #endif

  float seen=1.;
  #if defined(RR_LEAF)||defined(RR_SKIN)||defined(RR_HAIR)
    bool facing=true;
  #else
    bool facing=nl>-rrDisc&&dot(G,L)>-.25;
  #endif
  if(facing)seen=rrShadow(vWorld,G*(dot(G,L)<0.?-1.:1.),gl_FragCoord.xy);
  // Creases too small for the shadow map still shade themselves.
  float crease=saturate(abs(nl)+2.*s.ao*s.ao-1.);
  vec3 sun=uSunC.rgb*seen*s.shade*mix(1.,crease,.8);
  vec2 dfg=rrDFG(rough,nv);

  #if defined(RR_HAIR)
    vec3 S=normalize(vFlow);
    float tl=dot(S,L),tv=dot(S,V),sl=sqrt(max(0.,1.-tl*tl)),k=.5+.5*rrNoise(vUv*vec2(190.,7.));
    vec3 S1=normalize(S+N*(.09+.05*k)),S2=normalize(S-N*(.12+.08*k));
    float h1=dot(S1,H),h2=dot(S2,H);
    float r1=pow(sqrt(max(0.,1.-h1*h1)),190.),r2=pow(sqrt(max(0.,1.-h2*h2)),38.);
    float wrap=saturate((nl+.45)/1.9);
    direct+=sun*(base/RRPI*wrap*mix(1.,sl,.6)+(vec3(.075)*r1+base*1.3*r2)*saturate(nl*2.+.35)*s.ao);
    direct+=sun*base*pow(saturate(dot(V,-L)),5.)*.55*s.ao;
  #else
    vec3 spec=min(rrD(wide,nh)*rrVis(wide,nlc,nv),64.)*rrFresnel(f0,vh);
    // Return the energy lost between microfacets.
    spec*=1.+f0*(1./max(dfg.x+dfg.y,.05)-1.);
    #if defined(RR_SKIN)
      vec3 w=seep?vec3(.12,.06,.04):vec3(.34,.13,.07);
      vec3 soft=saturate((nl+w)/((1.+w)*(1.+w)));
      vec3 bleed=pow(vec3(seen),mix(vec3(.62,.9,1.),vec3(.84,.96,1.),rrStudio));
      direct+=uSunC.rgb*s.shade*bleed*soft*base/RRPI;shine+=sun*nlc*spec;
      direct+=uSunC.rgb*s.back*uBack.w*bleed*pow(saturate(dot(V,-normalize(L+N*.35))),3.);
      vec3 spec2=min(rrD(min(wide*5.,1.),nh)*rrVis(min(wide*5.,1.),nlc,nv),16.)*rrFresnel(f0,vh);shine+=sun*nlc*spec2*.35;
    #elif defined(RR_LEAF)
      direct+=sun*nlc*(base/RRPI+spec*.55);
      // Sun through the blade: brightest looking towards it.
      float through=saturate(-nl)*.75+.25*saturate(1.-abs(nl)),glare=pow(saturate(dot(V,-L)),4.);
      direct+=sun*base*s.back*uBack.w*(through+glare*1.4)/RRPI;
    #else
      direct+=sun*nlc*(base/RRPI*(1.-rrFresnel(f0,vh))+spec);
    #endif
  #endif

  #ifdef RR_DYNAMIC
  // Portraits: a white reflector below the lens and a soft light from behind,
  // on the side away from the sun, that lifts dark cloth off the forest.
  if(rrStudio>0.){
    vec3 X=vec3(uViewM[0].x,uViewM[1].x,uViewM[2].x),Y=vec3(uViewM[0].y,uViewM[1].y,uViewM[2].y),Z=vec3(uViewM[0].z,uViewM[1].z,uViewM[2].z);
    float side=dot(uSun.xyz,X)>0.?-1.:1.;
    vec3 K=normalize(X*side*.72+Y*.42-Z*.68),HK=normalize(K+V);
    float kl=saturate((dot(N,K)+.25)/1.25);kl*=kl;
    #if defined(RR_HAIR)
      float q=dot(normalize(vFlow),HK);vec3 gleam=base*1.6*pow(sqrt(max(0.,1.-q*q)),24.);
    #else
      vec3 gleam=min(rrD(max(a2,.012),saturate(dot(N,HK)))*rrVis(max(a2,.012),kl,nv),12.)*rrFresnel(f0,saturate(dot(V,HK)))*.42;
    #endif
    // Nothing casts a shadow for it, so on faces it only touches the outline.
    #if defined(RR_SKIN)
      kl*=pow(1.-nv,2.);shine+=uSunC.rgb*rrStudio*s.ao*s.ao*kl*gleam*.35;gleam=vec3(0.);
    #endif
    direct+=uSunC.rgb*rrStudio*s.ao*s.ao*kl*(base*.30/RRPI+gleam);
    float card=.5+.5*dot(N,normalize(Z*.8-Y*.52-X*side*.25));
    indirect+=uSunC.rgb*vec3(.97,.98,1.06)*rrStudio*uMisc[3].z*card*card*base*s.ao/RRPI;
  }
  #endif

  vec4 land=rrGround(vWorld+N*.8);
  float open=land.r*s.open;
  // Under the trees less sky arrives, and what does is filtered green.
  vec3 leafy=vec3(.30,.40,.17)*rrLuma(uSunC.rgb)*.045*(1.-open)*(.55+.45*N.y);
  vec3 sky=rrIrradiance(N)*mix(.16,1.,open)+leafy*RRPI;
  vec3 R=reflect(-V,N);R=mix(R,N,rough*rough*.35);
  float dim=saturate(pow(nv+s.ao,exp2(-16.*rough-1.))-1.+s.ao)*mix(.22,1.,open);
  float rim=saturate(1.+1.4*dot(R,G));dim*=rim*rim;
  vec3 gloss=f0*dfg.x+dfg.y*saturate(f0.g*50.),env=rrRadiance(R,rough)*dim;
  #ifdef RR_MIRROR
    if(rough<.42){
      vec4 m=rrMirror(vWorld+G*.02,normalize(R),rrNoiseAt(gl_FragCoord.xy+17.));
      env=mix(env,m.rgb,m.a*smoothstep(.42,.22,rough)*rim);
    }
  #endif
  vec3 tinted=pow(vec3(s.ao),1.+.6*(1.-base));
  indirect+=sky*base*tinted/RRPI*(1.-gloss);
  #if defined(RR_HAIR)
    indirect+=env*base*.45+env*.02;
  #elif defined(RR_SKIN)
    glint+=env*gloss*(1.+f0*(1./max(dfg.x+dfg.y,.05)-1.));
  #else
    indirect+=env*gloss*(1.+f0*(1./max(dfg.x+dfg.y,.05)-1.));
  #endif
  #if defined(RR_LEAF)
    indirect+=rrIrradiance(-N)*mix(.16,1.,open)*base*s.back*uBack.w*.5*s.ao/RRPI;
  #endif
  #ifdef RR_SHEEN
    float fuzz=rrSheen(s.sheenRough,nlc,nv,nh);
    direct+=sun*nlc*s.sheen*fuzz;indirect+=sky*s.sheen*s.ao*pow(1.-nv,3.)*.32;
  #endif
  #ifdef RR_COAT
    if(s.coat>0.){
      float cr=clamp(s.coatRough,.05,1.),ca=cr*cr*cr*cr,cl=saturate(dot(G,L)),cv=max(dot(G,V),.001),ch=saturate(dot(G,H));
      float f=(.04+.96*pow(1.-vh,5.))*s.coat,e=(.04+.96*pow(1.-cv,5.))*s.coat;
      float cw=sqrt(ca+bent*.2)+.35*(rrDisc-.0085);cw*=cw;
      vec3 lay=sun*cl*min(rrD(cw,ch)*rrVis(cw,cl,cv),90.)*f;
      vec3 cR=reflect(-V,G),ce=rrRadiance(cR,cr)*mix(.22,1.,open)*saturate(s.ao*1.2);
      direct*=1.-f;indirect*=1.-e;
      #ifdef RR_SKIN
        shine=shine*(1.-f)+lay;glint=glint*(1.-e)+ce*e;
      #else
        direct+=lay;indirect+=ce*e;
      #endif
    }
  #endif
  //AFTER
  float mark=FLAG,extra=rough;
  #ifdef RR_SKIN
    if(seep){
      // Portraits: the pipeline lets the light inside the skin spread before the shine goes on top. Half of the
      // skin's colour detail waits until then, so freckles and brows stay sharp.
      extra=clamp(sqrt(rrLuma(base)),.05,1.);mark=1.;direct=(direct+indirect)/extra;indirect=shine+glint;
    }else{direct+=shine;indirect+=glint;}
  #endif
  o0=vec4(min(direct+s.glow,vec3(400.)),1.);
  o1=vec4(min(indirect,vec3(400.)),1.);
  o2=vec4(rrOct(N),extra,mark);
  o3=vec4((vNow.xy/vNow.w-vWas.xy/vWas.w)*.5,0.,1.);
}`;

const vec4=(a=0,b=0,c=0,d=0)=>new T.Vector4(a,b,c,d);
const rgb=(c,w=1)=>{const k=new T.Color(c??0xffffff);return vec4(k.r,k.g,k.b,w);};
let serial=0;

// shared: samplers common to every surface. defines: set by the quality level.
export function createSurface(shared,defines) {
  const all=new Set();
  function build(p,depth) {
    const d={},u={};
    const on=(name,test,value='')=>{if(test)d[name]=value;};
    on('RR_MAP',p.map);on('RR_NORMAL',p.normalMap&&!depth);on('RR_ORM',p.orm&&!depth);on('RR_GLOW',p.emissiveMap&&!depth);
    on('RR_DETAIL',p.detail&&!depth);on('RR_CUT',p.alphaTest,Number(p.alphaTest||0).toFixed(3));
    on('RR_MASKS',p.masks);on('RR_WIND',p.wind);on('RR_PUSH',p.push);on('RR_MOVES',p.wind||p.push||p.world);
    on('RR_DEFORMS',p.deform);on('RR_DYNAMIC',p.dynamic);on('RR_SCATTER',p.scatter);on('RR_TANGENT',p.tangents&&!depth);
    on('RR_LEAF',p.leaf);on('RR_SKIN',p.skin);on('RR_HAIR',p.hair);on('RR_SHEEN',p.sheen);on('RR_COAT',p.clearcoat);
    on('RR_DUST',p.dust);on('RR_DEPTH',depth);
    if(p.reflect&&!depth)d.RR_WANTS_MIRROR='';
    d.FLAG=p.leaf?'0.667':p.skin||p.hair?'0.334':'0.0';
    Object.assign(d,p.defines);
    u.uTint={value:rgb(p.color,p.opacity??1)};
    u.uUv={value:vec4(...(Array.isArray(p.repeat)?p.repeat:[p.repeat??1,p.repeat??1]),...(p.offset||[0,0]))};
    u.uWind={value:new T.Vector3(...(p.wind||[0,0,0]))};u.uPushed={value:p.push||0};
    if(p.map)u.uMap={value:p.map};
    if(!depth){
      u.uProps={value:vec4(p.roughness??(p.orm?1:.8),p.metalness??(p.orm?1:0),p.aoStrength??1,p.normalScale??1)};
      u.uCoat={value:vec4(p.clearcoat||0,p.clearcoatRoughness??.08,p.specular??1,p.tint??1)};
      u.uSheen={value:rgb(p.sheen??0,p.sheenRoughness??.5)};
      const g=new T.Color(p.emissive??0).multiplyScalar(p.emissiveIntensity??1);u.uGlow={value:new T.Vector3(g.r,g.g,g.b)};
      const b=p.leaf||(p.skin&&{color:0xff6a3d,strength:.55,...p.skin})||{};u.uBack={value:rgb(b.color??0xffffff,b.strength??0)};
      const f=p.detail||{};u.uFine={value:vec4(f.scale??8,f.normal??1,f.roughness??0,f.albedo??0)};
      const m=p.dust||{};u.uDust={value:rgb(m.color??0x8a6b4c,m.amount??0)};
      if(p.normalMap)u.uNormal={value:p.normalMap};
      if(p.orm)u.uOrm={value:p.orm};
      if(p.emissiveMap)u.uGlowMap={value:p.emissiveMap};
      if(p.detail)u.uDetail={value:f.map};
      for(const k of ['uShadow','uShadowZ','uEnv','uGround','uPastC','uPastZ'])u[k]=shared[k];
    }
    if(p.samplers)for(const k of p.samplers)u[k]=shared[k];
    Object.assign(u,p.uniforms);
    const put=(text,marks)=>text.replace(/^[ ]*\/\/([A-Z_]+)$/gm,(all,k)=>marks[k]!==undefined?marks[k]:all);
    const vertex=COMMON+WIND+(p.library||'')+put(VERTEX,{VERTEX_HEAD:p.vertexHead||'',DEFORM:p.deform||'',WORLD:p.world||'',VARY:p.vary||''});
    const fragment=depth?
      COMMON+HEAD+(p.library||'')+put(DEPTH,{FRAGMENT_HEAD:p.fragmentHead&&p.depth?p.fragmentHead:'',DEPTH:p.depth||''}):
      COMMON+'#ifdef RR_WANTS_MIRROR\n#ifdef RR_TRACE\n#define RR_MIRROR\n#endif\n#endif\n'+ENV+BRDF+SHADOW+GROUND+WIND+
        '#ifdef RR_MIRROR\n'+MIRROR+'#endif\n'+HEAD+(p.library||'')+
        put(FRAGMENT,{FRAGMENT_HEAD:p.fragmentHead||'',SURFACE:p.surface?(p.light||p.after?p.surface:'{\n'+p.surface+'\n}'):'',LIGHT:p.light||'',AFTER:p.after||''});
    const m=new T.ShaderMaterial({
      name:(p.name||'surface')+(depth?'-depth':''),glslVersion:T.GLSL3,vertexShader:vertex,fragmentShader:fragment,uniforms:u,
      defines:{...defines,...d},vertexColors:!!p.vertexColors||!!p.masks,
      side:p.side??T.FrontSide,depthWrite:p.depthWrite??true,depthTest:p.depthTest??true,
      polygonOffset:!!p.polygonOffset,polygonOffsetFactor:p.polygonOffset||0,polygonOffsetUnits:p.polygonOffset||0,toneMapped:false,fog:false
    });
    if(p.dynamic&&!depth)m.onBeforeRender=(renderer,scene,camera,geometry,object)=>{
      // The shader has no use for modelViewMatrix, and Three.js uploads it for
      // every object, so it carries the world matrix from the last frame.
      const was=object.userData.was;if(was)object.modelViewMatrix.copy(was);else object.modelViewMatrix.copy(object.matrixWorld);
    };
    m.userData.params=p;all.add(m);
    m.addEventListener('dispose',()=>all.delete(m));
    return m;
  }
  function surface(params={}) {
    const m=build(params,false);m.userData.key=++serial;
    let shadow=null;
    // Same shape in the shadow maps. Built when something first casts one.
    m.userData.shadow=()=>shadow||(shadow=(()=>{
      const s=build({...params,side:params.shadowSide??(params.alphaTest||params.side===T.DoubleSide?T.DoubleSide:T.FrontSide)},true);
      for(const k in s.uniforms)if(m.uniforms[k])s.uniforms[k]=m.uniforms[k];
      m.addEventListener('dispose',()=>s.dispose());return s;
    })());
    return m;
  }
  // Same look and compiled program, its own uniform values (for one limb, one dog...).
  surface.variant=(m,uniforms={},extra={})=>surface({...m.userData.params,...extra,uniforms:{...m.userData.params.uniforms,...uniforms}});
  surface.all=all;
  return surface;
}
