// Stone and dead wood: the bluffs with the blocks fallen from them, boulders and
// ledges, stones of the creek, the lake and the trail, and what the wind has
// brought down in the forest. Instanced, drawn through kit.scatter.
import * as T from 'three';
import {bend} from './race.mjs';
import {center,clamp,mix,smooth,basin,autumn,forestDepth,meadow,opening,ramp,lakeLevel,noise,LANE,FINISH,BRIDGE} from './course.mjs';
import {floor,creek,LAYERS} from './land.mjs';
import {TAU,rng,kept,wet} from './plots.mjs';
import {forest} from './forest.mjs';
import {FACE} from './crag.mjs';

// An instance's tint carries more than its tone, in steps of four: red the
// share of the bluff's copper in the stone (thirds, and 4 more for a cliff),
// green the height of the water it stands in (5 cm steps above its foot),
// blue extra moss (0 to 3).
const HEAD=/* glsl */`
uniform mediump sampler2DArray uLandC;uniform mediump sampler2DArray uLandN;flat in float vFoot;
${FACE}
// One layer of the ground laid on from the side that faces it best. The choice
// is dithered between sides, which the frames gathered over time turn into a blend.
void rrClad(int layer,vec3 p,vec3 n,float tile,float pick,out vec4 c,out vec4 m,out vec3 gu,out vec3 gv){
  vec3 w=n*n;w*=w;pick*=w.x+w.y+w.z;vec3 a=dFdx(p),b=dFdy(p);vec2 uv,dx,dy;gv=vec3(0.,1.,0.);
  if(pick<w.x){uv=p.zy;dx=a.zy;dy=b.zy;gu=vec3(0.,0.,1.);}
  else if(pick<w.x+w.z){uv=p.xy;dx=a.xy;dy=b.xy;gu=vec3(1.,0.,0.);}
  else{uv=vec2(p.x,-p.z);dx=vec2(a.x,-a.z);dy=vec2(b.x,-b.z);gu=vec3(1.,0.,0.);gv=vec3(0.,0.,-1.);}
  c=textureGrad(uLandC,vec3(uv/tile,float(layer)),dx/tile,dy/tile);m=textureGrad(uLandN,vec3(uv/tile,float(layer)),dx/tile,dy/tile);
}
// The same moss that carpets the ground.
void rrMossy(inout Surface s,float moss,vec3 p,vec3 g,float pick,float slow){
  vec4 c,m;vec3 gu,gv;rrClad(8,p,g,2.3,pick,c,m,gu,gv);vec2 tilt=m.xy*2.-1.;
  s.albedo=mix(s.albedo,c.rgb*mix(vec3(.60,.50,1.35),vec3(.38,.44,1.05),slow),moss);s.rough=mix(s.rough,m.z,moss);s.ao*=mix(1.,m.w,moss);
  s.normal=normalize(mix(s.normal,normalize(g+(gu*tilt.x+gv*tilt.y)*1.2),moss*.8));
}`;
const STONE=/* glsl */`
  vec3 mark=floor(vTint.rgb*.25),tone=vTint.rgb-4.*mark;s.albedo*=tone/vTint.rgb;
  vec3 P=vWorld,gu,gv,own=s.albedo/vec3(.2226,.1945,.1557);vec4 c,m;
  float face=step(3.5,mark.r),copper=(mark.r-4.*face)/3.,pick=rrNoiseAt(gl_FragCoord.xy+11.),steep=1.-abs(G.y),woods=rrWoods(P),slow=rrNoise(P.xz*.31+P.y*.17),n1=rrFbm(P.xz*2.3+P.y),grow;
  if(face>.5){
    // Laid on exactly as on the hill behind (soil.mjs), so that beds and cracks run on over the block.
    vec2 W=P.xz,drift=vec2(rrNoise(W*.11),rrNoise(W*.11+40.))*.9,uv,dx,dy;vec3 a=dFdx(P)*.175,b=dFdy(P)*.175;gv=vec3(0.,1.,0.);
    if(steep<.24+.12*pick){uv=vec2(W.x,-W.y)*.25+drift;dx=vec2(a.x,-a.z);dy=vec2(b.x,-b.z);gu=vec3(1.,0.,0.);gv=vec3(0.,0.,-1.);}
    else if(abs(G.x)+.2*(pick-.5)>abs(G.z)){uv=P.zy*.25+drift*.3;dx=a.zy;dy=b.zy;gu=vec3(0.,0.,1.);}
    else{uv=P.xy*.25+drift*.3;dx=a.xy;dy=b.xy;gu=vec3(1.,0.,0.);}
    c=textureGrad(uLandC,vec3(uv,9.),dx,dy);m=textureGrad(uLandN,vec3(uv,9.),dx,dy);
    vec3 col=c.rgb;float hgt=c.a;rrFace(col,hgt,m,uv,dx,dy,G,1.,copper,mix(vec3(rrLuma(own)),own,.4),1.,grow);
    vec2 tilt=m.xy*2.-1.;s.normal=normalize(s.normal+(gu*tilt.x+gv*tilt.y)*.80);
    s.albedo=col;s.rough=clamp(mix(s.rough,m.z,.6),.3,1.);
    // The bake and the relief both darken the same hollows; together they would turn a shaded flank into a black hole.
    s.ao=(.36+.64*s.ao)*mix(1.,m.w,.62);
    // Soil and swept leaves lie on the ledges of the bluff.
    float shelf=copper*smoothstep(.62,.94,grow+.12*(s.normal.y-.5));
    if(shelf>.02){s.albedo=mix(s.albedo,rrLitter(P,hgt),shelf*.85);s.rough=mix(s.rough,.95,shelf);}
    grow=grow*.72+.26*s.normal.y+.30*vCol.g-.42*copper;
  }else{
    // Loose stones: the same rock, broken small.
    rrClad(9,P,G,1.7,pick,c,m,gu,gv);
    vec2 tilt=m.xy*2.-1.;s.normal=normalize(s.normal+(gu*tilt.x+gv*tilt.y)*.85);
    own*=mix(vec3(1.),c.rgb/vec3(.218,.205,.179),.60)*mix(.84,1.08,c.a);s.rough=clamp(mix(s.rough,m.z,.45),.3,1.);s.ao*=mix(1.,m.w,.65);
    float h=rrBed(P,n1),run_=rrBroad(vec2(dot(P.xz,vec2(1.15,.95)),P.y*.13)),seep=smoothstep(.50,.72,run_+.16*(1.-s.ao))*smoothstep(.45,.85,steep),grey=rrLuma(own),dusty=smoothstep(1.4,1.9,tone.r/tone.b);
    s.albedo=own*vec3(.2226,.1945,.1557);
    s.albedo=mix(s.albedo,rrGreenstone(P,h,slow)*1.12*mix(vec3(grey),own,.4),woods*.85*(1.-dusty)*(1.-copper))*mix(vec3(1.),vec3(.34,.35,.33),seep*.7*(1.-copper));
    if(copper>0.)s.albedo=mix(s.albedo,rrOre(P,h,n1,slow)*mix(vec3(grey),own,.45)*mix(vec3(1.),vec3(.26,.21,.23),seep*.7),copper);
    grow=vCol.g*.92+.25*(G.y-.6)-.24*copper+.22;
  }
  // Moss on what looks up, thickest in the shade of the forest.
  float moss=smoothstep(.62,.92,grow+.42*(n1-.5)+.13*mark.b);
  if(moss>0.)rrMossy(s,moss,P,G,pick,slow);
  // Soil and dust where it stands in the ground.
  float dirt=smoothstep(.30,.72,vCol.b+.55*(n1-.5))*(1.-.9*face*woods);
  s.albedo=mix(s.albedo,mix(vec3(.062,.040,.026),vec3(.150,.072,.038),copper)*(.7+.6*c.a),dirt*.85);s.rough=mix(s.rough,.95,dirt);
  // Wet to just above the water line.
  if(mark.g>0.)s.wet=smoothstep(.17,.02,P.y-vFoot-mark.g*.05+.12*(n1-.5))*.62;
  N=s.normal;`;
