// Shared GLSL. Every surface, the sky, the fog and the post passes use these
// same functions, so light, shadow and haze agree everywhere in the picture.
import {BLOCK} from './gl.mjs';

export const COMMON = BLOCK + /* glsl */`
const float RRPI=3.141592653589793;
#define uTime uEye.w
#define uThen uEyeP.w
#define uFrame uSun.w
#define saturate(x) clamp(x,0.,1.)
// Half the width of the sun as things see it, per metre of distance, and how
// strongly the portrait lights shine. In the gallery a silk hangs in the sun.
#define rrDisc uMisc[0].z
#define rrStudio uMisc[0].w
float rrLuma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// Interleaved gradient noise. Shifting it every frame lets TAA average the
// few samples taken by shadows, occlusion, reflections and dithered fades.
float rrIGN(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float rrNoiseAt(vec2 frag){return rrIGN(frag+5.588238*mod(uFrame,64.));}
vec2 rrOct(vec3 n){
  n/=abs(n.x)+abs(n.y)+abs(n.z);
  vec2 p=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);
  return p*.5+.5;
}
vec3 rrUnoct(vec2 e){
  e=e*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);
  n.x+=n.x>=0.?-t:t;n.y+=n.y>=0.?-t:t;return normalize(n);
}
float rrHash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rrNoise(vec2 p){
  vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
  return mix(mix(rrHash(a),rrHash(a+vec2(1,0)),b.x),mix(rrHash(a+vec2(0,1)),rrHash(a+1.),b.x),b.y);
}
float rrFbm(vec2 p){return .5*rrNoise(p)+.27*rrNoise(p*2.13+7.1)+.15*rrNoise(p*4.31+3.7)+.08*rrNoise(p*8.7+1.3);}
vec3 rrRotate(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
// Diffuse sky light as spherical harmonics, projected from the HDR sky.
vec3 rrIrradiance(vec3 n){
  return max(uSH[0].rgb+uSH[1].rgb*n.y+uSH[2].rgb*n.z+uSH[3].rgb*n.x+uSH[4].rgb*n.x*n.y+uSH[5].rgb*n.y*n.z+
    uSH[6].rgb*(3.*n.z*n.z-1.)+uSH[7].rgb*n.x*n.z+uSH[8].rgb*(n.x*n.x-n.y*n.y),vec3(0.));
}
`;

// Specular light from the prefiltered HDR environment.
export const ENV = /* glsl */`
uniform samplerCube uEnv;
vec3 rrRadiance(vec3 r,float rough){return textureLod(uEnv,r,rough*uAir.z).rgb;}
`;

// Physically based reflection: GGX, height-correlated Smith, Schlick Fresnel.
export const BRDF = /* glsl */`
float rrD(float a2,float nh){float b=(nh*a2-nh)*nh+1.;return a2/(RRPI*b*b);}
float rrVis(float a2,float nl,float nv){return .5/max(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2),1e-5);}
vec3 rrFresnel(vec3 f0,float vh){float k=1.-vh,k2=k*k;return f0+(saturate(50.*f0.g)-f0)*(k2*k2*k);}
vec2 rrDFG(float rough,float nv){
  vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);
  float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;return vec2(-1.04,1.04)*a+r.zw;
}
float rrSheen(float rough,float nl,float nv,float nh){
  float i=1./max(rough*rough,.03),s=sqrt(max(1.-nh*nh,.0078));
  return (2.+i)*pow(s,i)/(2.*RRPI)/(4.*(nl+nv-nl*nv)+.02);
}
`;

