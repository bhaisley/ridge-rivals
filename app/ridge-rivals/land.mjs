// The ground everyone rides on: trail, verges, hillsides and valley floor.
// Its shape is here; how it looks is in soil.mjs.
import * as T from 'three';
import {KICKS,heading,bend,kick} from './race.mjs';
import {base,bank,center,clamp,mix,smooth,ground,ramp,noise,fractal,basin,shore,lakeEdge,lakeLevel,riverLevel,autumn,forestDepth,meadow,LANE,FINISH,BRIDGE} from './course.mjs';
import {LAYERS,landMaterial} from './soil.mjs';
import {coarsen} from './render/coarse.mjs';
export {LAYERS,landMaterial};

const EDGE=LANE+3,INNER=LANE-3;

// Distance ridden along the centre line, for textures that follow the trail.
const FROM=-80,STEP=.5,run=(()=>{
  const a=new Float32Array(3000);for(let i=1;i<a.length;i++){const s=FROM+(i-.5)*STEP;a[i]=a[i-1]+Math.hypot(STEP,center(s+STEP/2)-center(s-STEP/2));}return a;
})();
export function along(s) {const f=clamp((s-FROM)/STEP,0,run.length-1.001),i=Math.floor(f);return run[i]+(run[i+1]-run[i])*(f-i);}

