// Packs textures into BC7 and BC5 on the graphics card while they load. They
// then take a quarter of the memory and much less bandwidth to sample. Every
// computer built since about 2010 can read these formats; phones without them
// keep plain textures (at half size, see the Balanced preset).
const READ=/* glsl */`
uniform sampler2D uSrc;uniform float uLod;
vec4 texel(int i){ivec2 m=textureSize(uSrc,int(uLod))-1;return texelFetch(uSrc,min(ivec2(gl_FragCoord.xy)*4+ivec2(i&3,i>>2),m),int(uLod));}
uvec4 w;int at;
void put(uint v,int n){int i=at>>5,s=at&31;w[i]|=v<<uint(s);if(s+n>32)w[i+1]|=v>>uint(32-s);at+=n;}
`;
// BC7, mode 6: one line through RGBA space per 4x4 block, 7 bits and a shared
// low bit per end, 16 steps along it.
const COLOUR=READ+/* glsl */`
out uvec4 o;uniform float uGamma;
const float STEP[16]=float[16](0.,4.,9.,13.,17.,21.,26.,30.,34.,38.,43.,47.,51.,55.,60.,64.);
vec3 encode(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));}
// Nearest end point the format can store, in 0-255.
vec4 snap(vec4 e){
  e=clamp(e,0.,1.)*255.;vec4 a=clamp(floor(e*.5+.5),0.,127.)*2.,b=clamp(floor((e-1.)*.5+.5),0.,127.)*2.+1.;
  vec4 da=a-e,db=b-e;return dot(da,da)<dot(db,db)?a:b;
}
void main(){
  vec4 t[16],mean=vec4(0.),lo=vec4(1.),hi=vec4(0.);
  for(int i=0;i<16;i++){vec4 c=texel(i);if(uGamma>.5)c.rgb=encode(c.rgb);t[i]=c;mean+=c;lo=min(lo,c);hi=max(hi,c);}
  mean/=16.;
  mat4 C=mat4(0.);for(int i=0;i<16;i++){vec4 d=t[i]-mean;C+=outerProduct(d,d);}
  // The direction the block varies in most, by power iteration.
  vec4 v=vec4(C[0][0],C[1][1],C[2][2],C[3][3]),axis=v.x>=max(v.y,max(v.z,v.w))?C[0]:v.y>=max(v.z,v.w)?C[1]:v.z>=v.w?C[2]:C[3];
  for(int i=0;i<4;i++){axis=C*axis;vec4 m=abs(axis);axis/=max(max(max(m.x,m.y),max(m.z,m.w)),1e-9);}
  axis=dot(axis,axis)>1e-9?normalize(axis):vec4(.5);
  float a=1e9,b=-1e9;for(int i=0;i<16;i++){float k=dot(t[i]-mean,axis);a=min(a,k);b=max(b,k);}
  vec4 e0=snap(mean+axis*a),e1=snap(mean+axis*b);int pick[16];
  for(int pass=0;pass<2;pass++){
    vec4 d=e1-e0;float len=max(dot(d,d),1e-6),aa=0.,ab=0.,bb=0.;vec4 A=vec4(0.),B=vec4(0.);
    for(int i=0;i<16;i++){
      float k=clamp(dot(t[i]*255.-e0,d)/len,0.,1.)*64.;int n=int(floor(k*.234375+.5));
      if(n>0&&abs(STEP[n-1]-k)<abs(STEP[n]-k))n--;else if(n<15&&abs(STEP[n+1]-k)<abs(STEP[n]-k))n++;
      pick[i]=n;float q=STEP[n]/64.,p=1.-q;aa+=p*p;ab+=p*q;bb+=q*q;A+=p*t[i];B+=q*t[i];
    }
    // Best ends for these steps, by least squares; the last pass only assigns.
    float det=aa*bb-ab*ab;if(pass==1||abs(det)<1e-4)break;
    e0=snap((A*bb-B*ab)/det);e1=snap((B*aa-A*ab)/det);
  }
  // The first step is stored without its top bit, so it has to be a low one.
  bool flip=pick[0]>7;if(flip){vec4 k=e0;e0=e1;e1=k;}
  uvec4 u0=uvec4(e0),u1=uvec4(e1);w=uvec4(0u);at=0;put(64u,7);
  for(int c=0;c<4;c++){put(u0[c]>>1,7);put(u1[c]>>1,7);}
  put(u0.x&1u,1);put(u1.x&1u,1);
  for(int i=0;i<16;i++)put(uint(flip?15-pick[i]:pick[i]),i==0?3:4);
  o=w;
}`;
// BC5: x and y of a normal, each with its own ends and 8 steps.
const NORMAL=READ+/* glsl */`
out uvec4 o;
void half8(float v[16],int start){
  float lo=1.,hi=0.;for(int i=0;i<16;i++){lo=min(lo,v[i]);hi=max(hi,v[i]);}
  float a=floor(hi*255.+.5),b=floor(lo*255.+.5);
  at=start;put(uint(a),8);put(uint(b),8);
  for(int i=0;i<16;i++){int k=a>b?int(clamp((a-v[i]*255.)/(a-b),0.,1.)*7.+.5):0;put(uint(k==0?0:k==7?1:k+1),3);}
}
void main(){
  float x[16],y[16];for(int i=0;i<16;i++){vec4 c=texel(i);x[i]=c.x;y[i]=c.y;}
  w=uvec4(0u);half8(x,0);half8(y,64);o=w;
}`;

