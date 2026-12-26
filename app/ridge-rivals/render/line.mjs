// The line the files come over. A game has one for all its ridges: what every graphics level needs keeps
// coming when the level changes on the way, and the next ridge takes it over.

export function createLine() {
  const kept=new Map();let over=false,listened=0,last=0;
  // One dropped request out of a hundred must not end the game: ask again after .5, 1.5 and 4.5 seconds.
  async function ask(f,signal) {
    f.asked=performance.now();f.heard=listened;
    for(let tries=0;;tries++)try{
      f.got=0;const r=await fetch(f.url,{priority:'low',signal});
      if(!r.ok)throw Object.assign(new Error('HTTP '+r.status),{final:r.status<500&&r.status!==429});
      f.size=+r.headers.get('content-length')||Infinity;const from=r.body.getReader(),parts=[];
      for(let p;!(p=await from.read()).done;f.tell()){parts.push(p.value);f.got+=p.value.length;f.heard=listened;}
      f.done=true;return {blob:new Blob(parts),headers:r.headers};
    }catch(error){
      if(error.final||tries>2||signal.aborted)throw error;
      await new Promise(done=>setTimeout(done,500*3**tries));
    }
  }
  // Not a byte for five seconds: such a request may hang for good. The next ridge makes a new one.
  const stuck=f=>f.job&&!f.done&&listened-f.heard>5000;
  return {
    /** Called every half second while something loads. A computer that is busy building hears nothing, whatever has arrived: that is no silence. */
    listen(now){listened+=Math.min(1000,now-last);last=now;},
    /** What is known of a file. every: all graphics levels need it. got and size tell how far it is, asked since when, and tell() is called with every piece. */
    file(url,every) {
      let f=kept.get(url);if(f&&stuck(f)){f.end.abort();f=null;}
      f||={url,every,got:0,size:Infinity,asked:0,heard:0,done:false,job:null,end:new AbortController(),tell(){}};
      if(over)f.end.abort();if(every)kept.set(url,f);return f;
    },
    /** Fetches it. signal ends that for a file only one level needs. */
    async bring(f,signal) {
      if(signal.aborted)throw signal.reason;
      const taken=f.job;let file;
      try{file=await (f.every?f.job||=ask(f,f.end.signal).catch(e=>{f.job=null;throw e;}):ask(f,signal));}
      // The ridge before had used up its tries. This one has its own.
      catch(error){if(!taken||signal.aborted)throw error;return this.bring(f,signal);}
      if(signal.aborted)throw signal.reason;
      return new Response(file.blob,{headers:file.headers});
    },
    /** The ridge stands: nobody has to take anything over. */
    free(){for(const f of kept.values())f.job=null;kept.clear();},
    /** The game is over. */
    stop(){over=true;for(const f of kept.values())f.end.abort();}
  };
}

// Bytes: what every level needs, and what High and Balanced need on top. tests/ridge-scene.test.mjs compares them with the files.
export const BYTES={every:9.93e6,high:30.85e6,balanced:11.52e6};

/** Tells whether the rest of High would keep everybody waiting, and Balanced saves a good part of that.
    Asked every half second while it loads. now: in ms, every and own: bytes that are here, stored: how many of them did not come over the line, hidden: the tab is in the background. */
export function createWatch() {
  const log=[];let last=-Infinity,since=0,had=-1,quiet=0,off=0,breaks=0;
  return (now,every,own,stored=0,hidden=false)=>{
    const got=every+own-stored,step=now-last;last=now;
    // This is the first look, or the computer has slept.
    if(step>15000)since=now-off;
    // It was busy building the ridge. What came meanwhile is not all counted before it is asked the next time, so nothing is measured from here.
    // In the background browsers only look less often.
    if(step>1500&&!hidden||step>15000)return false;
    quiet=got===had?quiet+step:0;had=got;
    // While nothing at all arrives, Balanced would not come either: of a break three seconds count, and after it the line gets three to show what it can do.
    // But a line that breaks off twice will do it again.
    if(quiet>3000){if(quiet-step<=3000)breaks++;if(breaks<2){off+=step;since=Math.max(since,now-off-5000);}return false;}
    const at=now-off;log.push({at,got});while(at-log[0].at>10000)log.shift();
    if(at-since<8000||at-log[0].at<3000)return false;
    // The best three seconds of the last ten tell what the line can do. A hiccup, or the sound that comes first, makes no slow line.
    // The average tells of a line that keeps stopping.
    let best=0;for(const b of log)for(let i=0;b.at-log[i].at>=3000;i++)best=Math.max(best,(b.got-log[i].got)/(b.at-log[i].at));
    const mean=(got-log[0].got)/(at-log[0].at),shared=BYTES.every-every,high=shared+BYTES.high-own,balanced=shared+BYTES.balanced;
    return (high>25000*best||high>35000*mean)&&balanced<.6*high;
  };
}
