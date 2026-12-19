import * as T from 'three';
import {canvasTexture, group, mesh, rng, shapes} from './shapes.mjs';

const cream=0xfff7e4, milk=0xfffcf3, dark=0x201923;
const style={
  Shuki:{coat:0xedb273,collar:0x0067ff,blaze:.045,phase:0},
  Taco:{coat:0xe9a85f,collar:0xf9182b,blaze:.011,phase:2.4}
};

// Project a hand-built coat pattern onto the skull. Short strokes follow the
// muzzle out toward each cheek, with softer pale guard hairs above both eyes.
function fur({coat,blaze,phase}) {
  const rand=rng(817+phase),tan=new T.Color(coat),white=new T.Color(cream);
  const brown=new T.Color(0x543930),tone=new T.Color();
  const fade=x=>{const v=Math.min(1,Math.max(0,x));return v*v*(3-2*v);};
  return canvasTexture(512,512,c=>{
    c.fillStyle='#'+tan.getHexString();c.fillRect(0,0,512,512);
    c.lineCap='round';
    for(let i=0;i<48000;i++) {
      const x=rand()-.5,y=rand()-.5;
      const u=Math.abs(x),eye=(u-.197)**2/.0082+(y-.02)**2/.0137;
      const cheek=fade((-.076-y+.035*Math.sin(18*u))/.079);
      const bridge=blaze*2*(.96+.3*Math.sin(17*y))+.19*fade((.095-y)/.215);
      const stripe=fade((bridge-u+.009)/.025)*fade((.393-y)/.118);
      tone.copy(tan).lerp(white,Math.max(cheek,stripe));
      tone.lerp(white,Math.exp(-((u-.184)**2/.012+(y-.147)**2/.005))*.52);
      tone.lerp(brown,fade(1.56-eye)*.91);
      tone.multiplyScalar(.77+rand()*.38);
      const tilt=x*1.2+(rand()-.5)*.24;
      c.strokeStyle='#'+tone.getHexString();
      c.lineWidth=1.5+rand()*2.1;
      c.beginPath();
      c.moveTo(256+x*512,256-y*512);
      c.lineTo(256+x*512+tilt*21,256-y*512-(y+.036)*29);
      c.stroke();
    }
  });
}

// Rounded upright ears taper into a slightly cupped pink inner surface.
function ear(head,side,coat) {
  const pivot=group(head,side*.126,.065,-.025);
  const geometry=new T.SphereGeometry(1,28,20);
  const p=geometry.attributes.position,color=new Float32Array(p.count*3);
  const tan=new T.Color(coat),rim=new T.Color(0xffdbad),rose=new T.Color(0xcf7d72),c=new T.Color();
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const inset=Math.max(0,z-.58);
    p.setXYZ(i,.111*x*(1-y*.22),.118+y*.181,z*.067-inset*.123);
    c.copy(tan).lerp(rim,Math.min(1,Math.max(0,(z-.22)*2.7)));
    c.lerp(rose,Math.min(1,inset*4.4)*(.75-y*.24));
    c.toArray(color,i*3);
  }
  geometry.setAttribute('color',new T.BufferAttribute(color,3));
  geometry.computeVertexNormals();
  const part=mesh(pivot,geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.91}));
  part.castShadow=part.receiveShadow=true;
  return pivot;
}

