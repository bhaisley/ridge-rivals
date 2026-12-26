// The trees: which stand where along the course and across the valley, their
// materials, and the cards that stand in for them far away. Instanced, drawn
// through kit.scatter.
import * as T from 'three';
import {base,center,smooth,noise,autumn,forestDepth,meadow,opening,lakeEdge,FINISH} from './course.mjs';
import {floor,valleyY} from './land.mjs';
import {TAU,rng,kept,wet} from './plots.mjs';

// No two trees alike: each is a little stouter or slimmer and leans its own way towards the top.
// Bark, needles and the far card all bend by the same rule, so nothing shifts when one takes over from the other.
const SELF=`vec3 self=fract(sin(vec3(dot(iPos.xz,vec2(12.99,78.23)),dot(iPos.xz,vec2(39.35,11.14)),dot(iPos.xz,vec2(73.16,52.23))))*4375.85);
  p.xz*=.86+.30*self.x;p.xz+=(self.yz-.5)*.0021*p.y*p.y;`;

// Far from the eye the mip chain melts needles and leaves into smooth shapes, like torn paper. This puts back what the
// eye expects there, a few pixels in size whatever the distance: needles that fray the outline and let light through,
// leaves that stay apart. It also finds the thin spots, where the low sun shines through.
const NEEDLES=`float rrStreak(vec2 q){return mix(rrNoise(vec2(q.x*.40,q.y*.085)),rrNoise(vec2(q.x*.085,q.y*.40)+31.),smoothstep(.42,.58,rrNoise(q*.07+11.)));}`;
const LEAVES=`
  float face=abs(dot(normalize(cross(dFdx(vWorld),dFdy(vWorld))),V)),needle=smoothstep(1.02,1.3,tex.g/max(tex.r,.002)),far=smoothstep(.5,1.8,lod);
  bool leafy=abs(vUv.y-.3281)<.1057&&(vUv.x<.4376||abs(vUv.x-.7363)<.0880);
  float soft=texture(uMap,vUv,1.1).a,thin=1.-smoothstep(.30,.90,texture(uMap,vUv,3.2).a);
  if(leafy){
    if(textureLod(uMap,vUv,max(lod-1.8,0.)).a*smoothstep(.06,.36,face)<.40)discard;
    s.albedo.g*=mix(.55,1.45,rrNoise(vLocal.xz*.6+vLocal.y*.45+vTint.r*7.));float deep=smoothstep(.22,.80,vCol.r);s.albedo*=mix(.62,1.06,deep);s.back*=vec3(2.7,1.7,.9)*mix(.30,1.,deep);
  }else{
    float k=max(lod-.3,0.),o=floor(k);vec2 q=vUv*size*exp2(-o);
    float n=saturate((mix(rrStreak(q),rrStreak(q*.5+7.3),k-o)-.5)*1.9+.5),w=needle*far;
    if((soft*(1.+.14*lod)+(n-.5)*.40*w)*mix(1.,smoothstep(.0,.24,face),far)<.30*needle)discard;
    s.albedo*=mix(1.,(.55+.9*n)*(1.+.5*thin),w);
    // Close to the trail light seeps into a crown from all sides: its heart is deep green there, not black.
    float close=needle*(1.-smoothstep(18.,44.,distance(uEye.xyz,vWorld)));
    s.ao=mix(s.ao,1.,.36*close);
    s.back*=mix(mix(vec3(.7),vec3(1.5,1.6,.8),close),vec3(3.3,3.3,1.7),thin*needle);
  }`;

