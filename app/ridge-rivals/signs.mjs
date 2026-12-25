// Everything printed, branded or fenced: the two arches, five timber gates,
// jump and turn signs, flags, fences, course tape, launch mats and lines.
// Parts come modelled (models/signs.rrm) and are merged here into one long mesh
// per material, its triangles sorted down the trail. A view draws the stretch in
// front of it: every bolt up close, plain shapes further on, and one light
// stand-in for all the shadows.
import * as T from 'three';
import {LANE,FINISH,JUMPS,HITS,SPEED_LINES,base,bank,center,heading} from './race.mjs';
import {ground,ramp,BRIDGE} from './course.mjs';

const sides=[-1,1],NEAR=36,GRAND=60,SEE=262,FIRST=-60,LAST=FINISH+100;
export const GATES=[70,167,373,546,879];
// The lens follows a rider up to 6.2 m off the middle of the course. Whatever stands taller than the fence keeps AWAY from it.
export const AWAY=9.3;
// The gates were modelled with posts 7.3 m out; they stand this much wider.
const WIDER=1.45;
// Flags stand in small groups where the trail does something, always outside of the bend: [metres, side, how many].
export const FLAGS=[[24.5,1,3],[127.5,-1,3],[172.6,1,2],[386.5,-1,2],[454,1,3],[551.5,1,2],[579.5,-1,2],[700,1,2],[884,1,2],[990,-1,3]].flatMap(([s,d,n],k)=>Array.from({length:n},(_,i)=>[s+2.35*i,d,AWAY+.2+.45*((i+k)%2),[0,2,1,0,3,1,2][(k*3+i)%7]]));
// Turn boards: one outside each real bend, two where it is sharpest. [metres, side].
export const TURNS=[[39,1],[45,1],[77,-1],[152,1],[164.5,1],[214.5,-1],[354,1],[488,-1],[541,1],[645,-1],[686,1,.9],[692,1,.9],[742,-1],[861,-1],[894,1],[900,1]];
const BLACK=[.02,.021,.024],ALU=[.80,.81,.82],ZINC=[.56,.58,.60],ICE=[.78,.80,.76];
const mod=(a,b)=>((a%b)+b)%b,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,f)=>a+(b-a)*f;
const hash=(a,b=0)=>{const z=Math.sin(a*12.9898+b*78.233)*43758.5453;return z-Math.floor(z);};

// ---------------------------------------------------------------- merging
// A part's attributes as plain numbers, unpacked once.
const unpacked=new WeakMap();
function plain(g) {
  let r=unpacked.get(g);if(r)return r;
  const n=g.attributes.position.count,read=(a,c,none=0)=>{
    const o=new Float32Array(n*c).fill(none);if(a)for(let i=0;i<n;i++){o[i*c]=a.getX(i);o[i*c+1]=a.getY(i);if(c>2)o[i*c+2]=a.getZ(i);if(c>3)o[i*c+3]=a.getW(i);}return o;
  },{position,normal,uv,color,aTint,aWave}=g.attributes;
  r={n,waves:!!aWave,p:read(position,3),d:read(normal,3),uv:read(uv,2),c:read(color,4),x:read(aTint||aWave,4,aWave?0:1),index:g.index.array};unpacked.set(g,r);return r;
}
// Collects transformed copies of modelled parts and hand-built strips, each
// filed under the metre of trail it stands at. kind: 'solid', 'cloth', or
// 'shade' for shadows, which need no colours.
function batch(here,kind='solid') {
  const shade=kind==='shade',cloth=shade||kind==='cloth',marks=[],STILL=[0,0,0,5];
  let n=0,m=0,room=0,seats=0,P,N,U,C,X,I;
  function fit(v,i) {
    if(n+v>room){
      room=Math.max(n+v,Math.ceil(room*1.7),4096);const grow=(a,K,c)=>{const b=new K(room*c);if(a)b.set(a.subarray(0,n*c));return b;};
      P=grow(P,Float32Array,3);N=grow(N,Int8Array,4);X=grow(X,cloth?Float32Array:Uint8Array,4);if(!shade){U=grow(U,Float32Array,2);C=grow(C,Uint8Array,4);}
    }
    if(m+i>seats){seats=Math.max(m+i,Math.ceil(seats*1.7),12288);const b=new Uint32Array(seats);if(I)b.set(I.subarray(0,m));I=b;}
    const last=marks[marks.length-1];if(last&&last[0]===here.s)last[2]+=i;else marks.push([here.s,m,i]);
  }
  const turn=new T.Matrix3();
  return {
    // Copies a part. from, to: atlas cells to swap. flip: mirror the print. soil: dirt climbing from the ground.
    // slim: metres to draw a shadow in, so that it never touches the finer thing it stands in for.
    stamp(part,M,{from,to,flip=false,tone=0,moss=1,soil=0,phase=0,conform,shift=0,tint,slim=0}={}) {
      const g=plain(part),k=g.n,{p,d,uv,c,x,index:idx}=g,e=M.elements,t=turn.getNormalMatrix(M).elements,back=M.determinant()<0;
      fit(k,idx.length);const uw=from?(to[2]-to[0])/(from[2]-from[0]):1,vh=from?(to[3]-to[1])/(from[3]-from[1]):1,[r0,r1,r2]=tint||[1,1,1],mirror=back?-1:1;
      for(let i=0;i<k;i++){
        const o=n+i,X0=p[i*3],Y0=p[i*3+1],Z0=p[i*3+2],wx=e[0]*X0+e[4]*Y0+e[8]*Z0+e[12],wz=e[2]*X0+e[6]*Y0+e[10]*Z0+e[14];
        const a=d[i*3],b=d[i*3+1],f=d[i*3+2],nx=t[0]*a+t[3]*b+t[6]*f,ny=t[1]*a+t[4]*b+t[7]*f,nz=t[2]*a+t[5]*b+t[8]*f,l=1/Math.hypot(nx,ny,nz),in_=slim*l;
        P[o*3]=wx-nx*in_;P[o*3+1]=e[1]*X0+e[5]*Y0+e[9]*Z0+e[13]+(conform?conform(wx,wz):0)-ny*in_;P[o*3+2]=wz-nz*in_;
        N[o*4]=Math.round(nx*l*127);N[o*4+1]=Math.round(ny*l*127);N[o*4+2]=Math.round(nz*l*127);
        if(cloth){if(g.waves){X[o*4]=x[i*4]*mirror;X[o*4+1]=x[i*4+1];X[o*4+2]=x[i*4+2]+phase;X[o*4+3]=x[i*4+3];}else X.set(STILL,o*4);}
        else{X[o*4]=clamp(x[i*4]*r0)*255;X[o*4+1]=clamp(x[i*4+1]*r1)*255;X[o*4+2]=clamp(x[i*4+2]*r2)*255;X[o*4+3]=x[i*4+3]*255;}
        if(shade)continue;
        const u=uv[i*2],w=uv[i*2+1];
        if(from){const q=(u-from[0])*uw;U[o*2]=flip?to[2]-q:to[0]+q;U[o*2+1]=to[1]+(w-from[1])*vh;}else{U[o*2]=u+shift;U[o*2+1]=w;}
        C[o*4]=c[i*4]*255;C[o*4+1]=clamp(c[i*4+1]*moss)*255;C[o*4+2]=clamp(c[i*4+2]+tone)*255;
        C[o*4+3]=soil?clamp(Math.max(c[i*4+3],soil*(1-Y0/.55)))*255:Math.round(c[i*4+3]*255);
      }
      const y=back?2:1,z=back?1:2;for(let i=0;i<idx.length;i+=3){I[m++]=n+idx[i];I[m++]=n+idx[i+y];I[m++]=n+idx[i+z];}
      n+=k;
    },
    // A lattice: rows x cols points. at(i,j) fills {p,n,uv,c,x}; faces look along the normals.
    sheet(rows,cols,at) {
      fit(rows*cols,(rows-1)*(cols-1)*6);
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const o=n+j*cols+i,{p,n:d,uv,c=[1,0,.5,0],x=cloth?STILL:[0,0,0,0]}=at(i/(cols-1),j/(rows-1),i,j);
        P.set(p,o*3);const l=127/Math.hypot(...d);N[o*4]=Math.round(d[0]*l);N[o*4+1]=Math.round(d[1]*l);N[o*4+2]=Math.round(d[2]*l);
        for(let k=0;k<4;k++)X[o*4+k]=cloth?x[k]:clamp(x[k])*255;
        if(!shade){U.set(uv,o*2);for(let k=0;k<4;k++)C[o*4+k]=clamp(c[k])*255;}
      }
      for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
        const a=n+j*cols+i,b=a+1,e=a+cols,f=e+1;
        // Wind the pair of triangles to agree with the first normal.
        const ax=P[b*3]-P[a*3],ay=P[b*3+1]-P[a*3+1],az=P[b*3+2]-P[a*3+2],ex=P[e*3]-P[a*3],ey=P[e*3+1]-P[a*3+1],ez=P[e*3+2]-P[a*3+2];
        const up=(ay*ez-az*ey)*N[a*4]+(az*ex-ax*ez)*N[a*4+1]+(ax*ey-ay*ex)*N[a*4+2]>=0;
        I.set(up?[a,b,e,b,f,e]:[a,e,b,b,e,f],m);m+=6;
      }
      n+=rows*cols;
    },
    // Sorts everything down the trail. reach(g, s0, s1) then limits what is drawn to those metres.
    build() {
      const g=new T.BufferGeometry(),set=(name,a,c,norm)=>g.setAttribute(name,new T.BufferAttribute(a.slice(0,n*c),c,norm));
      set('position',P,3);set('normal',N,4,true);if(!shade){set('uv',U,2);set('color',C,4,true);}set(cloth?'aWave':'aTint',X,4,!cloth);
      const index=new (n>65535?Uint32Array:Uint16Array)(m),from=new Uint32Array(LAST-FIRST+1);let to=0,k=0;marks.sort((a,b)=>a[0]-b[0]);
      for(let i=0;i<from.length;i++){while(k<marks.length&&marks[k][0]<FIRST+i){const [,q,c]=marks[k++];index.set(I.subarray(q,q+c),to);to+=c;}from[i]=to;}
      if(to!==m)throw new Error('signs beyond the end of the trail');
      g.setIndex(new T.BufferAttribute(index,1));g.computeBoundingBox();g.computeBoundingSphere();g.setDrawRange(0,0);
      P=N=U=C=X=I=null;return {g,from,triangles:m/3};
    }
  };
}

