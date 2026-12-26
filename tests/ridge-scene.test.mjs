import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile,readdir} from 'node:fs/promises';
import {existsSync,statSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {advance,bank,base,center,EMPTY,FINISH,HITS,KICKS,kick,LANE,LIPS,newRun,stand,surface} from '../app/ridge-rivals/race.mjs';
import {forest} from '../app/ridge-rivals/forest.mjs';
import {ground,lakeEdge,lakeLevel,place,ramp} from '../app/ridge-rivals/course.mjs';
import {floor} from '../app/ridge-rivals/land.mjs';
import {GATES} from '../app/ridge-rivals/signs.mjs';
import {createAssets,decode} from '../app/ridge-rivals/render/assets.mjs';
import {BYTES} from '../app/ridge-rivals/render/line.mjs';

// The standalone copy keeps its published files in docs instead of public.
const app=new URL('../app/ridge-rivals/',import.meta.url);
const files=[new URL('../public/ridge-rivals/',import.meta.url),new URL('../docs/',import.meta.url)].find(u=>existsSync(u));
const pack=async name=>{const raw=gunzipSync(await readFile(new URL(name,files)));return decode(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));};

test('the ground you see is the surface the race rides on',()=>{
  for(let s=0;s<=FINISH;s+=1.5)for(const lane of [-1,1])for(let x=-2.9;x<=2.9;x+=.58){
    const seen=ground(s,lane*LANE+x),ridden=base(s)+bank(s,x);
    assert.ok(Math.abs(seen-ridden)<.05,`metre ${s}, ${x.toFixed(2)} m across the ${lane<0?'left':'right'} lane: ${(seen-ridden).toFixed(3)} m apart`);
  }
  assert.equal(ramp,surface);
  assert.ok(HITS.every(h=>ramp(h.s-.01)>h.height*.9),'every jump has its ramp');
});

test('dirt kickers are drawn where wheels feel them',()=>{
  // The lanes are drawn as flat triangles between points every 0.5 m along and 0.375 m across.
  const drawn=(s,X)=>{
    const lane=X<0?-1:1,x=X-lane*LANE,a=Math.floor(s*2)/2,b=Math.floor((x+3)/.375)*.375-3,u=(s-a)*2,v=(x-b)/.375,at=(i,k)=>floor(a+i*.5,lane*LANE+b+k*.375);
    return (at(0,0)*(1-v)+at(0,1)*v)*(1-u)+(at(1,0)*(1-v)+at(1,1)*v)*u;
  };
  for(const h of KICKS){
    assert.ok(kick(h.s-.01)>h.height*.98,'it has a lip');assert.equal(kick(h.s,3),0,'and ends beside the trail');
    for(let s=h.s-h.ramp-1;s<h.s+h.flight+h.ramp+1;s+=.13)for(const lane of [-1,1])for(let x=-2.47;x<=2.48;x+=.19){
      const gap=drawn(s,lane*LANE+x)-stand({s,x,air:0});assert.ok(Math.abs(gap)<.035,`metre ${s.toFixed(2)}, ${x.toFixed(2)} m across: ${gap.toFixed(3)} m apart`);
    }
  }
});

test('no tree stands in the open water of the lake',()=>{
  for(const t of forest())if(t.x<0&&t.s>860&&t.s<1035&&lakeEdge(t.s,t.x)<1.1)assert.ok(t.y>lakeLevel()-.6,`${t.kind} at ${t.s.toFixed(0)} m, ${(-t.x).toFixed(0)} m to the left: ${(lakeLevel()-t.y).toFixed(1)} m under water`);
});

test('nobody flies into the beam of a section gate',()=>{
  // The lowest board of a gate hangs 4.3 m over the trail. A rider upside down reaches 2.7 m above the path of the wheels.
  for(const boost of [0,3])for(const lip of LIPS){
    const [r]=newRun();Object.assign(r,{s:lip.s-1,speed:17.5+boost,load:1,pop:1,next:LIPS.indexOf(lip)});let clock=0;
    do{advance(r,{...EMPTY,gas:1},1/120,clock);clock+=1/120;for(const gate of GATES)if(Math.abs(r.s-gate)<.6&&r.air)assert.ok(stand(r)-base(r.s)+2.7<4.3,`jump at ${lip.s}, gate at ${gate}: wheels at ${(stand(r)-base(r.s)).toFixed(1)} m`);}while(clock<4);
  }
});

test('the land is solid everywhere the camera can look',()=>{
  for(let s=-60;s<=FINISH+160;s+=3)for(let x=-130;x<=130;x+=5)assert.ok(Number.isFinite(ground(s,x)),`metre ${s}, ${x} m across`);
  assert.ok(ground(933,-33)<lakeLevel(),'the lake has a bed below its water');
  const [x,y,z]=place(200,4,1.5);
  assert.deepEqual([x,z],[center(200)+4,-200]);assert.ok(Math.abs(y-ground(200,4)-1.5)<1e-9);
});