export async function treeMaterials(kit) {
  const A=kit.assets;
  const [foliage,fir,cedar,farC,farN]=await Promise.all([
    A.maps('textures/trees/foliage',{cutout:true}),A.maps('textures/trees/bark_fir',{repeat:true,xy:true}),A.maps('textures/trees/bark_cedar',{repeat:true,xy:true}),
    A.texture('textures/trees/trees_imp_c.webp',{srgb:true}),A.texture('textures/trees/trees_imp_n.avif')]);
  // Moss climbs the damp side of a trunk. aMoss says how much a spot can hold; it takes hold in the furrows, closes
  // over the ridges in patches and favours whatever side of the wood lies in shade.
  const wood=(name,maps)=>kit.surface({name,...maps,masks:true,scatter:true,wind:[.004,.05,0],
    vertexHead:'in float aMoss;out vec3 vMoss;',deform:SELF,
    vary:'vec3 round=rrRotate(iRot,vec3(position.x,0.,position.z));vMoss=vec3(aMoss*(1.05-.55*dot(normalize(round.xz+.0001),normalize(uSun.xz))),fract(iPos.xz*.173)*19.);',
    fragmentHead:'in vec3 vMoss;',
    surface:`vec2 mp=vec2(vLocal.x*.8+vLocal.z,vLocal.y*.7)+vMoss.yz;float hold=vMoss.x*1.05+(rrFbm(mp*1.7)-.5)*1.5+(rrFbm(mp*8.)-.5)*.30+(.62-orm.r)*.30;
      float m=smoothstep(.46,.64,hold),tuft=rrFbm(vUv*vec2(60.,120.)),fur=1.-saturate(dot(G,V));
      s.albedo*=mix(vec3(1.45),vec3(1.08,1.,.90),smoothstep(-.2,.6,dot(G,uSun.xyz)))*mix(vec3(.60,.54,.48),vec3(1.),smoothstep(-.1,.5,vLocal.y));s.ao=mix(s.ao,1.,.25);
      // Where the bark has come off a dead tree, silver wood with long cracks shows; its last plates hang on in patches.
      if(vCol.a>.02){float grain=rrFbm(vUv*vec2(46.,2.4)),bare=smoothstep(.44,.56,vCol.a+(rrFbm(vUv*vec2(3.6,2.2)+vMoss.yz)-.5)*1.3),crack=smoothstep(.60,.72,rrNoise(vUv*vec2(30.,1.3)+3.));
        s.albedo=mix(s.albedo,mix(vec3(.17,.15,.13),vec3(.43,.39,.35),grain)*(1.-.62*crack),bare);s.normal=normalize(mix(s.normal,G,bare*.7));s.rough=mix(s.rough,.80,bare);s.ao*=1.-.4*crack*bare;}
      s.albedo=mix(s.albedo,mix(vec3(.052,.058,.013),vec3(.170,.158,.032),tuft)*(1.+1.1*fur*fur),m);
      s.rough=mix(s.rough,.97,m);s.ao*=mix(1.,.60+.55*tuft,m);
      s.normal=normalize(mix(s.normal,G,m*.55)+(vec3(rrNoise(vUv*vec2(110.,220.)),rrNoise(vUv.yx*vec2(220.,110.)+5.),rrNoise(vUv*vec2(95.,190.)+9.))-.5)*m*.9);`});
  return {
    foliage:kit.surface({name:'foliage',...foliage,masks:true,scatter:true,alphaTest:.45,side:T.DoubleSide,specular:.35,leaf:{color:0xd8c271,strength:.55},wind:[.004,.10,.018],deform:SELF,fragmentHead:NEEDLES,surface:LEAVES}),
    fir:wood('bark fir',fir),cedar:wood('bark cedar',cedar),
    // Beyond a couple of hundred metres a tree is one card with eight views of it.
    // tone brings its brightness level with the last real mesh, which shades itself.
    far:(tile,tone=1)=>kit.surface({name:'far tree',map:farC,scatter:true,alphaTest:.24,side:T.DoubleSide,roughness:.9,leaf:{color:0xe4dc8c,strength:.18},
      uniforms:{uTile:{value:new T.Vector4(tile.W,tile.H,tile.v0,tile.v1)},uFarN:{value:farN},uTone:{value:tone}},
      vertexHead:`uniform vec4 uTile;flat out vec4 vTurn;
      vec3 rrFar(){
        // In a shadow map the card turns to the sun, so it throws the outline of the whole tree.
        #ifdef RR_DEPTH
        return rrRotate(vec4(-iRot.xyz,iRot.w),uSun.xyz);
        #else
        return rrRotate(vec4(-iRot.xyz,iRot.w),uEye.xyz-iPos.xyz);
        #endif
      }`,
      deform:'vec2 f=normalize(rrFar().xz);p=vec3(f.y,0.,-f.x)*position.x*uTile.x+vec3(0.,position.y*uTile.y,0.);'+SELF,
      vary:'vec3 far=rrFar();vUv=vec2((mod(floor(atan(far.x,far.z)/.7853982+.5),8.)+.5+position.x)/8.,mix(uTile.z,uTile.w,position.y));vTurn=iRot;',
      fragmentHead:'uniform sampler2D uFarN;uniform float uTone;flat in vec4 vTurn;',surface:'s.albedo*=uTone;vec3 o=rrTex(uFarN,vUv).rgb*2.-1.;s.ao=clamp(length(o)*1.05,.2,1.);s.normal=normalize(rrRotate(vTurn,o));'})
  };
}

