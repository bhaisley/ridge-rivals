// Shuki and Taco. One sculpted, skinned body with a painted coat per dog; the
// fur is drawn as shells over it, with hair cards along the outline. Meshes and
// maps come from work/aaa/art/corgis (see pack.py and bake.py there).
import * as T from 'three';

const LAYERS=36,TILE=14;let SHUT=-.18; // how far the jaw swings up from the sculpted pose to close the lips
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const LOOK={
  shuki:{collar:0x0f4fd8,thread:0x9fc4ff,yaw:.80,friend:1.18,seed:3,beat:3.3,tilt:.20,social:.20,pant:1,wag:1,paw:0,size:.96,head:[1,1,1]},
  taco:{collar:0xd31a22,thread:0xffc0b4,yaw:-.52,friend:-1.16,seed:12,beat:3.9,tilt:.36,social:.20,pant:0,wag:.6,paw:1,size:.90,head:[1.05,1.0,.955]}
};

// ---- Behaviour. Everything is a pure function of time, so a frame can be
// asked for twice, and "a moment ago" gives ears, tag and coat their follow-through.
const TAU=Math.PI*2;
const hash=(n,s)=>{const x=Math.sin(n*127.1+s*311.7)*43758.5453;return x-Math.floor(x);};
const settle=a=>a<=0?0:1-Math.exp(-5.4*a)*(Math.cos(3.6*a)+1.5*Math.sin(3.6*a)); // eases in, slightly past, and back
// One moment somewhere in every window of time: seconds since it began.
const since=(t,every,seed,chance=1)=>{const i=Math.floor(t/every);return hash(i,seed+.5)>chance?-1:t-(i+hash(i,seed)*.5)*every;};
const pulse=(a,up,hold,down)=>a<=0?0:a<up?smooth(0,up,a):a<up+hold?1:1-smooth(0,down,a-up-hold);
const flick=a=>a<=0||a>.7?0:.85*Math.sin(a*25)*Math.exp(-a*7.5)*smooth(.7,.5,a);
const CHANNELS=()=>({yaw:0,pitch:0,roll:0,eye:1,perk:0,pant:0,gx:0,gy:0,blink:0,jaw:0,breath:0,earL:0,earR:0,tail:0,hips:0,paw:0,side:1,bow:0,sway:0,lick:0});

// Each few seconds a pup has a new idea: greet the camera, tilt at a sound,
// check on the other pup, or look round the yard.
function mood(n,d,o) {
  const r=n<1?.5:hash(n,d.seed),q=hash(n,d.seed+3),s=q<.5?-1:1;
  o.eye=1;o.yaw=(hash(n,d.seed+5)-.5)*.16;o.pitch=(hash(n,d.seed+7)-.5)*.08;o.roll=(q-.5)*.12;o.perk=.35;o.pant=d.pant;
  if(r<d.tilt){o.roll=s*(.20+.13*hash(n,d.seed+9));o.pitch+=.03;o.perk=1;o.pant=0;}
  else if(r>1-d.social){o.eye=0;o.yaw=d.friend;o.pitch=.02;o.roll=Math.sign(d.friend)*.09;o.perk=.75;o.pant*=.7;}
  else if(r>.90-d.social){o.eye=.35;o.yaw=(q-.5)*1.1;o.pitch=-.06+.24*hash(n,d.seed+11);o.perk=.9;o.pant*=.35;}
}
const A=CHANNELS(),B=CHANNELS();
function mind(t,d,o) {
  const n=Math.floor(t/d.beat),a=t-n*d.beat;mood(n-1,d,A);mood(n,d,B);
  const k=settle(a/1.05),lead=settle(a/.32),late=settle((a-.12)/1.10);
  o.eye=mix(A.eye,B.eye,clamp(k));
  o.yaw=mix(A.yaw,B.yaw,k)+.022*Math.sin(t*.83+d.seed)+.012*Math.sin(t*1.91);
  o.pitch=mix(A.pitch,B.pitch,k)+.016*Math.sin(t*1.13+d.seed*2);
  o.roll=mix(A.roll,B.roll,late)+.022*Math.sin(t*.67+d.seed);
  o.perk=mix(A.perk,B.perk,settle(a/.42));o.pant=clamp(mix(A.pant,B.pant,smooth(.05,.55,a)));
  // Eyes arrive first, then dart about a little.
  const dart=Math.floor(t*1.15+d.seed),j=smooth(0,.07,t*1.15+d.seed-dart);
  o.gx=clamp((mix(A.yaw*(1-A.eye*.6),B.yaw*(1-B.eye*.6),lead)-mix(A.yaw*(1-A.eye*.6),B.yaw*(1-B.eye*.6),k))*.8,-.34,.34)+mix(hash(dart-1,d.seed+21)-.5,hash(dart,d.seed+21)-.5,j)*.09;
  o.gy=mix(hash(dart-1,d.seed+23)-.5,hash(dart,d.seed+23)-.5,j)*.06;
  // Blinks come on their own, and with most turns of the head.
  const b=since(t,2.7,d.seed+31),c=since(t,7.3,d.seed+33,.6);
  o.blink=Math.max(pulse(b,.075,.03,.17),pulse(c,.07,.02,.13),pulse(c-.28,.07,.03,.16),hash(n,d.seed+35)<.7?pulse(a-.06,.08,.03,.18):0);
  // Panting: jaw, tongue and ribs go together. Otherwise slow breaths.
  const puff=Math.sin(t*TAU*2.7+.7*Math.sin(t*.9)),slow=Math.sin(t*TAU*.31+d.seed);
  o.breath=mix(slow,puff*.45+slow*.3,o.pant);o.jaw=o.pant*(.075+.040*puff+.02*Math.sin(t*.7));
  o.lick=puff*o.pant;
  o.earL=flick(since(t,5.9,d.seed+41,.8))+.6*flick(since(t,8.3,d.seed+43,.6));o.earR=flick(since(t,6.7,d.seed+45,.8))+.6*flick(since(t,9.1,d.seed+47,.5));
  // The tail takes the whole behind with it.
  const glad=d.wag*(.40+.60*smooth(-.35,.7,Math.sin(t*.47+d.seed)+.5*Math.sin(t*1.07)))*mix(.75,1.15,1-o.eye);
  o.tail=glad*Math.sin(t*TAU*2.45+.8*Math.sin(t*.6));o.hips=glad*Math.sin(t*TAU*2.45+.8*Math.sin(t*.6)-.7);
  o.sway=Math.sin(t*.53+d.seed)*.6+Math.sin(t*.91+d.seed*3)*.4;
  // Taco asks for a paw; Shuki drops into a small play bow.
  const w=11.5,p=since(t+3,w,d.seed+51,.9);o.side=hash(Math.floor((t+3)/w),d.seed+53)<.5?-1:1;
  o.paw=d.paw*pulse(p,.42,1.5,.46)*(1+.05*Math.sin(p*9));o.bow=(1-d.paw)*pulse(since(t+1,14,d.seed+55,.85),.38,.75,.55);
}

