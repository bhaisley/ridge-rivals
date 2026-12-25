// Hair for both riders, in head space (origin at eye height, Y up, the face
// looks along -Z). The parent brings the head's own scale.
//   const hair=await loadHair(kit), h=hair.build('yuki',face.root);
//   h.update({time,dt,wind:[x,y,z],speed}) every frame. wind: world axes, m/s. speed: how fast the rider moves forward, m/s.
import * as T from 'three';

const THREAD=/* glsl */`in vec4 aBow;out vec4 vBow;out float vGone;float rrDeep=0.; // vGone: 1 where a lock would run through the middle of the body
// A single hair is a ribbon that turns towards the camera. It never gets thinner than a pixel; how much of that pixel it fills comes back.
float rrThread(inout vec3 p,vec3 f,int k){
  mat3 M=mat3(modelMatrix);float s=dot(M[0],M[0]);
  vec3 v=((k==0?uEye.xyz:uEyeP.xyz)-modelMatrix[3].xyz)*M/s-p;
  float w=abs(aBow.y),least=length(v)*uMisc[1].y/uPort.y*1.15,wide=max(w,least);
  p+=normalize(cross(f,v)+1e-6)*(aBow.y<0.?-wide:wide);return w/wide;
}`;

// Long hair follows a few simulated guide locks. Every vertex knows its two
// nearest guides, the mix between them, and how far down the guide it hangs.
const BEND=(guides,nodes,seg,dim)=>/* glsl */`
uniform vec4 uNode[${guides*nodes*2}]; // how far each guide node has moved: now, then last frame
uniform vec4 uGust[2];   // flutter in metres, phase
uniform highp sampler3D uBody; // distance to neck, clothes and pack, (mm+100)/255, stored z,y,x
uniform mat4 uToBody[2];       // head space to uBody: now, then last frame
in vec4 aGuide;          // guide, guide, mix, nodes below the helmet
float rrBody(vec3 q){return texture(uBody,q).r*.255-.1;}
vec3 rrNode(int g,int i){return i==0?vec3(0.):i<0?-uNode[g].xyz:uNode[g+min(i,${nodes})-1].xyz;}
void rrGuide(int g,float u,out vec3 d,out vec3 e){ // cubic B-spline and its slope
  int k=int(u);float f=u-float(k),q=1.-f,f2=f*f;
  vec3 a=rrNode(g,k-1),b=rrNode(g,k),c=rrNode(g,k+1),h=rrNode(g,k+2);
  d=(q*q*q*a+(3.*f2*f-6.*f2+4.)*b+(3.*(f+f2-f2*f)+1.)*c+f2*f*h)/6.;
  e=(-q*q*a+(3.*f2-4.*f)*b+(1.+2.*f-3.*f2)*c+f2*h)*.5;
}
void rrHair(inout vec3 p,inout vec3 n,inout vec3 f,int k){
  float u=aGuide.w;if(u<=0.)return;
  vec3 d0,e0,d1,e1;int o=k*${guides*nodes};
  rrGuide(int(aGuide.x+.5)*${nodes}+o,u,d0,e0);rrGuide(int(aGuide.y+.5)*${nodes}+o,u,d1,e1);
  // Where the two part ways, over a shoulder say, a lock goes with the nearer one.
  float mine=mix(.5,.06,saturate(distance(d0,d1)*14.-.2));mine=smoothstep(.5-mine,.5+mine,aGuide.z);
  p+=mix(d0,d1,mine);
  f=normalize(f+mix(e0,e1,mine)/${seg.toFixed(5)});n=normalize(n-f*dot(n,f));
  // Single locks tremble in the wind, more towards the ends.
  float q=color.b*40.,w=u*2.1-uGust[k].y,a=uGust[k].x*u*u*.04;
  p+=(cross(n,f)*sin(w+q)+n*.5*sin(w*1.37+q*1.7))*a;
  // Lie on shoulders, back and pack instead of passing through them; the layers keep their order.
  vec3 t=(uToBody[k]*vec4(p,1.)).xyz;
  if(all(greaterThan(t,vec3(0.)))&&all(lessThan(t,vec3(1.)))){
    float keep=color.a*.025,m=keep-rrBody(t);rrDeep=m;
    if(m>-.012){
      const vec3 z=1./vec3(${dim.join('.,')}.);
      vec3 o=normalize(transpose(mat3(uToBody[k]))*(vec3(rrBody(t+vec3(z.x,0.,0.))-rrBody(t-vec3(z.x,0.,0.)),rrBody(t+vec3(0.,z.y,0.))-rrBody(t-vec3(0.,z.y,0.)),rrBody(t+vec3(0.,0.,z.z))-rrBody(t-vec3(0.,0.,z.z)))/z)+1e-6);
      p+=o*.5*(m+sqrt(m*m+1.6e-5));
      float on=smoothstep(-.012,.004,m);f=normalize(f-o*min(dot(f,o),0.)*on*.85);n=mix(n,o,on*.5);n=normalize(n-f*dot(n,f));
    }
  }
}
`;

