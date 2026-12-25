// Everything in the park that lives and moves: the cheering crowd, the gondola
// lift, hot-air balloons, birds, and boats on the lake. Motion happens in the
// vertex shaders from the clock alone, so nothing is uploaded per frame.
import * as T from 'three';
import {base,center,ground,lakeLevel,FINISH} from './course.mjs';
import * as Land from './land.mjs';

// Far from the trail the drawn hillside differs from the shared ground().
const floor=(s,x)=>(Math.abs(x)>17&&Land.floor||ground)(s,x);
const srgb=(hex,gain=1)=>{const c=new T.Color(hex);return [c.r*gain,c.g*gain,c.b*gain];};
function dice(seed) {let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,a|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
const rgb=(hex,gain=1)=>`vec3(${srgb(hex,gain).map(v=>v.toFixed(4)).join(',')})`;
const INK=rgb('#102039'),ICE=rgb('#f1f3ea'),LIME=rgb('#dcff26'),MINT=rgb('#00d9c8'),ORANGE=rgb('#ff571d');
const TURN=/* glsl */`vec3 rrTurn(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
`;

// ---------------------------------------------------------------- the crowd
// uRig per character: left arm (shoulder + offset, elbow + offset, two axes +
// swing), right arm, neck + hip height, tempo hop sway track, lag clap nod, and
// how far each joint sinks when its owner only watches.
// aRig per vertex: signed upper arm, forearm, head, share carried by the hips.
const RIG=12;
// Skin is marked by a middle value in the metalness channel.
const FLESH='float flesh=smoothstep(.22,.38,orm.b)*(1.-smoothstep(.62,.78,orm.b));s.metal=smoothstep(.72,.90,orm.b);';
const HATS=['#b9603a','#d3a04a','#46659a','#5a8460','#e2d6b8','#3f9690','#8f5872','#8f7d66'];
const CROWD={
  vertexHead:TURN+/* glsl */`uniform vec4 uRig[${RIG}];uniform float uGo;in vec4 aRig;in float aSoft;out vec3 vOne;
`,
  deform:/* glsl */`
  vec3 eye=was<.5?uEye.xyz:uEyeP.xyz,to=rrRotate(vec4(-iRot.xyz,iRot.w),eye-iPos.xyz);
  float h=fract(sin(dot(iPos.xz,vec2(12.9898,78.233)))*43758.5453),h2=fract(h*57.31),h3=fract(h*391.7),dist=length(to),near_=1.-smoothstep(14.,55.,dist);
  // People cheer in bursts of their own and watch in between; some hardly stop, some hardly start. All join in as a rider passes.
  float swell=sin(t*(.23+.19*h2)*uGo+h*41.)+.55*sin(t*.61*uGo+h2*17.),pass=1.-smoothstep(9.,24.,dist);
  float cheer=smoothstep(-.75,.75,swell*.75+h3*1.9-.75);cheer=mix(cheer,1.,pass*(.35+.65*h2));
  // One in four mostly watches, arms down, and only waves as the riders go by.
  float quiet=step(h3,.26)*(1.-pass);cheer*=1.-.9*quiet;
  float e=(.28+.72*cheer)*(.75+.25*near_)*(.8+.4*h2)*uGo,w=t*uRig[9].x*(.80+.36*h)*mix(.1,1.,uGo)+h*37.,a=sin(w)+.22*sin(w*2.3+h2*6.),b=sin(w-uRig[10].x-.5*h3),person=step(.02,aRig.w+abs(aRig.x)*2.);
  if(uRig[10].y>.5){a=1.-2.*abs(sin(w*.5));b=a;}
  if(aRig.w<.01&&aRig.y>0.){b=sin(w*2.7);person=0.;}
  vOne=vec3(aRig.z,1.-smoothstep(uRig[8].w-.12,uRig[8].w,p.y),h);
  // Flags, hair and scarf ends in the breeze.
  float f1=t*mix(1.,8.5,uGo)+h*20.+p.x*12.+p.y*4.;p.z+=aSoft*.034*sin(f1);n=normalize(n-vec3(aSoft*.34*cos(f1),aSoft*.10*cos(f1),0.)*n.z);
  int k=aRig.x<0.?0:4;float rest=1.-cheer*(k==0?.70+.30*h2:1.-.30*h2),ae=(uRig[k+1].w+uRig[k+3].w*b*e)*aRig.y,as_=(uRig[k].w+uRig[k+2].w*a*e)*abs(aRig.x);
  const vec3 ahead=vec3(0.,0.,-1.);float ds=k==0?uRig[11].x:uRig[11].z,de=k==0?uRig[11].y:uRig[11].w,down=quiet*step(.81,abs(ds));
  de=mix(de,sign(ds)*.50,down)*rest*aRig.y;ds=(ds+sign(ds)*1.18*down)*rest*abs(aRig.x);
  p=uRig[k+1].xyz+rrTurn(rrTurn(p-uRig[k+1].xyz,uRig[k+3].xyz,ae),ahead,de);n=rrTurn(rrTurn(n,uRig[k+3].xyz,ae),ahead,de);
  p=uRig[k].xyz+rrTurn(rrTurn(p-uRig[k].xyz,uRig[k+2].xyz,as_),ahead,ds);n=rrTurn(rrTurn(n,uRig[k+2].xyz,as_),ahead,ds);
  // Heads, and the upper bodies of people filming, follow whoever is watching from the trail.
  float yaw=clamp(atan(-to.x,-to.z),-1.15,1.15)*smoothstep(90.,45.,dist),up_=smoothstep(uRig[8].w-.06,uRig[8].w+.42,p.y)*step(.5,aRig.w),turn=(yaw*uRig[9].w+(.05*sin(w*.5+h2*9.)+.05*sin(t*.37*uGo+h3*20.))*(.4+e))*up_,look=yaw*(1.-uRig[9].w)*.82*aRig.z;
  p=uRig[8].xyz+rrTurn(rrTurn(p-uRig[8].xyz,vec3(1.,0.,0.),uRig[10].z*sin(w*.5+1.)*e*aRig.z),vec3(0.,1.,0.),look);n=rrTurn(n,vec3(0.,1.,0.),look);
  p=rrTurn(p,vec3(0.,1.,0.),turn);n=rrTurn(n,vec3(0.,1.,0.),turn);
  // Hop: up, and down into the knees. Only the keen ones leave the ground.
  float c1=fract(w*.15915494+h2),air=c1/.66,dip=c1<.66?0.:sin((c1-.66)/.34*3.14159),lift=c1<.66?4.*air*(1.-air):0.,spring=uRig[9].y*e*smoothstep(.35,.8,cheer);
  p.y+=spring*(lift*person-dip*.55*aRig.w);p.z-=spring*dip*1.3*aRig.w*(1.-aRig.w)*2.;
  // Weight from foot to foot, and nobody is quite as broad as the next.
  p.x+=(uRig[9].z*e*sin(w*.5+h*6.)+.012*sin(t*.31*uGo+h*50.))*p.y*aRig.w*person;p.xz*=mix(.94,1.07,h2);`,
  fragmentHead:/* glsl */`in vec3 vOne;
const vec3 HAT[8]=vec3[8](${HATS.map(c=>rgb(c,1.3)).join(',')});
`,
  surface:/* glsl */`
  ${FLESH}
  float dye=smoothstep(.3,.7,nt.b);
  s.albedo=tex.rgb*mix(vec3(1.),vOne.x>.5?HAT[int(fract(vOne.z*137.3)*7.99)]:vTint.rgb,dye);
  // Nobody shares a complexion or a pair of trousers either.
  s.albedo*=mix(vec3(1.),mix(vec3(.80,.72,.66),vec3(1.08,1.07,1.06),fract(vOne.z*91.7)),flesh);
  s.albedo*=mix(vec3(1.),mix(vec3(.60,.63,.70),vec3(1.28,1.17,1.02),fract(vOne.z*23.3)),vOne.y*(1.-flesh)*(1.-dye));
  float cloth=smoothstep(.5,.75,s.rough)*(1.-s.metal)*(1.-flesh);s.sheen=(s.albedo*.35+.02)*cloth;`,
  // They stand with their backs to the sun, at the edge of a wide, sunlit trail that throws warm light back at them.
  // Skin: sunlight creeps round the edge of the shadow, redder the further it gets.
  after:/* glsl */`
  indirect+=base*s.ao/RRPI*uSunC.rgb*vec3(.115,.095,.074)*(.62-.38*N.y)*mix(1.,1.5,flesh);
  if(flesh>.02){
    // The sun's own picture of a head is coarser than the head, so skin asks for its shadow a hand's breadth off the surface.
    float round_=mix(nl,dot(G,L),.55);vec3 reach=vec3(.24,.15,.11),soft=saturate((round_+reach)/((1.+reach)*(1.+reach)));
    direct=mix(direct,uSunC.rgb*s.shade*(round_>-.24?rrShadow(vWorld+G*.02+L*.075,G,gl_FragCoord.yx):0.)*soft*base/RRPI,flesh);
  }
`
};
// name: jacket colours it can wear. Earth, forest and denim, with a few bright raincoats for the children.
const CAST={
  dad:['#b75e3a','#53785a','#4a6592','#cda157','#9f5342'],mum:['#489791','#a05969','#e0d6bc','#c5774a','#7396b2'],grandpa:['#b95944','#638865','#5c769a','#c29d5d'],
  grandma:['#926787','#9ba97a','#6e919d','#cbae7d','#b16d5a'],film:['#d2a54f','#e5dcc6','#a05650','#689eaa','#707f5c'],foam:['#537d5b','#8b959c','#4e6898','#af5643'],
  kidflag:['#e8b84c','#cb5542','#45a1a1','#e28047'],kidhelmet:['#5b84a6','#cf6f43','#4b9a8c','#d6ad52'],hiker:['#bb774a','#7f926d','#5f899f','#ae5446'],dogwalker:['#457b8b','#99596c','#809466','#dacbaa']
};
const names=Object.keys(CAST);
// Families and friends: who, metres down the trail, metres behind the front. Children stand where they can see.
const GROUPS=[
  [['dad',0,.78],['kidflag',.42,.02],['mum',.92,.66]],
  [['foam',0,.72],['film',.86,.42],['hiker',1.66,.92]],
  [['grandma',0,.40],['grandpa',.74,.62],['kidhelmet',1.34,.06]],
  [['dogwalker',0,.46],['dad',.98,1.0]],
  [['kidhelmet',.10,0],['mum',.70,.56],['kidflag',1.24,.08],['grandpa',1.52,.98],['foam',2.26,.80]],
  [['film',0,.36],['hiker',.80,.88]],
  [['kidflag',.05,.05],['grandma',.62,.46],['dad',1.30,.90],['kidhelmet',1.60,.02]],
  [['mum',0,.30],['dogwalker',.95,.80],['film',2.0,.50],['grandpa',2.66,.86]],
];
// The lowest ground under both feet, so nobody floats on a slope.
const foothold=(s,x)=>Math.min(Land.floor(s,x),Land.floor(s-.1,x-.1),Land.floor(s-.1,x+.1),Land.floor(s+.1,x-.1),Land.floor(s+.1,x+.1))-.008;

function spots() {
  const out=[],rand=dice(4711);
  // Neighbours wear different colours, and the same coat on the same person is never close by.
  const hue=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),away=(v,s,x)=>Math.hypot(v.s-s,v.at-x);
  const apart=(s,x,name,k)=>out.reduce((m,v)=>v.name===name&&v.k===k?Math.min(m,away(v,s,x)):m,14);
  const unlike=(s,x,c)=>out.reduce((m,v)=>away(v,s,x)<2.6?Math.min(m,Math.hypot(...hue(c).map((h,i)=>h-hue(CAST[v.name][v.k])[i]))+.08*away(v,s,x)):m,.6);
  function put(name,s,x,turn=0,up=0) {
    const colours=CAST[name],child=name.startsWith('kid'),X=center(s)+x,k=colours.map((c,i)=>[1.7*unlike(s,x,c)+apart(s,x,name,i)/18+.12*rand(),i]).sort((a,b)=>b[0]-a[0])[0][1];
    // Everyone looks back up the trail, towards the riders coming down.
    out.push({name,s,at:x,k,x:X,y:foothold(s,x)+up,z:-s,size:child?.92+.15*rand():.95+.09*rand(),yaw:Math.atan2(X-center(s-7),-7)+turn+(rand()-.5)*.62,tint:srgb(colours[k],1.36)});
  }
  for(const d of [-1,1]) {
    // Finish: groups lean on the barriers wherever a feather flag leaves room, with air between one family and the next.
    const room=d<0?[[-24.4,-14.2,[1,4,3,6]],[-12.3,-4.2,[7,0,2]]]:[[-22.3,-17.1,[4,3]],[-15.3,-10.7,[0,2]],[-8.8,-4.1,[7,5]]];
    for(const [from,end,list] of room){
      const gap=(end-from-list.reduce((n,i)=>n+GROUPS[i].at(-1)[1],0))/(list.length+1);let s=FINISH+from+gap;
      for(const i of list){
        const wide=GROUPS[i].at(-1)[1];
        for(const [n,a,b] of GROUPS[i]){
          let q=s+a+(rand()-.5)*.14,x=7.60+b*1.16+(rand()-.5)*.10;
          // The poles that carry the pennants.
          for(const p of [FINISH-23.4,FINISH-11.8])if(Math.abs(q-p)<.42&&Math.abs(x-8.16)<.42)x=x<8.16?7.72:8.60;
          put(n,q,d*x,(a-wide/2)*-.10);
        }
        s+=wide+gap;
      }
    }
    // Start, the judged jumps and the village get small groups, in twos and threes.
    const group=(s,x,list)=>list.forEach(([n,a,b])=>put(n,s+a,d*(x+b)));
    // At the start they look over the rails between the big flags and the arch, where the countdown shows them.
    group(0,8,d<0?[['mum',2.55,-.05],['kidflag',3.2,-.36],['dad',5.2,.30],['foam',5.0,1.12],['hiker',9.5,.42],['film',10.4,-.12],['kidhelmet',11.1,-.40]]:[['grandma',1.95,-.18],['grandpa',2.35,.52],['kidhelmet',2.85,-.34],['hiker',5.35,2.45],['film',5.95,1.85]]);
    // Beside each big landing: some lean on the rail (signs.mjs), the others have spread a blanket by a log (timber.mjs).
    // The second landing makes do with five characters for both sides: each one that is in view costs draw calls.
    group(272,10.35,d<0?[['grandma',-8.7,.02],['grandpa',-7.95,.10],['hiker',-3.3,.12],['mum',-14.75,-.05],['kidflag',-15.45,.35]]:[['foam',-7.6,.62],['film',-6.75,.48],['dogwalker',-4.4,.78],['dad',-17.75,.95],['kidhelmet',-17.1,.35]]);
    group(839,10.35,d>0?[['grandma',-8.7,.02],['grandpa',-7.95,.10],['foam',-3.3,.12],['dad',-14.75,-.05],['kidhelmet',-15.45,.35]]:[['foam',-7.6,.18],['dad',-6.75,.02],['grandma',-4.4,.35],['grandpa',-17.75,.95],['kidhelmet',-17.1,.35]]);
  }
  // Behind the barriers that close the trail: two families, some of them on a plank, and a clear view of the podium between them.
  for(const [n,s,x,up] of [['dad',28.05,-6.05,1],['kidflag',28.0,-5.35,1],['mum',27.1,-4.85],['hiker',28.1,-3.55,1],['kidhelmet',27.0,-3.0],['film',27.05,2.65],['foam',28.05,3.6,1],['grandpa',28.1,4.4,1],['grandma',27.15,5.15],['kidhelmet',28.0,5.9,1]])put(n,FINISH+s,x,0,up?.44:0);
  // Up on the bank above the boathouse track, and down on the lakeside meadow.
  for(const [n,s,x] of [['grandma',883.3,-10.2],['grandpa',884.1,-10.55],['kidhelmet',885.0,-9.95],['dogwalker',887.4,-10.5],['film',975.4,-10.7],['dad',976.2,-10.35],['kidflag',976.9,-9.8],['mum',977.7,-10.3],['foam',980.0,-10.5]])put(n,s,x);
  return out;
}
function crowd(kit,meshes,maps,items,{to=[17,42,260],lod,go}={}) {
  const root=kit.surface({name:'crowd',...maps,metalness:1,scatter:true,sheen:0x202428,sheenRoughness:.55,uniforms:{uRig:{value:Array.from({length:RIG},()=>new T.Vector4())},uGo:go},...CROWD});
  for(const name of names){
    const mine=items.filter(v=>v.name===name);if(!mine.length)continue;
    const r=meshes[name+'_0'].userData.rig,rig=Array.from({length:RIG},(_,i)=>new T.Vector4(...[0,1,2,3].map(j=>r[i*4+j]||0)));
    const material=kit.surface.variant(root,{uRig:{value:rig},uGo:go});
    const lods=(lod===undefined?[0,1,2]:[lod]).map((l,i)=>({geometry:meshes[name+'_'+l],material,to:lod===undefined?to[i]:400}));
    kit.scatter.add({name:'crowd-'+name,lods,items:mine,radius:1.7,cast:lod===undefined?[1,1,2,null]:[0,0,0,null]});
  }
}