const bones=n=>/* glsl */`uniform mat4 uBones[${n*2}];in vec4 aBoneI;in vec4 aBoneW;
mat4 pupBone(float was){mat4 b=mat4(0.);int o=was<.5?0:${n};for(int i=0;i<4;i++)b+=uBones[int(aBoneI[i]+.5)+o]*aBoneW[i];return b;}
`;
const MOVE=/* glsl */`mat4 B=pupBone(was);p=(B*vec4(p,1.)).xyz;n=normalize(mat3(B)*n);
`;

// Strand field: R how tall the hair is at this point, G which hair it is,
// BA the way to the middle of its lock. Coarser mips keep their contrast, so
// the coat still looks like hair from across the yard.
function strandMap() {
  const N=512,CELLS=112,LOCKS=23,data=new Uint8Array(N*N*4);
  let seed=90210;const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  const hair=Array.from({length:CELLS*CELLS},()=>[random(),random(),.36+.64*random()**.70,random(),.80+.45*random()]);
  const lock=Array.from({length:LOCKS*LOCKS},()=>[random(),random(),random()]);
  const wrap=(i,n)=>((i%n)+n)%n;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/N*CELLS,v=y/N*CELLS,i=Math.floor(u),j=Math.floor(v);let best=.06,id=.5;
    for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
      const h=hair[wrap(j+b,CELLS)*CELLS+wrap(i+a,CELLS)],d=Math.hypot(i+a+h[0]-u,j+b+h[1]-v)/h[4],t=h[2]*(1-Math.min(1,d)**1.35);
      if(t>best){best=t;id=h[3];}
    }
    const p=x/N*LOCKS,q=y/N*LOCKS,k=Math.floor(p),l=Math.floor(q);let near=9,dx=0,dy=0;
    for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
      const c=lock[wrap(l+b,LOCKS)*LOCKS+wrap(k+a,LOCKS)],e=k+a+c[0]-p,f=l+b+c[1]-q,d=e*e+f*f;
      if(d<near){near=d;dx=e;dy=f;}
    }
    const o=4*(y*N+x);data[o]=best*255;data[o+1]=id*255;data[o+2]=clamp(dx*.5+.5)*255;data[o+3]=clamp(dy*.5+.5)*255;
  }
  const mean=(d,c)=>{let m=0,s=0;const n=d.length/4;for(let i=c;i<d.length;i+=4){m+=d[i];s+=d[i]*d[i];}m/=n;return [m,Math.sqrt(Math.max(1e-6,s/n-m*m))];};
  const levels=[{data,width:N,height:N}],goal=[0,1].map(c=>mean(data,c));
  for(let w=N/2;w>=1;w/=2){
    const up=levels.at(-1),d=new Uint8Array(w*w*4),f=new Float32Array(w*w*4);
    for(let y=0;y<w;y++)for(let x=0;x<w;x++)for(let c=0;c<4;c++)
      f[4*(y*w+x)+c]=(up.data[4*(2*y*up.width+2*x)+c]+up.data[4*(2*y*up.width+2*x+1)+c]+up.data[4*((2*y+1)*up.width+2*x)+c]+up.data[4*((2*y+1)*up.width+2*x+1)+c])/4;
    const got=[0,1].map(c=>mean(f,c)),gain=w>=16?1:.5;
    for(let i=0;i<f.length;i+=4){
      for(let c=0;c<2;c++)d[i+c]=clamp((goal[c][0]+(f[i+c]-got[c][0])*mix(1,goal[c][1]/got[c][1],.72*gain))/255)*255;
      d[i+2]=f[i+2];d[i+3]=f[i+3];
    }
    levels.push({data:d,width:w,height:w});
  }
  const t=new T.DataTexture(data,N,N,T.RGBAFormat);t.mipmaps=levels;t.generateMipmaps=false;t.wrapS=t.wrapT=T.RepeatWrapping;
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.colorSpace=T.NoColorSpace;t.needsUpdate=true;return t;
}