// ---------------------------------------------------------------- looks
const TRIM={
  vertexHead:'in vec4 aTint;out vec4 vCoat;',vary:'vCoat=aTint;',
  fragmentHead:'in vec4 vCoat;',
  surface:/* glsl */`
  float high=nt.b,lum=rrLuma(tex.rgb),steel=s.metal,far=smoothstep(14.,60.,length(uEye.xyz-vWorld));
  vec2 q=vWorld.xz*1.31+vWorld.yy*vec2(.83,-1.17);
  float broad=rrFbm(q),fine=rrFbm(q*17.+3.);
  // The bare material: every piece has its own tone, and it drifts along its length.
  s.albedo*=vCoat.rgb*mix(.74,1.26,vCol.b)*mix(.82,1.16,broad);
  if(steel<.5){
    // Sun-bleached above, darker and damp below.
    float grey=saturate(.5*N.y+.22+.7*(broad-.4))*(1.-vCoat.a);
    s.albedo=mix(s.albedo,vec3(rrLuma(s.albedo))*vec3(1.06,1.,.93),grey*.45);
  }else{
    s.rough=saturate(s.rough*mix(.80,1.25,fine));
    // Copper weathers: brown first, then green where rain runs down it.
    float age=vCol.a;
    if(age>.01){
      float run=rrFbm(vec2(vWorld.x*7.+vWorld.z*7.,vWorld.y*1.1)),k=smoothstep(.40,.74,run*.72+broad*.42+.12*(1.-high))*age;
      s.albedo=mix(s.albedo,vec3(.36,.125,.052),age*.55*smoothstep(.25,.75,fine+.25*broad));
      s.albedo=mix(s.albedo,vec3(.115,.335,.262)*(.75+.5*fine),k);s.metal=mix(s.metal,0.,k);s.rough=mix(s.rough,.86,k);
    }
  }
  if(vCoat.a>.01){
    // Paint: worn off the raised grain, off edges and wherever hands meet it. Lettering is touched up more often.
    float w=rrFbm(q*3.3+11.),letter=smoothstep(.72,.77,vCol.b),keep=smoothstep(.02,.30,vCoat.a*1.04-(.62*high*smoothstep(.36,.66,w)+.22*smoothstep(.56,.8,fine))*(1.-.55*letter));
    vec3 coat=vCoat.rgb*(.84+.30*lum)*mix(.88,1.10,vCol.b)*mix(.90,1.06,w);
    s.albedo=mix(s.albedo*(steel>.5?.8:.72),coat,keep);s.rough=mix(s.rough,.40+.22*w+.10*(1.-high),keep);s.metal*=1.-keep;
  }
  s.glow=vCoat.rgb*vCoat.a*smoothstep(.72,.77,vCol.b)*.10;
  // Mud splashed up from the trail.
  float mud=steel<.5?vCol.a:0.;
  if(mud>.01){
    float k=smoothstep(.42,.72,mud*.74+fine*.46);vec3 earth=vec3(.112,.067,.041)*(.48+.95*fine);
    if(mud>.98){
      // Freshly heaped: crumbs and hollows.
      float a=rrNoise(vWorld.xz*71.+vWorld.y*43.),b=rrNoise(vWorld.zx*27.+vWorld.y*19.+9.),c=rrNoise(vWorld.xz*151.+vWorld.y*97.);
      earth*=mix(.50,1.12,b)*mix(.72,1.45,smoothstep(.62,.86,a));s.normal=normalize(G+(vec3(a,b,c)-.5)*vec3(1.5,.5,1.5));s.ao*=mix(.45,1.,a*.6+b*.4);s.f0=.018;
    }
    s.albedo=mix(s.albedo,earth,k);s.rough=mix(s.rough,.95,k);s.metal*=1.-k;
  }
  if(vCol.g>.01){
    // Moss settles on the shaded tops and fills the low grain first.
    float n=rrFbm(q*2.7),f=rrNoise(vWorld.xz*88.+vWorld.y*61.),b=rrNoise(vWorld.xz*30.+vWorld.y*23.);
    float k=smoothstep(.56,.86,vCol.g*.92+(n-.5)*1.35+.27*G.y-.17*high);
    if(k>0.){
      vec3 c=mix(vec3(.036,.047,.013),mix(vec3(.090,.118,.024),vec3(.175,.195,.048),saturate(n*n*1.7)),.25+.75*b)*(.62+.76*f);
      s.albedo=mix(s.albedo,c,k);s.rough=mix(s.rough,.95,k);s.metal*=1.-k;s.ao*=mix(1.,.66+.34*b,k*(1.-far));
      s.normal=normalize(mix(s.normal,G,k*.65)+vec3(f-.5,0.,b-.5)*k*.5*(1.-far));
    }
  }`
};
const PRINT={
  // On the ground aTint tells where on the mat a point lies: across, along, which mat, how it is laid (1 launch mat, 0 line).
  vertexHead:'in vec4 aTint;out vec4 vMat;',vary:'vMat=aTint;',
  fragmentHead:'uniform float uLed[5];uniform float uShine;in vec4 vMat;',
  surface:/* glsl */`
  float code=floor(vCol.a*255.+.5);
  vec2 q=vWorld.xz*1.7+vWorld.yy*vec2(.9,-1.3);
  if(code>.5){
    // One lamp of the race clock.
    int k=int(code)-1,on=(int(uLed[k/8]+.5)>>(k%8))&1;
    s.albedo=vec3(.030,.012,.010);s.rough=.35;s.metal=0.;s.ao=1.;s.normal=G;
    s.glow=on==1?vec3(1.,.185,.018)*2.3:vec3(.010,.0025,.001);
  }else if(vCol.b>.9){
    // Rubber on the trail. Tyres carry earth onto it, and it piles up against the edges.
    vec2 size=vMat.w>.5?vec2(1.68,4.):vec2(6.,2.),m=vMat.xy*size;float id=floor(vMat.z*255.+.5);
    float n=rrFbm(vWorld.xz*6.3+id),g1=rrNoise(vWorld.xz*67.),g2=rrNoise(vWorld.zx*29.+9.),mud=0.;
    vec3 loam=vec3(.118,.069,.042)*(.42+1.05*rrFbm(vWorld.xz*31.))*mix(.84,1.5,smoothstep(.66,.84,g1));
    if(vCol.g>.05){
      // The drift creeps over the edge in tongues and thins out raggedly into the trail.
      float cover=(vCol.g-.1)*1.12+(n-.5)*1.9+(g2-.5)*.42+(g1-.5)*.22;
      if(cover<.22+.20*rrNoiseAt(gl_FragCoord.xy))discard;
      s.albedo=loam*mix(.62,1.,smoothstep(.2,.7,cover));s.rough=.95;s.metal=0.;s.f0=.03;s.glow=vec3(0.);s.ao=mix(.62,1.,g1)*vCol.r;
      s.normal=normalize(G+vec3(g1-.5,0.,g2-.5)*1.1);
    }else{
      for(int i=0;i<4;i++){
        // Where one tyre ran, a little askew, printing its knobs until the earth has worn off it.
        float h=rrHash(vec2(id+float(i)*7.3,3.1)),k=rrHash(vec2(id*1.7+float(i)*3.9,8.7));
        float x=(m.x-size.x*(.13+.74*h)-(k-.5)*.17*(m.y-size.y*.5)-.016*sin(m.y*2.3+h*20.))/.036,c=abs(x);
        if(c<1.25){
          float outer=smoothstep(.52,.60,c),row=m.y/.050+k*9.+outer*.5,f=fract(row),w=fwidth(row);
          float knob=mix(smoothstep(.10,.24,f)*smoothstep(.92,.74,f)*(1.-smoothstep(.40,.47,c)*(1.-smoothstep(.55,.63,c))),.55,smoothstep(.25,.8,w));
          mud=max(mud,(.30+.70*knob)*smoothstep(1.22,1.02,c)*smoothstep(-.12,.36,rrNoise(vec2(m.y*2.1+h*50.,k*40.))-.55*m.y/size.y+.18));
        }
      }
      // A film of dust, thicker where wheels come on and towards the rim.
      float rim=min(min(m.x,size.x-m.x)/.24,min(m.y/.62,(size.y-m.y)/.40));
      float film=.04+.26*smoothstep(.55,.80,n)+.74*smoothstep(1.,-.15,rim+(n-.5)*1.9+(g1-.5)*.3);
      float k=saturate(max(mud*.86,film*(.50+.62*g2)));
      s.glow=tex.rgb*smoothstep(.3,.9,nt.b)*uShine*.30*(1.-k)*(1.-k);
      s.albedo=mix(s.albedo*mix(.90,1.06,n),loam,k);s.rough=mix(max(s.rough,.62),.95,k);s.metal*=1.-k;
      // Dull rubber: low sun ahead must not bleach the arrows.
      s.f0=mix(.007,.016,k);
    }
  }else{
    float w=rrFbm(q*2.1),streak=rrFbm(vec2(vWorld.x*9.+vWorld.z*9.,vWorld.y*.8));
    s.albedo*=mix(.90,1.05,w);s.rough=saturate(s.rough*mix(.86,1.14,rrFbm(q*13.)));
    // Rain leaves thin runs of dust below bolts and edges.
    s.albedo=mix(s.albedo,vec3(.20,.165,.12),smoothstep(.60,.86,streak)*.16*(1.-abs(G.y)));
    s.glow=tex.rgb*max(0.,nt.b*1.06-.06)*uShine;
    // Lantern glass burns warmer than its print.
    if(nt.b>.5)s.glow*=vec3(.95,.50,.17);
  }`
};
// Loads carried by aWave: reach (negative when mirrored), distance from the fixed edge, phase, kind (5 is solid and casts shadows for the rest).
const CLOTH={
  vertexHead:'in vec4 aWave;',
  deform:/* glsl */`
  t*=BREEZE;
  float reach=aWave.x,k=abs(reach);
  if(k>.0005){
    float d=aWave.y,ph=aWave.z,g=rrGust(p.xz,t)*uWindV.z*1.55;
    vec3 T1=normalize(cross(vec3(0.,1.,0.),n))*sign(reach),up=vec3(0.,1.,0.);
    if(aWave.w<.5){
      // A sail: it swings slowly on its pole while ripples run out to the free edge.
      float a=(.13*sin(t*.83+ph)+.07*sin(t*1.9+ph*2.3))*(.4+g)*smoothstep(0.,.045,k),r=k*(.55+.75*g),y=p.y;
      float u=d*7.4-t*7.6+ph*3.+y*1.5,w=d*14.6-t*12.1+ph*5.-y*2.6;
      float z=r*(.62*sin(u)+.24*sin(w)),dz=r*(.62*7.4*cos(u)+.24*14.6*cos(w)),dy=r*(.62*1.5*cos(u)-.24*2.6*cos(w));
      vec3 hub=p-T1*d;p=hub+T1*d*cos(a)+n*(d*sin(a)+z);
      vec3 m=n*cos(a)-T1*sin(a);n=normalize(m-T1*dz*.9-up*dy);
    }else if(aWave.w<1.5){
      // Ferns and sunflowers nod.
      float h=k*(.35+g);p+=h*(vec3(uWindV.x,0.,uWindV.y)*(.55+.6*sin(t*1.7+ph*3.))+vec3(sin(t*2.9+ph*7.),.45*sin(t*3.7+ph*5.+d*4.),cos(t*2.3+ph*4.))*.42);
    }else if(aWave.w<2.5){
      // Pennants and loose ends whip quickly.
      float u=d*9.5-t*13.+ph*3.,w=d*17.-t*21.+ph*7.+p.y*5.,r=k*(.5+.8*g);
      p+=n*r*(.7*sin(u)+.3*sin(w))-up*d*.10*(1.2-g);n=normalize(n-T1*r*(.7*9.5*cos(u)+.3*17.*cos(w))*.55);
    }else if(aWave.w<3.5){
      // Tensioned panels breathe.
      float u=d*1.9-t*2.3+ph,w=d*4.6+p.y*3.1-t*3.9+ph,z=.6*sin(u)+.4*sin(w);
      p+=n*reach*g*z;n=normalize(n-T1*reach*g*(.6*1.9*cos(u)+.4*4.6*cos(w))-up*reach*g*.4*3.1*cos(w));
    }else{
      // Course tape: bellies in the wind, hums and rolls a little.
      float hum=sin(d*8.3-t*15.+ph*9.),roll=sin(t*3.1+ph*5.+d*2.)*.6+.4*hum;
      p+=vec3(uWindV.x,0.,uWindV.y)*k*(.5+.5*sin(t*2.1+ph))*(.3+g)+vec3(0.,k*.35*sin(t*2.7+ph*3.)*(.3+g),0.)+n*k*.16*hum*(.3+g);
      n=normalize(n+up*roll*.35*min(1.,k*9.));
    }
  }
  #ifdef RR_DEPTH
  // Thin cloth lets light through and must not shade itself: its shadow starts just behind it.
  p-=uSun.xyz*(aWave.w>4.5?0.:abs(aWave.w-1.)<.5?.03:.18);
  #endif`,
  surface:/* glsl */`
  vec2 q=vWorld.xz*1.9+vWorld.yy*vec2(1.1,-1.4);
  s.albedo*=mix(.92,1.05,rrFbm(q*1.3));
  // Pennants are single thin cloth, and glow with the sun behind them.
  if(abs(vCol.g-.3)<.15)s.back=vec3(.82);
  // Tufts at the posts: sun-dried like the grass around them.
  if(vCol.g>.5)s.albedo=rrLuma(s.albedo)*mix(vec3(1.02,1.10,.24),vec3(1.62,1.22,.42),vCol.b);`
};

