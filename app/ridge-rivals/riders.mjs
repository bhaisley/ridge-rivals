import {bicycle} from './bike.mjs';
import * as T from 'three';
import {group, shapes, vec, connect, mesh, canvasTexture} from './shapes.mjs';
import {TRICKS, mix, smooth} from './race.mjs';

const ink=0x171c29, black=0x0b101a;
export const KIT={
  Preston:{size:1, frame:0xcad5dc,helmet:0x2b303c,shirt:0x303543,pants:0xc6ad85,pad:ink,pack:0x173355,trim:0x24d9ff,shoe:0x22222d,glove:ink},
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
  const h=group(parent),skin=0xefad86,hair=y?0x35222a:0x38241e;
  // Shaped jaw and cheeks, eye sockets, nose bridge and brow.
  contour(h,skin,[[-.157,.018,.025,-.058],[-.147,.051,.052,-.062],[-.125,.084,.082,-.05],
    [-.094,.107,.104,-.035],[-.067,.123,.119,-.024],[-.04,.13,.133,-.012],
    [-.02,.131,.134,-.007],[.004,.132,.137,-.004],[.024,.132,.144,-.003],
    [.052,.137,.144,.002],[.09,.138,.136,.003],[.14,.1,.115],[.17,0]],36,(p,a)=>{
      if(Math.cos(a)>0)return;
      p.z+=.009*Math.exp(-((Math.abs(p.x)-.054)**2/.00049+p.y**2/.00044));
      p.z-=.014*Math.exp(-(p.x**2/.00027+(p.y+.028)**2/.0016));
    });
  ball(h,0xefa77a,0,-.048,-.155,.018,.014,.013);
  for(const side of [-1,1]) {
    ball(h,skin,side*.128,-.033,.008,.022,.039,.022);
    ball(h,0xc98167,side*.143,-.036,.002,.007,.02,.012);
    const eye=group(h,side*.056,-.005,-.126);
    eye.rotation.y=-side*.32;
    ball(eye,0xffefdc,0,0,0,.028,.013,.009);
    ball(eye,0x502f21,0,0,-.006,.013,.014,.006);
    ball(eye,0x151019,0,.001,-.009,.008,.011,.005);
    ball(eye,0xffffff,-.004,.006,-.014,.0033,.0033,.002);
    cord(eye,0x3a2324,[[-side*.027,0,0],[0,.014,-.007],[side*.019,.01,-.004],[side*.03,.003,0]],.0028);
    cord(eye,hair,[[-side*.025,.033,-.012],[side*.006,.04,-.012],[side*.031,.035,-.008]],.004);
    bake(eye);
    ball(h,0xe99771,side*.083,-.049,-.113,.022,.01,.006).rotation.y=-side*.53;
    // Helmet Y straps pass on both sides of the ear.
    cord(h,ink,[[side*.141,.068,-.063],[side*.134,-.042,-.052],[side*.101,-.116,-.023],[side*.048,-.146,-.032],[0,-.147,-.04]],.008);
    tube(h,ink,[side*.101,-.116,-.023],[side*.147,.056,.071],.0085);
    ball(h,0x404658,side*.106,-.108,-.023,.013,.014,.014);
  }
  cord(h,0xa45446,[[-.044,-.083,-.13],[-.018,-.091,-.14],[0,-.091,-.142],[.022,-.09,-.138],[.044,-.082,-.129]],.0046);
  cord(h,0xffeddb,[[-.027,-.088,-.139],[0,-.092,-.144],[.027,-.087,-.137]],.0026);
  ball(h,hair,0,.045,.053,.145,.149,.126);
  for(const d of [-1,1]) {
    for(let j=0;j<5;j++) {
      const x=d*(.13-j*.022),z=.03+j*.03;
      const baseY=y?-.223-(j%3)*.031:-.072;
      const strand=contour(h,j%2?hair:0x492d23,[[baseY,0],[baseY+.034,.019,.024],[baseY*.56,.031,.042],[.018,.035,.052],[.1,.031,.047]],9,(p,a,i)=>{
        p.x+=x+(y?d*.013*Math.sin(i*2+j):0);
        p.z+=z+(y && i<2?.052:0);
      });
      strand.rotation.x=y?-.19:0;
    }
    for(let j=0;j<4;j++)ball(h,hair,d*(.116-j*.023),.056+j*.012,-.069-j*.018,.019,.043,.028).rotation.z=-d*.31;
  }
  // A continuous dark liner underneath separated shell ribs forms open vents.
  const liner=contour(h,y?0xe9eefa:black,[[.055,.169,.183,.008],[.072,.182,.199,.009],[.117,.18,.194,.009],[.17,.157,.161,.012],[.203,.122,.121,.012],[.227,.067,.072,.012],[.236,.001,.001,.012]],32,(p,a,i)=>{
    p.y-=.089*(.5+.5*Math.cos(a))*(1-i/6);
  });
  liner.rotation.x=-.018;
  contour(h,k.helmet,[[.05,.165,.18,.011],[.061,.186,.205,.012],[.082,.19,.208,.012],[.092,.18,.194,.012]],32,(p,a)=>{
    p.y-=.1*(.5+.5*Math.cos(a));
  });
  for(let j=-3;j<=3;j++) {
    const f=j/3.65,r=Math.sqrt(1-f*f),x=.189*f;
    const rib=contour(h,k.helmet,[[0,.019,.006],[.19,.021,.014],[.32,.018,.014],[.5,.016,.014],[.72,.021,.014],[.86,.022,.014],[1,.022,.012]],10,(p)=>{
      const t=p.y*Math.PI;
      const thick=-p.z;
      p.x+=x*(.96+.04*Math.sin(t));
      p.z=.012-Math.cos(t)*(.206*r+thick);
      p.y=.078+(.158*r+thick)*Math.sin(t)-.093*(1-Math.cos(t))*.5;
    });
    rib.rotation.z=-f*.05;
  }
  for(const d of [-1,1]) {
    ball(h,k.helmet,d*.173,.08,.003,.021,.061,.13).rotation.x=.3;
    for(let i=0;i<3;i++) tube(h,[k.trim,0xffd833,0xffffff][i],[d*.193,.074,.065-i*.026],[d*.19,.099,.052-i*.026],.0056);
    cord(h,0x64717d,[[d*.144,.007,.125],[d*.129,-.009,.162],[0,-.033,.21]],.005);
  }
  for(const d of [-1,1]) for(const j of [-2,-1,0,1,2]) {
    const z= .011+d*(.197-.014*j*j);
    const vent=ball(h,black,j*.05,d===1?.069:.137,z,.012,.036,.012);
    vent.rotation.x=-d*.42;
  }
  // Curved visor, swept back toward the temples.
  contour(h,k.helmet,[[-.004,.164,.109],[-.001,.192,.13],[.006,.19,.127],[.01,.152,.095]],30,(p)=>{
    p.z+=-.151+.036*(p.x/.18)**2;
    p.y+=.089-.022*(p.x/.18)**2+.055*(p.z+.15);
  });
  if(y)h.scale.setScalar(1.085);
  bake(h);
  return h;
}
// Two-bone inverse kinematics keep hands and feet attached through the pedal
// cycle. The bend vector supplies the knee/elbow pole for each pose.
const axis=vec(),pole=vec(),joint=vec();
function solve(a,b,hint,len,u,l,pad) {
  axis.subVectors(b,a);
  const d=axis.length();axis.normalize();
  pole.copy(hint).addScaledVector(axis,-axis.dot(hint)).normalize();
  joint.lerpVectors(a,b,.5).addScaledVector(pole,Math.sqrt(Math.max(.00025,len*len-d*d*.25)));
  connect(u,a,joint);connect(l,joint,b);pad.position.copy(joint);
}
function garment(g,sections) {
  const v=[],idx=[],colors=[],c=new T.Color(),n=14;
  // A fixed number of sections are stretched between animated bone ends.
  // End caps overlap slightly to keep seams closed while pedalling.
  for(let i=0;i<sections.length;i++){
    const [f,w,shade,depth=w]=sections[i];c.set(shade);
    for(let j=0;j<n;j++){
      const a=tau*j/n,fold=.013*Math.sin(a*5+i);
      v.push(Math.cos(a)*w*(1+fold),f-.5,Math.sin(a)*depth);
      colors.push(c.r,c.g,c.b);
      if(!i)continue;
      const u=(i-1)*n+j,o=(i-1)*n+(j+1)%n;
      idx.push(u,u+n,o,o,u+n,o+n);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));geometry.setIndex(idx);
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  const m=mesh(g,geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.86}));
  m.castShadow=m.receiveShadow=true;return m;
}
function kitParts(local,k,y,d) {
  const {ball,box,tube,bake}=shapes();
  const glove=group(local),shoe=group(local),elbow=group(local),knee=group(local);
  const light=y?0x4aaaff:0x3a414e,mid=y?0x2845ad:0x232732,skin=0xecad87;
  for(const pad of [knee,elbow]) {
    const radius=pad===knee?.079:.063;
    contour(pad,k.pad,[[-.085,.045,.047],[-.058,radius*.88,radius*.89],[-.016,radius,radius*1.03],[.031,radius,radius],[.062,radius*.88,radius*.96],[.078,.05,.052]],14);
    const sign=pad===knee?-1:1;
    const plate=contour(pad,mid,[[-.063,.026,.013],[-.041,.049,.019],[.018,.052,.021],[.045,.043,.02],[.055,.028,.014]],12);
    plate.position.z=sign*(radius-.012);
    for(let i=-1;i<=1;i++)box(pad,light,0,.019*i,sign*(radius+.008),.064,.005,.005);
    if(y)for(let i=0;i<16;i++) {
      const a=i*2.4;
      const patch=ball(pad,[light,ink,0x193e82][i%3],Math.sin(a)*radius*.93,(i%4-1.5)*.025,Math.cos(a)*radius*.93,.021,.014,.009);
      patch.rotation.set(.25,a,.34*i);
    }
    bake(pad);
  }
  ball(glove,k.glove,0,.024,0,.057,.032,.054);
  for(let j=-2;j<2;j++){
    const x=(j+.5)*.022;
    cord(glove,y?[0x51ccff,0xff60a9,0xffed64,0x65f1e2][j+2]:0x232a36,[[x,.031,-.008],[x,.022,-.035],[x,-.007,-.038],[x,-.023,-.019]],.011,6);
  }
  cord(glove,k.glove,[[-d*.043,.011,.024],[-d*.051,-.008,.024],[-d*.042,-.028,.008]],.014);
  box(glove,k.trim,0,.052,.003,.035,.005,.019);
  contour(shoe,y?0xe8dece:0x5d6170,[[-.064,.055,.118,-.025],[-.057,.061,.13,-.024],[-.039,.061,.13,-.024]],20);
  contour(shoe,k.shoe,[[-.04,.061,.129,-.024],[-.013,.06,.128,-.024],[.009,.058,.115,-.02],[.027,.055,.079,.007],[.047,.051,.058,.026],[.056,.049,.043,.026]],18);
  for(let i=0;i<4;i++)tube(shoe,y?0xec6fa8:0x666879,[-.034,.014+i*.009,-.091+i*.019],[.034,.014+i*.009,-.091+i*.019],.004);
  tube(shoe,k.trim,[d*.055,-.025,-.065],[d*.055,.002,.032],.006);
  bake(shoe);bake(glove);
  return {d,glove,shoe,elbow,knee,
    upper:garment(local,[[-.12,.015,k.shirt],[-.07,.068,k.shirt],[.12,.081,k.shirt],[.22,.079,k.shirt],[.39,.073,k.shirt],[.44,.076,k.shirt],[.46,.074,k.shirt],[.465,.058,y?skin:ink],[.59,.054,y?skin:ink],[.61,.064,k.pad],[.67,.064,light],[.73,.066,k.pad],[1,.055,k.pad]]),
    lower:garment(local,[[0,.061,k.pad],[.22,.066,k.pad],[.32,.064,light],[.4,.068,k.pad],[.48,.059,k.pad],[.52,.057,mid],[.54,.046,y?skin:ink],[.79,.037,y?skin:ink],[.82,.042,y?0x68dff1:ink],[.9,.042,k.glove],[.96,.04,k.glove],[1,.027,k.glove]]),
    thigh:garment(local,[[-.15,.03,k.pants],[0,.088,k.pants],[.23,.092,k.pants],[.55,.083,k.pants],[.62,.087,k.pants],[.72,.084,k.pants],[.75,.08,k.pants],[.78,.066,k.pad],[1,.066,k.pad]]),
    shin:garment(local,[[0,.068,k.pad],[.2,.071,k.pad],[.26,.067,light],[.33,.066,k.pad],[.39,.06,k.pad],[.42,.057,y?k.pants:skin],[.59,.053,y?k.pants:skin],[.6,.054,ink],[.69,.05,mid],[.71,.05,0x727684],[.73,.049,ink],[.94,.038,ink],[1.06,.041,ink]]),
    armHint:vec(d*.79,-.4,.9),legHint:vec(d*.16,.01,-1),a:vec(),b:vec()};
}
export function createRider(scene,name) {
  const k=KIT[name],y=name==='Yuki',size=k.size;
  const {ball,tube,bake}=shapes();
  const root=group(scene),roll=group(root,0,.89*size,0),spin=group(roll),local=group(spin,0,-.89*size,0);
  local.scale.setScalar(size);
  const {bike,fork,wheels,cranks}=bicycle(local,k,y);
  const body=group(local),head=makeHead(local,k,y);
  const neck=limbNeck();
  function limbNeck() {
    const neck=mesh(local,new T.CylinderGeometry(.077,.069,1,16),new T.MeshStandardMaterial({color:0xdf9970}));
    neck.castShadow=true;
    return neck;
  }
  const chin=vec(),collar=vec();
  const seam=y?0xeadcc5:0x242a35;
  contour(body,k.pants,[[-.112,.074,.066],[-.083,.152,.129,.01],[-.017,.168,.136,.017],[.042,.158,.113],[.075,.155,.11]],20);
  contour(body,k.shirt,[[.012,.153,.123],[.036,.163,.13],[.043,.167,.13],[.053,.159,.122],[.086,.152,.127],[.106,.155,.121],[.19,.148,.12],[.24,.161,.128],[.332,.181,.124],[.38,.197,.105],[.415,.186,.092],[.444,.134,.079],[.458,.092,.066]],24,(p,a,i)=>{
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
    const wave=active?Math.sin(Math.PI*cycle):0,sway=.012*Math.sin(time*2+(y?1:0));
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
    for(const w of wheels)w.rotation.x=-r.wheel;
    cranks.rotation.x=r.crank;
    const load=idle?0:r.gas*(1-lift),pedal=Math.sin(r.crank);
    const hipX=-r.lean*.144+.028*pedal*load;
    const hipY=.964+sway+.016*Math.cos(r.crank*2)*load-impact*.13+release*.29+feet*.2+superman*.18+tsunami*.71+wrap*.11;
    const hipZ=.208+.08*impact+superman*.486-tsunami*.441+wrap*.07;
    const angle=mix(-.782,-.44,idle?1:stretch)-.774*superman-2.04*tsunami-.19*impact-.07*load;
    body.position.set(hipX,hipY,hipZ);body.rotation.set(angle,0,-r.lean*.18+.028*pedal*load);
    head.position.set(hipX+r.lean*.065,hipY+.614*Math.cos(angle)-.095*Math.sin(angle),hipZ+.614*Math.sin(angle)-.095*Math.cos(angle));
    head.rotation.set(angle*.17-1.2*tsunami,idle?(y?.50:-.54)+sway*3:-r.lean*.44,sway*2);
    collar.set(hipX,hipY+.4*Math.cos(angle),hipZ+.4*Math.sin(angle));
    chin.copy(head.position);chin.y-=.077;chin.z+=.018;
    connect(neck,collar,chin);
    for(const l of limbs) {
      const {d,a,b,glove,shoe}=l;
      const kick=d===1?wrap:0;
      a.set(d*.171+hipX,hipY+.376*Math.cos(angle),hipZ+.376*Math.sin(angle));
      const reach=Math.max(stretch,hands,kick);
      b.set(d*.38,.977-.83,.017).applyQuaternion(fork.quaternion);
      b.add(fork.position);
      if(hands)b.set(d*.38,.977,-.403);
      b.x=mix(b.x,d*.735,reach);
      b.y=mix(b.y,a.y+.152,stretch)+hands*.15+kick*.425;
      b.z=mix(b.z,a.z,stretch)+hands*.131+kick*.174;
      glove.position.copy(b);glove.rotation.z=-stretch*d;
      solve(a,b,l.armHint,.28,l.upper,l.lower,l.elbow);
      a.set(d*.09+hipX,hipY,hipZ);
      const high=Math.max(superman,tsunami);
      b.set(d*(.166+feet*.295+release*.47),.438-d*.14*pedal+feet*.58+release*.29,.115+d*.14*Math.cos(r.crank)+feet*.35);
      b.y=mix(b.y,hipY+.12*superman+.685*tsunami,high);
      b.z=mix(b.z,hipZ+.725*superman+.261*tsunami,high);
      if(kick) {
        // Pass the foot through the bars, sweep around the raised hand, then tuck back.
        b.x+=kick*(.24-.41*Math.sin(tau*cycle));
        b.y+=kick*.705;b.z-=kick*.795;
      }
      if(whip) b.sub(bike.position).applyQuaternion(bike.quaternion).add(bike.position);
      shoe.position.copy(b);shoe.rotation.y=whip;shoe.rotation.z=.91*whip;shoe.rotation.x=-high*1.21-.14*load*Math.cos(r.crank)*d;
      solve(a,b,l.legHint,.383,l.thigh,l.shin,l.knee);
      l.knee.rotation.x=.16+.4*high;
    }
  }
  return {root,pose,size};
}