// Place along the course, metres beside it, size, turn. Their bare side faces the trail and their roots end outside the fence.
// Two more numbers push one aside after the forest is laid out, so that all its neighbours stay where they are.
const GIANTS=[[150,-10.95,.96,.79,0,-.4],[161,11.4,1.02,-.26],[173.5,-10.3,1.06,-.52],[186,11.15,.92,1.83],[198,-11.2,1.1,-.13],[209,11.0,1,1.44],[293.5,-10.8,1,.79,-6.2,-.6],[298,12.6,.95,0,-10.4,1.2],[345,10.6,1.05,-1.05,3.2,.3],[352,-11.4,1.02,.26],[364,-13.5,1.1,0],[372,13,.98,.26]];

// Vine maples that catch the light where the sun breaks into the dark forest.
const VINES=[[148.5,13,.72],[170,12.6,.66],[197,13.2,.8],[278,12.8,.78],[289,14.6,.9,6.2,-1.1],[281,-13.4,.7],[347,13.6,.74],[357,-14.6,.8]];

// Young firs in loose groups where a hill would end in one clean line against the fog: place, metres beside it, size (1 is
// 3.5 m for kind a, 2.4 m for b). The lake stays in view between them.
const YOUNG={
  a:[[835.4,-17.8,1.25],[838.2,-16.0,.90],[843.4,-18.9,1.30],[845.7,-17.5,.92],[848.6,-19.7,1.06],[852.3,-18.8,1.42],[853.7,-16.7,.94],[855.1,-20.3,1.16],[860.4,-18.8,1.34],[862.5,-17.0,.86],[867.0,-17.2,1.14],[869.6,-16.1,1.36],[877.2,-16.3,1.22],[878.9,-14.7,.82],[885.3,-13.7,1.30],[891.4,-13.1,.84],
    [841.4,17.6,1.02],[843.3,19.5,1.34],[851.4,20.7,.98],[864.3,14.8,1.04],[972.7,21.6,1.12],[976.7,17.6,.86],[978.2,21.0,1.36],[984.9,16.8,.84],[988.2,20.2,1.40]],
  b:[[833.8,-16.2,1.16],[844.9,-20.9,1.38],[847.0,-16.0,1.12],[851.0,-17.3,1.42],[857.2,-17.5,1.22],[861.8,-20.4,1.32],[868.3,-18.5,1.14],[871.3,-16.8,1.26],[870.5,-14.5,.90],[875.6,-15.4,1.24],[883.5,-14.6,1.38],[887.3,-14.1,.96],
    [844.9,16.9,1.14],[849.5,18.5,1.40],[866.2,16.0,1.06],[980.3,23.0,1.28],[983.2,18.3,1.36]]};

const GATES=[70,167,373,546,879];
// Where the low sun must reach the trail through the forest: no crown stands in these bands, which run from the trail towards the sun.
const WINDOWS=[139,154,176,185,203,214,284,296,343,356],SUN=[.883,.469];
const lit=(S,x)=>{if(x>0||x<-60)return false;const X=center(S)+x;let s=S+x*.53;for(let i=0;i<2;i++)s=S-(center(s)-X)/SUN[0]*SUN[1];return WINDOWS.some(w=>Math.abs(s-w)<3.6);};

