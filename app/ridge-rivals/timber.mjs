// Everything built of wood: jumps, the Cedar Creek trestle, the lake village,
// the start and finish. A small library of real pieces (planks, squared beams,
// logs, plates, stones) is bent, cut to length and merged here, so decks lie
// exactly on the riding surface. One trim sheet dresses it all.
// Each structure is planned once and laid down three times: with every bevel and
// bolt for the metres around the rider, plain for the middle distance, and as an
// outline for the far end of the trail. A fourth, very light version casts the shadows.
import * as T from 'three';
import {base,bank,center,ramp,clamp,mix,smooth,noise,lakeLevel,LANE,FINISH,HITS,BRIDGE} from './course.mjs';
import {coarsen} from './render/coarse.mjs';
import {heading,bend} from './race.mjs';
import * as terrain from './land.mjs';

const {floor,land}=terrain,TAU=Math.PI*2,sides=[-1,1],CLEAR=.025;
const rgb=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
const INK=rgb('#16284a'),ICE=rgb('#e9efe4'),GOLD=rgb('#cfe62a'),MINT=rgb('#12c9ba'),ORANGE=rgb('#f0551f'),IRON=rgb('#2b2f36'),RED=rgb('#a93a22'),PINE=rgb('#2f5a44'),STEEL=[.27,.275,.285],RUST=[.60,.36,.22];
const WOODS=['plank0','plank1','plank2','plank3','plank4'];
function rng(a) {return ()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}

// ---------------------------------------------------------------- materials
const NOISE=/* glsl */`
in vec4 vSurf;
// Cushions of moss: they start in the low, damp grain and on upward faces.
void moss(inout Surface s,float amount,float hgt,vec3 G){
  if(amount<.02)return;
  vec3 a=abs(G);vec2 q=a.y>.55?vWorld.xz:a.x>a.z?vWorld.zy:vWorld.xy;float n=rrFbm(q*1.7+3.),m=rrNoise(q*27.),f=rrNoise(q*96.);
  float k=smoothstep(0.,.15,amount*.80+(n-.5)*1.15+.16*G.y-.20*hgt+.12*(m-.5)-.36);if(k<=0.)return;
  float e=.011;vec2 d=vec2(rrNoise((q+vec2(e,0.))*27.)-m,rrNoise((q+vec2(0.,e))*27.)-m)/e*.013;vec3 g=a.y>.55?vec3(d.x,0.,d.y):a.x>a.z?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.);
  vec3 c=mix(vec3(.026,.034,.007),mix(vec3(.085,.100,.017),vec3(.185,.165,.034),smoothstep(.42,.78,n)),.15+.85*m)*(.60+.80*f);
  s.albedo=mix(s.albedo,c,k)*(1.-.45*k*(1.-k)*4.*.6);s.rough=mix(s.rough,.95,k);s.metal*=1.-k;s.normal=normalize(mix(s.normal,G,k*.7)-g*k);s.ao*=mix(1.,.55+.45*m,k);
}`;
const WOOD=/* glsl */`
  float hgt=rrTex(uNormal,vUv).b;
  if(vSurf.z>.01){
    // Paint sits on the raised grain and is worn through in patches.
    vec3 bare=rrTex(uMap,vUv).rgb;float w=rrFbm(vWorld.xz*4.+vWorld.yy*vec2(3.1,-2.3)),keep=smoothstep(.10,.34,hgt+.62*(w-.27))*vSurf.z;
    s.albedo=mix(bare*.72,vCol.rgb*(.80+.40*rrLuma(bare)+.10*(w-.5)),keep);s.rough=mix(s.rough,.42+.16*w,keep);s.metal*=1.-keep;
  }
  // Weather: streaks and a slow change of tone, so no two metres match.
  vec2 flat_=vec2(dot(vWorld.xz,vec2(.8,.6)),vWorld.y);float tone=rrFbm(flat_*vec2(.9,.55)),run=rrNoise(flat_*vec2(13.,.7)+3.),age=(1.-vSurf.z)*(1.-s.metal);
  s.albedo*=mix(.72,1.16,tone);s.albedo=mix(s.albedo,rrLuma(s.albedo)*vec3(1.02,1.,.95),age*.62*smoothstep(.36,.66,rrFbm(flat_*1.7+9.)+.10*G.y));
  s.albedo*=1.-age*.30*smoothstep(.55,.85,run)*(1.-abs(G.y));
  if(vCol.a<.99)s.open*=clamp(vCol.a/max(rrGround(vWorld).r,.05),vCol.a,1.); // how much sky a roof leaves, trees or not
  float wet=vSurf.x;s.albedo*=mix(1.,.50,wet);s.rough=mix(s.rough,s.rough*.52,wet*(1.-.5*hgt));
  s.f0=mix(.018,.036,wet);
  moss(s,vSurf.y,hgt,G);
  float lit=vSurf.w;if(lit>.01){vec3 t=rrTex(uMap,vUv).rgb;s.glow=mix(t*vec3(2.9,1.42,.46),t*vCol.rgb*5.5,vSurf.z)*lit;s.albedo*=.35;}
`;
// Skylight is blue, and on grey wood it turned whole decks navy: in the shade wood keeps its own brown.
const SHADE='indirect=mix(indirect,rrLuma(indirect)*vec3(1.13,.985,.82),.58);';
const DECK=/* glsl */`
  float hgt=rrTex(uNormal,vUv).b,x=vRoad.x,L=-vWorld.z,dist=length(uEye.xyz-vWorld);
  // The boards came in one delivery: they differ in tone and figure, hardly in hue.
  s.albedo=mix(s.albedo,rrLuma(s.albedo)*vec3(1.25,.95,.71),.42);
  float n=rrFbm(vec2(x*.9,L*.55)),fine=rrNoise(vec2(x*9.,L*7.)),edge=smoothstep(1.9,3.,abs(x)+.5*(n-.5));
  // The two wheel lines of the trail run on over the boards: they polish the wood and leave their soil on it.
  // mud: 1 where the boards meet the trail, fading within a few metres.
  #ifdef MESH
  float mud=saturate(vSurf.w*2.-1.);
  #else
  float mud=vSurf.w;
  #endif
  float line=x-vLine.x,polish=exp(-line*line*1.5),close=1.-smoothstep(7.,18.,dist);
  s.albedo*=mix(1.,1.20,polish*(1.-vSurf.x))*mix(1.,.62,edge);s.rough=mix(s.rough,1.,.42*(1.-vSurf.x))-.05*polish;
  float fw=.010+fwidth(line),wheel=0.,knobs=mix(.88,.70+.30*smoothstep(.16,.40,abs(fract(L*13.+2.2*rrNoise(vec2(L*2.3,sign(line-vLine.x)*3.)))-.5)),close);
  if(dist<70.)for(int i=0;i<5;i++){
    float k=float(i),q=abs(line-(mod(k,2.)*2.-1.)*(vLine.y+.05*sin(L*.37+k*2.1))-.40*sin(k*4.7)*step(1.5,k)-.13*sin(L*(.11+.017*k)+k*1.9));
    wheel=max(wheel,smoothstep(.038+fw,.022,q)*smoothstep(.26,.50,rrNoise(vec2(L*.17+k*11.,k*3.1))+.45*mud-.03*k)*(1.-.12*k));
  }
  wheel*=knobs;
  float band=exp(-line*line*.42),soil=smoothstep(.64,.88,n*.60+.32*fine+.28*(1.-hgt)+.74*mud+.17*band-.12)*(1.-vSurf.x*.35);
  wheel=max(wheel,smoothstep(.80,.88,rrNoise(vec2(x*15.+3.,L*12.)))*band*(.35+.65*mud));
  s.albedo=mix(s.albedo,vec3(.142,.092,.057)*(.58+.75*fine)*(.8+.4*n),soil*.88);s.rough=mix(s.rough,.94,soil*.8);
  // Boards bruised by pedals and rock-hard tyres show raw wood.
  float torn=rrNoise(vec2(x*2.4+9.,L*13.))+(.34*rrNoise(vec2(x*5.,L*120.))+.10*fine-.22)*close,where=smoothstep(.46,.66,rrNoise(vec2(x*.8,L*1.7)))*exp(-line*line*.25)*(1.-soil*.7)*(1.-vSurf.z);
  float chip=smoothstep(.72,.77,torn)*where;
  s.albedo=mix(s.albedo*(1.-.45*smoothstep(.66,.71,torn)*(1.-smoothstep(.72,.75,torn))*where*close),mix(vec3(.24,.165,.095),vec3(.38,.275,.17),hgt),chip*.62);s.rough=mix(s.rough,.92,chip);
  float dull=1.;
  if(vSurf.z>.01){
    // Painted lip: chevrons pointing up and over, scuffed by tyres.
    float z=vRoad.y,c=smoothstep(.49,.51,abs(fract((x+sign(x)*z*.9)/.62)-.5)*2.),keep=smoothstep(.12,.36,hgt+1.05*(rrFbm(vec2(x,L)*5.)-.42)-.46*wheel-.26*polish*rrNoise(vec2(x*3.,L*9.)));
    vec3 coat=mix(vec3(.0072,.0202,.0648)*1.5,vCol.rgb,z>-.11?1.:c)*(.85+.3*hgt);
    s.albedo=mix(rrTex(uMap,vUv).rgb*.6,coat,keep*vSurf.z);s.rough=mix(s.rough,.60,keep*vSurf.z);dull=1.-.45*keep*vSurf.z;
    // Dust settles on the paint, most of it where the tyres come through.
    float film=saturate(.34*smoothstep(.34,.64,rrFbm(vec2(x*1.3+5.,L*2.7)))+.34*band*fine+.55*soil+.10*(1.-hgt))*vSurf.z;
    s.albedo=mix(s.albedo,vec3(.170,.116,.075)*(.65+.7*fine),film);s.rough=mix(s.rough,.92,film);
  }
  if(vCol.a<.5){
    // Strips of grit paper nailed across the riding line, long since ridden through.
    vec2 q=vec2(abs(line+vLine.x*.5)-1.34,abs(vRoad.z)-.052),fz=fwidth(vec2(x,vRoad.z));
    float in_=smoothstep(.02+fz.x,-.02,q.x+.05*(fine-.5))*smoothstep(fz.y+.002,-fz.y,q.y+.012*(fine-.5)),worn=rrFbm(vec2(x*2.7+7.,L*8.)),keep=in_*smoothstep(.17,.36,worn+.20*hgt-.12*wheel-.09*polish);
    s.albedo=mix(s.albedo,vec3(.043,.041,.040)*(.75+.9*close*rrNoise(vec2(x,L)*190.)),keep*.86*(1.-.45*soil));s.rough=mix(s.rough,.88,keep);dull=mix(dull,.8,keep);
  }
  s.albedo=mix(s.albedo,mix(vec3(.052,.034,.022),vec3(.115,.076,.048),soil*(1.-mud)*.5),wheel*(.78+.14*mud));s.rough=mix(s.rough,.86,wheel*.6);
  // Two screws at every joist, with a rusty tear behind each.
  if(dist<22.){
    vec2 q=vec2(mod(x+.55,1.1)-.55,abs(vRoad.z)-.054);float r=length(q),a=fwidth(r)+.0004,head=smoothstep(.0062+a,.0062-a,r);
    s.albedo*=1.-.55*smoothstep(.017,.006,r);s.albedo=mix(s.albedo,vec3(.23,.21,.19),head);s.metal=mix(s.metal,1.,head);s.rough=mix(s.rough,.42,head);
  }
  // Ends of boards drink water first.
  s.albedo*=mix(.60,1.,smoothstep(.0,.16,vRoad.w+.05*(fine-.5)));
  float lake=rrFbm(vec2(x*.40+3.,L*.27)),wet=saturate(vSurf.x*smoothstep(.24,.44,lake+.14*(1.-hgt)+.16*edge)*1.2),pool=vSurf.x*smoothstep(.44,.54,lake+.13*(1.-hgt)-.03*polish);
  s.albedo*=mix(1.,.40,wet);s.rough=mix(s.rough,.36,wet);s.f0=mix(.0125*dull,.036,wet);s.shade*=mix(smoothstep(.0,.30,dot(G,uSun.xyz)),1.,.25+.6*wet);s.wet=pool*.92*(1.-.35*smoothstep(.55,1.,hgt));
  s.normal=normalize(mix(s.normal,G,pool*.75));
  #ifdef MESH
  float sky_=mix(1.,.62,smoothstep(${BRIDGE[0].toFixed(1)}-1.,${BRIDGE[0].toFixed(1)}+5.,L)*smoothstep(${BRIDGE[1].toFixed(1)}+1.,${BRIDGE[1].toFixed(1)}-5.,L));s.open*=clamp(sky_/max(rrGround(vWorld).r,.05),sky_,1.);
  s.albedo*=mix(vec3(1.13,.97,.79),vec3(1.),(sky_-.62)/.38); // boards under a roof stay brown, those in the rain turn grey
  // Welded mesh stapled over the riding line for grip.
  if(vSurf.w>.2&&dist<26.){
    vec2 g=vec2(x,L+x*.0)/.050;vec2 d=(.5-abs(fract(g)-.5))*.050,aa=fwidth(vec2(x,L))*.75+.0002;
    float on=step(abs(x),1.32),cov=max(smoothstep(.0016+aa.x,.0016-aa.x*.5,d.x),smoothstep(.0016+aa.y,.0016-aa.y*.5,d.y)),k=saturate(.0021/max(aa.x,aa.y))*on;
    float shade=max(smoothstep(.006+aa.x,.001,d.x),smoothstep(.006+aa.y,.001,d.y));s.albedo*=1.-.40*shade*k;
    s.albedo=mix(s.albedo,mix(vec3(.26,.25,.24),vec3(.20,.10,.05),smoothstep(.45,.7,n))*(.6+.6*fine),cov*k);s.metal=mix(s.metal,1.,cov*k);s.rough=mix(s.rough,.55,cov*k);s.wet*=1.-cov*k;
    s.albedo=mix(s.albedo,vec3(.10,.066,.042)*(.7+.6*fine),cov*k*soil*.7);
  }
  #endif
  moss(s,vSurf.y*mix(.06,1.,smoothstep(2.15,3.,abs(x)+.5*(n-.5)))*(1.-.6*wet),hgt,G);
`;
const CLOTH=/* glsl */`
in vec4 vSurf;
// How much of a pixel the cords of a net (kind .5) cover, near or far.
float weave(vec2 uv,float kind){
  if(kind<.25)return 1.;
  vec2 e=(.5-abs(fract(uv/.15)-.5))*.15,w=fwidth(uv)+1e-4,c=clamp((.0075-e)/w+.5,0.,1.)*min(vec2(1.),.017/w);c=mix(c,vec2(.11),smoothstep(.05,.13,w));
  return 1.-(1.-c.x)*(1.-c.y);
}
// For the picture: hard edges while a cord is wider than a pixel (the moving sample grid smooths them),
// then each direction thins out by itself, so a net seen at speed stays clean lines instead of grain.
bool cord(vec2 uv,float noise){
  vec2 e=(.5-abs(fract(uv/.15)-.5))*.15,w=fwidth(uv)+1e-4,c=clamp((.0082-e)/w+.5,0.,1.)*min(vec2(1.),.019/w)*(1.-smoothstep(vec2(.022),vec2(.050),w)),t=mix(vec2(.5),vec2(noise*.9+.05),smoothstep(vec2(.013),vec2(.028),w));
  return c.x>t.x||c.y>t.y;
}`;
const FABRIC=/* glsl */`
  if(vSurf.x>.25&&!cord(vUv,rrNoiseAt(gl_FragCoord.yx)))discard;
  s.back*=vCol.a;s.ao*=vSurf.w;
  if(vSurf.x<.25&&vCol.a>.2&&vCol.a<.5){
    vec2 w=vUv*vec2(640.),a=fwidth(w);float k=1.-smoothstep(.4,1.2,max(a.x,a.y));vec2 q=sin(w*3.14159);s.rough=.80;s.albedo*=1.+.10*q.x*q.y*k;
    s.albedo*=mix(.86,1.05,rrFbm(vWorld.xz*1.1+vWorld.y));
  }else s.rough=.72;
`;
const DIRT=/* glsl */`
  // Trodden and loose soil, whichever stands higher.
  // On the fans at the ends of a deck vUv.x says how far out the soil lies (1: as far as wheels carry it). On the boards it
  // breaks up into tongues, then crumbs; towards the trail (below 0) it thins out over two metres, so no seam shows.
  if(vUv.y>.5){float up=step(vUv.x,0.);if(abs(vUv.x)+mix(.85,.50,up)*(rrFbm(vWorld.xz*1.7+7.)-.5)+.42*(rrNoise(vWorld.xz*8.3)-.5)+.40*(rrNoise(vWorld.xz*31.)-.5)+mix(.22,1.05,up)*(rrNoiseAt(gl_FragCoord.xy)-.5)>1.)discard;}
  vec2 q=vec2(vWorld.x,-vWorld.z)/4.;vec4 c=texture(uLandC,vec3(q,1.),uAir.w),n=texture(uLandN,vec3(q,1.),uAir.w),e=texture(uLandC,vec3(q,0.),uAir.w),m=texture(uLandN,vec3(q,0.),uAir.w);
  float k=smoothstep(-.12,.12,e.a-c.a+1.7*(rrNoise(vWorld.xz*1.1)-.25));e.rgb*=vec3(.62,.60,.59);c=mix(c,e,k*.8);n=mix(n,m,k*.8);
  s.albedo=c.rgb*vCol.rgb*vec3(1.44,1.50,1.58)*(1.+.45*(1.-rrGround(vWorld).r));vec2 d=(n.xy*2.-1.)*.85;s.normal=normalize(G+vec3(d.x,0.,-d.y));s.rough=n.z;s.ao=n.w*vCol.a;s.f0=.009;
`;

function materials(kit,maps,soil) {
  const wood=(name,o)=>kit.surface({name,...maps,vertexColors:true,normalScale:1.25,vertexHead:'in vec4 aSurf;out vec4 vSurf;',vary:'vSurf=aSurf;',fragmentHead:NOISE,surface:'{'+WOOD+'}',after:SHADE,...o});
  const deck=(name,o)=>wood(name,{vertexHead:'in vec4 aSurf;in vec4 aRoad;in vec2 aLine;out vec4 vSurf;out vec4 vRoad;out vec2 vLine;',vary:'vSurf=aSurf;vRoad=aRoad;vLine=aLine;',fragmentHead:NOISE+'in vec4 vRoad;in vec2 vLine;',surface:'{'+DECK+'}',normalScale:1.05,...o});
  return {
    wood:wood('timber'),deck:deck('deck'),
    wet:deck('wet deck',{reflect:true,defines:{MESH:''}}),
    cloth:kit.surface({name:'canvas',dynamic:true,vertexColors:true,side:T.DoubleSide,leaf:{color:0xffffff,strength:1},roughness:.8,
      vertexHead:'in vec4 aSurf;out vec4 vSurf;',vary:'vSurf=aSurf;',fragmentHead:CLOTH,surface:FABRIC,depth:'if(weave(vUv,vSurf.x)<.5)discard;',
      deform:'if(aSurf.y>0.)p+=n*aSurf.y*(.10*sin(t*1.9+aSurf.z*6.28+p.x*1.7+p.z*1.3)+.035*sin(t*4.7+aSurf.z*9.+p.y*3.));'}),
    shade:kit.surface({name:'timber shade',shadowSide:T.DoubleSide}), // only ever drawn into shadow maps
    dirt:kit.surface({name:'packed fill',vertexColors:true,uniforms:{uLandC:{value:soil.color},uLandN:{value:soil.normal}},fragmentHead:'uniform mediump sampler2DArray uLandC;uniform mediump sampler2DArray uLandN;',surface:DIRT})
  };
}

