// Screen passes, in the order they run.
import {COMMON,SKY,SHADOW} from './glsl.mjs';

const IN='in vec2 vUv;out vec4 o;\n';
// Distance along the view axis, in metres. uJit.zw come from the projection.
const DEPTH=/* glsl */`
float metres(float z){return uJit.z/(z*2.-1.-uJit.w);}
vec3 rrViewPos(vec2 uv,float w){return vec3((uv*2.-1.+uMisc[1].zw)*uMisc[1].xy*w,-w);}
vec2 rrViewUv(vec3 p){return (p.xy/(-p.z)/uMisc[1].xy-uMisc[1].zw)*.5+.5;}
`;

// Half-resolution distance, alternating nearest and farthest of each 2x2 so
// thin things survive and gaps between leaves stay open.
export const HALF=COMMON+DEPTH+IN+/* glsl */`
uniform highp sampler2D uZ;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),q=p*2,m=textureSize(uZ,0)-1;
  vec4 d=vec4(texelFetch(uZ,min(q,m),0).r,texelFetch(uZ,min(q+ivec2(1,0),m),0).r,texelFetch(uZ,min(q+ivec2(0,1),m),0).r,texelFetch(uZ,min(q+1,m),0).r);
  float z=((p.x+p.y)&1)==0?min(min(d.x,d.y),min(d.z,d.w)):max(max(d.x,d.y),max(d.z,d.w));
  o=vec4(z>=1.?6e4:metres(z));
}`;

// Ground-truth ambient occlusion, screen-space contact shadows, and the share
// of the view ray that the sun reaches (for light shafts in the mist).
export const OCCLUDE=COMMON+DEPTH+SHADOW+SKY+IN+/* glsl */`
uniform highp sampler2D uH;uniform sampler2D uN;
void main(){
  float w=texture(uH,vUv).r,noise=rrNoiseAt(gl_FragCoord.xy),noise2=rrNoiseAt(gl_FragCoord.yx+31.7);
  vec2 size=vec2(textureSize(uH,0));bool sky=w>5e4;
  vec3 from=uEye.xyz,dirV=rrViewPos(vUv,1.),dir=dirV*mat3(uViewM);
  float ao=1.,contact=1.;
  if(!sky){
    vec3 p=rrViewPos(vUv,w),v=normalize(-p);
    vec3 n=normalize(mat3(uViewM)*rrUnoct(texture(uN,vUv).xy));
    p*=1.-.0015;
    float radius=uMisc[0].x*(1.+w*.012),px=clamp(radius/(w*uMisc[1].y)*.5*size.y,3.,52.),sum=0.;
    if(w<260.){
      for(int s=0;s<AO_SLICES;s++){
        float phi=(float(s)+noise)*RRPI/float(AO_SLICES);vec2 d=vec2(cos(phi),sin(phi));
        vec3 dv=vec3(d,0.),od=dv-v*dot(dv,v),ax=cross(dv,v);
        vec3 pn=n-ax*(dot(n,ax)/max(dot(ax,ax),1e-5));float pl=length(pn);
        float sg=sign(dot(od,pn)),cn=clamp(dot(pn,v)/max(pl,1e-5),-1.,1.),g=sg*acos(cn);
        for(int side=0;side<2;side++){
          float sd=side==0?-1.:1.,low=cos(g+sd*1.5707963),h=low;
          for(int j=0;j<AO_STEPS;j++){
            float f=(float(j)+noise2)/float(AO_STEPS);f=f*f+1.4/px;
            vec2 u=vUv+sd*d*f*px/size;float z=textureLod(uH,u,0.).r;
            vec3 q=rrViewPos(u,z)-p;float l=length(q),c=dot(q,v)/l;
            h=max(h,mix(c,low,saturate(l*l/(radius*radius)*1.15-.15)));
          }
          float a=sd*acos(clamp(h,-1.,1.));a=g+clamp(a-g,-1.5707963,1.5707963);
          sum+=pl*(cn+2.*a*sin(g)-cos(2.*a-g))*.25;
        }
      }
      ao=mix(saturate(sum/float(AO_SLICES)),1.,smoothstep(160.,260.,w));
    }
    // March a short way towards the sun for the fine contact the maps miss.
    vec3 l=normalize(mat3(uViewM)*uSun.xyz);
    if(dot(n,l)>-.1&&w<70.){
      float len=uMisc[0].y*(1.+w*.05),thick=.05+w*.012;p+=n*(.004+w*.0016);
      for(int j=0;j<CONTACT_STEPS;j++){
        float f=(float(j)+.35+noise)/float(CONTACT_STEPS);vec3 q=p+l*len*f*f;vec2 u=rrViewUv(q);
        if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;
        float gap=-q.z-textureLod(uH,u,0.).r;
        if(gap>.003+w*.0012&&gap<thick){contact=smoothstep(.55,1.,f);break;}
      }
      contact=mix(contact,1.,smoothstep(45.,70.,w));
    }
  }
  // Where along this ray does sunlight get through the trees?
  float reach=min(w*length(dirV),130.),lit=0.,all=1e-4,was=0.;vec3 ray=normalize(dir);
  for(int j=0;j<SHAFT_STEPS;j++){
    float f=(float(j)+noise)/float(SHAFT_STEPS),t=reach*f*sqrt(f),k=(t-was+.05)*rrMistAt(from+ray*t);was=t;
    lit+=k*rrShadowTap(from+ray*t);all+=k;
  }
  o=vec4(ao,contact,lit/all,1.);
}`;

