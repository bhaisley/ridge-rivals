// Thousands of plants, trees and stones. Every view picks the instances it can
// see, chooses a level of detail for each, and cross-fades between levels, so
// nothing pops and nothing hidden is drawn. Neighbours are kept in blocks: one
// test settles most of them, and a block of one level is copied in one go.
import * as T from 'three';
const STRIDE=12; // x y z scale | quaternion | tint r g b, fade
const BOOK=7,ROW=10,BLOCK=20; // numbers kept of a block, metres of the course in a row of blocks, most instances in a block
// Half of the sets are picked anew in each frame, for a view a little wider than the camera's: by AHEAD metres and by WIDER radians.
const AHEAD=.9,WIDER=.05,SHARES=2;

export function createScatter(scene,shadowScene,draw) {
  const sets=[],views=new Map(),lists=new Map();let detail=1,warm=false,shares=null;
  // Kept apart from the scene, which is searched for visible things in every frame.
  const holder=new T.Group(),shade=new T.Group();holder.name='scatter';shade.name='scatter shadows';holder.visible=shade.visible=false;scene.add(holder);shadowScene.add(shade);
  const P=new Float64Array(16),V=new T.Vector3(),D3=new T.Vector3();

  // lods: [{geometry, material, to}] nearest first; `to` is where it hands over, in metres for a size-1 instance.
  // items: [{x,y,z,size,yaw | quat,tint}] or a Float32Array laid out as above.
  // cast: levels used in the four shadow maps, null for none, e.g. [0,1,2,2].
  // clear: [share of its radius, metres] to melt away what the camera is about to pass through.
  function add({name='scatter',lods,items,cast=null,radius,far,sized=true,band=.14,clear=null}) {
    let data=items instanceof Float32Array?items:pack(items);
    const count=data.length/STRIDE;if(!count)return null;
    const near=lods[0].geometry,pos=near.attributes.position;near.computeBoundingBox();
    for(const l of lods)if(!l.geometry.boundingSphere)l.geometry.computeBoundingSphere();
    const mid=(near.boundingBox.min.y+near.boundingBox.max.y)/2;let reach=0;
    for(let i=0;i<pos.count;i++)reach=Math.max(reach,Math.hypot(pos.getX(i),pos.getY(i)-mid,pos.getZ(i)));
    reach=(radius||reach)*1.06;
    // Rows down the course, so that a view only walks its own stretch; across each row, blocks.
    const row=i=>Math.floor(-data[i*STRIDE+2]/ROW),order=Uint32Array.from({length:count},(_,i)=>i).sort((a,b)=>row(a)-row(b)||data[a*STRIDE]-data[b*STRIDE]||a-b),sorted=new Float32Array(data.length);
    order.forEach((from,to)=>{sorted.set(data.subarray(from*STRIDE,from*STRIDE+STRIDE),to*STRIDE);sorted[to*STRIDE+11]=1;});data=sorted;
    const from=[],rows=[],first=[];
    for(let i=0;i<count;){
      const r=row(i);rows.push(r);first.push(from.length);
      while(i<count&&row(i)===r){const k=i,x0=data[i*STRIDE];while(i<count&&i-k<BLOCK&&row(i)===r&&data[i*STRIDE]-x0<12)i++;from.push(k);}
    }
    first.push(from.length);from.push(count);
    // Of each block: middle x y z, how far the middles of its instances are from that, the same with everything on them, smallest and largest size.
    const n=from.length-1,B=new Float64Array(n*BOOK),parts=[];let most=0;
    for(let j=0;j<n;j++){
      const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],at=(i,k)=>data[i*STRIDE+k]+(k===1?mid*data[i*STRIDE+3]:0),o=j*BOOK;let small=1e9,big=0,spread=0,ball=0;
      for(let i=from[j];i<from[j+1];i++){for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],at(i,k));hi[k]=Math.max(hi[k],at(i,k));}small=Math.min(small,data[i*STRIDE+3]);big=Math.max(big,data[i*STRIDE+3]);}
      const c=lo.map((v,k)=>(v+hi[k])/2);
      for(let i=from[j];i<from[j+1];i++){const d=Math.hypot(at(i,0)-c[0],at(i,1)-c[1],at(i,2)-c[2]);spread=Math.max(spread,d);ball=Math.max(ball,d+reach*data[i*STRIDE+3]);}
      B[o]=c[0];B[o+1]=c[1];B[o+2]=c[2];B[o+3]=spread+.01;B[o+4]=ball+.01;B[o+5]=small;B[o+6]=big;most=Math.max(most,big);
      parts.push(data.subarray(from[j]*STRIDE,from[j+1]*STRIDE));
    }
    const S={name,count,lods,data,to:Float64Array.from(lods,l=>l.to),last:far??lods[lods.length-1].to,mid,reach,most,sized,band,melts:!!clear,melt:clear?clear[0]:0,room:clear?clear[1]:1,casts:cast,
      B,parts,from:Int32Array.from(from),rows:Int32Array.from(rows),first:Int32Array.from(first),slots:new Map()};
    sets.push(S);shares=null;return S;
  }
  // First row that lies at or beyond s metres.
  function seek(S,s) {let a=0,b=S.rows.length;while(a<b){const m=(a+b)>>1;if((S.rows[m]+1)*ROW<s)a=m+1;else b=m;}return a;}

  // One mesh per level for each view and each shadow map.
  function slot(S,key,shadow) {
    let s=S.slots.get(key);if(s)return s;
    let list=lists.get(key);if(!list)lists.set(key,list=draw.list());
    s=S.lods.map((l,i)=>{
      if(shadow&&!l.material.userData.shadow)return null;
      const g=new T.InstancedBufferGeometry();g.index=l.geometry.index;
      for(const k in l.geometry.attributes)g.setAttribute(k,l.geometry.attributes[k]);
      g.boundingSphere=l.geometry.boundingSphere;
      const m=new T.Mesh(g,shadow?l.material.userData.shadow():l.material);
      m.frustumCulled=false;m.matrixAutoUpdate=false;m.visible=false;m.name=S.name+i;m.layers.enableAll();m.renderOrder=l.order||0;
      (shadow?shade:holder).add(m);m.home=list;list.add(m);
      const r={mesh:m,geometry:g,capacity:0,array:null,buffer:null,n:0,most:S.count};grow(r,Math.min(S.count,shadow?32:128));return r;
    });
    S.slots.set(key,s);return s;
  }
  function grow(r,n) {
    const array=new Float32Array(n*STRIDE);if(r.array)array.set(r.array);
    r.array=array;r.capacity=n;
    // three.js remembers how many instances fitted at the first draw.
    r.geometry._maxInstanceCount=undefined;
    const b=r.buffer=new T.InstancedInterleavedBuffer(array,STRIDE,1).setUsage(T.DynamicDrawUsage);
    r.geometry.setAttribute('iPos',new T.InterleavedBufferAttribute(b,4,0));
    r.geometry.setAttribute('iRot',new T.InterleavedBufferAttribute(b,4,4));
    r.geometry.setAttribute('iTint',new T.InterleavedBufferAttribute(b,4,8));
  }
  function room(r,more) {if(r.n+more>r.capacity)grow(r,Math.min(r.most,Math.ceil((r.n+more)*1.5)+8));}
  function push(r,data,o) {
    if(r.n===r.capacity)room(r,1);
    const a=r.array,t=r.n++*STRIDE;
    a[t]=data[o];a[t+1]=data[o+1];a[t+2]=data[o+2];a[t+3]=data[o+3];a[t+4]=data[o+4];a[t+5]=data[o+5];a[t+6]=data[o+6];a[t+7]=data[o+7];
    a[t+8]=data[o+8];a[t+9]=data[o+9];a[t+10]=data[o+10];a[t+11]=1;return t+11;
  }
  function whole(r,part) {const n=part.length/STRIDE;room(r,n);r.array.set(part,r.n*STRIDE);r.n+=n;}
  function finish(s) {
    for(let i=0;i<s.length;i++){
      const r=s[i];if(!r)continue;
      const n=warm?Math.max(1,r.n):r.n;r.mesh.visible=n>0;r.geometry.instanceCount=n;
      if(n){r.buffer.clearUpdateRanges();r.buffer.addUpdateRange(0,n*STRIDE);r.buffer.needsUpdate=true;}
    }
  }
  // True when something close by is melting away, and must be looked at again in the next frame.
  function pick(S,key,ex,ey,ez,pad) {
    const s=slot(S,key,false),{B,parts,data,rows,first,from,to,last,mid,reach,most,sized,band,melts,melt}=S,k=detail,top=to.length-1,width=S.room;for(let i=0;i<=top;i++)s[i].n=0;
    const span=last*k*(sized?most:1)+(reach+Math.abs(mid))*most,stop=-ez+span;let hot=false;
    for(let q=seek(S,-ez-span);q<rows.length&&rows[q]*ROW<=stop;q++)for(let j=first[q],end=first[q+1];j<end;j++){
      const u=j*BOOK,bx=B[u]-ex,by=B[u+1]-ey,bz=B[u+2]-ez,spread=B[u+3],R=B[u+4]+pad;let least=1e9;
      for(let i=0;i<16;i+=4){const h=bx*P[i]+by*P[i+1]+bz*P[i+2];if(h<least)least=h;}
      if(least<-R)continue;
      const all=least>=R,far=Math.sqrt(bx*bx+by*by+bz*bz),lo=Math.max(0,far-spread)/(sized?B[u+6]*k:k),hi=(far+spread)/(sized?B[u+5]*k:k);
      if(lo>=last)continue;
      const close=melts&&far-spread<B[u+6]*reach*melt+width*2.5;
      let l=0;while(l<top&&lo>=to[l])l++;
      if(all&&!close&&hi<=(l===top?last:to[l])*(1-band)){whole(s[l],parts[j]);continue;}
      for(let i=from[j],e=from[j+1];i<e;i++){
        const o=i*STRIDE,size=data[o+3],r=reach*size,x=data[o]-ex,y=data[o+1]+mid*size-ey,z=data[o+2]-ez,m=-r-pad;
        if(!all&&(x*P[0]+y*P[1]+z*P[2]<m||x*P[4]+y*P[5]+z*P[6]<m||x*P[8]+y*P[9]+z*P[10]<m||x*P[12]+y*P[13]+z*P[14]<m))continue;
        const D=Math.sqrt(x*x+y*y+z*z),d=D/(sized?size*k:k);
        if(d>=last)continue;
        if(close){
          const open=(D-r*melt)/width;if(open<2.5)hot=true;
          if(open<1){if(open>0){const n=push(s[0],data,o);s[0].array[n]=open;}continue;}
        }
        let l=0;while(l<top&&d>=to[l])l++;
        const t=l===top?last:to[l],f=(t-d)/(t*band);
        const a=s[l],n=push(a,data,o);
        if(f<1){a.array[n]=f;if(l<top){const b=s[l+1],m=push(b,data,o);b.array[m]=f-1;}}
      }
    }
    finish(s);return hot;
  }
  function pickCasters(S,level,m,back,half,depth,key) {
    const s=slot(S,key,true);for(let i=0;i<s.length;i++)if(s[i])s[i].n=0;
    const r=s[Math.min(level,S.lods.length-1)];if(!r)return;
    const {B,parts,data,rows,first,from,mid,reach,most}=S,far=(reach+Math.abs(mid))*most;
    const X0=m[0],X1=m[4],X2=m[8],X3=m[12],Y0=m[1],Y1=m[5],Y2=m[9],Y3=m[13],Z0=-m[2],Z1=-m[6],Z2=-m[10],Z3=-m[14];
    // Light-space box, long towards the sun: walk only the stretch it covers.
    const reachZ=half*1.5+Math.abs(back[10])*depth+far,cz=back[14]-back[10]*depth*.5,stop=-cz+reachZ;
    for(let q=seek(S,-cz-reachZ);q<rows.length&&rows[q]*ROW<=stop;q++)for(let j=first[q],end=first[q+1];j<end;j++){
      const g=j*BOOK,x=B[g],y=B[g+1],z=B[g+2],spread=B[g+3],R=B[g+4],u=Math.abs(X0*x+X1*y+X2*z+X3),v=Math.abs(Y0*x+Y1*y+Y2*z+Y3),w=Z0*x+Z1*y+Z2*z+Z3;
      if(u>half+R||v>half+R||w>depth+R||w<-R-60)continue;
      if(u+spread<half&&v+spread<half&&w+spread<depth&&w-spread>-60){whole(r,parts[j]);continue;}
      for(let i=from[j],e=from[j+1];i<e;i++){
        const o=i*STRIDE,size=data[o+3],b=reach*size,x=data[o],y=data[o+1]+mid*size,z=data[o+2];
        if(Math.abs(X0*x+X1*y+X2*z+X3)>half+b||Math.abs(Y0*x+Y1*y+Y2*z+Y3)>half+b)continue;
        const d=Z0*x+Z1*y+Z2*z+Z3;if(d>depth+b||d<-b-60)continue;
        push(r,data,o);
      }
    }
    finish(s);
  }
  function pack(items) {
    const data=new Float32Array(items.length*STRIDE),col=new T.Color();
    items.forEach((v,i)=>{
      const o=i*STRIDE,q=v.quat||[0,Math.sin((v.yaw||0)/2),0,Math.cos((v.yaw||0)/2)];
      data.set([v.x,v.y,v.z,v.size??1,...q],o);
      if(Array.isArray(v.tint))data.set(v.tint,o+8);else{col.set(v.tint??0xffffff);data.set([col.r,col.g,col.b],o+8);}
      data[o+11]=1;
    });
    return data;
  }
  // Shares of about the same work. Parts of one plant stay together, so that they fade together.
  function share() {
    const kin=new Map();for(const s of sets){const k=s.name.split(' ')[0];if(!kin.has(k))kin.set(k,{sets:[],work:0});const g=kin.get(k);g.sets.push(s);g.work+=s.parts.length+20;}
    shares=Array.from({length:SHARES},()=>({sets:[],work:0}));
    for(const g of [...kin.values()].sort((a,b)=>b.work-a.work)){const to=shares.reduce((m,s)=>s.work<m.work?s:m);to.sets.push(...g.sets);to.work+=g.work;}
  }
  // Side planes of a camera, through the eye, pointing inwards. wider: radians to open them by.
  function sides(camera,wider,out) {
    const p=camera.projectionMatrix.elements,m=camera.matrixWorld.elements,c=Math.cos(wider),s=Math.sin(wider);
    for(let i=0;i<4;i++){
      // Inside when f*x + c*z >= z, in view space with z pointing back.
      const f=i&1?-1:1;if(i<2)V.set(f*p[0],0,f*p[8]-1).normalize();else V.set(0,f*p[5],f*p[9]-1).normalize();
      // Lean each plane away from the line of sight.
      D3.set(0,0,-1).addScaledVector(V,V.z).normalize();V.multiplyScalar(c).addScaledVector(D3,s);
      const x=V.x,y=V.y,z=V.z;
      out[i*4]=m[0]*x+m[4]*y+m[8]*z;out[i*4+1]=m[1]*x+m[5]*y+m[9]*z;out[i*4+2]=m[2]*x+m[6]*y+m[10]*z;
    }
  }
  // Does what was picked for `was` still hold everything this camera sees?
  function holds(was,camera) {
    const p=camera.projectionMatrix.elements,m=camera.matrixWorld.elements,o=was.planes;
    if(Math.hypot(m[12]-was.x,m[13]-was.y,m[14]-was.z)>AHEAD)return false;
    for(let c=0;c<4;c++){
      const a=((c&1?1:-1)+p[8])/p[0],b=((c&2?1:-1)+p[9])/p[5],x=m[0]*a+m[4]*b-m[8],y=m[1]*a+m[5]*b-m[9],z=m[2]*a+m[6]*b-m[10];
      for(let i=0;i<16;i+=4)if(x*o[i]+y*o[i+1]+z*o[i+2]<0)return false;
    }
    return true;
  }
  return {add,sets,STRIDE,
    // While the ridge is first driven, every level of detail is drawn once.
    set warm(v){warm=draw.eager=v;for(const w of views.values())w.fresh=true;},
    set detail(v){if(v!==detail)for(const w of views.values())w.fresh=true;detail=v;},get detail(){return detail;},
    /** Picks for a camera. cut: it has just been put somewhere else. Returns the meshes to draw, some of them invisible. */
    view(key,camera,cut=false) {
      if(!shares)share();
      let w=views.get(key);if(!w||w.shares!==shares)views.set(key,w={shares,fresh:true,turn:views.size&1,held:shares.map(()=>({x:0,y:0,z:0,planes:new Float64Array(16)})),hot:new Set()});
      const all=w.fresh||cut||warm||w.held.some(h=>!holds(h,camera)),e=camera.matrixWorld.elements;w.fresh=false;w.turn=(w.turn+1)%SHARES;
      sides(camera,WIDER,P);
      for(let i=0;i<SHARES;i++){
        const mine=all||i===w.turn,h=w.held[i];
        if(mine){h.x=e[12];h.y=e[13];h.z=e[14];h.planes.set(P);}
        for(const s of shares[i].sets)if(mine||w.hot.has(s)){if(pick(s,key,e[12],e[13],e[14],AHEAD))w.hot.add(s);else w.hot.delete(s);}
      }
      return lists.get(key)?.sort()||[];
    },
    /** Picks what casts into one shadow map. */
    cast(k,cam,half,depth,key) {
      const m=cam.matrixWorldInverse.elements,back=cam.matrixWorld.elements;
      for(const s of sets){const level=s.casts?.[k];if(level!==null&&level!==undefined)pickCasters(s,level,m,back,half,depth,key);}
      return lists.get(key)?.sort()||[];
    },
    prime(){for(const s of sets){slot(s,'v0',false);if(s.casts)slot(s,'s00',true);}},
    dispose(){for(const S of sets){for(const s of S.slots.values())for(const r of s)if(r){r.mesh.removeFromParent();r.geometry.dispose();}S.slots.clear();}sets.length=0;holder.removeFromParent();shade.removeFromParent();}};
}