export function valleyY(x,z) {
  const high=smooth((Math.abs(x)-42)/84),far=smooth((Math.abs(x)-150)/110);
  return -46+z*.135+high*(51*fractal(x*.019,z*.019)+10*Math.sin(z*.037)-14)+far*18*fractal(x*.007+4,z*.007);
}
// Small bumps on the forest floor, clear of the fence line.
const relief=(s,x)=>{const k=smooth((Math.abs(x)-7.3)/2.2);return k?k*(.17*(noise(x*.9+31,s*.9)-.5)+.09*(noise(x*2.3,s*2.3+9)-.5)):0;};
// Cedar Creek comes down the wooded slope on the right, runs under the bridge
// and falls away into the valley on the left. Everything about it follows
// from the height of its bed at x metres right of the trail.
export const creek={
  line:x=>321+2.6*Math.sin(x*.043+.6)+1.4*Math.sin(x*.11),
  bed(x){
    const down=Math.max(0,-x-24),up=Math.max(0,x-22);
    // Pools and drops: the fall is taken in steps.
    const step=(d,len,drop)=>{const i=Math.floor(d/len),f=d/len-i;return (i+smooth((f-.62)/.30))*drop;};
    return riverLevel()-.75-step(down,11,6.4)+step(up,13,3.4);
  },
  width:x=>4.6+1.1*Math.sin(x*.07+2)+(Math.abs(x)<14?2.2:0),
  // The falls on the right, heights over base(321). Each has its own axes: u to
  // the right as you face it, h up, w towards you. Stones: mesh, u, h, w, width,
  // height and depth, turn, lean. Streams: where the water comes over the edge
  // (u, h), half width, amount, speed. See water.mjs, and dust.mjs for the spray.
  falls:[
    {s:321,x:45.4,face:-1.5708,foot:-4.95,
      stones:[['c1',-3,-5.5,0,1.55,1.55,1.4],['a2',8.6,-5,.2,1.7,1.7,1.4],['b2',19,-5,-.8,1.6,2,1.4],
        ['s1',3.2,-4.4,2.3,2.1,2.3,1.7,.4],['s2',6,-3.6,3.1,2.4,2,2,2.1],['s1',8.6,-2.8,2.9,2.6,2.6,2,3.6],['b2',7.4,-5.3,2.2,1.35,1.02,1.3],['s2',11,-1.6,2.6,2.6,2.2,2.2,.9],['s2',-5.4,-5.4,3.0,1.6,1.3,1.4,1.2]],
      streams:[{u:-1.55,h:4.75,b:2,a:.86,v:.9,two:1},{u:6.2,h:4.5,b:2.7,a:.66,v:.8}]},
    {s:337.2,x:46.4,face:-1.044,foot:-5,
      stones:[['c1',0,-5.4,0,-1.6,1.62,1.4],['a2',0,-13.4,2.6,1.75,1.6,1.4]],
      streams:[{u:-1.5,h:5.45,b:2.1,a:.86,v:1,two:1}]},
    {s:337.2,x:46.4,face:-1.044,foot:-11.3,stones:[],streams:[{u:-1.4,h:-4.7,b:2.6,a:.8,v:1.2,w:5}]},
    {s:321.2,x:61,face:-1.5708,foot:4.4,
      stones:[['b2',0,3.7,0,1.55,1.55,1.4],['a2',-10.5,3.4,-.6,1.6,1.9,1.4],['c2',11,3.2,-.6,1.5,1.4,1.4]],
      streams:[{u:2.2,h:11.15,b:1.9,a:.84,v:1,two:1}]},
    {s:322.7,x:32.6,face:-1.5708,foot:-8.1,
      stones:[['b2',0,-8.5,0,1.42,.70,1.5],['s1',-5.2,-6.8,.5,1.8,1.9,1.6,.7],['s2',5,-6.9,.4,2.3,1.9,1.8,2.4],['s1',-.4,-8.9,2.6,1,.9,1,2]],
      streams:[{u:2,h:-4.9,b:1.7,a:.84,v:1.1,two:1},{u:-2.5,h:-4.82,b:1.3,a:.7,v:.8}]}
  ],
  // Level water above the edges and at the foot of the second fall: x from, to, s from, to, height.
  above:[[48.4,60.6,313,329,4.4],[50,55,335,342,5.35],[64,72,315,327,11.1],[34,44,330,342,-11.3]]
};
// The whole hillside. Near the trail it is the shared ground(); further out
// the flanks break into spurs and hollows and run into the valley floor.
export function land(s,x) {
  const a=Math.abs(x),gorge=s>288&&s<356;let y;
  if(gorge&&a<9.65){
    // Below the bridge the ground runs straight through, clear of the beams.
    const k=(x+9.65)/19.3;y=mix(ground(s,-9.65),ground(s,9.65),k);
    if(s<=BRIDGE[0]||s>=BRIDGE[1])y=ground(s,x);
    else y=Math.min(y,base(s)+Math.min(bank(s,-3),bank(s,3),0)-1.25);
  }else y=ground(s,x)+relief(s,x);
  if(a>34&&!(x<0&&s>835&&s<1030&&a<58)) {
    const side=x<0?17:91,k=smooth((a-34)/24),steep=.34+.42*noise(s*.013+side,3.7),spur=(noise(s*.041+side,a*.022)-.5)*17+(noise(s*.013+side*2,a*.03)-.5)*13;
    let flank=base(s)-(a-30)*steep-6+spur*smooth((a-34)/40);
    if(x>0){const h=smooth((s-176)/70)*smooth((438-s)/80);if(h)flank=mix(flank,base(s)+23*smooth((a-24)/38)*smooth((130-a)/42)+spur*.35-34*smooth((a-92)/38),h);}
    y=mix(y,flank,k);
  }
  if(gorge){
    // The creek has cut its own way down, with a level bed of boulders.
    const d=Math.max(0,Math.abs(s-creek.line(x))-creek.width(x)),floor_=creek.bed(x)+.35*(noise(s*.8,x*.8)-.5),wall=floor_+d*(.95+.9*noise(s*.13,x*.13))+d*d*.05+Math.min(1,d*.4)*(2.6*(noise(s*.34,x*.27)-.5)+1.2*(noise(s*.9,x*.8)-.5));
    const k=smooth((s-288)/12)*smooth((356-s)/12),deck=a<9.65&&(s<BRIDGE[0]+.01||s>BRIDGE[1]-.01);
    const levee=floor_+Math.min(d*1.15,1.35)-Math.max(0,d-1.6)*.75;
    if(!deck)y=mix(y,Math.max(Math.min(y,wall),d<8?levee:-1e3,d?-1e3:floor_),k);
  }
  if(a>48){const v=valleyY(center(s)+x,-s),d=v-y,w=9,h=clamp(.5+.5*d/w);y=mix(y,mix(y,v,h)+w*h*(1-h),smooth((a-48)/16));}
  // West of the village the lake lies on a shelf above the valley.
  if(x<-33&&s>815&&s<1080){const k=smooth((1.34-lakeEdge(s,x))/.24);if(k)y=mix(y,shore(s,x,(fractal(x/20,s/23)-.46)*12),k);}
  return y;
}
// How damp, autumnal, grassy and stony a spot is, 0 to 1 each.
export function climate(s,x) {
  const water=Math.max(s>296&&s<348?smooth(1.5-Math.abs(s-creek.line(x))/9):0,x<0?smooth((1.42-basin(s,x))/.35):0);
  const summit=smooth((120-s)/70),lake=smooth((s-838)/40);
  // Rubble lies along the foot of the copper bluff.
  const scree=x>8&&x<13?smooth((s-600)/7)*smooth((758-s)/7)*smooth((x-8.2)/.6)*smooth((12.7-x)/.8):0;
  return {
    moist:clamp(.16+.72*forestDepth(s)+.22*lake+.5*water+(noise(s*.031,x*.05+7)-.5)*.55),
    autumn:autumn(s)*(.72+.5*(noise(s*.05,x*.09)-.3)),
    grassy:clamp(.30*summit+meadow(s)+.62*lake+.34*autumn(s)+(noise(s*.043+5,x*.07)-.5)*.7-.25*forestDepth(s)),
    stony:clamp(Math.max(water*1.1+.35*summit*noise(s*.09,x*.13),.8*scree))
  };
}