export const SOFTEN=COMMON+IN+/* glsl */`
uniform sampler2D uO;uniform highp sampler2D uH;
void main(){
  vec2 px=1./vec2(textureSize(uH,0));float w=texture(uH,vUv).r,sum=1.,turn=rrNoiseAt(gl_FragCoord.xy+7.)*1.5707963;
  vec4 c=texture(uO,vUv);vec2 cs=vec2(cos(turn),sin(turn));
  for(int i=0;i<8;i++){
    float a=float(i)*.7853982,r=i%2==0?1.25:2.4;vec2 d=vec2(cos(a),sin(a))*r;d=vec2(d.x*cs.x-d.y*cs.y,d.x*cs.y+d.y*cs.x);
    vec2 u=vUv+d*px;float z=textureLod(uH,u,0.).r,k=max(0.,1.-abs(z-w)/(.02*w+.03));
    c+=textureLod(uO,u,0.)*k;sum+=k;
  }
  o=c/sum;
}`;

// Light that enters skin comes out a little further on, red the furthest. Run once across and once down over a
// portrait, after Jimenez and others, Separable Subsurface Scattering. A 1 beside the normal marks skin.
const SEEP=((n,range,strength,reach)=>{
  const at=Array.from({length:n},(_,i)=>{const o=-range+2*range*i/(n-1);return Math.sign(o)*o*o/range;});
  const spread=r=>reach.map(k=>[[.100,.0484],[.118,.187],[.113,.567],[.358,1.99],[.078,7.41]].reduce((s,[w,v])=>s+w*Math.exp(-((r/(.001+k))**2)/(2*v))/(2*Math.PI*v),0));
  const list=at.map((o,i)=>[...spread(o).map(w=>w*((i?o-at[i-1]:0)+(i<n-1?at[i+1]-o:0))/2),o/range]),mid=list.splice((n-1)/2,1)[0];list.unshift(mid);
  for(let c=0;c<3;c++){const sum=list.reduce((s,k)=>s+k[c],0);list.forEach((k,i)=>{k[c]=k[c]/sum*strength[c]+(i?0:1-strength[c]);});}
  return {n,text:list.map(k=>'vec4('+k.map(x=>x.toFixed(6)).join()+')').join()};
})(19,2.6,[.82,.62,.48],[1,.42,.26]);
export const SKIN=COMMON+DEPTH+IN+/* glsl */`
uniform sampler2D uC;uniform highp sampler2D uZ;uniform sampler2D uN;uniform vec3 uAxis;
const vec4 K[${SEEP.n}]=vec4[${SEEP.n}](${SEEP.text});
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(uC,0)-1;vec3 c=texelFetch(uC,p,0).rgb,sum=c*K[0].rgb;
  if(texelFetch(uN,p,0).a<.9){o=vec4(c,1.);return;}
  float w=metres(texelFetch(uZ,p,0).r);vec2 far=uAxis.xy*uAxis.z/(w*uMisc[1].xy)*.5*vec2(m+1);
  for(int i=1;i<${SEEP.n};i++){
    ivec2 q=clamp(p+ivec2(round(far*K[i].w)),ivec2(0),m);
    float k=texelFetch(uN,q,0).a>.9?saturate(1.4-abs(metres(texelFetch(uZ,q,0).r)-w)/uAxis.z):0.;
    sum+=mix(c,texelFetch(uC,q,0).rgb,k)*K[i].rgb;
  }
  o=vec4(sum,1.);
}`;

