import * as T from 'three';
import {mesh,rng,vec} from './shapes.mjs';
import {mix,smooth} from './race.mjs';

const tau=Math.PI*2;
const bump=(x,r)=>Math.exp(-((x/r)**2));

// Local head space looks down -Z. The edge follows the visible forehead,
// steps up above the pinna, and drops to the nape under the rear rim.
function hairline(a,yuki) {
  const t=Math.abs(a);
  const front=yuki?.048+.005*bump(t,.066)-.011*smooth((t-.18)/.68):.046+.005*bump(t,.46);
  const temple=mix(front,.004,smooth((t-.78)/.64))-.022*bump(t-1.344,.105);
  return mix(temple,yuki?-.107:-.091,smooth((t-1.78)/.57));
}

function scalp(a,b,pad,yuki) {
  const dip=smooth((.015-b)/.12),crown=smooth((b-.068)/.064);
  const w=(yuki?.14:.134)+pad-.018*dip-.01*crown;
  const r=.157+pad-.033*dip-.011*crown;
  return [w*Math.sin(a),b,.007-r*Math.cos(a)-.018*dip];
}

// All the undercut, ribbons, plaits and their ties share one indexed mesh.
// Longitudinal shading keeps the locks legible without alpha or extra passes.
export function createHair(parent,yuki) {
  const pos=[],colors=[],indices=[],random=rng(yuki?1437:891);
  const dark=new T.Color(yuki?0x27181a:0x21161a);
  const brown=new T.Color(yuki?0x513029:0x452822);
  const copper=new T.Color(yuki?0x995639:0x82482c);
  const rootTint=new T.Color(yuki?0xc38865:0xb38069);
  const color=new T.Color();
  function strip(columns,rows,point,wrap=false) {
    const base=pos.length/3,n=columns+(wrap?0:1);
    for(let i=0;i<=rows;i++)for(let j=0;j<n;j++){
      const p=point(j/columns,i/rows);
      pos.push(...p);colors.push(color.r,color.g,color.b);
      if(i&&j<columns){
        const a=base+(i-1)*n+j,b=base+(i-1)*n+(j+1)%n;
        indices.push(a,b,b+n,a,b+n,a+n);
      }
    }
  }
  strip(112,8,(u,v)=>{
    const a=(u-.5)*tau,b=mix(.114,hairline(a,yuki),v);
    const pad=.006-.004*v+.0008*Math.cos(a*36+v);
    color.copy(dark).lerp(brown,.18+.15*Math.sin(a*53+v*2));
    if(yuki)color.lerp(rootTint,.37*bump(a,.015));
    else color.lerp(rootTint,.43*smooth((v-.46)/.54)*smooth((Math.abs(a)-.95)/.44));
    return scalp(a,b,pad,yuki);
  },true);

  // Convex wedges taper to a point and carry narrow streaks of warm light.
  function lock(path,width,depth,fine=false) {
    const tint=random(),glow=random(),glint=random()*.46+.24;
    strip(fine?1:5,fine?6:8,(u,v)=>{
      const [a,b,r]=path(v),f=(2*u-1);
      const spread=width*(1-v**2.1),bulge=1-f*f;
      const streak=bump(u-glint,.14)*bump(v-.47,.27);
      color.copy(dark).lerp(brown,.22+.5*tint+.18*bulge)
        .lerp(copper,fine?.21*glow:(.1+.42*glow)*streak)
        .multiplyScalar((.75+.23*bulge)*(1-.19*v));
      return scalp(a+spread*f,b,r+depth*bulge*(1-v*v),yuki);
    });
  }

  for(const d of [-1,1]){
    if(yuki) {
      // Centre part, with both banks sweeping back towards the plaits.
      for(let i=0;i<16;i++){
        const t=i/15,end=.135+t*1.26;
        const start=.025+.62*t*t;
        const tip=hairline(end,true)-.002-random()*.004;
        const root=.057+.021*t,depth=.005+.003*random();
        lock(v=>[d*mix(start,end,v*(.72+.28*v)),mix(root,tip,Math.sin(v*1.49)),
          depth+.002*Math.sin(v*Math.PI)],.021+.089*t,.005);
      }
      // Baby hairs sweep away from the brows and follow the temples.
      for(let i=0;i<15;i++){
        const a=.56+.607*random(),end=a+.105+.1*random();
        const b=hairline(end,true)-.003-random()*.007;
        lock(v=>[d*mix(a,end,v),mix(.058,b,v)+.004*Math.sin(v*tau),
          .006+.005*Math.sin(v*Math.PI)],.004+random()*.006,0,true);
      }
    } else {
      // Offset tips and a shared sweep break up the straight bowl silhouette.
      for(let i=0;i<20;i++){
        const a=.018+i*.061+random()*.037;
        const tip=.038+random()*.011-.028*smooth((a-.81)/.45);
        const sweep=.057+.045*Math.cos(7*a)+.021*random();
        const depth=.008+random()*.005;
        const path=v=>[d*a-sweep*(1-v)+.041*Math.sin(v*Math.PI),mix(.092,tip,v),
          depth+.004*Math.sin(v*Math.PI)];
        lock(path,.049+random()*.052,.004);
        const sign=random()>.5?1:-1;
        lock(v=>{
          const [x,b,r]=path(v);
          return [x+sign*.032,b-.002*v,r+.002];
        },.006+random()*.006,0,true);
      }
    }

    // Short crop around the ears and little separated wisps at the nape.
    for(let i=0;i<21;i++){
      const a=1.29+i*.091;
      const tip=hairline(a,yuki)-random()*.009;
      const root=.073-.076*smooth((a-1.46)/1.15);
      const sweep=yuki?.19:.065;
      lock(v=>[d*(a-sweep*(1-v)),mix(root,tip,v),
        .002+.005*Math.sin(v*Math.PI)],.036+random()*.039,.002);
    }
    if(!yuki)continue;

    // Three continuous strands trace a figure eight in the plane normal
    // to each plait. At each crossing the next strand passes over the last.
    const spine=new T.CatmullRomCurve3([
      vec(.115*d,.018,.078),vec(.14*d,-.043,.102),vec(.181*d,-.099,.165),
      vec(.2*d,-.126,.213),vec(.211*d,-.15,.277),vec(.208*d,-.19,.322),
      vec(.201*d,-.238,.365)
    ]);
    const side=vec(1,0,0),A=vec(),B=vec(),tangent=vec();
    function frame(t){
      const origin=spine.getPointAt(t);
      spine.getTangentAt(t,tangent);
      B.crossVectors(tangent,side).normalize();
      A.crossVectors(B,tangent).normalize();
      return origin;
    }
    for(let strand=0;strand<3;strand++){
      const phase=tau*strand/3;
      let origin,scale;
      strip(8,64,(u,v)=>{
        if(u===0){
          origin=frame(v);
          const q=v*tau*2.25+phase+.28*d;
          scale=1-.29*v-.44*smooth((v-.91)/.09);
          origin.addScaledVector(A,.016*scale*Math.sin(q))
            .addScaledVector(B,.0094*scale*Math.sin(2*q));
        }
        const a=u*tau,r=.014*scale;
        const gleam=(.5+.5*Math.sin(v*27+phase))**3;
        color.copy(dark).lerp(brown,.46+.36*Math.cos(3*a+phase))
          .lerp(copper,.43*gleam*(.5+.5*Math.cos(a*2+phase)));
        return origin.clone().addScaledVector(A,r*Math.cos(a))
          .addScaledVector(B,r*Math.sin(a)).toArray();
      },true);
    }
    // A small double wrap matches the gloves. Loose ends flare in the wind.
    const end=frame(1),elastic=new T.Color(0xef528e);
    strip(12,6,(u,v)=>{
      const r=.015+.002*Math.sin(Math.PI*v)+.0015*Math.sin(tau*v)**2;
      color.copy(elastic).multiplyScalar(.62+.57*Math.sin(tau*v)**2);
      return end.clone().addScaledVector(A,r*Math.cos(u*tau)).addScaledVector(B,r*Math.sin(u*tau))
        .addScaledVector(tangent,(v-.5)*.019).toArray();
    },true);
    for(let i=0;i<12;i++){
      const a=tau*i/12,len=.045+random()*.035,drift=random()-.5;
      strip(3,6,(u,v)=>{
        const f=a+(u-.5)*(1-.96*v*v);
        const width=.008+.012*Math.sin(v*2.55);
        color.copy(dark).lerp(brown,.45+.35*Math.sin(Math.PI*u));
        return end.clone().addScaledVector(A,width*Math.cos(f)-d*.018*v*v)
          .addScaledVector(B,width*Math.sin(f)+.029*drift*v*v)
          .addScaledVector(tangent,len*v).toArray();
      });
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const hair=mesh(parent,geometry,new T.MeshStandardMaterial({
    vertexColors:true,roughness:.6,side:T.DoubleSide
  }));
  hair.castShadow=hair.receiveShadow=true;
  return hair;
}
