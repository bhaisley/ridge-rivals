// Draws lists of meshes with as few calls as possible. Three.js prepares a mesh the first time it is
// seen: program, buffers, vertex array. From then on this sends only what differs from the draw before,
// in an order in which programs and materials change rarely.
import * as T from 'three';

// Uniform types: what a sampler is bound to, and which arrays are flattened here.
const KIND={0x8b5e:'TEXTURE_2D',0x8b62:'TEXTURE_2D',0x8b60:'TEXTURE_CUBE_MAP',0x8dc1:'TEXTURE_2D_ARRAY',0x8b5f:'TEXTURE_3D'};
const WIDTH={0x1406:[1,'uniform1fv'],0x8b50:[2,'uniform2fv'],0x8b51:[3,'uniform3fv'],0x8b52:[4,'uniform4fv'],0x8b5c:[16,'uniformMatrix4fv']};
const TYPE={Float32Array:'FLOAT',Int16Array:'SHORT',Uint16Array:'UNSIGNED_SHORT',Int8Array:'BYTE',Uint8Array:'UNSIGNED_BYTE',Uint32Array:'UNSIGNED_INT',Int32Array:'INT'},dataOf=a=>a.isInterleavedBufferAttribute?a.data:a;
const quiet=T.Object3D.prototype.onBeforeRender;