export const COMPOSITE=COMMON+DEPTH+SKY+IN+/* glsl */`
uniform sampler2D uD;uniform sampler2D uI;uniform highp sampler2D uZ;uniform sampler2D uO;uniform highp sampler2D uH;uniform sampler2D uN;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);float z=texelFetch(uZ,p,0).r;bool sky=z>=1.;
  vec3 direct=texelFetch(uD,p,0).rgb,indirect=texelFetch(uI,p,0).rgb;
  float w=sky?6e4:metres(z);
  // Upsample the half-resolution terms without bleeding across edges.
  vec2 hs=vec2(textureSize(uH,0)),b=vUv*hs-.5,f=fract(b);ivec2 q=ivec2(floor(b)),m=ivec2(hs)-1;
  vec4 occ=vec4(0.);float all=0.;
  for(int i=0;i<4;i++){
    ivec2 d=ivec2(i&1,i>>1),t=clamp(q+d,ivec2(0),m);
    float k=(d.x==0?1.-f.x:f.x)*(d.y==0?1.-f.y:f.y)+.01,h=texelFetch(uH,t,0).r;
    k*=1./(.0005+abs(h-w)/(w+.01));occ+=texelFetch(uO,t,0)*k;all+=k;
  }
  occ/=all;
  vec3 c=direct;
  if(!sky){
    vec4 n=texelFetch(uN,p,0);float shut=pow(occ.r,1.15);
    c=n.a>.9?direct*n.b*mix(.25,1.,occ.g)*mix(.6,1.,shut)+indirect*shut:direct*occ.g+indirect*shut;
    vec4 a=uIVP*vec4(vUv*2.-1.,z*2.-1.,1.);vec3 to=a.xyz/a.w,T,S;
    rrAir(uEye.xyz,to,occ.b,T,S);c=c*T+S;
  }else{
    // Mist still lies in front of the horizon.
    vec4 a=uIVP*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye.xyz);
    vec3 e=uEye.xyz+d*5200.;float near=rrMist(uEye.xyz,uEye.xyz+d*2600.,2600.),bank=rrBank(uEye.xyz,e,5200.),mist=exp(-min(near+bank,12.)),s=dot(d,uSun.xyz);
    c=c*mist+(uMistC.rgb+uSunC.rgb*occ.b*mix(1.,uMisc[4].y,bank/(near+bank+1e-5))*(.6*rrPhase(s,uHaze.w)+.4*rrPhase(s,.1)))*(1.-mist);
    c+=uSunC.rgb*vec3(1.,.92,.74)*uMistC.a*rrPhase(s,.55)*occ.b*(1.-smoothstep(.70,.97,occ.b));
  }
  o=vec4(min(c,vec3(400.)),1.);
}`;