// Glyphs of the race clock, one bit per lamp (top, upper right, lower right, bottom, lower left, upper left, middle).
const DIGITS=[63,6,91,79,102,109,125,7,127,111];

// A gate with its posts further out: posts, braces and what hangs on them move as they are, only the beam grows.
function widen(g) {
  const {n,p,index}=plain(g),root=Int32Array.from({length:n},(_,i)=>i),at=new Map(),find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i;},r=v=>Math.round(v*250);
  for(let i=0;i<n;i++){const k=((r(p[3*i])+4096)*8192+r(p[3*i+1])+4096)*1024+r(p[3*i+2])+512;if(at.has(k))root[find(i)]=find(at.get(k));else at.set(k,i);}
  for(let i=0;i<index.length;i+=3){root[find(index[i])]=find(index[i+1]);root[find(index[i+1])]=find(index[i+2]);}
  const box=new Map();for(let i=0;i<n;i++){const k=find(i),x=p[3*i],b=box.get(k);if(b){if(x<b[0])b[0]=x;if(x>b[1])b[1]=x;}else box.set(k,[x,x]);}
  for(let i=0;i<n;i++){const [a,b]=box.get(find(i)),c=(a+b)/2;p[3*i]+=b-a>9?p[3*i]*WIDER/7.98:Math.sign(c)*WIDER*clamp((Math.abs(c)-5.75)/.6);}
}

