// The land beyond the course: wooded foothills, ridges with cliffs and avalanche tracks, and a skyline of glaciers
// around one great peak. True scale in metres. Sources and rebuild steps: work/aaa/art/mountains.
//
// One surface draws everything. Its maps lie on a log-polar projection around the middle of the course, so texels
// grow with distance: _c reflectance, _n world-space normal (x and z in R and B) with the height of the trees in G,
// _m sky visibility and the baked sun for the race and the gallery (half of it: clumps of trees reach twice the light
// of a smooth slope). Whatever is finer than a map texel (tree crowns, rock beds, wind-packed snow) is added here and
// fades out before it gets smaller than a pixel. aTree marks the vertices of tree cards: x tree number along the
// card / 8, y height 0..1, z random, w card height / 50 m; it is zero on the land itself.
import * as T from 'three';

const TAU=Math.PI*2;
// Keep in step with work/aaa/art/mountains/project.py.
function project(p) {
  const u=a=>.5+(p.a*a+p.b*Math.sin(a)+p.c/2*Math.sin(2*a))/(TAU*p.a);
  const inner=a=>(Math.abs(Math.sin(a)/p.hx)**p.p+Math.abs(Math.cos(a)/p.hz)**p.p)**(-1/p.p);
  return (x,z,mid,out,i)=>{
    let a=Math.atan2(x,p.cz-z)-mid;a-=TAU*Math.floor((a+Math.PI)/TAU);a+=mid;
    const r=inner(a);out[i]=u(a);out[i+1]=p.v0+(p.v1-p.v0)*Math.log(Math.hypot(x,z-p.cz)/r)/Math.log((p.r0+p.r1*Math.cos(a))/r);
  };
}