// ------------------------------------------------------------------ builder
// Copies library pieces into one growing mesh. Every vertex gets a tint and
// aSurf: wetness, moss, paint, glow. Colours are linear.
// lod 0: every bevel and bolt, 1: plain shapes, 2: outline and tone.
function builder(lib,meta,roads=false,lod=0) {
  let v0=0,i0=0;const runs=[];
  let n=0,m=0,cap=1<<14,room=1<<15,P=new Float32Array(cap*3),N=new Int16Array(cap*4),U=new Float32Array(cap*2),C=new Uint8Array(cap*4),S=new Uint8Array(cap*4),R=roads?new Float32Array(cap*4):null,I=new Uint32Array(room);
  const more=(a,k)=>{const b=new a.constructor(k);b.set(a);return b;};
  function need(v,i) {
    if(n+v>cap){while(n+v>cap)cap*=2;P=more(P,cap*3);N=more(N,cap*4);U=more(U,cap*2);C=more(C,cap*4);S=more(S,cap*4);if(R)R=more(R,cap*4);}
    if(m+i>room){while(m+i>room)room*=2;I=more(I,room);}
  }
  let ox=0,oy=0,oz=0,fc=1,fs=0;const E={k:1,moss:0,wet:0,open:1},r=rng(911);
  const c8=v=>v<=0?0:v>=1?255:v*255+.5|0;
  function emit(x,y,z,a,b,c,u,v,cr,cg,cb,ca,wet,mo,paint,glow) {
    if(n===cap)need(1,0); // a write past the end would be lost without a word
    const X=ox+x*fc+z*fs,Z=oz-x*fs+z*fc,A=a*fc+c*fs,D=-a*fs+c*fc,l=32767/(Math.sqrt(a*a+b*b+c*c)||1);
    P[3*n]=X;P[3*n+1]=y+oy;P[3*n+2]=Z;N[4*n]=A*l;N[4*n+1]=b*l;N[4*n+2]=D*l;U[2*n]=u;U[2*n+1]=v;
    let k=1;if(api.env){E.k=1;E.moss=0;E.wet=0;E.open=1;api.env(E,X,y+oy,Z,A*l/32767,b*l/32767,D*l/32767);k=E.k;ca*=E.open;mo+=E.moss;wet+=E.wet;}
    C[4*n]=c8(cr*k);C[4*n+1]=c8(cg*k);C[4*n+2]=c8(cb*k);C[4*n+3]=c8(ca);S[4*n]=c8(wet);S[4*n+1]=c8(mo);S[4*n+2]=c8(paint);S[4*n+3]=c8(glow);return n++;
  }
  // look: strip, tint, wet, moss, paint (colour), all (paint the grain too), glow, u, old, flip
  function copy(name,look,place) {
    const g=lib[name];if(!g)throw new Error('No timber piece '+name);
    const {p,q,t,c,count}=g,i=look.top?g.top:g.i,s=meta.strips[look.strip||'plank1'],v0=s[0],dv=s[1]-s[0],u0=look.u??r(),f=look.flip?-1:1,iron=/^(gusset|plate|strap|bolt)/.test(name)&&look.strip!=='rope',tint=iron?look.tint||STEEL:dye(look),paint=look.paint,start=n,O=copy.out;
    need(count,i.length);
    for(let k=0;k<count;k++){
      const ao=c[4*k]/255,mode=c[4*k+1],pm=c[4*k+3]/255,own=paint&&(pm>0||look.all&&mode>200);
      place(p[3*k],p[3*k+1],p[3*k+2],q[4*k],q[4*k+1],q[4*k+2],O);
      let u=t[2*k],v=t[2*k+1];if(mode>200){u=f*(u+O[6])+u0;v=v0+dv*v;}else if(mode>90&&look.old)u+=meta.old;
      if(look.leaf){const v=ao*(.62+.76*c[4*k+2]/255),l=look.leaf;emit(O[0],O[1],O[2],O[3],O[4],O[5],u,v,l[0]*v,l[1]*v,l[2]*v,.92,0,pm*.4,u0,1);continue;}
      if(look.canvas){
        // Stretched cloth: panels alternate, the valance carries the third colour.
        const l=look.canvas[mode>128?2:c[4*k+2]>128?1:0];emit(O[0],O[1],O[2],O[3],O[4],O[5],O[0]*.25,O[2]*.25,l[0],l[1],l[2],.34,0,pm*.5+(mode>128?0:.05),u0,ao);continue;
      }
      const w=own?paint:mode>90||iron?tint:look.fixed||WHITE;
      emit(O[0],O[1],O[2],O[3],O[4],O[5],u,v,w[0]*ao,w[1]*ao,w[2]*ao,look.tape?0:1,look.wet||0,own?(look.moss||0)*.6:look.moss||0,own?Math.max(pm,look.all?1:0):0,c[4*k+2]/255*(look.glow??1)+(look.grip||0));
      if(R){R[4*n-4]=O[7];R[4*n-3]=O[8];R[4*n-2]=O[9];R[4*n-1]=O[10];}
    }
    for(let k=0;k<i.length;k++)I[m++]=i[k]+start;
  }
  copy.out=new Float64Array(11);
  // Each structure has its own wood stain, on top of the tone of every piece.
  const dye=look=>{const t=look.tint||WHITE,k=api.stain;return k&&!/stone|steel|rope/.test(look.strip||'')?[t[0]*k[0],t[1]*k[1],t[2]*k[2]]:t;};
  const api={env:null,stain:null,E,lod,rand:r,
    // Every piece is a run of triangles with its place along the course.
    mark(){v0=n;i0=m;},
    done(key,cast=true){if(m===i0)return key;let a=1e9,b=-1e9;for(let k=v0;k<n;k++){const s=-P[3*k+2];if(s<a)a=s;if(s>b)b=s;}key??=a;runs.push([key,b,i0,m,cast]);return key;},
    strip:name=>meta.strips[name],road(i,a,b,c,e){R[4*i]=a;R[4*i+1]=b;R[4*i+2]=c;R[4*i+3]=e;},get size(){return n;},get triangles(){return m/3;},copy,emit,need,tri(a,b,c){if(m+3>room)need(0,3);I[m++]=a;I[m++]=b;I[m++]=c;},
    // Everything until the next call is placed relative to this point, turned by yaw.
    at(x=0,y=0,z=0,yaw=0){ox=x;oy=y;oz=z;fc=Math.cos(yaw);fs=Math.sin(yaw);return api;},
    // A long piece from A to B, w wide and h high; its ends keep their shape.
    long(name,A,B,w,h=w,look={}) {
      if(lod){look={...look,...(look.paint||{tint:(look.tint||WHITE).map(v=>v*lib[name].mean)})};return ROUND.test(name)?api.tube([A,B],w,{strip:look.strip,tint:look.tint,paint:look.paint,moss:look.moss,wet:look.wet,u:look.u,cap:look.old?'end1':'end0',reps:1,...(look.taper&&{scale:t=>mix(1,look.taper,t)})},lod>1?5:8):api.stick(A,B,w,h,look);}
      let ax=B[0]-A[0],ay=B[1]-A[1],az=B[2]-A[2];const len=Math.hypot(ax,ay,az)||1e-6;ax/=len;ay/=len;az/=len;
      let [ux,uy,uz]=look.up||(Math.abs(ay)>.97?[0,0,1]:[0,1,0]);
      let zx=ay*uz-az*uy,zy=az*ux-ax*uz,zz=ax*uy-ay*ux;let l=Math.hypot(zx,zy,zz)||1;zx/=l;zy/=l;zz/=l;
      let yx=zy*az-zz*ay,yy=zz*ax-zx*az,yz=zx*ay-zy*ax;
      if(look.roll){const c=Math.cos(look.roll),s=Math.sin(look.roll),a=[yx,yy,yz];yx=c*a[0]+s*zx;yy=c*a[1]+s*zy;yz=c*a[2]+s*zz;zx=c*zx-s*a[0];zy=c*zy-s*a[1];zz=c*zz-s*a[2];}
      const half=len/2,e=.05,k=(half-e)/(1-e),cx=(A[0]+B[0])/2,cy=(A[1]+B[1])/2,cz=(A[2]+B[2])/2,thin=look.taper??1,sag=look.sag||0;
      copy(name,look,(x,y,z,a,b,c,O)=>{
        const f=Math.abs(x),X=f>1-e?Math.sign(x)*(half-(1-f)):x*k,g=mix(1,thin,(x+1)/2),Y=y*h*g-sag*(1-(X/half)**2),Z=z*w*g;b/=h;c/=w;const q=Math.sqrt(a*a+b*b+c*c)||1;a/=q;b/=q;c/=q;
        O[0]=cx+ax*X+yx*Y+zx*Z;O[1]=cy+ay*X+yy*Y+zy*Z;O[2]=cz+az*X+yz*Y+zz*Z;O[3]=ax*a+yx*b+zx*c;O[4]=ay*a+yy*b+zy*c;O[5]=az*a+yz*b+zz*c;O[6]=(X-x)/4;
      });return api;
    },
    // A finished piece at a point. face: where its top points, right: its x axis; or yaw, pitch, roll.
    put(name,at,look={}) {
      if(lod&&(lod>1?/^(bolt|gusset|plate|strap|coil|paddle|moss|fern|stone[13])/:/^bolt/).test(name))return api;
      if(lod&&lib[name+'_1'])name+='_1';
      const [sx,sy,sz]=sizes(look),[X,Y,Z]=axes(look);
      copy(name,look,(x,y,z,a,b,c,O)=>{x*=sx;y*=sy;z*=sz;a/=sx;b/=sy;c/=sz;
        O[0]=at[0]+X[0]*x+Y[0]*y+Z[0]*z;O[1]=at[1]+X[1]*x+Y[1]*y+Z[1]*z;O[2]=at[2]+X[2]*x+Y[2]*y+Z[2]*z;O[3]=X[0]*a+Y[0]*b+Z[0]*c;O[4]=X[1]*a+Y[1]*b+Z[1]*c;O[5]=X[2]*a+Y[2]*b+Z[2]*c;O[6]=0;});return api;
    },
    // Twelve-triangle timber for places nobody looks at closely.
    stick(A,B,w,h=w,look={}) {
      const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=Math.hypot(...d)||1e-6;d.forEach((v,k)=>d[k]=v/l);const up=look.up||(Math.abs(d[1])>.97?[0,0,1]:[0,1,0]);
      const Z=cross(d,up),zl=Math.hypot(...Z)||1;Z.forEach((v,k)=>Z[k]=v/zl);const Y=cross(Z,d),st=meta.strips[look.strip||'plank1'],u0=look.u??r(),tint=look.paint||dye(look),pn=look.paint?1:0,sp=Math.min(1,.10+.9);
      need(24,36);const face=(o,a,b,nrm,u,v,cap)=>{const i=n;for(const [f,g] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const q=[0,1,2].map(k=>o[k]+a[k]*f+b[k]*g);let U_,V_;
        if(cap){const p=meta.patches[look.old?'square1':'square0'];U_=mix(p[0],p[2],.5+f*.48);V_=mix(p[1],p[3],.5+g*.48);}else{U_=u0+u+f*l/8;V_=mix(st[0],st[1],.5+g*.5*v);}
        emit(q[0],q[1],q[2],nrm[0],nrm[1],nrm[2],U_,V_,tint[0],tint[1],tint[2],1,look.wet||0,look.moss||0,pn,0);}api.tri(i,i+1,i+2);api.tri(i,i+2,i+3);};
      const M=[0,1,2].map(k=>(A[k]+B[k])/2),D=d.map(v=>v*l/2),W=Z.map(v=>v*w/2),H=Y.map(v=>v*h/2),neg=v=>v.map(a=>-a),add=(a,b)=>a.map((v,k)=>v+b[k]);
      face(add(M,H),D,neg(W),Y,0,Math.min(1,w/.18)*sp);if(lod>1&&look.strip==='shakes')return api;face(add(M,neg(H)),D,W,neg(Y),.3,Math.min(1,w/.18)*sp);face(add(M,W),D,H,Z,.6,Math.min(1,h/.18)*sp);face(add(M,neg(W)),D,neg(H),neg(Z),.9,Math.min(1,h/.18)*sp);
      if(lod>1)return api;
      face(add(M,D),W,neg(H),d,0,1,true);face(add(M,neg(D)),W,H,neg(d),0,1,true);return api;
    },
    // A profile [[y, z], ...] (counter-clockwise seen from the start) drawn along a path. v: strip range per edge.
    sweep(path,prof,look={}) {
      if(lod){
        // Squared profiles lose their chamfers, round ones half their sides, and long lines a few bends.
        if(prof.length===8&&!look.round){const b=Math.max(...prof.map(q=>q[0])),a=Math.max(...prof.map(q=>q[1]));prof=[[-b,a],[b,a],[b,-a],[-b,-a]];look={...look,v:look.v&&[0,2,4,6].map(i=>look.v[i])};}
        else if(lod>1&&prof.length>=8){prof=prof.filter((_,i)=>i%2===0);look={...look,v:look.v?.filter((_,i)=>i%2===0)};}
        const e=path.length-1,k=lod>1?3:2;if(e>3&&!look.exact)path=path.filter((_,i)=>i%k===0&&i<=e-k/2||i===e);
      }
      const st=meta.strips[look.strip||'plank1'],u0=look.u??r(),tint=look.paint||dye(look),pn=look.paint?1:0,k=prof.length,L=[0];for(let j=1;j<path.length;j++)L[j]=L[j-1]+dist(path[j],path[j-1]);
      const F=path.map((p,j)=>{const a=path[Math.max(0,j-1)],b=path[Math.min(path.length-1,j+1)],d=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),Z=unit(cross(d,look.up||(Math.abs(d[1])>.97?[0,0,1]:[0,1,0]))),Y=cross(Z,d);return [p,Y,Z,d];});
      need(path.length*k*2+k*2,(path.length-1)*k*6+k*6);
      for(let e=0;e<k;e++){
        if(look.skip?.includes(e))continue;const a=prof[e],b=prof[(e+1)%k],ny=b[1]-a[1],nz=a[0]-b[0],l=Math.hypot(ny,nz)||1,span=Math.min(1,l/.17),V=look.v?.[e]||[.5-span/2,.5+span/2],i0=n;
        const round=look.round;
        F.forEach(([p,Y,Z],j)=>{const g=look.scale?look.scale(j/(path.length-1)):1;for(const [q,v] of [[a,V[0]],[b,V[1]]]){
          let cy=-ny/l,cz=-nz/l;if(round){const m=Math.hypot(q[0],q[1])||1;cy=q[0]/m;cz=q[1]/m;}
          emit(p[0]+(Y[0]*q[0]+Z[0]*q[1])*g,p[1]+(Y[1]*q[0]+Z[1]*q[1])*g,p[2]+(Y[2]*q[0]+Z[2]*q[1])*g,Y[0]*cy+Z[0]*cz,Y[1]*cy+Z[1]*cz,Y[2]*cy+Z[2]*cz,u0+L[j]/4+e*.21*(round?0:1),mix(st[0],st[1],v),tint[0]*(look.shade?.[e]??1),tint[1]*(look.shade?.[e]??1),tint[2]*(look.shade?.[e]??1),1,look.wet||0,look.moss||0,pn,look.glow||0);
          if(R)R.fill(0,4*n-4,4*n);}
          if(j){const c=i0+2*j;api.tri(c-2,c,c-1);api.tri(c,c+1,c-1);}});
      }
      if(look.caps!==false)for(const j of [0,path.length-1]){const [p,Y,Z,d]=F[j],s=j?1:-1,i0=n,c=meta.patches[look.cap||'square0'],R0=Math.max(...prof.map(q=>Math.max(Math.abs(q[0]),Math.abs(q[1]))));
        for(const q of prof)emit(p[0]+Y[0]*q[0]+Z[0]*q[1],p[1]+Y[1]*q[0]+Z[1]*q[1],p[2]+Y[2]*q[0]+Z[2]*q[1],d[0]*s,d[1]*s,d[2]*s,mix(c[0],c[2],.5+.48*q[1]/R0),mix(c[1],c[3],.5+.48*q[0]/R0),tint[0],tint[1],tint[2],1,look.wet||0,look.moss||0,pn,look.glow||0);
        for(let q=1;q<k-1;q++)if(s>0)api.tri(i0,i0+q+1,i0+q);else api.tri(i0,i0+q,i0+q+1);}
      return api;
    },
    tube(path,r,look={},n=6){if(lod>1&&r<.05)return api;if(lod)n=Math.min(n,r<.05?4:n);const p=Array.from({length:n},(_,i)=>[r*Math.cos(TAU*i/n),-r*Math.sin(TAU*i/n)]),reps=look.reps||1;return api.sweep(path,p,{strip:'rope',round:true,cap:'end0',...look,v:p.map((_,i)=>[(i*reps/n)%1,(i*reps/n)%1+reps/n])});},
    // Pieces in order along the course: where each begins, how far everything up to it reaches, where its triangles are.
    geometry() {
      let index=I.slice(0,m);
      if(runs.length){
        runs.sort((a,b)=>a[0]-b[0]);const c=runs.length,q={keys:new Float32Array(c),ends:new Float32Array(c),offs:new Uint32Array(c+1),cast:runs.map(a=>a[4])};let o=0,far=-1e9;index=new Uint32Array(m);
        runs.forEach(([k,e,a,b],i)=>{q.keys[i]=k;q.ends[i]=far=Math.max(far,e);index.set(I.subarray(a,b),o);o+=b-a;q.offs[i+1]=o;});api.runs=q;
      }
      const g=new T.BufferGeometry(),A=(a,k,norm)=>new T.BufferAttribute(a.slice(0,n*k),k,norm);
      g.setAttribute('position',A(P,3));g.setAttribute('normal',A(N,4,true));g.setAttribute('uv',A(U,2));g.setAttribute('color',A(C,4,true));g.setAttribute('aSurf',A(S,4,true));if(R){g.setAttribute('aRoad',A(R,4));const q=new Float32Array(2*n);for(let k=0;k<n;k++){const l=racing(-P[3*k+2]);q[2*k]=l[0];q[2*k+1]=l[1];}g.setAttribute('aLine',new T.BufferAttribute(q,2));}
      g.setIndex(new T.BufferAttribute(n>65535?index:Uint16Array.from(index),1));g.computeBoundingSphere();return g;
    }
  };
  return api;
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],WHITE=[1,1,1],ROUND=/^(log|pole|bark)/;
const sizes=look=>{const s=look.scale??1;return Array.isArray(s)?s:[s,s,s];};
// Directions of a placed piece. face: where its top points, right: its x axis; or yaw, pitch, roll.
function axes(look) {
  if(look.face){const Y=look.face,X=look.right||(Math.abs(Y[1])>.9?[1,0,0]:[-Y[2],0,Y[0]]);return [X,Y,cross(X,Y)];}
  const a=look.yaw||0,b=look.pitch||0,c=look.roll||0,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
  return [[ca*cc+sa*sb*sc,cb*sc,-sa*cc+ca*sb*sc],[-ca*sc+sa*sb*cc,cb*cc,sa*sc+ca*sb*cc],[sa*cb,-sb,ca*cb]];
}
// Lays every piece into all three versions, with the same grain and tint, and hands its outline to the shadows.
function levels(lib,meta,roads,shade,edges=[NEAR,MID]) {
  const L=[0,...edges].map((_,k)=>k).map(k=>builder(lib,meta,roads,k)),r=rng(911),own=o=>({...o,u:o.u??r()});
  const lay=(f,{key,from=0,to=2,cast}={})=>{for(let k=from;k<=to&&k<L.length;k++){L[k].mark();f(L[k],k);key=L[k].done(key,cast);}return api;};
  const api={L,edges,lay,shade,rand:r,strip:L[0].strip,
    get env(){return L[0].env;},set env(f){for(const b of L)b.env=f;},set stain(v){for(const b of L)b.stain=v;},
    get size(){return L.reduce((k,b)=>k+b.size,0);},get triangles(){return L.reduce((k,b)=>k+b.triangles,0);},
    at(...a){for(const b of L)b.at(...a);shade?.at(...a);return api;},
    long(name,A,B,w,h=w,o={}){o=own(o);shade?.bar(A,B,w,h,o,ROUND.test(name));return lay(b=>b.long(name,A,B,w,h,o));},
    stick(A,B,w,h=w,o={}){o=own(o);shade?.bar(A,B,w,h,o);return lay(b=>b.stick(A,B,w,h,o));},
    put(name,p,o={}){o=own(o);shade?.put(name,p,o,lib);return lay(b=>b.put(name,p,o));},
    sweep(path,prof,o={}){o=own(o);shade?.sweep(path,prof,o);return lay(b=>b.sweep(path,prof,o));},
    tube(path,q,o={},n=6){o=own(o);if(q>.01)shade?.sweep(path,[[q,0],[0,q],[-q,0],[0,-q]],{...o,round:q});return lay(b=>b.tube(path,q,o,n));}
  };
  return api;
}
// ----------------------------------------------------------------- shadows
// What the sun sees of a structure: each timber is one flat strip through its axis, turned to face the light,
// so its outline is exact and its lit side never shades itself. loose: the light may come from elsewhere (lobby).
const SUN=[-.7796,.4695,-.4145],PART=12;
function shades(loose=false) {
  const V=[],F=[];let ox=0,oy=0,oz=0,fc=1,fs=0;
  const at=p=>[ox+p[0]*fc+p[2]*fs,p[1]+oy,oz-p[0]*fs+p[2]*fc],turn=v=>[v[0]*fc+v[2]*fs,v[1],-v[0]*fs+v[2]*fc];
  const v=(p,n,k=0)=>{V.push(p[0]+n[0]*k,p[1]+n[1]*k,p[2]+n[2]*k);return V.length/3-1;},O=[0,0,0];
  const strip=(path,reach)=>{let a,b;path.forEach((p,j)=>{const q=path[Math.max(0,j-1)],w=path[Math.min(path.length-1,j+1)],d=unit([w[0]-q[0],w[1]-q[1],w[2]-q[2]]),n=unit(cross(d,SUN)),[lo,hi]=reach(j,n,d),e=v(p,n,lo),f=v(p,n,hi);if(j)F.push([a,b,f],[a,f,e]);a=e;b=f;});};
  // Half a box, the three sides turned away from the light; all six when that can change.
  const block=(M,...H)=>{H.forEach((h,i)=>{const [p,q]=[H[(i+1)%3],H[(i+2)%3]],s=dot(h,SUN)>0?-1:1;for(const e of loose?[s,-s]:[s]){const k=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([f,g])=>v([0,1,2].map(c=>M[c]+h[c]*e+p[c]*f+q[c]*g),O));F.push([k[0],k[1],k[2]],[k[0],k[2],k[3]]);}});};
  const api={
    at(x=0,y=0,z=0,yaw=0){ox=x;oy=y;oz=z;fc=Math.cos(yaw);fs=Math.sin(yaw);return api;},
    bar(A,B,w,h,o,round) {
      if(o.cast===false)return;const d=unit([B[0]-A[0],B[1]-A[1],B[2]-A[2]]),l=dist(A,B),u=o.up||(Math.abs(d[1])>.97?[0,0,1]:[0,1,0]),D=turn(d),Z=turn(unit(cross(d,u))),Y=cross(Z,D);A=at(A);B=at(B);
      if(round){w*=1.75;h*=1.75;}
      if(loose||!round&&(Math.max(w,h)>.4*l||Math.hypot(...cross(D,SUN))<.35))return block(lerp3(A,B,.5),D.map(q=>q*l/2),Y.map(q=>q*(h/2-.006)),Z.map(q=>q*(w/2-.006)));
      strip([A,B],(j,n)=>{const k=round?w/1.75*(j?o.taper??1:1):(Math.abs(dot(Y,n))*h+Math.abs(dot(Z,n))*w)/2;return [-k,k];});
    },
    sweep(path,prof,o) {
      if(o.cast===false)return;const e=path.length-1;strip(path.map(at),(j,n,d)=>{
        const g=o.scale?o.scale(j/e):1;if(o.round>0)return [-o.round*g,o.round*g];
        const Z=unit(cross(d,turn(o.up||(Math.abs(d[1])>.97?[0,0,1]:[0,1,0])))),Y=cross(Z,d),a=dot(Y,n),b=dot(Z,n);let lo=1e9,hi=-1e9;for(const q of prof){const k=(a*q[0]+b*q[1])*g;lo=Math.min(lo,k);hi=Math.max(hi,k);}return [lo,hi];});
    },
    put(name,p,o,lib) {
      if(o.cast===false||!/^(marker|lantern|stone|hoop|coil)/.test(name))return;const S=sizes(o),[X,Y,Z]=axes(o).map(turn),g=lib[name],M=at(p),to=(x,y,z)=>[0,1,2].map(c=>M[c]+X[c]*x*S[0]+Y[c]*y*S[1]+Z[c]*z*S[2]);
      if(name==='hoop'){const h=lib.hoop_1,k=[];for(let i=0;i<h.count;i++)k.push(v(to(h.p[3*i],h.p[3*i+1],h.p[3*i+2]),O));for(let i=0;i<h.i.length;i+=3)F.push([k[h.i[i]],k[h.i[i+1]],k[h.i[i+2]]]);return;}
      const c=[0,1,2].map(i=>(g.lo[i]+g.hi[i])/2),h=[0,1,2].map(i=>(g.hi[i]-g.lo[i])/2);
      if(/^stone/.test(name)){ // an octahedron is enough for a boulder
        if(Math.max(...S)<.42)return;const k=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,1,0],[0,-1,0]].map(d=>v(to(...d.map((q,i)=>c[i]+q*h[i]*1.02)),O));for(let i=0;i<4;i++)F.push([k[i],k[4],k[(i+1)%4]],[k[(i+1)%4],k[5],k[i]]);return;}
      const f=/^lantern/.test(name)?.8:.94;block(to(...c),X.map(q=>q*h[0]*S[0]*f),Y.map(q=>q*h[1]*S[1]*f),Z.map(q=>q*h[2]*S[2]*f));
    },
    // A grid of points, for decks and closed roofs.
    sheet(G){const id=G.map(R=>R.map(p=>v(at(p),O)));for(let j=1;j<G.length;j++)for(let i=1;i<G[j].length;i++)F.push([id[j-1][i-1],id[j-1][i],id[j][i]],[id[j-1][i-1],id[j][i],id[j][i-1]]);},
    get triangles(){return F.length;},
    // One mesh. pieces: its triangles for every PART metres, so that each shadow map draws only what lies in it.
    geometries() {
      const by=new Map(),g=new T.BufferGeometry();for(const f of F){const k=Math.floor(-(V[3*f[0]+2]+V[3*f[1]+2]+V[3*f[2]+2])/3/PART);if(!by.has(k))by.set(k,[]);by.get(k).push(...f);}
      g.setAttribute('position',new T.BufferAttribute(new Float32Array(V),3));g.setIndex(new T.BufferAttribute(V.length/3>65535?new Uint32Array(F.flat()):new Uint16Array(F.flat()),1));g.userData.pieces=by;return [g];
    }
  };
  return api;
}
const lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const curve=(a,b,step,f)=>{const n=Math.max(1,Math.ceil((b-a)/step));return Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n));};
// Natural spread of tone: brightness k, warmth h.
const tone=(r,k=.86,v=.16,h=.05,w=0)=>{const a=k+(r()-.5)*2*v,b=(r()-.5)*2*h;return [a*(1+b),a*(1-w*.55),a*(1-b-w)];};
// The tone of one deck board: the five strips of the atlas are brought to the same brightness first.
const EVEN={plank0:.93,plank1:1.13,plank2:1.17,plank3:.93,plank4:.86};
const ply=(r,strip,k,v,h,w)=>{const t=tone(r,k,v,h,w);return t.map(c=>c*EVEN[strip]);};
// The exact riding surface at s, evaluated once per row of boards.
const row=s=>({s,c:center(s),y:base(s)+ramp(s),b:bend(s)});
const lift=(o,x)=>{const e=clamp((Math.abs(x)-1.45)/1.55);return o.y+e*e*(.21+Math.max(0,-Math.sign(x)*o.b)*1.26);};
const top=(s,x)=>base(s)+ramp(s)+bank(s,x);
// Where the two wheel grooves of the trail run (see soil.mjs): metres off the middle of the lane, and half their distance.
const racing=(()=>{const known=new Map(),at=i=>{let v=known.get(i);if(!v){const s=i/4,L=terrain.along(s),b=bend(s),k=Math.abs(b);known.set(i,v=[(.62*Math.sin(L*.061)+.4*Math.sin(L*.137+1.3))*(1-.6*k)-1.6*b,mix(.46+.12*Math.sin(L*.071+1.1)+.06*Math.sin(L*.173),.36,k)]);}return v;};
  return s=>{const i=Math.floor(s*4),t=s*4-i,a=at(i),b=at(i+1);return [mix(a[0],b[0],t),mix(a[1],b[1],t)];};})();
