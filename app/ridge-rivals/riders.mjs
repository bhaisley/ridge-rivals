import {portrait,helmet} from './portrait.mjs';
import {bicycle} from './bike.mjs';
import * as T from 'three';
import {group, shapes, vec, connect, mesh, canvasTexture} from './shapes.mjs';
import {TRICKS, mix, smooth} from './race.mjs';

const ink=0x171c29, black=0x0b101a;
export const KIT={
  Preston:{size:1, frame:0xcad5dc,helmet:0x2b303c,shirt:0x303543,pants:0xc6ad85,pad:ink,pack:0x1468bb,trim:0x24d9ff,shoe:0x22222d,glove:ink},
  Yuki:{size:.83,frame:0x444c5c,helmet:0xf5faf9,shirt:0xfff1d9,pants:0x241f39,pad:0x1552c0,pack:0xb593f8,trim:0xff719c,shoe:0x655981,glove:0xffed64}
};
const tau=Math.PI*2;
// Elliptical cross-sections let each layer follow the body instead of
// intersecting separate primitives at the waist, shoulders, chin or shoes.
function contour(parent,color,sections,n=18,shape=null) {
  const points=[],index=[];
  sections.forEach(([h,rx,rz=rx,z=0],i)=>{
    for(let j=0;j<n;j++) {
      const a=tau*j/n;
      const p=vec(Math.sin(a)*rx,h,z+Math.cos(a)*rz);
      if(shape)shape(p,a,i);
      points.push(p.x,p.y,p.z);
      if(i===0)continue;
      const u=(i-1)*n+j,v=(i-1)*n+(j+1)%n;
      index.push(u,v,u+n,v,v+n,u+n);
    }
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(index);g.computeVertexNormals();
  return mesh(parent,g,new T.MeshStandardMaterial({color}));
}
function cord(g,color,points,thickness,segments=10) {
  const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)));
  return mesh(g,new T.TubeGeometry(path,segments,thickness,6,false),new T.MeshStandardMaterial({color}));
}
function makeHead(parent,k,y) {
  const {ball,tube,bake}=shapes();
  const h=portrait(parent,y);
  for(const side of [-1,1]) {
    cord(h,ink,[[side*.145,.058,-.064],[side*.131,-.055,-.048],[side*.105,-.12,-.025],[side*.049,y?-.149:-.159,-.045],[0,y?-.154:-.166,-.055]],.0064);
    tube(h,ink,[side*.105,-.12,-.025],[side*.15,.06,.081],.0065);
    ball(h,0x404658,side*.11,-.11,-.03,.013,.013,.011);
  }
  helmet(h,k,y);
  bake(h);
  return h;
}
// Each limb is a single flexible mesh. A two-bone solve sets the joint pole.
// We round the joint with a quadratic section, then transport profile rings
// from the shoulder to wrist or hip to ankle without any rigid elbow seams.
function skinLimb(parent,k,y,d,leg) {
  const n=20,light=y?0x46adff:0x48515e,mid=y?0x2845ad:0x222b38,skin=0xf4c4a5;
  const cloth=leg?k.pants:k.shirt;
  const rows=leg?[
    [-.271,.004,cloth],[-.25,.04,cloth],[-.214,.062,cloth],[-.164,.081,cloth],[-.104,.095,cloth],[-.034,.101,cloth],[.045,.102,cloth],[.14,.097,cloth],
    [.26,.091,cloth],[.4,.084,cloth],[.48,.083,cloth],[.55,.085,cloth],[.59,.081,cloth],[.64,.084,cloth],
    [.69,.082,cloth],[.71,.083,cloth],[.725,.072,mid],[.76,.07,k.pad],[.82,.07,k.pad],
    [.85,.07,light],[.88,.073,k.pad],[.92,.075,k.pad],[.96,.077,k.pad],[1,.078,k.pad],
    [1.05,.076,k.pad],[1.11,.073,k.pad],[1.15,.07,k.pad],[1.19,.069,k.pad],
    [1.26,.067,mid],[1.29,.068,light],[1.31,.066,k.pad],[1.35,.062,k.pad],[1.36,.057,y?cloth:skin],
    [1.41,.058,y?cloth:skin],[1.47,.055,y?cloth:skin],[1.53,.051,y?cloth:skin],[1.56,.049,y?cloth:skin],
    [1.57,.052,ink],[1.62,.051,mid],[1.64,.05,0x8794a5],[1.66,.049,ink],[1.69,.048,ink],
    [1.71,.047,0x748392],[1.73,.046,ink],[1.79,.043,ink],[1.88,.039,ink],[1.99,.039,ink],[2.04,.033,ink]
  ]:[
    [-.23,.014,cloth],[-.19,.044,cloth],[-.11,.064,cloth],[-.04,.076,cloth],[.04,.079,cloth],
    [.15,.076,cloth],[.26,.071,cloth],[.31,.073,cloth],[.39,.069,cloth],[.44,.072,cloth],[.46,.072,cloth],
    [.47,.054,y?skin:ink],[.52,.053,y?skin:ink],[.6,.049,y?skin:ink],[.62,.049,y?skin:ink],
    [.63,.056,k.pad],[.67,.057,k.pad],[.7,.056,light],[.73,.055,k.pad],[.8,.055,k.pad],
    [.88,.056,k.pad],[.93,.058,k.pad],[.98,.059,k.pad],[1.04,.06,k.pad],[1.1,.059,k.pad],
    [1.17,.058,k.pad],[1.23,.058,k.pad],[1.31,.055,k.pad],[1.38,.054,mid],[1.4,.054,light],
    [1.42,.054,k.pad],[1.45,.053,k.pad],[1.47,.046,y?skin:ink],[1.56,.044,y?skin:ink],
    [1.68,.039,y?skin:ink],[1.76,.035,y?skin:ink],[1.78,.036,y?0x1cb3e1:mid],[1.84,.038,k.glove],
    [1.9,.039,k.glove],[2,.024,k.glove]
  ];
  const idx=[],colors=[],c=new T.Color(),coords=[];
  const position=new T.BufferAttribute(new Float32Array(rows.length*n*3),3).setUsage(T.DynamicDrawUsage);
  const geometry=new T.BufferGeometry();
  for(let i=0;i<rows.length;i++){
    const [t,width,tint]=rows[i];
    for(let j=0;j<n;j++){
      const a=tau*j/n,cs=Math.cos(a),sn=Math.sin(a);
      const fabric=tint===cloth,guard=t>=.76&&t<=1.35;
      const seam=fabric&&t>.19&&j===(d>0?5:15);
      const fold=fabric?Math.max(0,Math.min(1,t*3))*.026:.006;
      const w=width*(1+fold*Math.sin(4*a+i*.97)+.004*Math.sin(a*7+i*.54));
      const plate=guard&&cs>.49;
      const rib=plate && (i%3===1 || i%3===2);
      let color=tint;
      if(guard&&y) {
        const camo=Math.sin(a*4+i*.74)+.53*Math.sin(a*7-i*.41);
        color=camo>.5?light:camo<-.4?0x152566:k.pad;
      }
      if(plate)color=rib?mid:(y?0x2176d3:0x354151);
      if(seam)color=y?(leg?0x453866:0xead8ce):leg?0xb39a73:0x28303d;
      c.set(color).multiplyScalar(1+(fabric?.066:.025)*Math.sin(a*3-i*.9));
      colors.push(c.r,c.g,c.b);
      coords.push([w*cs*(guard?1+.12*cs+(rib?.018:0):1),w*sn,fabric?.006*Math.cos(3*a+i*.57):0]);
      if(!i)continue;
      const a0=(i-1)*n+j,a1=(i-1)*n+(j+1)%n;
      idx.push(a0,a1,a0+n,a1,a1+n,a0+n);
    }
  }
  geometry.setAttribute('position',position);geometry.setIndex(idx);
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const m=mesh(parent,geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.86}));
  m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
  const axis=vec(),pole=vec(),joint=vec(),u=vec(),l=vec(),across=vec(),out=vec(),tangent=vec(),point=vec();
  const hint=leg?vec(d*.14,.04,-1):vec(d*.72,-.42,.97);
  const length=leg?(y?.36:.371):(y?.267:.278);
  const blend=leg?.267:.32;
  return (a,b)=>{
    axis.subVectors(b,a);
    const dist=axis.length();axis.normalize();
    pole.copy(hint).addScaledVector(axis,-axis.dot(hint)).normalize();
    joint.lerpVectors(a,b,.5).addScaledVector(pole,Math.sqrt(Math.max(.00016,length*length-dist*dist*.25)));
    u.subVectors(joint,a);l.subVectors(b,joint);
    across.crossVectors(axis,pole).normalize();
    for(let i=0;i<rows.length;i++){
      const t=rows[i][0];
      if(t<1-blend){
        point.copy(a).addScaledVector(u,t);tangent.copy(u);
      } else if(t>1+blend){
        point.copy(joint).addScaledVector(l,t-1);tangent.copy(l);
      } else {
        const f=(t-1+blend)/(2*blend);
        point.copy(joint).addScaledVector(u,-blend*(1-f)**2).addScaledVector(l,blend*f*f);
        tangent.lerpVectors(u,l,f);
      }
      tangent.normalize();out.crossVectors(across,tangent).normalize();
      for(let j=0;j<n;j++){
        const index=i*n+j,[x,y,z]=coords[index];
        position.setXYZ(index,point.x+x*out.x+y*across.x+z*tangent.x,
          point.y+x*out.y+y*across.y+z*tangent.y,point.z+x*out.z+y*across.z+z*tangent.z);
      }
    }
    position.needsUpdate=true;geometry.computeVertexNormals();
  };
}
function kitParts(local,k,y,d) {
  const {box,tube,bake}=shapes();
  const glove=group(local),shoe=group(local);
  contour(glove,k.glove,[[.002,.043,.025,.015],[.018,.051,.047,.005],[.034,.05,.049,.008],
    [.046,.043,.035,.011],[.05,.032,.017,.017]],18);
  for(let j=-2;j<2;j++){
    const x=(j+.5)*.022;
    cord(glove,y?[0x77dcff,0xff84b9,0xffef76,0x83e8ca][j+2]:0x232a36,[[x,.03,.008],[x,.032,-.018],[x,.019,-.035],[x,-.007,-.035],[x,-.025,-.015],[x,-.021,-.002]],.0108,9);
  }
  cord(glove,k.glove,[[-d*.043,.011,.024],[-d*.051,-.008,.024],[-d*.042,-.028,.008]],.014);
  box(glove,k.trim,0,.05,.01,.034,.005,.016);
  for(const side of [-1,1])cord(shoe,y?0x775689:0x353d46,
    [[side*.046,-.016,-.089],[side*.058,-.015,-.039],[side*.054,.008,.042],[side*.042,.02,.068]],.007);
  for(let i=-3;i<=2;i++)box(shoe,y?0xcdc0a7:0x363a43,0,-.059,i*.033-.007,.092,.009,.024);
  contour(shoe,y?0xe8dece:0x5d6170,[[-.064,.055,.118,-.025],[-.057,.061,.13,-.024],[-.039,.061,.13,-.024]],20);
  contour(shoe,k.shoe,[[-.04,.061,.129,-.024],[-.013,.06,.128,-.024],[.009,.058,.115,-.02],[.027,.055,.079,.007],[.047,.051,.058,.026],[.056,.049,.043,.026]],18);
  for(let i=0;i<4;i++)tube(shoe,y?0xec6fa8:0x666879,[-.034,.014+i*.009,-.091+i*.019],[.034,.014+i*.009,-.091+i*.019],.004);
  tube(shoe,k.trim,[d*.055,-.025,-.065],[d*.055,.002,.032],.006);
  bake(shoe);bake(glove);
  return {d,glove,shoe,arm:skinLimb(local,k,y,d,false),leg:skinLimb(local,k,y,d,true),a:vec(),b:vec()};
}
export function createRider(scene,name) {
  const k=KIT[name],y=name==='Yuki',size=k.size;
  const {ball,tube,bake}=shapes();
  const root=group(scene),roll=group(root,0,.89*size,0),spin=group(roll),local=group(spin,0,-.89*size,0);
  local.scale.setScalar(size);
  const {bike,fork,wheels,setCrank,pedals}=bicycle(local,k,y);
  const body=group(local),head=makeHead(local,k,y);
  const neck=limbNeck();
  function limbNeck() {
    const neck=contour(local,0xf0bd9e,[[-.5,.095,.086],[-.31,.084,.076],[-.06,.069,.066],[.24,.064,.066],[.42,.068,.07],[.5,.073,.073]],26);
    neck.material.emissive.setHex(0x28130c);
    neck.castShadow=true;
    return neck;
  }
  const chin=vec(),collar=vec();
  const seam=y?0xeadcc5:0x242a35;
  contour(body,k.pants,[[-.101,.045,.044],[-.095,.078,.068],[-.079,.115,.091],[-.061,.135,.105],[-.037,.148,.111],
    [-.01,.156,.115],[.023,.157,.115],[.052,.151,.111],[.073,.144,.104]],32);
  contour(body,k.shirt,[[.002,.151,.114],[.021,.156,.125],[.036,.163,.13],[.043,.167,.13],[.053,.159,.122],[.086,.152,.127],[.106,.155,.121],[.19,.148,.12],[.24,.161,.128],[.332,.181,.124],[.38,.197,.105],[.415,.186,.092],[.444,.134,.079],[.458,.092,.066]],24,(p,a,i)=>{
    p.z+=Math.sin(a*6-i*.69)*.005;
    p.y+=.009*Math.cos(a*3+i*.7);
  });
  contour(body,seam,[[.431,.103,.091],[.448,.091,.085],[.463,.089,.082],[.469,.077,.077]],18);
  const pack=contour(body,k.pack,[[.03,.068,.04],[.063,.132,.06],[.121,.14,.078],[.285,.137,.079],[.36,.118,.069],[.4,.087,.052],[.425,.032,.02]],20);
  pack.position.z=.137;
  const pocket=contour(body,y?0x8757cc:0x183458,[[.051,.076,.031],[.086,.116,.045],[.31,.119,.044],[.343,.099,.037],[.351,.05,.023]],16);
  pocket.position.z=.184;
  for(const d of [-1,1]) {
    cord(body,k.pack,[[d*.086,.362,.155],[d*.127,.444,.04],[d*.13,.403,-.078],[d*.142,.264,-.105],[d*.148,.135,-.061],[d*.134,.078,.132]],.022);
    cord(body,k.trim,[[d*.082,.08,.212],[d*.117,.151,.202],[d*.11,.312,.204],[d*.075,.353,.204]],.006);
    tube(body,ink,[d*.134,.226,-.108],[0,.228,-.149],.011);
    if(!y) {
      for(let j=0;j<4;j++) {
        const plate=contour(body,j===3?0x374352:0x2b3541,[[0,.06,.013],[.012,.078,.016],[.069,.069,.017],[.076,.052,.016]],12);
        plate.position.set(d*.07,.088+j*.067,-.129);
        plate.rotation.set(0,-d*.29,d*.2);
        for(let h=0;h<4;h++)ball(body,black,d*(.036+h*.024),.13+j*.067+.005*h,-.154+h*.006,.007,.006,.004);
      }
    }
    cord(body,seam,[[d*.141,.1,.025],[d*.149,.21,.017],[d*.17,.34,.008]],.004);
  }
  if(!y)cord(body,0x137eff,[[-.115,.371,.145],[-.14,.46,.033],[-.123,.422,-.098],[-.159,.256,-.153],[-.116,.11,-.173],[-.082,.12,-.174]],.009);
  bake(body);
  const bib=canvasTexture(256,256,(c,w,h)=>{
    c.fillStyle=y?'#633eba':'#102237';c.fillRect(0,0,w,h);
    c.fillStyle='#fff';c.textAlign='center';c.font='900 italic 43px Arial';c.fillText(name.toUpperCase(),128,57,232);
    c.font='900 italic 165px Arial';c.fillText(y?'02':'01',128,206,225);
    c.fillStyle=y?'#ff83bc':'#3fe6ff';c.fillRect(0,229,w,18);
  });
  mesh(body,new T.PlaneGeometry(.194,.205),new T.MeshBasicMaterial({map:bib}),0,.213,.232);
  const limbs=[-1,1].map(d=>kitParts(local,k,y,d));
  function pose(r,time,idle=false) {
    const active=r.air && r.started>=0, trick=active?TRICKS[r.selected].name:'';
    const t=r.trick,cycle=smooth(t), lift=active?smooth(t*1.9)*smooth((1-r.air)*6.4):0;
    const wave=active?Math.sin(Math.PI*cycle):0,sway=.007*Math.sin(time*2+(y?1:0));
    const impact=r.impact*Math.sin(r.impact*Math.PI);
    const whip=trick==='Whip'?lift:0,tail=trick==='Tailwhip'?cycle:0;
    const superman=trick==='Superman'?lift:0,tsunami=trick==='Tsunami'?lift:0;
    const release=trick==='Nothing'?lift:0,stretch=trick==='No-hander'?lift:release;
    const hands=trick==='Barspin'?wave:0,feet=trick==='Tailwhip'?wave:0;
    const wrap=trick==='Saran wrap'?wave:0;
    roll.rotation.x=trick==='Backflip'?tau*cycle:trick==='Frontflip'?-tau*cycle:0;
    roll.rotation.z=trick==='Flat spin 360'?wave*1.33:trick==='Cork spin'?wave*.83:0;
    spin.rotation.y=['360','Flat spin 360','Cork spin'].includes(trick)?cycle*tau:0;
    spin.rotation.x=trick==='Cork spin'?cycle*tau:0;
    bike.rotation.set(.42*tsunami,tail*tau+whip*1.15,whip*.94,'YXZ');
    fork.rotation.set(.42*tsunami,trick==='Barspin'?cycle*tau:-r.steer*.16,whip*.48);
    // Scale the angular displacement to each bicycle's actual rolling radius.
    for(const w of wheels)w.rotation.x=-r.wheel/size;
    setCrank(r.crank);
    const load=idle?0:Math.min(1,r.cadence/8)*(1-lift),pedal=Math.sin(r.crank);
    const hipX=-r.lean*.144+.019*pedal*load;
    const hipY=.949+(idle?-.01:.02*load)+sway+.012*Math.cos(r.crank*2)*load-impact*.13+release*.29+feet*.2+superman*.18+tsunami*.71+wrap*.11;
    const hipZ=.202+.021*(1-load)+.074*impact+superman*.486-tsunami*.441+wrap*.07;
    const angle=mix(-.749,-.5,idle?1:stretch)-.774*superman-2.04*tsunami-.19*impact-.092*load;
    body.position.set(hipX,hipY,hipZ);body.rotation.set(angle,0,-r.lean*.18+.028*pedal*load);
    head.position.set(hipX+r.lean*.065,hipY+(.552+(y?.008:0))*Math.cos(angle)-.108*Math.sin(angle),hipZ+(.552+(y?.008:0))*Math.sin(angle)-.108*Math.cos(angle));
    head.rotation.set((idle?-.023:angle*.17)-1.2*tsunami,idle?(y?.645:-.67)+sway*3:-r.lean*.44,sway*2);
    collar.set(hipX,hipY+.4*Math.cos(angle),hipZ+.4*Math.sin(angle));
    chin.copy(head.position);chin.y-=.046;chin.z+=.044;
    connect(neck,collar,chin);
    for(const l of limbs) {
      const {d,a,b,glove,shoe}=l;
      const kick=d===1?wrap:0;
      a.set(d*.163,.371,0).applyQuaternion(body.quaternion).add(body.position);
      const reach=Math.max(stretch,hands,kick);
      b.set(d*.38,.977-.83,.017).applyQuaternion(fork.quaternion);
      b.add(fork.position);
      if(hands)b.set(d*.38,.977,-.403);
      b.x=mix(b.x,d*.735,reach);
      b.y=mix(b.y,a.y+.152,stretch)+hands*.15+kick*.425;
      b.z=mix(b.z,a.z,stretch)+hands*.131+kick*.174;
      glove.position.copy(b);glove.rotation.z=-stretch*d;
      b.y+=.029;b.z+=.024;
      l.arm(a,b);
      a.set(d*.081+hipX,hipY-.002,hipZ+.008);
      const high=Math.max(superman,tsunami);
      // Pedal pins are the single source of truth for the foot contact.
      // Convert from the moving bottom bracket into unscaled rider space.
      const platform=pedals[d>0?1:0];
      b.set(0,.064,0);
      local.worldToLocal(platform.localToWorld(b));
      if(feet || release || high || kick) {
        const away=Math.max(feet,release,high,kick);
        b.x=mix(b.x,d*.17,away)+d*(feet*.295+release*.47);
        b.y=mix(b.y,.437,away)+feet*.58+release*.29;
        b.z=mix(b.z,.115,away)+feet*.35;
      }
      b.y=mix(b.y,hipY+.12*superman+.685*tsunami,high);
      b.z=mix(b.z,hipZ+.725*superman+.261*tsunami,high);
      if(kick) {
        // Pass the foot through the bars, sweep around the raised hand, then tuck back.
        b.x+=kick*(.24-.41*Math.sin(tau*cycle));
        b.y+=kick*.705;b.z-=kick*.795;
      }
      shoe.position.copy(b);shoe.rotation.set(-high*1.21,0,0);
      if(whip)shoe.quaternion.copy(bike.quaternion);
      b.z+=.029;b.y+=.012;
      l.leg(a,b);
    }
  }
  return {root,pose,size,pedals,wheels,limbs,head,local};
}