const HEAD=/* glsl */`
uniform sampler2D uMtnN;uniform sampler2D uMtnM;uniform sampler2D uMtnF;uniform sampler2D uMtnA;uniform float uGallery;
in vec4 vTree;
// Looking towards the sun, a crown shows mostly its own shade.
float mtnBacklit(vec3 toEye){return mix(.30,1.,smoothstep(-.95,.25,dot(normalize(toEye.xz),normalize(uSun.xz))));}
// Broken rock: height and slope of a surface of flat triangles, about one unit wide.
vec3 mtnFacet(vec2 p){
  vec2 i=floor(p),f=p-i;float a=rrHash(i),b=rrHash(i+vec2(1.,0.)),c=rrHash(i+vec2(0.,1.)),d=rrHash(i+1.);
  return f.x+f.y<1.?vec3(a+(b-a)*f.x+(c-a)*f.y,b-a,c-a):vec3(d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y),d-c,d-b);
}
// Wooded slopes, seen from the side: the tile shows crowns standing in front of each other, 128 m wide. It hangs
// upright across the line of sight in the nearest two of 64 fixed directions, so it never swims with the camera.
// Two drifting copies are mixed by slow noise, which hides the repeat. Returns side slope, light, tone.
vec3 mtnHang(vec2 toEye,float n,float size,vec3 dx,vec3 dy,out vec2 right,inout float texels){
  right=vec2(toEye.y,-toEye.x);
  #define HANG(p) vec2(dot((p).xz,right),.86*(p).y-.09*dot((p).xz,toEye))*size
  vec2 uv=HANG(vWorld),gx=HANG(dx),gy=HANG(dy);float i=floor(n),f=smoothstep(.35,.65,n-i),k=exp2(uAir.w);
  texels=max(texels,512.*sqrt(max(dot(gx,gx),dot(gy,gy))));gx*=k;gy*=k;
  vec3 a=textureGrad(uMtnF,uv+vec2(rrHash(vec2(i,3.)),rrHash(vec2(i,7.))),gx,gy).xyz,b=textureGrad(uMtnF,uv+vec2(rrHash(vec2(i+1.,3.)),rrHash(vec2(i+1.,7.))),gx,gy).xyz;
  return mix(a,b,f);
}
`;
const SURFACE=/* glsl */`
  vec3 dpx=dFdx(vWorld),dpy=dFdy(vWorld),dtx=vec3(dFdx(vTree.x),dFdy(vTree.x),0.);
  float foot=sqrt(max(dot(dpx,dpx),dot(dpy,dpy)));
  vec3 light=vTree.w>.01?textureLod(uMtnM,vUv,2.).rgb:rrTex(uMtnM,vUv).rgb,nt=rrTex(uMtnN,vUv).xyz,flatN=vec3(nt.x*2.-1.,0.,nt.z*2.-1.);
  flatN.y=sqrt(max(1.-dot(flatN,flatN),.02));
  vec3 tint=s.albedo;float lum=dot(tint,vec3(.3,.6,.1)),share=1.;
  s.ao=light.r;s.shade=2.*mix(light.g,light.b,uGallery);
  if(vTree.w>.01){
    s.shade=clamp(s.shade,.25,1.25);
    // Trees that lean over gravel, snow or rock keep the colour of the forest.
    float grey=smoothstep(.55,.30,1.-min(tint.r,min(tint.g,tint.b))/max(max(tint.r,tint.g),1e-3));tint=mix(tint,vec3(.022,.038,.017),grey);
    // A row of conifers, about one per 5.4 m, each with its own height, girth and drawing. The fullest one wins.
    float tall=vTree.w*50.,cell=floor(vTree.x),best=0.,own=0.,up=0.;vec3 leaf=vec3(.5,.4,0.);
    for(int k=-1;k<=1;k++){
      float j=cell+float(k),r1=rrHash(vec2(j*7.3+1.,vTree.z*917.)),r2=rrHash(vec2(j*3.1+5.,vTree.z*613.)),r3=rrHash(vec2(j*5.7+9.,vTree.z*331.));
      float top=.52+.48*r1,h=vTree.y/top,k1=5.4/(.31*top*tall*(.9+.4*r2)),x=(vTree.x-j-.5-(r2-.5)*.7)*k1;if(h>1.||abs(x)>.5)continue;
      vec2 at=vec2((floor(r3*8.)+.5+x)*.125,h),k2=vec2(k1*.125,1./top);
      vec2 ex=vec2(dtx.x,dFdx(vTree.y))*k2,ey=vec2(dtx.y,dFdy(vTree.y))*k2;vec3 c=textureGrad(uMtnA,at,ex,ey).xyz;
      // Too small for the drawing: a plain spire with a clean edge.
      float wide=length(vec2(ex.x,ey.x))*8.,far=smoothstep(.10,.28,wide);
      c.z=mix(c.z,saturate((.40*pow(1.03-h,.8)-abs(x))/wide+.5)*.86,far);
      if(c.z>best){best=c.z;leaf=c;own=r3*.6+r2*.4;up=h;}
    }
    if(best*1.35<.2+.6*rrNoiseAt(gl_FragCoord.xy))discard;
    vec3 right=normalize(dpx*dtx.x+dpy*dtx.y+vec3(1e-6)),face=normalize(vec3(V.x,0.,V.z));
    s.normal=normalize(right*(leaf.x*2.-1.)*1.1+face*.6+vec3(0.,.45,0.));
    s.albedo=tint*mix(vec3(.72,.80,.92),vec3(1.32,1.20,.95),own)*(.34+1.4*leaf.y);
    s.ao*=mix(.20,1.,smoothstep(.05,.8,up))*smoothstep(-.05,.62,leaf.y);
    s.rough=.92;s.f0=.004;s.shade*=mtnBacklit(V)*mix(.22,1.18,smoothstep(.24,.80,leaf.y));G=vec3(0.,1.,0.);
  }else{
    float high=max(tint.r,max(tint.g,tint.b)),sat=1.-min(tint.r,min(tint.g,tint.b))/max(high,1e-3),wood=smoothstep(.08,.22,nt.y);
    float water=smoothstep(1.16,1.38,tint.b/max(tint.r,1e-3))*smoothstep(.10,.07,lum)*(1.-wood);
    // Where the map is stretched, a softer copy tells roughly where snow lies and the rock below draws its true edge.
    vec2 size=vec2(textureSize(uMap,0)),mx=dFdx(vUv)*size,my=dFdy(vUv)*size;float zoom=.5*log2(max(max(dot(mx,mx),dot(my,my)),1e-6)),fine=smoothstep(.6,-1.,zoom);
    float cover=smoothstep(.14,.60,dot(textureLod(uMap,vUv,max(zoom,0.)+1.8*fine).rgb,vec3(.3,.6,.1)))*(1.-wood)*smoothstep(.62,.45,sat),crag=smoothstep(290.,200.,vWorld.y)*smoothstep(.82,.70,flatN.y)*(1.-wood)*(1.-water)*(1.-cover),rock=smoothstep(.55,.34,sat)*(1.-wood)*(1.-water)*(1.-crag),bare=max(rock*(1.-cover),4.*cover*(1.-cover)*fine);
    vec3 bump=vec3(0.),carve=vec3(0.);float tone=1.,hold=0.,crack=1.;
    if(bare>.02){
      // Tilted beds cut by gullies and joints, at 46, 12 and 3 m. Each leaves before it gets finer than the pixels.
      float y=vWorld.y+dot(vWorld.xz,vec2(.10,-.16))+15.*rrNoise(vWorld.xz*.011),turn=smoothstep(.35,.65,abs(flatN.x)/max(abs(flatN.x)+abs(flatN.z),1e-3)),f=.0219;
      for(int k=0;k<3;k++){
        float w=smoothstep(.55/f,.2/f,foot),o=float(k)*9.;
        if(w>.01){
          float l=dot(vWorld.xz,vec2(.62,.78))*f*.06+o,d1=rrNoise(vec2(y*f,l)),d2=rrNoise(vec2(y*f+.4,l)),v=y*f*.17+o;
          float gx=rrNoise(vec2(vWorld.z*f*.8,v)),hx=rrNoise(vec2(vWorld.z*f*.8+.4,v)),gz=rrNoise(vec2(vWorld.x*f*.8+5.,v)),hz=rrNoise(vec2(vWorld.x*f*.8+5.4,v)),g=mix(gz,gx,turn);
          tone*=1.+w*((d1-.5)*.65+(g-.5)*.75);hold+=w*((.5-g)*1.2+(d1-.5)*.8);
          carve+=w*vec3((gz-hz)*(1.-turn)*1.3,(d1-d2)*1.1,(gx-hx)*turn*1.3);crack*=1.-w*.45*smoothstep(.36,.12,g);
        }
        f*=3.7;
      }
    }
    float edge=cover+hold*.75*min(1.,5.*cover*(1.-cover)),soft=mix(.5,.09,fine),snow=mix(smoothstep(.14,.60,lum),smoothstep(.5-soft,.5+soft,edge),fine),ice=smoothstep(1.10,1.22,tint.b/max(tint.r,1e-3));
    vec3 stone=mix(tint,vec3(.084,.088,.079),smoothstep(.10,.24,lum)),pack=mix(vec3(.73,.755,.785),tint,max(ice,smoothstep(.56,.72,lum)));
    s.albedo=tint=mix(tint,mix(stone,pack,snow),fine*smoothstep(.01,.06,cover));
    rock=max(rock,smoothstep(.02,.10,cover)*(1.-wood))*(1.-snow);wood*=1.-snow;
    s.albedo*=mix(1.,tone,rock);bump+=carve*rock;s.ao*=mix(1.,crack,rock);
    // Small cliffs in the woods: blocks of 14 and 4 m, each facet one plane, so the sun finds sharp edges. Their ledges
    // carry small trees.
    if(crag>.02){
      float turn=floor(atan(flatN.z,flatN.x)*1.2732395+.5)*.78539816;vec2 d=vec2(cos(turn),sin(turn)),t=vec2(-d.y,d.x),p=vec2(dot(vWorld.xz,t),vWorld.y-.3*dot(vWorld.xz,d));
      p+=9.*(vec2(rrNoise(p*.05),rrNoise(p*.05+9.))-.5);
      vec3 a=mtnFacet(p*vec2(.080,.046)),b=mtnFacet(p*vec2(.27,.17)+a.x*4.);a*=smoothstep(9.,3.,foot);b*=smoothstep(3.,1.1,foot);
      vec2 g=a.yz+.8*b.yz;bump-=crag*(vec3(t.x,0.,t.y)*g.x+vec3(0.,1.,0.)*g.y)*.85;
      s.albedo*=mix(1.,.62+.45*a.x+.40*b.x,crag);s.ao*=mix(1.,.45+.55*smoothstep(.05,.5,.5*(a.x+b.x)),crag);
      float tuft=crag*smoothstep(.42,.49,.6*rrNoise(p*vec2(.034,.055))+.4*rrNoise(p*vec2(.09,.14)+7.));
      s.albedo=mix(s.albedo,vec3(.032,.044,.016),tuft);wood=max(wood,tuft);
    }
    if(wood>.02){
      vec2 eye=normalize(V.xz);float az=atan(eye.y,eye.x)*10.1859164,k=floor(az),t=smoothstep(.3,.7,az-k),n=rrNoise(vWorld.xz*.0072)*9.,size=nt.y<.47?.0164:.0078125,texels=1.;
      k*=.09817477;vec2 d0=vec2(cos(k),sin(k)),d1=vec2(cos(k+.09817477),sin(k+.09817477)),r0,r1;
      vec3 c0=mtnHang(d0,n,size,dpx,dpy,r0,texels),c1=mtnHang(d1,n,size,dpx,dpy,r1,texels),c=mix(c0,c1,t);
      vec2 side=mix(r0*(c0.x*2.-1.),r1*(c1.x*2.-1.),t);
      // Far away the crowns average out. Lift what is left of their contrast, or the woods turn to felt.
      const vec2 MEAN=vec2(.25,.5);c.yz=clamp(MEAN+(c.yz-MEAN)*(1.+.38*min(log2(texels),3.4)),vec2(.02,0.),vec2(.9,1.));
      // The woods end in crowns, not in a blur.
      wood=smoothstep(.40,.60,wood+(c.y-.25)*3.6*wood*(1.-wood));
      bump+=wood*(vec3(side.x,0.,side.y)*.95+vec3(eye.x,.35,eye.y)*.35);
      s.albedo*=mix(vec3(1.),mix(vec3(.74,.84,1.),vec3(1.30,1.16,.92),c.z)*(.30+2.8*c.y),wood);
      share=mix(1.,s.ao*smoothstep(-.10,.42,c.y),wood);s.ao=mix(s.ao,.88,wood);s.f0=mix(s.f0,.004,wood);
      s.shade*=mix(1.,mtnBacklit(V)*mix(.35,1.35,smoothstep(.08,.42,c.y)),wood);
    }
    float open=(1.-wood)*(1.-rock)*(1.-crag);
    if(open>.02){
      vec2 at=vWorld.xz+vWorld.y*vec2(.7,-.6);float g=rrFbm(at*.11),k=rrNoise(at*vec2(.42,.27)),f=smoothstep(5.,1.6,foot),f1=smoothstep(1.6,.5,foot);
      s.albedo*=1.+open*(1.-snow)*((g-.5)*.7*f+(k-.5)*.45*f1);
      bump.xz+=open*mix(.55,.22,snow)*vec2(g-.5,rrFbm(at.yx*.13+5.)-.5)*f;
    }
    s.normal=normalize(flatN+bump);
    s.rough=mix(.93,.62,snow);s.rough=mix(s.rough,.07,water);
  }
  // The course's light map ends far short of this land: cancel what its edge would add.
  s.open=share/max(rrGround(vWorld+s.normal*.8).r,.02);
`;

