import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const vec=(...p)=>new T.Vector3(...p);
export function group(parent,x=0,y=0,z=0) {
  const g=new T.Group(); parent.add(g); g.position.set(x,y,z); return g;
}
export function mesh(parent,geometry,material,x=0,y=0,z=0) {
  const m=new T.Mesh(geometry,material); m.position.set(x,y,z); parent.add(m); return m;
}
export function canvasTexture(w,h,draw) {
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
export function rng(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}
const up=vec(0,1,0),delta=vec();
export function connect(m,a,b) {
  delta.subVectors(b,a);m.position.lerpVectors(a,b,.5);m.scale.y=delta.length();
  m.quaternion.setFromUnitVectors(up,delta.normalize());return m;
}

// Bake rigid parts into a single vertex-coloured mesh per pivot. Work with
// temporary construction geometry only, so duplicate details never cost draws.
export function shapes() {
  const cube=new T.BoxGeometry(), round=new T.SphereGeometry(1,14,10), rod=new T.CylinderGeometry(1,1,1,9);
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.66});
  const mat=new Map();
  function piece(g,geom,c,x,y,z,w,h,d) {
    if(!mat.has(c)) mat.set(c,new T.MeshStandardMaterial({color:c}));
    const m=mesh(g,geom,mat.get(c),x,y,z);m.scale.set(w,h,d);return m;
  }
  const box=(g,c,x,y,z,w,h,d)=>piece(g,cube,c,x,y,z,w,h,d);
  const ball=(g,c,x,y,z,w,h,d)=>piece(g,round,c,x,y,z,w,h,d);
  const tube=(g,c,a,b,r)=>connect(piece(g,rod,c,0,0,0,r,1,r),vec(...a),vec(...b));
  const ring=(g,c,x,y,z,r,t,n=32)=>piece(g,new T.TorusGeometry(r,t,7,n),c,x,y,z,1,1,1);
  function bake(g,cast=true) {
    const pieces=[];
    for(const m of [...g.children]) {
      if(!m.isMesh || m.material.map || m.material.vertexColors) continue;
      m.updateMatrix();
      const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
      geo.applyMatrix4(m.matrix);geo.deleteAttribute('uv');
      const color=new Float32Array(geo.attributes.position.count*3);
      for(let i=0;i<color.length;i+=3) m.material.color.toArray(color,i);
      geo.setAttribute('color',new T.BufferAttribute(color,3));
      pieces.push(geo); g.remove(m);
    }
    if(!pieces.length) return;
    const m=mesh(g,mergeGeometries(pieces),paint);m.castShadow=cast;m.receiveShadow=true;return m;
  }
  return {box,ball,tube,ring,bake};
}