// How much soil the wheels have carried onto the boards, d metres from the trail.
const mud=d=>.04+.96*Math.exp(-Math.max(0,d)/1.7);

// -------------------------------------------------------------------- decks
const THICK=.045,warps=new Map();
// Where a board bends: more columns where the lane curls up at its edges.
function warp(a,b) {
  const key=a.toFixed(3)+b.toFixed(3);if(warps.has(key))return warps.get(key);
  const N=60,acc=[0];for(let i=0;i<N;i++){const x=Math.abs(mix(a,b,(i+.5)/N));acc.push(acc[i]+.16+smooth((x-1.3)/.35));}
  const out=[];for(let k=0;k<=7;k++){const want=acc[N]*k/7;let i=0;while(i<N-1&&acc[i+1]<want)i++;out.push(mix(a,b,(i+(want-acc[i])/(acc[i+1]-acc[i]))/N));}
  warps.set(key,out);return out;
}
// One board across a lane from x0 to x1 between s0 and s1, laid on the riding surface.
const BENDS=[[],[-2.6,-2.1,-1.5,1.5,2.1,2.6],[-2.3,-1.5,1.5,2.3]];
function board(b,lod,o,q,lane,x0,x1,look) {
  const X=lod?[x0,...BENDS[lod].filter(x=>x>x0+.15&&x<x1-.15),x1]:[x0,...warp(x0+.008,x1-.008),x1],w=q.s-o.s,ya=X.map(x=>lift(o,x)),yb=X.map(x=>lift(q,x)),last=X.length-1,cx=lane*LANE,over=x=>look.clear===undefined?CLEAR:mix(look.clear,CLEAR,smooth((Math.abs(x)-1.7)/1)),zero=look.zero||0;
  if(lod){
    const st=b.strip(look.strip),u=look.u,t=look.paint||look.tint,id=[];b.need(2*X.length,6*X.length);
    X.forEach((x,i)=>{for(const f of [0,1]){
      const i0=Math.max(0,i-1),i1=Math.min(last,i+1),m=(ya[i1]-ya[i0])/(X[i1]-X[i0]),k=b.emit(mix(o.c,q.c,f)+cx+x,mix(ya[i],yb[i],f)+over(x),-mix(o.s,q.s,f),-m,1,(yb[i]-ya[i])/w-m*(q.c-o.c)/w,u+x/4,mix(st[0],st[1],f),t[0]*.94,t[1]*.94,t[2]*.94,look.tape&&lod<2?0:1,look.wet||0,look.moss||0,look.paint?1:0,look.grip||0);
      b.road(k,x,mix(o.s,q.s,f)-zero,(f-.5)*w,Math.min(x-x0,x1-x));id.push(k);}
      if(i){const n=2*i;b.tri(id[n-2],id[n],id[n-1]);b.tri(id[n],id[n+1],id[n-1]);}});
    return;
  }
  const tl=Math.hypot(q.c-o.c,1*(yb[4]-ya[4]),w),tx=(q.c-o.c)/tl,tz=-w/tl;
  b.copy(look.piece,look,(px,py,pz,a,b,c,O)=>{
    const i=Math.abs(px)>.9925?(px<0?0:last):Math.round((px+.985)/1.97*7)+1,x=X[i],f=.5-pz,y=mix(ya[i],yb[i],f),i0=Math.max(0,i-1),i1=Math.min(last,i+1),m=(ya[i1]-ya[i0]+yb[i1]-yb[i0])/2/(X[i1]-X[i0]),ty=(yb[i]-ya[i])/tl;
    let nx=-m,ny=1,nz=(yb[i]-ya[i])/w-m*(q.c-o.c)/w;const l=Math.sqrt(nx*nx+ny*ny+nz*nz);nx/=l;ny/=l;nz/=l;const h=py*THICK+over(x);
    O[0]=mix(o.c,q.c,f)+cx+x+nx*h;O[1]=y+ny*h;O[2]=-mix(o.s,q.s,f)+nz*h;a/=1.4;b/=THICK;c/=w;const e=Math.sqrt(a*a+b*b+c*c)||1;a/=e;b/=e;c/=e;
    O[3]=a+nx*b-tx*c;O[4]=a*m+ny*b-ty*c;O[5]=nz*b-tz*c;O[6]=(x-px)/4;O[7]=x;O[8]=mix(o.s,q.s,f)-zero;O[9]=pz*w;O[10]=Math.min(x-x0,x1-x);
  });
}
const JOINTS=[-.95,.45,1.35,-.30,.95,-1.40],ACROSS=[-3.05,-2.6,-2.1,-1.5,0,1.5,2.1,2.6,3.05];
const mean=(L,f)=>{const n=f(L[0]).length;return Array.from({length:n},(_,i)=>L.reduce((s,q)=>s+f(q)[i],0)/L.length);};
// Rows of boards from sb back to sa, so the last one ends exactly at sb.
// under: a dark skin below the boards, for the few places where one can look up at them.
function deck(d,lane,sa,sb,o={}) {
  const r=d.rand,rows=[];let s=sb,k=r()*6|0,b=row(sb);
  while(s>sa+.03){
    const slope=Math.abs(ramp(s-.02)-ramp(s-.22))/.2,w=mix(o.w0??.165,o.w1??.265,r())/Math.hypot(1,slope);let a=s-w;if(a<sa+.09)a=sa;
    const g=(o.gap??.0045)+r()*.004,q=row(a),lo={...row(a+g)},hi={...b,s:s-g,y:b.y-(b.y-q.y)*g/(s-a),c:b.c};
    const j=JOINTS[k++%6]+(r()-.5)*.2,lip=o.lip!==undefined&&s>o.lip-(o.stripe??.42),look=x=>{const L=o.look(r,s,x);L.zero=o.lip??0;L.clear=o.clear;L.u=r();L.piece='plank'+(r()*3|0);L.top=true;if(lip){L.paint=o.accent;L.all=true;}return L;};
    const tape=!lip&&rows.length%3===1&&!!o.tape?.(s);
    rows.push({a,lo,hi,lip,tape,boards:[[-3-.03-.05*r(),j-.003,look(-1.5)],[j+.003,3+.03+.05*r(),look(1.5)]]});
    s=a;b=q;
  }
  // Seen from afar three rows are one, in their average tone.
  for(let i=0;i<rows.length;){
    let n=1;while(n<3&&i+n<rows.length&&rows[i+n].lip===rows[i].lip)n++;
    const set=rows.slice(i,i+n),key=set[n-1].a,all=set.flatMap(q=>q.boards.map(b=>b[2]));i+=n;
    for(const q of set)for(const [x0,x1,look] of q.boards)d.lay((b,l)=>board(b,l,q.lo,q.hi,lane,x0,x1,q.tape?{...look,tape:true}:look),{key,to:1});
    d.lay(b=>board(b,2,set[n-1].lo,set[0].hi,lane,-3.05,3.05,{...all[0],tint:mean(all,q=>q.tint),wet:mean(all,q=>[q.wet||0])[0],moss:mean(all,q=>[q.moss||0])[0]}),{key,from:2});
  }
  const G=curve(sa,sb,.7,s=>{const q=row(s);return ACROSS.map(x=>[q.c+lane*LANE+x,lift(q,x)+(o.clear??CLEAR)-.022,-s]);});d.shade?.sheet(G);
  if(o.under){const H=curve(sa,sb,1,s=>{const q=row(s);return [-3.02,-2.1,0,2.1,3.02].map(x=>[q.c+lane*LANE+x,lift(q,x)-.045,-s]);});
    o.under.lay(b=>{for(let j=1;j<H.length;j++){const id=[];b.need(10,24);for(const R of [H[j-1],H[j]])for(const p of R)id.push(b.emit(p[0],p[1],p[2],0,-1,0,p[0]/4,.9,.16,.13,.11,1,0,0,0,0));for(let i=1;i<5;i++){b.tri(id[i-1],id[i+4],id[i]);b.tri(id[i],id[i+4],id[i+5]);}}},{to:1});}
}
const at=(s,lane,x,y)=>[center(s)+lane*LANE+x,y,-s];

// -------------------------------------------------------------------- jumps
function dirt(d,ss,xs,f,shade,o={}) {
  const tint=o.tint||(()=>[.62,.60,.58]);
  d.lay(b=>{const g=[],n=xs.length;b.need(ss.length*n,ss.length*n*6);
  for(let j=0;j<ss.length;j++)for(let i=0;i<n;i++){
    const s=ss[j],x=xs[i],e=.12,y=f(s,x),[R,Q,Z]=tint(s,x),dx=(f(s,x+e)-f(s,x-e))/(2*e),ds=(f(s+e,x)-f(s-e,x))/(2*e),turn=(center(s+e)-center(s-e))/(2*e);
    const k=b.emit(center(s)+x,y,-s,-dx,1,ds-dx*turn,o.far?o.far(s,x):0,o.far?1:0,R,Q,Z,shade(s,x),0,0,0,0);g.push(k);
    if(i&&j){const a=g[(j-1)*n+i-1],c=g[(j-1)*n+i],e_=g[j*n+i-1];b.tri(a,c,e_);b.tri(c,k,e_);}
  }},o);
}
// Soil that wheels have dragged onto the first boards: a thin skin over the joint that reaches out along the riding
// line and breaks up at its edges (see DIRT). s0: where wood meets earth, dir: which way the boards run from there.
function spill(d,lane,s0,dir) {
  const ss=[-2.7,-1.9,-1.2,-.5,.1,.7,1.4,2.2,3.0,3.9].map(u=>s0+dir*u),k=s0*.37+lane*5;if(dir<0)ss.reverse();
  const cut=(s,X)=>{const x=X-lane*LANE,u=(s-s0)*dir,q=x-racing(s)[0];return u<0?u/(1.10+.50*noise(x*.9+k,3)):u/(.62+.9*noise(x*1.3+k,k)+1.75*Math.exp(-q*q*1.5));};
  dirt(d,ss,Array.from({length:29},(_,i)=>lane*LANE-3.2+6.4*i/28),(s,X)=>{const x=X-lane*LANE,u=(s-s0)*dir;return top(s,x)+(u<0?mix(.012,CLEAR+.014,smooth(1+u/.7)):CLEAR+mix(.014,.004,smooth(u/2.4)));},()=>1,{to:0,tint:s=>{const u=smooth(.5-(s-s0)*dir/2.4);return [mix(.75,.86,u),mix(.73,.93,u),mix(.73,1.05,u)];},far:cut});
}
// Timber frame under the side of a ramp: battered posts, girts, crossed braces.
function trestle(w,lane,side,S,o) {
  const r=w.rand,out=side===lane,high=s=>top(s,side*3),P=[];
  const foot=(s,h)=>side*(3.13+(out?.13*h:.02)),deep=o.judged?.20:.155;
  for(const s of S){
    let x=foot(s,1),g=floor(s,lane*LANE+x),h=high(s)-g;x=foot(s,h);g=floor(s,lane*LANE+x);h=high(s)-g;
    P.push({s,x,g,h,at:(y,off=0)=>at(s,lane,mix(x,side*3.13,clamp(y/Math.max(h,.01)))+side*off,g+y)});
  }
  const rail=(a,b,y0,y1,off,t,look)=>w.long('plank'+(r()*3|0),a.at(y0,off),b.at(y1,off),t[0],t[1],{up:[side,0,0],strip:WOODS[r()*5|0],tint:tone(r,.46,.13,.05,.32),...look});
  for(const p of P)if(p.h>.40){
    w.long('beam'+(r()*3|0),p.at(-.30),p.at(p.h-.05),deep,deep,{strip:r()<.6?'timber0':'timber1',tint:tone(r,.46,.11,.05,.34),up:[0,0,1]});
    if(p.h>.9&&o.judged)w.put('gusset',p.at(p.h-.42,deep/2+.004),{face:[side,0,0],right:[0,0,-1],scale:[.62,1,.62],tint:STEEL});
    else if(p.h>.7)for(const y of [.14,.34])w.put('bolt',p.at(p.h-y,deep/2+.03),{face:[side,0,0],right:[0,0,-1]});
    if(p.h>1.2&&!o.judged)w.put('stone'+(r()*4|0),p.at(-.02,.02),{scale:[.46,.26,.44],yaw:r()*6,strip:'stone',tint:tone(r,.42,.08,.03),moss:.10});
  }
  for(let i=1;i<P.length;i++){
    const a=P[i-1],b=P[i],low=Math.min(a.h,b.h),t=o.tier;if(low<.55)continue;
    const n=Math.max(1,Math.round((low-.25)/t));
    for(let k=0;k<n;k++){
      const a0=.12+(a.h-.55)*k/n,a1=.12+(a.h-.55)*(k+1)/n,b0=.12+(b.h-.55)*k/n,b1=.12+(b.h-.55)*(k+1)/n;
      if(k)rail(a,b,a0,b0,deep/2+.022,[.15,.04]);
      if(low/n<.62)continue;
      if(o.judged){
        for(const [p,q,u,v] of [[a,b,a0,b1],[b,a,b0,a1]])w.tube([p.at(u,.02),q.at(v,.02)],.017,{strip:'steel',caps:false,tint:STEEL},6);
        const m=lerp3(a.at((a0+a1)/2,.02),b.at((b0+b1)/2,.02),.5);w.put('plate',m,{face:[side,0,0],right:[0,0,-1],scale:[.34,1,.8],tint:STEEL});
      }else{
        rail(a,b,a0+.05,b1-.08,deep/2+.022,[.135,.036]);rail(b,a,b0+.05,a1-.08,-deep/2-.022,[.135,.036]);
        for(const [p,y] of [[a,a0+.05],[b,b1-.08]])w.put('bolt',p.at(y,deep/2+.042),{face:[side,0,0],right:[0,0,-1]});
      }
    }
  }
  return P;
}
function edge(w,lane,side,a,b,off,y0,wide,tall,look) {
  const path=curve(a,b,.65,s=>at(s,lane,side*off,top(s,side*3)+y0));
  return w.sweep(path,box(wide,tall),look);
}
const box=(w,h,c=.12)=>{const a=w/2,b=h/2,q=Math.min(w,h)*c;return [[-b+q,a],[b-q,a],[b,a-q],[b,-a+q],[b-q,-a],[-b+q,-a],[-b,-a+q],[-b,a-q]];};
const SIDE_V=[[.05,.95],[.95,.99],[.05,.95],[.95,.99],[.05,.95],[.95,.99],[.05,.95],[.95,.99]];

