import * as T from 'three';
import {group,mesh,canvasTexture,rng,vec} from './shapes.mjs';
import {base,center,bank,clamp,mix,LANE,FINISH,HITS,smooth,surface} from './race.mjs';
const tau=Math.PI*2;
const hash=(x,y)=>{const z=Math.sin(x*12.45+y*64.21)*35238.5;return z-Math.floor(z);};
function noise(x,y) {
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}
function fractal(x,y) {
  return noise(x,y)*.54+noise(x*2,y*2)*.26+noise(x*4,y*4)*.125+noise(x*8,y*8)*.075;
}
function geo(positions,indices,colors,uv) {
  const g=new T.BufferGeometry();
  const put=(key,data,size)=>g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  put('position',positions,3);if(colors)put('color',colors,3);if(uv)put('uv',uv,2);
  if(indices)g.setIndex(indices);g.computeVertexNormals();return g;
}
function texture(grass) {
  const random=rng(84),t=canvasTexture(768,768,(c,w,h)=>{
    const pixels=c.createImageData(w,h);
    for(let i=0;i<w*h;i++) {
      const u=(i%w)/w,v=Math.floor(i/w)/h;
      const variation=fractal(Math.cos(tau*u)*3+Math.sin(tau*v),Math.sin(tau*u)*3+3*Math.cos(tau*v));
      const a=variation*.44+.81+random()*.175-.0875;
      const rut=Math.abs(Math.sin(16*u+Math.sin(v*tau)*.35));
      const f=grass?a:a*(1-.17*Math.pow(Math.abs(u-.5)*2,4)-(rut<.11?.07:0));
      const rgb=grass?[118,167,57]:[197,132,78];
      for(let j=0;j<3;j++) pixels.data[4*i+j]=rgb[j]*f;
      pixels.data[4*i+3]=255;
    }
    c.putImageData(pixels,0,0);
    for(let i=0;i<18000;i++){
      const x=random()*w,y=random()*h,d=random()**5;
      c.fillStyle=grass?(i%2?'#476a2355':'#dee33b6b'):(i%2?'#79472c50':'#f9d29166');
      c.fillRect(x,y,1+d*4,random()*6);
    }
    if(!grass) {
      // Staggered tread blocks in the packed line and fine displaced edges.
      for(const [x,radius,phase] of [[168,28,.4],[273,42,1.3],[415,20,1.55],[555,38,.95],[599,18,2]]) {
        for(let y=0;y<h;y++) {
          const angle=tau*y/h+phase;
          const u=x+radius*Math.sin(angle)+Math.sin(angle*2)*7;
          const tint=.05+.07*(.5+.5*Math.sin(angle*3));
          c.fillStyle='rgba(91,41,23,'+tint+')';
          c.fillRect(u-6,y,12,1);
          c.fillStyle='#ffd39250';c.fillRect(u+6,y,1.5,1);
          if(y%6===0) {
            c.fillStyle='rgba(70,43,24,'+(.08+random()*.14)+')';
            c.fillRect(u-4,y,3,3);c.fillRect(u+1,y+2,4,2);
          }
        }
      }
    }
    if(!grass) for(let i=0;i<1600;i++) {
      const x=random()*w,y=random()*h,d=1+random()**6*7;
      c.fillStyle='#643d2660';c.beginPath();c.ellipse(x,y,d,d*.7,.2,0,tau);c.fill();
      c.fillStyle=i%3?'#efbf854f':'#f8d59f91';c.fillRect(x-d*.7,y-d*.7,d*1.4,d*.7);
    }
  });
  t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
// One visibility pass per actual camera. A fast rider in a split-screen
// match must not decide which chunks are visible for the slower one.
const sections=new WeakMap();
export function sector(scene,start,end,distance=245){
  if(!sections.has(scene)){
    const chunks=[],previous=scene.onBeforeRender;
    sections.set(scene,chunks);
    scene.onBeforeRender=function(renderer,world,camera,target){
      previous?.call(this,renderer,world,camera,target);
      const s=-camera.position.z;
      for(const part of chunks)part.node.visible=s>=part.near&&s<=part.far;
    };
  }
  const node=group(scene);
  sections.get(scene).push({node,near:start-distance,far:end+64});
  return node;
}
export const BRIDGE=[303,339];
const lakeLevel=()=>base(988)-4;
const riverLevel=()=>base(321)-8;
const basin=(s,x)=>Math.hypot((x+33)/16.5,(s-933)/57);
const ribbon=s=>smooth((s-303)/9)*smooth((339-s)/9);
const autumn=s=>smooth((s-535)/100)*smooth((808-s)/80);
const forestDepth=s=>smooth((s-133)/35)*smooth((367-s)/48);
export function ground(s,x) {
  const off=Math.abs(x)-LANE;
  if(off<=3) return base(s)+bank(s,off*Math.sign(x))-.015;
  const side=smooth((off-3)/9);
  const rough=(fractal(x/20,s/23)-.46)*12;
  let y=base(s)+bank(s,3*Math.sign(x))*(1-side)+side*(rough+1-Math.max(0,off-18)*.58);
  if(s>=BRIDGE[0]&&s<=BRIDGE[1]){
    y-=ribbon(s)*14*smooth((off-3)/3);
  }
  if(x<-8&&s>850&&s<1016){
    const radius=basin(s,x);
    const shore=lakeLevel()-4+smooth((radius-.66)/.44)*7+rough*.3;
    y=mix(y,shore,smooth((1.4-radius)/.24));
  }
  if(x>9&&s>594&&s<765){
    const face=smooth((x-9)/7)*smooth((39-x)/19);
    y+=(8+rough*1.35)*face*smooth((s-598)/54)*smooth((760-s)/48);
  }
  return y;
}
export const ramp=surface;

function waterways(scene){
  const random=rng(6012);
  const map=canvasTexture(512,512,(c,w,h)=>{
    c.fillStyle='#4fbfca';c.fillRect(0,0,w,h);
    for(let i=0;i<2700;i++){
      c.fillStyle=i%5?'#23799343':'#e8ffff9a';
      c.fillRect(random()*w,random()*h,3+random()*29,.3+random()*1.6);
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  const water=new T.MeshPhongMaterial({map,vertexColors:true,specular:0x70e8ff,shininess:44});
  function pool(start,end,y,lake) {
    const v=[],uv=[],idx=[],colors=[],segments=Math.ceil(end-start),n=18;
    for(let j=0;j<=segments;j++) {
      const a=j/segments*2-1,s=mix(start,end,j/segments);
      const extent=lake?18.6*Math.sqrt(Math.max(0,1-a*a)):71;
      for(let i=0;i<=n;i++) {
        const x=(lake?-33:0)+(2*i/n-1)*extent,d=lake?basin(s,x):Math.abs(a);
        const light=smooth((d-.48)*1.7);
        v.push(center(s)+x,y,-s);uv.push((center(s)+x)/13,s/12);
        colors.push(.36+light,.65+light*.54,.99);
        if(i<n&&j<segments) {
          const k=j*(n+1)+i,b=k+n+1;
          idx.push(k,k+1,b,b,k+1,b+1);
        }
      }
    }
    mesh(sector(scene,start,end),geo(v,idx,colors,uv),water).receiveShadow=true;
  }
  pool(869,997,lakeLevel(),true);
  pool(308,334,riverLevel(),false);
}

const grassCols=22;
function vergeX(i) {
  const f=i/grassCols;
  return LANE+3+(70-LANE-3)*f*(.36+.64*f);
}
export function trails(scene) {
  const soil=texture(false);
  const dirt=new T.MeshStandardMaterial({map:soil,bumpMap:soil,bumpScale:.026,vertexColors:true,roughness:1});
  const grass=new T.MeshLambertMaterial({map:texture(true),vertexColors:true});
  const chunk=60;
  for(let start=-24;start<FINISH+70;start+=chunk) {
    const node=sector(scene,start,start+chunk,350);
    for(const road of [true,false]){
      const v=[],uv=[],idx=[],c=[];
      for(const lane of road?[-1,1]:[-1,0,1]) {
        const n=road?16:lane?grassCols:3;
        for(let j=0;j<=chunk*2;j++) {
          const s=start+j*.5,x0=center(s),elevation=base(s),jump=ramp(s);
          const dry=autumn(s),cool=forestDepth(s);
          for(let i=0;i<=n;i++) {
            const f=i/n;
            const x=road?lane*LANE+6*f-3:lane?lane*vergeX(lane<0?n-i:i):(LANE-3)*(2*f-1);
            const off=x-lane*LANE;
            const edge=(i===0||i===n)&&Math.abs(x)<8;
            const y=road?elevation+bank(s,off)+jump:
              edge?elevation+bank(s,x-Math.sign(x)*LANE):ground(s,x)-.07;
            v.push(x0+x,y,-s);uv.push(road?f:x/6,s/6);
            if(road) {
              const value=1-.27*smooth((Math.abs(off)-1.6)/1.4)+.13*(noise(s*.22,x*.68)-.5);
              c.push(value*(1+.14*dry-.16*cool),value*(1-.1*dry-.14*cool),value*(1-.16*dry-.1*cool));
            } else {
              const value=.50+fractal(x*.11,s*.095)*.81;
              const ledge=x>10?smooth((x-10)/6)*smooth((39-x)/19)*dry:0;
              c.push(value*(1+.7*dry-.37*cool),value*(1-.34*dry-.28*cool-.25*ledge),
                value*(1-.18*dry+.35*cool+ledge*.91));
            }
            if(i<n&&j<chunk*2){
              const a=v.length/3-1,b=a+n+1;
              idx.push(a,a+1,b,b,a+1,b+1);
            }
          }
        }
      }
      mesh(node,geo(v,idx,c,uv),road?dirt:grass).receiveShadow=true;
    }
  }
  waterways(scene);
}

export function alpine(scene) {
  const skyline=group(scene);
  const dome=mesh(skyline,new T.SphereGeometry(1030,36,22),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{sunAxis:{value:vec(-.56,.255,-1).normalize()}},
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    varying vec3 ray;
    uniform vec3 sunAxis;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
      return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
    }
    void main(){
      vec3 d=normalize(ray);
      float sun=max(dot(d,sunAxis),0.);
      vec3 sky=mix(vec3(.81,.922,.99),vec3(.035,.365,.813),smoothstep(-.08,.23,d.y));
      sky=mix(sky,vec3(.006,.11,.45),smoothstep(.17,.71,d.y));
      // Thin streaks seen obliquely on the high, horizontal cloud layer.
      vec2 p=d.xz*vec2(.94,2.42)/max(.04,d.y+.065);
      p.y+=noise(p*.45)*.9;
      float mass=.48*noise(p)+.26*noise(p*2.07)+.15*noise(p*4.18)+.08*noise(p*8.41)+.03*noise(p*17.);
      float vapour=smoothstep(.51,.78,mass)*smoothstep(.016,.105,d.y);
      sky=mix(sky,vec3(1.,.992,.985),vapour*.81);
      gl_FragColor=vec4(sky+vec3(1.,.86,.58)*(.19*pow(sun,19.)+.47*pow(sun,198.)+1.8*pow(sun,8400.)),1.);
      #include <colorspace_fragment>
    }`
  }));
  // Let depth rejection skip cloud noise behind mountains, trees and track.
  dome.renderOrder=4;

  // Project a radial height field into each ridge texture once. Separate
  // distances create parallax as the camera descends. Snow, broken rock
  // and cast shadows share the same surface gradients and light direction.
  const rand=rng(178),field=Float32Array.from({length:65536},rand);
  function noise2(x,y) {
    const i=Math.floor(x),j=Math.floor(y),a=i&255,b=(i+1)&255,m=(j&255)*256,n=((j+1)&255)*256;
    const fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
    return mix(mix(field[m+a],field[m+b],u),mix(field[n+a],field[n+b],u),v);
  }
  function range(layer,radius,width) {
    const high=layer===0,forest=layer===2;
    const height=width/8,step=tau/width,low=-.46;
    const pixels=new Uint8Array(width*height*4);
    const frequency=high?16:8,seed=layer*56+11;
    const crest=new Float32Array(width),line=new Float32Array(width),last=new Float32Array(width);
    // Irregular, asymmetric peaks separated by lower passes and a central saddle.
    const peaks=[[-2.85,.117],[-2.29,.14],[-1.84,.061],[-1.37,.16],[-1.09,.11],[-.82,.125],
      [-.53,.184],[-.36,.13],[-.16,.081],[.045,.077],[.242,.148],[.335,.114],[.63,.072],
      [.86,.172],[1.09,.101],[1.48,.128],[1.87,.092],[2.39,.175],[2.86,.108]];
    for(let i=0;i<width;i++) {
      const angle=i*step-Math.PI;
      if(high){
        let h=.005;
        for(const [a,y] of peaks)h=Math.max(h,y-Math.abs(angle-a)*(angle<a?.74:.56));
        crest[i]=h;
      } else {
        crest[i]=forest?-.267+.209*noise2(12*i/width,9.3)+.053*noise2(32*i/width,6.7)+.026*Math.cos(angle*11):
          -.176+.214*noise2(13*i/width,36.7)+.047*noise2(43*i/width,12.3)+.032*Math.sin(angle*10);
      }
    }
    const rows=Math.ceil((high?.5:.38)/step);
    for(let j=0;j<rows;j++) {
      const t=j*step;
      for(let i=0;i<width;i++){
        const a=i/width;
        // Deform descending gullies so the crest isn't extruded vertically.
        const bend=(noise2(a*8,seed+t*3)-.5)*t*1.85+.44*t*Math.cos(a*tau*6+layer);
        const u=a+bend/tau,x=u*frequency,y=seed+t*2.35;
        const p=u*width,k=Math.floor(p);
        const envelope=mix(crest[k&(width-1)],crest[(k+1)&(width-1)],p-k);
        const ribs=.5*Math.abs(noise2(x,y)-.5)+.265*Math.abs(noise2(x*4,y*2.5)-.5)
          +.14*Math.abs(noise2(x*16,y*7)-.5)+.063*Math.abs(noise2(x*32,y*14)-.5)
          +.032*Math.abs(noise2(x*64,y*32)-.5);
        const crown=forest&&j===0?.009*rand():0;
        line[i]=envelope+(.221-ribs)*(forest?.133:.204)-t*(high?1.1:.98)+crown;
      }
      let shadow=-1;
      for(let i=0;i<width;i++){
        const h=line[i];
        const dh=(line[(i+1)%width]-line[(i+width-1)%width])/(2*step),slope=j?(last[i]-h)/step:1;
        const normal=1/Math.sqrt(1+dh*dh+slope*slope);
        shadow=Math.max(h,shadow-step*.75);
        const direct=clamp((.87*dh+.47+.17*slope)*normal);
        const light=smooth(direct*1.6)*clamp(1-(shadow-h)*81);
        const grain=rand()-.5;
        let red,green,blue;
        if(forest){
          const grove=noise2(i/32,j/13)*.6+noise2(i/9,j/6)*.4;
          const shade=light*27+grain*41+10*clamp(h*7+1)+grove*41;
          red=11+shade;green=56+shade;blue=51+shade*.44;
        } else {
          const snow=smooth((h+.081*normal+.011*grain-(high?.111:.138)+.019*Math.cos(i/width*tau*9))*57);
          const tone=grain*13;
          red=mix(39+light*74,107+light*155,snow)+tone;
          green=mix((high?64:77)+light*68,153+light*105,snow)+tone;
          blue=mix((high?102:99)+light*48,208+light*39,snow)+tone;
        }
        const fog=clamp((high?.34:forest?.09:.26)+(.046-h)*(high?3.35:forest?.88:1.88),.055,.89);
        const r=clamp(Math.round(mix(red,185,fog)),0,255);
        const g=clamp(Math.round(mix(green,220,fog)),0,255);
        const b=clamp(Math.round(mix(blue,239,fog)),0,255);
        const bottom=j===rows-1?0:Math.max(0,Math.floor((h-low)/step));
        const top=j?Math.floor((last[i]-low)/step):bottom;
        for(let row=bottom;row<=top;row++){
          const index=(row*width+i)*4;
          pixels[index]=r;pixels[index+1]=g;pixels[index+2]=b;pixels[index+3]=255;
        }
        last[i]=h;
      }
    }
    // Extrude the snow and treetop colours into the zero-alpha region.
    // Linear filtering then blends against the ridge itself instead of black.
    for(let i=0;i<width;i++){
      let top=height-1;
      while(top>0&&!pixels[(top*width+i)*4+3])top--;
      const src=(top*width+i)*4;
      for(let j=top+1;j<height;j++){
        const dst=(j*width+i)*4;
        pixels[dst]=pixels[src];pixels[dst+1]=pixels[src+1];pixels[dst+2]=pixels[src+2];
      }
    }
    const map=new T.DataTexture(pixels,width,height,T.RGBAFormat);
    map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
    map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    map.needsUpdate=true;
    const v=[],uv=[],idx=[],segments=144;
    for(let i=0;i<=segments;i++){
      const u=i/segments,angle=tau*u-Math.PI;
      const x=radius*Math.sin(angle),z=-radius*Math.cos(angle);
      v.push(x,-radius*2,z,x,low*radius,z,x,(low+height*step)*radius,z);
      uv.push(u,.002,u,0,u,1);
      if(i<segments){for(let j=0;j<2;j++){const a=i*3+j;idx.push(a,a+3,a+1,a+3,a+4,a+1);}}
    }
    const ridge=mesh(skyline,geo(v,idx,null,uv),new T.MeshBasicMaterial({map,alphaTest:.38,fog:false}));
    ridge.renderOrder=3-layer;
  }
  range(0,830,4096);
  range(1,532,2048);
  range(2,321,2048);
  // The near valley runs beneath the trails and all the way to the
  // forested foothills. No flat horizon plane can cut across the ridges.
  const hills=new T.MeshLambertMaterial({vertexColors:true});
  hills.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',
      'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.51,.69,.73), smoothstep(50.,340.,vFogDepth)*.86);');
  };
  const cols=92;
  for(let start=-96;start<FINISH+210;start+=144){
    const valley=[],triangles=[],paint=[];
    for(let j=0;j<=24;j++)for(let i=0;i<=cols;i++){
      const x=(i-cols/2)*6,z=-start-j*6;
      const ridge=fractal(x*.019,z*.019);
      const y=valleyY(x,z);
      const shade=.45+ridge*.67;
      valley.push(x,y,z);paint.push(.049*shade,.22*shade,.159*shade);
      if(j && i){
        const a=j*(cols+1)+i,b=a-cols-1;
        triangles.push(b-1,b,a-1,b,a,a-1);
      }
    }
    mesh(sector(scene,start,start+144,420),geo(valley,triangles,paint),hills);
  }
  return skyline;
}

function valleyY(x,z) {
  const high=smooth((Math.abs(x)-42)/84);
  return -46+z*.135+high*(51*fractal(x*.019,z*.019)+10*Math.sin(z*.037)-14);
}

// Build a serrated canopy of individual boughs up close. At valley scale,
// three intersecting silhouettes give the forest depth with six triangles.
function treePaint() {
  const rand=rng(892);
  return canvasTexture(1024,1024,c=>{
    // The right half is a single fir bough. Each branchlet has a shaded base,
    // pale new growth on the sunward side, and a broken fringe of needles.
    function stroke(x,y,X,Y,w,col){
      c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
    }
    c.lineCap='round';
    stroke(768,1018,768,68,15,'#4b462d');
    for(let i=0;i<110;i++){
      const u=i/110,side=i%2?1:-1,y=1007-u*850;
      const reach=(.3+.7*Math.sin(Math.PI*(.24+.75*u)))*(.6+.4*rand());
      const dx=side*200*reach,dy=-85-54*rand();
      const hue=100+rand()*36,L=22+rand()*13+u*8;
      stroke(768,y,768+dx,y+dy,15,'hsl('+hue+',33%,'+L+'%)');
      for(let j=0;j<34;j++){
        const t=j/34,x=768+dx*t,Y=y+dy*t;
        stroke(x,Y,x+side*(18+rand()*28),Y-16-rand()*47,6+rand()*9,
          'hsl('+hue+',38%,'+(L+t*9+rand()*11-10)+'%)');
      }
    }

    // Large, irregular descending sprays, fine tips, and an exposed trunk.
    c.fillStyle='#513b2d';c.fillRect(247,95,17,929);
    for(let j=0;j<49;j++){
      const f=j/49,y=797*(1-f)+86,w=218*(1-.94*f)*(.64+.36*rand());
      for(const side of [-1,1]){
        const length=w*(.69+.31*rand()),drop=36+rand()*(88-f*36);
        const shade=16+12*rand()+f*13;
        for(let i=0;i<38;i++) {
          const t=i/38,x=256+side*t*length,Y=y+t*drop+Math.sin(t*3)*20;
          const L=shade+t*7+rand()*10;
          stroke(x,Y,x+side*(4+rand()*24),Y+rand()*47+6,4+rand()*13,
            'hsl('+(117+rand()*27)+',37%,'+L+'%)');
        }
      }
    }
    stroke(256,18,256,112,8,'#50774c');
  });
}
function cards() {
  const p=[],uv=[],c=[],indices=[];
  function quad(vertices,U,V,W,H,light) {
    const n=p.length/3;
    for(let i=0;i<4;i++){p.push(...vertices[i]);c.push(light[i],light[i],light[i]);}
    uv.push(U,V,U+W,V,U+W,V+H,U,V+H);
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  function cross(planes,w,h,U,V,W,H) {
    for(let i=0;i<planes;i++){
      const x=w*Math.cos(i*Math.PI/planes),z=w*Math.sin(i*Math.PI/planes);
      quad([[-x,0,-z],[x,0,z],[x,h,z],[-x,h,-z]],U,V,W,H,[.48,.48,1.1,1.1]);
    }
  }
  return {quad,cross,build:()=>geo(p,indices,c,uv)};
}
function fir(close) {
  const rand=rng(126),tree=cards();
  tree.cross(3,close?.157:.218,1,0,0,.499,1);
  if(close) for(let layer=0;layer<9;layer++){
    const t=layer/9,branches=11-Math.floor(6*t);
    for(let j=0;j<branches;j++){
      const a=(j+.35*rand())*tau/branches+layer*2.4,cs=Math.cos(a),sn=Math.sin(a);
      const h=.25+.75*t+rand()*.048,len=(.22-.19*t)*(.66+.39*rand());
      const fall=(.45+rand()*.49)*len+.018;
      const point=(r,w,y)=>[cs*r-sn*w,y,sn*r+cs*w];
      const width=len*(.49+rand()*.29),l=.57+.5*rand()+.31*t;
      tree.quad([point(0,-width*.21,h),point(0,width*.21,h),
        point(len,width,h-fall+.012),point(len,-width,h-fall-.012)],.501,0,.498,1,[.19,.19,l,l]);
    }
  }
  return tree.build();
}

// Rock facets retain a sharp silhouette, while cool contact shadows,
// strata and flecks of lichen break up the faces.
function granite(detail) {
  const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,colors=[];
  const tone=new T.Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const size=.75+.32*noise(4*x+z,3*y);
    p.setXYZ(i,x*size+y*.14,y*size*.88,z*size);
    tone.set(0x666375).lerp(new T.Color(0xfff3de),clamp(y*.75+.57));
    colors.push(tone.r,tone.g,tone.b);
  }
  g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}
function stonePaint(){
  const rand=rng(946);
  return canvasTexture(256,256,(c,w,h)=>{
    const pixels=c.createImageData(w,h);
    for(let i=0;i<w*h;i++){
      const x=i%w,y=i>>8,n=fractal(x*.027,y*.084);
      const f=152+n*86+rand()*36+(n>.59?16:0);
      const moss=y<110&&fractal(x*.058,y*.052)>.65;
      pixels.data.set(moss?[f*.74,f*.85,f*.43,255]:[f,f,f,255],4*i);
    }
    c.putImageData(pixels,0,0);
    for(let i=0;i<21;i++){
      let x=rand()*w,y=rand()*h;
      c.strokeStyle='#29203549';c.lineWidth=.55+rand();
      c.beginPath();c.moveTo(x,y);
      for(let k=0;k<5;k++) {x+=rand()*13;y+=rand()*16-10;c.lineTo(x,y);}
      c.stroke();
    }
  });
}

// One cutout atlas for tussocks, daisies, lupines, poppies and ferns.
// Blades and petals are drawn once. The clumps share a mesh per patch.
function meadowPaint(){
  const rand=rng(553);
  return canvasTexture(1024,512,c=>{
    function leaf(x,y,dx,dy,w,color) {
      c.fillStyle=color;c.beginPath();c.moveTo(x-w/2,y);
      c.quadraticCurveTo(x+dx*.26-w/2,y+dy*.77,x+dx,y+dy);
      c.quadraticCurveTo(x+dx*.26+w/2,y+dy*.67,x+w/2,y);
      c.fill();
    }
    function oval(x,y,w,h,a,col){
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fill();
    }
    for(let tile=0;tile<8;tile++) {
      c.save();c.translate((tile%4)*256,Math.floor(tile/4)*256);
      c.beginPath();c.rect(3,2,250,251);c.clip();
      const flowers=tile>3;
      for(let j=0;j<84;j++) {
        const x=54+rand()*148,dx=(x-128)*.54+rand()*40-20;
        const dy=-(flowers?30+rand()*77:54+rand()*177);
        leaf(x,256,dx,dy,3+rand()*11,'hsl('+(64+11*tile+rand()*16)+',54%,'+(26+rand()*32)+'%)');
      }
      if(tile===3) for(let j=-2;j<=2;j++){
        for(let k=0;k<12;k++){
          const t=k/12,x=128+j*t*48,y=246-t*(213-j*j*19);
          for(const d of [-1,1]) oval(x+d*9,y,17-9*t,5.6-t*3,-d*.68,'#6c9b3f');
        }
      }
      if(flowers) for(let j=0;j<6;j++) {
        const x=35+j*36,y=(tile===5?117:35)+rand()*69;
        c.strokeStyle='#618431';c.lineWidth=4;c.beginPath();c.moveTo(128,254);c.lineTo(x,y);c.stroke();
        if(tile===5){
          for(let k=0;k<16;k++)oval(x+(k%2-0.5)*11,y-k*6,10-k*.44,7,.12,k%2?'#9368ff':'#dfb3ff');
        } else {
          for(let k=0;k<7;k++){
            const a=k*tau/7;
            oval(x+Math.sin(a)*11,y+Math.cos(a)*11,7,11,-a,['#fffceb','#ffffff','#ff7044','#ffdc1e'][tile-4]);
          }
          oval(x,y,8,7,0,tile===4?'#ffc020':'#9b4923');
        }
      }
      c.restore();
    }
  });
}
function meadowPatch(flowers) {
  const lawn=cards();
  for(let i=0;i<4;i++){
    const tile=i+(flowers?4:0),U=(tile%4)/4,V=flowers?0:.5;
    const x=Math.cos(i*2.4)*.37,z=Math.sin(i*2.4)*.37;
    for(let k=0;k<2;k++){
      const a=i+k*Math.PI*.5,dx=Math.cos(a)*.37,dz=Math.sin(a)*.37,h=.51+(i%3)*.23;
      lawn.quad([[x-dx,0,z-dz],[x+dx,0,z+dz],[x+dx,h,z+dz],[x-dx,h,z-dz]],
        U,V,.25,.5,[.4,.4,1.12,1.12]);
    }
  }
  return lawn.build();
}

export function greenery(scene) {
  const rand=rng(447),dummy=new T.Object3D(),col=new T.Color();
  const cutout=map=>new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true,alphaTest:.38});
  const forest=cutout(treePaint()),grass=cutout(meadowPaint());
  const stone=new T.MeshLambertMaterial({map:stonePaint(),vertexColors:true});
  const near=fir(true),far=fir(false),boulder=granite(1),pebble=granite(0);
  const tuft=meadowPatch(false),flowers=meadowPatch(true);
  function scatter(node,g,mat,items,cast=false) {
    if(!items.length)return;
    const m=new T.InstancedMesh(g,mat,items.length);
    items.forEach(([x,y,z,w,h,d,angle,tint],i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=angle;dummy.updateMatrix();
      m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,col.set(tint));
    });
    m.receiveShadow=true;m.castShadow=cast;node.add(m);
  }
  const distant=forest.clone();
  distant.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',
      'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.51,.69,.73), smoothstep(30.,320.,vFogDepth)*.86);');
  };
  const grove=rng(230);
  for(let start=-60;start<FINISH+160;start+=120){
    const group=[];
    for(let i=0;i<900;i++){
      const x=(i%2?1:-1)*(65+grove()*147),z=-start-grove()*120;
      const h=4+grove()*12;
      group.push([x,valleyY(x,z)-2,z,h,h,h,grove()*tau,i%2?0x82a5a1:0xb9ced1]);
    }
    scatter(sector(scene,start,start+120,330),far,distant,group);
  }
  // Interpolate the nonuniform verge grid used by the grass and rock faces.
  function grassY(s,x) {
    const d=Math.abs(x);
    if(d<LANE-3) return ground(s,x)-.07;
    let i=0;
    while(i<grassCols-1&&vergeX(i+1)<d)i++;
    const a=vergeX(i),b=vergeX(i+1),sign=Math.sign(x);
    const left=i?ground(s,a*sign)-.07:base(s)+bank(s,sign*3);
    return mix(left,ground(s,b*sign)-.07,(d-a)/(b-a));
  }
  const copper=[new T.Color(4,.85,.13),new T.Color(2.8,.5,.13),new T.Color(3.4,1,.19)];
  for(let chunk=-25;chunk<FINISH+60;chunk+=50) {
    const firs=[],woods=[],rocks=[],gravel=[],tufts=[],blooms=[];
    const trees=sector(scene,chunk,chunk+50,220),understory=sector(scene,chunk,chunk+50,88);
    for(let i=0;i<155;i++) {
      const s=chunk+rand()*50,x=(i%2?-1:1)*(10+rand()**1.22*50);
      const opening=s<14||s>FINISH-45||HITS.some(h=>s>=h.s-15&&s<=h.s+h.flight+17);
      const meadow=s>359&&s<559;
      if(Math.abs(x)<(opening?22:13)&&(opening||rand()<.45))continue;
      if(meadow&&Math.abs(x)<28&&rand()<.81)continue;
      if(basin(s,x)<1.15||ribbon(s)>.05||rand()>.75+.25*forestDepth(s))continue;
      const close=Math.abs(x)<21;
      const h=((close?2.5:4.2)+rand()**1.63*(close?5:8))*(1+.33*forestDepth(s));
      const w=h*(.63+.76*rand());
      const tint=rand()<autumn(s)*.75?copper[i%3]:[0xdeeab6,0xa9d4e3,0x77a8b4,0xf6db75,0xaff6d5,0xe3fdca][i%6];
      (close?firs:woods).push([center(s)+x,grassY(s,x)-.32,-s,w,h,w,rand()*tau,tint]);
    }
    for(let i=0;i<490;i++) {
      const s=chunk+rand()*50,sign=rand()<.5?-1:1,median=i%5===0;
      const x=sign*(median?rand()*.51:6.72+rand()**1.8*6.9);
      if(s>=BRIDGE[0]&&s<=BRIDGE[1])continue;
      const y=grassY(s,x),px=x+center(s),a=rand()*tau;
      if(i%11===0&&!median){
        const d=.18+rand()**2*Math.min(1.85,Math.abs(x)-6.59);
        rocks.push([px,y-.09,-s,d,d*(.55+rand()*.75),d*(.67+rand()*.8),a,
          [0xc0b8ac,0xe8d7b7,0xa2a3a8,0xb59a7d][i%4]]);
      } else {
        const patch=fractal(s*.11,x*.3);
        const flowering=patch>.52&&rand()<(s>367&&s<568?.96:.42);
        const h=(median?.18:.24)+rand()*(flowering?.53:.39);
        const tone=flowering?0xffffff:autumn(s)>.6?0xffb446:[0xbedc94,0xe6e88d,0xb6d082,0xeeffcb][i%4];
        (flowering?blooms:tufts).push([px,y-.055,-s,h*1.4,h,h*1.4,a,tone]);
      }
      if(i%3===0&&ramp(s)===0){
        const off=(rand()<.5?-1:1)*(2.33+rand()*.59),d=.021+rand()**3*.113;
        gravel.push([center(s)+sign*LANE+off,base(s)+bank(s,off),-s,d,d*.72,d*1.42,a,
          i%5?0xb37952:0xe4b47f]);
      }
    }
    // The bluff is built from overlapping outcrops, with shorter pale scree
    // below the face. Keep the strata well beyond the bike and camera paths.
    for(let i=0;i<52;i++) {
      const s=chunk+rand()*50;
      if(s<617||s>750) continue;
      const x=12.2+rand()*5,r=.6+rand()*2.3;
      const level=grassY(s,x)-1.36;
      rocks.push([center(s)+x,level,-s,r*1.2,r*2,r*1.39,rand()*.6,
        [0xd89565,0x9d5b42,0xd9b185][i%3]]);
    }
    scatter(trees,near,forest,firs,true);scatter(trees,far,forest,woods);
    scatter(trees,boulder,stone,rocks,true);scatter(understory,pebble,stone,gravel);
    scatter(understory,tuft,grass,tufts);scatter(understory,flowers,grass,blooms);
  }
}
