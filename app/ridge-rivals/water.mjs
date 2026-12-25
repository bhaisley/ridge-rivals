// Cedar Creek with its falls, and the lake. Still and running water is an
// opaque surface that shows its own bed: the shader looks up the stones below,
// bent by refraction, dims them by the length of water the light crosses, and
// lets the kit add sky, trees and mountains as reflections. Where the creek
// drops it falls in sheets laid over blocks of wet stone.
import * as T from 'three';
import {center,mix,lakeLevel,riverLevel,clamp,smooth,noise,lakeEdge} from './course.mjs';
import {creek,floor} from './land.mjs';

// aBed.w tells what a vertex belongs to. 0, water: depth, flow (0 still, 1 white
// water), foam. 1, falling water: thickness, foam, seed. 2, stone: occlusion,
// moss, wetness. uv: metres across the stream, seconds the water has been under way.
const SURFACE=/* glsl */`
  float t=uTime;vec2 W=vWorld.xz;vec3 P=vWorld,pa=dFdx(P),pb=dFdy(P);
  if(vBed.w>1.5){
    // Stone, laid on from the side that faces it best; the frames gathered over time blend the sides.
    vec3 w=G*G;w*=w;float pick=rrNoiseAt(gl_FragCoord.xy+11.)*(w.x+w.y+w.z);vec3 gu=vec3(1.,0.,0.),gv=vec3(0.,1.,0.);vec2 q,dx,dy;
    if(pick<w.x){q=P.zy;dx=pa.zy;dy=pb.zy;gu=vec3(0.,0.,1.);}
    else if(pick<w.x+w.z){q=P.xy;dx=pa.xy;dy=pb.xy;}
    else{q=vec2(P.x,-P.z);dx=vec2(pa.x,-pa.z);dy=vec2(pb.x,-pb.z);gv=vec3(0.,0.,-1.);}
    q/=1.7;dx/=1.7;dy/=1.7;const float e=.010;
    vec4 c=textureGrad(uLandC,vec3(q,9.),dx,dy);
    vec2 Q=q*.29+.37;vec4 C=textureGrad(uLandC,vec3(Q,9.),dx*.29,dy*.29);
    float hx=textureGrad(uLandC,vec3(q+vec2(e,0.),9.),dx,dy).a-c.a,hy=textureGrad(uLandC,vec3(q+vec2(0.,e),9.),dx,dy).a-c.a,
      Hx=textureGrad(uLandC,vec3(Q+vec2(e,0.),9.),dx*.29,dy*.29).a-C.a,Hy=textureGrad(uLandC,vec3(Q+vec2(0.,e),9.),dx*.29,dy*.29).a-C.a;
    s.normal=normalize(G-(gu*hx+gv*hy)*3.4-(gu*Hx+gv*Hy)*5.);
    float n1=rrFbm(P.xz*2.3+P.y),slow=rrNoise(P.xz*.31+P.y*.17),run_=rrFbm(vec2(dot(P.xz,vec2(1.15,.95)),P.y*.13));
    float damp=saturate(vBed.z*1.25+.9*(run_-.5)*smoothstep(0.,.25,vBed.z)*(1.-vBed.z));
    s.albedo=c.rgb*vec3(.80,.84,.76)*mix(.7,1.1,c.a)*mix(.62,1.25,C.a)*mix(1.,.55,damp);s.ao=vBed.x*mix(.5,1.,c.a)*mix(.6,1.,C.a);s.rough=mix(.82,.50,damp);
    float moss=smoothstep(.40,.68,vBed.y*.85+.50*(n1-.5)+.42*(G.y-.30)+.5*damp*(1.-damp)+.22*(slow-.4));
    vec4 m=textureGrad(uLandC,vec3(q*.74,8.),dx*.74,dy*.74);
    s.albedo=mix(s.albedo,m.rgb*mix(vec3(.62,.58,.80),vec3(.42,.50,.8),slow)*1.15,moss);s.rough=mix(s.rough,.9,moss);
    s.normal=normalize(mix(s.normal,G,moss*.5));s.wet=damp*(1.-moss)*.72;
  }else if(vBed.w>.5){
    // A falling sheet. The pattern moves with the water, so it stretches as it gains speed.
    float u=vUv.x,f=vUv.y-t;vec2 q=vec2(u+vBed.z*7.,f);
    u+=.22*(rrNoise(vec2(u*.9+3.,f*1.3))-.5);
    float broad=rrNoise(vec2(u*1.15+vBed.z*7.,f*1.7)),rope=rrNoise(vec2(u*3.1+vBed.z*11.,f*2.3)),fine=rrNoise(vec2(u*9.7+vBed.z*5.,f*3.4)),drops=rrNoise(vec2(u*21.,f*13.));
    float d=vBed.x+(broad-.5)*.85+(rope-.5)*.72+(fine-.5)*.40+vBed.y*(.12+.6*(drops-.5));
    float a=smoothstep(.34,.66,d);if(a<.02+.96*rrNoiseAt(gl_FragCoord.xy))discard;
    float body=smoothstep(.38,1.15,d+.30*vBed.y+.3*(drops-.5));
    s.albedo=mix(vec3(.17,.235,.25),vec3(.70,.745,.76),body)*(.66+.30*fine+.26*rope);
    // Water scatters light like a cloud: it takes little shape from its surface.
    vec3 side=normalize(cross(G,vec3(0.,1.,0.))+1e-4);
    s.normal=normalize(G+side*((rope-.5)*1.3+(fine-.5)*.9)+uSun.xyz*.55+vec3(0.,.25,0.));
    s.rough=mix(.42,.75,body);s.f0=.02;s.ao=mix(.72,1.,body);
  }else{
  float depth=max(vBed.x,0.),flow=vBed.y,churn=vBed.z;
  // Ripples travel in two crossing trains; the creek also runs downstream.
  vec2 g=vec2(0.);float amp=mix(.028,.085,flow);
  vec2 run=vec2(-1.,-.25)*flow*1.9*t;
  for(int i=0;i<4;i++){
    float f=(i<2?1.35:4.1)*(1.+.37*float(i&1)),k=i<2?1.:.55;vec2 d=(i&1)==0?vec2(.8,.6):vec2(-.53,.85);
    vec2 p=(W-run)*f+d*t*(.35+.25*float(i));float e=.06;
    float h=rrNoise(p),hx=rrNoise(p+vec2(e,0.)),hy=rrNoise(p+vec2(0.,e));g+=vec2(hx-h,hy-h)/e*k*amp;
  }
  g*=smoothstep(.0,.18,depth)*.7+.3;
  float far=length(uEye.xyz-vWorld);g*=mix(1.,.35,smoothstep(25.,120.,far));
  float white=smoothstep(.45,.95,flow);g*=1.+2.2*white;
  // Rings run out from where the water lands.
  if(churn>.02){float away=-2.6*log(churn);vec2 out_=vec2(dFdx(churn),dFdy(churn));out_=pa.xz*out_.x+pb.xz*out_.y;
    g-=normalize(out_+1e-5)*sin(away*5.5-t*6.5+2.*rrNoise(W*.9))*.11*churn*(1.-white);}
  s.normal=normalize(G+vec3(-g.x,0.,-g.y));
  // The bed, seen through the bend at the surface.
  vec3 in_=refract(-V,s.normal,.752);float path=min(depth/max(-in_.y,.2),14.);
  vec2 bed=W+in_.xz*path;vec2 uv=vec2(bed.x,-bed.y)/3.1;
  vec4 stone=texture(uLandC,vec3(uv,10.),1.);vec3 floor_=stone.rgb*mix(1.,.62,smoothstep(0.,.05,depth));
  // Light dances on shallow stones: a net of bright lines, finer where the water is shallow.
  vec2 cq=bed*1.55+.35*vec2(rrNoise(bed*.8+t*.35),rrNoise(bed*.8-t*.3+7.));
  float c1=abs(rrNoise(cq+t*vec2(.42,.31))-rrNoise(cq*1.13-t*vec2(.36,.40)+9.)),c2=abs(rrNoise(cq*1.9-t*.5+4.)-rrNoise(cq*2.1+t*.45+21.));
  float ca=pow(1.-c1,14.)+.55*pow(1.-c2,11.);
  floor_*=mix(1.,.72+1.55*ca,smoothstep(2.2,.3,depth)*smoothstep(.03,.22,depth));
  vec3 through=exp(-vec3(.62,.21,.17)*(path+depth*1.1)*mix(1.,1.5,flow));
  vec3 body=mix(vec3(.010,.052,.050),vec3(.020,.060,.055),flow);
  s.albedo=floor_*through+body*(1.-through);
  // Foam where water runs thin or fast, and in rafts and lines below a fall.
  float lace=rrFbm((W-run*.8)*2.6),edge=smoothstep(.045,.0,depth-.03*lace)*.55*step(.01,flow)+flow*smoothstep(.63,.80,rrFbm((W-run)*vec2(1.1,.7)+3.))*.85;
  float foam=saturate(edge*smoothstep(.38,.62,lace+.12*edge));
  if(white>0.||churn>.02){
    vec2 q=vec2(vUv.x,vUv.y-t);
    float broad=rrNoise(vec2(q.x*1.2,q.y*1.5)),rope=rrNoise(vec2(q.x*3.3+4.,q.y*2.6)),fine=rrNoise(vec2(q.x*8.5,q.y*5.)+7.),cells=abs(rrNoise(W*2.4+vec2(t*.5,0.))-rrNoise(W*2.9-t*.3+5.));
    foam=max(foam,white*smoothstep(.40,.72,.34*broad+.36*rope+.30*fine+.22*(white-.5)));
    // Lace: froth closes over the foot of the fall and tears into a net further out.
    float froth=churn*1.25+.6*(broad-.5)+.55*(rope-.5)+.3*(fine-.5);
    foam=max(foam,smoothstep(.50,1.05,froth)*mix(smoothstep(.03,.25,cells),1.,smoothstep(.95,1.35,froth)));
  }
  s.albedo=mix(s.albedo,vec3(.78,.82,.84),foam*mix(.55,.92,max(flow,churn)));
  s.rough=mix(.035+.02*flow,.7,foam);s.f0=.02;s.metal=0.;s.ao=1.;
  }
`;

