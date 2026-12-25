// Bare rock faces: the bluffs, banks and gorge walls where the ground is too
// steep for soil, and the big modelled blocks that stand in front of them
// (rocks.mjs). Both are painted by rrFace(), and everything in it is a function
// of world position: a bed, a crack, a seep or a mossy ledge that starts in the
// hill runs on over the block. The rock layer is a bedded, jointed cliff (work/
// aaa/art/ground-forest/cliff.py). The same face is laid over it once more,
// about five times larger; ledges and upright joints two to four metres apart
// break it into blocks that can be read from the trail; then ore, seepage and
// moss are worked in.
//   c, hgt, n  the rock layer here: colour, height, (normal x, normal y, roughness, occlusion), all 0 to 1
//   uv         position on the face in 4 m tiles (y runs up the face), dx and dy its derivatives
//   g          geometric normal     damp  0 to 1     copper  share of ore, 0 to 1
//   own        light and dark that a block brings along, about 1     made  0 on the hill, 1 on a block
//   up         comes back: how far the relief looks up, for what grows on it
// Also in reach: vWorld, uSun, uLandC and uLandN (layer 9 is rock, 7 leaves).
export const FACE=/* glsl */`
// The two broad octaves of rrFbm, which is all that shows in seams and stains.
float rrBroad(vec2 p){return .5*rrNoise(p)+.27*rrNoise(p*2.13+7.1)+.115;}
// Height within the stack of beds.
float rrBed(vec3 P,float n1){return P.y+dot(P.xz,vec2(.07,-.05))+.55*(rrNoise(P.xz*.22)-.5)+.10*(n1-.5);}
// Copper Bluff: dark ore and buff beds, rust where the iron weathers out.
vec3 rrOre(vec3 P,float h,float n1,float slow){
  float bed=rrBroad(vec2(h*.95,dot(P.xz,vec2(.035,.045)))),thin=rrNoise(vec2(h*4.3,dot(P.xz,vec2(.12,.10))));
  vec3 ore=mix(vec3(.160,.058,.031),vec3(.415,.157,.066),smoothstep(.36,.60,bed));
  ore=mix(ore,vec3(.51,.31,.185),smoothstep(.59,.70,bed)*.85)*mix(.72,1.18,thin);
  return mix(ore,vec3(.44,.130,.032),smoothstep(.52,.80,slow+.35*(n1-.5))*.72);
}
// Cedar Creek: greenstone, blue-grey and grey-green by turns.
vec3 rrGreenstone(vec3 P,float h,float slow){
  float bed=rrBroad(vec2(h*.80+5.,dot(P.xz,vec2(.03,.04)))),thin=rrNoise(vec2(h*3.7,dot(P.xz,vec2(.10,.12))));
  return mix(vec3(.098,.120,.118),vec3(.172,.194,.164),smoothstep(.36,.64,bed))*mix(.80,1.14,thin)*mix(vec3(.90,1.,1.05),vec3(1.06,1.,.90),slow);
}
// What the wind has swept onto the ledges of the bluff: leaves in the hollows, red soil between them.
vec3 rrLitter(vec3 P,float hgt){
  vec2 q=vec2(P.x,-P.z)/3.2;vec4 l=textureGrad(uLandC,vec3(q,7.),dFdx(q),dFdy(q));
  return mix(vec3(.150,.072,.038)*(.55+.9*hgt),l.rgb*vec3(.95,1.,1.13),smoothstep(.58,.40,hgt-.25*(l.a-.5)));
}
float rrWoods(vec3 P){return smoothstep(-125.,-165.,P.z)*(1.-smoothstep(-395.,-440.,P.z));}
void rrFace(inout vec3 c,inout float hgt,inout vec4 n,vec2 uv,vec2 dx,vec2 dy,vec3 g,float damp,float copper,vec3 own,float made,out float up){
  const float K=.213;const vec3 MEAN=vec3(.219,.207,.181);
  vec3 P=vWorld;vec2 big=uv*K+vec2(.37,.11);
  vec4 m=textureGrad(uLandC,vec3(big,9.),dx*K,dy*K),mn=textureGrad(uLandN,vec3(big,9.),dx*K,dy*K);
  vec2 fine=n.xy-.5,form=mn.xy-.5;
  float n1=hgt*.6+m.a*.4,slow=rrNoise(P.xz*.31+P.y*.17),run_=rrBroad(vec2(dot(P.xz,vec2(1.15,.95)),P.y*.13)),woods=rrWoods(P);
  float steep=smoothstep(.16,.42,1.-abs(g.y)),h=rrBed(P,n1);
  // Ledges and joints. The relief of the stone itself frays their edges.
  float x=uv.x*4.,fray=(m.a-.5)*.55+(hgt-.5)*.16,px=(length(dx)+length(dy))*4.;
  float along=x*.21+1.9*rrNoise(vec2(x*.10,P.y*.09))+fray*.45,post=floor(along),a_=along-post;
  float lift=(h+(rrHash(vec2(post,3.))-.5)*.55)*.46;lift+=.85*rrNoise(vec2(lift*.75,7.))+fray*.40;
  float bank=floor(lift),k=lift-bank;vec2 id=vec2(post,bank);
  float r1=rrHash(id),r2=rrHash(id+31.7),show=steep*smoothstep(.24,.62,slow*.55+r2*.6)*mix(1.,.6,made);
  float under=smoothstep(.72+.16*r1,.985,k)*show,side=min(a_,1.-a_)*4.2,joint=smoothstep(.17+px,.03,side)*step(.52,r2)*show;
  form+=vec2((r1-.5)*.36,(k-.42)*.20*(1.-under)-.22*under)*show*.6;
  n.xy=.5+fine*.85+form*1.5;
  float ao=mix(.25,1.,n.w)*mix(.35,1.,mn.w)*(1.-.72*max(under*under,joint));n.w=ao;
  vec3 was=mix(vec3(1.),c/MEAN,.62)*mix(vec3(1.),m.rgb/MEAN,.52)*own*mix(1.,mix(.70,1.16,r1),show)*(1.-.60*max(under,joint*.8));hgt=mix(hgt,m.a,.55);
  // Water: broad stains below the seams, and in the forest dark wet runs besides. In the shade both would only read as holes.
  float shade=smoothstep(.10,-.45,dot(g,uSun.xyz)),seep=smoothstep(.48,.72,run_+.16*(1.-ao)),grey=rrLuma(was);
  if(woods>0.)seep=mix(seep,max(seep*.6,smoothstep(.53,.63,rrBroad(vec2(dot(P.xz,vec2(1.5,1.3))+11.,P.y*.08))+.14*(.5-hgt))),woods);
  seep*=steep*(1.-.65*shade);
  vec3 stone=mix(vec3(.196,.172,.140)*was,rrGreenstone(P,h,slow)*mix(vec3(grey),was,.35),woods);
  stone*=mix(vec3(1.),mix(vec3(.34,.35,.33),vec3(.20,.225,.215),woods),seep*mix(.8,.92,woods));
  if(copper>0.){
    vec3 red=rrOre(P,h,n1,slow)*mix(vec3(grey),was,.45);
    // Dark varnish below the seams and, in thin runs, the green that gives the bluff its name.
    red*=mix(vec3(1.),vec3(.26,.21,.23),max(seep,smoothstep(.46,.68,run_)*steep*.6)*.85);
    // It clings to the hollows of the stone, so that its edge is as rough as the rock.
    float green=smoothstep(.58,.70,rrBroad(vec2(dot(P.xz,vec2(2.9,2.6))+3.,P.y*.21))+.30*(.55-hgt))*smoothstep(.50,.66,rrNoise(P.xz*.13+P.y*.06+9.))*smoothstep(.72,.36,hgt)*steep;
    stone=mix(stone,mix(red,vec3(.090,.185,.138)*(.35+.80*grey),green*.62),copper);
  }
  // A shaded face is lit by the sunny ground and rock across from it, which the light of the sky alone leaves out.
  c=stone*(1.+.45*shade*steep);n.z-=seep*mix(.20*damp,.34,woods);
  up=g.y*.85+form.y*1.5+fine.y*.5+.30*(slow-.5)+.3*(n1-.5);
  // What the sun never reaches stays green in the wet forest.
  up+=woods*(.16+.34*shade);
}`;
export const CRAG=FACE+/* glsl */`
void rrCrag(inout Soil A,vec2 uv,vec2 dx,vec2 dy,float patchy){
  float up,copper=smoothstep(-560.,-600.,vWorld.z)*(1.-smoothstep(-760.,-790.,vWorld.z));
  rrFace(A.c,A.h,A.n,uv,dx,dy,vNorm,vZ.x,copper,vec3(1.),0.,up);
  // What looks up holds moss where it is damp, crumbs of soil where it is dry,
  // and on the bluff the leaves that the wind has swept into the hollows.
  float shelf=smoothstep(.60,.92,up+.35*(vZ.x-.4));
  vec3 cover=mix(vec3(.105,.070,.044),vec3(.075,.092,.022),smoothstep(.28,.55,vZ.x))*(.55+.9*A.h);
  if(copper*shelf>.02)cover=mix(cover,rrLitter(vWorld,A.h),copper);
  A.c=mix(A.c,cover,shelf*.88);A.n.z=mix(A.n.z,.95,shelf);
}
`;
