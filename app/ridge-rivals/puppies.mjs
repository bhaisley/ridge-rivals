import * as T from 'three';
import {canvasTexture,group,mesh,rng,shapes} from './shapes.mjs';
import {mix,smooth} from './race.mjs';

const cream=new T.Color(0xfff8e7),milk=new T.Color(0xfffdf6),peach=new T.Color(0xf7c08c);
const eyeShadow=new T.Color(0x683d2c),mink=new T.Color(0x683d2c);
const style={
  Shuki:{coat:0xf1b56b,collar:0x085dff,blaze:.031,phase:0,yaw:.91},
  Taco:{coat:0xe69a48,collar:0xff1733,blaze:.011,phase:2.4,yaw:-.44}
};

// Horizontal profiles describe the full silhouette from the white bib
// through the nape and haunches. Interpolate between them for soft contours.
function section(rows,t){
  const n=rows.length-1,i=Math.min(n-1,Math.floor(t*n)),f=t*n-i;
  return rows[i].map((b,k)=>{
    const a=rows[Math.max(i-1,0)][k],c=rows[i+1][k],d=rows[Math.min(i+2,n)][k];
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
  });
}

function coatGrain(){
  const random=rng(5912);
  return canvasTexture(512,512,c=>{
    c.fillStyle='#f1f1f1';c.fillRect(0,0,512,512);
    for(let i=0;i<37000;i++){
      const x=random()*512,y=random()*512;
      c.strokeStyle=i%3?'#ffffffaa':'#9c80602a';
      c.lineWidth=.28+random()*.78;
      const tilt=Math.sin((x-256)*Math.PI/256)*2.7+random()*3-1.5;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+tilt,y+5+random()*10);c.stroke();
    }
  });
}

