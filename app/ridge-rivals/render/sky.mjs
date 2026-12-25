// Physically based daylight. Solves a multiple-scattering atmosphere once at
// load (after Hillaire 2020), adds the cloud panorama, and turns the result
// into an HDR environment: a prefiltered cube for reflections and spherical
// harmonics for soft light. Sun and sky therefore always match.
import {COMMON,SKY} from './glsl.mjs';

const AIR=/* glsl */`
const float RG=6.360,RT=6.460,PI=3.14159265;
const vec3 RAY=vec3(5.802,13.558,33.1),OZO=vec3(.650,1.881,.085);
const float MIS=3.996*HAZE,MIA=4.4*HAZE;
void medium(float h,out vec3 ray,out float mie,out vec3 ext){
  h=max(h,0.)*1000.;float r=exp(-h/8.),m=exp(-h/1.2),o=max(0.,1.-abs(h-25.)/15.);
  ray=RAY*r;mie=MIS*m;ext=ray+mie+MIA*m+OZO*o;
}
float ball(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,k=b*b-c;if(k<0.)return -1.;k=sqrt(k);float t=-b-k;return t>0.?t:(-b+k);}
vec2 lutAt(float r,float mu){
  float H=sqrt(RT*RT-RG*RG),rho=sqrt(max(0.,r*r-RG*RG)),d=max(0.,-r*mu+sqrt(max(0.,r*r*(mu*mu-1.)+RT*RT)));
  return vec2((d-(RT-r))/(rho+H-(RT-r)),rho/H);
}
float rayleigh(float c){return 3./(16.*PI)*(1.+c*c);}
float mieP(float c){const float g=.8;return 3./(8.*PI)*((1.-g*g)*(1.+c*c))/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5));}
`;
const TRANSMIT=AIR+/* glsl */`
in vec2 vUv;out vec4 o;
void main(){
  float H=sqrt(RT*RT-RG*RG),rho=H*vUv.y,r=sqrt(rho*rho+RG*RG),lo=RT-r,d=lo+vUv.x*(rho+H-lo);
  float mu=d==0.?1.:clamp((H*H-rho*rho-d*d)/(2.*r*d),-1.,1.);
  vec3 p=vec3(0.,r,0.),w=vec3(sqrt(1.-mu*mu),mu,0.),sum=vec3(0.),ray,ext;float mie;
  for(int i=0;i<48;i++){vec3 q=p+w*d*(float(i)+.5)/48.;medium(length(q)-RG,ray,mie,ext);sum+=ext*d/48.;}
  o=vec4(exp(-sum),1.);
}`;
const MULTI=AIR+/* glsl */`
in vec2 vUv;out vec4 o;uniform sampler2D uT;
void main(){
  float sunMu=vUv.x*2.-1.,r=RG+.0005+vUv.y*(RT-RG-.001);
  vec3 p=vec3(0.,r,0.),sun=vec3(sqrt(1.-sunMu*sunMu),sunMu,0.),lum=vec3(0.),fms=vec3(0.);
  for(int i=0;i<64;i++){
    float a=(float(i)+.5)/64.,ph=acos(1.-2.*a),th=PI*(1.+sqrt(5.))*float(i);
    vec3 w=vec3(cos(th)*sin(ph),cos(ph),sin(th)*sin(ph));
    float g=ball(p,w,RG),t=ball(p,w,RT);bool hit=g>0.&&dot(p,w)<0.;if(hit)t=g;
    vec3 T=vec3(1.),L=vec3(0.),f=vec3(0.);float dt=t/20.;
    for(int j=0;j<20;j++){
      vec3 q=p+w*dt*(float(j)+.5),ray,ext;float mie,h=length(q);medium(h-RG,ray,mie,ext);
      vec3 st=exp(-ext*dt),sc=ray+mie,su=texture(uT,lutAt(h,dot(q,sun)/h)).rgb*(ball(q,sun,RG)>0.&&dot(q,sun)<0.?0.:1.);
      vec3 in1=(sc*su/(4.*PI)-sc*su/(4.*PI)*st)/ext,in2=(sc-sc*st)/ext;
      L+=T*in1;f+=T*in2;T*=st;
    }
    if(hit){vec3 q=p+w*t;float h=length(q);L+=T*.22/PI*max(0.,dot(q/h,sun))*texture(uT,lutAt(RG,dot(q/h,sun))).rgb;}
    lum+=L/64.;fms+=f/64.;
  }
  o=vec4(lum/(1.-fms),1.);
}`;
const VIEW=AIR+/* glsl */`
in vec2 vUv;out vec4 o;uniform sampler2D uT;uniform sampler2D uM;uniform float uUp;
void main(){
  float k=vUv.y*2.-1.,el=sign(k)*k*k*PI*.5,az=vUv.x*2.*PI;
  vec3 w=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el)),sun=vec3(0.,sin(uUp),cos(uUp)),p=vec3(0.,RG+.0012,0.);
  float g=ball(p,w,RG),t=ball(p,w,RT);bool hit=g>0.&&dot(p,w)<0.;if(hit)t=g;
  float c=dot(w,sun);vec3 T=vec3(1.),L=vec3(0.);float was=0.;
  for(int j=0;j<56;j++){
    float f=(float(j)+1.)/56.,to=t*f*f,dt=to-was;vec3 q=p+w*(was+dt*.4),ray,ext;was=to;
    float mie,h=length(q);medium(h-RG,ray,mie,ext);
    vec3 st=exp(-ext*dt);float mu=dot(q,sun)/h;
    vec3 su=texture(uT,lutAt(h,mu)).rgb,ms=texture(uM,vec2(mu*.5+.5,(h-RG)/(RT-RG))).rgb;
    vec3 S=su*(ray*rayleigh(c)+mie*mieP(c))+ms*(ray+mie);
    L+=T*(S-S*st)/ext;T*=st;
  }
  if(hit)L+=T*vec3(.09,.10,.055)/PI*(texture(uT,lutAt(RG,sun.y)).rgb*sun.y+.25);
  o=vec4(L,1.);
}`;

