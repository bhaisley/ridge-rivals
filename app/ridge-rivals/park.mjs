import * as T from 'three';
import {group, shapes, mesh, canvasTexture, rng} from './shapes.mjs';
import {LANE, FINISH, JUMPS, HITS, SPEED_LINES, base, bank, center, heading, bend} from './race.mjs';
import {ramp, ground, sector, BRIDGE} from './terrain.mjs';

const ink='#102039', ice='#f7fff6', gold='#dcff26', mint='#00f4e3', orange='#ff571d';
const sides=[-1,1];
const landmarks=[
  [70,'SUMMIT PASS',mint],[167,'CEDAR CREEK',gold],[373,'SUNBURST MEADOW','#ffcd24'],
  [546,'COPPER BLUFF',orange],[879,'LAKE VILLAGE','#47ccff']
];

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
        word('JUDGED',250,111,103,446,ice);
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
    for(const [i,[,name,accent]] of landmarks.entries()) {
      tile('sector'+i,i%2*512,1536+Math.floor(i/2)*128,512,128,ink,()=>{
        c.fillStyle=accent;c.fillRect(0,0,512,7);c.fillRect(0,121,512,7);
        word('CORGI RIDGE   /   0'+(i+1),256,34,35,473,accent);
        word(name,256,86,64,487,ice);
      });
    }
    tile('boostJump',512,880,512,256,ink,()=>{
      c.fillStyle=mint;c.fillRect(0,0,512,60);
      word('SKILL JUMP',256,32,49,448,ink);
      word('BOOST',256,158,139,450,mint);
    });
    tile('boostDeck',512,1136,512,384,'#6f4430',()=>{
      for(let i=0;i<16;i++){
        c.fillStyle=i%2?'#bc7441':'#d09055';
        c.fillRect(0,i*24,512,21);
      }
      for(const x of [0,470]){
        c.fillStyle=ink;c.fillRect(x,0,42,384);
        for(let y=0;y<384;y+=32)poly(mint,x,y,x+42,y+16,x+42,y+32,x,y+16);
      }
      c.fillStyle=mint;c.fillRect(0,0,512,18);
    });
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
function surface(batch,print,s0,s1,lane,left,right,clearance=.025) {
  const rows=Math.round((s1-s0)*2),cols=16;
  const point=(i,j)=>{
    const x=left+(right-left)*i/cols,s=s0+(s1-s0)*j/rows;
    return [center(s)+lane*LANE+x,base(s)+bank(s,x)+ramp(s)+clearance,-s];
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
  const lines=[56,...JUMPS.map(s=>s+58)],span=164,count=6;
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

function balloons(scene,parts){
  const {box,tube,bake}=parts;
  const groupNode=sector(scene,390,568,307),all=[];
  const profile=[[.85,0],[1.3,1.5],[3.8,4.7],[4.8,7.1],[4.67,8.9],[3.92,10.4],[2.36,11.63],[.08,12.05]];
  for(const [s,x,h,palette] of [[447,27,14,[orange,ice,'#fcbd1e']],[499,-26,20,[mint,ice,ink]],[550,17,11,[gold,ice,'#b73751']]]){
    const g=group(groupNode,center(s)+x,base(s)+h,-s);
    const shell=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),24).toNonIndexed();
    const c=[];
    for(let i=0;i<shell.attributes.position.count;i++) {
      const panel=Math.floor(i/6);
      const color=panel%7===4?ice:palette[Math.floor(panel/7)%3];
      new T.Color(color).toArray(c,i*3);
    }
    shell.setAttribute('color',new T.Float32BufferAttribute(c,3));
    mesh(g,shell,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    box(g,'#674229',0,-1.83,0,1.46,1.24,1.31);
    for(const d of sides)for(const z of sides)tube(g,ink,[d*.6,-1.24,z*.51],[d*.63,.37,z*.55],.051);
    bake(g,false);all.push([g,g.position.y]);
  }
  const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return t=>{
    if(reduce)return;
    for(let i=0;i<all.length;i++)all[i][0].position.y=all[i][1]+.89*Math.sin(.23*t+i);
  };
}

export function park(scene) {
  const {map,tiles}=prints(),parts=shapes(),{box,bake,tube}=parts;
  const signs=new T.MeshBasicMaterial({map,side:T.DoubleSide});
  const wood=new T.MeshLambertMaterial({map,side:T.DoubleSide});
  const startLine=geometry(),midPost=group(scene),cables=group(scene);
  const lift=gondolas(scene,cables,parts),float=balloons(scene,parts);
  const sections=new Map();
  function area(s) {
    const id=Math.floor((s+8)/96),start=id*96-8;
    if(!sections.has(id)){
      const node=sector(scene,start,start+96,266);
      sections.set(id,{node,posts:group(node),decals:geometry(),deck:geometry()});
    }
    return sections.get(id);
  }
  function board(batch,key,x,y,z,w,h,angle=0,flip=false){
    const a=Math.cos(angle)*w/2,b=Math.sin(angle)*w/2;
    batch.quad([x-a,y-h/2,z+b],[x+a,y-h/2,z-b],[x+a,y+h/2,z-b],[x-a,y+h/2,z+b],
      flip?crop(tiles[key],1,0,0,1):tiles[key]);
  }
  function banner(s,x,bottom,style) {
    const {posts,decals}=area(s);
    const a=center(s)+x,d=Math.sign(x),h=4.1;
    tube(posts,ink,[a,bottom-.2,-s],[a,bottom+h,-s],.04);
    for(let j=0;j<9;j++){
      const row=t=>{
        const dx=.9-.31*t**7;
        return [[a,bottom+.8+t*3.3,-s],[a+dx*d,bottom+.8+t*3.3,-s-.3-.19*Math.sin(t*7)]];
      };
      const [p,q]=row(j/9),[r,t]=row((j+1)/9);
      decals.quad(p,q,t,r,crop(tiles['flag'+style],d<0?1:0,j/9,d<0?0:1,(j+1)/9));
    }
  }

  for(const s of [4,FINISH]) {
    const {posts:truss,decals}=area(s);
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
        board(decals,finish?'FINISH':'START',mark,y+5.22,-s+.43,LANE*2,1.67);
        for(const dx of [-3,0])surface(finish?decals:startLine,tiles.line,s-1,s,side,dx,dx+3);
        for(const delta of [-3,3,9]) banner(s+delta,side*7.47,ground(s+delta,side*7.47),finish?1:0);
      }
    }
    box(truss,ink,x,y+5.22,-s,15.15,1.79,.81);
    box(truss,accent,x,y+6.19,-s,15.4,.17,.92);
    box(truss,accent,x,y+4.29,-s,15.1,.1,.92);
  }

  for(const lane of sides) {
    for(const [s,x] of SPEED_LINES)surface(area(s).decals,tiles.boost,s-3,s+1,lane,x-.84,x+.84,.043);
    for(const {s:lip,flight,judged} of HITS){
      const {deck,posts,decals}=area(lip);
      const length=judged?13:9,i=JUMPS.indexOf(lip);
      surface(deck,judged?tiles.deck:tiles.boostDeck,lip-length,lip,lane,-3,3);
      if(judged)for(const d of [30,15]){
        const s=lip-d,x=lane*7.45,y=ground(s,x);
        box(posts,ink,center(s)+x,y+.73,-s,.14,1.75,.15);
        board(decals,'distance'+(d===30?0:1),center(s)+x,y+1.54,-s+.09,1.45,1.45,-heading(s));
      }
      const mark=lane*LANE+center(lip),top=ramp(lip)+1.08;
      board(decals,judged?'JUMP'+i:'boostJump',mark+lane*4.43,base(lip)+top,-lip+.18,2.04,1.18);
      box(posts,ink,mark+lane*4.43,base(lip)+top*.5,-lip,.17,top+1,.21);
      for(const t of judged?[-9,-5,flight,flight+5]:[-6,flight]) {
        const s=lip+t;
        banner(s,lane*7.59,base(s)+ramp(s)+bank(s,lane*3)-.05,judged?i:1);
        box(posts,ink,center(s)+lane*7.59,base(s)+ramp(s)*.5,-s,.09,ramp(s)+.85,.09);
      }
      for(const side of sides) {
        const x=lane*LANE+side*3;
        const pt=(s,t)=>[center(s)+x,base(s)+bank(s,3*side)-.41+t*(ramp(s)+.43),-s];
        for(const [a,b] of [[lip-length,lip+6],[lip+flight-9,lip+flight+length]]) {
          for(let s=a;s<b;s+=.5) {
            deck.quad(pt(s,0),pt(s+.5,0),pt(s+.5,1),pt(s,1),crop(tiles.deck,.2,0,.25,1));
          }
          for(let s=a;s<=b;s+=1.5) {
            const h=ramp(s);
            if(h>.15) box(posts,'#744529',center(s)+x+side*.05,base(s)+h*.5,-s,.16,h+.42,.16);
          }
        }
      }
    }
  }

  // Cedar Creek trestle. Both riding lines follow the exact bank contour.
  const [bridgeStart,bridgeEnd]=BRIDGE;
  const bridge=area(bridgeStart);
  for(let s=bridgeStart;s<bridgeEnd;s+=3) {
    const timber='#ae4023',dale='#582f21';
    for(const d of sides){
      const point=(p,h)=>[center(p)+d*9.4,base(p)+bank(p,d*3)+h,-p];
      surface(bridge.deck,crop(tiles.deck,.11,0,.89,.24),s,s+3,d,-3,3);
      box(bridge.posts,timber,...point(s,1.66),.32,4.28,.32);
      for(const y of [-.12,.87,3.7])tube(bridge.posts,y===.87?'#f7bc57':timber,point(s,y),point(s+3,y),.17);
      tube(bridge.posts,timber,point(s,s%2?.04:3.7),point(s+3,s%2?3.7:.04),.16);
      box(bridge.posts,dale,...point(s,-4),.48,8,.48);
    }
    for(let j=0;j<6;j++){
      const edge=(d,t)=>[center(t)+d*(LANE-3),base(t)+bank(t,-d*3)+.038,-t];
      const t=s+j*.5;
      bridge.deck.quad(edge(-1,t),edge(1,t),edge(1,t+.5),edge(-1,t+.5),crop(tiles.deck,.22,0,.5,.05));
    }
  }

  for(const d of sides) {
    for(let s=-4;s<FINISH+20;s+=3) {
      if(HITS.some(hit=>s>=hit.s-16 && s<hit.s+hit.flight+14)||s>=bridgeStart-2&&s<=bridgeEnd)continue;
      const {posts,decals}=area(s),x=d*7.01;
      const at=(p,h,inset=0)=>[center(p)+x-inset*d,ground(p,x)+h,-p];
      const fenced=s<19||s>FINISH-30||Math.abs(heading(s))>.48||s>855&&s<993;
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
  for(let s=29;s<FINISH-26;s+=5){
    if(Math.abs(bend(s))<.46||ramp(s)>0||s>=bridgeStart-3&&s<=bridgeEnd+3)continue;
    const d=-Math.sign(bend(s)),x=d*7.56,y=ground(s,x),{decals,posts}=area(s);
    board(decals,'turn',center(s)+x,y+1.75,-s+.18,2.12,1.06,-d*.66,d>0);
    box(posts,ink,center(s)+x,y+.88,-s,.13,2.03,.13);
    s+=18;
  }
  // Keep overhead signs high so the chase camera can glide below them.
  for(const [i,[s,,accent]] of landmarks.entries()){
    const {posts,decals}=area(s);
    const x=center(s),y=base(s);
    for(const d of sides){
      box(posts,'#825031',x+d*7.28,y+2.76,-s,.32,6.51,.32);
      box(posts,accent,x+d*7.28,y+1,-s,.48,1.93,.49);
      tube(posts,'#89482b',[x+d*7.28,y+3.13,-s],[x+d*5.72,y+5.56,-s],.14);
      board(decals,'sector'+i,x+d*LANE,y+5.34,-s+.26,5.55,1.38);
    }
    box(posts,'#754126',x,y+5.75,-s,15.28,.56,.43);
    box(posts,accent,x,y+6.04,-s,15.34,.12,.47);
  }
  const rand=rng(251);
  for(const d of sides){
    const {posts}=area(FINISH);
    // Finish village. Raised hands, family-colour flags and canvas tents.
    for(let j=0;j<19;j++) {
      const s=FINISH-21+j*.91,x=d*(8.8+rand()*.53),y=ground(s,x),px=center(s)+x;
      const coat=[orange,ice,mint,'#5d50bf',gold][j%5],skin=['#9a5a38','#ffcfad','#c37f4c'][j%3];
      const h=.9+rand()*.33;
      box(posts,coat,px,y+.93*h,-s,.35,.69*h,.48);
      box(posts,skin,px,y+1.42*h,-s,.31,.33,.3);
      box(posts,ink,px,y+1.59*h,-s,.33,.13,.33);
      box(posts,coat,px-d*.1,y+1.53*h,-s,.35,.052,.35);
      for(const sign of sides){
        box(posts,ink,px,y+.32*h,-s+sign*.12,.18,.76*h,.16);
        const up=1.06+rand()*.78;
        tube(posts,coat,[px,y+1.12*h,-s+sign*.18],[px-d*.22,y+up*h,-s+sign*.46],.072);
        box(posts,skin,px-d*.22,y+up*h,-s+sign*.46,.145,.15,.14);
      }
    }
    for(let j=0;j<3;j++){
      const s=FINISH-16+j*10,px=center(s)+d*14,y=ground(s,d*14),accent=[mint,orange,gold][j];
      for(const a of sides){
        for(const b of sides)box(posts,ink,px+2.5*a,y+.42,-s+2.5*b,.14,5.8,.14);
        box(posts,accent,px+1.45*a,y+3.61,-s,3.24,.17,6.1).rotation.z=-a*.36;
      }
      box(posts,ice,px,y+2.97,-s,5.95,.35,6);
    }
  }
  bake(midPost);bake(cables,false);
  const line=startLine.build(scene,signs);
  for(const {node,posts,deck,decals} of sections.values()){
    bake(posts);decals.build(node,signs);
    const woodwork=deck.build(node,wood);
    if(woodwork)woodwork.receiveShadow=true;
  }
  return function update(time,focusS,lobby) {
    lift(time);float(time);
    midPost.visible=!lobby;
    line.visible=!lobby;
  };
}