// Unpacks clumps of trees (position; colour = trees along the card + 128 if crossed, height * 5, turn, random) into
// upright cards. All corners of a card take the light and colour of the ground it stands on.
function plant(g,uv) {
  const P=g.attributes.position,C=g.attributes.color.array,n=P.count,at=[0,0];let q=0;for(let i=0;i<n;i++)q+=C[4*i]>127?2:1;
  const p=new Float32Array(q*12),t=new Float32Array(q*8),a=new Uint8Array(q*16),up=new Int8Array(q*16),index=q*4>65535?new Uint32Array(q*6):new Uint16Array(q*6);
  for(let i=0,o=0;i<n;i++){
    const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=C[4*i],trees=k&127,tall=C[4*i+1]/5,seed=C[4*i+3];uv(x,z,g.userData.azimuth,at,0);
    for(let c=0;c<=k>>7;c++,o++){
      const turn=C[4*i+2]*TAU/256+c*Math.PI/2,w=trees*(2.35+.7*(seed*37&255)/255),dx=Math.cos(turn)*w,dz=Math.sin(turn)*w;
      for(let j=0;j<4;j++){
        const v=4*o+j,s=j===1||j===2?1:-1,h=j>1?1:0;p[3*v]=x+dx*s;p[3*v+1]=y+(h?tall:2);p[3*v+2]=z+dz*s;t[2*v]=at[0];t[2*v+1]=at[1];
        a[4*v]=s>0?trees*31.875:0;a[4*v+1]=h*255;a[4*v+2]=seed+c*94;a[4*v+3]=tall*5.1;up[4*v+1]=127;
      }
      index.set([0,1,2,0,2,3].map(j=>4*o+j),6*o);
    }
  }
  const out=new T.BufferGeometry();out.setAttribute('position',new T.BufferAttribute(p,3));out.setAttribute('uv',new T.BufferAttribute(t,2));
  out.setAttribute('aTree',new T.BufferAttribute(a,4,true));out.setAttribute('normal',new T.BufferAttribute(up,4,true));out.setIndex(new T.BufferAttribute(index,1));return out;
}