const TONE=/* glsl */`
// One broken value in a picture that feeds the next one would spread and never
// leave. Tested on the bits, since fast shader maths may skip isnan.
vec3 sane(vec3 c){return any(equal(floatBitsToUint(c)&0x7f800000u,uvec3(0x7f800000u)))?vec3(0.):c;}
vec3 squash(vec3 c){return c/(1.+rrLuma(c));}
vec3 expand(vec3 c){return c/max(1.-rrLuma(c),.0025);}
vec3 ycc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 rgb(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
`;
// How far out of focus something is, in pixels of the half-size blur image.
const LENS=/* glsl */`
uniform vec3 uLens; // focus distance, sharp range, strength
float lens(float z){
  float w=z>=1.?1e4:metres(z),d=w-uLens.x;
  return clamp((d/w-sign(d)*min(abs(d)/w,uLens.y))*uLens.z,-uLens.z*.35,uLens.z);
}
float soft(float z){return uLens.z>0.?smoothstep(.4,1.8,abs(lens(z))):0.;}
`;
// Temporal anti-aliasing. Gathers jittered frames along each pixel's motion,
// at full output resolution even when the scene is drawn smaller.
export const TEMPORAL=COMMON+DEPTH+TONE+IN+LENS+/* glsl */`
uniform sampler2D uC;uniform sampler2D uVel;uniform highp sampler2D uZ;uniform sampler2D uPast;uniform highp sampler2D uPastZ;uniform float uKeep;uniform vec2 uOut;
vec3 past(vec2 uv){ // Catmull-Rom in five taps
  vec2 s=uOut,p=uv*s,c=floor(p-.5)+.5,f=p-c,f2=f*f,f3=f2*f;
  vec2 a=-.5*f3+f2-.5*f,b=1.5*f3-2.5*f2+1.,d=-1.5*f3+2.*f2+.5*f,e=.5*f3-.5*f2,g=b+d;
  vec2 u0=(c-1.)/s,u1=(c+d/g)/s,u2=(c+2.)/s;
  vec4 r=vec4(textureLod(uPast,vec2(u1.x,u0.y),0.).rgb,1.)*g.x*a.y+vec4(textureLod(uPast,vec2(u0.x,u1.y),0.).rgb,1.)*a.x*g.y+
    vec4(textureLod(uPast,u1,0.).rgb,1.)*g.x*g.y+vec4(textureLod(uPast,vec2(u2.x,u1.y),0.).rgb,1.)*e.x*g.y+vec4(textureLod(uPast,vec2(u1.x,u2.y),0.).rgb,1.)*g.x*e.y;
  return max(r.rgb/r.a,vec3(0.));
}
void main(){
  vec2 size=vec2(textureSize(uC,0)),at=vUv*size+uJit.xy*size*.5;ivec2 c=ivec2(floor(at)),m=ivec2(size)-1;
  vec3 sum=vec3(0.),m1=vec3(0.),m2=vec3(0.),lo=vec3(1e9),hi=vec3(-1e9);float all=0.,near=2.,best=0.,thin=1.,blurred=0.,sharpest=1.,softest=0.;ivec2 pick=c;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    ivec2 t=clamp(c+ivec2(x,y),ivec2(0),m);vec4 raw=texelFetch(uC,t,0);vec3 s=ycc(squash(sane(raw.rgb)));thin=min(thin,raw.a);
    vec2 d=vec2(t)+.5-at;float k=exp(-2.1*dot(d,d));
    sum+=s*k;all+=k;best=max(best,k);m1+=s;m2+=s*s;lo=min(lo,s);hi=max(hi,s);
    float z=texelFetch(uZ,t,0).r;if(z<near){near=z;pick=t;}
    float f=soft(z);blurred+=f*k;sharpest=min(sharpest,f);softest=max(softest,f); // share of the pixel that lies out of focus
  }
  blurred/=all;
  vec3 now=sum/all,mean=m1/9.,dev=sqrt(max(m2/9.-mean*mean,vec3(0.)));
  vec2 vel=texelFetch(uVel,pick,0).xy,uv=vUv-vel;
  float speed=length(vel*uOut);
  if(uKeep<.5||uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){o=vec4(expand(rgb(now)),blurred);return;}
  // What stood here a frame ago was well in front of this surface: the memory shows something else. The neighbours help until there is a new one.
  float here=near>=1.?5e4:metres(near),there=textureLod(uPastZ,uv,0.).r;
  if((there>=1.?6e4:metres(there))<here*.92-.1){o=vec4(expand(rgb(mix(now,mean,.6))),blurred);return;}
  vec3 old=ycc(squash(sane(past(uv))));
  float g=mix(1.35,.95,saturate(speed/18.));
  vec3 a=max(mean-dev*g,min(lo,now)),b=min(mean+dev*g,max(hi,now)),mid=.5*(a+b),half_=.5*(b-a)+1e-4,off=(old-mid)/half_;
  float over=max(max(abs(off.x),abs(off.y)),abs(off.z));
  if(over>1.)old=mid+(old-mid)/over;
  float blend=mix(.075,.15,saturate(speed/40.));
  // What shows between the spokes of a wheel, or beside something that moves on its own, has no history here.
  vec2 own=texelFetch(uVel,clamp(c,ivec2(0),m),0).xy;float slip=length((own-vel)*uOut),was=textureLod(uPast,uv,0.).a;
  // Hold still where brightness flickers, move on where history was wrong.
  float flick=abs(now.x-old.x)/max(max(now.x,old.x),.08);blend*=mix(1.,.55,saturate(1.-flick*2.));
  blend=mix(blend,.28,saturate(over-1.5)*.5);
  blend=mix(blend,.34,(1.-thin)*.8); // dust and leaves carry no motion vectors
  blend=max(blend,.30*max(smoothstep(1.5,6.,slip),smoothstep(.4,.7,abs(was-blurred))));
  blend*=mix(1.,saturate(best*1.4+.12),step(size.x+1.,uOut.x));
  o=vec4(expand(rgb(mix(old,now,blend))),mix(clamp(was,sharpest,softest),blurred,max(blend,.1)));
}`;

