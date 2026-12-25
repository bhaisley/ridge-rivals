// Keeps the race even on any screen. It watches how long frames take and trades resolution for speed. On a screen that beats
// a little faster than the machine can draw, it shows every second or third beat, evenly, instead of a restless mix.

// Resolution steps, as shares of the preset's own.
export const STEPS=[1,.87,.75,.64];
const sorted=v=>v.slice().sort((a,b)=>a-b),middle=v=>sorted(v)[v.length>>1];

/**
 * The rhythm of the screen. Its time stamps are off by a little in every frame, which would show as a tremble at speed.
 * Takes the seconds since the last frame and gives back how long they were by that rhythm.
 */
export function createRhythm() {
  // beat: the usual gap. own: that of the screen itself, as in the menu, where nothing is drawn.
  const gaps=[];let beat=0,own=1,debt=0,n=0;
  return gap=>{
    if(gap<.05){gaps[n++%48]=gap;if(n%24===0){beat=middle(gaps);own=Math.min(own,beat);}}
    // Off by a third of the screen's own beat it is another number of beats and no tremble.
    const k=beat?Math.round(gap/beat):0;if(k<1||k>4||Math.abs(gap-k*beat)>.35*own){debt=0;return gap;}
    debt+=gap-k*beat;const pay=Math.max(-.03*beat,Math.min(.03*beat,debt));debt-=pay;return k*beat+pay;
  };
}