// Smooth profile skins follow each articulated part. Fur stays on the
// surface so it remains stable in wide shots and close-ups.
function skin(parent,mat,rows,paint,detail=32){
  const p=[],uv=[],cols=[],idx=[],n=detail,m=(rows.length-1)*3;
  const random=rng(7925+detail),tint=new T.Color();
  for(let j=0;j<=m;j++) {
    const row=section(rows,j/m);
    const [y,w,back,front]=row;
    for(let i=0;i<=n;i++){
      const a=(i/n-.5)*Math.PI*2,u=Math.sin(a),f=Math.cos(a);
      const point=[w*u,y,mix(back,front,(1+f)*.5)];
      paint(tint,point,row,u,f,j/m);
      p.push(...point);uv.push(i/n,j/m);
      tint.multiplyScalar(.99+random()*.045).toArray(cols,cols.length);
      if(i<n&&j<m) {
        const k=j*(n+1)+i;
        idx.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  const surface=mesh(parent,geo,mat);surface.castShadow=surface.receiveShadow=true;
  return surface;
}

function ears(head,d,tan,mat) {
  const pivot=group(head,d*.107,.068,-.047);
  const inner=new T.Color(0xbb7166),light=new T.Color(0xffdfbf);
  skin(pivot,mat,[
    [-.057,.025,-.03,.03],[-.01,.074,-.052,.046],[.044,.088,-.058,.047],
    [.099,.077,-.046,.043],[.173,.054,-.034,.033],[.213,.033,-.021,.023],
    [.23,.018,-.012,.012],[.237,.001,-.001,.001]
  ],(c,p,row,u,f,t)=>{
    const opening=smooth((f-.36)*2.1)*smooth((t-.11)*6)*smooth((.87-t)*5.5);
    p[2]-=opening*.048*(1-t*.46);
    p[0]+=d*.046*t;
    c.copy(tan).lerp(light,smooth((f-.12)*3)*smooth((.96-t)*7))
      .lerp(inner,opening*(1-t*.32));
  },40);
  return pivot;
}

// A softly tapered snout and brow form one surface. The eyes and smile
// follow the same shape so the edges stay tucked into the coat in profile.
const faceRows=[
  [-.162,.002,-.01,.023,.01,.052],[-.146,.055,-.071,.093,.052,.054],
  [-.128,.096,-.115,.116,.088,.059],[-.11,.11,-.131,.126,.104,.063],
  [-.084,.133,-.149,.133,.127,.066],[-.05,.149,-.15,.14,.118,.058],
  [-.014,.159,-.151,.142,.048,.049],[.015,.158,-.151,.144,.017,.044],
  [.052,.153,-.148,.143,.003,.04],[.089,.141,-.127,.137,0,.04],
  [.126,.114,-.1,.113,0,.04],[.151,.08,-.065,.084,0,.04],
  [.165,.044,-.033,.053,0,.04],[.171,.001,.009,.011,0,.04]
];
function profileZ(x,row,f) {
  const y=row[0],brow=Math.exp(-(((x-.071)/.036)**2+((y-.046)/.018)**2));
  const socket=Math.exp(-(((x-.071)/.031)**2+((y-.014)/.023)**2));
  const relief=row[4]*Math.exp(-.5*(x/row[5])**2)+.009*brow-.006*socket;
  return mix(row[2],row[3],(1+f)*.5)+Math.max(0,f)*relief;
}

function faceZ(x,y) {
  let lo=0,hi=1,row;
  for(let k=0;k<12;k++){
    const t=(lo+hi)*.5;
    row=section(faceRows,t);
    if(row[0]<y)lo=t;
    else hi=t;
  }
  return profileZ(x,row,Math.sqrt(Math.max(0,1-(x/row[1])**2)));
}
function faceGeometry(head,k,tan,mat) {
  skin(head,mat,faceRows,(c,p,row,u,f)=>{
    const x=Math.abs(p[0]),y=p[1];
    const mask=smooth(f*2),brow=Math.exp(-(((x-.074)/.037)**2+((y-.056)/.023)**2));
    const eye=((x-.072)/.046)**2+((y-.012)/.032)**2;
    const cheek=smooth((-.031-y+.019*Math.cos(24*x))/.044);
    const blaze=k.blaze*(1-.36*smooth((y-.06)/.081))+.072*smooth((.019-y)/.078);
    const softness=.014+.022*smooth((.013-y)/.034);
    const stripe=smooth((blaze-x)/softness+.5);
    c.copy(tan).lerp(peach,.12+.22*Math.abs(u));
    c.lerp(milk,Math.max(cheek,stripe*mask)).lerp(cream,brow*.73*mask);
    c.lerp(eyeShadow,mask*smooth((1.6-eye)*.67)*.68);
    p[2]=profileZ(x,row,f);
  },112);
}

// Two curved lids meet at tapered inner and outer corners. Their blink
// morph closes against the cheek instead of shrinking a protruding eyeball.
function eye(head,d,mat) {
  const pos=[],closed=[],colors=[],indices=[],n=36,m=22;
  const iris=new T.Color(0x533325),black=new T.Color(0x090910),tint=new T.Color();
  const lid=new T.Color(0x311e19),glint=new T.Color(0xfffdf4);
  for(let j=0;j<=m;j++){
    const v=j/m;
    for(let i=0;i<=n;i++){
      const u=i/n*2-1;
      const x=.072+d*u*.027;
      const arch=Math.pow(Math.max(0,1-u*u),.77);
      const base=.015+d*u*.004;
      const y=base+arch*mix(-.014,.019,v);
      const bulge=arch*Math.sin(v*Math.PI);
      const shut=base+.004*arch+(v-.5)*.003*arch;
      pos.push(d*x,y,faceZ(x,y)+.0016+.007*bulge);
      closed.push(d*x,shut,faceZ(x,shut)+.0018);
      const r=Math.hypot(u*.024,y-.017);
      const edge=Math.min(v,1-v)*arch;
      tint.copy(black).lerp(iris,smooth((r-.008)/.005)*smooth((.022-r)/.005)*(.84-.46*v));
      tint.lerp(lid,smooth((.085-edge)/.066));
      const highlight=(a,b,r)=>smooth(1.25-Math.hypot(u*.027-a,y-b)/r);
      tint.lerp(glint,Math.max(highlight(-.006,.022,.0045),highlight(.004,.012,.0024)*.46));
      tint.toArray(colors,colors.length);
      if(i<n&&j<m){
        const a=j*(n+1)+i;
        indices.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  g.morphAttributes.position=[new T.Float32BufferAttribute(closed,3)];
  return mesh(head,g,mat);
}

// Blend the light over adjoining shoulder and haunch surfaces, keeping
// a separate set of pivots available for small paw and wrist movements.
function shoulders(surface,offset) {
  const {position,normal}=surface.geometry.attributes;
  const n=new T.Vector3(),p=new T.Vector3(),joint=new T.Vector3();
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i);
    if(offset)p.add(offset);
    const {x,y,z}=p,d=Math.sign(x);
    const front=z>-.22;
    const uz=z-(front?.027:-.421);
    const dist=Math.hypot((Math.abs(x)-.087)/.102,uz/(front?.114:.14));
    const weight=smooth((1.17-dist)/.52)*smooth((y-.081)/.045)*smooth((.264-y)/.057);
    if(!weight)continue;
    n.fromBufferAttribute(normal,i);
    joint.set(x-d*.057,(y-.213)*.51,uz*.79+(front?.031:-.018)).normalize();
    n.lerp(joint,weight).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
  }
}

export function puppy(scene,shuki) {
  const k=shuki?style.Shuki:style.Taco,coat=new T.Color(k.coat);
  const {ball,tube,ring,bake}=shapes();
  const root=group(scene),chest=group(root,0,0,.087),body=group(chest),head=group(chest,0,.516,.048);
  const tongue=group(head,0,-.109,.236),tail=group(body,0,.248,-.552);
  const fur=new T.MeshStandardMaterial({map:coatGrain(),vertexColors:true,roughness:.96,side:T.DoubleSide});
  const shiny=new T.MeshStandardMaterial({vertexColors:true,roughness:.47});
  const iris=new T.MeshStandardMaterial({vertexColors:true,roughness:.68});
  body.rotation.y=k.yaw;
  root.rotation.x=-.124;
  const ear=[],eyes=[],feet=[];
  // One continuous skin wraps the back and white ruff. As the spine
  // curves into the neck, the cross sections align with the collar.
  const torso=skin(body,fur,[
    [.089,.002,-.21,-.206],[.105,.084,-.45,-.012],[.129,.121,-.504,.076],
    [.162,.147,-.543,.139],[.214,.167,-.579,.181],[.276,.171,-.562,.192],
    [.302,.158,-.513,.183],[.315,.153,-.44,.177],[.321,.15,-.31,.174],
    [.332,.148,-.165,.171],[.351,.141,-.121,.165],[.387,.132,-.106,.144],
    [.42,.121,-.094,.137],[.466,.081,-.071,.125],[.48,.003,-.002,.002]
  ],(c,p,row,u)=>{
    const [,y,z]=p;
    const rounded=smooth((.35-y)/.05);
    p[0]=row[1]*Math.sign(u)*Math.abs(u)**(1-.28*rounded);
    const ruff=smooth((z+.156+.034*Math.sin(p[0]*26))/.094);
    c.copy(coat).lerp(milk,Math.max(ruff,smooth((.216-y)/.088)));
    const shift=.026*smooth((y-.12)/.19)*smooth((z+.315)/.196);
    p[0]-=shift*Math.sin(k.yaw);
    p[2]+=shift*(Math.cos(k.yaw)-1);
    c.multiplyScalar(1-.14*smooth((y-.325)/.066));
  },72);
  shoulders(torso);
  // Rounded collar band follows the taper of the neck with warm brass trim.
  const webbing=new T.Color(k.collar);
  skin(chest,fur,[
    [.324,.147,-.133,.167],[.328,.154,-.138,.177],[.334,.155,-.139,.179],
    [.344,.153,-.136,.176],[.349,.15,-.131,.169],[.35,.14,-.125,.162]
  ],(c,p)=>{
    c.copy(webbing).multiplyScalar(p[1]>.327&&p[1]<.348?1.2:.82);
    p[1]-=.011*smooth(p[2]/.17);
  },56);
  ring(chest,0xf1b74b,0,.305,.188,.012,.0034,18);
  ball(chest,0xf8b630,0,.278,.197,.024,.027,.008);
  ball(chest,0x9e5816,0,.273,.205,.01,.009,.003);
  for(const d of [-1,0,1]) ball(chest,0x9e5816,d*.009,.284-(d?.003:0),.205,.003,.004,.003);
  bake(chest);
  ball(tail,k.coat,0,.012,-.039,.058,.059,.079);
  ball(tail,0xffebc6,0,.024,-.088,.046,.043,.045);
  bake(tail);
  for(const d of [-1,1]){
    for(const front of [true,false]){
      const leg=group(body,d*.087,.18,front?.027:-.421);
      if(front)feet.push(leg);
      const limb=skin(leg,fur,[
        [-.192,0,.016,.016],[-.189,.03,-.024,.067],[-.18,.048,-.04,.085],
        [-.165,.055,-.046,.092],[-.15,.051,-.045,.086],[-.137,.043,-.042,.065],
        [-.117,.039,-.04,.045],[-.093,.04,-.043,.042],[-.05,.053,front?-.054:-.098,.06],
        [.015,.057,front?-.076:-.111,.063],[.074,.053,-.071,.051],[.113,.003,-.005,.005]
      ],(c,p,row,u,f)=>{
        c.copy(milk).lerp(coat,smooth((p[1]+.067)/.076)*(front?0:.94));
        // Round the three toe lobes as a continuous part of each paw.
        const pad=smooth((f-.22)/.5)*smooth((-.118-p[1])/.032)*smooth((p[1]+.192)/.014);
        const crease=Math.exp(-(((Math.abs(u)-.366)/.13)**2))*pad;
        p[2]+=.006*pad-.009*crease;
        p[1]+=.003*pad-.004*crease;
        c.multiplyScalar(1-.28*crease);
      },44);
      shoulders(limb,leg.position);
    }
    ear.push(ears(head,d,coat,fur));
    eyes.push(eye(head,d,iris));
  }
  faceGeometry(head,k,coat,fur);
  const nose=group(head,0,-.063,.25);
  skin(nose,shiny,[
    [-.026,.004,.006,.019],[-.021,.014,-.007,.025],[-.012,.029,-.013,.031],
    [.004,.037,-.016,.032],[.015,.033,-.013,.024],[.022,.022,-.007,.021],[.023,.002,.002,.01]
  ],(c,p)=>c.set(0x151519).lerp(mink,smooth((p[1]-.011)/.03)*.23),32);
  for(const d of [-1,1]) {
    ball(nose,0x050407,d*.021,-.002,.028,.009,.005,.004).rotation.z=d*.48;
    for(let j=0;j<4;j++){
      const x=.041+.01*(j%2),y=-.071-Math.floor(j/2)*.009;
      ball(head,0xb49983,d*x,y,faceZ(x,y),.0016,.0016,.0016);
    }
  }
  bake(nose);
  // A curved mouth stays flush with both sides of the muzzle.
  const lips=[],indices=[];
  for(let i=0;i<=48;i++){
    const t=i/24-1,x=.086*t,q=Math.abs(t);
    const middle=-.107+.022*q*q*q-.002*Math.sin(q*4);
    const open=(shuki?.002:.00145)+(shuki?.012:.001)*smooth((.77-q)/.55);
    for(const sign of [-1,1]){
      const y=middle+sign*open;
      lips.push(x,y,faceZ(Math.abs(x),y)+.002);
    }
    if(i>0)indices.push(2*i-2,2*i,2*i-1,2*i-1,2*i,2*i+1);
  }
  const mouth=new T.BufferGeometry();
  mouth.setAttribute('position',new T.Float32BufferAttribute(lips,3));
  mouth.setIndex(indices);mouth.computeVertexNormals();
  mesh(head,mouth,new T.MeshStandardMaterial({color:shuki?0x341b1e:0x684033}));
  bake(head);
  ball(tongue,0xef7985,0,-.019,.003,.024,.031,.011);
  tube(tongue,0xba5265,[0,-.003,.014],[0,-.037,.014],.0012);
  bake(tongue);
  return {root,pose(t) {
    const f=t+k.phase,breath=Math.sin(f*3.44),sniff=Math.sin(f*7.75);
    const interest=smooth((Math.sin(f*.87)-.48)/.5);
    const tilt=(shuki?1:-1)*(.12*interest+.033*Math.cos(2.3*f));
    const blink=Math.max(0,1-Math.abs(((f+1.27)%(shuki?4.3:3.74))-.32)/.088);
    head.rotation.set(.118+.043*sniff,Math.sin(f*1.24)*.16+(shuki?.24:-.2),tilt);
    head.position.y=.506+.004*breath+.004*sniff;
    tongue.rotation.x=-.2+.095*sniff;
    tongue.scale.y=shuki?.83+sniff*.091+.12*interest:.1+interest*.49;
    tongue.visible=tongue.scale.y>.42;
    tail.rotation.y=.67*Math.sin(f*10)*(interest+.42);
    for(let i=0;i<2;i++) {
      const d=i?1:-1;
      eyes[i].morphTargetInfluences[0]=blink;
      const twitch=Math.max(0,Math.sin(f*1.38+i*1.87))**14;
      ear[i].rotation.set(-.08+twitch*.19,-d*.23,-d*(.33+.016*breath+.17*twitch));
      feet[i].rotation.x=(!shuki&&i===1?-.14:0)-.25*Math.max(0,Math.sin(.89*f+i*3.1))**18;
    }
  }};
}