// A grid over rows (metres along) and columns (metres across), with smooth
// normals taken from the height function itself, so chunks meet invisibly.
// mark(s,x): 1 where paint lies on the ground.
function sheet(rows,cols,height,{skirt=0,wild=0,mark=null}={}) {
  const n=cols.length,m=rows.length,p=new Float32Array(n*m*3),nm=new Int16Array(n*m*4),course=new Float32Array(n*m*4),zone=new Uint8Array(n*m*4),paint=new Uint8Array(n*m*2),idx=[];
  const col=[2*cols[0]-cols[1],...cols,2*cols[n-1]-cols[n-2]],row=[2*rows[0]-rows[1],...rows,2*rows[m-1]-rows[m-2]],H=new Float32Array((n+2)*(m+2)),C=row.map(center);
  row.forEach((s,j)=>col.forEach((x,i)=>{H[j*(n+2)+i]=height(s,x);}));
  for(let j=0;j<m;j++){
    const s=rows[j],turn=Math.tan(heading(s)),L=along(s),wave=.62*Math.sin(L*.061)+.4*Math.sin(L*.137+1.3)-bend(s)*.9;
    for(let i=0;i<n;i++){
      const k=j*n+i,g=(j+1)*(n+2)+i+1,x=cols[i],y=H[g],w=n+2;
      p[3*k]=C[j+1]+x;p[3*k+1]=y;p[3*k+2]=-s;
      const ax=col[i+2]-col[i],ay=H[g+1]-H[g-1],bx=C[j+2]-C[j],by=H[g+w]-H[g-w],bz=row[j]-row[j+2];
      let u=ay*bz,v=-ax*bz,q=ax*by-ay*bx;const l=32767/Math.hypot(u,v,q);
      nm[4*k]=u*l;nm[4*k+1]=v*l;nm[4*k+2]=q*l;
      course[4*k]=wild?x+Math.sign(x||1)*wild:x;course[4*k+1]=L;course[4*k+2]=turn;course[4*k+3]=wave;
      const c=climate(s,x);if(mark)paint[2*k]=mark(s,x);
      // Around the lake the stones end just above the waterline, where they lie dark and damp; turf comes down to them.
      if(x<-7&&s>815&&s<1080&&lakeEdge(s,x)<1.7){const up=y-lakeLevel();c.stony=1-smooth((up-.35)/1.1);c.moist=mix(1,c.moist,smooth((up-.5)/2.6));c.grassy=mix(c.grassy,.8,smooth((up-.6)/1.2)*.6);}
      zone[4*k]=c.moist*255;zone[4*k+1]=clamp(c.autumn)*255;zone[4*k+2]=c.grassy*255;zone[4*k+3]=c.stony*255;
      if(i&&j)idx.push(k-n-1,k-n,k-1,k-n,k,k-1);
    }
  }
  if(skirt)for(let j=0;j<m;j++)for(const i of [0,n-1])if(Math.abs(cols[i])>10)p[3*(j*n+i)+1]-=skirt;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nm,4,true));
  g.setAttribute('uv',new T.BufferAttribute(paint,2));
  g.setAttribute('aCourse',new T.BufferAttribute(course,4));g.setAttribute('aZone',new T.BufferAttribute(zone,4,true));
  g.setIndex(new T.BufferAttribute(n*m>65535?new Uint32Array(idx):new Uint16Array(idx),1));return g;
}
// Several sheets as one mesh.
function joined(list) {
  const g=new T.BufferGeometry(),at=[];let n=0,m=0;for(const q of list){at.push(n);n+=q.attributes.position.count;m+=q.index.count;}
  for(const k in list[0].attributes){
    const a=list[0].attributes[k],all=new a.array.constructor(n*a.itemSize);list.forEach((q,i)=>all.set(q.attributes[k].array,at[i]*a.itemSize));
    g.setAttribute(k,new T.BufferAttribute(all,a.itemSize,a.normalized));
  }
  const idx=new (n>65535?Uint32Array:Uint16Array)(m);let o=0;list.forEach((q,i)=>{for(const v of q.index.array)idx[o++]=v+at[i];});
  g.setIndex(new T.BufferAttribute(idx,1));return g;
}
// Long things are one mesh of many pieces that follow each other down the trail. Every camera, also those of the shadow maps, draws
// the stretch of the index from the first to the last piece {box, first, end} that it can see. look() comes first and notes the camera.
const M=new T.Matrix4(),P=new Float64Array(24);
function look(camera) {
  const e=M.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;
  for(let i=0;i<6;i++)for(let k=0;k<4;k++)P[4*i+k]=e[4*k+3]+(i&1?-1:1)*e[4*k+(i>>1)];
}
// at: metre the camera is at, for pieces that count only {from, to} there. skip: a side of the view that does not matter. free: everything is seen.
function range(q,g,skip,free,at) {
  let a=-1,b=-1;
  for(const p of q){
    if(at<p.from||at>p.to)continue;
    let on=true;for(let i=0;on&&!free&&i<6;i++){const o=4*i,x=P[o],y=P[o+1],z=P[o+2];on=i===skip||x*p.box[x>0?3:0]+y*p.box[y>0?4:1]+z*p.box[z>0?5:2]+P[o+3]>=0;}
    if(on){if(a<0)a=p.first;b=p.end;}
  }
  // Nothing is drawn when the count is negative.
  g.drawRange.start=a<0?0:a;g.drawRange.count=a<0?-1:b-a;
}
// Half a metre more on every side.
function boxOf(p,index,box=[1e9,1e9,1e9,-1e9,-1e9,-1e9]) {
  for(const i of index)for(let k=0;k<3;k++){const v=p[3*i+k];if(v-.5<box[k])box[k]=v-.5;if(v+.5>box[k+3])box[k+3]=v+.5;}return box;
}
const ball=new T.Sphere(new T.Vector3(0,0,-FINISH/2),2000);
const view=g=>{const h=new T.BufferGeometry();for(const n in g.attributes)h.setAttribute(n,g.attributes[n]);h.setIndex(g.index);h.boundingSphere=ball;h.setDrawRange(0,g.index.count);return h;};
/** Shadows of something long: one draw in each map up to `to`. by: Map of piece number, index list into the geometry g. Every map gets
    pieces as coarse as it allows, by the rule of simplify() in render/shadows.mjs. All of it is one index, so all of it is on the card once one map was drawn. */
