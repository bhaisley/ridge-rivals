// Cascaded sun shadows. Each view owns an atlas with four maps: the rider,
// the trail around them, the forest, and the horizon. The first is drawn in
// every frame, the others in turn, since they hardly change between frames:
// never two wide ones of a view, nor the same one of both views, at once.
import * as T from 'three';
import {coarsen} from './coarse.mjs';

//            half size, ahead of camera, room towards the sun, below, frames between updates, which of them
const RACE=[[2.6,0,42,6,1,0],[11,8.5,60,16,2,0],[40,31,110,55,2,1],[150,118,330,190,8,2]];
const FAR=new Float32Array([1]),CLEAR=new Float32Array([1,1,1,1]);
const GALLERY=[[3.6,0,30,5,1,0],[12,0,50,14,2,0],[40,10,110,55,8,3],[150,60,330,190,16,5]];

export function createShadows(glx,renderer,frame,meshes) {
  const {gl,state}=glx,scene=new T.Scene();scene.matrixWorldAutoUpdate=false;scene.matrixAutoUpdate=false;
  const cam=new T.OrthographicCamera(-1,1,1,-1,0,1);cam.matrixAutoUpdate=false;cam.matrixWorldAutoUpdate=false;
  // One branch of the scene per map, so drawing one never walks the others.
  const maps=RACE.map((_,k)=>{const g=new T.Group();g.name='shadow map '+k;g.matrixAutoUpdate=false;scene.add(g);return g;}),lists=RACE.map(()=>meshes.list());
  const casters=new Map(),bodies=[],atlases=[];
  let size=2048,soft=true;
  const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),c=new T.Vector3(),at=new T.Vector3(),VP=new T.Matrix4();
  const BIAS=new T.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1);

  // from, to: first and last map this object is worth drawing in.
  function add(mesh,{from=0,to=3}={}) {
    const material=mesh.material.userData.shadow?.();if(!material)return;
    const list=casters.get(mesh)||[];casters.set(mesh,list);
    for(let k=from;k<=to;k++){
      let p;
      if(mesh.isInstancedMesh){p=new T.InstancedMesh(mesh.geometry,material,0);p.instanceMatrix=mesh.instanceMatrix;p.count=mesh.count;}
      else p=new T.Mesh(mesh.geometry,material);
      p.name=mesh.name;p.matrixAutoUpdate=false;p.matrixWorldAutoUpdate=false;p.matrixWorld=mesh.matrixWorld;p.frustumCulled=mesh.frustumCulled;
      p.source=mesh;p.body=-1;p.home=lists[k];maps[k].add(p);lists[k].add(p);list.push([k,p]);
    }
  }
  function remove(mesh) {for(const [k,p] of casters.get(mesh)||[]){p.removeFromParent();lists[k].remove(p);}casters.delete(mesh);}
  // Shadows need no more detail than their map can show. Call once, when
  // everything has been added and before the mesh data leaves memory.
  function simplify() {
    gather();
    const made=new Map(),plan=RACE.map(([half])=>half*3/size);
    for(const [mesh,list] of casters){
      const g=mesh.geometry;
      if(mesh.material.userData.params?.alphaTest||g.isInstancedBufferGeometry||(g.index?.count??0)<900||g.drawRange.count!==Infinity)continue;
      let set=made.get(g);if(!set)made.set(g,set=[g]);
      for(const [k,p] of list){
        if(!k)continue; // the rider's own map keeps every bolt
        for(let n=set.length;n<=k;n++){const c=coarsen(g,plan[n]);set[n]=c.index.count<set[n-1].index.count*.8?c:set[n-1];}
        p.geometry=set[k];
      }
    }
  }
  function atlas(i) {
    const a=atlases[i];if(a&&a.size===size&&a.soft===soft)return a;
    a?.dispose();
    const depth=glx.texture({w:size*2,h:size*2,format:'depth16',compare:true}),color=glx.texture({w:size*2,h:size*2,format:soft?'r16f':'r8',linear:false});
    const target=glx.target(color,depth),mesh=glx.meshTarget(target);mesh.scissorTest=true;
    return atlases[i]={size,soft,depth,color,target,mesh,fresh:true,inside:[],held:[false,false,false,false],
      maps:RACE.map(()=>({m:new T.Matrix4(),p:[0,1,1,0]})),wrapD:a?glx.rewrap(a.wrapD,depth):glx.wrap(depth),wrapC:a?glx.rewrap(a.wrapC,color):glx.wrap(color),
      dispose(){target.dispose();depth.dispose();color.dispose();mesh.dispose();}};
  }
  // A group that moves as one, within `radius` metres of a point `lift` metres
  // above it. The shader reads the finest map that covers a point, so a body
  // that sits well inside one map is left out of all the wider ones.
  function body(root,radius,lift=0) {bodies.push({root,radius,lift,need:true});}
  function gather() {
    bodies.forEach((b,n)=>{for(const [mesh,list] of casters){
      let o=mesh;while(o&&o!==b.root)o=o.parent;
      if(o)for(const [,p] of list)p.body=n;
    }});
  }
  // Does a body stand in map k as it was last drawn, or did one then? Its shadow must keep up with it.
  function busy(plan,a,k) {
    if(a.held[k])return true;
    for(let n=0;n<bodies.length;n++){
      const b=bodies[n];if(!b.root.visible||a.inside[n]?.[k-1])continue;
      const e=b.root.matrixWorld.elements,r=b.radius/plan[k][0];at.set(e[12]+e[4]*b.lift,e[13]+e[5]*b.lift,e[14]+e[6]*b.lift).applyMatrix4(a.maps[k].m);
      if(Math.max(Math.abs(at.x-.5),Math.abs(at.y-.5))*2-r<1&&at.z<1)return true;
    }
    return false;
  }
  function place(plan,a,k) {
    a.held[k]=false;
    for(let n=0;n<bodies.length;n++){
      const b=bodies[n];if(!b.root.visible)continue;
      const e=b.root.matrixWorld.elements,r=b.radius/plan[k][0],inside=a.inside[n]||(a.inside[n]=[]);
      at.set(e[12]+e[4]*b.lift,e[13]+e[5]*b.lift,e[14]+e[6]*b.lift).applyMatrix4(a.maps[k].m);
      const edge=Math.max(Math.abs(at.x-.5),Math.abs(at.y-.5))*2;b.need=edge-r<1&&at.z<1;
      for(let j=0;j<k;j++)if(inside[j])b.need=false;
      if(b.need)a.held[k]=true;
      inside[k]=edge+r<.79&&at.z<.97; // the seam starts at .84; the wider maps are a few frames old
    }
  }
  // An object casts while it and everything above it is switched on in the view that has just been walked.
  function choose(k) {
    const stamp=meshes.stamp,items=lists[k].sort();
    for(let i=0;i<items.length;i++){
      const p=items[i],m=p.source;p.seen=p.body>=0&&meshes.eager||m.visible&&(m.parent===null||m.parent.seen===stamp)&&(p.body<0||bodies[p.body].need)?stamp:0;
      if(p.isInstancedMesh)p.count=m.count;
    }
    return items;
  }
  // focus: what the hero map follows. eye and look: camera position and level heading. cut: the camera has just been put there.
  function draw(i,{sun,focus,near=0,eye,look,gallery,cut,scatter}) {
    const a=atlas(i),base=gallery?GALLERY:RACE,plan=near?[[near,...base[0].slice(1)],...base.slice(1)]:base,key=(gallery?'g':'r')+near+sun.map(v=>v.toFixed(4));
    if(cut||a.key!==key){a.key=key;a.fresh=true;}
    Z.set(...sun);X.set(0,1,0).cross(Z).normalize();Y.crossVectors(Z,X);
    for(let k=0;k<4;k++){
      const [half,ahead,up,down,every,turn]=plan[k],map=a.maps[k];
      if(!a.fresh&&(meshes.beat+i*(every>>1))%every!==turn&&!(k===1&&busy(plan,a,k)))continue;
      if(k===0)c.copy(focus);else c.copy(eye).addScaledVector(look,ahead);
      // Move in whole texels, or edges would crawl.
      const texel=2*half/size,x=Math.round(c.dot(X)/texel)*texel,y=Math.round(c.dot(Y)/texel)*texel,z=c.dot(Z);
      cam.matrixWorld.makeBasis(X,Y,Z);cam.matrixWorld.setPosition(c.set(0,0,0).addScaledVector(X,x).addScaledVector(Y,y).addScaledVector(Z,z+up));
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      cam.left=cam.bottom=-half;cam.right=cam.top=half;cam.near=0;cam.far=up+down;cam.updateProjectionMatrix();
      VP.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
      map.m.multiplyMatrices(BIAS,VP);map.p=[texel,up+down,size,1];place(plan,a,k);
      const plants=scatter.cast(k,cam,half,up+down,'s'+i+k),px=(k&1)*size,py=(k>>1)*size;
      frame.set('uVP',VP);frame.upload();meshes.send(plants);
      meshes.into(a.target,a.mesh,[px,py,size,size]);
      state.cap('SCISSOR_TEST',true);gl.scissor(px,py,size,size);state.depthMask(true);
      gl.clearBufferfv(gl.DEPTH,0,FAR);gl.clearBufferfv(gl.COLOR,0,CLEAR);
      meshes.run(choose(k),cam,scene);meshes.run(plants,cam,scene,true);
    }
    state.cap('SCISSOR_TEST',false);a.fresh=false;
    a.maps.forEach((m,k)=>{frame.set('uCas',m.m,k,16);frame.put('uCasP',...m.p,k);});
    return a;
  }
  return {scene,add,remove,body,simplify,draw,
    configure(o){size=o.size;soft=o.soft;},refresh(){for(const a of atlases)if(a)a.fresh=true;},
    dispose(){for(const a of atlases)a?.dispose();atlases.length=0;}};
}