const WOOD=/* glsl */`
  vec3 mark=floor(vTint.rgb*.25);s.albedo*=(vTint.rgb-4.*mark)/vTint.rgb;
  vec3 P=vWorld;float pick=rrNoiseAt(gl_FragCoord.xy+11.),n1=rrFbm(P.xz*2.9+P.y*1.7),slow=rrNoise(P.xz*.31+P.y*.17);
  float moss=smoothstep(.40,.66,vCol.g*.85+.50*(n1-.5)+.30*(G.y-.35)+.12*mark.b);
  if(moss>0.)rrMossy(s,moss,P,G,pick,slow);
  float dirt=smoothstep(.30,.75,vCol.b+.55*(n1-.5));
  s.albedo=mix(s.albedo,vec3(.050,.033,.022),dirt*.8);s.rough=mix(s.rough,.95,dirt);
  N=s.normal;`;

export async function rockMaterials(kit) {
  const [rock,wood,land]=await Promise.all([kit.assets.maps('textures/rocks/rocks',{xy:true}),kit.assets.maps('textures/rocks/wood',{xy:true}),kit.assets.layers('textures/ground/',LAYERS,kit.pipe.preset.texture<1?512:1024)]);
  const make=(name,maps,surface)=>kit.surface({name,...maps,masks:true,scatter:true,uniforms:{uLandC:{value:land.color},uLandN:{value:land.normal}},vertexHead:'flat out float vFoot;',vary:'vFoot=iPos.y;',fragmentHead:HEAD,surface});
  return {rock:make('rock',rock,STONE),wood:make('dead wood',wood,WOOD)};
}

// The same mesh with other vertices or masks; everything else is shared.
const remade=(g,parts)=>{const r=new T.BufferGeometry();for(const k in g.attributes)r.setAttribute(k,parts[k]||g.attributes[k]);r.setIndex(g.index);return r;};
// Water has rounded the stones of the creek and the shore: drawn in towards an ellipsoid.
function rounded(g,k=.7) {
  const p=g.attributes.position.array,m=g.attributes.normal.array,n=p.length/3,b=g.boundingBox,c=b.getCenter(new T.Vector3()),h=b.getSize(new T.Vector3()).multiplyScalar(.5),P=new Float32Array(p.length),N=new Int16Array(n*4),v=new T.Vector3(),e=new T.Vector3();
  for(let i=0;i<n;i++){
    v.set((p[3*i]-c.x)/h.x,(p[3*i+1]-c.y)/h.y,(p[3*i+2]-c.z)/h.z);const q=mix(1,.93/(v.length()||1),k);
    P[3*i]=c.x+v.x*q*h.x;P[3*i+1]=c.y+v.y*q*h.y;P[3*i+2]=c.z+v.z*q*h.z;
    e.set(v.x/h.x,v.y/h.y,v.z/h.z).normalize().multiplyScalar(k).add(v.fromArray(m,4*i).multiplyScalar((1-k)/32767)).normalize();
    N[4*i]=e.x*32767;N[4*i+1]=e.y*32767;N[4*i+2]=e.z*32767;
  }
  return remade(g,{position:new T.BufferAttribute(P,3),normal:new T.BufferAttribute(N,4,true)});
}
// Trail stones sit deep: soil reaches up to `line`, dust a little further.
function bedded(g,line,dust) {
  const c=g.attributes.color.array.slice(),p=g.attributes.position.array;
  for(let i=0;i<c.length/4;i++)c[4*i+2]=255*smooth((line+dust-p[3*i+1])/dust);
  return remade(g,{color:new T.BufferAttribute(c,4,true)});
}
const SINK=.075;