export function castPieces(kit,g,by,{material,parent,to=3,coarse=true}={}) {
  const list=[...by].sort((a,b)=>a[0]-b[0]).map(([,ix])=>[ix,boxOf(g.attributes.position.array,ix)]),sets=[],index=[];
  let last=list.map(q=>q[0]),pieces;
  for(let k=0;k<=to;k++){
    const next=!k||!coarse?last:last.map((was,i)=>{if(list[i][0].length<900)return was;const c=coarsen({attributes:g.attributes,index:{array:list[i][0]}},[0,11,40,150][k]*3/kit.pipe.preset.shadow).index.array;return c.length<was.length*.8?c:was;});
    if(!k||next.some((a,i)=>a!==last[i]))pieces=next.map((a,i)=>{const first=index.length;for(const v of a)index.push(v);return {box:list[i][1],first,end:index.length};});
    last=next;sets.push(pieces);
  }
  g.setIndex(new T.BufferAttribute(g.attributes.position.count>65535?new Uint32Array(index):new Uint16Array(index),1));
  sets.forEach((pieces,k)=>{
    const h=view(g),m=new T.Mesh(h,material);m.parent=parent;m.matrixAutoUpdate=false;m.frustumCulled=false;kit.pipe.shadows.add(m,{from:k,to:k});
    kit.pipe.shadows.scene.children[k].children.at(-1).onBeforeRender=(renderer,scene,camera)=>{look(camera);range(pieces,h,4,kit.slack>0,0);};
  });
}
// The whole ground takes four draws.
// add(list, first map it casts into): list of {g, from, to}; from and to: where on the course the camera must stand for the piece to count.
function strips(kit,material) {
  const all=[],see=kit.see;let at=0,free=true;
  kit.see=camera=>{
    // A lab page may hand in a mere place instead of a camera: then everything counts as seen.
    see(camera);at=-camera.matrixWorld.elements[14];free=kit.slack>0||!camera.projectionMatrix;if(!free)look(camera);
    // While the game loads, everything has to reach the graphics card once, so no shadow map waits for its turn.
    if(kit.slack>0)kit.pipe.shadows.refresh();
    for(const q of all){q.mesh.visible=q.list.some(p=>at>=p.from&&at<=p.to);range(q.list,q.mesh.geometry,-1,free,at);}
  };
  return {all,add(pieces,from) {
    let o=0;
    const list=pieces.map(({g,from,to})=>{
      const first=o;o+=g.index.count;return {box:boxOf(g.attributes.position.array,g.index.array),first,end:o,from,to};
    }),g=joined(pieces.map(p=>p.g));
    // The same ball for all: they are then drawn in the order they were made, the nearest ground first.
    g.boundingSphere=ball;g.setDrawRange(0,o);
    const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;kit.add(mesh,{still:true,cast:{from}});all.push({mesh,list});
    // Every shadow map aims its own range. What stands before its near plane still casts.
    for(let k=from;k<4;k++){
      const twin=kit.pipe.shadows?.scene.children[k].children.at(-1);if(!twin)continue;
      const h=twin.geometry=view(g);twin.onBeforeRender=(renderer,scene,camera)=>{look(camera);range(list,h,4,free,at);};
    }
    return mesh;
  }};
}
// The rows that are needed to keep the trail true to 3 cm and the ground beside it to 14 cm.
function sparse(rows) {
  const v=rows.map(s=>[base(s)+ramp(s)+kick(s),bank(s,3),bank(s,-3),...[-8,8,-11.5,11.5,-16,16].map(x=>land(s,x))]),out=[0];
  for(let a=0,i=1;i<rows.length;i++){
    let ok=rows[i]-rows[a]<=4;
    for(let k=a+1;ok&&k<i;k++){const f=(k-a)/(i-a);ok=v[k].every((y,j)=>Math.abs(y-mix(v[a][j],v[i][j],f))<(j<3?.03:.14));}
    if(!ok)out.push(a=i-1);
  }
  return [...out,rows.length-1].map(i=>rows[i]);
}
const steps=(a,b,d)=>{const n=Math.max(1,Math.round((b-a)/d));return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);};
const LANE_COLS=steps(-3,3,.375);
export const NEAR=17;
const VERGE=[EDGE,6.9,7.2,7.55,7.95,8.4,8.9,9.5,10.1,10.8,11.5,12.3,13.1,14,15,16,NEAR,NEAR+.4],FAR=[NEAR-.6,19.5,22,25,28,31.5,35,39,43,47.5,52,57,63,70,78,88,100,114,130];