// The layers slide by a fraction of their spacing every frame; the engine's
// frame blending turns that into many more layers than are drawn.
const FUR_VERTEX=/* glsl */`in float aShell;
float pupLayer(){return min(1.,aShell+(fract(mod(uFrame,512.)*.6180340)-.5)/float(LAYERS));}
in vec4 aFur;in float aGrain;uniform vec3 uSway[2];out vec3 vFur;
vec3 pupStrand(vec3 n,vec3 c,float h){float k=length(c);return n*h*(1.-.5*k*h)+c*h*(.35+.65*h);}
`;
const FUR_DEFORM=/* glsl */`mat4 B=pupBone(was);float L=aFur.x*1.07;
float h=pupLayer();p=(B*vec4(p+pupStrand(n,aFur.yzw,h)*L,1.)).xyz+uSway[was<.5?0:1]*L*h*h;n=normalize(mat3(B)*n);
`;
const FUR_VARY=/* glsl */`{mat3 b=mat3(modelMatrix)*mat3(pupBone(0.));float k=length(aFur.yzw),h=pupLayer();
vFlow=b*(normal*(1.-k*h)+aFur.yzw*(.35+1.3*h));vFur=vec3(h,aFur.x*1.07,aGrain);}
`;
const COAT=/* glsl */`
// tall: how far up the hair (0 skin .. 1 tip). id: which hair. plush: 0 sleek face .. 1 long ruff.
void pupCoat(inout Surface s,float tall,float id,float plush,float sable){
  float pale=smoothstep(.28,.60,rrLuma(s.albedo)),up=smoothstep(.0,.85,tall),lock=rrNoise(vUv*21.);
  s.albedo*=mix(vec3(.90,.87,.84),vec3(1.09,1.10,1.10),mix(lock,.5,pale*.7));
  vec3 root=s.albedo*mix(vec3(.60,.44,.32),vec3(.80,.71,.62),pale);
  s.albedo=mix(mix(s.albedo*.90,root,plush),s.albedo*mix(mix(.70,.86,pale),1.20,id),up);
  s.albedo*=1.-(1.-pale)*smoothstep(.42,1.,tall)*max(.34*smoothstep(.80,.95,id),sable*(.42+.48*smoothstep(.25,.75,id))); // sable: dark-tipped guard hairs
  s.shade*=mix(mix(.80,mix(.34,.60,pale),plush),1.,up);
  s.ao*=mix(mix(.88,mix(.62,.78,pale),plush),1.,up);
  s.rough=.56;
}
// Sun through the thin ears: red from behind, a faint warmth from any side.
vec3 pupThrough(vec3 c,float thin,float nl){return uSunC.rgb*pow(c,vec3(.8))*vec3(.90,.40,.25)*thin*smoothstep(.10,.34,rrLuma(c))*(.016+.11*smoothstep(.1,-.8,nl));}
`;
const FUR_HEAD=/* glsl */`in vec3 vFur;uniform sampler2D uStrand,uFurMap;
`;