// Depth of field for the character gallery.
// Sharp pixels are kept out of the blur, or every outline would grow a dark rim.
export const CIRCLE=COMMON+DEPTH+IN+LENS+/* glsl */`
uniform sampler2D uC;uniform highp sampler2D uZ;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy)*2,m=textureSize(uC,0)-1;vec2 zs=vec2(textureSize(uZ,0))/vec2(m+1);
  vec3 sum=vec3(0.);float all=0.,far=0.;
  for(int i=0;i<4;i++){
    ivec2 q=min(p+ivec2(i&1,i>>1),m);vec4 s=texelFetch(uC,q,0);
    float c=lens(texelFetch(uZ,ivec2((vec2(q)+.5)*zs),0).r),k=s.a*s.a+.002;
    sum+=min(s.rgb,vec3(30.))*k;all+=k;if(abs(c)>abs(far))far=c;
  }
  o=vec4(sum/all,far);
}`;
export const BOKEH=COMMON+IN+/* glsl */`
uniform sampler2D uC;
void main(){
  vec2 px=1./vec2(textureSize(uC,0));vec4 c=texture(uC,vUv);vec3 sum=c.rgb;float all=1.,me=abs(c.a),turn=rrNoiseAt(gl_FragCoord.xy)*6.2831853;
  for(int i=1;i<56;i++){
    float f=float(i)/56.,r=sqrt(f)*13.,a=float(i)*2.39996323+turn;
    vec4 s=textureLod(uC,vUv+vec2(cos(a),sin(a))*r*px,0.);float k=s.a>c.a?min(abs(s.a),max(me*2.,0.)):abs(s.a);
    float use=smoothstep(r-1.,r+1.,k);
    vec3 v=mix(sum/all,s.rgb*(1.+.25*smoothstep(2.,8.,rrLuma(s.rgb))),use);sum+=v;all+=1.;
  }
  o=vec4(sum/all,c.a);
}`;
export const FOCUS=COMMON+IN+/* glsl */`
uniform sampler2D uC;uniform sampler2D uB;
void main(){
  // Smooth out the noise of the gather while bringing it back to full size.
  vec2 px=1.15/vec2(textureSize(uB,0));vec4 b=texture(uB,vUv)*2.;
  for(int i=0;i<8;i++){float a=float(i)*.7853982;vec4 s=texture(uB,vUv+vec2(cos(a),sin(a))*px*(i%2==0?1.:1.9));b+=s*(i%2==0?1.25:.75);}
  b/=10.;vec4 c=texture(uC,vUv);
  o=vec4(mix(c.rgb,b.rgb,c.a*c.a*(1.5-.5*c.a)),1.);
}`;

