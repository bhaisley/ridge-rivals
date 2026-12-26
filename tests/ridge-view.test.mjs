// The whole view in Node, with a stand-in for the graphics card: is it wired to the loader and to the line of the game?
import assert from 'node:assert/strict';
import test from 'node:test';
import {createLine} from '../app/ridge-rivals/render/line.mjs';

const no=()=>{},card=new Proxy(function(){},{get:(_,k)=>k===Symbol.toPrimitive?()=>0:k==='then'?undefined:k===Symbol.iterator?function*(){}:card,apply:()=>card,construct:()=>card});
/** Says yes to everything, and gives back the small picture that the check of packed textures expects (render/squeeze.mjs). more: extensions the test has a look at. */
function graphics(more={}) {
  const ask={VERSION:7938,SHADING_LANGUAGE_VERSION:35724,SCISSOR_BOX:3088,VIEWPORT:2978,LINK_STATUS:35714,FRAMEBUFFER_COMPLETE:36053,MAX_TEXTURE_IMAGE_UNITS:34930,MAX_VERTEX_TEXTURE_IMAGE_UNITS:35660};
  const know={getParameter:p=>({7938:'WebGL 2.0',35724:'WebGL GLSL ES 3.00',3088:new Int32Array(4),2978:new Int32Array(4),34930:16,35660:16})[p]??16384,getExtension:name=>more[name]||card,getSupportedExtensions:()=>[],getContextAttributes:()=>({}),isContextLost:()=>false,
    getShaderPrecisionFormat:()=>({precision:23}),getProgramParameter:(_,p)=>p===ask.LINK_STATUS||0,getShaderParameter:()=>true,checkFramebufferStatus:()=>ask.FRAMEBUFFER_COMPLETE,getError:()=>0,
    readPixels(x,y,w,h,format,type,to){if(to?.length===1024)for(let i=0;i<256;i++){const k=i%16+(i>>4);to.set([30+k*7,230-k*6,80+k*3,255],i*4);}}};
  return new Proxy(know,{get:(o,k)=>o[k]??(/^[A-Z\d_]+$/.test(String(k))?ask[k]??1:/^create|^fence/.test(String(k))?()=>({}):()=>null)});
}
const soon=()=>new Promise(done=>setTimeout(done,20)),screen=gl=>({width:300,height:150,clientWidth:1280,clientHeight:720,style:{},addEventListener:no,removeEventListener:no,getContext:()=>gl});
/** A page with nothing on it. asked: every request. Nobody answers, unless the test does. */
async function page(play) {
  const was={},asked=[],fake={matchMedia:()=>({matches:false}),document:{createElementNS:()=>card,createElement:()=>card},devicePixelRatio:1,self:globalThis,requestAnimationFrame:no,cancelAnimationFrame:no,createImageBitmap:no,
    fetch:(url,{signal})=>new Promise((answer,fail)=>{asked.push(answer);signal.addEventListener('abort',()=>fail(signal.reason));})};
  for(const [name,value] of Object.entries(fake)){was[name]=Object.getOwnPropertyDescriptor(globalThis,name);Object.defineProperty(globalThis,name,{value,configurable:true,writable:true});}
  try{await play(await import('../app/ridge-rivals/view.mjs'),asked);}
  finally{delete performance.now;for(const [name,old] of Object.entries(was))if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name];}
}

test('the view loads over the line of the game and tells when that is too slow for High',()=>page(async({createView})=>{
  for(const [quality,late] of [['high',8000],['balanced',undefined]]){
    const line=createLine(),files=[],file=line.file;line.file=(...a)=>{const f=file(...a);files.push(f);return f;};
    const view=createView(screen(graphics()),{base:'',quality,line});await soon();assert.ok(files.length>100,`${quality}: ${files.length} files come over the line of the game`);
    // 200 kB a second.
    let when;for(let t=0;t<20000&&when===undefined;t+=500){performance.now=()=>t;files[0].got+=1e5;if(view.slow())when=t;}
    delete performance.now;assert.equal(when,late,quality);view.dispose();line.stop();
  }
}));
test('a view that was given up asks for nothing more and lets go of the graphics card',()=>page(async({createView},asked)=>{
  let lost=0;const line=createLine(),view=createView(screen(graphics({WEBGL_lose_context:{loseContext(){lost++;}}})),{base:'',quality:'high',line});
  await soon();const n=asked.length;assert.ok(n>4&&n<20,n+' files at a time');view.dispose();
  // What is on its way comes to an end. Now the next ones would have their turn.
  for(const answer of asked)answer({ok:false,status:404});await soon();assert.equal(asked.length,n);assert.equal(lost,1);line.stop();
}));
