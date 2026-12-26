// Helmets for both riders, in head space (origin at eye height, Y up, the face
// looks along -Z). The parent brings the head's own scale.
//   const headgear=await loadHeadgear(kit);headgear.build('yuki',face.root);
import * as T from 'three';
import {fuse,shades,cast,spend} from './gear.mjs';

// A polynomial written out in GLSL: k[0]+k[1]*x+k[2]*x*x+...
const poly=(k,x)=>k.reduceRight((sum,v)=>sum?`(${sum}*${x}+${v.toFixed(5)})`:v.toFixed(5),'');

// The visor hangs a finger's width in front of the brow, too close for the
// shadow maps to resolve. Its outline is known, so its shadow is worked out
// here: follow the sun ray up to the brim and see whether it lands inside.
// KIDS.brim holds radius and height of the outline as polynomials in cos(azimuth).
const BRIM=({r,h})=>({
  vertexHead:'out vec3 vSunHead;',vary:'vSunHead=transpose(mat3(modelMatrix))*uSun.xyz;',
  fragmentHead:/* glsl */`
in vec3 vSunHead;
float rrBrimR(float c){return ${poly(r,'c')};}
float rrBrimH(float c){return ${poly(h,'c')};}
float rrBrim(vec3 p,vec3 l){
  if(l.y<.03)return 1.;
  vec2 o=vec2(p.x,.01-p.z),q=o;float t=0.,c;      // plan view about the crown: right, forward
  for(int i=0;i<4;i++){c=clamp(q.y/max(length(q),1e-4),.33,1.);t=(rrBrimH(c)-p.y)/l.y;q=o+vec2(l.x,-l.z)*t;}
  float d=max(length(q),1e-4),w=.0008+max(t,0.)*rrDisc*1.3;c=q.y/d;
  return 1.-smoothstep(-w,w,rrBrimR(clamp(c,.33,1.))-d+.001)*smoothstep(.0004,.003,t)*smoothstep(.36,.48,c);
}`,
  // Blue of the third map: 1 is metal, .08 to .38 says how much sky falls through
  // the vents on foam, pads and hair, more than screen-space occlusion leaves.
  // The sun also fades in softly, so small triangles never show at the edge of light.
  surface:`s.shade*=smoothstep(-.02,.22,dot(G,uSun.xyz))*rrBrim(vLocal,normalize(vSunHead));
  float lit=s.metal<.5?saturate((s.metal-.08)/.3):0.;s.metal=s.metal<.5?0.:s.metal;
  if(lit>0.)s.glow+=s.albedo*vec3(1.,.86,.7)*rrIrradiance(normalize(N+vec3(0.,.8,0.)))*lit*.28;`
});

const KIDS={
  preston:{coat:[.16,.32],pitch:-.03,drop:0,
    brim:{r:[0.19673,-0.14668,0.96656,-2.53388,3.27051,-1.82744,0.34418],h:[0.08192,-0.34032,1.52362,-3.15724,3.53635,-1.98001,0.43918]}},
  yuki:{coat:[.36,.26],pitch:-.11,drop:.005,
    brim:{r:[0.13240,0.72834,-3.03485,6.73585,-7.92816,4.71866,-1.11229],h:[-0.54239,6.04591,-26.05996,59.17708,-73.45107,47.30338,-12.36885]}}
};

export async function loadHeadgear(kit) {
  const [{meshes},preston,yuki]=await Promise.all([
    kit.assets.pack('models/headgear.rrm'),
    kit.assets.maps('textures/headgear/headgear_preston'),
    kit.assets.maps('textures/headgear/headgear_yuki')
  ]);
  const maps={preston,yuki},made={},shapes={};
  // One lacquered and one plain material per child, both on the same maps.
  function materials(name) {
    if(made[name])return made[name];
    const k=KIDS[name],base={...maps[name],tangents:true,dynamic:true,...BRIM(k.brim)};
    return made[name]={
      shell:kit.surface({...base,name:name+' shell',clearcoat:k.coat[0],clearcoatRoughness:k.coat[1]}),
      plain:kit.surface({...base,name:name+' trim'}),
    };
  }
  // Two draws per helmet. The shell is lacquered, the foam and straps are matte.
  function shape(name) {
    if(shapes[name])return shapes[name];
    const parts=['shell','foam','straps'].map(k=>({g:meshes[name+'_helmet_'+k]}));
    // Tilt the whole helmet so BRIM still sees the original visor in local space.
    // Undo the tilt and drop on the straps to keep the buckle under the chin.
    const {pitch,drop}=KIDS[name];
    parts[2].g.translate(0,drop,0).rotateX(-pitch);
    const make=fuse(parts),shell=parts[0],trim=make(q=>q===shell?null:q.g.index.array),ball=make();ball.computeBoundingSphere();trim.boundingSphere=ball.boundingSphere;
    const set={shell:make(q=>q===shell?q.g.index.array:null),trim,shades:shades(kit,parts,make,{pick:(q,k)=>k<2||q===shell})};
    set.shell.boundingSphere=ball.boundingSphere;spend(parts);return shapes[name]=set;
  }
  return {
    build(name,parent) {
      name=String(name).toLowerCase();const m=materials(name),g=shape(name),root=new T.Group();root.name=name+' headgear';parent?.add(root);
      root.rotation.x=KIDS[name].pitch;
      root.position.y=-KIDS[name].drop;
      const parts={shell:kit.mesh(g.shell,m.shell,{parent:root,cast:false}),trim:kit.mesh(g.trim,m.plain,{parent:root,cast:false})},lift=cast(kit,parts.trim,g.shades);
      return {root,parts,remove(){lift();for(const p of Object.values(parts))kit.remove(p);root.removeFromParent();}};
    }
  };
}
