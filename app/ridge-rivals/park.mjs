import * as T from 'three';
import {group, shapes, mesh, canvasTexture, rng} from './shapes.mjs';
import {LANE, FINISH, JUMPS, FLIGHT, SPEED_LINES, base, bank, center, heading} from './race.mjs';
import {ramp, ground} from './terrain.mjs';

const ink='#102039', ice='#f7fff6', gold='#dcff26', mint='#00f4e3', orange='#ff571d';
const sides=[-1,1];

// The printed signs share an atlas so distant race furniture stays cheap.
function prints() {
  const tiles={};
  const map=canvasTexture(2048,2048,(c,size)=>{
    function tile(id,x,y,w,h,bg,paint) {
      c.save();
      c.translate(x,y); c.beginPath();c.rect(0,0,w,h);c.clip();
      c.fillStyle=bg;c.fillRect(0,0,w,h);paint(w,h);c.restore();
      tiles[id]=[(x+2)/size,1-(y+h-2)/size,(x+w-2)/size,1-(y+2)/size];
    }
    function word(s,x,y,h,w,color) {
      c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
      c.font='italic 1000 '+h+'px "Arial Black",Arial,sans-serif';
      c.fillText(s,x,y,w);
    }
    function poly(color,...p) {
      c.fillStyle=color;c.beginPath();
      for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
      c.closePath();c.fill();
    }
    function checks(x,y,n,m,d,color) {
      c.fillStyle=color;
      for(let j=0;j<n;j++) for(let i=0;i<m;i++) if((i+j)%2) c.fillRect(x+i*d,y+j*d,d,d);
    }
    for(const [i,name] of ['START','FINISH'].entries()){
      tile(name,0,i*256,1024,256,ink,(w,h)=>{
        checks(0,0,8,32,32,ice);
        poly(i?orange:mint,132,h,210,0,905,0,827,h);
        poly(ink,155,h,233,0,882,0,804,h);
        word('CORGI RIDGE',514,51,48,442,i?orange:mint);
        word(name,512,156,154,522,ice);
        c.fillStyle=i?orange:mint;c.fillRect(0,0,w,11);c.fillRect(0,245,w,11);
      });
      tile('JUMP'+i,1024,i*256,512,256,ink,w=>{
        c.fillStyle=gold;c.fillRect(0,0,w,44);
        word('SPEED + STYLE',256,26,34,470,ink);
        word('JUMP',250,111,115,428,ice);
        word('0'+(i+1),256,207,106,400,gold);
      });
      tile('flag'+i,1536+i*256,0,256,1024,i?orange:gold,()=>{
        checks(0,0,4,8,32,ink);checks(0,896,4,8,32,ink);
        c.translate(132,512);c.rotate(-Math.PI/2);
        word('RIDGE',0,-47,111,703,ink);word('RIVALS',0,56,124,707,ink);
      });
      tile('distance'+i,1024+i*256,512,256,256,ink,()=>{
        word('JUMP',128,65,69,238,gold);
        word(i?'15':'30',110,173,168,182,ice);
        word('m',219,199,51,55,ice);
      });
    }
    tile('turn',1024,768,512,256,gold,()=>{
      for(let i=0;i<3;i++) {
        const x=i*167;
        poly(ink,x+10,15,x+98,15,x+175,128,x+98,241,x+10,241,x+87,128);
      }
    });
    tile('boost',0,512,512,1024,'#005269',(w,h)=>{
      c.fillStyle=mint;c.fillRect(0,0,w,18);c.fillRect(0,h-18,w,18);
      for(let i=0;i<3;i++) {
        const y=i*310+34;
        poly(mint,30,y+151,256,y,482,y+151,482,y+309,256,y+157,30,y+309);
        poly(ice,30,y+151,256,y,482,y+151,482,y+186,256,y+36,30,y+186);
      }
      c.fillStyle=mint;c.fillRect(0,0,20,h);c.fillRect(w-20,0,20,h);
    });
    tile('line',512,512,512,128,ink,()=>checks(0,0,4,16,32,ice));
    tile('name',512,640,512,128,ink,()=>{
      word('RIDGE',133,69,91,230,ice);word('RIVALS',376,69,91,248,gold);
    });
    tile('tape',512,768,512,64,ice,()=>{
      for(let i=-64;i<512;i+=128) poly(orange,i,64,i+64,64,i+96,0,i+32,0);
    });
    tile('deck',1024,1024,1024,1024,'#714428',(w,h)=>{
      const rand=rng(77);
      for(let y=0;y<h;y+=32) {
        c.fillStyle=['#bb7643','#c98853','#d79b63','#d7975c'][Math.floor(rand()*4)];
        c.fillRect(0,y,w,29);
        for(let j=0;j<185;j++){
          c.fillStyle=j%2?'#43251c29':'#fbe5c530';c.fillRect(rand()*w,y+rand()*28,rand()*118,.5+rand());
        }
        for(const x of [41,77,466,560,948,984]) {
          c.fillStyle='#492f28';c.beginPath();c.arc(x,y+14,3,0,Math.PI*2);c.fill();
        }
      }
      for(const x of [0,928]){
        c.fillStyle=ink;c.fillRect(x,0,96,h);
        for(let y=-32;y<h;y+=64)poly(gold,x,y,x+96,y+32,x+96,y+64,x,y+32);
      }
      c.fillStyle=gold;c.fillRect(0,0,w,21);
    });
  });
  return {tiles,map};
}