export function createDraw(glx,renderer,shared) {
  const {gl,state}=glx,props=renderer.properties,info=renderer.info.render,mini=new T.Scene(),ways=Object.values(shared),names=new Map(),F=new Float64Array(24),PV=new T.Matrix4();
  mini.matrixWorldAutoUpdate=false;const blank=glx.texture({w:1,h:1,data:new Uint8Array(4)});
  // stamp: number of the view being drawn. frame: uniforms are looked at once per frame and program. epoch: goes up when three.js has drawn.
  let stamp=1,frame=1,epoch=1,serial=0,current=null,target=null;
  // Hooks of scene modules ask three.js what is being drawn into.
  const ask=renderer.getRenderTarget;renderer.getRenderTarget=()=>target||ask.call(renderer);

  // ---- books: one per program, material and mesh
  function programBook(prog) {
    if(prog.rr)return prog.rr;
    const b=prog.rr={gl:prog.program,id:++serial,model:null,then:null,values:[],textures:[],m:null,frame:0,epoch:0},used=new Set(),rest=[];
    for(const u of prog.getUniforms().seq){
      if(u.id==='modelMatrix')b.model=u;else if(u.id==='modelViewMatrix')b.then=u;
      else if(KIND[u.type])rest.push(u);else b.values.push(u);
    }
    b.rest=rest;b.used=used;return b;
  }
  function materialBook(material) {
    const prog=props.get(material).currentProgram,p=programBook(prog),values=[],textures=[];
    for(const u of p.values){
      const v=material.uniforms[u.id];if(!v)continue;
      const w=u.size===undefined?null:WIDTH[u.type];
      if(w&&!u.flat){u.flat=new Float32Array(u.size*w[0]).fill(NaN);u.epoch=0;}
      values.push({u,v,width:w?w[0]:0,send:w?w[1]:''});
    }
    for(const u of p.rest){
      const v=material.uniforms[u.id];if(!v)continue;
      // What every material shares keeps its place. The others get one by name, so that a map seldom moves.
      if(u.unit===undefined){
        let n=ways.indexOf(v);
        if(n<0){n=names.get(u.id)??-1;if(n<0||p.used.has(n)){n=ways.length+names.size%(32-ways.length);while(p.used.has(n))n=n<31?n+1:ways.length;if(!names.has(u.id))names.set(u.id,n);}}
        p.used.add(n);u.unit=n;
      }
      textures.push({u,v,unit:u.unit,kind:gl[KIND[u.type]],texture:null,version:-1,id:null});
    }
    return material.rr={p,version:material.version,values,textures,id:material.id};
  }
  // Three.js has just drawn this mesh: note where it keeps the data, for others that share it.
  function meshBook(o,vao) {
    const at=props.get(o.material).currentProgram.getAttributes(),g=o.geometry;
    for(const k in g.attributes)if(at[k]?.location>=0)dataOf(g.attributes[k]).rr=gl.getVertexAttrib(at[k].location,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
    if(g.index)g.index.rr=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
    write(o,vao,false);
  }
  function write(o,vao,own) {
    const g=o.geometry,m=o.material,prog=props.get(m).currentProgram,at=prog.getAttributes(),ix=g.index,live=[],book=m.rr?.version===m.version&&m.rr.p.gl===prog.program?m.rr:materialBook(m);
    for(const k in g.attributes){
      const data=dataOf(g.attributes[k]);
      if(data.usage===T.DynamicDrawUsage&&at[k]?.location>=0&&!live.some(l=>l.data===data))live.push({data,name:k,buffer:data.rr,version:data.version});
    }
    const bytes=ix?ix.array.BYTES_PER_ELEMENT:0;
    o.rr={g,m,book,vao,own,type:bytes===4?gl.UNSIGNED_INT:bytes?gl.UNSIGNED_SHORT:0,bytes,live:live.length?live:null,many:!!g.isInstancedBufferGeometry};
  }
  // A mesh whose data is on the card already needs no more than a vertex array of its own. Only what changes gets a new buffer.
  function twin(o) {
    const g=o.geometry,m=o.material,prog=props.get(m).currentProgram;
    if(o.isInstancedMesh||!prog||props.get(m).__version!==m.version||g.index&&!g.index.rr)return false;
    const at=prog.getAttributes();
    for(const k in at){const a=g.attributes[k];if(at[k].location>=0&&(!a||a.isInstancedBufferAttribute||!(dataOf(a).rr||a.isInterleavedBufferAttribute)))return false;}
    const was=o.rr,vao=gl.createVertexArray();
    if(was){if(was.own)gl.deleteVertexArray(was.vao);if(was.live&&was.g===g)for(const l of was.live)if(l.data!==dataOf(g.attributes[l.name]))gl.deleteBuffer(l.buffer);}
    state.vao(vao);
    for(const k in at){
      const n=at[k].location,a=g.attributes[k];if(n<0)continue;
      const data=dataOf(a),size=data.array.BYTES_PER_ELEMENT;
      if(data.rr)gl.bindBuffer(gl.ARRAY_BUFFER,data.rr);
      else{gl.bindBuffer(gl.ARRAY_BUFFER,data.rr=gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data.array,gl.DYNAMIC_DRAW);data.clearUpdateRanges();}
      gl.enableVertexAttribArray(n);gl.vertexAttribPointer(n,a.itemSize,gl[TYPE[data.array.constructor.name]],a.normalized,a.data?data.stride*size:0,a.data?a.offset*size:0);
      if(data.meshPerAttribute)gl.vertexAttribDivisor(n,data.meshPerAttribute);
    }
    if(g.index)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.index.rr);
    write(o,vao,true);if(o.home)o.home.fresh=true;return true;
  }
  const known=o=>{
    const r=o.rr;if(!r||o.isInstancedMesh||r.g!==o.geometry||r.m!==o.material||r.book!==r.m.rr||r.book.version!==r.m.version)return false;
    if(r.live)for(const l of r.live)if(dataOf(r.g.attributes[l.name])!==l.data)return false;
    return true;
  };

  // ---- lists
  // Meshes in drawing order. Whatever has not been prepared yet comes last.
  const rank=(a,b)=>a.renderOrder-b.renderOrder||(a.rr?a.rr.book.p.id:1e9)-(b.rr?b.rr.book.p.id:1e9)||a.material.id-b.material.id||a.geometry.id-b.geometry.id||a.id-b.id;
  function list() {
    const items=[],l={items,fresh:false,add(o){items.push(o);l.fresh=true;},remove(o){const i=items.indexOf(o);if(i>=0)items.splice(i,1);o.home=null;},
      sort(){if(l.fresh){items.sort(rank);l.fresh=false;}return items;}};
    return l;
  }
  // Gives everything that is switched on this view's number, and learns about new meshes.
  function walk(o,camera,into) {
    o.seen=stamp;
    if(o.isMesh){if(o.home!==into){o.home=into;into.add(o);}}else if(o.isLOD&&o.autoUpdate)o.update(camera);
    const c=o.children;for(let i=0,n=c.length;i<n;i++)if(c[i].visible)walk(c[i],camera,into);
  }

  // ---- drawing
  function planes(camera) {
    const e=PV.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;
    for(let i=0;i<6;i++){
      const k=i>>1,s=i&1?1:-1,a=e[3]+s*e[k],b=e[7]+s*e[4+k],c=e[11]+s*e[8+k],n=1/Math.sqrt(a*a+b*b+c*c),o=i*4;
      F[o]=a*n;F[o+1]=b*n;F[o+2]=c*n;F[o+3]=(e[15]+s*e[12+k])*n;
    }
  }
  function outside(o) {
    const g=o.geometry;if(g.boundingSphere===null)g.computeBoundingSphere();
    const s=g.boundingSphere,c=s.center,e=o.matrixWorld.elements,a=c.x,b=c.y,d=c.z,x=e[0]*a+e[4]*b+e[8]*d+e[12],y=e[1]*a+e[5]*b+e[9]*d+e[13],z=e[2]*a+e[6]*b+e[10]*d+e[14];
    const r=-s.radius*Math.sqrt(Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]));
    for(let i=0;i<24;i+=4)if(F[i]*x+F[i+1]*y+F[i+2]*z+F[i+3]<r)return true;
    return false;
  }
  // Lists of numbers, vectors or matrices, side by side in the uniform's own array. True when anything differs from what was sent.
  function numbers(a,v) {let d=false;for(let i=0;i<a.length;i++){const x=Math.fround(v[i]);if(a[i]!==x){a[i]=x;d=true;}}return d;}
  function fours(a,v) {
    let d=false;for(let i=0,j=0;i<a.length;i+=4,j++){const q=v[j],x=Math.fround(q.x),y=Math.fround(q.y),z=Math.fround(q.z),w=Math.fround(q.w);if(a[i]!==x||a[i+1]!==y||a[i+2]!==z||a[i+3]!==w){a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=w;d=true;}}
    return d;
  }
  function threes(a,v) {let d=false;for(let i=0,j=0;i<a.length;i+=3,j++){const q=v[j],x=Math.fround(q.x),y=Math.fround(q.y),z=Math.fround(q.z);if(a[i]!==x||a[i+1]!==y||a[i+2]!==z){a[i]=x;a[i+1]=y;a[i+2]=z;d=true;}}return d;}
  function sixteens(a,v) {let d=false;for(let i=0,j=0;i<a.length;i+=16,j++){const m=v[j].elements;for(let k=0;k<16;k++){const x=Math.fround(m[k]);if(a[i+k]!==x){a[i+k]=x;d=true;}}}return d;}
  function flatten(e) {
    const u=e.u,a=u.flat,v=e.v.value,w=e.width;
    let d=typeof v[0]==='number'?numbers(a,v):w===4?fours(a,v):w===16?sixteens(a,v):w===3&&!v[0].isColor?threes(a,v):numbers(a,v.flatMap(q=>q.toArray()));
    if(!d&&u.epoch===epoch)return;
    u.epoch=epoch;if(w===16)gl.uniformMatrix4fv(u.addr,false,a);else gl[e.send](u.addr,a);
  }
  // The texture as WebGL knows it. Three.js sends it up first when its picture is new.
  function idOf(t) {
    const x=t.v.value;if(!x)return t.kind===gl.TEXTURE_2D?blank.id:null;
    const raw=x.userData.raw;if(raw)return raw.id;
    if(x!==t.texture||x.version!==t.version){
      const p=props.get(x);
      if(x.version>0&&p.__version!==x.version){renderer.resetState();renderer.initTexture(x);state.lost();enter();}
      t.texture=x;t.version=x.version;t.id=p.__webglTexture;
    }
    return t.id;
  }
  function adopt(m) {
    current=m;const p=m.p;
    // All of them first: to send one up empties the books and leaves other textures bound, also on units that were done before.
    for(const t of m.textures)t.now=idOf(t);
    for(const t of m.textures){
      state.texture(t.unit,t.kind,t.now);
      if(t.u.cache[0]!==t.unit){t.u.cache[0]=t.unit;state.use(p.gl);gl.uniform1i(t.u.addr,t.unit);}
    }
    state.use(p.gl);
    if(p.m===m&&p.frame===frame&&p.epoch===epoch)return;
    p.m=m;p.frame=frame;p.epoch=epoch;
    for(const e of m.values)if(e.width)flatten(e);else e.u.setValue(gl,e.v.value);
  }
  let offA=0,offB=0,blend=null;
  function look(o) {
    const m=o.material,e=o.matrixWorld.elements;
    const flip=e[0]*(e[5]*e[10]-e[6]*e[9])-e[4]*(e[1]*e[10]-e[2]*e[9])+e[8]*(e[1]*e[6]-e[2]*e[5])<0;
    state.cap('CULL_FACE',m.side!==T.DoubleSide);state.front((m.side===T.BackSide)!==flip);
    state.cap('DEPTH_TEST',m.depthTest);state.depthMask(m.depthTest&&m.depthWrite);
    state.cap('POLYGON_OFFSET_FILL',m.polygonOffset);
    if(m.polygonOffset&&(offA!==m.polygonOffsetFactor||offB!==m.polygonOffsetUnits))gl.polygonOffset(offA=m.polygonOffsetFactor,offB=m.polygonOffsetUnits);
    state.cap('BLEND',m.transparent);
    if(m.transparent&&blend!==m){blend=m;gl.blendEquation(gl.FUNC_ADD);gl.blendFuncSeparate(gl[BLEND[m.blendSrc]],gl[BLEND[m.blendDst]],gl[BLEND[m.blendSrcAlpha]],gl[BLEND[m.blendDstAlpha]]);}
  }
  function upload(l) {
    const d=l.data;l.version=d.version;gl.bindBuffer(gl.ARRAY_BUFFER,l.buffer);
    if(!d.updateRanges.length)gl.bufferSubData(gl.ARRAY_BUFFER,0,d.array);
    else for(const r of d.updateRanges)gl.bufferSubData(gl.ARRAY_BUFFER,r.start*4,d.array,r.start,r.count);
    d.clearUpdateRanges();
  }
  let tile=null;
  // Where the next lists go: a target from gl.mjs that has a `mesh` side for three.js, and a tile [x, y, w, h] of it.
  function enter() {
    state.frame(target.rr.id);gl.viewport(tile[0],tile[1],tile[2],tile[3]);gl.depthFunc(gl.LEQUAL);offA=offB=0;blend=null;current=null;gl.polygonOffset(0,0);
  }
  const api={list,walk,
    /** While the game loads: prepare whatever comes by, also what lies outside or has nothing to show yet. */
    eager:false,
    /** Number of this frame. */
    get beat(){return frame;},
    /** Called once per frame: uniforms may have changed. */
    frame(){frame++;},
    /** A new view: returns its number, which walk() leaves on everything that is switched on. */
    next(){return ++stamp;},get stamp(){return stamp;},
    into(t,mesh,box){target=mesh;mesh.rr=t;tile=box;enter();},
    leave(){target=null;},
    /** Sends changed instances to the card. Do this before into(): in the middle of a pass it would make the card put down and pick up the whole picture. */
    send(items) {
      for(let i=0;i<items.length;i++){
        const o=items[i];if(!o.visible||o.geometry.instanceCount===0||!known(o)&&!twin(o))continue;
        const r=o.rr;if(r.live)for(const l of r.live)if(l.version!==l.data.version)upload(l);
      }
    },
    /** Draws what carries this view's number, or everything that is visible. */
    run(items,camera,scene,all=false) {
      let calls=0,tris=0,late=null;planes(camera);
      for(let i=0,n=items.length;i<n;i++){
        const o=items[i];
        if(all?!o.visible:o.seen!==stamp||!(o.layers.mask&1))continue;
        if(o.frustumCulled&&!api.eager&&outside(o))continue;
        const g=o.geometry;if(o.onBeforeRender!==quiet)o.onBeforeRender(renderer,scene,camera,g,o.material,null);
        const range=g.drawRange,start=range.start,count=Math.min(start+range.count,g.index?g.index.count:g.attributes.position.count)-start,copies=g.isInstancedBufferGeometry?g.instanceCount:1;
        if(count<=0||!copies){if(api.eager&&!known(o)&&!twin(o))(late||(late=[])).push(o);continue;}
        if(!known(o)&&!twin(o)){(late||(late=[])).push(o);continue;}
        const r=o.rr,m=r.book;
        if(r.live)for(const l of r.live)if(l.version!==l.data.version)upload(l);
        if(current!==m)adopt(m);
        const p=m.p;
        if(p.model)p.model.setValue(gl,o.matrixWorld);
        if(p.then)p.then.setValue(gl,o.userData.was||o.matrixWorld); // last frame's place, see surface.mjs
        look(o);state.vao(r.vao);
        if(r.type){if(r.many)gl.drawElementsInstanced(gl.TRIANGLES,count,r.type,start*r.bytes,copies);else gl.drawElements(gl.TRIANGLES,count,r.type,start*r.bytes);}
        else if(r.many)gl.drawArraysInstanced(gl.TRIANGLES,start,count,copies);else gl.drawArrays(gl.TRIANGLES,start,count);
        calls++;tris+=count*copies;
        if(api.trace)api.trace(o,scene);
      }
      info.calls+=calls;info.triangles+=tris/3;
      if(late)prepare(late,camera);
      return calls;
    }};
  // Three.js draws these, and we look at how it did it.
  function prepare(late,camera) {
    renderer.resetState();
    const [x,y,w,h]=tile;target.viewport.set(x,y,w,h);target.scissor.set(x,y,w,h);renderer.setRenderTarget(target);
    renderer.state.buffers.color.setMask(true);renderer.state.buffers.depth.setMask(true);
    for(const o of late){
      const cull=o.frustumCulled,mask=o.layers.mask,kids=o.children,hook=o.onBeforeRender,g=o.geometry,range=g.drawRange;o.frustumCulled=false;o.children=[];o.layers.enableAll();mini.children[0]=o;
      o.onBeforeRender=quiet;if(range.count<=0)g.drawRange={start:0,count:3};
      gl.bindVertexArray(null);renderer.render(mini,camera);
      o.frustumCulled=cull;o.layers.mask=mask;o.children=kids;o.onBeforeRender=hook;g.drawRange=range;
      const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING);
      if(vao){meshBook(o,vao);if(o.home)o.home.fresh=true;}
      renderer.resetState();renderer.setRenderTarget(target);
    }
    mini.children.length=0;state.lost();epoch++;enter();
  }
  return api;
}
const BLEND={[T.ZeroFactor]:'ZERO',[T.OneFactor]:'ONE',[T.SrcAlphaFactor]:'SRC_ALPHA',[T.OneMinusSrcAlphaFactor]:'ONE_MINUS_SRC_ALPHA',[T.DstAlphaFactor]:'DST_ALPHA',[T.OneMinusDstAlphaFactor]:'ONE_MINUS_DST_ALPHA',
  [T.SrcColorFactor]:'SRC_COLOR',[T.OneMinusSrcColorFactor]:'ONE_MINUS_SRC_COLOR',[T.DstColorFactor]:'DST_COLOR',[T.OneMinusDstColorFactor]:'ONE_MINUS_DST_COLOR'};
