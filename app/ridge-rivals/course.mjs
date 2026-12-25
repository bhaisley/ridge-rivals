// The shape of the land. Pure functions of course position (s metres downhill,
// x metres right of the centre line), shared by terrain, planting and the park.
// Race simulation surfaces come from race.mjs and are never altered here.
import {base,center,bank,clamp,mix,LANE,FINISH,HITS,smooth,surface} from './race.mjs';

export const BRIDGE=[303,339];
export const ramp=surface;
export const lakeLevel=()=>base(988)-4;
export const riverLevel=()=>base(321)-8;
// The arm of the lake that the village stands on, 1 at its rim. Planting and stones go by this.
export const basin=(s,x)=>Math.hypot((x+33)/16.5,(s-933)/57);
// The whole lake, about .9 at the waterline and 1 on the rise around it: that arm
// and the wide water west of it.
const meld=(a,b,w)=>{const h=clamp(.5+(b-a)/w);return mix(b,a,h)-w/2*h*(1-h);};
export function lakeEdge(s,x) {
  const arm=basin(s,x);if(x>-7||s<800||s>1090)return arm;
  return meld(arm,Math.hypot((x+75+.35*Math.max(0,s-955))/46,(s-948)/86),.5);
}
// Where the bank beside the left lane falls away at once and the water lies open below.
export const lookout=s=>smooth((s-889)/9)*smooth((934-s)/8);
// Height of the ground in and around the lake. The wide water is deep: whatever the valley forest plants there stays below.
export const shore=(s,x,rough)=>{const b=lakeEdge(s,x);return lakeLevel()-4+smooth((b-.66)/.44)*7+rough*.3-(x<-55?44*smooth((.88-b)/.16)*smooth((-55-x)/4):0);};
export const ribbon=s=>smooth((s-303)/9)*smooth((339-s)/9);
export const autumn=s=>smooth((s-535)/100)*smooth((808-s)/80);
export const forestDepth=s=>smooth((s-133)/35)*smooth((367-s)/48);
export const meadow=s=>smooth((s-352)/30)*smooth((560-s)/40);
export const opening=s=>s<14||s>FINISH-45||HITS.some(h=>s>=h.s-15&&s<=h.s+h.flight+17);

const hash=(x,y)=>{const z=Math.sin(x*12.45+y*64.21)*35238.5;return z-Math.floor(z);};
export function noise(x,y) {
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}
export const fractal=(x,y)=>noise(x,y)*.54+noise(x*2,y*2)*.26+noise(x*4,y*4)*.125+noise(x*8,y*8)*.075;

// Height of the bare ground. Within the two lanes it is the riding surface
// without the jump ramps (add ramp(s) for those).
export function ground(s,x) {
  const off=Math.abs(x)-LANE;
  if(off<=3) return base(s)+bank(s,off*Math.sign(x))-.015;
  const side=smooth((off-3)/9);
  const rough=(fractal(x/20,s/23)-.46)*12;
  let y=base(s)+bank(s,3*Math.sign(x))*(1-side)+side*(rough+1-Math.max(0,off-18)*.58);
  const open=x<-7.5?lookout(s):0;if(open)y=mix(y,base(s)+bank(s,-3)-1.15*(-x-7.5),open);
  if(s>=BRIDGE[0]&&s<=BRIDGE[1])y-=ribbon(s)*14*smooth((off-3)/3);
  if(x<-8&&s>850&&s<1016){
    y=mix(y,shore(s,x,rough),smooth((1.4-lakeEdge(s,x))/.24));
  }
  if(x>9&&s>594&&s<765){
    const face=smooth((x-9)/7)*smooth((39-x)/19);
    y+=(8+rough*1.35)*face*smooth((s-598)/54)*smooth((760-s)/48);
  }
  return y;
}
// World position of a course coordinate, h metres above the ground.
export const place=(s,x,h=0)=>[center(s)+x,ground(s,x)+h,-s];
export {base,center,bank,clamp,mix,smooth,LANE,FINISH,HITS};