const FUR=/* glsl */`
float h=vFur.x,len=texture(uFurMap,vUv).r;len=len*len*.068;
float tall=h*vFur.y/max(len,.0004);
if(tall>1.)discard;
float plush=smoothstep(.006,.034,len),dz=rrNoiseAt(gl_FragCoord.xy),edge=smoothstep(.62,.12,abs(dot(G,V)));
float thick=step(rrNoiseAt(gl_FragCoord.yx+41.),smoothstep(.018,.040,len));
float size=float(TILE)*mix(1.,.5,thick)*(1.+.6*smoothstep(.05,.3,orm.b))*exp2(floor(vFur.z+rrNoiseAt(gl_FragCoord.xy+77.))); // hairs of one size wherever the unwrap is squeezed
vec2 st=vUv*size,sx=dFdx(vUv)*size,sy=dFdy(vUv)*size;
vec2 pull=textureGrad(uStrand,st*.5,sx*.25,sy*.25).ba*2.-1.;float gap=dot(pull,pull);
st+=pull*tall*tall*plush*.040;
float bias=1.+.5*edge*plush;vec4 hair=textureGrad(uStrand,st,sx*bias,sy*bias); // at the outline hairs gather into tips a few pixels wide
float grown=hair.r*(1.-(.40-.18*edge)*plush*smoothstep(.10,.75,gap));
if(grown-tall*(.97+.16*edge)<(dz-.5)*(.08+.10*plush)*(1.-.60*edge))discard;
float tone=mix(.5,hair.g,smoothstep(.0018,.0070,len)*(1.-.75*orm.b));s.back=vec3(smoothstep(.25,.95,tall),plush,0.);pupCoat(s,tall,tone,plush,orm.g);
s.shade*=1.-mix(.45,.22,smoothstep(.28,.60,rrLuma(s.albedo)))*plush*smoothstep(.15,.8,gap)*(1.-tall*.6);
s.shade=mix(s.shade,1.,orm.b*.85);s.ao=mix(s.ao,1.,orm.b*.6); // ears are thin: light gets in from both sides
// every lock is a little rounded, and hairs tip the light their way
vec2 own=vec2(hair.g,fract(hair.g*7.31))-.5;
s.normal=normalize(s.normal-(F[0]*pull.x+F[1]*pull.y)*(.10+.42*plush)*tall+normalize(vFlow)*.22+(F[0]*own.x+F[1]*own.y)*.55*tall);
s.glow+=pupThrough(s.albedo,orm.b,dot(G,uSun.xyz));s.metal=0.;
`;
// The skin itself only shows between hairs, on the lips and inside the mouth.
const SKINNED=/* glsl */`float len=texture(uFurMap,vUv).r;len=len*len*.068;float bare=smoothstep(.0022,.0012,len),plush=smoothstep(.006,.034,len)*(1.-orm.b);
s.albedo*=mix(mix(vec3(.90,.84,.78),vec3(.52,.40,.31),plush),vec3(1.),bare);s.shade*=mix(mix(.75,.25,plush),1.,bare);s.ao*=mix(mix(.85,.45,plush),1.,bare);s.shade=mix(s.shade,1.,orm.b*.85);s.ao=mix(s.ao,1.,orm.b*.6);
s.rough=mix(.66,mix(max(s.rough,.6),s.rough,smoothstep(.015,.04,rrLuma(s.albedo))),bare);s.glow+=pupThrough(s.albedo,orm.b,dot(G,uSun.xyz));s.metal=0.;
float wet=bare*smoothstep(.01,.10,s.albedo.r-s.albedo.g);s.shade*=1.-.97*wet;s.albedo=mix(s.albedo,vec3(.30,.052,.050),.75*wet);s.ao=mix(s.ao,.55,wet);s.rough=mix(s.rough,.5,wet);s.normal=normalize(mix(s.normal,V,.6*wet));s.glow+=uSunC.rgb*vec3(.021,.0044,.0042)*wet; // an open mouth is lit softly, by light that has bounced about in it
`;
// Light for hair, in place of the engine's: shadows blur through the coat, and
// the sheen stays the colour of the hair instead of bleaching it.
const HAIR=/* glsl */`{
vec2 j=vec2(rrNoiseAt(gl_FragCoord.xy+31.),rrNoiseAt(gl_FragCoord.yx+57.))-.5;
vec3 ja=normalize(cross(L,vec3(.1,1.,.1))),jb=cross(L,ja);
// Hair stands clear of the coarse skin that casts the shadow, so the light rolls round an ear or a leg.
vec3 jo=(ja*j.x+jb*j.y)*mix(.015,.042,s.back.y),at=vWorld+L*.008+G*(.004+.012*saturate(1.-dot(G,L)*1.6));
float soft=.5*(rrShadow(at+jo,G,gl_FragCoord.yx)+rrShadow(at-jo,G,gl_FragCoord.xy+7.));
vec3 lit=uSunC.rgb*s.shade*soft*mix(1.,crease,.5);
float w=saturate((nl+.38)/1.38);w*=mix(w,1.,.45);
vec3 deep=pow(max(base,vec3(.001)),vec3(1.22));
direct=lit*(mix(deep,base,saturate(w*1.3))*w*mix(1.,sl,.45)/RRPI*1.04
  +(vec3(.020)*pow(r1,.35)+base*.30*r2)*saturate(nl*2.+.3)*s.ao
  +base*(pow(saturate(dot(V,-L)),4.)*.42+pow(1.-saturate(dot(G,V)),3.)*saturate(nl+.6)*.16)*s.ao);
// The last hairs along the outline are thin enough for the light behind the dog to come through.
float rim=smoothstep(.55,.02,abs(dot(G,V)))*s.back.x;
indirect=mix(indirect,rrRadiance(-V,.75)*pow(max(base,vec3(.001)),vec3(.50))*.66,rim*.75);
}`;
const TUFT_VERTEX=/* glsl */`in vec4 aTuft;uniform vec3 uSway[2];out vec4 vTuft;
`;
const TUFT_DEFORM=MOVE+/* glsl */`p+=uSway[was<.5?0:1]*max(aTuft.w,0.)*aTuft.y*aTuft.y;
`;
const TUFT=/* glsl */`
s.normal=normalize(vNorm);s.metal=0.;s.ao=1.;s.back=vec3(vTuft.y,1.,0.);
if(vTuft.w<0.){s.albedo=vec3(.62,.60,.56);s.shade=.9;}
else{
  float v=vTuft.y,seed=vTuft.z*997.,u=vTuft.x,id=0.,hit=0.,rimmed=max(smoothstep(.70,.40,abs(dot(s.normal,V))),smoothstep(.02,.10,orm.b));if(rimmed<.05)discard;
  for(int k=0;k<2;k++){ // two crossing layers of fine hairs that thin out towards the tip
    float n=k<1?21.:13.,x=((u-.5)*(1.+.9*v*v)+.5+.05*sin(v*5.+seed+u*9.))*n+(vTuft.z-.5)*v*v*(k<1?3.:-4.)+(k<1?0.:.37),i=floor(x),r=rrHash(vec2(i+float(k)*31.,floor(seed))),q=rrHash(vec2(i,floor(seed)+7.));
    float c=.5+(q-.5)*.45+(rrHash(vec2(i,floor(seed)+13.))-.5)*1.3*v*v,tip=(.42+.58*r)*(1.-pow(abs(u*2.-1.),2.5)*.65);
    float w=(k<1?.40:.26)*(1.-pow(min(v/tip,1.),1.2))*rimmed;
    if(v<tip&&v>q*.22&&abs(x-i-c)+(rrNoiseAt(gl_FragCoord.xy+float(k)*9.)-.5)*.30<w){hit=1.;id=r;}
  }
  if(hit<.5)discard;float r=id;
  pupCoat(s,.30+.70*v,r,1.-.8*orm.b,orm.g*.7);
  s.shade=mix(s.shade,1.,orm.b*.85);s.ao=mix(s.ao,1.,orm.b*.6);s.glow+=pupThrough(s.albedo,orm.b,0.)*1.5;
}
`;
// Eyes. vEye: point on the eyeball in the eye's own frame (radius 1), w its side.
const EYE_VERTEX=/* glsl */`in vec4 aEye;out vec4 vEye;out mat3 vEyeM;uniform vec4 uLook;const mat3 EYE=mat3(EYE_AXES);
`;
const EYE_VARY=/* glsl */`{mat3 b=mat3(modelMatrix)*mat3(pupBone(0.));vec3 m=aEye.w<0.?vec3(-1.,1.,1.):vec3(1.);
vEyeM=mat3(b*(EYE[0]*m*m.x),b*(EYE[1]*m),b*(EYE[2]*m));vEye=aEye;}
`;
const EYE_HEAD=/* glsl */`in vec4 vEye;in mat3 vEyeM;uniform vec4 uLook; // gaze right, up, pupil, lid (0 open)
float pupLens(vec2 a){
  a.y-=LID_T*a.x;float u=(LID_W*LID_W+LID_U*LID_U)/(2.*LID_U),d=(LID_W*LID_W+LID_D*LID_D)/(2.*LID_D);
  return max(length(vec2(a.x,a.y-LID_U+u))-u,length(vec2(a.x,a.y+LID_D-d))-d);
}
`;
const EYE=/* glsl */`
mat3 M=mat3(normalize(vEyeM[0]),normalize(vEyeM[1]),normalize(vEyeM[2]));
vec3 p=normalize(vEye.xyz),v=V*M,l=uSun.xyz*M;float side=sign(vEye.w);
vec2 g=vec2(uLook.x-side*.055,uLook.y);
mat3 T=mat3(cos(g.x),0.,sin(g.x),0.,1.,0.,-sin(g.x),0.,cos(g.x));mat3 U=mat3(1.,0.,0.,0.,cos(g.y),sin(g.y),0.,-sin(g.y),cos(g.y));
mat3 W=U*T;vec3 q=W*p,r=W*refract(-v,p,.735),k=W*l;
// Look through the cornea on to a flat iris set back inside the eye.
float t=max((.735-q.z)/min(r.z,-.2),0.);vec2 i=q.z>.70?q.xy+r.xy*t:q.xy*.96;
float d=length(i)/.76;vec2 way=i/max(length(i),1e-4);
float fib=.55*rrNoise(way*13.+d*1.7)+.45*rrNoise(way*31.+d*2.3),ring=rrNoise(vec2(d*9.,3.));
vec3 iris=mix(vec3(.128,.046,.0145),vec3(.030,.0105,.0050),smoothstep(.46,.92,d))*(.62+.76*fib)*(.85+.3*ring)*mix(1.9,.34,smoothstep(-.46,.34,i.y)); // dark under the lid, glowing below
iris*=1.-.88*smoothstep(.80,1.0,d);
iris=mix(vec3(.0035),iris,smoothstep(uLook.z,uLook.z+.09,d));
vec3 white=mix(vec3(.120,.070,.050),vec3(.045,.022,.016),smoothstep(1.02,1.30,d));
float out_=smoothstep(.97,1.05,d);
// Light bends through the lens and pools on the far side of the iris.
float pool=smoothstep(-.1,1.,dot(way,-normalize(k.xy+1e-4)))*smoothstep(.35,.85,d)*(1.-out_);
s.albedo=mix(iris*(1.+2.4*pool),white,out_);
s.normal=normalize(mix(M*(vec3(-i*.55,1.)*W),G,out_));
vec2 a=vEye.xy*EYE_RADIUS;a.x*=side;float e=pupLens(a),top=smoothstep(-.0010,-.0110,length(vec2(a.x,a.y-LID_U+(LID_W*LID_W+LID_U*LID_U)/(2.*LID_U)))-(LID_W*LID_W+LID_U*LID_U)/(2.*LID_U));
float well=smoothstep(.0002,-.0042,e);
s.ao=mix(.10,1.,well)*mix(.42,1.,top);s.shade=mix(.0,1.,well)*mix(.35,1.,top);
s.rough=.45;s.coat=.55*well*top;s.coatRough=.24;s.f0=.0;
// One clear catchlight, up and to the viewer's left inside the opening, and a
// breath of light from the ground: alive and matched whatever the head is doing.
vec3 cr=normalize(cross(vec3(0.,1.,0.),V)),cu=cross(V,cr),mid=normalize(V*.5+M[2]*.5);
float box=smoothstep(.9835,.9885,dot(G,normalize(mid-cr*.215+cu*.200))),low=smoothstep(.90,1.,dot(G,normalize(mid+cr*.30-cu*.34)));
s.glow=(vec3(2.6,2.65,2.7)*box+vec3(.030,.018,.010)*low*(1.-out_))*well;
`;
const DARK=/* glsl */`
float part=vPart;
if(part<.5){ // nose leather: cobbled, damp on the front
  vec2 c=vLocal.xy*1150.+vLocal.z*420.;float a=1e-1,b0=rrNoise(c),bx=rrNoise(c+vec2(a,0.)),by=rrNoise(c+vec2(0.,a));
  mat3 X=rrFrame(G,vWorld,vUv);s.normal=normalize(G-(X[0]*(bx-b0)+X[1]*(by-b0))/a*.16);
  s.albedo=mix(vec3(.0085,.0075,.0075),vec3(.030,.022,.021),b0*.6+.4*smoothstep(.2,1.,G.y));float dry=1.-smoothstep(.0,.40,part);s.rough=mix(.8,.40+.12*b0,dry);s.coat=.75*dry;s.coatRough=.20+.16*b0;s.ao*=mix(.12,1.,dry);s.shade*=mix(.15,1.,dry);s.f0*=dry;
}else if(part<1.5){s.albedo=mix(vec3(.009,.0055,.0045),vec3(.034,.017,.011),smoothstep(.45,1.,vUv.y));s.albedo=mix(s.albedo,vec3(.062,.028,.015),smoothstep(.70,1.,vUv.y));s.rough=mix(.52,.85,vUv.y);s.coat=.03*(1.-vUv.y);s.coatRough=.40;s.f0*=.06;s.ao*=.55;
  float shut=uLook.w*smoothstep(-.25,.35,sin(vUv.x*6.2832));s.albedo=mix(s.albedo,vec3(.250,.105,.038),shut);s.rough=mix(s.rough,.62,shut);s.coat*=1.-shut;}
else{s.albedo=mix(vec3(.10,.065,.045),vec3(.030,.022,.018),smoothstep(.0,.7,vUv.y))*(.8+.4*rrNoise(vUv*vec2(20.,3.)));s.rough=.34;s.coat=.4;}
`;
const LIDS=/* glsl */`
float y=vLid.y,x=rrNoise(vec2(vLid.x*120.+y*9.,y*22.))*.5+rrNoise(vec2(vLid.x*260.,y*40.))*.5,e=smoothstep(.02,.16,vLid.x)*smoothstep(.98,.84,vLid.x);
s.albedo=mix(s.albedo*vec3(.62,.54,.47),vec3(.290,.120,.043),.8)*(.80+.4*x)*mix(.55,1.,e);s.ao*=mix(.45,1.,e)*.7;s.f0*=.2;s.normal=normalize(s.normal+vec3(0.,(x-.5)*.35,0.));float lash=.10*uLook.w;s.ao*=mix(1.,smoothstep(1.05,.55,y),uLook.w);
s.albedo=mix(vec3(.018,.011,.008),s.albedo,smoothstep(.08+lash,.20+lash*1.6,y+.05*x));s.rough=mix(.40,.66,smoothstep(.08,.22,y));
`;
// Webbing: fine diagonal weave, two rows of stitching, softly rounded edges.
const CLOTH=/* glsl */`
vec2 w=vec2(vUv.x*920.,vUv.y*19.);float a=fract((w.x+w.y)*.5),b=abs(a-.5)*2.,c=fract(w.y);
mat3 X=rrFrame(G,vWorld,vUv*vec2(1.,.0208));
s.normal=normalize(G+X[1]*(c-.5)*.35+X[0]*(a-.5)*.55);s.albedo*=mix(.72,1.10,b)*(.9+.2*rrNoise(vUv*vec2(140.,3.)));
float rows=min(abs(vUv.y-.15),abs(vUv.y-.85)),dash=fract(vUv.x*230.);
float sew=smoothstep(.045,.025,rows)*smoothstep(.0,.12,dash)*smoothstep(.80,.68,dash);
s.albedo=mix(s.albedo,uThread,sew);s.normal=normalize(mix(s.normal,G+X[0]*(.36-dash)*.8,sew));
s.ao*=mix(.55,1.,smoothstep(0.,.08,vUv.y)*smoothstep(1.,.92,vUv.y));
`;
// Brass disc with an embossed paw.
const TAG_HEAD=/* glsl */`
float pupPaw(vec2 p){
  float d=length((p-vec2(0.,-.20))/vec2(1.12,.92))-.27;d=min(d,length((p-vec2(-.20,-.30))/vec2(1.,.9))-.17);d=min(d,length((p-vec2(.20,-.30))/vec2(1.,.9))-.17);
  for(int i=0;i<4;i++){float s=i<2?-1.:1.,f=i==0||i==3?1.:0.;vec2 c=vec2(s*mix(.17,.47,f),mix(.42,.14,f)),q=p-c;float a=s*mix(-.12,-.45,f);
    q=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));d=min(d,length(q/vec2(.82,1.15))-.135);}
  return d;
}
float pupHeight(vec2 p){return smoothstep(.035,-.035,pupPaw(p));}
`;
const TAG=/* glsl */`
vec2 q=(vUv-.5)*2.;float face=step(length(q),.90)*step(.5,abs(vLocal.z)/.0009);
float e=.012,h0=pupHeight(q),hx=pupHeight(q+vec2(e,0.))-h0,hy=pupHeight(q+vec2(0.,e))-h0;mat3 X=rrFrame(G,vWorld,vUv);
float hair=rrNoise(vec2(dot(q,vec2(.8,.6))*90.,dot(q,vec2(-.6,.8))*5.));
s.normal=normalize(G-(X[0]*hx+X[1]*hy)/e*.050*face+X[0]*(hair-.5)*.05);
s.albedo=mix(s.albedo,s.albedo*vec3(.42,.34,.26),face*(1.-h0)*.75);s.rough=mix(.24,.40,face*(1.-h0))+.12*hair;
`;
const TONGUE_VERTEX=/* glsl */`in float aBend;uniform vec4 uTongue[2]; // curl, reach, swing, lift
`;
const TONGUE_DEFORM=/* glsl */`vec4 k=uTongue[was<.5?0:1];float b=aBend,f=smoothstep(.45,1.,b);
vec3 o=vec3(0.,.4700,.190);p.z=o.z+(p.z-o.z)*mix(1.,k.y,b);p.y+=k.w*b-k.x*f*f*.010;p.z+=k.x*f*.006;p.x+=k.z*f*f*.012;
if(k.y<1.)p.y=mix(p.y,.4700+(p.y-.4700)*k.y,f);
`;
const TONGUE=/* glsl */`
float gr=rrNoise(vUv*vec2(60.,110.)),mid=exp(-pow((vUv.x-.5)/.07,2.));
s.albedo*=mix(vec3(.88,.74,.74),vec3(1.05,1.,1.),gr*.6+.4*vUv.y)*(1.-.22*mid);s.rough=.42+.2*gr;s.coatRough=.16+.2*gr;s.ao*=mix(.25,1.,smoothstep(.25,.75,vUv.y));s.shade*=mix(.2,1.,smoothstep(.35,.7,vUv.y));
`;