// The part of the motion that the film shows. A camera that rides along would smear the whole picture, so most
// of its turning is taken out, the middle of the view and everything far away stay sharp, and only the rim and the
// ground right under the lens streak by. Riders keep a share of their own motion.
export const STREAK=COMMON+DEPTH+IN+/* glsl */`
uniform sampler2D uVel;uniform highp sampler2D uZ;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);vec2 v=texelFetch(uVel,p,0).xy;float z=texelFetch(uZ,p,0).r,w=z>=1.?6e4:metres(z);
  float reach=1.-smoothstep(8.,17.,w);
  if(reach<=0.){o=vec4(0.,0.,0.,1.);return;}
  vec3 ray=rrViewPos(vUv,1.)*mat3(uViewM);
  vec4 far=uVPp*vec4(ray,0.),here=uVPp*vec4(uEye.xyz+ray*w,1.);
  vec2 turn=vUv-(far.xy/far.w*.5+.5),still=vUv-(here.xy/here.w*.5+.5);
  float own=smoothstep(.0015,.005,length(v-still)),rim=max(smoothstep(.58,.98,abs(vUv.x*2.-1.)),smoothstep(3.6,1.9,w));
  o=vec4(mix((still-turn*.8)*mix(.26,1.,rim),v*.45,own)*reach,0.,1.);
}`;
// Motion blur along it: strongest motion per tile, spread to
// neighbours, then a depth-aware gather.
export const TILES=COMMON+IN+/* glsl */`
uniform sampler2D uVel;uniform vec4 uShut; // shutter xy in output pixels, longest
uniform vec2 uGrid;
void main(){
  ivec2 size=textureSize(uVel,0);vec2 cell=vec2(size)/uGrid,from=floor(gl_FragCoord.xy)*cell;vec2 best=vec2(0.);float far=-1.;
  for(int y=0;y<8;y++)for(int x=0;x<8;x++){
    vec2 v=texelFetch(uVel,min(ivec2(from+(vec2(x,y)+.5)*cell/8.),size-1),0).xy*uShut.xy;float d=dot(v,v);if(d>far){far=d;best=v;}
  }
  float l=length(best);o=vec4(l>uShut.z?best*uShut.z/l:best,0.,1.);
}`;
export const SPREAD=IN+/* glsl */`
uniform sampler2D uT;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(uT,0)-1;vec2 best=vec2(0.);float far=-1.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 v=texelFetch(uT,clamp(p+ivec2(x,y),ivec2(0),m),0).xy;float d=dot(v,v);
    // A diagonal tile only matters if it moves towards this one.
    if(x!=0&&y!=0&&abs(dot(normalize(v+1e-5),normalize(vec2(x,y))))<.6)continue;
    if(d>far){far=d;best=v;}
  }
  o=vec4(best,0.,1.);
}`;
export const BLUR=COMMON+DEPTH+IN+/* glsl */`
uniform sampler2D uC;uniform sampler2D uVel;uniform highp sampler2D uZ;uniform sampler2D uT;uniform vec4 uShut;uniform vec2 uOut;
float dist(vec2 u){float z=textureLod(uZ,u,0.).r;return z>=1.?6e4:metres(z);}
vec2 velo(vec2 u){vec2 v=textureLod(uVel,u,0.).xy*uShut.xy;float l=length(v);return l>uShut.z?v*uShut.z/l:v;}
void main(){
  vec3 c=texture(uC,vUv).rgb;float n=mix(.5,rrHash(gl_FragCoord.xy+mod(uFrame,61.)*7.3),.5);
  vec2 wobble=(vec2(n,rrNoiseAt(gl_FragCoord.yx+11.))-.5)*.5/vec2(textureSize(uT,0));
  vec2 vm=texture(uT,vUv+wobble).xy;float lm=length(vm);
  if(lm<.75){o=vec4(c,1.);return;}
  vec2 vc=velo(vUv);float lc=length(vc),z=dist(vUv);
  vec2 dm=vm/lm,dc=lc>.5?vc/lc:dm;
  float all=float(BLUR_TAPS)/(40.*max(lc,.5))+.02;vec3 sum=c*all;
  for(int i=0;i<BLUR_TAPS;i++){
    float t=mix(-1.,1.,(float(i)+n)/float(BLUR_TAPS))*.5;bool own=(i&1)==1;
    vec2 d=own?dc:dm;float r=abs(t)*lm;vec2 u=vUv+d*t*lm/uOut;
    float zs=dist(u);vec2 vs=velo(u);float ls=length(vs),k=.012*min(z,zs)+.02;
    float front=saturate(1.-(zs-z)/k),back=saturate(1.-(z-zs)/k);
    float wa=abs(dot(ls>.5?vs/ls:d,d)),wb=abs(dot(dc,d)),half_s=ls*.5,half_c=lc*.5;
    float w=front*saturate(1.-r/max(half_s,.5))*wa+back*saturate(1.-r/max(half_c,.5))*wb+
      (1.-smoothstep(.95*half_s,1.05*half_s+.01,r))*(1.-smoothstep(.95*half_c,1.05*half_c+.01,r))*max(wa,wb)*2.;
    sum+=textureLod(uC,u,0.).rgb*w;all+=w;
  }
  o=vec4(sum/all,1.);
}`;