const G9=9.81;
// Vertices and triangles of everything that shares one mesh.
const batch=()=>({p:[],n:[],uv:[],bed:[],idx:[]});
function meshOf(b) {
  const g=new T.BufferGeometry(),f=(a,k)=>new T.BufferAttribute(new Float32Array(a),k),n=new Int16Array(b.p.length/3*4);
  for(let i=0;i<b.n.length/3;i++){const l=32767/(Math.hypot(b.n[3*i],b.n[3*i+1],b.n[3*i+2])||1);for(let k=0;k<3;k++)n[4*i+k]=b.n[3*i+k]*l;}
  g.setAttribute('position',f(b.p,3));g.setAttribute('normal',new T.BufferAttribute(n,4,true));g.setAttribute('uv',f(b.uv,2));g.setAttribute('aBed',f(b.bed,4));
  g.setIndex(new T.BufferAttribute(b.p.length/3>65535?new Uint32Array(b.idx):new Uint16Array(b.idx),1));return g;
}
// A grid of points; null leaves a hole.
function weave(b,n,m,point,flip=false) {
  const at=[];
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const v=point(i,j);if(!v){at.push(-1);continue;}
    at.push(b.p.length/3);b.p.push(...v.p);b.n.push(...v.n);b.uv.push(...v.uv);b.bed.push(...v.bed);
    if(i&&j){const k=j*(n+1)+i,[q,r,s,t]=[at[k-n-2],at[k-n-1],at[k-1],at[k]];if(q>=0&&r>=0&&s>=0&&t>=0)b.idx.push(...(flip?[q,s,r,r,s,t]:[q,r,s,r,t,s]));}
  }
}