// Shared by the visible sky and the captured environment.
const CLOUDS=/* glsl */`
uniform sampler2D uClouds;
uniform vec4 uCloudy; // 1 when the panorama is loaded, exposure
vec3 rrClouds(vec3 d,vec3 sky){
  if(d.y<.002)return sky;
  float e=asin(clamp(d.y,0.,1.))*.6366198;
  if(uCloudy.x>.5){
    vec4 c=texture(uClouds,vec2((atan(d.x,-d.z)-uAir.x)*.15915494,sqrt(e)));
    float far=smoothstep(.16,.0,d.y);
    vec3 lit=c.rgb*c.rgb*uCloudy.y*uSunC.rgb;
    return mix(sky*(1.-c.a)+lit,sky,far*.55);
  }
  vec2 p=d.xz*vec2(.9,2.2)/(d.y+.09);p.y+=rrNoise(p*.45)*.9;
  float m=.48*rrNoise(p)+.26*rrNoise(p*2.07)+.15*rrNoise(p*4.18)+.08*rrNoise(p*8.41)+.03*rrNoise(p*17.);
  float a=smoothstep(.52,.86,m)*smoothstep(.02,.16,d.y)*.8;
  return mix(sky,sky*.35+uSunC.rgb*(.11+.16*pow(saturate(dot(d,uSun.xyz)),6.)),a);
}
`;
const SHOW=COMMON+SKY+CLOUDS+/* glsl */`
in vec2 vUv;
layout(location=0) out highp vec4 o0;layout(location=1) out highp vec4 o1;
layout(location=2) out highp vec4 o2;layout(location=3) out highp vec4 o3;
void main(){
  vec4 a=uIVP*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye.xyz);
  vec3 c=rrFilter(rrClouds(d,rrSky(d)));
  float s=dot(d,uSun.xyz),r=acos(min(s,1.))/.0052;
  float veil=dot(c,vec3(.33))/max(dot(rrSky(d),vec3(.33)),1e-4);
  if(r<1.)c+=uSunC.rgb*90.*pow(max(1.-r*r,0.),.35)/(1.+3.*max(veil-1.,0.));
  vec4 w=uVPp*vec4(d,0.),n=uVPc*vec4(d,0.);
  o0=vec4(min(c,vec3(400.)),1.);o1=vec4(0.);o2=vec4(.5,.5,1.,1.);o3=vec4((n.xy/n.w-w.xy/w.w)*.5,0.,1.);
}`;
const FACE=/* glsl */`
vec3 rrFace(int f,vec2 u){
  vec2 p=u*2.-1.;
  if(f==0)return normalize(vec3(1.,-p.y,-p.x));if(f==1)return normalize(vec3(-1.,-p.y,p.x));
  if(f==2)return normalize(vec3(p.x,1.,p.y));if(f==3)return normalize(vec3(p.x,-1.,-p.y));
  if(f==4)return normalize(vec3(p.x,-p.y,1.));return normalize(vec3(-p.x,-p.y,-1.));
}
`;
// Sky above, a hazy tree line at the horizon, sunlit ground below.
const CAPTURE=COMMON+SKY+CLOUDS+FACE+/* glsl */`
in vec2 vUv;out vec4 o;uniform int uFace;
void main(){
  vec3 d=rrFace(uFace,vUv);
  vec3 c=rrClouds(d,rrSky(vec3(d.x,max(d.y,-.02),d.z)));
  float az=atan(d.x,-d.z),line=.10+.16*rrNoise(vec2(az*3.,2.))+.05*rrNoise(vec2(az*17.,5.))+.025*rrNoise(vec2(az*61.,9.));
  vec3 up=normalize(vec3(d.x,.55,d.z));
  float sun=saturate(dot(normalize(vec3(-d.x,.5,-d.z)),uSun.xyz));
  vec3 sky0=rrSky(vec3(0.,1.,0.))*2.6;
  vec3 trees=vec3(.036,.052,.022)*(uSunC.rgb*sun*.55+sky0*1.2)*(.6+.8*rrNoise(vec2(az*90.,d.y*60.)));
  vec3 haze=rrSky(normalize(vec3(d.x,.05,d.z)));
  trees=mix(trees,haze,.16);
  c=mix(c,trees,smoothstep(line+.012,line-.012,d.y));
  vec3 land=vec3(.115,.098,.056)*(uSunC.rgb*uSun.y*.62+sky0)/RRPI;
  c=mix(c,land,smoothstep(.0,-.10,d.y));
  o=vec4(c,1.);
}`;
const FILTER=COMMON+FACE+/* glsl */`
in vec2 vUv;out vec4 o;uniform int uFace;uniform samplerCube uSrc;uniform float uRough;uniform float uSize;
float radical(uint b){b=(b<<16u)|(b>>16u);b=((b&0x55555555u)<<1u)|((b&0xAAAAAAAAu)>>1u);b=((b&0x33333333u)<<2u)|((b&0xCCCCCCCCu)>>2u);
  b=((b&0x0F0F0F0Fu)<<4u)|((b&0xF0F0F0F0u)>>4u);b=((b&0x00FF00FFu)<<8u)|((b&0xFF00FF00u)>>8u);return float(b)*2.3283064365386963e-10;}
void main(){
  vec3 n=rrFace(uFace,vUv);
  if(uRough<.01){o=vec4(textureLod(uSrc,n,0.).rgb,1.);return;}
  vec3 t=normalize(cross(abs(n.y)<.99?vec3(0.,1.,0.):vec3(1.,0.,0.),n)),b=cross(n,t);
  float a=uRough*uRough,a2=a*a,w=0.;vec3 sum=vec3(0.);
  const int N=96;
  for(int i=0;i<N;i++){
    vec2 x=vec2((float(i)+.5)/float(N),radical(uint(i)));
    float ph=6.2831853*x.x,ct=sqrt((1.-x.y)/(1.+(a2-1.)*x.y)),st=sqrt(1.-ct*ct);
    vec3 h=t*st*cos(ph)+b*st*sin(ph)+n*ct,l=2.*dot(n,h)*h-n;float nl=dot(n,l);
    if(nl>0.){
      float q=(ct*a2-ct)*ct+1.,pdf=a2/(3.14159265*q*q)*.25;
      float lod=.5*log2(6.*uSize*uSize/(float(N)*max(pdf,1e-5)*12.566371))+.6;
      sum+=min(textureLod(uSrc,l,max(lod,0.)).rgb,vec3(60.))*nl;w+=nl;
    }
  }
  o=vec4(sum/w,1.);
}`;
const MIX=FACE+/* glsl */`
in vec2 vUv;out vec4 o;uniform int uFace;uniform samplerCube uA;uniform samplerCube uB;uniform float uK;uniform float uLod;
void main(){vec3 d=rrFace(uFace,vUv);o=vec4(mix(textureLod(uA,d,uLod).rgb,textureLod(uB,d,uLod).rgb,uK),1.);}`;