// ------------------------------------------------------------ the gondola lift
// Three lines cross the trail. Heights are metres above base(s), x is metres
// right of the trail; ropes hang in gentle parabolas from tower to tower.
export const LIFT=[56,296,863];
const GAUGE=2.9,SPACING=36,SPEED=2.4,REACH=258,END=322,PARTS=6;
const OUT=[[-150,26],[140,24]],LINES=LIFT.map((s,i)=>{
  const over=(x,h)=>[x,floor(s,x)-base(s)+h],mid=[[-31,18.5],[31,21.42]];
  // The middle line climbs over the wooded shoulder beside the bridge.
  const right=i===1?[over(78,17),over(162,30)]:[over(...OUT[1])],left=[over(OUT[0][0]-i*3,OUT[0][1])];
  // Both ends run down into the trees.
  const list=[over(-END,2),...left,...mid,...right,over(END,2)];while(list.length<=PARTS)list.push([END+list.length*50,list[list.length-1][1]]);
  return list;
});
const SPANS=LINES.flatMap(l=>l.slice(0,PARTS).map((a,i)=>new T.Vector4(a[0],a[1],l[i+1][0],l[i+1][1])));
// The scatter tint carries placement here, not colour.
const PLAIN='s.albedo=tex.rgb;';
const cable=(i,x)=>{const l=LINES[i];let k=0;while(k<PARTS-1&&x>=l[k+1][0])k++;const [xa,ya]=l[k],[xb,yb]=l[k+1];return ya+(yb-ya)*(x-xa)/(xb-xa)-.001*(x-xa)*(xb-x);};
const CABLE=/* glsl */`uniform vec4 uSpan[${LIFT.length*PARTS}];
float rrCable(float line,float x){
  int k=int(line+.5)*${PARTS},i=0;while(i<${PARTS-1}&&x>=uSpan[k+i].z)i++;
  vec4 q=uSpan[k+i];return mix(q.y,q.w,(x-q.x)/(q.z-q.x))-.001*(x-q.x)*(q.z-x);
}
`;
function lift(kit,meshes,maps,go) {
  const uniforms={uSpan:{value:SPANS},uGo:go};
  // Cabins: every slot carries whichever cabin is passing, one spacing at a
  // time, so culling and detail work as for anything that stands still.
  const cabin=kit.surface({name:'cabin',...maps,scatter:true,clearcoat:1,clearcoatRoughness:.06,uniforms,
    vertexHead:CABLE+/* glsl */`uniform float uGo;in vec2 aKind;out vec3 vKind;
`,
    deform:/* glsl */`
  float run=t*${SPEED}*uGo+iTint.z*11.,off=mod(run,${SPACING}.),x0=iTint.x,id=floor(x0*iTint.y/${SPACING}.+.5)-floor(run/${SPACING}.)+iTint.z*4.+iTint.y;
  float h=fract(sin(id*12.9898)*43758.5453);
  if(aKind.y>.5&&(aKind.y<1.5?h<.3:h>.55&&h<.8))p=vec3(0.,-2.4,0.);
  float a=(.026*sin(t*1.5+id*2.1)+.012*sin(t*2.3+id))*uGo,c=cos(a),e=sin(a);p.yz=vec2(c*p.y-e*p.z,e*p.y+c*p.z);n.yz=vec2(c*n.y-e*n.z,e*n.y+c*n.z);
  p.x+=off;p.y+=rrCable(iTint.z,x0+iTint.y*off)-rrCable(iTint.z,x0);vKind=vec3(aKind.x,mod(id,3.),h);`,
    fragmentHead:/* glsl */`in vec3 vKind;
`,
    surface:/* glsl */`
  float m=smoothstep(.3,.7,nt.b),liv=floor(vKind.y+.5);vec3 paint=liv<.5?${ORANGE}:liv<1.5?${INK}*1.5+.006:${ICE};
  s.albedo=tex.rgb*mix(vec3(1.),paint*1.33,m);
  if(liv>1.5&&vKind.x>1.5)s.albedo=mix(s.albedo,${INK},(1.-m)*smoothstep(.45,.7,tex.g));
  s.coat=step(.5,vKind.x)*m;
  if(vKind.x>.5&&vKind.x<1.5&&orm.g<.2){
    // Tinted glass. Look through it: benches, passengers, and the far windows.
    vec3 q=vLocal-vec3(0.,-2.63,0.),d=-V;d.xz*=vTint.y;d+=vec3(1e-4);
    vec3 box=vec3(1.02,.99,.93),k=(sign(d)*box-q)/d;float far=min(k.x,min(k.y,k.z));vec3 e=q+d*far;
    float open=step(far,min(k.x,k.z)+1e-4)*step(-.37,e.y)*step(e.y,.84);
    float post=step(k.z,k.x)*step(.80,abs(e.x))+step(k.x,k.z)*step(.74,abs(e.z));
    vec3 inside=mix(vec3(.008,.010,.014),rrRadiance(-V,.05)*vec3(.24,.34,.40),open*(1.-min(post,1.)));
    // Two benches along the end walls, four seats each, some of them taken.
    for(int i=0;i<2;i++){
      float at=(i==0?.62:-.62)*sign(d.x),r=(at-q.x)/d.x;if(r<=0.||r>far)continue;
      vec3 w=q+d*r;float seat=clamp(floor((w.z+.92)/.46),0.,3.),z=w.z+.92-seat*.46-.23,who=fract(sin((seat+at*7.+vKind.z*91.)*78.233)*43758.5453),tall=.20+who*.10;
      float head=length(vec2(z*1.12,w.y-tall))-.105,coat=length(vec2(max(abs(z)-.085,0.),max(w.y-tall+.26,0.)))-.105,back=w.y+.30;
      float taken=step(.35,who),shape=min(back,mix(1.,min(head,coat),taken));
      inside=mix(inside,mix(vec3(.010,.011,.014),mix(vec3(.024,.010,.006),vec3(.006,.013,.020),step(.65,who)),step(coat,head)*step(coat,back)*taken),smoothstep(.012,-.012,shape));
    }
    s.albedo=vec3(.010,.013,.016);s.rough=.045;s.f0=.055;s.glow+=inside*(1.-.9*pow(1.-saturate(dot(N,V)),4.));
  }`});
  const slots=[];
  for(const [i,s] of LIFT.entries())for(const d of [1,-1])for(let k=-7;k<=7;k++){
    const x=k*SPACING;if(d>0?x+SPACING>REACH:x-SPACING<-REACH)continue;
    slots.push({x:center(s)+x,y:base(s)+cable(i,x),z:-s+d*GAUGE,size:1,yaw:d>0?0:Math.PI,tint:[x,d,i]});
  }
  kit.scatter.add({name:'cabin',items:slots,radius:42,cast:[1,1,1,null],lods:[{geometry:meshes.cabin_0,material:cabin,to:58},{geometry:meshes.cabin_1,material:cabin,to:420}]});
  // Towers stretch from the rope to whatever ground they stand on.
  const tower=kit.surface({name:'lift-tower',...maps,scatter:true,vertexHead:'in float aPart;\n',deform:/* glsl */`
  if(aPart>1.5)p.y+=25.-iTint.x;else if(aPart>.5){float k=(-2.6-p.y)/22.4;p.y=-2.6-k*(iTint.x-2.6);p.xz*=1.+.30*k;}`,surface:PLAIN});
  const towers=LIFT.flatMap((s,i)=>LINES[i].filter(([x])=>Math.abs(x)<REACH).map(([x,y])=>({x:center(s)+x,y:base(s)+y,z:-s,size:1,yaw:0,tint:[base(s)+y-floor(s,x)+.12,0,0]})));
  kit.scatter.add({name:'lift-tower',items:towers,radius:34,cast:[0,1,1,1],lods:[{geometry:meshes.tower_0,material:tower,to:75},{geometry:meshes.tower_1,material:tower,to:560}]});
  // Ropes: never thinner on screen than a line that stays steady.
  const rope=kit.surface({name:'lift-rope',scatter:true,color:0x2f3338,roughness:.62,metalness:0,uniforms,surface:'s.albedo=uTint.rgb;',vertexHead:CABLE,deform:/* glsl */`
  vec3 eye=was<.5?uEye.xyz:uEyeP.xyz;float y=rrCable(iTint.z,p.x),e=1.,slope=(rrCable(iTint.z,p.x+e)-y)/e,dist=length(eye-iPos.xyz-vec3(p.x,y,p.z)),r=max(.027,dist*mix(.00090,.00078,smoothstep(120.,320.,dist)));
  p.y=y+n.y*r;p.z+=n.z*r;p.x-=n.y*slope*r;`});
  kit.scatter.add({name:'lift-rope',radius:330,cast:null,items:LIFT.map((s,i)=>({x:center(s),y:base(s),z:-s,size:1,yaw:0,tint:[0,0,i]})),lods:[{geometry:ropes(),material:rope,to:560}]});
}
// Two ropes laid flat along x; the shader hangs them.
function ropes() {
  const xs=[];for(let x=-END;x<=END;x+=Math.abs(x)<36?3.5:9.5)xs.push(x);
  const n=xs.length,m=5,p=[],nm=[],idx=[];
  for(const z of [-GAUGE,GAUGE])for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=j/m*Math.PI*2;p.push(xs[i],0,z);nm.push(0,Math.sin(a),Math.cos(a));}
  for(let r=0;r<2;r++)for(let i=0;i<n-1;i++)for(let j=0;j<m;j++){const o=r*n*m,a=o+i*m+j,b=o+i*m+(j+1)%m,c=a+m,d=b+m;idx.push(a,c,b,b,c,d);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nm,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(idx);return g;
}