// How far each crown reaches out: rows for everything below 2, 4, 6, 8, 10, 13 and 17 m, one digit (base 36, 0.25 m)
// for each of 16 compass points. Written by work/aaa/art/trees/reach.py from the meshes.
const REACH={cedar:'ceghhgcdeedcabdd.gihiigddehjjjhgg.mnnligegghjjjhhj.mnnligegghjjjhhj.mnnligfgghjjjhhj.mnnligfgghjjjhhj.mnnligfgghjjjhhj',
  fir_mid_a:'fddddaaa9aa99adf.fededaabbaa99adf.fededaabbaa99adf.fededaabbaaaaadf.fededaabbaaaaadf.fededaabbaaaaadf.fededaabbaaaaadf',
  fir_mid_b:'cdda7778aba9988a.cdda8778aba9988a.cdda8878aba9988a.cdda8878aba9988a.cdda8878aba9988a.cdda8878aba9988a.cdda8878aba9988a',
  fir_tall_a:'5444444444445545.5444444444556545.hhebccefecaccbcf.ihfhikllifdcdghi.iknqrppmjhggfghi.koqqrppmjjijjhhi.ooqqrppnrrojjhim',
  fir_tall_b:'6664333446888875.adddefgfc89bbded.adgkopmhfededded.eegkopniijiihfed.fggkopniijiihfed.fggkopniijiihghh.fggkopniijiihghh',
  hero:'bbaa9bbbabbba99b.bbaa9bbbabbba99b.ddbbdeebbegfcded.egggfeeikjgffhgd.kghjiijjkjhihjnn.kilmlorqljjkimon.kilmvzyvojmpomon',
  maple_a:'57889aa9aa864443.cdeedeeggfffeeec.cdeeeeegggghhfec.cdeeeeegggghhfec.cdeeeeegggghhfec.cdeeeeegggghhfec.cdeeeeegggghhfec',
  maple_b:'68bcbbaaabcdccb9.cdedefededcddddb.cdedefededcddddb.cdedefededcddddb.cdedefededcddddb.cdedefededcddddb.cdedefededcddddb',
  sapling_a:'4444444454455544.4444444454455544.4444444454455544.4444444454455544.4444444454455544.4444444454455544.4444444454455544',
  sapling_b:'4333444333333444.4333444333333444.4333444333333444.4333444333333444.4333444333333444.4333444333333444.4333444333333444',
  snag:'5554444454444445.5787756887644445.8998756887644446.9aa9756887654478.9aa9756887654578.9aa9756887654578.9aa9756887654578'};
const ROWS=[2,4,6,8,10,13,17];
// Nothing may hang into the space of riders and camera: turn a tree until its short side faces the trail. No turn fits: no tree.
function turned(kind,s,x,y,size,yaw,edge=7.6) {
  const side=Math.sign(x),open=opening(s),top=((open?11:5.6)+Math.max(0,floor(s,side*6.6)-y))/size,R=REACH[kind],row=17*Math.max(0,ROWS.findIndex(h=>h>=top)<0?6:ROWS.findIndex(h=>h>=top));
  // The trail bends, so its nearest edge does not lie straight across.
  const bend=(center(s+3)-center(s-3))/6,to=Math.atan2(-side*bend,-side),far=Math.hypot(1,bend)*size*1.16,room=Math.abs(x)-(open?9.3:edge);
  for(let i=0;i<16;i++){
    const turn=yaw+(i&1?1:-1)*(i+1>>1)*TAU/16,k=((Math.round((to+turn)/TAU*16)%16)+16)%16;
    if(parseInt(R[row+k],36)*.25*far<room)return turn;
  }
  return null;
}