// The strip between the lanes. On bends one berm stands higher than the other,
// so it slopes from edge to edge under a low, grassy crown.
const mound=(s,x)=>{const k=clamp((x+INNER)/(2*INNER)),q=1-(2*k-1)**2;return base(s)+mix(bank(s,3),bank(s,-3),smooth(k))+.15*q*(.6+.8*noise(s*.7,3.1));};
// Height of the ground as drawn, so that whatever stands on it touches it.
export function floor(s,x) {
  const a=Math.abs(x),d=x<0?-1:1;
  if(a<=INNER)return mound(s,x);
  if(a<=EDGE)return base(s)+bank(s,x-d*LANE)+ramp(s)+kick(s,x-d*LANE);
  if(a>=FAR[FAR.length-1])return valleyY(center(s)+x,-s);
  const near=a<NEAR-.3,cols=near?VERGE:FAR,step=near?.5:2,start=Math.floor((s+60)/60)*60-60,s0=start+Math.floor((s-start)/step)*step,f=(s-s0)/step;
  let i=0;while(i<cols.length-2&&cols[i+1]<a)i++;
  const at=(s,x)=>s>BRIDGE[0]&&s<BRIDGE[1]&&Math.abs(x)<9.65?land(s,x):Math.abs(x)<=EDGE?base(s)+bank(s,x-d*LANE):land(s,x),g=(a-cols[i])/(cols[i+1]-cols[i]);
  return mix(mix(at(s0,d*cols[i]),at(s0,d*cols[i+1]),g),mix(at(s0+step,d*cols[i]),at(s0+step,d*cols[i+1]),g),f);
}