function jump(B,h,landing) {
  const {s:lip,judged,flight,ramp:len,height:H}=h,{wood:w,deck:d,cloth:c,dirt:e}=B,r=rng(h.s*7+(landing?3:0)),accent=judged?GOLD:MINT,back=judged?5:4,front=judged?8:5,a=lip-len,k=lip+flight;
  // Splashed and dark near the ground, a little moss in the damp corners.
  w.env=(E,x,y,z,nx,ny)=>{const g=y-base(-z);E.k=mix(.40,1,smooth((g+.02)/.8))*mix(1,.80,smooth(-ny));E.moss=.20*smooth((.9-g)/.9)*(ny>.3?1:.5);E.wet=.35*smooth((.45-g)/.5);};
  w.stain=[.74,.655,.55];
  // Soil comes up with the tyres: thick at the foot, thin towards the lip.
  const odd=p=>{const v=p();return v<.09?.74:v>.95?1.15:1;};
  const skin=(p,q)=>{const k=odd(p),strip=WOODS[judged?[2,0,4,2,1][p()*5|0]:[0,1,4,2,1,3,0][p()*7|0]];return {strip,tint:ply(p,strip,(judged?.56:landing?.50:.55)*k,.115,.03,judged?.08:.15),grip:q,wet:.2*p()};};
  const rough=p=>{const strip=WOODS[1+(p()*4|0)];return {strip,tint:ply(p,strip,.50*odd(p),.09,.03,.08),grip:.2,moss:.14,wet:.3*p()};};
  for(const lane of sides){
    if(!landing)spill(e,lane,a,1);else if(!judged)spill(e,lane,k+len,-1);
    if(!landing){
      deck(d,lane,a,lip,{look:(p,s)=>skin(p,mud(s-a)),lip,accent,stripe:judged?.66:.42,under:w,tape:s=>lip-s<(judged?2.3:1.7)});
      if(judged)dirtBack(lane);else deck(d,lane,lip+.012,lip+back,{look:rough,w0:.20,w1:.27,gap:.009,under:w});
      // Lip: a steel nose over laminated edge beams.
      w.sweep(curve(-3.06,3.06,.36,x=>at(lip+.045,lane,x,top(lip,x)+CLEAR-.055)),box(.10,.105,.2),{paint:accent,strip:'timber0'});
    }else if(judged){crib(lane);deck(d,lane,k-.36,k,{look:rough,lip:k,accent:GOLD,stripe:.4});}
    else{deck(d,lane,k+.01,k+len,{look:(p,s)=>skin(p,mud(k+len-s)),under:w,tape:s=>s-k<2.4});deck(d,lane,k-front,k,{look:rough,lip:k,accent:ICE,stripe:.24,w0:.19,w1:.25,gap:.008,under:w});}
    const spans=landing?judged?[]:[[k-front+.3,k+len-.4]]:[[a+.4,lip+back-.35]];
    for(const [s0,s1] of spans){
      // Ground in the shade below, joists on every frame, legs behind.
      dirt(e,curve(s0-1,s1+1,.8,s=>s),[-3.5,-3.1,-2.65,-2.2,-1.6,-1,0,1,1.6,2.2,2.65,3.1,3.5].map(x=>x+lane*LANE),(s,x)=>{const q=Math.abs(x-lane*LANE);return Math.min(base(s)+bank(s,x-lane*LANE)*smooth(q-2)-.05+.10*noise(s*1.3,x*1.7)*smooth((q-1.2)/1.6)+(q>3.3?-.12:0),q<3.2?top(s,x-lane*LANE)-.08:1e9);},(s,x)=>mix(1,.26,smooth((ramp(s)-.2)/1.2)*smooth((3.6-Math.abs(x-lane*LANE))/1.2)));
      for(let s=s0+.6;s<s1-.3;s+=judged?1.3:1.5){
        const y=base(s)+ramp(s),q=ramp(s);if(q<.34)continue;
        w.stick(at(s,lane,-2.98,y-.13),at(s,lane,2.98,y-.13),.09,.17,{strip:WOODS[r()*5|0],tint:[.42,.36,.30]});
        if(q>.75)for(const x of [-1.6,1.6])w.stick(at(s,lane,x,base(s)-.1),at(s,lane,x,y-.18),.13,.13,{strip:'timber1',tint:[.42,.37,.31]});
      }
      for(const x of [-2,-.7,.7,2])w.sweep(curve(s0+.3,s1-.3,.9,s=>at(s,lane,x,base(s)+bank(s,x)+ramp(s)-.085)),[[-.05,.03],[.05,.03],[.05,-.03],[-.05,-.03]],{strip:'plank1',tint:[.36,.31,.26],caps:false,skip:[1]});
    }
    for(const side of sides){
      const beam=(k_=.52)=>({strip:'plank0',tint:tone(r,k_*.93,.07,.04,.32),v:SIDE_V});
      if(!landing){
        const step=judged?1.9:1.55,S=[];for(let s=lip-.16;s>a+.6;s-=step)S.unshift(s);S.push(lip+back*.36,lip+back*.72);
        trestle(w,lane,side,S,{judged,tier:judged?1.45:1.6});
        edge(w,lane,side,a+.15,lip+.02,3.045,judged?-.235:-.165,.075,judged?.40:.27,judged?{paint:INK,strip:'plank4',v:SIDE_V}:beam());
        edge(w,lane,side,lip+.02,lip+back-.1,3.045,-.165,.075,.25,beam(.44));
        if(judged){
          edge(w,lane,side,a+.15,lip+.03,3.055,.035,.085,.05,{paint:GOLD,strip:'plank4',v:SIDE_V});
          // Kick panels along the last metres, with lights in the cap rail.
          edge(w,lane,side,lip-7.2,lip-.05,3.10,.185,.035,.23,{paint:INK,strip:'plank4',v:SIDE_V});edge(w,lane,side,lip-7.2,lip-.02,3.10,.325,.085,.045,{paint:ORANGE,strip:'plank4',v:SIDE_V});
          for(let s=lip-7;s<lip;s+=1.39)w.long('beam0',at(s,lane,side*3.155,top(s,side*3)-.35),at(s,lane,side*3.155,top(s,side*3)+.30),.075,.075,{strip:'timber1',tint:tone(r,.56,.1,.05,.12),up:[0,0,1]});
          for(let s=lip-.10;s>lip-7;s-=1.71)w.put('marker',at(s,lane,side*3.10,top(s,side*3)+.335),{paint:ORANGE,glow:1,scale:.8});
        }else{
          edge(w,lane,side,a+.6,lip-2.55,3.055,.055,.095,.085,{strip:'timber0',tint:tone(r,.54,.05,.04,.20),v:SIDE_V});
          edge(w,lane,side,lip-2.6,lip+.02,3.055,.058,.101,.091,{paint:MINT,strip:'plank4',v:SIDE_V});
          w.put('marker',at(lip-.10,lane,side*3.06,top(lip-.1,side*3)+.10),{paint:MINT,glow:1,scale:.82});
          if(side===lane)catchNet(lane,S.filter(s=>s>a+2.2&&s<lip-.4));
        }
      }else if(!judged){
        const T=[];for(let s=k-.1;s>k-front+.5;s-=1.55)T.unshift(s);for(let s=k+1.45;s<k+len-1;s+=1.55)T.push(s);
        trestle(w,lane,side,T,{tier:1.6});if(side===lane)catchNet(lane,T.filter(s=>s>k-.5&&s<k+6.4));
        edge(w,lane,side,k-front+.2,k,3.045,-.165,.075,.27,beam(.45));edge(w,lane,side,k,k+len-.2,3.045,-.165,.075,.27,beam());
        edge(w,lane,side,k-.4,k+len-.8,3.055,.055,.095,.085,{strip:'timber0',tint:tone(r,.54,.05,.04,.20),v:SIDE_V});
      }
      // Earth packed against the feet.
      const runs=landing?judged?[]:[[k-front-.2,k+len+.4]]:[[a-.4,lip+back+.2]];
      if(side===lane)for(const [p,q] of runs)dirt(e,curve(p,q,.45,s=>s),[2.75,3.0,3.25,3.55,3.9,4.3,4.7].map(x=>side*x+lane*LANE).sort((m,n)=>m-n),(s,x)=>{
        const v=Math.abs(x-lane*LANE),g=smooth((s-p)/1.2)*smooth((q-s)/1.2);const y=(v<3.02?base(s)+.2:floor(s,x))-.05+g*(.09+.30*noise(s*.9,side*3+lane))*smooth((4.55-v)/1.0)*(.7+.6*noise(s*3.1,x*3.3));return v<3.02?Math.min(y,top(s,x-lane*LANE)-.08):y;},()=>.9);
    }
  }
  // Catch net along the outer edge: posts bolted to the frame, ropes, knotted cord between.
  function catchNet(lane,P) {
    if(P.length<2)return;const x=lane*3.17,y=s=>top(s,lane*3),path=P.flatMap((s,i)=>i?[(s+P[i-1])/2,s]:[s]),sag=s=>{const i=P.findIndex(p=>p>=s-1e-6),q=i>0?(s-P[i-1])/(P[i]-P[i-1]):0;return .05*(1-(2*q-1)**2)*(i>0?1:0);};
    for(const s of P){w.long('beam1',at(s,lane,x+lane*.03,y(s)-.44),at(s,lane,x+lane*.07,y(s)+.80),.075,.075,{strip:'timber0',tint:tone(r,.54,.08,.04,.16),up:[0,0,1]});w.stick(at(s,lane,x+lane*.07,y(s)+.79),at(s,lane,x+lane*.072,y(s)+.88),.088,.088,{paint:accent,strip:'plank4'});for(const h of [.18,.76])w.put('strap',at(s,lane,x+lane*.06,y(s)+h),{face:[0,0,1],right:[0,1,0],scale:[.5,.058,.058]});}
    for(const h of [.18,.76])w.tube(path.map(s=>at(s,lane,x+lane*.02,y(s)+h-sag(s))),.012,{tint:[.9,.88,.80],caps:false},5);
    net(c,path.map(s=>[.18,.45,.76].map(h=>at(s,lane,x+lane*(.02+.05*Math.sin((h-.18)*5.4)),y(s)+h-sag(s)))),[.52,.53,.50]);
  }
  // Judged takeoffs end in a steep earth slope held by logs, under a net.
  function dirtBack(lane) {
    for(let i=0;i<3;i++){const s=lip+1+i*1.35;w.long('bark'+(i&1),at(s,lane,-3.0,base(s)+ramp(s)+.06),at(s+.05,lane,3.0,base(s)+ramp(s)+.07),.11,.11,{strip:'bark',tint:tone(r,.8),moss:.25});for(const x of [-2.2,-.7,.8,2.3])w.long('pole',at(s+.13,lane,x,base(s)+ramp(s)-.5),at(s+.13,lane,x,base(s)+ramp(s)+.24),.045,.045,{strip:'log',tint:tone(r,.6,.1,.05,.12)});}
    net(c,curve(lip+.12,lip+back-.2,1,s=>s).map((s,i)=>[-3,-1.5,1.5,3].map(x=>at(s,lane,x,top(s,x)+(i?.10+.05*Math.sin(s*3+x*2):-.03)))),[.10,.085,.06]);
    for(const side of sides)for(let y=.02;y<H;y+=.205){ // boarded cheeks
      const s1=lip+back*(1-y/H)-.12+.06*r();if(s1<lip+.4)break;w.stick(at(lip+.12,lane,side*3.10,base(lip)+y),at(s1,lane,side*3.10,base(s1)+y),.045,.192,{strip:WOODS[r()*5|0],tint:tone(r,.72,.16,.05,.08)});
    }
  }
  // Landing: packed earth between walls of stacked logs under a coping log.
  function crib(lane) {
    const R=.172,rise=R*1.9;
    for(const side of sides){
      const x=side*(3+R-.02);
      for(let y=R*.6;y<H-.12;y+=rise){
        const y0=Math.max(.02,y+.05),s0=k-front*(1-y0/H),s1=k+len*(1-Math.sqrt(y0/H));let s=s0-.1-.25*r();
        while(s<s1-.4){
          const q=Math.min(s1+.12*r(),s+mix(2.6,5.2,r())),old=y<1.1,bark=r()<.34;const A=at(s,lane,x+(r()-.5)*.03,base(s)+.16+y),Q=at(q,lane,x+(r()-.5)*.03,base(q)+.16+y);
          w.long(bark?'bark'+(r()*2|0):'log'+(r()*3|0),A,Q,R*(.92+.13*r()),R*(.92+.13*r()),{strip:bark?'bark':'log',tint:bark?tone(r,.66,.16):tone(r,.48,.15,.05,.22),moss:old?.36:.14,old:r()<.6,roll:r()*6});s=q+.02;
        }
      }
      // The coping follows the slope and hides the stepped ends.
      const cope=(p,q)=>w.sweep(curve(p,q,.6,s=>at(s,lane,x-side*.015,top(s,side*3)+.055)),ring(8,.152),{strip:'log',round:true,cap:'end0',tint:tone(r,.52,.05,.04,.20),v:barkV(8,4),moss:.05});
      cope(k-front+.4,k-.02);cope(k,k+len*.52);cope(k+len*.52+.02,k+len-.9);
      if(side===lane)for(let s=k-front+2.2;s<k+len-3.4;s+=2.35){
        const g=floor(s,lane*LANE+x+side*.35),t=top(s,side*3);if(t-g<.8)continue;const X=x+side*(R+.10);
        w.long('log'+(r()*3|0),at(s,lane,X+side*.07*(t-g),g-.4),at(s,lane,X,t+.30),.125,.125,{strip:'log',tint:tone(r,.48,.08,.04,.22),taper:.92});
        for(const y of [.35,.72])w.put('strap',at(s,lane,X+side*.07*(t-g)*(1-y),mix(g,t,y)),{face:[0,0,1],right:[0,1,0],scale:[1,.13,.13]});
        w.put('plate',at(s,lane,X+side*.13,t+.08),{face:[side,0,0],right:[0,1,0],scale:[.5,1,.7],paint:ORANGE});
      }
    }
    for(const side of sides)for(const o of [-1.4,.15,1.7])w.put('marker',at(k+o,lane,side*3.15,top(k+o,side*3)+.17),{paint:ORANGE,glow:1,scale:.8});
  }
}
// Rope net over a grid of points; rows run along v.
function net(d,G,tint,uv=1) {
  d.lay(c=>{const n=G[0].length,id=[];c.need(G.length*n,G.length*n*6);let L=0;
  G.forEach((R,j)=>{if(j)L+=dist(R[n>>1],G[j-1][n>>1]);let W=0;R.forEach((p,i)=>{if(i)W+=dist(p,R[i-1]);const a=G[Math.max(0,j-1)][i],b=G[Math.min(G.length-1,j+1)][i],l=R[Math.max(0,i-1)],q=R[Math.min(n-1,i+1)],N=unit(cross([q[0]-l[0],q[1]-l[1],q[2]-l[2]],[b[0]-a[0],b[1]-a[1],b[2]-a[2]]));
    id.push(c.emit(p[0],p[1],p[2],N[0],N[1],N[2],W*uv,L*uv,tint[0],tint[1],tint[2],.1,.5,0,0,1));if(i&&j){const k=j*n+i;c.tri(id[k-n-1],id[k-n],id[k-1]);c.tri(id[k-n],id[k],id[k-1]);}});});},{to:1});
}
// Beard moss: a row of tapering strands between two points, about h long.
function drape(d,a,b,h,r) {
  const n=Math.max(4,Math.round(dist(a,b)/.05)),N=unit(cross([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[0,-1,0])),D=unit([b[0]-a[0],0,b[2]-a[2]]);
  const S=Array.from({length:n},(_,i)=>{const p=lerp3(a,b,(i+r())/n),l=h*(.12+1.15*r()**3+.30*Math.sin(i/n*Math.PI)*r()),w=.007+.014*r(),o=(r()-.5)*.09,g=.55+.8*r();return [p,l,w,o,[.092*g,.092*g,.036*g],r(),(r()-.5)*.10];});
  d.lay(c=>{c.need(n*5,n*9);for(const [p,l,w,o,t,ph,lean] of S){
    const id=[];
    for(const [v,k] of [[0,1],[.55,.72],[1,0]])for(const e of k?[-1,1]:[0])id.push(c.emit(p[0]+D[0]*(e*w*k+lean*v)+N[0]*(o+.03*v*(ph-.5)),p[1]-l*v,p[2]+D[2]*(e*w*k+lean*v)+N[2]*(o+.03*v*(ph-.5)),N[0]+D[0]*e*.7,.25,N[2]+D[2]*e*.7,0,0,t[0],t[1],t[2],.42,0,v*v*.35,ph,mix(.55,1,v)));
    const [A,B,C,E,F]=id;c.tri(A,B,C);c.tri(B,E,C);c.tri(C,E,F);
  }},{to:1,cast:false});
}
const ferns=(c,r,p,size,small)=>{const g=.75+.5*r(),t=[.085*g*(1+.5*r()),.17*g,.030*g];c.put(small?'fernlet':'fern',p,{scale:size,yaw:r()*TAU,pitch:(r()-.5)*.3,leaf:t});};

// ------------------------------------------------------------ Cedar Creek
const W=(s,x,y)=>[center(s)+x,y,-s];
const ring=(n,r)=>Array.from({length:n},(_,i)=>[r*Math.cos(TAU*i/n),-r*Math.sin(TAU*i/n)]);
const barkV=(n,k)=>Array.from({length:n},(_,i)=>[(i%k)/k,(i%k+1)/k]);
function bridge(B,part) {
  // H: clear height, crest: ridge of the roof, slope: its height x metres off the middle, all above the deck.
  const [a,b]=BRIDGE,TOP=3.72,TX=9.4,r=rng(303),H=6.55,HALF=10.5,RISE=2.7,crest=H+.42+RISE,slope=x=>crest-RISE*Math.abs(x)/HALF,dark=(k=.66)=>tone(r,k,.12,.05,.10);
  // Damp and green below, bleached on top; dark under the decks.
  const env=(E,x,y,z,nx,ny)=>{
    const s=-z,q=Math.abs(x-center(s)),h=y-base(s),under=h<-.12?smooth((7.4-q)/2.6)*smooth((-h)/.5):0;
    E.open=h<slope(q)-.05?mix(1,.60,smooth((s-a+1.5)/6)*smooth((b+1.5-s)/6)):1;
    E.k=mix(1,.42,under)*mix(1,.64,smooth(-h/6));E.moss=.30*clamp(ny+.35)+.20*smooth(-h/5)+.22*(noise(s*.5+q,h*.7)-.5);E.wet=.30*smooth(-h/7);
  };
  const all=[0,1,2].map(i=>part(a+12*i,a+12*i+12));for(const p of all){p.wood.env=env;p.wood.stain=[.70,.585,.465];}
  const on=s=>all[clamp((s-a)/12|0,0,2)],wood=s=>on(s).wood;
  // Decks: broad larch boards, wet where the cedars drip.
  all.forEach((p,i)=>{for(const lane of sides)deck(p.wet,lane,a+12*i+(i?.006:0),a+12*i+12,{w0:.19,w1:.34,gap:.006,look:(q,s)=>{const strip=WOODS[[1,1,3,0,2,1,3][q()*7|0]];return {strip,tint:ply(q,strip,.62,.12,.03,.03),wet:.74+.16*q(),moss:.52+.25*q(),grip:.52+.48*mud(Math.min(s-a,b-s)*.7)};}});});
  for(const lane of sides){spill(all[0].dirt,lane,a,1);spill(all[2].dirt,lane,b,-1);}
  // The ground beyond the bridge starts as an open edge: a face of earth closes it, seen under the log between the lanes.
  dirt(all[2].dirt,[b-.012,b+.004],[-2,-1.3,-.64,-.42,-.21,0,.21,.42,.64,1.3,2],(s,x)=>s<b?base(b)-1.6:floor(b+.02,x)+(Math.abs(x)<.65?.006:-.03),()=>.6,{to:1});
  // Heavy sills where the trail meets the boards.
  for(const lane of sides)for(const [s,p] of [[a-.09,all[0]],[b+.09,all[2]]])p.wood.sweep(curve(-3.1,3.1,.5,x=>at(s,lane,x,top(s,x)-.135)),box(.20,.21,.1),{strip:'timber1',tint:tone(r,.72),v:SIDE_V,wet:.4,exact:true});
  // The far bank is held by a palisade, seen from the deck through the nets.
  for(const side of sides)for(let k=0;k<12;k++){const x=side*(6.80+.262*k),s=b-.24-.05*r(),g=Math.max(floor(b+.3,x),base(b)-.1)+.03;all[2].wood.stick(W(s,x,base(b)-1.6),W(s,x+.03*(r()-.5),g+.02+.10*r()),.20+.05*r(),.262,{strip:k%3?'log':'bark',tint:tone(r,k%3?.58:.85,.14,.05,.2),old:true,moss:.10+.25*r(),up:[1,0,0]});}
  // Stringers under the boards, floor beams under those.
  for(const lane of sides)for(const o of [-2.75,-1.0,1.0,2.75]){
    for(let i=0;i<3;i++){const s0=a+12*i;all[i].wood.sweep(curve(s0,s0+12,1.5,s=>W(s,lane*LANE+o,base(s)+bank(s,o)-(Math.abs(o)>2?.26:.175))),box(.15,.30,.08),{strip:'timber1',tint:tone(r,.62),v:SIDE_V,caps:false});}
  }
  for(let s=a+.4;s<b;s+=2.933){
    const end=.35+.25*r(),y=base(s)-.49;
    wood(s).long('beam'+(r()*3|0),W(s,-TX-end,y),W(s,.06,y),.24,.30,{strip:'timber1',tint:tone(r,.70),old:r()<.5,moss:.1});
    wood(s).long('beam'+(r()*3|0),W(s,-.06,y),W(s,TX+end,y),.24,.30,{strip:'timber1',tint:tone(r,.70),old:r()<.5,moss:.1});
    for(const lane of sides)for(const o of [-2.75,2.75]){const h=bank(s,o);if(h>.10)wood(s).stick(W(s,lane*LANE+o,y+.1),W(s,lane*LANE+o,y+.18+h),.16,.2,{strip:'timber1',tint:[.5,.46,.42]});}
  }
  // The strip between the lanes: old nurse logs, thick with moss and ferns.
  for(let s=a-.22;s<b-.6;){
    const q=s+mix(4.2,6.6,r())>b-1.2?b+.25:s+mix(4.2,6.0,r()),R=.27+.07*r(),y=u=>base(u)+(bank(u,3)+bank(u,-3))/2-.10;
    wood(s).sweep(curve(s,q,.9,u=>W(u,(noise(u*.4,3)-.5)*.16,y(u))),ring(10,1).map(([m,n],i)=>{const k=R*(1+.10*Math.sin(i*2.4+s));return [m*k,n*k];}),{strip:'bark',round:true,cap:'end1',v:barkV(10,5),tint:tone(r,.8),moss:.62,wet:.2});
    s=q+.10+.15*r();
  }
  for(let s=a+.5;s<b-.4;s+=.62+.5*r()){
    const x=(r()-.5)*.30,y=base(s)+(bank(s,3)+bank(s,-3))/2+.14;
    if(r()<.68)ferns(on(s).cloth,r,W(s,x,y),mix(.55,.95,r()),r()<.78);
    if(r()<.75)wood(s).put('moss'+(r()*2|0),W(s+.2,x*.6,y+.02),{yaw:(r()-.5)*.7+Math.PI/2,scale:[mix(.5,1.1,r()),.05+.05*r(),mix(.26,.42,r())],tint:tone(r,.60,.12,.05,.1),moss:.5});
  }
  for(const side of sides){
    // Curb logs along the outside of each deck, on short blocks.
    for(let s=a+.1;s<b-.5;){
      const q=Math.min(b-.1,s+mix(3.4,5.6,r())),x=side*6.84,y=u=>base(u)+bank(u,side*3)+.17;
      wood(s).long('log'+(r()*3|0),W(s,x,y(s)),W(q,x,y(q)),.145,.145,{strip:'log',tint:tone(r,.74),moss:.42,roll:r()*6,old:r()<.5});
      for(const u of [s+.4,(s+q)/2,q-.4]){wood(u).stick(W(u,x-side*.16,y(u)-.21),W(u,x+side*.20,y(u)-.21),.22,.16,{strip:'timber1',tint:tone(r,.6)});wood(u).put('strap',W(u,x,y(u)),{face:[0,1,0],right:[0,0,-1],scale:[.8,.150,.150],tint:[.16,.16,.17]});}
      s=q+.05;
    }
    // Rope net over the open shoulder.
    all.forEach((p,i)=>{for(let k=0;k<4;k++){const s0=a+12*i+3*k,G=curve(s0+.02,s0+2.98,1,s=>s).map(s=>[0,.3,.7,1].map(t=>{const sag=(1-(2*t-1)**2)*(.30+.14*Math.sin(Math.PI*(s-s0)/3));return W(s,side*mix(6.98,9.27,t),mix(base(s)+bank(s,side*3)+.10,base(s)-.02,t)-sag);}));net(p.cloth,G,[.44,.37,.25]);}});
    // Truss: posts, braces leaning to the middle, thin counters, chords.
    const x=side*TX,X=(s,h,off=0)=>W(s,x+side*off,base(s)+h),P=[];for(let i=0;i<=12;i++)P.push(a+.35+i*(35.3/12));
    for(const [h,w_] of [[-.19,.25],[TOP,.24]])for(let i=0;i<12;i+=2)wood(P[i]).long('beam'+(r()*3|0),X(P[i]-(i?0:.35),h),X(P[i+2]+(i===10?.35:0),h),w_,.29,{strip:i%4?'timber1':'timber0',tint:tone(r,.74),old:true,moss:h>0?.05:.30});
    P.forEach((s,i)=>{
      const w=wood(s),in_=[-side,0,0],end=i===0||i===12;
      w.long('beam'+(r()*3|0),X(s,-.04),X(s,TOP-.12),.20,.20,{strip:r()<.6?'timber0':'timber1',tint:tone(r,.80),up:[0,0,1],moss:.05});
      for(const h of [.10,TOP-.02])w.put('gusset',X(s,h,-.125),{face:in_,right:[0,0,1],scale:end?[.8,1,.9]:[.95,1,.9],tint:RUST});
      for(const h of [.10,TOP-.02])w.put('gusset',X(s,h,.125),{face:[side,0,0],right:[0,0,-1],scale:[.95,1,.9],tint:RUST});
      if(i<12){
        const u=P[i+1],flip=i>=6,[p,q]=flip?[u,s]:[s,u];
        w.long('beam'+(r()*3|0),X(p,.06),X(q,TOP-.22),.17,.19,{strip:r()<.5?'timber0':'timber1',tint:tone(r,.76),up:[side,0,0]});
        for(const o of [-.09,.09])w.long('plank'+(r()*3|0),X(q,.06,o),X(p,TOP-.22,o),.14,.045,{strip:WOODS[r()*5|0],tint:tone(r,.72),up:[side,0,0]});
        // Hand ropes sag from post to post.
        for(const [h,sag] of [[1.12,.09],[.62,.12]])w.tube(curve(0,1,.25,t=>{const v=mix(s,u,t);return X(v,h-sag*(1-(2*t-1)**2),-.15);}),.020,{tint:tone(r,.95),caps:false},5);
      }
      for(const h of [1.12,.62])w.put('strap',X(s,h,-.13),{face:[0,1,0],right:[0,0,1],scale:[1.5,.034,.034]});
      // Raking struts outside, on every other floor beam.
      if(i%2===0){w.long('beam'+(r()*3|0),X(s,-.49,.1),X(s,-.49,1.75),.22,.24,{strip:'timber1',tint:tone(r,.7),old:true,moss:.25});w.long('beam'+(r()*3|0),X(s,-.40,1.52),X(s,TOP*.80,.08),.15,.17,{strip:'timber1',tint:tone(r,.74),up:[0,0,1]});}
      // A lantern on every second post.
      if(i%2===1){w.long('beam1',X(s,2.98,-.06),X(s,2.98,-.60),.06,.07,{strip:'timber0',tint:tone(r,.7)});w.stick(X(s,2.62,-.09),X(s,2.95,-.42),.035,.045,{strip:'timber0',tint:[.6,.55,.5]});w.put('lantern',X(s,2.945,-.52),{yaw:r()*.6,glow:1,paint:IRON});}
      // Every second post carries on to the eaves, with knees both ways.
      if(i%2===0&&!end){
        w.long('beam'+(r()*3|0),X(s,TOP+.10),X(s,H-.14),.20,.20,{strip:'timber0',tint:dark(.74),up:[0,0,1]});
        for(const d of sides)w.long('beam'+(r()*3|0),X(s+d*.06,H-1.2),X(s+d*1.25,H+.17),.10,.14,{strip:'timber1',tint:dark(),up:[side,0,0]});
        w.long('beam'+(r()*3|0),X(s,H-1.65,-.08),X(s,H-.10,-1.62),.15,.17,{strip:'timber0',tint:dark(.72),up:[0,0,1]});
        w.put('gusset',X(s,H-.02,-.02).map((v,k)=>k===2?v+.135:v),{face:[0,0,1],right:[1,0,0],scale:[1.1,1,.95],tint:RUST});
      }
      if(i<12&&i%2===0){const p=X(s-(i?0:.4),H+.27),q=X(P[i+2]+(i===10?.4:0),H+.27),lift_=v=>v.map((c,k)=>k===1?c+.25:c);w.long('beam'+(r()*3|0),p,q,.20,.22,{strip:'timber1',tint:dark(),old:true});w.stick(lift_(p),lift_(q),.035,.33,{strip:'plank4',tint:dark(.6)});} // and a board that closes the eaves
      if(end||i%2)for(const d of sides)if(r()<.6)ferns(on(s).cloth,r,X(s+.25,-.02,d*.14),mix(.5,.85,r()),true);
    });
    for(let s=a+.8;s<b-.6;s+=2.1+1.4*r())ferns(on(s).cloth,r,W(s,side*(6.99+.05*r()),base(s)+bank(s,side*3)+.22),mix(.45,.8,r()),true);
    for(let s=a+1;s<b-1;s+=1.1+1.6*r()){const l=.5+.9*r(),h=.18+.34*r()**2,o=r()<.5?-.13:.13;if(r()<.7)drape(on(s).cloth,X(s,TOP-.12,o),X(s+l*.8,TOP-.12,o),h,r);}
  }
  // The roof: a truss over every second post, ribs between, and boards laid along it. Winters have opened
  // gaps and taken some of them, so the sun draws long lines on the deck. s runs a little past the portals.
  for(let i=1;i<12;i++){
    const s=a+.35+i*(35.3/12),w=wood(s),y=base(s),main=i%2===0;
    for(const e of sides)w.long('beam'+(r()*3|0),W(s,e*(HALF-.2),y+slope(HALF-.2)-.17),W(s,e*.05,y+slope(.05)-.17),main?.17:.10,main?.25:.17,{strip:main?'timber0':'timber1',tint:dark(),up:[0,1,0],old:true});
    if(!main)continue;
    for(const e of sides){
      w.long('beam'+(r()*3|0),W(s,e*(TX+.42),y+H),W(s,e*.02,y+H+.03),.22,.29,{strip:'timber0',tint:dark(.72),old:true});
      w.long('beam'+(r()*3|0),W(s,e*.14,y+H+.30),W(s,e*HALF*.50,y+slope(HALF*.5)-.29),.11,.15,{strip:'timber1',tint:dark()});
      const x0=e*mix(2.5,6.5,r());drape(on(s).cloth,W(s-.12,x0,y+H-.13),W(s-.12,x0+e*mix(.5,1.6,r()),y+H-.13),.22+.4*r(),r);
    }
    w.long('beam'+(r()*3|0),W(s,0,y+H+.1),W(s,0,y+crest-.2),.17,.19,{strip:'timber0',tint:dark(.7),up:[0,0,1]});
    w.put('gusset',[center(s),y+H+.02,-s+.15],{face:[0,0,1],right:[1,0,0],scale:[1.5,1,.95],tint:RUST});
    w.stick(W(s-.16,0,y+H-.12),W(s-.16,0,y+H-.52),.02,.02,{paint:IRON});w.put('lantern',W(s-.16,0,y+H-.50),{yaw:.78+r()*.4,glow:1,paint:IRON,scale:1.15});
  }
  for(let s=a-.35;s<b+.3;s+=5.95)wood(s).long('beam1',W(s,0,base(s)+crest-.13),W(Math.min(b+.45,s+5.93),0,base(Math.min(b+.45,s+5.93))+crest-.13),.12,.22,{strip:'timber1',tint:dark()});
  const ROWS=26,up=e=>unit([e*RISE,HALF,0]);
  for(const e of sides)for(let k=0;k<ROWS;k++)for(let s=a-.55-.12*r();s<b+.3;){
    const q=Math.min(b+.5+.1*r(),s+mix(2.6,6,r())),m=(s+q)/2,gone=noise(m*.23+e*4,k*.36+e*9)+.10*r()>.765,x=e*(k+.56)*(HALF+.35)/ROWS,w_=mix(.255,.365,r()),slip=r()<.08?.05:0,skew=[(r()-.5)*.075,(r()-.5)*.075],lie=.004*(k&1)+.012*r();
    if(!gone)wood(m).stick(W(s,x+skew[0],base(s)+slope(x)+lie),W(q,x+skew[1]+e*slip,base(q)+slope(x)+lie-slip*.4),w_,.036,{strip:WOODS[r()*5|0],tint:tone(r,.56,.16,.05,.08),moss:.26+.34*r(),up:up(e)});s=q+.012;
  }
  // Bents: log legs that lean outwards, down to boulders in the gorge.
  const legs=[1.15,4.3,8.7],bents=[a+.35,309,315,321,327,333,b-.35],feet=new Map();
  bents.forEach((s,i)=>{
    const w=wood(s),end=i===0||i===6,yc=base(s)-.87,cut=(r()-.5)*1.2;
    w.long('log0',W(s,-10.6,yc),W(s,cut-.02,yc),.235,.235,{strip:'log',tint:tone(r,.70),old:true,moss:.30,roll:r()*6});w.long('log1',W(s,cut+.02,yc),W(s,10.6,yc),.235,.235,{strip:'log',tint:tone(r,.70),old:true,moss:.30,roll:r()*6});
    if(end){ // Log cribs hold back the bank.
      const d=i?-1:1;for(let k=0;k<9;k++){const y=yc-.36-k*.37;for(const [m,n] of [[-10.4,-.05],[.05,10.4]])w.long('pole',W(s+d*(.02+.05*k),m-.3*r(),y),W(s+d*(.02+.05*k),n+.3*r(),y),.20,.20,{strip:r()<.5?'bark':'log',tint:tone(r,.72),old:true,moss:.45,roll:r()*6});
        for(const e of sides)w.long('pole',W(s-d*1.4,e*10.2,y+.18),W(s+d*.55,e*10.2,y+.18),.19,.19,{strip:'log',tint:tone(r,.68),old:true,moss:.45});}
      return;
    }
    const F=[];for(const side of sides)for(const q of legs){
      const t=q*side;let x=t,g=land(s,x);const lean=q>8?.20:q>4?.10:.03;for(let k=0;k<4;k++){x=t+side*lean*(yc-g);g=land(s,x);}
      const f={t,x,g,side,at:(h)=>{const y=mix(g,yc,h);return W(s,mix(x,t,h),y);},depth:yc-g};F.push(f);
      w.long('log'+(r()*3|0),W(s,x-side*lean*.5,g-.5),W(s,t,yc-.12),.235+.02*r(),.235,{strip:'log',tint:tone(r,.76),moss:.12,taper:.86,roll:r()*6,up:[0,0,1]});
      w.put('strap',f.at(.97),{face:[0,0,1],right:[0,1,0],scale:[1.6,.225,.225],tint:RUST});
      for(let k=0;k<5;k++){const u=r()*TAU,R=k<2?.42:.75+.35*r(),S=mix(.7,1.25,r());w.put('stone'+(r()*4|0),W(s+Math.sin(u)*R,x+Math.cos(u)*R,g+(k<2?.22:.02)),{scale:[S*1.05,S*.75,S],yaw:r()*TAU,pitch:(r()-.5)*.5,strip:'stone',tint:tone(r,.72,.12,.02),moss:.45,wet:.2});}
    }
    F.sort((m,n)=>m.x-n.x);feet.set(i,F);
    // Sash logs and crossed braces, two tiers where the drop is deep.
    const tiers=yc-Math.max(...F.map(f=>f.g))>5?2:1;
    for(let k=0;k<tiers;k++){
      const lo=(k+.06)/tiers,hi=(k+.96)/tiers;
      for(const [m,n] of [[0,3],[2,5]])for(const o of [-.27,.27])w.long('beam'+(r()*3|0),shift(F[m].at(lo),o,-.5),shift(F[n].at(lo),o,.5),.13,.26,{strip:'timber1',tint:tone(r,.70),old:true,moss:.26});
      for(const [m,n] of [[0,1],[1,2],[2,3],[3,4],[4,5]]){
        if(m===2&&k)continue;
        w.stick(shift(F[m].at(lo+.02),-.29),shift(F[n].at(hi),-.29),.22,.075,{strip:WOODS[1+(r()*3|0)],tint:tone(r,.68),up:[0,0,1],moss:.12});
        w.stick(shift(F[n].at(lo+.02),.29),shift(F[m].at(hi),.29),.22,.075,{strip:WOODS[1+(r()*3|0)],tint:tone(r,.68),up:[0,0,1],moss:.12});
      }
      if(!k)for(const f of F)for(const o of sides)w.put('bolt',shift(f.at(lo),o*.345),{face:[0,0,-o],right:[1,0,0],scale:1.3});
    }
    for(let k=0;k<5;k++){const f=F[r()*6|0];ferns(on(s).cloth,r,W(s+(r()-.5)*1.6,f.x+(r()-.5)*1.8,f.g+.28),mix(.7,1.25,r()),r()<.6);}
  });
  // Girts and long braces tie the bents together along both sides.
  for(let i=1;i<5;i++)for(const [j,e] of [[0,-1],[5,1],[1,-1],[4,1]]){
    const s=bents[i],A=feet.get(i)[j],C=feet.get(i+1)[j],w=wood(s),o=e*.30,side=p=>[p[0]+o,p[1],p[2]];
    w.long('beam'+(r()*3|0),side(A.at(.5)),side(C.at(.5)),.13,.24,{strip:'timber1',tint:tone(r,.7),old:true,moss:.24});
    if(j===0||j===5){w.long('beam0',side(A.at(.06)),side(C.at(.95)),.12,.22,{strip:'timber1',tint:tone(r,.72),up:[e,0,0],moss:.1});w.long('beam2',side(C.at(.06)),side(A.at(.95)),.12,.22,{strip:'timber1',tint:tone(r,.72),up:[e,0,0],moss:.1});}
  }
  // Portals: log frames with a shingled cap, six metres clear.
  for(const [s,d] of [[a+.05,-1],[b-.05,1]]){
    const w=wood(s),y=base(s);
    for(const e of sides){
      const g=Math.min(land(s-d*.4,e*10),y)-1.2;w.long('log'+(e>0?1:0),W(s+d*.25,e*9.98,g),W(s+d*.25,e*9.98,y+H+.55),.27,.27,{strip:'log',tint:tone(r,.84),taper:.92,moss:.14});
      w.long('log2',W(s+d*.25,e*9.85,y+H-1.75),W(s+d*.25,e*8.05,y+H-.05),.15,.15,{strip:'log',tint:tone(r,.80)});
      w.long('log0',W(s+d*.25,e*(HALF-.1),y+slope(HALF)-.20),W(s+d*.25,e*.1,y+crest-.24),.16,.16,{strip:'log',tint:tone(r,.80)});
      w.long('log2',W(s+d*.25,e*4.8,y+H+.1),W(s+d*.25,e*4.8,y+slope(4.8)-.3),.12,.12,{strip:'log',tint:tone(r,.80)});
      for(const h of [H-1.75,H]){w.put('gusset',W(s+d*.54,e*9.98,y+h),{face:[0,0,-d],right:[1,0,0],scale:[1.25,1,1.1],tint:RUST});}
      w.put('strap',W(s+d*.25,e*9.98,y+1.2),{face:[0,0,1],right:[0,1,0],scale:[2,.262,.262]});
      w.put('lantern',W(s+d*.62,e*9.98,y+3.1),{yaw:.3,glow:1,paint:IRON,scale:1.25});w.stick(W(s+d*.3,e*9.98,y+3.12),W(s+d*.78,e*9.98,y+3.12),.05,.06,{paint:IRON});
      for(let k=0;k<7;k++)w.put('stone'+(r()*4|0),W(s+d*(.2+.6*r()),e*(9.5+r()),y+(land(s+d*.4,e*10)-y)*1+.05),{scale:[mix(.5,1,r()),mix(.4,.7,r()),mix(.5,.9,r())],yaw:r()*6,strip:'stone',moss:.5,tint:tone(r,.75)});
      for(let k=0;k<3;k++)ferns(on(s).cloth,r,W(s+d*(.5+.5*r()),e*(9.2+1.6*r()),land(s+d*.6,e*10)+.05),mix(.7,1.1,r()),r()<.4);
    }
    w.long('log1',W(s+d*.25,-10.7,y+H),W(s+d*.25,.1,y+H),.23,.23,{strip:'log',tint:tone(r,.82),old:true,moss:.2});w.long('log2',W(s+d*.25,-.1,y+H+.01),W(s+d*.25,10.7,y+H+.01),.23,.23,{strip:'log',tint:tone(r,.82),old:true,moss:.2,roll:2});
    w.put('strap',W(s+d*.25,0,y+H),{face:[0,1,0],right:[1,0,0],scale:[7,.25,.25],tint:RUST});
    w.long('log0',W(s+d*.25,0,y+H+.1),W(s+d*.25,0,y+crest-.2),.16,.16,{strip:'log',tint:tone(r,.8)});
    gableCap(w,s+d*.32,y,r);
  }
  // Shallow gable of shakes across a portal.
  function gableCap(w,s,y,r) {
    for(const e of sides)for(const f of sides)for(let k=0;k<4;k++){
      if(k>2)continue;const n=7;for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n,Y=t=>y+slope(t*10.9)+.10-k*.045+.02*r();
        w.stick(W(s+f*(.02+k*.19+.13),e*u*10.9,Y(u)),W(s+f*(.02+k*.19+.13),e*v*10.9,Y(v)),.30,.032,{strip:'shakes',tint:tone(r,.70,.16),moss:.42,up:unit([e*.25,.94,-f*.22]),u:r()});}
    }
    for(const e of sides)w.long('log1',W(s,0,y+crest+.10),W(s,e*11,y+slope(11)+.10),.10,.10,{strip:'log',tint:tone(r,.75),moss:.3});
  }
}
const shift=(p,dz,dx=0)=>[p[0]+dx,p[1],p[2]+dz];
// ----------------------------------------------------------------- cabins
// All of these are drawn around their own origin; the front looks along -z.
function boards(b,x0,x1,y0,y1,z,look,r,w=.2,batten=false) {
  const n=Math.round((x1-x0)/w);for(let i=0;i<n;i++){const u=mix(x0,x1,(i+.5)/n),t=typeof y1==='function'?y1(u):y1;if(t-y0<.05)continue;
    b.stick([u,y0-.03*r(),z],[u,t,z+.006*(r()-.5)],(x1-x0)/n-.012,.04,{up:[0,0,-1],strip:WOODS[r()*5|0],...look(r)});
    if(batten&&i)b.stick([mix(x0,x1,i/n),y0,z-.03],[mix(x0,x1,i/n),Math.min(t,typeof y1==='function'?y1(mix(x0,x1,i/n)):t),z-.03],.05,.03,{up:[0,0,-1],...look(r)});}
}
// Gable roof, ridge along z. half: ridge to eave across, rise: eave to ridge.
function roof(b,z0,z1,half,eave,rise,r,look={}) {
  const L=Math.hypot(half,rise),n=Math.round(L/.27);
  for(const d of sides){
    const up=unit([d*rise,half,0]);
    for(let k=0;k<n;k++){const m=(k+.42)/n;for(let z=z0;z<z1-.05;){const q=Math.min(z1,z+mix(.9,2.1,r())),j=.03+.018*r();
      const p=z=>[d*half*m+up[0]*j,eave+rise*(1-m)+up[1]*j,z];b.stick(p(z),p(q),L/n*1.42,.03,{strip:'shakes',tint:tone(r,.62,.17,.06),moss:(look.moss??.36)+.25*r(),up,u:r()});z=q;}}
    b.stick([d*half*.5,eave+rise*.5-.02,z0+.02],[d*half*.5,eave+rise*.5-.02,z1-.02],L,.035,{strip:'plank1',tint:[.5,.45,.4],up});
    for(const z of [z0+.03,z1-.03])b.long('plank'+(r()*3|0),[d*(half+.02),eave-.09,z],[0,eave+rise-.07,z],.05,.20,{strip:'plank0',tint:tone(r,.72),...(look.trim&&{paint:look.trim,all:true})});
    b.stick([d*.09,eave+rise+.05,z0-.02],[d*.09,eave+rise+.05,z1+.02],.21,.035,{strip:'plank1',tint:tone(r,.6),moss:.4,up});
  }
}
function chimney(b,x,z,w,d,y0,y1,r) {
  b.stick([x,y0,z],[x,y1,z],w,d,{strip:'stone',tint:[.72,.70,.68],moss:.12});
  for(let y=y0+.9;y<y1-.05;y+=.27)for(let k=0;k<4;k++){const a=k%4,u=(r()-.5)*.8;const [dx,dz]=[[1,u],[-1,u],[u,1],[u,-1]][a];
    b.put('stone'+(r()*4|0),[x+dx*w*.47,y+.1*r(),z+dz*d*.47],{scale:[mix(.24,.40,r()),mix(.18,.26,r()),mix(.22,.38,r())],yaw:(a<2?1.57:0)+(r()-.5)*.4,strip:'stone',tint:tone(r,.80,.18,.05),moss:.10});}
  b.stick([x,y1,z],[x,y1+.10,z],w+.2,d+.2,{strip:'stone',tint:[.85,.83,.8]});for(const k of [-.18,.18])b.tube([[x+k*w,y1+.08,z],[x+k*w,y1+.42,z]],.11,{strip:'stone',tint:[.55,.32,.22],cap:'end1'},8);
}
function cabin(b,ferny,o,r) {
  const {w,d,h=2.3,rise=1.75,porch=1.7,trim=PINE}=o,R=.15,pitch=.262,hx=w/2,hz=d/2,log=(A,B,k,i)=>b.long(i%3?'pole':'log'+k%3,A,B,R,R,{strip:'log',tint:tone(r,.74,.12,.05),moss:.06,old:r()<.5,roll:r()*6});
  // Footing of field stone, down into the slope.
  b.stick([0,-1.6,0],[0,.12,0],w+.25,d+.25,{strip:'stone',tint:[.6,.58,.56],moss:.25});
  for(let k=0;k<34;k++){const t=r()*2*(w+d),u=t<2*w?[(t%w)-hx,t<w?-hz-.1:hz+.1]:[(t-2*w)<d?-hx-.1:hx+.1,((t-2*w)%d)-hz];if(u[1]<-hz)continue;b.put('stone'+(r()*4|0),[u[0],mix(-.5,.08,r()),u[1]],{scale:[mix(.3,.62,r()),mix(.24,.38,r()),mix(.3,.5,r())],yaw:r()*6,strip:'stone',tint:tone(r,.78),moss:.3});}
  const n=Math.round(h/pitch),y0=.14+R*.8;
  for(let i=0;i<n;i++){
    const y=y0+i*pitch,e=.26+.10*r();
    for(const z of [-hz,hz])log([-hx-e,y,z],[hx+e,y,z],i,i+(z>0?1:0));
    for(const x of sides)log([x*hx,y+pitch/2,-hz-e],[x*hx,y+pitch/2,hz+e],i+1,i+1);
  }
  const top_=y0+n*pitch-.08,over=.55,half=hx+over,full=rise*half/hx,eave=top_-(full-rise),zf=-hz-porch,gy=x=>eave+full*(1-Math.abs(x)/half)-.10;
  for(const z of [-hz-.02,hz+.02])boards(b,-hx-.05,hx+.05,top_-.06,gy,z,()=>({tint:tone(r,.72,.14)}),r,.21);
  // Purlins poke out under the roof.
  for(const [x,y] of [[0,gy(0)-.10],[-hx*.55,gy(hx*.55)-.10],[hx*.55,gy(hx*.55)-.10],[-hx,top_],[hx,top_]])b.long('log'+(r()*3|0),[x,y,zf-.16],[x,y,hz+.42],.115,.115,{strip:'log',tint:tone(r,.72),old:true});
  roof(b,zf-.05,hz+.38,half,eave,full,r,{trim});
  chimney(b,hx+.30,hz*.25,.84,.66,-1.2,eave+full+.42,r);
  // Front: door, windows, porch.
  const f=-hz-R-.03;
  b.put('door',[o.door??-.7,.24,f],{paint:trim,tint:tone(r,.85)});b.put('window',[(o.door??-.7)+1.75,1.45,f],{tint:[.9,.86,.78],glow:1,scale:[1.15,1.05,1]});
  if(w>4.4)b.put('window',[(o.door??-.7)-1.45,1.45,f],{tint:[.9,.86,.78],glow:.9});
  b.put('window',[0,gy(0)-.86,-hz-.05],{tint:[.9,.86,.78],glow:.8,scale:[.72,.72,1]});
  for(const s of sides){b.put('window',[s*(hx+R+.03),1.45,-hz*.35],{yaw:-s*Math.PI/2,tint:[.9,.86,.78],glow:.9});b.put('window',[s*(hx+R+.03),1.45,hz*.62],{yaw:-s*Math.PI/2,tint:[.9,.86,.78],glow:.75,scale:.85});}
  if(porch>.8){
    for(let x=-half+.32;x<half-.3;x+=.185)b.stick([x,.115,f-.02],[x,.115-.01*r(),zf-.12-.04*r()],.172,.045,{strip:WOODS[r()*5|0],tint:tone(r,.72)});
    b.stick([-half+.3,.0,zf+.08],[half-.3,.0,zf+.08],.14,.20,{strip:'timber1',tint:[.6,.55,.5]});
    const px=[-half+.42,-.78+(o.door??-.7)*.6+.3,half-.42];
    for(const x of px){b.long('log'+(r()*3|0),[x,-1.3,zf+.1],[x,eave+full*(1-Math.abs(x)/half)-.16,zf+.1],.10,.10,{strip:'log',tint:tone(r,.8)});}
    b.long('log1',[-half+.05,eave+.02,zf+.1],[half-.05,eave+.02,zf+.1],.11,.11,{strip:'log',tint:tone(r,.76)});
    for(const e of sides)b.long('pole',[e*(half-.42),eave-.62,zf+.1],[e*(half-1.0),eave-.02,zf+.1],.06,.06,{strip:'log',tint:tone(r,.8)});
    // Railing with crossed poles on the side away from the steps.
    const [A,C]=[px[1]+.05,px[2]];for(const y of [.98,.30])b.long('pole',[A,y,zf+.1],[C,y,zf+.1],.045,.045,{strip:'log',tint:tone(r,.82)});
    const m=3;for(let i=0;i<m;i++){const u=mix(A,C,i/m),v=mix(A,C,(i+1)/m);b.long('pole',[u,.32,zf+.1],[v,.96,zf+.1],.028,.028,{strip:'log',tint:tone(r,.82)});b.long('pole',[v,.32,zf+.12],[u,.96,zf+.12],.028,.028,{strip:'log',tint:tone(r,.82)});}
    for(let k=0;k<3;k++)b.long('plank1',[px[0]+.1,-.12-.21*k,zf-.18-.28*k],[px[1]-.1,-.12-.21*k,zf-.18-.28*k],.30,.055,{strip:'plank1',tint:tone(r,.66),moss:.1});
    b.put('lantern',[(o.door??-.7)+.78,2.28,f-.16],{paint:IRON,glow:1});b.stick([(o.door??-.7)+.78,2.32,f+.04],[(o.door??-.7)+.78,2.32,f-.18],.03,.04,{paint:IRON});
    // Firewood and a bench.
    for(let j=0;j<4;j++)for(let i=0;i<7-j;i++)b.long('pole',[half-.62-i*.145-j*.07,.21+j*.125,f-.03],[half-.62-i*.145-j*.07,.21+j*.125,f-.42],.070,.066,{strip:r()<.5?'bark':'log',tint:tone(r,.9),old:r()<.3,roll:r()*6});
  }
  return {eave,full,half};
}
function village(B) {
  const {wood:b,cloth:c}=B,r=rng(988),L=lakeLevel(),yawTo=(s,x,S,X)=>{const p=W(s,x,0),q=W(S,X,0);return Math.atan2(-(q[0]-p[0]),-(q[2]-p[2]));};
  const site=(s,x,w,d,yaw)=>{let hi=-1e9,lo=1e9;const fc=Math.cos(yaw),fs=Math.sin(yaw);for(const u of [-1,-.33,.33,1])for(const v of [-1,-.33,.33,1]){const X=u*w/2*fc+v*d/2*fs,Z=-u*w/2*fs+v*d/2*fc,y=floor(s-Z,x+X);hi=Math.max(hi,y);lo=Math.min(lo,y);}return [hi,lo];};
  const E=(E,x,y,z,nx,ny)=>{E.moss=.10*clamp(ny)+.12*(noise(x*.6,z*.6+y)-.5);E.k=1;};b.env=E;b.stain=[.72,.60,.47];
  for(const o of [{s:997,x:-21.5,w:5.2,d:4.6,door:-.6,trim:PINE},{s:996.5,x:-32.5,w:4.4,d:4.2,door:-.4,trim:ORANGE,h:2.1},{s:1003,x:-41,w:4.6,d:4.2,door:-.5,trim:RED,h:2.1}]){
    const yaw=yawTo(o.s,o.x,952,-9),[hi,lo]=site(o.s,o.x,o.w+.6,o.d+1,yaw),p=W(o.s,o.x,mix(lo,hi,.82));b.at(p[0],p[1],p[2],yaw);const lowest=b.env;b.env=(E,x,y,z,nx,ny)=>{lowest(E,x,y,z,nx,ny);E.k=mix(.55,1,smooth((y-lo+.1)/.8));};
    cabin(b,c,o,r);b.at();b.env=lowest;
    for(let k=0;k<9;k++){const a=r()*TAU,q=3.2+1.2*r(),X=o.x+Math.cos(a)*q,S=o.s+Math.sin(a)*q;ferns(c,r,W(S,X,floor(S,X)+.02),mix(.8,1.4,r()),r()<.6);}
  }
  // Boathouse on piles, half over the water, with a jetty in front.
  {
    const s=984.5,x=-33.5,yaw=yawTo(s,x,940,-24),[hi]=site(s,x,4.4,5.4,yaw),y=Math.max(hi+.12,L+.95),p=W(s,x,y),w=4.2,d=5.4,h=2.25;b.at(p[0],p[1],p[2],yaw);
    for(const u of [-1,0,1])for(const v of [-1,-.33,.33,1])b.long('log'+(r()*3|0),[u*w*.47,-3.4,v*d*.47],[u*w*.47,-.12,v*d*.47],.15,.15,{strip:'log',tint:tone(r,.55),moss:.25,wet:.5});
    b.stick([-w/2,-.12,0],[w/2,-.12,0],d+.1,.2,{strip:'timber1',tint:[.55,.5,.46]});
    const red=q=>({paint:RED.map(v=>v*(.8+.45*q()))});
    const half=w/2+.45,full=1.65,eave=h-.28,gy=u=>eave+full*(1-Math.abs(u)/half)-.08;
    boards(b,-w/2,-1.15,0,gy,-d/2,red,r,.21,true);boards(b,1.15,w/2,0,gy,-d/2,red,r,.21,true);boards(b,-1.15,1.15,2.05,gy,-d/2,red,r,.21,true);boards(b,-w/2,w/2,0,gy,d/2,red,r,.21);
    for(const e of sides){const n=26;for(let i=0;i<n;i++){const z=mix(-d/2,d/2,(i+.5)/n);b.stick([e*w/2,-.05*r(),z],[e*w/2,h-.02,z],d/n-.012,.04,{up:[e,0,0],...red(r)});}
      b.long('beam0',[e*(w/2+.02),0,-d/2-.02],[e*(w/2+.02),h,-d/2-.02],.15,.15,{strip:'plank4',paint:ICE,all:true});b.put('window',[e*(w/2+.03),1.35,-.8],{yaw:-e*Math.PI/2,tint:[.9,.86,.78],glow:.95});b.put('window',[e*(w/2+.03),1.35,1.1],{yaw:-e*Math.PI/2,tint:[.9,.86,.78],glow:.8});}
    // Double doors with crossed battens.
    for(const e of sides){boards(b,Math.min(e*1.12,e*.02),Math.max(e*1.12,e*.02),.04,2.0,-d/2-.05,q=>({paint:RED.map(v=>v*(.62+.3*q()))}),r,.18);
      const X=[e*.10,e*1.04];for(const y of [.14,1.02,1.90])b.stick([X[0],y,-d/2-.09],[X[1],y,-d/2-.09],.035,.13,{paint:ICE});b.stick([X[0],.20,-d/2-.09],[X[1],.96,-d/2-.09],.033,.12,{paint:ICE});b.stick([X[1],1.08,-d/2-.09],[X[0],1.84,-d/2-.09],.033,.12,{paint:ICE});}
    b.stick([-1.25,2.10,-d/2-.08],[1.25,2.10,-d/2-.08],.05,.16,{paint:ICE});b.put('window',[0,gy(0)-.62,-d/2-.03],{tint:[.9,.86,.78],glow:1,scale:.62});
    roof(b,-d/2-.55,d/2+.35,half,eave,full,r,{trim:ICE,moss:.42});
    b.put('lantern',[1.45,2.35,-d/2-.42],{paint:IRON,glow:1,scale:1.15});b.stick([1.45,2.37,-d/2],[1.45,2.37,-d/2-.45],.035,.05,{paint:IRON});
    // Jetty: from the doors straight out over the lake, with a cross piece.
    const Y=L+.62-y,len=11.5,step=.19;
    const plank=(A,C)=>b.stick(A,C,.172,.05,{strip:WOODS[[1,3,1,0,2][r()*5|0]],tint:tone(r,.74,.17),wet:.15,moss:.1});
    for(let z=-d/2-.35;z>-d/2-len;z-=step){const k=smooth((-d/2-.35-z)/2.2),yy=mix(-.02,Y,k)+.008*r();plank([-.95-.05*r(),yy,z],[.95+.05*r(),yy,z]);}
    const z1=-d/2-len+.6;for(let x=-3.4;x<3.4;x+=step)if(Math.abs(x)>.96)plank([x,Y+.008*r(),z1-.72],[x,Y+.008*r(),z1+1.02]);
    for(const e of sides){b.stick([e*.78,Y-.12,-d/2-1.6],[e*.78,Y-.12,-d/2-len+.1],.12,.17,{strip:'timber1',tint:[.52,.48,.44]});for(const k of [-.6,.9])b.stick([e*.9,Y-.12,z1+k],[e*3.4,Y-.12,z1+k],.12,.17,{strip:'timber1',tint:[.52,.48,.44]});
      for(let i=0;i<5;i++){const z=-d/2-2.2-i*2.15,q=.62+.25*r()*(i%2);b.long('log'+(i%3),[e*(1.05+.05*r()),Y-3.6,z],[e*1.05,Y+q,z],.115,.115,{strip:'log',tint:tone(r,.6),wet:.35,moss:.12,old:true});if(i%2)b.put('strap',[e*1.05,Y+q-.18,z],{face:[0,0,1],right:[0,1,0],scale:[1.8,.125,.125],strip:'rope',tint:[1,.95,.85],});}
      for(const k of [-.66,.96]){b.long('log'+(k>0?1:2),[e*3.32,Y-3.6,z1+k],[e*3.32,Y+.5+.25*r(),z1+k],.12,.12,{strip:'log',tint:tone(r,.6),wet:.35,old:true});}}
    b.put('coil',[2.3,Y+.03,z1+.35],{tint:[1,.96,.86]});b.put('lantern',[-3.32,Y+1.62,z1-.36],{paint:IRON,glow:1,scale:1.2});b.long('pole',[-3.32,Y+.2,z1-.66],[-3.32,Y+1.85,z1-.66],.05,.05,{strip:'log',tint:tone(r,.7)});b.stick([-3.32,Y+1.66,z1-.68],[-3.32,Y+1.66,z1-.3],.04,.05,{strip:'timber1',tint:[.7,.65,.6]});
    for(let k=0;k<2;k++)b.put('paddle',[2.9-.2*k,Y+.06,z1-.2],{yaw:.2+k*.25,pitch:0,paint:k?MINT:GOLD});
    // Low barrels by the doors.
    for(const [X,Z] of [[-1.7,-d/2-.45],[-2.15,-d/2-.30]]){b.tube([[X,-.1,Z],[X,.28,Z],[X,.62,Z]],.23,{strip:'plank1',tint:tone(r,.7),cap:'end1',reps:7,scale:t=>1+.14*(1-(2*t-1)**2)},12);for(const h of [.10,.44])b.put('strap',[X,h,Z],{face:[0,0,1],right:[0,1,0],scale:[.8,.252,.252]});}
    b.at();
    const spot=(x,z)=>{const f=Math.cos(yaw),g=Math.sin(yaw);return [p[0]+x*f+z*g,L,p[2]-x*g+z*f,yaw];};
    B.canoes=[[...spot(2.15,z1+2.6),PINE],[...spot(-2.35,z1+3.1),RED]];
  }
  // Drying racks, chopping block and split logs between the cabins.
  for(const [s,x,yaw] of [[992.5,-26,.4],[999,-15.8,2.2]]){const p=W(s,x,floor(s,x));b.at(p[0],p[1],p[2],yaw);
    for(let j=0;j<5;j++)for(let i=0;i<12;i++)b.long('pole',[-1.2+i*.19+(j&1)*.09,.12+j*.165,-.22-.03*r()],[-1.2+i*.19+(j&1)*.09,.12+j*.165,.22+.03*r()],.09,.085,{strip:r()<.5?'bark':'log',tint:tone(r,.9),old:r()<.3,roll:r()*6});
    for(const e of sides)b.long('pole',[e*1.34,-.2,0],[e*1.34,1.25,0],.05,.05,{strip:'log',tint:tone(r,.7)});
    for(const k of [-.3,.02,.34])b.stick([-1.5,1.12-.18*(k+.3),k],[1.5,1.12-.18*(k+.3),k],.36,.03,{strip:'shakes',tint:tone(r,.65),moss:.5,up:unit([0,1,.45])});b.at();}
}

