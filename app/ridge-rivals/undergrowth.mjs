// Ferns, grass, flowers, shrubs and litter, sown by what would grow there:
// alpine summit, wet cedar forest, meadow, autumn bluff, lake shore.
// A brow of turf follows the ragged line where dirt turns to green. Behind it
// quilts close the ground: moss with sorrel and low salal under the trees,
// thickets of fern, long grass in the open. Each covers a square metre or two.
// On them stand ferns in groups, shrubs, and beds of one flower kind each.
// Everything is held back by its own reach, measured to the tips of its fronds.
import * as T from 'three';
import {base,bank,center,clamp,smooth,mix,noise,autumn,forestDepth,meadow,ramp,LANE,FINISH,BRIDGE,HITS} from './course.mjs';
import {heading,bend} from './race.mjs';
import {floor,climate,along} from './land.mjs';
import {forest} from './forest.mjs';
import {TAU,rng,kept,wet} from './plots.mjs';

// Vertex alpha holds (kind + tone) / 4: kind 0 is a frond, 1 a leaf or flower, 2 a blade of grass, 3 a picture of a whole group.
const LOOK=`float mark=vCol.a*4.,kind=floor(mark),tone=fract(mark),soft=max(fwidth(tex.a),mix(.0001,.42,smoothstep(.7,2.4,lod)));
  // Far fronds thin out between their leaflets instead of closing into straps.
  if(kind<.5&&(tex.a-RR_CUT)/soft+.5<.2+.6*rrNoiseAt(gl_FragCoord.yx))discard;
  // Blades of grass and whole groups carry the light of the tuft on both sides. Leaves lift theirs a little towards the sky.
  if(kind>1.5){if(!gl_FrontFacing){s.normal=-s.normal;G=-G;}}
  else s.normal=normalize(s.normal+vec3(0.,.45,0.));
  s.rough=max(s.rough,kind>.5?.62:.5);
  s.albedo*=mix(vec3(.74,.82,.80),vec3(1.24,1.14,.96),tone);
  // Autumn grass is dull, and dead in places: some blades and whole patches have gone to straw.
  if(kind>2.5){float k=rrNoise(vWorld.xz*.42+3.)*.55+rrNoise(vWorld.xz*1.6+21.)*.45;s.albedo*=mix(vec3(.60,.70,.74),vec3(1.24,1.18,.98),smoothstep(.2,.8,k));}
  if(kind>1.5){
    float grey=dot(s.albedo,vec3(.3,.59,.11));s.back=mix(s.back,vec3(dot(s.back,vec3(.3,.59,.11))),.55);
    if(kind<2.5){float dry=smoothstep(.62,1.02,rrNoise(vWorld.xz*.6+9.)*.75+tone*.55);s.albedo=mix(mix(s.albedo,vec3(grey),.16),grey*vec3(1.62,1.22,.62),dry*.8);}
  }`;
export async function plantMaterial(kit) {
  const maps=await kit.assets.maps('textures/plants/plants',{cutout:true});
  // Hardly any gloss: at grazing sun it would bleach red and green leaves to cream.
  return kit.surface({name:'plants',...maps,masks:true,scatter:true,alphaTest:.45,side:T.DoubleSide,specular:.1,leaf:{color:0xd8e27a,strength:.85},wind:[.08,.05,0],push:1,surface:LOOK});
}

// How each kind is drawn: how far each of its levels reaches (metres at size 1), and the level that throws shadows into each map.
const BIG=[1,1,null,null],BUSH=[null,1,null,null],FERN=[1,2,null,null],SMALL=[1,null,null,null],SEEN={
  carpet:[[8,72],null],thicket:[[11,80],null],sward:[[8,66],null],drift_l:[[90],null],drift_p:[[90],null],drift_d:[[90],null],
  fringe:[[7,42],BIG],clover:[[15],null],grass_short_a:[[6.5,34],SMALL],grass_tall:[[9,44],BIG],sedge:[[27],null],
  fern_c:[[7,15,40],SMALL],fern_b:[[8.5,18,50],FERN],fern_a:[[9,18,52],FERN],bracken:[[13,80],BUSH],salal:[[13,80],BUSH],huckleberry:[[13,84],BUSH],maple_shrub:[[15,110],BUSH],
  lupine:[[8,36],null],paintbrush:[[8,36],null],daisy:[[7,25],null],poppy:[[24],null],fireweed:[[10,48],null],
  mushroom_a:[[9],null],mushroom_b:[[9],null],cone:[[8],null],twig:[[8],null],leaf_a:[[15],null],leaf_b:[[15],null]
};

// The ragged line between dirt and green, worked out as soil.mjs paints it (`trail` there, rrHash and rrNoise in render/glsl.mjs).
// When that line changes, this must follow: work/aaa/art/undergrowth/edge.mjs tells by how much the two differ.
const f=Math.fround,part=v=>f(v-Math.floor(v)),K=f(33.33);
function hash(x,y) {
  let a=part(f(x*f(.1031))),b=part(f(y*f(.1030))),c=part(f(x*f(.0973)));const d=f(f(f(a*f(b+K))+f(b*f(c+K)))+f(c*f(a+K)));
  a=f(a+d);b=f(b+d);c=f(c+d);return part(f(f(a+b)*c));
}
function grain(x,y) {const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);}
// Distance from the middle of a lane, measured along its curved ground.
const unroll=(x,k)=>{const a=Math.abs(x),e=clamp((a-1.45)/1.55),c=1.2903*k*e,q=Math.sqrt(1+c*c);return Math.sign(x)*(Math.min(a,1.45)+.775*(e*q+Math.log(c+q)/(1.2903*k))+Math.max(a-3,0));};
const berm=(x,turn)=>.21+Math.max(0,-Math.sign(x)*turn)*1.26;
let row={};
// What the ground knows about a row: bend, metres along, and where the racing line runs.
const trail=s=>{if(row.s!==s){const turn=bend(s),L=along(s),x=(.62*Math.sin(L*.061)+.4*Math.sin(L*.137+1.3))*(1-.6*Math.abs(turn))-1.6*turn;row={s,turn,L,X:center(s),line:unroll(x,berm(x,turn))};}return row;};
const green=(s,x)=>{
  const {turn,L,X,line}=trail(s),lane=x<0?-1:1,off=x-lane*LANE,q=unroll(off,berm(off,turn))-line;
  return Math.abs(off)+.7875*(grain((q+lane*17)*1.1,L*.42)-.5)+.4725*(grain(q*4.6,(L+lane*9)*2.1)-.5)+.35*(grain((X+x)*2.7+9,-s*2.7+9)-.5)>3.05;
};
const FROM=-40,TO=FINISH+58,STEP=.25;
// Four lines, left to right: outer left, both sides of the median, outer right. Distances from the centre line.
function edges() {
  const n=Math.ceil((TO-FROM)/STEP)+2;
  return [-1,-1,1,1].map((d,k)=>{
    const mid=k===1||k===2,line=new Float32Array(n);
    for(let i=0;i<n;i++){const s=FROM+i*STEP;let a=mid?.1:7.35;while(mid?a<1.35&&green(s,d*a):a>6.05&&green(s,d*a))a+=mid?.05:-.05;line[i]=a;}
    return s=>{const t=clamp((s-FROM)/STEP,0,n-1.001),i=Math.floor(t);return mix(line[i],line[i+1],t-i);};
  });
}