// A card bends only at its rows. In between, the pixels bend the strands along the true curve:
// vBow is the row, how far the curve leaves the straight line there in texture widths, and the edges of the sheet.
const BOW=`in vec4 vBow;in float vGone;uniform sampler2D uCover;vec2 rrBow(){float t=fract(vBow.x);return vec2(clamp(vUv.x+vBow.y*4.*t*(1.-t),vBow.z,vBow.w),vUv.y);}
#define vUv rrBow()
`;
// Finer than a pixel: let a share of the pixels through, a different share every frame.
const VEIL='if(cover<.04+.92*rrNoiseAt(gl_FragCoord.xy+floor(vCol.b*61.)*vec2(5.,11.)))discard;';
const FIBRE=/* glsl */`
  s.ao=mix(.60,1.,open_)*mix(.72,1.,strand.b);
  vec3 tng=normalize(vFlow);{
    vec3 across=rrFrame(G,vWorld,vUv)[0];across=normalize(across-tng*dot(across,tng));
    tng=normalize(tng+across*(strand.r*2.-1.)*.34);
    // Hair fills a volume: light it by the shape of the lock, not by the flat card.
    s.normal=normalize(G-tng*dot(G,tng)+across*(strand.g-.5)*.5);
  }
`;
const LOOK=/* glsl */`
  vec3 strand=texture(uStrand,vUv,uAir.w).rgb;       // lean, a number per hair, depth in the lock
  float along=vUv.y>.25?(1.-vUv.y)/.75:.35,cover=saturate((tex.a*(1.+lod*.24)-.14)*1.45);
  cover=mix(cover,saturate((cover-.42)/max(fwidth(cover),.05)+.5),.6);
  ${VEIL}
  float open_=vCol.r,deep=mix(.55,1.,strand.b);
  s.albedo*=3.65*mix(uRoot,uTip,smoothstep(.12,1.,along))*(vCol.g*1.4)*mix(vec3(.86,.88,.90),vec3(1.16,1.10,1.04),strand.g);
  ${FIBRE}`;
// Long hair: coverage in a sheet of its own, strands at true scale. Where the edges of the sheet meet it is a single hair.
const LONG=/* glsl */`
  G=normalize(vNorm);                                  // the way out of the mass, whichever side of the card shows
  if(vGone>.5)discard;
  bool single=vBow.w<=vBow.z;
  vec2 uvb=vUv,size=vec2(textureSize(uCover,0)),su=dFdx(uvb)*size,sv=dFdy(uvb)*size;float lod=max(0.,.5*log2(max(dot(su,su),dot(sv,sv))));
  float cover=smoothstep(.10,.68,texture(uCover,uvb,uAir.w).r*(1.+lod*.10));if(single)cover=vBow.y*1.06;
  ${VEIL}
  vec3 strand=texture(uStrand,uvb,uAir.w).rgb;       // lean, a number per hair, depth and tone in the lock
  if(single)strand=vec3(.5,fract(vCol.b*7.31+.13),.86);
  // Few hairs side by side: light comes through and around them.
  float thin=single?1.:1.-saturate(texture(uCover,uvb,uAir.w+3.5).r*1.7),along=1.-uvb.y,open_=mix(vCol.r,1.,thin*.5),deep=mix(.45,1.,strand.b);
  float lx=uvb.x*150.+vCol.b*37.+sin(uvb.y*8.+vCol.b*21.)*1.1,l0=floor(lx),lane=mix(fract(sin(l0*12.9898)*43758.547),fract(sin((l0+1.)*12.9898)*43758.547),smoothstep(.15,.85,lx-l0));if(single)lane=fract(vCol.b*3.7);
  s.albedo=mix(.62,1.30,lane)*mix(uRoot,uTip,smoothstep(.05,.85,along))*(vCol.g*1.4)*mix(.55,1.35,strand.b)*mix(.62,1.,smoothstep(.02,.26,along))*(1.+1.1*thin*smoothstep(.15,.5,along));
  s.ao=mix(.55,1.,open_)*mix(.72,1.,strand.b);
  vec3 tng=normalize(vFlow);{
    vec3 across=single?cross(tng,V):rrFrame(G,vWorld,vUv)[0];across=normalize(across-tng*dot(across,tng)+1e-6);
    tng=normalize(tng+across*(strand.r*2.-1.)*.34);
    // Hair fills a volume: light it by the shape of the lock, not by the flat card.
    s.normal=normalize(G-tng*dot(G,tng)+(single?vec3(0.):across*(strand.g-.5)*.5)+1e-6);
  }
`;
// Light in a hair fibre takes three ways: off the surface (white, moved towards the
// tip), straight through (the glow against the sun), and off the back wall (tinted,
// moved towards the root). The rest wanders from hair to hair.
const LIGHT=/* glsl */`{
  float tl=clamp(dot(tng,L),-1.,1.),tv=clamp(dot(tng,V),-1.,1.),vl=dot(V,L);
  vec3 lp=L-tl*tng,vp=V-tv*tng;
  float cp=dot(lp,vp)*inversesqrt(dot(lp,lp)*dot(vp,vp)+1e-4),ch=sqrt(saturate(.5+.5*cp)),cd=cos(.5*abs(asin(tv)-asin(tl)));
  float sum=tl+tv,wob=(strand.g-.5)*uSheenK.w,b=uSheenK.x;
  #define LOBE(w,x) (exp(-.5*(x)*(x)/((w)*(w)))/(2.5066*(w)))
  // Thin layers do not stop the sun: look again a little nearer to it.
  float thin=rrShadow(vWorld+L*.014,G*(dot(G,L)<0.?-1.:1.),gl_FragCoord.yx),lit=mix(seen,max(seen,thin),.6);
  float f=.0465+.9535*pow(1.-sqrt(saturate(.5+.5*vl)),5.);
  vec3 tint=max(base,vec3(.0008));
  float R=LOBE(b*1.41*max(ch,.2),sum+.075+wob)*.25*ch*f*uSheenK.y;
  float h=ch*(1.+.65*(.6-.8*cp)),TT=LOBE(b*.75,sum-.035-wob)*exp(-3.65*cp-3.98)*(1.-f)*(1.-f);
  float g=.0465+.9535*pow(1.-cd*.5,5.),TRT=LOBE(b*1.9,sum-.13-wob*1.6)*exp(17.*cp-16.78)*(1.-g)*(1.-g)*g;
  vec3 through=pow(tint,vec3(.5*sqrt(max(1.-h*h*.42,.04))/max(cd,.3))),back=pow(tint,vec3(.8/max(cd,.3)));
  float gate=mix(.25,1.,s.ao)*saturate(nl*1.6+.65);
  direct=uSunC.rgb*s.shade*(vec3(1.,.91,.82)*R*gate*deep*seen+back*TRT*uSheenK.z*gate*deep*seen+through*TT*.55*lit*mix(.35,1.,open_));
  // Light that has met many hairs: soft, saturated, wraps around the head.
  float wrap=saturate((dot(N,L)+.6)/2.56),kay=sqrt(max(1.-tl*tl,0.));
  float grey=max(rrLuma(tint),.001);
  direct+=uSunC.rgb*s.shade*sqrt(tint)*sqrt(grey)*pow(tint/grey,vec3(1.-.7*lit))*(mix(wrap,kay*saturate(nl+.75)*.57,.4)/RRPI)*lit*mix(.35,1.,s.ao)*1.25;
  // Sky: from around the lock, with a broad sheen along it.
  vec3 fake=normalize(V-tng*tv),r=reflect(-V,normalize(mix(fake,N,.6)));
  indirect=rrIrradiance(normalize(N+fake*.35))*mix(.16,1.,open)*sqrt(tint)*sqrt(grey)*pow(tint/grey,vec3(1.1))/RRPI*s.ao*2.9+leafy*tint*s.ao;
  indirect+=rrRadiance(r,.52)*dim*(.040+tint*.40)*deep;
}`;

