import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {decode} from '../app/ridge-rivals/render/assets.mjs';
import {loadBikes} from '../app/ridge-rivals/bikes.mjs';

const model=['../public/ridge-rivals/','../docs/'].map(dir=>new URL(dir+'models/bikes.rrm',import.meta.url)).find(existsSync);
const raw=gunzipSync(await readFile(model));
const pack=decode(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));
const budget=Object.fromEntries(Object.entries(pack.meta.bikes).map(([k,v])=>[k,v.tris.slice()]));
const {models,meta}=await loadBikes({
  assets:{pack:()=>pack,texture:()=>null},
  surface:Object.assign(({uniforms})=>({uniforms}),{variant:(_,uniforms)=>({uniforms})}),
  pipe:{preset:{shadow:1024}}
});

// Sample the exposed surface, not just the presence of vertices. Both sides
// must read left-to-right and no old lettering may show in the counters.
function finishAt(g,origin,direction) {
  const ray=new T.Ray(origin,direction);
  const {position,aPal}=g.attributes,idx=g.index.array;
  const point=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  let distance=Infinity,finish;
  for(let i=g.drawRange.start;i<g.drawRange.start+g.drawRange.count;i+=3){
    const slot=Math.round(aPal.getX(idx[i]));
    if(slot>=32)continue; // only the fixed frame
    a.fromBufferAttribute(position,idx[i]);
    b.fromBufferAttribute(position,idx[i+1]);
    c.fromBufferAttribute(position,idx[i+2]);
    if(!ray.intersectTriangle(a,b,c,true,point))continue;
    const d=origin.distanceToSquared(point);
    if(d<distance){distance=d;finish=meta.palette[slot];}
  }
  return finish;
}

for(const name of ['preston','yuki']){
  const yuki=name==='yuki',model=models[name];
  const [y,z,slope]=yuki?[.577,-.15,.958]:[.600,-.142,.835];
  for(const [level,geometry] of [model.near,model.far].entries()){
    test(`${name} down tube reads upright on both sides at detail level ${level}`,()=>{
      assert.ok(geometry.drawRange.count/3<=budget[name][level]);
      assert.equal(geometry.groups.length,0);
      for(const side of [-1,1]){
        const k=.001/Math.hypot(1,slope);
        const ink=(u,v)=>finishAt(geometry,new T.Vector3(side*.05,y+k*(side*u*slope+v),z+k*(v*slope-side*u)),new T.Vector3(-side,0,0));
        if(yuki){
          assert.equal(ink(-159,-12),'graphic'); // left stroke of P
          assert.equal(ink(-135,-12),'paint');
          assert.equal(ink(139,0),'paint'); // O stays open
          assert.equal(ink(159,0),'graphic');
        }else{
          assert.equal(ink(-190,13),'graphic'); // crossbar of T
          assert.equal(ink(-190,0),'paint');
          assert.equal(ink(-176,0),'graphic');
          assert.equal(ink(190,0),'graphic'); // last stroke of N
        }
      }
    });
  }
  test(`${name} head badge is on the front of the head tube`,()=>{
    const h=yuki?.821:.836,forward=new T.Vector3(0,.35,-1).normalize(),up=new T.Vector3(0,1,.35).normalize();
    const at=(u,v)=>finishAt(model.near,new T.Vector3(-u/1000,h,-.548+(h-.375)*.35).addScaledVector(up,v/1000).addScaledVector(forward,.05),forward.clone().negate());
    if(yuki){
      assert.equal(at(1,5),'alu');
      assert.equal(at(1,-1),'paint');
      assert.equal(at(1,-12),'alu');
    }else{
      assert.equal(at(-11,-8),'gloss');
      assert.equal(at(-5,-8),'paint');
      assert.equal(at(10,8),'gloss');
      assert.equal(at(10,3),'paint');
    }
  });
}

test('silver full suspension and matte graphite hardtail retain distinct finishes and red Prevelo pedals',()=>{
  const slot=k=>meta.palette.indexOf(k),look=(name,key)=>meta.bikes[name].look[slot(key)];
  assert.ok(look('preston','paint')[2]>.8);
  assert.ok(look('yuki','paint')[1]>.5);
  assert.ok(new T.Color(look('yuki','graphic')[0]).r<new T.Color(look('yuki','paint')[0]).r);
  for(const side of [5,6]){
    const pedal=32*side+slot('red');
    assert.ok(models.yuki.near.attributes.aPal.array.some(n=>Math.round(n)===pedal));
  }
});
