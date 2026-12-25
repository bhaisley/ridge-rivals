// Thin WebGL2 layer for render targets and full-screen passes. Three.js draws
// the meshes; everything after that runs here, where the exact texture formats
// are under our control and a pass costs a few microseconds of CPU.
import * as T from 'three';

export function createGL(renderer) {
  const gl=renderer.getContext();
  const floats=!!gl.getExtension('EXT_color_buffer_float'),halves=!!gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const parallel=gl.getExtension('KHR_parallel_shader_compile'),sharp=gl.getExtension('EXT_texture_filter_anisotropic');
  const F={
    rgba16f:[gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT],r11f:[gl.R11F_G11F_B10F,gl.RGB,gl.UNSIGNED_INT_10F_11F_11F_REV],
    rgb10a2:[gl.RGB10_A2,gl.RGBA,gl.UNSIGNED_INT_2_10_10_10_REV],rgba8:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE],
    srgb8:[gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE],rg8:[gl.RG8,gl.RG,gl.UNSIGNED_BYTE],r8:[gl.R8,gl.RED,gl.UNSIGNED_BYTE],rg16f:[gl.RG16F,gl.RG,gl.HALF_FLOAT],
    r16f:[gl.R16F,gl.RED,gl.HALF_FLOAT],r32f:[gl.R32F,gl.RED,gl.FLOAT],rgba32f:[gl.RGBA32F,gl.RGBA,gl.FLOAT],
    rgba32ui:[gl.RGBA32UI,gl.RGBA_INTEGER,gl.UNSIGNED_INT],
    depth16:[gl.DEPTH_COMPONENT16,gl.DEPTH_COMPONENT,gl.UNSIGNED_SHORT],depth24:[gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT],
    depth32f:[gl.DEPTH_COMPONENT32F,gl.DEPTH_COMPONENT,gl.FLOAT]
  };
  const textures=new Set(),targets=new Set(),programs=new Set(),old=[],empty=gl.createVertexArray();
  // What the context is set to, so that passes and meshes never set the same thing twice. Three.js keeps
  // books of its own: lost() closes ours whenever it, or anybody else, may have touched the context.
  const bound=new Array(32).fill(undefined),caps={};let unit=-1,program,vao,frameId,depthMask,front;
  const state={
    use(p){if(program!==p){program=p;gl.useProgram(p);}},
    vao(v){if(vao!==v){vao=v;gl.bindVertexArray(v);}},
    frame(id){if(frameId!==id){frameId=id;gl.bindFramebuffer(gl.FRAMEBUFFER,id);}},
    texture(n,kind,id){if(bound[n]!==id){if(unit!==n){unit=n;gl.activeTexture(gl.TEXTURE0+n);}bound[n]=id;gl.bindTexture(kind,id);}},
    cap(name,on){if(caps[name]!==on){caps[name]=on;if(on)gl.enable(gl[name]);else gl.disable(gl[name]);}},
    depthMask(on){if(depthMask!==on){depthMask=on;gl.depthMask(on);}},
    front(cw){if(front!==cw){front=cw;gl.frontFace(cw?gl.CW:gl.CCW);}},
    lost(){bound.fill(undefined);unit=-1;program=vao=frameId=depthMask=front=undefined;for(const k in caps)caps[k]=undefined;}
  };
  // Phones without full float targets fall back to plain half float.
  if(!floats)for(const k of ['r11f','rg16f','r16f','r32f','rgba32f'])F[k]=halves?F.rgba16f:F.rgba8;

  function texture({w,h,layers=0,format='rgba8',linear=true,repeat=false,mips=1,cube=false,compare=false,data=null,aniso=0}) {
    const f=F[format]||[format],kind=cube?gl.TEXTURE_CUBE_MAP:layers?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D,id=gl.createTexture();
    unit=0;bound[0]=null;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(kind,id);
    if(mips===true)mips=Math.floor(Math.log2(Math.max(w,h)))+1;
    if(layers)gl.texStorage3D(kind,mips,f[0],w,h,layers);else gl.texStorage2D(kind,mips,f[0],w,h);
    if(data){
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
      gl.texSubImage2D(kind,0,0,0,w,h,f[1],f[2],data);if(mips>1)gl.generateMipmap(kind);
    }
    const mode=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;
    gl.texParameteri(kind,gl.TEXTURE_WRAP_S,mode);gl.texParameteri(kind,gl.TEXTURE_WRAP_T,mode);
    gl.texParameteri(kind,gl.TEXTURE_MAG_FILTER,linear?gl.LINEAR:gl.NEAREST);
    gl.texParameteri(kind,gl.TEXTURE_MIN_FILTER,mips>1?(linear?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST_MIPMAP_NEAREST):linear?gl.LINEAR:gl.NEAREST);
    if(compare){gl.texParameteri(kind,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(kind,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);}
    if(aniso>1&&sharp)gl.texParameterf(kind,sharp.TEXTURE_MAX_ANISOTROPY_EXT,aniso);
    gl.bindTexture(kind,null);
    const t={id,kind,w,h,layers,mips,format,dispose(){gl.deleteTexture(id);textures.delete(t);}};
    textures.add(t);return t;
  }
  const proved=new Set();
  // colors: textures or [texture, mip, face]. depth: a depth texture.
  function target(colors,depth=null) {
    const id=gl.createFramebuffer();frameId=undefined;gl.bindFramebuffer(gl.FRAMEBUFFER,id);
    const list=(Array.isArray(colors)&&!(colors[0]?.id&&typeof colors[1]==='number')?colors:[colors]).map(c=>Array.isArray(c)?c:[c,0]);
    list.forEach(([t,mip=0,face=0],i)=>t.layers?gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,t.id,mip,face):gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,t.kind===gl.TEXTURE_CUBE_MAP?gl.TEXTURE_CUBE_MAP_POSITIVE_X+face:t.kind,t.id,mip));
    if(depth)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth.id,0);
    gl.drawBuffers(list.map((_,i)=>gl.COLOR_ATTACHMENT0+i));
    // The answer hangs on the formats alone, and asking makes the page wait until the graphics card has caught up: once per kind is enough.
    const kind=list.map(c=>c[0].format+(c[0].layers?'[]':'')).join()+'|'+(depth?.format||''),status=proved.has(kind)?gl.FRAMEBUFFER_COMPLETE:gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(status!==gl.FRAMEBUFFER_COMPLETE&&!gl.isContextLost())throw new Error('Render target incomplete: 0x'+status.toString(16)+' '+list.map(c=>c[0].format));
    proved.add(kind);
    const [first,mip=0]=list[0],r={id,w:Math.max(1,first.w>>mip),h:Math.max(1,first.h>>mip),color:list.map(c=>c[0]),depth,
      dispose(){gl.deleteFramebuffer(id);targets.delete(r);}};
    targets.add(r);return r;
  }
  const canvas={id:null,get w(){return gl.drawingBufferWidth;},get h(){return gl.drawingBufferHeight;}};

  const vertex=`#version 300 es
  precision highp float;out vec2 vUv;
  void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,1.,1.);}`;
  function shader(type,source) {const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);return s;}
  function pass(name,fragment,{defines={},vertexShader=vertex}={}) {
    const head='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp samplerCube;precision highp sampler2DShadow;precision highp sampler2DArray;\n'+
      Object.entries(defines).map(([k,v])=>'#define '+k+' '+v+'\n').join('');
    const program=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,vertexShader),fs=shader(gl.FRAGMENT_SHADER,head+fragment);
    gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    let slots=null;
    function link() {
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)&&!gl.isContextLost()){
        const log=gl.getShaderInfoLog(fs)||gl.getShaderInfoLog(vs)||gl.getProgramInfoLog(program)||'';
        const line=+(/0:(\d+)/.exec(log)||[])[1]||0,text=(head+fragment).split('\n');
        throw new Error('Pass '+name+': '+log.slice(0,600)+'\n'+text.slice(Math.max(0,line-4),line+3).map((t,i)=>(Math.max(0,line-4)+i+1)+' '+t).join('\n'));
      }
      gl.deleteShader(vs);gl.deleteShader(fs);slots={};
      const n=gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);
      for(let i=0;i<n;i++){
        const u=gl.getActiveUniform(program,i),at=gl.getUniformLocation(program,u.name);
        if(at)slots[u.name.replace('[0]','')]={at,type:u.type,size:u.size};
      }
    }
    const p={name,program,get ready(){return !parallel||gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR);},
      /** Asks for the names of its uniforms now rather than at the first draw, which would wait for the driver. */
      prime(){if(!slots)link();},
      dispose(){old.push(program);programs.delete(p);},
      // Draws one triangle over the target, or over box [x, y, w, h].
      run(to,uniforms={},box=null) {
        if(!slots)link();
        state.frame(to.id);state.vao(empty);
        if(box)gl.viewport(box[0],box[1],box[2],box[3]);else gl.viewport(0,0,to.w,to.h);
        state.use(program);let n=0;
        for(const key in slots){
          const s=slots[key],v=uniforms[key];
          if(v===undefined)throw new Error('Pass '+name+' needs '+key);
          switch(s.type){
            case gl.SAMPLER_2D:case gl.SAMPLER_CUBE:case gl.SAMPLER_2D_SHADOW:case gl.SAMPLER_2D_ARRAY:
              state.texture(n,v.kind||gl.TEXTURE_2D,v.id||v);if(s.unit!==n)gl.uniform1i(s.at,s.unit=n);n++;break;
            case gl.FLOAT:if(s.size>1)gl.uniform1fv(s.at,v);else gl.uniform1f(s.at,v);break;
            case gl.INT:case gl.BOOL:gl.uniform1i(s.at,v);break;
            case gl.FLOAT_VEC2:gl.uniform2fv(s.at,v);break;
            case gl.FLOAT_VEC3:gl.uniform3fv(s.at,v);break;
            case gl.FLOAT_VEC4:gl.uniform4fv(s.at,v);break;
            case gl.FLOAT_MAT4:gl.uniformMatrix4fv(s.at,false,v.elements||v);break;
            default:throw new Error('Pass '+name+': unsupported uniform '+key);
          }
        }
        gl.drawArrays(gl.TRIANGLES,0,3);
      }};
    programs.add(p);return p;
  }
  // Put the context in a known state for passes, and hand it back to Three.js after.
  function begin() {state.lost();gl.disable(gl.STENCIL_TEST);gl.colorMask(true,true,true,true);flat();}
  // The same, when nobody but passes and draw.mjs has touched the context since begin().
  function flat() {
    state.vao(empty);state.cap('DEPTH_TEST',false);state.cap('BLEND',false);state.cap('CULL_FACE',false);state.cap('SCISSOR_TEST',false);
    state.cap('POLYGON_OFFSET_FILL',false);state.depthMask(false);
  }
  function end() {renderer.resetState();state.lost();}
  // Lets Three.js materials sample a texture made here.
  function wrap(t) {
    const w=t.kind===gl.TEXTURE_CUBE_MAP?new T.CubeTexture():t.layers?new T.DataArrayTexture():new T.Texture();
    renderer.properties.get(w).__webglTexture=t.id;w.userData.raw=t;return w;
  }
  function rewrap(w,t) {renderer.properties.get(w).__webglTexture=t.id;w.userData.raw=t;return w;}
  // Lets Three.js draw meshes into a target made here.
  function meshTarget(t,count=t.color.length) {
    const r=new T.WebGLRenderTarget(t.w,t.h,{count,depthBuffer:false,generateMipmaps:false});
    renderer.setRenderTargetFramebuffer(r,t.id);r.viewport.set(0,0,t.w,t.h);r.scissor.set(0,0,t.w,t.h);return r;
  }
  return {gl,floats,state,texture,target,canvas,pass,begin,flat,end,wrap,rewrap,meshTarget,
    raw(t){return {id:renderer.properties.get(t).__webglTexture,kind:t.isCubeTexture?gl.TEXTURE_CUBE_MAP:t.isDataArrayTexture?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D};},
    // Programs that were needed once. Deleting one while the browser still compiles others in the background upsets it.
    tidy(){for(const p of old)gl.deleteProgram(p);old.length=0;},
    dispose(){for(const set of [programs,targets,textures])for(const x of [...set])x.dispose();this.tidy();gl.deleteVertexArray(empty);}};
}