// The roof of the covered bridge: from, to, half its width and its height above the trail, each with a hand's breadth to spare.
const ROOF=[300.6,341.4,10.9,10.2];
// Room left between the roof and a crown standing at s, X with this turn; below zero it would grow into it.
function spare(kind,s,X,y,size,yaw) {
  const at=Math.min(Math.max(s,ROOF[0]),ROOF[1]),c=center(at),side=Math.sign(X-c),dx=c+side*Math.min(Math.abs(X-c),ROOF[2])-X,dz=s-at,to=Math.atan2(dz,dx);
  const top=(base(at)+ROOF[3]-y)/size,row=17*Math.max(0,ROWS.findIndex(h=>h>=top)<0?6:ROWS.findIndex(h=>h>=top));let reach=0;
  for(let i=-1;i<2;i++)reach=Math.max(reach,parseInt(REACH[kind][row+((Math.round((to+yaw)/TAU*16)+i)%16+16)%16],36)*.25*(i?.92:1));
  return Math.hypot(dx,dz)-reach*size*1.12;
}
// Trees beside the bridge turn their short side to it or step back; where there is no room for that, none stands.
function beside(t) {
  if(t.s<ROOF[0]-9||t.s>ROOF[1]+9)return true;
  for(let k=0;k<11;k++){
    const x=t.x+Math.sign(t.x)*k*.5,X=center(t.s)+x,y=k?floor(t.s,x):t.y;if(k&&(kept(t.s,x,1)||wet(t.s,x)||Math.abs(floor(t.s,x+1)-floor(t.s,x-1))>2.4))continue;
    for(let i=0;i<(t.kind==='hero'?1:16);i++){const yaw=t.yaw+(i&1?1:-1)*(i+1>>1)*TAU/16;if(spare(t.kind,t.s,X,y,t.size,yaw)>=0){Object.assign(t,{x,X,y,yaw});return true;}}
  }
  return false;
}

// Gondolas cross the trail on three ropes (LIFT and LINES in life.mjs). A fir below them stays shorter than the cabins hang.
const LIFT=[56,296,863],HIGH={fir_tall_a:[19,4],fir_tall_b:[16,3.4],cedar:[21,4],fir_mid_a:[11,2.3],fir_mid_b:[8.4,2]};
function below(t) {
  if(HIGH[t.kind])for(const [i,s] of LIFT.entries()){
    const d=Math.abs(t.s-s);if(d>9)continue;
    const right=t.x>0,mid=Math.abs(t.x)<=31,far=right?(i===1?78:140):-150-3*i,over=right?(i===1?17:24):26;
    const [xa,ya,xb,yb]=mid?[-31,18.5,31,21.42]:[right?31:-31,right?21.42:18.5,far,floor(s,far)-base(s)+over];
    const room=base(s)+ya+(yb-ya)*(t.x-xa)/(xb-xa)-.001*Math.abs((t.x-xa)*(xb-t.x))-5-t.y,[tall,wide]=HIGH[t.kind],top=tall*t.size;
    if(room<top&&d-3<wide*t.size*(1-Math.max(0,room)/top)**.8)t.size=Math.max(.35,room/tall);
  }
  return t;
}

