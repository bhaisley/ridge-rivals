// Everything loose in the air: dust and dirt off the tyres, falling leaves,
// spray where the falls land. One ring of particles whose paths are functions of
// time, so each is written once, when it is born, and drawn in a single call.
import * as T from 'three';
import {COMMON,SHADOW,GROUND} from './render/glsl.mjs';
import {base,center,noise,autumn,BRIDGE,HITS,LANE} from './course.mjs';
import {heading} from './race.mjs';
import {climate,creek,floor} from './land.mjs';
import {rng} from './plots.mjs';

const DUST=0,CLOD=1,LEAF=2,SPRAY=3,MAX=1100,STRIDE=16;
const VERTEX=COMMON+SHADOW+/* glsl */`
in vec4 iA;in vec4 iB;in vec4 iC;in vec4 iD; // place and birth | velocity and life | sizes, seed, opacity | colour, kind
out vec2 vP;out vec3 vW;out vec3 vN;out vec4 vK;flat out vec4 vD;
out float vS; // share of the sun: taken at the corners and the middle of a puff, so that no shadow edge cuts through it
vec3 spin(vec3 v,vec3 k,float a){float c=cos(a);return v*c+cross(k,v)*sin(a)+k*dot(k,v)*(1.-c);}
void main(){
  float t=uTime-iA.w,f=t/iB.w,kind=iD.w;vP=position.xy;vD=iD;vN=vec3(0.,1.,0.);
  if(t<0.||f>=1.){gl_Position=vec4(0.,0.,2.,1.);vW=vec3(0.);vK=vec4(0.);vS=0.;return;}
  vec3 p=iA.xyz,X=vec3(uViewM[0][0],uViewM[1][0],uViewM[2][0]),Y=vec3(uViewM[0][1],uViewM[1][1],uViewM[2][1]);
  vec3 wind=vec3(uWindV.x,0.,uWindV.y)*uWindV.z;float size=iC.x,a=iC.z*6.2831853;
  if(kind<.5){
    // Dust hangs in wisps, drawn out the way the wheel threw it: a card laid along that way and
    // turned to the eye, never thinner than the wisp is wide. It rests on the ground, not in it.
    p+=iB.xyz*(1.-exp(-2.8*t))/2.8+wind*t*.5;float wide=mix(iC.x,iC.y,pow(f,.62)),reach=wide*(1.9+1.6*iC.z)+.18;p.y+=t*.14+wide*.62;
    vec3 E=normalize(uEye.xyz-p),D=normalize(iB.xyz*vec3(1.,.6,1.)+vec3(1e-4,0.,0.)),S=normalize(cross(D,E)+vec3(1e-5)),U=cross(E,S),A=D*reach+U*wide*abs(dot(D,E));
    vec3 w=p+S*position.x*wide+A*position.y;vW=w;vN=A/wide;gl_Position=uVP*vec4(w,1.);vK=vec4(f,iC.z,iC.w,gl_Position.w);vS=.5*(rrShadowTap(w)+rrShadowTap(p));return;
  }else if(kind>2.5){
    float k=1.5;size=mix(iC.x,iC.y,sqrt(f));p+=iB.xyz*(1.-exp(-k*t))/k+wind*t*.6;p.y-=.10*t*t;a+=(iC.z-.5)*t*.7;
  }else if(kind<1.5){p+=iB.xyz*t;p.y-=4.9*t*t;a+=t*(iC.z-.5)*34.;}
  else{
    p+=(iB.xyz+wind*.7)*t+vec3(sin(t*1.9+a),.28*sin(t*3.7+a*3.),cos(t*1.5+a*2.))*.38;
    vec3 k=normalize(vec3(sin(a*3.),.35,cos(a*5.)));X=spin(vec3(1.,0.,0.),k,t*2.3+a);Y=spin(vec3(0.,0.,1.),k,t*2.3+a);a=0.;
    vN=cross(X,Y);
  }
  vec2 c=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*size;
  vec3 w=p+X*c.x+Y*c.y;vW=w;gl_Position=uVP*vec4(w,1.);vK=vec4(f,iC.z,iC.w,gl_Position.w);
  if(kind<1.5||kind>2.5)vN=normalize(uEye.xyz-w);
  // Mist takes its light from all around, not in the stripes that fall through the roof of the bridge.
  vS=kind<2.5?rrShadowTap(w):.25*(rrShadowTap(w)+rrShadowTap(w+vec3(.9,1.1,.5))+rrShadowTap(w-vec3(.7,-.6,1.1))+rrShadowTap(w+vec3(-.4,1.8,1.3)));
}`;
const FRAGMENT=COMMON+GROUND+/* glsl */`
in vec2 vP;in vec3 vW;in vec3 vN;in vec4 vK;in float vS;flat in vec4 vD;out vec4 o;uniform highp sampler2D uHalf;
void main(){
  float r=length(vP),kind=vD.w,f=vK.x,a=0.,room=texture(uHalf,gl_FragCoord.xy*uPort.zw).r-vK.w;
  vec3 V=normalize(uEye.xyz-vW),X=vec3(uViewM[0][0],uViewM[1][0],uViewM[2][0]),Y=vec3(uViewM[0][1],uViewM[1][1],uViewM[2][1]),c=vD.rgb,N=vN;
  float open=mix(.25,1.,rrGround(vW).r),seen=vS,glow=0.,wrap;
  if(kind<.5||kind>2.5){
    // Fine dust and mist pass most of the light on: brightest against the sun.
    float mu=dot(-V,uSun.xyz),haze=.6975/pow(1.3025-1.1*mu,1.5),n,d=1.-r*r;
    if(kind<.5){
      float aspect=length(vN);Y=vN/aspect;X=normalize(cross(Y,V));
      vec2 q=vec2(vP.x*1.25,vP.y*aspect*.55)+vK.y*vec2(37.,91.);
      q+=.75*(vec2(rrNoise(q*1.4+3.1+f*1.3),rrNoise(q.yx*1.4-7.7-f))-.5);n=rrFbm(q*1.3);
      // It tears as it spreads.
      a=smoothstep(0.,.6,d)*smoothstep(.42+.15*f,.86,n+.36*d-.08);
      a*=smoothstep(0.,.04,f)*exp(-2.6*f)*(1.-f)*vK.z*saturate(room/.3)*smoothstep(.6,2.4,vK.w)*mix(.42,1.,seen);open*=mix(.6,1.,seen);
    }else{
      vec2 q=vP*1.05+vK.y*41.+f*.4;q+=.6*(vec2(rrNoise(q*1.6+3.1),rrNoise(q.yx*1.6-7.7))-.5);n=rrFbm(q);
      a=d*d*smoothstep(.28,.80,n+.22*d)*smoothstep(0.,.16,f)*(1.-f)*(1.-f)*vK.z*saturate(room/2.2)*smoothstep(5.,24.,vK.w);
    }
    N=normalize(X*vP.x+Y*vP.y+V*(.45+n*.5));wrap=.16+.42*saturate(dot(N,uSun.xyz)*.5+.5);glow=haze*(kind<.5?.42:.62);
  }else if(kind<1.5){
    a=step(r+.34*rrNoise(vP*3.+vK.y*60.),.86)*step(0.,room);wrap=.55;
  }else{
    // A maple leaf: five lobes on a short stem.
    float t=atan(vP.x,vP.y),l=.34+.60*pow(abs(cos(t*2.5)),.75)*(.62+.38*cos(t*.5))+.05*cos(t*21.);
    a=max(smoothstep(l+.03,l-.03,r),step(abs(vP.x),.035)*step(vP.y,-.2)*step(-.98,vP.y))*step(0.,room)*smoothstep(0.,.05,f)*smoothstep(1.,.9,f)*smoothstep(1.3,2.6,vK.w);
    N=normalize(N);float nl=dot(N,uSun.xyz)*sign(dot(N,V));wrap=saturate(nl);glow=saturate(-nl)*.85;
    c*=.8+.35*rrNoise(vP*5.+vK.y*9.);
  }
  if(a<.004)discard;
  vec3 light=uSunC.rgb*seen*(wrap+glow)+rrIrradiance(N)*open;
  o=vec4(c/RRPI*light*a,a);
}`;