// Four sun-shadow maps in one atlas: rider, trail, forest, horizon.
export const SHADOW = /* glsl */`
uniform highp sampler2DShadow uShadow;
#ifdef RR_SOFT
uniform highp sampler2D uShadowZ;
#endif
vec2 rrDisk(int i,float n,float turn){float r=sqrt((float(i)+.5)/n),a=float(i)*2.39996323+turn;return r*vec2(cos(a),sin(a));}
vec2 rrTile(int i,vec2 uv){return (clamp(uv,.001,.999)+vec2(i&1,i>>1))*.5;}
// uCasP: metres per texel, depth range in metres, texels per tile, enabled.
float rrCascade(int i,vec3 wp,vec3 wn,float noise,float slope){
  vec4 k=uCasP[i];
  vec3 c=(uCas[i]*vec4(wp+wn*k.x*(.8+2.4*slope)+uSun.xyz*k.x*.6,1.)).xyz;
  if(c.z>=1.)return 1.;
  float turn=noise*6.2831853,span=k.x*k.z,z=c.z;
  #ifdef RR_SOFT
    float reach=clamp(.16/span,2.5/k.z,.045),sum=0.,hits=0.;
    for(int j=0;j<6;j++){
      float d=texture(uShadowZ,rrTile(i,c.xy+rrDisk(j,6.,turn)*reach)).r;
      if(d<z-min(.004+k.x*2.,.03)/k.y){sum+=d;hits+=1.;}
    }
    // Portraits stand close and hold still, so they are worth more samples.
    if(rrStudio>.9)for(int j=0;j<10;j++){
      float d=texture(uShadowZ,rrTile(i,c.xy+rrDisk(j,10.,turn+1.1)*reach)).r;
      if(d<z-min(.004+k.x*2.,.03)/k.y){sum+=d;hits+=1.;}
    }
    if(hits<.5)return 1.;
    // Penumbra widens with the distance to whatever casts the shadow.
    float r=clamp((z-sum/hits)*k.y*rrDisc/span,.85/k.z,reach);
  #else
    float r=1.5/k.z+max(rrDisc-.0085,0.)*.06/span;
  #endif
  float lit=0.,all=float(RR_TAPS);
  for(int j=0;j<RR_TAPS;j++)lit+=texture(uShadow,vec3(rrTile(i,c.xy+rrDisk(j,float(RR_TAPS),turn)*r),z));
  if(rrStudio>.9){
    for(int j=0;j<RR_TAPS*2;j++)lit+=texture(uShadow,vec3(rrTile(i,c.xy+rrDisk(j,all*2.,turn+1.9)*r),z));
    all*=3.;
  }
  return lit/all;
}
float rrShadow(vec3 wp,vec3 wn,vec2 frag){
  float noise=rrNoiseAt(frag),slope=1.-saturate(dot(wn,uSun.xyz));
  for(int i=0;i<4;i++){
    if(uCasP[i].w<.5)continue;
    vec3 c=(uCas[i]*vec4(wp,1.)).xyz;
    vec2 e=abs(c.xy-.5)*2.;float edge=max(e.x,e.y);
    // Dither across the seam between two maps.
    if(edge<.84+.13*noise&&c.z<1.)return rrCascade(i,wp,wn,fract(noise*7.13+.31),slope);
  }
  return 1.;
}
// One cheap tap for the volumetric march.
float rrShadowTap(vec3 wp){
  for(int i=1;i<4;i++){
    if(uCasP[i].w<.5)continue;
    vec3 c=(uCas[i]*vec4(wp,1.)).xyz;vec2 e=abs(c.xy-.5);
    if(max(e.x,e.y)<.49&&c.z<1.)return texture(uShadow,vec3(rrTile(i,c.xy),c.z-.05/uCasP[i].y));
  }
  return 1.;
}
`;

// Light map over the whole course: how open the sky is above each spot,
// moisture, trail wear, and the height of the ground.
export const GROUND = /* glsl */`
uniform sampler2D uGround;
vec4 rrGround(vec3 wp){
  vec4 g=texture(uGround,(wp.xz-uGroundMap.xy)*uGroundMap.zw);
  g.r=mix(g.r,1.,smoothstep(1.,24.,wp.y-(g.a*256.-200.)));return g;
}
`;

// The sky LUT holds a multiple-scattering atmosphere solved at load. Distant
// haze takes its colour from the same LUT, so mountains fade into their sky.
// uHaze: clear-air extinction rgb, forward lobe. uMist: density, height scale,
// base height at z=0, valley slope. uMistC: its colour, strength of the beams.
// uBank: fog that lies in the valley: density, height scale, height, patchiness.
// uMisc[4]: strength of the filter on the lens, share of the sun that reaches the fog in the valley. uAir: sun azimuth, sky gain, env mips, texture sharpness.
export const SKY = /* glsl */`
uniform sampler2D uSky;
vec3 rrSky(vec3 d){
  float e=asin(clamp(d.y,-1.,1.)),v=.5+.5*sign(e)*sqrt(abs(e)*.6366198);
  return textureLod(uSky,vec2((atan(d.x,-d.z)-uAir.x)*.15915494,v),0.).rgb*uAir.y;
}
// A polarising filter takes the glare out of the blue. Clouds and the glow around the sun stay as they are.
vec3 rrFilter(vec3 c){return c*(1.-uMisc[4].x*smoothstep(.10,.55,(c.b-c.r)/max(c.b,1e-3)));}
float rrPhase(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(12.5663706*k*sqrt(k));}
float rrMistAt(vec3 p){return uMist.x*exp(-clamp((p.y-uMist.z-p.z*uMist.w)/uMist.y,-1.5,40.));}
float rrMist(vec3 from,vec3 to,float dist){
  float a=clamp((from.y-uMist.z-from.z*uMist.w)/uMist.y,-1.5,40.),b=clamp((to.y-uMist.z-to.z*uMist.w)/uMist.y,-1.5,40.),d=b-a;
  float ea=exp(-a),eb=exp(-b);
  return uMist.x*dist*(abs(d)<.001?ea:(ea-eb)/d);
}
// Fog in the valley. Its top rises and sinks from place to place.
float rrBank(vec3 from,vec3 to,float dist){
  float h=uBank.z+uBank.w*(rrNoise(to.xz*.0009+3.1)+.5*rrNoise(to.xz*.0031)-.75);
  float a=clamp((from.y-h)/uBank.y,-1.5,40.),b=clamp((to.y-h)/uBank.y,-1.5,40.),d=b-a,ea=exp(-a),eb=exp(-b);
  return uBank.x*max(dist-250.,0.)*(abs(d)<.001?ea:(ea-eb)/d);
}
// seen: share of the path that the sun reaches.
void rrAir(vec3 from,vec3 to,float seen,out vec3 T,out vec3 S){
  vec3 ray=to-from;float dist=length(ray);vec3 dir=ray/max(dist,1e-4);
  vec3 clear=exp(-uHaze.rgb*dist);
  float near=rrMist(from,to,dist),bank=dist>250.?rrBank(from,to,dist):0.,mist=exp(-min(near+bank,12.)),c=dot(dir,uSun.xyz);
  vec3 far=rrFilter(rrSky(normalize(vec3(dir.x,max(dir.y,.03),dir.z))));
  // Fog in the valley lies in the shade of the ridge for the most part.
  vec3 cloud=uMistC.rgb+uSunC.rgb*seen*mix(1.,uMisc[4].y,bank/(near+bank+1e-5))*(.6*rrPhase(c,uHaze.w)+.4*rrPhase(c,.1));
  T=clear*mist;
  S=far*(1.-clear)*mix(1.,mist,.5)*mix(.62,1.,seen)+cloud*(1.-mist)*mix(vec3(1.),clear,.5);
  // Dust and damp under the trees: beams show where branches break up the sun.
  S+=uSunC.rgb*vec3(1.,.92,.74)*uMistC.a*rrPhase(c,.55)*seen*(1.-smoothstep(.70,.97,seen))*(1.-exp(-dist*.022));
}
`;