/** rescale(share) asks for a resolution. If that takes some pictures it returns false, and settle() must be called when it is there. clock: milliseconds, replaced in tests. */
export function createPace(gl,rescale,clock=()=>performance.now()) {
  const ext=gl?.getExtension('EXT_disjoint_timer_query_webgl2'),queries=[],times=[],beats=[];
  // cost: what a frame costs the graphics card, work: what it costs the processor, both in ms and smoothed.
  // wait: how long to leave a lower resolution before trying a higher one.
  // first: frame time before the first step down. A screen that is capped at
  // 30 or 50 frames gains nothing from fewer pixels, and gets them back.
  let step=0,last=0,hold=0,cost=0,work=0,began=0,open=null,wait=8000,retry=0,tried=-1e9,first=0,lock=10000;
  // cap: the frame time that fewer pixels did not change.
  // tardy: the share of late beats in the last seconds. spent: what a picture cost before the last step down. weak: pictures late even with the fewest pixels.
  // again: when to try a faster beat, after patience ms. heavy: what a picture cost when it went to a slower one. up: a faster beat waits for its resolution.
  let cap=0,every=1,sum=0,n=0,beat=0,rest=0,patience=12000,again=0,heavy=0,tardy=0,spent=1e9,weak=0,up=false;
  function to(next,faster=false){spent=next>step&&cost||1e9;step=next;up=faster;if(rescale(STEPS[step])!==false)settle();}
  /** The resolution is there. What came late on the way says nothing about it. */
  function settle(){times.length=0;tardy=0;rest=Math.max(rest,clock()+90*beat);if(up&&every>1)every--;up=false;}
  /** The beat of the screen. A card that needs nearly two beats for a picture makes a fast screen look like one of 60. But then more pictures come than such a screen could show. */
  function tempo(){const s=sorted(beats);return s[6]<12.5&&beats.reduce((a,b)=>a+b)/90<.975*s[45]?s[6]:s[13];}
  const fast=()=>beat>0&&beat<12.5,mean=()=>times.reduce((a,b)=>a+b)/times.length; // the middle one only knows whole beats
  return {settle,
    get step(){return step;},get every(){return every;},get cost(){return cost;},get work(){return work;},
    /** The quality level is too much for this graphics card: late through a good part of a run, even with the fewest pixels. */
    get weak(){return weak>600;},
    /** For every beat of the screen, with the seconds since the last one: the seconds to draw now, or 0 to leave this beat out. speed: how many times faster than the clock they went by. */
    take(dt,speed=1) {
      dt/=speed;
      beats[n++%90]=dt*1000;tardy+=((dt*1000>1.5*beat)-tardy)*beat/4000;
      if(n>=90&&n%15===0){
        const now=clock(),load=Math.max(cost,work),swift=fast();beat=tempo();
        if(!fast())every=1; // a screen that has become slower shows every beat again
        else if(!swift){n=0;tardy=0;rest=now+100;} // one that is fast, or fast again, starts afresh: what came late before says nothing now
        const slow=v=>v>1.5*beat,late=beats.filter(slow).length,fresh=beats.filter((v,i)=>slow(v)&&(n-1-i+90)%90<20).length;
        if(fast()&&now>rest){
          // Fewer pixels help when it is the graphics card that lags, and only if that can be enough. Where the card cannot be timed the late pictures tell how much it needs.
          const room=beat*every,card=cost||beat*90/(90-Math.min(late,60)),few=step<2&&work<(cost?.7:.6)*room&&card>.7*room&&card*(STEPS[2]/STEPS[step])**2<(step?.87:.78)*room;
          // A few late pictures all the time are reason enough to try fewer pixels, many of them to leave out every second beat.
          if(every===1&&tardy>(!few?.08:cost?.03:.045)||late>(cost?16:10)&&fresh>3&&(every===1||load>.7*room)){
            if(few)to(step+1);
            else if(room<16){every++;heavy=load;}
            if(now-tried<20000){patience=Math.min(patience*2,240000);wait=Math.min(wait*2,120000);}else if(now-tried>60000){patience=12000;wait=8000;} // an attempt at more has just failed
            rest=now+2500;n=0;again=now+patience;retry=now+wait;
          } else if(every>1&&load&&(now>again||cost&&load<.55*heavy&&patience<24000)){
            // The faster beat is worth fewer pixels, if they are enough. Four tenths of a picture cost the same at any size.
            const next=beat*(every-1),need=k=>cost*(.42+.58*STEPS[k]**2)/(.42+.58*STEPS[step]**2);let k=step;while(k<2&&need(k)>.8*next)k++;
            if(work<.8*next&&need(k)<(k>step?.84:.8)*next){if(k>step)to(k,true);else every--;tried=now;rest=now+900;n=0;}
          }
        }
      }
      // By the clock, not by the count: a slow frame may have swallowed the beat that was to be left out.
      sum+=dt;if(every>1&&sum*1000<(every-.5)*beat)return 0;
      const all=sum;sum=0;return all*speed;
    },
    start() {
      began=clock();
      if(ext&&queries.length<4){open=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,open);}
    },
    end(racing) {
      if(open){gl.endQuery(ext.TIME_ELAPSED_EXT);queries.push(open);open=null;}
      while(queries.length&&gl.getQueryParameter(queries[0],gl.QUERY_RESULT_AVAILABLE)){
        const q=queries.shift();if(!gl.getParameter(ext.GPU_DISJOINT_EXT)){const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;cost=cost?cost+(ms-cost)*.06:ms;}
        gl.deleteQuery(q);
      }
      const now=clock(),gap=now-last;last=now;
      if(!racing||gap>200){times.length=0;tardy=0;return;}
      work=work?work+(now-began-work)*.06:now-began;
      times.push(gap);if(times.length>48)times.shift();
      if(times.length<48||now<hold)return;
      const usual=middle(times),unit=beat||16.7;
      // Browsers work ahead: from a card a little too slow most pictures come in time and some late. The middle one says nothing then, so the late ones count.
      // Fewer of them count when they go on and on, and fewer still when the card says itself that it needs longer than a beat. Not if the last step down has saved it nothing.
      const late=!fast()&&(times.filter(v=>v>1.4*unit).length>5&&(!cost||cost>.8*unit)||tardy>(cost>.97*unit?.012:.04)&&(!cost||cost>.9*unit&&cost<.96*spent)),slow=late||usual>19.5&&Math.abs(usual-cap)>2&&(!cost||cost>11),easy=step&&usual<17.5&&(cost?cost<(fast()?.58*every:.56)*beat&&(wait<16000||now>retry):now>retry);
      if(slow&&step===STEPS.length-1){weak++;if(first&&mean()>first*.93&&!(cost&&late)){to(0);cap=usual;hold=now+lock;lock*=2;}}
      else if(slow){
        if(!step)first=mean();
        if(now-tried<12000)wait=Math.min(wait*2,120000);
        to(step+1);retry=now+wait;hold=now+1200;
      }else if(easy){to(step-1);tried=now;retry=now+wait;hold=now+(cost?6000:1200);}
    },
    dispose(){for(const q of queries)gl.deleteQuery(q);queries.length=0;}
  };
}
