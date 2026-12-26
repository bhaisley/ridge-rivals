// Loads meshes (.rrm, see work/aaa/tools/rrpack.py), textures and data files,
// each once, with a running total for the progress display.
import * as T from 'three';
import {createSqueeze} from './squeeze.mjs';
import {createLine,createWatch} from './line.mjs';

// Undo the byte planes and delta coding, component by component.
function words(b,o,n,c,signed) {
  const out=signed?new Int16Array(n*c):new Uint16Array(n*c);
  for(let k=0;k<c;k++,o+=2*n)for(let i=0,v=0,p=k;i<n;i++,p+=c){v=(v+(b[o+i]|b[o+n+i]<<8))&65535;out[p]=v;}
  return out;
}
function bytes(b,o,n,c) {
  const out=new Uint8Array(n*c);
  for(let k=0;k<c;k++,o+=n)for(let i=0,v=0,p=k;i<n;i++,p+=c){v=(v+b[o+i])&255;out[p]=v;}
  return out;
}
export function decode(buffer) {
  const b=new Uint8Array(buffer),size=new DataView(buffer).getUint32(4,true);
  if(b[0]!==82||b[1]!==82||b[2]!==77)throw new Error('Not a mesh pack');
  const head=JSON.parse(new TextDecoder().decode(b.subarray(8,8+size))),base=8+size,meshes={};
  for(const [name,e] of Object.entries(head.meshes)) {
    const g=new T.BufferGeometry(),n=e.n;
    for(const [key,a] of Object.entries(e.attributes)) {
      const o=base+a.o;
      if(a.k==='u16'){
        const w=words(b,o,n,a.c),f=new Float32Array(n*a.c);
        for(let i=0,k=0;i<n;i++)for(let j=0;j<a.c;j++,k++)f[k]=w[k]*a.s[j]+a.b[j];
        g.setAttribute(key,new T.BufferAttribute(f,a.c));
      }else if(a.k==='u8')g.setAttribute(key,new T.BufferAttribute(bytes(b,o,n,a.c),a.c,true));
      else{
        const w=words(b,o,n,2,true),f=new Int16Array(n*4),sign=a.k==='octs'?bytes(b,o+4*n,n,1):null;
        for(let i=0;i<n;i++){
          let x=w[2*i]/32767,y=w[2*i+1]/32767;const z=1-Math.abs(x)-Math.abs(y),t=Math.max(-z,0);
          x+=x>=0?-t:t;y+=y>=0?-t:t;const k=32767/Math.hypot(x,y,z);
          f[4*i]=x*k;f[4*i+1]=y*k;f[4*i+2]=z*k;f[4*i+3]=sign?(sign[i]?32767:-32767):0;
        }
        g.setAttribute(key,new T.BufferAttribute(f,4,true));
      }
    }
    const m=e.t*3,o=base+e.index,index=n>65535?new Uint32Array(m):new Uint16Array(m);
    for(let i=0,v=0;i<m;i++){const z=(b[o+i]|b[o+m+i]<<8|b[o+2*m+i]<<16|b[o+3*m+i]<<24)>>>0;v+=(z>>>1)^-(z&1);index[i]=v;}
    g.setIndex(new T.BufferAttribute(index,1));
    g.boundingBox=new T.Box3(new T.Vector3(...e.min),new T.Vector3(...e.max));
    g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
    g.name=name;g.userData=e.meta||{};meshes[name]=g;
  }
  return {meshes,meta:head.meta||{}};
}
async function inflate(response) {
  const data=await response.arrayBuffer(),b=new Uint8Array(data);
  if(b[0]!==0x1f||b[1]!==0x8b)return data; // the server already unpacked it
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

export function createAssets(base,{anisotropy=8,scale=1,limit=scale,renderer,glx,lanes=8,line=createLine(),watch=createWatch()}={}) {
  const cache=new Map(),state={done:0,total:0,failed:[]},squeeze=glx&&createSqueeze(glx),here=new Map(),queue=[],stop=new AbortController();let listener=null,free=lanes;
  // Without block compression every texture takes four times the memory.
  if(!squeeze?.usable)scale=Math.min(scale,limit);
  // A bitmap as a glx texture with all its mips, ready to pack or to join.
  function raw(bitmap,format,set={}) {
    const {gl}=glx,image=bitmap instanceof HTMLImageElement,t=glx.texture({w:bitmap.width,h:bitmap.height,format,repeat:true,mips:true,...set});
    renderer.resetState();gl.bindTexture(gl.TEXTURE_2D,t.id);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,image);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);bitmap.close?.();return t;
  }
  const url=path=>/^(https?:|data:|\/|blob:)/.test(path)?path:base+path;
  // Balanced shows half the detail, so it fetches half-size copies (work/aaa/tools/half.mjs makes them).
  const lean=scale<1,half=path=>path.replace(/^textures\//,'textures/half/');
  // How far it is, for the bar: every file counts as much as has arrived of it, and everything made of files counts once it is ready.
  function tell(){let n=state.done;for(const f of here.values())n+=f.done?1:Math.min(1,f.got/f.size);listener?.(n/(here.size+state.total));}
  function once(key,load) {
    if(cache.has(key))return cache.get(key);
    state.total++;
    const job=load().catch(e=>{state.failed.push(key);throw new Error('Could not load '+key+': '+(e?.message||e));}).finally(()=>{state.done++;tell();});
    cache.set(key,job);job.catch(()=>{});return job;
  }
  // Eight files at a time, and one more for every file that is here within two seconds. A hundred at once leave the last ones
  // without a byte for minutes on a slow line, and the server hangs up on them. On High, what every graphics level needs (every)
  // goes first: should a slow line change the level on the way, hardly anything has come for nothing.
  async function get(path,every=false) {
    const f=line.file(url(path),every);here.set(path,f);f.tell=tell;
    await new Promise(go=>{queue.push({go,every});queueMicrotask(next);});
    try{return await line.bring(f,stop.signal);}finally{free+=performance.now()-f.asked<2000?2:1;next();}
  }
  function next(){for(;free>0&&queue.length;free--)queue.splice(lean?0:Math.max(0,queue.findIndex(q=>q.every)),1)[0].go();}
  // Files with alpha go up as images. Safari multiplies the colour of a bitmap by its alpha,
  // which wipes what lies under clear texels: leaf edges, and the light inside thin clouds.
  async function clear(path,blob,{srgb,repeat,a,kind}) {
    const img=new Image(),link=URL.createObjectURL(blob);img.src=link;await img.decode();
    const src=raw(img,srgb?'srgb8':'rgba8',{repeat,aniso:a});URL.revokeObjectURL(link);
    const fits=kind!=='plain'&&src.w>512&&!(src.w&3||src.h&3)&&squeeze?.usable,t=glx.wrap(fits?squeeze.pack(src,kind,{repeat,aniso:a}):src);
    if(fits)src.dispose();t.name=path;return t;
  }
  return {state,set onprogress(f){listener=f;},
    // Given up while it was being unpacked: then nothing is built from it any more, for that takes long.
    pack:path=>once(path,async()=>{const data=await inflate(await get(path,true));if(stop.signal.aborted)throw stop.signal.reason;return decode(data);}),
    json:path=>once(path,async()=>(await get(path,true)).json()),
    /** options: srgb (colour maps), repeat (tiling), anisotropy, mips, full (never halve on Balanced),
        kind: 'normal' packs x and y alone, 'plain' never packs (three unrelated channels) */
    texture:(path,{srgb=false,repeat=false,anisotropy:a=anisotropy,mips=true,full=false,kind=srgb?'srgb':'data'}={})=>once(path+(srgb?'|s':'')+(repeat?'|r':''),async()=>{
      const blob=await (await get(lean&&!full?half(path):path,full)).blob();
      if(glx&&mips&&/\.webp$/.test(path))return clear(path,blob,{srgb,repeat,a,kind});
      const options={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'};
      const bitmap=await createImageBitmap(blob,options);
      if(kind!=='plain'&&mips&&bitmap.width>512&&!(bitmap.width&3||bitmap.height&3)&&squeeze?.usable){
        const src=raw(bitmap,srgb?'srgb8':'rgba8'),t=glx.wrap(squeeze.pack(src,kind,{repeat,aniso:a}));
        src.dispose();t.name=path;return t;
      }
      const t=new T.Texture(bitmap);t.flipY=false;t.premultiplyAlpha=false;
      t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping;
      t.anisotropy=a;t.generateMipmaps=mips;t.minFilter=mips?T.LinearMipmapLinearFilter:T.LinearFilter;t.magFilter=T.LinearFilter;
      t.name=path;t.needsUpdate=true;renderer?.initTexture(t);bitmap.close();return t;
    }),
    /** Ground layers as two texture arrays: colour + height, and normal xy + roughness + occlusion. */
    layers:(dir,names,size)=>once(dir+names.join(),async()=>{
      const {gl}=glx,mips=Math.log2(size)+1,options={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'};
      const packed=squeeze?.usable,set={w:size,h:size,layers:names.length,repeat:true,mips,aniso:anisotropy};
      const color=packed?squeeze.array({...set,kind:'srgb'}):glx.texture({...set,format:'srgb8'}),normal=glx.texture({...set,format:'rgba8'});
      const join=glx.pass('layer colour',`in vec2 vUv;out vec4 o;uniform sampler2D uA;uniform sampler2D uB;uniform float uLod;
        void main(){o=vec4(textureLod(uA,vUv,uLod).rgb,textureLod(uB,vUv,uLod).r);}`),
        knit=glx.pass('layer normal',`in vec2 vUv;out vec4 o;uniform sampler2D uA;uniform sampler2D uB;uniform float uLod;
        void main(){o=vec4(textureLod(uA,vUv,uLod).rgb,textureLod(uB,vUv,uLod).g);}`);
      await Promise.all(names.map(async(name,i)=>{
        const [c,n,h]=(await Promise.all(['c','n','h'].map(async k=>createImageBitmap(await (await get((lean&&size<=512?half(dir):dir)+name+'_'+k+'.avif')).blob(),options)))).map((b,k)=>raw(b,k?'rgba8':'srgb8'));
        const draw=(pass,to,a)=>{const t=glx.target([to]);glx.begin();pass.run(t,{uA:a,uB:h,uLod:Math.max(0,Math.log2(a.w/size))});glx.end();t.dispose();};
        if(packed){
          const flat=glx.texture({w:size,h:size,format:'srgb8',mips});draw(join,[flat,0],c);
          renderer.resetState();gl.bindTexture(gl.TEXTURE_2D,flat.id);gl.generateMipmap(gl.TEXTURE_2D);squeeze.pack(flat,'srgb',{into:color,layer:i});flat.dispose();
        }else draw(join,[color,0,i],c);
        draw(knit,[normal,0,i],n);for(const t of [c,n,h])t.dispose();
      }));
      for(const t of packed?[normal]:[color,normal]){gl.bindTexture(gl.TEXTURE_2D_ARRAY,t.id);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.bindTexture(gl.TEXTURE_2D_ARRAY,null);}
      join.dispose();knit.dispose();renderer.resetState();
      return {color:glx.wrap(color),normal:glx.wrap(normal)};
    }),
    // The usual trio: name_c, name_n, name_m. Missing options are skipped.
    // xy: the shader only reads x and y of the normal map, so the rest can go.
    async maps(stem,{cutout=false,normal=true,orm=true,repeat=false,xy=false}={}) {
      const [map,normalMap,o]=await Promise.all([this.texture(stem+(cutout?'_c.webp':'_c.avif'),{srgb:true,repeat}),
        normal?this.texture(stem+'_n.avif',{repeat,kind:xy?'normal':'plain'}):null,orm?this.texture(stem+'_m.avif',{repeat}):null]);
      return {map,...(normalMap&&{normalMap}),...(o&&{orm:o})};
    },
    // Call when everything has loaded. stop: nobody needs the rest any more, so it does not keep the line busy.
    settle(){squeeze?.free();line.free();},stop(){stop.abort();},packs:()=>!!squeeze?.usable,
    /** High, asked every half second while it loads: would the rest of it keep everybody waiting? Half-size files are the least there is. */
    slow(now=performance.now()){
      let every=0,own=0,stored=0;line.listen(now);
      for(const f of here.values()){
        if(f.every)every+=f.got;else own+=f.got;
        // What was in the browser's memory from an earlier visit says nothing about the line.
        if(f.done&&f.stored===undefined){const e=performance.getEntriesByName(f.url).at(-1);if(e)f.stored=e.transferSize<e.encodedBodySize;}
        if(f.stored)stored+=f.got;
      }
      return !lean&&watch(now,every,own,stored,globalThis.document?.hidden);
    }};
}