// The sky is lifted over a bare clear-air model: thin haze and cirrus scatter
// a good deal of extra soft light on a real autumn morning.
export const SUN=10,LIFT=1.55,ENV_MIPS=6,ENV_SIZE=128;
const RAD=Math.PI/180;

export function createSky(glx,frame) {
  const {gl}=glx,def={HAZE:'1.6'};
  const p={t:glx.pass('air transmittance',TRANSMIT,{defines:def}),m:glx.pass('air multiple scattering',MULTI,{defines:def}),
    v:glx.pass('sky view',VIEW,{defines:def}),show:glx.pass('sky',SHOW),cap:glx.pass('environment',CAPTURE),
    fil:glx.pass('environment filter',FILTER),mix:glx.pass('environment blend',MIX)};
  const T=glx.texture({w:256,h:64,format:'rgba16f'}),M=glx.texture({w:32,h:32,format:'rgba16f'});
  let lit=false,clouds=glx.texture({w:1,h:1,format:'rgba8',data:new Uint8Array(4)}),cloudy=[0,1,0,0];
  const views={};
  const cube=size=>glx.texture({w:size,h:size,format:'r11f',cube:true,mips:size===ENV_SIZE?ENV_MIPS:true});
  function each(tex,mip,fn) {for(let f=0;f<6;f++){const t=glx.target([[tex,mip,f]]);fn(t,f);t.dispose();}}
  // Mean RGB transmittance towards the sun, integrated on the CPU for the light colour.
  function sunlight(up) {
    const RG=6.36,RT=6.46,h=.0012,d=(()=>{const y=RG+h,b=y*Math.sin(up);return -b+Math.sqrt(b*b-y*y+RT*RT);})(),sum=[0,0,0],n=200;
    for(let i=0;i<n;i++){
      const t=d*(i+.5)/n,x=t*Math.cos(up),y=RG+h+t*Math.sin(up),k=(Math.hypot(x,y)-RG)*1000;
      const r=Math.exp(-k/8),m=Math.exp(-k/1.2)*8.396*1.6,o=Math.max(0,1-Math.abs(k-25)/15);
      [5.802,13.558,33.1].forEach((v,j)=>sum[j]+=(v*r+m+[.65,1.881,.085][j]*o)*d/n);
    }
    return sum.map((v,j)=>Math.exp(-v)*SUN*[1,.975,.945][j]);
  }
  function harmonics(source) {
    const size=32,lod=Math.log2(source.w/size),px=new Float32Array(size*size*4),c=Array.from({length:9},()=>[0,0,0]);let total=0;
    for(let f=0;f<6;f++){
      const t=glx.target([[source,lod,f]]);glx.state.frame(t.id);
      gl.readPixels(0,0,size,size,gl.RGBA,gl.FLOAT,px);t.dispose();
      for(let j=0;j<size;j++)for(let i=0;i<size;i++){
        const a=(i+.5)/size*2-1,b=(j+.5)/size*2-1,k=1/Math.sqrt(1+a*a+b*b),w=k*k*k;
        const [x,y,z]=[[1,-b,-a],[-1,-b,a],[a,1,b],[a,-1,-b],[a,-b,1],[-a,-b,-1]][f].map(v=>v*k);
        const basis=[.282095,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)];
        const o=(j*size+i)*4;total+=w;
        for(let q=0;q<9;q++)for(let r=0;r<3;r++)c[q][r]+=px[o+r]*basis[q]*w;
      }
    }
    const K=[.886227,1.023328,1.023328,1.023328,.858086,.858086,.247708,.858086,.429043];
    return c.map((v,q)=>v.map(n=>n*4*Math.PI/total*K[q]));
  }
  function filter(source) {
    glx.state.lost();gl.bindTexture(gl.TEXTURE_CUBE_MAP,source.id);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    const out=cube(ENV_SIZE);
    for(let m=0;m<ENV_MIPS;m++)each(out,m,(t,f)=>p.fil.run(t,{uFace:f,uSrc:source,uRough:m/(ENV_MIPS-1),uSize:source.w}));
    return out;
  }
  // Call between glx.begin() and glx.end().
  // tint: colour of the sun on top of what the air does to it.
  function light(name,azimuth,elevation,tint=[1,1,1]) {
    if(!lit){const t=glx.target(T),m=glx.target(M);p.t.run(t);p.m.run(m,{uT:T});t.dispose();m.dispose();lit=true;}
    const az=azimuth*RAD,up=elevation*RAD;
    const dir=[Math.sin(az)*Math.cos(up),Math.sin(up),-Math.cos(az)*Math.cos(up)];
    const old=views[name],v=views[name]={name,az,up,dir,color:sunlight(up).map((v,i)=>v*tint[i]),sky:old?.sky||glx.texture({w:768,h:384,format:'rgba16f',repeat:true})};
    if(!old){const t=glx.target(v.sky);p.v.run(t,{uT:T,uM:M,uUp:up});t.dispose();}
    apply(v);frame.upload();
    const raw=cube(256);
    each(raw,0,(t,f)=>p.cap.run(t,{uFace:f,uSky:v.sky,uClouds:clouds,uCloudy:cloudy}));
    old?.env.dispose();v.env=filter(raw);v.sh=harmonics(raw);raw.dispose();
    return v;
  }
  function apply(v) {
    frame.put('uSun',...v.dir,frame.data[frame.at.uSun+3]);frame.put('uSunC',...v.color,0);
    frame.put('uAir',v.az,SUN*LIFT,ENV_MIPS-1,-.6);
    if(v.sh)v.sh.forEach((c,i)=>frame.put('uSH',c[0]*1.18,c[1]*1.18,c[2]*1.18,0,i));
  }
  return {light,apply,filter,harmonics,cube,each,views,
    // A panorama around the sun: rgb = sqrt(light / gain), alpha = cover. Set it before light().
    setClouds(t,gain=1){clouds=t;cloudy=[1,gain,0,0];},
    set clouds(t){clouds=t;cloudy=[1,1,0,0];},
    blend(a,b,k,out){for(let m=0;m<ENV_MIPS;m++)each(out,m,(t,f)=>p.mix.run(t,{uFace:f,uA:a,uB:b,uK:k,uLod:m}));},
    draw(target,v){
      glx.state.cap('DEPTH_TEST',true);gl.depthFunc(gl.LEQUAL);
      p.show.run(target,{uSky:v.sky,uClouds:clouds,uCloudy:cloudy});
      glx.state.cap('DEPTH_TEST',false);
    },
    passes:p};
}
