// The look of the ground. One material blends eleven layers by where you are on
// the course, how steep, damp and worn the spot is, and how high each layer's
// own relief stands, so dirt fills between stones and leaves gather in ruts.
// The trail also has a shape of its own that no tile repeats: a few ruts that
// braid along the racing line, deep where everybody turns and faint on the
// straights, calm packed ground between them, puddles, stones, braking bumps.
import {LANE,bend} from './race.mjs';
import {CRAG} from './crag.mjs';

// Order matters: the first five lie along the trail, the rest in the world.
export const LAYERS=['packed','loose','ruts','wet','gravel','duff','grass','leaves','moss','rock','shingle'];
const TILE=4;
// In the ruts tile two tyre tracks run this far either side of the middle.
const PAIR=.45;
// How sharply the trail bends, every STEP metres from FROM, four to a vector.
const FROM=-64,STEP=8,TURNS=148;

const SHARED=/* glsl */`
// Distance across a lane measured along the ground, so that a berm does not
// stretch what lies on it. x: metres from the lane's middle, k: how high its bank is.
float rrAcross(float x,float k){
  float a=abs(x),e=clamp((a-1.45)/1.55,0.,1.),c=1.2903*k*e,q=sqrt(1.+c*c);
  return sign(x)*(min(a,1.45)+.775*(e*q+log(c+q)/(1.2903*k))+max(a-3.,0.));
}
float rrBank(float x,float turn){return .21+max(0.,-sign(x)*turn)*1.26;}`;
const VERTEX=/* glsl */`
uniform vec4 uTurns[${TURNS/4}];
in vec4 aCourse;in vec4 aZone;
out vec4 vC;out vec4 vZ;out vec4 vT;out vec4 vR;out vec4 vD;
${SHARED}
float rrTurn(float s){
  float f=clamp((s-(${FROM.toFixed(1)}))/${STEP.toFixed(1)},1.,${(TURNS-3).toFixed(1)}),t=fract(f);int i=int(f);
  float a=uTurns[(i-1)>>2][(i-1)&3],b=uTurns[i>>2][i&3],c=uTurns[(i+1)>>2][(i+1)&3],d=uTurns[(i+2)>>2][(i+2)&3];
  return b+.5*t*(c-a+t*(2.*a-5.*b+4.*c-d+t*(3.*(b-c)+d-a)));
}
// The racing line: where it runs across the lane, how much a bend throws to its
// outside, how hard riders brake here, and the bend of the trail.
// Three ruts wind around that line and cross like a braid; a lone track swings
// wider. vR: how far right of the line each runs, vD: how deep it is worn.
vec4 rrLine(float s,vec4 at){
  float b=rrTurn(s),k=abs(b),next=max(abs(rrTurn(s+7.)),abs(rrTurn(s+13.))),L=at.y;
  float x=(at.w+.9*b)*(1.-.6*k)-1.6*b;
  float o=at.x<0.?-1.9:1.9,in_=smoothstep(.10,.55,k),near_=max(in_,.7*smoothstep(.30,.75,next));
  float ph=L*.071+1.3*sin(L*.0217+o)+o,wide=(.70+.24*sin(L*.043+o*2.))*(1.-.62*in_);
  vec3 a=ph+vec3(0.,2.09,4.19);
  vR=vec4(wide*(.88*sin(a)+.27*sin(2.3*a+L*.031)),(1.25*sin(L*.051+o*1.7)+.40*sin(L*.133+o))*(1.-.45*in_));
  vD=vec4(smoothstep(-.35,.75,sin(L*vec3(.0570,.0495,.0660)+vec3(0.,2.3,4.4)+o*vec3(1.,2.,3.))+.95*near_-.20)*mix(.40,1.,near_),
    .75*smoothstep(.05,.7,sin(L*.087+o*3.)));
  return vec4(rrAcross(x,rrBank(x,b)),smoothstep(.14,.55,k),smoothstep(.22,.62,next)*(1.-smoothstep(.45,.95,k)),b);
}`;
const HEAD=/* glsl */`
uniform mediump sampler2DArray uLandC;uniform mediump sampler2DArray uLandN;
in vec4 vC;in vec4 vZ;in vec4 vT;in vec4 vR;in vec4 vD;
${SHARED}
struct Soil{vec3 c;float h;vec4 n;};
// How often each layer repeats against the common tile size.
float rrZoom(int i){return i==8?1.75:i==6?1.6:i==7?1.25:1.;}
// t: along the trail, r: along the nearest rut, w: flat on the world.
Soil rrSoil(int i,vec2 t,vec2 r,vec2 w,vec4 dx,vec4 dy){
  float k=rrZoom(i);vec3 at=vec3(i==2?r:i<5?t:w*k,float(i));vec2 a=i<5?dx.xy:dx.zw*k,b=i<5?dy.xy:dy.zw*k;
  vec4 c=textureGrad(uLandC,at,a,b);return Soil(c.rgb,c.a,textureGrad(uLandN,at,a,b));
}
// Smooth noise about zero with its slope: value, d/dx, d/dy.
vec3 rrHill(vec2 p){
  vec2 a=floor(p),f=p-a,u=f*f*(3.-2.*f),d=6.*f*(1.-f);
  float A=rrHash(a),B=rrHash(a+vec2(1,0))-A,C=rrHash(a+vec2(0,1))-A,D=rrHash(a+1.)-A-B-C;
  return vec3(A-.5+B*u.x+C*u.y+D*u.x*u.y,d*vec2(B+D*u.y,C+D*u.x));
}
vec3 rrHill(vec2 p,vec2 k){vec3 h=rrHill(p*k);h.yz*=k;return h;}
// A stone half sunk in the ground, broken along five sides. p: metres from its middle, h: its random number.
// How far out p lies (1 at the outline), and which way the nearest side faces.
vec3 rrFacet(vec2 p,float h,float r){
  vec3 e=vec3(0.,1.,0.);
  for(float i=0.;i<5.;i++){
    float v=fract(h*(13.7+i*7.3)+i*.37),a=(i+v*.72)*1.2566+h*40.;vec2 d=vec2(cos(a),sin(a));
    float t=dot(p,d)/(r*(.70+.52*fract(v*5.3)));if(t>e.x)e=vec3(t,d);
  }
  return e;
}
${CRAG}`;
const SURFACE=/* glsl */`
  float ax=abs(vC.x),lane=vC.x<0.?-1.:1.,off=vC.x-lane*${LANE.toFixed(2)},ao=abs(off),L=vC.y,steep=1.-G.y;
  vec2 W=vWorld.xz;
  vec3 lump=rrHill(W*.9);
  float n1=lump.x+.5,n2=rrNoise(W*2.7+9.),n3=rrBroad(W*.21+3.),macro=.68*rrNoise(W*.043+17.)+.32*rrNoise(W*.11+5.);
  vec4 air=rrGround(vWorld);   // open sky, moisture (.5: as the climate has it), fallen leaves
  float open=air.r,dim=1.-open,reach=fwidth(L),damp=saturate(vZ.x+(air.g-.502)*.7),fall=max(vZ.y*.85,air.b);

  // The trail's own frame: q metres right of the racing line, L metres along.
  float bank=rrBank(off,vT.w),e_=clamp((ao-1.45)/1.55,0.,1.)*1.2903*bank,grow=sqrt(1.+e_*e_),q=rrAcross(off,bank)-vT.x;
  vec3 gT=vec3(1.,0.,vC.z),gL=vec3(0.,0.,-1.);float skew=sqrt(1.+vC.z*vC.z);
  gT=normalize(gT-G*dot(gT,G))*skew;gL=normalize(gL-G*dot(gL,G))*skew;
  vec3 H=vec3(0.);float rut=0.,lip=0.,ragged=.5,root=0.,nook=1.,dark=1.,lift=0.;vec2 uvR=vec2(q+2.,L)/${TILE.toFixed(1)};vec3 rock=vec3(0.);
  if(ao<4.2){
    vec3 r1=rrHill(vec2(q+lane*17.,L),vec2(1.1,.42)),r2=rrHill(vec2(q,L+lane*9.),vec2(4.6,2.1));
    r2*=smoothstep(.34,.08,reach);
    ragged=.5+r1.x*.75+r2.x*.45;
    vec3 rag=r1*.17+r2*.075;
    // The ruts, each with soil pushed up along its edges. Where two run into one, the deeper wins.
    float best=0.;vec3 cut=vec3(0.),heap=vec3(0.);
    for(int i=0;i<4;i++){
      float D=vD[i],d=q-vR[i]+rag.x,t=abs(d);if(D<.03||t>.45)continue;
      bool lone=i==3;float low=lone?.010:.026+.040*D,wall=lone?.040:.108,high=D*(lone?.014:.047),k=saturate((t-low)/wall),bowl=1.-k*k*(3.-2.*k),hill=(t-low-wall-.040)/.085,rest=lone?0.:max(1.-hill*hill,0.),pile=rest*rest;
      vec2 way=vec2(1.+rag.y,rag.z)*sign(d);
      if(bowl*D>best){best=bowl*D;cut=high*vec3(-bowl,6.*k*(1.-k)/wall*way);uvR=vec2(d-r2.x*.075+(i==1?2.+${PAIR}:2.-${PAIR}),L+float(i)*1.3)/${TILE.toFixed(1)};}
      if(pile*D>lip){lip=pile*D;heap=.38*high*rest*vec3(rest,-4.*hill/.085*way);}
    }
    rut=best;lip*=1.-rut;
    // Far off, where a rut is finer than a pixel, its relief would only flicker.
    H=(cut+heap*(1.-rut))*smoothstep(.26,.09,fwidth(q))+r1*.022+vec3(0.,lump.y,-lump.z)*mix(.016,.034,smoothstep(1.2,2.6,ao));
    // Bumps that braking wheels dig on the way into a corner.
    if(vT.z>.02){
      float ph=L*7.6+3.2*r1.x+q*q*1.3+lane*2.,env=vT.z*.034*exp(-q*q*.8)*smoothstep(-.35,.15,r1.x)*smoothstep(.44,.12,reach);
      H+=env*vec3(sin(ph)+.28*sin(2.*ph+.9),(cos(ph)+.56*cos(2.*ph+.9))*vec2(2.6*q+3.2*r1.y,7.6+3.2*r1.z));
    }
  }
  // Under the trees a few roots reach in from the verge, worn flush with the ground.
  float woods=smoothstep(.50,.22,vZ.z)*smoothstep(.10,.045,reach);
  if(ao>1.&&ao<4.2&&woods>0.){
    float side_=off<0.?-1.:1.,cell=floor(L/8.5+side_*.31),from=3.7-ao;
    for(float i=0.;i<3.;i++){
      vec2 id=vec2(cell*3.+i,lane*7.+side_*2.);float h1=rrHash(id),h2=rrHash(id+31.7),far=1.1+1.5*h2,t=from/far;
      if(h1>.52||t>1.)continue;
      float lean=(h2-.5)*1.9,wave=ao*3.7+h1*50.,at=(cell-side_*.31+.32+.36*rrHash(id.yx+5.))*8.5+from*lean+.13*sin(wave*.6)+.035*sin(wave*2.3);
      float bent=side_*(-lean+.29*cos(wave*.6)+.30*cos(wave*2.3)),d=(L-at)/sqrt(1.+bent*bent),wide=mix(.066,.018,t)*(.8+.5*h2),k=d/wide;
      if(abs(k)>3.)continue;
      float hump=exp(-k*k)*woods*smoothstep(1.,.75,t);
      H+=hump*wide*.70*vec3(1.,-2.*k/wide*vec2(-bent,1.)/sqrt(1.+bent*bent));
      root=max(root,smoothstep(.42,.62,hump));nook=min(nook,1.-.26*woods*smoothstep(1.,.5,t)*exp(-(abs(k)-1.4)*(abs(k)-1.4)*2.2));
    }
  }
  // 1 on the dirt, 0 on the verge, with a ragged edge.
  float trail=smoothstep(3.30,2.80,ao+(ragged-.5)*1.05+(n2-.5)*.35)*step(ax,8.),bluff=smoothstep(7.3,8.7,ax+(n1-.5)*1.8);
  // No turf can grow where wheels may come, so nothing green shows there either.
  trail=max(trail,smoothstep(.86,.92,ax+.10*(n2-.5))*(1.-smoothstep(6.38,6.44,ax-.16*n2)));
  // Steep faces of a berm show plain dirt: turf and leaves would only be paint there.
  trail=max(trail,smoothstep(.05,.11,steep)*step(.62,ax)*step(ax,2.));
  H*=smoothstep(0.,.6,trail);

  // Damp in the shade and in the hollows, dry on what stands up in the sun.
  float patch_=trail>0.?rrNoise(vec2(q*1.05+lane*23.,L*.21)):0.,stony=trail>0.?rrNoise(vec2(q*.8+lane*31.,L*.33)):0.;
  float soak=smoothstep(.16,.90,damp*.72+dim*.26+(patch_-.5)*.60+.42*smoothstep(.50,.80,patch_+(ragged-.5)*.20)-(stony-.5)*.80+(ragged-.5)*.40+rut*.26-lip*.12);
  // Rain stands longest where ruts run through a low, damp spot.
  float pond=trail*smoothstep(.05,.02,steep)*smoothstep(.70,.88,patch_+.17*rut-.12*lip+.24*(damp-.35)-.16*open*smoothstep(.40,.20,vZ.x)+(ragged-.5)*.16);

  // Stones as big as a fist and more, sunk in where no wheel runs: along the sides, most of them outside the bends.
  if(trail>.5&&reach<.12){
    const float CELL=1.15;
    vec2 at=vec2(q+vT.x+lane*11.,L),id=floor(at/CELL);float h=rrHash(id+vec2(5.,lane*3.));
    vec2 mid=(id+.5+(vec2(fract(h*31.7),fract(h*57.13))-.5)*.70)*CELL,p=at-mid;
    float qc=mid.x-lane*11.-vT.x,much=.06+.32*smoothstep(.7,2.,abs(qc))+.42*vT.y*smoothstep(.5,1.5,-sign(vT.w)*qc);
    float r=mix(.036,.128,pow(fract(h*17.31),2.))*smoothstep(0.,.05,much-fract(h*91.7))*smoothstep(.45,.70,abs(qc));
    // None lies in a rut.
    vec4 gap=abs(vec4(qc)-vR)+step(vD,vec4(.06));r*=smoothstep(.17,.32,min(min(gap.x,gap.y),min(gap.z,gap.w)))*smoothstep(.12,.08,reach);
    if(r>.012&&dot(p,p)<r*r*9.){
      // Its shadow is the same outline drawn out away from the sun.
      vec2 sun_=vec2(dot(uSun.xyz,gT),dot(uSun.xyz,gL)),dir=normalize(sun_);float aa=clamp(reach*.9/r,.05,.8);
      vec3 f=rrFacet(p,h,r),g=rrFacet(p+dir*clamp(-dot(p,dir),0.,r*.50*length(sun_)/max(dot(G,uSun.xyz),.2)),h,r);
      lift=smoothstep(1.+aa,1.-aa,f.x);dark=1.-.85*smoothstep(1.+aa,1.-aa*.5,g.x)*(1.-lift);nook*=1.-.55*exp(-max(f.x-1.,0.)*3.2)*(1.-lift);
      float edge=smoothstep(.50,.92,f.x);
      H=mix(H,vec3(0.,-f.yz*edge*1.15+(vec2(fract(h*7.7),fract(h*11.3))-.5)*.45*(1.-edge)),lift);
      rock=mix(vec3(.046,.037,.030),vec3(.108,.089,.071),fract(h*73.1))*(.75+.5*n2)*(1.+.2*edge);
      // One side goes under, and a break runs across the top.
      float over=dot(p,vec2(cos(h*90.),sin(h*90.)))/r;lift*=smoothstep(.62,.30,over+(n2-.5)*.7+(ragged-.5)*.5);H.yz+=lift*(1.-edge)*.34*sign(dot(p,f.zy*vec2(1.,-1.))-r*.12)*vec2(cos(h*50.),sin(h*50.));
    }
  }

  float w[11];
  float side=smoothstep(1.25,2.7,ao+(ragged-.5)*1.7),swept=exp(-q*q*.9);
  // What wheels tear loose in a bend ends up on its outside.
  float thrown=vT.y*smoothstep(.70,1.60,-sign(vT.w)*q+(ragged-.5)*1.1);
  w[0]=trail*(.74+.20*swept-.16*lip);
  // Off the trail the ground changes every few metres: litter under the crowns, moss where it stays damp, turf in the light, bare soil only where it slides.
  float spot=trail<1.?rrNoise(W*.37+60.):.5,bare=(1.-trail)*(1.-bluff)*smoothstep(.19,.42,steep+(n2-.5)*.20-(spot-.5)*.22)*1.35;
  w[1]=bare+trail*(.14+.52*lip+(.62+.50*stony)*side+.62*smoothstep(.56,.80,stony+(ragged-.5)*.24)*(1.-side)*(1.-.55*swept)*(1.-rut));
  w[2]=trail*smoothstep(.10,.34,rut)*1.30;
  w[3]=pond*1.45;
  w[4]=trail*(.16+.70*smoothstep(.34,.72,stony+.18*side+.34*thrown-.14*swept)+.30*thrown)*(1.-.8*rut);
  // Of the leaves only the topmost show on the dirt: a few in the middle, more along the sides and under a maple.
  float leaf_=fall>.04?.30+.36*fall*(.35+.65*smoothstep(.3,2.7,ao+(n1-.5)*2.4)):0.;
  float wild=1.-trail,g0=vZ.z,rubble=wild*smoothstep(.45,.85,vZ.w+(n1-.5)*.4),scar=wild*smoothstep(560.,600.,-W.y)*smoothstep(790.,760.,-W.y)*step(0.,vC.x);
  w[5]=wild*(.62+.55*(n3-.5)-.35*(spot-.5)+.35*dim)+trail*smoothstep(.50,.80,damp)*smoothstep(1.7,3.1,ao+(ragged-.5)*2.1+(n2-.5)*.9)*1.22;
  w[6]=wild*smoothstep(.12,.72,g0+(n3-.5)*.90+(spot-.5)*.45+(n2-.5)*.50+(n1-.5)*.30+.46*(1.-dim)*(1.-.6*vZ.y)-.25*dim-.35*damp)*1.35;
  w[7]=wild*smoothstep(.30,.80,vZ.y*1.15+(n3-.5)*.6)*1.3+trail*leaf_;
  w[8]=wild*smoothstep(.40,.84,damp+(n1-.5)*.55+(n3-.5)*.3+.62*smoothstep(.44,.68,spot+.22*(dim-.4))*(1.-.5*vZ.y))*1.35;
  w[9]=wild*bluff*(smoothstep(.20,.42,steep+(n2-.5)*.12)*1.9+.9*smoothstep(.66,.8,n3+vZ.w*.12)*smoothstep(15.,24.,ax));
  // Below the copper bluff lies broken stone with earth and leaves between, on the shores rounded shingle.
  w[10]=rubble*(1.8-scar*(.75+.75*smoothstep(.42,.62,n2*.6+n1*.4)));
  float loose_=scar*rubble;w[4]+=loose_*(1.15+.35*(n1-.5));w[1]+=loose_*(.75+.9*(spot-.5));w[6]*=1.-.75*loose_;w[7]*=1.-.62*loose_;w[8]*=1.-.8*loose_;
  // The strongest layers win; their relief decides the seam.
  H+=wild*vec3(0.,.15*lump.y,-.15*lump.z);
  int a=0,b=0,c=0;float wa=-1.,wb=-1.,wc=-1.;
  for(int i=0;i<11;i++){float v=w[i];if(v>wa){c=b;wc=wb;b=a;wb=wa;a=i;wa=v;}else if(v>wb){c=b;wc=wb;b=i;wb=v;}else if(v>wc){c=i;wc=v;}}
  #ifdef RR_DEEP
  if(trail>.5&&leaf_>.38&&a!=7&&b!=7){c=7;wc=leaf_;}
  #endif
  // Two sets of coordinates: along the racing line, and flat on the world (or on
  // the face of a steep bank). A slow drift keeps the tiles from lining up.
  vec2 drift=max(a,max(b,c))>4?vec2(rrNoise(W*.11),rrNoise(W*.11+40.))*.9:vec2(0.);
  vec2 uvT=vec2(q+2.,L+lane*.9)/${TILE.toFixed(1)};
  vec3 gu=vec3(1.,0.,0.),gv=vec3(0.,0.,-1.);vec2 uvW=vec2(W.x,-W.y)/${TILE.toFixed(1)}+drift;
  if(steep>.20+.16*rrNoiseAt(gl_FragCoord.xy)){
    if(abs(G.x)>abs(G.z)){uvW=vec2(W.y,vWorld.y)/${TILE.toFixed(1)}+drift*.3;gu=vec3(0.,0.,1.);}else uvW=vec2(W.x,vWorld.y)/${TILE.toFixed(1)}+drift*.3;
    gv=vec3(0.,1.,0.);
  }
  vec4 base4=vec4(vec2(vC.x,L)/${TILE.toFixed(1)},vec2(W.x,-W.y)/${TILE.toFixed(1)}+drift),dx=dFdx(base4)*.7,dy=dFdy(base4)*.7;
  dx.x*=grow;dy.x*=grow;
  if(gv.y>.5){vec3 px=dFdx(vWorld),py=dFdy(vWorld);dx.zw=(gu.z>.5?px.zy:px.xy)*${(.7/TILE).toFixed(4)};dy.zw=(gu.z>.5?py.zy:py.xy)*${(.7/TILE).toFixed(4)};}
  float dist=length(uEye.xyz-vWorld);
  #ifdef RR_DEEP
  // Relief you can see into: walk the view ray through the top layer's height.
  if(dist<16.&&steep<.5){
    bool t=a<5;
    vec3 u3=t?gT:gu,v3=t?gL:gv;vec2 ray=vec2(dot(V,u3),dot(V,v3))/max(dot(V,G),.22)*(.055/${TILE.toFixed(1)})*smoothstep(16.,8.,dist);
    float zoom=rrZoom(a);vec2 u=a==2?uvR:t?uvT:uvW*zoom,da=t?dx.xy:dx.zw*zoom,db=t?dy.xy:dy.zw*zoom;float layer=float(a),h=1.,was=1.,hs=0.,hw=0.;const float N=5.;
    float jig=rrNoiseAt(gl_FragCoord.xy+5.);
    for(float i=0.;i<N;i++){
      h=1.-(i+jig)/N;hs=textureGrad(uLandC,vec3(u-ray*(1.-h),layer),da,db).a;
      if(hs>=h)break;was=h;hw=hs;
    }
    float k=hs>=h?mix(h,was,saturate((hs-h)/max((hs-h)+(was-hw),1e-3))):0.;
    vec2 slide=-ray*(1.-k);uvT+=slide;uvR+=slide;uvW+=slide/zoom;
  }
  #endif
  // Autumn turf is olive and dull, bleached to straw on dry, open ground and brown where it dies back; moss is deep green where it is damp.
  vec3 turf=vec3(1.),litter=mix(vec3(.86,.93,1.06),vec3(1.06,1.10,1.22),smoothstep(.35,.70,n1*.6+n2*.4)),mossy=mix(vec3(.60,.50,1.35),vec3(.38,.44,1.05),damp);
  if(a==6||b==6||c==6){
    turf=mix(vec3(.42,.46,.86),vec3(.64,.585,1.02),smoothstep(.30,.62,n3+.3*(open-.6)));
    turf=mix(turf,vec3(1.02,.76,1.18),smoothstep(.46,.78,spot+.34*(n1-.5)+.26*(1.-damp)-.10));
    turf=mix(turf,vec3(.70,.46,.86),.75*smoothstep(.56,.80,1.-n3+.5*(n1-.5)));
  }
  // The broken stone has the colour of the bluff.
  vec3 scree=mix(vec3(1.),vec3(.86,.50,.36),scar);
  #define SOIL(S,i) Soil S=rrSoil(i,uvT,uvR,uvW,dx,dy);if(i==6)S.c*=turf;if(i==8)S.c*=mossy;if(i==10||i==4)S.c*=scree;if(i==5)S.c*=litter;
  SOIL(A,a)SOIL(B,b)
  if(a==9)rrCrag(A,uvW,dx.zw,dy.zw,n3);else if(b==9)rrCrag(B,uvW,dx.zw,dy.zw,n3);
  float ka=wa+A.h*.85,kb=wb+B.h*.85,top=max(ka,kb),soft=mix(.13,.22,trail);
  #ifdef RR_DEEP
  SOIL(C,c)if(c==9)rrCrag(C,uvW,dx.zw,dy.zw,n3);float kc=wc+C.h*.85;top=max(top,kc);kc=max(kc-top+soft,0.)*step(.02,wc);
  #endif
  ka=max(ka-top+soft,0.);kb=max(kb-top+soft,0.)*step(.02,wb);
  float all=ka+kb;vec3 col=A.c*ka+B.c*kb;vec4 nn=A.n*ka+B.n*kb;float along_=(a<5?ka:0.)+(b<5?kb:0.),pool=(a==3?ka:0.)+(b==3?kb:0.),stone_=(a>8?ka:0.)+(b>8?kb:0.);
  #ifdef RR_DEEP
  all+=kc;col+=C.c*kc;nn+=C.n*kc;along_+=c<5?kc:0.;pool+=c==3?kc:0.;stone_+=c>8?kc:0.;
  #endif
  col/=all;nn/=all;along_/=all;pool/=all;stone_/=all;
  vec2 tilt=nn.xy*2.-1.;
  // Some stretches are trodden smooth, others stay rough and dusty.
  float rough_=smoothstep(.22,.74,stony+.30*side+(ragged-.5)*.30),relief=mix(1.,mix(.50,1.16,rough_),along_*(1.-rut));nn.w=mix(1.-(1.-nn.w)*.55,nn.w,relief);
  vec3 du=mix(gu,gT,along_),dv=mix(gv,gL,along_);
  float water=pool*smoothstep(.34,.12,nn.z);
  vec3 up=normalize(mix(normalize(G-du*H.y-dv*H.z),vec3(0.,1.,0.),water*.85));
  s.normal=normalize(up*sqrt(max(1.-dot(tilt,tilt),.05))+(du*tilt.x+dv*tilt.y)*1.15*relief*(1.-water)*(1.-.60*pond*along_));
  // Slow changes in tone over metres, so no two stretches look the same.
  col*=mix(.78,1.20,macro)*mix(vec3(1.04,1.,.95),vec3(.95,1.,1.05),n3);
  // Damp autumn earth is dark and takes a shine where wheels have pressed it;
  // what dries in the sun turns pale and dusty.
  float worn=rut*trail,dusty=(1.-soak)*(1.-.45*worn);
  vec3 earth=col*mix(vec3(.49,.490,.525)*(1.+.18*lip-.10*rut+.10*swept),vec3(.345,.342,.365),soak);
  earth=mix(earth,vec3(dot(earth,vec3(.3,.5,.2)))*vec3(1.26,1.,.74),.16*dusty);
  earth*=1.+.46*clamp(stony-patch_,-.45,.45);
  // Under the trees dark earth would drown in the shade: there it is drawn paler, and the stones' sun shadows count for less.
  earth*=(1.+1.1*saturate(.42-1.5*dot(G,uSun.xyz)))*(1.+.45*dim)*(1.+.72*smoothstep(.35,.85,vZ.x));
  col=mix(col,mix(earth,vec3(.084,.059,.041)*(.5+.8*nn.w+.4*n2),root),along_);
  float rough=mix(nn.z+.07*dusty,nn.z*.90,soak)*(1.-worn*worn*mix(.08,.20,soak));
  // A film of water on trodden mud: darker, and pale with sky where one looks along it.
  float film=pond*along_*(1.-water);rough=mix(max(rough,.60),.56,film);col*=1.-.34*film;
  // Stones keep a little soil on top.
  vec3 stoneC=mix(rock*(.55+.75*nn.w),col,.42*smoothstep(.40,.75,n2));col=mix(col,stoneC,lift);rough=mix(rough,.74,lift);
  // The lip of a dirt jump, sprayed gold and black: riders see from afar where it lets go of them.
  if(vUv.x>.4){
    float spray=smoothstep(.52,.64,vUv.x+(ragged-.5)*.30)*mix(.45,.95,smoothstep(.30,.62,n2+.35*nn.w))*(1.-.35*rut);
    col=mix(col,mix(vec3(.78,.50,.035),vec3(.028,.030,.036),smoothstep(-.06,.06,abs(fract(off*.86)-.5)-.25)),spray);rough=mix(rough,.72,spray*along_);
  }
  s.shade=dark;
  s.albedo=col;s.rough=mix(nn.z,rough,along_);s.ao=mix(nn.w,sqrt(nn.w),dim*along_)*mix(1.,.72+.28*n1,wild*.6)*(1.-.16*worn)*nook;
  // Light that sunny banks throw into the shade: above 1 this only lifts the skylight, the sun and the stones' own shadows stay as they are.
  s.ao*=1.+.45*s.ao*along_;
  s.wet=0.;s.rough=mix(s.rough,.06,water);// Below .02 the engine also dims the glare at grazing angles: loose earth and turf have next to none, damp wheel lines and stone do.
  s.f0=mix(mix(mix(.011,.035,stone_),mix(mix(.006+.004*soak,.012,soak*worn),mix(.0085,.0035,film),max(film,lift)),along_),.02,water);
`;

export function landMaterial(kit,arrays) {
  const turns=Float32Array.from({length:TURNS},(_,i)=>bend(FROM+i*STEP));
  return kit.surface({name:'land',reflect:true,defines:kit.pipe.preset.mirror?{RR_DEEP:''}:{},
    uniforms:{uLandC:{value:arrays.color},uLandN:{value:arrays.normal},uTurns:{value:turns}},
    vertexHead:VERTEX,vary:'#ifndef RR_DEPTH\nvC=aCourse;vZ=aZone;vT=rrLine(-position.z,aCourse);\n#endif',fragmentHead:HEAD,surface:SURFACE});
}
