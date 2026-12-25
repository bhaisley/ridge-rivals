// Ground that is spoken for, shared by everything that is planted or laid down.
import {basin,FINISH,HITS} from './course.mjs';
import {creek} from './land.mjs';

export const TAU=Math.PI*2;
export function rng(a) {return ()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}

// Stretches that belong to buildings, tents, crowds and signs: [from s, to s, from x, to x].
const KEEP=[[-14,16,7,18],[-14,16,-16,-7],[FINISH-24,FINISH+16,7,19],[FINISH-24,FINISH+16,-19,-7],
  ...HITS.filter(h=>h.judged).flatMap(h=>[[h.s+h.flight-19,h.s+h.flight+1,9,13],[h.s+h.flight-19,h.s+h.flight+1,-13,-9]]),[FINISH+19,FINISH+47,-12,12],
  // the houses of the lake village and the landings at its two gates
  [883,888.8,-11.8,-9.5],[974.6,981,-11.9,-9.5],[992.4,1001.6,-26.1,-16.9],[992.3,1000.7,-36.7,-28.3],[998.8,1007.2,-45.2,-36.8],[979.3,989.7,-38.7,-28.3],[990.1,994.9,-28.4,-23.6],[996.6,1001.4,-18.2,-13.4]];
export const kept=(s,x,pad=0)=>KEEP.some(([a,b,c,d])=>s>a-pad&&s<b+pad&&x>c-pad&&x<d+pad);
// Under water: the lake or the creek.
export const wet=(s,x)=>(x<0&&basin(s,x)<1.12)||(s>296&&s<348&&Math.abs(s-creek.line(x))<creek.width(x)+1);
