// Anatomy is sculpted in local head space. The eyelid, lips and brow surfaces
// sample the same underlying facial contours as the skin, including in profile.
import * as T from 'three';
import {group,mesh,shapes} from './shapes.mjs';
import {clamp,mix,smooth} from './race.mjs';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

import {createHair} from './hair.mjs';

const tau=2*Math.PI;
const di=(x,w)=>Math.exp(-x*x/(w*w));
function patch(n,m,vertex) {
  const index=[],positions=[],colors=[];
  const color=new T.Color();
  for(let i=0;i<=m;i++) for(let j=0;j<=n;j++){
    const [x,y,z,tint,shade=1]=vertex(j/n,i/m);
    positions.push(x,y,z);
    color.set(tint).multiplyScalar(shade);
    colors.push(color.r,color.g,color.b);
    if(i && j){
      const a=i*(n+1)+j;
      index.push(a-n-2,a-1,a,a-n-2,a,a-n-1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(index);
  g.computeVertexNormals();return g;
}
function assemble(parent,surfaces,props={}) {
  const m=mesh(parent,mergeGeometries(surfaces),new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.76,...props
  }));
  m.receiveShadow=true;m.castShadow=true;
  for(const g of surfaces)g.dispose();
  return m;
}
function profile(yuki) {
  // chin, jaw corners, cheekbones, temples, forehead, parietal arc
  const rows=yuki?
    [[-.153,.005,.009,-.075],[-.147,.044,.044,-.063],[-.125,.086,.085,-.042],[-.094,.115,.113,-.022],
      [-.06,.134,.131,-.009],[-.034,.138,.14,-.002],[0,.135,.145,.002],[.055,.139,.155,.008],
      [.102,.134,.149,.015],[.155,.092,.109,.016],[.186,.001,.004,.017]]:
    [[-.17,.006,.01,-.07],[-.164,.041,.046,-.065],[-.143,.078,.088,-.04],[-.115,.104,.108,-.026],
      [-.068,.128,.133,-.009],[-.042,.13,.14,-.003],[0,.129,.144,.001],[.054,.133,.154,.006],
      [.115,.124,.146,.016],[.16,.087,.111,.019],[.188,.001,.002,.017]];
  return y=>{
    let j=1;
    while(j<rows.length-1 && rows[j][0]<y)j++;
    const a=rows[Math.max(0,j-2)],b=rows[j-1],c=rows[j],d=rows[Math.min(rows.length-1,j+1)];
    const f=clamp((y-b[0])/(c[0]-b[0])),f2=f*f;
    const curve=k=>b[k]+f*(c[k]-a[k])*.5+f2*(a[k]-2.5*b[k]+2*c[k]-.5*d[k])+f*f2*(1.5*(b[k]-c[k])+.5*(d[k]-a[k]));
    return [curve(1),curve(2),curve(3)];
  };
}
// One illustrated atlas serves both riders. Wrap each portrait around the
// cheekbones and line the pupils, nose and mouth up with the sculpted head.
// The projected color fades back into the skin near the temples and jaw.
function paintFace(volume,features,yuki,texture,sections) {
  const {geometry:g,material:skin}=volume, pos=g.getAttribute('position');
  const uv=[],ink=[];
  // Local height, center x and y on the 1774 by 887 atlas, pixels per unit.
  const marks=yuki?[
    [-.153,1337,658,1300],[-.084,1337,552,1340],[-.055,1337,497,1350],
    [-.012,1333,418,1360],[.023,1333,363,1350],[.078,1332,276,1340]
  ]:[
    [-.17,453,627,1370],[-.098,455,514,1410],[-.055,456,445,1430],
    [-.009,453,364,1440],[.023,451,310,1440],[.078,449,227,1440]
  ];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),b=pos.getY(i),z=pos.getZ(i);
    let j=1;
    while(j<marks.length-1 && marks[j][0]<b)j++;
    const a=marks[j-1],d=marks[j];
    const t=clamp((b-a[0])/(d[0]-a[0]));
    const l=k=>mix(a[k],d[k],t);
    const [,r,center]=sections(b);
    const cos=(center-z)/r;
    const u=l(1)-x*l(3),v=l(2);
    uv.push(u/1774,1-v/887);
    ink.push(smooth((cos-.13)/.40)*smooth((b-marks[0][0])/.026)*
      smooth((.076-b)/.026)*smooth(((yuki?178:180)-Math.abs(x)*l(3))/31));
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('ink',new T.Float32BufferAttribute(ink,1));
  features.visible=false;
  skin.map=texture;
  skin.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float ink; varying float vInk;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvInk = ink;');
    shader.fragmentShader='varying float vInk;\n'+shader.fragmentShader
      .replace('#include <map_fragment>','')
      .replace('#include <color_fragment>',`
        diffuseColor.rgb=mix(vColor.rgb, texture2D(map,vMapUv).rgb, vInk);
      `)
      .replace('#include <opaque_fragment>',`
        outgoingLight = mix(outgoingLight, diffuseColor.rgb, vInk*.66);
        #include <opaque_fragment>
      `);
  };
  skin.needsUpdate=true;
}