// What stands along the verge in signs.mjs, so that no plant hides it: [s from, s to, side, |x| to, tallest plant].
function boards() {
  const open=s=>s<-4||s>=FINISH+20||HITS.some(h=>s>=h.s-16&&s<h.s+h.flight+14)||s>=BRIDGE[0]-2&&s<=BRIDGE[1],list=[],prints=[];
  const before=(s,d,x,tall,run)=>list.push([s-run,s+.8,d,x,tall]);
  // Groups of flags and boards at the turns: [s, side, how many] and [s, side].
  for(const [s,d,n] of [[24.5,1,3],[127.5,-1,3],[172.6,1,2],[386.5,-1,2],[454,1,3],[551.5,1,2],[579.5,-1,2],[700,1,2],[884,1,2],[990,-1,3]])for(let i=0;i<n;i++)before(s+2.35*i,d,10.4,.66,4);
  for(const [s,d] of [[39,1],[45,1],[77,-1],[152,1],[164.5,1],[214.5,-1],[354,1],[488,-1],[541,1],[645,-1],[686,1],[692,1],[742,-1],[861,-1],[894,1],[900,1],[928,-1]])before(s,d,11.6,.85,6);
  for(const s of [1,7,13,FINISH-3,FINISH+3,FINISH+9])before(s,0,9.6,.62,1.6);
  for(const [t,d] of [[-29,1],[-23,1],[-16,1],[-9.5,1],[-25,-1],[-13,-1]])before(FINISH+t,d,9.7,.62,2.5);
  for(const {s,flight,judged} of HITS){if(judged)for(const d of [30,15])before(s-d,0,11,.62,4.5);for(const t of judged?[-12,-8,flight,flight+5]:[-12,flight])before(s+t,0,10.2,.62,2.5);before(s,0,11.4,.8,4);}
  for(const s of [70,167,373,546,879,4,FINISH])list.push([s-1.5,s+1.5,0,8.9,.16]);
  const fence=s=>s<19||s>FINISH-30||Math.abs(heading(s))>.48||s>855&&s<993;
  for(let s=5;s<FINISH+20;s+=3)if(!open(s)&&fence(s)&&(s%9===2&&s!==371||s===5||s===374))prints.push([s-1.8,s+3.1]);
  prints.push([FINISH-32,FINISH+14]);
  return {
    top:(s,x)=>{let h=9;const a=Math.abs(x);for(const b of list)if(s>b[0]&&s<b[1]&&a<b[3]&&b[2]*x>=0)h=Math.min(h,b[4]);return h;},
    // Printed mesh hangs on some fences: anything taller than its lower hem stays behind it.
    front:s=>prints.some(b=>s>b[0]&&s<b[1])?7.06:6.70
  };
}