export const DOWN=COMMON+IN+/* glsl */`
uniform sampler2D uC;uniform float uFirst;
vec3 t(vec2 d){return min(texture(uC,vUv+d/vec2(textureSize(uC,0))).rgb,vec3(120.));}
vec4 k(vec3 c){float w=uFirst>.5?1./(1.+rrLuma(c)):1.;return vec4(c*w,w);}
void main(){
  vec3 a=t(vec2(-2,2)),b=t(vec2(0,2)),c=t(vec2(2,2)),d=t(vec2(-2,0)),e=t(vec2(0)),f=t(vec2(2,0)),g=t(vec2(-2,-2)),h=t(vec2(0,-2)),i=t(vec2(2,-2));
  vec3 j=t(vec2(-1,1)),l=t(vec2(1,1)),m=t(vec2(-1,-1)),n=t(vec2(1,-1));
  vec4 s=k((j+l+m+n)*.25)*.5+k((a+b+d+e)*.25)*.125+k((b+c+e+f)*.25)*.125+k((d+e+g+h)*.25)*.125+k((e+f+h+i)*.25)*.125;
  o=vec4(s.rgb/s.a,1.);
}`;
export const UP=IN+/* glsl */`
uniform sampler2D uC;uniform sampler2D uBase;uniform float uK;
void main(){
  vec2 d=1./vec2(textureSize(uC,0));vec3 s=texture(uC,vUv).rgb*4.;
  s+=(texture(uC,vUv+vec2(d.x,0)).rgb+texture(uC,vUv-vec2(d.x,0)).rgb+texture(uC,vUv+vec2(0,d.y)).rgb+texture(uC,vUv-vec2(0,d.y)).rgb)*2.;
  s+=texture(uC,vUv+d).rgb+texture(uC,vUv-d).rgb+texture(uC,vUv+vec2(d.x,-d.y)).rgb+texture(uC,vUv+vec2(-d.x,d.y)).rgb;
  o=vec4(mix(texture(uBase,vUv).rgb,s/16.,uK),1.);
}`;
// Eye adaptation, kept within half a stop so the look stays consistent.
export const ADAPT=COMMON+IN+/* glsl */`
uniform sampler2D uC;uniform sampler2D uWas;uniform float uRate;uniform float uKey;uniform vec2 uRange;
void main(){
  float s=0.,k=0.;
  for(int y=0;y<8;y++)for(int x=0;x<8;x++){
    vec2 u=(vec2(x,y)+.5)/8.;float w=exp(-3.*dot(u-.5,u-.5));s+=w*log2(max(rrLuma(textureLod(uC,u,0.).rgb),1e-3));k+=w;
  }
  float want=clamp(uKey/exp2(s/k),uRange.x,uRange.y),was=texelFetch(uWas,ivec2(0),0).r;
  o=vec4(was>uRange.x*.5&&was<uRange.y*2.?mix(was,want,uRate):want);
}`;

