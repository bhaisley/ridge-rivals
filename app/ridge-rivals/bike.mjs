import * as T from 'three';
import {connect,group,mesh,shapes,vec} from './shapes.mjs';

const tau=2*Math.PI;
const black=0x0f131c, carbon=0x232936, rubber=0x18191d, steel=0xc3cbd5, alloy=0x667481;
const sides=[-1,1];

// All coordinates use the unscaled bike. The rider rig sets the wheelbase and
// frame size together, with the forward axle at -Z and the drivetrain on +X.
export function bicycle(root,k,y) {
  const {box,ball,tube,ring,bake}=shapes();
  const bike=group(root,0,.83,-.42),frame=group(bike,0,-.83,.42);
  const fork=group(root,0,.83,-.42),bars=group(fork,0,-.83,.42);
  const wheels=[],paint=k.frame;
  const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.35,roughness:.32});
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

  // Continuous rounded casing. Staggered shoulder blocks follow its curvature,
  // letting the wheel read as a tire even without motion blur at low speeds.
  for (const dir of sides) {
    const wheel=group(dir<0?bars:frame,0,.375,dir*.59),tire=group(wheel);
    wheels.push(wheel);
    shell(tire,rubber,[[-.016,.282],[-.033,.298],[-.038,.324],[-.037,.344],
      [-.029,.36],[-.016,.368],[0,.369],[.016,.368],[.029,.36],[.037,.344],
      [.038,.324],[.033,.298],[.016,.282]]);
    for(let i=0;i<56;i++) {
      const a=tau*i/56,side=i%2?1:-1;
      const block=(s,angle,x,r,w,h,d,tilt,skew)=>{
        const m=box(tire,0x29292c,s*x,r*Math.cos(angle),r*Math.sin(angle),w,h,d);
        m.rotation.set(angle,s*skew,-s*tilt,'XZY');
      };
      block(side,a,.006,.369,.036,.012,.019,.08,.28);
      for(const s of sides) block(s,a+s*.031,.028,.36,.021,.012,.025,.62,.14);
    }
    finish(tire,tread);
    shell(wheel,carbon,[[-.02,.285],[-.021,.275],[-.012,.263],[.012,.263],[.021,.275],[.02,.285]]);
    for(const s of sides) {
      hoop(wheel,alloy,s*.021,0,0,.28,.0018,48);
      axle(wheel,carbon,s*.036,0,0,.032,.008);
      for (let i=0;i<2;i++) {
        const angle=i*Math.PI+.35;
        const decal=new T.TorusGeometry(.314,.004,4,10,.32);
        decal.rotateZ(angle).rotateY(Math.PI/2).translate(s*.037,0,0);
        part(wheel,0xe4b966,decal);
        for(let j=0;j<3;j++){
          const a=angle+.37+j*.028;
          box(wheel,0xfbf2d4,s*.038,.314*Math.sin(a),-.314*Math.cos(a),.003,.005,.015).rotation.x=a;
        }
      }
    }
    // Alternating spoke flanges and a six-arm ventilated rotor on the left.
    for(let i=0;i<24;i++){
      const a=tau*i/24,b=a+(i%4<2?.56:-.56);
      tube(wheel,0x515762,[i%2?.037:-.037,.026*Math.cos(b),.026*Math.sin(b)],
        [0,.265*Math.cos(a),.265*Math.sin(a)],.0019);
      if(i%4===0) tube(wheel,alloy,[-.047,.019*Math.cos(b),.019*Math.sin(b)],
        [-.047,.094*Math.cos(a),.094*Math.sin(a)],.006);
    }
    axle(wheel,carbon,0,0,0,.019,.16);
    hoop(wheel,steel,-.047,0,0,.095,.006);
    hoop(wheel,alloy,-.047,0,0,.083,.003);
    if(dir>0) for(let i=0;i<7;i++){
      const x=.043+i*.007,r=.095-i*.009;
      hoop(wheel,i%2?alloy:steel,x,0,0,r,.0038,24);
      if(i%3===0) axle(wheel,0x454d57,x,0,0,r-.003,.004);
    }
    finish(wheel);
  }

  // Hydroformed main triangle, sloping top tube and a recessed seat post.
  const bb=[0,.36,.115],seat=[0,.713,.215],neck=[0,.806,-.397];
  taper(frame,paint,bb,seat,.036,.028);
  taper(frame,paint,bb,[0,.69,-.443],.046,.056);
  taper(frame,paint,neck,[0,.68,-.44],.047,.055);
  taper(frame,paint,[0,.778,-.398],[0,.627,.19],.039,.026);
  taper(frame,black,seat,[0,.81,.242],.018);
  taper(frame,carbon,[0,.703,.212],[0,.724,.218],.032);
  axle(frame,paint,0,.36,.115,.045,.14);
  // Diagonal paint bands follow the down tube, with a slim chainstay guard.
  const downTube=t=>[0,.36+.33*t,.115-.558*t];
  for(let i=0;i<3;i++) {
    const t=.62+i*.053;
    taper(frame,i===2?k.trim:y?steel:carbon,downTube(t),downTube(t+.026),.047+.01*t);
  }
  for(const s of sides) {
    tube(frame,alloy,[s*.028,.786,.238],[s*.028,.826,.109],.006);
    tube(frame,alloy,[s*.028,.786,.238],[s*.053,.839,.302],.006);
  }
  ball(frame,black,0,.833,.241,.095,.028,.121);
  ball(frame,carbon,0,.831,.133,.047,.024,.102);
  for(const s of sides) {
    const axlePt=[s*.098,.375,.59];
    taper(frame,paint,axlePt,[s*.067,.378,.13],.014,.024);
    taper(frame,paint,axlePt,[s*.058,y?.635:.558,.195],.014,.019);
    axle(frame,paint,s*.097,.375,.59,.027,.025);
    axle(frame,carbon,s*.112,.375,.59,.017,.011);
    axle(frame,steel,s*.119,.375,.59,.008,.006);
    if(!y) {
      taper(frame,carbon,[s*.058,.558,.195],[s*.043,.603,.091],.025,.017);
      axle(frame,steel,s*.074,.558,.195,.015,.009);
      axle(frame,carbon,s*.046,.38,.148,.033,.062);
      axle(frame,steel,s*.081,.38,.148,.015,.006);
    }
  }
  tube(frame,carbon,[.086,.378,.407],[.073,.378,.231],.022);
  if(!y) {
    // A real helical spring wraps a damper, between the rocker and down tube.
    const a=vec(0,.604,.092),b=vec(0,.48,-.076);
    const axis=b.clone().sub(a).normalize(),normal=vec(1,0,0).cross(axis);
    const coil=[];
    for(let i=0;i<=70;i++){
      const angle=i/10*tau;
      const point=a.clone().lerp(b,.13+.68*i/70).addScaledVector(normal,.031*Math.cos(angle));
      point.x=.031*Math.sin(angle);
      coil.push(point);
    }
    part(frame,0x485564,new T.TubeGeometry(new T.CatmullRomCurve3(coil),70,.006,5,false));
    tube(frame,black,a.toArray(),b.toArray(),.02);
    for(const p of [a,b]) axle(frame,steel,0,p.y,p.z,.015,.11);
  }
  // Brake calipers and a two-pulley derailleur with the chain under tension.
  box(frame,carbon,-.055,.447,.526,.04,.062,.044).rotation.x=-.37;
  const chainX=.09;
  tube(frame,carbon,[.109,.375,.59],[.109,.283,.645],.016);
  tube(frame,alloy,[.109,.283,.645],[.109,.208,.548],.013);
  for(const [z,h] of [[.645,.283],[.548,.208]]) {
    axle(frame,carbon,chainX,h,z,.026,.016);
    axle(frame,steel,.113,h,z,.009,.005);
  }
  const chain=[[.36+.09,.115],[.375+.047,.59],[.388,.64],[.271,.67],[.183,.548],[.27,.115]];
  for(let i=1;i<chain.length;i++) tube(frame,0x6c737b,[chainX,...chain[i-1]],[chainX,...chain[i]],.006);

  // Fork, bridge, seals, crown and aluminium stanchions. Keep the grip centres
  // aligned with the independent hand targets while the front assembly spins.
  for(const s of sides) {
    const leg=h=>[s*.083,h,-.59+(h-.375)*.435];
    taper(bars,steel,leg(.58),leg(.81),.022);
    taper(bars,black,leg(.375),leg(.638),.027,.033);
    taper(bars,carbon,leg(.624),leg(.645),.036);
    taper(bars,k.trim,leg(.537),leg(.547),.033);
    taper(bars,alloy,leg(.43),leg(.498),.03,.031);
    axle(bars,black,s*.084,.375,-.59,.031,.054);
    axle(bars,steel,s*.114,.375,-.59,.014,.008);
    taper(bars,0x2088d4,leg(.797),leg(.825),.023);
    curve(bars,black,[[0,.951,-.441],[s*.128,.951,-.441],[s*.237,.969,-.427],[s*.449,.98,-.394]],.016);
    const grip=x=>[s*x,.98+(x-.45)*.052,-.394+(x-.45)*.151];
    taper(bars,rubber,grip(.323),grip(.449),.025);
    taper(bars,alloy,grip(.312),grip(.325),.027);
    taper(bars,k.trim,grip(.442),grip(.453),.026);
    box(bars,carbon,s*.283,.963,-.443,.042,.039,.072);
    curve(bars,alloy,[[s*.284,.967,-.467],[s*.31,.953,-.486],[s*.372,.948,-.483],[s*.39,.957,-.477]],.008,8);
    curve(bars,black,[[s*.286,.963,-.468],[s*.193,.899,-.588],[-s*.048,.773,-.573],
      [-s*.065,.699,-.492],[-s*.043,.619,-.332]],.004,18);
  }
  curve(bars,black,[[-.083,.617,-.49],[-.069,.738,-.51],[0,.774,-.52],[.069,.738,-.51],[.083,.617,-.49]],.018);
  tube(bars,carbon,[-.093,.798,-.405],[.093,.798,-.405],.035);
  taper(bars,black,[0,.801,-.405],[0,.94,-.353],.03);
  taper(bars,carbon,[0,.94,-.353],[0,.951,-.441],.033,.03);
  axle(bars,black,0,.951,-.441,.029,.076);
  box(bars,carbon,-.051,.457,-.549,.043,.055,.046).rotation.x=.33;
  curve(bars,black,[[-.274,.958,-.46],[-.176,.87,-.575],[-.111,.686,-.509],[-.086,.46,-.552]],.004);
  finish(frame);finish(bars);

  const cranks=group(frame,0,.36,.115);
  axle(cranks,black,0,0,0,.028,.24);
  hoop(cranks,alloy,chainX,0,0,.092,.007);
  for(let i=0;i<5;i++) {
    const a=tau*i/5;
    tube(cranks,carbon,[chainX,0,0],[chainX,.09*Math.cos(a),.09*Math.sin(a)],.012);
  }
  for(const s of sides) {
    taper(cranks,carbon,[s*.116,0,0],[s*.118,0,s*.14],.021,.015);
    axle(cranks,alloy,s*.159,0,s*.14,.011,.108);
    const pedal=y?0xf03248:alloy;
    for(const d of sides) {
      box(cranks,pedal,s*.17,0,s*.14+d*.049,.106,.017,.012);
      box(cranks,pedal,s*.17+d*.049,0,s*.14,.011,.017,.09);
      for(let n=-1;n<=1;n++) box(cranks,steel,s*.17+n*.04,0,s*.14+d*.049,.006,.026,.006);
    }
  }
  finish(cranks);
  return {bike,fork,wheels,cranks};
}
