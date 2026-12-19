import * as T from 'three';
import {connect,group,mesh,shapes,vec} from './shapes.mjs';

const tau=2*Math.PI;
const black=0x0f131c, carbon=0x232936, rubber=0x18191d, steel=0xc3cbd5, alloy=0x667481;
const sides=[-1,1];

// A cool reflected sky, narrow sunlit horizon and warm earth across the
// polished tubing. Using the reflection vector keeps the glints moving with
// each chase camera without a second capture pass in split screen.
function polishedMetal() {
  const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.49,roughness:.3});
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 reflectionDir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float skyHeight=reflectionDir.y;
      vec3 ambientReflection=mix(vec3(.27,.18,.12),vec3(.4,.68,1.),smoothstep(-.12,.52,skyHeight));
      ambientReflection+=vec3(.94,.97,1.)*(1.-smoothstep(.02,.17,abs(skyHeight-.14)));
      vec3 tint=diffuseColor.rgb*.46+vec3(.017,.021,.025);
      outgoingLight+=ambientReflection*tint;
      #include <opaque_fragment>
    `);
  };
  return material;
}

// Equally spaced rollers follow a closed path over the front chainring,
// through the derailleur pulleys and around the cassette. Phase advances by
// 32 links per crank revolution. One instanced draw covers the entire chain.
function chainDrive(frame,x,metal) {
  const {box,tube,bake}=shapes();
  const points=[];
  for(let i=0;i<=14;i++){
    const a=-.06+i/14*(Math.PI+.25);
    points.push(vec(x,.36+.092*Math.cos(a),.115-.092*Math.sin(a)));
  }
  for(const [height,z] of [[.224,.355],[.183,.544],[.185,.559],[.194,.57],[.21,.574],
    [.258,.61],[.287,.619],[.313,.629],[.349,.628],[.378,.631],[.406,.619],[.417,.593],[.434,.345]]){
    points.push(vec(x,height,z));
  }
  const curve=new T.CatmullRomCurve3(points,true);
  const length=curve.getLength(), count=Math.round(length/(tau*.092/32)),pitch=length/count;
  const proto=new T.Group();
  for(const side of sides)box(proto,steel,side*.0045,0,0,.0025,.009,pitch*.92);
  tube(proto,alloy,[-.007,0,pitch*.5],[.007,0,pitch*.5],.0046);
  const chain=new T.InstancedMesh(bake(proto).geometry,metal,count);
  frame.add(chain);
  const sections=8,path=curve.getSpacedPoints(count*sections);
  const pose=new T.Object3D(),p=vec(),q=vec();
  chain.instanceMatrix.setUsage(T.DynamicDrawUsage);
  let last;
  function animate(phase) {
    if(last===phase)return;
    last=phase;
    const u=phase/tau*32,shift=(u-Math.floor(u))*sections;
    const start=Math.floor(shift),t=shift-start;
    p.lerpVectors(path[start],path[start+1],t);
    for(let i=0;i<count;i++) {
      const j=((i+1)%count)*sections+start;
      q.lerpVectors(path[j],path[j+1],t);
      pose.position.lerpVectors(p,q,.5);
      pose.rotation.x=Math.atan2(p.y-q.y,q.z-p.z);
      pose.updateMatrix();chain.setMatrixAt(i,pose.matrix);
      p.copy(q);
    }
    chain.instanceMatrix.needsUpdate=true;
  }
  animate(0);
  return animate;
}

// All coordinates use the unscaled bike. The rider rig sets the wheelbase and
// frame size together, with the forward axle at -Z and the drivetrain on +X.
export function bicycle(root,k,y) {
  const {box,tube,ring,bake}=shapes();
  const bike=group(root,0,.83,-.42),frame=group(bike,0,-.83,.42);
  const fork=group(root,0,.83,-.42),bars=group(fork,0,-.83,.42);
  const wheels=[],paint=k.frame;
  const metal=polishedMetal();
  const tread=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});
  const materials=new Map();
  function part(parent,color,geometry) {
    if (!materials.has(color)) materials.set(color,new T.MeshBasicMaterial({color}));
    return mesh(parent,geometry,materials.get(color));
  }
  function finish(parent,material=metal) {
    bake(parent).material=material;
  }
  // Taper across the welds. Outer fork legs and stanchions share the same axis.
  function taper(parent,color,a,b,r0,r1=r0) {
    const m=part(parent,color,new T.CylinderGeometry(r1,r0,1,16));
    return connect(m,vec(...a),vec(...b));
  }
  function curve(parent,color,points,r,n=12) {
    const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)));
    part(parent,color,new T.TubeGeometry(path,n,r,6,false));
  }
  function hoop(g,c,x,y,z,r,t,n=32) {
    ring(g,c,x,y,z,r,t,n).rotation.y=Math.PI/2;
  }
  function axle(g,c,x,y,z,r,width) {
    taper(g,c,[x-width/2,y,z],[x+width/2,y,z],r);
  }
  function shell(g,c,profile,steps=56) {
    const points=profile.map(([x,r])=>new T.Vector2(r,x));
    part(g,c,new T.LatheGeometry(points,steps).rotateZ(-Math.PI/2));
  }
  // Rounded rectangular cross-sections form broad faces, tapered stays and
  // narrow welds along a bent centreline. Each row is [x, y, z, half-width, depth].
  function formed(g,color,rows,n=16) {
    const positions=[],indices=[];
    const power=v=>Math.sign(v)*Math.abs(v)**.78;
    for(let i=0;i<rows.length;i++) {
      const [x,h,z,w,d]=rows[i],a=rows[Math.max(i-1,0)],b=rows[Math.min(i+1,rows.length-1)];
      const dh=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dh,dz)||1;
      for(let j=0;j<n;j++) {
        const angle=tau*j/n,t=power(Math.cos(angle))*d/len;
        positions.push(x+power(Math.sin(angle))*w,h-dz*t,z+dh*t);
        if(!i)continue;
        const u=(i-1)*n+j,v=(i-1)*n+(j+1)%n;
        indices.push(u,v,u+n,v,v+n,u+n);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    part(g,color,geo);
  }
  // Low-profile stamped steel teeth and flat webs contrast with the polished
  // chain rollers. The ring is two-sided so it reads through either wheel.
  function web(g,color,x,r0,r1,start=0,arc=tau,n=32) {
    const band=new T.RingGeometry(r0,r1,n,1,start,arc).rotateY(Math.PI/2).translate(x,0,0);
    const index=band.index.array;
    band.setIndex([...index,...Array.from(index).reverse()]);
    part(g,color,band);
  }
  function teeth(g,x,r,count) {
    for(let i=0;i<count;i++){
      const a=tau*i/count;
      box(g,alloy,x,r*Math.cos(a),r*Math.sin(a),.005,.01,.009).rotation.x=a;
    }
  }
  // An original angular sidewall stamp follows the tire, including its
  // reversed direction on the other side. Draw it in the tire's baked mesh.
  function sidewall(g,s) {
    const letters=[
      ['110','101','110','101','101'],['111','010','010','010','111'],
      ['110','101','101','101','110'],['111','100','101','101','111'],
      ['111','100','110','100','111']
    ];
    const positions=[],indices=[];
    for(const [i,letter] of letters.entries()) for(let row=0;row<5;row++) for(let j=0;j<3;j++){
      if(letter[row][j]==='0')continue;
      const base=positions.length/3;
      for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]) {
        const a=-s*((4*i+j+1.025*u-.22*(row+v)-8.9)*.019);
        const r=.344-(row+1.025*v)*.0055;
        positions.push(s*.0385,r*Math.cos(a),r*Math.sin(a));
      }
      indices.push(...(s<0?[0,1,2,1,3,2]:[0,2,1,1,2,3]).map(v=>base+v));
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    part(g,0xf6c356,geo);
  }

  // Continuous rounded casing. Staggered shoulder blocks follow its curvature,
  // letting the wheel read as a tire even without motion blur at low speeds.
  for (const dir of sides) {
    const wheel=group(dir<0?bars:frame,0,.375,dir*.59),tire=group(wheel);
    wheels.push(wheel);
    shell(tire,rubber,[[-.016,.282],[-.033,.298],[-.038,.324],[-.037,.344],
      [-.029,.36],[-.016,.368],[0,.369],[.016,.368],[.029,.36],[.037,.344],
      [.038,.324],[.033,.298],[.016,.282]],80);
    for(let i=0;i<56;i++) {
      const a=tau*i/56,side=i%2?1:-1;
      const block=(s,angle,x,r,w,h,d,tilt,skew)=>{
        const m=box(tire,0x29292c,s*x,r*Math.cos(angle),r*Math.sin(angle),w,h,d);
        m.rotation.set(angle,s*skew,-s*tilt,'XZY');
      };
      block(side,a,.006,.369,.036,.012,.019,.08,.28);
      for(const s of sides) block(s,a+s*.031,.028,.36,.021,.012,.025,.62,.14);
    }
    for(const s of sides) sidewall(tire,s);
    finish(tire,tread);
    shell(wheel,black,[[-.02,.285],[-.021,.275],[-.012,.263],[.012,.263],[.021,.275],[.02,.285]]);
    tube(wheel,black,[0,-.263,0],[0,-.237,0],.004);
    for(const s of sides) {
      hoop(wheel,alloy,s*.021,0,0,.28,.0018,48);
      axle(wheel,carbon,s*.036,0,0,.032,.008);
      for (let i=0;i<2;i++) {
        const angle=i*Math.PI+.28;
        web(wheel,i?steel:k.trim,s*.022,.268,.278,angle,.41,10);
        for(let j=0;j<3;j++){
          const a=angle+.37+j*.028;
          box(wheel,0xf5ce79,s*.038,.324*Math.sin(a),-.324*Math.cos(a),.003,.005,.02).rotation.x=a;
        }
      }
    }
    // Alternating spoke flanges and a six-arm ventilated rotor on the left.
    for(let i=0;i<24;i++){
      const a=tau*i/24,b=a+(i%4<2?.56:-.56);
      tube(wheel,0x515762,[i%2?.037:-.037,.026*Math.cos(b),.026*Math.sin(b)],
        [0,.265*Math.cos(a),.265*Math.sin(a)],.0019);
      if(i%4===0) {
        tube(wheel,alloy,[-.047,.019*Math.cos(b),.019*Math.sin(b)],
          [-.047,.088*Math.cos(a),.088*Math.sin(a)],.006);
        axle(wheel,steel,-.054,.021*Math.cos(a),.021*Math.sin(a),.004,.006);
      }
      web(wheel,steel,-.048,.082,.096,a,.17,3);
    }
    axle(wheel,carbon,0,0,0,.019,.16);
    axle(wheel,carbon,-.047,0,0,.03,.009);
    hoop(wheel,steel,-.047,0,0,.096,.0028);
    hoop(wheel,alloy,-.047,0,0,.082,.002);
    if(dir>0) for(let i=0;i<7;i++){
      const x=.043+i*.007,r=.095-i*.009;
      web(wheel,i%2?alloy:steel,x,r-.01,r);
      if(i%3===0) axle(wheel,0x454d57,x,0,0,r-.005,.005);
      if(i===0||i===6)teeth(wheel,x,r,i?14:32);
    }
    finish(wheel);
  }

  // Hydroformed main triangle, sloping top tube and a recessed seat post.
  const seat=[0,.713,.215],neck=[0,.806,-.397];
  formed(frame,paint,[[0,.355,.115,.039,.044],[0,.43,.137,.03,.037],[0,.535,.15,.026,.032],
    [0,.625,.188,.026,.032],[...seat,.026,.026]]);
  formed(frame,paint,[[0,.36,.12,.04,.046],[0,.365,.04,.037,.045],[0,.386,-.014,.037,.043],
    [0,.421,-.073,.037,.042],[0,.613,-.36,.037,.042],[0,.659,-.41,.039,.05],[0,.696,-.436,.043,.049]]);
  taper(frame,paint,neck,[0,.669,-.445],.043,.05);
  if(y) {
    // A brushed, three-peak head badge following the rake of the tube.
    for(const s of sides) {
      tube(frame,steel,[0,.761,-.462],[s*.031,.715,-.479],.0048);
      tube(frame,steel,[s*.031,.715,-.479],[0,.715,-.481],.0048);
      tube(frame,steel,[s*.016,.715,-.481],[0,.737,-.473],.0036);
    }
  }
  formed(frame,paint,[[0,.762,-.408,.041,.048],[0,.755,-.345,.035,.033],[0,.736,-.24,.029,.024],
    [0,y?.654:.687,.014,.025,.02],[0,y?.609:.648,.124,.024,.022],[0,y?.605:.625,.196,.026,.025]]);
  taper(frame,black,seat,[0,.81,.242],.018);
  taper(frame,carbon,[0,.703,.212],[0,.724,.218],.032);
  axle(frame,paint,0,.36,.115,.045,.14);
  // Two inset chevrons and a contrasting lower bash guard.
  formed(frame,carbon,[[0,.319,.099,.035,.005],[0,.323,.039,.036,.006],
    [0,.349,-.037,.033,.006],[0,.389,-.098,.029,.005]]);
  for(const s of sides) {
    for(let i=0;i<3;i++) {
      const h=.532+.017*i,z=-.238-.025*i;
      const color=i===2?k.trim:y?steel:black;
      for(const sign of sides) {
        tube(frame,color,[s*.037,h+.008,z-.012],[s*.036,h+sign*.024,z+sign*.016],.0065);
      }
    }
    tube(frame,alloy,[s*.028,.786,.238],[s*.028,.826,.109],.006);
    tube(frame,alloy,[s*.028,.786,.238],[s*.053,.839,.302],.006);
  }
  formed(frame,black,[[0,.829,.035,.002,.002],[0,.83,.055,.036,.018],[0,.829,.17,.044,.019],
    [0,.83,.225,.077,.022],[0,.841,.285,.089,.025],[0,.848,.334,.067,.018],[0,.85,.35,.002,.002]]);
  for(const s of sides) {
    formed(frame,paint,[[s*.096,.375,.59,.013,.021],[s*.082,.378,.48,.013,.019],
      [s*.071,.378,.31,.015,y?.019:.023],[s*.058,.371,.215,.017,y?.024:.031],[s*.042,.383,.132,.018,.029]],10);
    formed(frame,paint,[[s*.096,.375,.59,.013,.023],[s*.093,.412,.547,.012,.016],
      [s*.067,y?.572:.524,y?.258:.338,.014,y?.017:.021],[s*(y?.022:.058),y?.615:.566,y?.184:.27,.018,y?.022:.026]],10);
    axle(frame,paint,s*.097,.375,.59,.027,.025);
    axle(frame,carbon,s*.112,.375,.59,.017,.011);
    axle(frame,steel,s*.119,.375,.59,.008,.006);
    if(!y) {
      formed(frame,paint,[[s*.058,.566,.279,.016,.023],[s*.051,.581,.24,.017,.028],
        [s*.039,.588,.171,.015,.026],[s*.037,.586,.151,.013,.017]],12);
      for(const [x,h,z] of [[.073,.566,.27],[.067,.581,.24],[.054,.587,.169]]) {
        axle(frame,carbon,s*x,h,z,.015,.006);
        axle(frame,steel,s*(x+.004),h,z,.008,.005);
      }
      axle(frame,carbon,s*.046,.38,.148,.033,.062);
      axle(frame,steel,s*.081,.38,.148,.015,.006);
    }
  }
  formed(frame,carbon,[[.077,.383,.452,.015,.02],[.068,.382,.294,.017,.023],[.057,.379,.219,.019,.024]],10);
  if(!y) {
    // The narrow coil sits between the seat tube and rear wheel. Its rocker
    // ties the seat stays together above the lower shock mount.
    const a=vec(0,.581,.24),b=vec(0,.403,.18);
    taper(frame,paint,[0,.38,.146],b.toArray(),.033,.022);
    const axis=b.clone().sub(a).normalize(),normal=vec(1,0,0).cross(axis);
    const coil=[];
    for(let i=0;i<=70;i++){
      const angle=i/10*tau;
      const point=a.clone().lerp(b,.13+.68*i/70).addScaledVector(normal,.022*Math.cos(angle));
      point.x=.022*Math.sin(angle);
      coil.push(point);
    }
    part(frame,black,new T.TubeGeometry(new T.CatmullRomCurve3(coil),70,.005,5,false));
    tube(frame,carbon,a.toArray(),b.toArray(),.015);
    for(const t of [.105,.815]) {
      const start=a.clone().lerp(b,t),end=a.clone().lerp(b,t+.045);
      tube(frame,alloy,start.toArray(),end.toArray(),.027);
    }
    for(const p of [a,b]) axle(frame,carbon,0,p.y,p.z,.015,.105);
  }
  // Brake calipers and a two-pulley derailleur with the chain under tension.
  box(frame,carbon,-.055,.447,.526,.04,.062,.044).rotation.x=-.37;
  const chainX=.087;
  tube(frame,carbon,[.109,.375,.59],[.109,.283,.645],.016);
  tube(frame,alloy,[.109,.283,.645],[.109,.208,.548],.013);
  for(const [z,h] of [[.645,.283],[.548,.208]]) {
    axle(frame,carbon,chainX,h,z,.026,.016);
    axle(frame,steel,.113,h,z,.009,.005);
  }
  const animateChain=chainDrive(frame,chainX,metal);

  // Fork, bridge, seals, crown and stanchions. Keep the grip centres
  // aligned with the independent hand targets while the front assembly spins.
  const clampH=y?.916:.951,clampZ=y?-.476:-.441;
  for(const s of sides) {
    const leg=h=>[s*.083,h,-.59+(h-.375)*.435];
    taper(bars,y?steel:0x343947,leg(.58),leg(.81),.019);
    formed(bars,black,[[...leg(.35),.016,.014],[...leg(.377),.027,.035],
      [...leg(.414),.023,.028],[...leg(.599),.029,.032],[...leg(.639),.028,.029]],12);
    taper(bars,carbon,leg(.625),leg(.638),.033);
    taper(bars,rubber,leg(.638),leg(.648),.028);
    taper(bars,k.trim,leg(.538),leg(.545),.031);
    taper(bars,alloy,leg(.47),leg(.474),.028);
    for(let j=0;j<3;j++){
      const [x,h,z]=leg(.489+.014*j);
      tube(bars,j===2?k.trim:steel,[x+.025*s,h+.006,z-.016],[x+.026*s,h-.006,z+.01],.004);
    }
    axle(bars,black,s*.084,.375,-.59,.03,.054);
    axle(bars,steel,s*.114,.375,-.59,.013,.008);
    axle(bars,carbon,s*.119,.375,-.59,.007,.003);
    taper(bars,0x2088d4,leg(.797),leg(.825),.023);
    curve(bars,black,[[0,clampH,clampZ],[s*.112,clampH,clampZ],
      [s*.219,.963,-.437],[s*.308,.973,-.415],[s*.449,.98,-.394]],.016);
    const grip=x=>[s*x,.98+(x-.45)*.052,-.394+(x-.45)*.151];
    taper(bars,rubber,grip(.323),grip(.449),.025);
    taper(bars,alloy,grip(.312),grip(.325),.027);
    taper(bars,k.trim,grip(.442),grip(.453),.026);
    for(let j=0;j<7;j++)taper(bars,carbon,grip(.332+.016*j),grip(.335+.016*j),.026);
    box(bars,carbon,s*.283,.963,-.443,.042,.039,.072);
    curve(bars,alloy,[[s*.284,.967,-.467],[s*.31,.953,-.486],[s*.372,.948,-.483],[s*.39,.957,-.477]],.008,8);
    curve(bars,black,[[s*.286,.963,-.468],[s*.193,.899,-.588],[-s*.048,.773,-.573],
      [-s*.065,.699,-.492],[-s*.043,.619,-.332]],.004,18);
  }
  curve(bars,black,[[-.083,.617,-.49],[-.069,.738,-.51],[0,.774,-.52],[.069,.738,-.51],[.083,.617,-.49]],.018);
  // Short flexible mudguard, above the wheel's trailing arc.
  if(!y)formed(bars,carbon,[[0,.772,-.62,.033,.002],[0,.777,-.544,.065,.006],
    [0,.754,-.448,.062,.005],[0,.704,-.355,.044,.004],[0,.688,-.33,.022,.001]],12);
  tube(bars,carbon,[-.093,.798,-.405],[.093,.798,-.405],.035);
  const stem=[0,clampH-.011,y?-.367:-.353];
  taper(bars,black,[0,.801,-.405],stem,.03);
  taper(bars,carbon,stem,[0,clampH,clampZ],.033,.03);
  axle(bars,black,0,clampH,clampZ,.029,.076);
  box(bars,carbon,-.051,.457,-.549,.043,.055,.046).rotation.x=.33;
  curve(bars,black,[[-.274,.958,-.46],[-.176,.87,-.575],[-.111,.686,-.509],[-.086,.46,-.552]],.004);
  finish(frame);finish(bars);

  const cranks=group(frame,0,.36,.115),platforms=[],pedals=[];
  axle(cranks,black,0,0,0,.028,.24);
  web(cranks,carbon,chainX,.075,.091);
  hoop(cranks,alloy,chainX,0,0,.09,.0035);
  teeth(cranks,chainX,.091,32);
  for(let i=0;i<5;i++) {
    const a=tau*i/5;
    tube(cranks,carbon,[chainX,0,0],[chainX,.09*Math.cos(a),.09*Math.sin(a)],.012);
    axle(cranks,steel,chainX+.011,.068*Math.cos(a),.068*Math.sin(a),.006,.005);
  }
  for(const s of sides) {
    taper(cranks,carbon,[s*.116,0,0],[s*.118,0,s*.14],.021,.015);
    axle(cranks,alloy,s*.159,0,s*.14,.011,.108);
    const pedal=y?0xfc2042:alloy,platform=group(cranks,s*.17,0,s*.14);
    platforms.push(platform);
    // The contact origin is at the top of the pedal pins. Keeping it under
    // the frame also carries the shoes with the bike during a whip.
    pedals.push(group(platform,0,.013,0));
    for(const d of sides) {
      box(platform,pedal,0,0,d*.053,.106,.018,.012);
      box(platform,pedal,d*.05,0,0,.012,.018,.104);
      box(platform,pedal,d*.016,0,0,.009,.013,.1).rotation.y=.35*d;
      for(let n=-1;n<=1;n++) box(platform,steel,n*.042,0,d*.053,.006,.026,.006);
    }
    finish(platform);
  }
  finish(cranks);
  function setCrank(phase) {
    cranks.rotation.x=-phase;
    for(const platform of platforms)platform.rotation.x=phase;
    animateChain(phase);
  }
  return {bike,fork,wheels,cranks,setCrank,pedals};
}