// One fall. Its own axes: u to the right as you face it, h up, w towards you.
// stones: [mesh, u, h, w, width, height, depth, turn, lean]. streams: where the
// water comes over, how wide, how much, how fast.
function fall(b,meshes,{s,x,h,face,stones,streams,foot,wetTo=4.6}) {
  const O=[center(s)+x,h,-s],C=Math.cos(face),S=Math.sin(face),dir=(u,y,w)=>[C*u+S*w,y,-S*u+C*w],out=(u,y,w)=>{const d=dir(u,y,w);return [O[0]+d[0],O[1]+d[1],O[2]+d[2]];};
  const D=.25,U0=-16,NU=128,H0=-9,NH=90,R=new Float32Array(NU*NH).fill(-99);
  const near=(u,y)=>{let k=0;for(const q of streams)k=Math.max(k,smooth(1-(Math.abs(u-q.u)-q.b)/wetTo)*smooth((q.h+1.4-y)/1.6));return Math.max(k,.85*smooth(1-(y-foot)/3.4)*smooth(1.6-Math.min(...streams.map(q=>Math.abs(u-q.u)-q.b))/5));};
  for(const [name,u,y,w,kx,ky,kz,turn=0,lean=.1] of stones){
    const g=meshes[name],P=g.attributes.position.array,M=g.attributes.normal.array,K=g.attributes.color.array,I=g.index.array,n=P.length/3,L=new Float32Array(P.length),c=Math.cos(turn),d=Math.sin(turn),e=Math.cos(lean),f=Math.sin(lean),base=b.p.length/3;
    const spin=(X,Y,Z)=>{const y1=Y*e+Z*f,z1=Z*e-Y*f;return [X*c+z1*d,y1,z1*c-X*d];};
    for(let i=0;i<n;i++){
      const q=spin(P[3*i]*kx,P[3*i+1]*ky,P[3*i+2]*kz);L[3*i]=q[0]+=u;L[3*i+1]=q[1]+=y;L[3*i+2]=q[2]+=w;b.p.push(...out(...q));
      b.n.push(...dir(...spin(M[4*i]/kx,M[4*i+1]/ky,M[4*i+2]/kz)));b.uv.push(0,0);
      b.bed.push(K[4*i]/255,K[4*i+1]/255,near(q[0],q[1]),2);
    }
    for(let t=0;t<I.length;t+=3){
      const [a,q,r]=kx<0?[I[t],I[t+2],I[t+1]]:[I[t],I[t+1],I[t+2]];b.idx.push(base+a,base+q,base+r);
      if(name[0]==='s')continue; // boulders stand in the water, it does not run over them
      // How far the stone stands out, seen from the front.
      const X=i=>(L[3*i]-U0)/D,Y=i=>(L[3*i+1]-H0)/D,ax=X(a),ay=Y(a),bx=X(q)-ax,by=Y(q)-ay,cx=X(r)-ax,cy=Y(r)-ay,det=bx*cy-cx*by;if(Math.abs(det)<1e-6)continue;
      for(let j=Math.max(0,Math.ceil(ay+Math.min(0,by,cy)));j<=Math.min(NH-1,ay+Math.max(0,by,cy));j++)for(let i=Math.max(0,Math.ceil(ax+Math.min(0,bx,cx)));i<=Math.min(NU-1,ax+Math.max(0,bx,cx));i++){
        const v=((i-ax)*cy-cx*(j-ay))/det,z=(bx*(j-ay)-(i-ax)*by)/det;if(v<0||z<0||v+z>1)continue;
        const o=L[3*a+2]+v*(L[3*q+2]-L[3*a+2])+z*(L[3*r+2]-L[3*a+2]);if(o>R[j*NU+i])R[j*NU+i]=o;
      }
    }
  }
  const relief=(u,y)=>{const i=clamp(Math.round((u-U0)/D),0,NU-1),j=clamp(Math.round((y-H0)/D),0,NH-1);return R[j*NU+i];};
  for(const q of streams)for(let layer=0;layer<(q.two?2:1);layer++){
    const wide=q.b*1.35+.9,n=Math.max(6,Math.round(2*wide/.5)),m=Math.max(8,Math.round((q.h-foot)/.36)),seed=q.u*.37+layer*3.1,W=[],TT=[],F=[];
    for(let i=0;i<=n;i++){
      const u=q.u+(i/n*2-1)*wide,lip=Math.max(relief(u,q.h-.3),relief(u,q.h-.05),relief(u,q.h-.55));let w=lip>-50?lip:q.w??0,vh=.3,vw=q.v||1.1,tt=0,foam=0;
      const cw=[w],ct=[0],cf=[0];
      for(let j=1;j<=m;j++){
        const dh=(q.h-foot)/m,y=q.h-j*dh,v2=Math.sqrt(vh*vh+2*G9*dh),dt=2*dh/(vh+v2);w+=vw*dt;tt+=dt;vh=v2;foam*=.90;
        const r=Math.max(relief(u,y),relief(u,y+D),relief(u-D,y)-.1,relief(u+D,y)-.1)+.13;
        if(w<r){const jump=r-w,hit=clamp(vh*.10)*clamp(.3+jump*2);foam=Math.max(foam,hit);vw=.25+.16*vh*clamp(jump*1.5,.2,1);vh*=1-.62*clamp(jump*2.2);w=r;}
        cw.push(w);ct.push(tt);cf.push(foam);
      }
      W.push(cw);TT.push(ct);F.push(cf);
    }
    // No step from one column to the next that the water would not smooth out.
    for(let pass=0;pass<2;pass++)for(let j=0;j<=m;j++){const o=W.map(c=>c[j]);for(let i=0;i<=n;i++)W[i][j]=Math.max(relief(q.u+(i/n*2-1)*wide,q.h-j/m*(q.h-foot))+.05,.25*o[Math.max(0,i-1)]+.5*o[i]+.25*o[Math.min(n,i+1)]);}
    const back=3,put=(i,j)=>{const u=q.u+(i/n*2-1)*wide;return j<0?[u,q.h+.05*Math.min(1,-j),W[i][0]+j*1.1-.05]:[u,q.h-j/m*(q.h-foot),W[i][j]+layer*(.10+.25*j/m)];};
    weave(b,n,m+back,(i,J)=>{
      const j=J-back,e=(i/n*2-1)*wide/q.b,fallen=Math.max(0,j)/m,spread=1+.32*fallen+.10*Math.sin(j*.7+q.u);
      const A=put(Math.max(0,i-1),j),B=put(Math.min(n,i+1),j),c=put(i,Math.max(-back,j-1)),d=put(i,Math.min(m,j+1)),a=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[c[0]-d[0],c[1]-d[1],c[2]-d[2]];
      const N=[a[1]*v[2]-a[2]*v[1],a[2]*v[0]-a[0]*v[2],a[0]*v[1]-a[1]*v[0]],thick=q.a*(1-.16*fallen)*Math.exp(-((e/spread)**4))*(layer?.62:1)*(1-.35*smooth(Math.abs(e)*1.1-.3));
      return {p:out(...put(i,j)),n:dir(...N),uv:[(i/n*2-1)*wide,j<0?j*.5:TT[i][j]],bed:[thick,j<0?0:F[i][j],seed,1]};
    },true);
  }
}