const E=new T.Euler(),Q=new T.Quaternion(),R=new T.Quaternion(),V=new T.Vector3(),AX=new T.Vector3(1,0,0),AY=new T.Vector3(0,1,0),AZ=new T.Vector3(0,0,1);
// Half width, height, and how far the front stands out.
const SHAPE={cliff_a:[4.1,9.1,1.9],cliff_b:[5.5,5.8,1.75],cliff_d:[3.5,8.3,1.9]},LENGTH={log_a:7.0,log_b:5.4},WAD=[129,12.2];
// Half length, half width and height of the loose stones, and where their foot is tried against the ground.
const FOOT={boulder_b:[.80,.80,1.0],boulder_e:[.38,.34,.46],slab_a:[1.15,.68,.85],slab_b:[.82,.62,.57]},FEET=[[1,0],[.7,.7],[0,1],[-.7,.7],[-1,0],[-.7,-.7],[0,-1],[.7,-.7]];

// Where plants can root on them, for ledges(): work/aaa/art/rocks/shelf.py finds these.
const SHELF={cliff_a:[[-3.6,.5,1.4],[2.6,.5,1.5],[-1.3,1.4,.9],[-2.7,1.4,1],[.8,1.5,1.4],[4.4,3.1,-.3],[0,3.2,1.2],[-2.1,3.3,.3],[-4.2,3.3,-.6],[3,4.1,-.1],[-1.6,5,-.5],[-3.1,5.8,-.5],[2.2,5.9,-.1],[0,7.3,.5],[2.1,7.4,-.2],[-1.9,7.5,-.6],[-.2,8.7,-.5],[1.6,8.9,0]],
  cliff_b:[[4.1,.8,1],[-1.9,1,1.1],[0,1,.9],[-4,1,1],[2.6,1.2,.8],[5.1,1.3,-.5],[5,2.3,.4],[-2.1,2.4,.6],[-4.2,2.4,-.6],[.1,2.6,.3],[1.9,2.7,.7],[3.5,2.8,-.3],[-1.2,4.1,-.3],[.9,4.2,-.2],[-3.6,4.2,-.4],[2.9,4.5,-.6],[-.6,5,-.6],[-2.3,5,-.6]],
  cliff_d:[[1.3,1.1,1.2],[-.2,1.2,1.3],[-1.4,1.2,1.1],[-.1,1.4,-.5],[.7,1.8,.9],[-2.3,2.7,.8],[-3.8,3.1,-.3],[.7,3.1,.8],[-.9,3.3,.2],[-2.8,3.4,-.4],[1.9,6.1,.5],[3,6.1,.2],[.9,6.2,.6],[-2.8,6.8,.4],[1.3,7.1,-.3],[2.6,7.4,-.4],[-1.5,7.7,.6],[-2.3,8.1,-.5]]};
const BLUFF=[
  ['cliff_d',610.5,9.7,.78,.34,5.7],['cliff_a',628,9.3,1.06,.30,10.6],['cliff_b',639.5,9.6,.82,.05,5.4],
  ['cliff_b',652,10.2,.74,-.12,4.9],['cliff_d',662,10.6,.60,.34,5.2],
  ['cliff_b',674,9.4,1.10,.12,7.6],['cliff_a',683.5,10.2,1.28,.36,14.2],['cliff_b',694,10.3,1.42,.04,9.4],['cliff_b',692.5,12.8,1.12,-.08,15.0],['cliff_d',704.5,9.3,1.22,.30,12.2],
  ['cliff_b',715,9.6,.86,.10,5.9],['cliff_a',728.5,9.3,1.02,.32,10.4],['cliff_b',738.5,9.5,.94,.06,6.6],['cliff_d',746.5,9.9,.58,.36,4.6]
];
// The hills above the lake: what, s, x, size. Large enough to stand clear of the thickets there.
const HILLS=[
  ['stump_b',853,-17,1.45],['boulder_b',857,-20.8,1.4],['boulder_b',863,-18.6,1.25],['stump_a',867.2,-16.6,1.25],['boulder_b',874.5,-15.4,1.35],['stump_b',879,-14.6,1.4],
  ['slab_a',843,17.2,1.4],['stump_a',848.5,20.3,1.25],['boulder_b',853,14.6,1.3],['boulder_b',859.5,18.6,1.4],['stump_b',864,14.2,1.45],['slab_a',869,12.8,1.3],
  ['boulder_b',973,17.6,1.3],['stump_a',978,13.2,1.2],['slab_a',981.5,20.4,1.5],['boulder_b',985.5,15.2,1.4],['stump_a',990,19.6,1.3],['slab_b',994.5,13.8,1.6]
];
// Boards and flags beside the trail (signs.mjs) that stones would touch: s, x.
const BOARDS=[[167.5,-9.4],[208,9.9],[626,10],[686,10.1],[692,10.1],[700,9.6],[702.4,9.9]];
// Gullies: s, x of the head, spread at the foot, stones, how many of them large.
const FANS=[[619,15.5,3.2,120,13],[646,14,2.6,60,6],[667.5,13.5,3.0,84,8],[710,14,2.8,72,8],[721,13.5,2.6,66,7],[743,12.5,2.4,48,4]];