export async function createSigns(kit) {
  const [{meshes:part,meta},trimMaps,printMaps]=await Promise.all([
    kit.assets.pack('models/signs.rrm'),kit.assets.maps('textures/signs/trim',{repeat:true}),kit.assets.maps('textures/signs/signs')
  ]);
  const cell=meta.atlas,metal=meta.trim.metal,led={value:[63+128,63,63+128,63,63]};
  // Woven thread for close looks at the cloth.
  const weave=kit.texture(64,(c,w,h)=>{
    const d=c.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x/w*8,v=y/h*8,over=(Math.floor(u)+Math.floor(v))%2,a=u%1-.5,b=v%1-.5,i=(y*w+x)*4;
      d.data[i]=128+(over?a*70:a*190);d.data[i+1]=128-(over?b*190:b*70);d.data[i+2]=over?128+46*(1-4*b*b)-22:128+46*(1-4*a*a)-22;d.data[i+3]=255;
    }
    c.putImageData(d,0,0);
  },{srgb:false});
  const mats={
    trim:kit.surface({name:'sign-trim',...trimMaps,masks:true,aoStrength:1,...TRIM}),
    print:kit.surface({name:'sign-print',...printMaps,masks:true,specular:1,uniforms:{uLed:led,uShine:{value:1.5}},...PRINT}),
    cloth:kit.surface({name:'sign-cloth',...printMaps,masks:true,side:T.DoubleSide,leaf:{color:0xffffff,strength:1.15},
      detail:{map:weave,scale:430,normal:.32,roughness:.12,albedo:.16},defines:{BREEZE:kit.reduced?'0.':'1.'},...CLOTH})
  };

  for(const name in part)if(/^gate\d/.test(name))widen(part[name]);

  // ---------------------------------------------------------------- one mesh per look
  const here={s:0},near=batch(here),grand=batch(here),far=batch(here),flat=batch(here),soft=batch(here,'cloth'),loose=batch(here,'cloth'),shade=batch(here,'shade');
  const M=new T.Matrix4(),pos=new T.Vector3(),quat=new T.Quaternion(),size=new T.Vector3(),euler=new T.Euler();
  const at=(x,y,z,yaw=0,sx=1,sy=1,sz=1,rx=0,rz=0)=>M.compose(pos.set(x,y,z),quat.setFromEuler(euler.set(rx,yaw,rz,'YXZ')),size.set(sx,sy,sz));
  const lay=(x,y,z,yaw,tilt,roll,length)=>M.compose(pos.set(x,y,z),quat.setFromEuler(euler.set(roll,yaw,tilt,'YZX')),size.set(length,1,1));
  const SLIM={post:.009,rail:.009,stake:.005,gate:.012,sign:.004,foot:.02,base:.01};
  // A modelled part in every level of detail. all=false: only worth drawing close up. Arches and gates keep their detail for longer,
  // so their far version is filed that much earlier.
  const BIG=/^(arch|tower|wing|wallframe|gate\d|sign\d)/;
  function put(name,matrix,options,all=true) {
    const big=BIG.test(name),g=part[name+'_far']||part[name],s=here.s;(big?grand:near).stamp(part[name],matrix,options);if(!all)return;
    if(big)here.s=Math.max(FIRST,s-GRAND+NEAR);far.stamp(g,matrix,options);here.s=s;shade.stamp(g,matrix,{conform:options?.conform,slim:SLIM[name.match(/^[a-z]+/)[0]]||0});
  }
  const cells=(from,to,o)=>({from:from&&cell[from],to:to&&cell[to],...o});
  function print(name,matrix,from,to,options) {flat.stamp(part[name],matrix,cells(from,to,options));shade.stamp(part[name],matrix);}
  function cloth(name,matrix,from,to,options,all=true) {
    const o=cells(from,to,options),g=part[name+'_far']||part[name];soft.stamp(part[name],matrix,o);
    if(all){loose.stamp(g,matrix,o);shade.stamp(g,matrix,{phase:o.phase,conform:o.conform});}
  }
  // Cloth made here: a lattice up close, and how few points will do from afar.
  function drape(rows,cols,at,[r,c]=[rows,cols]) {soft.sheet(rows,cols,at);loose.sheet(r,c,at);shade.sheet(r,c,at);}

  // A plain round tube through points, for poles and cables.
  const A=new T.Vector3(),B=new T.Vector3(),D=new T.Vector3(),E=new T.Vector3(),F=new T.Vector3();
  function tube(b,pts,r,{sides:k=6,tint=BLACK,paint=1,tone=.5}={}) {
    b.sheet(pts.length,k+1,(u,v,i,j)=>{
      A.set(...pts[Math.max(0,j-1)]);B.set(...pts[Math.min(pts.length-1,j+1)]);D.subVectors(B,A).normalize();
      E.set(0,Math.abs(D.y)>.9?0:1,Math.abs(D.y)>.9?1:0).cross(D).normalize();F.crossVectors(D,E);
      const a=u*Math.PI*2,x=Math.cos(a),y=Math.sin(a),n=[E.x*x+F.x*y,E.y*x+F.y*y,E.z*x+F.z*y],p=pts[j];
      return {p:[p[0]+n[0]*r,p[1]+n[1]*r,p[2]+n[2]*r],n,uv:[.4+j*.13,metal[0]+(metal[1]-metal[0])*(.25+.5*Math.abs(u*2-1))],c:[1,0,tone,0],x:b===shade?[0,0,0,5]:[...tint,paint]};
    });
  }
  const pole=(pts,r,look)=>{tube(near,pts,r,{sides:7,...look});tube(far,pts,r,{...look,sides:4});tube(shade,pts,r,{sides:4});};
  // Earth heaped round whatever is driven into the ground, stones on the side away from the trail, and a tuft that the mower missed.
  function heel(s,x,k,seed) {
    const px=center(s)+x,out=Math.sign(x)||1,y=ground(s,x),v=Math.floor(hash(seed,s)*3)%3,low=(wx,wz)=>ground(-wz,wx-center(-wz))-y;
    put('mound'+v,at(px+out*.03*k,y,-s,(out>0?0:Math.PI)+(hash(s,seed)-.5),k,k*(.8+.5*hash(seed,s+1)),k),{conform:low,tone:(hash(s,seed+1)-.5)*.5},false);
    if(hash(s+3,seed)<.62){const a=(hash(seed+5,s)-.5)*2.6,r=k*(.10+.05*hash(s,seed+6)),g=.75+.6*hash(s,seed+7),tx=px+out*Math.cos(a)*r,tz=-s+Math.sin(a)*r;cloth('tuft'+Math.floor(hash(seed+2,s)*3)%3+'_c',at(tx,y-.01+low(tx,tz),tz,a*3,g,g,g),null,null,{phase:seed},false);}
  }
  const bag=(s,x,yaw,lift=0,k=1)=>cloth('sandbag_c',at(center(s)+x,ground(s,x)+lift,-s,yaw,k,k*(.92+.16*hash(s,x)),k,0,(hash(x,s)-.5)*.12),null,null,{tone:(hash(s,x+1)-.5)*.3});

  // ---------------------------------------------------------------- who stands where along the verge
  const open=s=>s<-4||s>=FINISH+20||HITS.some(h=>s>=h.s-16&&s<h.s+h.flight+14)||s>=BRIDGE[0]-2&&s<=BRIDGE[1];
  // The last metres run between steel barriers.
  const RUNIN=FINISH-32,barrier=s=>s>=RUNIN&&s<FINISH+14;

  // ---------------------------------------------------------------- flags
  // side: which way the sail streams. bottom: height of the pole's foot. low: where the pole meets the ground.
  // Right of the trail they swing downwind, full in the sun; on the left they face the riders with the light behind them.
  function flag(s,x,bottom,style,{tall=false,low=bottom,side=Math.sign(x)||1,bags=0}={}) {
    here.s=s;const px=center(s)+x,ph=hash(s,x)*6.28,yaw=side>0?-.70-.18*hash(x,s):.20+.24*hash(x,s),lean=(hash(s,3)-.5)*.05,tilt=(hash(s,x+4)-.5)*.05;
    const name=tall?'tall':'feather',k=tall?'tall'+style%2:'flag'+style%4,place=()=>at(px,bottom,-s,yaw,side,1,1,lean,tilt);
    put('pole_'+name,place(),{});cloth('sail_'+name+'_c',place(),tall?'tall0':'flag0',k,{flip:side<0,phase:ph});
    if(bottom-low>.25)pole([[px,low-.3,-s],[px,bottom+.25,-s]],.026,{tint:ZINC,paint:0});
    if(bags)for(let i=0;i<bags;i++)bag(s+(i-.5)*.10,x+(i?.16:-.17)*side,yaw+(i?.5:-.35)+hash(s,i)*.4,i===2?.10:0);else heel(s,x,1,x);
  }

  // ---------------------------------------------------------------- prints on the trail
  // Rubber panels lie on the riding surface, a thumb thick, each a little out of line with the next. A corner or two has curled.
  const lift=(s,x)=>base(s)+bank(s,x)+ramp(s),THICK=.036;
  function panel([s0,s1],[x0,x1],[u0,v0,u1,v1],[a0,b0,a1,b1],lane,id,kind,curls) {
    const W=x1-x0,L=s1-s0,nx=Math.max(4,Math.round(W*5)),ns=Math.max(2,Math.round(L*3)),yaw=(hash(id,x0)-.5)*.016,slip=(hash(s0,id)-.5)*.026;
    const spot=(u,v,out=0,drop=0)=>{
      const a=(u-.5)*W+slip,b=(v-.5)*L,x=(x0+x1)/2+a+b*yaw+(u===0?-out:u===1?out:0),s=(s0+s1)/2+b-a*yaw+(v===0?-out:v===1?out:0),g=lift(s,x);let y=g+THICK;
      for(const [cu,cv,c] of curls){const k=Math.max(0,1-Math.hypot((u-cu)*W,(v-cv)*L)/.42);y+=c*k*k;}
      return [center(s)+lane*LANE+x,drop?Math.max(g-.016,y-THICK-.010):y,-s];
    };
    const n=(u,v)=>{const e=.02,a=spot(Math.min(.999,u+e),v),b=spot(Math.max(.001,u-e),v),c=spot(u,Math.min(.999,v+e)),d=spot(u,Math.max(.001,v-e));A.set(a[0]-b[0],a[1]-b[1],a[2]-b[2]);B.set(c[0]-d[0],c[1]-d[1],c[2]-d[2]);return A.cross(B).normalize().toArray();};
    const uv=(u,v)=>[u0+(u1-u0)*u,v0+(v1-v0)*v],x=(u,v)=>[a0+(a1-a0)*u,b0+(b1-b0)*v,id,kind];
    flat.sheet(ns+1,nx+1,(u,v)=>({p:spot(u,v),n:n(u,v),uv:uv(u,v),c:[1,0,1,0],x:x(u,v)}));
    // The cut edge all round.
    for(const [side,k] of [[0,nx],[1,nx],[2,ns],[3,ns]])flat.sheet(2,k+1,(f,v)=>{
      const p=side<2?[f,side]:[side-2,f],o=side<2?[0,0,side?-1:1]:[side>2?1:-1,0,0];
      return {p:spot(...p,v*.012,v),n:[o[0],.45,o[2]],uv:uv(...p),c:[1-.7*v,0,1,0],x:x(...p)};
    });
    shade.sheet(3,3,(u,v)=>{const p=spot(u,v);p[1]-=.010;return {p,n:[0,1,0]};});
  }
  // Earth banked against the outline of a mat, half over its edge in places.
  function drift(s0,s1,x0,x1,lane,id,kind,curls=[]) {
    const ring=[],W=x1-x0,L=s1-s0,nx=Math.max(3,Math.round(W*2.4)),ns=Math.max(3,Math.round(L*2.2));
    const run=(xa,sa,xb,sb,k,a)=>{for(let i=0;i<k;i++)ring.push([mix(xa,xb,i/k),mix(sa,sb,i/k),Math.cos(a),Math.sin(a)]);ring.push([xb,sb,Math.cos(a),Math.sin(a)],[xb,sb,Math.cos(a+Math.PI/4),Math.sin(a+Math.PI/4)]);};
    run(x1,s0,x1,s1,ns,0);run(x1,s1,x0,s1,nx,Math.PI/2);run(x0,s1,x0,s0,ns,Math.PI);run(x0,s0,x1,s0,nx,Math.PI*1.5);ring.push(ring[0]);
    const OUT=[-.07,-.004,.022,.075,.23],HIGH=[.047,.052,.018,.012,-.016],COVER=[0,.42,.80,.66,0],DARK=[1,.9,.34,.86,1];
    flat.sheet(ring.length,5,(u,v,i,j)=>{
      const [x,s,ox,os]=ring[j],o=OUT[i],q=x+ox*o,t=s+os*o;let bare=1;for(const [cu,cv,c] of curls)if(c>.012)bare=Math.min(bare,Math.hypot(x-(x0+cu*W),s-(s0+cv*L))/.5);
      return {p:[center(t)+lane*LANE+q,lift(t,q)+HIGH[i],-t],n:[ox*.35*(i>0&&i<4),1,-os*.35*(i>0&&i<4)],uv:[cell.pad[0]+.002,cell.pad[1]+.002],c:[DARK[i],.1+.9*COVER[i]*clamp(bare),1,0],x:[(q-x0)/W,(t-s0)/L,id,kind]};
    });
  }
  function launch(s,x,lane) {
    here.s=s;const id=hash(s,lane+x),[u0,v0,u1,v1]=cell.pad,x0=x-.84,x1=x+.84,s0=s-3,curls=[];
    for(let i=0;i<4;i++)if(hash(s+i*3,lane)<.55)curls.push([i&1,i>>1,.018+.040*hash(s-i,lane)]);
    for(let i=0;i<3;i++){
      const at_=curls.filter(c=>c[1]*2===i).map(([u,v,c])=>[u,v,c]),b=i/3,e=(i+1)/3;
      panel([s0+4*b+.006,s0+4*e-.006],[x0,x1],[u0,mix(v0,v1,b),u1,mix(v0,v1,e)],[0,b,1,e],lane,id,1,at_);
    }
    drift(s0,s0+4,x0,x1,lane,id,1,curls);
  }
  // A chequered line, 6 m across the lane, in bands of 1 m. The finish has three, of long checks that read from far up the trail.
  function line(s1,lane,rows) {
    const [u0,v0,u1,v1]=cell.line,id=hash(s1,lane),mid=(v0+v1)/2;
    for(let r=0;r<rows;r++)for(const i of [0,1]){
      const v=rows>1?r%2?[v0,mid]:[mid,v1]:[v0,v1];
      panel([s1-r-1+.003,s1-r-.003],[i*3-3+.003,i*3-.003],[u0,v[0],u1,v[1]],[i/2,1-(r+1)/rows,(i+1)/2,1-r/rows],lane,id,0,[]);
    }
    drift(s1-rows,s1,-3,3,lane,id,0);
  }

  // ---------------------------------------------------------------- arches
  for(const [s,end] of [[4,false],[FINISH,true]]) {
    const x=center(s),y=base(s),z=-s;
    here.s=s;put('arch',at(x,y,z));
    for(const d of [-1,0,1]) {
      // The middle post of the start is filed ahead of everything else, so the start screen can leave it out.
      const px=x+d*2*LANE,gy=ground(s,d*2*LANE);here.s=d||end?s:FIRST;
      put('tower',at(px,y,z));put(d?'base_side':'base',at(px,gy-.02,z,0,d||1));
      cloth('sleeve_c',at(px,Math.max(y,gy)+.12,z),'sleeve0',end?'sleeve1':'sleeve0',{phase:d});
      if(!d)continue;
      if(!end)here.s=FIRST;line(end?s:s+1,d,end?3:2);here.s=s;
      cloth('panel_c',at(x+d*LANE,y,z),'start',end?'finish':'start',{phase:d*2+s});
      put('mast',at(px,y+6.42,z));cloth('pennant_c',at(px,y+6.42,z,d*.3,d),'pennant0','pennant'+(end?1:0),{flip:d<0,phase:d*3+s});
      for(const [delta,style] of end?[[-3,1],[3,0],[9,1]]:[[-3,0],[3,0],[9,0]]){const x=d*(end||delta===3?7.47:delta<0?8.7:AWAY);flag(s+delta,x,ground(s+delta,x),style,{bags:2});}
      here.s=s;
      // Timing: a photocell at hub height each side, its cable running to a case behind the tower.
      const cx=x+d*6.80,cy=ground(s,d*6.80);put('photocell',at(cx,cy-.01,z+.35,d>0?Math.PI:0),{},false);
      put('timing',at(x+d*8.35,ground(s,d*8.35)-.01,z+.35,-d*.5),{},false);
      const cable=[];for(let i=0;i<=14;i++){const f=i/14,xx=d*(6.92+f*1.15),zz=.42+.22*Math.sin(f*5)*(1-f);cable.push([x+xx,ground(s-zz,xx)+.012,z+zz]);}
      tube(near,cable,.009,{sides:5});
    }
    // The clock sits on the header, facing the riders.
    put('clock',at(x,y+6.87,z+.10));print('clock_p',at(x,y+6.87,z+.10));
    if(end)for(const d of sides) {
      const px=x+d*2*LANE,mx=x+d*9.475;
      put('wing',at(px,y,z,0,d));put('wallframe',at(mx,y+3.62,z));
      cloth('wall_c',at(mx,y+3.62,z),null,null,{phase:d});
      put('mast',at(x+d*11.6,y+6.42,z));cloth('pennant_c',at(x+d*11.6,y+6.42,z,d*.3,d),'pennant0','pennant0',{flip:d<0,phase:d*5});
    }
  }

  // ---------------------------------------------------------------- timber gates
  GATES.forEach((s,i)=>{
    here.s=s;const x=center(s),y=base(s),z=-s;
    put('gate'+i,at(x,y,z));
    for(const d of sides) {
      const px=(2*LANE+WIDER)*d,gy=ground(s,px),low=(wx,wz)=>ground(-wz,wx-center(s))-gy;
      put('sign'+i,at(x+d*LANE,y+5.02,z),{shift:d*.31,tone:d*.03});
      put(d>0?'footA':'footB',at(x+px,gy,z,d>0?0:2.1),{moss:i===1?2.2:i===3||i===0?.3:1,tint:i===3?[1,.74,.62]:null});
      heel(s,px,2.1,i+d);
      const close={conform:low,moss:1};
      if(part[`foot${i}_extra`])put(`foot${i}_extra`,at(x+px,gy,z,0,d),close,i!==3);
      if(part[`foot${i}_extra_c`])cloth(`foot${i}_extra_c`,at(x+px,gy,z,0,d),null,null,{conform:low,phase:d});
      if(d>0){put('plate',at(x+px,gy+1.62,z),{},false);print(`plate${i}_p`,at(x+px,gy+1.62,z));}
    }
    if(part[`gate${i}_extra`])put(`gate${i}_extra`,at(x,y,z));
    if(part[`gate${i}_extra_c`])cloth(`gate${i}_extra_c`,at(x,y,z));
    if(part[`gate${i}_extra_p`])print(`gate${i}_extra_p`,at(x,y,z));
  });

  // Distance from the centre line at which a turned board keeps its inner edge off the riding surface, bends included.
  const clear=(s,side,half,angle,least)=>Math.max(least,AWAY+half*Math.cos(angle)+side*(center(s-side*half*Math.sin(angle))-center(s)));

  // ---------------------------------------------------------------- jumps
  for(const lane of sides) {
    for(const [s,x] of SPEED_LINES)launch(s,x,lane);
    for(const {s:lip,flight,judged} of HITS) {
      const i=JUMPS.indexOf(lip);
      if(judged)for(const d of [30,15]) {
        const s=lip-d,x=lane*clear(s,lane,.725,-heading(s),0),turn=-heading(s);here.s=s;
        const M4=at(center(s)+x,ground(s,x),-s+.09,turn,1,1,1,(hash(s,1)-.5)*.03,(hash(s,lane)-.5)*.03);
        put('stand_dist',M4,{soil:.8,moss:.5});print((d===30?'dist0':'dist1')+'_p',M4);
        for(const e of sides)heel(s-e*.42*Math.sin(turn),x+e*.42*Math.cos(turn),1.05,s+e);
      }
      here.s=lip;const M5=at(center(lip)+lane*(AWAY+.96),base(lip),-lip+.18),name=judged?'jump'+i:'skill';
      put(judged?'stand_judged':'stand_skill',M5,{soil:.8,moss:.5});print(name+'_p',M5);
      // Well before the lip, so that no sail covers the board on the way in.
      for(const t of judged?[-12,-8,flight,flight+5]:[-12,flight]) {
        const s=lip+t,x=lane*(AWAY+.2),y=ground(s,x);
        flag(s,x,Math.max(y,base(s)+.6*(ramp(s)+bank(s,lane*3))),judged?i:1+(lip%2),{tall:judged,low:y});
      }
    }
  }

  // ---------------------------------------------------------------- turn signs
  for(const [s,d,inward=0] of TURNS) {
    const x=d*(clear(s,d,1.06,-d*.66,0)-inward),leg=e=>[s-.18+e*.66*Math.sin(-d*.66),x+e*.66*Math.cos(d*.66)],y=sides.map(e=>ground(...leg(e)));here.s=s;
    const M6=at(center(s)+x,Math.min(y[0],y[1])+Math.min(.14,Math.abs(y[0]-y[1])),-s+.18,-d*.66,1,1,1,(hash(s,1)-.5)*.05,(hash(s,2)-.5)*.05);
    put('stand_turn',M6,{soil:.8,moss:.6});print('chev_p',M6,'chev','chev',{flip:d>0});
    for(const e of sides)heel(...leg(e),1.05,s+e);
  }
  for(const [s,d,x,style] of FLAGS)flag(s,d*x,ground(s,d*x),style);

  // ---------------------------------------------------------------- fence, tape and barriers
  const BANNERS=[0,2,1,3,0,4,5,1,6,7,0,8,9,1,10,11],JACKETS=[2,0,12,1,3,12,4,0,2,12,11,1,7,5,12];
  // A steel barrier from p to e, hooked to the next and dressed in a printed jacket. The jacket is cut on the frame itself:
  // it leans with it, folds over the top rail, and leaves the round steel corners bare. d: which side the print faces.
  const CUT=[[.115,.030],[.42,.030],[.74,.030],[.95,.030],[1.083,.031],[1.128,.008],[1.134,-.019]];
  function steel(s,p,e,d,jacket) {
    const dx=e[0]-p[0],dy=e[1]-p[1],dz=e[2]-p[2],flat_=Math.hypot(dx,dz),span=Math.hypot(flat_,dy),face=[d*dz/flat_,0,-d*dx/flat_],ph=hash(s,d)*9;
    here.s=s;const frame=lay(p[0],p[1],p[2],Math.atan2(-dz,dx),Math.atan2(dy,flat_)+(hash(s,d+1)-.5)*.02,(hash(s,d+2)-.5)*.05,span/3).clone();
    put('barrier',frame,{tone:(hash(s,d)-.5)*.3});
    const [u0,v0,u1,v1]=cell['fence'+jacket]||cell.fence0,puff=(u,v)=>.020*Math.sin(u*Math.PI*4+ph)*Math.sin(v*Math.PI)+.011*Math.sin(u*9+ph*2)*(1-v)+.008;
    drape(7,17,(u,v)=>{
      const k=Math.round(v*6),[h,off]=CUT[k],hang=Math.max(0,1-k/4),low=u<.01||u>.99?[0,0,.004,.02,.072,.090,.092][k]:0,droop=.020*Math.abs(Math.sin(u*Math.PI*5+ph))*hang;
      A.set(.05+2.90*u,h+droop-low,-d*(k>3?off:off+Math.max(-.004,puff(u,k/4)))).applyMatrix4(frame);
      return {p:[A.x,A.y,A.z],n:k>4?[face[0]*(k>5?-.2:.5),1,face[2]*(k>5?-.2:.5)]:face,uv:[u0+(u1-u0)*(.006+.988*(d>0?1-u:u)),v0+(v1-v0)*clamp((h-.30)/.76,.012,.988)],
        c:[.55+.45*Math.min(1,k/2),0,.5,0],x:[k>3?0:-d*.012*Math.sin(u*Math.PI)*Math.sin(k/4*Math.PI*.9+.1),u*2.9,ph,3]};
    },[4,7]);
  }
  // Behind the finish the trail is closed: barriers along both sides and across, and the wall of sponsors over the podium.
  {
    const SHUT=FINISH+26.3,foot=(s,x)=>[center(s)+x,ground(s,x),-s];
    for(const d of sides)for(let i=0;i<2;i++)steel(FINISH+20+i*3.1+d*.01,foot(FINISH+20+i*3.1,d*(7.01-.12*i)),foot(FINISH+23.1+i*3.1,d*(6.89-.12*i)),d,[[5,1],[3,8]][i][d>0?1:0]);
    const n=5,at_=i=>foot(SHUT+.10*Math.sin(i*2.4),mix(-6.8,6.8,i/n));for(let i=0;i<n;i++)steel(SHUT+i*.013,at_(i),at_(i+1),-1,[4,0,2,12,1][i]);
    for(const x of [-6.3,-1.2,1.55,4.4])bag(SHUT+.28,x,x*7,0,1);
    // The stage is built in timber.mjs: middle at FINISH + 31.8, top 1.10 above the trail at its front edge.
    const s=FINISH+31.8+1.45,y=base(FINISH+30.1)+1.10+.14+1.24;here.s=s;put('wallframe',at(center(s),y,-s));cloth('wall_c',at(center(s),y,-s),null,null,{phase:4});
    for(const d of sides)flag(s-.9,d*4.75,ground(s-.9,d*4.75),d>0?2:0,{bags:1});
  }
  // Rails to lean on beside the big landings.
  for(const h of HITS)if(h.judged)for(const d of sides) {
    const P=[0,1,2,3].map(i=>{const s=h.s+h.flight-10.6+i*3.05,x=d*((h.s<300&&d>0?10.2:9.75)+.10*Math.sin(i*2.1+d));return {s,x,at:[center(s)+x,ground(s,x),-s]};});
    P.forEach(({s,x,at:[X,y,Z]},i)=>{here.s=s;put('post'+(i+(d>0?1:0))%4,at(X,y-.02,Z,i*2.3,1,1,1,(hash(s,d+1)-.5)*.10,(hash(s,d+2)-.5)*.10),{shift:i*3.1,tone:(hash(s,d+3)-.5)*.36,moss:.3+1.5*hash(s,d+5),soil:.95});heel(s,x,1.05,d+17);});
    for(let i=0;i<3;i++)for(const [j,H] of [.39,.89].entries()){
      const a=P[i].at,b=P[i+1].at,s=P[i].s,D=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=Math.hypot(D[0],D[2]),r=hash(s+j*.37,d*3+j);here.s=s;
      put('rail'+Math.floor(r*4)%4,lay(a[0]-D[0]/f*.05,a[1]+H+(hash(s,j+d)-.5)*.055,a[2]-D[2]/f*.05,Math.atan2(-D[2],D[0]),Math.atan2(D[1],f)+(hash(s,j-d)-.5)*.016,(r-.5)*1.2,(f+.10)/3.4),{shift:r*9,tone:(hash(s+j,d+6)-.5)*.42,moss:.12+.85*hash(s,d+7+j)});
    }
  }
  for(const d of sides) {
    const X=d*7.01;
    const spot=(s,h,inset=0)=>[center(s)+X-inset*d,ground(s,X)+h,-s],isFence=s=>s<19||s>FINISH-30||Math.abs(heading(s))>.48||s>855&&s<993;
    let shown=d>0?0:7,worn=d>0?0:3;
    const post=(s,timber)=>{
      const r=hash(s,d),[x,y,z]=spot(s,0),v=Math.floor(r*4)%4;here.s=s;
      if(timber)put('post'+v,at(x,y-.02+(hash(s,d+4)-.5)*.05,z,r*31,1,1,1,(hash(s,d+1)-.5)*.10,(hash(s,d+2)-.5)*.10),{shift:r*7,tone:(hash(s,d+3)-.5)*.36,moss:.3+1.7*hash(s,d+5),soil:.95});
      else put('stake'+v%3,at(x,y,z,r*31,1,.97+.1*hash(s,9),1,(hash(s,d+1)-.5)*.19,(hash(s,d+2)-.5)*.19),{shift:r*7,tone:(hash(s,d+3)-.5)*.4,moss:.3,soil:.8});
      heel(s,X,timber?1.05:.62,d+7);
    };
    for(let s=-4;s<FINISH+20;s+=3) {
      if(open(s))continue;
      const timber=isFence(s),p=spot(s,0),e=spot(s+3,0),dx=e[0]-p[0],dy=e[1]-p[1],dz=e[2]-p[2],flat_=Math.hypot(dx,dz),span=Math.hypot(flat_,dy),yaw=Math.atan2(-dz,dx),tilt=Math.atan2(dy,flat_);
      const face=[d*dz/flat_,0,-d*dx/flat_],ph=hash(s,d)*9;
      if(barrier(s)){
        steel(s,p,e,d,JACKETS[worn++%JACKETS.length]);
        if(hash(s,d+9)<.4)bag(s+(hash(s,3)<.5?.35:2.65),d*7.27,hash(s,d)*.6+1.3);
        continue;
      }
      post(s,timber);if(open(s+3)||barrier(s+3))post(s+3,timber);
      here.s=s;
      if(timber) {
        [.39,.89].forEach((h,j)=>{
          const r=hash(s+j*.37,d*3+j),turn=hash(s+j,d+8)<.5,v=Math.floor(r*4)%4,sink=(hash(s,j+d)-.5)*.055,off=(hash(s,j-d)-.5)*.05,scale=(span+.10)/3.4;
          const c=turn?[e[0]+dx/span*.05,e[1]+h+sink,e[2]+dz/span*.05]:[p[0]-dx/span*.05,p[1]+h+sink,p[2]-dz/span*.05];
          put('rail'+v,lay(c[0],c[1],c[2],turn?yaw+Math.PI:yaw,(turn?-tilt:tilt)+off/3,(r-.5)*1.2,scale),{shift:r*9,tone:(hash(s+j,d+6)-.5)*.42,moss:.12+.85*hash(s,d+7+j)});
          // A rusted bolt through post and rail, seen from the trail.
          const f=spot(s,h+sink,.088);put('bolt',at(f[0],f[1],f[2],-d*Math.PI/2),{},false);
        });
        if((mod(s,9)===2&&s!==2&&s!==371||s===5||s===374)&&!(d<0&&s>893&&s<925)) {   // the lake lies behind that stretch
          // Printed mesh, tied to both rails. Faces the trail, and reads left to right for riders on it.
          const [u0,v0,u1,v1]=cell['fence'+BANNERS[shown++%BANNERS.length]];
          const bow=(u,v)=>.030*Math.sin(u*Math.PI*3+ph)*Math.sin(v*Math.PI)+.012*Math.sin(u*7+ph*2);
          drape(6,15,(u,v)=>({
            p:spot(s+.10+2.8*u,.29+.75*v-.030*Math.abs(Math.sin(u*Math.PI*4))*(v>.5?1:-.4),.125+bow(u,v)),n:face,uv:[u0+(u1-u0)*(d>0?1-u:u),v0+(v1-v0)*v],
            x:[-d*.022*Math.sin(u*Math.PI)*Math.sin(v*Math.PI*.9+.15),u*2.9,ph,3]
          }),[3,6]);
          // A black cord through every brass eyelet, round the rail behind it.
          for(let i=0;i<7;i++)for(const [h,loop] of [[1.005,[[.137,.0],[.098,.0],[.0,-.03],[-.082,-.10],[-.03,-.190],[.080,-.165],[.137,.0]]],[.325,[[.137,0],[.098,0],[.0,-.026],[-.082,.045],[-.03,.145],[.075,.120],[.137,0]]]]) {
            const u=.0121+i/6*.9758,sg=s+.10+2.8*u,b=bow(d>0?1-u:u,h>.6?.95:.05);
            tube(near,loop.map(([q,y],j)=>spot(sg+.008*(j%3-1),h+y-.012,q+(q<.09?0:b))),.0045,{sides:3});
          }
        }
      } else {
        // Striped tape: it sags, rolls over once in some spans, and hums in the wind.
        const [u0,v0,u1,v1]=cell.tape,ph=hash(s,d+2)*6.28,over=hash(s,d+5)<.36?Math.PI*(hash(s,1)<.5?1:-1):0,where=.25+.5*hash(s,d+9),sag=.045+.085*hash(s,d+3),wide=.075;
        drape(over?17:11,2,(u,v)=>{
          const f=v,q=spot(s+3*f,.895-sag*4*f*(1-f)+.02*Math.sin(f*9+ph)),k=1/(1+Math.exp(-(f-where)*17)),roll=over*k+.5*Math.sin(f*Math.PI)*Math.sin(f*5+ph),up=Math.cos(roll),out=Math.sin(roll),w=(u-.5)*2*wide;
          const bx=-dz/flat_,bz=dx/flat_;
          return {p:[q[0]+bx*out*w,q[1]+up*w,q[2]+bz*out*w],n:[bx*up,-out,bz*up],uv:[u0+(u1-u0)*(.01+.98*f),v0+(v1-v0)*(.03+.94*u)],x:[.075*Math.sin(f*Math.PI),f*3,ph,4]};
        },over?[9,2]:[5,2]);
        const wrap=(sg,seed)=>{
          const c=spot(sg,.895);
          soft.sheet(2,9,(u,v)=>{const q=u*Math.PI*2;return {p:[c[0]+Math.cos(q)*.040,c[1]+(v-.5)*.13+.02*Math.sin(q+seed),c[2]+Math.sin(q)*.040],n:[Math.cos(q),0,Math.sin(q)],uv:[u0+(u1-u0)*(.1+.08*u),v0+(v1-v0)*(.03+.94*v)]};});
          // The loose end of the knot.
          if(hash(sg,seed+3)<.6)soft.sheet(6,2,(u,v)=>{const l=.16+.2*hash(sg,seed),dir=(hash(sg,seed+1)-.5)*3.6,x=d*Math.cos(dir),z=Math.sin(dir);return {p:[c[0]+x*(.035+v*l*.55),c[1]-.02-v*v*l+(u-.5)*.12*(1-.25*v),c[2]+z*(.035+v*l*.55)],n:[-z,.2,x],uv:[u0+(u1-u0)*(.3+.1*v),v0+(v1-v0)*(.03+.94*u)],x:[.05*v,v*l,seed,2]};});
        };
        wrap(s,ph);if(open(s+3))wrap(s+3,ph+1);
      }
    }
    // ---- the run to the finish: more flags behind the barriers, and pennants strung from pole to pole
    {
      (d>0?[[-29,0],[-23,3],[-16,1],[-9.5,2]]:[[-25,1],[-13,0]]).forEach(([t,style])=>flag(FINISH+t,d*AWAY,ground(FINISH+t,d*AWAY),style,{bags:1}));
      const COLOURS=['sw_gold','sw_mint','sw_orange','sw_ice'],P0=RUNIN-3,GAP=11.6,H=4.95,XP=d*9.75,top=s=>[center(s)+XP,ground(s,XP)+H,-s];
      // On the left the row starts late: from the bend at s 985 to 1009 it would hang across the word FINISH (crossing.mjs).
      for(let i=d>0?0:2;i<=4;i++){
        const s=P0+i*GAP,q=top(s);here.s=s;
        pole([[q[0],q[1]-H-.3,q[2]],[q[0],q[1]+.05,q[2]]],.024,{tint:ALU,paint:0});heel(s,XP,.8,d+i);
        if(i===4)break;
        const e=top(s+GAP),n=31,on=f=>[mix(q[0],e[0],f),mix(q[1],e[1],f)-.42*4*f*(1-f),mix(q[2],e[2],f)];
        for(let k=0;k<4;k++){here.s=s+GAP*k/4;const pts=[0,1,2,3].map(j=>on((k+j/3)/4));tube(near,pts,.005,{sides:3,tint:ICE});}
        for(let k=0;k<n;k++){
          const f=(k+.5)/n,c=on(f),[u0,v0,u1,v1]=cell[COLOURS[(k+i)%4]];here.s=s+GAP*f;
          const wide=.125,tall=.30,row=(u,v)=>({p:[c[0],c[1]-tall*v,c[2]+(u-.5)*2*wide*(1-.97*v)],n:[-d,.15,.25],uv:[mix(u0,u1,.2+.6*u),mix(v0,v1,.2+.6*v)],c:[1,.3,.5,0],x:[.055*v,v*.3,k*1.7+i,2]});
          soft.sheet(3,2,row);loose.sheet(2,2,row);shade.sheet(2,2,row);
        }
      }
    }
  }

  // ---------------------------------------------------------------- draw
  const counts={},layers=[];let screen=false;
  function draw(name,b,material,spans) {
    const {g,from,triangles}=b.build();counts[name]=triangles;
    spans.forEach(([a,z,map],i)=>{
      // Shadow maps look at different stretches, so each gets its own window on the same data.
      let view=g;if(i){view=new T.BufferGeometry();view.index=g.index;Object.assign(view.attributes,g.attributes);view.boundingBox=g.boundingBox;view.boundingSphere=g.boundingSphere;view.setDrawRange(0,0);}
      const mesh=new T.Mesh(view,material);mesh.name='sign-'+name;mesh.frustumCulled=false;
      if(map!==undefined)mesh.layers.disableAll();
      layers.push({mesh:kit.add(mesh,{still:true,cast:map===undefined?false:{from:map,to:map}}),view,from,a,z});
    });
  }
  draw('near',near,mats.trim,[[-4,NEAR]]);draw('grand',grand,mats.trim,[[-4,GRAND]]);draw('far',far,mats.trim,[[NEAR,SEE]]);draw('print',flat,mats.print,[[-4,SEE]]);
  draw('soft',soft,mats.cloth,[[-4,NEAR]]);draw('loose',loose,mats.cloth,[[NEAR,SEE]]);
  draw('shade',shade,mats.cloth,[[-2,20,0],[-6,36,1],[-8,112,2]]);
  // Everything a camera s metres down the trail can see, for the picture and for its shadow maps.
  function aim(s) {
    const m=Math.floor(s),edge=LAST-FIRST;
    for(const {mesh,view,from,a,z} of layers){
      const i=from[a<0&&!screen&&s<6?0:clamp(m+a-FIRST,0,edge)],j=from[clamp(m+z-FIRST,0,edge)];
      view.setDrawRange(i,Math.max(0,j-i));mesh.visible=j>i;
    }
  }
  const see=kit.see;kit.see=camera=>{see(camera);aim(-camera.matrixWorld.elements[14]);};aim(0);

  let ran=0,then=0,was=0;
  const api={
    materials:mats,triangles:counts,aim,
    // The race clock runs while the first rider is on course, and stops as the wheel cuts the beam.
    update(time,focusS,lobby=false){
      screen=lobby;
      if(lobby||focusS<=0)ran=0;else if(was<FINISH&&focusS!==was){const step=time-then;if(step>0&&step<.25)ran+=focusS<FINISH?step:step*(FINISH-was)/(focusS-was);}
      if(!api.held)api.clock(ran);then=time;was=focusS;
    },
    /** Shows a time on both race clocks, m:ss.hh. */
    clock(seconds){
      const h=Math.max(0,Math.min(59999,Math.floor(seconds*100+1e-6))),v=led.value;
      v[0]=DIGITS[Math.floor(h/6000)%10]+128;v[1]=DIGITS[Math.floor(h/1000)%6];v[2]=DIGITS[Math.floor(h/100)%10]+128;v[3]=DIGITS[Math.floor(h/10)%10];v[4]=DIGITS[h%10];
    }
  };
  api.clock(0);return api;
}

/** Lab: s, lane (race camera), from, to (stretch of bare course), lobby, clock; bare leaves the signs out, to compare cost. */