// Which trees stand where, thinned so that neighbours keep their distance. Laid out once; others may read the list, not change it.
let plan=null;
export const forest=()=>plan||(plan=grow());
function grow() {
  const r=rng(447),out=[],cells=new Map(),key=(a,b)=>a*4096+b;
  const free=(x,z,d)=>{
    const i=Math.floor(x/8)+400,j=Math.floor(-z/8)+400;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const [u,v,e] of cells.get(key(i+a,j+b))||[])if((u-x)**2+(v-z)**2<((d+e)*.5)**2)return false;
    const k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push([x,z,d]);return true;
  };
  function plant(kind,s,x,size,space,tint) {
    const X=center(s)+x,e=Math.min(1.2,Math.abs(x)-9.7);
    if(Math.abs(floor(s,x+e)-floor(s,x-e))>2.1*e||Math.abs(floor(s+e,x)-floor(s-e,x))>2.1*e||!free(X,-s,space))return false;
    const y=floor(s,x),yaw=turned(kind,s,x,y,size,r()*TAU);if(yaw===null)return false;
    out.push({kind,s,x,X,y,z:-s,size,yaw,tint});return true;
  }
  // Needles run from blue-green to olive, some trees dark, some pale.
  const green=()=>{const v=.70+.50*r()**1.2,w=r()+r()-1;return [v*(1+.24*w),v*(1+.05*w),v*(1.02-.26*w)];};
  const gold=()=>[[1,.94,.9],[1.05,.44,.36],[1.02,1.3,.8],[.80,.32,.36],[1.12,.80,.55]][Math.floor(r()*5)].map(c=>c*(.84+.30*r()));
  // The giants: old growth that the trail was laid around. They come first, everything else keeps its distance.
  for(const [s,x,size,yaw] of GIANTS){const X=center(s)+x;if(kept(s,x,1)||wet(s,x)||!free(X,-s,7))continue;out.push({kind:'hero',s,x,X,y:floor(s,x)-.12,z:-s,size,yaw:(x>0?Math.PI:0)+yaw,tint:green()});}
  const g=rng(88);
  for(const [s,x,size] of VINES){
    const X=center(s)+x,y=floor(s,x),yaw=turned('maple_b',s,x,y,size,g()*TAU);if(yaw===null||kept(s,x,1)||wet(s,x)||!free(X,-s,3.4))continue;
    out.push({kind:'maple_b',s,x,X,y,z:-s,size,yaw,tint:[[.80,1.06,.66],[.86,1.32,.70],[.76,.66,.46]][Math.floor(g()*3)].map(c=>c*(.80+.24*g()))}); // calmer than on the cliff: they stand in the shade
  }
  // From the trail outwards: a loose front row, then the stand behind it.
  for(let s=-70;s<FINISH+130;s+=1.15)for(let k=0;k<3;k++) {
    const d=r()<.5?-1:1,a=10.4+r()**1.45*66,x=d*a,S=s+r()*1.15,wood=forestDepth(S),fall=autumn(S),field=meadow(S),lake=smooth((S-838)/40),top=smooth((118-S)/70);
    // Nothing hangs into the view of a gate and its signs.
    const inner=opening(S)?21:field>.5?17:GATES.some(g=>S>g-32&&S<g+4)?13.5:0;if(a<inner+r()*5||kept(S,x,1.5)||wet(S,x)||lit(S,x))continue;
    // The sun comes from the left, so that side stays open where light should reach the trail.
    const sun=d<0?1:0,clump=noise(S*.035+d*9,a*.045+3);
    let density=.30+.62*wood-.17*top-.22*field*(a<34?1:.2)+.12*lake*(1-sun)+(clump-.5)*.9;
    if(sun&&a<46)density-=.24-.11*wood;
    if(r()>density)continue;
    const tall=wood*.5+.30*(1-top)*(1-fall*.5),u=r();
    if(fall>.25&&u<fall*.62&&a<44)plant(r()<.55?'maple_a':'maple_b',S,x,.8+r()*.5,4.4,gold());
    else if(u<.05)plant('snag',S,x,.8+r()*.5,3,[1,1,1]);
    else if(wood>.3&&u<.05+.26*wood){if(a>12.4)plant('cedar',S,x,.82+r()*.5,6.6,green());}
    else if(r()<tall){plant(r()<.5||a<14?'fir_tall_a':'fir_tall_b',S,x,(.72+r()*.42)*(1-.3*top),5.2,green());}
    else plant(r()<.5?'fir_mid_a':'fir_mid_b',S,x,(.62+r()*.55)*(1-.25*top),3.6,green());
  }
  // Young trees fill the gaps.
  for(let s=-60;s<FINISH+80;s+=2.6)for(let k=0;k<2;k++){
    const d=r()<.5?-1:1,a=8.8+r()**1.5*22,x=d*a,S=s+r()*2.6;
    if(opening(S)&&a<17||kept(S,x,.6)||wet(S,x)||r()<.55*meadow(S)||r()<.35)continue;
    plant(r()<.5?'sapling_a':'sapling_b',S,x,.55+r()*.75,1.7,green());
  }
  for(const [k,list] of Object.entries(YOUNG))for(const [s,x,size] of list){const v=green();out.push({kind:'sapling_'+k,s,x,X:center(s)+x,y:floor(s,x)-.03,z:-s,size,yaw:r()*TAU,tint:v.map(c=>c*1.08)});}
  for(const [kind,list,sink] of [['hero',GIANTS,.12],['maple_b',VINES,0]])for(const v of list){
    const [ds,dx]=v.slice(-2),t=v.length>(kind==='hero'?4:3)&&out.find(t=>t.kind===kind&&t.s===v[0]);if(!t)continue;
    t.s+=ds;t.x+=dx;t.X=center(t.s)+t.x;t.y=floor(t.s,t.x)-sink;t.z=-t.s;
  }
  // The lake is wider than the arm that wet() knows. Left out here and not above, so that every other tree stays where it is.
  return out.filter(t=>t.x>0||t.s<850||lakeEdge(t.s,t.x)>.9).filter(beside).map(below);
}
// The far side of the valley, planted on world coordinates.
export function hillside() {
  const r=rng(230),out=[];
  for(let i=0;i<9000;i++){
    const d=i%2?1:-1,x=d*(72+r()**.8*186),z=90-r()*1440;
    if(noise(x*.021,z*.021)<.30*r())continue;
    const u=r(),v=.62+.42*r(),w=r()+r()-1;
    out.push({kind:u<.34?'fir_tall_a':u<.68?'fir_tall_b':u<.85?'fir_mid_a':'fir_mid_b',X:x,y:Math.max(valleyY(x,z),floor(-z,x-center(-z)))-.4,z,size:.62+r()*.5,yaw:r()*TAU,tint:[v*(1+.2*w),v*(1+.04*w),v*(1-.22*w)]});
  }
  return out;
}