// ---------------------------------------------------------- clothes in fixed colours
const PEOPLE=/* glsl */`vec3 rrCoatOf(float k){
  return k<6.5?${rgb('#a04a24',1.36)}:k<7.5?${rgb('#c98f2c',1.36)}:k<8.5?${rgb('#2c7470',1.36)}:k<9.5?${rgb('#2b4163',1.36)}:k<10.5?${rgb('#b23d2c',1.36)}:k<11.5?${rgb('#d0a030',1.36)}:vec3(1.);
}
`;
// ------------------------------------------------------------------- balloons
// iTint: pattern, phase, how far it drifts.
function balloons(kit,meshes,maps,go,items) {
  const material=kit.surface({name:'balloon',...maps,scatter:true,leaf:{color:0xffffff,strength:.0},sheen:0x181818,uniforms:{uGo:go},
    vertexHead:/* glsl */`uniform float uGo;in vec3 aArt;out vec4 vArt;
`,
    deform:/* glsl */`
  float ph=iTint.y*6.2832,fire=smoothstep(.62,.80,sin(t*.42+ph*3.))*uGo;
  if(aArt.z>3.5&&aArt.z<4.5){float y=p.y+.46;p.y=-.46+y*fire*(.9+.18*sin(t*31.+p.x*20.));p.xz=mix(vec2(sign(p.x)*.17,0.),p.xz,fire);}
  if(aArt.z<.5)p.xz*=1.+.006*sin(t*.9+p.y*.8+ph)*uGo;
  float a=iTint.x<.5?.32*sin(t*.10+ph):t*.055*mix(.2,1.,uGo)+ph,c=cos(a),e=sin(a);
  p.xz=vec2(c*p.x+e*p.z,c*p.z-e*p.x);n.xz=vec2(c*n.x+e*n.z,c*n.z-e*n.x);
  float lean=.016*sin(t*.31+ph)*uGo;p.x+=(p.y-3.)*lean;
  p.y+=.89*sin(t*.23+ph)*uGo;p.x+=iTint.z*sin(t*.011+ph)*uGo;p.z+=iTint.z*.5*sin(t*.008+ph*2.)*uGo;
  vArt=vec4(aArt,fire);`,
    fragmentHead:PEOPLE+/* glsl */`in vec4 vArt;
float rrTri(float x){return abs(fract(x)*2.-1.);}
vec3 rrCloth(float id,float g,float h,vec3 q,float kind){
  const vec3 cream=${rgb('#fff1d8')},ink=${rgb('#14233f')};
  float f=fwidth(h)+1e-4,k=floor(g);
  #define UNDER(line) smoothstep((line)+f,(line)-f,h)
  if(id<.5){
    // A corgi. The painted face looks up the trail; the back is plain fur.
    const vec3 fur=${rgb('#e8832a')},pale=${rgb('#fff4e2')};
    if(kind>.5)return kind>1.5?mix(fur,${rgb('#f6b3a4')},smoothstep(1.,.86,length(vec2(g/.70,(h-.42)/.40)))):fur;
    vec2 uv=vec2(q.x/10.9+.5,q.y/13.2);if(q.z>0.)return textureGrad(uMap,(vec2(1409.,1270.)+clamp(uv,.004,.996)*512.)/2048.,dFdx(q.xy)*vec2(.0229,.0189),dFdy(q.xy)*vec2(.0229,.0189)).rgb;
    float edge=smoothstep(6.75,6.6,q.y+.25*sin(g*3.14159));return mix(fur,pale,edge);
  }
  if(id<1.5){
    // Sunburst over rolling waves.
    vec3 c=mod(k,4.)<2.?${rgb('#ffc42e')}:${rgb('#ff5f2e')};c=mix(c,cream,1.-UNDER(.90));
    float w1=.36+.035*sin(g*1.0472),w2=.265+.030*sin(g*1.5708+1.),w3=.165+.026*sin(g*1.0472+2.);
    c=mix(c,cream,UNDER(w1+.026));c=mix(c,${rgb('#19b7a6')},UNDER(w1));c=mix(c,${rgb('#0e7f8c')},UNDER(w2));return mix(c,ink,UNDER(w3));
  }
  if(id<2.5){
    // Ridge behind ridge, under an evening sky.
    float p=floor(h*13.)/13.;vec3 c=mix(${rgb('#ffcf8a')},${rgb('#4aa3d8')},smoothstep(.46,.66,p));c=mix(c,${rgb('#1d4f96')},smoothstep(.62,.92,p));
    float d=length(vec2((mod(g+1.,12.)-6.)*1.32,(h-.645)*18.));c=mix(c,${rgb('#fff0a8')},smoothstep(1.75,1.70,d));
    float r1=.44+.115*rrTri(g/6.+.13)+.045*rrTri(g/2.4+.4),r2=.35+.075*rrTri(g/4.8+.31)+.035*rrTri(g/2.+.1),r3=.24+.055*rrTri(g/8.+.6)+.020*rrTri(g*1.5);
    c=mix(c,${rgb('#6f9cc6')},UNDER(r1));c=mix(c,vec3(.90,.92,.92),UNDER(r1)*(1.-UNDER(r1-.050-.030*rrTri(g*.75))));
    c=mix(c,${rgb('#33679a')},UNDER(r2));c=mix(c,${rgb('#1c6a55')},UNDER(r3));return mix(c,${rgb('#0f3b3a')},UNDER(.145+.018*rrTri(g*2.)));
  }
  float j=id<3.5?mod(k+floor(h*11.),6.):id<4.5?mod(k,4.):mod(abs(mod(k,8.)-3.5)+floor(h*12.),6.);
  vec3 c=id<3.5?(j<2.?${MINT}*.85:j<3.?cream:j<5.?ink:cream):id<4.5?(j<2.?${rgb('#d8332b')}:cream):(j<2.?${rgb('#6a3fa0')}:j<4.?${rgb('#f3a51e')}:${rgb('#e84a6f')});
  c=mix(c,id<3.5?${LIME}*.85:ink,1.-UNDER(.90));return mix(c,ink,UNDER(.10));
}
`,
    surface:/* glsl */`
  ${FLESH}float kind=floor(vArt.z+.5),id=floor(vTint.x+.5),m=smoothstep(.3,.7,nt.b);s.albedo=tex.rgb;s.back=vec3(0.);
  if(kind<2.5){
    vec3 c=rrCloth(id,vArt.x,vArt.y,vLocal,kind);s.albedo=c*tex.rgb*1.06*mix(1.,.62,m);if(kind<.5)s.normal=normalize(mix(G,s.normal,.85));
    // Sunlight fills the envelope: the far side glows, seams stay dark.
    float back=saturate(-dot(G,uSun.xyz));s.glow+=s.albedo*s.albedo*uSunC.rgb*(.040+.15*back)*(1.-.75*m);
    s.glow+=${rgb('#ff8a2a')}*s.albedo*vArt.w*exp(-vArt.y*5.)*1.6;
  }else if(kind<4.5&&kind>3.5){s.glow+=mix(${rgb('#ffd27a')}*9.,${rgb('#ff6a1a')}*5.,saturate((vLocal.y+.2)*.7));s.albedo=vec3(0.);}
  else if(kind<5.5&&kind>4.5)s.albedo=tex.rgb*mix(vec3(1.),id<.5?${rgb('#e8832a',1.3)}:${rgb('#d9412c',1.3)},m);
  else if(kind>5.5)s.albedo=tex.rgb*mix(vec3(1.),rrCoatOf(kind),m);`});
  const near=items.filter(v=>v.pattern),dogs=items.filter(v=>!v.pattern),set=(name,list)=>list.length&&kit.scatter.add({name:'balloon-'+name,radius:16,cast:[1,1,1,1],sized:true,
    items:list.map(({x,y,z,size=1,pattern=0,phase=0,drift=0})=>({x,y,z,size,yaw:0,tint:[pattern,phase,drift]})),
    lods:[{geometry:meshes[name+'_0'],material,to:95},{geometry:meshes[name+'_1'],material,to:1600}]});
  set('balloon',near);set('corgi',dogs);
}
const sky=()=>{
  const at=(s,x,h,pattern,phase,size=1)=>({x:center(s)+x,y:base(s)+h+3,z:-s,pattern,phase,size});
  return [at(447,27,14,1,.13),at(499,-26,20,2,.55),at(550,17,11,0,.0),
    {x:-330,y:12,z:-620,pattern:3,phase:.3,size:1.6,drift:22},{x:420,y:-18,z:-900,pattern:4,phase:.7,size:1.6,drift:26},{x:-190,y:26,z:-1420,pattern:5,phase:.9,size:1.7,drift:30}];
};