// One geometry of several, with small normals (the maps do the shading).
function join(list) {
  const n=list.reduce((k,g)=>k+g.attributes.position.count,0),p=new Float32Array(n*3),t=new Float32Array(n*2),a=new Uint8Array(n*4),up=new Int8Array(n*4),index=new (n>65535?Uint32Array:Uint16Array)(list.reduce((k,g)=>k+g.index.count,0));let v=0,o=0;
  for(const g of list){
    const {position:P,uv:U,aTree:A,normal:N}=g.attributes;t.set(U.array,2*v);a.set(A.array,4*v);
    for(let i=0;i<P.count;i++){const k=v+i;p[3*k]=P.getX(i);p[3*k+1]=P.getY(i);p[3*k+2]=P.getZ(i);up[4*k]=Math.round(127*N.getX(i));up[4*k+1]=Math.round(127*N.getY(i));up[4*k+2]=Math.round(127*N.getZ(i));}
    for(const i of g.index.array)index[o++]=i+v;v+=P.count;g.dispose();
  }
  const out=new T.BufferGeometry();for(const [name,array,size,norm] of [['position',p,3],['uv',t,2],['aTree',a,4,true],['normal',up,4,true]])out.setAttribute(name,new T.BufferAttribute(array,size,norm));
  out.setIndex(new T.BufferAttribute(index,1));return out;
}
// A sector is a wedge kilometres long, and the sphere around it reaches into almost every view. So its outline, a polygon
// of 24 sides that holds all of it, is tested against the edges of each view, and what lies outside is not drawn.
const VIEW=new T.Matrix4();
function trim(mesh) {
  const g=mesh.geometry,p=g.attributes.position.array,K=24,far=new Float64Array(K).fill(-Infinity),out=[];let lo=Infinity,hi=-Infinity;
  const C=Float64Array.from({length:K},(_,k)=>Math.cos(k*TAU/K)),S=Float64Array.from({length:K},(_,k)=>Math.sin(k*TAU/K)),D=Math.sin(TAU/K);
  for(let i=0;i<p.length;i+=3){lo=Math.min(lo,p[i+1]);hi=Math.max(hi,p[i+1]);for(let k=0;k<K;k++)far[k]=Math.max(far[k],p[i]*C[k]+p[i+2]*S[k]);}
  for(let k=0;k<K;k++){const j=(k+1)%K,x=(far[k]*S[j]-far[j]*S[k])/D,z=(far[j]*C[k]-far[k]*C[j])/D;out.push([x,lo,z],[x,hi,z]);}
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    const e=VIEW.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;let side=31;
    for(const [x,y,z] of out){
      const a=e[0]*x+e[4]*y+e[8]*z+e[12],b=e[1]*x+e[5]*y+e[9]*z+e[13],w=e[3]*x+e[7]*y+e[11]*z+e[15];
      side&=(a>w?1:0)|(a<-w?2:0)|(b>w?4:0)|(b<-w?8:0)|(w<0?16:0);if(!side)break;
    }
    g.drawRange.count=side?-1:Infinity;
  };
}