// ----------------------------------------------------- finish and summit
function hoops(b,p,yaw,n,r,paint) { // two skids that follow the ground, hoops upright on them
  const w=n*.55,c=Math.cos(yaw),q=Math.sin(yaw),G=x=>{const s=-(p[2]-x*q);return floor(s,p[0]+x*c-center(s))-p[1];},m=w/2+.2,y0=G(-m),y1=G(m),y=x=>mix(y0,y1,x/m*.5+.5);
  b.at(p[0],p[1],p[2],yaw);for(const z of [-.34,.34])b.long('beam'+(z>0?1:0),[-m,y0+.055,z],[m,y1+.055,z],.09,.11,{strip:'timber0',tint:tone(r,.75)});
  for(let i=0;i<n;i++){const x=-w/2+(i+.5)*.55;b.put('hoop',[x,y(x)+.10,0],{yaw:Math.PI/2,paint});}b.at();
}
function table(b,x,y,z,l,w,h,r) {
  for(let i=0;i<4;i++)b.long('plank'+i%3,[x-l/2,y+h,z+(i-1.5)*w/4],[x+l/2,y+h,z+(i-1.5)*w/4],w/4-.008,.04,{strip:WOODS[i%5],tint:tone(r,.86)});
  for(const e of sides){for(const f of sides)b.stick([x+e*(l/2-.25),y,z+f*w*.48],[x+e*(l/2-.25),y+h-.03,z-f*w*.30],.045,.09,{strip:'timber0',tint:tone(r,.76),up:[1,0,0]});b.stick([x+e*(l/2-.25),y+h*.52,z-w*.3],[x+e*(l/2-.25),y+h*.52,z+w*.3],.04,.08,{strip:'timber0',tint:tone(r,.76)});}
}
function crate(b,x,z,w,h,d,paint,r) {
  const n=Math.max(2,Math.round(h/.15)),look=()=>paint?{paint}:{strip:WOODS[r()*5|0],tint:tone(r,.9)};
  for(let i=0;i<n;i++){const y=(i+.5)*h/n,t=h/n-.022;for(const e of sides){b.stick([x-w/2,y,z+e*d/2],[x+w/2,y,z+e*d/2],.018,t,look());b.stick([x+e*w/2,y,z-d/2],[x+e*w/2,y,z+d/2],.018,t,look());}}
  for(let i=0;i<3;i++)b.stick([x-w/2,h,z+(i-1)*d/3],[x+w/2,h,z+(i-1)*d/3],d/3-.02,.018,look());
}
function platform(b,w,d,drop,r) { // top at y=0
  for(let x=-w/2+.1;x<w/2;x+=.2)b.stick([x,-.025,-d/2-.02*r()],[x,-.025,d/2+.02*r()],.186,.045,{strip:WOODS[r()*5|0],tint:tone(r,.80)});
  for(const z of [-d/2+.12,0,d/2-.12]){b.long('beam'+(r()*3|0),[-w/2,-.17,z],[w/2,-.17,z],.12,.22,{strip:'timber0',tint:tone(r,.7)});for(const x of [-w/2+.25,0,w/2-.25])b.stick([x,-.28-drop(x,z),z],[x,-.27,z],.15,.15,{strip:'timber1',tint:tone(r,.6)});}
}
// Middle of the stage that closes the trail, in metres. Keep in step with signs.mjs.
const STAGE=1081.8;
function finish(B) {
  const {wood:b,cloth:c}=B,r=rng(1050),CLOTH=[[MINT,ICE,INK],[ORANGE,ICE,INK],[GOLD,INK,INK]];
  b.env=(E,x,y,z)=>{E.k=mix(.6,1,smooth((y-floor(-z,x-center(-z))+.05)/.6));};b.stain=[.76,.65,.53];
  for(const side of sides)(side<0?[[1034.6,-13.3],[1040.4,-12.9]]:[[1035.4,14.7],[1041.5,14.1],[1047.7,12.9],[1088.2,7.9]]).forEach(([s,x],i)=>{
    const yaw=heading(s)*-1+side*.03,S=[];for(const u of [-1,0,1])for(const v of [-1,0,1])S.push(floor(s+v*2.55,x+u*2.55));
    const y=Math.max(...S)+.14,p=W(s,x,y),G=(X,Z)=>{const f=Math.cos(yaw),g=Math.sin(yaw);return floor(s-(-X*g+Z*f),x+X*f+Z*g)-y;};
    b.at(p[0],p[1],p[2],yaw);c.at(p[0],p[1],p[2],yaw);platform(b,5.2,5.2,(X,Z)=>Math.max(0,-G(X,Z))+.2,r);
    // Steps down to the trail between two sloping stringers.
    {let n=0;while(n<9&&-.185*(n+1)>G(-side*(2.5+.28*(n+1)),-1.2)-.02)n++;const X=q=>-side*(2.5+.28*q);
      for(let q=1;q<=n;q++)b.stick([X(q),-.185*q-.02,-1.88],[X(q),-.185*q-.02,-.52],.27,.045,{strip:WOODS[q%5],tint:tone(r,.8)});
      if(n)for(const v of [-1.78,-.62])b.stick([X(-.1),-.13,v],[X(n+.75),-.185*(n+.75)-.13,v],.05,.21,{strip:'timber1',tint:tone(r,.66),up:[0,1,0]});}
    const k=CLOTH[(i+(side>0?1:0))%3],H=2.42;c.put('tent',[0,H,0],{canvas:k,yaw:i%2?Math.PI/2:0});
    for(const u of sides)for(const v of sides){
      b.long('pole',[u*2.38,-.05,v*2.38],[u*2.38,H+.04,v*2.38],.036,.036,{strip:'plank4',paint:ICE,all:true});b.stick([u*2.38,-.03,v*2.38],[u*2.38,.02,v*2.38],.2,.2,{paint:IRON});
      b.stick([u*2.38,H-.02,v*2.38],[0,H+.55,0],.03,.03,{paint:ICE});b.stick([u*2.38,H-.55,v*2.38],[u*1.7,H-.06,v*2.38],.025,.03,{paint:ICE});
      // Guy ropes to pegs outside the platform.
      const X=u*3.45,Z=v*3.45,g=G(X,Z);b.tube([[u*2.42,H-.05,v*2.42],[X,g+.05,Z]],.009,{tint:[.95,.92,.85],caps:false},4);b.stick([X+u*.05,g-.1,Z+v*.05],[X-u*.02,g+.16,Z-v*.02],.035,.035,{strip:'timber0',tint:[.7,.6,.5]});
    }
    for(const v of sides){b.stick([-2.38,H-.01,v*2.38],[2.38,H-.01,v*2.38],.035,.035,{paint:ICE});b.stick([v*2.38,H-.01,-2.38],[v*2.38,H-.01,2.38],.035,.035,{paint:ICE});}
    b.long('pole',[0,H+.5,0],[0,H+2.55,0],.03,.03,{strip:'plank4',paint:ICE,all:true});
    // Back wall of canvas, and what goes on underneath.
    const wall=side*2.40,N=9;c.lay(c=>{const id=[];c.need(N*3,(N-1)*12);for(let q=0;q<N;q++)for(const h of [0,.5,1]){const z=mix(-2.36,2.36,q/(N-1)),X=wall-side*.10*Math.sin(h*Math.PI)*(1+.4*Math.sin(q*2.1));id.push(c.emit(X,mix(.06,H-.04,h),z,-side,0,.25*Math.cos(q*2.1),z*.25,h*.6,k[0][0],k[0][1],k[0][2],.34,0,.10*Math.sin(h*Math.PI),i*.3,mix(.75,1,h)));}
    for(let q=1;q<N;q++)for(let h=1;h<3;h++){const a=q*3+h;if(side<0){c.tri(id[a-4],id[a-3],id[a-1]);c.tri(id[a-3],id[a],id[a-1]);}else{c.tri(id[a-4],id[a-1],id[a-3]);c.tri(id[a-3],id[a-1],id[a]);}}});
    table(b,-side*1.35,0,-.3,.9,2.3,.80,r);b.at();b.at(p[0],p[1],p[2],yaw+Math.PI/2);table(b,1.0,0,side*.9,1.9,.75,.80,r);
    for(let q=0;q<4;q++){const X=mix(-1.9,1.9,q/3),h=mix(.34,.62,r());crate(b,X,side*2.0,.52,h,.42,q&1?null:[k[0],ORANGE][q>>1],r);}
    b.at();c.at();
    if(i<2)hoops(b,W(s+2.9,side*10.6,floor(s+2.9,side*10.6)),yaw+Math.PI/2+.1*r(),3,r,[MINT,ORANGE][i]);
  });
  // The trail ends at a stage: podium in the middle, room for the sponsors' wall behind it (signs.mjs), a lodge beyond.
  {
    const s=STAGE,y=base(s-1.7)+1.10,p=W(s,0,y),z0=-1.70;b.at(p[0],p[1],p[2],Math.PI);platform(b,7.4,3.4,(X,Z)=>Math.max(0,y-floor(s+Z,-X)),r);
    boards(b,-3.70,3.70,-.86,-.05,z0-.04,q=>({paint:INK.map(v=>v*(.75+.6*q()))}),r,.23);b.stick([-3.76,-.09,z0-.08],[3.76,-.09,z0-.08],.045,.15,{paint:ORANGE});
    for(const e of sides){
      for(let q=1;q<5;q++)b.stick([e*(3.62+.27*q),-.19*q,-.55],[e*(3.62+.27*q),-.19*q,.85],.26,.045,{strip:WOODS[q],tint:tone(r,.82)});
      for(const v of [-.50,.80])b.stick([e*3.6,-.12,v],[e*4.86,-1.02,v],.05,.20,{strip:'timber1',tint:tone(r,.66),up:[0,1,0]});
      b.long('beam'+(e>0?1:0),[e*2.02,-1.5,1.52],[e*2.02,2.70,1.52],.10,.10,{strip:'timber0',tint:tone(r,.72)});b.stick([e*2.02,1.5,1.56],[e*2.02,-.02,.75],.05,.07,{strip:'timber0',tint:tone(r,.66),up:[0,1,0]});
    }
    b.at();for(const e of sides){const g=(x,h,o=0)=>W(FINISH+28.05+o,e*x,floor(FINISH+28.05,e*x)+h);for(const o of [-.16,.16])b.long('plank'+(o>0?0:2),g(2.35,.42,o),g(6.55,.42,o),.29,.05,{strip:WOODS[o>0?1:3],tint:tone(r,.8)});for(const x of [2.7,4.45,6.2])b.stick(g(x,-.1),g(x,.39),.09,.5,{strip:'timber0',tint:tone(r,.66),up:[0,0,1]});}
    b.at(p[0],p[1],p[2],Math.PI);b.long('beam2',[-2.2,2.74,1.55],[2.2,2.74,1.55],.10,.13,{strip:'timber0',tint:tone(r,.74)});
    const SEG={1:[[.0,-.2,.0,.2]],2:[[-.12,.2,.12,.2],[.12,.2,.12,0],[-.12,0,.12,0],[-.12,0,-.12,-.2],[-.12,-.2,.12,-.2]],3:[[-.12,.2,.12,.2],[.12,.2,.12,-.2],[-.10,0,.12,0],[-.12,-.2,.12,-.2]]};
    for(const [n,X,h,col] of [[1,0,1.02,ORANGE],[2,1.24,.72,INK],[3,-1.24,.48,INK]]){
      const w=1.2,d=1.0;for(let i=0;i<6;i++)b.long('plank'+i%3,[X-w/2-.02,h,-d/2+(i+.5)*d/6],[X+w/2+.02,h,-d/2+(i+.5)*d/6],d/6-.006,.04,{strip:WOODS[[0,4,2][i%3]],tint:tone(r,.94)});
      const rows=Math.round(h/.17);for(let i=0;i<rows;i++)for(const [A,C,up] of [[[X-w/2,0,-d/2],[X+w/2,0,-d/2],[0,0,-1]],[[X-w/2,0,-d/2],[X-w/2,0,d/2],[-1,0,0]],[[X+w/2,0,-d/2],[X+w/2,0,d/2],[1,0,0]]]){const yy=mix(.02,h-.04,(i+.5)/rows),t=(h-.06)/rows-.008;b.stick([A[0],yy,A[2]],[C[0],yy,C[2]],t,.03,{up,paint:ICE.map(v=>v*(.84+.16*r()))});}
      const yy=h*.5-.02,k=Math.min(1.35,h/.62);for(const [a,q,u,v] of SEG[n])b.stick([X-a*k*1.2,yy+q*k,-d/2-.025],[X-u*k*1.2,yy+v*k,-d/2-.025],.03,.062*k,{paint:col,up:a===u?[1,0,0]:[0,1,0]});
    }b.at();
  }
  {
    const s=1092,x=-7.4,yaw=Math.PI+.30,o={w:6.2,d:4.6,h:2.5,rise:2.2,porch:1.7,door:-.9,trim:MINT};let hi=-1e9,lo=1e9;
    for(const u of [-1,-.33,.33,1])for(const v of [-1,-.33,.33,1]){const y=floor(s+v*2.9,x+u*3.3);hi=Math.max(hi,y);lo=Math.min(lo,y);}
    const p=W(s,x,mix(lo,hi,.8)),env=b.env;b.env=(E,x,y,z,nx,ny)=>{E.k=mix(.55,1,smooth((y-lo+.1)/.8));E.moss=.08*clamp(ny);};b.at(p[0],p[1],p[2],yaw);cabin(b,c,o,r);b.at();b.env=env;
  }
}
// Where families watch a big landing: a felled log to sit on, a blanket, and the packs they came with.
function picnic(B,s,d) {
  const b=B.wood,r=rng(37+s*2+d),env=b.env,X=d*11.3,g=(ds,dx)=>floor(s+ds,X+d*dx),P=(ds,dx,h)=>W(s+ds,X+d*dx,g(ds,dx)+h);
  b.env=(E,x,y,z)=>{const h=y-floor(-z,x-center(-z));E.k=mix(.5,1,smooth((h-.02)/.4));};
  b.long('bark'+(d>0?1:0),P(-1.75,1.45,.20),P(1.65,1.15,.22),.25,.24,{strip:'bark',tint:tone(r,.92),moss:.35,old:true});
  for(const [k,v] of [[-.9,.95],[1.0,1.7]])b.long('pole',P(k,v,.02),P(k+.12,v+(v>1.3?.34:-.36),.05),.075,.075,{strip:'bark',tint:tone(r,.8)});
  // The blanket: checks of two colours, lying on the plants, its corners turned.
  const [C,D]=d>0?[RED.map(v=>v*1.35),ICE]:[INK.map(v=>v*1.7),GOLD.map(v=>v*.8)],n=8,m=7,turn=.22*d,own=r();
  b.shade?.bar(P(-.8,-.1,.12),P(.8,-.1,.12),1.3,.04,{});
  b.lay((b,l)=>{
    const st=b.strip('plank4'),e=l>1?3:1,id=[],N=Math.ceil((n-1)/e)+1,M=Math.ceil((m-1)/e)+1;b.need(N*M,(N-1)*(M-1)*6);
    const at=(u,v)=>{const a=(u-.5)*1.9,c=(v-.5)*1.5,ds=a*Math.cos(turn)-c*Math.sin(turn),dx=a*Math.sin(turn)+c*Math.cos(turn)-.15,edge=Math.max(Math.abs(u-.5),Math.abs(v-.5))*2;
      return P(ds,dx,.17-.09*smooth((edge-.7)/.3)+.030*Math.sin(u*9+own*7)*Math.sin(v*7+own*9)+(u<.01&&v>.99?.10:0));};
    for(let i=0;i<N;i++)for(let j=0;j<M;j++){const u=Math.min(1,i*e/(n-1)),v=Math.min(1,j*e/(m-1)),p=at(u,v),k=l>1?.45:((i&1)+(j&1))/2*.9,q=at(u+.02,v),w=at(u,v+.02),A=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],Q=[w[0]-p[0],w[1]-p[1],w[2]-p[2]];let N_=unit(cross(A,Q));if(N_[1]<0)N_=N_.map(v=>-v);
      const c=[0,1,2].map(a=>mix(C[a],D[a],k));id.push(b.emit(p[0],p[1],p[2],N_[0],N_[1],N_[2],u*.5,mix(st[0],st[1],.1+.8*v),c[0],c[1],c[2],1,0,0,1,0));
      if(i&&j){const o=i*M+j;if(d<0){b.tri(id[o-M-1],id[o-1],id[o]);b.tri(id[o-M-1],id[o],id[o-M]);}else{b.tri(id[o-M-1],id[o],id[o-1]);b.tri(id[o-M-1],id[o-M],id[o]);}}}
  });
  // Packs: against the log and on the blanket.
  const pack=(ds,dx,col,lid,h,lean)=>{
    const p=P(ds,dx,.10),R=h*.34,up=(q,o=0,e=0)=>[p[0]+d*lean*q*h+o,p[1]+q*h,p[2]+e];
    b.tube([up(0),up(.16),up(.62),up(.88)],R,{strip:'plank4',paint:col,all:true,cap:'end1',scale:t=>1+.10*Math.sin(t*Math.PI)-.10*t},8);
    b.tube([up(.84),up(.98),up(1.05)],R*.98,{strip:'plank4',paint:lid,all:true,cap:'end1',scale:t=>1.02-.34*t*t},8);
    b.stick(up(.18,-d*R*1.02),up(.56,-d*R*1.02),R*1.15,.07,{strip:'plank4',paint:lid,all:true,up:[-d,0,0]});
    for(const e of [-1,1])b.stick(up(.10,-d*R*.55,e*R*.86),up(.86,-d*R*.55,e*R*.86),.035,.02,{paint:IRON,up:[0,0,e]});
  };
  pack(-1.05,.86,ORANGE,INK,.56,.16);pack(-.55,.92,MINT.map(v=>v*.8),IRON,.46,.20);pack(.95,-.35,GOLD.map(v=>v*.75),INK,.42,-.05);
  b.env=env;
}
function start(B) {
  const {wood:b,cloth:c,deck:d}=B,r=rng(4);
  b.env=(E,x,y,z,nx,ny)=>{const g=y-floor(-z,x-center(-z));E.k=mix(.55,1,smooth((g+.05)/.6));E.moss=.05*clamp(ny);};b.stain=[.68,.565,.445];d.stain=[.76,.67,.56];
  // Starting pads, flush with the trail, in a frame of squared timber.
  for(const lane of sides){
    deck(d,lane,-4,3,{lip:3,accent:lane<0?MINT:ORANGE,stripe:.42,clear:.012,look:(q,s)=>({strip:WOODS[[0,1,1,2,3,4][q()*6|0]],tint:tone(q,.74,.17,.05,.06),grip:.12+.55*mud(Math.min(s+4,3-s)),wet:.3*q()})});
    for(const e of sides)for(const [s0,s1] of [[-4.1,-.5],[-.46,3.02]])b.long('beam'+(r()*3|0),at(s0,lane,e*3.12,top(s0,e*3)-.035),at(s1,lane,e*3.12,top(s1,e*3)-.035),.15,.20,{strip:'timber0',tint:tone(r,.8)});
    for(const s of [-4.10,3.08])for(const e of sides)b.sweep(curve(e>0?0:-3.05,e>0?3.05:0,.5,x=>at(s,lane,x,top(s,x)-.09)),box(.12,.19,.12),{strip:'timber0',tint:tone(r,.76),v:SIDE_V});
  }
  // Warming hut.
  {const s=15.4,x=13.1,yaw=Math.atan2(8.6,-13),o={w:3.3,d:2.9,h:2.1,rise:1.3,porch:1.35,door:-.55,trim:MINT};let hi=-1e9,lo=1e9;for(const u of [-2,0,2])for(const v of [-2.2,0,2.2]){const y=floor(s+v,x+u);hi=Math.max(hi,y);lo=Math.min(lo,y);}
    const p=W(s,x,mix(lo,hi,.8)+.05);b.at(p[0],p[1],p[2],yaw);cabin(b,c,o,r);b.at();}
  hoops(b,W(3.6,9.2,floor(3.6,9.2)),Math.PI/2+.12,5,r,GOLD);
  // Log pile on the left, held by posts, some peeled and some in bark.
  {const s=15,x=-10.4,p=W(s,x,floor(s,x));b.at(p[0],p[1],p[2],.35);let n=6;for(let j=0;j<4;j++,n--)for(let i=0;i<n;i++){const R=.155+.03*r();b.long((r()<.6?'log':'bark')+(r()*2|0),[(i-(n-1)/2)*.335,.17+j*.285,-1.6-.25*r()],[(i-(n-1)/2)*.335,.17+j*.285,1.6+.25*r()],R,R,{strip:r()<.45?'bark':'log',tint:tone(r,.88),moss:.12,old:r()<.35,roll:r()*6});}
    for(const e of sides)for(const z of [-1,1])b.long('pole',[e*1.13,-.4,z],[e*1.07,.95,z],.06,.06,{strip:'log',tint:tone(r,.7)});for(const z of [-1,1])b.stick([-1.2,.02,z],[1.2,.02,z],.14,.10,{strip:'timber1',tint:[.6,.55,.5]});b.at();}
  // Trail map under its own little roof.
  {const s=12.0,x=8.75,yaw=Math.PI-.42,y=floor(s,x),p=W(s,x,y);b.at(p[0],p[1],p[2],yaw);
    for(const e of sides){b.long('log'+(e>0?1:0),[e*1.12,-.5,0],[e*1.12,2.62,0],.085,.085,{strip:'log',tint:tone(r,.84)});b.put('stone'+(e>0?1:2),[e*1.12,.02,0],{scale:[.42,.26,.4],strip:'stone',moss:.2});b.stick([e*1.12,2.2,0],[e*.72,2.56,0],.05,.06,{strip:'timber0',tint:[.75,.7,.65]});}
    boards(b,-1.02,1.02,.92,2.36,.045,()=>({tint:tone(r,.74)}),r,.17);for(const y of [.90,2.37])b.long('beam1',[-1.12,y,-.02],[1.12,y,-.02],.07,.10,{strip:'timber0',tint:tone(r,.8)});for(const e of sides)b.long('beam2',[e*.99,.92,-.02],[e*.99,2.36,-.02],.07,.08,{strip:'timber0',tint:tone(r,.8),up:[1,0,0]});
    for(const e of sides)for(let k=0;k<3;k++)b.stick([-1.42,2.98-.105*k-.02,e*(.10+.17*k)],[1.42,2.98-.105*k-.02,e*(.10+.17*k)],.24,.03,{strip:'shakes',tint:tone(r,.66),moss:.4,up:unit([0,1,e*.62])});b.long('beam0',[-1.4,2.80,0],[1.4,2.80,0],.09,.12,{strip:'timber0',tint:tone(r,.75)});
    b.at();B.board=[p,yaw];}
}