// Everything the shaders share about the current view sits in one uniform
// buffer at binding 0, which is where every program looks by default. It is
// written once per view instead of once per material.
const FIELDS=[['mat4','uVP'],['mat4','uVPc'],['mat4','uVPp'],['mat4','uIVP'],['mat4','uViewM'],
  ['vec4','uEye'],['vec4','uEyeP'],['vec4','uSun'],['vec4','uSunC'],['vec4','uSH',9],['mat4','uCas',4],['vec4','uCasP',4],
  ['vec4','uHaze'],['vec4','uMist'],['vec4','uMistC'],['vec4','uBank'],['vec4','uAir'],['vec4','uWindV'],['vec4','uPush',2],['vec4','uGroundMap'],
  ['vec4','uPort'],['vec4','uJit'],['vec4','uMisc',5]];
export const BLOCK='layout(std140) uniform RR{'+FIELDS.map(([t,n,c])=>'highp '+t+' '+n+(c?'['+c+']':'')+';').join('')+'};\n';
export function createFrame(gl) {
  const at={};let size=0;
  for(const [type,name,count=1] of FIELDS){at[name]=size;size+=(type==='mat4'?16:4)*count;}
  const data=new Float32Array(size),buffers=[];let turn=0;
  const f={data,at,
    set(name,values,index=0,stride=4){data.set(values.elements||values,at[name]+index*stride);},
    put(name,x,y,z,w,index=0){const o=at[name]+index*4;data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=w;},
    get(name,index=0){return data.subarray(at[name]+index*4,at[name]+index*4+16);},
    // A fresh buffer from a ring, so the GPU never waits for one still in use.
    upload(){
      turn=(turn+1)%48;
      if(!buffers[turn]){buffers[turn]=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,buffers[turn]);gl.bufferData(gl.UNIFORM_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);}
      gl.bindBufferBase(gl.UNIFORM_BUFFER,0,buffers[turn]);gl.bufferSubData(gl.UNIFORM_BUFFER,0,data);
    },
    dispose(){buffers.forEach(b=>gl.deleteBuffer(b));buffers.length=0;}};
  return f;
}
