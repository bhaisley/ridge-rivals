// Fewer triangles from the same vertices, for shadows seen from far away.
import * as T from 'three';

/** Corners that share a cell of `size` metres become one, and triangles that
    collapse are left out. Returns a geometry with the same attributes and a new index. */
export function coarsen(g,size) {
  const at=g.attributes.position,n=at.count,p=at.array,step=at.isInterleavedBufferAttribute?at.data.stride:at.itemSize,k=1/size;
  const index=g.index?.array,m=index?index.length:n;
  let bits=1;while(1<<bits<n*2)bits++;
  const mask=(1<<bits)-1,slot=new Int32Array(mask+1).fill(-1),X=new Int32Array(n),Y=new Int32Array(n),Z=new Int32Array(n),to=new Uint32Array(n);
  for(let i=0,o=0;i<n;i++,o+=step){
    const x=X[i]=Math.floor(p[o]*k),y=Y[i]=Math.floor(p[o+1]*k),z=Z[i]=Math.floor(p[o+2]*k);
    let h=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791));h=(h^h>>>15)&mask;
    for(;;h=h+1&mask){const j=slot[h];if(j<0){slot[h]=i;to[i]=i;break;}if(X[j]===x&&Y[j]===y&&Z[j]===z){to[i]=j;break;}}
  }
  const out=new Uint32Array(m);let c=0;
  for(let i=0;i<m;i+=3){
    const a=to[index?index[i]:i],b=to[index?index[i+1]:i+1],d=to[index?index[i+2]:i+2];
    if(a!==b&&b!==d&&d!==a){out[c]=a;out[c+1]=b;out[c+2]=d;c+=3;}
  }
  const r=new T.BufferGeometry();for(const key in g.attributes)r.setAttribute(key,g.attributes[key]);
  r.setIndex(new T.BufferAttribute(n>65535?out.slice(0,c):Uint16Array.from(out.subarray(0,c)),1));
  r.boundingBox=g.boundingBox;r.boundingSphere=g.boundingSphere;r.name=g.name;return r;
}