// --------------------------------------------------------------- assembly
// Plain arrays are far quicker to read than buffer attributes. _1: a plainer twin for the middle distance.
const COARSE={stone0:.34,stone1:.34,stone2:.34,stone3:.34,door:.12,window:.09,hoop:.11,coil:.12,lantern:.09,moss0:.3,moss1:.3,strap:.62};
function library(pack) {
  const lib={};
  const keep=(p,q,t,c,i)=>{const count=p.length/3,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];let sum=0;for(let k=0;k<count;k++){sum+=c[4*k];for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],p[3*k+a]);hi[a]=Math.max(hi[a],p[3*k+a]);}}return {p,q,t,c,i,count,lo,hi,mean:sum/count/255};};
  const pick=(g,ix)=>{const ids=[...new Set(ix)],to=new Map(ids.map((v,k)=>[v,k])),take=(a,k)=>{const o=new a.constructor(ids.length*k);ids.forEach((v,j)=>{for(let e=0;e<k;e++)o[j*k+e]=a[v*k+e];});return o;};return keep(take(g.p,3),take(g.q,4),take(g.t,2),take(g.c,4),Array.from(ix,v=>to.get(v)));};
  for(const [name,g] of Object.entries(pack.meshes)){
    const {position:p,normal:n,uv,color:c}=g.attributes,count=p.count,k=1/32767,q=new Float32Array(count*4);for(let i=0;i<q.length;i++)q[i]=n.array[i]*k;
    const o=lib[name]=keep(p.array,q,uv.array,c.array,g.index.array);
    if(/^plank/.test(name)){const i=[];for(let k=0;k<o.i.length;k+=3)if([0,1,2].some(e=>q[4*o.i[k+e]+1]>-.75))i.push(o.i[k],o.i[k+1],o.i[k+2]);o.top=i;}
    if(COARSE[name])lib[name+'_1']=pick(o,coarsen(g,COARSE[name]).index.array);
    if(/^(gusset|plate)$/.test(name)){ // only its face
      const up=[...Array(count).keys()].filter(i=>q[4*i+1]>.85),at=(a,b)=>up.reduce((m,i)=>p.array[3*i]*a+p.array[3*i+2]*b>p.array[3*m]*a+p.array[3*m+2]*b?i:m,up[0]),[A,B,C,D]=[at(-1,-1),at(-1,1),at(1,1),at(1,-1)];lib[name+'_1']=pick(o,[A,B,C,A,C,D]);}
  }
  return lib;
}
/** All geometry, without a renderer: [{from, to, far, parts:{wood, deck, wet, cloth, dirt}, shade}], canoes and the map board. */
export function assemble(pack,only='') {
  const lib=library(pack),groups=[],want=k=>!only||only.includes(k);
  // side: metres between the trail and the structure; stay: may be seen from in front (lobby, podium).
  const group=(from,to,{side=0,stay=false}={})=>{
    const parts={},B={},shade=shades(stay&&from<0);groups.push({from,to,stay,far:q=>Math.sqrt(Math.max(1,q*q-side*side)),parts,shade});
    for(const k of ['wood','deck','wet','cloth','dirt'])Object.defineProperty(B,k,{get:()=>parts[k]||(parts[k]=levels(lib,pack.meta,k==='deck'||k==='wet',k==='cloth'||k==='dirt'?null:shade,k==='dirt'?[MID]:undefined))});return B;};
  if(want('jump'))for(const h of HITS){const k=h.s+h.flight;jump(group(h.s-h.ramp-1,h.s+6),h,false);const B=group(k-(h.judged?19:9),k+h.ramp+1);jump(B,h,true);if(h.judged)for(const d of sides)picnic(B,k-16,d);}
  if(want('bridge')){const B=group(BRIDGE[0]-1,BRIDGE[1]+1);bridge(null,()=>B);}
  let shore=null,hut=null;
  if(want('village'))village(shore=group(962,1006,{side:12}));
  if(want('finish'))finish(group(1030,1097,{side:7,stay:true}));
  if(want('start'))start(hut=group(-6,18,{stay:true}));
  const canoes=(shore?.canoes||[]).map(([x,y,z,yaw,paint])=>{const b=builder(lib,pack.meta);b.put('canoe',[0,0,0],{paint});return {x,y,z,yaw,geometry:b.geometry()};});
  return {groups,canoes,board:hut?.board};
}
// Metres in front of the camera at which each version takes over, and where the last one ends.
const NEAR=17,MID=58,FAR=245;
const below=(a,v)=>{let l=0,h=a.length;while(l<h){const m=l+h>>1;if(a[m]<v)l=m+1;else h=m;}return l;};
// Draws only the pieces between lo and hi metres ahead, and nothing the camera has left behind.
function span(kit,mesh,{keys,ends,offs},lo,hi) {
  const range=mesh.geometry.drawRange;
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    const e=camera.matrixWorld.elements,s=-e[14],back=e[10]>.6?6:90,a=Math.max(below(ends,s-back),lo?below(keys,s+lo):0),b=below(keys,s+hi);
    range.start=offs[a];range.count=b>a?offs[b]-offs[a]:-1;
    if(kit.slack){range.start=0;range.count=offs[offs.length-1];} // still loading: up it goes
  };
}
// The printed trail map: slopes, the course itself, lake, creek and legend.
function trailMap(g,w,h) {
  const r=rng(7),X=x=>w*(.64+x/330),Y=s=>h*(.17+.72*(s+20)/1100);
  g.fillStyle='#e9eadd';g.fillRect(0,0,w,h);const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#bcd6d8');sky.addColorStop(.35,'#c9d7b4');sky.addColorStop(1,'#8fb08a');g.fillStyle=sky;g.fillRect(w*.03,h*.04,w*.94,h*.92);
  g.save();g.beginPath();g.rect(w*.03,h*.04,w*.94,h*.92);g.clip();
  for(const [y,c,a] of [[.20,'#f4f7f2',.13],[.27,'#a9bfa2',.09],[.38,'#94b08b',.07]]){g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let i=0;i<=60;i++)g.lineTo(w*i/60,h*(y-a*(.6*noise(i*.21,y*30)+.4*noise(i*.6,y*50))));g.lineTo(w,h);g.fill();}
  for(let i=0;i<900;i++){const x=w*r(),y=h*(.24+.72*r()**.8),q=w*(.004+.006*y/h);g.fillStyle=`rgba(${28+20*r()|0},${74+34*r()|0},${54+16*r()|0},.85)`;g.beginPath();g.moveTo(x,y-q*2.6);g.lineTo(x+q,y);g.lineTo(x-q,y);g.fill();}
  g.fillStyle='#3f8fa8';g.beginPath();g.ellipse(X(center(933)-33),Y(933),w*.055,h*.05,0,0,TAU);g.fill();
  g.strokeStyle='#3f8fa8';g.lineWidth=w*.007;g.beginPath();for(let i=0;i<=30;i++)g.lineTo(w*i/30,Y(321)+h*.02*Math.sin(i*.7));g.stroke();
  for(const [lw,col] of [[.021,'#102039'],[.013,'#ff571d'],[.006,'#dcff26']]){g.strokeStyle=col;g.lineWidth=w*lw;g.lineJoin='round';g.beginPath();for(let s=0;s<=FINISH;s+=8)g.lineTo(X(center(s)),Y(s));g.stroke();}
  for(const k of HITS){g.fillStyle=k.judged?'#00d9c8':'#f7fff6';g.strokeStyle='#102039';g.lineWidth=w*.004;const x=X(center(k.s)),y=Y(k.s),q=w*.013;g.beginPath();g.moveTo(x,y-q);g.lineTo(x+q,y);g.lineTo(x,y+q);g.lineTo(x-q,y);g.closePath();g.fill();g.stroke();}
  g.restore();
  g.fillStyle='#102039';g.fillRect(w*.03,h*.04,w*.94,h*.105);g.fillStyle='#dcff26';g.font=`900 italic ${h*.074|0}px "Arial Black",Arial,sans-serif`;g.textBaseline='middle';g.fillText('CORGI RIDGE',w*.055,h*.095);g.fillStyle='#f7fff6';g.font=`700 ${h*.036|0}px Arial,sans-serif`;g.textAlign='right';g.fillText('TRAIL MAP',w*.945,h*.096);g.textAlign='left';
  g.fillStyle='rgba(247,255,246,.92)';g.fillRect(w*.055,h*.56,w*.27,h*.34);g.fillStyle='#102039';g.font=`700 ${h*.033|0}px Arial,sans-serif`;
  ['Summit start','Cedar Creek bridge','Lake village','Finish'].forEach((t,i)=>{g.fillStyle=['#ff571d','#8a5a34','#3f8fa8','#dcff26'][i];g.fillRect(w*.07,h*(.603+.074*i),w*.022,h*.032);g.fillStyle='#102039';g.fillText(t,w*.105,h*(.62+.074*i));});
}