function lie(detail) {
  let r=rng(1187);const q=rng(77),out={},shelves=[]; // sown again for each section, so that a change in one leaves the others alone
  const copperAt=s=>Math.round(3*smooth((s-562)/36)*smooth((790-s)/30)+(r()-.5)*.6),mossAt=(s,x)=>Math.round(clamp(2.4*forestDepth(s)+1.3*smooth((s-838)/40)+(x<0?0:.4)*forestDepth(s)+(r()-.5)*1.6,0,3));
  const tone=({copper=0,water=0,moss=0,dark=1,warm=0,face=0}={})=>{const v=(.80+.36*r())*dark,w=(r()-.5)*.09+warm;return [v*(1+w)+4*(clamp(copper,0,3)+4*face),v+4*Math.max(0,Math.round(water/.05)),v*(1-w*1.2)+4*moss];};
  const put=(kind,X,y,Z,size,q,tint)=>(out[kind]||(out[kind]=[])).push({x:X,y,z:Z,size,quat:q.toArray(),tint});
  const pick=(...k)=>k[Math.floor(r()*k.length)],steep=(s,x,e=1)=>[(floor(s,x+e)-floor(s,x-e))/(2*e),(floor(s+e,x)-floor(s-e,x))/(2*e)],hang=(s,x)=>Math.hypot(...steep(s,x));
  const clear=(s,x,pad)=>!(kept(s,x,.4)||ramp(s)>.02&&Math.abs(x)<8.4||s>BRIDGE[0]-2&&s<BRIDGE[1]+2&&Math.abs(x)<12.6||Math.abs(x)<pad);
  // Lie with the slope, a little askew.
  const lay=(kind,s,x,size,{sink=.1,tip=.16,yaw=r()*TAU,y=floor(s,x),...look}={})=>{
    const [gx,gs]=steep(s,x,Math.max(.3,size)),foot=FOOT[kind],g=Math.hypot(gx,gs),k=smooth((g-.4)/.5);
    // The steeper the ground, the closer it lies to it and the deeper it sits.
    if(foot){sink+=.30*foot[2]*k;tip*=1-.65*k;}
    const lean=v=>foot?mix(clamp(v,-.7,.7)*.75,Math.atan(v)*.95,k):clamp(v,-.7,.7)*.75;
    E.set(lean(-gs)+(r()-.5)*tip,yaw,lean(gx)+(r()-.5)*tip,'ZXY');Q.setFromEuler(E);
    // On a slope its lower side would hang in the air: let in until most of the foot is covered.
    let gap=0;
    if(foot&&size>.36&&g>.4)for(const [u,w] of FEET){V.set(u*foot[0]*size,-.1*foot[2]*size,w*foot[1]*size).applyQuaternion(Q);const S=s-V.z;gap=Math.max(gap,y-sink*size+V.y-floor(S,center(s)+x+V.x-center(S)));}
    put(kind,center(s)+x,y-sink*size-Math.min(gap*.85,(foot?foot[2]:1)*.52*size),-s,size,Q,tone({copper:copperAt(s),moss:mossAt(s,x),...look}));
  };

  // ---- Bluffs. A buttress faces down the slope, turned a little towards
  // whoever comes along the trail, and leans back into the hill.
  function buttress(kind,s,x,k,{lean=.17,limit=0,proud=1.2,look,twist=.42}) {
    const [w,H,front]=SHAPE[kind],side=Math.sign(x),[gx,gs]=steep(s,x,2*k),turn=(center(s+2)-center(s-2))/4;
    let yaw=Math.atan2(-gx,gs-gx*turn);if(limit)yaw=-side*clamp(-side*yaw,.75,1.9);
    yaw+=(limit?side*.12:0)+(r()-.5)*twist;
    Q.setFromAxisAngle(AY,yaw).multiply(R.setFromAxisAngle(AX,-lean*(.6+.8*r()))).multiply(R.setFromAxisAngle(AZ,(r()-.5)*.09));
    // Set back until no corner reaches past the limit, down until the foot is in
    // the ground; on a steep face one corner may overhang while the other goes in.
    const X=center(s)+x,feet=[];let sx=0,back=-1e9;
    const at=(u,h,z)=>{V.set(u*w*k,h*k,z*k).applyQuaternion(Q);const S=s-V.z;return [S,X+sx+V.x-center(S)];};
    if(limit)for(let n=0;n<2;n++)for(const u of [-1,-.5,0,.5,1]){const a=side*at(u,0,front)[1];if(a<limit)sx+=side*(limit-a);}
    for(const u of [-1,-.5,0,.5,1]){feet.push(floor(...at(u*.95,0,front*.8))-V.y);back=Math.max(back,floor(...at(u*.8,H*.96,-.5))-V.y);}
    // No higher than the hill behind it can hold; left out where the hill swallows it.
    const y=Math.min(feet.sort((a,b)=>a-b)[Math.hypot(gx,gs)>1.7?2:0]-.12*k,back+proud);
    let bare=0;for(const u of [-.7,0,.7])for(const h of [.35,.7]){const p=at(u,h*H,front*.5);bare+=y+V.y>floor(...p);}
    if(bare<2)return y;
    put(kind,X+sx,y,-s,k,Q,tone({...look,face:1}));
    // Ferns in twos and threes on every ledge that the hill does not swallow.
    for(const p of SHELF[kind])for(let i=0,n=1+q()*2.4;i<n;i++){
      V.set(p[0]+(i?(q()-.5)*.9:0),p[1]-.02,p[2]+(i?(q()-.5)*.15:0)).multiplyScalar(k).applyQuaternion(Q);const S=s-V.z,W=X+sx+V.x;
      if(y+V.y>floor(S,W-center(S))-.1)shelves.push([W,y+V.y,-S,1.1+1.2*q()]);
    }
    return y;
  }
  // Clothe a face from its foot at `near` to its crest at `far`: wherever the
  // hill still shows, another one goes in front.
  function clothe(from,to,near,far,bare,[lo,hi],o={},set=[]) {
    const up=Math.sign(far-near),d=lo*.62,n=Math.ceil(Math.abs(far-near)/d),show=[];
    for(let s=from;s<=to;s+=lo*1.7){
      const col=[];for(let i=0;i<=n;i++)col.push(floor(s,near+up*i*d));const crest=Math.max(...col);
      for(let i=0;i<n;i++)if((col[i+1]-col[Math.max(0,i-1)])/(d*(i?2:1))>bare)show.push([s,near+up*i*d,col[i],crest,Math.floor((col[i]-col[0])/(1.8*hi)+.35*Math.sin(s*.21))]);
    }
    show.sort((a,b)=>a[4]-b[4]||a[0]-b[0]);
    for(const [s,x,y,crest] of show){
      if(set.some(([S,X,Y,w,H])=>Math.abs(s-S)<w*.84&&Math.abs(x-X)<w*1.6&&y>Y-.2&&y<Y+H*.86))continue;
      const room=crest-y,k=Math.min(lo+(hi-lo)*r()*(room>8?1.4:1),.3+room/3.1);if(k<lo*.62)continue;
      const kind=room<4.4*k?'cliff_b':pick('cliff_a','cliff_b','cliff_b'),[w,H,front]=SHAPE[kind],S=Math.min(to,s+w*k*.6),off=(floor(S,x)-y)/Math.max(.8,hang(S,x));
      set.push([S,x,buttress(kind,S,x+up*(front*k*.5-clamp(off,-2,2)),k,o),w*k,H*k]);
    }
    return set;
  }
  // Copper Bluff is composed by hand, for the eye of whoever comes down the
  // trail: a few great forms with calm faces and a stepped skyline, long
  // ledges between them, and gullies where a piece of the wall has come down.
  // Shape, s, nearest x, size, turn towards uphill riders, height of its top above the trail.
  const wall=([kind,s,near,k,turn,top])=>{
    const [w,H,front]=SHAPE[kind],t=(center(s+2)-center(s-2))/4;
    Q.setFromAxisAngle(AY,Math.atan2(-1,-t)+turn).multiply(R.setFromAxisAngle(AX,-.07-.05*r())).multiply(R.setFromAxisAngle(AZ,(r()-.5)*.05));
    let x=near,foot=1e9;const at=(u,z)=>{V.set(u*w*k,0,z*k).applyQuaternion(Q);const S=s-V.z;return [S,center(s)+x+V.x-center(S)];};
    for(let n=0;n<3;n++){let a=1e9;for(const u of [-1,-.6,-.2,.2,.6,1])a=Math.min(a,at(u*.96,front*(Math.abs(u)>.7?.62:1))[1]);x+=near-a;}
    for(const u of [-.9,-.45,0,.45,.9])foot=Math.min(foot,floor(...at(u,front*.7)));
    put(kind,center(s)+x,Math.min(foot-.10*k,floor(s,0)+top-H*k),-s,k,Q,tone({copper:3,face:1,dark:1.02}));
  };
  BLUFF.forEach(wall);
  clothe(203,300,42.5,59,1.25,[1.6,2.5],{lean:.2,limit:38,proud:.7,look:{moss:2,dark:.86}});
  clothe(339,394,42.5,59,1.25,[1.6,2.5],{lean:.2,limit:38,proud:.7,look:{moss:2,dark:.86}});
  // Ferns in rows along the cracks of the bare face between them.
  for(let i=0;i<2600;i++){
    const s=205+q()*190,x=42+q()*18,y=floor(s,x),bed=(y+.7*Math.sin(s*.23)+.3*Math.sin(s*.9))/2.3,row=Math.round(bed),size=.9+1.3*q()**1.4;
    if(s>300&&s<339||hang(s,x)<1.1||Math.abs(bed-row)>.14||noise(s*.17+row*7.3,3.7)<.40)continue;
    shelves.push([center(s)+x,y-.05,-s,size]);
  }
  // The walls of the creek's gorge.
  for(let i=0;i<46;i++){
    const x=(r()<.72?1:-1)*(19+r()*45),d=r()<.5?-1:1,s=creek.line(x)+d*(creek.width(x)+2.5+r()*6),k=.8+r()*1.0;
    if(hang(s,x)>1)buttress(pick('cliff_a','cliff_b','cliff_b'),s,x,k,{lean:.12,look:{moss:3,dark:.8}});
  }

  // ---- Scree. Where the wall came down a fan of it lies below the gully, the
  // largest blocks rolled furthest; a thin apron runs along the rest of the foot.
  const block=(s,x,big)=>{
    if(!clear(s,x,8.7))return;
    if(big)lay(big>1?pick('boulder_b','slab_a','boulder_b','slab_b'):pick('boulder_e','boulder_e','slab_b','boulder_b'),s,Math.max(x,9.2+big),big,{sink:.12,tip:.9});else lay('cobble_a',s,x,.6+r()**1.6*2.2,{sink:.03,tip:1.3});
  };
  for(const [S,top,wide,n,big] of FANS)for(let i=0;i<n*(.5+.5*detail);i++){
    const t=r()**.7,x=mix(top,8.8,t)+(r()-.5)*.8;block(S+(r()+r()-1)*(.7+t*wide),x,i<big?mix(.7,1.75,t*r()**.6):r()<.40?.30+r()**2*.6:0);
  }
  for(let i=0;i<110*(.4+.6*detail);i++){const s=606+r()*146;if(r()<.25+.9*Math.sin(s*.31)**2)block(s,9.0+r()**1.6*2.2,r()<.3?.3+r()**2.5*.9:0);}

  const around=(s,x,main,n,look)=>{for(let k=0;k<n;k++){const a=r()*TAU,q=main*(1.1+r()*1.5),S=s+Math.cos(a)*q,X=x+Math.sin(a)*q;if(clear(S,X,8.8)&&!wet(S,X))lay(pick('boulder_b','boulder_e','boulder_e','boulder_e','slab_b'),S,X,main*(.24+r()*.44),{sink:.12,tip:.5,...look});}};
  // ---- Groups of three to seven: one large stone, smaller ones fallen around
  // it, most of all where the hill is too steep for soil.
  for(let i=0;i<300;i++){
    const s=-30+r()*(FINISH+110),d=r()<.5?-1:1,x=d*(9.3+r()**1.7*27),g=hang(s,x),where=.30+.5*smooth((118-s)/70)+.30*autumn(s)+.26*forestDepth(s)-.25*meadow(s)+.8*smooth((g-.7)/.4);
    if(r()>where||opening(s)&&Math.abs(x)<17||g>1.6||Math.hypot(s-WAD[0]-2,x-WAD[1]-3)<6||x>8&&x<24&&s>600&&s<756)continue;
    const main=.55+r()**2*1.5;if(!clear(s,x,8.9+main))continue;
    lay(r()<.42+.5*smooth((g-.6)/.4)?pick('slab_a','slab_b'):pick('boulder_b','boulder_b','slab_a'),s,x,main,{sink:.16});around(s,x,main,2+r()*5);
  }

  // ---- Creek and shore: stones the water has rounded, standing in it or just out of it.
  const level=x=>{let y=0;for(let k=-3;k<=3;k++)y+=creek.bed(x+k*.55);return y/7+.62;},TALL={river_a:1.02,river_b:.55};
  for(let i=0;i<470;i++){
    const x=r()<.62?9+r()**1.2*56:-9-r()*46,w=creek.width(x),o=(r()+r()-1)*1.15,s=creek.line(x)+o*(w+1.4),y=level(x),bed=floor(s,x),deep=y-bed;
    if(deep<-1.5)continue;
    // Tall enough to stand on the bed and break the surface.
    const kind=pick('river_a','river_b','river_b'),size=Math.max(.36+r()**2.4*1.25,(deep+.12+r()*.25)/(TALL[kind]*.95));if(size>2.1||Math.abs(x)<12.2+.9*size)continue;
    lay(kind,s,x,size,{sink:.10,tip:.4,water:Math.max(0,deep+.10*size),moss:deep>.1?0:2,dark:.72});
  }
  const L=lakeLevel();
  for(let i=0;i<900;i++){
    const s=846+r()*176,x=-9-r()*50,deep=L-floor(s,x);if(deep>.5||deep<-.4||basin(s,x)>1.6||s>966&&s<1002&&x>-46&&x<-24)continue;
    const kind=pick('river_a','river_b','river_b');lay(kind,s,x,Math.max(.32+r()**2.2*.95,(deep+.15)/TALL[kind]),{sink:.14,tip:.4,water:Math.max(.05,deep+.1),moss:0,dark:.8});
  }

  // ---- The trail's edge: stones worked loose and pushed aside, half sunk again,
  // most of them where riders drift out of a bend.
  for(let i=0,n=430*detail;i<n;i++){
    const s=-16+r()*(FINISH+50),b=bend(s),lane=r()<.5?-1:1,outer=Math.abs(b)>.12&&r()<.84?-Math.sign(b):r()<.5?-1:1;
    if(r()>.30+.9*Math.abs(b)||s>BRIDGE[0]-4&&s<BRIDGE[1]+4||ramp(s)>.02)continue;
    const mid=lane*outer<0,long=.5+r()*2.4,count=3+r()*8;
    for(let k=0;k<count;k++){
      const size=.40+r()**2.2*(mid?.40:.95),half=.17*size,S=s+(r()+r()-1)*long,off=3.05+half+r()**2.4*(mid?.35:.95),x=lane*LANE+outer*off;
      if(ramp(S)>.02||mid&&Math.abs(x)>.62)continue;
      lay('cobble_a',S,x,size,{sink:SINK,tip:.7,dark:.42,warm:.32,moss:0,copper:0});
    }
  }

  // ---- Windfall: logs, stumps and one great root plate in the forest. `down`
  // holds what already lies there, every 60 cm along its length.
  r=rng(2203);
  const PYLONS=[[296,31],[296,-31],[862,-30]],trunks=forest().filter(t=>!/sapling/.test(t.kind)&&Math.abs(t.x)<40),down=[],ferny=(s,x)=>.72*noise(s*.17+60,x*.21+11)+.28*noise(s*.62,x*.66+5);
  const spot=(s,x,gap)=>clear(s,x,8.6)&&!kept(s,x,1.1)&&!wet(s,x)&&!PYLONS.some(p=>Math.hypot(p[0]-s,p[1]-x)<3)&&!trunks.some(t=>Math.hypot(t.s-s,t.x-x)<gap)&&!down.some(t=>Math.hypot(t[0]-s,t[1]-x)<gap+.3);
  // From the thick end at (s,x), `a` radians to the right of straight ahead.
  const along=(s,x,a,u)=>{const S=s+Math.cos(a)*u;return [S,center(s)+x+Math.sin(a)*u-center(S)];};
  function fell(kind,s,x,a,size,look,lift=null) {
    const long=LENGTH[kind]*size,line=[];let lo=1e9,hi=-1e9;
    for(let i=0;i<=10;i++){const p=along(s,x,a,i/10*long);if(!spot(...p,lift===null?1.05:.7))return false;const h=floor(...p);line.push([i/10*long,h]);lo=Math.min(lo,h);hi=Math.max(hi,h);}
    if(hi-lo>long*(lift===null?.33:.5))return false; // straight up a bank it would look like a post
    // It bridges the hollows: it rests on the two highest spots along its length.
    let best=null;
    if(lift!==null)best=[(line[10][1]-lift)/long,lift,0];
    else for(let i=1;i<5;i++)for(let j=6;j<10;j++){const k=(line[j][1]-line[i][1])/(line[j][0]-line[i][0]),y=line[i][1]-k*line[i][0],over=Math.max(...line.map(([u,h])=>h-y-k*u));if(!best||over<best[2])best=[k,y,over];}
    const [k,y,over]=best;if(lift!==null&&line.some(([u,h])=>h-y-k*u>.45*size))return false;
    Q.setFromAxisAngle(AY,Math.PI/2-a).multiply(R.setFromAxisAngle(AZ,Math.atan(k)));
    V.set(-LENGTH[kind]/2,0,0).multiplyScalar(size).applyQuaternion(Q);
    put(kind,center(s)+x-V.x,y+over*.5-.14*size-V.y,-s-V.z,size,Q.multiply(R.setFromAxisAngle(AX,(r()-.5)*.5)),tone({dark:.95,...look}));
    for(let u=0;u<=long;u+=.6)down.push(along(s,x,a,u));return true;
  }
  function stump(s,x,size,gap=1.7) {
    if(!spot(s,x,gap)||hang(s,x)>.8)return false;
    down.push([s,x]);lay(pick('stump_a','stump_b'),s,x,size,{sink:.04,tip:.10,y:Math.min(floor(s-.7,x),floor(s+.7,x),floor(s,x-.7),floor(s,x+.7))+.04,moss:Math.round(1+r()*2)});return true;
  }
  // A big fir thrown by the wind, roots and all, on the open bank before the forest.
  for(let n=0;n<9;n++){
    const s=WAD[0]+[0,1,-1,2,-2,3,-3,4,-4][n],x=WAD[1],a=.95,k=1.42,m=1.04,foot=floor(s,x)-.10*k,axis=foot+.85*k;
    if(!spot(s,x,1.7)||!fell('log_a',...along(s,x,a,1.0*k),a,m,{moss:2},axis-.39*m))continue;
    const [S,X]=along(s,x,a,1.0*k+LENGTH.log_a*m),p=Math.atan((floor(S,X)-axis+.39*m)/(LENGTH.log_a*m));
    Q.setFromAxisAngle(AY,-a).multiply(R.setFromAxisAngle(AX,p));put('rootwad',center(s)+x,foot,-s,k,Q,tone({moss:1}));down.push([s,x],[s-.8,x+.8],[s+.8,x-.8]);break;
  }
  // Those the rider sees: tools/see.mjs finds where the bank lifts them above the
  // fence. The thick end lies uphill and the thin one points ahead to the trail, which
  // shows the rider the whole length, on the right with the sun on it. Where ferns stand
  // high the thick end lies across a stump, `prop` its size.
  function prop(kind,s,x,a,size,p) {
    const long=LENGTH[kind]*size,[S,X]=along(s,x,a,1.3),h=floor(S,X)+.98*p,k=(floor(...along(s,x,a,long))-h)/(long-1.3);
    if(Math.abs(k)>.42||!fell(kind,s,x,a,size,{moss:Math.round(1+r()*2)},h-k*1.3))return false;
    lay('stump_a',S,X,p,{sink:.04,tip:.08,y:Math.min(floor(S-.6,X),floor(S+.6,X),floor(S,X-.6),floor(S,X+.6))+.03,moss:2});return true;
  }
  for(const [kind,s,x,a,size,p=0] of [['log_a',163.1,15,-.4,1.5,1.1],['log_b',201,10.6,.6,1.5,1.2],['log_a',240,15,-.4,1.35,1],['log_a',268,14.5,-.4,1.3],['log_b',339,14.5,-.4,1.4,1],['log_a',104,-15,.4,1.3],['log_a',134,-15,.4,1.45],['log_b',168,-14.5,.4,1.4],['log_a',203.4,-14.5,.4,1.4],['log_a',339,-14.5,.4,1.4],
    ['log_a',792,15.5,-.45,1.5],['log_b',840,14.5,-.4,1.3],['log_a',898,15.5,-.45,1.55,1.05],['log_b',918,15,-.45,1.4],['log_a',981,12.4,-.15,1.4],['log_b',1006,14.5,-.4,1.3],['log_b',788,-14.5,.4,1.35],['log_a',878,-14.5,.4,1.5],['log_b',990,-14.5,.4,1.3]]) {
    seek:for(const n of [0,1.2,-1.2,2.4,-2.4,3.6,-3.6,5,-5,6.5,-6.5])for(const turn of [0,.22,-.22,.45,-.45])if(p?prop(kind,s+n,x+(Math.abs(n)>3?.5:0)*Math.sign(x),a+turn,size,p):fell(kind,s+n,x+(Math.abs(n)>3?.5:0)*Math.sign(x),a+turn,size,{moss:Math.round(1+r()*2)}))break seek;
  }
  for(const [s,x,size] of [[118,11,1.1],[156,11,1.25],[186,11.2,1.05],[290,11,1.1],[350.7,10.8,1.15],[124,-11,1.2],[194,-10,1.1],[242,-12.6,1.3],[782,11,1.2],[866,10.2,1.15],[888.4,11.9,1.25],[934,10.2,1.2],[992,10.2,1.25],[840,-11,1.15],[868,-11,1.25],[926,-10.2,1.1]])for(const n of [0,1,-1,2,-2,3,-3,4])if(stump(s+n,x,size,1.4))break;
  const wood=(s,d)=>.25+.75*forestDepth(s)+d*smooth((s-820)/40),reach=()=>r()<.62?98+r()*256:780+r()*222;
  for(let i=0,n=0;i<900&&n<38;i++){
    const s=reach(),x=(r()<.5?-1:1)*(9.4+r()**1.5*26),a=(r()<.6?0:Math.PI/2)+(r()-.5)*1.7+(r()<.5?Math.PI:0);
    if(r()>wood(s,.5)||Math.abs(x)<18&&ferny(s,x)>.48)continue;
    if(fell(pick('log_a','log_b'),s,x,a,.8+r()*.85,{moss:Math.round(r()*3)}))n++;
  }
  for(let i=0,n=0;i<600&&n<32;i++){const s=reach(),x=(r()<.5?-1:1)*(9.6+r()**1.6*24);if(r()>wood(s,.4)||opening(s)&&Math.abs(x)<12)continue;if(stump(s,x,.75+r()*.55,1.9))n++;}
  // ---- Copper Bluff again: broken rock in drifts on every slope that is too
  // steep for soil and too gentle for a cliff.
  r=rng(907);
  for(let i=0;i<620*(.4+.6*detail);i++){
    const s=603+r()*151,x=9.3+r()**1.1*10,g=hang(s,x),drift_=noise(s*.31+4,x*.42);if(g<.30||g>1.35||r()>1.7*smooth((drift_-.34)/.34)||!clear(s,x,8.9))continue;
    const size=r()<.42?0:.26+r()**2.4*1.0;if(size)lay(size>.62?pick('slab_a','slab_b','boulder_b'):pick('boulder_e','boulder_e','slab_b'),s,Math.max(x,9.1+size*1.15),size,{sink:.18,tip:.7});else lay('cobble_a',s,x,.8+r()**1.5*2.0,{sink:.04,tip:1.2});
  }
  // ---- The open hills above the lake: mossy stones and stumps of an old felling
  // along their crests, where tools/bare.mjs finds that both riders see them.
  r=rng(411);
  for(const [kind,s,x,size] of HILLS)if(/stump/.test(kind))lay(kind,s,x,size,{sink:.04,tip:.10,y:Math.min(floor(s-.7,x),floor(s+.7,x),floor(s,x-.7),floor(s,x+.7))+.04,moss:2});else lay(kind,s,x,size,{sink:.12,tip:.3,moss:3});
  // One more ledge on the knoll before the great wall. Last, so that nothing else moves.
  wall(['cliff_a',658.2,11.5,.62,.24,5.0]);
  // Nothing of ours leans on a board, and no stone on a tree.
  for(const kind in out)if(!/cliff|log/.test(kind))out[kind]=out[kind].filter(p=>!BOARDS.some(([s,x])=>Math.hypot(s+p.z,(center(s)+x-p.x)*.8)<.84+.62*p.size*(/cobble/.test(kind)?.2:1)));
  for(const kind of ['boulder_b','boulder_e','slab_a','slab_b'])if(out[kind])out[kind]=out[kind].filter(p=>!trunks.some(t=>Math.hypot(t.s+p.z,center(t.s)+t.x-p.x)<.50+.80*p.size));
  return {stones:out,shelves};
}

