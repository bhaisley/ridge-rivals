// Puts a rider together from face, helmet and hair, clothing and bike, and
// moves them with the race: pedalling, leaning, jumping, tricks, landings.
import * as T from 'three';
import {LIPS,rider,smooth,clamp} from './race.mjs';
import {TRICKS,trick} from './tricks.mjs';
import {loadFaces} from './face.mjs';
import {loadHeadgear} from './headgear.mjs';
import {loadHair} from './hairstyles.mjs';
import {loadGear} from './gear.mjs';
import {loadBikes} from './bikes.mjs';

export const SIZE={Preston:1,Yuki:.83};
// Middle of the shirt's neck opening in the space of the body, and the foot of the neck in the space of the head.
const COLLAR=new T.Vector3(0,.433,.003),NECK={preston:new T.Vector3(0,-.199,.066),yuki:new T.Vector3(0,-.187,.066)};
// Upper arm and thigh as in gear.rrm (forearm and calf are as long), and the way elbows and knees point in gear.mjs.
const BONES={preston:[.278,.371],yuki:[.267,.36]},ELBOW=new T.Vector3(.72,-.42,.97),KNEE=new T.Vector3(.14,.04,-1);
const tau=Math.PI*2,vec=(...v)=>new T.Vector3(...v),near=a=>a-Math.round(a);
const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;};
// Up between a and b, down again between c and d.
const hump=(x,a,b,c,d)=>smooth((x-a)/(b-a))*(1-smooth((x-c)/(d-c)));
const [WHIP,TAIL,SUPER,TSU,NOTHING,NOHAND,BAR,SARAN]=['Whip','Tailwhip','Superman','Tsunami','Nothing','No-hander','Barspin','Saran wrap'].map(trick);