// Long hair: a dark body, light on single strands along the crests of its waves, and gold where the light comes through the edges.
const GOLD=/* glsl */`{
  #define BAND(w,x) exp(-.5*(x)*(x)/((w)*(w)))
  float tl=clamp(dot(tng,L),-1.,1.),tv=clamp(dot(tng,V),-1.,1.),vl=dot(V,L);
  vec3 lp=L-tl*tng,vp=V-tv*tng;
  float cp=dot(lp,vp)*inversesqrt(dot(lp,lp)*dot(vp,vp)+1e-4),sum=tl+tv,wob=((strand.g-.5)+(lane-.5)*.9)*uSheenK.w,b=uSheenK.x;
  // Thin layers do not stop the sun: look again a little nearer to it. The outermost hairs let most of it through.
  float past=rrShadow(vWorld+L*.016,G*(dot(G,L)<0.?-1.:1.),gl_FragCoord.yx),lit=mix(seen,max(seen,past),mix(.6,1.,thin));
  // A few strands catch most of the light.
  float pick=abs(fract(strand.g*3.7)*2.-1.),spark=mix(.10,1.55,strand.b*strand.b)*mix(.34,2.5,pick*pick*pick)*mix(.40,1.6,lane*lane),gate=saturate(nl*1.35+.50)*mix(.30,1.,s.ao);
  float white=BAND(b*.8,sum+.06+wob)*saturate(.35+.65*cp),gold=BAND(b*1.35,sum-.10-wob*1.4)*saturate(.25+.75*cp);
  float through=BAND(b*2.2,sum-.03-wob)*pow(saturate(.5-.5*vl),2.);
  // Portraits hang a silk in the sun. Without it the full sun would bleach her hair.
  vec3 sun_=uSunC.rgb*s.shade*mix(vec3(.38,.40,.43),vec3(1.),smoothstep(.6,1.,rrStudio)),amber=uShine.rgb*vec3(1.12,.98,.76);
  vec3 glint=sun_*(uShine.rgb*vec3(1.,1.35,1.9)*white*uSheenK.y+uShine.rgb*gold*uSheenK.z)*spark*gate*seen;glint*=(single?.5:1.)*1.2/(1.+6.5*glint.r);      // dark hair shines, it does not bleach
  vec3 back=sun_*amber*through*uShine.w*1.5*lit*mix(.35,1.,open_)*mix(.20,1.,thin);direct=glint+back/(1.+2.5*back.r);
  // Light that has met many hairs: soft, saturated, wraps around the lock.
  float wrap=saturate((dot(N,L)+.45)/1.45),kay=sqrt(max(1.-tl*tl,0.));
  direct+=sun_*base*.46*((mix(wrap*wrap,kay*saturate(nl+.6)*.6,.35)+thin*.8)/RRPI)*lit*mix(.25,1.,s.ao);
  vec3 fake=normalize(V-tng*tv),r=reflect(-V,normalize(mix(fake,N,.6)));
  indirect=rrIrradiance(normalize(N+fake*.35))*vec3(1.10,.96,.84)*mix(.34,1.,open)*base/RRPI*s.ao*3.4+leafy*base*s.ao;
  indirect+=rrRadiance(r,.52)*dim*(.006+uShine.rgb*.030)*deep*open_;
  // Portraits: the light from behind that lifts her off the forest glows in the outermost hair, on both sides.
  if(rrStudio>0.){
    vec3 X=vec3(uViewM[0].x,uViewM[1].x,uViewM[2].x),Y=vec3(uViewM[0].y,uViewM[1].y,uViewM[2].y),Z=vec3(uViewM[0].z,uViewM[1].z,uViewM[2].z);
    float side=dot(uSun.xyz,X)>0.?-1.:1.,edge=1.-abs(dot(G,V));edge*=edge;
    vec3 K=normalize(X*side*.72+Y*.42-Z*.68);float kt=dot(tng,K)+tv,kl=saturate((dot(N,K)+.35)/1.35);
    direct+=sun_*rrStudio*s.ao*(kl*kl*(base*.55/RRPI+uShine.rgb*BAND(b*1.8,kt-.05-wob)*spark*.055)+amber*edge*mix(.10,1.,thin)*open_*open_*mix(.35,1.7,pick*pick)*mix(.09,.24,saturate(.5-.8*side*dot(G,X))));
    float card=.5+.5*dot(N,normalize(Z*.8-Y*.52-X*side*.25));indirect+=uSunC.rgb*vec3(1.,.92,.80)*rrStudio*uMisc[3].z*card*card*base*s.ao/RRPI;
  }
  // The mass knows how deep each hair lies in it; what the screen can guess about that is too coarse for it.
  direct+=indirect*.75;indirect*=.45;
}`;

