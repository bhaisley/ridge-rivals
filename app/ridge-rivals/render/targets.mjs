// The pictures that a view is worked on in. The two views of a split screen share them, apart from what each one remembers.
// On a slow graphics card the scene is drawn smaller than it is shown, and that size may change in the middle of a race.
const FAR=new Float32Array([1]),NONE=new Float32Array(4);
// What has the size of the scene: name, name of its target, format, half as wide and high, smoothed.
const PIECES=[['direct','','r11f'],['indirect','','r11f'],['normal','','rgb10a2'],['vel','','rg16f'],['run','tRun','rg16f'],['hdr','tHdr','rgba16f',0,1],
  ['hz','tHalf','r32f',1],['o1','tO1','rgba8',1,1],['o2','tO2','rgba8',1,1]];
const whole=make=>{while(!make.next().done);};

/** bloom: how many times the glow is halved. scale: the size of the scene, as a share of what is shown. */
export function createTargets(glx,bloom,scale=1) {
  const {gl,state}=glx;
  // wide: what is as large as a view. work: what is as large as the scene. goal: the scale that was asked for. coming: the work for it, until it is complete.
  let wide=null,work=null,coming=null,goal=scale,told=null;
  const side=n=>Math.max(8,Math.round(n*goal));
  function bin() {
    const all=[],keep=x=>{all.push(x);return x;};
    return {tex:o=>keep(glx.texture(o)),to:(c,d)=>keep(glx.target(c,d)),mesh:t=>keep(glx.meshTarget(t)),dispose(){for(const x of all.reverse())x.dispose();all.length=0;}};
  }
  function large(w,h) {
    const {tex,to,dispose}=bin(),tw=Math.ceil(w/24),th=Math.ceil(h/24),lw=Math.ceil(w/2),lh=Math.ceil(h/2),down=[],up=[];
    const blur=tex({w,h,format:'r11f'}),tA=tex({w:tw,h:th,format:'rg16f',linear:false}),tB=tex({w:tw,h:th,format:'rg16f',linear:false});
    for(let i=0,a=w,b=h;i<bloom;i++){
      a=Math.max(2,a>>1);b=Math.max(2,b>>1);down.push(to(tex({w:a,h:b,format:'r11f'})));if(i<bloom-1)up.push(to(tex({w:a,h:b,format:'r11f'})));
    }
    let lens=null;
    return {w,h,tw,th,blur,tBlur:to(blur),tA,tB,ttA:to(tA),ttB:to(tB),down,up,dispose,
      get lens(){return lens||(lens={a:to(tex({w:lw,h:lh,format:'rgba16f'})),b:to(tex({w:lw,h:lh,format:'rgba16f'})),out:to(tex({w,h,format:'r11f'}))});}};
  }
  // make: makes one piece at a time, and those for the views `who` last. A texture costs most when it is first drawn to, so each is wiped at once.
  function scaled(rw,rh,who) {
    const {tex,to,mesh,dispose}=bin(),hw=Math.ceil(rw/2),hh=Math.ceil(rh/2),eyes=[];let skin=null;
    const wipe=t=>{state.frame(t.id);gl.clearBufferfv(gl.COLOR,0,NONE);return t;};
    // What a view remembers: distances, this picture's and the last one's in turn, each with the target for the surfaces.
    function* eye(i) {
      const e={depth:[],g:[]};
      for(let n=0;n<2;n++){
        const d=tex({w:rw,h:rh,format:'depth32f',linear:false}),g=to([k.direct,k.indirect,k.normal,k.vel],d);g.mesh=mesh(g);e.depth.push(d);e.g.push(g);
        // Nothing stood anywhere yet, as far as reflections can tell.
        state.frame(g.id);state.depthMask(true);gl.clearBufferfv(gl.DEPTH,0,FAR);yield;
      }
      eyes[i]=e;
    }
    const k={rw,rh,eyes,eye,dispose,get skin(){return skin||(skin=[0,1].map(()=>to(tex({w:rw,h:rh,format:'r11f',linear:false}))));},
      make:(function*(){
        for(const [name,target,format,half,linear] of PIECES){
          const t=k[name]=tex({w:half?hw:rw,h:half?hh:rh,format,linear:!!linear});
          if(target)k[target]=wipe(to(t));else wipe(glx.target(t)).dispose();yield;
        }
        k.meshHdr=mesh(k.tHdr);for(const i of who)yield* eye(i);
      })()};
    return k;
  }
  const drop=()=>{for(const s of [coming,work,wide])s?.dispose();coming=work=wide=null;};
  function arrive() {scale=goal;const there=told;told=null;there?.();}
  return {
    get wide(){return wide;},get work(){return work;},get scale(){return scale;},
    /** Returns false when it takes some pictures until the scene is drawn in the new size. there() tells when it is. */
    setScale(s,there){
      if(s!==goal){goal=s;coming?.dispose();coming=null;}told=null;
      if(goal===scale||!work){scale=goal;return true;}
      told=there;return false;
    },
    /** Call it once per picture, before the first view. A new size is made ready beside the old one, a piece per picture, and then
     *  takes over. All at once would hold up Safari for 40 ms or more. */
    step(){
      if(goal===scale||!work)return;
      coming??=scaled(side(wide.w),side(wide.h),Object.keys(work.eyes));
      if(coming.make.next().done){work.dispose();work=coming;coming=null;arrive();}
    },
    /** For views of this size. Another window or another layout needs everything anew, and at once: then it returns true. */
    fit(w,h){
      if(wide?.w===w&&wide.h===h)return false;
      drop();arrive();wide=large(w,h);work=scaled(side(w),side(h),[]);whole(work.make);return true;
    },
    /** What view i remembers in the size of the scene. */
    eye(i){if(!work.eyes[i])whole(work.eye(i));return work.eyes[i];},
    dispose:drop
  };
}