export const FINISH_=COMMON+IN+/* glsl */`
uniform sampler2D uC;uniform sampler2D uBloom;uniform sampler2D uExp;uniform vec4 uLook; // bloom, sharpen, vignette, grain
uniform vec2 uFrom;uniform float uHue;
const mat3 AI=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777);
const mat3 AO=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
vec3 film(vec3 c){c=AI*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(AO*c,0.,1.);}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));}
vec3 tap(ivec2 p){return texelFetch(uC,clamp(p,ivec2(0),textureSize(uC,0)-1),0).rgb;}
void main(){
  ivec2 p=ivec2(vUv*vec2(textureSize(uC,0)));float ev=texelFetch(uExp,ivec2(0),0).r;
  vec3 c=tap(p),n=tap(p+ivec2(0,1)),s=tap(p-ivec2(0,1)),e=tap(p+ivec2(1,0)),w=tap(p-ivec2(1,0));
  // Contrast-limited sharpening, done where values are bounded.
  vec3 a=c/(1.+c),b=n/(1.+n),d=s/(1.+s),f=e/(1.+e),g=w/(1.+w);
  vec3 lo=min(a,min(min(b,d),min(f,g))),hi=max(a,max(max(b,d),max(f,g)));
  vec3 amt=sqrt(saturate(min(lo,1.-hi)/max(hi,1e-4)))*(-1./mix(9.,5.,uLook.y));
  a=saturate((a+(b+d+f+g)*amt)/(1.+4.*amt));c=a/max(1.-a,1e-3);
  c=mix(c,texture(uBloom,vUv).rgb,uLook.x)*ev;
  vec2 q=vUv-.5;c*=1.-uLook.z*smoothstep(.12,.72,dot(q,q)*1.6);
  // Warm the lights and cool the shadows a touch before the film curve.
  float l=rrLuma(c);c*=mix(vec3(.955,1.,1.07),vec3(1.035,1.,.955),smoothstep(.02,.9,l));
  // Film works on each channel by itself, which bleaches bright skin, paint and leaves. Half of the picture
  // takes the curve from its strongest channel instead and keeps its hue; only glaring light still burns out to white.
  c*=1.72;float m=max(c.r,max(c.g,c.b)),t=film(vec3(m)).g;vec3 hue=mix(c*(t/max(m,1e-4)),vec3(t),.8*smoothstep(1.4,8.,m));
  c=mix(film(c),hue,uHue*smoothstep(.2,.6,1.-min(c.r,min(c.g,c.b))/max(m,1e-4)));   // white fur and snow stay white
  l=rrLuma(c);c=max(mix(vec3(l),c,1.10),vec3(0.));
  c=srgb(c);
  // Fine grain, different every frame; also hides steps between 8-bit tones.
  uint h=(uint(gl_FragCoord.x)*1597334677u)^(uint(gl_FragCoord.y)*3812015801u)^(uint(uSun.w)*2654435769u);
  h=(h^(h>>15))*2246822519u;h=(h^(h>>13))*3266489917u;h^=h>>16;
  float gr=(float(h&65535u)+float(h>>16))/65535.-1.;c+=gr*(uLook.w*(1.-l)*.016+.6/255.);
  o=vec4(c,1.);
}`;

export const DEBUG=COMMON+DEPTH+IN+/* glsl */`
uniform sampler2D uA;uniform highp sampler2D uZ;uniform int uMode;
vec3 srgb(vec3 c){return pow(max(c,vec3(0.)),vec3(1./2.2));}
void main(){
  vec4 a=texture(uA,vUv);
  if(uMode==0)o=vec4(srgb(a.rgb/(1.+a.rgb)*1.4),1.);
  else if(uMode==1)o=vec4(rrUnoct(a.xy)*.5+.5,1.);
  else if(uMode==2)o=vec4(vec3(a.z),1.);
  else if(uMode==3)o=vec4(.5+a.xy*20.,.5,1.);
  else if(uMode==4)o=vec4(vec3(a.r),1.);
  else if(uMode==5)o=vec4(vec3(a.g),1.);
  else if(uMode==6)o=vec4(vec3(a.b),1.);
  else o=vec4(vec3(fract(log2(metres(texture(uZ,vUv).r)))),1.);
}`;