// uWindV: direction xz, strength, gust speed. uPush: rider position, wake.
export const WIND = /* glsl */`
float rrGust(vec2 p,float t){
  p=p*.045-uWindV.xy*t*uWindV.w;
  return .35+.9*rrNoise(p)*(.6+.4*rrNoise(p*3.7+4.));
}
// k: whole-plant sway, branch bob, leaf flutter. c: masks (occlusion, bend, phase, flutter).
vec3 rrWind(vec3 wp,vec3 pivot,vec4 c,vec3 k,float t){
  float g=rrGust(pivot.xz,t)*uWindV.z,h=max(0.,wp.y-pivot.y),ph=c.b*6.2831853+dot(pivot.xz,vec2(.73,1.31));
  vec3 d=vec3(uWindV.x,0.,uWindV.y)*g*k.x*h*(.8+.2*sin(t*1.1+ph*.2));
  d.y-=k.x*k.x*g*g*h*.4;
  d.y+=c.g*k.y*(sin(t*1.7+ph)+.5*sin(t*2.9+ph*1.7))*(.25+g);
  d.xz+=uWindV.xy*c.g*k.y*.7*sin(t*1.3+ph)*(.25+g);
  d+=c.a*k.z*(.3+g)*vec3(sin(t*7.1+ph*3.+wp.x*3.),sin(t*8.3+ph*5.+wp.z*3.),sin(t*6.7+ph*4.));
  return d;
}
// Plants lean away from the wheels as a rider passes.
vec3 rrPush(vec3 pivot,float bend){
  vec3 d=vec3(0.);
  for(int i=0;i<2;i++){
    vec2 v=pivot.xz-uPush[i].xz;float r=length(v),f=uPush[i].w*smoothstep(1.6,.25,r)*bend;
    d.xz+=v/max(r,.05)*f*.32;d.y-=f*.12;
  }
  return d;
}
`;

// Screen-space reflections, traced against the previous finished frame.
// Returns colour and how far to trust it over the environment.
export const MIRROR = /* glsl */`
uniform sampler2D uPastC;
uniform highp sampler2D uPastZ;
vec4 rrMirror(vec3 wp,vec3 r,float noise){
  float reach=.35,was=0.;vec3 hit=vec3(0.);float found=0.;
  for(int i=0;i<14;i++){
    float t=reach*(1.+.35*noise);
    vec4 c=uVPp*vec4(wp+r*t,1.);if(c.w<.05)break;
    vec3 p=c.xyz/c.w;if(max(abs(p.x),abs(p.y))>1.)break;
    float z=textureLod(uPastZ,p.xy*.5+.5,0.).r*2.-1.;
    // Compare in metres along the view axis.
    float ray=c.w,here=uJit.z/(z-uJit.w);
    if(ray>here+.02*ray&&z<1.){
      float a=was,b=t;
      for(int j=0;j<5;j++){
        float m=.5*(a+b);c=uVPp*vec4(wp+r*m,1.);p=c.xyz/c.w;
        here=uJit.z/(textureLod(uPastZ,p.xy*.5+.5,0.).r*2.-1.-uJit.w);
        if(c.w>here)b=m;else a=m;
      }
      if(c.w-here<.6+.06*c.w){hit=p;found=1.;}
      if(found>0.)break;
    }
    was=t;reach*=1.52;
  }
  if(found<.5)return vec4(0.);
  vec2 e=smoothstep(1.,.82,abs(hit.xy));
  return vec4(min(textureLod(uPastC,hit.xy*.5+.5,0.).rgb,vec3(24.)),e.x*e.y);
}
`;