// The last half metre before the lip of a kicker is painted.
const lip=(s,x)=>KICKS.some(h=>s>h.s-.6&&s<h.s+.1)&&Math.abs(Math.abs(x)-LANE)<2.7?1:0;

export async function createLand(kit) {
  // The ground takes its shape while its pictures are on their way.
  const [arrays,[{meshes:stones},pieces]]=await Promise.all([kit.assets.layers('textures/ground/',LAYERS,kit.pipe.preset.texture<1?512:1024),kit.assets.pack('models/falls.rrm').then(pack=>[pack,shape()])]);
  const material=landMaterial(kit,arrays),{add}=strips(kit,material);
  return {material,arrays:{...arrays,stones},parts:pieces.map(add)};
}
// Trail and verges, the same from afar, the hillsides and the valley floor. The place in this list is the first shadow map each of them casts into.
function shape() {
  const near=[],away=[],wide=[],low=[];
  // Each stretch is one piece, and a second one with few points stands in for it from afar.
  const LEN=60,CLOSE=72,[b0,b1]=BRIDGE;
  for(let start=-60;start<FINISH+120;start+=LEN){
    const gorge=start<b1&&start+LEN>b0,end=start+LEN+64;
    const stretch=(rows,near)=>{
      // The bridge carries both lanes; the gorge floor runs beneath it.
      const list=[],few=a=>near?a:a.filter((_,i)=>!(i%2)||i===a.length-1);
      for(const part of gorge?[rows.filter(s=>s<=b0),rows.filter(s=>s>=b1)]:[rows])if(part.length>1){
        for(const d of [-1,1])list.push(sheet(part,few(LANE_COLS.map(o=>d*LANE+o)),(s,x)=>{const o=x-d*LANE;return base(s)+bank(s,o)+ramp(s)+kick(s,o);},{mark:lip}));
        list.push(sheet(part,few([-INNER,-.42,-.21,0,.21,.42,INNER]),mound));
      }
      if(gorge){const under=rows.filter(s=>s>=b0&&s<=b1);if(under.length>1)list.push(sheet(under,steps(-9.8,9.8,.7),(s,x)=>land(s,x),{wild:20}));}
      for(const d of [-1,1])list.push(sheet(rows,few(d<0?VERGE.map(x=>-x).reverse():VERGE),(s,x)=>s>b0&&s<b1&&Math.abs(x)<9.65?land(s,x):Math.abs(x)<=EDGE?base(s)+bank(s,x-d*LANE):land(s,x),{skirt:.7}));
      return joined(list);
    };
    const rows=steps(start,start+LEN,.5),full=stretch(rows,true);
    near.push({g:full,from:start-CLOSE,to:end});
    // The gorge keeps all its points from afar.
    away.push({g:gorge?full:stretch(sparse(rows),false),from:start-330,to:start-CLOSE-.001});
    const far=steps(start,start+LEN,2);
    wide.push({g:joined([-1,1].map(d=>sheet(far,d<0?FAR.map(x=>-x).reverse():FAR,(s,x)=>land(s,x)))),from:start-900,to:end});
  }
  // Valley floor. It continues under the hillsides and meets the mountains.
  const xs=[...steps(-264,-96,8),...steps(-88,88,16),...steps(96,264,8)];
  for(let z=400;z>-1400;z-=300)low.push({g:valley(steps(-z,-z+300,8.8),xs),from:-z-2000,to:-z+364});
  function valley(rows,xs) {
    // Same sheet, but laid out in world x instead of course x.
    const g=sheet(rows,xs,(s,x)=>valleyY(x,-s)-(Math.abs(x)<92?3:0)),p=g.attributes.position,c=g.attributes.aCourse;
    for(let i=0;i<p.count;i++){const s=-p.getZ(i);p.setX(i,p.getX(i)-center(s));c.setX(i,c.getX(i)<0?-90:90);c.setY(i,0);c.setZ(i,0);}
    return g;
  }
  return [near,away,wide,low];
}