// Root and tip colour (linear), width of the highlight, strength of the white and the tinted one, how much they break up from hair to hair.
const KIDS={
  preston:{root:[.0240,.0168,.0138],tip:[.0330,.0225,.0178],sheen:[.17,1.7,2.0,.12]},
  temples:{root:[.0070,.0052,.0044],tip:[.0110,.0082,.0068],sheen:[.16,.040,.040,.20],shine:[.105,.092,.088,.10],long:true,still:true},
  yuki:{root:[.0058,.0036,.0026],tip:[.0108,.0062,.0042],sheen:[.15,.040,.080,.24],shine:[.42,.235,.138,.80],long:true}
};
// Half width, half depth and centre of the skull every 15 mm from y=-.150 up, for keeping locks off the head.
const HEAD=[[.040,.040,-.066],[.074,.073,-.049],[.095,.094,-.035],[.112,.110,-.024],[.124,.122,-.017],[.132,.129,-.011],[.137,.136,-.005],[.138,.141,0],[.137,.143,.001],[.135,.145,.001],[.135,.146,.002],[.136,.149,.004],[.138,.153,.006],[.139,.155,.007],[.139,.154,.009],[.138,.151,.013],[.134,.149,.015]];

// Guide locks: springs that want their groomed shape, turned towards wherever
// gravity, airflow and bumps pull, and that rest on neck, shirt and pack.
function simulate(motion) {
  const {nodes:N,guides,rest,torso,home,down:plumb}=motion,G=guides.length,M=N+1,n3=G*M*3,R=Float64Array.from(rest),P=Float64Array.from(R),V=new Float64Array(n3),long=new Float64Array(G*M),keepT=new Float64Array(G*M),keepH=new Float64Array(G*M);
  const order=guides.map((_,i)=>i).sort((a,b)=>(guides[a]+360)%360-(guides[b]+360)%360),hold=.12;
  const raw=atob(torso.mm),cell=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)cell[i]=raw.charCodeAt(i);
  const [nx,ny,nz]=torso.dim,[lx,ly,lz]=torso.lo,hh=torso.h,hit=[0,0,0,0],skull=[0,0,0];
  // Distance to the torso and the way out, from the little grid (torso space).
  function field(x,y,z) {
    const a=(x-lx)/hh,b=(y-ly)/hh,c=(z-lz)/hh;if(!(a>0&&b>0&&c>0&&a<nx-1&&b<ny-1&&c<nz-1)){hit[3]=1;return;}
    const i=a|0,j=b|0,k=c|0,f=a-i,g=b-j,h=c-k,o=(i*ny+j)*nz+k,p=ny*nz;
    const v0=cell[o],v1=cell[o+1],v2=cell[o+nz],v3=cell[o+nz+1],v4=cell[o+p],v5=cell[o+p+1],v6=cell[o+p+nz],v7=cell[o+p+nz+1];
    const a0=v0+(v1-v0)*h,a1=v2+(v3-v2)*h,a2=v4+(v5-v4)*h,a3=v6+(v7-v6)*h,b0=a0+(a1-a0)*g,b1=a2+(a3-a2)*g;
    hit[0]=b1-b0;hit[1]=(a1-a0)*(1-f)+(a3-a2)*f;hit[2]=((v1-v0)*(1-g)+(v3-v2)*g)*(1-f)+((v5-v4)*(1-g)+(v7-v6)*g)*f;
    const l=Math.hypot(hit[0],hit[1],hit[2])||1;hit[0]/=l;hit[1]/=l;hit[2]/=l;hit[3]=(b0+(b1-b0)*f-100)/1000;
  }
  function row(y){const t=Math.min(HEAD.length-1.001,Math.max(0,(y+.150)/.015)),i=t|0,f=t-i;for(let k=0;k<3;k++)skull[k]=HEAD[i][k]+(HEAD[i+1][k]-HEAD[i][k])*f;}
  const round=(x,y,z)=>{row(y);return Math.hypot(x/skull[0],(z-skull[2])/skull[1]);};
  // The hair is groomed hanging free. The guides run through the middle of it, so they keep that much off the clothes, and never come nearer to the head than styled.
  const lay=guides.map(a=>{const b=Math.abs(((a+180)%360+360)%360-180),t=Math.max(0,Math.min(1,(b-104)/42));return .85*t*t*(3-2*t);});
  const styled=new Float64Array(3*G);   // which way each guide was pulled when it was groomed
  function learn() {
    for(let g=0;g<G;g++)for(let j=0;j<M;j++){
      const i=g*M+j,x=R[3*i],y=R[3*i+1],z=R[3*i+2];if(j)long[i]=Math.hypot(x-R[3*i-3],y-R[3*i-2],z-R[3*i-1]);
      // It rests on the clothes as groomed; anywhere else it keeps its thickness off them.
      field(home[0]*x+home[4]*y+home[8]*z+home[12],home[1]*x+home[5]*y+home[9]*z+home[13],home[2]*x+home[6]*y+home[10]*z+home[14]);
      keepT[i]=Math.max(.004,Math.min(j<2?.013:.021,hit[3]-.001));keepH[i]=Math.min(1.22,round(x,y,z)-.01);
    }
    const l=Math.hypot(home[1],home[5],home[9]);for(let g=0;g<G;g++){const b=lay[g]*Math.max(0,Math.min(1,(-home[9]/l-plumb[2])*4)),q=[0,1,2].map(k=>plumb[k]+(-home[1+4*k]/l-plumb[k])*b),m=Math.hypot(...q);for(let k=0;k<3;k++)styled[3*g+k]=q[k]/m;}
  }
  // rel: head space to torso space. fx,fy,fz: the pull in head space. flap: size of the flutter in radians.
  function step(h,rel,fx,fy,fz,flap,phase) {
    const f=Math.hypot(fx,fy,fz)||1,firm=Math.min(1,.35+f/16),dl=Math.hypot(rel[1],rel[5],rel[9])||1,down=[-rel[1]/dl,-rel[5]/dl,-rel[9]/dl],back=Math.max(0,Math.min(1,(down[2]-fz/f)*4));
    for(let g=0;g<G;g++){
      // Where it hangs behind the shoulders it stays with the back and does not slide off to the front.
      const b=lay[g]*back,q0=fx/f+(down[0]-fx/f)*b,q1=fy/f+(down[1]-fy/f)*b,q2=fz/f+(down[2]-fz/f)*b,s0=styled[3*g],s1=styled[3*g+1],s2=styled[3*g+2];
      let wx=s1*q2-s2*q1,wy=s2*q0-s0*q2,wz=s0*q1-s1*q0;const wl=Math.hypot(wx,wy,wz),most=Math.min(Math.atan2(wl,s0*q0+s1*q1+s2*q2),1.45);if(wl>1e-6){wx/=wl;wy/=wl;wz/=wl;}else{wx=1;wy=wz=0;}
      const az=guides[g]*Math.PI/180,cx=Math.sin(az),cz=-Math.cos(az);
      for(let j=1;j<M;j++){
        const i=3*(g*M+j),own=(.42+.14*j+(1.02-.42-.14*j)*b)*most+flap*Math.sin(phase-j*.95+g*2.4)*(.3+.14*j),a=Math.max(-1.5,Math.min(1.5,own)),e=Math.cos(a),s=Math.sin(a),k=1-e;
        // Turn the groomed segment about the axis at right angles to both pulls; a little sideways flap on top.
        const turn=flap*.8*Math.cos(phase*.83-j*.8+g*1.7)*(.2+.16*j),dx=R[i]-R[i-3],dy=R[i+1]-R[i-2],dz=R[i+2]-R[i-1],dot=wx*dx+wy*dy+wz*dz;
        let x=dx*e+(wy*dz-wz*dy)*s+wx*dot*k,y=dy*e+(wz*dx-wx*dz)*s+wy*dot*k,z=dz*e+(wx*dy-wy*dx)*s+wz*dot*k;x+=turn*long[i/3]*cz*-1;z+=turn*long[i/3]*cx;
        const stiff=(118-13*j)*firm,damp=2*Math.sqrt(stiff)*.40;
        V[i]+=((P[i-3]+x-P[i])*stiff-V[i]*damp)*h;V[i+1]+=((P[i-2]+y-P[i+1])*stiff-V[i+1]*damp)*h;V[i+2]+=((P[i-1]+z-P[i+2])*stiff-V[i+2]*damp)*h;
        let X=P[i]+V[i]*h,Y=P[i+1]+V[i+1]*h,Z=P[i+2]+V[i+2]*h,free=1;
        for(let n=0;n<2;n++){
          let ax=X-P[i-3],ay=Y-P[i-2],az_=Z-P[i-1],l=long[i/3]/(Math.hypot(ax,ay,az_)||1e-6);X=P[i-3]+ax*l;Y=P[i-2]+ay*l;Z=P[i-1]+az_*l;
          field(rel[0]*X+rel[4]*Y+rel[8]*Z+rel[12],rel[1]*X+rel[5]*Y+rel[9]*Z+rel[13],rel[2]*X+rel[6]*Y+rel[10]*Z+rel[14]);
          const m=keepT[i/3]-hit[3];
          if(m>0){ // out along the slope of the field, back in head space
            const r=rel[0]*rel[0]+rel[1]*rel[1]+rel[2]*rel[2];X+=(rel[0]*hit[0]+rel[1]*hit[1]+rel[2]*hit[2])/r*m;Y+=(rel[4]*hit[0]+rel[5]*hit[1]+rel[6]*hit[2])/r*m;Z+=(rel[8]*hit[0]+rel[9]*hit[1]+rel[10]*hit[2])/r*m;free=.5;
          }
          if(Y>-.150){const d=round(X,Y,Z),w=keepH[i/3];if(d<w&&d>1e-4){X*=w/d;Z=skull[2]+(Z-skull[2])*w/d;}}
        }
        V[i]=(X-P[i])/h*free;V[i+1]=(Y-P[i+1])/h*free;V[i+2]=(Z-P[i+2])/h*free;P[i]=X;P[i+1]=Y;P[i+2]=Z;
      }
    }
    // Neighbouring locks hold on to each other, more so near the head. The face stays between the first and the last.
    for(let k=0;k<G-1;k++)for(let j=1;j<M;j++){
      const a=3*(order[k]*M+j),b=3*(order[k+1]*M+j),w=Math.max(0,hold-.03*j)*.5;
      for(let c=0;c<3;c++){const d=(P[b+c]-R[b+c]-P[a+c]+R[a+c])*w;P[a+c]+=d;P[b+c]-=d;V[a+c]+=d/h*.5;V[b+c]-=d/h*.5;}
    }
  }
  return {P,R,V,learn,step,G,N,
    // The head turned under the hair: carry the locks part of the way back.
    turn(m){for(let i=0;i<n3;i+=3){if(i%(3*M)===0)continue;const x=P[i],y=P[i+1],z=P[i+2];P[i]=m[0]*x+m[4]*y+m[8]*z;P[i+1]=m[1]*x+m[5]*y+m[9]*z;P[i+2]=m[2]*x+m[6]*y+m[10]*z;}},
    // Locks thrown outwards, to fall onto the shoulders from outside.
    fling(){for(let g=0;g<G;g++){const a=guides[g]*Math.PI/180,x=Math.sin(a),z=-Math.cos(a),back=Math.max(0,z);for(let j=1;j<M;j++){const i=3*(g*M+j),l=long[i/3];P[i]=P[i-3]+x*l*.9;P[i+1]=P[i-2]-l*(.42-.35*back);P[i+2]=P[i-1]+z*l*.9;}}V.fill(0);},
    reset(){P.set(R);V.fill(0);},
    write(to){for(let g=0;g<G;g++)for(let j=1;j<M;j++){const i=3*(g*M+j);const o=4*(g*N+j-1);to[o]=P[i]-R[i];to[o+1]=P[i+1]-R[i+1];to[o+2]=P[i+2]-R[i+2];}}};
}