// ---------------------------------------------------------------------- birds
// iTint: place in the flock, radius of the circle, height.
function birds(kit,meshes,maps,go,close) {
  const make=(name,raven)=>kit.surface({name,...maps,scatter:true,side:T.DoubleSide,uniforms:{uGo:go},surface:PLAIN,vertexHead:TURN+'uniform float uGo;\n',deform:/* glsl */`
  float ph=iTint.x,R=iTint.y,go=mix(.25,1.,uGo),T1=t*go,w=T1*${raven?'7.5':'9.'}/R+ph*6.2832+.4*sin(T1*.13+ph*21.);
  float fl=smoothstep(-.35,.45,sin(T1*${raven?'.45':'.31'}+ph*43.)),b=T1*${raven?'8.5':'10.5'}+ph*60.,x=abs(p.x),sx=sign(p.x);
  // Two joints: the outer wing follows the inner one late.
  float a1=.16+fl*.62*sin(b),a2=-.10+fl*.70*sin(b-1.1),j=.36,xi=min(x,j),xo=max(x-j,0.);
  p.x=sx*(xi*cos(a1)+xo*cos(a1+a2));p.y+=xi*sin(a1)+xo*sin(a1+a2)-fl*.05*sin(b);p.z+=xo*.18*(1.-fl);
  float na=x<j?a1:a1+a2;n=normalize(vec3(n.x*cos(na)-sx*n.y*sin(na),n.y*cos(na)+sx*n.x*sin(na),n.z));
  float bank=.42+.10*sin(T1*.5+ph*9.);p=rrTurn(p,vec3(0.,0.,1.),-bank);n=rrTurn(n,vec3(0.,0.,1.),-bank);
  // Fly clockwise seen from above, nose along the circle.
  float c=cos(w),e=sin(w),r=R*(1.+.16*sin(T1*.17+ph*31.));vec3 f=vec3(-e,0.,c),q=vec3(f.z,0.,-f.x)*-1.;
  p=q*p.x+vec3(0.,p.y,0.)-f*p.z+vec3(c*r,iTint.z+1.6*sin(T1*.37+ph*17.),e*r);n=q*n.x+vec3(0.,n.y,0.)-f*n.z;`});
  const flock=(name,x,y,z,n,R,H,seed)=>{const r=dice(seed);return Array.from({length:n},(_,i)=>({x,y,z,size:1,yaw:0,tint:[(i*.618)%1*.45+r()*.12,R*(.62+.6*r()),(r()-.5)*H]}));};
  const valley=close?flock('gull',0,3,0,7,5,2,3):[...flock('gull',center(150)-40,base(150)+13,-150,13,22,8,3),...flock('gull',center(585)+42,base(585)+18,-585,9,19,7,5),...flock('gull',center(930)-34,lakeLevel()+17,-930,11,19,7,8)];
  const pair=close?[{x:0,y:2,z:0,size:1,yaw:0,tint:[.1,3,0]}]:[{x:center(321)-3,y:base(321)+8,z:-321,size:1,yaw:0,tint:[.10,13,0]},{x:center(321)-3,y:base(321)+8.5,z:-321,size:1,yaw:0,tint:[.24,15,1]}];
  kit.scatter.add({name:'gull',radius:34,cast:null,items:valley,lods:[{geometry:meshes.gull,material:make('gull',false),to:460}]});
  kit.scatter.add({name:'raven',radius:20,cast:[0,0,null,null],items:pair,lods:[{geometry:meshes.raven,material:make('raven',true),to:200}]});
}