function geometry() {
  const pts=[],uv=[],indices=[];
  function quad(a,b,c,d,[x,y,u,v]) {
    const i=pts.length/3;
    pts.push(...a,...b,...c,...d);uv.push(x,y,u,y,u,v,x,v);
    indices.push(i,i+1,i+3,i+3,i+1,i+2);
  }
  function build(scene,material) {
    if(!pts.length)return;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    return mesh(scene,geo,material);
  }
  return {quad,build};
}
function crop([x,y,u,v],a,b,c,d) {
  return [x+(u-x)*a,y+(v-y)*b,x+(u-x)*c,y+(v-y)*d];
}
// Subdivide along the same half-metre stations as the dirt beneath each decal.
function surface(batch,print,s0,s1,lane,left,right) {
  const rows=Math.round((s1-s0)*2),cols=16;
  const point=(i,j)=>{
    const x=left+(right-left)*i/cols,s=s0+(s1-s0)*j/rows;
    return [center(s)+lane*LANE+x,base(s)+bank(s,x)+ramp(s)+.025,-s];
  };
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    batch.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),
      crop(print,i/cols,j/rows,(i+1)/cols,(j+1)/rows));
  }
}

function gondolas(scene,truss,parts) {
  const {box,tube,bake}=parts,car=new T.Group();
  box(car,ink,0,-2.06,0,2.32,1.96,1.67);
  box(car,orange,0,-2.84,0,2.52,.76,1.82);
  box(car,ice,0,-2.5,0,2.54,.14,1.84);
  box(car,orange,0,-1.13,0,2.46,.24,1.8);
  box(car,ink,0,-.95,0,2.2,.14,1.47);
  box(car,ink,0,-.45,0,.14,.97,.18);
  box(car,ink,0,0,0,.79,.18,.24);
  for(const d of sides) {
    box(car,'#375777',d*.56,-1.8,.849,.99,1.02,.043);
    box(car,'#98dffa',d*.56,-1.8,.89,.097,1.04,.018).rotation.z=-.4;
    box(car,ink,d*.86,-3.24,0,.14,.12,2.27);
  }
  const body=bake(car,false);
  const lines=[56,...JUMPS.map(s=>s+55)],span=164,count=6;
  const cars=new T.InstancedMesh(body.geometry,body.material,count*lines.length);
  cars.frustumCulled=false;
  scene.add(cars);
  const cable=(s,x)=>base(s)+19+x*.047+x*x*.001;
  for(const s of lines) {
    const point=x=>[center(s)+x,cable(s,x),-s];
    for(let x=-span/2;x<span/2;x+=4) tube(truss,ink,point(x),point(x+4),.05);
    for(const d of sides) {
      const offset=d*31,x=center(s)+offset,y=cable(s,offset);
      tube(truss,ink,[x,ground(s,offset)-2,-s-.97],[x,y,-s-.97],.29);
      box(truss,ink,x,y+.1,-s-.5,3.96,.29,1.56);
      for(const e of sides)tube(truss,ink,[x,y-2,-s-.97],[x+1.76*e,y,-s-.97],.11);
    }
  }
  const dummy=new T.Object3D();
  const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return time=>{
    for(let i=0;i<cars.count;i++) {
      const s=lines[Math.floor(i/count)],x=((i+.42)*span/count+(reduce?0:time*2.4))%span-span/2;
      dummy.position.set(center(s)+x,cable(s,x),-s);
      dummy.rotation.z=reduce?0:.023*Math.sin(i+time*1.6);
      dummy.updateMatrix();cars.setMatrixAt(i,dummy.matrix);
    }
    cars.instanceMatrix.needsUpdate=true;
  };
}