// The long hair travels as centre lines with a width. Weave the cards from them: every row for close-ups,
// or every other row of the cards that matter, a little wider, for the race.
function weave(lines,{cards,fields,sheets},far) {
  const P=lines.attributes.position.array,A=lines.attributes.normal.array,B=lines.attributes.tangent.array,C=lines.attributes.color.array,R=lines.attributes.aRow.array,list=[];let nv=0,ni=0;
  for(let k=0;k<cards.length;k+=fields){
    const c=cards.slice(k,k+fields);if(far&&!c[4])continue;
    const rows=[];for(let r=0;r<c[1];r++)if(!far||r===c[1]-1||r%2===0&&r<c[1]-2||c[1]<4)rows.push(c[0]+r);
    const cols=far?1:c[3];list.push([c,rows,cols]);nv+=rows.length*(cols+1);ni+=(rows.length-1)*cols*6;
  }
  const pos=new Float32Array(3*nv),nor=new Int8Array(4*nv),flow=new Int8Array(4*nv),uv=new Float32Array(2*nv),col=new Uint8Array(4*nv),guide=new Float32Array(4*nv),bow=new Float32Array(4*nv),index=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v=0,q=0;
  const V=(a,i,o)=>o.set(a[i],a[i+1],a[i+2]),p=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),t=new T.Vector3(),n=new T.Vector3(),f=new T.Vector3(),s=new T.Vector3(),d=new T.Vector3(),m=new T.Vector3(),W=2048;
  const byte=x=>Math.round(Math.max(-1,Math.min(1,x))*127);
  for(const [c,rows,cols] of list){
    const [,,strip,,,flip,ga,gb,gw,tone,num,bulge,hull,v0,v1]=c,[x0,sw]=sheets[strip],hu=hull/200,bu=bulge/200,e0=(x0+3)/W,e1=(x0+sw-3)/W,dist=[0];
    for(let r=1;r<rows.length;r++)dist.push(dist[r-1]+V(P,3*rows[r],a).distanceTo(V(P,3*rows[r-1],b)));
    const len=dist.at(-1)||1;
    rows.forEach((o,r)=>{
      const last=rows.length-1,h0=r?dist[r]-dist[r-1]:dist[1],h1=r<last?dist[r+1]-dist[r]:h0;V(P,3*o,p);
      if(r)a.subVectors(p,V(P,3*rows[r-1],a)).divideScalar(h0||1);if(r<last)b.copy(V(P,3*rows[r+1],d)).sub(p).divideScalar(h1||1);if(!r)a.copy(b);if(r===last)b.copy(a);
      t.addVectors(a,b).normalize();d.subVectors(b,a).multiplyScalar(2/(h0+h1));                       // direction and curvature
      V(A,4*o,n).normalize();V(B,4*o,f).normalize();f.addScaledVector(t,-f.dot(t)).normalize();s.crossVectors(f,t);
      const single=e1<=e0,w=R[2*o]*(far&&!single?1.28:1),lim=Math.min(30,sw*.28),sag=Math.max(-lim,Math.min(lim,d.dot(s)*h0*h1/8*(flip?-1:1)*(sw-6)/Math.max(w,1e-4)))/W,along=1-(v0+(v1-v0)*dist[r]/len)/1000;
      for(let j=0;j<=cols;j++,v++){
        const x=2*j/cols-1,k=(x+1)/2;m.copy(p);if(!single)m.addScaledVector(s,x*.5*w);if(cols>1)m.addScaledVector(f,bu*(.5-x*x)*w);
        pos[3*v]=m.x;pos[3*v+1]=m.y;pos[3*v+2]=m.z;
        m.copy(f).addScaledVector(s,x*(cols>1?1.05:.6)).normalize().multiplyScalar(1-hu).addScaledVector(n,hu).normalize();
        nor[4*v]=byte(m.x);nor[4*v+1]=byte(m.y);nor[4*v+2]=byte(m.z);flow[4*v]=byte(t.x);flow[4*v+1]=byte(t.y);flow[4*v+2]=byte(t.z);
        uv[2*v]=e0+(flip?1-k:k)*(e1-e0);uv[2*v+1]=along;col[4*v]=C[4*o];col[4*v+1]=tone;col[4*v+2]=num;col[4*v+3]=C[4*o+1];
        guide[4*v]=ga;guide[4*v+1]=gb;guide[4*v+2]=gw/255;guide[4*v+3]=R[2*o+1];bow[4*v]=r;bow[4*v+1]=single?x*.5*w:sag;bow[4*v+2]=e0;bow[4*v+3]=e1;
        if(r<last&&j<cols){const i=v,k_=v+cols+1;index[q++]=i;index[q++]=k_+1;index[q++]=i+1;index[q++]=i;index[q++]=k_;index[q++]=k_+1;}
      }
    });
    // Both sides are lit alike, but the front is the side the normals point to.
    V(pos,3*index[q-3],a);V(pos,3*index[q-2],b);V(pos,3*index[q-1],d);b.sub(a);d.sub(a);b.cross(d);
    if(b.x*nor[4*index[q-3]]+b.y*nor[4*index[q-3]+1]+b.z*nor[4*index[q-3]+2]<0)for(let i=q-(rows.length-1)*cols*6;i<q;i+=3){const k=index[i+1];index[i+1]=index[i+2];index[i+2]=k;}
  }
  const g=new T.BufferGeometry();g.name='yuki_hair';
  for(const [k,x,size,norm] of [['position',pos,3],['normal',nor,4,true],['aFlow',flow,4,true],['uv',uv,2],['color',col,4,true],['aGuide',guide,4],['aBow',bow,4]])g.setAttribute(k,new T.BufferAttribute(x,size,!!norm));
  g.setIndex(new T.BufferAttribute(index,1));g.computeBoundingSphere();return g;
}

