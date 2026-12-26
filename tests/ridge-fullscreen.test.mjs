import test from 'node:test';
import assert from 'node:assert/strict';
import {createFullscreen} from '../app/ridge-rivals/fullscreen.mjs';

function browser(webkit=false) {
  const doc=new EventTarget(),root={},other={},changes=[],calls=[];
  const event=webkit?'webkitfullscreenchange':'fullscreenchange',prop=webkit?'webkitFullscreenElement':'fullscreenElement';
  function change(element){doc[prop]=element;doc.dispatchEvent(new Event(event));}
  root[webkit?'webkitRequestFullscreen':'requestFullscreen']=function(options){
    assert.strictEqual(this,root);calls.push(options);change(root);
  };
  doc[webkit?'webkitExitFullscreen':'exitFullscreen']=function(){
    assert.strictEqual(this,doc);calls.push('exit');change(null);
  };
  const mount=()=>createFullscreen(root,doc,(el,type,fn)=>el.addEventListener(type,fn),value=>changes.push(value),()=>calls.push('blocked'));
  return {mount,root,other,doc,change,calls,changes};
}

test('fullscreen follows the game root, including exits triggered by the browser',async()=>{
  const {mount,other,change,changes,calls}=browser(),screen=mount();
  assert.ok(screen.supported);assert.equal(screen.active(),false);
  await screen.toggle();assert.ok(screen.active());assert.deepEqual(calls,[{navigationUI:'hide'}]);
  change(null);assert.equal(screen.active(),false);
  await screen.toggle();await screen.toggle();assert.deepEqual(changes,[true,false,true,false]);
  change(other);screen.dispose();
  assert.equal(calls.filter(v=>v==='exit').length,1,'another application keeps its fullscreen element');
});
test('prefixed WebKit API can leave fullscreen when the game unmounts',async()=>{
  const {mount,calls,changes}=browser(true),screen=mount();
  await screen.toggle();assert.ok(screen.active());screen.dispose();assert.equal(screen.active(),false);
  assert.deepEqual(calls,[undefined,'exit']);assert.deepEqual(changes,[true]);
});
test('a blocked request is caught and a later click can try again',async()=>{
  const {root,mount,calls}=browser();let allowed=false;
  const enter=root.requestFullscreen;
  root.requestFullscreen=function(options){if(!allowed)return Promise.reject(new Error('Permission denied'));return enter.call(this,options);};
  const screen=mount();await screen.toggle();assert.deepEqual(calls,['blocked']);assert.equal(screen.active(),false);
  allowed=true;await screen.toggle();assert.equal(screen.active(),true);screen.dispose();
});
test('two rapid presses produce one request, and unmount during entry leaves no fullscreen behind',async()=>{
  const {root,change,mount,calls}=browser();
  let finish;
  root.requestFullscreen=()=>new Promise(resolve=>{calls.push('request');finish=()=>{change(root);resolve();};});
  const screen=mount(),enter=screen.toggle();await screen.toggle();screen.dispose();finish();await enter;
  assert.deepEqual(calls,['request','exit']);assert.ok(!screen.active());
});
test('the control stays hidden where the API is missing or disabled',async()=>{
  const {root,doc,mount,calls}=browser();
  doc.fullscreenEnabled=false;const denied=mount();assert.ok(!denied.supported);await denied.toggle();
  delete doc.fullscreenEnabled;delete root.requestFullscreen;assert.ok(!mount().supported);assert.deepEqual(calls,[]);
});