export function park(scene) {
  const {map,tiles}=prints(),parts=shapes(),{box,bake,tube}=parts;
  const signs=new T.MeshBasicMaterial({map,side:T.DoubleSide});
  const wood=new T.MeshLambertMaterial({map,side:T.DoubleSide});
  const decals=geometry(),deck=geometry(),flags=geometry(),startLine=geometry();
  const sidesOfJumps=geometry(),truss=group(scene),posts=group(scene),midPost=group(scene);
  const lift=gondolas(scene,truss,parts);
  function board(key,x,y,z,w,h,angle=0,flip=false){
    const a=Math.cos(angle)*w/2,b=Math.sin(angle)*w/2;
    decals.quad([x-a,y-h/2,z+b],[x+a,y-h/2,z-b],[x+a,y+h/2,z-b],[x-a,y+h/2,z+b],
      flip?crop(tiles[key],1,0,0,1):tiles[key]);
  }
  function banner(s,x,bottom,style) {
    const a=center(s)+x,d=Math.sign(x),h=4.1;
    tube(posts,ink,[a,bottom-.2,-s],[a,bottom+h,-s],.04);
    for(let j=0;j<9;j++){
      const row=t=>{
        const dx=.9-.31*t**7;
        return [[a,bottom+.8+t*3.3,-s],[a+dx*d,bottom+.8+t*3.3,-s-.3-.19*Math.sin(t*7)]];
      };
      const [p,q]=row(j/9),[r,t]=row((j+1)/9);
      flags.quad(p,q,t,r,crop(tiles['flag'+style],d<0?1:0,j/9,d<0?0:1,(j+1)/9));
    }
  }

  for(const s of [4,FINISH]) {
    const finish=s===FINISH,x=center(s),y=base(s),accent=finish?orange:mint;
    for(const side of [-1,0,1]){
      const g=side || finish?truss:midPost,px=x+2*LANE*side;
      box(g,ink,px,y+2.94,-s,.57,6.46,.8);
      box(g,accent,px,y+1.15,-s,.73,2.55,.96);
      box(g,ink,px,y+.55,-s,.77,.56,.99);
      for(let i=0;i<4;i++) box(g,gold,px,y+2.83+i*.39,-s+.413,.45,.17,.035);
      if(side) {
        tube(g,ink,[px,y+2.25,-s-.1],[px+side*2.2,y+5.9,-s-.1],.105);
        box(g,accent,px+side*1.04,y+5.59,-s,2.13,.55,.44);
        box(g,ink,px+side*1.04,y+5.98,-s,2.13,.3,.51);
        for(let i=0;i<4;i++)box(g,ice,px+side*(.38+i*.47),y+5.98,-s+.28,.31,.19,.13);
        const mark=x+side*LANE;
        board(finish?'FINISH':'START',mark,y+5.22,-s+.43,LANE*2,1.67);
        for(const dx of [-3,0])surface(finish?decals:startLine,tiles.line,s-1,s,side,dx,dx+3);
        for(const delta of [-3,3,9]) banner(s+delta,side*7.47,ground(s+delta,side*7.47),finish?1:0);
      }
    }
    box(truss,ink,x,y+5.22,-s,15.15,1.79,.81);
    box(truss,accent,x,y+6.19,-s,15.4,.17,.92);
    box(truss,accent,x,y+4.29,-s,15.1,.1,.92);
  }

  for(const lane of sides) {
    for(const [s,x] of SPEED_LINES)surface(decals,tiles.boost,s-3,s+1,lane,x-.84,x+.84);
    for(const [i,lip] of JUMPS.entries()){
      surface(deck,tiles.deck,lip-13,lip,lane,-3,3);
      for(const d of [30,15]){
        const s=lip-d,x=lane*7.45,y=ground(s,x);
        box(posts,ink,center(s)+x,y+.73,-s,.14,1.75,.15);
        board('distance'+(d===30?0:1),center(s)+x,y+1.54,-s+.09,1.45,1.45,-heading(s));
      }
      const mark=lane*LANE+center(lip);
      board('JUMP'+i,mark+lane*4.1,base(lip)+5.51,-lip+.18,2.04,1.18);
      box(posts,ink,mark+lane*4.1,base(lip)+2.98,-lip,.17,6.2,.21);
      for(const t of [-9,-5,0,FLIGHT,FLIGHT+5]) {
        const s=lip+t;
        banner(s,lane*7.47,base(s)+ramp(s)+bank(s,lane*3)-.05,i);
        box(posts,ink,center(s)+lane*7.47,base(s)+ramp(s)*.5,-s,.09,ramp(s)+.7,.09);
      }
      for(const side of sides) {
        const x=lane*LANE+side*3;
        const pt=(s,t)=>[center(s)+x,base(s)+bank(s,3*side)-.41+t*(ramp(s)+.43),-s];
        for(const [a,b] of [[lip-13,lip+5],[lip+FLIGHT-8,lip+FLIGHT+13]]) {
          for(let s=a;s<b;s+=.5) {
            sidesOfJumps.quad(pt(s,0),pt(s+.5,0),pt(s+.5,1),pt(s,1),crop(tiles.deck,.2,0,.25,1));
          }
          for(let s=a;s<=b;s+=1.5) {
            const h=ramp(s);
            if(h>.15) box(posts,'#744529',center(s)+x+side*.05,base(s)+h*.5,-s,.16,h+.42,.16);
          }
        }
      }
    }
  }
  for(const d of sides) {
    for(let s=-4;s<445;s+=3) {
      if(JUMPS.some(lip=>s>=lip-16 && s<lip+FLIGHT+14))continue;
      const x=d*7.01;
      const at=(p,h,inset=0)=>[center(p)+x-inset*d,ground(p,x)+h,-p];
      const fenced=s<19||s>402||Math.abs(heading(s))>.48;
      box(posts,'#834c30',...at(s,.42),.135,1.52,.135);
      box(posts,ice,...at(s,1.12),.143,.125,.143);
      if(fenced) {
        for(const h of [.39,.89]) tube(posts,'#aa6c40',at(s,h),at(s+3,h),.084);
        if(s%9===2)decals.quad(at(s,.29,.12),at(s+3,.29,.12),at(s+3,1.04,.12),at(s,1.04,.12),crop(tiles.name,d>0?1:0,0,d>0?0:1,1));
      } else {
        decals.quad(at(s,.79),at(s+3,.79),at(s+3,1),at(s,1),tiles.tape);
      }
      if(s%36===20) banner(s,x,ground(s,x),s%72===20?0:1);
    }
  }
  for(const [s,d] of [[48,1],[88,-1],[193,1],[242,-1],[281,1],[377,-1]]){
    const x=d*7.3,y=ground(s,x);
    box(posts,ink,center(s)+x,y+.88,-s,.13,2.03,.13);
    board('turn',center(s)+x,y+1.75,-s+.18,2.12,1.06,-d*.66,d>0);
  }
  bake(posts);bake(midPost);bake(truss);
  const line=startLine.build(scene,signs);
  flags.build(scene,signs);decals.build(scene,signs);
  deck.build(scene,wood).receiveShadow=true;
  sidesOfJumps.build(scene,wood).receiveShadow=true;
  return function update(time,focusS,lobby) {
    lift(time);
    midPost.visible=!lobby;
    line.visible=!lobby;
  };
}