export async function loadHair(kit) {
  const at='textures/headgear/hair',[{meshes,meta},{map,normalMap},cover,strands]=await Promise.all([kit.assets.pack('models/hair.rrm'),kit.assets.maps(at,{cutout:true,orm:false}),kit.assets.texture(at+'_long_a.avif'),kit.assets.texture(at+'_long_n.avif',{kind:'plain'})]),made={},M=meta.motion;
  const woven=[false,true].map(far=>weave(meshes.yuki_hair,meta,far)),temples=weave(meshes.preston_side,{...meta,cards:meta.side});temples.name='preston_side';
  function material(name) {
    if(made[name])return made[name];
    const k=KIDS[name],long=k.still?{vertexHead:THREAD,deform:'if(aBow.w<=aBow.z)rrThread(p,aFlow,was<.5?0:1);',vary:'vBow=aBow;vGone=0.;if(aBow.w<=aBow.z){vec3 a=position;vBow.y=rrThread(a,aFlow,0);}'}:k.long&&{vertexHead:THREAD+BEND(M.guides.length,M.nodes,M.reach/M.nodes,[...M.torso.dim].reverse()),deform:'vec3 f=vec3(0.,1.,0.);rrHair(p,n,f,was<.5?0:1);if(aBow.w<=aBow.z)rrThread(p,f,was<.5?0:1);',vary:'{vec3 a=position,b=normal,f=aFlow;rrHair(a,b,f,0);vGone=smoothstep(.028,.048,rrDeep);vFlow=mat3(modelMatrix)*f;vBow=aBow;if(aBow.w<=aBow.z)vBow.y=rrThread(a,f,0);}'};
    return made[name]=kit.surface({...(!long&&{map,alphaTest:.04}),name:name+' hair',hair:true,masks:true,side:T.DoubleSide,dynamic:true,roughness:.5,...long,
      uniforms:{...(long&&{uCover:{value:cover}}),uStrand:{value:long?strands:normalMap},uRoot:{value:new T.Vector3(...k.root)},uTip:{value:new T.Vector3(...k.tip)},uSheenK:{value:new T.Vector4(...k.sheen)},...(long&&{uShine:{value:new T.Vector4(...k.shine)}})},
      fragmentHead:'uniform sampler2D uStrand;uniform vec3 uRoot;uniform vec3 uTip;uniform vec4 uSheenK;\n'+(long?'uniform vec4 uShine;\n'+BOW:''),surface:long?LONG:LOOK,after:long?GOLD:LIGHT,depth:long?'if(texture(uCover,vUv).r<.34)discard;':'if(texture(uMap,vUv).a<.30)discard;'});
  }
  const I=new T.Matrix4(),W=new T.Matrix4();
  // Distance to the torso, 2 cm grid (19 KB), so that every hair can keep off the clothes by itself.
  const body=new T.Data3DTexture(Uint8Array.from(atob(M.torso.mm),c=>c.charCodeAt(0)),M.torso.dim[2],M.torso.dim[1],M.torso.dim[0]);body.format=T.RedFormat;body.type=T.UnsignedByteType;body.minFilter=body.magFilter=T.LinearFilter;body.unpackAlignment=1;body.needsUpdate=true;
  const cells=new T.Matrix4();{const {lo,h,dim}=M.torso,at=k=>[1/(h*dim[k]),(.5-lo[k]/h)/dim[k]],[a,b]=at(0),[c,d]=at(1),[e,f]=at(2);cells.set(0,0,e,f, 0,c,0,d, a,0,0,b, 0,0,0,1);}
  return {
    build(name,parent) {
      name=String(name).toLowerCase();const k=KIDS[name],root=new T.Group();root.name=name+' hair';parent?.add(root);
      const cast={from:0,to:2},put=(m,g=meshes[name+'_hair'])=>{const mesh=kit.mesh(g,m,{parent:root,cast});mesh.frustumCulled=false;return mesh;};
      if(!k.long){const all=[put(material(name)),put(material('temples'),temples)];return {root,mesh:all[0],update(){},remove(){for(const m of all)kit.remove(m);root.removeFromParent();}};}
      const sim=simulate(M),count=sim.G*sim.N,node=new Float32Array(count*8),gust=[new T.Vector4(),new T.Vector4()],into=[new T.Matrix4(),new T.Matrix4()];
      const own=kit.surface.variant(material(name),{uNode:{value:node},uGust:{value:gust},uBody:{value:body},uToBody:{value:into}}),mesh=put(own,woven[0]),lean=put(own,woven[1]);
      // Every card close to the camera, a third of them in the race: whichever was drawn last looks how large it was.
      let large=0,seen=true;const eye=new T.Vector3(),me=new T.Vector3();
      for(const m of [mesh,lean])m.onBeforeRender=(renderer,_,camera)=>{const t=renderer.getRenderTarget();large=Math.max(large,(t?t.height:kit.canvas.height)*camera.projectionMatrix.elements[5]*.5/Math.max(.1,eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(me.setFromMatrixPosition(root.matrixWorld))));seen=true;};
      lean.visible=false;
      let span=0,torso=null,look=0,calm=0,fresh=true,phase=0,flutter=0,px=0,py=0,pz=0,ux=0,uy=0,uz=0,ax=0,ay=0,az=0;const past=new T.Matrix4(),rel=new T.Matrix4(),home=new T.Matrix4().fromArray(M.home||rel.elements);
      sim.learn();
      const at_home=()=>{let d=0;for(const i of [0,1,2,4,5,6,8,9,10])d+=(rel.elements[i]-home.elements[i])**2;return d<.35;};
      // The torso hangs next to the head: gear.mjs marks the object that carries it with userData.torso.
      function find(){look++;for(let o=root.parent;o;o=o.parent)for(const c of o.children)if(c.userData.torso===name)return c;return null;}
      function update({time=0,dt=1/60,wind,speed=0}={}) {
        // The head stands where the picture before left it: its way took the time of that picture, not of this one.
        const gone=span;span=Math.max(dt,0);dt=Math.min(span,.05);
        if(seen){const near=large>(mesh.visible?380:430);mesh.visible=near;lean.visible=!near;large=0;seen=false;}
        if(!torso&&look<200)torso=find();
        if(fresh){root.updateWorldMatrix(true,false);torso?.updateWorldMatrix(true,false);}
        // Head and torso as they were last drawn: the two always belong together.
        const H=root.matrixWorld,e=H.elements,s=1/(Math.hypot(e[0],e[1],e[2])||1);
        if(torso)rel.multiplyMatrices(I.copy(torso.matrixWorld).invert(),H);else rel.copy(home);
        const p0=past.elements,turned=(e[0]*p0[0]+e[1]*p0[1]+e[2]*p0[2]+e[4]*p0[4]+e[5]*p0[5]+e[6]*p0[6]+e[8]*p0[8]+e[9]*p0[9]+e[10]*p0[10])*s*s;
        // Put somewhere else, or turned faster than any trick, by more than 23 degrees in a frame of 1/60 s: a cut, not a movement.
        const jump=fresh||Math.hypot(e[12]-px,e[13]-py,e[14]-pz)>(Math.abs(speed)+8)*Math.max(gone,1/60)+.1||turned<1+2*Math.cos(Math.min(3,24*Math.max(gone,1/60))),qx=gone>0?(e[12]-px)/gone:0,qy=gone>0?(e[13]-py)/gone:0,qz=gone>0?(e[14]-pz)/gone:0;
        px=e[12];py=e[13];pz=e[14];
        const soft=1-Math.exp(-dt/.035),lim=v=>Math.max(-30,Math.min(30,v));
        if(jump)calm=2;
        if(calm||!dt){ax=ay=az=0;if(dt>0&&!jump)calm--;}else{ax+=(lim((qx-ux)/dt)-ax)*soft;ay+=(lim((qy-uy)/dt)-ay)*soft;az+=(lim((qz-uz)/dt)-az)*soft;}
        if(dt>0){ux=qx;uy=qy;uz=qz;}
        // Air over the head, in head space: the world's wind plus our own speed.
        // Standing still in the gallery, the wind only lets the ends breathe.
        const still=.35+.65*Math.min(1,Math.abs(speed)/3),wx=(wind?wind[0]:0)*still,wy=(wind?wind[1]:0)*still,wz=(wind?wind[2]:0)*still,sway=1+.35*Math.sin(time*.71)+.25*Math.sin(time*1.63+1);
        const airX=(e[0]*wx+e[1]*wy+e[2]*wz)*s*sway,airY=(e[4]*wx+e[5]*wy+e[6]*wz)*s,airZ=(e[8]*wx+e[9]*wy+e[10]*wz)*s*sway+speed,air=Math.hypot(airX,airY,airZ),pull=.13*air+.05;
        const Gx=-ax*.6,Gy=-9.8-ay*.85,Gz=-az*.5;
        let fx=(e[0]*Gx+e[1]*Gy+e[2]*Gz)*s+airX*pull,fy=(e[4]*Gx+e[5]*Gy+e[6]*Gz)*s+airY*pull,fz=(e[8]*Gx+e[9]*Gy+e[10]*Gz)*s+airZ*pull;
        if(fz<-1.2)fz=-1.2-(-1.2-fz)*.1;            // never blown into the face
        const power=Math.min(1,air/14);flutter+=(.004+.022*power-flutter)*Math.min(1,dt*3);phase+=dt*(1.1+15*power);
        if(jump){if(at_home())sim.reset();else sim.fling();for(let i=0;i<200;i++)sim.step(1/60,rel.elements,fx,fy,fz,0,phase);sim.V.fill(0);}
        else if(dt>0){
          W.copy(H).invert().multiply(past);W.elements[12]=W.elements[13]=W.elements[14]=0;for(let i=0;i<11;i++)W.elements[i]=W.elements[i]*.7+(i%5?0:.3);sim.turn(W.elements);
          const n=Math.max(1,Math.ceil(dt*120-.01)),h=dt/n;for(let i=0;i<n;i++)sim.step(h,rel.elements,fx,fy,fz,.03+.20*power,phase-dt*(1-(i+1)/n)*(1.1+15*power));
        }
        past.copy(H);
        node.copyWithin(count*4,0,count*4);gust[1].copy(gust[0]);sim.write(node);gust[0].set(flutter,phase,0,0);
        into[1].copy(into[0]);into[0].multiplyMatrices(cells,rel);
        if(jump){node.copyWithin(count*4,0,count*4);gust[1].copy(gust[0]);into[1].copy(into[0]);}
        fresh=false;
      }
      update();fresh=true;
      return {root,mesh,update,sim,remove(){kit.remove(mesh);kit.remove(lean);root.removeFromParent();}};
    }
  };
}