// How much open sky each spot of ground sees, from the crowns standing over
// it, plus the height it applies to. Lights everything near the ground. Green:
// how damp it lies, .5 where it is as damp as climate() says, more in hollows
// and under crowns. Blue: leaves that maples have dropped.
export function lightMap(kit,crowns) {
  const W=256,H=2560,x0=-64,z0=40,d=.5,open=new Float32Array(W*H).fill(1),leaves=new Float32Array(W*H),high=new Float32Array(W*H),out=new Uint8Array(W*H*4);
  for(const [x,z,r,k] of crowns){
    // Of all trees only maples have crowns of about this density.
    const maple=smooth((k-.33)/.03)*smooth((.48-k)/.03),R=r*1.9,i0=Math.max(0,Math.floor((x-R-x0)/d)),i1=Math.min(W-1,Math.ceil((x+R-x0)/d)),j0=Math.max(0,Math.floor((z0-z-R)/d)),j1=Math.min(H-1,Math.ceil((z0-z+R)/d));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const q=Math.hypot(x0+(i+.5)*d-x,z0-(j+.5)*d-z)/R;if(q<1){open[j*W+i]*=1-k*(1-q*q)*(1-q*q);leaves[j*W+i]=Math.max(leaves[j*W+i],maple*(1-q*q));}
    }
  }
  for(let j=0;j<H;j++){
    const z=z0-(j+.5)*d,s=-z,c=center(s);
    for(let i=0;i<W;i++)high[j*W+i]=ground(s,clamp(x0+(i+.5)*d-c,-46,46));
  }
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const o=j*W+i,inside=j>3&&j<H-4?smooth((Math.min(i,W-1-i)-4)/16):0,hollow=inside?(high[o-4]+high[o+4]+high[o-4*W]+high[o+4*W])/4-high[o]:0;
    out[4*o]=255*(.12+.88*open[o]);out[4*o+1]=128+inside*(82*clamp(hollow/.28,-1,1)+34*(1-open[o]));out[4*o+2]=255*leaves[o];out[4*o+3]=clamp((high[o]+200)/256)*255;
  }
  const t=new T.DataTexture(out,W,H,T.RGBAFormat);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;
  kit.shared.uGround.value=t;for(const m of kit.surface.all)if(m.uniforms.uGround)m.uniforms.uGround=kit.shared.uGround;
  kit.pipe.frame.put('uGroundMap',x0,z0,1/(W*d),-1/(H*d));
  return t;
}