export async function createMountains(kit) {
  const dir='textures/mountains/';
  const [{meshes,meta},map,normals,light,crowns,firs]=await Promise.all([kit.assets.pack('models/mountains.rrm'),
    kit.assets.texture(dir+'mountains_c.avif',{srgb:true,repeat:true}),kit.assets.texture(dir+'mountains_n.avif',{repeat:true}),
    kit.assets.texture(dir+'mountains_m.avif',{repeat:true}),kit.assets.texture(dir+'forest_n.avif',{repeat:true,full:true}),kit.assets.texture(dir+'firs_n.avif',{full:true})]);
  const uGallery={value:0},uv=project(meta.projection);
  const material=kit.surface({name:'mountains',map,roughness:.9,uniforms:{uMtnN:{value:normals},uMtnM:{value:light},uMtnF:{value:crowns},uMtnA:{value:firs},uGallery},
    vertexHead:'in vec4 aTree;out vec4 vTree;',vary:'vTree=aTree*vec4(8.,1.,1.,1.);',fragmentHead:HEAD,surface:SURFACE});
  const sectors={};
  for(const [name,land] of Object.entries(meshes)) {
    let g=land;
    if(g.attributes.color)g=plant(g,uv);
    else{
      const p=g.attributes.position,n=p.count,out=new Float32Array(n*2);for(let i=0;i<n;i++)uv(p.getX(i),p.getZ(i),g.userData.azimuth,out,2*i);
      g.setAttribute('uv',new T.BufferAttribute(out,2));g.setAttribute('aTree',new T.BufferAttribute(new Uint8Array(n*4),4,true));g.computeVertexNormals();
    }
    (sectors[name.replace(/\D+/,'')]||=[]).push(g);
  }
  // Land and trees of a sector share the material, so they need only one draw.
  for(const [k,list] of Object.entries(sectors)){const m=kit.mesh(join(list),material,{still:true,cast:false});m.name='mountains '+k;trim(m);}
  return {material,setGallery(on){uGallery.value=on?1:0;}};
}