// ---------------------------------------------------------------------- boats
// iTint: phase, sail colour, 1 for the rowing boat.
function boats(kit,meshes,maps,go,at) {
  const [X,Y,Z]=at||[center(933)-32.5,lakeLevel(),-936];
  const material=kit.surface({name:'boat',...maps,scatter:true,side:T.DoubleSide,uniforms:{uGo:go},vertexHead:TURN+'uniform float uGo;in float aKind;out float vKind;\n',deform:/* glsl */`
  float ph=iTint.x*6.2832,row=iTint.z,g=uGo;vKind=aKind;
  if(aKind>4.5&&aKind<6.5){vec3 o=vec3(aKind<5.5?-.655:.655,.46,-.18);float a=(.05*sin(t*.9+ph)+.02*sin(t*1.7))*g;p=o+rrTurn(p-o,vec3(0.,0.,1.),a*sign(o.x));}
  if(aKind>3.5&&aKind<4.5){float f=(.5+.5*sin(t*2.1+p.y*1.3+p.z*2.))*g;p.x+=.022*f*smoothstep(1.2,3.,p.y);}
  // Rock about the waterline, heel to the breeze, ride the swell.
  float roll=(row>.5?.045:.035)*sin(t*1.15+ph)*g-(row>.5?0.:.085+.02*sin(t*.37+ph)),pitch=.022*sin(t*.93+ph*1.7)*g;
  p=rrTurn(rrTurn(p,vec3(0.,0.,1.),roll),vec3(1.,0.,0.),pitch);n=rrTurn(rrTurn(n,vec3(0.,0.,1.),roll),vec3(1.,0.,0.),pitch);
  float w=ph+t*(row>.5?.010:.034)*mix(.1,1.,g),c=cos(w),e=sin(w);vec2 r=row>.5?vec2(2.5,4.):vec2(6.,17.);
  vec2 d=normalize(vec2(-r.x*e,r.y*c));vec3 f=vec3(d.x,0.,d.y),q=vec3(-f.z,0.,f.x);
  p=q*p.x+vec3(0.,p.y+.035*sin(t*.8+ph*2.)*g,0.)-f*p.z+vec3(r.x*c,0.,r.y*e);n=normalize(q*n.x+vec3(0.,n.y,0.)-f*n.z);`,
    fragmentHead:PEOPLE+'in float vKind;\n',surface:/* glsl */`
  ${FLESH}float m=smoothstep(.3,.7,nt.b);vec3 dye=vKind>6.5?rrCoatOf(vKind):vTint.y<.5?${ORANGE}*1.25:${MINT}*1.05;s.albedo=tex.rgb*mix(vec3(1.),dye,m);
  if(vKind>3.5&&vKind<4.5)s.glow+=s.albedo*uSunC.rgb*.16*saturate(-dot(G,uSun.xyz));`});
  const put=(name,items)=>kit.scatter.add({name,radius:at?6:24,cast:[0,0,0,null],items,lods:[{geometry:meshes[name],material,to:420}]});
  put('dinghy',[{x:X,y:Y,z:Z,size:1,yaw:0,tint:[.02,0,0]},{x:X,y:Y,z:Z,size:1,yaw:0,tint:[.56,1,0]}]);put('rowboat',[{x:X+7,y:Y,z:Z+22,size:1,yaw:0,tint:[.15,0,1]}]);
}

const load=async kit=>{const [{meshes},maps]=await Promise.all([kit.assets.pack('models/life.rrm'),kit.assets.maps('textures/life/life')]);return [meshes,maps];};
export async function createLife(kit) {
  const [meshes,maps]=await load(kit),go={value:kit.reduced?.12:1};
  crowd(kit,meshes,maps,spots(),{go});lift(kit,meshes,maps,go);balloons(kit,meshes,maps,go,sky());birds(kit,meshes,maps,go);boats(kit,meshes,maps,go);
  // Everything runs on the shared clock in the shaders; nothing to do per frame.
  return {};
}