// Reach and density of each crown, for the light that gets through to the ground.
const CROWN={fir_tall_a:[4.4,.62],fir_tall_b:[3.8,.62],fir_mid_a:[2.4,.55],fir_mid_b:[2,.5],cedar:[4.2,.72],maple_a:[4.2,.42],maple_b:[3.3,.38],sapling_a:[.9,.3],sapling_b:[.8,.3],snag:[1,.2],hero:[6,.6]};

const FAR_TONE={fir_tall_a:.66,fir_tall_b:.72,fir_mid_a:.86,cedar:.90};

export async function createForest(kit) {
  const [M,trees]=await Promise.all([treeMaterials(kit),kit.assets.pack('models/trees.rrm')]);
  const near=forest(),far=hillside(),crowns=[],kinds={};
  for(const t of [...near,...far])(kinds[t.kind]||(kinds[t.kind]=[])).push({x:t.X,y:t.y,z:t.z,size:t.size,yaw:t.yaw,tint:t.tint});
  for(const t of near){const [r,k]=CROWN[t.kind];crowns.push([t.X,t.z,r*t.size,k]);}
  const card=new T.PlaneGeometry(1,1).translate(0,.5,0),{species,impostor}=trees.meta;
  for(const [kind,items] of Object.entries(kinds)) {
    if(!species[kind])continue;
    const small=kind.startsWith('sapling'),giant=kind==='hero',to=small?[12,30,110]:giant?[30,72,2600]:kind.startsWith('fir_mid')?[24,50,130]:kind.startsWith('maple')?[26,60,150]:[27,54,140],bark=M[species[kind].bark];
    for(const part of ['wood','leaf']){
      // The stem of a young tree is thinner than a pixel beyond its second level.
      const lods=(small&&part==='wood'?[0,1]:[0,1,2]).map(i=>({geometry:trees.meshes[`${kind}_${i}_${part}`],material:part==='wood'?bark:M.foliage,to:to[i]})).filter(l=>l.geometry);
      if(part==='leaf'&&!giant&&!small)lods.push({geometry:card,material:M.far(impostor.tiles[kind],FAR_TONE[kind]||1),to:2600});
      // Near shadows come from real branches; on the horizon one card facing the sun is enough, trunk included.
      // Stems hidden in their own crown throw no shadow of their own.
      const cast=part==='wood'?(small||kind.startsWith('fir_mid')?null:kind.startsWith('maple')||kind==='snag'?[1,1,null,null]:[2,2,2,null]):
        kind==='snag'?null:small?[1,1,null,null]:kind.startsWith('maple')?[1,1,2,null]:giant?[2,2,2,null]:[2,2,2,3];
      kit.scatter.add({name:kind+' '+part,lods,items,sized:false,band:kind.startsWith('maple')?.05:.10,...(cast?{cast}:{})});
    }
  }
  return {crowns,count:near.length,far:far.length};
}