export function puppy(scene,shuki) {
  const k=shuki?style.Shuki:style.Taco;
  const {ball,tube,ring,bake}=shapes();
  const root=group(scene),head=group(root,0,.512,.118),eyes=group(head,0,.017,0);
  const tongue=group(head,0,-.104,.199),ears=[],feet=[];
  // The long barrel and low-set legs are independent from the head pivot.
  ball(root,k.coat,0,.22,-.122,.198,.19,.316);
  ball(root,cream,0,.219,.076,.193,.195,.154);
  for(const side of [-1,1]) {
    ball(root,k.coat,side*.116,.179,-.244,.091,.132,.126);
    ball(root,cream,side*.121,.091,-.209,.072,.089,.081);
    ball(root,cream,side*.125,.039,-.166,.073,.043,.098);
    const foot=group(root,side*.115,.198,.118);
    feet.push(foot);
    ball(foot,cream,0,-.069,0,.062,.114,.068);
    ball(foot,cream,0,-.157,.025,.072,.043,.09);
    for(let j=-1;j<=1;j++) ball(foot,milk,j*.038,-.166,.079,.026,.032,.051);
    bake(foot);
    for(let i=0;i<4;i++) {
      const tuft=ball(root,i%2?cream:milk,side*(.123-i*.033),.205-i*.008,.158+i*.014,.055,.096,.034);
      tuft.rotation.z=-side*(.61-i*.12);
    }
  }
  ball(root,k.collar,0,.323,.099,.204,.045,.191);
  ring(root,0xe39a31,0,.286,.284,.022,.006,16);
  ball(root,0xffc444,0,.244,.288,.04,.042,.01);
  ball(root,0xb68125,0,.237,.298,.014,.013,.003);
  for(const side of [-1,0,1]) ball(root,0xb68125,side*.013,.252-(side? .003:0),.298,.005,.006,.003);
  bake(root);

  const skull=new T.SphereGeometry(1,46,32),p=skull.attributes.position,uv=skull.attributes.uv;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    p.setXYZ(i,x*.222*(1+.076*Math.sin(-y*3)),.01+y*.189,z*.18);
    uv.setXY(i,.5+p.getX(i)*2,.5+p.getY(i)*2);
  }
  skull.computeVertexNormals();
  const face=mesh(head,skull,new T.MeshStandardMaterial({map:fur(k),roughness:.94}));
  face.castShadow=face.receiveShadow=true;

  ball(head,cream,0,-.104,.108,.134,.067,.09);
  ball(head,0x532434,0,-.096,.17,.103,.044,.041);
  ball(tongue,0xf45f77,0,-.024,.006,.042,.057,.021);
  tube(tongue,0xbc4155,[0,-.005,.026],[0,-.052,.024],.0025);
  bake(tongue);
  ball(head,milk,0,-.013,.158,.051,.079,.059).rotation.x=-.62;
  for(const s of [-1,1]) {
    ears.push(ear(head,s,k.coat));
    for(let j=0;j<3;j++){
      const puff=ball(head,cream,s*(.158-j*.023),-.068-j*.024,.054-j*.006,.064,.041,.067);
      puff.rotation.z=s*(.29+j*.087);
    }
    // Dark limbal rings and two small specular highlights read at chase scale.
    ball(eyes,0x2c1a1b,s*.096,0,.157,.039,.045,.019);
    ball(eyes,0x704130,s*.094,-.002,.165,.032,.037,.018);
    ball(eyes,0x130f18,s*.093,.003,.17,.026,.032,.019);
    ball(eyes,0xffffff,s*.093-.01,.016,.188,.009,.01,.004);
    ball(eyes,0xfff3c7,s*.093+.012,-.013,.187,.004,.004,.003);
    ball(head,milk,s*.045,-.061,.177,.073,.055,.063);
    for(let i=0;i<3;i++) {
      const d=i===1?.083:.067;
      ball(head,0xc6aa91,s*d,-.055-i*.009,.235-(i===1?.007:0),.003,.003,.003);
    }
  }
  ball(head,dark,0,-.042,.24,.053,.037,.033);
  for(const s of [-1,1]) ball(head,0x08070c,s*.022,-.046,.269,.013,.009,.005).rotation.z=s*.35;
  ball(head,0x765665,-.008,-.022,.265,.021,.005,.004);
  tube(head,dark,[0,-.07,.237],[0,-.09,.221],.004);
  bake(head);bake(eyes);
  return {root,pose(t) {
    const f=t+k.phase,breath=Math.sin(f*4.3),sniff=Math.sin(f*7.9);
    const tilt=Math.sin(f*1.71)*.094+.095*Math.sin(f*.95+.68);
    const blink=Math.max(0,1-Math.abs(((t+1+k.phase)%(shuki?4.3:3.74))-.3)/.092);
    eyes.scale.y=1-blink*.95;
    head.rotation.set(-.072+.033*sniff,Math.cos(f*1.27)*.19+(shuki?.054:-.054),tilt);
    head.position.y=.515+.006*breath+.003*sniff;
    tongue.rotation.x=-.25+.13*sniff;
    tongue.scale.y=.88+sniff*.12;
    for(let i=0;i<2;i++) {
      const s=i?1:-1;
      const twitch=Math.max(0,Math.sin(f*1.1+i*1.7))**14;
      ears[i].rotation.set(-.072+twitch*.22,-s*.19,-s*(.444+.021*breath+.16*twitch));
      feet[i].rotation.x=(!shuki&&i===1?-.16:0)-.29*Math.max(0,Math.sin(.89*f+i*3.1))**18;
    }
  }};
}