export function portrait(parent,yuki) {
  const h=group(parent);
  const y=yuki,skin=y?0xffca98:0xffbd89;
  const skinColor=new T.Color(skin),cheek=new T.Color(0xe77979),brow=new T.Color(0x85514b);
  const sections=profile(y),surfaces=[],features=group(h);
  // Both eyes are recessed, with a rising cheek and a soft lower-lid shelf.
  const ex=y?.058:.06,eyeY=y?-.012:-.009,lip=y?-.084:-.098;
  const at=(x,v,wx,wy)=>di(x,wx)*di(v,wy);
  function relief(x,v) {
    const a=Math.abs(x),eye=a-ex,t=v-eyeY;
    return .013*at(eye,t,.036,.021)-.008*at(eye,t-.026,.043,.017)
      -(y?.012:.009)*at(eye-.019,t+.038,.035,.032)
      -(y?.014:.018)*at(x,v+.023,.016,.047)
      -(y?.018:.021)*at(x,v+.052,.018,.015)
      -.011*at(a-.018,v+.058,.009,.009)
      -.006*at(x,v-lip,.048,.025)-.007*at(x,v-lip+.036,.038,.017)
      +.003*at(x,v-lip-.014,.005,.012)+.003*at(a-.046,v-lip-.006,.008,.008);
  }
  function z(x,v){
    const [w,r,offset]=sections(v);
    return offset-r*Math.sqrt(Math.max(0,1-(x/w)**2))+relief(x,v);
  }
  const min=y?-.153:-.17;
  surfaces.push(patch(100,72,(u,v)=>{
    const a=(u-.5)*tau,b=mix(min,.186,v),[w,r,offset]=sections(b),x=-w*Math.sin(a);
    const face=smooth(Math.cos(a)*3),ax=Math.abs(x);
    const tone=skinColor.clone().lerp(cheek,.47*face*at(ax-.079,b+.053,.04,.037))
      .lerp(brow,.34*face*at(ax-ex,b-eyeY,.036,.021));
    const shade=.99-.27*smooth((b-.022)*15)-.18*di(b+.154,.023)+.032*Math.cos(a*4)-
      face*(.08*at(ax-.022,b+.037,.009,.025)+.17*at(ax,b+.064,.025,.008)+
            .1*at(ax,b-lip+.014,.028,.007)+.12*at(ax-.038,b-lip-.004,.009,.008));
    return [x,b,offset-r*Math.cos(a)+face*relief(x,b),tone,shade];
  }));
  const scalp=assemble(h,surfaces.splice(0),{roughness:.89,emissive:0x2f170c,emissiveIntensity:.6});
  const {ball,ring,bake}=shapes();
  for(const d of [-1,1]) {
    // Pinna, inner fold and the underside of each nostril.
    ball(h,skin,.135*d,-.033,.013,y?.024:.029,.043,.025);
    ball(h,0xd6927d,.15*d,-.036,.011,.007,.022,.013);
    const edge=ring(h,0xf7c8ae,d*.151,-.03,.014,.018,.0042,16);
    edge.rotation.y=Math.PI/2;
    edge.scale.y=1.48;
    surfaces.push(patch(10,4,(u,v)=>{
      const x=d*(.0105+.0105*u),b=-.0615+(v-.62)*.003*Math.sin(u*Math.PI)-.0015*u;
      return [x,b,z(x,b)-.0009,0x9f655b,.98+.45*v];
    }));
    // Almond-shaped sclera with the iris trimmed precisely to the eyelids.
    const width=y?.0253:.0238;
    const eye=(u,v)=>{
      const f=2*u-1,q=Math.pow(Math.max(0,1-f*f),.75);
      const x=d*(ex+width*f),line=eyeY+(y?.0018:.0022)*f;
      const py=line+q*mix(y?-.0082:-.0086,y?.0107:.0102,v);
      return [x,py,z(x,py)-.0014-.006*q*(1-(v*2-1)**2)];
    };
    surfaces.push(patch(50,22,(u,v)=>{
      const [x,b,c]=eye(u,v);
      const r=Math.hypot(x-d*ex,b-eyeY-.001)/(y?.0123:.0122);
      const tone=r<.59?0x100e16:r<.94?(v<.48?0x54332b:0x2a1b1b):r<1.1?0x24161a:0xf7e7df;
      return [x,b,c,tone,1-.27*v];
    }));
    const [gx,gy,gz]=eye(.5-d*.062,.71);
    ball(features,0xffffff,gx,gy,gz-.0015,.0021,.0021,.0013);
    for(const upper of [false,true])surfaces.push(patch(24,4,(u,v)=>{
      const [x,b,c]=eye(u,+upper),f=Math.sin(Math.PI*u)**.6;
      const py=b+(upper?.008:-.004)*v*f;
      const tint=upper?(v<.1?0x56332d:v>.95?0xd7a28b:0xf5c5ac):0xeebab0;
      return [x,py,Math.min(z(x,py)-.0006,c)-.0016*f*Math.sin(Math.PI*v),tint];
    }));
    const left=d<0;
    surfaces.push(patch(42,8,(u,v)=>{
      const x=d*(.02+.07*u),b=eyeY+(y?.031:.034)+(left?.0006:-.0007)+
        Math.sin(u*2.8)*(y?.0035:.005)-.003*u+(v-.5)*.0095*Math.sin(Math.PI*u)**.45;

      const weight=(y?.63:.72)*Math.pow(Math.sin(u*Math.PI),.3)*di(v-.52,.44);
      const tint=skinColor.clone().lerp(new T.Color(0x301916),weight**.52);
      return [x,b,z(x,b)-.00055,tint,.86+.036*Math.sin(u*120-v*5)];
    }));
  }
  // Model both vermilion edges and an inset smile with a small sliver of teeth.
  const mouthWidth=y?.036:.042;
  for(const part of [-1,0,1])surfaces.push(patch(36,6,(u,v)=>{
    const f=2*u-1,curve=1-f*f,x=f*mouthWidth;
    const center=lip+(y?.0055:.007)*f*f+(y?-.0016:.0007)*f+.0007*di(f,.18);
    const gap=(y?.0012:.0036)*curve**1.26;
    let b=center+gap*(2*v-1),tint=v>.28&&!y?0xdcc8bd:0x955851;
    if(part){
      b=center+part*(gap+v*curve*(part>0?.005+.002*di(Math.abs(f)-.32,.18):.007));
      const lipTone=new T.Color(part>0?0xc97772:0xe9938b);
      tint=lipTone.lerp(skinColor,(.06+.56*v**2)*(1-.15*Math.cos(f*4)));
    }
    return [x,b,z(x,b)-.0018-curve*(part?.0014*Math.sin(v*Math.PI):.001),tint];
  }));
  assemble(features,surfaces,{roughness:.83,emissive:0x331a18,emissiveIntensity:.62});
  bake(features);
  h.userData.paint=texture=>paintFace(scalp,features,y,texture,sections);
  createHair(h,y);
  bake(h);
  h.scale.setScalar(y?1.015:.91);
  return h;
}