test('every mesh is sound',async()=>{
  const sources=await Promise.all((await readdir(app)).filter(n=>n.endsWith('.mjs')).map(n=>readFile(new URL(n,app),'utf8')));
  const packs=new Set(sources.flatMap(s=>[...s.matchAll(/models\/[\w-]+\.rrm/g)].map(m=>m[0])));
  assert.ok(packs.size>5);
  for(const name of packs){
    const {meshes}=await pack(name);
    assert.ok(Object.keys(meshes).length,name+' is empty');
    for(const [mesh,g] of Object.entries(meshes)){
      const {position,normal}=g.attributes,at=name+' '+mesh;
      // Far trees are stored as points. mountains.mjs turns them into cards.
      const points=/mountains\.rrm trees\d$/.test(at);
      assert.ok(position.count>2&&g.index.count%3===0&&(g.index.count>0)!==points,at);
      assert.ok(g.index.array.every(i=>i<position.count),at+' points past its last vertex');
      assert.ok(position.array.every(Number.isFinite),at+' has a broken position');
      assert.ok(!normal||normal.count===position.count,at);
      for(let i=0;i<position.count;i+=97)assert.ok(g.boundingBox.clone().expandByScalar(1e-3).containsPoint({x:position.getX(i),y:position.getY(i),z:position.getZ(i)}),at+' leaves its box');
    }
  }
});

test('every file the scene asks for is there, at both graphics levels, and on High, which may give way to Balanced, what both need is asked for first',async()=>{
  // Every loader asks for its files before it waits for anything. card stands in for the graphics: whatever is read from it or called on it works.
  const card=new Proxy(function(){},{get:(_,k)=>k===Symbol.toPrimitive?()=>0:k==='then'?undefined:card,apply:()=>card}),{fetch,createImageBitmap}=globalThis;
  const loaders={land:'createLand',flora:'createFlora',mountains:'createMountains',signs:'createSigns',timber:'createTimber',life:'createLife',riders:'loadRiders',pups:'loadPups'},all={},make=[];
  for(const [name,loader] of Object.entries(loaders))make.push((await import(new URL(name+'.mjs',app)))[loader]);
  for(const [quality,scale] of [['high',1],['balanced',.5]]){
    const asked=new Set(),assets=createAssets('',{glx:card,renderer:card,scale,lanes:Infinity}),kit=new Proxy({assets,quality},{get:(o,k)=>o[k]??card});
    globalThis.createImageBitmap=()=>card;globalThis.fetch=path=>{asked.add(path);return new Promise(()=>{});};
    try{
      assets.texture('textures/sky/clouds.webp',{repeat:true});
      for(const load of make)load(kit);
      await new Promise(done=>setImmediate(done));
    }finally{Object.assign(globalThis,{fetch,createImageBitmap});}
    assert.ok(asked.size>100,quality+' asks for '+asked.size+' files');
    assert.equal([...asked].some(name=>name.startsWith('textures/half/')),quality==='balanced');
    for(const name of asked)assert.ok(existsSync(new URL(name,files)),name+' is missing');
    all[quality]=[...asked];
  }
  // The rule for slow lines counts in these bytes. After a change of the files they belong into BYTES in render/line.mjs.
  const {high,balanced}=all,both=high.filter(name=>balanced.includes(name)),size=names=>names.reduce((n,name)=>n+statSync(new URL(name,files)).size,0);
  for(const [name,list] of [['every',both],['high',high.filter(n=>!both.includes(n))],['balanced',balanced.filter(n=>!both.includes(n))]])
    assert.ok(Math.abs(size(list)/BYTES[name]-1)<.01,`${name}: ${size(list)} bytes on disk, ${BYTES[name]} in the rule`);
  assert.deepEqual(high.slice(0,both.length).sort(),both.sort());
  assert.equal(both.filter(name=>name.endsWith('.rrm')).length,(await readdir(new URL('models/',files))).length,'every model is asked for at once');
});

test('what needs no picture is made while the pictures are on their way',async()=>{
  // The model is here, the pictures never come. The first touch of the model, of the level of detail or of a shape is proof enough.
  const {BufferGeometry}=await import('three'),{setAttribute}=BufferGeometry.prototype,find=()=>new Promise(()=>{});
  try{
    for(const [file,maker] of [['land','createLand'],['rocks','createRocks'],['timber','createTimber'],['undergrowth','createUndergrowth']]){
      let made=false;const work=()=>{made=true;throw new Error('That will do');},model=new Proxy({},{get:(_,k)=>k==='then'?undefined:work()});BufferGeometry.prototype.setAttribute=work;
      (await import(new URL(file+'.mjs',app)))[maker]({assets:{pack:async()=>model,maps:find,layers:find,texture:find},pipe:{preset:{texture:1,get detail(){return work();}}}}).catch(()=>{});
      await new Promise(done=>setTimeout(done,20));assert.ok(made,file+' waits for its pictures');
    }
  }finally{BufferGeometry.prototype.setAttribute=setAttribute;}
});