// What a style move looks like when it is fully out. hip: where the hips are, in metres over the ground between the wheels
// (x right, y up, z back). torso, nod, bike, bars: pitch, yaw and roll of body, head, frame and handlebar. steer: how far the bars turn in the frame. shift: how far the
// bike moves. hand and foot: where the free ones reach, from shoulder or hip, in arm or leg lengths along the body (right side;
// the left one mirrors it), and how far the toes point. splay: how
// far the legs open on the way.
export const MOVES={
  [NOHAND]:{hip:[0,.985,.235],torso:[-.30,0,0],nod:[.10,0,0],hand:[.90,.36,-.12]},
  [NOTHING]:{hip:[0,1.20,.24],torso:[-.14,0,0],nod:[.10,0,0],bike:[-.10,0,0],bars:[-.10,0,0],shift:[0,-.12,-.06],hand:[.74,.62,-.16],foot:[.46,-.76,-.24,-.5]},
  [SUPER]:{hip:[0,1.09,.37],torso:[-1.46,0,0],nod:[.08,0,0],bike:[.06,0,0],bars:[.06,0,0],shift:[0,-.03,-.11],foot:[.11,-.98,.0,-1.1]},
  [TSU]:{quick:1.2,lag:.02,ramp:.3,splay:.45,hip:[0,1.83,-.27],torso:[-2.90,0,0],nod:[-1.85,0,0],bike:[.34,0,0],bars:[.34,0,0],shift:[0,0,0],foot:[.08,-.97,.16,-1.0]},
  [WHIP]:{hip:[0.28,0.85,0.15],torso:[-0.39,0.34,0.58],nod:[0.22,-0.62,0],bike:[-0.01,1.08,0.96],steer:0.39,shift:[-0.1,-0.01,0.19]},
  [BAR]:{lift:.26,away:.40,hip:[.08,1.04,.42],torso:[-.40,.10,-.20],nod:[-.22,.12,.10],hand:[.58,.30,-.38]},
  [TAIL]:{lift:.22,away:.36,hip:[0,1.26,-.01],torso:[-.92,0,0],nod:[-.10,0,0],foot:[.06,-.18,-.32,-.35]},
  [SARAN]:{lift:.22,away:.22}
};
// All numbers of a pose. hands and feet: how far they are off grip or pedal, and where they are then. all: pitch and lean of
// everything about its middle, and lean about the wheels.
const sheet=()=>{
  const o={hip:[0,0,0],torso:[0,0,0],nod:[0,0,0],bike:[0,0,0],bars:[0,0,0],shift:[0,0,0],all:[0,0,0],hands:[[0,0,0,0],[0,0,0,0]],feet:[[0,0,0,0,0],[0,0,0,0,0]]};
  o.rows=[o.hip,o.torso,o.nod,o.bike,o.bars,o.shift,o.all,...o.hands,...o.feet];return o;
};
const lean=(row,to,w,a=1,b=1,c=1)=>{row[0]+=(to[0]*a-row[0])*w;row[1]+=(to[1]*b-row[1])*w;row[2]+=(to[2]*c-row[2])*w;};
// Blends towards a move. w: body and bike, e: arms and legs, or [left,right] foot. side: 1 as written, -1 mirrored.
function strike(o,m,w,e=w,side=1) {
  if(m.hip)lean(o.hip,m.hip,w,side);if(m.shift)lean(o.shift,m.shift,w,side);
  for(const k of ['torso','nod','bike','bars'])if(m[k])lean(o[k],m[k],w,1,side,side);
  if(m.hand)for(const h of o.hands){h[0]=e;h[1]=m.hand[0];h[2]=m.hand[1];h[3]=m.hand[2];}
  if(m.foot)for(const [i,f] of o.feet.entries()){f[0]=e[i]??e;for(let i=0;i<4;i++)f[i+1]=m.foot[i];f[1]+=(m.splay||0)*Math.sin(Math.PI*w);}
}
// Bars or bike get going gently and come to rest gently. c: rounds since the start, left: rounds to go. Turns from the straight position.
const START=.32,REST=.012,AGAIN=.3,WAIT=.7,gently=x=>{x/=START;return START*x*x*(2-x);};
const around=(c,left)=>left<START?-gently(START*Math.max(0,left-REST)/(START-REST)):c<START?gently(c):near(c);
// From 0 to 1 with as little force as possible: speeds up over the first part r, slows down over the last.
const glide=(x,r=.5)=>{x=clamp(x);const k=.5/r/(1-r);return x<r?k*x*x:x>1-r?1-k*(1-x)*(1-x):(x-r/2)/(1-r);};
// Leaves at once and slows down on the way: the rounds themselves begin gently.
const lift=x=>x<1?x*(2-x):1;
// From value a with slope m to value b, where it stops.
const ease=(x,a,m,b)=>{x=clamp(x);return a*(1+x*x*(2*x-3))+m*x*(1-x)*(1-x)+b*x*x*(3-2*x);};

/** Loads both riders' art once; the result builds a rider into a parent. */
export async function loadRiders(kit) {
  const [faces,headgear,styles,gear,bikes]=await Promise.all([loadFaces(kit),loadHeadgear(kit),loadHair(kit),loadGear(kit),loadBikes(kit)]);
  return (parent,name)=>createRider(parent,name,{faces,headgear,styles,gear,bikes});
}