const TURF=/fringe|clover|short|carpet|sward/;
// Heights of the ground as drawn, kept once worked out. Columns as in land.mjs, where the ground runs straight between them.
const COLS=[6.65,6.9,7.2,7.55,7.95,8.4,8.9,9.5,10.1,10.8,11.5,12.3,13.1,14,15,16,16.69,19.5,22,25,28,31.5,35,39,43];
function heights() {
  const n=COLS.length,S0=FROM-12,kept=new Float32Array((TO-S0+24)*4*n).fill(NaN),step=Uint8Array.from({length:44*4},(_,i)=>Math.max(0,COLS.findLastIndex(c=>c<=i/4)));
  const at=(j,i,d)=>{const k=(j*2+(d>0?1:0))*n+i;let v=kept[k];if(v!==v)v=kept[k]=floor(S0+j/2,d*COLS[i]);return v;};
  return (s,x)=>{
    const a=Math.abs(x),d=x<0?-1:1,u=(s-S0)*2,j=Math.floor(u),f=u-j;if(a<=6.65||a>=43||j<0||s>TO+10)return floor(s,x);
    let i=step[Math.floor(a*4)];while(i<n-2&&COLS[i+1]<a)i++;const g=(a-COLS[i])/(COLS[i+1]-COLS[i]);
    return mix(mix(at(j,i,d),at(j,i+1,d),g),mix(at(j+1,i,d),at(j+1,i+1,d),g),f);
  };
}
// The lake village fills far less than the stretch plots.mjs sets aside for it: the cabins, the jetty, and people at the fence.
const HOMES=[[883,888.8,-11.8,-9.5],[974.6,981,-11.9,-9.5]],DOORS=[[997,-21.5,4.6],[996.5,-32.5,4.2],[1003,-41,4.2],[984.5,-33.5,5.2],[992.5,-26,2.4],[999,-15.8,2.4]];
const busy=(s,x)=>s>858&&s<1006&&x<-9.5&&x>-55?HOMES.some(([a,b,c,d])=>s>a&&s<b&&x>c&&x<d)||DOORS.some(([a,b,q])=>Math.hypot(s-a,x-b)<q):kept(s,x);
const crowd=s=>HITS.some(h=>h.judged&&s>h.s-3&&s<h.s+17);
// Where a berm stands between the two riders nothing may hide the other one: the strip stays below 12 cm.
const LOW=[[352,357],[489,494],[546,551],[689,700],[741,746],[898,903],[914,919]],low=s=>LOW.some(([a,b])=>s>a-1.5&&s<b+1.5);
// Banks that fill the picture as the trail turns towards them: here the groups stand where they look best.
const BANKS=[[42,10],[47.5,14.5],[53,9.6],[60,13.5],[116.5,10.6],[122.5,15],[126.5,9.4],[130.5,13.2],[134.5,17.6],[138,10],[142.5,14.6],[119,-10.2],[128,-13],[246,10.2],[250.5,14.6],[255.5,9.8],[260,16],[265,12],[563,10],[568,14.4],[573.5,9.5]];
// Stumps in rocks.mjs that ferns have grown around.
const STUMPS=[[118,11],[156,11],[186,11.2],[290,11],[350.7,10.8],[124,-11],[194,-10],[782,11],[866,10.2],[934,10.2]],MORE=[[242,-12.6],[888.4,11.9],[992,10.2],[840,-11],[868,-11],[926,-10.2],[853,-17],[867.2,-16.6],[879,-14.6],[848.5,20.3],[864,14.2],[978,13.2],[990,19.6]];
export function sow(meshes,detail=1) {
  let r=rng(901);const out={},line=edges(),{top,front}=boards(),trees=forest(),floor=heights(),slope=s=>center(s+.5)-center(s-.5);
  const between=(a,b,k=1)=>a+(b-a)*r()**k,pick=list=>list[Math.min(list.length-1,Math.floor(r()*list.length))];
  // Trunks by 6 m of trail, so plants gather round them and never grow through them.
  const near=new Map();for(const t of trees)if(!/sapling/.test(t.kind))for(let j=-1;j<2;j++){const k=Math.floor(t.s/6)+j;near.set(k,[...near.get(k)||[],t]);}
  const inTrunk=(s,x,d)=>(near.get(Math.floor(s/6))||[]).some(t=>(t.s-s)**2+(t.x-x)**2<(d*t.size)**2);

  // How far a plant sticks out, in 32 directions, at size 1. Of tall ones only what stands above the ankle counts.
  const shape={};for(const name in SEEN){
    const reach=new Float32Array(33),from=TURF.test(name)?-1:.07;let high=0;
    for(const g of [0,1,2].map(i=>meshes[name+'_'+i]))if(g){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);high=Math.max(high,y);if(y>from)for(let k=0;k<33;k++)reach[k]=Math.max(reach[k],x*Math.cos(k*TAU/32)+z*Math.sin(k*TAU/32));}}
    shape[name]={reach,high};
  }
  // Reach across the trail, towards d, of a plant turned by yaw where the trail runs aslant by m.
  const across=(name,yaw,d,m)=>{const u=d*Math.cos(yaw)-d*m*Math.sin(yaw),v=d*Math.sin(yaw)+d*m*Math.cos(yaw),t=((Math.atan2(v,u)/TAU+1)%1)*32,i=Math.floor(t),e=shape[name].reach;return Math.max(e[i],e[i+1])*Math.hypot(1,m);};
  // The crag right of the trail and the walls of the gorge are bare rock where they are steep.
  const cliff=(s,x)=>(x>8.6&&s>592&&s<768||Math.abs(x)>8.6&&s>286&&s<358)&&Math.hypot(floor(s,x+.35)-floor(s,x-.35),floor(s+.35,x)-floor(s-.35,x))>.62;
  const barred=(s,x)=>{const a=Math.abs(x);return ramp(s)>.02&&a<8.45||s>BRIDGE[0]-1&&s<BRIDGE[1]+1&&a<10.4||wet(s,x)||busy(s,x)&&a>8.4||a<1&&(Math.abs(s-4)<.9||Math.abs(s-FINISH)<.9)||s>FINISH-33&&s<FINISH+15&&a>6.85&&a<7.35;};
  const n=new T.Vector3(),up=new T.Vector3(0,1,0),q0=new T.Quaternion(),turn=new T.Quaternion();
  // The brow of a hill hides what stands behind it: [how steeply one looks up at it] by 4 m of trail and 1 m aside.
  const brow=new Map(),looks=(s,a,d)=>(floor(s,d*a)-base(s)-2.7)/(a+3.6);
  const hidden=(s,x,tall)=>{
    const a=Math.abs(x),d=x<0?-1:1;if(a<13)return false;let least=9;
    for(const o of [0,8,20]){const j=Math.round((s-o)/4),k=(j*2+(d>0?1:0));let v=brow.get(k);if(!v){v=[];let m=-9;for(let q=8;q<36;q++){m=Math.max(m,looks(j*4,q,d));v[q]=m;}brow.set(k,v);}least=Math.min(least,v[Math.min(35,Math.floor(a-1))]);}
    return looks(s,a,d)+(tall+.25)/(a+3.6)<least;
  };
  // Turned to the lie of the land: k 1 lies flat on it, 0 stands upright. e: how much ground it lies on.
  function lie(s,x,yaw,k=1,e=.15) {
    n.set(k*(floor(s,x-e)-floor(s,x+e)),2*e,k*(floor(s+e,x)-floor(s-e,x))).normalize();
    return q0.setFromUnitVectors(up,n).multiply(turn.setFromAxisAngle(up,yaw)).toArray();
  }
  const put=(name,s,x,size,yaw,tint,quat,sink=.012)=>{(out[name]??=[]).push({x:center(s)+x,y:floor(s,x)-sink*size,z:-s,size,yaw,tint,quat});return true;};
  const hue=(v,w=0,c=0)=>[v*(1+w),v,v*(1-w+c)],soft=(lo=.84,hi=1.16,w=.07)=>hue(between(lo,hi),(r()-.5)*2*w);
  // Stands something tall as near the trail as asked, tips clear of the lanes, the camera behind the rider, and the boards.
  function stand(name,s,x,size,tint=soft(),yaw=r()*TAU,sink) {
    const d=x<0?-1:1,{high}=shape[name];let a=Math.abs(x);
    if(a<11.8){
      const m=slope(s);size=Math.min(size,(a<1?low(s)?.11:.42:top(s,x))/high);if(size<(a<1?.24:.34))return false;
      if(a<1){const e=Math.max(across(name,yaw,1,m),across(name,yaw,-1,m)),most=(name==='grass_tall'?.80:.66)-a;if(name==='fern_c')size=Math.min(size,most/e);if(e*size>most+.001||size<.26)return false;}
      else a=Math.max(a,(size*high>.27?front(s):6.70)+across(name,yaw,-d,m)*size*1.06+.10*r());
    }
    // The log propped up beside the trail stays in view.
    if(s>196&&s<206&&d*a>9&&d*a<14)size=Math.min(size,.48/high);
    if(barred(s,d*a)||a>8.8&&inTrunk(s,d*a,.72)||cliff(s,d*a)&&r()>.10||hidden(s,d*a,size*high))return false;
    return put(name,s,d*a,size,yaw,tint,null,sink);
  }
  // Gaps in the turf of the strip, kept for what grows there in its place.
  const gaps=new Map(),gap=(s,x)=>(gaps.get(Math.floor(s))||[]).some(([a,b,q])=>(a-s)**2+(b-x)**2<q*q);
  // Turf may lean over the dirt, 0.25 m at most.
  function turf(name,s,x,size,tint,yaw=r()*TAU,k=0,sink) {
    const d=x<0?-1:1,m=slope(s);let a=Math.abs(x);if(a<1&&gap(s,x))return;if(a<2&&low(s))size=Math.min(size,.112/shape[name].high);
    if(a<2){const e=Math.max(across(name,yaw,1,m),across(name,yaw,-1,m))*size;if(a+e>.88)a=.88-e;if(a<0)return;}
    else a=Math.max(a,6.42+across(name,yaw,-d,m)*size);
    if(!barred(s,d*a))put(name,s,d*a,size,yaw,tint,k?lie(s,d*a,yaw,k):null,sink);
  }
  // A quilt lies on the land and its rim dives into it.
  function quilt(name,s,x,size,tint,far) {
    const d=x<0?-1:1,yaw=r()*TAU,{high}=shape[name];let a=Math.abs(x);
    if(a<11.8){size=Math.min(size,top(s,x)/high);a=Math.max(a,(size*high>.30?front(s):6.66)+across(name,yaw,-d,slope(s))*size*.93);}
    x=d*a;if(busy(s,x)&&a>8.4&&crowd(s)){if(name!=='carpet')return false;size=Math.min(size,.8);}else if(barred(s,x))return false;
    if(cliff(s,x)||!far&&hidden(s,x,size*high))return false;
    return put(name,s,x,size,yaw,tint,lie(s,x,yaw,1,.40*size),.006);
  }
  const known=new Map(),zone=(s,x)=>{const i=Math.round(s),j=Math.round(x*2),k=i*256+j;let q=known.get(k);if(!q)known.set(k,q=survey(i,j/2));return q;};
  const survey=(s,x)=>{
    const c=climate(s,x),wood=Math.max(forestDepth(s),.75*smooth((s-104)/34)*smooth((378-s)/40)),field=meadow(s),fall=autumn(s),lake=smooth((s-838)/40),high=smooth((118-s)/70),a=Math.abs(x);
    return {...c,wood,field,fall,lake,high,a,ferny:Math.max(wood,.95*smooth((s-94)/14)*smooth((382-s)/30),.80*smooth((s-790)/22),.12+.2*fall),shore:smooth((s-800)/14),lush:clamp(.22+.72*c.moist+.30*c.grassy-.6*c.stony),sun:clamp(.10+field+.35*high+.4*lake+.22*fall-.6*wood),patch:.72*noise(s*.17+60,x*.21+11)+.28*noise(s*.62,x*.66+5),dry:.58*noise(s*.13+8,x*.19+2)+.30*noise(s*.71+3,x*.9)+.10*high+.14*fall-.10*wood};
  };
  // Darker and cooler in the shade, yellower in the open.
  const fern=q=>{const v=between(.90,1.36)*(1+.16*q.wood),w=.10*(1-q.wood)+.07*(r()-.35);return [v*(.92+w),v*(1+.3*w),v*(1-1.5*w)];};
  // Grass runs from dull green to straw, by patches and by tufts.
  const blades=q=>{const v=between(.70,1.10),k=smooth((q.dry+.42*r()-.60)*2.6);return [v*mix(.94,1.24,k),v*mix(.97,.98,k),v*mix(.96,.84,k)];};

  // The strip and the brow rise and fall: knee-deep here, grazed to the ground there.
  const deep=(s,k)=>mix(.58,1.42,smooth((noise(s*.40+k*17,5.1)-.28)*2.3));
  // Clumps of small ferns, and daisies in the meadow, fill gaps in the strip and stand out from the grass around them.
  const steady=r;r=rng(417);
  for(let s=FROM+4;s<TO-4;s+=2.5){
    const S=s+2.1*r(),x=.62*(r()-.5),q=zone(S,x),R=between(.24,.42),open=r()<q.field*.8;if(low(S)||r()>.42+.34*noise(S*.11,3)+.2*q.wood||barred(S,x))continue;
    for(let i=Math.floor(S)-1;i<Math.floor(S)+2;i++)gaps.set(i,[...gaps.get(i)||[],[S,x,R]]);
    for(let i=0,c=open?5:2+Math.floor(3.4*r());i<c;i++)stand(open?'daisy':'fern_c',S+R*1.5*(r()-.5),x+R*1.1*(r()-.5),open?between(.55,.9):between(.62,1.05),open?soft():fern(q).map((v,i)=>v*[1.10,.98,1.22][i]));
  }
  r=steady;
  // The brow of turf along all four edges, leaning over the dirt: here in thick clumps that spill over it, there worn away.
  line.forEach((edge,k)=>{
    const d=k<2?-1:1,mid=k===1||k===2,w=mid?d:-d;
    for(let i=0;i<(TO-FROM-1)/.25;i++){
      const s=FROM+.5+i*.25+.2*(r()-.5),e=edge(s),q=zone(s,d*e),wave=noise(s*.75+k*31,8.3),spill=.20*smooth((noise(s*1.3+k*9,3.3)-.5)*3.4);
      if(r()>.52+.60*q.lush||r()<.85*smooth((.36-wave)*9))continue;
      const a=mid?Math.min(e,.62+.10*r())+spill:Math.max(e,6.70-.12*r())-spill;if(barred(s,d*a))continue;
      const run=slope(s)+d*(edge(s+.3)-edge(s-.3))/.6*(a===e?1:0),yaw=Math.atan2(-w*run,w)+(r()-.5)*1.1;
      turf('fringe',s,d*a,between(.55,1.25)*(.72+.42*q.lush)*(.72+.62*wave)*(mid?.92:1)*(.4+.6*deep(s,k>1)),blades(q),yaw,.6);
    }
  });
  // Green islands off the edge get tufts of their own, so none is left as a flat patch on the dirt.
  line.forEach((edge,k)=>{
    const d=k<2?-1:1,mid=k===1||k===2;
    for(let s=FROM+1;s<TO-1;s+=.19){
      const e=edge(s),x=d*(mid?mix(e,.86,r()):mix(6.46,e,r()));if((mid?e>.8:e<6.55)||r()>.8||!green(s,x)||barred(s,x))continue;
      const q=zone(s,x);turf(r()<.22&&q.lush>.45?'clover':'grass_short_a',s,x,between(.35,.85),blades(q));
    }
  });
  // The mat behind it, over the lips of the berms and the whole median: short grass and clover, tall and thick in places, thin in others.
  for(let i=0,c=(TO-FROM)*150*detail;i<c;i++){
    const k=Math.floor(r()*4),d=k<2?-1:1,mid=k===1||k===2,s=FROM+1+r()*(TO-FROM-2),e=line[k](s),o=mid?r()**.8*(e+.02):-.06+1.5*r()**1.5,a=mid?e-o:e+o,x=d*a,u=r(),w=r();
    // On a bend the median is one steep bank: it needs more, and tufts that stand off it.
    const steep=mid?smooth((Math.abs(bank(s,3)-bank(s,-3))-.25)*1.6):o<.7?smooth((bank(s,3*d)-.45)*1.6):0;
    if(w>(mid?.70:.46)+.24*steep)continue;
    const thick=.62*noise(s*.42+k*7+60,x*1.1+3)+.38*noise(s*1.6+11,x*2.2+k);if(r()>.22+1.5*thick||barred(s,x))continue;
    const q=zone(s,x),tight=mid?a>.62:a<6.72;
    if(u<.12){if(r()<q.lush*(1-.5*q.wood)*smooth((noise(s*.55+k*7,x*1.1+20)-.40)*6))turf('clover',s,x,between(.7,1.25)*(tight?.6:1),soft());}
    else if(r()<(.36+.80*q.lush+(mid?.42*q.fall:0))*(1-.25*q.wood)*(mid?1.2+.4*steep:1-.34*o))turf('grass_short_a',s,x,Math.min(1.7,between(.50,1.15)*(.50+.95*thick)*(tight?.66:.80+.40*smooth(o*1.4))*deep(s,k>1))*(1+.2*steep*(mid?1:0)),blades(q),r()*TAU,mid&&steep>.3?.5:0);
  }
  // In the strip between the lanes stand small ferns in the shade, tall grass and sedge elsewhere, a few to a group.
  for(let s=FROM+3;s<TO-3;s+=1.5){
    const S=s+1.2*r(),q=zone(S,0),n=2+Math.floor(r()*4);if(low(S)||r()>.35+.75*smooth((noise(S*.30+4,7.7)-.28)*3))continue;
    const kind=r()<clamp(.80*q.wood+.24*q.lake+.25*q.moist-.05)?'fern_c':q.moist>.5&&r()<.4?'sedge':'grass_tall',tall=between(.55,1.05);
    for(let i=0;i<n;i++)stand(kind,S+1.1*(r()-.5),.62*(r()-.5),tall*between(.62,1.1)*(kind==='fern_c'?.92:.80),kind==='fern_c'?fern(q):blades(q));
  }
  // First row: small ferns, sedge and taller grass, thickest in the shade and by water.
  for(let i=0,c=(TO-FROM)*9*detail;i<c;i++){
    const d=r()<.5?-1:1,s=FROM+1+r()*(TO-FROM-2),x=d*(6.7+1.35*r()**1.5),q=zone(s,x),u=r(),drift=smooth((noise(s*.31+d*17,x*.3+4)-.30)*2.6);
    if(u<.42){if(r()<clamp(.95*q.wood+.45*q.moist+.25*q.lake-.16)*1.25*drift)stand('fern_c',s,x,between(.5,1.15,1.2),fern(q));}
        else if(u<.56){if(r()<clamp(q.moist*1.1-.42)*(1-.5*q.wood)+.8*q.stony)stand('sedge',s,x,between(.55,1.05),blades(q));}
    else if(r()<clamp(.16+.75*q.grassy-.3*q.wood)*1.3*drift)stand('grass_tall',s,x,between(.5,1.05),blades(q));
  }

  // Ferns keep company: five to fifteen grown into one another, and real gaps between the groups.
  const groups=[],shade=new Map();
  const group=(s,a,d,count,R,size)=>{
    groups.push([s,a,d,count,R,size]);
    for(let i=Math.floor(s-R*1.6);i<=s+R*1.6;i++)for(let j=Math.floor(d*a-R*1.3);j<=d*a+R*1.3;j++){const k=i*256+j,v=1-smooth(Math.hypot((i+.5-s)/(R*1.7),(j+.5-d*a)/(R*1.35))*1.15-.15);if(v>(shade.get(k)||0))shade.set(k,v);}
  };
  const some=(s,a,d,q)=>(q.shore>.5?.70:1)*(.52+1.0*smooth((noise(s*.17+d*23,a*.24+5)-.30)*3.2));
  for(const [s,x] of BANKS)group(s,Math.abs(x),Math.sign(x),Math.round(between(8,14)*Math.sqrt(detail)),between(1.2,2.1),between(1.3,1.75));
  for(let s=FROM+2;s<TO-2;s+=1.6)for(const d of [-1,1]){
    const S=s+1.5*r(),a=7.6+4.4*r()**1.3,q=zone(S,d*a);if(r()<clamp(.86*q.ferny+.10*q.moist-.06)*some(S,a,d,q))group(S,a,d,Math.round(between(5,12,1.4)*Math.sqrt(detail)),between(.75,1.5),between(1.0,1.45));
    const b=11.5+10*r(),z=zone(S,d*b);if(r()<clamp(.90*z.ferny-.04)*some(S,b,d,z))group(S,b,d,Math.round(between(6,15,1.4)*Math.sqrt(detail)),between(1.2,2.3),between(1.25,1.85));
  }

  // The ground beyond is closed: quilts laid edge over edge from the verge to the brow of the hill, larger ones further out. Bare
  // needles show only in small gaps and close under the trunks.
  for(let a0=7.25,gap=.82;a0<34;a0+=gap*.94){
    gap=a0<10?.82:a0<14.5?.96:a0<20?1.16:1.5;
    for(const d of [-1,1])for(let s0=FROM+gap*r();s0<TO;s0+=gap){
      const s=s0+gap*.7*(r()-.5),x=d*Math.max(7.2,a0+gap*.7*(r()-.5)),v=r(),w=r(),b=r();if(Math.abs(x)>43)continue;
      const q=zone(s,x),gapped=.66*noise(s*.24+90,x*.33+6)+.34*noise(s*.95,x*.95+50);
      if(gapped<.235||q.stony>.45+.4*b||Math.abs(x)>9&&inTrunk(s,x,1.25)&&b<.7)continue;
      // Which kind closes a spot follows broad patches, so each keeps to its own.
      const F=(q.wood*.92+q.lake*.92+q.fall*.16+q.high*.08+.10*q.moist)*(.30+1.35*noise(s*.115+5,x*.17+70))*smooth((q.a-7.4)/1.4),G=(q.field*1.0+q.high*.78+q.lake*.46+q.fall*.66+.10)*(.45+1.1*noise(s*.13+44,x*.18+9)),M=(q.wood*.92+.30*q.moist+.16)*(.40+1.2*noise(s*.12+81,x*.19+33));
      const over=s>905&&d<0&&a0>14.5;if(over&&r()>.44)continue;
      const size=gap*(1.16+.46*v)*(over?1.55:1),dim=1-.50*(shade.get(Math.floor(s)*256+Math.floor(x))||0),dull=c=>c.map(v=>v*dim);
      if(F>G&&F>M)quilt('thicket',s,x,size*.92,dull(fern(q).map((v,i)=>v*[.98,.98-.05*(1-q.wood),1+.22*(1-q.wood)][i])),over);
      else if(G>M)quilt('sward',s,x,size*1.02,dull(blades(q)),over);
      else {const c=between(.86,1.18),k=smooth((.7*noise(s*.21+15,x*.27+40)+.3*w-.30)*2.4);quilt('carpet',s,x,size*1.06,dull([c*mix(.78,1.14,k),c*mix(.90,1.02,k),c*mix(1.02,.92,k)]),over);}
    }
  }
  // The far shore of the lake is seen on the way down, from a hundred metres: a few large thickets close it.
  for(let s0=866;s0<1012;s0+=2.5)for(let a0=43;a0<61;a0+=2.5){
    const s=s0+1.8*(r()-.5),x=-a0-1.8*(r()-.5),q=zone(s,x),k=noise(s*.10+3,a0*.12+70);if(r()>.72)continue;
    quilt(k>.52?'thicket':k>.40?'sward':'carpet',s,x,between(2.8,4.0),fern(q).map(v=>v*.92),true);
  }
  for(const [s0,a0,d,count,R,size] of groups){
    const h=fern(zone(s0,d*a0)),kind=r()<.6?'fern_a':'fern_b';
    for(let i=0;i<count;i++){const t=TAU*r(),k=Math.sqrt(r()),a=a0+Math.sin(t)*k*R*.82;if(a>6.6)stand(r()<.72?kind:r()<.5?'fern_c':'fern_b',s0+Math.cos(t)*k*R*1.25,d*a,size*between(.62,1.18)*(1.12-.42*k),h.map((lit=>c=>c*lit)(between(.98,1.38)*(1.06-.16*k))));}
  }
  // They also hide the feet of old stumps.
  const nest=list=>{for(const [s,x] of list)for(let i=0,c=4+Math.floor(r()*2);i<c;i++){const t=TAU*(i+.6*r())/c,k=between(.75,1.15);stand(r()<.6?'fern_a':'fern_b',s+Math.cos(t)*k*1.1,x+Math.sin(t)*k,between(.72,1.12),fern(zone(s,x)));}};
  nest(STUMPS);{const steady=r;r=rng(733);nest(MORE);r=steady;}
  // Thinly strewn over all of it: tall grass that breaks the line of the quilts, and sedge where it is wet.
  const strew=(density,a0,a1,k,plant)=>{for(let i=0,c=(TO-FROM)*2*(a1-a0)*density*detail;i<c;i++){const s=FROM+r()*(TO-FROM),x=(r()<.5?-1:1)*(a0+(a1-a0)*r()**k);plant(s,x,zone(s,x));}};
  strew(1.5,7.2,15,1.2,(s,x,q)=>{if(r()<clamp(.10+q.grassy*.9-.45*q.wood)*(.34+q.field+.7*q.lake+.45*q.high+.4*q.fall)*smooth((noise(s*.33+70,x*.4+2)-.42)*5))stand('grass_tall',s,x,between(.65,1.25),blades(q));});
  strew(.45,13,27,1.0,(s,x,q)=>{if(r()<clamp(1.1-1.2*q.wood-.5*q.stony)*smooth((noise(s*.33+70,x*.4+2)-.40)*5)&&!cliff(s,x))stand('grass_tall',s,x,between(1.0,1.7),blades(q));});
  strew(.4,7.4,16,1.2,(s,x,q)=>{if(r()<clamp(q.moist*1.1-.45)*(1-.5*q.wood)+q.stony*.8)stand('sedge',s,x,between(.7,1.3),blades(q));});

  // Drifts: one kind to a group, thick in the middle, a few strays outside.
  const drift=(kind,s0,a0,R,each,size,tint,row=1)=>{
    const d=a0<0?-1:1,count=Math.max(2,Math.round(each*R*R*3.1*detail));
    for(let i=0;i<count;i++){const t=TAU*r(),k=R*Math.sqrt(-.62*Math.log(1-.97*r())),s=s0+Math.cos(t)*k*1.7,a=Math.abs(a0)+Math.sin(t)*k*.72*row;if(a>6.6&&s>FROM&&s<TO)stand(kind,s,d*a,between(...size,1.2)*(1-.18*Math.min(1,k/R)),tint?tint():soft());}
  };
  // Beds that colour a whole slope: rows of one flower shoulder to shoulder in the middle, thinning out at the rim and towards the
  // trail, where single plants of the same kind stand.
  const BED={
    red:['drift_p','paintbrush',()=>{const v=between(.66,1.10);return [v,v*between(.42,.74),v*between(.7,1)];}],violet:['drift_l','lupine',()=>{const v=between(.88,1.20),w=.10*(r()-.5);return [v*(1+w),v*.94,v*(1.05-w)];}],
    white:['drift_d','daisy',()=>{const v=between(.60,.82);return [v,v*.98,v*.90];}],yellow:['drift_d','poppy',()=>{const v=between(.84,1.08);return [v*1.06,v*.74,v*.12];}]
  };
  const bed=(name,s0,a0,d,L,W,gap=.76)=>{
    const [rows,single,tint]=BED[name];
    for(let a=a0-W;a<a0+W;a+=gap*.9)for(let s=s0-L+gap*1.2*r();s<s0+L;s+=gap*1.2){
      const S=s+gap*1.3*(r()-.5),A=a+gap*1.5*(r()-.5),q=Math.hypot((S-s0)/L,(A-a0)/W)+.62*(noise(S*.42+9,A*.5+d*7)-.5),u=r(),near=smooth((A-7.0)/3.2);if(q>1||A<6.8||r()>.30+3.4*(noise(S*.9+31,A*1.1+d*5)-.22))continue;
      if(u<Math.min(1,(1-q)*3.4)*near)stand(rows,S,d*A,between(.88,1.30),tint(),r()*TAU,.10*r());
      else if(A<10.5&&u<.80-.5*q)stand(single,S,d*A,between(.75,1.25),name==='yellow'?soft():name==='red'?[1.05,.78,.85]:soft());
    }
  };
  const KINDS=['violet','white','red','yellow'];
  for(const d of [-1,1])for(let s=388,i=d<0?0:2;s<560;s+=between(12.5,16),i++)bed(KINDS[i%4],s,between(11.4,13.6),d,between(6.4,8.6),between(4.6,6.4));
  // Smaller ones on the summit and by the lake.
  for(let s=14;s<104;s+=between(9,14)){const d=r()<.5?-1:1;bed(r()<.55?'violet':'red',s,between(8.6,11.5),d,between(2.2,4.2),between(1.5,2.6));}
  for(let s=846;s<1010;s+=between(11,18)){const d=r()<.4?-1:1;bed(pick(['white','yellow','white','violet']),s,between(8.6,12),d,between(2.2,4.0),between(1.5,2.6));}
  const flowers={lupine:[7,[.7,1.25]],paintbrush:[6,[.75,1.3]],daisy:[9,[.7,1.2]],poppy:[6.5,[.8,1.3]],fireweed:[4.2,[.7,1.2]]};
  for(let s=FROM+4;s<TO-4;s+=2.1)for(const d of [-1,1]){
    const S=s+2*r(),a=6.9+2.6*r()**1.5,q=zone(S,d*a);
    if(r()<.34*q.sun*(1-.6*q.field)&&q.stony<.6){
      const kind=pick(q.high>.35?['paintbrush','lupine','paintbrush','daisy']:q.shore>.5?['daisy','lupine','daisy']:['fireweed','daisy']),[each,size]=flowers[kind];
      drift(kind,S,d*a,between(.5,1.1),each,size);
    }
    const b=8.2+9*r()**1.4,z=zone(S,d*b);
    if(r()<clamp(.30*z.fall+.18*z.lake+.13*z.wood+.05))drift('bracken',S,d*b,between(1.1,2.4),.90,[.65,1.3],()=>r()<.2?[.80,1.02,.62]:hue(between(.85,1.15),.05*(r()-.3)));
    if(r()<clamp(.42*z.fall+.05*z.wood+.03)*(1-z.shore))drift('maple_shrub',S,d*(b+.6),between(1.0,2.0),.42,[.7,1.25],()=>pick([[1.02,.80,.86],[.92,.72,.78],[1.08,1.02,.9],[1.12,.90,.80]]));
    if(r()<clamp(.26*z.high+.20*z.fall+.12*z.lake+.05*z.field+.03))drift(z.shore>.5?'salal':'huckleberry',S,d*(b-.4),between(.9,1.8),.75,[.55,1.2]);
    if(r()<clamp(.24*z.wood+.26*z.lake+.06*z.moist))drift('salal',S,d*(b-.3),between(.9,2.0),.80,[.55,1.25],()=>soft(.8,1.1,.05));
    // Shrubs, ferns and long grass stand along the brow of every hill and break its outline.
    let top_=0,e=0,most=-9;for(let i=10;i<27;i+=.8){const v=looks(S,i,d);if(v>most){most=v;top_=i;}}
    e=top_+1.6*(r()-.6);const y=zone(S,d*e);
    if(top_>10.5&&r()<.62+.2*y.lake-.25*y.field){
      const kind=pick(y.shore>.5?['salal','bracken','fern_a','salal','grass_tall']:y.fall>.4?['maple_shrub','bracken','huckleberry','grass_tall','bracken']:y.high>.35?['huckleberry','grass_tall','bracken','huckleberry']:y.lake>.5?['salal','bracken','fern_a','salal','grass_tall']:y.wood>.4?['fern_a','salal','fern_b','huckleberry']:['grass_tall','bracken','huckleberry','grass_tall']);
      for(let i=0,c=kind==='grass_tall'?7:2+Math.floor(r()*3);i<c;i++)stand(kind,S+2.2*(r()-.5),d*(e+1.3*(r()-.5)),between(.85,1.5),/fern/.test(kind)?fern(y):kind==='grass_tall'?blades(y):kind==='maple_shrub'?pick([[1.02,.80,.86],[.92,.72,.78],[1.08,1.02,.9]]):soft(.82,1.12,.05));
    }
  }

  // Finds: cones under the conifers, mushrooms in the crook of a trunk, twigs, and maple leaves blown from their trees.
  const decks=[BRIDGE,...HITS.flatMap(h=>[[h.s-h.ramp,h.s],...h.judged?[]:[[h.s+h.flight,h.s+h.flight+h.ramp]]])];
  const flat=(name,s,x,size,tint)=>{
    const a=Math.abs(x),bridge=s>BRIDGE[0]-1.2&&s<BRIDGE[1]+1.2,deck=Math.abs(a-LANE)<3&&decks.some(([p,q])=>s>=p&&s<=q);if(!deck&&(bridge||wet(s,x))||bridge&&a<.95)return;
    // Planks lie 25 mm above the line of the ground.
    const yaw=r()*TAU;put(name,s,x,size,yaw,tint,lie(s,x,yaw),deck?-.031/size:-.004);
  };
  for(const t of trees){
    const a=Math.abs(t.x);if(a>21||t.s<FROM+3||t.s>TO-3)continue;
    if(/maple/.test(t.kind))for(let i=0;i<46*detail;i++){const w=TAU*r(),k=(.8+4.6*Math.sqrt(r()))*t.size;flat(pick(['leaf_a','leaf_b','leaf_a']),t.s+Math.cos(w)*k,t.x+Math.sin(w)*k,between(1.0,1.7),soft(.82,1.1,.04));}
    if(a>17||/maple|snag/.test(t.kind))continue;
    if(r()<.55)for(let i=1+r()*5;i>0;i--){const w=TAU*r(),k=.7+1.9*r();flat('cone',t.s+Math.cos(w)*k,t.x+Math.sin(w)*k,between(.9,1.35),soft(.8,1.1,.03));}
    if(r()<.14+.22*forestDepth(t.s)){const kind=r()<.5?'mushroom_a':'mushroom_b',w=TAU*r();for(let i=0;i<2+r()*3;i++){const v=w+(r()-.5)*1.5,k=(.55+.5*r())*Math.max(.8,t.size),s=t.s+Math.cos(v)*k,x=t.x+Math.sin(v)*k;if(!barred(s,x))put(kind,s,x,between(.8,1.7),r()*TAU,soft(.86,1.1,.03));}}
  }
  strew(.30,6.6,15,1.3,(s,x,q)=>{if(r()<.2+.8*q.wood+.4*q.fall)flat('twig',s,x,between(.8,1.9),soft(.8,1.1,.03));});
  // A few lie on the boards of the bridge and the ramps, most of them along the rails.
  for(const [a,b,c] of [[BRIDGE[0],BRIDGE[1],64],...HITS.map(h=>[h.s-h.ramp+1,h.s-1,9])])for(let i=0;i<c;i++){const s=between(a,b),x=(r()<.5?-1:1)*(LANE+(r()<.5?-1:1)*(2.6-2.3*r()**1.8));flat(pick(['leaf_a','leaf_b','leaf_a']),s,x,between(1.05,1.65),soft(.84,1.1,.04));}
  // On the bluff the strip is ankle-deep in leaves, and seedlings of maple and huckleberry come up through them.
  for(let s=596;s<772;s+=.10){const S=s+.1*r();if(r()<.9*autumn(S))flat(pick(['leaf_a','leaf_b','leaf_a']),S,1.5*(r()-.5),between(1.0,1.7),soft(.80,1.12,.05));}
  for(let s=600;s<768;s+=1.9){const S=s+1.7*r(),kind=pick(['huckleberry','maple_shrub','grass_tall','bracken']);if(!low(S)&&r()<.75*autumn(S))for(let i=0;i<2;i++)stand(kind,S+.8*(r()-.5),.5*(r()-.5),between(.30,.48),kind==='maple_shrub'?[1.02,.80,.86]:kind==='grass_tall'?blades(zone(S,0)):soft(.82,1.1,.05));}
  // Leaves gather against the edges of the trail and here and there on dirt and boards.
  const LEAVES=['leaf_a','leaf_b','leaf_a'];
  for(let i=0,c=(TO-FROM)*5.2*detail;i<c;i++){
    const s=FROM+r()*(TO-FROM),d=r()<.5?-1:1,u=r(),k=Math.floor(r()*4),e=line[k](s),x=u<.55?(k<2?-1:1)*(e+(k===1||k===2?-.25:.5)*(r()-.25)):u<.72?d*(LANE+(r()<.5?-1:1)*between(1.6,2.9)):d*between(6.8,17,1.4),q=zone(s,x);
    if(r()<clamp(q.autumn*1.5+.16*q.wood+.06+.05*q.lake)*(u<.55?1:u<.72?.5:.9))flat(pick(LEAVES),s,x,between(1.0,1.65),soft(.84,1.1,.04));
  }
  return out;
}

export async function createUndergrowth(kit) {
  // Sowing takes a moment and needs no picture, so it is done while those are on their way.
  const [material,[plants,sown]]=await Promise.all([plantMaterial(kit),kit.assets.pack('models/plants.rrm').then(p=>[p,sow(p.meshes,kit.pipe.preset.detail)])]);let count=0;
  for(const [name,[to,cast]] of Object.entries(SEEN)) {
    const items=sown[name],lods=to.map((to,i)=>({geometry:plants.meshes[name+'_'+i],material,to}));
    if(!items?.length||!lods[0].geometry)continue;
    count+=items.length;
    kit.scatter.add({name,lods,items,cast,band:.2,clear:/leaf_|twig|cone|carpet|sward|thicket/.test(name)?null:[.6,.6]});
  }
  return {count};
}