let known=null;
const laid=detail=>known?.detail===detail?known:known={detail,...lie(detail)};
// Mossy ledges of the forest's cliffs, [x, y, z, size] in the world: ferns grow from their cracks (undergrowth.mjs).
export const ledges=(detail=1)=>laid(detail).shelves;

export async function createRocks(kit) {
  // The stones find their places while the pictures are on their way.
  const [M,[{meshes},{stones}]]=await Promise.all([rockMaterials(kit),kit.assets.pack('models/rocks.rrm').then(pack=>[pack,laid(kit.pipe.preset.detail)])]);
  for(let i=0;i<3;i++){meshes['river_a_'+i]=rounded(meshes['boulder_b_'+i]);meshes['river_b_'+i]=rounded(meshes['boulder_e_'+i]);}
  for(let i=0;i<2;i++)meshes['cobble_a_'+i]=bedded(meshes['cobble_a_'+i],SINK+.004,.045);
  let count=0;
  for(const [kind,items] of Object.entries(stones)){
    const [to,cast,first=0]=/cliff/.test(kind)?[[14,60,430],[1,1,2,2]]:/cobble/.test(kind)?[[6,34],[1,null,null,null]]:/log|stump/.test(kind)?[[26,150],[2,2,null,null],1]:/root/.test(kind)?[[14,36,170],[1,2,2,null]]:/river/.test(kind)?[[28,135],[2,2,null,null],1]:[[12,34,135],[1,1,2,null]];count+=items.length;
    kit.scatter.add({name:kind,lods:to.map((t,i)=>({geometry:meshes[kind+'_'+(i+first)],material:/log|stump|root/.test(kind)?M.wood:M.rock,to:t})),items,sized:!/cliff/.test(kind),cast});
  }
  return {count};
}