export function createRider(parent,name,{faces,headgear,styles,gear,bikes}) {
  const y=name==='Yuki',size=SIZE[name],who=name.toLowerCase(),[ARM,LEG]=BONES[who];
  const root=group(parent),roll=group(root,0,.89*size,0),spin=group(roll),local=group(spin,0,-.89*size,0);
  root.name=name;local.scale.setScalar(size);local.updateMatrix();
  const {bike,fork,wheels,setCrank,pedals}=bikes.build(who,local),handlebar=wheels[0].parent;
  const body=group(local),head=group(local),face=faces.build(who,head),hair=styles.build(who,face.root),{limbs}=gear.build(who,{body,local});
  headgear.build(who,face.root);
  const joint=vec(),breeze=[1.7,0,1.2],gaze=[0,0],seen=vec(),mood={time:0,dt:0,look:gaze,effort:0},air={time:0,dt:0,wind:breeze,speed:0};
  let was=0;

  // ---- what the pose is: a function of the rider's numbers and of time, nothing else
  function figure(o,r,time,idle,go=r) {
    for(const row of o.rows)row.fill(0);
    const {hip,torso,nod,bars,bike:frame,all,feet}=o,k=r.style,aloft=r.air>0,t=r.flown;
    const left=aloft?Math.max(0,(r.to-r.s)/Math.max(1,r.speed)):9,since=landed(r),note=r.airs?.at(-1);
    // Riding: the body follows the pedals and leans into the bends.
    const sway=.007*Math.sin(time*2+(y?1:0)),load=idle?0:Math.min(1,r.cadence/8),pedal=Math.sin(r.crank);
    hip[0]=-r.lean*.144+.019*pedal*load;hip[1]=.949+(idle?-.01:.02*load)+sway+.012*Math.cos(r.crank*2)*load;hip[2]=.202+.021*(1-load);
    torso[0]=(idle?-.5:-.749)-.092*load;torso[2]=-r.lean*.18+.028*pedal*load;
    nod[0]=idle?-.023:torso[0]*.17;nod[1]=idle?(y?.645:-.67)+sway*3:-r.lean*.44;nod[2]=sway*2;
    bars[1]=-r.steer*.16;
    if(idle)return;

    // Before a jump the knees bend, by themselves a little and further with the button. Let go on a ramp, the push waits
    // for the lip: race.mjs keeps it in r.pop, less the further away the lip was.
    if(!aloft){
      const lip=LIPS[r.next],d=lip?lip.s-r.s:99,ramp=lip?lip.ramp:1,held=Math.max(r.load,r.pop/(1-.5*clamp(d/ramp)));
      // The legs begin to push just before the wheels leave.
      const bend=(1-(1-smooth(held))*(1-.36*smooth(1-d/ramp/.85)))*(1-.5*smooth((1.9-d)/3.4));
      hip[1]-=.035*bend;hip[2]+=.16*bend;torso[0]-=.42*bend;nod[0]+=.12*bend;
    }else{
      // Push off, float with bent knees, stretch towards the ground.
      const push=(.5+.5*smooth(charge))*hump(t,0,.17,.19,.50),float=smooth(t/.3)*smooth(left/.24),open=smooth(1-left/.3);
      hip[1]+=.085*push+.012*float+.05*open;hip[2]+=-.065*push+.06*float;torso[0]+=.26*push-.07*float+.12*open;nod[0]+=-.04*float-.13*open;
      // A hop pulls the front wheel up first and lets the back wheel follow.
      if(r.lip<0){const up=(.55+.45*smooth(charge))*hump(t,0,.09,.12,.30);all[0]+=.26*up-.10*hump(t,.12,.30,.34,.55);hip[2]+=.09*up;torso[0]+=.10*up;}
    }
    // A flip throws the head first, then everything pulls in. Forwards the chest dives over the bars.
    const turn=smooth(Math.abs(r.flipV)/1.1)*smooth((t-go.flipT)/.13),far=Math.abs(r.flip-go.begun);
    if(turn){
      if(r.flipV>0){const out=turn*(1-smooth(far/.3)),in_=turn*smooth((far-.04)/.26);torso[0]+=.30*out-.26*in_;hip[1]-=.02*in_;hip[2]+=.03*out+.13*in_;nod[0]+=.46*turn;}
      else{torso[0]-=.42*turn;hip[1]+=.03*turn;hip[2]+=.06*turn;nod[0]-=.36*turn;}
    }
    // Head and shoulders lead a spin. Backwards on the ground they look over the shoulder until the bike has come round.
    const lead=clamp(Math.sign(r.spinV)*smooth(Math.abs(r.spinV)/.9)*smooth((t-go.spinT)/.13)+Math.sign(r.spin)*(aloft?1:-1)*smooth((Math.abs(near(r.spin))-.2)/.15),-1,1);
    torso[1]-=.26*lead;torso[2]-=.10*lead;nod[1]-=.70*lead;hip[0]+=.02*lead;

    // One style move on top.
    if(k>=0){
      const m=MOVES[k],hold=TRICKS[k].kind==='hold',side=r.lane>0?-1:1;
      if(hold){
        const w=m.lag?glide((r.reach-m.lag)/(1-m.lag),m.ramp):glide(r.reach);strike(o,m,w,glide(r.reach*(m.quick||1.1)),side);
        if(m.steer){
          // The fork is fixed to the frame: all it can do is turn about the steering axis.
          free.setFromEuler(TILT.set(...frame,'YXZ')).multiply(TOE.setFromAxisAngle(HEAD,bars[1]*(1-w)+m.steer*side*w));
          TILT.setFromQuaternion(free,'YXZ');bars[0]=TILT.x;bars[1]=TILT.y;bars[2]=TILT.z;
        }
      }else{
        // Another round is asked for while the last one already comes to rest: then everything goes on from there without a stop.
        const c=r.whirl,rest=r.rounds-c,q=r.rounds-1-again,x=(c-again)/AGAIN,more=r.rounds>1&&x<1,e=.002;
        // Off within l rounds, and back on during the last b.
        const off=(l,b)=>{const free=x=>glide((x-REST)/b);return more?ease(x,free(q),(free(q-e)-free(q+e))/2/e*AGAIN,1):lift(c/l)*free(rest);};
        const late=x=>around(again+x,q-x)-near(again+x),a=more?near(c)+ease(x,late(0),(late(e)-late(-e))/2/e*AGAIN,0):around(c,rest),w=off(m.lift,m.away);
        if(k===BAR){strike(o,m,off(m.lift,.56),w,side);bars[1]+=tau*a;} // aside, for a view of the bars, and back before the hands are
        // The frame comes round from one side: the foot there leaves last and is the last one back.
        if(k===TAIL){const first=off(.16,.42),last=off(.26,.24);strike(o,m,w,side>0?[last,first]:[first,last]);frame[1]+=tau*a*side;}
        if(k===SARAN)wrap(o,c,w,-side);
      }
    }

    // The landing: legs and arms give way and push back, deeper after a long flight. The hips go down behind the saddle.
    if(since<.6){
      const c=clamp(.3+.45*(note?.air??1),.3,1.3)*1.75*Math.sin(Math.PI*since/.3)*Math.exp(-5.5*since)*(1-smooth((since-.42)/.18));
      hip[1]-=.05*c;hip[2]+=.22*c;torso[0]-=.50*c;nod[0]+=.10*c;
    }
    if(r.wobble){
      const s=since<9?since:1.25-r.wobble;
      if(s+r.wobble<.8){
        // Sketchy: the front wheel and the hips take a moment to agree.
        const e=smooth(s/.07)*smooth(r.wobble/.26);
        bars[1]+=.34*e*Math.sin(s*21);all[2]+=.07*e*Math.sin(s*21-.9);torso[2]-=.13*e*Math.sin(s*21-.9);hip[0]+=.03*e*Math.sin(s*21);nod[2]+=.10*e*Math.sin(s*21-1.6);
      }else{
        // Crash: both feet fly off, the bike swings from side to side under the rider, then the feet find the pedals again.
        const e=smooth(s/.10)*smooth(r.wobble/.40),q=s*12.5,off=hump(s,.05,.22,.72,1.02);
        bars[1]+=.70*e*Math.sin(q+.7);all[2]+=.27*e*Math.sin(q);torso[2]-=.44*e*Math.sin(q-.3);torso[0]+=.16*off;hip[0]+=.06*e*Math.sin(q);
        nod[2]+=.24*e*Math.sin(q-1.1);nod[0]+=.10*e*Math.sin(q*2);
        for(const [i,f] of feet.entries()){const d=i?1:-1,p=q*1.1+(i?0:2.2);f[0]=off;f[1]=.52+.09*Math.sin(p);f[2]=-.62+.09*Math.cos(p);f[3]=-.38-.10*Math.sin(p+d);f[4]=.35;}
      }
    }
  }
  // Saran wrap: the leg on the side of the camera swings over the bars and once around the grip, whose hand is up in the air.
  function wrap(o,c,w,d) {
    const i=d>0?1:0,p=tau*around(c,9),hand=o.hands[i],foot=o.feet[i];
    lean(o.hip,[-.05,1.08,.0],w,d);lean(o.torso,[-.50,.10,.20],w,1,d,d);lean(o.nod,[-.16,-.25,0],w,1,d,d);
    hand[0]=w;hand[1]=.62;hand[2]=.70;hand[3]=-.12;
    // The circle is given in the space of the bike, so that the shoe keeps clear of bar and tyre.
    at.set(d*(.46+.22*Math.sin(p))-o.hip[0],1.09-.09*Math.cos(p)-o.hip[1],-.42+.22*Math.cos(p)-o.hip[2]);
    at.applyQuaternion(free.setFromEuler(TILT.set(...o.torso,'XYZ')).invert());
    foot[0]=w;foot[1]=(at.x*d-.081)/LEG/2;foot[2]=at.y/LEG/2;foot[3]=at.z/LEG/2;foot[4]=.15;
  }

  // ---- how the pose gets onto the bike, the body and its limbs
  const landed=r=>r.feedback?2.1-r.feedback:9; // seconds ago
  const now=sheet(),old=sheet(),gap=sheet(),last={...rider(name,1),begun:0,flipT:0,spinT:0},change={...last};let charge=0,again=0,changed=0,fell=0,hit=0,deepest=0,raised=0,kept=0;
  const at=vec(),dir=vec(),pole=vec(),X=vec(),Y=vec(),Z=vec(),M=new T.Matrix4(),free=new T.Quaternion();
  // For every arm and leg: length of a bone, root in the body, place on the bike, and what the pose says about it.
  const parts=limbs.flatMap((l,i)=>{
    const d=i?1:-1,part=(o)=>({l,d,i,root:vec(),tip:vec(),spot:vec(),turn:new T.Quaternion(),...o});
    return [part({arm:true,L:ARM,from:vec(d*.163,.371,0),on:handlebar,seat:vec(d*.38,1.006,-.379),end:vec(0,.029,.024),hint:ELBOW,row:'hands'}),
      part({arm:false,L:LEG,from:vec(d*.081,-.002,.008),on:pedals[i],seat:vec(0,.076,.029),end:vec(0,.012,.029),hint:KNEE,row:'feet'})];
  });
  // Where wrist and ankle are while the hand holds the grip and the foot stands on the pedal, in the space of the rider.
  function contact(q) {
    q.spot.copy(q.seat);q.turn.identity();
    for(let o=q.on;o!==local;o=o.parent){o.updateMatrix();q.spot.applyMatrix4(o.matrix);q.turn.premultiply(o.quaternion);}
  }
  // How much too far something is for an arm or leg. Begins softly: a limb that gets straight at full speed would snap.
  const EDGE=.04,over=(span,L)=>{const x=span-1.95*L;return x<-EDGE?0:x>EDGE?x:(x+EDGE)**2/EDGE/4;};
  function aim(q,o) {
    const row=o[q.row][q.i];
    q.root.copy(q.from).applyQuaternion(body.quaternion).add(body.position);q.off=row[0];q.tip.copy(q.spot);
    if(!q.off)return;
    at.set(q.d*row[1],row[2],row[3]).multiplyScalar(2*q.L).applyQuaternion(body.quaternion).add(q.root);q.tip.lerp(at,q.off);
    const span=dir.subVectors(q.tip,q.root).length();q.tip.addScaledVector(dir,-over(span,q.L)/span*q.off);
  }
  // What is left of a turn at the landing runs out in race.mjs: k times the rest a second, top at most. That begins with a
  // jerk. This much is missing s seconds later to a turn that gets going gently.
  const left={flip:0,spin:0,tilt:0},odd={flip:0,spin:0,tilt:0}; // odd: the same from the landing before, if that was only just now
  function late(a,s,k,top) {
    const A=Math.abs(a),t=(A-top/k)/top;if(!A||s>1.5)return 0;
    return a*Math.min(k,top/A)*s*(t<=0?Math.exp(-k*s):s<t?1-top*s/A:top/k/A*Math.exp(-k*(s-t)));
  }
  // How much it was at the landing, from what is left s seconds later.
  const before=(a,s,k,top)=>{const A=Math.abs(a),t=Math.log(top/k/A)/k;return Math.sign(a)*(A>=top/k?A+top*s:t>=s?A*Math.exp(k*s):top/k+top*(s-t));};
  // How far the lower wheel is under the ground, which is level in the space of the root.
  function sunk() {
    roll.updateMatrix();spin.updateMatrix();M.multiplyMatrices(roll.matrix,spin.matrix).multiply(local.matrix);let low=0;
    for(const w of wheels){
      at.copy(w.position);X.set(1,0,0);
      for(let o=w.parent;o!==local;o=o.parent){at.applyMatrix4(o.matrix);X.applyQuaternion(o.quaternion);}
      const lean=X.transformDirection(M).y;low=Math.min(low,at.applyMatrix4(M).y-.374*size*Math.sqrt(1-Math.min(1,lean*lean)));
    }
    return -low;
  }
  // The same for the rider. Shoes and gloves may touch the ground, a helmet stays a hand's breadth above it: this must not hurt.
  function deep() {
    roll.updateMatrix();const e=M.multiplyMatrices(roll.matrix,spin.matrix).multiply(local.matrix).elements;let low=0;
    const see=(p,r)=>{low=Math.min(low,e[1]*p.x+e[5]*p.y+e[9]*p.z+e[13]-r*size);},on=(o,y,z)=>at.set(0,y,z).applyQuaternion(o.quaternion).add(o.position);
    see(on(head,.02,0),.35);
    for(const l of limbs){see(l.glove.position,.07);see(on(l.shoe,-.03,-.11),.05);see(on(l.shoe,-.03,.05),.05);}
    return -low;
  }
  // After a crash they bounce off the ground like a ball and come upright on the way.
  const arc=x=>x>0&&x<1?4*x*(1-x):0;
  const bounce=r=>{const s=landed(r);return r.wobble&&s+r.wobble>.8?(.10+.42*fell)*arc(s/.44)+(.05+.10*fell)*arc((s-.44)/.26):0;};
  function apply(o,r,idle) {
    const {hip,torso,nod,bike:frame,bars,shift,all}=o,s=landed(r),fade=1-smooth(s/.25);
    // Lean about the wheels while they are on the ground, about the middle in the air. The root leans into the bend about
    // the line of the trail: a bike that stands across it would dig one wheel in, so it stays upright until it has come round.
    const turned=r.spin+late(left.spin,s,9,2.6)+odd.spin*fade,side=all[2]+r.lean*smooth(Math.abs(Math.sin(Math.PI*turned))/.3);
    const high=(Math.cos(side)*.89+bounce(r))*size;roll.position.set(-Math.sin(side)*.89*size,high,0);
    roll.rotation.set(tau*(r.flip+late(left.flip,s,13,99)+odd.flip*fade)+all[0],0,(r.air?r.tilt:0)+(left.tilt+odd.tilt)*fade+all[1]+side);
    spin.rotation.set(0,-tau*turned,0);
    bike.position.set(shift[0],.83+shift[1],-.42+shift[2]);bike.rotation.set(frame[0],frame[1],frame[2],'YXZ');
    fork.position.copy(bike.position);fork.rotation.set(bars[0],bars[1],bars[2],'YXZ');
    // Scale the angular displacement to each bicycle's actual rolling radius.
    for(const w of wheels)w.rotation.x=-r.wheel/size;
    setCrank(r.crank);
    body.position.fromArray(hip);body.rotation.set(torso[0],torso[1],torso[2]);
    // While bars or frame whirl around, hands and feet wait for them where they come to rest.
    for(const q of parts){
      const part=q.arm?fork:bike,yaw=part.rotation.y,off=Math.min(1,4*o[q.row][q.i][0]);
      part.rotation.y+=(WAIT*Math.sign(yaw)*(1-Math.exp(-Math.abs(yaw)/WAIT))-yaw)*off;contact(q);part.rotation.y=yaw;
    }
    // A bike that comes down crooked touches the ground with one wheel first and stands on that one until it is straight.
    const close=r.air?1-smooth((r.to-r.s)/Math.max(1,r.speed)/.22):1,wheel=close&&sunk();roll.position.y+=close*wheel;
    // Nobody's arms or legs grow: where one would have to, the body comes along. The gallery pose fits as it is.
    for(let n=idle?4:0;n<4;n++)for(const q of parts){
      aim(q,o);if(q.off===1)continue;
      const span=dir.subVectors(q.tip,q.root).length(),e=over(span,q.L);
      if(e)body.position.addScaledVector(dir,e/span*(1-q.off)*.7);
    }
    head.rotation.set(nod[0],nod[1],nod[2]);
    // The neck stands in the shirt's collar like a joint: the head turns and nods about it.
    head.position.copy(COLLAR).applyQuaternion(body.quaternion).add(body.position).sub(joint.copy(NECK[who]).applyQuaternion(head.quaternion));
    for(const q of parts){
      aim(q,o);
      const {l,d,L,root:a,tip:b}=q,long=dir.subVectors(b,a).length(),span=q.off?Math.min(1.996*L,long):long;dir.normalize();b.copy(a).addScaledVector(dir,span);
      if(q.off){
        // A free hand carries on the line of the forearm, a free foot stands on the shin.
        pole.copy(q.hint);pole.x*=d;pole.addScaledVector(dir,-pole.dot(dir)).normalize();
        at.addVectors(a,b).multiplyScalar(.5).addScaledVector(pole,Math.sqrt(Math.max(.00016,L*L-span*span/4)));
        Z.subVectors(at,b).normalize();
        if(q.arm){Y.set(0,.55,.83).applyQuaternion(body.quaternion);Y.addScaledVector(Z,-Y.dot(Z)).normalize();X.crossVectors(Y,Z);}
        else{X.crossVectors(dir,pole);Y.copy(Z);Z.crossVectors(X,Y);}
        free.setFromRotationMatrix(M.makeBasis(X,Y,Z));if(!q.arm)free.multiply(TOE.setFromAxisAngle(RIGHT,o.feet[q.i][4]));
        if(q.arm)q.turn.slerp(free,q.off);
        else{
          // The toes go down and over, never the short way round through the shin.
          free.premultiply(rest.copy(q.turn).invert());let a=2*Math.atan2(free.x,free.w);a-=tau*Math.round((a+1.57)/tau);
          TOE.setFromAxisAngle(RIGHT,-a);free.multiply(TOE);q.turn.multiply(rest.identity().slerp(free,q.off)).multiply(TOE.setFromAxisAngle(RIGHT,a*q.off));
        }
      }
      const g=q.arm?l.glove:l.shoe;g.quaternion.copy(q.turn);g.position.copy(b).sub(at.copy(q.end).applyQuaternion(q.turn));
      if(q.arm)l.arm(a,b);else l.leg(a,b);
    }
    // Who comes down on head, hands or feet is caught before they get there, and let down again while the turn runs out:
    // evenly, for they come round so fast that following the lowest part would throw them about.
    if(close&&!idle&&(r.air||s<2)){
      const under=deep();deepest=under?under+close*wheel:0;
      roll.position.y+=close*Math.max(0,Math.max(deepest,r.air?0:hit*(1-smooth(s/.3)))-wheel);
    }
    // A bike that takes off while it still stands on one wheel is not dropped into the ground.
    if(r.air&&kept)roll.position.y=Math.max(roll.position.y,high+kept*(1-smooth(r.flown/.3)));
    raised=roll.position.y-high;
  }
  const TOE=new T.Quaternion(),rest=new T.Quaternion(),RIGHT=vec(1,0,0),HEAD=vec(0,1,.35).normalize(),TILT=new T.Euler();

  // The pose from before the change: the numbers move on, since seconds up to the change and age seconds after it.
  function carry(since,age,time,idle) {
    const go=since+age,{s,flown,whirl}=change;
    change.s+=change.speed*go;if(change.air)change.flown+=go;change.whirl+=change.whirlV*(since+(1-Math.exp(-14*age))/14);
    figure(old,change,time,idle,change);Object.assign(change,{s,flown,whirl});
  }

  // Flips and spins turn everything, one style move at a time comes on top.
  // watch: a camera the rider looks at, in the gallery. turn: an extra turn of the head there.
  function pose(r,time,idle=false,watch=null,turn=0) {
    // Between ground and air the numbers jump. The pose goes over from the one before, which moves on for that moment.
    const age=r.air?r.flown:landed(r);
    if(!r.air!==!last.air){
      // Off again right after a landing, or down again: what the last change had not finished yet runs out along with this one.
      const s=landed(last),young=(last.air?last.flown:s)<.34;
      Object.assign(change,last);changed=was;kept=raised;
      if(young)figure(old,change,was,idle,change);
      gap.rows.forEach((row,i)=>{for(let j=0;j<row.length;j++)row[j]=young?now.rows[i][j]-old.rows[i][j]:0;});
      if(!r.air){const w=1-smooth(s/.25);odd.flip=late(left.flip,s,13,99)+odd.flip*w;odd.spin=late(left.spin,s,9,2.6)+odd.spin*w;odd.tilt=(left.tilt+odd.tilt)*w;}
      if(!r.air){left.flip=before(r.flip,age,13,99);fell=Math.abs(near(left.flip))*2;left.spin=before(r.spin,age,9,2.6);left.tilt=last.tilt*Math.exp(-7*clamp(time-was-age,0,.1));
        // How deep head, hands and feet would have got at that moment.
        deepest=0;carry(clamp(time-was-age,0,.1),0,time,idle);apply(old,{...r,flip:left.flip,spin:left.spin,feedback:2.1},idle);hit=deepest;
      }
    }
    // A flip begins where the one before stopped. tricks.mjs takes whole turns off when it goes the other way.
    if(r.flipV*last.flipV>0)last.begun+=Math.round(r.flip-last.flip);else{last.begun=r.flip;last.flipT=last.flown;}
    if(!(r.spinV*last.spinV>0))last.spinT=last.flown;
    charge=r.air&&!change.air?Math.max(change.load||0,change.pop||0):charge;
    if(r.style===last.style&&r.rounds===last.rounds+1&&last.rounds)again=Math.max(r.rounds-1.2,last.whirl); // tricks.mjs asks at .2
    figure(now,r,time,idle,last);now.nod[1]+=turn;
    if(age<.34&&!r.air===!!change.air){
      // A move that the landing cut off needs longer to come back.
      const k=change.style,out=!change.air||k<0?0:TRICKS[k].kind==='hold'?change.reach:Math.min(1,4*Math.abs(near(change.whirl)));
      const w=1-smooth(age/(.16+.18*out));carry(clamp(time-changed-age,0,.1),age,time,idle);
      now.rows.forEach((row,i)=>{for(let j=0;j<row.length;j++)row[j]+=(old.rows[i][j]+gap.rows[i][j]-row[j])*w;});
      for(const q of now.hands)q[0]=clamp(q[0]);for(const q of now.feet)q[0]=clamp(q[0]);
    }
    Object.assign(last,r);
    apply(now,r,idle);
    express(r,time,idle,watch);
  }
  // Eyes, breath of wind in the hair, and the strain of racing.
  function express(r,time,idle,watch) {
    mood.time=air.time=time;mood.dt=air.dt=Math.max(0,Math.min(.1,time-was));was=time;
    gaze[0]=gaze[1]=0;
    if(watch){
      head.updateWorldMatrix(true,false);face.root.worldToLocal(seen.setFromMatrixPosition(watch.matrixWorld));
      gaze[0]=clamp(Math.atan2(seen.x,-seen.z),-.42,.42);gaze[1]=clamp(Math.atan2(seen.y,Math.hypot(seen.x,seen.z)),-.3,.3);
    }
    mood.effort=idle?0:clamp((r.speed-6)/14);
    air.speed=idle?0:r.speed;
    face.update(mood);hair.update(air);
  }
  return {root,pose,size,pedals,wheels,limbs,head,body,local,face};
}