test('the loading bar moves with every piece that arrives, and a file whose connection breaks is fetched again',async()=>{
  const {fetch}=globalThis,asked=[],shown=[],text=c=>'"'+c.repeat(98)+'"',soon=()=>new Promise(done=>setTimeout(done,5));let headers={'content-length':'100'};
  globalThis.fetch=async path=>{let line;const body=new ReadableStream({start(c){line=c;}});asked.push({path,send:t=>line.enqueue(new TextEncoder().encode(t)),end:()=>line.close(),cut:()=>line.error(new Error('gone'))});return new Response(body,{headers});};
  try{
    const assets=createAssets('');assets.onprogress=v=>shown.push(+v.toFixed(3));
    const a=assets.json('a.json'),b=assets.json('b.json');await soon();assert.equal(asked.length,2);
    asked[0].send(text('a').slice(0,50));await soon();assert.deepEqual(shown,[.125],'half of one of two files, and two things to make of them');
    asked[0].send(text('a').slice(50));asked[0].end();assert.equal(await a,'a'.repeat(98));await soon();assert.equal(shown.at(-1),.5);
    asked[1].send(text('x').slice(0,80));await soon();assert.equal(shown.at(-1),.7);asked[1].cut();
    while(asked.length<3)await soon();assert.equal(asked[2].path,'b.json');
    asked[2].send(text('b').slice(0,50));await soon();assert.equal(shown.at(-1),.625,'the new try starts from nothing');
    asked[2].send(text('b').slice(50));await soon();asked[2].end();assert.equal(await b,'b'.repeat(98),'nothing of the broken try is left in it');await soon();
    assert.equal(shown.at(-1),1);assert.ok(Math.max(...shown)<=1);assert.deepEqual(assets.state.failed,[]);
    headers={};const c=assets.json('c.json');await soon();asked[3].send(text('c'));await soon();assert.equal(shown.at(-1),.667);asked[3].end();await c;await soon();assert.equal(shown.at(-1),1,'a file that does not tell its length counts once it is here');
  }finally{globalThis.fetch=fetch;}
});

test('a slow line gets eight files at a time, a quick one more and more',async()=>{
  const {fetch}=globalThis,soon=()=>new Promise(done=>setTimeout(done,5)),names=Array.from({length:60},(_,i)=>i+'.json');let open=[],most=0,time=0;
  globalThis.fetch=(path,{signal})=>new Promise((answer,fail)=>{
    if(signal.aborted){fail(signal.reason);return;}
    const one={path,answer:()=>{open=open.filter(o=>o!==one);answer(new Response(JSON.stringify(path)));}};open.push(one);most=Math.max(most,open.length);signal.addEventListener('abort',()=>fail(signal.reason));
  });
  performance.now=()=>time;
  try{
    for(const [wait,least,limit] of [[9000,8,8],[300,20,60]]){
      most=0;const assets=createAssets(''),all=Promise.all(names.map(n=>assets.json(n)));await soon();assert.equal(open.length,8);
      // Everything on the way is here after this time.
      while(open.length){time+=wait;for(const o of [...open])o.answer();await soon();}
      assert.deepEqual(await all,names);assert.ok(most>=least&&most<=limit,`${wait} ms: ${most} at once`);
    }
  }finally{globalThis.fetch=fetch;delete performance.now;}
});

test('ramps, bridge and buildings are built without holes or stray corners',async()=>{
  const {assemble}=await import(new URL('timber.mjs',app)),{groups}=assemble(await pack('models/timber.rrm'));
  const check=(g,at)=>{
    const p=g.attributes.position,n=g.attributes.normal,ix=g.index.array,far=(a,b)=>Math.hypot(p.getX(a)-p.getX(b),p.getY(a)-p.getY(b),p.getZ(a)-p.getZ(b));
    for(const [k,a] of Object.entries(g.attributes))assert.equal(a.count,p.count,at+': '+k);
    for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getX(i))+Math.abs(p.getY(i))+Math.abs(p.getZ(i))>0&&(!n||n.getX(i)||n.getY(i)||n.getZ(i)),at+': corner '+i+' was never filled in');
    for(let i=0;i<ix.length;i+=3){assert.ok(Math.max(ix[i],ix[i+1],ix[i+2])<p.count,at+' points past its last corner');assert.ok(Math.max(far(ix[i],ix[i+1]),far(ix[i+1],ix[i+2]),far(ix[i+2],ix[i]))<25,at+': triangle '+i/3+' is stretched');}
  };
  assert.ok(groups.length>5);
  for(const g of groups){
    for(const [name,part] of Object.entries(g.parts))part.L.forEach((level,i)=>{if(level.size)check(level.geometry(),`metre ${g.from}, ${name} ${i}`);});
    if(g.shade.triangles)g.shade.geometries().forEach((m,i)=>check(m,`metre ${g.from}, shadow ${i}`));
  }
});