export function createSqueeze(glx) {
  const {gl}=glx,seven=gl.getExtension('EXT_texture_compression_bptc'),five=gl.getExtension('EXT_texture_compression_rgtc');
  if(!seven||!five||!glx.floats)return null;
  const colour=glx.pass('pack colour',COLOUR),normal=glx.pass('pack normal',NORMAL),buffer=gl.createBuffer(),grids=new Map();
  const FORMAT={srgb:seven.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT,data:seven.COMPRESSED_RGBA_BPTC_UNORM_EXT,normal:five.COMPRESSED_RED_GREEN_RGTC2_EXT};
  const array=({kind,...o})=>glx.texture({...o,format:FORMAT[kind]});
  /** src: a glx texture with all its mips. kind: srgb, data or normal (x and y only).
      Returns a packed copy, or fills one layer of the texture array `into`. */
  function pack(src,kind,{repeat=false,aniso=0,into=null,layer=0}={}) {
    const {w,h}=src,key=w+'x'+h;
    let grid=grids.get(key);if(!grid)grids.set(key,grid=glx.target(glx.texture({w:w/4,h:h/4,format:'rgba32ui',linear:false})));
    const out=into||array({w,h,kind,repeat,aniso,mips:src.mips});
    glx.begin();
    for(let m=0;m<out.mips;m++){
      const mw=Math.max(1,w>>m),mh=Math.max(1,h>>m),bw=Math.ceil(mw/4),bh=Math.ceil(mh/4),size=bw*bh*16;
      if(kind==='normal')normal.run(grid,{uSrc:src,uLod:m},[0,0,bw,bh]);
      else colour.run(grid,{uSrc:src,uLod:m,uGamma:kind==='srgb'?1:0},[0,0,bw,bh]);
      // From the target to the texture through a buffer that never leaves the card.
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);gl.bufferData(gl.PIXEL_PACK_BUFFER,size,gl.STREAM_COPY);
      gl.pixelStorei(gl.PACK_ALIGNMENT,4);gl.readPixels(0,0,bw,bh,gl.RGBA_INTEGER,gl.UNSIGNED_INT,0);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,buffer);
      glx.state.lost();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(out.kind,out.id);
      if(into)gl.compressedTexSubImage3D(out.kind,m,0,0,layer,mw,mh,1,FORMAT[kind],size,0);
      else gl.compressedTexSubImage2D(out.kind,m,0,0,mw,mh,FORMAT[kind],size,0);
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);
    }
    glx.end();return out;
  }
  // Drivers differ, so pack a small pattern and read it back before trusting it.
  function works() {
    const n=16,data=new Uint8Array(n*n*4);
    for(let i=0;i<n*n;i++){const k=i%n+(i>>4);data.set([30+k*7,230-k*6,80+k*3,255],i*4);}
    const src=glx.texture({w:n,h:n,data,mips:1,linear:false}),to=glx.target(glx.texture({w:n,h:n,linear:false}));
    const show=glx.pass('pack check','in vec2 vUv;out vec4 o;uniform sampler2D uSrc;void main(){o=texelFetch(uSrc,ivec2(gl_FragCoord.xy),0);}');
    let worst=0;
    for(const kind of ['data','normal']){
      const out=pack(src,kind),px=new Uint8Array(n*n*4);
      glx.begin();show.run(to,{uSrc:out});glx.state.frame(to.id);gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,px);glx.end();
      for(let i=0;i<px.length;i++)if((i&3)<(kind==='data'?4:2))worst=Math.max(worst,Math.abs(px[i]-data[i]));
      out.dispose();
    }
    src.dispose();to.color[0].dispose();to.dispose();show.dispose();return worst<=6&&!gl.getError();
  }
  // Scratch targets are only needed while things load.
  const free=()=>{for(const g of grids.values()){g.color[0].dispose();g.dispose();}grids.clear();};
  let checked=null;
  return {pack,array,free,
    // A driver that refuses to try is answered like one that fails: textures stay unpacked.
    get usable(){
      if(checked===null)try{checked=works();}catch(error){console.warn('Textures stay unpacked:',String(error.message).slice(0,120));glx.end();checked=false;}
      return checked;
    },dispose(){free();colour.dispose();normal.dispose();gl.deleteBuffer(buffer);}};
}
