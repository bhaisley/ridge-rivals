import * as T from 'three';
import {alpine,greenery,trails,ramp} from './terrain.mjs';
import {puppy} from './puppies.mjs';
import {createRider} from './riders.mjs';
import {center,base,bank,height,pitch,heading,LANE,clamp} from './race.mjs';
import {mesh,vec,canvasTexture} from './shapes.mjs';
import {park} from './park.mjs';

function puffMap() {
  return canvasTexture(64,64,(c)=>{
    const g=c.createRadialGradient(32,32,1,32,32,31);
    g.addColorStop(0,'white');g.addColorStop(.42,'#fff9');g.addColorStop(1,'#fff0');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
}
function dustCloud(scene,map) {
  const count=100,positions=new Float32Array(count*3),geometry=new T.BufferGeometry();
  const attr=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',attr);
  const dust=new T.Points(geometry,new T.PointsMaterial({color:0xffda9c,map,size:.74,opacity:.39,transparent:true,depthWrite:false}));
  dust.frustumCulled=false;scene.add(dust);
  const life=new Float32Array(count);let cursor=0,counter=0;
  return (r,x,y,dt,on)=>{
    dust.visible=on;
    if(!on) {life.fill(0);return;}
    if(!r.air && r.speed>3)counter+=dt*(r.speed*3.2+240*r.impact+Math.abs(r.steer)*37);
    while(counter>=1) {
      counter--;const i=cursor;cursor=(cursor+1)%count;
      life[i]=.54+Math.random()*.33;
      attr.setXYZ(i,x+(Math.random()-.5)*.48-Math.sin(heading(r.s))*.62,y+.22,-r.s+.62);
    }
    for(let i=0;i<count;i++) {
      life[i]-=dt;
      if(life[i]<=0) positions[3*i+1]=-200;
      else {positions[3*i]+=(i%7-3)*dt*.5;positions[3*i+1]+=(.82+i%3*.47)*dt;positions[3*i+2]+=dt*.72;}
    }
    attr.needsUpdate=true;
  };
}

export function createView(canvas) {
  const scene=new T.Scene(),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setClearColor(0x98d7fb);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.info.autoReset=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sun=new T.DirectionalLight(0xffe7bc,2.22);
  sun.castShadow=true;
  const shadow=sun.shadow;
  shadow.mapSize.set(2048,2048);shadow.normalBias=.035;shadow.bias=-.00022;
  Object.assign(shadow.camera,{near:.5,far:150,top:34,bottom:-34,left:-34,right:34});
  shadow.camera.updateProjectionMatrix();
  scene.add(new T.HemisphereLight(0xd2efff,0xffd6aa,1.68),sun,sun.target);
  scene.fog=new T.FogExp2(0xb6e0f3,.0062);
  const skyline=alpine(scene);
  trails(scene);greenery(scene);
  const props=park(scene),models={Preston:createRider(scene,'Preston'),Yuki:createRider(scene,'Yuki')};
  const dogs=[puppy(scene,true),puppy(scene,false)];
  const cameras=[0,1].map(()=>new T.PerspectiveCamera(56,1,.08,1200));
  const puff=puffMap(),dust=[dustCloud(scene,puff),dustCloud(scene,puff)];
  const blobs=Array.from({length:4},()=>mesh(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:puff,color:0x311927,opacity:.5,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4
  })));
  const anchor=vec(),aim=vec(),focus=vec(),temp=vec(),sunOffset=vec(-37,42,23);
  let w=0,h=0,ratio=0,quality='high',still=false;
  function size() {
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const scale=Math.min(devicePixelRatio,quality==='high'?1.6:1,Math.sqrt((quality==='high'?2850000:1280000)/Math.max(1,width*height)));
    if(width===w && height===h && scale===ratio)return;
    w=width;h=height;ratio=scale;renderer.setPixelRatio(scale);renderer.setSize(w,h,false);
  }
  function draw(riders,phase,solo,time,dt,meet=false) {
    const paused=phase==='paused'||phase==='results'||phase==='swap';
    if(paused && still && w===canvas.clientWidth && h===canvas.clientHeight)return;
    still=paused;size();
    const lobby=phase==='lobby',split=!lobby&&!solo,stacked=split && w<h;
    const t=reduced?0:time;
    renderer.info.reset();
    const s0=lobby?0:riders[0].s;
    props(time,s0,lobby);
    for(let i=0;i<2;i++) {
      const r=riders[i],model=models[r.name],g=model.root,dog=dogs[i];
      const s=lobby?0:r.s;
      const x= lobby?LANE+(r.name==='Preston'?-1.01:1.01):center(s)+LANE*r.lane+r.x;
      const y=lobby?base(0)+.004:height(s,r.x)+.006;
      const slope=lobby?.09:Math.atan(Math.tan(pitch(s,r.x))*Math.cos(heading(s)));
      g.position.set(x,y,-s);
      g.rotation.set(slope,lobby?(r.name==='Preston'?4.01:2.29):-heading(s)-r.vx*.033,-r.lean,'YXZ');
      model.pose(r,t,lobby);
      const b=blobs[i];
      b.position.set(x,base(s)+bank(s,r.x)+ramp(s)+.047,-s);
      b.scale.set(.85,2.43,1);b.rotation.set(-Math.PI/2+(lobby?-.135:slope),lobby?g.rotation.y: -heading(s),0,'YXZ');
      b.material.opacity=r.air?.19:.62;
      dust[i](r,x,y,dt,!lobby&&!reduced);
      const pupX=LANE+(i?1:-1)*.335;
      dog.root.visible=lobby;dog.root.position.set(pupX,base(-.86)+.012,.86);
      dog.root.scale.setScalar(i?.9:.96);dog.pose(t);
      const db=blobs[i+2];db.visible=lobby;db.rotation.x=-Math.PI/2-.1;
      db.position.set(pupX,base(-.86)+.028,.86);db.scale.set(.82,.96,1);
    }
    const mid=lobby?0:split?(s0+riders[1].s)/2:s0;
    focus.set(center(mid)+(lobby?LANE:0),base(mid),-mid-(lobby?0:11));
    sun.target.position.copy(focus);sun.position.copy(focus).add(sunOffset);
    const radius=lobby?10:split?clamp(Math.abs(s0-riders[1].s)*.55+21,31,68):29;
    if(Math.abs(shadow.camera.right-radius)>1) {
      Object.assign(shadow.camera,{top:radius,bottom:-radius,left:-radius,right:radius});
      shadow.camera.updateProjectionMatrix();
    }
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    renderer.setScissorTest(true);
    for(let i=0;i<(split?2:1);i++) {
      const camera=cameras[i],r=riders[i],s=r.s;
      const width=split&&!stacked?w/2:w,heightPx=stacked?h/2:h;
      const left=stacked?0:i*width,bottom=stacked?(1-i)*heightPx:0;
      renderer.setViewport(left,bottom,width,heightPx);renderer.setScissor(left,bottom,width,heightPx);
      camera.clearViewOffset();camera.aspect=width/heightPx;
      if(lobby) {
        const small=w<740||w/h<1.07;
        const distance=meet?Math.max(2.42,.86+2.36/(w/h)):small?Math.max(7.48,4.85/(w/h)):4.93+Math.max(0,1.6-w/h)*2.55;
        camera.fov=36;
        camera.position.set(LANE+.13*Math.sin(t*.36),meet?1.31:2.15,distance);
        camera.lookAt(LANE,meet?1.29:1.58,meet?.8:0);
        camera.setViewOffset(w,h,meet?0:small?0:-w*.205,meet?-h*.03:small?h*.282:0,w,h);
      } else {
        const air=Math.sin(Math.PI*r.air);
        const swing=reduced?0:air*air;
        const theta=heading(s)*.31+heading(s+4)*.44+heading(s+9)*.25;
        const wide=solo && camera.aspect>1.24;
        const gate=clamp(1-s/11)**2;
        const side=r.lane*(1.12+swing*2.65+(wide?.81:0)*(1-swing))*(1-.89*gate);
        const model=models[r.name],size=model.size;
        const distance=(4.52-.95*swing+(camera.aspect<1?.46:0))*size+gate*2.21;
        const behind=distance*Math.cos(theta),cross=distance*Math.sin(theta);
        const x=center(s)+r.lane*LANE+r.x,y=height(s,r.x);
        const groundBehind=base(s-behind)+ramp(s-behind);
        anchor.set(x-cross+side*Math.cos(theta),Math.max(y+(2.42-.35*air)*size,groundBehind+1.78*size),-s+behind+side*Math.sin(theta));
        aim.set(x+Math.sin(theta)*1.8-r.lane*(wide?1.41:.33),y+size*(1.18-.17*air)+gate*.54,-s-Math.cos(theta)*1.8);
        if(swing)aim.lerp(temp.set(x,y+.91*size,-s),swing);
        const factor=reduced?1:1-Math.exp(-dt*16);
        if(phase==='countdown'||dt===0||camera.position.distanceTo(anchor)>7)camera.position.copy(anchor);
        else camera.position.lerp(anchor,factor);
        camera.fov=(camera.aspect<1?60:54)+(reduced?0:r.boost*1.35)-swing*4;
        camera.lookAt(aim);
      }
      camera.updateProjectionMatrix();
      skyline.position.set(camera.position.x*.68,(lobby?0:base(s))*.69,camera.position.z*.82);
      renderer.render(scene,camera);
    }
  }
  return {draw,setQuality(value) {quality=value;},stats(){
    const {render,memory}=renderer.info;
    return {quality,dpr:ratio,calls:render.calls,triangles:render.triangles,textures:memory.textures,geometries:memory.geometries};
  }, dispose(){
    const used=new Set();
    scene.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      if(o.geometry)used.add(o.geometry);
      if(o.material){used.add(o.material);if(o.material.map)used.add(o.material.map);}
    });
    used.forEach(x=>x.dispose());shadow.dispose();renderer.dispose();
  }};
}