// Vented MTB shell. Recess the openings along the surface so that the visor,
// shell and dark inner foam follow a single, swept silhouette.
export function helmet(h,k,y) {
  const color=new T.Color(k.helmet),shadow=new T.Color(0x0c1016),rim=new T.Color(0x394051);
  const shell=[],n=176,m=56;
  function surface(a,e) {
    const front=Math.cos(a),r=Math.cos(e);
    const x=.182*r*Math.sin(a),z=.013-.215*r*front;
    const b=.025+.052*front;
    const height=.239*Math.sin(e)+b*(1-Math.sin(e));
    return [x,height,z];
  }
  // Slots narrow over the crown and sweep back from the temple.
  shell.push(patch(n,m,(u,v)=>{
    const a=(u-.5)*tau,e=v*1.569;
    let [x,b,z]=surface(a,e);
    const ax=Math.abs(x);
    const side=Math.abs(Math.sin(a));
    const longitudinal=(mid,w,start,len)=>Math.hypot((ax-mid-.012*z)/w,(z-start)/len);
    let vent=3;
    if(v>.06) {
      const near=z<.01;
      const row=near?-.14:.159;
      vent=Math.min(longitudinal(.031,.015,row,near?.057:.056),
        longitudinal(.086,.017,row+.02,near?.055:.047),
        longitudinal(.134,.013,near?-.084:.099,.055),
        longitudinal(.052,.017,.011,.062));
      if(side>.79)vent=Math.min(vent,Math.hypot((z+.017)/.11,(v-.159-.203*z)/.082));
    }
    const well=1-smooth((vent-.7)*2.7),bevel=di(vent-1.08,.26);
    const bump=.0012*bevel-.007*well;
    x*=1+5*bump;z*=1+5*bump;b+=bump*Math.sin(e);
    const c=color.clone().lerp(shadow,well).multiplyScalar(1-.63*well);
    return [x,b,z,c,.9+.11*v+.12*bevel];
  }));
  shell.push(patch(n,5,(u,v)=>{
    const a=(u-.5)*tau,[x,b,z]=surface(a,0),f=.946+.057*Math.sin(Math.PI*v*.63);
    return [x*f,b-.023*(1-v),z*f,v<.5?shadow:color,v<.5?.9:.76];
  }));
  // A tapered peak is solid on the underside with a narrow contrasting edge.
  function peak(u,v) {
    const t=u*2-1,outer=1-t*t;
    const x=t*(.172+.01*v),b=.096-.04*t*t+.014*outer*v;
    const z=-.041-.136*outer-v*(.072+.054*outer);
    return [x,b,z];
  }
  for(const sign of [-1,1])shell.push(patch(48,6,(u,v)=>{
    const [x,b,z]=peak(u,v);
    return [x,b+sign*(.007-.003*v),z,sign===1?color:shadow];
  }));
  shell.push(patch(48,3,(u,v)=>{
    const [x,b,z]=peak(u,1);
    return [x,b+.008*(v-.5),z,y?0xf0f1f3:rim];
  }));
  for(const d of [-1,1])for(let j=0;j<3;j++)shell.push(patch(6,2,(u,v)=>{
    const a=d*(1.86+j*.099+v*.06+u*.135);
    const [x,b,z]=surface(a,.12+u*.116);
    return [x*1.012,b,z*1.012,[k.trim,0xffca34,0xffffff][j]];
  }));
  assemble(h,shell,{roughness:.43,metalness:.06});
}