export async function createTimber(kit,{only}={}) {
  // Built while the pictures are on their way.
  const [{groups,canoes,board},maps,soil]=await Promise.all([kit.assets.pack('models/timber.rrm').then(pack=>assemble(pack,only)),kit.assets.maps('textures/timber/timber',{repeat:true}),
    kit.assets.layers('textures/ground/',terrain.LAYERS,kit.pipe.preset.texture<1?512:1024)]);
  const M=materials(kit,maps,soil),stats={triangles:0,shadows:0,meshes:0},boats=[];
  // Shapes that exist only for the sun hang in no scene; they follow the visibility of their stretch of the course.
  const cast=(geometry,by,material,parent,o)=>{if(by.size)terrain.castPieces(kit,geometry,by,{material,parent,...o});for(const ix of by.values())stats.shadows+=ix.length/3;};
  for(const g of groups){
    // kit.chunk draws from start-distance to end+64. Everything is gone 6 m after the camera has passed.
    const gone=g.to+(g.stay?64:6),lots=new Map(),chunk=(lo,hi)=>{const k=lo+'-'+hi;if(!lots.has(k))lots.set(k,kit.chunk(g.from,Math.min(gone,lo?g.to-lo:gone)-64,Math.min(hi,FAR)));return lots.get(k);},whole=chunk(0,FAR);
    for(const [k,b] of Object.entries(g.parts))b.L.forEach((q,i)=>{
      const lo=i?g.far(b.edges[i-1]):0,hi=i<b.edges.length?g.far(b.edges[i]):1e4;
      if(!q.size)return;const geometry=q.geometry(),m=kit.mesh(geometry,M[k],{still:true,parent:chunk(lo,hi),cast:false});m.name=M[k].name+' '+i;stats.triangles+=q.triangles;stats.meshes++;
      span(kit,m,q.runs,lo,hi);
      if(k==='cloth'&&i===1){ // nets and ferns cast from their plain version, a few metres at a time
        const {keys,offs,cast:on}=q.runs,by=new Map(),all=geometry.index.array;keys.forEach((s,j)=>{if(!on[j])return;const p=Math.floor(s/PART);if(!by.has(p))by.set(p,[]);by.get(p).push(...all.subarray(offs[j],offs[j+1]));});
        const c=new T.BufferGeometry();for(const a in geometry.attributes)c.setAttribute(a,geometry.attributes[a]);cast(c,by,M.cloth,whole,{to:2,coarse:false});
      }
    });
    if(g.shade.triangles)for(const c of g.shade.geometries())cast(c,c.userData.pieces,M.shade,whole);
  }
  if(canoes.length){
    const shore=kit.chunk(962,948,130);
    for(const c of canoes){const m=kit.mesh(c.geometry,M.wood,{parent:shore,cast:{from:1}});m.position.set(c.x,c.y,c.z);m.rotation.order='YXZ';m.rotation.y=c.yaw+.06;boats.push({m,c});}
  }
  if(board){
    const [p,yaw]=board,m=new T.Mesh(new T.PlaneGeometry(1.84,1.34),kit.surface({name:'trail map',map:kit.texture([1024,746],trailMap,{repeat:false}),roughness:.38}));
    m.position.set(p[0]-Math.sin(yaw)*-.018,p[1]+1.635,p[2]-Math.cos(yaw)*-.018);m.rotation.y=yaw+Math.PI;kit.add(m,{still:true,parent:kit.chunk(-6,18,60),cast:false});
  }
  return {stats,materials:M,update(time) {
    // The canoes ride the small waves at their moorings.
    for(let i=0;i<boats.length;i++){const {m,c}=boats[i];if(!m.parent.visible)continue;const t=time*.9+i*2.1;m.position.y=c.y-.075+.014*Math.sin(t)+.006*Math.sin(t*2.3);m.rotation.z=.030*Math.sin(t*1.13);m.rotation.x=.012*Math.sin(t*.8+1);m.rotation.y=c.yaw+.05*Math.sin(t*.31);}
  }};
}