// Wood gives no dust: the bridge, the take-offs, and the landings of the jumps that nobody judges.
const boards=s=>s<3||s>BRIDGE[0]&&s<BRIDGE[1]||HITS.some(h=>s>h.s-h.ramp&&s<h.s+4||!h.judged&&s>h.s+h.flight-5&&s<h.s+h.flight+h.ramp);

export function createDust(kit) {
  const array=new Float32Array(MAX*STRIDE),b=new T.InstancedInterleavedBuffer(array,STRIDE,1).setUsage(T.DynamicDrawUsage),g=new T.InstancedBufferGeometry();
  for(let i=0;i<MAX;i++)array[i*STRIDE+3]=-1e4;
  g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
  ['iA','iB','iC','iD'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(b,4,i*4)));g.instanceCount=MAX;
  const {shared}=kit,material=new T.ShaderMaterial({name:'airborne',glslVersion:T.GLSL3,vertexShader:VERTEX,fragmentShader:FRAGMENT,defines:{RR_TAPS:'1'},
    uniforms:{uShadow:shared.uShadow,uGround:shared.uGround,uHalf:shared.uHalf},transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
    // Alpha in the target records what is left of the frame behind, so that
    // temporal smoothing trusts its history less where the air moves.
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
  const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;mesh.visible=false;kit.air.add(mesh);
  const r=rng(77),state=[0,1].map(()=>({dust:0,clod:0,leaf:0,at:null,up:false}));let head=0,fresh=0,last=-1e4,wet=0;
  function put(kind,x,y,z,t,vx,vy,vz,life,s0,s1,opacity,color) {
    array.set([x,y,z,t,vx,vy,vz,life,s0,s1,r(),opacity,color[0],color[1],color[2],kind],head*STRIDE);
    head=(head+1)%MAX;fresh=Math.min(MAX,fresh+1);last=Math.max(last,t+life);
  }
  const DRY=[.31,.205,.125],DAMP=[.215,.142,.088],WET=[.10,.066,.042],GOLD=[[.72,.30,.035],[.60,.13,.025],[.74,.44,.05],[.42,.075,.02],[.55,.36,.05]];
  // Where the falls land: place, half width, how far up the mist hangs, which way it drifts.
  const spots=creek.falls.flatMap(f=>f.streams.map(q=>{
    const c=Math.cos(f.face),d=Math.sin(f.face),w=q.w||2,drop=q.h-f.foot;
    return {x:center(f.s)+f.x+c*q.u+d*w,y:base(321)+f.foot,z:-f.s-d*q.u+c*w,ax:c,az:-d,nx:d,nz:c,half:q.b,rise:drop*.45,share:q.a*q.b*Math.min(1,drop/8)};
  })),all=spots.reduce((n,q)=>n+q.share,0);
  return {
    // place: the rider's root position. on: false while hidden or calm.
    rider(i,q,place,size,time,dt) {
      const S=state[i],s=q.s,th=heading(s),fx=Math.sin(th),fz=-Math.cos(th),deck=boards(s);
      if(!q.air&&q.speed>2&&!deck){
        const damp=climate(s,LANE*q.lane+q.x).moist,slide=Math.abs(q.steer)*26+q.brake*60*(q.speed>4);
        // It comes in gusts, as the ground changes from firm to loose.
        const loose=.45+1.1*noise(s*.55,LANE*q.lane+i*7);
        S.dust+=dt*(q.speed*4.6*loose+slide*1.5+300*q.impact)*(1-.66*damp);S.clod+=dt*(q.speed*.7+slide*.5+90*q.impact)*(.5+.8*damp);
        const x=place.x-fx*.6*size,y=place.y+.03,z=place.z-fz*.6*size,k=1-.45*damp,was=S.at&&Math.hypot(x-S.at[0],z-S.at[2])<2.5?S.at:[x,y,z];S.at=[x,y,z];
        const tone=DRY.map((v,j)=>v*(1-damp)+DAMP[j]*damp);
        for(;S.dust>=1;S.dust--){
          // Born anywhere along the way the tyre went since the last frame.
          const u=r(),h=r()*6.28,w=.35+.9*r()+1.9*q.impact*r(),v=q.speed*(.10+.24*r()),grow=1+q.impact*.6;
          put(DUST,x+(was[0]-x)*u+(r()-.5)*.09,y+(was[1]-y)*u+.03*r(),z+(was[2]-z)*u+(r()-.5)*.09,time-dt*u,fx*v+Math.cos(h)*w,.22+.75*r()+q.impact*.8,fz*v+Math.sin(h)*w,.5+.8*r(),.035+.04*r(),(.24+.36*r())*grow,(.19+.24*r())*k,tone);
        }
        for(;S.clod>=1;S.clod--){
          const h=r()*6.28,v=q.speed*(.35+.4*r()),w=.9*r();
          put(CLOD,x,y+.05,z,time,fx*v+Math.cos(h)*w,1.1+2.5*r(),fz*v+Math.sin(h)*w,.55+.3*r(),.006+.013*r()*r(),0,1,WET);
        }
      }else{S.dust=S.clod=0;S.at=null;}
      // Touching down throws up a ring of dust in one go: bigger after a long flight, thinner on wood and where the ground is damp.
      if(S.up&&!q.air&&q.airs?.length){
        const damp=climate(s,LANE*q.lane+q.x).moist,w=Math.min(1.5,.3+.5*q.airs.at(-1).air)*(deck?.5:1-.35*damp),tone=DRY.map((v,j)=>v*(1-damp)+DAMP[j]*damp);
        for(let n=Math.round(34*w);n>0;n--){
          const h=r()*6.28,u=(r()-.5)*1.5*size,v=(1.3+2.2*r())*w,go=q.speed*(.20+.30*r());
          put(DUST,place.x+fx*u+Math.cos(h)*.1,place.y+.03,place.z+fz*u+Math.sin(h)*.1,time-.03*r(),fx*go+Math.cos(h)*v,.25+.8*r()*w,fz*go+Math.sin(h)*v,.6+.7*r(),.05+.05*r(),(.34+.36*r())*(.6+.5*w),.20+.22*r(),tone);
        }
        if(!deck)for(let n=Math.round(16*w);n>0;n--){
          const h=r()*6.28,v=(1+1.8*r())*w,go=q.speed*(.3+.4*r());
          put(CLOD,place.x+fx*(r()-.5),place.y+.05,place.z+fz*(r()-.5),time,fx*go+Math.cos(h)*v,1.4+2.4*r()*w,fz*go+Math.sin(h)*v,.55+.3*r(),.006+.014*r()*r(),0,1,WET);
        }
      }
      S.up=!!q.air;
      const fall=autumn(s+14);
      if(fall>.02){
        S.leaf+=dt*fall*17;
        for(;S.leaf>=1;S.leaf--){
          const S_=s+5+33*r(),x=q.lane*LANE*.6+(r()*2-1)*12,X=center(S_)+x;
          put(LEAF,X,floor(S_,x)+2.2+7*r(),-S_,time-r()*.4,(r()-.5)*.5,-.75-.7*r(),(r()-.5)*.5,3.6+2*r(),.045+.045*r(),0,1,GOLD[Math.floor(r()*GOLD.length)]);
        }
      }
      if(i===0&&s>262&&s<350)for(wet+=dt*52;wet>=1;wet--){
        let n=r()*all,f=spots[0];for(const q of spots){f=q;n-=q.share;if(n<0)break;}
        const u=(r()+r()-1)*(f.half+.8),w=.4+1.6*r(),up=.2+f.rise*r()**2.2,v=.35+.9*r();
        put(SPRAY,f.x+f.ax*u+f.nx*w,f.y+up,f.z+f.az*u+f.nz*w,time,f.nx*v,.35+.7*r(),f.nz*v+(r()-.5)*.5,2.2+2.2*r(),.8+.7*r(),2.6+2.4*r(),.12+.10*r(),[.84,.88,.90]);
      }
    },
    flush(time) {
      mesh.visible=time<last;
      if(!fresh)return;
      const from=(head-fresh+MAX)%MAX,n=Math.min(fresh,MAX-from);b.clearUpdateRanges();
      b.addUpdateRange(from*STRIDE,n*STRIDE);if(fresh>n)b.addUpdateRange(0,(fresh-n)*STRIDE);b.needsUpdate=true;fresh=0;
    }};
}