export async function loadPups(kit) {
  const base='textures/corgis/corgi_',tex=(n,o)=>kit.assets.texture(base+n+'.avif',o);
  const [{meshes,meta},shukiC,tacoC,normalMap,orm,furMap]=await Promise.all([kit.assets.pack('models/corgis.rrm'),
    tex('shuki_c',{srgb:true}),tex('taco_c',{srgb:true}),tex('n'),tex('m'),tex('f')]);
  const count=meta.bones.length,index=Object.fromEntries(meta.bones.map((b,i)=>[b.name,i])),strand=strandMap();
  const rest=meta.bones.map(b=>new T.Matrix4().fromArray(b.rest));
  const V=a=>new T.Vector3(...a),SKIN=bones(count);

  const f4=v=>Number(v).toFixed(5),L=meta.lid;
  function materials(k,map,shared) {
    const s=kit.surface,bone={uBones:shared},sway={value:[new T.Vector3(),new T.Vector3()]},look={value:new T.Vector4(0,0,.56,0)},strands={...bone,uSway:sway,uStrand:{value:strand},uFurMap:{value:furMap}};
    const rigid=(name,o)=>s({name,dynamic:true,vertexHead:SKIN+(o.head||''),deform:MOVE,...o,uniforms:{...bone,...o.uniforms}});
    return {
      fur:s({name:'pup fur',dynamic:true,map,normalMap,orm,normalScale:.8,hair:true,uniforms:strands,defines:{TILE,LAYERS},
        vertexHead:SKIN+FUR_VERTEX,deform:FUR_DEFORM,vary:FUR_VARY,fragmentHead:FUR_HEAD+COAT,surface:FUR,after:HAIR}),
      tufts:s({name:'pup tufts',dynamic:true,map,orm,hair:true,side:T.DoubleSide,uniforms:{...bone,uSway:sway},vertexHead:SKIN+TUFT_VERTEX,deform:TUFT_DEFORM,
        vary:'vFlow=mat3(modelMatrix)*(mat3(pupBone(0.))*aFlow);vTuft=aTuft;',fragmentHead:'in vec4 vTuft;\n'+COAT,surface:TUFT,after:HAIR}),
      dark:rigid('pup nose',{color:0x171313,clearcoat:1,head:'in float aPart;out float vPart;\n',vary:'vPart=aPart;',fragmentHead:'in float vPart;uniform vec4 uLook;\n',surface:DARK,uniforms:{uLook:look}}),
      eyes:rigid('pup eyes',{deform:'p-=vec3(sign(aEye.w)*EYE[2].x,EYE[2].yz)*uLook.w*.0040;'+MOVE,clearcoat:1,clearcoatRoughness:.05,head:EYE_VERTEX,vary:EYE_VARY,fragmentHead:EYE_HEAD,surface:EYE,uniforms:{uLook:look},
        defines:{EYE_AXES:meta.eyeAxes.flat().map(f4).join(','),EYE_RADIUS:f4(meta.eyeRadius),LID_W:f4(L.hw),LID_U:f4(L.up),LID_D:f4(L.dn),LID_T:f4(L.tilt)}}),
      lids:rigid('pup lids',{map,head:'in vec2 aLid;out vec2 vLid;\n',vary:'vLid=aLid;',fragmentHead:'in vec2 vLid;uniform vec4 uLook;\n',surface:LIDS,uniforms:{uLook:look}}),
      cloth:rigid('pup collar',{color:k.collar,roughness:.74,sheen:0x2c3238,fragmentHead:'uniform vec3 uThread;\n',surface:CLOTH,uniforms:{uThread:{value:new T.Color(k.thread)}}}),
      brass:s({name:'pup tag',dynamic:true,color:0xd9a94a,roughness:.28,metalness:1,fragmentHead:TAG_HEAD,surface:TAG}),
      steel:rigid('pup ring',{color:0xb9b4aa,roughness:.26,metalness:1}),
      tongue:s({name:'pup tongue',dynamic:true,color:0xd9707a,clearcoat:.8,skin:{color:0xff5a4a,strength:.25},side:T.DoubleSide,uniforms:{uTongue:{value:[new T.Vector4(0,1,0,0),new T.Vector4(0,1,0,0)]}},
        vertexHead:TONGUE_VERTEX,deform:TONGUE_DEFORM,surface:TONGUE}),
      teeth:rigid('pup teeth',{color:0xe6decb,roughness:.3})
    };
  }

  function build(shuki,parent=kit.scene) {
    const k=shuki?LOOK.shuki:LOOK.taco,map=shuki?shukiC:tacoC,root=new T.Group(),stance=new T.Group();root.name=shuki?'Shuki':'Taco';
    parent.add(root);root.add(stance);
    const list=meta.bones.map(b=>{const o=new T.Group();o.name=b.name;return o;}),bone=Object.fromEntries(list.map(o=>[o.name,o]));
    meta.bones.forEach((b,i)=>{
      const p=b.parent?meta.bones[index[b.parent]].at:[0,0,0];(b.parent?bone[b.parent]:stance).add(list[i]);
      list[i].position.set(b.at[0]-p[0],b.at[1]-p[1],b.at[2]-p[2]);list[i].userData.rest=list[i].position.clone();
    });
    const skin=kit.skin(meshes.body,kit.surface({name:'pup skin',map,normalMap,orm,roughness:1,metalness:0,surface:SKINNED,fragmentHead:COAT+'uniform sampler2D uFurMap;\n',uniforms:{uFurMap:{value:furMap}},specular:.6}),{bones:list,rest,parent:root});
    const shared=skin.material.uniforms.uBones,m=materials(k,map,shared),put=(g,mat,cast=false,to=root)=>kit.mesh(meshes[g],mat,{parent:to,cast});
    const fur=kit.shells(meshes.body,{layers:kit.quality==='high'?LAYERS:LAYERS-10,material:m.fur,parent:root});
    fur.geometry.getAttribute('aShell').array.reverse(); // outermost first: what the tips cover is never shaded
    const tufts=put('tufts',m.tufts);tufts.frustumCulled=false;
    const teeth=put('teeth',m.teeth);
    const lids=put('lids',m.lids);
    for(const mesh of [put('dark',m.dark),put('eyes',m.eyes),lids,put('collar',m.cloth,{from:0,to:0}),put('ring',m.steel),teeth])mesh.frustumCulled=false;
    const tag=new T.Group();tag.position.set(...meta.tag.map((v,i)=>v-meta.bones[index.neck].at[i]));tag.rotation.x=-.30;bone.neck.add(tag);put('tag',m.brass,false,tag);
    const lick=new T.Group();lick.position.set(...meta.bones[index.jaw].at.map(v=>-v));bone.jaw.add(lick);const tongue=put('tongue',m.tongue,false,lick);
    // The body stands three-quarters on and the head comes round to look.
    const yaw=k.yaw,pivot=.06;stance.rotation.y=yaw;stance.position.set(-Math.sin(yaw)*pivot,0,pivot-Math.cos(yaw)*pivot);
    root.scale.setScalar(k.size);root.rotation.x=-.124; // the gallery floor slopes; set to 0 on level ground
    bone.head.rotation.order=bone.neck.rotation.order='YXZ';bone.head.scale.set(...k.head);
    const legs=['fl','fr','hl','hr'].map(n=>{const up=bone[n],low=bone[n+'2'],front=n[0]==='f',hub=V(meta.bones[index[n]].at),home=low.position.clone();
      const dir=home.clone().sub(hub),length=dir.length();return {up,low,front,home,dir:dir.divideScalar(length),length,side:n[1]==='l'?-1:1};});
    const now=CHANNELS(),was=CHANNELS(),M=new T.Matrix4(),R=new T.Matrix4(),v=new T.Vector3(),eye=new T.Vector3();
    const look=m.eyes.uniforms.uLook.value,sway=m.fur.uniforms.uSway.value,lap=m.tongue.uniforms.uTongue.value,spot=n=>bone[n].userData.rest;
    let fresh=true;

    /** time in seconds; camera: optional world position the pup makes eyes at. */
    function pose(time,camera) {
      const t=time+100;mind(t,k,now);mind(t-.085,k,was);
      const o=now,yawLag=o.yaw-was.yaw,rollLag=o.roll-was.roll,pitchLag=o.pitch-was.pitch;
      // Where the camera is, from the head: right/left and up/down.
      if(camera)root.worldToLocal(eye.copy(camera));else eye.set((shuki?.335:-.335)/k.size,.44,1.6); // the gallery camera stands midway between the two
      eye.y-=.545;eye.z-=.16;
      const cy=clamp(Math.atan2(eye.x,Math.max(eye.z,.2)),-.8,.8),cp=clamp(-Math.atan2(eye.y,Math.hypot(eye.x,eye.z)),-.42,.24);
      const turn=o.yaw+cy*o.eye-yaw,nod=o.pitch+cp*mix(.35,1,o.eye)*.72,bow=o.bow,lift=o.paw,weight=o.sway;

      bone.root.position.copy(spot('root'));bone.root.position.x+=.0055*weight+.004*o.hips;bone.root.position.y+=.0016*o.breath+.010*bow;bone.root.position.z+=-.018*bow;
      bone.root.rotation.set(.02*bow,.050*o.hips,.022*weight+.030*o.hips);
      bone.spine.rotation.set(.004*o.breath+.07*bow,turn*.03-.050*o.hips,-.012*weight-.02*o.hips);
      bone.chest.rotation.set(-.010*o.breath+.035*bow,turn*.09,-.014*weight-.055*lift*o.side);
      bone.chest.position.copy(spot('chest'));bone.chest.position.y+=.0022*o.breath-.015*bow;bone.chest.position.x+=-.010*lift*o.side;
      bone.chest.scale.set(1+.011*o.breath,1+.007*o.breath,1+.004*o.breath);
      bone.neck.rotation.set(nod*.38-.10*bow-.03*o.perk+.006*o.breath,turn*.38,o.roll*.28+.012*weight);
      bone.head.rotation.set(nod*.62-.10*bow+.010*o.lick,turn*.50,o.roll*.72);
      bone.jaw.rotation.x=mix(SHUT,-.02,o.pant)+o.jaw;
      bone.lid.rotation.x=meta.lidSpan*mix(mix(-.17,-.25,clamp(o.perk))+.05*o.pant,.95,o.blink);
      look.set(o.gx,o.gy,.60+.03*Math.sin(t*.41),o.blink);

      // Ears stand up when something is interesting, soften while panting, and trail the head.
      const up=o.perk,soft=.20*o.pant*(1-up);
      for(const e of [bone.ear_l,bone.ear_r]){
        const s=e===bone.ear_l?-1:1,f=s<0?o.earL:o.earR;
        e.rotation.set(-.10*soft-.05+.07*up+1.1*pitchLag+.16*f,s*(.12-.20*up+.6*soft)-.9*yawLag+.30*f,s*(-.05-.03*up)-s*.8*soft*.5+.9*rollLag-s*.12*f);
        const tip=s<0?bone.ear_l2:bone.ear_r2;tip.rotation.set(.9*pitchLag-.05+.05*up+.10*f,-.5*yawLag+.16*f,.8*rollLag-s*.10*f+.010*Math.sin(t*1.7+s));
      }
      bone.tail.rotation.set(-.10-.06*o.eye+.05*Math.abs(o.tail),.62*o.tail,.22*o.tail);

      // Paws stay where they are put. The upper legs reach for them.
      bone.root.updateMatrix();bone.spine.updateMatrix();bone.chest.updateMatrix();
      R.copy(bone.root.matrix);M.multiplyMatrices(R,bone.spine.matrix).multiply(bone.chest.matrix).invert();R.invert();
      for(const l of legs){
        const raise=l.front&&l.side===o.side?lift:0;
        l.low.position.copy(l.home);l.low.position.y+=.046*raise;l.low.position.z+=.062*raise;l.low.position.x-=l.side*.012*raise;l.low.rotation.x=raise*.42;
        v.copy(l.low.position).applyMatrix4(l.front?M:R).sub(l.up.position);const n=v.length();
        l.up.quaternion.setFromUnitVectors(l.dir,v.divideScalar(n));l.up.scale.set(1,clamp(n/l.length,.55,1.3),1);
      }
      tag.rotation.set(-.30+.5*nod*.38-1.6*pitchLag+.05*o.breath,0,-.28*o.roll+2.0*(yawLag+rollLag)+.03*Math.sin(t*2.9));

      sway[1].copy(sway[0]);lap[1].copy(lap[0]);
      sway[0].set(.05*Math.sin(t*1.1)+.03*Math.sin(t*2.7+1)-1.1*yawLag,.02*Math.sin(t*1.9)-.03,.04*Math.sin(t*1.4+2));
      lap[0].set(.35+.5*o.lick,mix(.60,1,smooth(.1,.8,o.pant)),1.2*yawLag+.12*Math.sin(t*1.3),.0012*o.lick);
      if(fresh){sway[1].copy(sway[0]);lap[1].copy(lap[0]);fresh=false;}
      tongue.visible=teeth.visible=o.pant>.05;lids.visible=o.blink>.02;
      skin.update();
    }
    return {root,pose,skin,bone,fur,tufts,materials:m};
  }
  return {build,meta};
}