export function createWater(kit,arrays) {
  const material=kit.surface({name:'water',reflect:true,uniforms:{uLandC:{value:arrays.color}},
    vertexHead:'in vec4 aBed;out vec4 vBed;',vary:'vBed=aBed;',fragmentHead:'uniform mediump sampler2DArray uLandC;in vec4 vBed;',surface:SURFACE});
  const add=(b,s0,s1,seen,span)=>{const parent=kit.chunk(s0,s1,seen);if(span)parent.userData.span=span;return kit.mesh(meshOf(b),material,{still:true,parent,cast:false});};
  // The lake lies in its basin and ends where the shore has risen above it.
  const lake=batch(),L=lakeLevel(),XS=[];for(let x=-10;x>-131;x-=x>-46?1.6:5)XS.push(x);
  weave(lake,XS.length-1,70,(i,j)=>{const s=860+j*2.5,x=XS[XS.length-1-i];return lakeEdge(s,x)>1.1?null:{p:[center(s)+x,L,-s],n:[0,1,0],uv:[0,0],bed:[L-floor(s,x),0,0,0]};});
  add(lake,860,1035,420);

  // The creek: a ribbon down the channel, as wide as its banks let it be. Its
  // water stands level behind each edge and then drops, in ledges.
  const b=batch(),B=riverLevel()+8,SILL=34.1,DROPS=[0,1,2,3,4,5,6].map(k=>[-24-11*(k+.62),-24-11*(k+.92)]);
  const step=(x,s)=>{
    if(x>SILL)return B-4.95;
    let y=B-8.13;for(const [top,foot] of DROPS){const u=(top-x+.5*(noise(s*.55,top)-.5))/(top-foot);if(u<=0)break;y-=6.4*(.36*smooth((u-.12)/.16)+.30*smooth((u-.44)/.15)+.34*smooth((u-.74)/.17));}
    return y;
  };
  const X=[];for(let x=45;x>-101;){X.push(x);x-=x>SILL&&x<SILL+.9?x-SILL+.01:DROPS.some(([a,c])=>x<a+.6&&x>c-.3)?.42:x>14||x<-24?.8:1.6;}
  let under=0,last=0;const NC=12,time=X.map((x,j)=>{const w=creek.line(x),fallen=j&&x<20?step(X[j-1],w)-step(x,w):0,v=Math.sqrt(.5+last*last*.55+2*G9*fallen);last=v;return under+=j?(X[j-1]-x)/Math.max(.55,v):0;});
  const shore=(x,d)=>{const mid=creek.line(x),w=creek.width(x);for(let q=w*.6;q<w+2.2;q+=.2)if(floor(mid+d*q,x)>step(x,mid+d*q)+.04)return q+.25;return w+1.2;},banks=X.map(x=>[shore(x,-1),shore(x,1)]);
  weave(b,NC,X.length-1,(i,j)=>{
    const x=X[j],f=i/NC*2-1,s=creek.line(x)+f*banks[j][f<0?0:1],y=step(x,s),slope=x>20?0:(step(x+.2,s)-step(x-.2,s))/.4,l=Math.hypot(slope,1);
    const white=x>20?0:clamp(slope*1.5)*.65+.30*clamp((step(x+1.1,s)-y)*.9),churn=Math.max(x>SILL?smooth((x-39.6)/4.4)*(1-.75*smooth((Math.abs(s-322)-1)/4)):0,x<SILL?smooth((x-27)/4.2)*(1-.75*smooth((Math.abs(s-321.6)-1.5)/3.5)):0);
    return {p:[center(s)+x,y,-s],n:[-slope/l,1/l,0],uv:[s-creek.line(x),time[j]],bed:[clamp(y-floor(s,x),0,3),.35+white,churn,0]};
  });
  const meshes=arrays.stones;
  if(meshes)for(const f of creek.falls)fall(b,meshes,{...f,h:B});
  // The water above each edge, for whoever looks down from the hill.
  for(const [x0,x1,s0,s1,h] of creek.above)weave(b,4,4,(i,j)=>{const s=mix(s0,s1,i/4),x=mix(x1,x0,j/4);return {p:[center(s)+x,B+h,-s],n:[0,1,0],uv:[s-s0,-(x-x0)/1.6],bed:[.7,.42,0,0]};});
  add(b,290,350,420,[250,384]);
  return {material};
}
