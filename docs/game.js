var Yr=[238,805],Od=34,kd=[92,410,604,951],bn=[...Yr,...kd].sort((i,t)=>i-t).map(i=>{let t=Yr.includes(i);return{s:i,judged:t,flight:t?Od:22,ramp:t?13:9,height:t?4.4:2.45}}),Zs=[[31,1.25],[64,-1.25],[142,-1.25],[180,1.4],[211,-1.15],[298,1.4],[337,-1.35],[376,1.1],[460,1.25],[505,-1.2],[544,1.3],[577,-1.35],[663,-1.25],[704,1.15],[748,1.38],[777,-1.4],[866,-1.1],[908,1.3],[1003,-1.25],[1032,1.35]],ae=(i,t=0,e=1)=>Math.min(e,Math.max(t,i)),Yt=(i,t,e)=>i+(t-i)*e;function yt(i){return i=ae(i),i*i*(3-2*i)}var Zr=["Preston","Yuki"],cn=[["Backflip",100,.68,.14],["Frontflip",135,.81,.075],["Tailwhip",125,.75,.1],["Whip",30,.46,.23],["No-hander",75,.56,.19],["Nothing",90,.6,.17],["Superman",95,.64,.17],["Saran wrap",110,.7,.13],["Flat spin 360",120,.74,.105],["Cork spin",140,.83,.065],["Tsunami",130,.79,.09],["Barspin",85,.6,.17],["360",115,.71,.12]].map(([i,t,e,n])=>({name:i,points:t,target:e,window:n})),zd=[[1,42,12],[42,80,-17],[126,168,16],[168,219,-27],[290,352,31],[352,397,-19],[446,490,-17],[490,545,24],[545,591,-19],[641,691,23],[691,744,-27],[744,786,12],[857,900,18],[900,936,-14],[987,1029,11]];function ne(i){let t=0;for(let[e,n,r]of zd)t+=r*yt((i-e)/(n-e));return t}var ln=i=>Math.atan2(ne(i+1)-ne(i-1),2),er=i=>ae((ln(i+6)-ln(i-6))*1.75,-1,1),re=i=>-.135*i+.58*Math.cos(i*.094)+.22*Math.cos(i*.18);function Jl(i,t){for(let e of bn){let n=i-e.s;if(n<-e.ramp)break;if(n<0)return e.height*(1+n/e.ramp)**2;if(n<e.flight)return t?e.height*(1+2/e.ramp*n*(1-n/e.flight)):e.height*Math.max(0,1-n/(e.judged?5:4),1-(e.flight-n)/(e.judged?8:5));if(n<e.flight+e.ramp)return e.height*(1-(n-e.flight)/e.ramp)**2}return 0}var Vd=i=>Jl(i,!0),Kl=i=>Jl(i,!1);function ke(i,t){return ae((Math.abs(t)-1.45)/1.55)**2*(.21+Math.max(0,-Math.sign(t)*er(i))*1.26)}var $r=(i,t=0)=>re(i)+Vd(i)+ke(i,t),jl=(i,t=0)=>Math.atan2($r(i+.55,t)-$r(i-.55,t),1.1),sc=i=>i<0?"Left":"Right";function Hd(i,t,e,n,r){let{name:s,points:o,target:a,window:c}=cn[i],l=(e-t-a)/c,h=Math.abs(r)>2.15,d=t<0||Math.abs(l)>1.55+1e-9||e>.964,u=t<0?"Straight air":d?l<0?"Too early":"Too late":h?"Off line":Math.abs(l)<.35?"Perfect":Math.abs(l)<=1+1e-9?"Clean":"Scrappy",f=Math.round(ae(10-12*Math.abs(l)-(h?9:0),-10,10)),g=d?0:ae(o+f-(n?50:0),0,150);return{id:t<0?-1:i,name:t<0?"Straight air":s,repeated:n,grade:u,execution:f,score:g,bonus:g*10,failed:d}}function Ql(i){let t=Math.min(...i.map(e=>e.raw));return i.map(({raw:e,jumps:n,lane:r,name:s})=>{let o=Math.min(t+2250,e),a=n.reduce((c,l)=>c+l.bonus,0);return{name:s,lane:r,jumps:n,raw:e,capped:o,bonus:a,adjusted:o-a}})}function th(i){let t=[0,1].map(r=>i.reduce((s,o)=>s+o[r].adjusted,0)),e=t[0]===t[1],n=e?i.at(-1)[0].adjusted-i.at(-1)[1].adjusted:t[0]-t[1];return{totals:t,tiebreak:e&&!!n,winner:n===0?-1:n<0?0:1}}function Zl(i,t,e=0){return{name:i,lane:t,selected:e,s:0,x:0,vx:0,speed:0,lean:0,raw:null,hits:[],jumps:[],air:0,started:-1,released:-1,trick:0,steer:0,gas:0,brake:0,boost:0,hit:0,feedback:0,impact:0,wheel:0,crank:0,cadence:0}}function Jr(i="Preston",t=1){let e=t===1?-1:1;return[Zl(i,e),Zl(Zr.find(n=>n!==i),-e)]}function oc(i,t){!i.air&&i.raw===null&&(i.selected=(i.selected+t+cn.length)%cn.length)}function eh(i,t,e){let n=["Easy","Medium","Hard"].indexOf(t),r=i.jumps.length,s=bn[i.hits.length],o=[[3,4,11,3],[0,6,12,5],[1,9,10,1]],a=[[3,3,11,4],[11,3,4,6],[2,8,7,10]],c=s&&!s.judged?a[n][(i.hits.length-r+e-1)%4]:o[n][(e-1)*2+Math.min(r,1)];i.air||(i.selected=c);let l=Zs.find(([g])=>g>=i.s),h=l&&l[0]-i.s<20+n*5?l[1]:0,d=.45*Math.sin(.14*i.s+e),u=ae((h-i.x)*.92-i.vx*.12+[d,.3*d,0][n]+er(i.s)*[0,.12,.26][n],-1,1),f=cn[c].target+(s?.judged?[r?-.22:.18,r?.09:-.06,r?.02:-.015][n]:[.24,.07,.012][n]*(i.hits.length%2?1:-1));return{gas:[.48,.82,.985][n],brake:0,steer:u,trick:!!(s&&i.s>s.s-4&&i.air<f)}}function ac(i,t,e,n){if(i.raw!==null){i.speed*=Math.exp(-e*1.5),i.s+=i.speed*e,i.wheel+=i.speed*e/.37,i.lean*=Math.exp(-e*6);return}let r=i.s,s=er(r),o=bn[i.hits.length];if(o&&i.started<0&&Number.isInteger(t.move)&&cn[t.move]&&(i.selected=t.move),i.steer=t.steer,i.brake=t.brake,i.gas=t.gas,i.boost=Math.max(0,i.boost-e),i.feedback=Math.max(0,i.feedback-e),i.impact=Math.max(0,i.impact-e*2.6),i.air)i.vx*=Math.exp(-e*6);else{let a=ae((Math.abs(i.x)-1.72)/.68),c=12.7+5.25*t.gas-7*t.brake+(i.boost>0?3.2:0)-a*4.4-Math.abs(t.steer)*.48+s*i.lane*.52;i.speed+=ae(c-i.speed,-10,9)*e*(t.brake?2.1:1.22),i.vx+=(t.steer*4.6-s*i.speed*.067-i.x*.48-i.vx)*Math.min(1,e*8);let l=t.gas*(1-t.brake)*Math.min(10.5,i.speed*.56);i.cadence+=(l-i.cadence)*Math.min(1,e*16),i.cadence<.01&&(i.cadence=0),i.crank+=i.cadence*e}i.x=ae(i.x+i.vx*e,-2.47,2.47),i.lean+=((s*.45+t.steer*.29)*(i.air?0:1)-i.lean)*Math.min(1,e*7),i.s+=i.speed*e,i.wheel+=i.speed*e/.37;for(let[a,c]of Zs)r<a&&i.s>=a&&Math.abs(i.x-c)<.84&&(i.boost=1.4,i.hit++,i.speed+=1.65);if(o&&i.s>=o.s){if(i.air=ae((i.s-o.s)/o.flight),i.cadence=0,t.trick&&i.started<0&&i.air<.65&&(i.started=i.air),i.started>=0&&i.released<0&&!t.trick&&(i.released=i.air),i.started>=0){let a=(i.released<0?i.air:i.released)-i.started,c=cn[i.selected],l=c.target-c.window;i.trick=ae(a/l),i.released>=0&&(i.trick=Yt(i.trick,1,yt((i.air-i.released)/.13)))}if(i.air>=1){let a=o.judged&&i.started>=0&&i.jumps[0]?.id===i.selected,c=Hd(i.selected,i.started,i.released<0?1:i.released,a,i.x);c.judged=o.judged,i.hits.push(c),o.judged?(i.jumps.push(c),c.failed&&c.id!==-1&&(i.speed*=.65),c.grade==="Perfect"&&(i.speed+=.75)):(c.bonus=0,c.boost=c.grade==="Perfect"?1.85:c.grade==="Clean"?1.25:0,c.boost?(i.boost=c.boost,i.hit++,i.speed+=1.4):c.failed&&c.id!==-1&&(i.speed*=.88)),i.feedback=2.1,i.impact=1,i.air=0,i.started=-1,i.released=-1,i.trick=0}}i.s>=1050&&(i.raw=Math.round((n+e-(i.s-1050)/i.speed)*1e3))}var uc=[{id:"wasd",label:"WASD",gas:"KeyW",brake:"KeyS",left:"KeyA",right:"KeyD",prev:"KeyQ",next:"KeyE",tricks:["Space"],faces:["KeyG","KeyH","KeyF","KeyT"]},{id:"arrows",label:"Arrows",gas:"ArrowUp",brake:"ArrowDown",left:"ArrowLeft",right:"ArrowRight",prev:"Comma",next:"Period",tricks:["Slash","ShiftRight"],faces:["KeyK","KeyL","KeyJ","KeyI"]}],sh=new Map;for(let i of uc)for(let t of[i.gas,i.brake,i.left,i.right,i.prev,i.next,...i.tricks,...i.faces])sh.set(t,i);function cc(i){try{return i?.getGamepads?.()||[]}catch{return[]}}var lc=i=>i&&i.connected!==!1&&i.mapping==="standard",hc=i=>"pad"+i.index;function Gd(i){return(/dualsense|054c.*(0ce6|0df2)/i.test(i.id)?"DualSense":/xbox|xinput|045e/i.test(i.id)?"Xbox":/playstation|dualshock|054c/i.test(i.id)?"PlayStation":"Gamepad")+" "+(i.index+1)}function oh(i=globalThis.navigator){let t=uc.map(({id:e,label:n})=>({id:e,label:n}));for(let e of cc(i))lc(e)&&t.push({id:hc(e),label:Gd(e)});return t}var Ks=i=>Math.min(1,Math.max(0,i?.value??+!!i?.pressed)),Js=i=>i?.pressed||Ks(i)>=.5,Wd=16,Xd=32,ah=64,ch=128,qd=512,nr=ah|ch;function nh({buttons:i},t=0){let e=0;for(let n=0;n<=9;n++){let r=1<<n,s=t&r?.25:.55;(r&nr?Ks(i[n])>=s:Js(i[n]))&&(e|=r)}return e}function Yd({buttons:i,axes:t},e){let n=t[0]||0,r=Math.sign(n)*Math.min(1,Math.max(0,(Math.abs(n)-.14)/.86)),s=Js(i[14]),o=Js(i[15]);return{gas:Ks(i[7]),brake:Ks(i[6]),steer:s||o?Number(o)-Number(s):r||0,trick:Js(i[0]),cycle:+!!(e&Xd)-+!!(e&Wd),pause:!!(e&qd)}}var ih=Object.fromEntries(cn.map(({name:i},t)=>[i,t])),$d=[[null,"Flat spin 360","Cork spin","Frontflip"],["Flat spin 360",null,"360","Tsunami"],["Cork spin","360",null,"Saran wrap"],["Backflip","Tsunami","Saran wrap",null]];function Zd(i,t,e){return Math.max(Math.abs(i),Math.abs(t))<.5?null:Math.abs(i)>=Math.abs(t)?e?"Tailwhip":"Whip":t<0?e?"No-hander":"Barspin":e?"Superman":"Nothing"}function rh(i,t,e,n,r,s,o){if(t.trick=!1,t.cycle=0,t.move=null,!e.inZone&&!e.air)return i.first=null,i.hold=0,i.armed=!1,i.gas=t.gas,t;let a=n&nr,c=r&nr;if(i.hold&&(n&i.hold)!==i.hold&&(i.hold=0,i.armed=!1),!i.hold)for(let[l,h]of s){let d=i.first!==null&&h-i.at<=450&&$d[i.first][l];if(d&&n&1<<l){i.move=ih[d],i.hold=1<<l,i.first=null;break}i.first=l,i.at=h}if(a||(i.armed=!1),c&&!i.hold&&(i.armed=!0),i.armed&&(!i.hold||!e.air&&i.hold&nr)){let l=Zd(t.steer,o,a===nr);l&&(i.hold=a,i.move=ih[l],i.first=null)}return i.hold&nr||i.armed?(t.brake=0,t.gas=Math.max(t.gas,i.gas),i.hold&&(t.steer=0)):i.gas=t.gas,i.hold&&(t.move=i.move,t.trick=!0),t}function lh(i=globalThis.window,t=globalThis.navigator,e=()=>performance.now()){let n=new Set,r=new Map,s=new Map,o=new Map,a=new Map;function c(u){let f=sh.get(u.code);if(!f||u.metaKey||u.ctrlKey||u.altKey||u.defaultPrevented||u.target?.isContentEditable||u.target?.closest?.("input,textarea,select,button,a")||(u.preventDefault(),u.repeat||n.has(u.code)))return;n.add(u.code);let g=f.faces.indexOf(u.code);if(g!==-1){let m=a.get(f.id)||[];m.push([g,e()]),m.length>4&&m.shift(),a.set(f.id,m)}let _=+(u.code===f.next)-+(u.code===f.prev);_&&r.set(f.id,(r.get(f.id)||0)+_)}function l(u){n.delete(u.code)}function h(){n.clear(),r.clear(),s.clear(),o.clear(),a.clear();for(let u of cc(t))lc(u)&&s.set(hc(u),nh(u))}function d(u,f){f?.direct?o.has(u)||o.set(u,{first:null,hold:0,armed:!1,gas:0}):o.delete(u);let g=uc.find(_=>_.id===u);if(g){let _=a.get(u)||[];a.delete(u);let m=r.get(u)||0;m&&r.set(u,m-Math.sign(m));let p={gas:Number(n.has(g.gas)),brake:Number(n.has(g.brake)),steer:Number(n.has(g.right))-Number(n.has(g.left)),trick:g.tricks.some(M=>n.has(M)),cycle:Math.sign(m),pause:!1};if(!f?.direct)return p;r.delete(u);let w=(n.has(g.prev)?ah:0)|(n.has(g.next)?ch:0);for(let M=0;M<4;M++)n.has(g.faces[M])&&(w|=1<<M);let S=w&~(s.get(u)||0);return s.set(u,w),rh(o.get(u),p,f,w,S,_,p.brake-p.gas)}for(let _ of cc(t))if(lc(_)&&hc(_)===u){let m=s.get(u)||0,p=nh(_,m),w=p&~m;s.set(u,p);let S=Yd(_,w);if(!f?.direct)return S;let M=[];for(let C=0;C<4;C++)w&1<<C&&M.push([C,e()]);return rh(o.get(u),S,f,p,w,M,_.axes[1]||0)}return s.delete(u),o.delete(u),null}return i.addEventListener("keydown",c),i.addEventListener("keyup",l),i.addEventListener("blur",h),{read:d,clear:h,dispose(){i.removeEventListener("keydown",c),i.removeEventListener("keyup",l),i.removeEventListener("blur",h),h()}}}var Nh=0,qc=1,Fh=2;var Yc=1,jo=2,Vn=3,Qn=0,Oe=1,Ee=2,si=0,Bi=1,$c=2,Zc=3,Jc=4,Bh=5,Mi=100,Oh=101,kh=102,zh=103,Vh=104,Hh=200,Gh=201,Wh=202,Xh=203,So=204,wo=205,qh=206,Yh=207,$h=208,Zh=209,Jh=210,Kh=211,jh=212,Qh=213,tu=214,Qo=0,ta=1,ea=2,Oi=3,na=4,ia=5,ra=6,sa=7,Us=0,eu=1,nu=2,oi=0,iu=1,ru=2,su=3,ou=4,au=5,cu=6,lu=7;var Kc=300,Wi=301,Xi=302,oa=303,aa=304,Ns=306,bi=1e3,yi=1001,To=1002,tn=1003,hu=1004;var Fs=1005;var fn=1006,ca=1007;var Hn=1008;var Un=1009,jc=1010,Qc=1011,Pr=1012,la=1013,Ai=1014,Nn=1015,Lr=1016,ha=1017,ua=1018,Dr=1020,tl=35902,el=35899,nl=1021,il=1022,en=1023,vr=1026,Ur=1027,da=1028,fa=1029,rl=1030,pa=1031;var ma=1033,Bs=33776,Os=33777,ks=33778,zs=33779,ga=35840,xa=35841,_a=35842,va=35843,ya=36196,Ma=37492,ba=37496,Sa=37808,wa=37809,Ta=37810,Ea=37811,Aa=37812,Ca=37813,Ra=37814,Ia=37815,Pa=37816,La=37817,Da=37818,Ua=37819,Na=37820,Fa=37821,Ba=36492,Oa=36494,ka=36495,za=36283,Va=36284,Ha=36285,Ga=36286;var as=2300,Eo=2301,Mo=2302,Bc=2400,Oc=2401,kc=2402;var uu=3200,du=3201;var Vs=0,fu=1,ai="",Ie="srgb",ki="srgb-linear",cs="linear",he="srgb";var Fi=7680;var zc=519,pu=512,mu=513,gu=514,sl=515,xu=516,_u=517,vu=518,yu=519,Vc=35044,qi=35048;var ol="300 es",Pn=2e3,ls=2001;var ti=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let r=n[t];if(r!==void 0){let s=r.indexOf(e);s!==-1&&r.splice(s,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let r=n.slice(0);for(let s=0,o=r.length;s<o;s++)r[s].call(this,t);t.target=null}}},ze=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],hh=1234567,is=Math.PI/180,yr=180/Math.PI;function Nr(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(ze[i&255]+ze[i>>8&255]+ze[i>>16&255]+ze[i>>24&255]+"-"+ze[t&255]+ze[t>>8&255]+"-"+ze[t>>16&15|64]+ze[t>>24&255]+"-"+ze[e&63|128]+ze[e>>8&255]+"-"+ze[e>>16&255]+ze[e>>24&255]+ze[n&255]+ze[n>>8&255]+ze[n>>16&255]+ze[n>>24&255]).toLowerCase()}function Qt(i,t,e){return Math.max(t,Math.min(e,i))}function al(i,t){return(i%t+t)%t}function Jd(i,t,e,n,r){return n+(i-t)*(r-n)/(e-t)}function Kd(i,t,e){return i!==t?(e-i)/(t-i):0}function rs(i,t,e){return(1-e)*i+e*t}function jd(i,t,e,n){return rs(i,t,1-Math.exp(-e*n))}function Qd(i,t=1){return t-Math.abs(al(i,t*2)-t)}function tf(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*(3-2*i))}function ef(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*i*(i*(i*6-15)+10))}function nf(i,t){return i+Math.floor(Math.random()*(t-i+1))}function rf(i,t){return i+Math.random()*(t-i)}function sf(i){return i*(.5-Math.random())}function of(i){i!==void 0&&(hh=i);let t=hh+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function af(i){return i*is}function cf(i){return i*yr}function lf(i){return(i&i-1)===0&&i!==0}function hf(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function uf(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function df(i,t,e,n,r){let s=Math.cos,o=Math.sin,a=s(e/2),c=o(e/2),l=s((t+n)/2),h=o((t+n)/2),d=s((t-n)/2),u=o((t-n)/2),f=s((n-t)/2),g=o((n-t)/2);switch(r){case"XYX":i.set(a*h,c*d,c*u,a*l);break;case"YZY":i.set(c*u,a*h,c*d,a*l);break;case"ZXZ":i.set(c*d,c*u,a*h,a*l);break;case"XZX":i.set(a*h,c*g,c*f,a*l);break;case"YXY":i.set(c*f,a*h,c*g,a*l);break;case"ZYZ":i.set(c*g,c*f,a*h,a*l);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+r)}}function xr(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function $e(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}var Wa={DEG2RAD:is,RAD2DEG:yr,generateUUID:Nr,clamp:Qt,euclideanModulo:al,mapLinear:Jd,inverseLerp:Kd,lerp:rs,damp:jd,pingpong:Qd,smoothstep:tf,smootherstep:ef,randInt:nf,randFloat:rf,randFloatSpread:sf,seededRandom:of,degToRad:af,radToDeg:cf,isPowerOfTwo:lf,ceilPowerOfTwo:hf,floorPowerOfTwo:uf,setQuaternionFromProperEuler:df,normalize:$e,denormalize:xr},It=class i{constructor(t=0,e=0){i.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6],this.y=r[1]*e+r[4]*n+r[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Qt(this.x,t.x,e.x),this.y=Qt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Qt(this.x,t,e),this.y=Qt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Qt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Qt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),r=Math.sin(e),s=this.x-t.x,o=this.y-t.y;return this.x=s*n-o*r+t.x,this.y=s*r+o*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},ei=class{constructor(t=0,e=0,n=0,r=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=r}static slerpFlat(t,e,n,r,s,o,a){let c=n[r+0],l=n[r+1],h=n[r+2],d=n[r+3],u=s[o+0],f=s[o+1],g=s[o+2],_=s[o+3];if(a===0){t[e+0]=c,t[e+1]=l,t[e+2]=h,t[e+3]=d;return}if(a===1){t[e+0]=u,t[e+1]=f,t[e+2]=g,t[e+3]=_;return}if(d!==_||c!==u||l!==f||h!==g){let m=1-a,p=c*u+l*f+h*g+d*_,w=p>=0?1:-1,S=1-p*p;if(S>Number.EPSILON){let C=Math.sqrt(S),I=Math.atan2(C,p*w);m=Math.sin(m*I)/C,a=Math.sin(a*I)/C}let M=a*w;if(c=c*m+u*M,l=l*m+f*M,h=h*m+g*M,d=d*m+_*M,m===1-a){let C=1/Math.sqrt(c*c+l*l+h*h+d*d);c*=C,l*=C,h*=C,d*=C}}t[e]=c,t[e+1]=l,t[e+2]=h,t[e+3]=d}static multiplyQuaternionsFlat(t,e,n,r,s,o){let a=n[r],c=n[r+1],l=n[r+2],h=n[r+3],d=s[o],u=s[o+1],f=s[o+2],g=s[o+3];return t[e]=a*g+h*d+c*f-l*u,t[e+1]=c*g+h*u+l*d-a*f,t[e+2]=l*g+h*f+a*u-c*d,t[e+3]=h*g-a*d-c*u-l*f,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,r){return this._x=t,this._y=e,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,r=t._y,s=t._z,o=t._order,a=Math.cos,c=Math.sin,l=a(n/2),h=a(r/2),d=a(s/2),u=c(n/2),f=c(r/2),g=c(s/2);switch(o){case"XYZ":this._x=u*h*d+l*f*g,this._y=l*f*d-u*h*g,this._z=l*h*g+u*f*d,this._w=l*h*d-u*f*g;break;case"YXZ":this._x=u*h*d+l*f*g,this._y=l*f*d-u*h*g,this._z=l*h*g-u*f*d,this._w=l*h*d+u*f*g;break;case"ZXY":this._x=u*h*d-l*f*g,this._y=l*f*d+u*h*g,this._z=l*h*g+u*f*d,this._w=l*h*d-u*f*g;break;case"ZYX":this._x=u*h*d-l*f*g,this._y=l*f*d+u*h*g,this._z=l*h*g-u*f*d,this._w=l*h*d+u*f*g;break;case"YZX":this._x=u*h*d+l*f*g,this._y=l*f*d+u*h*g,this._z=l*h*g-u*f*d,this._w=l*h*d-u*f*g;break;case"XZY":this._x=u*h*d-l*f*g,this._y=l*f*d-u*h*g,this._z=l*h*g+u*f*d,this._w=l*h*d+u*f*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,r=Math.sin(n);return this._x=t.x*r,this._y=t.y*r,this._z=t.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],r=e[4],s=e[8],o=e[1],a=e[5],c=e[9],l=e[2],h=e[6],d=e[10],u=n+a+d;if(u>0){let f=.5/Math.sqrt(u+1);this._w=.25/f,this._x=(h-c)*f,this._y=(s-l)*f,this._z=(o-r)*f}else if(n>a&&n>d){let f=2*Math.sqrt(1+n-a-d);this._w=(h-c)/f,this._x=.25*f,this._y=(r+o)/f,this._z=(s+l)/f}else if(a>d){let f=2*Math.sqrt(1+a-n-d);this._w=(s-l)/f,this._x=(r+o)/f,this._y=.25*f,this._z=(c+h)/f}else{let f=2*Math.sqrt(1+d-n-a);this._w=(o-r)/f,this._x=(s+l)/f,this._y=(c+h)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Qt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let r=Math.min(1,e/n);return this.slerp(t,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,r=t._y,s=t._z,o=t._w,a=e._x,c=e._y,l=e._z,h=e._w;return this._x=n*h+o*a+r*l-s*c,this._y=r*h+o*c+s*a-n*l,this._z=s*h+o*l+n*c-r*a,this._w=o*h-n*a-r*c-s*l,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let n=this._x,r=this._y,s=this._z,o=this._w,a=o*t._w+n*t._x+r*t._y+s*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=o,this._x=n,this._y=r,this._z=s,this;let c=1-a*a;if(c<=Number.EPSILON){let f=1-e;return this._w=f*o+e*this._w,this._x=f*n+e*this._x,this._y=f*r+e*this._y,this._z=f*s+e*this._z,this.normalize(),this}let l=Math.sqrt(c),h=Math.atan2(l,a),d=Math.sin((1-e)*h)/l,u=Math.sin(e*h)/l;return this._w=o*d+this._w*u,this._x=n*d+this._x*u,this._y=r*d+this._y*u,this._z=s*d+this._z*u,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),s=Math.sqrt(n);return this.set(r*Math.sin(t),r*Math.cos(t),s*Math.sin(e),s*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},z=class i{constructor(t=0,e=0,n=0){i.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(uh.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(uh.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,r=this.z,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6]*r,this.y=s[1]*e+s[4]*n+s[7]*r,this.z=s[2]*e+s[5]*n+s[8]*r,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,r=this.z,s=t.elements,o=1/(s[3]*e+s[7]*n+s[11]*r+s[15]);return this.x=(s[0]*e+s[4]*n+s[8]*r+s[12])*o,this.y=(s[1]*e+s[5]*n+s[9]*r+s[13])*o,this.z=(s[2]*e+s[6]*n+s[10]*r+s[14])*o,this}applyQuaternion(t){let e=this.x,n=this.y,r=this.z,s=t.x,o=t.y,a=t.z,c=t.w,l=2*(o*r-a*n),h=2*(a*e-s*r),d=2*(s*n-o*e);return this.x=e+c*l+o*d-a*h,this.y=n+c*h+a*l-s*d,this.z=r+c*d+s*h-o*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,r=this.z,s=t.elements;return this.x=s[0]*e+s[4]*n+s[8]*r,this.y=s[1]*e+s[5]*n+s[9]*r,this.z=s[2]*e+s[6]*n+s[10]*r,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Qt(this.x,t.x,e.x),this.y=Qt(this.y,t.y,e.y),this.z=Qt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Qt(this.x,t,e),this.y=Qt(this.y,t,e),this.z=Qt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Qt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,r=t.y,s=t.z,o=e.x,a=e.y,c=e.z;return this.x=r*c-s*a,this.y=s*o-n*c,this.z=n*a-r*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return dc.copy(this).projectOnVector(t),this.sub(dc)}reflect(t){return this.sub(dc.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Qt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,r=this.z-t.z;return e*e+n*n+r*r}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let r=Math.sin(e)*t;return this.x=r*Math.sin(n),this.y=Math.cos(e)*t,this.z=r*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),r=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=r,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},dc=new z,uh=new ei,Jt=class i{constructor(t,e,n,r,s,o,a,c,l){i.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,r,s,o,a,c,l)}set(t,e,n,r,s,o,a,c,l){let h=this.elements;return h[0]=t,h[1]=r,h[2]=a,h[3]=e,h[4]=s,h[5]=c,h[6]=n,h[7]=o,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,r=e.elements,s=this.elements,o=n[0],a=n[3],c=n[6],l=n[1],h=n[4],d=n[7],u=n[2],f=n[5],g=n[8],_=r[0],m=r[3],p=r[6],w=r[1],S=r[4],M=r[7],C=r[2],I=r[5],b=r[8];return s[0]=o*_+a*w+c*C,s[3]=o*m+a*S+c*I,s[6]=o*p+a*M+c*b,s[1]=l*_+h*w+d*C,s[4]=l*m+h*S+d*I,s[7]=l*p+h*M+d*b,s[2]=u*_+f*w+g*C,s[5]=u*m+f*S+g*I,s[8]=u*p+f*M+g*b,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],r=t[2],s=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8];return e*o*h-e*a*l-n*s*h+n*a*c+r*s*l-r*o*c}invert(){let t=this.elements,e=t[0],n=t[1],r=t[2],s=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8],d=h*o-a*l,u=a*c-h*s,f=l*s-o*c,g=e*d+n*u+r*f;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let _=1/g;return t[0]=d*_,t[1]=(r*l-h*n)*_,t[2]=(a*n-r*o)*_,t[3]=u*_,t[4]=(h*e-r*c)*_,t[5]=(r*s-a*e)*_,t[6]=f*_,t[7]=(n*c-l*e)*_,t[8]=(o*e-n*s)*_,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,r,s,o,a){let c=Math.cos(s),l=Math.sin(s);return this.set(n*c,n*l,-n*(c*o+l*a)+o+t,-r*l,r*c,-r*(-l*o+c*a)+a+e,0,0,1),this}scale(t,e){return this.premultiply(fc.makeScale(t,e)),this}rotate(t){return this.premultiply(fc.makeRotation(-t)),this}translate(t,e){return this.premultiply(fc.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let r=0;r<9;r++)if(e[r]!==n[r])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},fc=new Jt;function cl(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function Mr(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function Mu(){let i=Mr("canvas");return i.style.display="block",i}var dh={};function br(i){i in dh||(dh[i]=!0,console.warn(i))}function bu(i,t,e){return new Promise(function(n,r){function s(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:r();break;case i.TIMEOUT_EXPIRED:setTimeout(s,e);break;default:n()}}setTimeout(s,e)})}var fh=new Jt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),ph=new Jt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function ff(){let i={enabled:!0,workingColorSpace:ki,spaces:{},convert:function(r,s,o){return this.enabled===!1||s===o||!s||!o||(this.spaces[s].transfer===he&&(r.r=jn(r.r),r.g=jn(r.g),r.b=jn(r.b)),this.spaces[s].primaries!==this.spaces[o].primaries&&(r.applyMatrix3(this.spaces[s].toXYZ),r.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===he&&(r.r=_r(r.r),r.g=_r(r.g),r.b=_r(r.b))),r},workingToColorSpace:function(r,s){return this.convert(r,this.workingColorSpace,s)},colorSpaceToWorking:function(r,s){return this.convert(r,s,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===ai?cs:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,s=this.workingColorSpace){return r.fromArray(this.spaces[s].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,s,o){return r.copy(this.spaces[s].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(r,s){return br("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),i.workingToColorSpace(r,s)},toWorkingColorSpace:function(r,s){return br("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),i.colorSpaceToWorking(r,s)}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[ki]:{primaries:t,whitePoint:n,transfer:cs,toXYZ:fh,fromXYZ:ph,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Ie},outputColorSpaceConfig:{drawingBufferColorSpace:Ie}},[Ie]:{primaries:t,whitePoint:n,transfer:he,toXYZ:fh,fromXYZ:ph,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Ie}}}),i}var se=ff();function jn(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function _r(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var ir,Ao=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{ir===void 0&&(ir=Mr("canvas")),ir.width=t.width,ir.height=t.height;let r=ir.getContext("2d");t instanceof ImageData?r.putImageData(t,0,0):r.drawImage(t,0,0,t.width,t.height),n=ir}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Mr("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let r=n.getImageData(0,0,t.width,t.height),s=r.data;for(let o=0;o<s.length;o++)s[o]=jn(s[o]/255)*255;return n.putImageData(r,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(jn(e[n]/255)*255):e[n]=jn(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},pf=0,Sr=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:pf++}),this.uuid=Nr(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):e instanceof VideoFrame?t.set(e.displayHeight,e.displayWidth,0):e!==null?t.set(e.width,e.height,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},r=this.data;if(r!==null){let s;if(Array.isArray(r)){s=[];for(let o=0,a=r.length;o<a;o++)r[o].isDataTexture?s.push(pc(r[o].image)):s.push(pc(r[o]))}else s=pc(r);n.url=s}return e||(t.images[this.uuid]=n),n}};function pc(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Ao.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var mf=0,mc=new z,Ge=class i extends ti{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=yi,r=yi,s=fn,o=Hn,a=en,c=Un,l=i.DEFAULT_ANISOTROPY,h=ai){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:mf++}),this.uuid=Nr(),this.name="",this.source=new Sr(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=r,this.magFilter=s,this.minFilter=o,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new It(0,0),this.repeat=new It(1,1),this.center=new It(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Jt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(mc).x}get height(){return this.source.getSize(mc).y}get depth(){return this.source.getSize(mc).z}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let r=this[e];if(r===void 0){console.warn(`THREE.Texture.setValues(): property '${e}' does not exist.`);continue}r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Kc)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case bi:t.x=t.x-Math.floor(t.x);break;case yi:t.x=t.x<0?0:1;break;case To:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case bi:t.y=t.y-Math.floor(t.y);break;case yi:t.y=t.y<0?0:1;break;case To:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Ge.DEFAULT_IMAGE=null;Ge.DEFAULT_MAPPING=Kc;Ge.DEFAULT_ANISOTROPY=1;var be=class i{constructor(t=0,e=0,n=0,r=1){i.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=r}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,r){return this.x=t,this.y=e,this.z=n,this.w=r,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,r=this.z,s=this.w,o=t.elements;return this.x=o[0]*e+o[4]*n+o[8]*r+o[12]*s,this.y=o[1]*e+o[5]*n+o[9]*r+o[13]*s,this.z=o[2]*e+o[6]*n+o[10]*r+o[14]*s,this.w=o[3]*e+o[7]*n+o[11]*r+o[15]*s,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,r,s,c=t.elements,l=c[0],h=c[4],d=c[8],u=c[1],f=c[5],g=c[9],_=c[2],m=c[6],p=c[10];if(Math.abs(h-u)<.01&&Math.abs(d-_)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+u)<.1&&Math.abs(d+_)<.1&&Math.abs(g+m)<.1&&Math.abs(l+f+p-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let S=(l+1)/2,M=(f+1)/2,C=(p+1)/2,I=(h+u)/4,b=(d+_)/4,E=(g+m)/4;return S>M&&S>C?S<.01?(n=0,r=.707106781,s=.707106781):(n=Math.sqrt(S),r=I/n,s=b/n):M>C?M<.01?(n=.707106781,r=0,s=.707106781):(r=Math.sqrt(M),n=I/r,s=E/r):C<.01?(n=.707106781,r=.707106781,s=0):(s=Math.sqrt(C),n=b/s,r=E/s),this.set(n,r,s,e),this}let w=Math.sqrt((m-g)*(m-g)+(d-_)*(d-_)+(u-h)*(u-h));return Math.abs(w)<.001&&(w=1),this.x=(m-g)/w,this.y=(d-_)/w,this.z=(u-h)/w,this.w=Math.acos((l+f+p-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Qt(this.x,t.x,e.x),this.y=Qt(this.y,t.y,e.y),this.z=Qt(this.z,t.z,e.z),this.w=Qt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Qt(this.x,t,e),this.y=Qt(this.y,t,e),this.z=Qt(this.z,t,e),this.w=Qt(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Qt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Co=class extends ti{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:fn,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new be(0,0,t,e),this.scissorTest=!1,this.viewport=new be(0,0,t,e);let r={width:t,height:e,depth:n.depth},s=new Ge(r);this.textures=[];let o=n.count;for(let a=0;a<o;a++)this.textures[a]=s.clone(),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview}_setTextureOptions(t={}){let e={minFilter:fn,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),t!==null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let r=0,s=this.textures.length;r<s;r++)this.textures[r].image.width=t,this.textures[r].image.height=e,this.textures[r].image.depth=n,this.textures[r].isArrayTexture=this.textures[r].image.depth>1;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let r=Object.assign({},t.textures[e].image);this.textures[e].source=new Sr(r)}return this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},kn=class extends Co{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},hs=class extends Ge{constructor(t=null,e=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:r},this.magFilter=tn,this.minFilter=tn,this.wrapR=yi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var Ro=class extends Ge{constructor(t=null,e=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:r},this.magFilter=tn,this.minFilter=tn,this.wrapR=yi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var zn=class{constructor(t=new z(1/0,1/0,1/0),e=new z(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Cn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Cn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Cn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let s=n.getAttribute("position");if(e===!0&&s!==void 0&&t.isInstancedMesh!==!0)for(let o=0,a=s.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,Cn):Cn.fromBufferAttribute(s,o),Cn.applyMatrix4(t.matrixWorld),this.expandByPoint(Cn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),js.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),js.copy(n.boundingBox)),js.applyMatrix4(t.matrixWorld),this.union(js)}let r=t.children;for(let s=0,o=r.length;s<o;s++)this.expandByObject(r[s],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Cn),Cn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Kr),Qs.subVectors(this.max,Kr),rr.subVectors(t.a,Kr),sr.subVectors(t.b,Kr),or.subVectors(t.c,Kr),fi.subVectors(sr,rr),pi.subVectors(or,sr),Li.subVectors(rr,or);let e=[0,-fi.z,fi.y,0,-pi.z,pi.y,0,-Li.z,Li.y,fi.z,0,-fi.x,pi.z,0,-pi.x,Li.z,0,-Li.x,-fi.y,fi.x,0,-pi.y,pi.x,0,-Li.y,Li.x,0];return!gc(e,rr,sr,or,Qs)||(e=[1,0,0,0,1,0,0,0,1],!gc(e,rr,sr,or,Qs))?!1:(to.crossVectors(fi,pi),e=[to.x,to.y,to.z],gc(e,rr,sr,or,Qs))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Cn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Cn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Yn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Yn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Yn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Yn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Yn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Yn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Yn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Yn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Yn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},Yn=[new z,new z,new z,new z,new z,new z,new z,new z],Cn=new z,js=new zn,rr=new z,sr=new z,or=new z,fi=new z,pi=new z,Li=new z,Kr=new z,Qs=new z,to=new z,Di=new z;function gc(i,t,e,n,r){for(let s=0,o=i.length-3;s<=o;s+=3){Di.fromArray(i,s);let a=r.x*Math.abs(Di.x)+r.y*Math.abs(Di.y)+r.z*Math.abs(Di.z),c=t.dot(Di),l=e.dot(Di),h=n.dot(Di);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>a)return!1}return!0}var gf=new zn,jr=new z,xc=new z,ni=class{constructor(t=new z,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):gf.setFromPoints(t).getCenter(n);let r=0;for(let s=0,o=t.length;s<o;s++)r=Math.max(r,n.distanceToSquared(t[s]));return this.radius=Math.sqrt(r),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;jr.subVectors(t,this.center);let e=jr.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),r=(n-this.radius)*.5;this.center.addScaledVector(jr,r/n),this.radius+=r}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(xc.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(jr.copy(t.center).add(xc)),this.expandByPoint(jr.copy(t.center).sub(xc))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},$n=new z,_c=new z,eo=new z,mi=new z,vc=new z,no=new z,yc=new z,us=class{constructor(t=new z,e=new z(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,$n)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=$n.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):($n.copy(this.origin).addScaledVector(this.direction,e),$n.distanceToSquared(t))}distanceSqToSegment(t,e,n,r){_c.copy(t).add(e).multiplyScalar(.5),eo.copy(e).sub(t).normalize(),mi.copy(this.origin).sub(_c);let s=t.distanceTo(e)*.5,o=-this.direction.dot(eo),a=mi.dot(this.direction),c=-mi.dot(eo),l=mi.lengthSq(),h=Math.abs(1-o*o),d,u,f,g;if(h>0)if(d=o*c-a,u=o*a-c,g=s*h,d>=0)if(u>=-g)if(u<=g){let _=1/h;d*=_,u*=_,f=d*(d+o*u+2*a)+u*(o*d+u+2*c)+l}else u=s,d=Math.max(0,-(o*u+a)),f=-d*d+u*(u+2*c)+l;else u=-s,d=Math.max(0,-(o*u+a)),f=-d*d+u*(u+2*c)+l;else u<=-g?(d=Math.max(0,-(-o*s+a)),u=d>0?-s:Math.min(Math.max(-s,-c),s),f=-d*d+u*(u+2*c)+l):u<=g?(d=0,u=Math.min(Math.max(-s,-c),s),f=u*(u+2*c)+l):(d=Math.max(0,-(o*s+a)),u=d>0?s:Math.min(Math.max(-s,-c),s),f=-d*d+u*(u+2*c)+l);else u=o>0?-s:s,d=Math.max(0,-(o*u+a)),f=-d*d+u*(u+2*c)+l;return n&&n.copy(this.origin).addScaledVector(this.direction,d),r&&r.copy(_c).addScaledVector(eo,u),f}intersectSphere(t,e){$n.subVectors(t.center,this.origin);let n=$n.dot(this.direction),r=$n.dot($n)-n*n,s=t.radius*t.radius;if(r>s)return null;let o=Math.sqrt(s-r),a=n-o,c=n+o;return c<0?null:a<0?this.at(c,e):this.at(a,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,r,s,o,a,c,l=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,u=this.origin;return l>=0?(n=(t.min.x-u.x)*l,r=(t.max.x-u.x)*l):(n=(t.max.x-u.x)*l,r=(t.min.x-u.x)*l),h>=0?(s=(t.min.y-u.y)*h,o=(t.max.y-u.y)*h):(s=(t.max.y-u.y)*h,o=(t.min.y-u.y)*h),n>o||s>r||((s>n||isNaN(n))&&(n=s),(o<r||isNaN(r))&&(r=o),d>=0?(a=(t.min.z-u.z)*d,c=(t.max.z-u.z)*d):(a=(t.max.z-u.z)*d,c=(t.min.z-u.z)*d),n>c||a>r)||((a>n||n!==n)&&(n=a),(c<r||r!==r)&&(r=c),r<0)?null:this.at(n>=0?n:r,e)}intersectsBox(t){return this.intersectBox(t,$n)!==null}intersectTriangle(t,e,n,r,s){vc.subVectors(e,t),no.subVectors(n,t),yc.crossVectors(vc,no);let o=this.direction.dot(yc),a;if(o>0){if(r)return null;a=1}else if(o<0)a=-1,o=-o;else return null;mi.subVectors(this.origin,t);let c=a*this.direction.dot(no.crossVectors(mi,no));if(c<0)return null;let l=a*this.direction.dot(vc.cross(mi));if(l<0||c+l>o)return null;let h=-a*mi.dot(yc);return h<0?null:this.at(h/o,s)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},me=class i{constructor(t,e,n,r,s,o,a,c,l,h,d,u,f,g,_,m){i.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,r,s,o,a,c,l,h,d,u,f,g,_,m)}set(t,e,n,r,s,o,a,c,l,h,d,u,f,g,_,m){let p=this.elements;return p[0]=t,p[4]=e,p[8]=n,p[12]=r,p[1]=s,p[5]=o,p[9]=a,p[13]=c,p[2]=l,p[6]=h,p[10]=d,p[14]=u,p[3]=f,p[7]=g,p[11]=_,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,n=t.elements,r=1/ar.setFromMatrixColumn(t,0).length(),s=1/ar.setFromMatrixColumn(t,1).length(),o=1/ar.setFromMatrixColumn(t,2).length();return e[0]=n[0]*r,e[1]=n[1]*r,e[2]=n[2]*r,e[3]=0,e[4]=n[4]*s,e[5]=n[5]*s,e[6]=n[6]*s,e[7]=0,e[8]=n[8]*o,e[9]=n[9]*o,e[10]=n[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,r=t.y,s=t.z,o=Math.cos(n),a=Math.sin(n),c=Math.cos(r),l=Math.sin(r),h=Math.cos(s),d=Math.sin(s);if(t.order==="XYZ"){let u=o*h,f=o*d,g=a*h,_=a*d;e[0]=c*h,e[4]=-c*d,e[8]=l,e[1]=f+g*l,e[5]=u-_*l,e[9]=-a*c,e[2]=_-u*l,e[6]=g+f*l,e[10]=o*c}else if(t.order==="YXZ"){let u=c*h,f=c*d,g=l*h,_=l*d;e[0]=u+_*a,e[4]=g*a-f,e[8]=o*l,e[1]=o*d,e[5]=o*h,e[9]=-a,e[2]=f*a-g,e[6]=_+u*a,e[10]=o*c}else if(t.order==="ZXY"){let u=c*h,f=c*d,g=l*h,_=l*d;e[0]=u-_*a,e[4]=-o*d,e[8]=g+f*a,e[1]=f+g*a,e[5]=o*h,e[9]=_-u*a,e[2]=-o*l,e[6]=a,e[10]=o*c}else if(t.order==="ZYX"){let u=o*h,f=o*d,g=a*h,_=a*d;e[0]=c*h,e[4]=g*l-f,e[8]=u*l+_,e[1]=c*d,e[5]=_*l+u,e[9]=f*l-g,e[2]=-l,e[6]=a*c,e[10]=o*c}else if(t.order==="YZX"){let u=o*c,f=o*l,g=a*c,_=a*l;e[0]=c*h,e[4]=_-u*d,e[8]=g*d+f,e[1]=d,e[5]=o*h,e[9]=-a*h,e[2]=-l*h,e[6]=f*d+g,e[10]=u-_*d}else if(t.order==="XZY"){let u=o*c,f=o*l,g=a*c,_=a*l;e[0]=c*h,e[4]=-d,e[8]=l*h,e[1]=u*d+_,e[5]=o*h,e[9]=f*d-g,e[2]=g*d-f,e[6]=a*h,e[10]=_*d+u}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(xf,t,_f)}lookAt(t,e,n){let r=this.elements;return hn.subVectors(t,e),hn.lengthSq()===0&&(hn.z=1),hn.normalize(),gi.crossVectors(n,hn),gi.lengthSq()===0&&(Math.abs(n.z)===1?hn.x+=1e-4:hn.z+=1e-4,hn.normalize(),gi.crossVectors(n,hn)),gi.normalize(),io.crossVectors(hn,gi),r[0]=gi.x,r[4]=io.x,r[8]=hn.x,r[1]=gi.y,r[5]=io.y,r[9]=hn.y,r[2]=gi.z,r[6]=io.z,r[10]=hn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,r=e.elements,s=this.elements,o=n[0],a=n[4],c=n[8],l=n[12],h=n[1],d=n[5],u=n[9],f=n[13],g=n[2],_=n[6],m=n[10],p=n[14],w=n[3],S=n[7],M=n[11],C=n[15],I=r[0],b=r[4],E=r[8],v=r[12],x=r[1],T=r[5],R=r[9],A=r[13],L=r[2],U=r[6],D=r[10],k=r[14],N=r[3],X=r[7],et=r[11],nt=r[15];return s[0]=o*I+a*x+c*L+l*N,s[4]=o*b+a*T+c*U+l*X,s[8]=o*E+a*R+c*D+l*et,s[12]=o*v+a*A+c*k+l*nt,s[1]=h*I+d*x+u*L+f*N,s[5]=h*b+d*T+u*U+f*X,s[9]=h*E+d*R+u*D+f*et,s[13]=h*v+d*A+u*k+f*nt,s[2]=g*I+_*x+m*L+p*N,s[6]=g*b+_*T+m*U+p*X,s[10]=g*E+_*R+m*D+p*et,s[14]=g*v+_*A+m*k+p*nt,s[3]=w*I+S*x+M*L+C*N,s[7]=w*b+S*T+M*U+C*X,s[11]=w*E+S*R+M*D+C*et,s[15]=w*v+S*A+M*k+C*nt,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],r=t[8],s=t[12],o=t[1],a=t[5],c=t[9],l=t[13],h=t[2],d=t[6],u=t[10],f=t[14],g=t[3],_=t[7],m=t[11],p=t[15];return g*(+s*c*d-r*l*d-s*a*u+n*l*u+r*a*f-n*c*f)+_*(+e*c*f-e*l*u+s*o*u-r*o*f+r*l*h-s*c*h)+m*(+e*l*d-e*a*f-s*o*d+n*o*f+s*a*h-n*l*h)+p*(-r*a*h-e*c*d+e*a*u+r*o*d-n*o*u+n*c*h)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let r=this.elements;return t.isVector3?(r[12]=t.x,r[13]=t.y,r[14]=t.z):(r[12]=t,r[13]=e,r[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],r=t[2],s=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8],d=t[9],u=t[10],f=t[11],g=t[12],_=t[13],m=t[14],p=t[15],w=d*m*l-_*u*l+_*c*f-a*m*f-d*c*p+a*u*p,S=g*u*l-h*m*l-g*c*f+o*m*f+h*c*p-o*u*p,M=h*_*l-g*d*l+g*a*f-o*_*f-h*a*p+o*d*p,C=g*d*c-h*_*c-g*a*u+o*_*u+h*a*m-o*d*m,I=e*w+n*S+r*M+s*C;if(I===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let b=1/I;return t[0]=w*b,t[1]=(_*u*s-d*m*s-_*r*f+n*m*f+d*r*p-n*u*p)*b,t[2]=(a*m*s-_*c*s+_*r*l-n*m*l-a*r*p+n*c*p)*b,t[3]=(d*c*s-a*u*s-d*r*l+n*u*l+a*r*f-n*c*f)*b,t[4]=S*b,t[5]=(h*m*s-g*u*s+g*r*f-e*m*f-h*r*p+e*u*p)*b,t[6]=(g*c*s-o*m*s-g*r*l+e*m*l+o*r*p-e*c*p)*b,t[7]=(o*u*s-h*c*s+h*r*l-e*u*l-o*r*f+e*c*f)*b,t[8]=M*b,t[9]=(g*d*s-h*_*s-g*n*f+e*_*f+h*n*p-e*d*p)*b,t[10]=(o*_*s-g*a*s+g*n*l-e*_*l-o*n*p+e*a*p)*b,t[11]=(h*a*s-o*d*s-h*n*l+e*d*l+o*n*f-e*a*f)*b,t[12]=C*b,t[13]=(h*_*r-g*d*r+g*n*u-e*_*u-h*n*m+e*d*m)*b,t[14]=(g*a*r-o*_*r-g*n*c+e*_*c+o*n*m-e*a*m)*b,t[15]=(o*d*r-h*a*r+h*n*c-e*d*c-o*n*u+e*a*u)*b,this}scale(t){let e=this.elements,n=t.x,r=t.y,s=t.z;return e[0]*=n,e[4]*=r,e[8]*=s,e[1]*=n,e[5]*=r,e[9]*=s,e[2]*=n,e[6]*=r,e[10]*=s,e[3]*=n,e[7]*=r,e[11]*=s,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],r=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,r))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),r=Math.sin(e),s=1-n,o=t.x,a=t.y,c=t.z,l=s*o,h=s*a;return this.set(l*o+n,l*a-r*c,l*c+r*a,0,l*a+r*c,h*a+n,h*c-r*o,0,l*c-r*a,h*c+r*o,s*c*c+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,r,s,o){return this.set(1,n,s,0,t,1,o,0,e,r,1,0,0,0,0,1),this}compose(t,e,n){let r=this.elements,s=e._x,o=e._y,a=e._z,c=e._w,l=s+s,h=o+o,d=a+a,u=s*l,f=s*h,g=s*d,_=o*h,m=o*d,p=a*d,w=c*l,S=c*h,M=c*d,C=n.x,I=n.y,b=n.z;return r[0]=(1-(_+p))*C,r[1]=(f+M)*C,r[2]=(g-S)*C,r[3]=0,r[4]=(f-M)*I,r[5]=(1-(u+p))*I,r[6]=(m+w)*I,r[7]=0,r[8]=(g+S)*b,r[9]=(m-w)*b,r[10]=(1-(u+_))*b,r[11]=0,r[12]=t.x,r[13]=t.y,r[14]=t.z,r[15]=1,this}decompose(t,e,n){let r=this.elements,s=ar.set(r[0],r[1],r[2]).length(),o=ar.set(r[4],r[5],r[6]).length(),a=ar.set(r[8],r[9],r[10]).length();this.determinant()<0&&(s=-s),t.x=r[12],t.y=r[13],t.z=r[14],Rn.copy(this);let l=1/s,h=1/o,d=1/a;return Rn.elements[0]*=l,Rn.elements[1]*=l,Rn.elements[2]*=l,Rn.elements[4]*=h,Rn.elements[5]*=h,Rn.elements[6]*=h,Rn.elements[8]*=d,Rn.elements[9]*=d,Rn.elements[10]*=d,e.setFromRotationMatrix(Rn),n.x=s,n.y=o,n.z=a,this}makePerspective(t,e,n,r,s,o,a=Pn,c=!1){let l=this.elements,h=2*s/(e-t),d=2*s/(n-r),u=(e+t)/(e-t),f=(n+r)/(n-r),g,_;if(c)g=s/(o-s),_=o*s/(o-s);else if(a===Pn)g=-(o+s)/(o-s),_=-2*o*s/(o-s);else if(a===ls)g=-o/(o-s),_=-o*s/(o-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return l[0]=h,l[4]=0,l[8]=u,l[12]=0,l[1]=0,l[5]=d,l[9]=f,l[13]=0,l[2]=0,l[6]=0,l[10]=g,l[14]=_,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,n,r,s,o,a=Pn,c=!1){let l=this.elements,h=2/(e-t),d=2/(n-r),u=-(e+t)/(e-t),f=-(n+r)/(n-r),g,_;if(c)g=1/(o-s),_=o/(o-s);else if(a===Pn)g=-2/(o-s),_=-(o+s)/(o-s);else if(a===ls)g=-1/(o-s),_=-s/(o-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return l[0]=h,l[4]=0,l[8]=0,l[12]=u,l[1]=0,l[5]=d,l[9]=0,l[13]=f,l[2]=0,l[6]=0,l[10]=g,l[14]=_,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let r=0;r<16;r++)if(e[r]!==n[r])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},ar=new z,Rn=new me,xf=new z(0,0,0),_f=new z(1,1,1),gi=new z,io=new z,hn=new z,mh=new me,gh=new ei,pn=class i{constructor(t=0,e=0,n=0,r=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=r}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,r=this._order){return this._x=t,this._y=e,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let r=t.elements,s=r[0],o=r[4],a=r[8],c=r[1],l=r[5],h=r[9],d=r[2],u=r[6],f=r[10];switch(e){case"XYZ":this._y=Math.asin(Qt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,f),this._z=Math.atan2(-o,s)):(this._x=Math.atan2(u,l),this._z=0);break;case"YXZ":this._x=Math.asin(-Qt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,f),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-d,s),this._z=0);break;case"ZXY":this._x=Math.asin(Qt(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-d,f),this._z=Math.atan2(-o,l)):(this._y=0,this._z=Math.atan2(c,s));break;case"ZYX":this._y=Math.asin(-Qt(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(u,f),this._z=Math.atan2(c,s)):(this._x=0,this._z=Math.atan2(-o,l));break;case"YZX":this._z=Math.asin(Qt(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-d,s)):(this._x=0,this._y=Math.atan2(a,f));break;case"XZY":this._z=Math.asin(-Qt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(u,l),this._y=Math.atan2(a,s)):(this._x=Math.atan2(-h,f),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return mh.makeRotationFromQuaternion(t),this.setFromRotationMatrix(mh,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return gh.setFromEuler(this),this.setFromQuaternion(gh,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};pn.DEFAULT_ORDER="XYZ";var ds=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},vf=0,xh=new z,cr=new ei,Zn=new me,ro=new z,Qr=new z,yf=new z,Mf=new ei,_h=new z(1,0,0),vh=new z(0,1,0),yh=new z(0,0,1),Mh={type:"added"},bf={type:"removed"},lr={type:"childadded",child:null},Mc={type:"childremoved",child:null},Se=class i extends ti{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:vf++}),this.uuid=Nr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new z,e=new pn,n=new ei,r=new z(1,1,1);function s(){n.setFromEuler(e,!1)}function o(){e.setFromQuaternion(n,void 0,!1)}e._onChange(s),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new me},normalMatrix:{value:new Jt}}),this.matrix=new me,this.matrixWorld=new me,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new ds,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return cr.setFromAxisAngle(t,e),this.quaternion.multiply(cr),this}rotateOnWorldAxis(t,e){return cr.setFromAxisAngle(t,e),this.quaternion.premultiply(cr),this}rotateX(t){return this.rotateOnAxis(_h,t)}rotateY(t){return this.rotateOnAxis(vh,t)}rotateZ(t){return this.rotateOnAxis(yh,t)}translateOnAxis(t,e){return xh.copy(t).applyQuaternion(this.quaternion),this.position.add(xh.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(_h,t)}translateY(t){return this.translateOnAxis(vh,t)}translateZ(t){return this.translateOnAxis(yh,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Zn.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?ro.copy(t):ro.set(t,e,n);let r=this.parent;this.updateWorldMatrix(!0,!1),Qr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Zn.lookAt(Qr,ro,this.up):Zn.lookAt(ro,Qr,this.up),this.quaternion.setFromRotationMatrix(Zn),r&&(Zn.extractRotation(r.matrixWorld),cr.setFromRotationMatrix(Zn),this.quaternion.premultiply(cr.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Mh),lr.child=t,this.dispatchEvent(lr),lr.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(bf),Mc.child=t,this.dispatchEvent(Mc),Mc.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Zn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Zn.multiply(t.parent.matrixWorld)),t.applyMatrix4(Zn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Mh),lr.child=t,this.dispatchEvent(lr),lr.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,r=this.children.length;n<r;n++){let o=this.children[n].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let r=this.children;for(let s=0,o=r.length;s<o;s++)r[s].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Qr,t,yf),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Qr,Mf,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let n=0,r=e.length;n<r;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,r=e.length;n<r;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,r=e.length;n<r;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){let n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let r=this.children;for(let s=0,o=r.length;s<o;s++)r[s].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};r.uuid=this.uuid,r.type=this.type,this.name!==""&&(r.name=this.name),this.castShadow===!0&&(r.castShadow=!0),this.receiveShadow===!0&&(r.receiveShadow=!0),this.visible===!1&&(r.visible=!1),this.frustumCulled===!1&&(r.frustumCulled=!1),this.renderOrder!==0&&(r.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(r.matrixAutoUpdate=!1),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(a=>({...a})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(t),r.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function s(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=s(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let c=a.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let d=c[l];s(t.shapes,d)}else s(t.shapes,c)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(t.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(s(t.materials,this.material[c]));r.material=a}else r.material=s(t.materials,this.material);if(this.children.length>0){r.children=[];for(let a=0;a<this.children.length;a++)r.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){r.animations=[];for(let a=0;a<this.animations.length;a++){let c=this.animations[a];r.animations.push(s(t.animations,c))}}if(e){let a=o(t.geometries),c=o(t.materials),l=o(t.textures),h=o(t.images),d=o(t.shapes),u=o(t.skeletons),f=o(t.animations),g=o(t.nodes);a.length>0&&(n.geometries=a),c.length>0&&(n.materials=c),l.length>0&&(n.textures=l),h.length>0&&(n.images=h),d.length>0&&(n.shapes=d),u.length>0&&(n.skeletons=u),f.length>0&&(n.animations=f),g.length>0&&(n.nodes=g)}return n.object=r,n;function o(a){let c=[];for(let l in a){let h=a[l];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let r=t.children[n];this.add(r.clone())}return this}};Se.DEFAULT_UP=new z(0,1,0);Se.DEFAULT_MATRIX_AUTO_UPDATE=!0;Se.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var In=new z,Jn=new z,bc=new z,Kn=new z,hr=new z,ur=new z,bh=new z,Sc=new z,wc=new z,Tc=new z,Ec=new be,Ac=new be,Cc=new be,vi=class i{constructor(t=new z,e=new z,n=new z){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,r){r.subVectors(n,e),In.subVectors(t,e),r.cross(In);let s=r.lengthSq();return s>0?r.multiplyScalar(1/Math.sqrt(s)):r.set(0,0,0)}static getBarycoord(t,e,n,r,s){In.subVectors(r,e),Jn.subVectors(n,e),bc.subVectors(t,e);let o=In.dot(In),a=In.dot(Jn),c=In.dot(bc),l=Jn.dot(Jn),h=Jn.dot(bc),d=o*l-a*a;if(d===0)return s.set(0,0,0),null;let u=1/d,f=(l*c-a*h)*u,g=(o*h-a*c)*u;return s.set(1-f-g,g,f)}static containsPoint(t,e,n,r){return this.getBarycoord(t,e,n,r,Kn)===null?!1:Kn.x>=0&&Kn.y>=0&&Kn.x+Kn.y<=1}static getInterpolation(t,e,n,r,s,o,a,c){return this.getBarycoord(t,e,n,r,Kn)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(s,Kn.x),c.addScaledVector(o,Kn.y),c.addScaledVector(a,Kn.z),c)}static getInterpolatedAttribute(t,e,n,r,s,o){return Ec.setScalar(0),Ac.setScalar(0),Cc.setScalar(0),Ec.fromBufferAttribute(t,e),Ac.fromBufferAttribute(t,n),Cc.fromBufferAttribute(t,r),o.setScalar(0),o.addScaledVector(Ec,s.x),o.addScaledVector(Ac,s.y),o.addScaledVector(Cc,s.z),o}static isFrontFacing(t,e,n,r){return In.subVectors(n,e),Jn.subVectors(t,e),In.cross(Jn).dot(r)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,r){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[r]),this}setFromAttributeAndIndices(t,e,n,r){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,r),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return In.subVectors(this.c,this.b),Jn.subVectors(this.a,this.b),In.cross(Jn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,r,s){return i.getInterpolation(t,this.a,this.b,this.c,e,n,r,s)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,r=this.b,s=this.c,o,a;hr.subVectors(r,n),ur.subVectors(s,n),Sc.subVectors(t,n);let c=hr.dot(Sc),l=ur.dot(Sc);if(c<=0&&l<=0)return e.copy(n);wc.subVectors(t,r);let h=hr.dot(wc),d=ur.dot(wc);if(h>=0&&d<=h)return e.copy(r);let u=c*d-h*l;if(u<=0&&c>=0&&h<=0)return o=c/(c-h),e.copy(n).addScaledVector(hr,o);Tc.subVectors(t,s);let f=hr.dot(Tc),g=ur.dot(Tc);if(g>=0&&f<=g)return e.copy(s);let _=f*l-c*g;if(_<=0&&l>=0&&g<=0)return a=l/(l-g),e.copy(n).addScaledVector(ur,a);let m=h*g-f*d;if(m<=0&&d-h>=0&&f-g>=0)return bh.subVectors(s,r),a=(d-h)/(d-h+(f-g)),e.copy(r).addScaledVector(bh,a);let p=1/(m+_+u);return o=_*p,a=u*p,e.copy(n).addScaledVector(hr,o).addScaledVector(ur,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},Su={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},xi={h:0,s:0,l:0},so={h:0,s:0,l:0};function Rc(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var gt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let r=t;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Ie){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,se.colorSpaceToWorking(this,e),this}setRGB(t,e,n,r=se.workingColorSpace){return this.r=t,this.g=e,this.b=n,se.colorSpaceToWorking(this,r),this}setHSL(t,e,n,r=se.workingColorSpace){if(t=al(t,1),e=Qt(e,0,1),n=Qt(n,0,1),e===0)this.r=this.g=this.b=n;else{let s=n<=.5?n*(1+e):n+e-n*e,o=2*n-s;this.r=Rc(o,s,t+1/3),this.g=Rc(o,s,t),this.b=Rc(o,s,t-1/3)}return se.colorSpaceToWorking(this,r),this}setStyle(t,e=Ie){function n(s){s!==void 0&&parseFloat(s)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(t)){let s,o=r[1],a=r[2];switch(o){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,e);if(s=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(s[4]),this.setRGB(Math.min(100,parseInt(s[1],10))/100,Math.min(100,parseInt(s[2],10))/100,Math.min(100,parseInt(s[3],10))/100,e);break;case"hsl":case"hsla":if(s=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(t)){let s=r[1],o=s.length;if(o===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(s,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Ie){let n=Su[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=jn(t.r),this.g=jn(t.g),this.b=jn(t.b),this}copyLinearToSRGB(t){return this.r=_r(t.r),this.g=_r(t.g),this.b=_r(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Ie){return se.workingToColorSpace(Ve.copy(this),t),Math.round(Qt(Ve.r*255,0,255))*65536+Math.round(Qt(Ve.g*255,0,255))*256+Math.round(Qt(Ve.b*255,0,255))}getHexString(t=Ie){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=se.workingColorSpace){se.workingToColorSpace(Ve.copy(this),e);let n=Ve.r,r=Ve.g,s=Ve.b,o=Math.max(n,r,s),a=Math.min(n,r,s),c,l,h=(a+o)/2;if(a===o)c=0,l=0;else{let d=o-a;switch(l=h<=.5?d/(o+a):d/(2-o-a),o){case n:c=(r-s)/d+(r<s?6:0);break;case r:c=(s-n)/d+2;break;case s:c=(n-r)/d+4;break}c/=6}return t.h=c,t.s=l,t.l=h,t}getRGB(t,e=se.workingColorSpace){return se.workingToColorSpace(Ve.copy(this),e),t.r=Ve.r,t.g=Ve.g,t.b=Ve.b,t}getStyle(t=Ie){se.workingToColorSpace(Ve.copy(this),t);let e=Ve.r,n=Ve.g,r=Ve.b;return t!==Ie?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(r*255)})`}offsetHSL(t,e,n){return this.getHSL(xi),this.setHSL(xi.h+t,xi.s+e,xi.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(xi),t.getHSL(so);let n=rs(xi.h,so.h,e),r=rs(xi.s,so.s,e),s=rs(xi.l,so.l,e);return this.setHSL(n,r,s),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,r=this.b,s=t.elements;return this.r=s[0]*e+s[3]*n+s[6]*r,this.g=s[1]*e+s[4]*n+s[7]*r,this.b=s[2]*e+s[5]*n+s[8]*r,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Ve=new gt;gt.NAMES=Su;var Sf=0,Ln=class extends ti{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Sf++}),this.uuid=Nr(),this.name="",this.type="Material",this.blending=Bi,this.side=Qn,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=So,this.blendDst=wo,this.blendEquation=Mi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new gt(0,0,0),this.blendAlpha=0,this.depthFunc=Oi,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=zc,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Fi,this.stencilZFail=Fi,this.stencilZPass=Fi,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}let r=this[e];if(r===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}r&&r.isColor?r.set(n):r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==Bi&&(n.blending=this.blending),this.side!==Qn&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==So&&(n.blendSrc=this.blendSrc),this.blendDst!==wo&&(n.blendDst=this.blendDst),this.blendEquation!==Mi&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==Oi&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==zc&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Fi&&(n.stencilFail=this.stencilFail),this.stencilZFail!==Fi&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==Fi&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(s){let o=[];for(let a in s){let c=s[a];delete c.metadata,o.push(c)}return o}if(e){let s=r(t.textures),o=r(t.images);s.length>0&&(n.textures=s),o.length>0&&(n.images=o)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let r=e.length;n=new Array(r);for(let s=0;s!==r;++s)n[s]=e[s].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},Ze=class extends Ln{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new gt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pn,this.combine=Us,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}};var Ce=new z,oo=new It,wf=0,Te=class{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:wf++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Vc,this.updateRanges=[],this.gpuType=Nn,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let r=0,s=this.itemSize;r<s;r++)this.array[t+r]=e.array[n+r];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)oo.fromBufferAttribute(this,e),oo.applyMatrix3(t),this.setXY(e,oo.x,oo.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Ce.fromBufferAttribute(this,e),Ce.applyMatrix3(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Ce.fromBufferAttribute(this,e),Ce.applyMatrix4(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Ce.fromBufferAttribute(this,e),Ce.applyNormalMatrix(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Ce.fromBufferAttribute(this,e),Ce.transformDirection(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=xr(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=$e(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=xr(e,this.array)),e}setX(t,e){return this.normalized&&(e=$e(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=xr(e,this.array)),e}setY(t,e){return this.normalized&&(e=$e(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=xr(e,this.array)),e}setZ(t,e){return this.normalized&&(e=$e(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=xr(e,this.array)),e}setW(t,e){return this.normalized&&(e=$e(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=$e(e,this.array),n=$e(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,r){return t*=this.itemSize,this.normalized&&(e=$e(e,this.array),n=$e(n,this.array),r=$e(r,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=r,this}setXYZW(t,e,n,r,s){return t*=this.itemSize,this.normalized&&(e=$e(e,this.array),n=$e(n,this.array),r=$e(r,this.array),s=$e(s,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=r,this.array[t+3]=s,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Vc&&(t.usage=this.usage),t}};var fs=class extends Te{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var ps=class extends Te{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var Nt=class extends Te{constructor(t,e,n){super(new Float32Array(t),e,n)}},Tf=0,Sn=new me,Ic=new Se,dr=new z,un=new zn,ts=new zn,Ne=new z,ee=class i extends ti{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Tf++}),this.uuid=Nr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(cl(t)?ps:fs)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let s=new Jt().getNormalMatrix(t);n.applyNormalMatrix(s),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(t),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return Sn.makeRotationFromQuaternion(t),this.applyMatrix4(Sn),this}rotateX(t){return Sn.makeRotationX(t),this.applyMatrix4(Sn),this}rotateY(t){return Sn.makeRotationY(t),this.applyMatrix4(Sn),this}rotateZ(t){return Sn.makeRotationZ(t),this.applyMatrix4(Sn),this}translate(t,e,n){return Sn.makeTranslation(t,e,n),this.applyMatrix4(Sn),this}scale(t,e,n){return Sn.makeScale(t,e,n),this.applyMatrix4(Sn),this}lookAt(t){return Ic.lookAt(t),Ic.updateMatrix(),this.applyMatrix4(Ic.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(dr).negate(),this.translate(dr.x,dr.y,dr.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let r=0,s=t.length;r<s;r++){let o=t[r];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new Nt(n,3))}else{let n=Math.min(t.length,e.count);for(let r=0;r<n;r++){let s=t[r];e.setXYZ(r,s.x,s.y,s.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new zn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new z(-1/0,-1/0,-1/0),new z(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,r=e.length;n<r;n++){let s=e[n];un.setFromBufferAttribute(s),this.morphTargetsRelative?(Ne.addVectors(this.boundingBox.min,un.min),this.boundingBox.expandByPoint(Ne),Ne.addVectors(this.boundingBox.max,un.max),this.boundingBox.expandByPoint(Ne)):(this.boundingBox.expandByPoint(un.min),this.boundingBox.expandByPoint(un.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ni);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new z,1/0);return}if(t){let n=this.boundingSphere.center;if(un.setFromBufferAttribute(t),e)for(let s=0,o=e.length;s<o;s++){let a=e[s];ts.setFromBufferAttribute(a),this.morphTargetsRelative?(Ne.addVectors(un.min,ts.min),un.expandByPoint(Ne),Ne.addVectors(un.max,ts.max),un.expandByPoint(Ne)):(un.expandByPoint(ts.min),un.expandByPoint(ts.max))}un.getCenter(n);let r=0;for(let s=0,o=t.count;s<o;s++)Ne.fromBufferAttribute(t,s),r=Math.max(r,n.distanceToSquared(Ne));if(e)for(let s=0,o=e.length;s<o;s++){let a=e[s],c=this.morphTargetsRelative;for(let l=0,h=a.count;l<h;l++)Ne.fromBufferAttribute(a,l),c&&(dr.fromBufferAttribute(t,l),Ne.add(dr)),r=Math.max(r,n.distanceToSquared(Ne))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,r=e.normal,s=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Te(new Float32Array(4*n.count),4));let o=this.getAttribute("tangent"),a=[],c=[];for(let E=0;E<n.count;E++)a[E]=new z,c[E]=new z;let l=new z,h=new z,d=new z,u=new It,f=new It,g=new It,_=new z,m=new z;function p(E,v,x){l.fromBufferAttribute(n,E),h.fromBufferAttribute(n,v),d.fromBufferAttribute(n,x),u.fromBufferAttribute(s,E),f.fromBufferAttribute(s,v),g.fromBufferAttribute(s,x),h.sub(l),d.sub(l),f.sub(u),g.sub(u);let T=1/(f.x*g.y-g.x*f.y);isFinite(T)&&(_.copy(h).multiplyScalar(g.y).addScaledVector(d,-f.y).multiplyScalar(T),m.copy(d).multiplyScalar(f.x).addScaledVector(h,-g.x).multiplyScalar(T),a[E].add(_),a[v].add(_),a[x].add(_),c[E].add(m),c[v].add(m),c[x].add(m))}let w=this.groups;w.length===0&&(w=[{start:0,count:t.count}]);for(let E=0,v=w.length;E<v;++E){let x=w[E],T=x.start,R=x.count;for(let A=T,L=T+R;A<L;A+=3)p(t.getX(A+0),t.getX(A+1),t.getX(A+2))}let S=new z,M=new z,C=new z,I=new z;function b(E){C.fromBufferAttribute(r,E),I.copy(C);let v=a[E];S.copy(v),S.sub(C.multiplyScalar(C.dot(v))).normalize(),M.crossVectors(I,v);let T=M.dot(c[E])<0?-1:1;o.setXYZW(E,S.x,S.y,S.z,T)}for(let E=0,v=w.length;E<v;++E){let x=w[E],T=x.start,R=x.count;for(let A=T,L=T+R;A<L;A+=3)b(t.getX(A+0)),b(t.getX(A+1)),b(t.getX(A+2))}}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new Te(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let u=0,f=n.count;u<f;u++)n.setXYZ(u,0,0,0);let r=new z,s=new z,o=new z,a=new z,c=new z,l=new z,h=new z,d=new z;if(t)for(let u=0,f=t.count;u<f;u+=3){let g=t.getX(u+0),_=t.getX(u+1),m=t.getX(u+2);r.fromBufferAttribute(e,g),s.fromBufferAttribute(e,_),o.fromBufferAttribute(e,m),h.subVectors(o,s),d.subVectors(r,s),h.cross(d),a.fromBufferAttribute(n,g),c.fromBufferAttribute(n,_),l.fromBufferAttribute(n,m),a.add(h),c.add(h),l.add(h),n.setXYZ(g,a.x,a.y,a.z),n.setXYZ(_,c.x,c.y,c.z),n.setXYZ(m,l.x,l.y,l.z)}else for(let u=0,f=e.count;u<f;u+=3)r.fromBufferAttribute(e,u+0),s.fromBufferAttribute(e,u+1),o.fromBufferAttribute(e,u+2),h.subVectors(o,s),d.subVectors(r,s),h.cross(d),n.setXYZ(u+0,h.x,h.y,h.z),n.setXYZ(u+1,h.x,h.y,h.z),n.setXYZ(u+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Ne.fromBufferAttribute(t,e),Ne.normalize(),t.setXYZ(e,Ne.x,Ne.y,Ne.z)}toNonIndexed(){function t(a,c){let l=a.array,h=a.itemSize,d=a.normalized,u=new l.constructor(c.length*h),f=0,g=0;for(let _=0,m=c.length;_<m;_++){a.isInterleavedBufferAttribute?f=c[_]*a.data.stride+a.offset:f=c[_]*h;for(let p=0;p<h;p++)u[g++]=l[f++]}return new Te(u,h,d)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,r=this.attributes;for(let a in r){let c=r[a],l=t(c,n);e.setAttribute(a,l)}let s=this.morphAttributes;for(let a in s){let c=[],l=s[a];for(let h=0,d=l.length;h<d;h++){let u=l[h],f=t(u,n);c.push(f)}e.morphAttributes[a]=c}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,c=o.length;a<c;a++){let l=o[a];e.addGroup(l.start,l.count,l.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let c in n){let l=n[c];t.data.attributes[c]=l.toJSON(t.data)}let r={},s=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let d=0,u=l.length;d<u;d++){let f=l[d];h.push(f.toJSON(t.data))}h.length>0&&(r[c]=h,s=!0)}s&&(t.data.morphAttributes=r,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let r=t.attributes;for(let l in r){let h=r[l];this.setAttribute(l,h.clone(e))}let s=t.morphAttributes;for(let l in s){let h=[],d=s[l];for(let u=0,f=d.length;u<f;u++)h.push(d[u].clone(e));this.morphAttributes[l]=h}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let l=0,h=o.length;l<h;l++){let d=o[l];this.addGroup(d.start,d.count,d.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},Sh=new me,Ui=new us,ao=new ni,wh=new z,co=new z,lo=new z,ho=new z,Pc=new z,uo=new z,Th=new z,fo=new z,We=class extends Se{constructor(t=new ee,e=new Ze){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let r=e[n[0]];if(r!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,o=r.length;s<o;s++){let a=r[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}getVertexPosition(t,e){let n=this.geometry,r=n.attributes.position,s=n.morphAttributes.position,o=n.morphTargetsRelative;e.fromBufferAttribute(r,t);let a=this.morphTargetInfluences;if(s&&a){uo.set(0,0,0);for(let c=0,l=s.length;c<l;c++){let h=a[c],d=s[c];h!==0&&(Pc.fromBufferAttribute(d,t),o?uo.addScaledVector(Pc,h):uo.addScaledVector(Pc.sub(e),h))}e.add(uo)}return e}raycast(t,e){let n=this.geometry,r=this.material,s=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),ao.copy(n.boundingSphere),ao.applyMatrix4(s),Ui.copy(t.ray).recast(t.near),!(ao.containsPoint(Ui.origin)===!1&&(Ui.intersectSphere(ao,wh)===null||Ui.origin.distanceToSquared(wh)>(t.far-t.near)**2))&&(Sh.copy(s).invert(),Ui.copy(t.ray).applyMatrix4(Sh),!(n.boundingBox!==null&&Ui.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,Ui)))}_computeIntersections(t,e,n){let r,s=this.geometry,o=this.material,a=s.index,c=s.attributes.position,l=s.attributes.uv,h=s.attributes.uv1,d=s.attributes.normal,u=s.groups,f=s.drawRange;if(a!==null)if(Array.isArray(o))for(let g=0,_=u.length;g<_;g++){let m=u[g],p=o[m.materialIndex],w=Math.max(m.start,f.start),S=Math.min(a.count,Math.min(m.start+m.count,f.start+f.count));for(let M=w,C=S;M<C;M+=3){let I=a.getX(M),b=a.getX(M+1),E=a.getX(M+2);r=po(this,p,t,n,l,h,d,I,b,E),r&&(r.faceIndex=Math.floor(M/3),r.face.materialIndex=m.materialIndex,e.push(r))}}else{let g=Math.max(0,f.start),_=Math.min(a.count,f.start+f.count);for(let m=g,p=_;m<p;m+=3){let w=a.getX(m),S=a.getX(m+1),M=a.getX(m+2);r=po(this,o,t,n,l,h,d,w,S,M),r&&(r.faceIndex=Math.floor(m/3),e.push(r))}}else if(c!==void 0)if(Array.isArray(o))for(let g=0,_=u.length;g<_;g++){let m=u[g],p=o[m.materialIndex],w=Math.max(m.start,f.start),S=Math.min(c.count,Math.min(m.start+m.count,f.start+f.count));for(let M=w,C=S;M<C;M+=3){let I=M,b=M+1,E=M+2;r=po(this,p,t,n,l,h,d,I,b,E),r&&(r.faceIndex=Math.floor(M/3),r.face.materialIndex=m.materialIndex,e.push(r))}}else{let g=Math.max(0,f.start),_=Math.min(c.count,f.start+f.count);for(let m=g,p=_;m<p;m+=3){let w=m,S=m+1,M=m+2;r=po(this,o,t,n,l,h,d,w,S,M),r&&(r.faceIndex=Math.floor(m/3),e.push(r))}}}};function Ef(i,t,e,n,r,s,o,a){let c;if(t.side===Oe?c=n.intersectTriangle(o,s,r,!0,a):c=n.intersectTriangle(r,s,o,t.side===Qn,a),c===null)return null;fo.copy(a),fo.applyMatrix4(i.matrixWorld);let l=e.ray.origin.distanceTo(fo);return l<e.near||l>e.far?null:{distance:l,point:fo.clone(),object:i}}function po(i,t,e,n,r,s,o,a,c,l){i.getVertexPosition(a,co),i.getVertexPosition(c,lo),i.getVertexPosition(l,ho);let h=Ef(i,t,e,n,co,lo,ho,Th);if(h){let d=new z;vi.getBarycoord(Th,co,lo,ho,d),r&&(h.uv=vi.getInterpolatedAttribute(r,a,c,l,d,new It)),s&&(h.uv1=vi.getInterpolatedAttribute(s,a,c,l,d,new It)),o&&(h.normal=vi.getInterpolatedAttribute(o,a,c,l,d,new z),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let u={a,b:c,c:l,normal:new z,materialIndex:0};vi.getNormal(co,lo,ho,u.normal),h.face=u,h.barycoord=d}return h}var Si=class i extends ee{constructor(t=1,e=1,n=1,r=1,s=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:r,heightSegments:s,depthSegments:o};let a=this;r=Math.floor(r),s=Math.floor(s),o=Math.floor(o);let c=[],l=[],h=[],d=[],u=0,f=0;g("z","y","x",-1,-1,n,e,t,o,s,0),g("z","y","x",1,-1,n,e,-t,o,s,1),g("x","z","y",1,1,t,n,e,r,o,2),g("x","z","y",1,-1,t,n,-e,r,o,3),g("x","y","z",1,-1,t,e,n,r,s,4),g("x","y","z",-1,-1,t,e,-n,r,s,5),this.setIndex(c),this.setAttribute("position",new Nt(l,3)),this.setAttribute("normal",new Nt(h,3)),this.setAttribute("uv",new Nt(d,2));function g(_,m,p,w,S,M,C,I,b,E,v){let x=M/b,T=C/E,R=M/2,A=C/2,L=I/2,U=b+1,D=E+1,k=0,N=0,X=new z;for(let et=0;et<D;et++){let nt=et*T-A;for(let G=0;G<U;G++){let H=G*x-R;X[_]=H*w,X[m]=nt*S,X[p]=L,l.push(X.x,X.y,X.z),X[_]=0,X[m]=0,X[p]=I>0?1:-1,h.push(X.x,X.y,X.z),d.push(G/b),d.push(1-et/E),k+=1}}for(let et=0;et<E;et++)for(let nt=0;nt<b;nt++){let G=u+nt+U*et,H=u+nt+U*(et+1),rt=u+(nt+1)+U*(et+1),j=u+(nt+1)+U*et;c.push(G,H,j),c.push(H,rt,j),N+=6}a.addGroup(f,N,v),f+=N,u+=k}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};function Yi(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let r=i[e][n];r&&(r.isColor||r.isMatrix3||r.isMatrix4||r.isVector2||r.isVector3||r.isVector4||r.isTexture||r.isQuaternion)?r.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=r.clone():Array.isArray(r)?t[e][n]=r.slice():t[e][n]=r}}return t}function Xe(i){let t={};for(let e=0;e<i.length;e++){let n=Yi(i[e]);for(let r in n)t[r]=n[r]}return t}function Af(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function ll(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:se.workingColorSpace}var wu={clone:Yi,merge:Xe},Cf=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Rf=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,mn=class extends Ln{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Cf,this.fragmentShader=Rf,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Yi(t.uniforms),this.uniformsGroups=Af(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let r in this.uniforms){let o=this.uniforms[r].value;o&&o.isTexture?e.uniforms[r]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[r]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[r]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[r]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[r]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[r]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[r]={type:"m4",value:o.toArray()}:e.uniforms[r]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let r in this.extensions)this.extensions[r]===!0&&(n[r]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}},ms=class extends Se{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new me,this.projectionMatrix=new me,this.projectionMatrixInverse=new me,this.coordinateSystem=Pn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},_i=new z,Eh=new It,Ah=new It,He=class extends ms{constructor(t=50,e=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=yr*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(is*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return yr*2*Math.atan(Math.tan(is*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){_i.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(_i.x,_i.y).multiplyScalar(-t/_i.z),_i.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(_i.x,_i.y).multiplyScalar(-t/_i.z)}getViewSize(t,e){return this.getViewBounds(t,Eh,Ah),e.subVectors(Ah,Eh)}setViewOffset(t,e,n,r,s,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=r,this.view.width=s,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(is*.5*this.fov)/this.zoom,n=2*e,r=this.aspect*n,s=-.5*r,o=this.view;if(this.view!==null&&this.view.enabled){let c=o.fullWidth,l=o.fullHeight;s+=o.offsetX*r/c,e-=o.offsetY*n/l,r*=o.width/c,n*=o.height/l}let a=this.filmOffset;a!==0&&(s+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(s,s+r,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},fr=-90,pr=1,Io=class extends Se{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new He(fr,pr,t,e);r.layers=this.layers,this.add(r);let s=new He(fr,pr,t,e);s.layers=this.layers,this.add(s);let o=new He(fr,pr,t,e);o.layers=this.layers,this.add(o);let a=new He(fr,pr,t,e);a.layers=this.layers,this.add(a);let c=new He(fr,pr,t,e);c.layers=this.layers,this.add(c);let l=new He(fr,pr,t,e);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,r,s,o,a,c]=e;for(let l of e)this.remove(l);if(t===Pn)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),s.up.set(0,0,-1),s.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===ls)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),s.up.set(0,0,1),s.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let l of e)this.add(l),l.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[s,o,a,c,l,h]=this.children,d=t.getRenderTarget(),u=t.getActiveCubeFace(),f=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;let _=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,r),t.render(e,s),t.setRenderTarget(n,1,r),t.render(e,o),t.setRenderTarget(n,2,r),t.render(e,a),t.setRenderTarget(n,3,r),t.render(e,c),t.setRenderTarget(n,4,r),t.render(e,l),n.texture.generateMipmaps=_,t.setRenderTarget(n,5,r),t.render(e,h),t.setRenderTarget(d,u,f),t.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},gs=class extends Ge{constructor(t=[],e=Wi,n,r,s,o,a,c,l,h){super(t,e,n,r,s,o,a,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},Po=class extends kn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},r=[n,n,n,n,n,n];this.texture=new gs(r),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new Si(5,5,5),s=new mn({name:"CubemapFromEquirect",uniforms:Yi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Oe,blending:si});s.uniforms.tEquirect.value=e;let o=new We(r,s),a=e.minFilter;return e.minFilter===Hn&&(e.minFilter=fn),new Io(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e=!0,n=!0,r=!0){let s=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,n,r);t.setRenderTarget(s)}},dn=class extends Se{constructor(){super(),this.isGroup=!0,this.type="Group"}},If={type:"move"},wr=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new dn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new dn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new z,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new z),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new dn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new z,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new z),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let r=null,s=null,o=null,a=this._targetRay,c=this._grip,l=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(l&&t.hand){o=!0;for(let _ of t.hand.values()){let m=e.getJointPose(_,n),p=this._getHandJoint(l,_);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.rotation,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}let h=l.joints["index-finger-tip"],d=l.joints["thumb-tip"],u=h.position.distanceTo(d.position),f=.02,g=.005;l.inputState.pinching&&u>f+g?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&u<=f-g&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(s=e.getPose(t.gripSpace,n),s!==null&&(c.matrix.fromArray(s.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,s.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(s.linearVelocity)):c.hasLinearVelocity=!1,s.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(s.angularVelocity)):c.hasAngularVelocity=!1));a!==null&&(r=e.getPose(t.targetRaySpace,n),r===null&&s!==null&&(r=s),r!==null&&(a.matrix.fromArray(r.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,r.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(r.linearVelocity)):a.hasLinearVelocity=!1,r.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(r.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(If)))}return a!==null&&(a.visible=r!==null),c!==null&&(c.visible=s!==null),l!==null&&(l.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new dn;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}},xs=class i{constructor(t,e=25e-5){this.isFogExp2=!0,this.name="",this.color=new gt(t),this.density=e}clone(){return new i(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}};var _s=class extends Se{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new pn,this.environmentIntensity=1,this.environmentRotation=new pn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}};var Tr=class extends Ge{constructor(t=null,e=1,n=1,r,s,o,a,c,l=tn,h=tn,d,u){super(null,o,a,c,l,h,r,s,d,u),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Er=class extends Te{constructor(t,e,n,r=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){let t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}},mr=new me,Ch=new me,mo=[],Rh=new zn,Pf=new me,es=new We,ns=new ni,ii=class extends We{constructor(t,e,n){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new Er(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let r=0;r<n;r++)this.setMatrixAt(r,Pf)}computeBoundingBox(){let t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new zn),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,mr),Rh.copy(t.boundingBox).applyMatrix4(mr),this.boundingBox.union(Rh)}computeBoundingSphere(){let t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new ni),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,mr),ns.copy(t.boundingSphere).applyMatrix4(mr),this.boundingSphere.union(ns)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,e){e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){let n=e.morphTargetInfluences,r=this.morphTexture.source.data.data,s=n.length+1,o=t*s+1;for(let a=0;a<n.length;a++)n[a]=r[o+a]}raycast(t,e){let n=this.matrixWorld,r=this.count;if(es.geometry=this.geometry,es.material=this.material,es.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),ns.copy(this.boundingSphere),ns.applyMatrix4(n),t.ray.intersectsSphere(ns)!==!1))for(let s=0;s<r;s++){this.getMatrixAt(s,mr),Ch.multiplyMatrices(n,mr),es.matrixWorld=Ch,es.raycast(t,mo);for(let o=0,a=mo.length;o<a;o++){let c=mo[o];c.instanceId=s,c.object=this,e.push(c)}mo.length=0}}setColorAt(t,e){this.instanceColor===null&&(this.instanceColor=new Er(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,e){e.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,e){let n=e.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new Tr(new Float32Array(r*this.count),r,this.count,da,Nn));let s=this.morphTexture.source.data.data,o=0;for(let l=0;l<n.length;l++)o+=n[l];let a=this.geometry.morphTargetsRelative?1:1-o,c=r*t;s[c]=a,s.set(n,c+1)}updateMorphTargets(){}dispose(){this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},Lc=new z,Lf=new z,Df=new Jt,On=class{constructor(t=new z(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,r){return this.normal.set(t,e,n),this.constant=r,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let r=Lc.subVectors(n,e).cross(Lf.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(r,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){let n=t.delta(Lc),r=this.normal.dot(n);if(r===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let s=-(t.start.dot(this.normal)+this.constant)/r;return s<0||s>1?null:e.copy(t.start).addScaledVector(n,s)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||Df.getNormalMatrix(t),r=this.coplanarPoint(Lc).applyMatrix4(t),s=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(s),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}},Ni=new ni,Uf=new It(.5,.5),go=new z,Ar=class{constructor(t=new On,e=new On,n=new On,r=new On,s=new On,o=new On){this.planes=[t,e,n,r,s,o]}set(t,e,n,r,s,o){let a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(n),a[3].copy(r),a[4].copy(s),a[5].copy(o),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=Pn,n=!1){let r=this.planes,s=t.elements,o=s[0],a=s[1],c=s[2],l=s[3],h=s[4],d=s[5],u=s[6],f=s[7],g=s[8],_=s[9],m=s[10],p=s[11],w=s[12],S=s[13],M=s[14],C=s[15];if(r[0].setComponents(l-o,f-h,p-g,C-w).normalize(),r[1].setComponents(l+o,f+h,p+g,C+w).normalize(),r[2].setComponents(l+a,f+d,p+_,C+S).normalize(),r[3].setComponents(l-a,f-d,p-_,C-S).normalize(),n)r[4].setComponents(c,u,m,M).normalize(),r[5].setComponents(l-c,f-u,p-m,C-M).normalize();else if(r[4].setComponents(l-c,f-u,p-m,C-M).normalize(),e===Pn)r[5].setComponents(l+c,f+u,p+m,C+M).normalize();else if(e===ls)r[5].setComponents(c,u,m,M).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Ni.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Ni.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Ni)}intersectsSprite(t){Ni.center.set(0,0,0);let e=Uf.distanceTo(t.center);return Ni.radius=.7071067811865476+e,Ni.applyMatrix4(t.matrixWorld),this.intersectsSphere(Ni)}intersectsSphere(t){let e=this.planes,n=t.center,r=-t.radius;for(let s=0;s<6;s++)if(e[s].distanceToPoint(n)<r)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let r=e[n];if(go.x=r.normal.x>0?t.max.x:t.min.x,go.y=r.normal.y>0?t.max.y:t.min.y,go.z=r.normal.z>0?t.max.z:t.min.z,r.distanceToPoint(go)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};var Cr=class extends Ln{constructor(t){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new gt(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}},Ih=new me,Hc=new us,xo=new ni,_o=new z,vs=class extends Se{constructor(t=new ee,e=new Cr){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}raycast(t,e){let n=this.geometry,r=this.matrixWorld,s=t.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),xo.copy(n.boundingSphere),xo.applyMatrix4(r),xo.radius+=s,t.ray.intersectsSphere(xo)===!1)return;Ih.copy(r).invert(),Hc.copy(t.ray).applyMatrix4(Ih);let a=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=n.index,d=n.attributes.position;if(l!==null){let u=Math.max(0,o.start),f=Math.min(l.count,o.start+o.count);for(let g=u,_=f;g<_;g++){let m=l.getX(g);_o.fromBufferAttribute(d,m),Ph(_o,m,c,r,t,e,this)}}else{let u=Math.max(0,o.start),f=Math.min(d.count,o.start+o.count);for(let g=u,_=f;g<_;g++)_o.fromBufferAttribute(d,g),Ph(_o,g,c,r,t,e,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let r=e[n[0]];if(r!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,o=r.length;s<o;s++){let a=r[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}};function Ph(i,t,e,n,r,s,o){let a=Hc.distanceSqToPoint(i);if(a<e){let c=new z;Hc.closestPointToPoint(i,c),c.applyMatrix4(n);let l=r.ray.origin.distanceTo(c);if(l<r.near||l>r.far)return;s.push({distance:l,distanceToRay:Math.sqrt(a),point:c,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}var ys=class extends Ge{constructor(t,e,n,r,s,o,a,c,l){super(t,e,n,r,s,o,a,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}},Ms=class extends Ge{constructor(t,e,n=Ai,r,s,o,a=tn,c=tn,l,h=vr,d=1){if(h!==vr&&h!==Ur)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let u={width:t,height:e,depth:d};super(u,r,s,o,a,c,h,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new Sr(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}},bs=class extends Ge{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}};var zi=class i extends ee{constructor(t=1,e=1,n=1,r=32,s=1,o=!1,a=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:r,heightSegments:s,openEnded:o,thetaStart:a,thetaLength:c};let l=this;r=Math.floor(r),s=Math.floor(s);let h=[],d=[],u=[],f=[],g=0,_=[],m=n/2,p=0;w(),o===!1&&(t>0&&S(!0),e>0&&S(!1)),this.setIndex(h),this.setAttribute("position",new Nt(d,3)),this.setAttribute("normal",new Nt(u,3)),this.setAttribute("uv",new Nt(f,2));function w(){let M=new z,C=new z,I=0,b=(e-t)/n;for(let E=0;E<=s;E++){let v=[],x=E/s,T=x*(e-t)+t;for(let R=0;R<=r;R++){let A=R/r,L=A*c+a,U=Math.sin(L),D=Math.cos(L);C.x=T*U,C.y=-x*n+m,C.z=T*D,d.push(C.x,C.y,C.z),M.set(U,b,D).normalize(),u.push(M.x,M.y,M.z),f.push(A,1-x),v.push(g++)}_.push(v)}for(let E=0;E<r;E++)for(let v=0;v<s;v++){let x=_[v][E],T=_[v+1][E],R=_[v+1][E+1],A=_[v][E+1];(t>0||v!==0)&&(h.push(x,T,A),I+=3),(e>0||v!==s-1)&&(h.push(T,R,A),I+=3)}l.addGroup(p,I,0),p+=I}function S(M){let C=g,I=new It,b=new z,E=0,v=M===!0?t:e,x=M===!0?1:-1;for(let R=1;R<=r;R++)d.push(0,m*x,0),u.push(0,x,0),f.push(.5,.5),g++;let T=g;for(let R=0;R<=r;R++){let L=R/r*c+a,U=Math.cos(L),D=Math.sin(L);b.x=v*D,b.y=m*x,b.z=v*U,d.push(b.x,b.y,b.z),u.push(0,x,0),I.x=U*.5+.5,I.y=D*.5*x+.5,f.push(I.x,I.y),g++}for(let R=0;R<r;R++){let A=C+R,L=T+R;M===!0?h.push(L,L+1,A):h.push(L+1,L,A),E+=3}l.addGroup(p,E,M===!0?1:2),p+=E}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}};var Lo=class i extends ee{constructor(t=[],e=[],n=1,r=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:r};let s=[],o=[];a(r),l(n),h(),this.setAttribute("position",new Nt(s,3)),this.setAttribute("normal",new Nt(s.slice(),3)),this.setAttribute("uv",new Nt(o,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function a(w){let S=new z,M=new z,C=new z;for(let I=0;I<e.length;I+=3)f(e[I+0],S),f(e[I+1],M),f(e[I+2],C),c(S,M,C,w)}function c(w,S,M,C){let I=C+1,b=[];for(let E=0;E<=I;E++){b[E]=[];let v=w.clone().lerp(M,E/I),x=S.clone().lerp(M,E/I),T=I-E;for(let R=0;R<=T;R++)R===0&&E===I?b[E][R]=v:b[E][R]=v.clone().lerp(x,R/T)}for(let E=0;E<I;E++)for(let v=0;v<2*(I-E)-1;v++){let x=Math.floor(v/2);v%2===0?(u(b[E][x+1]),u(b[E+1][x]),u(b[E][x])):(u(b[E][x+1]),u(b[E+1][x+1]),u(b[E+1][x]))}}function l(w){let S=new z;for(let M=0;M<s.length;M+=3)S.x=s[M+0],S.y=s[M+1],S.z=s[M+2],S.normalize().multiplyScalar(w),s[M+0]=S.x,s[M+1]=S.y,s[M+2]=S.z}function h(){let w=new z;for(let S=0;S<s.length;S+=3){w.x=s[S+0],w.y=s[S+1],w.z=s[S+2];let M=m(w)/2/Math.PI+.5,C=p(w)/Math.PI+.5;o.push(M,1-C)}g(),d()}function d(){for(let w=0;w<o.length;w+=6){let S=o[w+0],M=o[w+2],C=o[w+4],I=Math.max(S,M,C),b=Math.min(S,M,C);I>.9&&b<.1&&(S<.2&&(o[w+0]+=1),M<.2&&(o[w+2]+=1),C<.2&&(o[w+4]+=1))}}function u(w){s.push(w.x,w.y,w.z)}function f(w,S){let M=w*3;S.x=t[M+0],S.y=t[M+1],S.z=t[M+2]}function g(){let w=new z,S=new z,M=new z,C=new z,I=new It,b=new It,E=new It;for(let v=0,x=0;v<s.length;v+=9,x+=6){w.set(s[v+0],s[v+1],s[v+2]),S.set(s[v+3],s[v+4],s[v+5]),M.set(s[v+6],s[v+7],s[v+8]),I.set(o[x+0],o[x+1]),b.set(o[x+2],o[x+3]),E.set(o[x+4],o[x+5]),C.copy(w).add(S).add(M).divideScalar(3);let T=m(C);_(I,x+0,w,T),_(b,x+2,S,T),_(E,x+4,M,T)}}function _(w,S,M,C){C<0&&w.x===1&&(o[S]=w.x-1),M.x===0&&M.z===0&&(o[S]=C/2/Math.PI+.5)}function m(w){return Math.atan2(w.z,-w.x)}function p(w){return Math.atan2(-w.y,Math.sqrt(w.x*w.x+w.z*w.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.vertices,t.indices,t.radius,t.details)}};var wn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){console.warn("THREE.Curve: .getPoint() not implemented.")}getPointAt(t,e){let n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],n,r=this.getPoint(0),s=0;e.push(0);for(let o=1;o<=t;o++)n=this.getPoint(o/t),s+=n.distanceTo(r),e.push(s),r=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let n=this.getLengths(),r=0,s=n.length,o;e?o=e:o=t*n[s-1];let a=0,c=s-1,l;for(;a<=c;)if(r=Math.floor(a+(c-a)/2),l=n[r]-o,l<0)a=r+1;else if(l>0)c=r-1;else{c=r;break}if(r=c,n[r]===o)return r/(s-1);let h=n[r],u=n[r+1]-h,f=(o-h)/u;return(r+f)/(s-1)}getTangent(t,e){let r=t-1e-4,s=t+1e-4;r<0&&(r=0),s>1&&(s=1);let o=this.getPoint(r),a=this.getPoint(s),c=e||(o.isVector2?new It:new z);return c.copy(a).sub(o).normalize(),c}getTangentAt(t,e){let n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e=!1){let n=new z,r=[],s=[],o=[],a=new z,c=new me;for(let f=0;f<=t;f++){let g=f/t;r[f]=this.getTangentAt(g,new z)}s[0]=new z,o[0]=new z;let l=Number.MAX_VALUE,h=Math.abs(r[0].x),d=Math.abs(r[0].y),u=Math.abs(r[0].z);h<=l&&(l=h,n.set(1,0,0)),d<=l&&(l=d,n.set(0,1,0)),u<=l&&n.set(0,0,1),a.crossVectors(r[0],n).normalize(),s[0].crossVectors(r[0],a),o[0].crossVectors(r[0],s[0]);for(let f=1;f<=t;f++){if(s[f]=s[f-1].clone(),o[f]=o[f-1].clone(),a.crossVectors(r[f-1],r[f]),a.length()>Number.EPSILON){a.normalize();let g=Math.acos(Qt(r[f-1].dot(r[f]),-1,1));s[f].applyMatrix4(c.makeRotationAxis(a,g))}o[f].crossVectors(r[f],s[f])}if(e===!0){let f=Math.acos(Qt(s[0].dot(s[t]),-1,1));f/=t,r[0].dot(a.crossVectors(s[0],s[t]))>0&&(f=-f);for(let g=1;g<=t;g++)s[g].applyMatrix4(c.makeRotationAxis(r[g],f*g)),o[g].crossVectors(r[g],s[g])}return{tangents:r,normals:s,binormals:o}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}},Ss=class extends wn{constructor(t=0,e=0,n=1,r=1,s=0,o=Math.PI*2,a=!1,c=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=t,this.aY=e,this.xRadius=n,this.yRadius=r,this.aStartAngle=s,this.aEndAngle=o,this.aClockwise=a,this.aRotation=c}getPoint(t,e=new It){let n=e,r=Math.PI*2,s=this.aEndAngle-this.aStartAngle,o=Math.abs(s)<Number.EPSILON;for(;s<0;)s+=r;for(;s>r;)s-=r;s<Number.EPSILON&&(o?s=0:s=r),this.aClockwise===!0&&!o&&(s===r?s=-r:s=s-r);let a=this.aStartAngle+t*s,c=this.aX+this.xRadius*Math.cos(a),l=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let h=Math.cos(this.aRotation),d=Math.sin(this.aRotation),u=c-this.aX,f=l-this.aY;c=u*h-f*d+this.aX,l=u*d+f*h+this.aY}return n.set(c,l)}copy(t){return super.copy(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}toJSON(){let t=super.toJSON();return t.aX=this.aX,t.aY=this.aY,t.xRadius=this.xRadius,t.yRadius=this.yRadius,t.aStartAngle=this.aStartAngle,t.aEndAngle=this.aEndAngle,t.aClockwise=this.aClockwise,t.aRotation=this.aRotation,t}fromJSON(t){return super.fromJSON(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}},Do=class extends Ss{constructor(t,e,n,r,s,o){super(t,e,n,n,r,s,o),this.isArcCurve=!0,this.type="ArcCurve"}};function hl(){let i=0,t=0,e=0,n=0;function r(s,o,a,c){i=s,t=a,e=-3*s+3*o-2*a-c,n=2*s-2*o+a+c}return{initCatmullRom:function(s,o,a,c,l){r(o,a,l*(a-s),l*(c-o))},initNonuniformCatmullRom:function(s,o,a,c,l,h,d){let u=(o-s)/l-(a-s)/(l+h)+(a-o)/h,f=(a-o)/h-(c-o)/(h+d)+(c-a)/d;u*=h,f*=h,r(o,a,u,f)},calc:function(s){let o=s*s,a=o*s;return i+t*s+e*o+n*a}}}var vo=new z,Dc=new hl,Uc=new hl,Nc=new hl,Tn=class extends wn{constructor(t=[],e=!1,n="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=r}getPoint(t,e=new z){let n=e,r=this.points,s=r.length,o=(s-(this.closed?0:1))*t,a=Math.floor(o),c=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/s)+1)*s:c===0&&a===s-1&&(a=s-2,c=1);let l,h;this.closed||a>0?l=r[(a-1)%s]:(vo.subVectors(r[0],r[1]).add(r[0]),l=vo);let d=r[a%s],u=r[(a+1)%s];if(this.closed||a+2<s?h=r[(a+2)%s]:(vo.subVectors(r[s-1],r[s-2]).add(r[s-1]),h=vo),this.curveType==="centripetal"||this.curveType==="chordal"){let f=this.curveType==="chordal"?.5:.25,g=Math.pow(l.distanceToSquared(d),f),_=Math.pow(d.distanceToSquared(u),f),m=Math.pow(u.distanceToSquared(h),f);_<1e-4&&(_=1),g<1e-4&&(g=_),m<1e-4&&(m=_),Dc.initNonuniformCatmullRom(l.x,d.x,u.x,h.x,g,_,m),Uc.initNonuniformCatmullRom(l.y,d.y,u.y,h.y,g,_,m),Nc.initNonuniformCatmullRom(l.z,d.z,u.z,h.z,g,_,m)}else this.curveType==="catmullrom"&&(Dc.initCatmullRom(l.x,d.x,u.x,h.x,this.tension),Uc.initCatmullRom(l.y,d.y,u.y,h.y,this.tension),Nc.initCatmullRom(l.z,d.z,u.z,h.z,this.tension));return n.set(Dc.calc(c),Uc.calc(c),Nc.calc(c)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let r=t.points[e];this.points.push(r.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let r=this.points[e];t.points.push(r.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let r=t.points[e];this.points.push(new z().fromArray(r))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};function Lh(i,t,e,n,r){let s=(n-t)*.5,o=(r-e)*.5,a=i*i,c=i*a;return(2*e-2*n+s+o)*c+(-3*e+3*n-2*s-o)*a+s*i+e}function Nf(i,t){let e=1-i;return e*e*t}function Ff(i,t){return 2*(1-i)*i*t}function Bf(i,t){return i*i*t}function ss(i,t,e,n){return Nf(i,t)+Ff(i,e)+Bf(i,n)}function Of(i,t){let e=1-i;return e*e*e*t}function kf(i,t){let e=1-i;return 3*e*e*i*t}function zf(i,t){return 3*(1-i)*i*i*t}function Vf(i,t){return i*i*i*t}function os(i,t,e,n,r){return Of(i,t)+kf(i,e)+zf(i,n)+Vf(i,r)}var Uo=class extends wn{constructor(t=new It,e=new It,n=new It,r=new It){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=t,this.v1=e,this.v2=n,this.v3=r}getPoint(t,e=new It){let n=e,r=this.v0,s=this.v1,o=this.v2,a=this.v3;return n.set(os(t,r.x,s.x,o.x,a.x),os(t,r.y,s.y,o.y,a.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},No=class extends wn{constructor(t=new z,e=new z,n=new z,r=new z){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=t,this.v1=e,this.v2=n,this.v3=r}getPoint(t,e=new z){let n=e,r=this.v0,s=this.v1,o=this.v2,a=this.v3;return n.set(os(t,r.x,s.x,o.x,a.x),os(t,r.y,s.y,o.y,a.y),os(t,r.z,s.z,o.z,a.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},Fo=class extends wn{constructor(t=new It,e=new It){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=t,this.v2=e}getPoint(t,e=new It){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new It){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Bo=class extends wn{constructor(t=new z,e=new z){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new z){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new z){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Oo=class extends wn{constructor(t=new It,e=new It,n=new It){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new It){let n=e,r=this.v0,s=this.v1,o=this.v2;return n.set(ss(t,r.x,s.x,o.x),ss(t,r.y,s.y,o.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},ws=class extends wn{constructor(t=new z,e=new z,n=new z){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new z){let n=e,r=this.v0,s=this.v1,o=this.v2;return n.set(ss(t,r.x,s.x,o.x),ss(t,r.y,s.y,o.y),ss(t,r.z,s.z,o.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},ko=class extends wn{constructor(t=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=t}getPoint(t,e=new It){let n=e,r=this.points,s=(r.length-1)*t,o=Math.floor(s),a=s-o,c=r[o===0?o:o-1],l=r[o],h=r[o>r.length-2?r.length-1:o+1],d=r[o>r.length-3?r.length-1:o+2];return n.set(Lh(a,c.x,l.x,h.x,d.x),Lh(a,c.y,l.y,h.y,d.y)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let r=t.points[e];this.points.push(r.clone())}return this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let r=this.points[e];t.points.push(r.toArray())}return t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let r=t.points[e];this.points.push(new It().fromArray(r))}return this}},Hf=Object.freeze({__proto__:null,ArcCurve:Do,CatmullRomCurve3:Tn,CubicBezierCurve:Uo,CubicBezierCurve3:No,EllipseCurve:Ss,LineCurve:Fo,LineCurve3:Bo,QuadraticBezierCurve:Oo,QuadraticBezierCurve3:ws,SplineCurve:ko});var Ts=class i extends Lo{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,r=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],s=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(r,s,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new i(t.radius,t.detail)}},Vi=class i extends ee{constructor(t=[new It(0,-.5),new It(.5,0),new It(0,.5)],e=12,n=0,r=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:t,segments:e,phiStart:n,phiLength:r},e=Math.floor(e),r=Qt(r,0,Math.PI*2);let s=[],o=[],a=[],c=[],l=[],h=1/e,d=new z,u=new It,f=new z,g=new z,_=new z,m=0,p=0;for(let w=0;w<=t.length-1;w++)switch(w){case 0:m=t[w+1].x-t[w].x,p=t[w+1].y-t[w].y,f.x=p*1,f.y=-m,f.z=p*0,_.copy(f),f.normalize(),c.push(f.x,f.y,f.z);break;case t.length-1:c.push(_.x,_.y,_.z);break;default:m=t[w+1].x-t[w].x,p=t[w+1].y-t[w].y,f.x=p*1,f.y=-m,f.z=p*0,g.copy(f),f.x+=_.x,f.y+=_.y,f.z+=_.z,f.normalize(),c.push(f.x,f.y,f.z),_.copy(g)}for(let w=0;w<=e;w++){let S=n+w*h*r,M=Math.sin(S),C=Math.cos(S);for(let I=0;I<=t.length-1;I++){d.x=t[I].x*M,d.y=t[I].y,d.z=t[I].x*C,o.push(d.x,d.y,d.z),u.x=w/e,u.y=I/(t.length-1),a.push(u.x,u.y);let b=c[3*I+0]*M,E=c[3*I+1],v=c[3*I+0]*C;l.push(b,E,v)}}for(let w=0;w<e;w++)for(let S=0;S<t.length-1;S++){let M=S+w*t.length,C=M,I=M+t.length,b=M+t.length+1,E=M+1;s.push(C,I,E),s.push(b,E,I)}this.setIndex(s),this.setAttribute("position",new Nt(o,3)),this.setAttribute("uv",new Nt(a,2)),this.setAttribute("normal",new Nt(l,3))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.points,t.segments,t.phiStart,t.phiLength)}};var ri=class i extends ee{constructor(t=1,e=1,n=1,r=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:r};let s=t/2,o=e/2,a=Math.floor(n),c=Math.floor(r),l=a+1,h=c+1,d=t/a,u=e/c,f=[],g=[],_=[],m=[];for(let p=0;p<h;p++){let w=p*u-o;for(let S=0;S<l;S++){let M=S*d-s;g.push(M,-w,0),_.push(0,0,1),m.push(S/a),m.push(1-p/c)}}for(let p=0;p<c;p++)for(let w=0;w<a;w++){let S=w+l*p,M=w+l*(p+1),C=w+1+l*(p+1),I=w+1+l*p;f.push(S,M,I),f.push(M,C,I)}this.setIndex(f),this.setAttribute("position",new Nt(g,3)),this.setAttribute("normal",new Nt(_,3)),this.setAttribute("uv",new Nt(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}},Es=class i extends ee{constructor(t=.5,e=1,n=32,r=1,s=0,o=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:e,thetaSegments:n,phiSegments:r,thetaStart:s,thetaLength:o},n=Math.max(3,n),r=Math.max(1,r);let a=[],c=[],l=[],h=[],d=t,u=(e-t)/r,f=new z,g=new It;for(let _=0;_<=r;_++){for(let m=0;m<=n;m++){let p=s+m/n*o;f.x=d*Math.cos(p),f.y=d*Math.sin(p),c.push(f.x,f.y,f.z),l.push(0,0,1),g.x=(f.x/e+1)/2,g.y=(f.y/e+1)/2,h.push(g.x,g.y)}d+=u}for(let _=0;_<r;_++){let m=_*(n+1);for(let p=0;p<n;p++){let w=p+m,S=w,M=w+n+1,C=w+n+2,I=w+1;a.push(S,M,I),a.push(M,C,I)}}this.setIndex(a),this.setAttribute("position",new Nt(c,3)),this.setAttribute("normal",new Nt(l,3)),this.setAttribute("uv",new Nt(h,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}};var Hi=class i extends ee{constructor(t=1,e=32,n=16,r=0,s=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:r,phiLength:s,thetaStart:o,thetaLength:a},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));let c=Math.min(o+a,Math.PI),l=0,h=[],d=new z,u=new z,f=[],g=[],_=[],m=[];for(let p=0;p<=n;p++){let w=[],S=p/n,M=0;p===0&&o===0?M=.5/e:p===n&&c===Math.PI&&(M=-.5/e);for(let C=0;C<=e;C++){let I=C/e;d.x=-t*Math.cos(r+I*s)*Math.sin(o+S*a),d.y=t*Math.cos(o+S*a),d.z=t*Math.sin(r+I*s)*Math.sin(o+S*a),g.push(d.x,d.y,d.z),u.copy(d).normalize(),_.push(u.x,u.y,u.z),m.push(I+M,1-S),w.push(l++)}h.push(w)}for(let p=0;p<n;p++)for(let w=0;w<e;w++){let S=h[p][w+1],M=h[p][w],C=h[p+1][w],I=h[p+1][w+1];(p!==0||o>0)&&f.push(S,M,I),(p!==n-1||c<Math.PI)&&f.push(M,C,I)}this.setIndex(f),this.setAttribute("position",new Nt(g,3)),this.setAttribute("normal",new Nt(_,3)),this.setAttribute("uv",new Nt(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};var As=class i extends ee{constructor(t=1,e=.4,n=12,r=48,s=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:n,tubularSegments:r,arc:s},n=Math.floor(n),r=Math.floor(r);let o=[],a=[],c=[],l=[],h=new z,d=new z,u=new z;for(let f=0;f<=n;f++)for(let g=0;g<=r;g++){let _=g/r*s,m=f/n*Math.PI*2;d.x=(t+e*Math.cos(m))*Math.cos(_),d.y=(t+e*Math.cos(m))*Math.sin(_),d.z=e*Math.sin(m),a.push(d.x,d.y,d.z),h.x=t*Math.cos(_),h.y=t*Math.sin(_),u.subVectors(d,h).normalize(),c.push(u.x,u.y,u.z),l.push(g/r),l.push(f/n)}for(let f=1;f<=n;f++)for(let g=1;g<=r;g++){let _=(r+1)*f+g-1,m=(r+1)*(f-1)+g-1,p=(r+1)*(f-1)+g,w=(r+1)*f+g;o.push(_,m,w),o.push(m,p,w)}this.setIndex(o),this.setAttribute("position",new Nt(a,3)),this.setAttribute("normal",new Nt(c,3)),this.setAttribute("uv",new Nt(l,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc)}};var wi=class i extends ee{constructor(t=new ws(new z(-1,-1,0),new z(-1,1,0),new z(1,1,0)),e=64,n=1,r=8,s=!1){super(),this.type="TubeGeometry",this.parameters={path:t,tubularSegments:e,radius:n,radialSegments:r,closed:s};let o=t.computeFrenetFrames(e,s);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let a=new z,c=new z,l=new It,h=new z,d=[],u=[],f=[],g=[];_(),this.setIndex(g),this.setAttribute("position",new Nt(d,3)),this.setAttribute("normal",new Nt(u,3)),this.setAttribute("uv",new Nt(f,2));function _(){for(let S=0;S<e;S++)m(S);m(s===!1?e:0),w(),p()}function m(S){h=t.getPointAt(S/e,h);let M=o.normals[S],C=o.binormals[S];for(let I=0;I<=r;I++){let b=I/r*Math.PI*2,E=Math.sin(b),v=-Math.cos(b);c.x=v*M.x+E*C.x,c.y=v*M.y+E*C.y,c.z=v*M.z+E*C.z,c.normalize(),u.push(c.x,c.y,c.z),a.x=h.x+n*c.x,a.y=h.y+n*c.y,a.z=h.z+n*c.z,d.push(a.x,a.y,a.z)}}function p(){for(let S=1;S<=e;S++)for(let M=1;M<=r;M++){let C=(r+1)*(S-1)+(M-1),I=(r+1)*S+(M-1),b=(r+1)*S+M,E=(r+1)*(S-1)+M;g.push(C,I,E),g.push(I,b,E)}}function w(){for(let S=0;S<=e;S++)for(let M=0;M<=r;M++)l.x=S/e,l.y=M/r,f.push(l.x,l.y)}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){let t=super.toJSON();return t.path=this.parameters.path.toJSON(),t}static fromJSON(t){return new i(new Hf[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}};var ve=class extends Ln{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new gt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new gt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Vs,this.normalScale=new It(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};var Cs=class extends Ln{constructor(t){super(),this.isMeshPhongMaterial=!0,this.type="MeshPhongMaterial",this.color=new gt(16777215),this.specular=new gt(1118481),this.shininess=30,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new gt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Vs,this.normalScale=new It(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pn,this.combine=Us,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.specular.copy(t.specular),this.shininess=t.shininess,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};var Dn=class extends Ln{constructor(t){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new gt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new gt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Vs,this.normalScale=new It(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pn,this.combine=Us,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}},zo=class extends Ln{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=uu,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},Vo=class extends Ln{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function yo(i,t){return!i||i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function Gf(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}var Gi=class{constructor(t,e,n,r){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,r=e[n],s=e[n-1];n:{t:{let o;e:{i:if(!(t<r)){for(let a=n+2;;){if(r===void 0){if(t<s)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(s=r,r=e[++n],t<r)break t}o=e.length;break e}if(!(t>=s)){let a=e[1];t<a&&(n=2,s=a);for(let c=n-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(r=s,s=e[--n-1],t>=s)break t}o=n,n=0;break e}break n}for(;n<o;){let a=n+o>>>1;t<e[a]?o=a:n=a+1}if(r=e[n],s=e[n-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,s,r)}return this.interpolate_(n,s,t,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,r=this.valueSize,s=t*r;for(let o=0;o!==r;++o)e[o]=n[s+o];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},Ho=class extends Gi{constructor(t,e,n,r){super(t,e,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Bc,endingEnd:Bc}}intervalChanged_(t,e,n){let r=this.parameterPositions,s=t-2,o=t+1,a=r[s],c=r[o];if(a===void 0)switch(this.getSettings_().endingStart){case Oc:s=t,a=2*e-n;break;case kc:s=r.length-2,a=e+r[s]-r[s+1];break;default:s=t,a=n}if(c===void 0)switch(this.getSettings_().endingEnd){case Oc:o=t,c=2*n-e;break;case kc:o=1,c=n+r[1]-r[0];break;default:o=t-1,c=e}let l=(n-e)*.5,h=this.valueSize;this._weightPrev=l/(e-a),this._weightNext=l/(c-n),this._offsetPrev=s*h,this._offsetNext=o*h}interpolate_(t,e,n,r){let s=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,h=this._offsetPrev,d=this._offsetNext,u=this._weightPrev,f=this._weightNext,g=(n-e)/(r-e),_=g*g,m=_*g,p=-u*m+2*u*_-u*g,w=(1+u)*m+(-1.5-2*u)*_+(-.5+u)*g+1,S=(-1-f)*m+(1.5+f)*_+.5*g,M=f*m-f*_;for(let C=0;C!==a;++C)s[C]=p*o[h+C]+w*o[l+C]+S*o[c+C]+M*o[d+C];return s}},Go=class extends Gi{constructor(t,e,n,r){super(t,e,n,r)}interpolate_(t,e,n,r){let s=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,h=(n-e)/(r-e),d=1-h;for(let u=0;u!==a;++u)s[u]=o[l+u]*d+o[c+u]*h;return s}},Wo=class extends Gi{constructor(t,e,n,r){super(t,e,n,r)}interpolate_(t){return this.copySampleValue_(t-1)}},gn=class{constructor(t,e,n,r){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=yo(e,this.TimeBufferType),this.values=yo(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:yo(t.times,Array),values:yo(t.values,Array)};let r=t.getInterpolation();r!==t.DefaultInterpolation&&(n.interpolation=r)}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Wo(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Go(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Ho(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case as:e=this.InterpolantFactoryMethodDiscrete;break;case Eo:e=this.InterpolantFactoryMethodLinear;break;case Mo:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return as;case this.InterpolantFactoryMethodLinear:return Eo;case this.InterpolantFactoryMethodSmooth:return Mo}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,r=e.length;n!==r;++n)e[n]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,r=e.length;n!==r;++n)e[n]*=t}return this}trim(t,e){let n=this.times,r=n.length,s=0,o=r-1;for(;s!==r&&n[s]<t;)++s;for(;o!==-1&&n[o]>e;)--o;if(++o,s!==0||o!==r){s>=o&&(o=Math.max(o,1),s=o-1);let a=this.getValueSize();this.times=n.slice(s,o),this.values=this.values.slice(s*a,o*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,r=this.values,s=n.length;s===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==s;a++){let c=n[a];if(typeof c=="number"&&isNaN(c)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,c),t=!1;break}if(o!==null&&o>c){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,c,o),t=!1;break}o=c}if(r!==void 0&&Gf(r))for(let a=0,c=r.length;a!==c;++a){let l=r[a];if(isNaN(l)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,l),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===Mo,s=t.length-1,o=1;for(let a=1;a<s;++a){let c=!1,l=t[a],h=t[a+1];if(l!==h&&(a!==1||l!==t[0]))if(r)c=!0;else{let d=a*n,u=d-n,f=d+n;for(let g=0;g!==n;++g){let _=e[d+g];if(_!==e[u+g]||_!==e[f+g]){c=!0;break}}}if(c){if(a!==o){t[o]=t[a];let d=a*n,u=o*n;for(let f=0;f!==n;++f)e[u+f]=e[d+f]}++o}}if(s>0){t[o]=t[s];for(let a=s*n,c=o*n,l=0;l!==n;++l)e[c+l]=e[a+l];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,r=new n(this.name,t,e);return r.createInterpolant=this.createInterpolant,r}};gn.prototype.ValueTypeName="";gn.prototype.TimeBufferType=Float32Array;gn.prototype.ValueBufferType=Float32Array;gn.prototype.DefaultInterpolation=Eo;var Ti=class extends gn{constructor(t,e,n){super(t,e,n)}};Ti.prototype.ValueTypeName="bool";Ti.prototype.ValueBufferType=Array;Ti.prototype.DefaultInterpolation=as;Ti.prototype.InterpolantFactoryMethodLinear=void 0;Ti.prototype.InterpolantFactoryMethodSmooth=void 0;var Xo=class extends gn{constructor(t,e,n,r){super(t,e,n,r)}};Xo.prototype.ValueTypeName="color";var qo=class extends gn{constructor(t,e,n,r){super(t,e,n,r)}};qo.prototype.ValueTypeName="number";var Yo=class extends Gi{constructor(t,e,n,r){super(t,e,n,r)}interpolate_(t,e,n,r){let s=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=(n-e)/(r-e),l=t*a;for(let h=l+a;l!==h;l+=4)ei.slerpFlat(s,0,o,l-a,o,l,c);return s}},Rs=class extends gn{constructor(t,e,n,r){super(t,e,n,r)}InterpolantFactoryMethodLinear(t){return new Yo(this.times,this.values,this.getValueSize(),t)}};Rs.prototype.ValueTypeName="quaternion";Rs.prototype.InterpolantFactoryMethodSmooth=void 0;var Ei=class extends gn{constructor(t,e,n){super(t,e,n)}};Ei.prototype.ValueTypeName="string";Ei.prototype.ValueBufferType=Array;Ei.prototype.DefaultInterpolation=as;Ei.prototype.InterpolantFactoryMethodLinear=void 0;Ei.prototype.InterpolantFactoryMethodSmooth=void 0;var $o=class extends gn{constructor(t,e,n,r){super(t,e,n,r)}};$o.prototype.ValueTypeName="vector";var bo={enabled:!1,files:{},add:function(i,t){this.enabled!==!1&&(this.files[i]=t)},get:function(i){if(this.enabled!==!1)return this.files[i]},remove:function(i){delete this.files[i]},clear:function(){this.files={}}},Zo=class{constructor(t,e,n){let r=this,s=!1,o=0,a=0,c,l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this.abortController=new AbortController,this.itemStart=function(h){a++,s===!1&&r.onStart!==void 0&&r.onStart(h,o,a),s=!0},this.itemEnd=function(h){o++,r.onProgress!==void 0&&r.onProgress(h,o,a),o===a&&(s=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(h){r.onError!==void 0&&r.onError(h)},this.resolveURL=function(h){return c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,d){return l.push(h,d),this},this.removeHandler=function(h){let d=l.indexOf(h);return d!==-1&&l.splice(d,2),this},this.getHandler=function(h){for(let d=0,u=l.length;d<u;d+=2){let f=l[d],g=l[d+1];if(f.global&&(f.lastIndex=0),f.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this.abortController=new AbortController,this}}},Tu=new Zo,Rr=class{constructor(t){this.manager=t!==void 0?t:Tu,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let n=this;return new Promise(function(r,s){n.load(t,r,e,s)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}abort(){return this}};Rr.DEFAULT_MATERIAL_NAME="__DEFAULT";var gr=new WeakMap,Jo=class extends Rr{constructor(t){super(t)}load(t,e,n,r){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);let s=this,o=bo.get(`image:${t}`);if(o!==void 0){if(o.complete===!0)s.manager.itemStart(t),setTimeout(function(){e&&e(o),s.manager.itemEnd(t)},0);else{let d=gr.get(o);d===void 0&&(d=[],gr.set(o,d)),d.push({onLoad:e,onError:r})}return o}let a=Mr("img");function c(){h(),e&&e(this);let d=gr.get(this)||[];for(let u=0;u<d.length;u++){let f=d[u];f.onLoad&&f.onLoad(this)}gr.delete(this),s.manager.itemEnd(t)}function l(d){h(),r&&r(d),bo.remove(`image:${t}`);let u=gr.get(this)||[];for(let f=0;f<u.length;f++){let g=u[f];g.onError&&g.onError(d)}gr.delete(this),s.manager.itemError(t),s.manager.itemEnd(t)}function h(){a.removeEventListener("load",c,!1),a.removeEventListener("error",l,!1)}return a.addEventListener("load",c,!1),a.addEventListener("error",l,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),bo.add(`image:${t}`,a),s.manager.itemStart(t),a.src=t,a}};var Is=class extends Rr{constructor(t){super(t)}load(t,e,n,r){let s=new Ge,o=new Jo(this.manager);return o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(t,function(a){s.image=a,s.needsUpdate=!0,e!==void 0&&e(s)},n,r),s}},Ps=class extends Se{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new gt(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}},Ls=class extends Ps{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Se.DEFAULT_UP),this.updateMatrix(),this.groundColor=new gt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}},Fc=new me,Dh=new z,Uh=new z,Gc=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new It(512,512),this.mapType=Un,this.map=null,this.mapPass=null,this.matrix=new me,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Ar,this._frameExtents=new It(1,1),this._viewportCount=1,this._viewports=[new be(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera,n=this.matrix;Dh.setFromMatrixPosition(t.matrixWorld),e.position.copy(Dh),Uh.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(Uh),e.updateMatrixWorld(),Fc.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Fc,e.coordinateSystem,e.reversedDepth),e.reversedDepth?n.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(Fc)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}};var Ds=class extends ms{constructor(t=-1,e=1,n=1,r=-1,s=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=r,this.near=s,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,r,s,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=r,this.view.width=s,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,s=n-t,o=n+t,a=r+e,c=r-e;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;s+=l*this.view.offsetX,o=s+l*this.view.width,a-=h*this.view.offsetY,c=a-h*this.view.height}this.projectionMatrix.makeOrthographic(s,o,a,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},Wc=class extends Gc{constructor(){super(new Ds(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Ir=class extends Ps{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Se.DEFAULT_UP),this.updateMatrix(),this.target=new Se,this.shadow=new Wc}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}};var Ko=class extends He{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t}};var ul="\\[\\]\\.:\\/",Wf=new RegExp("["+ul+"]","g"),dl="[^"+ul+"]",Xf="[^"+ul.replace("\\.","")+"]",qf=/((?:WC+[\/:])*)/.source.replace("WC",dl),Yf=/(WCOD+)?/.source.replace("WCOD",Xf),$f=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",dl),Zf=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",dl),Jf=new RegExp("^"+qf+Yf+$f+Zf+"$"),Kf=["material","materials","bones","map"],Xc=class{constructor(t,e,n){let r=n||xe.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,r)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,s=n.length;r!==s;++r)n[r].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},xe=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Wf,"")}static parseTrackName(t){let e=Jf.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},r=n.nodeName&&n.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let s=n.nodeName.substring(r+1);Kf.indexOf(s)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=s)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(s){for(let o=0;o<s.length;o++){let a=s[o];if(a.name===e||a.uuid===e)return a;let c=n(a.children);if(c)return c}return null},r=n(t.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let r=0,s=n.length;r!==s;++r)t[e++]=n[r]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let r=0,s=n.length;r!==s;++r)n[r]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let r=0,s=n.length;r!==s;++r)n[r]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let r=0,s=n.length;r!==s;++r)n[r]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,r=e.propertyName,s=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=e.objectIndex;switch(n){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===l){l=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(l!==void 0){if(t[l]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[l]}}let o=t[r];if(o===void 0){let l=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+l+"."+r+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(s!==void 0){if(r==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[s]!==void 0&&(s=t.morphTargetDictionary[s])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=s}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=r;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};xe.Composite=Xc;xe.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};xe.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};xe.prototype.GetterByBindingType=[xe.prototype._getValue_direct,xe.prototype._getValue_array,xe.prototype._getValue_arrayElement,xe.prototype._getValue_toArray];xe.prototype.SetterByBindingTypeAndVersioning=[[xe.prototype._setValue_direct,xe.prototype._setValue_direct_setNeedsUpdate,xe.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[xe.prototype._setValue_array,xe.prototype._setValue_array_setNeedsUpdate,xe.prototype._setValue_array_setMatrixWorldNeedsUpdate],[xe.prototype._setValue_arrayElement,xe.prototype._setValue_arrayElement_setNeedsUpdate,xe.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[xe.prototype._setValue_fromArray,xe.prototype._setValue_fromArray_setNeedsUpdate,xe.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var p1=new Float32Array(1);function fl(i,t,e,n){let r=jf(n);switch(e){case nl:return i*t;case da:return i*t/r.components*r.byteLength;case fa:return i*t/r.components*r.byteLength;case rl:return i*t*2/r.components*r.byteLength;case pa:return i*t*2/r.components*r.byteLength;case il:return i*t*3/r.components*r.byteLength;case en:return i*t*4/r.components*r.byteLength;case ma:return i*t*4/r.components*r.byteLength;case Bs:case Os:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case ks:case zs:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case xa:case va:return Math.max(i,16)*Math.max(t,8)/4;case ga:case _a:return Math.max(i,8)*Math.max(t,8)/2;case ya:case Ma:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case ba:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Sa:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case wa:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case Ta:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case Ea:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case Aa:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case Ca:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case Ra:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case Ia:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case Pa:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case La:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case Da:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case Ua:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case Na:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case Fa:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case Ba:case Oa:case ka:return Math.ceil(i/4)*Math.ceil(t/4)*16;case za:case Va:return Math.ceil(i/4)*Math.ceil(t/4)*8;case Ha:case Ga:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function jf(i){switch(i){case Un:case jc:return{byteLength:1,components:1};case Pr:case Qc:case Lr:return{byteLength:2,components:1};case ha:case ua:return{byteLength:2,components:4};case Ai:case la:case Nn:return{byteLength:4,components:1};case tl:case el:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"180"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="180");function Zu(){let i=null,t=!1,e=null,n=null;function r(s,o){e(s,o),n=i.requestAnimationFrame(r)}return{start:function(){t!==!0&&e!==null&&(n=i.requestAnimationFrame(r),t=!0)},stop:function(){i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(s){e=s},setContext:function(s){i=s}}}function sp(i){let t=new WeakMap;function e(a,c){let l=a.array,h=a.usage,d=l.byteLength,u=i.createBuffer();i.bindBuffer(c,u),i.bufferData(c,l,h),a.onUploadCallback();let f;if(l instanceof Float32Array)f=i.FLOAT;else if(typeof Float16Array<"u"&&l instanceof Float16Array)f=i.HALF_FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?f=i.HALF_FLOAT:f=i.UNSIGNED_SHORT;else if(l instanceof Int16Array)f=i.SHORT;else if(l instanceof Uint32Array)f=i.UNSIGNED_INT;else if(l instanceof Int32Array)f=i.INT;else if(l instanceof Int8Array)f=i.BYTE;else if(l instanceof Uint8Array)f=i.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)f=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:u,type:f,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:d}}function n(a,c,l){let h=c.array,d=c.updateRanges;if(i.bindBuffer(l,a),d.length===0)i.bufferSubData(l,0,h);else{d.sort((f,g)=>f.start-g.start);let u=0;for(let f=1;f<d.length;f++){let g=d[u],_=d[f];_.start<=g.start+g.count+1?g.count=Math.max(g.count,_.start+_.count-g.start):(++u,d[u]=_)}d.length=u+1;for(let f=0,g=d.length;f<g;f++){let _=d[f];i.bufferSubData(l,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}c.clearUpdateRanges()}c.onUploadCallback()}function r(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function s(a){a.isInterleavedBufferAttribute&&(a=a.data);let c=t.get(a);c&&(i.deleteBuffer(c.buffer),t.delete(a))}function o(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=t.get(a);(!h||h.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let l=t.get(a);if(l===void 0)t.set(a,e(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(l.buffer,a,c),l.version=a.version}}return{get:r,remove:s,update:o}}var op=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,ap=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,cp=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,lp=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,hp=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,up=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,dp=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,fp=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,pp=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,mp=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,gp=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,xp=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,_p=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,vp=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,yp=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Mp=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,bp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Sp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,wp=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Tp=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Ep=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Ap=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Cp=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,Rp=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Ip=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,Pp=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,Lp=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Dp=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Up=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Np=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Fp="gl_FragColor = linearToOutputTexel( gl_FragColor );",Bp=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Op=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,kp=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,zp=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Vp=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Hp=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Gp=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Wp=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Xp=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,qp=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Yp=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,$p=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Zp=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Jp=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Kp=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,jp=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,Qp=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,tm=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,em=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,nm=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,im=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,rm=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,sm=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,om=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,am=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,cm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,lm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,hm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,um=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,dm=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,fm=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,pm=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,mm=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,gm=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,xm=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,_m=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,vm=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,ym=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Mm=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,bm=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Sm=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,wm=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Tm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Em=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Am=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Cm=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Rm=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Im=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Pm=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Lm=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Dm=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Um=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,Nm=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Fm=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Bm=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Om=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,km=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,zm=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Vm=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		float depth = unpackRGBAToDepth( texture2D( depths, uv ) );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			return step( depth, compare );
		#else
			return step( compare, depth );
		#endif
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow( sampler2D shadow, vec2 uv, float compare ) {
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			float hard_shadow = step( distribution.x, compare );
		#else
			float hard_shadow = step( compare, distribution.x );
		#endif
		if ( hard_shadow != 1.0 ) {
			float distance = compare - distribution.x;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,Hm=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Gm=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Wm=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Xm=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,qm=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Ym=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,$m=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Zm=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Jm=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Km=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,jm=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Qm=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,t0=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,e0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,n0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,i0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,r0=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,s0=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,o0=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,a0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,c0=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,l0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,h0=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,u0=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,d0=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,f0=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,p0=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,m0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,g0=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,x0=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,_0=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,v0=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,y0=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,M0=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,b0=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,S0=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,w0=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,T0=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,E0=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,A0=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,C0=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,R0=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,I0=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,P0=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,L0=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,D0=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,U0=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,N0=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,F0=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,B0=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,O0=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,jt={alphahash_fragment:op,alphahash_pars_fragment:ap,alphamap_fragment:cp,alphamap_pars_fragment:lp,alphatest_fragment:hp,alphatest_pars_fragment:up,aomap_fragment:dp,aomap_pars_fragment:fp,batching_pars_vertex:pp,batching_vertex:mp,begin_vertex:gp,beginnormal_vertex:xp,bsdfs:_p,iridescence_fragment:vp,bumpmap_pars_fragment:yp,clipping_planes_fragment:Mp,clipping_planes_pars_fragment:bp,clipping_planes_pars_vertex:Sp,clipping_planes_vertex:wp,color_fragment:Tp,color_pars_fragment:Ep,color_pars_vertex:Ap,color_vertex:Cp,common:Rp,cube_uv_reflection_fragment:Ip,defaultnormal_vertex:Pp,displacementmap_pars_vertex:Lp,displacementmap_vertex:Dp,emissivemap_fragment:Up,emissivemap_pars_fragment:Np,colorspace_fragment:Fp,colorspace_pars_fragment:Bp,envmap_fragment:Op,envmap_common_pars_fragment:kp,envmap_pars_fragment:zp,envmap_pars_vertex:Vp,envmap_physical_pars_fragment:jp,envmap_vertex:Hp,fog_vertex:Gp,fog_pars_vertex:Wp,fog_fragment:Xp,fog_pars_fragment:qp,gradientmap_pars_fragment:Yp,lightmap_pars_fragment:$p,lights_lambert_fragment:Zp,lights_lambert_pars_fragment:Jp,lights_pars_begin:Kp,lights_toon_fragment:Qp,lights_toon_pars_fragment:tm,lights_phong_fragment:em,lights_phong_pars_fragment:nm,lights_physical_fragment:im,lights_physical_pars_fragment:rm,lights_fragment_begin:sm,lights_fragment_maps:om,lights_fragment_end:am,logdepthbuf_fragment:cm,logdepthbuf_pars_fragment:lm,logdepthbuf_pars_vertex:hm,logdepthbuf_vertex:um,map_fragment:dm,map_pars_fragment:fm,map_particle_fragment:pm,map_particle_pars_fragment:mm,metalnessmap_fragment:gm,metalnessmap_pars_fragment:xm,morphinstance_vertex:_m,morphcolor_vertex:vm,morphnormal_vertex:ym,morphtarget_pars_vertex:Mm,morphtarget_vertex:bm,normal_fragment_begin:Sm,normal_fragment_maps:wm,normal_pars_fragment:Tm,normal_pars_vertex:Em,normal_vertex:Am,normalmap_pars_fragment:Cm,clearcoat_normal_fragment_begin:Rm,clearcoat_normal_fragment_maps:Im,clearcoat_pars_fragment:Pm,iridescence_pars_fragment:Lm,opaque_fragment:Dm,packing:Um,premultiplied_alpha_fragment:Nm,project_vertex:Fm,dithering_fragment:Bm,dithering_pars_fragment:Om,roughnessmap_fragment:km,roughnessmap_pars_fragment:zm,shadowmap_pars_fragment:Vm,shadowmap_pars_vertex:Hm,shadowmap_vertex:Gm,shadowmask_pars_fragment:Wm,skinbase_vertex:Xm,skinning_pars_vertex:qm,skinning_vertex:Ym,skinnormal_vertex:$m,specularmap_fragment:Zm,specularmap_pars_fragment:Jm,tonemapping_fragment:Km,tonemapping_pars_fragment:jm,transmission_fragment:Qm,transmission_pars_fragment:t0,uv_pars_fragment:e0,uv_pars_vertex:n0,uv_vertex:i0,worldpos_vertex:r0,background_vert:s0,background_frag:o0,backgroundCube_vert:a0,backgroundCube_frag:c0,cube_vert:l0,cube_frag:h0,depth_vert:u0,depth_frag:d0,distanceRGBA_vert:f0,distanceRGBA_frag:p0,equirect_vert:m0,equirect_frag:g0,linedashed_vert:x0,linedashed_frag:_0,meshbasic_vert:v0,meshbasic_frag:y0,meshlambert_vert:M0,meshlambert_frag:b0,meshmatcap_vert:S0,meshmatcap_frag:w0,meshnormal_vert:T0,meshnormal_frag:E0,meshphong_vert:A0,meshphong_frag:C0,meshphysical_vert:R0,meshphysical_frag:I0,meshtoon_vert:P0,meshtoon_frag:L0,points_vert:D0,points_frag:U0,shadow_vert:N0,shadow_frag:F0,sprite_vert:B0,sprite_frag:O0},Tt={common:{diffuse:{value:new gt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Jt},alphaMap:{value:null},alphaMapTransform:{value:new Jt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Jt}},envmap:{envMap:{value:null},envMapRotation:{value:new Jt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Jt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Jt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Jt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Jt},normalScale:{value:new It(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Jt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Jt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Jt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Jt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new gt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new gt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Jt},alphaTest:{value:0},uvTransform:{value:new Jt}},sprite:{diffuse:{value:new gt(16777215)},opacity:{value:1},center:{value:new It(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Jt},alphaMap:{value:null},alphaMapTransform:{value:new Jt},alphaTest:{value:0}}},Gn={basic:{uniforms:Xe([Tt.common,Tt.specularmap,Tt.envmap,Tt.aomap,Tt.lightmap,Tt.fog]),vertexShader:jt.meshbasic_vert,fragmentShader:jt.meshbasic_frag},lambert:{uniforms:Xe([Tt.common,Tt.specularmap,Tt.envmap,Tt.aomap,Tt.lightmap,Tt.emissivemap,Tt.bumpmap,Tt.normalmap,Tt.displacementmap,Tt.fog,Tt.lights,{emissive:{value:new gt(0)}}]),vertexShader:jt.meshlambert_vert,fragmentShader:jt.meshlambert_frag},phong:{uniforms:Xe([Tt.common,Tt.specularmap,Tt.envmap,Tt.aomap,Tt.lightmap,Tt.emissivemap,Tt.bumpmap,Tt.normalmap,Tt.displacementmap,Tt.fog,Tt.lights,{emissive:{value:new gt(0)},specular:{value:new gt(1118481)},shininess:{value:30}}]),vertexShader:jt.meshphong_vert,fragmentShader:jt.meshphong_frag},standard:{uniforms:Xe([Tt.common,Tt.envmap,Tt.aomap,Tt.lightmap,Tt.emissivemap,Tt.bumpmap,Tt.normalmap,Tt.displacementmap,Tt.roughnessmap,Tt.metalnessmap,Tt.fog,Tt.lights,{emissive:{value:new gt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:jt.meshphysical_vert,fragmentShader:jt.meshphysical_frag},toon:{uniforms:Xe([Tt.common,Tt.aomap,Tt.lightmap,Tt.emissivemap,Tt.bumpmap,Tt.normalmap,Tt.displacementmap,Tt.gradientmap,Tt.fog,Tt.lights,{emissive:{value:new gt(0)}}]),vertexShader:jt.meshtoon_vert,fragmentShader:jt.meshtoon_frag},matcap:{uniforms:Xe([Tt.common,Tt.bumpmap,Tt.normalmap,Tt.displacementmap,Tt.fog,{matcap:{value:null}}]),vertexShader:jt.meshmatcap_vert,fragmentShader:jt.meshmatcap_frag},points:{uniforms:Xe([Tt.points,Tt.fog]),vertexShader:jt.points_vert,fragmentShader:jt.points_frag},dashed:{uniforms:Xe([Tt.common,Tt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:jt.linedashed_vert,fragmentShader:jt.linedashed_frag},depth:{uniforms:Xe([Tt.common,Tt.displacementmap]),vertexShader:jt.depth_vert,fragmentShader:jt.depth_frag},normal:{uniforms:Xe([Tt.common,Tt.bumpmap,Tt.normalmap,Tt.displacementmap,{opacity:{value:1}}]),vertexShader:jt.meshnormal_vert,fragmentShader:jt.meshnormal_frag},sprite:{uniforms:Xe([Tt.sprite,Tt.fog]),vertexShader:jt.sprite_vert,fragmentShader:jt.sprite_frag},background:{uniforms:{uvTransform:{value:new Jt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:jt.background_vert,fragmentShader:jt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Jt}},vertexShader:jt.backgroundCube_vert,fragmentShader:jt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:jt.cube_vert,fragmentShader:jt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:jt.equirect_vert,fragmentShader:jt.equirect_frag},distanceRGBA:{uniforms:Xe([Tt.common,Tt.displacementmap,{referencePosition:{value:new z},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:jt.distanceRGBA_vert,fragmentShader:jt.distanceRGBA_frag},shadow:{uniforms:Xe([Tt.lights,Tt.fog,{color:{value:new gt(0)},opacity:{value:1}}]),vertexShader:jt.shadow_vert,fragmentShader:jt.shadow_frag}};Gn.physical={uniforms:Xe([Gn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Jt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Jt},clearcoatNormalScale:{value:new It(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Jt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Jt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Jt},sheen:{value:0},sheenColor:{value:new gt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Jt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Jt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Jt},transmissionSamplerSize:{value:new It},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Jt},attenuationDistance:{value:0},attenuationColor:{value:new gt(0)},specularColor:{value:new gt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Jt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Jt},anisotropyVector:{value:new It},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Jt}}]),vertexShader:jt.meshphysical_vert,fragmentShader:jt.meshphysical_frag};var Xa={r:0,b:0,g:0},$i=new pn,k0=new me;function z0(i,t,e,n,r,s,o){let a=new gt(0),c=s===!0?0:1,l,h,d=null,u=0,f=null;function g(S){let M=S.isScene===!0?S.background:null;return M&&M.isTexture&&(M=(S.backgroundBlurriness>0?e:t).get(M)),M}function _(S){let M=!1,C=g(S);C===null?p(a,c):C&&C.isColor&&(p(C,1),M=!0);let I=i.xr.getEnvironmentBlendMode();I==="additive"?n.buffers.color.setClear(0,0,0,1,o):I==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,o),(i.autoClear||M)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function m(S,M){let C=g(M);C&&(C.isCubeTexture||C.mapping===Ns)?(h===void 0&&(h=new We(new Si(1,1,1),new mn({name:"BackgroundCubeMaterial",uniforms:Yi(Gn.backgroundCube.uniforms),vertexShader:Gn.backgroundCube.vertexShader,fragmentShader:Gn.backgroundCube.fragmentShader,side:Oe,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(I,b,E){this.matrixWorld.copyPosition(E.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(h)),$i.copy(M.backgroundRotation),$i.x*=-1,$i.y*=-1,$i.z*=-1,C.isCubeTexture&&C.isRenderTargetTexture===!1&&($i.y*=-1,$i.z*=-1),h.material.uniforms.envMap.value=C,h.material.uniforms.flipEnvMap.value=C.isCubeTexture&&C.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=M.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(k0.makeRotationFromEuler($i)),h.material.toneMapped=se.getTransfer(C.colorSpace)!==he,(d!==C||u!==C.version||f!==i.toneMapping)&&(h.material.needsUpdate=!0,d=C,u=C.version,f=i.toneMapping),h.layers.enableAll(),S.unshift(h,h.geometry,h.material,0,0,null)):C&&C.isTexture&&(l===void 0&&(l=new We(new ri(2,2),new mn({name:"BackgroundMaterial",uniforms:Yi(Gn.background.uniforms),vertexShader:Gn.background.vertexShader,fragmentShader:Gn.background.fragmentShader,side:Qn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(l)),l.material.uniforms.t2D.value=C,l.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,l.material.toneMapped=se.getTransfer(C.colorSpace)!==he,C.matrixAutoUpdate===!0&&C.updateMatrix(),l.material.uniforms.uvTransform.value.copy(C.matrix),(d!==C||u!==C.version||f!==i.toneMapping)&&(l.material.needsUpdate=!0,d=C,u=C.version,f=i.toneMapping),l.layers.enableAll(),S.unshift(l,l.geometry,l.material,0,0,null))}function p(S,M){S.getRGB(Xa,ll(i)),n.buffers.color.setClear(Xa.r,Xa.g,Xa.b,M,o)}function w(){h!==void 0&&(h.geometry.dispose(),h.material.dispose(),h=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(S,M=1){a.set(S),c=M,p(a,c)},getClearAlpha:function(){return c},setClearAlpha:function(S){c=S,p(a,c)},render:_,addToRenderList:m,dispose:w}}function V0(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},r=u(null),s=r,o=!1;function a(x,T,R,A,L){let U=!1,D=d(A,R,T);s!==D&&(s=D,l(s.object)),U=f(x,A,R,L),U&&g(x,A,R,L),L!==null&&t.update(L,i.ELEMENT_ARRAY_BUFFER),(U||o)&&(o=!1,M(x,T,R,A),L!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(L).buffer))}function c(){return i.createVertexArray()}function l(x){return i.bindVertexArray(x)}function h(x){return i.deleteVertexArray(x)}function d(x,T,R){let A=R.wireframe===!0,L=n[x.id];L===void 0&&(L={},n[x.id]=L);let U=L[T.id];U===void 0&&(U={},L[T.id]=U);let D=U[A];return D===void 0&&(D=u(c()),U[A]=D),D}function u(x){let T=[],R=[],A=[];for(let L=0;L<e;L++)T[L]=0,R[L]=0,A[L]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:T,enabledAttributes:R,attributeDivisors:A,object:x,attributes:{},index:null}}function f(x,T,R,A){let L=s.attributes,U=T.attributes,D=0,k=R.getAttributes();for(let N in k)if(k[N].location>=0){let et=L[N],nt=U[N];if(nt===void 0&&(N==="instanceMatrix"&&x.instanceMatrix&&(nt=x.instanceMatrix),N==="instanceColor"&&x.instanceColor&&(nt=x.instanceColor)),et===void 0||et.attribute!==nt||nt&&et.data!==nt.data)return!0;D++}return s.attributesNum!==D||s.index!==A}function g(x,T,R,A){let L={},U=T.attributes,D=0,k=R.getAttributes();for(let N in k)if(k[N].location>=0){let et=U[N];et===void 0&&(N==="instanceMatrix"&&x.instanceMatrix&&(et=x.instanceMatrix),N==="instanceColor"&&x.instanceColor&&(et=x.instanceColor));let nt={};nt.attribute=et,et&&et.data&&(nt.data=et.data),L[N]=nt,D++}s.attributes=L,s.attributesNum=D,s.index=A}function _(){let x=s.newAttributes;for(let T=0,R=x.length;T<R;T++)x[T]=0}function m(x){p(x,0)}function p(x,T){let R=s.newAttributes,A=s.enabledAttributes,L=s.attributeDivisors;R[x]=1,A[x]===0&&(i.enableVertexAttribArray(x),A[x]=1),L[x]!==T&&(i.vertexAttribDivisor(x,T),L[x]=T)}function w(){let x=s.newAttributes,T=s.enabledAttributes;for(let R=0,A=T.length;R<A;R++)T[R]!==x[R]&&(i.disableVertexAttribArray(R),T[R]=0)}function S(x,T,R,A,L,U,D){D===!0?i.vertexAttribIPointer(x,T,R,L,U):i.vertexAttribPointer(x,T,R,A,L,U)}function M(x,T,R,A){_();let L=A.attributes,U=R.getAttributes(),D=T.defaultAttributeValues;for(let k in U){let N=U[k];if(N.location>=0){let X=L[k];if(X===void 0&&(k==="instanceMatrix"&&x.instanceMatrix&&(X=x.instanceMatrix),k==="instanceColor"&&x.instanceColor&&(X=x.instanceColor)),X!==void 0){let et=X.normalized,nt=X.itemSize,G=t.get(X);if(G===void 0)continue;let H=G.buffer,rt=G.type,j=G.bytesPerElement,V=rt===i.INT||rt===i.UNSIGNED_INT||X.gpuType===la;if(X.isInterleavedBufferAttribute){let q=X.data,it=q.stride,ct=X.offset;if(q.isInstancedInterleavedBuffer){for(let st=0;st<N.locationSize;st++)p(N.location+st,q.meshPerAttribute);x.isInstancedMesh!==!0&&A._maxInstanceCount===void 0&&(A._maxInstanceCount=q.meshPerAttribute*q.count)}else for(let st=0;st<N.locationSize;st++)m(N.location+st);i.bindBuffer(i.ARRAY_BUFFER,H);for(let st=0;st<N.locationSize;st++)S(N.location+st,nt/N.locationSize,rt,et,it*j,(ct+nt/N.locationSize*st)*j,V)}else{if(X.isInstancedBufferAttribute){for(let q=0;q<N.locationSize;q++)p(N.location+q,X.meshPerAttribute);x.isInstancedMesh!==!0&&A._maxInstanceCount===void 0&&(A._maxInstanceCount=X.meshPerAttribute*X.count)}else for(let q=0;q<N.locationSize;q++)m(N.location+q);i.bindBuffer(i.ARRAY_BUFFER,H);for(let q=0;q<N.locationSize;q++)S(N.location+q,nt/N.locationSize,rt,et,nt*j,nt/N.locationSize*q*j,V)}}else if(D!==void 0){let et=D[k];if(et!==void 0)switch(et.length){case 2:i.vertexAttrib2fv(N.location,et);break;case 3:i.vertexAttrib3fv(N.location,et);break;case 4:i.vertexAttrib4fv(N.location,et);break;default:i.vertexAttrib1fv(N.location,et)}}}}w()}function C(){E();for(let x in n){let T=n[x];for(let R in T){let A=T[R];for(let L in A)h(A[L].object),delete A[L];delete T[R]}delete n[x]}}function I(x){if(n[x.id]===void 0)return;let T=n[x.id];for(let R in T){let A=T[R];for(let L in A)h(A[L].object),delete A[L];delete T[R]}delete n[x.id]}function b(x){for(let T in n){let R=n[T];if(R[x.id]===void 0)continue;let A=R[x.id];for(let L in A)h(A[L].object),delete A[L];delete R[x.id]}}function E(){v(),o=!0,s!==r&&(s=r,l(s.object))}function v(){r.geometry=null,r.program=null,r.wireframe=!1}return{setup:a,reset:E,resetDefaultState:v,dispose:C,releaseStatesOfGeometry:I,releaseStatesOfProgram:b,initAttributes:_,enableAttribute:m,disableUnusedAttributes:w}}function H0(i,t,e){let n;function r(l){n=l}function s(l,h){i.drawArrays(n,l,h),e.update(h,n,1)}function o(l,h,d){d!==0&&(i.drawArraysInstanced(n,l,h,d),e.update(h,n,d))}function a(l,h,d){if(d===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,h,0,d);let f=0;for(let g=0;g<d;g++)f+=h[g];e.update(f,n,1)}function c(l,h,d,u){if(d===0)return;let f=t.get("WEBGL_multi_draw");if(f===null)for(let g=0;g<l.length;g++)o(l[g],h[g],u[g]);else{f.multiDrawArraysInstancedWEBGL(n,l,0,h,0,u,0,d);let g=0;for(let _=0;_<d;_++)g+=h[_]*u[_];e.update(g,n,1)}}this.setMode=r,this.render=s,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=c}function G0(i,t,e,n){let r;function s(){if(r!==void 0)return r;if(t.has("EXT_texture_filter_anisotropic")===!0){let b=t.get("EXT_texture_filter_anisotropic");r=i.getParameter(b.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else r=0;return r}function o(b){return!(b!==en&&n.convert(b)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(b){let E=b===Lr&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(b!==Un&&n.convert(b)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&b!==Nn&&!E)}function c(b){if(b==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";b="mediump"}return b==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=e.precision!==void 0?e.precision:"highp",h=c(l);h!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);let d=e.logarithmicDepthBuffer===!0,u=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),f=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),w=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),S=i.getParameter(i.MAX_VARYING_VECTORS),M=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),C=g>0,I=i.getParameter(i.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:s,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:d,reversedDepthBuffer:u,maxTextures:f,maxVertexTextures:g,maxTextureSize:_,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:w,maxVaryings:S,maxFragmentUniforms:M,vertexTextures:C,maxSamples:I}}function W0(i){let t=this,e=null,n=0,r=!1,s=!1,o=new On,a=new Jt,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(d,u){let f=d.length!==0||u||n!==0||r;return r=u,n=d.length,f},this.beginShadows=function(){s=!0,h(null)},this.endShadows=function(){s=!1},this.setGlobalState=function(d,u){e=h(d,u,0)},this.setState=function(d,u,f){let g=d.clippingPlanes,_=d.clipIntersection,m=d.clipShadows,p=i.get(d);if(!r||g===null||g.length===0||s&&!m)s?h(null):l();else{let w=s?0:n,S=w*4,M=p.clippingState||null;c.value=M,M=h(g,u,S,f);for(let C=0;C!==S;++C)M[C]=e[C];p.clippingState=M,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=w}};function l(){c.value!==e&&(c.value=e,c.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(d,u,f,g){let _=d!==null?d.length:0,m=null;if(_!==0){if(m=c.value,g!==!0||m===null){let p=f+_*4,w=u.matrixWorldInverse;a.getNormalMatrix(w),(m===null||m.length<p)&&(m=new Float32Array(p));for(let S=0,M=f;S!==_;++S,M+=4)o.copy(d[S]).applyMatrix4(w,a),o.normal.toArray(m,M),m[M+3]=o.constant}c.value=m,c.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,m}}function X0(i){let t=new WeakMap;function e(o,a){return a===oa?o.mapping=Wi:a===aa&&(o.mapping=Xi),o}function n(o){if(o&&o.isTexture){let a=o.mapping;if(a===oa||a===aa)if(t.has(o)){let c=t.get(o).texture;return e(c,o.mapping)}else{let c=o.image;if(c&&c.height>0){let l=new Po(c.height);return l.fromEquirectangularTexture(i,o),t.set(o,l),o.addEventListener("dispose",r),e(l.texture,o.mapping)}else return null}}return o}function r(o){let a=o.target;a.removeEventListener("dispose",r);let c=t.get(a);c!==void 0&&(t.delete(a),c.dispose())}function s(){t=new WeakMap}return{get:n,dispose:s}}var Br=4,Eu=[.125,.215,.35,.446,.526,.582],Ki=20,pl=new Ds,Au=new gt,ml=null,gl=0,xl=0,_l=!1,Ji=(1+Math.sqrt(5))/2,Fr=1/Ji,Cu=[new z(-Ji,Fr,0),new z(Ji,Fr,0),new z(-Fr,0,Ji),new z(Fr,0,Ji),new z(0,Ji,-Fr),new z(0,Ji,Fr),new z(-1,1,-1),new z(1,1,-1),new z(-1,1,1),new z(1,1,1)],q0=new z,$a=class{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,r=100,s={}){let{size:o=256,position:a=q0}=s;ml=this._renderer.getRenderTarget(),gl=this._renderer.getActiveCubeFace(),xl=this._renderer.getActiveMipmapLevel(),_l=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(o);let c=this._allocateTargets();return c.depthBuffer=!0,this._sceneToCubeUV(t,n,r,c,a),e>0&&this._blur(c,0,0,e),this._applyPMREM(c),this._cleanup(c),c}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Pu(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Iu(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(ml,gl,xl),this._renderer.xr.enabled=_l,t.scissorTest=!1,qa(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===Wi||t.mapping===Xi?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),ml=this._renderer.getRenderTarget(),gl=this._renderer.getActiveCubeFace(),xl=this._renderer.getActiveMipmapLevel(),_l=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:fn,minFilter:fn,generateMipmaps:!1,type:Lr,format:en,colorSpace:ki,depthBuffer:!1},r=Ru(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Ru(t,e,n);let{_lodMax:s}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Y0(s)),this._blurMaterial=$0(s,t,e)}return r}_compileMaterial(t){let e=new We(this._lodPlanes[0],t);this._renderer.compile(e,pl)}_sceneToCubeUV(t,e,n,r,s){let c=new He(90,1,e,n),l=[1,-1,1,1,1,1],h=[1,1,1,-1,-1,-1],d=this._renderer,u=d.autoClear,f=d.toneMapping;d.getClearColor(Au),d.toneMapping=oi,d.autoClear=!1,d.state.buffers.depth.getReversed()&&(d.setRenderTarget(r),d.clearDepth(),d.setRenderTarget(null));let _=new Ze({name:"PMREM.Background",side:Oe,depthWrite:!1,depthTest:!1}),m=new We(new Si,_),p=!1,w=t.background;w?w.isColor&&(_.color.copy(w),t.background=null,p=!0):(_.color.copy(Au),p=!0);for(let S=0;S<6;S++){let M=S%3;M===0?(c.up.set(0,l[S],0),c.position.set(s.x,s.y,s.z),c.lookAt(s.x+h[S],s.y,s.z)):M===1?(c.up.set(0,0,l[S]),c.position.set(s.x,s.y,s.z),c.lookAt(s.x,s.y+h[S],s.z)):(c.up.set(0,l[S],0),c.position.set(s.x,s.y,s.z),c.lookAt(s.x,s.y,s.z+h[S]));let C=this._cubeSize;qa(r,M*C,S>2?C:0,C,C),d.setRenderTarget(r),p&&d.render(m,c),d.render(t,c)}m.geometry.dispose(),m.material.dispose(),d.toneMapping=f,d.autoClear=u,t.background=w}_textureToCubeUV(t,e){let n=this._renderer,r=t.mapping===Wi||t.mapping===Xi;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=Pu()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Iu());let s=r?this._cubemapMaterial:this._equirectMaterial,o=new We(this._lodPlanes[0],s),a=s.uniforms;a.envMap.value=t;let c=this._cubeSize;qa(e,0,0,3*c,2*c),n.setRenderTarget(e),n.render(o,pl)}_applyPMREM(t){let e=this._renderer,n=e.autoClear;e.autoClear=!1;let r=this._lodPlanes.length;for(let s=1;s<r;s++){let o=Math.sqrt(this._sigmas[s]*this._sigmas[s]-this._sigmas[s-1]*this._sigmas[s-1]),a=Cu[(r-s-1)%Cu.length];this._blur(t,s-1,s,o,a)}e.autoClear=n}_blur(t,e,n,r,s){let o=this._pingPongRenderTarget;this._halfBlur(t,o,e,n,r,"latitudinal",s),this._halfBlur(o,t,n,n,r,"longitudinal",s)}_halfBlur(t,e,n,r,s,o,a){let c=this._renderer,l=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,d=new We(this._lodPlanes[r],l),u=l.uniforms,f=this._sizeLods[n]-1,g=isFinite(s)?Math.PI/(2*f):2*Math.PI/(2*Ki-1),_=s/g,m=isFinite(s)?1+Math.floor(h*_):Ki;m>Ki&&console.warn(`sigmaRadians, ${s}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${Ki}`);let p=[],w=0;for(let b=0;b<Ki;++b){let E=b/_,v=Math.exp(-E*E/2);p.push(v),b===0?w+=v:b<m&&(w+=2*v)}for(let b=0;b<p.length;b++)p[b]=p[b]/w;u.envMap.value=t.texture,u.samples.value=m,u.weights.value=p,u.latitudinal.value=o==="latitudinal",a&&(u.poleAxis.value=a);let{_lodMax:S}=this;u.dTheta.value=g,u.mipInt.value=S-n;let M=this._sizeLods[r],C=3*M*(r>S-Br?r-S+Br:0),I=4*(this._cubeSize-M);qa(e,C,I,3*M,2*M),c.setRenderTarget(e),c.render(d,pl)}};function Y0(i){let t=[],e=[],n=[],r=i,s=i-Br+1+Eu.length;for(let o=0;o<s;o++){let a=Math.pow(2,r);e.push(a);let c=1/a;o>i-Br?c=Eu[o-i+Br-1]:o===0&&(c=0),n.push(c);let l=1/(a-2),h=-l,d=1+l,u=[h,h,d,h,d,d,h,h,d,d,h,d],f=6,g=6,_=3,m=2,p=1,w=new Float32Array(_*g*f),S=new Float32Array(m*g*f),M=new Float32Array(p*g*f);for(let I=0;I<f;I++){let b=I%3*2/3-1,E=I>2?0:-1,v=[b,E,0,b+2/3,E,0,b+2/3,E+1,0,b,E,0,b+2/3,E+1,0,b,E+1,0];w.set(v,_*g*I),S.set(u,m*g*I);let x=[I,I,I,I,I,I];M.set(x,p*g*I)}let C=new ee;C.setAttribute("position",new Te(w,_)),C.setAttribute("uv",new Te(S,m)),C.setAttribute("faceIndex",new Te(M,p)),t.push(C),r>Br&&r--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function Ru(i,t,e){let n=new kn(i,t,e);return n.texture.mapping=Ns,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function qa(i,t,e,n,r){i.viewport.set(t,e,n,r),i.scissor.set(t,e,n,r)}function $0(i,t,e){let n=new Float32Array(Ki),r=new z(0,1,0);return new mn({name:"SphericalGaussianBlur",defines:{n:Ki,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:r}},vertexShader:Cl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:si,depthTest:!1,depthWrite:!1})}function Iu(){return new mn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Cl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:si,depthTest:!1,depthWrite:!1})}function Pu(){return new mn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Cl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:si,depthTest:!1,depthWrite:!1})}function Cl(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function Z0(i){let t=new WeakMap,e=null;function n(a){if(a&&a.isTexture){let c=a.mapping,l=c===oa||c===aa,h=c===Wi||c===Xi;if(l||h){let d=t.get(a),u=d!==void 0?d.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==u)return e===null&&(e=new $a(i)),d=l?e.fromEquirectangular(a,d):e.fromCubemap(a,d),d.texture.pmremVersion=a.pmremVersion,t.set(a,d),d.texture;if(d!==void 0)return d.texture;{let f=a.image;return l&&f&&f.height>0||h&&f&&r(f)?(e===null&&(e=new $a(i)),d=l?e.fromEquirectangular(a):e.fromCubemap(a),d.texture.pmremVersion=a.pmremVersion,t.set(a,d),a.addEventListener("dispose",s),d.texture):null}}}return a}function r(a){let c=0,l=6;for(let h=0;h<l;h++)a[h]!==void 0&&c++;return c===l}function s(a){let c=a.target;c.removeEventListener("dispose",s);let l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function o(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:o}}function J0(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let r;switch(n){case"WEBGL_depth_texture":r=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":r=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":r=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":r=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:r=i.getExtension(n)}return t[n]=r,r}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let r=e(n);return r===null&&br("THREE.WebGLRenderer: "+n+" extension not supported."),r}}}function K0(i,t,e,n){let r={},s=new WeakMap;function o(d){let u=d.target;u.index!==null&&t.remove(u.index);for(let g in u.attributes)t.remove(u.attributes[g]);u.removeEventListener("dispose",o),delete r[u.id];let f=s.get(u);f&&(t.remove(f),s.delete(u)),n.releaseStatesOfGeometry(u),u.isInstancedBufferGeometry===!0&&delete u._maxInstanceCount,e.memory.geometries--}function a(d,u){return r[u.id]===!0||(u.addEventListener("dispose",o),r[u.id]=!0,e.memory.geometries++),u}function c(d){let u=d.attributes;for(let f in u)t.update(u[f],i.ARRAY_BUFFER)}function l(d){let u=[],f=d.index,g=d.attributes.position,_=0;if(f!==null){let w=f.array;_=f.version;for(let S=0,M=w.length;S<M;S+=3){let C=w[S+0],I=w[S+1],b=w[S+2];u.push(C,I,I,b,b,C)}}else if(g!==void 0){let w=g.array;_=g.version;for(let S=0,M=w.length/3-1;S<M;S+=3){let C=S+0,I=S+1,b=S+2;u.push(C,I,I,b,b,C)}}else return;let m=new(cl(u)?ps:fs)(u,1);m.version=_;let p=s.get(d);p&&t.remove(p),s.set(d,m)}function h(d){let u=s.get(d);if(u){let f=d.index;f!==null&&u.version<f.version&&l(d)}else l(d);return s.get(d)}return{get:a,update:c,getWireframeAttribute:h}}function j0(i,t,e){let n;function r(u){n=u}let s,o;function a(u){s=u.type,o=u.bytesPerElement}function c(u,f){i.drawElements(n,f,s,u*o),e.update(f,n,1)}function l(u,f,g){g!==0&&(i.drawElementsInstanced(n,f,s,u*o,g),e.update(f,n,g))}function h(u,f,g){if(g===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,f,0,s,u,0,g);let m=0;for(let p=0;p<g;p++)m+=f[p];e.update(m,n,1)}function d(u,f,g,_){if(g===0)return;let m=t.get("WEBGL_multi_draw");if(m===null)for(let p=0;p<u.length;p++)l(u[p]/o,f[p],_[p]);else{m.multiDrawElementsInstancedWEBGL(n,f,0,s,u,0,_,0,g);let p=0;for(let w=0;w<g;w++)p+=f[w]*_[w];e.update(p,n,1)}}this.setMode=r,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=h,this.renderMultiDrawInstances=d}function Q0(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(s,o,a){switch(e.calls++,o){case i.TRIANGLES:e.triangles+=a*(s/3);break;case i.LINES:e.lines+=a*(s/2);break;case i.LINE_STRIP:e.lines+=a*(s-1);break;case i.LINE_LOOP:e.lines+=a*s;break;case i.POINTS:e.points+=a*s;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function r(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:r,update:n}}function tg(i,t,e){let n=new WeakMap,r=new be;function s(o,a,c){let l=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,d=h!==void 0?h.length:0,u=n.get(a);if(u===void 0||u.count!==d){let v=function(){b.dispose(),n.delete(a),a.removeEventListener("dispose",v)};u!==void 0&&u.texture.dispose();let f=a.morphAttributes.position!==void 0,g=a.morphAttributes.normal!==void 0,_=a.morphAttributes.color!==void 0,m=a.morphAttributes.position||[],p=a.morphAttributes.normal||[],w=a.morphAttributes.color||[],S=0;f===!0&&(S=1),g===!0&&(S=2),_===!0&&(S=3);let M=a.attributes.position.count*S,C=1;M>t.maxTextureSize&&(C=Math.ceil(M/t.maxTextureSize),M=t.maxTextureSize);let I=new Float32Array(M*C*4*d),b=new hs(I,M,C,d);b.type=Nn,b.needsUpdate=!0;let E=S*4;for(let x=0;x<d;x++){let T=m[x],R=p[x],A=w[x],L=M*C*4*x;for(let U=0;U<T.count;U++){let D=U*E;f===!0&&(r.fromBufferAttribute(T,U),I[L+D+0]=r.x,I[L+D+1]=r.y,I[L+D+2]=r.z,I[L+D+3]=0),g===!0&&(r.fromBufferAttribute(R,U),I[L+D+4]=r.x,I[L+D+5]=r.y,I[L+D+6]=r.z,I[L+D+7]=0),_===!0&&(r.fromBufferAttribute(A,U),I[L+D+8]=r.x,I[L+D+9]=r.y,I[L+D+10]=r.z,I[L+D+11]=A.itemSize===4?r.w:1)}}u={count:d,texture:b,size:new It(M,C)},n.set(a,u),a.addEventListener("dispose",v)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)c.getUniforms().setValue(i,"morphTexture",o.morphTexture,e);else{let f=0;for(let _=0;_<l.length;_++)f+=l[_];let g=a.morphTargetsRelative?1:1-f;c.getUniforms().setValue(i,"morphTargetBaseInfluence",g),c.getUniforms().setValue(i,"morphTargetInfluences",l)}c.getUniforms().setValue(i,"morphTargetsTexture",u.texture,e),c.getUniforms().setValue(i,"morphTargetsTextureSize",u.size)}return{update:s}}function eg(i,t,e,n){let r=new WeakMap;function s(c){let l=n.render.frame,h=c.geometry,d=t.get(c,h);if(r.get(d)!==l&&(t.update(d),r.set(d,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",a)===!1&&c.addEventListener("dispose",a),r.get(c)!==l&&(e.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,l))),c.isSkinnedMesh){let u=c.skeleton;r.get(u)!==l&&(u.update(),r.set(u,l))}return d}function o(){r=new WeakMap}function a(c){let l=c.target;l.removeEventListener("dispose",a),e.remove(l.instanceMatrix),l.instanceColor!==null&&e.remove(l.instanceColor)}return{update:s,dispose:o}}var Ju=new Ge,Lu=new Ms(1,1),Ku=new hs,ju=new Ro,Qu=new gs,Du=[],Uu=[],Nu=new Float32Array(16),Fu=new Float32Array(9),Bu=new Float32Array(4);function kr(i,t,e){let n=i[0];if(n<=0||n>0)return i;let r=t*e,s=Du[r];if(s===void 0&&(s=new Float32Array(r),Du[r]=s),t!==0){n.toArray(s,0);for(let o=1,a=0;o!==t;++o)a+=e,i[o].toArray(s,a)}return s}function Pe(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function Le(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function Ja(i,t){let e=Uu[t];e===void 0&&(e=new Int32Array(t),Uu[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function ng(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function ig(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Pe(e,t))return;i.uniform2fv(this.addr,t),Le(e,t)}}function rg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Pe(e,t))return;i.uniform3fv(this.addr,t),Le(e,t)}}function sg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Pe(e,t))return;i.uniform4fv(this.addr,t),Le(e,t)}}function og(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Pe(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),Le(e,t)}else{if(Pe(e,n))return;Bu.set(n),i.uniformMatrix2fv(this.addr,!1,Bu),Le(e,n)}}function ag(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Pe(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),Le(e,t)}else{if(Pe(e,n))return;Fu.set(n),i.uniformMatrix3fv(this.addr,!1,Fu),Le(e,n)}}function cg(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Pe(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),Le(e,t)}else{if(Pe(e,n))return;Nu.set(n),i.uniformMatrix4fv(this.addr,!1,Nu),Le(e,n)}}function lg(i,t){let e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function hg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Pe(e,t))return;i.uniform2iv(this.addr,t),Le(e,t)}}function ug(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Pe(e,t))return;i.uniform3iv(this.addr,t),Le(e,t)}}function dg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Pe(e,t))return;i.uniform4iv(this.addr,t),Le(e,t)}}function fg(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function pg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Pe(e,t))return;i.uniform2uiv(this.addr,t),Le(e,t)}}function mg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Pe(e,t))return;i.uniform3uiv(this.addr,t),Le(e,t)}}function gg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Pe(e,t))return;i.uniform4uiv(this.addr,t),Le(e,t)}}function xg(i,t,e){let n=this.cache,r=e.allocateTextureUnit();n[0]!==r&&(i.uniform1i(this.addr,r),n[0]=r);let s;this.type===i.SAMPLER_2D_SHADOW?(Lu.compareFunction=sl,s=Lu):s=Ju,e.setTexture2D(t||s,r)}function _g(i,t,e){let n=this.cache,r=e.allocateTextureUnit();n[0]!==r&&(i.uniform1i(this.addr,r),n[0]=r),e.setTexture3D(t||ju,r)}function vg(i,t,e){let n=this.cache,r=e.allocateTextureUnit();n[0]!==r&&(i.uniform1i(this.addr,r),n[0]=r),e.setTextureCube(t||Qu,r)}function yg(i,t,e){let n=this.cache,r=e.allocateTextureUnit();n[0]!==r&&(i.uniform1i(this.addr,r),n[0]=r),e.setTexture2DArray(t||Ku,r)}function Mg(i){switch(i){case 5126:return ng;case 35664:return ig;case 35665:return rg;case 35666:return sg;case 35674:return og;case 35675:return ag;case 35676:return cg;case 5124:case 35670:return lg;case 35667:case 35671:return hg;case 35668:case 35672:return ug;case 35669:case 35673:return dg;case 5125:return fg;case 36294:return pg;case 36295:return mg;case 36296:return gg;case 35678:case 36198:case 36298:case 36306:case 35682:return xg;case 35679:case 36299:case 36307:return _g;case 35680:case 36300:case 36308:case 36293:return vg;case 36289:case 36303:case 36311:case 36292:return yg}}function bg(i,t){i.uniform1fv(this.addr,t)}function Sg(i,t){let e=kr(t,this.size,2);i.uniform2fv(this.addr,e)}function wg(i,t){let e=kr(t,this.size,3);i.uniform3fv(this.addr,e)}function Tg(i,t){let e=kr(t,this.size,4);i.uniform4fv(this.addr,e)}function Eg(i,t){let e=kr(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function Ag(i,t){let e=kr(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function Cg(i,t){let e=kr(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function Rg(i,t){i.uniform1iv(this.addr,t)}function Ig(i,t){i.uniform2iv(this.addr,t)}function Pg(i,t){i.uniform3iv(this.addr,t)}function Lg(i,t){i.uniform4iv(this.addr,t)}function Dg(i,t){i.uniform1uiv(this.addr,t)}function Ug(i,t){i.uniform2uiv(this.addr,t)}function Ng(i,t){i.uniform3uiv(this.addr,t)}function Fg(i,t){i.uniform4uiv(this.addr,t)}function Bg(i,t,e){let n=this.cache,r=t.length,s=Ja(e,r);Pe(n,s)||(i.uniform1iv(this.addr,s),Le(n,s));for(let o=0;o!==r;++o)e.setTexture2D(t[o]||Ju,s[o])}function Og(i,t,e){let n=this.cache,r=t.length,s=Ja(e,r);Pe(n,s)||(i.uniform1iv(this.addr,s),Le(n,s));for(let o=0;o!==r;++o)e.setTexture3D(t[o]||ju,s[o])}function kg(i,t,e){let n=this.cache,r=t.length,s=Ja(e,r);Pe(n,s)||(i.uniform1iv(this.addr,s),Le(n,s));for(let o=0;o!==r;++o)e.setTextureCube(t[o]||Qu,s[o])}function zg(i,t,e){let n=this.cache,r=t.length,s=Ja(e,r);Pe(n,s)||(i.uniform1iv(this.addr,s),Le(n,s));for(let o=0;o!==r;++o)e.setTexture2DArray(t[o]||Ku,s[o])}function Vg(i){switch(i){case 5126:return bg;case 35664:return Sg;case 35665:return wg;case 35666:return Tg;case 35674:return Eg;case 35675:return Ag;case 35676:return Cg;case 5124:case 35670:return Rg;case 35667:case 35671:return Ig;case 35668:case 35672:return Pg;case 35669:case 35673:return Lg;case 5125:return Dg;case 36294:return Ug;case 36295:return Ng;case 36296:return Fg;case 35678:case 36198:case 36298:case 36306:case 35682:return Bg;case 35679:case 36299:case 36307:return Og;case 35680:case 36300:case 36308:case 36293:return kg;case 36289:case 36303:case 36311:case 36292:return zg}}var yl=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=Mg(e.type)}},Ml=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=Vg(e.type)}},bl=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let r=this.seq;for(let s=0,o=r.length;s!==o;++s){let a=r[s];a.setValue(t,e[a.id],n)}}},vl=/(\w+)(\])?(\[|\.)?/g;function Ou(i,t){i.seq.push(t),i.map[t.id]=t}function Hg(i,t,e){let n=i.name,r=n.length;for(vl.lastIndex=0;;){let s=vl.exec(n),o=vl.lastIndex,a=s[1],c=s[2]==="]",l=s[3];if(c&&(a=a|0),l===void 0||l==="["&&o+2===r){Ou(e,l===void 0?new yl(a,i,t):new Ml(a,i,t));break}else{let d=e.map[a];d===void 0&&(d=new bl(a),Ou(e,d)),e=d}}}var Or=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let s=t.getActiveUniform(e,r),o=t.getUniformLocation(e,s.name);Hg(s,o,this)}}setValue(t,e,n,r){let s=this.map[e];s!==void 0&&s.setValue(t,n,r)}setOptional(t,e,n){let r=e[n];r!==void 0&&this.setValue(t,n,r)}static upload(t,e,n,r){for(let s=0,o=e.length;s!==o;++s){let a=e[s],c=n[a.id];c.needsUpdate!==!1&&a.setValue(t,c.value,r)}}static seqWithValue(t,e){let n=[];for(let r=0,s=t.length;r!==s;++r){let o=t[r];o.id in e&&n.push(o)}return n}};function ku(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var Gg=37297,Wg=0;function Xg(i,t){let e=i.split(`
`),n=[],r=Math.max(t-6,0),s=Math.min(t+6,e.length);for(let o=r;o<s;o++){let a=o+1;n.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return n.join(`
`)}var zu=new Jt;function qg(i){se._getMatrix(zu,se.workingColorSpace,i);let t=`mat3( ${zu.elements.map(e=>e.toFixed(4))} )`;switch(se.getTransfer(i)){case cs:return[t,"LinearTransferOETF"];case he:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function Vu(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),s=(i.getShaderInfoLog(t)||"").trim();if(n&&s==="")return"";let o=/ERROR: 0:(\d+)/.exec(s);if(o){let a=parseInt(o[1]);return e.toUpperCase()+`

`+s+`

`+Xg(i.getShaderSource(t),a)}else return s}function Yg(i,t){let e=qg(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function $g(i,t){let e;switch(t){case iu:e="Linear";break;case ru:e="Reinhard";break;case su:e="Cineon";break;case ou:e="ACESFilmic";break;case cu:e="AgX";break;case lu:e="Neutral";break;case au:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var Ya=new z;function Zg(){se.getLuminanceCoefficients(Ya);let i=Ya.x.toFixed(4),t=Ya.y.toFixed(4),e=Ya.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Jg(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Hs).join(`
`)}function Kg(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function jg(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let r=0;r<n;r++){let s=i.getActiveAttrib(t,r),o=s.name,a=1;s.type===i.FLOAT_MAT2&&(a=2),s.type===i.FLOAT_MAT3&&(a=3),s.type===i.FLOAT_MAT4&&(a=4),e[o]={type:s.type,location:i.getAttribLocation(t,o),locationSize:a}}return e}function Hs(i){return i!==""}function Hu(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Gu(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Qg=/^[ \t]*#include +<([\w\d./]+)>/gm;function Sl(i){return i.replace(Qg,ex)}var tx=new Map;function ex(i,t){let e=jt[t];if(e===void 0){let n=tx.get(t);if(n!==void 0)e=jt[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return Sl(e)}var nx=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Wu(i){return i.replace(nx,ix)}function ix(i,t,e,n){let r="";for(let s=parseInt(t);s<parseInt(e);s++)r+=n.replace(/\[\s*i\s*\]/g,"[ "+s+" ]").replace(/UNROLLED_LOOP_INDEX/g,s);return r}function Xu(i){let t=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?t+=`
#define HIGH_PRECISION`:i.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function rx(i){let t="SHADOWMAP_TYPE_BASIC";return i.shadowMapType===Yc?t="SHADOWMAP_TYPE_PCF":i.shadowMapType===jo?t="SHADOWMAP_TYPE_PCF_SOFT":i.shadowMapType===Vn&&(t="SHADOWMAP_TYPE_VSM"),t}function sx(i){let t="ENVMAP_TYPE_CUBE";if(i.envMap)switch(i.envMapMode){case Wi:case Xi:t="ENVMAP_TYPE_CUBE";break;case Ns:t="ENVMAP_TYPE_CUBE_UV";break}return t}function ox(i){let t="ENVMAP_MODE_REFLECTION";return i.envMap&&i.envMapMode===Xi&&(t="ENVMAP_MODE_REFRACTION"),t}function ax(i){let t="ENVMAP_BLENDING_NONE";if(i.envMap)switch(i.combine){case Us:t="ENVMAP_BLENDING_MULTIPLY";break;case eu:t="ENVMAP_BLENDING_MIX";break;case nu:t="ENVMAP_BLENDING_ADD";break}return t}function cx(i){let t=i.envMapCubeUVHeight;if(t===null)return null;let e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:n,maxMip:e}}function lx(i,t,e,n){let r=i.getContext(),s=e.defines,o=e.vertexShader,a=e.fragmentShader,c=rx(e),l=sx(e),h=ox(e),d=ax(e),u=cx(e),f=Jg(e),g=Kg(s),_=r.createProgram(),m,p,w=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Hs).join(`
`),m.length>0&&(m+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Hs).join(`
`),p.length>0&&(p+=`
`)):(m=[Xu(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Hs).join(`
`),p=[Xu(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+l:"",e.envMap?"#define "+h:"",e.envMap?"#define "+d:"",u?"#define CUBEUV_TEXEL_WIDTH "+u.texelWidth:"",u?"#define CUBEUV_TEXEL_HEIGHT "+u.texelHeight:"",u?"#define CUBEUV_MAX_MIP "+u.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==oi?"#define TONE_MAPPING":"",e.toneMapping!==oi?jt.tonemapping_pars_fragment:"",e.toneMapping!==oi?$g("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",jt.colorspace_pars_fragment,Yg("linearToOutputTexel",e.outputColorSpace),Zg(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Hs).join(`
`)),o=Sl(o),o=Hu(o,e),o=Gu(o,e),a=Sl(a),a=Hu(a,e),a=Gu(a,e),o=Wu(o),a=Wu(a),e.isRawShaderMaterial!==!0&&(w=`#version 300 es
`,m=[f,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,p=["#define varying in",e.glslVersion===ol?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===ol?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);let S=w+m+o,M=w+p+a,C=ku(r,r.VERTEX_SHADER,S),I=ku(r,r.FRAGMENT_SHADER,M);r.attachShader(_,C),r.attachShader(_,I),e.index0AttributeName!==void 0?r.bindAttribLocation(_,0,e.index0AttributeName):e.morphTargets===!0&&r.bindAttribLocation(_,0,"position"),r.linkProgram(_);function b(T){if(i.debug.checkShaderErrors){let R=r.getProgramInfoLog(_)||"",A=r.getShaderInfoLog(C)||"",L=r.getShaderInfoLog(I)||"",U=R.trim(),D=A.trim(),k=L.trim(),N=!0,X=!0;if(r.getProgramParameter(_,r.LINK_STATUS)===!1)if(N=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(r,_,C,I);else{let et=Vu(r,C,"vertex"),nt=Vu(r,I,"fragment");console.error("THREE.WebGLProgram: Shader Error "+r.getError()+" - VALIDATE_STATUS "+r.getProgramParameter(_,r.VALIDATE_STATUS)+`

Material Name: `+T.name+`
Material Type: `+T.type+`

Program Info Log: `+U+`
`+et+`
`+nt)}else U!==""?console.warn("THREE.WebGLProgram: Program Info Log:",U):(D===""||k==="")&&(X=!1);X&&(T.diagnostics={runnable:N,programLog:U,vertexShader:{log:D,prefix:m},fragmentShader:{log:k,prefix:p}})}r.deleteShader(C),r.deleteShader(I),E=new Or(r,_),v=jg(r,_)}let E;this.getUniforms=function(){return E===void 0&&b(this),E};let v;this.getAttributes=function(){return v===void 0&&b(this),v};let x=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return x===!1&&(x=r.getProgramParameter(_,Gg)),x},this.destroy=function(){n.releaseStatesOfProgram(this),r.deleteProgram(_),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=Wg++,this.cacheKey=t,this.usedTimes=1,this.program=_,this.vertexShader=C,this.fragmentShader=I,this}var hx=0,wl=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){let e=t.vertexShader,n=t.fragmentShader,r=this._getShaderStage(e),s=this._getShaderStage(n),o=this._getShaderCacheForMaterial(t);return o.has(r)===!1&&(o.add(r),r.usedTimes++),o.has(s)===!1&&(o.add(s),s.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new Tl(t),e.set(t,n)),n}},Tl=class{constructor(t){this.id=hx++,this.code=t,this.usedTimes=0}};function ux(i,t,e,n,r,s,o){let a=new ds,c=new wl,l=new Set,h=[],d=r.logarithmicDepthBuffer,u=r.vertexTextures,f=r.precision,g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function _(v){return l.add(v),v===0?"uv":`uv${v}`}function m(v,x,T,R,A){let L=R.fog,U=A.geometry,D=v.isMeshStandardMaterial?R.environment:null,k=(v.isMeshStandardMaterial?e:t).get(v.envMap||D),N=k&&k.mapping===Ns?k.image.height:null,X=g[v.type];v.precision!==null&&(f=r.getMaxPrecision(v.precision),f!==v.precision&&console.warn("THREE.WebGLProgram.getParameters:",v.precision,"not supported, using",f,"instead."));let et=U.morphAttributes.position||U.morphAttributes.normal||U.morphAttributes.color,nt=et!==void 0?et.length:0,G=0;U.morphAttributes.position!==void 0&&(G=1),U.morphAttributes.normal!==void 0&&(G=2),U.morphAttributes.color!==void 0&&(G=3);let H,rt,j,V;if(X){let le=Gn[X];H=le.vertexShader,rt=le.fragmentShader}else H=v.vertexShader,rt=v.fragmentShader,c.update(v),j=c.getVertexShaderID(v),V=c.getFragmentShaderID(v);let q=i.getRenderTarget(),it=i.state.buffers.depth.getReversed(),ct=A.isInstancedMesh===!0,st=A.isBatchedMesh===!0,ot=!!v.map,Vt=!!v.matcap,O=!!k,Gt=!!v.aoMap,xt=!!v.lightMap,dt=!!v.bumpMap,_t=!!v.normalMap,Xt=!!v.displacementMap,lt=!!v.emissiveMap,Mt=!!v.metalnessMap,Wt=!!v.roughnessMap,Pt=v.anisotropy>0,F=v.clearcoat>0,y=v.dispersion>0,B=v.iridescence>0,Y=v.sheen>0,J=v.transmission>0,K=Pt&&!!v.anisotropyMap,St=F&&!!v.clearcoatMap,ht=F&&!!v.clearcoatNormalMap,Ct=F&&!!v.clearcoatRoughnessMap,Lt=B&&!!v.iridescenceMap,ut=B&&!!v.iridescenceThicknessMap,bt=Y&&!!v.sheenColorMap,Bt=Y&&!!v.sheenRoughnessMap,Dt=!!v.specularMap,wt=!!v.specularColorMap,$t=!!v.specularIntensityMap,W=J&&!!v.transmissionMap,pt=J&&!!v.thicknessMap,vt=!!v.gradientMap,At=!!v.alphaMap,ft=v.alphaTest>0,at=!!v.alphaHash,Ft=!!v.extensions,Zt=oi;v.toneMapped&&(q===null||q.isXRRenderTarget===!0)&&(Zt=i.toneMapping);let pe={shaderID:X,shaderType:v.type,shaderName:v.name,vertexShader:H,fragmentShader:rt,defines:v.defines,customVertexShaderID:j,customFragmentShaderID:V,isRawShaderMaterial:v.isRawShaderMaterial===!0,glslVersion:v.glslVersion,precision:f,batching:st,batchingColor:st&&A._colorsTexture!==null,instancing:ct,instancingColor:ct&&A.instanceColor!==null,instancingMorph:ct&&A.morphTexture!==null,supportsVertexTextures:u,outputColorSpace:q===null?i.outputColorSpace:q.isXRRenderTarget===!0?q.texture.colorSpace:ki,alphaToCoverage:!!v.alphaToCoverage,map:ot,matcap:Vt,envMap:O,envMapMode:O&&k.mapping,envMapCubeUVHeight:N,aoMap:Gt,lightMap:xt,bumpMap:dt,normalMap:_t,displacementMap:u&&Xt,emissiveMap:lt,normalMapObjectSpace:_t&&v.normalMapType===fu,normalMapTangentSpace:_t&&v.normalMapType===Vs,metalnessMap:Mt,roughnessMap:Wt,anisotropy:Pt,anisotropyMap:K,clearcoat:F,clearcoatMap:St,clearcoatNormalMap:ht,clearcoatRoughnessMap:Ct,dispersion:y,iridescence:B,iridescenceMap:Lt,iridescenceThicknessMap:ut,sheen:Y,sheenColorMap:bt,sheenRoughnessMap:Bt,specularMap:Dt,specularColorMap:wt,specularIntensityMap:$t,transmission:J,transmissionMap:W,thicknessMap:pt,gradientMap:vt,opaque:v.transparent===!1&&v.blending===Bi&&v.alphaToCoverage===!1,alphaMap:At,alphaTest:ft,alphaHash:at,combine:v.combine,mapUv:ot&&_(v.map.channel),aoMapUv:Gt&&_(v.aoMap.channel),lightMapUv:xt&&_(v.lightMap.channel),bumpMapUv:dt&&_(v.bumpMap.channel),normalMapUv:_t&&_(v.normalMap.channel),displacementMapUv:Xt&&_(v.displacementMap.channel),emissiveMapUv:lt&&_(v.emissiveMap.channel),metalnessMapUv:Mt&&_(v.metalnessMap.channel),roughnessMapUv:Wt&&_(v.roughnessMap.channel),anisotropyMapUv:K&&_(v.anisotropyMap.channel),clearcoatMapUv:St&&_(v.clearcoatMap.channel),clearcoatNormalMapUv:ht&&_(v.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Ct&&_(v.clearcoatRoughnessMap.channel),iridescenceMapUv:Lt&&_(v.iridescenceMap.channel),iridescenceThicknessMapUv:ut&&_(v.iridescenceThicknessMap.channel),sheenColorMapUv:bt&&_(v.sheenColorMap.channel),sheenRoughnessMapUv:Bt&&_(v.sheenRoughnessMap.channel),specularMapUv:Dt&&_(v.specularMap.channel),specularColorMapUv:wt&&_(v.specularColorMap.channel),specularIntensityMapUv:$t&&_(v.specularIntensityMap.channel),transmissionMapUv:W&&_(v.transmissionMap.channel),thicknessMapUv:pt&&_(v.thicknessMap.channel),alphaMapUv:At&&_(v.alphaMap.channel),vertexTangents:!!U.attributes.tangent&&(_t||Pt),vertexColors:v.vertexColors,vertexAlphas:v.vertexColors===!0&&!!U.attributes.color&&U.attributes.color.itemSize===4,pointsUvs:A.isPoints===!0&&!!U.attributes.uv&&(ot||At),fog:!!L,useFog:v.fog===!0,fogExp2:!!L&&L.isFogExp2,flatShading:v.flatShading===!0&&v.wireframe===!1,sizeAttenuation:v.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:it,skinning:A.isSkinnedMesh===!0,morphTargets:U.morphAttributes.position!==void 0,morphNormals:U.morphAttributes.normal!==void 0,morphColors:U.morphAttributes.color!==void 0,morphTargetsCount:nt,morphTextureStride:G,numDirLights:x.directional.length,numPointLights:x.point.length,numSpotLights:x.spot.length,numSpotLightMaps:x.spotLightMap.length,numRectAreaLights:x.rectArea.length,numHemiLights:x.hemi.length,numDirLightShadows:x.directionalShadowMap.length,numPointLightShadows:x.pointShadowMap.length,numSpotLightShadows:x.spotShadowMap.length,numSpotLightShadowsWithMaps:x.numSpotLightShadowsWithMaps,numLightProbes:x.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:v.dithering,shadowMapEnabled:i.shadowMap.enabled&&T.length>0,shadowMapType:i.shadowMap.type,toneMapping:Zt,decodeVideoTexture:ot&&v.map.isVideoTexture===!0&&se.getTransfer(v.map.colorSpace)===he,decodeVideoTextureEmissive:lt&&v.emissiveMap.isVideoTexture===!0&&se.getTransfer(v.emissiveMap.colorSpace)===he,premultipliedAlpha:v.premultipliedAlpha,doubleSided:v.side===Ee,flipSided:v.side===Oe,useDepthPacking:v.depthPacking>=0,depthPacking:v.depthPacking||0,index0AttributeName:v.index0AttributeName,extensionClipCullDistance:Ft&&v.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ft&&v.extensions.multiDraw===!0||st)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:v.customProgramCacheKey()};return pe.vertexUv1s=l.has(1),pe.vertexUv2s=l.has(2),pe.vertexUv3s=l.has(3),l.clear(),pe}function p(v){let x=[];if(v.shaderID?x.push(v.shaderID):(x.push(v.customVertexShaderID),x.push(v.customFragmentShaderID)),v.defines!==void 0)for(let T in v.defines)x.push(T),x.push(v.defines[T]);return v.isRawShaderMaterial===!1&&(w(x,v),S(x,v),x.push(i.outputColorSpace)),x.push(v.customProgramCacheKey),x.join()}function w(v,x){v.push(x.precision),v.push(x.outputColorSpace),v.push(x.envMapMode),v.push(x.envMapCubeUVHeight),v.push(x.mapUv),v.push(x.alphaMapUv),v.push(x.lightMapUv),v.push(x.aoMapUv),v.push(x.bumpMapUv),v.push(x.normalMapUv),v.push(x.displacementMapUv),v.push(x.emissiveMapUv),v.push(x.metalnessMapUv),v.push(x.roughnessMapUv),v.push(x.anisotropyMapUv),v.push(x.clearcoatMapUv),v.push(x.clearcoatNormalMapUv),v.push(x.clearcoatRoughnessMapUv),v.push(x.iridescenceMapUv),v.push(x.iridescenceThicknessMapUv),v.push(x.sheenColorMapUv),v.push(x.sheenRoughnessMapUv),v.push(x.specularMapUv),v.push(x.specularColorMapUv),v.push(x.specularIntensityMapUv),v.push(x.transmissionMapUv),v.push(x.thicknessMapUv),v.push(x.combine),v.push(x.fogExp2),v.push(x.sizeAttenuation),v.push(x.morphTargetsCount),v.push(x.morphAttributeCount),v.push(x.numDirLights),v.push(x.numPointLights),v.push(x.numSpotLights),v.push(x.numSpotLightMaps),v.push(x.numHemiLights),v.push(x.numRectAreaLights),v.push(x.numDirLightShadows),v.push(x.numPointLightShadows),v.push(x.numSpotLightShadows),v.push(x.numSpotLightShadowsWithMaps),v.push(x.numLightProbes),v.push(x.shadowMapType),v.push(x.toneMapping),v.push(x.numClippingPlanes),v.push(x.numClipIntersection),v.push(x.depthPacking)}function S(v,x){a.disableAll(),x.supportsVertexTextures&&a.enable(0),x.instancing&&a.enable(1),x.instancingColor&&a.enable(2),x.instancingMorph&&a.enable(3),x.matcap&&a.enable(4),x.envMap&&a.enable(5),x.normalMapObjectSpace&&a.enable(6),x.normalMapTangentSpace&&a.enable(7),x.clearcoat&&a.enable(8),x.iridescence&&a.enable(9),x.alphaTest&&a.enable(10),x.vertexColors&&a.enable(11),x.vertexAlphas&&a.enable(12),x.vertexUv1s&&a.enable(13),x.vertexUv2s&&a.enable(14),x.vertexUv3s&&a.enable(15),x.vertexTangents&&a.enable(16),x.anisotropy&&a.enable(17),x.alphaHash&&a.enable(18),x.batching&&a.enable(19),x.dispersion&&a.enable(20),x.batchingColor&&a.enable(21),x.gradientMap&&a.enable(22),v.push(a.mask),a.disableAll(),x.fog&&a.enable(0),x.useFog&&a.enable(1),x.flatShading&&a.enable(2),x.logarithmicDepthBuffer&&a.enable(3),x.reversedDepthBuffer&&a.enable(4),x.skinning&&a.enable(5),x.morphTargets&&a.enable(6),x.morphNormals&&a.enable(7),x.morphColors&&a.enable(8),x.premultipliedAlpha&&a.enable(9),x.shadowMapEnabled&&a.enable(10),x.doubleSided&&a.enable(11),x.flipSided&&a.enable(12),x.useDepthPacking&&a.enable(13),x.dithering&&a.enable(14),x.transmission&&a.enable(15),x.sheen&&a.enable(16),x.opaque&&a.enable(17),x.pointsUvs&&a.enable(18),x.decodeVideoTexture&&a.enable(19),x.decodeVideoTextureEmissive&&a.enable(20),x.alphaToCoverage&&a.enable(21),v.push(a.mask)}function M(v){let x=g[v.type],T;if(x){let R=Gn[x];T=wu.clone(R.uniforms)}else T=v.uniforms;return T}function C(v,x){let T;for(let R=0,A=h.length;R<A;R++){let L=h[R];if(L.cacheKey===x){T=L,++T.usedTimes;break}}return T===void 0&&(T=new lx(i,x,v,s),h.push(T)),T}function I(v){if(--v.usedTimes===0){let x=h.indexOf(v);h[x]=h[h.length-1],h.pop(),v.destroy()}}function b(v){c.remove(v)}function E(){c.dispose()}return{getParameters:m,getProgramCacheKey:p,getUniforms:M,acquireProgram:C,releaseProgram:I,releaseShaderCache:b,programs:h,dispose:E}}function dx(){let i=new WeakMap;function t(o){return i.has(o)}function e(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function r(o,a,c){i.get(o)[a]=c}function s(){i=new WeakMap}return{has:t,get:e,remove:n,update:r,dispose:s}}function fx(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.z!==t.z?i.z-t.z:i.id-t.id}function qu(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function Yu(){let i=[],t=0,e=[],n=[],r=[];function s(){t=0,e.length=0,n.length=0,r.length=0}function o(d,u,f,g,_,m){let p=i[t];return p===void 0?(p={id:d.id,object:d,geometry:u,material:f,groupOrder:g,renderOrder:d.renderOrder,z:_,group:m},i[t]=p):(p.id=d.id,p.object=d,p.geometry=u,p.material=f,p.groupOrder=g,p.renderOrder=d.renderOrder,p.z=_,p.group=m),t++,p}function a(d,u,f,g,_,m){let p=o(d,u,f,g,_,m);f.transmission>0?n.push(p):f.transparent===!0?r.push(p):e.push(p)}function c(d,u,f,g,_,m){let p=o(d,u,f,g,_,m);f.transmission>0?n.unshift(p):f.transparent===!0?r.unshift(p):e.unshift(p)}function l(d,u){e.length>1&&e.sort(d||fx),n.length>1&&n.sort(u||qu),r.length>1&&r.sort(u||qu)}function h(){for(let d=t,u=i.length;d<u;d++){let f=i[d];if(f.id===null)break;f.id=null,f.object=null,f.geometry=null,f.material=null,f.group=null}}return{opaque:e,transmissive:n,transparent:r,init:s,push:a,unshift:c,finish:h,sort:l}}function px(){let i=new WeakMap;function t(n,r){let s=i.get(n),o;return s===void 0?(o=new Yu,i.set(n,[o])):r>=s.length?(o=new Yu,s.push(o)):o=s[r],o}function e(){i=new WeakMap}return{get:t,dispose:e}}function mx(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new z,color:new gt};break;case"SpotLight":e={position:new z,direction:new z,color:new gt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new z,color:new gt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new z,skyColor:new gt,groundColor:new gt};break;case"RectAreaLight":e={color:new gt,position:new z,halfWidth:new z,halfHeight:new z};break}return i[t.id]=e,e}}}function gx(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new It};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new It};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new It,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var xx=0;function _x(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function vx(i){let t=new mx,e=gx(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)n.probe.push(new z);let r=new z,s=new me,o=new me;function a(l){let h=0,d=0,u=0;for(let v=0;v<9;v++)n.probe[v].set(0,0,0);let f=0,g=0,_=0,m=0,p=0,w=0,S=0,M=0,C=0,I=0,b=0;l.sort(_x);for(let v=0,x=l.length;v<x;v++){let T=l[v],R=T.color,A=T.intensity,L=T.distance,U=T.shadow&&T.shadow.map?T.shadow.map.texture:null;if(T.isAmbientLight)h+=R.r*A,d+=R.g*A,u+=R.b*A;else if(T.isLightProbe){for(let D=0;D<9;D++)n.probe[D].addScaledVector(T.sh.coefficients[D],A);b++}else if(T.isDirectionalLight){let D=t.get(T);if(D.color.copy(T.color).multiplyScalar(T.intensity),T.castShadow){let k=T.shadow,N=e.get(T);N.shadowIntensity=k.intensity,N.shadowBias=k.bias,N.shadowNormalBias=k.normalBias,N.shadowRadius=k.radius,N.shadowMapSize=k.mapSize,n.directionalShadow[f]=N,n.directionalShadowMap[f]=U,n.directionalShadowMatrix[f]=T.shadow.matrix,w++}n.directional[f]=D,f++}else if(T.isSpotLight){let D=t.get(T);D.position.setFromMatrixPosition(T.matrixWorld),D.color.copy(R).multiplyScalar(A),D.distance=L,D.coneCos=Math.cos(T.angle),D.penumbraCos=Math.cos(T.angle*(1-T.penumbra)),D.decay=T.decay,n.spot[_]=D;let k=T.shadow;if(T.map&&(n.spotLightMap[C]=T.map,C++,k.updateMatrices(T),T.castShadow&&I++),n.spotLightMatrix[_]=k.matrix,T.castShadow){let N=e.get(T);N.shadowIntensity=k.intensity,N.shadowBias=k.bias,N.shadowNormalBias=k.normalBias,N.shadowRadius=k.radius,N.shadowMapSize=k.mapSize,n.spotShadow[_]=N,n.spotShadowMap[_]=U,M++}_++}else if(T.isRectAreaLight){let D=t.get(T);D.color.copy(R).multiplyScalar(A),D.halfWidth.set(T.width*.5,0,0),D.halfHeight.set(0,T.height*.5,0),n.rectArea[m]=D,m++}else if(T.isPointLight){let D=t.get(T);if(D.color.copy(T.color).multiplyScalar(T.intensity),D.distance=T.distance,D.decay=T.decay,T.castShadow){let k=T.shadow,N=e.get(T);N.shadowIntensity=k.intensity,N.shadowBias=k.bias,N.shadowNormalBias=k.normalBias,N.shadowRadius=k.radius,N.shadowMapSize=k.mapSize,N.shadowCameraNear=k.camera.near,N.shadowCameraFar=k.camera.far,n.pointShadow[g]=N,n.pointShadowMap[g]=U,n.pointShadowMatrix[g]=T.shadow.matrix,S++}n.point[g]=D,g++}else if(T.isHemisphereLight){let D=t.get(T);D.skyColor.copy(T.color).multiplyScalar(A),D.groundColor.copy(T.groundColor).multiplyScalar(A),n.hemi[p]=D,p++}}m>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Tt.LTC_FLOAT_1,n.rectAreaLTC2=Tt.LTC_FLOAT_2):(n.rectAreaLTC1=Tt.LTC_HALF_1,n.rectAreaLTC2=Tt.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=d,n.ambient[2]=u;let E=n.hash;(E.directionalLength!==f||E.pointLength!==g||E.spotLength!==_||E.rectAreaLength!==m||E.hemiLength!==p||E.numDirectionalShadows!==w||E.numPointShadows!==S||E.numSpotShadows!==M||E.numSpotMaps!==C||E.numLightProbes!==b)&&(n.directional.length=f,n.spot.length=_,n.rectArea.length=m,n.point.length=g,n.hemi.length=p,n.directionalShadow.length=w,n.directionalShadowMap.length=w,n.pointShadow.length=S,n.pointShadowMap.length=S,n.spotShadow.length=M,n.spotShadowMap.length=M,n.directionalShadowMatrix.length=w,n.pointShadowMatrix.length=S,n.spotLightMatrix.length=M+C-I,n.spotLightMap.length=C,n.numSpotLightShadowsWithMaps=I,n.numLightProbes=b,E.directionalLength=f,E.pointLength=g,E.spotLength=_,E.rectAreaLength=m,E.hemiLength=p,E.numDirectionalShadows=w,E.numPointShadows=S,E.numSpotShadows=M,E.numSpotMaps=C,E.numLightProbes=b,n.version=xx++)}function c(l,h){let d=0,u=0,f=0,g=0,_=0,m=h.matrixWorldInverse;for(let p=0,w=l.length;p<w;p++){let S=l[p];if(S.isDirectionalLight){let M=n.directional[d];M.direction.setFromMatrixPosition(S.matrixWorld),r.setFromMatrixPosition(S.target.matrixWorld),M.direction.sub(r),M.direction.transformDirection(m),d++}else if(S.isSpotLight){let M=n.spot[f];M.position.setFromMatrixPosition(S.matrixWorld),M.position.applyMatrix4(m),M.direction.setFromMatrixPosition(S.matrixWorld),r.setFromMatrixPosition(S.target.matrixWorld),M.direction.sub(r),M.direction.transformDirection(m),f++}else if(S.isRectAreaLight){let M=n.rectArea[g];M.position.setFromMatrixPosition(S.matrixWorld),M.position.applyMatrix4(m),o.identity(),s.copy(S.matrixWorld),s.premultiply(m),o.extractRotation(s),M.halfWidth.set(S.width*.5,0,0),M.halfHeight.set(0,S.height*.5,0),M.halfWidth.applyMatrix4(o),M.halfHeight.applyMatrix4(o),g++}else if(S.isPointLight){let M=n.point[u];M.position.setFromMatrixPosition(S.matrixWorld),M.position.applyMatrix4(m),u++}else if(S.isHemisphereLight){let M=n.hemi[_];M.direction.setFromMatrixPosition(S.matrixWorld),M.direction.transformDirection(m),_++}}}return{setup:a,setupView:c,state:n}}function $u(i){let t=new vx(i),e=[],n=[];function r(h){l.camera=h,e.length=0,n.length=0}function s(h){e.push(h)}function o(h){n.push(h)}function a(){t.setup(e)}function c(h){t.setupView(e,h)}let l={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:r,state:l,setupLights:a,setupLightsView:c,pushLight:s,pushShadow:o}}function yx(i){let t=new WeakMap;function e(r,s=0){let o=t.get(r),a;return o===void 0?(a=new $u(i),t.set(r,[a])):s>=o.length?(a=new $u(i),o.push(a)):a=o[s],a}function n(){t=new WeakMap}return{get:e,dispose:n}}var Mx=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,bx=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function Sx(i,t,e){let n=new Ar,r=new It,s=new It,o=new be,a=new zo({depthPacking:du}),c=new Vo,l={},h=e.maxTextureSize,d={[Qn]:Oe,[Oe]:Qn,[Ee]:Ee},u=new mn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new It},radius:{value:4}},vertexShader:Mx,fragmentShader:bx}),f=u.clone();f.defines.HORIZONTAL_PASS=1;let g=new ee;g.setAttribute("position",new Te(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new We(g,u),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Yc;let p=this.type;this.render=function(I,b,E){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||I.length===0)return;let v=i.getRenderTarget(),x=i.getActiveCubeFace(),T=i.getActiveMipmapLevel(),R=i.state;R.setBlending(si),R.buffers.depth.getReversed()===!0?R.buffers.color.setClear(0,0,0,0):R.buffers.color.setClear(1,1,1,1),R.buffers.depth.setTest(!0),R.setScissorTest(!1);let A=p!==Vn&&this.type===Vn,L=p===Vn&&this.type!==Vn;for(let U=0,D=I.length;U<D;U++){let k=I[U],N=k.shadow;if(N===void 0){console.warn("THREE.WebGLShadowMap:",k,"has no shadow.");continue}if(N.autoUpdate===!1&&N.needsUpdate===!1)continue;r.copy(N.mapSize);let X=N.getFrameExtents();if(r.multiply(X),s.copy(N.mapSize),(r.x>h||r.y>h)&&(r.x>h&&(s.x=Math.floor(h/X.x),r.x=s.x*X.x,N.mapSize.x=s.x),r.y>h&&(s.y=Math.floor(h/X.y),r.y=s.y*X.y,N.mapSize.y=s.y)),N.map===null||A===!0||L===!0){let nt=this.type!==Vn?{minFilter:tn,magFilter:tn}:{};N.map!==null&&N.map.dispose(),N.map=new kn(r.x,r.y,nt),N.map.texture.name=k.name+".shadowMap",N.camera.updateProjectionMatrix()}i.setRenderTarget(N.map),i.clear();let et=N.getViewportCount();for(let nt=0;nt<et;nt++){let G=N.getViewport(nt);o.set(s.x*G.x,s.y*G.y,s.x*G.z,s.y*G.w),R.viewport(o),N.updateMatrices(k,nt),n=N.getFrustum(),M(b,E,N.camera,k,this.type)}N.isPointLightShadow!==!0&&this.type===Vn&&w(N,E),N.needsUpdate=!1}p=this.type,m.needsUpdate=!1,i.setRenderTarget(v,x,T)};function w(I,b){let E=t.update(_);u.defines.VSM_SAMPLES!==I.blurSamples&&(u.defines.VSM_SAMPLES=I.blurSamples,f.defines.VSM_SAMPLES=I.blurSamples,u.needsUpdate=!0,f.needsUpdate=!0),I.mapPass===null&&(I.mapPass=new kn(r.x,r.y)),u.uniforms.shadow_pass.value=I.map.texture,u.uniforms.resolution.value=I.mapSize,u.uniforms.radius.value=I.radius,i.setRenderTarget(I.mapPass),i.clear(),i.renderBufferDirect(b,null,E,u,_,null),f.uniforms.shadow_pass.value=I.mapPass.texture,f.uniforms.resolution.value=I.mapSize,f.uniforms.radius.value=I.radius,i.setRenderTarget(I.map),i.clear(),i.renderBufferDirect(b,null,E,f,_,null)}function S(I,b,E,v){let x=null,T=E.isPointLight===!0?I.customDistanceMaterial:I.customDepthMaterial;if(T!==void 0)x=T;else if(x=E.isPointLight===!0?c:a,i.localClippingEnabled&&b.clipShadows===!0&&Array.isArray(b.clippingPlanes)&&b.clippingPlanes.length!==0||b.displacementMap&&b.displacementScale!==0||b.alphaMap&&b.alphaTest>0||b.map&&b.alphaTest>0||b.alphaToCoverage===!0){let R=x.uuid,A=b.uuid,L=l[R];L===void 0&&(L={},l[R]=L);let U=L[A];U===void 0&&(U=x.clone(),L[A]=U,b.addEventListener("dispose",C)),x=U}if(x.visible=b.visible,x.wireframe=b.wireframe,v===Vn?x.side=b.shadowSide!==null?b.shadowSide:b.side:x.side=b.shadowSide!==null?b.shadowSide:d[b.side],x.alphaMap=b.alphaMap,x.alphaTest=b.alphaToCoverage===!0?.5:b.alphaTest,x.map=b.map,x.clipShadows=b.clipShadows,x.clippingPlanes=b.clippingPlanes,x.clipIntersection=b.clipIntersection,x.displacementMap=b.displacementMap,x.displacementScale=b.displacementScale,x.displacementBias=b.displacementBias,x.wireframeLinewidth=b.wireframeLinewidth,x.linewidth=b.linewidth,E.isPointLight===!0&&x.isMeshDistanceMaterial===!0){let R=i.properties.get(x);R.light=E}return x}function M(I,b,E,v,x){if(I.visible===!1)return;if(I.layers.test(b.layers)&&(I.isMesh||I.isLine||I.isPoints)&&(I.castShadow||I.receiveShadow&&x===Vn)&&(!I.frustumCulled||n.intersectsObject(I))){I.modelViewMatrix.multiplyMatrices(E.matrixWorldInverse,I.matrixWorld);let A=t.update(I),L=I.material;if(Array.isArray(L)){let U=A.groups;for(let D=0,k=U.length;D<k;D++){let N=U[D],X=L[N.materialIndex];if(X&&X.visible){let et=S(I,X,v,x);I.onBeforeShadow(i,I,b,E,A,et,N),i.renderBufferDirect(E,null,A,et,I,N),I.onAfterShadow(i,I,b,E,A,et,N)}}}else if(L.visible){let U=S(I,L,v,x);I.onBeforeShadow(i,I,b,E,A,U,null),i.renderBufferDirect(E,null,A,U,I,null),I.onAfterShadow(i,I,b,E,A,U,null)}}let R=I.children;for(let A=0,L=R.length;A<L;A++)M(R[A],b,E,v,x)}function C(I){I.target.removeEventListener("dispose",C);for(let E in l){let v=l[E],x=I.target.uuid;x in v&&(v[x].dispose(),delete v[x])}}}var wx={[Qo]:ta,[ea]:ra,[na]:sa,[Oi]:ia,[ta]:Qo,[ra]:ea,[sa]:na,[ia]:Oi};function Tx(i,t){function e(){let W=!1,pt=new be,vt=null,At=new be(0,0,0,0);return{setMask:function(ft){vt!==ft&&!W&&(i.colorMask(ft,ft,ft,ft),vt=ft)},setLocked:function(ft){W=ft},setClear:function(ft,at,Ft,Zt,pe){pe===!0&&(ft*=Zt,at*=Zt,Ft*=Zt),pt.set(ft,at,Ft,Zt),At.equals(pt)===!1&&(i.clearColor(ft,at,Ft,Zt),At.copy(pt))},reset:function(){W=!1,vt=null,At.set(-1,0,0,0)}}}function n(){let W=!1,pt=!1,vt=null,At=null,ft=null;return{setReversed:function(at){if(pt!==at){let Ft=t.get("EXT_clip_control");at?Ft.clipControlEXT(Ft.LOWER_LEFT_EXT,Ft.ZERO_TO_ONE_EXT):Ft.clipControlEXT(Ft.LOWER_LEFT_EXT,Ft.NEGATIVE_ONE_TO_ONE_EXT),pt=at;let Zt=ft;ft=null,this.setClear(Zt)}},getReversed:function(){return pt},setTest:function(at){at?q(i.DEPTH_TEST):it(i.DEPTH_TEST)},setMask:function(at){vt!==at&&!W&&(i.depthMask(at),vt=at)},setFunc:function(at){if(pt&&(at=wx[at]),At!==at){switch(at){case Qo:i.depthFunc(i.NEVER);break;case ta:i.depthFunc(i.ALWAYS);break;case ea:i.depthFunc(i.LESS);break;case Oi:i.depthFunc(i.LEQUAL);break;case na:i.depthFunc(i.EQUAL);break;case ia:i.depthFunc(i.GEQUAL);break;case ra:i.depthFunc(i.GREATER);break;case sa:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}At=at}},setLocked:function(at){W=at},setClear:function(at){ft!==at&&(pt&&(at=1-at),i.clearDepth(at),ft=at)},reset:function(){W=!1,vt=null,At=null,ft=null,pt=!1}}}function r(){let W=!1,pt=null,vt=null,At=null,ft=null,at=null,Ft=null,Zt=null,pe=null;return{setTest:function(le){W||(le?q(i.STENCIL_TEST):it(i.STENCIL_TEST))},setMask:function(le){pt!==le&&!W&&(i.stencilMask(le),pt=le)},setFunc:function(le,qn,Bn){(vt!==le||At!==qn||ft!==Bn)&&(i.stencilFunc(le,qn,Bn),vt=le,At=qn,ft=Bn)},setOp:function(le,qn,Bn){(at!==le||Ft!==qn||Zt!==Bn)&&(i.stencilOp(le,qn,Bn),at=le,Ft=qn,Zt=Bn)},setLocked:function(le){W=le},setClear:function(le){pe!==le&&(i.clearStencil(le),pe=le)},reset:function(){W=!1,pt=null,vt=null,At=null,ft=null,at=null,Ft=null,Zt=null,pe=null}}}let s=new e,o=new n,a=new r,c=new WeakMap,l=new WeakMap,h={},d={},u=new WeakMap,f=[],g=null,_=!1,m=null,p=null,w=null,S=null,M=null,C=null,I=null,b=new gt(0,0,0),E=0,v=!1,x=null,T=null,R=null,A=null,L=null,U=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),D=!1,k=0,N=i.getParameter(i.VERSION);N.indexOf("WebGL")!==-1?(k=parseFloat(/^WebGL (\d)/.exec(N)[1]),D=k>=1):N.indexOf("OpenGL ES")!==-1&&(k=parseFloat(/^OpenGL ES (\d)/.exec(N)[1]),D=k>=2);let X=null,et={},nt=i.getParameter(i.SCISSOR_BOX),G=i.getParameter(i.VIEWPORT),H=new be().fromArray(nt),rt=new be().fromArray(G);function j(W,pt,vt,At){let ft=new Uint8Array(4),at=i.createTexture();i.bindTexture(W,at),i.texParameteri(W,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(W,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Ft=0;Ft<vt;Ft++)W===i.TEXTURE_3D||W===i.TEXTURE_2D_ARRAY?i.texImage3D(pt,0,i.RGBA,1,1,At,0,i.RGBA,i.UNSIGNED_BYTE,ft):i.texImage2D(pt+Ft,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,ft);return at}let V={};V[i.TEXTURE_2D]=j(i.TEXTURE_2D,i.TEXTURE_2D,1),V[i.TEXTURE_CUBE_MAP]=j(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),V[i.TEXTURE_2D_ARRAY]=j(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),V[i.TEXTURE_3D]=j(i.TEXTURE_3D,i.TEXTURE_3D,1,1),s.setClear(0,0,0,1),o.setClear(1),a.setClear(0),q(i.DEPTH_TEST),o.setFunc(Oi),dt(!1),_t(qc),q(i.CULL_FACE),Gt(si);function q(W){h[W]!==!0&&(i.enable(W),h[W]=!0)}function it(W){h[W]!==!1&&(i.disable(W),h[W]=!1)}function ct(W,pt){return d[W]!==pt?(i.bindFramebuffer(W,pt),d[W]=pt,W===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=pt),W===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=pt),!0):!1}function st(W,pt){let vt=f,At=!1;if(W){vt=u.get(pt),vt===void 0&&(vt=[],u.set(pt,vt));let ft=W.textures;if(vt.length!==ft.length||vt[0]!==i.COLOR_ATTACHMENT0){for(let at=0,Ft=ft.length;at<Ft;at++)vt[at]=i.COLOR_ATTACHMENT0+at;vt.length=ft.length,At=!0}}else vt[0]!==i.BACK&&(vt[0]=i.BACK,At=!0);At&&i.drawBuffers(vt)}function ot(W){return g!==W?(i.useProgram(W),g=W,!0):!1}let Vt={[Mi]:i.FUNC_ADD,[Oh]:i.FUNC_SUBTRACT,[kh]:i.FUNC_REVERSE_SUBTRACT};Vt[zh]=i.MIN,Vt[Vh]=i.MAX;let O={[Hh]:i.ZERO,[Gh]:i.ONE,[Wh]:i.SRC_COLOR,[So]:i.SRC_ALPHA,[Jh]:i.SRC_ALPHA_SATURATE,[$h]:i.DST_COLOR,[qh]:i.DST_ALPHA,[Xh]:i.ONE_MINUS_SRC_COLOR,[wo]:i.ONE_MINUS_SRC_ALPHA,[Zh]:i.ONE_MINUS_DST_COLOR,[Yh]:i.ONE_MINUS_DST_ALPHA,[Kh]:i.CONSTANT_COLOR,[jh]:i.ONE_MINUS_CONSTANT_COLOR,[Qh]:i.CONSTANT_ALPHA,[tu]:i.ONE_MINUS_CONSTANT_ALPHA};function Gt(W,pt,vt,At,ft,at,Ft,Zt,pe,le){if(W===si){_===!0&&(it(i.BLEND),_=!1);return}if(_===!1&&(q(i.BLEND),_=!0),W!==Bh){if(W!==m||le!==v){if((p!==Mi||M!==Mi)&&(i.blendEquation(i.FUNC_ADD),p=Mi,M=Mi),le)switch(W){case Bi:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case $c:i.blendFunc(i.ONE,i.ONE);break;case Zc:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Jc:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:console.error("THREE.WebGLState: Invalid blending: ",W);break}else switch(W){case Bi:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case $c:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case Zc:console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Jc:console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:console.error("THREE.WebGLState: Invalid blending: ",W);break}w=null,S=null,C=null,I=null,b.set(0,0,0),E=0,m=W,v=le}return}ft=ft||pt,at=at||vt,Ft=Ft||At,(pt!==p||ft!==M)&&(i.blendEquationSeparate(Vt[pt],Vt[ft]),p=pt,M=ft),(vt!==w||At!==S||at!==C||Ft!==I)&&(i.blendFuncSeparate(O[vt],O[At],O[at],O[Ft]),w=vt,S=At,C=at,I=Ft),(Zt.equals(b)===!1||pe!==E)&&(i.blendColor(Zt.r,Zt.g,Zt.b,pe),b.copy(Zt),E=pe),m=W,v=!1}function xt(W,pt){W.side===Ee?it(i.CULL_FACE):q(i.CULL_FACE);let vt=W.side===Oe;pt&&(vt=!vt),dt(vt),W.blending===Bi&&W.transparent===!1?Gt(si):Gt(W.blending,W.blendEquation,W.blendSrc,W.blendDst,W.blendEquationAlpha,W.blendSrcAlpha,W.blendDstAlpha,W.blendColor,W.blendAlpha,W.premultipliedAlpha),o.setFunc(W.depthFunc),o.setTest(W.depthTest),o.setMask(W.depthWrite),s.setMask(W.colorWrite);let At=W.stencilWrite;a.setTest(At),At&&(a.setMask(W.stencilWriteMask),a.setFunc(W.stencilFunc,W.stencilRef,W.stencilFuncMask),a.setOp(W.stencilFail,W.stencilZFail,W.stencilZPass)),lt(W.polygonOffset,W.polygonOffsetFactor,W.polygonOffsetUnits),W.alphaToCoverage===!0?q(i.SAMPLE_ALPHA_TO_COVERAGE):it(i.SAMPLE_ALPHA_TO_COVERAGE)}function dt(W){x!==W&&(W?i.frontFace(i.CW):i.frontFace(i.CCW),x=W)}function _t(W){W!==Nh?(q(i.CULL_FACE),W!==T&&(W===qc?i.cullFace(i.BACK):W===Fh?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):it(i.CULL_FACE),T=W}function Xt(W){W!==R&&(D&&i.lineWidth(W),R=W)}function lt(W,pt,vt){W?(q(i.POLYGON_OFFSET_FILL),(A!==pt||L!==vt)&&(i.polygonOffset(pt,vt),A=pt,L=vt)):it(i.POLYGON_OFFSET_FILL)}function Mt(W){W?q(i.SCISSOR_TEST):it(i.SCISSOR_TEST)}function Wt(W){W===void 0&&(W=i.TEXTURE0+U-1),X!==W&&(i.activeTexture(W),X=W)}function Pt(W,pt,vt){vt===void 0&&(X===null?vt=i.TEXTURE0+U-1:vt=X);let At=et[vt];At===void 0&&(At={type:void 0,texture:void 0},et[vt]=At),(At.type!==W||At.texture!==pt)&&(X!==vt&&(i.activeTexture(vt),X=vt),i.bindTexture(W,pt||V[W]),At.type=W,At.texture=pt)}function F(){let W=et[X];W!==void 0&&W.type!==void 0&&(i.bindTexture(W.type,null),W.type=void 0,W.texture=void 0)}function y(){try{i.compressedTexImage2D(...arguments)}catch(W){console.error("THREE.WebGLState:",W)}}function B(){try{i.compressedTexImage3D(...arguments)}catch(W){console.error("THREE.WebGLState:",W)}}function Y(){try{i.texSubImage2D(...arguments)}catch(W){console.error("THREE.WebGLState:",W)}}function J(){try{i.texSubImage3D(...arguments)}catch(W){console.error("THREE.WebGLState:",W)}}function K(){try{i.compressedTexSubImage2D(...arguments)}catch(W){console.error("THREE.WebGLState:",W)}}function St(){try{i.compressedTexSubImage3D(...arguments)}catch(W){console.error("THREE.WebGLState:",W)}}function ht(){try{i.texStorage2D(...arguments)}catch(W){console.error("THREE.WebGLState:",W)}}function Ct(){try{i.texStorage3D(...arguments)}catch(W){console.error("THREE.WebGLState:",W)}}function Lt(){try{i.texImage2D(...arguments)}catch(W){console.error("THREE.WebGLState:",W)}}function ut(){try{i.texImage3D(...arguments)}catch(W){console.error("THREE.WebGLState:",W)}}function bt(W){H.equals(W)===!1&&(i.scissor(W.x,W.y,W.z,W.w),H.copy(W))}function Bt(W){rt.equals(W)===!1&&(i.viewport(W.x,W.y,W.z,W.w),rt.copy(W))}function Dt(W,pt){let vt=l.get(pt);vt===void 0&&(vt=new WeakMap,l.set(pt,vt));let At=vt.get(W);At===void 0&&(At=i.getUniformBlockIndex(pt,W.name),vt.set(W,At))}function wt(W,pt){let At=l.get(pt).get(W);c.get(pt)!==At&&(i.uniformBlockBinding(pt,At,W.__bindingPointIndex),c.set(pt,At))}function $t(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),h={},X=null,et={},d={},u=new WeakMap,f=[],g=null,_=!1,m=null,p=null,w=null,S=null,M=null,C=null,I=null,b=new gt(0,0,0),E=0,v=!1,x=null,T=null,R=null,A=null,L=null,H.set(0,0,i.canvas.width,i.canvas.height),rt.set(0,0,i.canvas.width,i.canvas.height),s.reset(),o.reset(),a.reset()}return{buffers:{color:s,depth:o,stencil:a},enable:q,disable:it,bindFramebuffer:ct,drawBuffers:st,useProgram:ot,setBlending:Gt,setMaterial:xt,setFlipSided:dt,setCullFace:_t,setLineWidth:Xt,setPolygonOffset:lt,setScissorTest:Mt,activeTexture:Wt,bindTexture:Pt,unbindTexture:F,compressedTexImage2D:y,compressedTexImage3D:B,texImage2D:Lt,texImage3D:ut,updateUBOMapping:Dt,uniformBlockBinding:wt,texStorage2D:ht,texStorage3D:Ct,texSubImage2D:Y,texSubImage3D:J,compressedTexSubImage2D:K,compressedTexSubImage3D:St,scissor:bt,viewport:Bt,reset:$t}}function Ex(i,t,e,n,r,s,o){let a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new It,h=new WeakMap,d,u=new WeakMap,f=!1;try{f=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(F,y){return f?new OffscreenCanvas(F,y):Mr("canvas")}function _(F,y,B){let Y=1,J=Pt(F);if((J.width>B||J.height>B)&&(Y=B/Math.max(J.width,J.height)),Y<1)if(typeof HTMLImageElement<"u"&&F instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&F instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&F instanceof ImageBitmap||typeof VideoFrame<"u"&&F instanceof VideoFrame){let K=Math.floor(Y*J.width),St=Math.floor(Y*J.height);d===void 0&&(d=g(K,St));let ht=y?g(K,St):d;return ht.width=K,ht.height=St,ht.getContext("2d").drawImage(F,0,0,K,St),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+J.width+"x"+J.height+") to ("+K+"x"+St+")."),ht}else return"data"in F&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+J.width+"x"+J.height+")."),F;return F}function m(F){return F.generateMipmaps}function p(F){i.generateMipmap(F)}function w(F){return F.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:F.isWebGL3DRenderTarget?i.TEXTURE_3D:F.isWebGLArrayRenderTarget||F.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function S(F,y,B,Y,J=!1){if(F!==null){if(i[F]!==void 0)return i[F];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+F+"'")}let K=y;if(y===i.RED&&(B===i.FLOAT&&(K=i.R32F),B===i.HALF_FLOAT&&(K=i.R16F),B===i.UNSIGNED_BYTE&&(K=i.R8)),y===i.RED_INTEGER&&(B===i.UNSIGNED_BYTE&&(K=i.R8UI),B===i.UNSIGNED_SHORT&&(K=i.R16UI),B===i.UNSIGNED_INT&&(K=i.R32UI),B===i.BYTE&&(K=i.R8I),B===i.SHORT&&(K=i.R16I),B===i.INT&&(K=i.R32I)),y===i.RG&&(B===i.FLOAT&&(K=i.RG32F),B===i.HALF_FLOAT&&(K=i.RG16F),B===i.UNSIGNED_BYTE&&(K=i.RG8)),y===i.RG_INTEGER&&(B===i.UNSIGNED_BYTE&&(K=i.RG8UI),B===i.UNSIGNED_SHORT&&(K=i.RG16UI),B===i.UNSIGNED_INT&&(K=i.RG32UI),B===i.BYTE&&(K=i.RG8I),B===i.SHORT&&(K=i.RG16I),B===i.INT&&(K=i.RG32I)),y===i.RGB_INTEGER&&(B===i.UNSIGNED_BYTE&&(K=i.RGB8UI),B===i.UNSIGNED_SHORT&&(K=i.RGB16UI),B===i.UNSIGNED_INT&&(K=i.RGB32UI),B===i.BYTE&&(K=i.RGB8I),B===i.SHORT&&(K=i.RGB16I),B===i.INT&&(K=i.RGB32I)),y===i.RGBA_INTEGER&&(B===i.UNSIGNED_BYTE&&(K=i.RGBA8UI),B===i.UNSIGNED_SHORT&&(K=i.RGBA16UI),B===i.UNSIGNED_INT&&(K=i.RGBA32UI),B===i.BYTE&&(K=i.RGBA8I),B===i.SHORT&&(K=i.RGBA16I),B===i.INT&&(K=i.RGBA32I)),y===i.RGB&&(B===i.UNSIGNED_INT_5_9_9_9_REV&&(K=i.RGB9_E5),B===i.UNSIGNED_INT_10F_11F_11F_REV&&(K=i.R11F_G11F_B10F)),y===i.RGBA){let St=J?cs:se.getTransfer(Y);B===i.FLOAT&&(K=i.RGBA32F),B===i.HALF_FLOAT&&(K=i.RGBA16F),B===i.UNSIGNED_BYTE&&(K=St===he?i.SRGB8_ALPHA8:i.RGBA8),B===i.UNSIGNED_SHORT_4_4_4_4&&(K=i.RGBA4),B===i.UNSIGNED_SHORT_5_5_5_1&&(K=i.RGB5_A1)}return(K===i.R16F||K===i.R32F||K===i.RG16F||K===i.RG32F||K===i.RGBA16F||K===i.RGBA32F)&&t.get("EXT_color_buffer_float"),K}function M(F,y){let B;return F?y===null||y===Ai||y===Dr?B=i.DEPTH24_STENCIL8:y===Nn?B=i.DEPTH32F_STENCIL8:y===Pr&&(B=i.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):y===null||y===Ai||y===Dr?B=i.DEPTH_COMPONENT24:y===Nn?B=i.DEPTH_COMPONENT32F:y===Pr&&(B=i.DEPTH_COMPONENT16),B}function C(F,y){return m(F)===!0||F.isFramebufferTexture&&F.minFilter!==tn&&F.minFilter!==fn?Math.log2(Math.max(y.width,y.height))+1:F.mipmaps!==void 0&&F.mipmaps.length>0?F.mipmaps.length:F.isCompressedTexture&&Array.isArray(F.image)?y.mipmaps.length:1}function I(F){let y=F.target;y.removeEventListener("dispose",I),E(y),y.isVideoTexture&&h.delete(y)}function b(F){let y=F.target;y.removeEventListener("dispose",b),x(y)}function E(F){let y=n.get(F);if(y.__webglInit===void 0)return;let B=F.source,Y=u.get(B);if(Y){let J=Y[y.__cacheKey];J.usedTimes--,J.usedTimes===0&&v(F),Object.keys(Y).length===0&&u.delete(B)}n.remove(F)}function v(F){let y=n.get(F);i.deleteTexture(y.__webglTexture);let B=F.source,Y=u.get(B);delete Y[y.__cacheKey],o.memory.textures--}function x(F){let y=n.get(F);if(F.depthTexture&&(F.depthTexture.dispose(),n.remove(F.depthTexture)),F.isWebGLCubeRenderTarget)for(let Y=0;Y<6;Y++){if(Array.isArray(y.__webglFramebuffer[Y]))for(let J=0;J<y.__webglFramebuffer[Y].length;J++)i.deleteFramebuffer(y.__webglFramebuffer[Y][J]);else i.deleteFramebuffer(y.__webglFramebuffer[Y]);y.__webglDepthbuffer&&i.deleteRenderbuffer(y.__webglDepthbuffer[Y])}else{if(Array.isArray(y.__webglFramebuffer))for(let Y=0;Y<y.__webglFramebuffer.length;Y++)i.deleteFramebuffer(y.__webglFramebuffer[Y]);else i.deleteFramebuffer(y.__webglFramebuffer);if(y.__webglDepthbuffer&&i.deleteRenderbuffer(y.__webglDepthbuffer),y.__webglMultisampledFramebuffer&&i.deleteFramebuffer(y.__webglMultisampledFramebuffer),y.__webglColorRenderbuffer)for(let Y=0;Y<y.__webglColorRenderbuffer.length;Y++)y.__webglColorRenderbuffer[Y]&&i.deleteRenderbuffer(y.__webglColorRenderbuffer[Y]);y.__webglDepthRenderbuffer&&i.deleteRenderbuffer(y.__webglDepthRenderbuffer)}let B=F.textures;for(let Y=0,J=B.length;Y<J;Y++){let K=n.get(B[Y]);K.__webglTexture&&(i.deleteTexture(K.__webglTexture),o.memory.textures--),n.remove(B[Y])}n.remove(F)}let T=0;function R(){T=0}function A(){let F=T;return F>=r.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+F+" texture units while this GPU supports only "+r.maxTextures),T+=1,F}function L(F){let y=[];return y.push(F.wrapS),y.push(F.wrapT),y.push(F.wrapR||0),y.push(F.magFilter),y.push(F.minFilter),y.push(F.anisotropy),y.push(F.internalFormat),y.push(F.format),y.push(F.type),y.push(F.generateMipmaps),y.push(F.premultiplyAlpha),y.push(F.flipY),y.push(F.unpackAlignment),y.push(F.colorSpace),y.join()}function U(F,y){let B=n.get(F);if(F.isVideoTexture&&Mt(F),F.isRenderTargetTexture===!1&&F.isExternalTexture!==!0&&F.version>0&&B.__version!==F.version){let Y=F.image;if(Y===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(Y.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{V(B,F,y);return}}else F.isExternalTexture&&(B.__webglTexture=F.sourceTexture?F.sourceTexture:null);e.bindTexture(i.TEXTURE_2D,B.__webglTexture,i.TEXTURE0+y)}function D(F,y){let B=n.get(F);if(F.isRenderTargetTexture===!1&&F.version>0&&B.__version!==F.version){V(B,F,y);return}e.bindTexture(i.TEXTURE_2D_ARRAY,B.__webglTexture,i.TEXTURE0+y)}function k(F,y){let B=n.get(F);if(F.isRenderTargetTexture===!1&&F.version>0&&B.__version!==F.version){V(B,F,y);return}e.bindTexture(i.TEXTURE_3D,B.__webglTexture,i.TEXTURE0+y)}function N(F,y){let B=n.get(F);if(F.version>0&&B.__version!==F.version){q(B,F,y);return}e.bindTexture(i.TEXTURE_CUBE_MAP,B.__webglTexture,i.TEXTURE0+y)}let X={[bi]:i.REPEAT,[yi]:i.CLAMP_TO_EDGE,[To]:i.MIRRORED_REPEAT},et={[tn]:i.NEAREST,[hu]:i.NEAREST_MIPMAP_NEAREST,[Fs]:i.NEAREST_MIPMAP_LINEAR,[fn]:i.LINEAR,[ca]:i.LINEAR_MIPMAP_NEAREST,[Hn]:i.LINEAR_MIPMAP_LINEAR},nt={[pu]:i.NEVER,[yu]:i.ALWAYS,[mu]:i.LESS,[sl]:i.LEQUAL,[gu]:i.EQUAL,[vu]:i.GEQUAL,[xu]:i.GREATER,[_u]:i.NOTEQUAL};function G(F,y){if(y.type===Nn&&t.has("OES_texture_float_linear")===!1&&(y.magFilter===fn||y.magFilter===ca||y.magFilter===Fs||y.magFilter===Hn||y.minFilter===fn||y.minFilter===ca||y.minFilter===Fs||y.minFilter===Hn)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(F,i.TEXTURE_WRAP_S,X[y.wrapS]),i.texParameteri(F,i.TEXTURE_WRAP_T,X[y.wrapT]),(F===i.TEXTURE_3D||F===i.TEXTURE_2D_ARRAY)&&i.texParameteri(F,i.TEXTURE_WRAP_R,X[y.wrapR]),i.texParameteri(F,i.TEXTURE_MAG_FILTER,et[y.magFilter]),i.texParameteri(F,i.TEXTURE_MIN_FILTER,et[y.minFilter]),y.compareFunction&&(i.texParameteri(F,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(F,i.TEXTURE_COMPARE_FUNC,nt[y.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(y.magFilter===tn||y.minFilter!==Fs&&y.minFilter!==Hn||y.type===Nn&&t.has("OES_texture_float_linear")===!1)return;if(y.anisotropy>1||n.get(y).__currentAnisotropy){let B=t.get("EXT_texture_filter_anisotropic");i.texParameterf(F,B.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(y.anisotropy,r.getMaxAnisotropy())),n.get(y).__currentAnisotropy=y.anisotropy}}}function H(F,y){let B=!1;F.__webglInit===void 0&&(F.__webglInit=!0,y.addEventListener("dispose",I));let Y=y.source,J=u.get(Y);J===void 0&&(J={},u.set(Y,J));let K=L(y);if(K!==F.__cacheKey){J[K]===void 0&&(J[K]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,B=!0),J[K].usedTimes++;let St=J[F.__cacheKey];St!==void 0&&(J[F.__cacheKey].usedTimes--,St.usedTimes===0&&v(y)),F.__cacheKey=K,F.__webglTexture=J[K].texture}return B}function rt(F,y,B){return Math.floor(Math.floor(F/B)/y)}function j(F,y,B,Y){let K=F.updateRanges;if(K.length===0)e.texSubImage2D(i.TEXTURE_2D,0,0,0,y.width,y.height,B,Y,y.data);else{K.sort((ut,bt)=>ut.start-bt.start);let St=0;for(let ut=1;ut<K.length;ut++){let bt=K[St],Bt=K[ut],Dt=bt.start+bt.count,wt=rt(Bt.start,y.width,4),$t=rt(bt.start,y.width,4);Bt.start<=Dt+1&&wt===$t&&rt(Bt.start+Bt.count-1,y.width,4)===wt?bt.count=Math.max(bt.count,Bt.start+Bt.count-bt.start):(++St,K[St]=Bt)}K.length=St+1;let ht=i.getParameter(i.UNPACK_ROW_LENGTH),Ct=i.getParameter(i.UNPACK_SKIP_PIXELS),Lt=i.getParameter(i.UNPACK_SKIP_ROWS);i.pixelStorei(i.UNPACK_ROW_LENGTH,y.width);for(let ut=0,bt=K.length;ut<bt;ut++){let Bt=K[ut],Dt=Math.floor(Bt.start/4),wt=Math.ceil(Bt.count/4),$t=Dt%y.width,W=Math.floor(Dt/y.width),pt=wt,vt=1;i.pixelStorei(i.UNPACK_SKIP_PIXELS,$t),i.pixelStorei(i.UNPACK_SKIP_ROWS,W),e.texSubImage2D(i.TEXTURE_2D,0,$t,W,pt,vt,B,Y,y.data)}F.clearUpdateRanges(),i.pixelStorei(i.UNPACK_ROW_LENGTH,ht),i.pixelStorei(i.UNPACK_SKIP_PIXELS,Ct),i.pixelStorei(i.UNPACK_SKIP_ROWS,Lt)}}function V(F,y,B){let Y=i.TEXTURE_2D;(y.isDataArrayTexture||y.isCompressedArrayTexture)&&(Y=i.TEXTURE_2D_ARRAY),y.isData3DTexture&&(Y=i.TEXTURE_3D);let J=H(F,y),K=y.source;e.bindTexture(Y,F.__webglTexture,i.TEXTURE0+B);let St=n.get(K);if(K.version!==St.__version||J===!0){e.activeTexture(i.TEXTURE0+B);let ht=se.getPrimaries(se.workingColorSpace),Ct=y.colorSpace===ai?null:se.getPrimaries(y.colorSpace),Lt=y.colorSpace===ai||ht===Ct?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,y.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,y.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Lt);let ut=_(y.image,!1,r.maxTextureSize);ut=Wt(y,ut);let bt=s.convert(y.format,y.colorSpace),Bt=s.convert(y.type),Dt=S(y.internalFormat,bt,Bt,y.colorSpace,y.isVideoTexture);G(Y,y);let wt,$t=y.mipmaps,W=y.isVideoTexture!==!0,pt=St.__version===void 0||J===!0,vt=K.dataReady,At=C(y,ut);if(y.isDepthTexture)Dt=M(y.format===Ur,y.type),pt&&(W?e.texStorage2D(i.TEXTURE_2D,1,Dt,ut.width,ut.height):e.texImage2D(i.TEXTURE_2D,0,Dt,ut.width,ut.height,0,bt,Bt,null));else if(y.isDataTexture)if($t.length>0){W&&pt&&e.texStorage2D(i.TEXTURE_2D,At,Dt,$t[0].width,$t[0].height);for(let ft=0,at=$t.length;ft<at;ft++)wt=$t[ft],W?vt&&e.texSubImage2D(i.TEXTURE_2D,ft,0,0,wt.width,wt.height,bt,Bt,wt.data):e.texImage2D(i.TEXTURE_2D,ft,Dt,wt.width,wt.height,0,bt,Bt,wt.data);y.generateMipmaps=!1}else W?(pt&&e.texStorage2D(i.TEXTURE_2D,At,Dt,ut.width,ut.height),vt&&j(y,ut,bt,Bt)):e.texImage2D(i.TEXTURE_2D,0,Dt,ut.width,ut.height,0,bt,Bt,ut.data);else if(y.isCompressedTexture)if(y.isCompressedArrayTexture){W&&pt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,At,Dt,$t[0].width,$t[0].height,ut.depth);for(let ft=0,at=$t.length;ft<at;ft++)if(wt=$t[ft],y.format!==en)if(bt!==null)if(W){if(vt)if(y.layerUpdates.size>0){let Ft=fl(wt.width,wt.height,y.format,y.type);for(let Zt of y.layerUpdates){let pe=wt.data.subarray(Zt*Ft/wt.data.BYTES_PER_ELEMENT,(Zt+1)*Ft/wt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,ft,0,0,Zt,wt.width,wt.height,1,bt,pe)}y.clearLayerUpdates()}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,ft,0,0,0,wt.width,wt.height,ut.depth,bt,wt.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,ft,Dt,wt.width,wt.height,ut.depth,0,wt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else W?vt&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,ft,0,0,0,wt.width,wt.height,ut.depth,bt,Bt,wt.data):e.texImage3D(i.TEXTURE_2D_ARRAY,ft,Dt,wt.width,wt.height,ut.depth,0,bt,Bt,wt.data)}else{W&&pt&&e.texStorage2D(i.TEXTURE_2D,At,Dt,$t[0].width,$t[0].height);for(let ft=0,at=$t.length;ft<at;ft++)wt=$t[ft],y.format!==en?bt!==null?W?vt&&e.compressedTexSubImage2D(i.TEXTURE_2D,ft,0,0,wt.width,wt.height,bt,wt.data):e.compressedTexImage2D(i.TEXTURE_2D,ft,Dt,wt.width,wt.height,0,wt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):W?vt&&e.texSubImage2D(i.TEXTURE_2D,ft,0,0,wt.width,wt.height,bt,Bt,wt.data):e.texImage2D(i.TEXTURE_2D,ft,Dt,wt.width,wt.height,0,bt,Bt,wt.data)}else if(y.isDataArrayTexture)if(W){if(pt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,At,Dt,ut.width,ut.height,ut.depth),vt)if(y.layerUpdates.size>0){let ft=fl(ut.width,ut.height,y.format,y.type);for(let at of y.layerUpdates){let Ft=ut.data.subarray(at*ft/ut.data.BYTES_PER_ELEMENT,(at+1)*ft/ut.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,at,ut.width,ut.height,1,bt,Bt,Ft)}y.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,ut.width,ut.height,ut.depth,bt,Bt,ut.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,Dt,ut.width,ut.height,ut.depth,0,bt,Bt,ut.data);else if(y.isData3DTexture)W?(pt&&e.texStorage3D(i.TEXTURE_3D,At,Dt,ut.width,ut.height,ut.depth),vt&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,ut.width,ut.height,ut.depth,bt,Bt,ut.data)):e.texImage3D(i.TEXTURE_3D,0,Dt,ut.width,ut.height,ut.depth,0,bt,Bt,ut.data);else if(y.isFramebufferTexture){if(pt)if(W)e.texStorage2D(i.TEXTURE_2D,At,Dt,ut.width,ut.height);else{let ft=ut.width,at=ut.height;for(let Ft=0;Ft<At;Ft++)e.texImage2D(i.TEXTURE_2D,Ft,Dt,ft,at,0,bt,Bt,null),ft>>=1,at>>=1}}else if($t.length>0){if(W&&pt){let ft=Pt($t[0]);e.texStorage2D(i.TEXTURE_2D,At,Dt,ft.width,ft.height)}for(let ft=0,at=$t.length;ft<at;ft++)wt=$t[ft],W?vt&&e.texSubImage2D(i.TEXTURE_2D,ft,0,0,bt,Bt,wt):e.texImage2D(i.TEXTURE_2D,ft,Dt,bt,Bt,wt);y.generateMipmaps=!1}else if(W){if(pt){let ft=Pt(ut);e.texStorage2D(i.TEXTURE_2D,At,Dt,ft.width,ft.height)}vt&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,bt,Bt,ut)}else e.texImage2D(i.TEXTURE_2D,0,Dt,bt,Bt,ut);m(y)&&p(Y),St.__version=K.version,y.onUpdate&&y.onUpdate(y)}F.__version=y.version}function q(F,y,B){if(y.image.length!==6)return;let Y=H(F,y),J=y.source;e.bindTexture(i.TEXTURE_CUBE_MAP,F.__webglTexture,i.TEXTURE0+B);let K=n.get(J);if(J.version!==K.__version||Y===!0){e.activeTexture(i.TEXTURE0+B);let St=se.getPrimaries(se.workingColorSpace),ht=y.colorSpace===ai?null:se.getPrimaries(y.colorSpace),Ct=y.colorSpace===ai||St===ht?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,y.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,y.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ct);let Lt=y.isCompressedTexture||y.image[0].isCompressedTexture,ut=y.image[0]&&y.image[0].isDataTexture,bt=[];for(let at=0;at<6;at++)!Lt&&!ut?bt[at]=_(y.image[at],!0,r.maxCubemapSize):bt[at]=ut?y.image[at].image:y.image[at],bt[at]=Wt(y,bt[at]);let Bt=bt[0],Dt=s.convert(y.format,y.colorSpace),wt=s.convert(y.type),$t=S(y.internalFormat,Dt,wt,y.colorSpace),W=y.isVideoTexture!==!0,pt=K.__version===void 0||Y===!0,vt=J.dataReady,At=C(y,Bt);G(i.TEXTURE_CUBE_MAP,y);let ft;if(Lt){W&&pt&&e.texStorage2D(i.TEXTURE_CUBE_MAP,At,$t,Bt.width,Bt.height);for(let at=0;at<6;at++){ft=bt[at].mipmaps;for(let Ft=0;Ft<ft.length;Ft++){let Zt=ft[Ft];y.format!==en?Dt!==null?W?vt&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+at,Ft,0,0,Zt.width,Zt.height,Dt,Zt.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+at,Ft,$t,Zt.width,Zt.height,0,Zt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):W?vt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+at,Ft,0,0,Zt.width,Zt.height,Dt,wt,Zt.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+at,Ft,$t,Zt.width,Zt.height,0,Dt,wt,Zt.data)}}}else{if(ft=y.mipmaps,W&&pt){ft.length>0&&At++;let at=Pt(bt[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,At,$t,at.width,at.height)}for(let at=0;at<6;at++)if(ut){W?vt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+at,0,0,0,bt[at].width,bt[at].height,Dt,wt,bt[at].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+at,0,$t,bt[at].width,bt[at].height,0,Dt,wt,bt[at].data);for(let Ft=0;Ft<ft.length;Ft++){let pe=ft[Ft].image[at].image;W?vt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+at,Ft+1,0,0,pe.width,pe.height,Dt,wt,pe.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+at,Ft+1,$t,pe.width,pe.height,0,Dt,wt,pe.data)}}else{W?vt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+at,0,0,0,Dt,wt,bt[at]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+at,0,$t,Dt,wt,bt[at]);for(let Ft=0;Ft<ft.length;Ft++){let Zt=ft[Ft];W?vt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+at,Ft+1,0,0,Dt,wt,Zt.image[at]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+at,Ft+1,$t,Dt,wt,Zt.image[at])}}}m(y)&&p(i.TEXTURE_CUBE_MAP),K.__version=J.version,y.onUpdate&&y.onUpdate(y)}F.__version=y.version}function it(F,y,B,Y,J,K){let St=s.convert(B.format,B.colorSpace),ht=s.convert(B.type),Ct=S(B.internalFormat,St,ht,B.colorSpace),Lt=n.get(y),ut=n.get(B);if(ut.__renderTarget=y,!Lt.__hasExternalTextures){let bt=Math.max(1,y.width>>K),Bt=Math.max(1,y.height>>K);J===i.TEXTURE_3D||J===i.TEXTURE_2D_ARRAY?e.texImage3D(J,K,Ct,bt,Bt,y.depth,0,St,ht,null):e.texImage2D(J,K,Ct,bt,Bt,0,St,ht,null)}e.bindFramebuffer(i.FRAMEBUFFER,F),lt(y)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Y,J,ut.__webglTexture,0,Xt(y)):(J===i.TEXTURE_2D||J>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&J<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,Y,J,ut.__webglTexture,K),e.bindFramebuffer(i.FRAMEBUFFER,null)}function ct(F,y,B){if(i.bindRenderbuffer(i.RENDERBUFFER,F),y.depthBuffer){let Y=y.depthTexture,J=Y&&Y.isDepthTexture?Y.type:null,K=M(y.stencilBuffer,J),St=y.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ht=Xt(y);lt(y)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ht,K,y.width,y.height):B?i.renderbufferStorageMultisample(i.RENDERBUFFER,ht,K,y.width,y.height):i.renderbufferStorage(i.RENDERBUFFER,K,y.width,y.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,St,i.RENDERBUFFER,F)}else{let Y=y.textures;for(let J=0;J<Y.length;J++){let K=Y[J],St=s.convert(K.format,K.colorSpace),ht=s.convert(K.type),Ct=S(K.internalFormat,St,ht,K.colorSpace),Lt=Xt(y);B&&lt(y)===!1?i.renderbufferStorageMultisample(i.RENDERBUFFER,Lt,Ct,y.width,y.height):lt(y)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Lt,Ct,y.width,y.height):i.renderbufferStorage(i.RENDERBUFFER,Ct,y.width,y.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function st(F,y){if(y&&y.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(i.FRAMEBUFFER,F),!(y.depthTexture&&y.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let Y=n.get(y.depthTexture);Y.__renderTarget=y,(!Y.__webglTexture||y.depthTexture.image.width!==y.width||y.depthTexture.image.height!==y.height)&&(y.depthTexture.image.width=y.width,y.depthTexture.image.height=y.height,y.depthTexture.needsUpdate=!0),U(y.depthTexture,0);let J=Y.__webglTexture,K=Xt(y);if(y.depthTexture.format===vr)lt(y)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,J,0,K):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,J,0);else if(y.depthTexture.format===Ur)lt(y)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,J,0,K):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,J,0);else throw new Error("Unknown depthTexture format")}function ot(F){let y=n.get(F),B=F.isWebGLCubeRenderTarget===!0;if(y.__boundDepthTexture!==F.depthTexture){let Y=F.depthTexture;if(y.__depthDisposeCallback&&y.__depthDisposeCallback(),Y){let J=()=>{delete y.__boundDepthTexture,delete y.__depthDisposeCallback,Y.removeEventListener("dispose",J)};Y.addEventListener("dispose",J),y.__depthDisposeCallback=J}y.__boundDepthTexture=Y}if(F.depthTexture&&!y.__autoAllocateDepthBuffer){if(B)throw new Error("target.depthTexture not supported in Cube render targets");let Y=F.texture.mipmaps;Y&&Y.length>0?st(y.__webglFramebuffer[0],F):st(y.__webglFramebuffer,F)}else if(B){y.__webglDepthbuffer=[];for(let Y=0;Y<6;Y++)if(e.bindFramebuffer(i.FRAMEBUFFER,y.__webglFramebuffer[Y]),y.__webglDepthbuffer[Y]===void 0)y.__webglDepthbuffer[Y]=i.createRenderbuffer(),ct(y.__webglDepthbuffer[Y],F,!1);else{let J=F.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,K=y.__webglDepthbuffer[Y];i.bindRenderbuffer(i.RENDERBUFFER,K),i.framebufferRenderbuffer(i.FRAMEBUFFER,J,i.RENDERBUFFER,K)}}else{let Y=F.texture.mipmaps;if(Y&&Y.length>0?e.bindFramebuffer(i.FRAMEBUFFER,y.__webglFramebuffer[0]):e.bindFramebuffer(i.FRAMEBUFFER,y.__webglFramebuffer),y.__webglDepthbuffer===void 0)y.__webglDepthbuffer=i.createRenderbuffer(),ct(y.__webglDepthbuffer,F,!1);else{let J=F.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,K=y.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,K),i.framebufferRenderbuffer(i.FRAMEBUFFER,J,i.RENDERBUFFER,K)}}e.bindFramebuffer(i.FRAMEBUFFER,null)}function Vt(F,y,B){let Y=n.get(F);y!==void 0&&it(Y.__webglFramebuffer,F,F.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),B!==void 0&&ot(F)}function O(F){let y=F.texture,B=n.get(F),Y=n.get(y);F.addEventListener("dispose",b);let J=F.textures,K=F.isWebGLCubeRenderTarget===!0,St=J.length>1;if(St||(Y.__webglTexture===void 0&&(Y.__webglTexture=i.createTexture()),Y.__version=y.version,o.memory.textures++),K){B.__webglFramebuffer=[];for(let ht=0;ht<6;ht++)if(y.mipmaps&&y.mipmaps.length>0){B.__webglFramebuffer[ht]=[];for(let Ct=0;Ct<y.mipmaps.length;Ct++)B.__webglFramebuffer[ht][Ct]=i.createFramebuffer()}else B.__webglFramebuffer[ht]=i.createFramebuffer()}else{if(y.mipmaps&&y.mipmaps.length>0){B.__webglFramebuffer=[];for(let ht=0;ht<y.mipmaps.length;ht++)B.__webglFramebuffer[ht]=i.createFramebuffer()}else B.__webglFramebuffer=i.createFramebuffer();if(St)for(let ht=0,Ct=J.length;ht<Ct;ht++){let Lt=n.get(J[ht]);Lt.__webglTexture===void 0&&(Lt.__webglTexture=i.createTexture(),o.memory.textures++)}if(F.samples>0&&lt(F)===!1){B.__webglMultisampledFramebuffer=i.createFramebuffer(),B.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,B.__webglMultisampledFramebuffer);for(let ht=0;ht<J.length;ht++){let Ct=J[ht];B.__webglColorRenderbuffer[ht]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,B.__webglColorRenderbuffer[ht]);let Lt=s.convert(Ct.format,Ct.colorSpace),ut=s.convert(Ct.type),bt=S(Ct.internalFormat,Lt,ut,Ct.colorSpace,F.isXRRenderTarget===!0),Bt=Xt(F);i.renderbufferStorageMultisample(i.RENDERBUFFER,Bt,bt,F.width,F.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ht,i.RENDERBUFFER,B.__webglColorRenderbuffer[ht])}i.bindRenderbuffer(i.RENDERBUFFER,null),F.depthBuffer&&(B.__webglDepthRenderbuffer=i.createRenderbuffer(),ct(B.__webglDepthRenderbuffer,F,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(K){e.bindTexture(i.TEXTURE_CUBE_MAP,Y.__webglTexture),G(i.TEXTURE_CUBE_MAP,y);for(let ht=0;ht<6;ht++)if(y.mipmaps&&y.mipmaps.length>0)for(let Ct=0;Ct<y.mipmaps.length;Ct++)it(B.__webglFramebuffer[ht][Ct],F,y,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ht,Ct);else it(B.__webglFramebuffer[ht],F,y,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ht,0);m(y)&&p(i.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(St){for(let ht=0,Ct=J.length;ht<Ct;ht++){let Lt=J[ht],ut=n.get(Lt),bt=i.TEXTURE_2D;(F.isWebGL3DRenderTarget||F.isWebGLArrayRenderTarget)&&(bt=F.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(bt,ut.__webglTexture),G(bt,Lt),it(B.__webglFramebuffer,F,Lt,i.COLOR_ATTACHMENT0+ht,bt,0),m(Lt)&&p(bt)}e.unbindTexture()}else{let ht=i.TEXTURE_2D;if((F.isWebGL3DRenderTarget||F.isWebGLArrayRenderTarget)&&(ht=F.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(ht,Y.__webglTexture),G(ht,y),y.mipmaps&&y.mipmaps.length>0)for(let Ct=0;Ct<y.mipmaps.length;Ct++)it(B.__webglFramebuffer[Ct],F,y,i.COLOR_ATTACHMENT0,ht,Ct);else it(B.__webglFramebuffer,F,y,i.COLOR_ATTACHMENT0,ht,0);m(y)&&p(ht),e.unbindTexture()}F.depthBuffer&&ot(F)}function Gt(F){let y=F.textures;for(let B=0,Y=y.length;B<Y;B++){let J=y[B];if(m(J)){let K=w(F),St=n.get(J).__webglTexture;e.bindTexture(K,St),p(K),e.unbindTexture()}}}let xt=[],dt=[];function _t(F){if(F.samples>0){if(lt(F)===!1){let y=F.textures,B=F.width,Y=F.height,J=i.COLOR_BUFFER_BIT,K=F.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,St=n.get(F),ht=y.length>1;if(ht)for(let Lt=0;Lt<y.length;Lt++)e.bindFramebuffer(i.FRAMEBUFFER,St.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Lt,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,St.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Lt,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,St.__webglMultisampledFramebuffer);let Ct=F.texture.mipmaps;Ct&&Ct.length>0?e.bindFramebuffer(i.DRAW_FRAMEBUFFER,St.__webglFramebuffer[0]):e.bindFramebuffer(i.DRAW_FRAMEBUFFER,St.__webglFramebuffer);for(let Lt=0;Lt<y.length;Lt++){if(F.resolveDepthBuffer&&(F.depthBuffer&&(J|=i.DEPTH_BUFFER_BIT),F.stencilBuffer&&F.resolveStencilBuffer&&(J|=i.STENCIL_BUFFER_BIT)),ht){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,St.__webglColorRenderbuffer[Lt]);let ut=n.get(y[Lt]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,ut,0)}i.blitFramebuffer(0,0,B,Y,0,0,B,Y,J,i.NEAREST),c===!0&&(xt.length=0,dt.length=0,xt.push(i.COLOR_ATTACHMENT0+Lt),F.depthBuffer&&F.resolveDepthBuffer===!1&&(xt.push(K),dt.push(K),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,dt)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,xt))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),ht)for(let Lt=0;Lt<y.length;Lt++){e.bindFramebuffer(i.FRAMEBUFFER,St.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Lt,i.RENDERBUFFER,St.__webglColorRenderbuffer[Lt]);let ut=n.get(y[Lt]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,St.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Lt,i.TEXTURE_2D,ut,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,St.__webglMultisampledFramebuffer)}else if(F.depthBuffer&&F.resolveDepthBuffer===!1&&c){let y=F.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[y])}}}function Xt(F){return Math.min(r.maxSamples,F.samples)}function lt(F){let y=n.get(F);return F.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&y.__useRenderToTexture!==!1}function Mt(F){let y=o.render.frame;h.get(F)!==y&&(h.set(F,y),F.update())}function Wt(F,y){let B=F.colorSpace,Y=F.format,J=F.type;return F.isCompressedTexture===!0||F.isVideoTexture===!0||B!==ki&&B!==ai&&(se.getTransfer(B)===he?(Y!==en||J!==Un)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",B)),y}function Pt(F){return typeof HTMLImageElement<"u"&&F instanceof HTMLImageElement?(l.width=F.naturalWidth||F.width,l.height=F.naturalHeight||F.height):typeof VideoFrame<"u"&&F instanceof VideoFrame?(l.width=F.displayWidth,l.height=F.displayHeight):(l.width=F.width,l.height=F.height),l}this.allocateTextureUnit=A,this.resetTextureUnits=R,this.setTexture2D=U,this.setTexture2DArray=D,this.setTexture3D=k,this.setTextureCube=N,this.rebindTextures=Vt,this.setupRenderTarget=O,this.updateRenderTargetMipmap=Gt,this.updateMultisampleRenderTarget=_t,this.setupDepthRenderbuffer=ot,this.setupFrameBufferTexture=it,this.useMultisampledRTT=lt}function Ax(i,t){function e(n,r=ai){let s,o=se.getTransfer(r);if(n===Un)return i.UNSIGNED_BYTE;if(n===ha)return i.UNSIGNED_SHORT_4_4_4_4;if(n===ua)return i.UNSIGNED_SHORT_5_5_5_1;if(n===tl)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===el)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===jc)return i.BYTE;if(n===Qc)return i.SHORT;if(n===Pr)return i.UNSIGNED_SHORT;if(n===la)return i.INT;if(n===Ai)return i.UNSIGNED_INT;if(n===Nn)return i.FLOAT;if(n===Lr)return i.HALF_FLOAT;if(n===nl)return i.ALPHA;if(n===il)return i.RGB;if(n===en)return i.RGBA;if(n===vr)return i.DEPTH_COMPONENT;if(n===Ur)return i.DEPTH_STENCIL;if(n===da)return i.RED;if(n===fa)return i.RED_INTEGER;if(n===rl)return i.RG;if(n===pa)return i.RG_INTEGER;if(n===ma)return i.RGBA_INTEGER;if(n===Bs||n===Os||n===ks||n===zs)if(o===he)if(s=t.get("WEBGL_compressed_texture_s3tc_srgb"),s!==null){if(n===Bs)return s.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Os)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===ks)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===zs)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(s=t.get("WEBGL_compressed_texture_s3tc"),s!==null){if(n===Bs)return s.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Os)return s.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===ks)return s.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===zs)return s.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===ga||n===xa||n===_a||n===va)if(s=t.get("WEBGL_compressed_texture_pvrtc"),s!==null){if(n===ga)return s.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===xa)return s.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===_a)return s.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===va)return s.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===ya||n===Ma||n===ba)if(s=t.get("WEBGL_compressed_texture_etc"),s!==null){if(n===ya||n===Ma)return o===he?s.COMPRESSED_SRGB8_ETC2:s.COMPRESSED_RGB8_ETC2;if(n===ba)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:s.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===Sa||n===wa||n===Ta||n===Ea||n===Aa||n===Ca||n===Ra||n===Ia||n===Pa||n===La||n===Da||n===Ua||n===Na||n===Fa)if(s=t.get("WEBGL_compressed_texture_astc"),s!==null){if(n===Sa)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:s.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===wa)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:s.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Ta)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:s.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Ea)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:s.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Aa)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:s.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Ca)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:s.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Ra)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:s.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Ia)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:s.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Pa)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:s.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===La)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:s.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Da)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:s.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Ua)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:s.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Na)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:s.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Fa)return o===he?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:s.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Ba||n===Oa||n===ka)if(s=t.get("EXT_texture_compression_bptc"),s!==null){if(n===Ba)return o===he?s.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:s.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Oa)return s.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===ka)return s.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===za||n===Va||n===Ha||n===Ga)if(s=t.get("EXT_texture_compression_rgtc"),s!==null){if(n===za)return s.COMPRESSED_RED_RGTC1_EXT;if(n===Va)return s.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Ha)return s.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Ga)return s.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Dr?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var Cx=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Rx=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,El=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new bs(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new mn({vertexShader:Cx,fragmentShader:Rx,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new We(new ri(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Al=class extends ti{constructor(t,e){super();let n=this,r=null,s=1,o=null,a="local-floor",c=1,l=null,h=null,d=null,u=null,f=null,g=null,_=typeof XRWebGLBinding<"u",m=new El,p={},w=e.getContextAttributes(),S=null,M=null,C=[],I=[],b=new It,E=null,v=new He;v.viewport=new be;let x=new He;x.viewport=new be;let T=[v,x],R=new Ko,A=null,L=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(V){let q=C[V];return q===void 0&&(q=new wr,C[V]=q),q.getTargetRaySpace()},this.getControllerGrip=function(V){let q=C[V];return q===void 0&&(q=new wr,C[V]=q),q.getGripSpace()},this.getHand=function(V){let q=C[V];return q===void 0&&(q=new wr,C[V]=q),q.getHandSpace()};function U(V){let q=I.indexOf(V.inputSource);if(q===-1)return;let it=C[q];it!==void 0&&(it.update(V.inputSource,V.frame,l||o),it.dispatchEvent({type:V.type,data:V.inputSource}))}function D(){r.removeEventListener("select",U),r.removeEventListener("selectstart",U),r.removeEventListener("selectend",U),r.removeEventListener("squeeze",U),r.removeEventListener("squeezestart",U),r.removeEventListener("squeezeend",U),r.removeEventListener("end",D),r.removeEventListener("inputsourceschange",k);for(let V=0;V<C.length;V++){let q=I[V];q!==null&&(I[V]=null,C[V].disconnect(q))}A=null,L=null,m.reset();for(let V in p)delete p[V];t.setRenderTarget(S),f=null,u=null,d=null,r=null,M=null,j.stop(),n.isPresenting=!1,t.setPixelRatio(E),t.setSize(b.width,b.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(V){s=V,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(V){a=V,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||o},this.setReferenceSpace=function(V){l=V},this.getBaseLayer=function(){return u!==null?u:f},this.getBinding=function(){return d===null&&_&&(d=new XRWebGLBinding(r,e)),d},this.getFrame=function(){return g},this.getSession=function(){return r},this.setSession=async function(V){if(r=V,r!==null){if(S=t.getRenderTarget(),r.addEventListener("select",U),r.addEventListener("selectstart",U),r.addEventListener("selectend",U),r.addEventListener("squeeze",U),r.addEventListener("squeezestart",U),r.addEventListener("squeezeend",U),r.addEventListener("end",D),r.addEventListener("inputsourceschange",k),w.xrCompatible!==!0&&await e.makeXRCompatible(),E=t.getPixelRatio(),t.getSize(b),_&&"createProjectionLayer"in XRWebGLBinding.prototype){let it=null,ct=null,st=null;w.depth&&(st=w.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,it=w.stencil?Ur:vr,ct=w.stencil?Dr:Ai);let ot={colorFormat:e.RGBA8,depthFormat:st,scaleFactor:s};d=this.getBinding(),u=d.createProjectionLayer(ot),r.updateRenderState({layers:[u]}),t.setPixelRatio(1),t.setSize(u.textureWidth,u.textureHeight,!1),M=new kn(u.textureWidth,u.textureHeight,{format:en,type:Un,depthTexture:new Ms(u.textureWidth,u.textureHeight,ct,void 0,void 0,void 0,void 0,void 0,void 0,it),stencilBuffer:w.stencil,colorSpace:t.outputColorSpace,samples:w.antialias?4:0,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1})}else{let it={antialias:w.antialias,alpha:!0,depth:w.depth,stencil:w.stencil,framebufferScaleFactor:s};f=new XRWebGLLayer(r,e,it),r.updateRenderState({baseLayer:f}),t.setPixelRatio(1),t.setSize(f.framebufferWidth,f.framebufferHeight,!1),M=new kn(f.framebufferWidth,f.framebufferHeight,{format:en,type:Un,colorSpace:t.outputColorSpace,stencilBuffer:w.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1})}M.isXRRenderTarget=!0,this.setFoveation(c),l=null,o=await r.requestReferenceSpace(a),j.setContext(r),j.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function k(V){for(let q=0;q<V.removed.length;q++){let it=V.removed[q],ct=I.indexOf(it);ct>=0&&(I[ct]=null,C[ct].disconnect(it))}for(let q=0;q<V.added.length;q++){let it=V.added[q],ct=I.indexOf(it);if(ct===-1){for(let ot=0;ot<C.length;ot++)if(ot>=I.length){I.push(it),ct=ot;break}else if(I[ot]===null){I[ot]=it,ct=ot;break}if(ct===-1)break}let st=C[ct];st&&st.connect(it)}}let N=new z,X=new z;function et(V,q,it){N.setFromMatrixPosition(q.matrixWorld),X.setFromMatrixPosition(it.matrixWorld);let ct=N.distanceTo(X),st=q.projectionMatrix.elements,ot=it.projectionMatrix.elements,Vt=st[14]/(st[10]-1),O=st[14]/(st[10]+1),Gt=(st[9]+1)/st[5],xt=(st[9]-1)/st[5],dt=(st[8]-1)/st[0],_t=(ot[8]+1)/ot[0],Xt=Vt*dt,lt=Vt*_t,Mt=ct/(-dt+_t),Wt=Mt*-dt;if(q.matrixWorld.decompose(V.position,V.quaternion,V.scale),V.translateX(Wt),V.translateZ(Mt),V.matrixWorld.compose(V.position,V.quaternion,V.scale),V.matrixWorldInverse.copy(V.matrixWorld).invert(),st[10]===-1)V.projectionMatrix.copy(q.projectionMatrix),V.projectionMatrixInverse.copy(q.projectionMatrixInverse);else{let Pt=Vt+Mt,F=O+Mt,y=Xt-Wt,B=lt+(ct-Wt),Y=Gt*O/F*Pt,J=xt*O/F*Pt;V.projectionMatrix.makePerspective(y,B,Y,J,Pt,F),V.projectionMatrixInverse.copy(V.projectionMatrix).invert()}}function nt(V,q){q===null?V.matrixWorld.copy(V.matrix):V.matrixWorld.multiplyMatrices(q.matrixWorld,V.matrix),V.matrixWorldInverse.copy(V.matrixWorld).invert()}this.updateCamera=function(V){if(r===null)return;let q=V.near,it=V.far;m.texture!==null&&(m.depthNear>0&&(q=m.depthNear),m.depthFar>0&&(it=m.depthFar)),R.near=x.near=v.near=q,R.far=x.far=v.far=it,(A!==R.near||L!==R.far)&&(r.updateRenderState({depthNear:R.near,depthFar:R.far}),A=R.near,L=R.far),R.layers.mask=V.layers.mask|6,v.layers.mask=R.layers.mask&3,x.layers.mask=R.layers.mask&5;let ct=V.parent,st=R.cameras;nt(R,ct);for(let ot=0;ot<st.length;ot++)nt(st[ot],ct);st.length===2?et(R,v,x):R.projectionMatrix.copy(v.projectionMatrix),G(V,R,ct)};function G(V,q,it){it===null?V.matrix.copy(q.matrixWorld):(V.matrix.copy(it.matrixWorld),V.matrix.invert(),V.matrix.multiply(q.matrixWorld)),V.matrix.decompose(V.position,V.quaternion,V.scale),V.updateMatrixWorld(!0),V.projectionMatrix.copy(q.projectionMatrix),V.projectionMatrixInverse.copy(q.projectionMatrixInverse),V.isPerspectiveCamera&&(V.fov=yr*2*Math.atan(1/V.projectionMatrix.elements[5]),V.zoom=1)}this.getCamera=function(){return R},this.getFoveation=function(){if(!(u===null&&f===null))return c},this.setFoveation=function(V){c=V,u!==null&&(u.fixedFoveation=V),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=V)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(R)},this.getCameraTexture=function(V){return p[V]};let H=null;function rt(V,q){if(h=q.getViewerPose(l||o),g=q,h!==null){let it=h.views;f!==null&&(t.setRenderTargetFramebuffer(M,f.framebuffer),t.setRenderTarget(M));let ct=!1;it.length!==R.cameras.length&&(R.cameras.length=0,ct=!0);for(let O=0;O<it.length;O++){let Gt=it[O],xt=null;if(f!==null)xt=f.getViewport(Gt);else{let _t=d.getViewSubImage(u,Gt);xt=_t.viewport,O===0&&(t.setRenderTargetTextures(M,_t.colorTexture,_t.depthStencilTexture),t.setRenderTarget(M))}let dt=T[O];dt===void 0&&(dt=new He,dt.layers.enable(O),dt.viewport=new be,T[O]=dt),dt.matrix.fromArray(Gt.transform.matrix),dt.matrix.decompose(dt.position,dt.quaternion,dt.scale),dt.projectionMatrix.fromArray(Gt.projectionMatrix),dt.projectionMatrixInverse.copy(dt.projectionMatrix).invert(),dt.viewport.set(xt.x,xt.y,xt.width,xt.height),O===0&&(R.matrix.copy(dt.matrix),R.matrix.decompose(R.position,R.quaternion,R.scale)),ct===!0&&R.cameras.push(dt)}let st=r.enabledFeatures;if(st&&st.includes("depth-sensing")&&r.depthUsage=="gpu-optimized"&&_){d=n.getBinding();let O=d.getDepthInformation(it[0]);O&&O.isValid&&O.texture&&m.init(O,r.renderState)}if(st&&st.includes("camera-access")&&_){t.state.unbindTexture(),d=n.getBinding();for(let O=0;O<it.length;O++){let Gt=it[O].camera;if(Gt){let xt=p[Gt];xt||(xt=new bs,p[Gt]=xt);let dt=d.getCameraImage(Gt);xt.sourceTexture=dt}}}}for(let it=0;it<C.length;it++){let ct=I[it],st=C[it];ct!==null&&st!==void 0&&st.update(ct,q,l||o)}H&&H(V,q),q.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:q}),g=null}let j=new Zu;j.setAnimationLoop(rt),this.setAnimationLoop=function(V){H=V},this.dispose=function(){}}},Zi=new pn,Ix=new me;function Px(i,t){function e(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function n(m,p){p.color.getRGB(m.fogColor.value,ll(i)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function r(m,p,w,S,M){p.isMeshBasicMaterial||p.isMeshLambertMaterial?s(m,p):p.isMeshToonMaterial?(s(m,p),d(m,p)):p.isMeshPhongMaterial?(s(m,p),h(m,p)):p.isMeshStandardMaterial?(s(m,p),u(m,p),p.isMeshPhysicalMaterial&&f(m,p,M)):p.isMeshMatcapMaterial?(s(m,p),g(m,p)):p.isMeshDepthMaterial?s(m,p):p.isMeshDistanceMaterial?(s(m,p),_(m,p)):p.isMeshNormalMaterial?s(m,p):p.isLineBasicMaterial?(o(m,p),p.isLineDashedMaterial&&a(m,p)):p.isPointsMaterial?c(m,p,w,S):p.isSpriteMaterial?l(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function s(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,e(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===Oe&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,e(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===Oe&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,e(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,e(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,e(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);let w=t.get(p),S=w.envMap,M=w.envMapRotation;S&&(m.envMap.value=S,Zi.copy(M),Zi.x*=-1,Zi.y*=-1,Zi.z*=-1,S.isCubeTexture&&S.isRenderTargetTexture===!1&&(Zi.y*=-1,Zi.z*=-1),m.envMapRotation.value.setFromMatrix4(Ix.makeRotationFromEuler(Zi)),m.flipEnvMap.value=S.isCubeTexture&&S.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,e(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,e(p.aoMap,m.aoMapTransform))}function o(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform))}function a(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function c(m,p,w,S){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*w,m.scale.value=S*.5,p.map&&(m.map.value=p.map,e(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function l(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function h(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function d(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function u(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,e(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,e(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function f(m,p,w){m.ior.value=p.ior,p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,e(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,e(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,e(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,e(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,e(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Oe&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=p.iridescenceThicknessRange[1],p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,e(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,e(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=w.texture,m.transmissionSamplerSize.value.set(w.width,w.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,e(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,e(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,e(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,e(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,e(p.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,p){p.matcap&&(m.matcap.value=p.matcap)}function _(m,p){let w=t.get(p).light;m.referencePosition.value.setFromMatrixPosition(w.matrixWorld),m.nearDistance.value=w.shadow.camera.near,m.farDistance.value=w.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:r}}function Lx(i,t,e,n){let r={},s={},o=[],a=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function c(w,S){let M=S.program;n.uniformBlockBinding(w,M)}function l(w,S){let M=r[w.id];M===void 0&&(g(w),M=h(w),r[w.id]=M,w.addEventListener("dispose",m));let C=S.program;n.updateUBOMapping(w,C);let I=t.render.frame;s[w.id]!==I&&(u(w),s[w.id]=I)}function h(w){let S=d();w.__bindingPointIndex=S;let M=i.createBuffer(),C=w.__size,I=w.usage;return i.bindBuffer(i.UNIFORM_BUFFER,M),i.bufferData(i.UNIFORM_BUFFER,C,I),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,S,M),M}function d(){for(let w=0;w<a;w++)if(o.indexOf(w)===-1)return o.push(w),w;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function u(w){let S=r[w.id],M=w.uniforms,C=w.__cache;i.bindBuffer(i.UNIFORM_BUFFER,S);for(let I=0,b=M.length;I<b;I++){let E=Array.isArray(M[I])?M[I]:[M[I]];for(let v=0,x=E.length;v<x;v++){let T=E[v];if(f(T,I,v,C)===!0){let R=T.__offset,A=Array.isArray(T.value)?T.value:[T.value],L=0;for(let U=0;U<A.length;U++){let D=A[U],k=_(D);typeof D=="number"||typeof D=="boolean"?(T.__data[0]=D,i.bufferSubData(i.UNIFORM_BUFFER,R+L,T.__data)):D.isMatrix3?(T.__data[0]=D.elements[0],T.__data[1]=D.elements[1],T.__data[2]=D.elements[2],T.__data[3]=0,T.__data[4]=D.elements[3],T.__data[5]=D.elements[4],T.__data[6]=D.elements[5],T.__data[7]=0,T.__data[8]=D.elements[6],T.__data[9]=D.elements[7],T.__data[10]=D.elements[8],T.__data[11]=0):(D.toArray(T.__data,L),L+=k.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,R,T.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function f(w,S,M,C){let I=w.value,b=S+"_"+M;if(C[b]===void 0)return typeof I=="number"||typeof I=="boolean"?C[b]=I:C[b]=I.clone(),!0;{let E=C[b];if(typeof I=="number"||typeof I=="boolean"){if(E!==I)return C[b]=I,!0}else if(E.equals(I)===!1)return E.copy(I),!0}return!1}function g(w){let S=w.uniforms,M=0,C=16;for(let b=0,E=S.length;b<E;b++){let v=Array.isArray(S[b])?S[b]:[S[b]];for(let x=0,T=v.length;x<T;x++){let R=v[x],A=Array.isArray(R.value)?R.value:[R.value];for(let L=0,U=A.length;L<U;L++){let D=A[L],k=_(D),N=M%C,X=N%k.boundary,et=N+X;M+=X,et!==0&&C-et<k.storage&&(M+=C-et),R.__data=new Float32Array(k.storage/Float32Array.BYTES_PER_ELEMENT),R.__offset=M,M+=k.storage}}}let I=M%C;return I>0&&(M+=C-I),w.__size=M,w.__cache={},this}function _(w){let S={boundary:0,storage:0};return typeof w=="number"||typeof w=="boolean"?(S.boundary=4,S.storage=4):w.isVector2?(S.boundary=8,S.storage=8):w.isVector3||w.isColor?(S.boundary=16,S.storage=12):w.isVector4?(S.boundary=16,S.storage=16):w.isMatrix3?(S.boundary=48,S.storage=48):w.isMatrix4?(S.boundary=64,S.storage=64):w.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",w),S}function m(w){let S=w.target;S.removeEventListener("dispose",m);let M=o.indexOf(S.__bindingPointIndex);o.splice(M,1),i.deleteBuffer(r[S.id]),delete r[S.id],delete s[S.id]}function p(){for(let w in r)i.deleteBuffer(r[w]);o=[],r={},s={}}return{bind:c,update:l,dispose:p}}var Za=class{constructor(t={}){let{canvas:e=Mu(),context:n=null,depth:r=!0,stencil:s=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reversedDepthBuffer:u=!1}=t;this.isWebGLRenderer=!0;let f;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");f=n.getContextAttributes().alpha}else f=o;let g=new Uint32Array(4),_=new Int32Array(4),m=null,p=null,w=[],S=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=oi,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let M=this,C=!1;this._outputColorSpace=Ie;let I=0,b=0,E=null,v=-1,x=null,T=new be,R=new be,A=null,L=new gt(0),U=0,D=e.width,k=e.height,N=1,X=null,et=null,nt=new be(0,0,D,k),G=new be(0,0,D,k),H=!1,rt=new Ar,j=!1,V=!1,q=new me,it=new z,ct=new be,st={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ot=!1;function Vt(){return E===null?N:1}let O=n;function Gt(P,$){return e.getContext(P,$)}try{let P={alpha:!0,depth:r,stencil:s,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"180"}`),e.addEventListener("webglcontextlost",vt,!1),e.addEventListener("webglcontextrestored",At,!1),e.addEventListener("webglcontextcreationerror",ft,!1),O===null){let $="webgl2";if(O=Gt($,P),O===null)throw Gt($)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(P){throw console.error("THREE.WebGLRenderer: "+P.message),P}let xt,dt,_t,Xt,lt,Mt,Wt,Pt,F,y,B,Y,J,K,St,ht,Ct,Lt,ut,bt,Bt,Dt,wt,$t;function W(){xt=new J0(O),xt.init(),Dt=new Ax(O,xt),dt=new G0(O,xt,t,Dt),_t=new Tx(O,xt),dt.reversedDepthBuffer&&u&&_t.buffers.depth.setReversed(!0),Xt=new Q0(O),lt=new dx,Mt=new Ex(O,xt,_t,lt,dt,Dt,Xt),Wt=new X0(M),Pt=new Z0(M),F=new sp(O),wt=new V0(O,F),y=new K0(O,F,Xt,wt),B=new eg(O,y,F,Xt),ut=new tg(O,dt,Mt),ht=new W0(lt),Y=new ux(M,Wt,Pt,xt,dt,wt,ht),J=new Px(M,lt),K=new px,St=new yx(xt),Lt=new z0(M,Wt,Pt,_t,B,f,c),Ct=new Sx(M,B,dt),$t=new Lx(O,Xt,dt,_t),bt=new H0(O,xt,Xt),Bt=new j0(O,xt,Xt),Xt.programs=Y.programs,M.capabilities=dt,M.extensions=xt,M.properties=lt,M.renderLists=K,M.shadowMap=Ct,M.state=_t,M.info=Xt}W();let pt=new Al(M,O);this.xr=pt,this.getContext=function(){return O},this.getContextAttributes=function(){return O.getContextAttributes()},this.forceContextLoss=function(){let P=xt.get("WEBGL_lose_context");P&&P.loseContext()},this.forceContextRestore=function(){let P=xt.get("WEBGL_lose_context");P&&P.restoreContext()},this.getPixelRatio=function(){return N},this.setPixelRatio=function(P){P!==void 0&&(N=P,this.setSize(D,k,!1))},this.getSize=function(P){return P.set(D,k)},this.setSize=function(P,$,Q=!0){if(pt.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}D=P,k=$,e.width=Math.floor(P*N),e.height=Math.floor($*N),Q===!0&&(e.style.width=P+"px",e.style.height=$+"px"),this.setViewport(0,0,P,$)},this.getDrawingBufferSize=function(P){return P.set(D*N,k*N).floor()},this.setDrawingBufferSize=function(P,$,Q){D=P,k=$,N=Q,e.width=Math.floor(P*Q),e.height=Math.floor($*Q),this.setViewport(0,0,P,$)},this.getCurrentViewport=function(P){return P.copy(T)},this.getViewport=function(P){return P.copy(nt)},this.setViewport=function(P,$,Q,tt){P.isVector4?nt.set(P.x,P.y,P.z,P.w):nt.set(P,$,Q,tt),_t.viewport(T.copy(nt).multiplyScalar(N).round())},this.getScissor=function(P){return P.copy(G)},this.setScissor=function(P,$,Q,tt){P.isVector4?G.set(P.x,P.y,P.z,P.w):G.set(P,$,Q,tt),_t.scissor(R.copy(G).multiplyScalar(N).round())},this.getScissorTest=function(){return H},this.setScissorTest=function(P){_t.setScissorTest(H=P)},this.setOpaqueSort=function(P){X=P},this.setTransparentSort=function(P){et=P},this.getClearColor=function(P){return P.copy(Lt.getClearColor())},this.setClearColor=function(){Lt.setClearColor(...arguments)},this.getClearAlpha=function(){return Lt.getClearAlpha()},this.setClearAlpha=function(){Lt.setClearAlpha(...arguments)},this.clear=function(P=!0,$=!0,Q=!0){let tt=0;if(P){let Z=!1;if(E!==null){let mt=E.texture.format;Z=mt===ma||mt===pa||mt===fa}if(Z){let mt=E.texture.type,Et=mt===Un||mt===Ai||mt===Pr||mt===Dr||mt===ha||mt===ua,Ut=Lt.getClearColor(),Rt=Lt.getClearAlpha(),Ht=Ut.r,qt=Ut.g,Ot=Ut.b;Et?(g[0]=Ht,g[1]=qt,g[2]=Ot,g[3]=Rt,O.clearBufferuiv(O.COLOR,0,g)):(_[0]=Ht,_[1]=qt,_[2]=Ot,_[3]=Rt,O.clearBufferiv(O.COLOR,0,_))}else tt|=O.COLOR_BUFFER_BIT}$&&(tt|=O.DEPTH_BUFFER_BIT),Q&&(tt|=O.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),O.clear(tt)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",vt,!1),e.removeEventListener("webglcontextrestored",At,!1),e.removeEventListener("webglcontextcreationerror",ft,!1),Lt.dispose(),K.dispose(),St.dispose(),lt.dispose(),Wt.dispose(),Pt.dispose(),B.dispose(),wt.dispose(),$t.dispose(),Y.dispose(),pt.dispose(),pt.removeEventListener("sessionstart",Bn),pt.removeEventListener("sessionend",Gl),Ii.stop()};function vt(P){P.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),C=!0}function At(){console.log("THREE.WebGLRenderer: Context Restored."),C=!1;let P=Xt.autoReset,$=Ct.enabled,Q=Ct.autoUpdate,tt=Ct.needsUpdate,Z=Ct.type;W(),Xt.autoReset=P,Ct.enabled=$,Ct.autoUpdate=Q,Ct.needsUpdate=tt,Ct.type=Z}function ft(P){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",P.statusMessage)}function at(P){let $=P.target;$.removeEventListener("dispose",at),Ft($)}function Ft(P){Zt(P),lt.remove(P)}function Zt(P){let $=lt.get(P).programs;$!==void 0&&($.forEach(function(Q){Y.releaseProgram(Q)}),P.isShaderMaterial&&Y.releaseShaderCache(P))}this.renderBufferDirect=function(P,$,Q,tt,Z,mt){$===null&&($=st);let Et=Z.isMesh&&Z.matrixWorld.determinant()<0,Ut=Ld(P,$,Q,tt,Z);_t.setMaterial(tt,Et);let Rt=Q.index,Ht=1;if(tt.wireframe===!0){if(Rt=y.getWireframeAttribute(Q),Rt===void 0)return;Ht=2}let qt=Q.drawRange,Ot=Q.attributes.position,ie=qt.start*Ht,ue=(qt.start+qt.count)*Ht;mt!==null&&(ie=Math.max(ie,mt.start*Ht),ue=Math.min(ue,(mt.start+mt.count)*Ht)),Rt!==null?(ie=Math.max(ie,0),ue=Math.min(ue,Rt.count)):Ot!=null&&(ie=Math.max(ie,0),ue=Math.min(ue,Ot.count));let we=ue-ie;if(we<0||we===1/0)return;wt.setup(Z,tt,Ut,Q,Rt);let ge,fe=bt;if(Rt!==null&&(ge=F.get(Rt),fe=Bt,fe.setIndex(ge)),Z.isMesh)tt.wireframe===!0?(_t.setLineWidth(tt.wireframeLinewidth*Vt()),fe.setMode(O.LINES)):fe.setMode(O.TRIANGLES);else if(Z.isLine){let zt=tt.linewidth;zt===void 0&&(zt=1),_t.setLineWidth(zt*Vt()),Z.isLineSegments?fe.setMode(O.LINES):Z.isLineLoop?fe.setMode(O.LINE_LOOP):fe.setMode(O.LINE_STRIP)}else Z.isPoints?fe.setMode(O.POINTS):Z.isSprite&&fe.setMode(O.TRIANGLES);if(Z.isBatchedMesh)if(Z._multiDrawInstances!==null)br("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),fe.renderMultiDrawInstances(Z._multiDrawStarts,Z._multiDrawCounts,Z._multiDrawCount,Z._multiDrawInstances);else if(xt.get("WEBGL_multi_draw"))fe.renderMultiDraw(Z._multiDrawStarts,Z._multiDrawCounts,Z._multiDrawCount);else{let zt=Z._multiDrawStarts,ye=Z._multiDrawCounts,oe=Z._multiDrawCount,on=Rt?F.get(Rt).bytesPerElement:1,tr=lt.get(tt).currentProgram.getUniforms();for(let an=0;an<oe;an++)tr.setValue(O,"_gl_DrawID",an),fe.render(zt[an]/on,ye[an])}else if(Z.isInstancedMesh)fe.renderInstances(ie,we,Z.count);else if(Q.isInstancedBufferGeometry){let zt=Q._maxInstanceCount!==void 0?Q._maxInstanceCount:1/0,ye=Math.min(Q.instanceCount,zt);fe.renderInstances(ie,we,ye)}else fe.render(ie,we)};function pe(P,$,Q){P.transparent===!0&&P.side===Ee&&P.forceSinglePass===!1?(P.side=Oe,P.needsUpdate=!0,$s(P,$,Q),P.side=Qn,P.needsUpdate=!0,$s(P,$,Q),P.side=Ee):$s(P,$,Q)}this.compile=function(P,$,Q=null){Q===null&&(Q=P),p=St.get(Q),p.init($),S.push(p),Q.traverseVisible(function(Z){Z.isLight&&Z.layers.test($.layers)&&(p.pushLight(Z),Z.castShadow&&p.pushShadow(Z))}),P!==Q&&P.traverseVisible(function(Z){Z.isLight&&Z.layers.test($.layers)&&(p.pushLight(Z),Z.castShadow&&p.pushShadow(Z))}),p.setupLights();let tt=new Set;return P.traverse(function(Z){if(!(Z.isMesh||Z.isPoints||Z.isLine||Z.isSprite))return;let mt=Z.material;if(mt)if(Array.isArray(mt))for(let Et=0;Et<mt.length;Et++){let Ut=mt[Et];pe(Ut,Q,Z),tt.add(Ut)}else pe(mt,Q,Z),tt.add(mt)}),p=S.pop(),tt},this.compileAsync=function(P,$,Q=null){let tt=this.compile(P,$,Q);return new Promise(Z=>{function mt(){if(tt.forEach(function(Et){lt.get(Et).currentProgram.isReady()&&tt.delete(Et)}),tt.size===0){Z(P);return}setTimeout(mt,10)}xt.get("KHR_parallel_shader_compile")!==null?mt():setTimeout(mt,10)})};let le=null;function qn(P){le&&le(P)}function Bn(){Ii.stop()}function Gl(){Ii.start()}let Ii=new Zu;Ii.setAnimationLoop(qn),typeof self<"u"&&Ii.setContext(self),this.setAnimationLoop=function(P){le=P,pt.setAnimationLoop(P),P===null?Ii.stop():Ii.start()},pt.addEventListener("sessionstart",Bn),pt.addEventListener("sessionend",Gl),this.render=function(P,$){if($!==void 0&&$.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(C===!0)return;if(P.matrixWorldAutoUpdate===!0&&P.updateMatrixWorld(),$.parent===null&&$.matrixWorldAutoUpdate===!0&&$.updateMatrixWorld(),pt.enabled===!0&&pt.isPresenting===!0&&(pt.cameraAutoUpdate===!0&&pt.updateCamera($),$=pt.getCamera()),P.isScene===!0&&P.onBeforeRender(M,P,$,E),p=St.get(P,S.length),p.init($),S.push(p),q.multiplyMatrices($.projectionMatrix,$.matrixWorldInverse),rt.setFromProjectionMatrix(q,Pn,$.reversedDepth),V=this.localClippingEnabled,j=ht.init(this.clippingPlanes,V),m=K.get(P,w.length),m.init(),w.push(m),pt.enabled===!0&&pt.isPresenting===!0){let mt=M.xr.getDepthSensingMesh();mt!==null&&ic(mt,$,-1/0,M.sortObjects)}ic(P,$,0,M.sortObjects),m.finish(),M.sortObjects===!0&&m.sort(X,et),ot=pt.enabled===!1||pt.isPresenting===!1||pt.hasDepthSensing()===!1,ot&&Lt.addToRenderList(m,P),this.info.render.frame++,j===!0&&ht.beginShadows();let Q=p.state.shadowsArray;Ct.render(Q,P,$),j===!0&&ht.endShadows(),this.info.autoReset===!0&&this.info.reset();let tt=m.opaque,Z=m.transmissive;if(p.setupLights(),$.isArrayCamera){let mt=$.cameras;if(Z.length>0)for(let Et=0,Ut=mt.length;Et<Ut;Et++){let Rt=mt[Et];Xl(tt,Z,P,Rt)}ot&&Lt.render(P);for(let Et=0,Ut=mt.length;Et<Ut;Et++){let Rt=mt[Et];Wl(m,P,Rt,Rt.viewport)}}else Z.length>0&&Xl(tt,Z,P,$),ot&&Lt.render(P),Wl(m,P,$);E!==null&&b===0&&(Mt.updateMultisampleRenderTarget(E),Mt.updateRenderTargetMipmap(E)),P.isScene===!0&&P.onAfterRender(M,P,$),wt.resetDefaultState(),v=-1,x=null,S.pop(),S.length>0?(p=S[S.length-1],j===!0&&ht.setGlobalState(M.clippingPlanes,p.state.camera)):p=null,w.pop(),w.length>0?m=w[w.length-1]:m=null};function ic(P,$,Q,tt){if(P.visible===!1)return;if(P.layers.test($.layers)){if(P.isGroup)Q=P.renderOrder;else if(P.isLOD)P.autoUpdate===!0&&P.update($);else if(P.isLight)p.pushLight(P),P.castShadow&&p.pushShadow(P);else if(P.isSprite){if(!P.frustumCulled||rt.intersectsSprite(P)){tt&&ct.setFromMatrixPosition(P.matrixWorld).applyMatrix4(q);let Et=B.update(P),Ut=P.material;Ut.visible&&m.push(P,Et,Ut,Q,ct.z,null)}}else if((P.isMesh||P.isLine||P.isPoints)&&(!P.frustumCulled||rt.intersectsObject(P))){let Et=B.update(P),Ut=P.material;if(tt&&(P.boundingSphere!==void 0?(P.boundingSphere===null&&P.computeBoundingSphere(),ct.copy(P.boundingSphere.center)):(Et.boundingSphere===null&&Et.computeBoundingSphere(),ct.copy(Et.boundingSphere.center)),ct.applyMatrix4(P.matrixWorld).applyMatrix4(q)),Array.isArray(Ut)){let Rt=Et.groups;for(let Ht=0,qt=Rt.length;Ht<qt;Ht++){let Ot=Rt[Ht],ie=Ut[Ot.materialIndex];ie&&ie.visible&&m.push(P,Et,ie,Q,ct.z,Ot)}}else Ut.visible&&m.push(P,Et,Ut,Q,ct.z,null)}}let mt=P.children;for(let Et=0,Ut=mt.length;Et<Ut;Et++)ic(mt[Et],$,Q,tt)}function Wl(P,$,Q,tt){let Z=P.opaque,mt=P.transmissive,Et=P.transparent;p.setupLightsView(Q),j===!0&&ht.setGlobalState(M.clippingPlanes,Q),tt&&_t.viewport(T.copy(tt)),Z.length>0&&Ys(Z,$,Q),mt.length>0&&Ys(mt,$,Q),Et.length>0&&Ys(Et,$,Q),_t.buffers.depth.setTest(!0),_t.buffers.depth.setMask(!0),_t.buffers.color.setMask(!0),_t.setPolygonOffset(!1)}function Xl(P,$,Q,tt){if((Q.isScene===!0?Q.overrideMaterial:null)!==null)return;p.state.transmissionRenderTarget[tt.id]===void 0&&(p.state.transmissionRenderTarget[tt.id]=new kn(1,1,{generateMipmaps:!0,type:xt.has("EXT_color_buffer_half_float")||xt.has("EXT_color_buffer_float")?Lr:Un,minFilter:Hn,samples:4,stencilBuffer:s,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:se.workingColorSpace}));let mt=p.state.transmissionRenderTarget[tt.id],Et=tt.viewport||T;mt.setSize(Et.z*M.transmissionResolutionScale,Et.w*M.transmissionResolutionScale);let Ut=M.getRenderTarget(),Rt=M.getActiveCubeFace(),Ht=M.getActiveMipmapLevel();M.setRenderTarget(mt),M.getClearColor(L),U=M.getClearAlpha(),U<1&&M.setClearColor(16777215,.5),M.clear(),ot&&Lt.render(Q);let qt=M.toneMapping;M.toneMapping=oi;let Ot=tt.viewport;if(tt.viewport!==void 0&&(tt.viewport=void 0),p.setupLightsView(tt),j===!0&&ht.setGlobalState(M.clippingPlanes,tt),Ys(P,Q,tt),Mt.updateMultisampleRenderTarget(mt),Mt.updateRenderTargetMipmap(mt),xt.has("WEBGL_multisampled_render_to_texture")===!1){let ie=!1;for(let ue=0,we=$.length;ue<we;ue++){let ge=$[ue],fe=ge.object,zt=ge.geometry,ye=ge.material,oe=ge.group;if(ye.side===Ee&&fe.layers.test(tt.layers)){let on=ye.side;ye.side=Oe,ye.needsUpdate=!0,ql(fe,Q,tt,zt,ye,oe),ye.side=on,ye.needsUpdate=!0,ie=!0}}ie===!0&&(Mt.updateMultisampleRenderTarget(mt),Mt.updateRenderTargetMipmap(mt))}M.setRenderTarget(Ut,Rt,Ht),M.setClearColor(L,U),Ot!==void 0&&(tt.viewport=Ot),M.toneMapping=qt}function Ys(P,$,Q){let tt=$.isScene===!0?$.overrideMaterial:null;for(let Z=0,mt=P.length;Z<mt;Z++){let Et=P[Z],Ut=Et.object,Rt=Et.geometry,Ht=Et.group,qt=Et.material;qt.allowOverride===!0&&tt!==null&&(qt=tt),Ut.layers.test(Q.layers)&&ql(Ut,$,Q,Rt,qt,Ht)}}function ql(P,$,Q,tt,Z,mt){P.onBeforeRender(M,$,Q,tt,Z,mt),P.modelViewMatrix.multiplyMatrices(Q.matrixWorldInverse,P.matrixWorld),P.normalMatrix.getNormalMatrix(P.modelViewMatrix),Z.onBeforeRender(M,$,Q,tt,P,mt),Z.transparent===!0&&Z.side===Ee&&Z.forceSinglePass===!1?(Z.side=Oe,Z.needsUpdate=!0,M.renderBufferDirect(Q,$,tt,Z,P,mt),Z.side=Qn,Z.needsUpdate=!0,M.renderBufferDirect(Q,$,tt,Z,P,mt),Z.side=Ee):M.renderBufferDirect(Q,$,tt,Z,P,mt),P.onAfterRender(M,$,Q,tt,Z,mt)}function $s(P,$,Q){$.isScene!==!0&&($=st);let tt=lt.get(P),Z=p.state.lights,mt=p.state.shadowsArray,Et=Z.state.version,Ut=Y.getParameters(P,Z.state,mt,$,Q),Rt=Y.getProgramCacheKey(Ut),Ht=tt.programs;tt.environment=P.isMeshStandardMaterial?$.environment:null,tt.fog=$.fog,tt.envMap=(P.isMeshStandardMaterial?Pt:Wt).get(P.envMap||tt.environment),tt.envMapRotation=tt.environment!==null&&P.envMap===null?$.environmentRotation:P.envMapRotation,Ht===void 0&&(P.addEventListener("dispose",at),Ht=new Map,tt.programs=Ht);let qt=Ht.get(Rt);if(qt!==void 0){if(tt.currentProgram===qt&&tt.lightsStateVersion===Et)return $l(P,Ut),qt}else Ut.uniforms=Y.getUniforms(P),P.onBeforeCompile(Ut,M),qt=Y.acquireProgram(Ut,Rt),Ht.set(Rt,qt),tt.uniforms=Ut.uniforms;let Ot=tt.uniforms;return(!P.isShaderMaterial&&!P.isRawShaderMaterial||P.clipping===!0)&&(Ot.clippingPlanes=ht.uniform),$l(P,Ut),tt.needsLights=Ud(P),tt.lightsStateVersion=Et,tt.needsLights&&(Ot.ambientLightColor.value=Z.state.ambient,Ot.lightProbe.value=Z.state.probe,Ot.directionalLights.value=Z.state.directional,Ot.directionalLightShadows.value=Z.state.directionalShadow,Ot.spotLights.value=Z.state.spot,Ot.spotLightShadows.value=Z.state.spotShadow,Ot.rectAreaLights.value=Z.state.rectArea,Ot.ltc_1.value=Z.state.rectAreaLTC1,Ot.ltc_2.value=Z.state.rectAreaLTC2,Ot.pointLights.value=Z.state.point,Ot.pointLightShadows.value=Z.state.pointShadow,Ot.hemisphereLights.value=Z.state.hemi,Ot.directionalShadowMap.value=Z.state.directionalShadowMap,Ot.directionalShadowMatrix.value=Z.state.directionalShadowMatrix,Ot.spotShadowMap.value=Z.state.spotShadowMap,Ot.spotLightMatrix.value=Z.state.spotLightMatrix,Ot.spotLightMap.value=Z.state.spotLightMap,Ot.pointShadowMap.value=Z.state.pointShadowMap,Ot.pointShadowMatrix.value=Z.state.pointShadowMatrix),tt.currentProgram=qt,tt.uniformsList=null,qt}function Yl(P){if(P.uniformsList===null){let $=P.currentProgram.getUniforms();P.uniformsList=Or.seqWithValue($.seq,P.uniforms)}return P.uniformsList}function $l(P,$){let Q=lt.get(P);Q.outputColorSpace=$.outputColorSpace,Q.batching=$.batching,Q.batchingColor=$.batchingColor,Q.instancing=$.instancing,Q.instancingColor=$.instancingColor,Q.instancingMorph=$.instancingMorph,Q.skinning=$.skinning,Q.morphTargets=$.morphTargets,Q.morphNormals=$.morphNormals,Q.morphColors=$.morphColors,Q.morphTargetsCount=$.morphTargetsCount,Q.numClippingPlanes=$.numClippingPlanes,Q.numIntersection=$.numClipIntersection,Q.vertexAlphas=$.vertexAlphas,Q.vertexTangents=$.vertexTangents,Q.toneMapping=$.toneMapping}function Ld(P,$,Q,tt,Z){$.isScene!==!0&&($=st),Mt.resetTextureUnits();let mt=$.fog,Et=tt.isMeshStandardMaterial?$.environment:null,Ut=E===null?M.outputColorSpace:E.isXRRenderTarget===!0?E.texture.colorSpace:ki,Rt=(tt.isMeshStandardMaterial?Pt:Wt).get(tt.envMap||Et),Ht=tt.vertexColors===!0&&!!Q.attributes.color&&Q.attributes.color.itemSize===4,qt=!!Q.attributes.tangent&&(!!tt.normalMap||tt.anisotropy>0),Ot=!!Q.morphAttributes.position,ie=!!Q.morphAttributes.normal,ue=!!Q.morphAttributes.color,we=oi;tt.toneMapped&&(E===null||E.isXRRenderTarget===!0)&&(we=M.toneMapping);let ge=Q.morphAttributes.position||Q.morphAttributes.normal||Q.morphAttributes.color,fe=ge!==void 0?ge.length:0,zt=lt.get(tt),ye=p.state.lights;if(j===!0&&(V===!0||P!==x)){let Ye=P===x&&tt.id===v;ht.setState(tt,P,Ye)}let oe=!1;tt.version===zt.__version?(zt.needsLights&&zt.lightsStateVersion!==ye.state.version||zt.outputColorSpace!==Ut||Z.isBatchedMesh&&zt.batching===!1||!Z.isBatchedMesh&&zt.batching===!0||Z.isBatchedMesh&&zt.batchingColor===!0&&Z.colorTexture===null||Z.isBatchedMesh&&zt.batchingColor===!1&&Z.colorTexture!==null||Z.isInstancedMesh&&zt.instancing===!1||!Z.isInstancedMesh&&zt.instancing===!0||Z.isSkinnedMesh&&zt.skinning===!1||!Z.isSkinnedMesh&&zt.skinning===!0||Z.isInstancedMesh&&zt.instancingColor===!0&&Z.instanceColor===null||Z.isInstancedMesh&&zt.instancingColor===!1&&Z.instanceColor!==null||Z.isInstancedMesh&&zt.instancingMorph===!0&&Z.morphTexture===null||Z.isInstancedMesh&&zt.instancingMorph===!1&&Z.morphTexture!==null||zt.envMap!==Rt||tt.fog===!0&&zt.fog!==mt||zt.numClippingPlanes!==void 0&&(zt.numClippingPlanes!==ht.numPlanes||zt.numIntersection!==ht.numIntersection)||zt.vertexAlphas!==Ht||zt.vertexTangents!==qt||zt.morphTargets!==Ot||zt.morphNormals!==ie||zt.morphColors!==ue||zt.toneMapping!==we||zt.morphTargetsCount!==fe)&&(oe=!0):(oe=!0,zt.__version=tt.version);let on=zt.currentProgram;oe===!0&&(on=$s(tt,$,Z));let tr=!1,an=!1,qr=!1,Me=on.getUniforms(),yn=zt.uniforms;if(_t.useProgram(on.program)&&(tr=!0,an=!0,qr=!0),tt.id!==v&&(v=tt.id,an=!0),tr||x!==P){_t.buffers.depth.getReversed()&&P.reversedDepth!==!0&&(P._reversedDepth=!0,P.updateProjectionMatrix()),Me.setValue(O,"projectionMatrix",P.projectionMatrix),Me.setValue(O,"viewMatrix",P.matrixWorldInverse);let Qe=Me.map.cameraPosition;Qe!==void 0&&Qe.setValue(O,it.setFromMatrixPosition(P.matrixWorld)),dt.logarithmicDepthBuffer&&Me.setValue(O,"logDepthBufFC",2/(Math.log(P.far+1)/Math.LN2)),(tt.isMeshPhongMaterial||tt.isMeshToonMaterial||tt.isMeshLambertMaterial||tt.isMeshBasicMaterial||tt.isMeshStandardMaterial||tt.isShaderMaterial)&&Me.setValue(O,"isOrthographic",P.isOrthographicCamera===!0),x!==P&&(x=P,an=!0,qr=!0)}if(Z.isSkinnedMesh){Me.setOptional(O,Z,"bindMatrix"),Me.setOptional(O,Z,"bindMatrixInverse");let Ye=Z.skeleton;Ye&&(Ye.boneTexture===null&&Ye.computeBoneTexture(),Me.setValue(O,"boneTexture",Ye.boneTexture,Mt))}Z.isBatchedMesh&&(Me.setOptional(O,Z,"batchingTexture"),Me.setValue(O,"batchingTexture",Z._matricesTexture,Mt),Me.setOptional(O,Z,"batchingIdTexture"),Me.setValue(O,"batchingIdTexture",Z._indirectTexture,Mt),Me.setOptional(O,Z,"batchingColorTexture"),Z._colorsTexture!==null&&Me.setValue(O,"batchingColorTexture",Z._colorsTexture,Mt));let Mn=Q.morphAttributes;if((Mn.position!==void 0||Mn.normal!==void 0||Mn.color!==void 0)&&ut.update(Z,Q,on),(an||zt.receiveShadow!==Z.receiveShadow)&&(zt.receiveShadow=Z.receiveShadow,Me.setValue(O,"receiveShadow",Z.receiveShadow)),tt.isMeshGouraudMaterial&&tt.envMap!==null&&(yn.envMap.value=Rt,yn.flipEnvMap.value=Rt.isCubeTexture&&Rt.isRenderTargetTexture===!1?-1:1),tt.isMeshStandardMaterial&&tt.envMap===null&&$.environment!==null&&(yn.envMapIntensity.value=$.environmentIntensity),an&&(Me.setValue(O,"toneMappingExposure",M.toneMappingExposure),zt.needsLights&&Dd(yn,qr),mt&&tt.fog===!0&&J.refreshFogUniforms(yn,mt),J.refreshMaterialUniforms(yn,tt,N,k,p.state.transmissionRenderTarget[P.id]),Or.upload(O,Yl(zt),yn,Mt)),tt.isShaderMaterial&&tt.uniformsNeedUpdate===!0&&(Or.upload(O,Yl(zt),yn,Mt),tt.uniformsNeedUpdate=!1),tt.isSpriteMaterial&&Me.setValue(O,"center",Z.center),Me.setValue(O,"modelViewMatrix",Z.modelViewMatrix),Me.setValue(O,"normalMatrix",Z.normalMatrix),Me.setValue(O,"modelMatrix",Z.matrixWorld),tt.isShaderMaterial||tt.isRawShaderMaterial){let Ye=tt.uniformsGroups;for(let Qe=0,rc=Ye.length;Qe<rc;Qe++){let Pi=Ye[Qe];$t.update(Pi,on),$t.bind(Pi,on)}}return on}function Dd(P,$){P.ambientLightColor.needsUpdate=$,P.lightProbe.needsUpdate=$,P.directionalLights.needsUpdate=$,P.directionalLightShadows.needsUpdate=$,P.pointLights.needsUpdate=$,P.pointLightShadows.needsUpdate=$,P.spotLights.needsUpdate=$,P.spotLightShadows.needsUpdate=$,P.rectAreaLights.needsUpdate=$,P.hemisphereLights.needsUpdate=$}function Ud(P){return P.isMeshLambertMaterial||P.isMeshToonMaterial||P.isMeshPhongMaterial||P.isMeshStandardMaterial||P.isShadowMaterial||P.isShaderMaterial&&P.lights===!0}this.getActiveCubeFace=function(){return I},this.getActiveMipmapLevel=function(){return b},this.getRenderTarget=function(){return E},this.setRenderTargetTextures=function(P,$,Q){let tt=lt.get(P);tt.__autoAllocateDepthBuffer=P.resolveDepthBuffer===!1,tt.__autoAllocateDepthBuffer===!1&&(tt.__useRenderToTexture=!1),lt.get(P.texture).__webglTexture=$,lt.get(P.depthTexture).__webglTexture=tt.__autoAllocateDepthBuffer?void 0:Q,tt.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(P,$){let Q=lt.get(P);Q.__webglFramebuffer=$,Q.__useDefaultFramebuffer=$===void 0};let Nd=O.createFramebuffer();this.setRenderTarget=function(P,$=0,Q=0){E=P,I=$,b=Q;let tt=!0,Z=null,mt=!1,Et=!1;if(P){let Rt=lt.get(P);if(Rt.__useDefaultFramebuffer!==void 0)_t.bindFramebuffer(O.FRAMEBUFFER,null),tt=!1;else if(Rt.__webglFramebuffer===void 0)Mt.setupRenderTarget(P);else if(Rt.__hasExternalTextures)Mt.rebindTextures(P,lt.get(P.texture).__webglTexture,lt.get(P.depthTexture).__webglTexture);else if(P.depthBuffer){let Ot=P.depthTexture;if(Rt.__boundDepthTexture!==Ot){if(Ot!==null&&lt.has(Ot)&&(P.width!==Ot.image.width||P.height!==Ot.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");Mt.setupDepthRenderbuffer(P)}}let Ht=P.texture;(Ht.isData3DTexture||Ht.isDataArrayTexture||Ht.isCompressedArrayTexture)&&(Et=!0);let qt=lt.get(P).__webglFramebuffer;P.isWebGLCubeRenderTarget?(Array.isArray(qt[$])?Z=qt[$][Q]:Z=qt[$],mt=!0):P.samples>0&&Mt.useMultisampledRTT(P)===!1?Z=lt.get(P).__webglMultisampledFramebuffer:Array.isArray(qt)?Z=qt[Q]:Z=qt,T.copy(P.viewport),R.copy(P.scissor),A=P.scissorTest}else T.copy(nt).multiplyScalar(N).floor(),R.copy(G).multiplyScalar(N).floor(),A=H;if(Q!==0&&(Z=Nd),_t.bindFramebuffer(O.FRAMEBUFFER,Z)&&tt&&_t.drawBuffers(P,Z),_t.viewport(T),_t.scissor(R),_t.setScissorTest(A),mt){let Rt=lt.get(P.texture);O.framebufferTexture2D(O.FRAMEBUFFER,O.COLOR_ATTACHMENT0,O.TEXTURE_CUBE_MAP_POSITIVE_X+$,Rt.__webglTexture,Q)}else if(Et){let Rt=$;for(let Ht=0;Ht<P.textures.length;Ht++){let qt=lt.get(P.textures[Ht]);O.framebufferTextureLayer(O.FRAMEBUFFER,O.COLOR_ATTACHMENT0+Ht,qt.__webglTexture,Q,Rt)}}else if(P!==null&&Q!==0){let Rt=lt.get(P.texture);O.framebufferTexture2D(O.FRAMEBUFFER,O.COLOR_ATTACHMENT0,O.TEXTURE_2D,Rt.__webglTexture,Q)}v=-1},this.readRenderTargetPixels=function(P,$,Q,tt,Z,mt,Et,Ut=0){if(!(P&&P.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Rt=lt.get(P).__webglFramebuffer;if(P.isWebGLCubeRenderTarget&&Et!==void 0&&(Rt=Rt[Et]),Rt){_t.bindFramebuffer(O.FRAMEBUFFER,Rt);try{let Ht=P.textures[Ut],qt=Ht.format,Ot=Ht.type;if(!dt.textureFormatReadable(qt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!dt.textureTypeReadable(Ot)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}$>=0&&$<=P.width-tt&&Q>=0&&Q<=P.height-Z&&(P.textures.length>1&&O.readBuffer(O.COLOR_ATTACHMENT0+Ut),O.readPixels($,Q,tt,Z,Dt.convert(qt),Dt.convert(Ot),mt))}finally{let Ht=E!==null?lt.get(E).__webglFramebuffer:null;_t.bindFramebuffer(O.FRAMEBUFFER,Ht)}}},this.readRenderTargetPixelsAsync=async function(P,$,Q,tt,Z,mt,Et,Ut=0){if(!(P&&P.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Rt=lt.get(P).__webglFramebuffer;if(P.isWebGLCubeRenderTarget&&Et!==void 0&&(Rt=Rt[Et]),Rt)if($>=0&&$<=P.width-tt&&Q>=0&&Q<=P.height-Z){_t.bindFramebuffer(O.FRAMEBUFFER,Rt);let Ht=P.textures[Ut],qt=Ht.format,Ot=Ht.type;if(!dt.textureFormatReadable(qt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!dt.textureTypeReadable(Ot))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let ie=O.createBuffer();O.bindBuffer(O.PIXEL_PACK_BUFFER,ie),O.bufferData(O.PIXEL_PACK_BUFFER,mt.byteLength,O.STREAM_READ),P.textures.length>1&&O.readBuffer(O.COLOR_ATTACHMENT0+Ut),O.readPixels($,Q,tt,Z,Dt.convert(qt),Dt.convert(Ot),0);let ue=E!==null?lt.get(E).__webglFramebuffer:null;_t.bindFramebuffer(O.FRAMEBUFFER,ue);let we=O.fenceSync(O.SYNC_GPU_COMMANDS_COMPLETE,0);return O.flush(),await bu(O,we,4),O.bindBuffer(O.PIXEL_PACK_BUFFER,ie),O.getBufferSubData(O.PIXEL_PACK_BUFFER,0,mt),O.deleteBuffer(ie),O.deleteSync(we),mt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(P,$=null,Q=0){let tt=Math.pow(2,-Q),Z=Math.floor(P.image.width*tt),mt=Math.floor(P.image.height*tt),Et=$!==null?$.x:0,Ut=$!==null?$.y:0;Mt.setTexture2D(P,0),O.copyTexSubImage2D(O.TEXTURE_2D,Q,0,0,Et,Ut,Z,mt),_t.unbindTexture()};let Fd=O.createFramebuffer(),Bd=O.createFramebuffer();this.copyTextureToTexture=function(P,$,Q=null,tt=null,Z=0,mt=null){mt===null&&(Z!==0?(br("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),mt=Z,Z=0):mt=0);let Et,Ut,Rt,Ht,qt,Ot,ie,ue,we,ge=P.isCompressedTexture?P.mipmaps[mt]:P.image;if(Q!==null)Et=Q.max.x-Q.min.x,Ut=Q.max.y-Q.min.y,Rt=Q.isBox3?Q.max.z-Q.min.z:1,Ht=Q.min.x,qt=Q.min.y,Ot=Q.isBox3?Q.min.z:0;else{let Mn=Math.pow(2,-Z);Et=Math.floor(ge.width*Mn),Ut=Math.floor(ge.height*Mn),P.isDataArrayTexture?Rt=ge.depth:P.isData3DTexture?Rt=Math.floor(ge.depth*Mn):Rt=1,Ht=0,qt=0,Ot=0}tt!==null?(ie=tt.x,ue=tt.y,we=tt.z):(ie=0,ue=0,we=0);let fe=Dt.convert($.format),zt=Dt.convert($.type),ye;$.isData3DTexture?(Mt.setTexture3D($,0),ye=O.TEXTURE_3D):$.isDataArrayTexture||$.isCompressedArrayTexture?(Mt.setTexture2DArray($,0),ye=O.TEXTURE_2D_ARRAY):(Mt.setTexture2D($,0),ye=O.TEXTURE_2D),O.pixelStorei(O.UNPACK_FLIP_Y_WEBGL,$.flipY),O.pixelStorei(O.UNPACK_PREMULTIPLY_ALPHA_WEBGL,$.premultiplyAlpha),O.pixelStorei(O.UNPACK_ALIGNMENT,$.unpackAlignment);let oe=O.getParameter(O.UNPACK_ROW_LENGTH),on=O.getParameter(O.UNPACK_IMAGE_HEIGHT),tr=O.getParameter(O.UNPACK_SKIP_PIXELS),an=O.getParameter(O.UNPACK_SKIP_ROWS),qr=O.getParameter(O.UNPACK_SKIP_IMAGES);O.pixelStorei(O.UNPACK_ROW_LENGTH,ge.width),O.pixelStorei(O.UNPACK_IMAGE_HEIGHT,ge.height),O.pixelStorei(O.UNPACK_SKIP_PIXELS,Ht),O.pixelStorei(O.UNPACK_SKIP_ROWS,qt),O.pixelStorei(O.UNPACK_SKIP_IMAGES,Ot);let Me=P.isDataArrayTexture||P.isData3DTexture,yn=$.isDataArrayTexture||$.isData3DTexture;if(P.isDepthTexture){let Mn=lt.get(P),Ye=lt.get($),Qe=lt.get(Mn.__renderTarget),rc=lt.get(Ye.__renderTarget);_t.bindFramebuffer(O.READ_FRAMEBUFFER,Qe.__webglFramebuffer),_t.bindFramebuffer(O.DRAW_FRAMEBUFFER,rc.__webglFramebuffer);for(let Pi=0;Pi<Rt;Pi++)Me&&(O.framebufferTextureLayer(O.READ_FRAMEBUFFER,O.COLOR_ATTACHMENT0,lt.get(P).__webglTexture,Z,Ot+Pi),O.framebufferTextureLayer(O.DRAW_FRAMEBUFFER,O.COLOR_ATTACHMENT0,lt.get($).__webglTexture,mt,we+Pi)),O.blitFramebuffer(Ht,qt,Et,Ut,ie,ue,Et,Ut,O.DEPTH_BUFFER_BIT,O.NEAREST);_t.bindFramebuffer(O.READ_FRAMEBUFFER,null),_t.bindFramebuffer(O.DRAW_FRAMEBUFFER,null)}else if(Z!==0||P.isRenderTargetTexture||lt.has(P)){let Mn=lt.get(P),Ye=lt.get($);_t.bindFramebuffer(O.READ_FRAMEBUFFER,Fd),_t.bindFramebuffer(O.DRAW_FRAMEBUFFER,Bd);for(let Qe=0;Qe<Rt;Qe++)Me?O.framebufferTextureLayer(O.READ_FRAMEBUFFER,O.COLOR_ATTACHMENT0,Mn.__webglTexture,Z,Ot+Qe):O.framebufferTexture2D(O.READ_FRAMEBUFFER,O.COLOR_ATTACHMENT0,O.TEXTURE_2D,Mn.__webglTexture,Z),yn?O.framebufferTextureLayer(O.DRAW_FRAMEBUFFER,O.COLOR_ATTACHMENT0,Ye.__webglTexture,mt,we+Qe):O.framebufferTexture2D(O.DRAW_FRAMEBUFFER,O.COLOR_ATTACHMENT0,O.TEXTURE_2D,Ye.__webglTexture,mt),Z!==0?O.blitFramebuffer(Ht,qt,Et,Ut,ie,ue,Et,Ut,O.COLOR_BUFFER_BIT,O.NEAREST):yn?O.copyTexSubImage3D(ye,mt,ie,ue,we+Qe,Ht,qt,Et,Ut):O.copyTexSubImage2D(ye,mt,ie,ue,Ht,qt,Et,Ut);_t.bindFramebuffer(O.READ_FRAMEBUFFER,null),_t.bindFramebuffer(O.DRAW_FRAMEBUFFER,null)}else yn?P.isDataTexture||P.isData3DTexture?O.texSubImage3D(ye,mt,ie,ue,we,Et,Ut,Rt,fe,zt,ge.data):$.isCompressedArrayTexture?O.compressedTexSubImage3D(ye,mt,ie,ue,we,Et,Ut,Rt,fe,ge.data):O.texSubImage3D(ye,mt,ie,ue,we,Et,Ut,Rt,fe,zt,ge):P.isDataTexture?O.texSubImage2D(O.TEXTURE_2D,mt,ie,ue,Et,Ut,fe,zt,ge.data):P.isCompressedTexture?O.compressedTexSubImage2D(O.TEXTURE_2D,mt,ie,ue,ge.width,ge.height,fe,ge.data):O.texSubImage2D(O.TEXTURE_2D,mt,ie,ue,Et,Ut,fe,zt,ge);O.pixelStorei(O.UNPACK_ROW_LENGTH,oe),O.pixelStorei(O.UNPACK_IMAGE_HEIGHT,on),O.pixelStorei(O.UNPACK_SKIP_PIXELS,tr),O.pixelStorei(O.UNPACK_SKIP_ROWS,an),O.pixelStorei(O.UNPACK_SKIP_IMAGES,qr),mt===0&&$.generateMipmaps&&O.generateMipmap(ye),_t.unbindTexture()},this.initRenderTarget=function(P){lt.get(P).__webglFramebuffer===void 0&&Mt.setupRenderTarget(P)},this.initTexture=function(P){P.isCubeTexture?Mt.setTextureCube(P,0):P.isData3DTexture?Mt.setTexture3D(P,0):P.isDataArrayTexture||P.isCompressedArrayTexture?Mt.setTexture2DArray(P,0):Mt.setTexture2D(P,0),_t.unbindTexture()},this.resetState=function(){I=0,b=0,E=null,_t.reset(),wt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Pn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=se._getDrawingBufferColorSpace(t),e.unpackColorSpace=se._getUnpackColorSpace()}};function Ka(i,t=!1){let e=i[0].index!==null,n=new Set(Object.keys(i[0].attributes)),r=new Set(Object.keys(i[0].morphAttributes)),s={},o={},a=i[0].morphTargetsRelative,c=new ee,l=0;for(let h=0;h<i.length;++h){let d=i[h],u=0;if(e!==(d.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let f in d.attributes){if(!n.has(f))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+f+'" attribute exists among all geometries, or in none of them.'),null;s[f]===void 0&&(s[f]=[]),s[f].push(d.attributes[f]),u++}if(u!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(a!==d.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let f in d.morphAttributes){if(!r.has(f))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;o[f]===void 0&&(o[f]=[]),o[f].push(d.morphAttributes[f])}if(t){let f;if(e)f=d.index.count;else if(d.attributes.position!==void 0)f=d.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;c.addGroup(l,f,h),l+=f}}if(e){let h=0,d=[];for(let u=0;u<i.length;++u){let f=i[u].index;for(let g=0;g<f.count;++g)d.push(f.getX(g)+h);h+=i[u].attributes.position.count}c.setIndex(d)}for(let h in s){let d=td(s[h]);if(!d)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;c.setAttribute(h,d)}for(let h in o){let d=o[h][0].length;if(d===0)break;c.morphAttributes=c.morphAttributes||{},c.morphAttributes[h]=[];for(let u=0;u<d;++u){let f=[];for(let _=0;_<o[h].length;++_)f.push(o[h][_][u]);let g=td(f);if(!g)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;c.morphAttributes[h].push(g)}}return c}function td(i){let t,e,n,r=-1,s=0;for(let l=0;l<i.length;++l){let h=i[l];if(t===void 0&&(t=h.array.constructor),t!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(e===void 0&&(e=h.itemSize),e!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(r===-1&&(r=h.gpuType),r!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;s+=h.count*e}let o=new t(s),a=new Te(o,e,n),c=0;for(let l=0;l<i.length;++l){let h=i[l];if(h.isInterleavedBufferAttribute){let d=c/e;for(let u=0,f=h.count;u<f;u++)for(let g=0;g<e;g++){let _=h.getComponent(u,g);a.setComponent(u+d,g,_)}}else o.set(h.array,c);c+=h.count*e}return r!==void 0&&(a.gpuType=r),a}var kt=(...i)=>new z(...i);function te(i,t=0,e=0,n=0){let r=new dn;return i.add(r),r.position.set(t,e,n),r}function de(i,t,e,n=0,r=0,s=0){let o=new We(t,e);return o.position.set(n,r,s),i.add(o),o}function nn(i,t,e){let n=document.createElement("canvas");n.width=i,n.height=t,e(n.getContext("2d"),i,t);let r=new ys(n);return r.colorSpace=Ie,r.anisotropy=4,r}function Fe(i){return()=>(i=Math.imul(1664525,i)+1013904223>>>0,i/4294967296)}var Dx=kt(0,1,0),Rl=kt();function Gs(i,t,e){return Rl.subVectors(e,t),i.position.lerpVectors(t,e,.5),i.scale.y=Rl.length(),i.quaternion.setFromUnitVectors(Dx,Rl.normalize()),i}function xn(){let i=new Si,t=new Hi(1,14,10),e=new zi(1,1,1,9),n=new ve({vertexColors:!0,roughness:.66}),r=new Map;function s(d,u,f,g,_,m,p,w,S){r.has(f)||r.set(f,new ve({color:f}));let M=de(d,u,r.get(f),g,_,m);return M.scale.set(p,w,S),M}let o=(d,u,f,g,_,m,p,w)=>s(d,i,u,f,g,_,m,p,w),a=(d,u,f,g,_,m,p,w)=>s(d,t,u,f,g,_,m,p,w),c=(d,u,f,g,_)=>Gs(s(d,e,u,0,0,0,_,1,_),kt(...f),kt(...g)),l=(d,u,f,g,_,m,p,w=32)=>s(d,new As(m,p,7,w),u,f,g,_,1,1,1);function h(d,u=!0){let f=[];for(let _ of[...d.children]){if(!_.isMesh||_.material.map||_.material.vertexColors)continue;_.updateMatrix();let m=_.geometry.index?_.geometry.toNonIndexed():_.geometry.clone();m.applyMatrix4(_.matrix),m.deleteAttribute("uv");let p=new Float32Array(m.attributes.position.count*3);for(let w=0;w<p.length;w+=3)_.material.color.toArray(p,w);m.setAttribute("color",new Te(p,3)),f.push(m),d.remove(_)}if(!f.length)return;let g=de(d,Ka(f),n);return g.castShadow=u,g.receiveShadow=!0,g}return{box:o,ball:a,tube:c,ring:l,bake:h}}var Be=Math.PI*2,ja=(i,t)=>{let e=Math.sin(i*12.45+t*64.21)*35238.5;return e-Math.floor(e)};function zr(i,t){let e=Math.floor(i),n=Math.floor(t),r=yt(i-e),s=yt(t-n);return Yt(Yt(ja(e,n),ja(e+1,n),r),Yt(ja(e,n+1),ja(e+1,n+1),r),s)}function Ci(i,t){return zr(i,t)*.54+zr(i*2,t*2)*.26+zr(i*4,t*4)*.125+zr(i*8,t*8)*.075}function Ws(i,t,e,n){let r=new ee,s=(o,a,c)=>r.setAttribute(o,new Nt(a,c));return s("position",i,3),e&&s("color",e,3),n&&s("uv",n,2),t&&r.setIndex(t),r.computeVertexNormals(),r}function ed(i){let t=Fe(84),e=nn(768,768,(n,r,s)=>{let o=n.createImageData(r,s);for(let a=0;a<r*s;a++){let c=a%r/r,l=Math.floor(a/r)/s,d=Ci(Math.cos(Be*c)*3+Math.sin(Be*l),Math.sin(Be*c)*3+3*Math.cos(Be*l))*.44+.81+t()*.175-.0875,u=Math.abs(Math.sin(16*c+Math.sin(l*Be)*.35)),f=i?d:d*(1-.17*Math.pow(Math.abs(c-.5)*2,4)-(u<.11?.07:0)),g=i?[118,167,57]:[197,132,78];for(let _=0;_<3;_++)o.data[4*a+_]=g[_]*f;o.data[4*a+3]=255}n.putImageData(o,0,0);for(let a=0;a<18e3;a++){let c=t()*r,l=t()*s,h=t()**5;n.fillStyle=i?a%2?"#476a2355":"#dee33b6b":a%2?"#79472c50":"#f9d29166",n.fillRect(c,l,1+h*4,t()*6)}if(!i)for(let[a,c,l]of[[168,28,.4],[273,42,1.3],[415,20,1.55],[555,38,.95],[599,18,2]])for(let h=0;h<s;h++){let d=Be*h/s+l,u=a+c*Math.sin(d)+Math.sin(d*2)*7,f=.05+.07*(.5+.5*Math.sin(d*3));n.fillStyle="rgba(91,41,23,"+f+")",n.fillRect(u-6,h,12,1),n.fillStyle="#ffd39250",n.fillRect(u+6,h,1.5,1),h%6===0&&(n.fillStyle="rgba(70,43,24,"+(.08+t()*.14)+")",n.fillRect(u-4,h,3,3),n.fillRect(u+1,h+2,4,2))}if(!i)for(let a=0;a<1600;a++){let c=t()*r,l=t()*s,h=1+t()**6*7;n.fillStyle="#643d2660",n.beginPath(),n.ellipse(c,l,h,h*.7,.2,0,Be),n.fill(),n.fillStyle=a%3?"#efbf854f":"#f8d59f91",n.fillRect(c-h*.7,l-h*.7,h*1.4,h*.7)}});return e.wrapS=e.wrapT=bi,e}var Il=new WeakMap;function li(i,t,e,n=245){if(!Il.has(i)){let s=[],o=i.onBeforeRender;Il.set(i,s),i.onBeforeRender=function(a,c,l,h){o?.call(this,a,c,l,h);let d=-l.position.z;for(let u of s)u.node.visible=d>=u.near&&d<=u.far}}let r=te(i);return Il.get(i).push({node:r,near:t-n,far:e+64}),r}var Vr=[303,339],sd=()=>re(988)-4,Ux=()=>re(321)-8,Dl=(i,t)=>Math.hypot((t+33)/16.5,(i-933)/57),od=i=>yt((i-303)/9)*yt((339-i)/9),Pl=i=>yt((i-535)/100)*yt((808-i)/80),Ll=i=>yt((i-133)/35)*yt((367-i)/48);function _n(i,t){let e=Math.abs(t)-3.65;if(e<=3)return re(i)+ke(i,e*Math.sign(t))-.015;let n=yt((e-3)/9),r=(Ci(t/20,i/23)-.46)*12,s=re(i)+ke(i,3*Math.sign(t))*(1-n)+n*(r+1-Math.max(0,e-18)*.58);if(i>=Vr[0]&&i<=Vr[1]&&(s-=od(i)*14*yt((e-3)/3)),t<-8&&i>850&&i<1016){let o=Dl(i,t),a=sd()-4+yt((o-.66)/.44)*7+r*.3;s=Yt(s,a,yt((1.4-o)/.24))}if(t>9&&i>594&&i<765){let o=yt((t-9)/7)*yt((39-t)/19);s+=(8+r*1.35)*o*yt((i-598)/54)*yt((760-i)/48)}return s}var rn=Kl;function Nx(i){let t=Fe(6012),e=nn(512,512,(s,o,a)=>{s.fillStyle="#4fbfca",s.fillRect(0,0,o,a);for(let c=0;c<2700;c++)s.fillStyle=c%5?"#23799343":"#e8ffff9a",s.fillRect(t()*o,t()*a,3+t()*29,.3+t()*1.6)});e.wrapS=e.wrapT=bi;let n=new Cs({map:e,vertexColors:!0,specular:7399679,shininess:44});function r(s,o,a,c){let l=[],h=[],d=[],u=[],f=Math.ceil(o-s),g=18;for(let _=0;_<=f;_++){let m=_/f*2-1,p=Yt(s,o,_/f),w=c?18.6*Math.sqrt(Math.max(0,1-m*m)):71;for(let S=0;S<=g;S++){let M=(c?-33:0)+(2*S/g-1)*w,C=c?Dl(p,M):Math.abs(m),I=yt((C-.48)*1.7);if(l.push(ne(p)+M,a,-p),h.push((ne(p)+M)/13,p/12),u.push(.36+I,.65+I*.54,.99),S<g&&_<f){let b=_*(g+1)+S,E=b+g+1;d.push(b,b+1,E,E,b+1,E+1)}}}de(li(i,s,o),Ws(l,d,u,h),n).receiveShadow=!0}r(869,997,sd(),!0),r(308,334,Ux(),!1)}var Ul=22;function Qa(i){let t=i/Ul;return 3.65+3+(70-3.65-3)*t*(.36+.64*t)}function ad(i){let t=ed(!1),e=new ve({map:t,bumpMap:t,bumpScale:.026,vertexColors:!0,roughness:1}),n=new Dn({map:ed(!0),vertexColors:!0}),r=60;for(let s=-24;s<1120;s+=r){let o=li(i,s,s+r,350);for(let a of[!0,!1]){let c=[],l=[],h=[],d=[];for(let u of a?[-1,1]:[-1,0,1]){let f=a?16:u?Ul:3;for(let g=0;g<=r*2;g++){let _=s+g*.5,m=ne(_),p=re(_),w=rn(_),S=Pl(_),M=Ll(_);for(let C=0;C<=f;C++){let I=C/f,b=a?u*3.65+6*I-3:u?u*Qa(u<0?f-C:C):(3.65-3)*(2*I-1),E=b-u*3.65,v=(C===0||C===f)&&Math.abs(b)<8,x=a?p+ke(_,E)+w:v?p+ke(_,b-Math.sign(b)*3.65):_n(_,b)-.07;if(c.push(m+b,x,-_),l.push(a?I:b/6,_/6),a){let T=1-.27*yt((Math.abs(E)-1.6)/1.4)+.13*(zr(_*.22,b*.68)-.5);d.push(T*(1+.14*S-.16*M),T*(1-.1*S-.14*M),T*(1-.16*S-.1*M))}else{let T=.5+Ci(b*.11,_*.095)*.81,R=b>10?yt((b-10)/6)*yt((39-b)/19)*S:0;d.push(T*(1+.7*S-.37*M),T*(1-.34*S-.28*M-.25*R),T*(1-.18*S+.35*M+R*.91))}if(C<f&&g<r*2){let T=c.length/3-1,R=T+f+1;h.push(T,T+1,R,R,T+1,R+1)}}}}de(o,Ws(c,h,d,l),a?e:n).receiveShadow=!0}}Nx(i)}function cd(i){let t=te(i),e=de(t,new Hi(1030,36,22),new mn({side:Oe,depthWrite:!1,uniforms:{sunAxis:{value:kt(-.56,.255,-1).normalize()}},vertexShader:"varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`
    varying vec3 ray;
    uniform vec3 sunAxis;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
      return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
    }
    void main(){
      vec3 d=normalize(ray);
      float sun=max(dot(d,sunAxis),0.);
      vec3 sky=mix(vec3(.81,.922,.99),vec3(.035,.365,.813),smoothstep(-.08,.23,d.y));
      sky=mix(sky,vec3(.006,.11,.45),smoothstep(.17,.71,d.y));
      // Thin streaks seen obliquely on the high, horizontal cloud layer.
      vec2 p=d.xz*vec2(.94,2.42)/max(.04,d.y+.065);
      p.y+=noise(p*.45)*.9;
      float mass=.48*noise(p)+.26*noise(p*2.07)+.15*noise(p*4.18)+.08*noise(p*8.41)+.03*noise(p*17.);
      float vapour=smoothstep(.51,.78,mass)*smoothstep(.016,.105,d.y);
      sky=mix(sky,vec3(1.,.992,.985),vapour*.81);
      gl_FragColor=vec4(sky+vec3(1.,.86,.58)*(.19*pow(sun,19.)+.47*pow(sun,198.)+1.8*pow(sun,8400.)),1.);
      #include <colorspace_fragment>
    }`}));e.renderOrder=4;let n=Fe(178),r=Float32Array.from({length:65536},n);function s(l,h){let d=Math.floor(l),u=Math.floor(h),f=d&255,g=d+1&255,_=(u&255)*256,m=(u+1&255)*256,p=l-d,w=h-u,S=p*p*(3-2*p),M=w*w*(3-2*w);return Yt(Yt(r[_+f],r[_+g],S),Yt(r[m+f],r[m+g],S),M)}function o(l,h,d){let u=l===0,f=l===2,g=d/8,_=Be/d,m=-.46,p=new Uint8Array(d*g*4),w=u?16:8,S=l*56+11,M=new Float32Array(d),C=new Float32Array(d),I=new Float32Array(d),b=[[-2.85,.117],[-2.29,.14],[-1.84,.061],[-1.37,.16],[-1.09,.11],[-.82,.125],[-.53,.184],[-.36,.13],[-.16,.081],[.045,.077],[.242,.148],[.335,.114],[.63,.072],[.86,.172],[1.09,.101],[1.48,.128],[1.87,.092],[2.39,.175],[2.86,.108]];for(let U=0;U<d;U++){let D=U*_-Math.PI;if(u){let k=.005;for(let[N,X]of b)k=Math.max(k,X-Math.abs(D-N)*(D<N?.74:.56));M[U]=k}else M[U]=f?-.267+.209*s(12*U/d,9.3)+.053*s(32*U/d,6.7)+.026*Math.cos(D*11):-.176+.214*s(13*U/d,36.7)+.047*s(43*U/d,12.3)+.032*Math.sin(D*10)}let E=Math.ceil((u?.5:.38)/_);for(let U=0;U<E;U++){let D=U*_;for(let N=0;N<d;N++){let X=N/d,et=(s(X*8,S+D*3)-.5)*D*1.85+.44*D*Math.cos(X*Be*6+l),nt=X+et/Be,G=nt*w,H=S+D*2.35,rt=nt*d,j=Math.floor(rt),V=Yt(M[j&d-1],M[j+1&d-1],rt-j),q=.5*Math.abs(s(G,H)-.5)+.265*Math.abs(s(G*4,H*2.5)-.5)+.14*Math.abs(s(G*16,H*7)-.5)+.063*Math.abs(s(G*32,H*14)-.5)+.032*Math.abs(s(G*64,H*32)-.5),it=f&&U===0?.009*n():0;C[N]=V+(.221-q)*(f?.133:.204)-D*(u?1.1:.98)+it}let k=-1;for(let N=0;N<d;N++){let X=C[N],et=(C[(N+1)%d]-C[(N+d-1)%d])/(2*_),nt=U?(I[N]-X)/_:1,G=1/Math.sqrt(1+et*et+nt*nt);k=Math.max(X,k-_*.75);let H=ae((.87*et+.47+.17*nt)*G),rt=yt(H*1.6)*ae(1-(k-X)*81),j=n()-.5,V,q,it;if(f){let xt=s(N/32,U/13)*.6+s(N/9,U/6)*.4,dt=rt*27+j*41+10*ae(X*7+1)+xt*41;V=11+dt,q=56+dt,it=51+dt*.44}else{let xt=yt((X+.081*G+.011*j-(u?.111:.138)+.019*Math.cos(N/d*Be*9))*57),dt=j*13;V=Yt(39+rt*74,107+rt*155,xt)+dt,q=Yt((u?64:77)+rt*68,153+rt*105,xt)+dt,it=Yt((u?102:99)+rt*48,208+rt*39,xt)+dt}let ct=ae((u?.34:f?.09:.26)+(.046-X)*(u?3.35:f?.88:1.88),.055,.89),st=ae(Math.round(Yt(V,185,ct)),0,255),ot=ae(Math.round(Yt(q,220,ct)),0,255),Vt=ae(Math.round(Yt(it,239,ct)),0,255),O=U===E-1?0:Math.max(0,Math.floor((X-m)/_)),Gt=U?Math.floor((I[N]-m)/_):O;for(let xt=O;xt<=Gt;xt++){let dt=(xt*d+N)*4;p[dt]=st,p[dt+1]=ot,p[dt+2]=Vt,p[dt+3]=255}I[N]=X}}for(let U=0;U<d;U++){let D=g-1;for(;D>0&&!p[(D*d+U)*4+3];)D--;let k=(D*d+U)*4;for(let N=D+1;N<g;N++){let X=(N*d+U)*4;p[X]=p[k],p[X+1]=p[k+1],p[X+2]=p[k+2]}}let v=new Tr(p,d,g,en);v.colorSpace=Ie,v.wrapS=bi,v.generateMipmaps=!0,v.minFilter=Hn,v.magFilter=fn,v.needsUpdate=!0;let x=[],T=[],R=[],A=144;for(let U=0;U<=A;U++){let D=U/A,k=Be*D-Math.PI,N=h*Math.sin(k),X=-h*Math.cos(k);if(x.push(N,-h*2,X,N,m*h,X,N,(m+g*_)*h,X),T.push(D,.002,D,0,D,1),U<A)for(let et=0;et<2;et++){let nt=U*3+et;R.push(nt,nt+3,nt+1,nt+3,nt+4,nt+1)}}let L=de(t,Ws(x,R,null,T),new Ze({map:v,alphaTest:.38,fog:!1}));L.renderOrder=3-l}o(0,830,4096),o(1,532,2048),o(2,321,2048);let a=new Dn({vertexColors:!0});a.onBeforeCompile=l=>{l.fragmentShader=l.fragmentShader.replace("#include <fog_fragment>","gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.51,.69,.73), smoothstep(50.,340.,vFogDepth)*.86);")};let c=92;for(let l=-96;l<1260;l+=144){let h=[],d=[],u=[];for(let f=0;f<=24;f++)for(let g=0;g<=c;g++){let _=(g-c/2)*6,m=-l-f*6,p=Ci(_*.019,m*.019),w=ld(_,m),S=.45+p*.67;if(h.push(_,w,m),u.push(.049*S,.22*S,.159*S),f&&g){let M=f*(c+1)+g,C=M-c-1;d.push(C-1,C,M-1,C,M,M-1)}}de(li(i,l,l+144,420),Ws(h,d,u),a)}return t}function ld(i,t){let e=yt((Math.abs(i)-42)/84);return-46+t*.135+e*(51*Ci(i*.019,t*.019)+10*Math.sin(t*.037)-14)}function Fx(){let i=Fe(892);return nn(1024,1024,t=>{function e(n,r,s,o,a,c){t.strokeStyle=c,t.lineWidth=a,t.beginPath(),t.moveTo(n,r),t.lineTo(s,o),t.stroke()}t.lineCap="round",e(768,1018,768,68,15,"#4b462d");for(let n=0;n<110;n++){let r=n/110,s=n%2?1:-1,o=1007-r*850,a=(.3+.7*Math.sin(Math.PI*(.24+.75*r)))*(.6+.4*i()),c=s*200*a,l=-85-54*i(),h=100+i()*36,d=22+i()*13+r*8;e(768,o,768+c,o+l,15,"hsl("+h+",33%,"+d+"%)");for(let u=0;u<34;u++){let f=u/34,g=768+c*f,_=o+l*f;e(g,_,g+s*(18+i()*28),_-16-i()*47,6+i()*9,"hsl("+h+",38%,"+(d+f*9+i()*11-10)+"%)")}}t.fillStyle="#513b2d",t.fillRect(247,95,17,929);for(let n=0;n<49;n++){let r=n/49,s=797*(1-r)+86,o=218*(1-.94*r)*(.64+.36*i());for(let a of[-1,1]){let c=o*(.69+.31*i()),l=36+i()*(88-r*36),h=16+12*i()+r*13;for(let d=0;d<38;d++){let u=d/38,f=256+a*u*c,g=s+u*l+Math.sin(u*3)*20,_=h+u*7+i()*10;e(f,g,f+a*(4+i()*24),g+i()*47+6,4+i()*13,"hsl("+(117+i()*27)+",37%,"+_+"%)")}}}e(256,18,256,112,8,"#50774c")})}function hd(){let i=[],t=[],e=[],n=[];function r(o,a,c,l,h,d){let u=i.length/3;for(let f=0;f<4;f++)i.push(...o[f]),e.push(d[f],d[f],d[f]);t.push(a,c,a+l,c,a+l,c+h,a,c+h),n.push(u,u+1,u+2,u,u+2,u+3)}function s(o,a,c,l,h,d,u){for(let f=0;f<o;f++){let g=a*Math.cos(f*Math.PI/o),_=a*Math.sin(f*Math.PI/o);r([[-g,0,-_],[g,0,_],[g,c,_],[-g,c,-_]],l,h,d,u,[.48,.48,1.1,1.1])}}return{quad:r,cross:s,build:()=>Ws(i,n,e,t)}}function nd(i){let t=Fe(126),e=hd();if(e.cross(3,i?.157:.218,1,0,0,.499,1),i)for(let n=0;n<9;n++){let r=n/9,s=11-Math.floor(6*r);for(let o=0;o<s;o++){let a=(o+.35*t())*Be/s+n*2.4,c=Math.cos(a),l=Math.sin(a),h=.25+.75*r+t()*.048,d=(.22-.19*r)*(.66+.39*t()),u=(.45+t()*.49)*d+.018,f=(m,p,w)=>[c*m-l*p,w,l*m+c*p],g=d*(.49+t()*.29),_=.57+.5*t()+.31*r;e.quad([f(0,-g*.21,h),f(0,g*.21,h),f(d,g,h-u+.012),f(d,-g,h-u-.012)],.501,0,.498,1,[.19,.19,_,_])}}return e.build()}function id(i){let t=new Ts(1,i),e=t.attributes.position,n=[],r=new gt;for(let s=0;s<e.count;s++){let o=e.getX(s),a=e.getY(s),c=e.getZ(s),l=.75+.32*zr(4*o+c,3*a);e.setXYZ(s,o*l+a*.14,a*l*.88,c*l),r.set(6710133).lerp(new gt(16774110),ae(a*.75+.57)),n.push(r.r,r.g,r.b)}return t.computeVertexNormals(),t.setAttribute("color",new Nt(n,3)),t}function Bx(){let i=Fe(946);return nn(256,256,(t,e,n)=>{let r=t.createImageData(e,n);for(let s=0;s<e*n;s++){let o=s%e,a=s>>8,c=Ci(o*.027,a*.084),l=152+c*86+i()*36+(c>.59?16:0),h=a<110&&Ci(o*.058,a*.052)>.65;r.data.set(h?[l*.74,l*.85,l*.43,255]:[l,l,l,255],4*s)}t.putImageData(r,0,0);for(let s=0;s<21;s++){let o=i()*e,a=i()*n;t.strokeStyle="#29203549",t.lineWidth=.55+i(),t.beginPath(),t.moveTo(o,a);for(let c=0;c<5;c++)o+=i()*13,a+=i()*16-10,t.lineTo(o,a);t.stroke()}})}function Ox(){let i=Fe(553);return nn(1024,512,t=>{function e(r,s,o,a,c,l){t.fillStyle=l,t.beginPath(),t.moveTo(r-c/2,s),t.quadraticCurveTo(r+o*.26-c/2,s+a*.77,r+o,s+a),t.quadraticCurveTo(r+o*.26+c/2,s+a*.67,r+c/2,s),t.fill()}function n(r,s,o,a,c,l){t.fillStyle=l,t.beginPath(),t.ellipse(r,s,o,a,c,0,Be),t.fill()}for(let r=0;r<8;r++){t.save(),t.translate(r%4*256,Math.floor(r/4)*256),t.beginPath(),t.rect(3,2,250,251),t.clip();let s=r>3;for(let o=0;o<84;o++){let a=54+i()*148,c=(a-128)*.54+i()*40-20,l=-(s?30+i()*77:54+i()*177);e(a,256,c,l,3+i()*11,"hsl("+(64+11*r+i()*16)+",54%,"+(26+i()*32)+"%)")}if(r===3)for(let o=-2;o<=2;o++)for(let a=0;a<12;a++){let c=a/12,l=128+o*c*48,h=246-c*(213-o*o*19);for(let d of[-1,1])n(l+d*9,h,17-9*c,5.6-c*3,-d*.68,"#6c9b3f")}if(s)for(let o=0;o<6;o++){let a=35+o*36,c=(r===5?117:35)+i()*69;if(t.strokeStyle="#618431",t.lineWidth=4,t.beginPath(),t.moveTo(128,254),t.lineTo(a,c),t.stroke(),r===5)for(let l=0;l<16;l++)n(a+(l%2-.5)*11,c-l*6,10-l*.44,7,.12,l%2?"#9368ff":"#dfb3ff");else{for(let l=0;l<7;l++){let h=l*Be/7;n(a+Math.sin(h)*11,c+Math.cos(h)*11,7,11,-h,["#fffceb","#ffffff","#ff7044","#ffdc1e"][r-4])}n(a,c,8,7,0,r===4?"#ffc020":"#9b4923")}}t.restore()}})}function rd(i){let t=hd();for(let e=0;e<4;e++){let n=e+(i?4:0),r=n%4/4,s=i?0:.5,o=Math.cos(e*2.4)*.37,a=Math.sin(e*2.4)*.37;for(let c=0;c<2;c++){let l=e+c*Math.PI*.5,h=Math.cos(l)*.37,d=Math.sin(l)*.37,u=.51+e%3*.23;t.quad([[o-h,0,a-d],[o+h,0,a+d],[o+h,u,a+d],[o-h,u,a-d]],r,s,.25,.5,[.4,.4,1.12,1.12])}}return t.build()}function ud(i){let t=Fe(447),e=new Se,n=new gt,r=S=>new Dn({map:S,side:Ee,vertexColors:!0,alphaTest:.38}),s=r(Fx()),o=r(Ox()),a=new Dn({map:Bx(),vertexColors:!0}),c=nd(!0),l=nd(!1),h=id(1),d=id(0),u=rd(!1),f=rd(!0);function g(S,M,C,I,b=!1){if(!I.length)return;let E=new ii(M,C,I.length);I.forEach(([v,x,T,R,A,L,U,D],k)=>{e.position.set(v,x,T),e.scale.set(R,A,L),e.rotation.y=U,e.updateMatrix(),E.setMatrixAt(k,e.matrix),E.setColorAt(k,n.set(D))}),E.receiveShadow=!0,E.castShadow=b,S.add(E)}let _=s.clone();_.onBeforeCompile=S=>{S.fragmentShader=S.fragmentShader.replace("#include <fog_fragment>","gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.51,.69,.73), smoothstep(30.,320.,vFogDepth)*.86);")};let m=Fe(230);for(let S=-60;S<1210;S+=120){let M=[];for(let C=0;C<900;C++){let I=(C%2?1:-1)*(65+m()*147),b=-S-m()*120,E=4+m()*12;M.push([I,ld(I,b)-2,b,E,E,E,m()*Be,C%2?8562081:12177105])}g(li(i,S,S+120,330),l,_,M)}function p(S,M){let C=Math.abs(M);if(C<3.65-3)return _n(S,M)-.07;let I=0;for(;I<Ul-1&&Qa(I+1)<C;)I++;let b=Qa(I),E=Qa(I+1),v=Math.sign(M),x=I?_n(S,b*v)-.07:re(S)+ke(S,v*3);return Yt(x,_n(S,E*v)-.07,(C-b)/(E-b))}let w=[new gt(4,.85,.13),new gt(2.8,.5,.13),new gt(3.4,1,.19)];for(let S=-25;S<1110;S+=50){let M=[],C=[],I=[],b=[],E=[],v=[],x=li(i,S,S+50,220),T=li(i,S,S+50,88);for(let R=0;R<155;R++){let A=S+t()*50,L=(R%2?-1:1)*(10+t()**1.22*50),U=A<14||A>1005||bn.some(nt=>A>=nt.s-15&&A<=nt.s+nt.flight+17),D=A>359&&A<559;if(Math.abs(L)<(U?22:13)&&(U||t()<.45)||D&&Math.abs(L)<28&&t()<.81||Dl(A,L)<1.15||od(A)>.05||t()>.75+.25*Ll(A))continue;let k=Math.abs(L)<21,N=((k?2.5:4.2)+t()**1.63*(k?5:8))*(1+.33*Ll(A)),X=N*(.63+.76*t()),et=t()<Pl(A)*.75?w[R%3]:[14609078,11130083,7841972,16178037,11531989,14941642][R%6];(k?M:C).push([ne(A)+L,p(A,L)-.32,-A,X,N,X,t()*Be,et])}for(let R=0;R<490;R++){let A=S+t()*50,L=t()<.5?-1:1,U=R%5===0,D=L*(U?t()*.51:6.72+t()**1.8*6.9);if(A>=Vr[0]&&A<=Vr[1])continue;let k=p(A,D),N=D+ne(A),X=t()*Be;if(R%11===0&&!U){let et=.18+t()**2*Math.min(1.85,Math.abs(D)-6.59);I.push([N,k-.09,-A,et,et*(.55+t()*.75),et*(.67+t()*.8),X,[12630188,15259575,10658728,11901565][R%4]])}else{let nt=Ci(A*.11,D*.3)>.52&&t()<(A>367&&A<568?.96:.42),G=(U?.18:.24)+t()*(nt?.53:.39),H=nt?16777215:Pl(A)>.6?16757830:[12508308,15132813,11980930,15663051][R%4];(nt?v:E).push([N,k-.055,-A,G*1.4,G,G*1.4,X,H])}if(R%3===0&&rn(A)===0){let et=(t()<.5?-1:1)*(2.33+t()*.59),nt=.021+t()**3*.113;b.push([ne(A)+L*3.65+et,re(A)+ke(A,et),-A,nt,nt*.72,nt*1.42,X,R%5?11762002:14988415])}}for(let R=0;R<52;R++){let A=S+t()*50;if(A<617||A>750)continue;let L=12.2+t()*5,U=.6+t()*2.3,D=p(A,L)-1.36;I.push([ne(A)+L,D,-A,U*1.2,U*2,U*1.39,t()*.6,[14194021,10312514,14266757][R%3]])}g(x,c,s,M,!0),g(x,l,s,C),g(x,h,a,I,!0),g(T,d,a,b),g(T,u,o,E),g(T,f,o,v)}}var kx=new gt(16775399),Nl=new gt(16776694),zx=new gt(16236684),Vx=new gt(6831404),Hx=new gt(6831404),dd={Shuki:{coat:15840619,collar:548351,blaze:.031,phase:0,yaw:.91},Taco:{coat:15112776,collar:16717619,blaze:.011,phase:2.4,yaw:-.44}};function pd(i,t){let e=i.length-1,n=Math.min(e-1,Math.floor(t*e)),r=t*e-n;return i[n].map((s,o)=>{let a=i[Math.max(n-1,0)][o],c=i[n+1][o],l=i[Math.min(n+2,e)][o];return s+.5*r*(c-a+r*(2*a-5*s+4*c-l+r*(3*(s-c)+l-a)))})}function Gx(){let i=Fe(5912);return nn(512,512,t=>{t.fillStyle="#f1f1f1",t.fillRect(0,0,512,512);for(let e=0;e<37e3;e++){let n=i()*512,r=i()*512;t.strokeStyle=e%3?"#ffffffaa":"#9c80602a",t.lineWidth=.28+i()*.78;let s=Math.sin((n-256)*Math.PI/256)*2.7+i()*3-1.5;t.beginPath(),t.moveTo(n,r),t.lineTo(n+s,r+5+i()*10),t.stroke()}})}function Hr(i,t,e,n,r=32){let s=[],o=[],a=[],c=[],l=r,h=(e.length-1)*3,d=Fe(7925+r),u=new gt;for(let _=0;_<=h;_++){let m=pd(e,_/h),[p,w,S,M]=m;for(let C=0;C<=l;C++){let I=(C/l-.5)*Math.PI*2,b=Math.sin(I),E=Math.cos(I),v=[w*b,p,Yt(S,M,(1+E)*.5)];if(n(u,v,m,b,E,_/h),s.push(...v),o.push(C/l,_/h),u.multiplyScalar(.99+d()*.045).toArray(a,a.length),C<l&&_<h){let x=_*(l+1)+C;c.push(x,x+1,x+l+1,x+1,x+l+2,x+l+1)}}}let f=new ee;f.setAttribute("position",new Nt(s,3)),f.setAttribute("color",new Nt(a,3)),f.setAttribute("uv",new Nt(o,2)),f.setIndex(c),f.computeVertexNormals();let g=de(i,f,t);return g.castShadow=g.receiveShadow=!0,g}function Wx(i,t,e,n){let r=te(i,t*.107,.068,-.047),s=new gt(12284262),o=new gt(16768959);return Hr(r,n,[[-.057,.025,-.03,.03],[-.01,.074,-.052,.046],[.044,.088,-.058,.047],[.099,.077,-.046,.043],[.173,.054,-.034,.033],[.213,.033,-.021,.023],[.23,.018,-.012,.012],[.237,.001,-.001,.001]],(a,c,l,h,d,u)=>{let f=yt((d-.36)*2.1)*yt((u-.11)*6)*yt((.87-u)*5.5);c[2]-=f*.048*(1-u*.46),c[0]+=t*.046*u,a.copy(e).lerp(o,yt((d-.12)*3)*yt((.96-u)*7)).lerp(s,f*(1-u*.32))},40),r}var md=[[-.162,.002,-.01,.023,.01,.052],[-.146,.055,-.071,.093,.052,.054],[-.128,.096,-.115,.116,.088,.059],[-.11,.11,-.131,.126,.104,.063],[-.084,.133,-.149,.133,.127,.066],[-.05,.149,-.15,.14,.118,.058],[-.014,.159,-.151,.142,.048,.049],[.015,.158,-.151,.144,.017,.044],[.052,.153,-.148,.143,.003,.04],[.089,.141,-.127,.137,0,.04],[.126,.114,-.1,.113,0,.04],[.151,.08,-.065,.084,0,.04],[.165,.044,-.033,.053,0,.04],[.171,.001,.009,.011,0,.04]];function gd(i,t,e){let n=t[0],r=Math.exp(-(((i-.071)/.036)**2+((n-.046)/.018)**2)),s=Math.exp(-(((i-.071)/.031)**2+((n-.014)/.023)**2)),o=t[4]*Math.exp(-.5*(i/t[5])**2)+.009*r-.006*s;return Yt(t[2],t[3],(1+e)*.5)+Math.max(0,e)*o}function tc(i,t){let e=0,n=1,r;for(let s=0;s<12;s++){let o=(e+n)*.5;r=pd(md,o),r[0]<t?e=o:n=o}return gd(i,r,Math.sqrt(Math.max(0,1-(i/r[1])**2)))}function Xx(i,t,e,n){Hr(i,n,md,(r,s,o,a,c)=>{let l=Math.abs(s[0]),h=s[1],d=yt(c*2),u=Math.exp(-(((l-.074)/.037)**2+((h-.056)/.023)**2)),f=((l-.072)/.046)**2+((h-.012)/.032)**2,g=yt((-.031-h+.019*Math.cos(24*l))/.044),_=t.blaze*(1-.36*yt((h-.06)/.081))+.072*yt((.019-h)/.078),m=.014+.022*yt((.013-h)/.034),p=yt((_-l)/m+.5);r.copy(e).lerp(zx,.12+.22*Math.abs(a)),r.lerp(Nl,Math.max(g,p*d)).lerp(kx,u*.73*d),r.lerp(Vx,d*yt((1.6-f)*.67)*.68),s[2]=gd(l,o,c)},112)}function qx(i,t,e){let n=[],r=[],s=[],o=[],l=new gt(5452581),h=new gt(592144),d=new gt,u=new gt(3218969),f=new gt(16776692);for(let _=0;_<=22;_++){let m=_/22;for(let p=0;p<=36;p++){let w=p/36*2-1,S=.072+t*w*.027,M=Math.pow(Math.max(0,1-w*w),.77),C=.015+t*w*.004,I=C+M*Yt(-.014,.019,m),b=M*Math.sin(m*Math.PI),E=C+.004*M+(m-.5)*.003*M;n.push(t*S,I,tc(S,I)+.0016+.007*b),r.push(t*S,E,tc(S,E)+.0018);let v=Math.hypot(w*.024,I-.017),x=Math.min(m,1-m)*M;d.copy(h).lerp(l,yt((v-.008)/.005)*yt((.022-v)/.005)*(.84-.46*m)),d.lerp(u,yt((.085-x)/.066));let T=(R,A,L)=>yt(1.25-Math.hypot(w*.027-R,I-A)/L);if(d.lerp(f,Math.max(T(-.006,.022,.0045),T(.004,.012,.0024)*.46)),d.toArray(s,s.length),p<36&&_<22){let R=_*37+p;o.push(R,R+1,R+36+1,R+1,R+36+2,R+36+1)}}}let g=new ee;return g.setAttribute("position",new Nt(n,3)),g.setAttribute("color",new Nt(s,3)),g.setIndex(o),g.computeVertexNormals(),g.morphAttributes.position=[new Nt(r,3)],de(i,g,e)}function fd(i,t){let{position:e,normal:n}=i.geometry.attributes,r=new z,s=new z,o=new z;for(let a=0;a<e.count;a++){s.fromBufferAttribute(e,a),t&&s.add(t);let{x:c,y:l,z:h}=s,d=Math.sign(c),u=h>-.22,f=h-(u?.027:-.421),g=Math.hypot((Math.abs(c)-.087)/.102,f/(u?.114:.14)),_=yt((1.17-g)/.52)*yt((l-.081)/.045)*yt((.264-l)/.057);_&&(r.fromBufferAttribute(n,a),o.set(c-d*.057,(l-.213)*.51,f*.79+(u?.031:-.018)).normalize(),r.lerp(o,_).normalize(),n.setXYZ(a,r.x,r.y,r.z))}}function Fl(i,t){let e=t?dd.Shuki:dd.Taco,n=new gt(e.coat),{ball:r,tube:s,ring:o,bake:a}=xn(),c=te(i),l=te(c,0,0,.087),h=te(l),d=te(l,0,.516,.048),u=te(d,0,-.109,.236),f=te(h,0,.248,-.552),g=new ve({map:Gx(),vertexColors:!0,roughness:.96,side:Ee}),_=new ve({vertexColors:!0,roughness:.47}),m=new ve({vertexColors:!0,roughness:.68});h.rotation.y=e.yaw,c.rotation.x=-.124;let p=[],w=[],S=[],M=Hr(h,g,[[.089,.002,-.21,-.206],[.105,.084,-.45,-.012],[.129,.121,-.504,.076],[.162,.147,-.543,.139],[.214,.167,-.579,.181],[.276,.171,-.562,.192],[.302,.158,-.513,.183],[.315,.153,-.44,.177],[.321,.15,-.31,.174],[.332,.148,-.165,.171],[.351,.141,-.121,.165],[.387,.132,-.106,.144],[.42,.121,-.094,.137],[.466,.081,-.071,.125],[.48,.003,-.002,.002]],(x,T,R,A)=>{let[,L,U]=T,D=yt((.35-L)/.05);T[0]=R[1]*Math.sign(A)*Math.abs(A)**(1-.28*D);let k=yt((U+.156+.034*Math.sin(T[0]*26))/.094);x.copy(n).lerp(Nl,Math.max(k,yt((.216-L)/.088)));let N=.026*yt((L-.12)/.19)*yt((U+.315)/.196);T[0]-=N*Math.sin(e.yaw),T[2]+=N*(Math.cos(e.yaw)-1),x.multiplyScalar(1-.14*yt((L-.325)/.066))},72);fd(M);let C=new gt(e.collar);Hr(l,g,[[.324,.147,-.133,.167],[.328,.154,-.138,.177],[.334,.155,-.139,.179],[.344,.153,-.136,.176],[.349,.15,-.131,.169],[.35,.14,-.125,.162]],(x,T)=>{x.copy(C).multiplyScalar(T[1]>.327&&T[1]<.348?1.2:.82),T[1]-=.011*yt(T[2]/.17)},56),o(l,15841099,0,.305,.188,.012,.0034,18),r(l,16299568,0,.278,.197,.024,.027,.008),r(l,10377238,0,.273,.205,.01,.009,.003);for(let x of[-1,0,1])r(l,10377238,x*.009,.284-(x?.003:0),.205,.003,.004,.003);a(l),r(f,e.coat,0,.012,-.039,.058,.059,.079),r(f,16772038,0,.024,-.088,.046,.043,.045),a(f);for(let x of[-1,1]){for(let T of[!0,!1]){let R=te(h,x*.087,.18,T?.027:-.421);T&&S.push(R);let A=Hr(R,g,[[-.192,0,.016,.016],[-.189,.03,-.024,.067],[-.18,.048,-.04,.085],[-.165,.055,-.046,.092],[-.15,.051,-.045,.086],[-.137,.043,-.042,.065],[-.117,.039,-.04,.045],[-.093,.04,-.043,.042],[-.05,.053,T?-.054:-.098,.06],[.015,.057,T?-.076:-.111,.063],[.074,.053,-.071,.051],[.113,.003,-.005,.005]],(L,U,D,k,N)=>{L.copy(Nl).lerp(n,yt((U[1]+.067)/.076)*(T?0:.94));let X=yt((N-.22)/.5)*yt((-.118-U[1])/.032)*yt((U[1]+.192)/.014),et=Math.exp(-(((Math.abs(k)-.366)/.13)**2))*X;U[2]+=.006*X-.009*et,U[1]+=.003*X-.004*et,L.multiplyScalar(1-.28*et)},44);fd(A,R.position)}p.push(Wx(d,x,n,g)),w.push(qx(d,x,m))}Xx(d,e,n,g);let I=te(d,0,-.063,.25);Hr(I,_,[[-.026,.004,.006,.019],[-.021,.014,-.007,.025],[-.012,.029,-.013,.031],[.004,.037,-.016,.032],[.015,.033,-.013,.024],[.022,.022,-.007,.021],[.023,.002,.002,.01]],(x,T)=>x.set(1381657).lerp(Hx,yt((T[1]-.011)/.03)*.23),32);for(let x of[-1,1]){r(I,328711,x*.021,-.002,.028,.009,.005,.004).rotation.z=x*.48;for(let T=0;T<4;T++){let R=.041+.01*(T%2),A=-.071-Math.floor(T/2)*.009;r(d,11835779,x*R,A,tc(R,A),.0016,.0016,.0016)}}a(I);let b=[],E=[];for(let x=0;x<=48;x++){let T=x/24-1,R=.086*T,A=Math.abs(T),L=-.107+.022*A*A*A-.002*Math.sin(A*4),U=(t?.002:.00145)+(t?.012:.001)*yt((.77-A)/.55);for(let D of[-1,1]){let k=L+D*U;b.push(R,k,tc(Math.abs(R),k)+.002)}x>0&&E.push(2*x-2,2*x,2*x-1,2*x-1,2*x,2*x+1)}let v=new ee;return v.setAttribute("position",new Nt(b,3)),v.setIndex(E),v.computeVertexNormals(),de(d,v,new ve({color:t?3414814:6832179})),a(d),r(u,15694213,0,-.019,.003,.024,.031,.011),s(u,12210789,[0,-.003,.014],[0,-.037,.014],.0012),a(u),{root:c,pose(x){let T=x+e.phase,R=Math.sin(T*3.44),A=Math.sin(T*7.75),L=yt((Math.sin(T*.87)-.48)/.5),U=(t?1:-1)*(.12*L+.033*Math.cos(2.3*T)),D=Math.max(0,1-Math.abs((T+1.27)%(t?4.3:3.74)-.32)/.088);d.rotation.set(.118+.043*A,Math.sin(T*1.24)*.16+(t?.24:-.2),U),d.position.y=.506+.004*R+.004*A,u.rotation.x=-.2+.095*A,u.scale.y=t?.83+A*.091+.12*L:.1+L*.49,u.visible=u.scale.y>.42,f.rotation.y=.67*Math.sin(T*10)*(L+.42);for(let k=0;k<2;k++){let N=k?1:-1;w[k].morphTargetInfluences[0]=D;let X=Math.max(0,Math.sin(T*1.38+k*1.87))**14;p[k].rotation.set(-.08+X*.19,-N*.23,-N*(.33+.016*R+.17*X)),S[k].rotation.x=(!t&&k===1?-.14:0)-.25*Math.max(0,Math.sin(.89*T+k*3.1))**18}}}}var Wn=Math.PI*2,Gr=(i,t)=>Math.exp(-((i/t)**2));function ec(i,t){let e=Math.abs(i),n=t?.048+.005*Gr(e,.066)-.011*yt((e-.18)/.68):.046+.005*Gr(e,.46),r=Yt(n,.004,yt((e-.78)/.64))-.022*Gr(e-1.344,.105);return Yt(r,t?-.107:-.091,yt((e-1.78)/.57))}function xd(i,t,e,n){let r=yt((.015-t)/.12),s=yt((t-.068)/.064),o=(n?.14:.134)+e-.018*r-.01*s,a=.157+e-.033*r-.011*s;return[o*Math.sin(i),t,.007-a*Math.cos(i)-.018*r]}function _d(i,t){let e=[],n=[],r=[],s=Fe(t?1437:891),o=new gt(t?2562074:2168346),a=new gt(t?5320745:4532258),c=new gt(t?10049081:8538156),l=new gt(t?12814437:11763817),h=new gt;function d(m,p,w,S=!1){let M=e.length/3,C=m+(S?0:1);for(let I=0;I<=p;I++)for(let b=0;b<C;b++){let E=w(b/m,I/p);if(e.push(...E),n.push(h.r,h.g,h.b),I&&b<m){let v=M+(I-1)*C+b,x=M+(I-1)*C+(b+1)%C;r.push(v,x,x+C,v,x+C,v+C)}}}d(112,8,(m,p)=>{let w=(m-.5)*Wn,S=Yt(.114,ec(w,t),p),M=.006-.004*p+8e-4*Math.cos(w*36+p);return h.copy(o).lerp(a,.18+.15*Math.sin(w*53+p*2)),t?h.lerp(l,.37*Gr(w,.015)):h.lerp(l,.43*yt((p-.46)/.54)*yt((Math.abs(w)-.95)/.44)),xd(w,S,M,t)},!0);function u(m,p,w,S=!1){let M=s(),C=s(),I=s()*.46+.24;d(S?1:5,S?6:8,(b,E)=>{let[v,x,T]=m(E),R=2*b-1,A=p*(1-E**2.1),L=1-R*R,U=Gr(b-I,.14)*Gr(E-.47,.27);return h.copy(o).lerp(a,.22+.5*M+.18*L).lerp(c,S?.21*C:(.1+.42*C)*U).multiplyScalar((.75+.23*L)*(1-.19*E)),xd(v+A*R,x,T+w*L*(1-E*E),t)})}for(let m of[-1,1]){let I=function(v){let x=p.getPointAt(v);return p.getTangentAt(v,C),M.crossVectors(C,w).normalize(),S.crossVectors(M,C).normalize(),x};var _=I;if(t){for(let v=0;v<16;v++){let x=v/15,T=.135+x*1.26,R=.025+.62*x*x,A=ec(T,!0)-.002-s()*.004,L=.057+.021*x,U=.005+.003*s();u(D=>[m*Yt(R,T,D*(.72+.28*D)),Yt(L,A,Math.sin(D*1.49)),U+.002*Math.sin(D*Math.PI)],.021+.089*x,.005)}for(let v=0;v<15;v++){let x=.56+.607*s(),T=x+.105+.1*s(),R=ec(T,!0)-.003-s()*.007;u(A=>[m*Yt(x,T,A),Yt(.058,R,A)+.004*Math.sin(A*Wn),.006+.005*Math.sin(A*Math.PI)],.004+s()*.006,0,!0)}}else for(let v=0;v<20;v++){let x=.018+v*.061+s()*.037,T=.038+s()*.011-.028*yt((x-.81)/.45),R=.057+.045*Math.cos(7*x)+.021*s(),A=.008+s()*.005,L=D=>[m*x-R*(1-D)+.041*Math.sin(D*Math.PI),Yt(.092,T,D),A+.004*Math.sin(D*Math.PI)];u(L,.049+s()*.052,.004);let U=s()>.5?1:-1;u(D=>{let[k,N,X]=L(D);return[k+U*.032,N-.002*D,X+.002]},.006+s()*.006,0,!0)}for(let v=0;v<21;v++){let x=1.29+v*.091,T=ec(x,t)-s()*.009,R=.073-.076*yt((x-1.46)/1.15),A=t?.19:.065;u(L=>[m*(x-A*(1-L)),Yt(R,T,L),.002+.005*Math.sin(L*Math.PI)],.036+s()*.039,.002)}if(!t)continue;let p=new Tn([kt(.115*m,.018,.078),kt(.14*m,-.043,.102),kt(.181*m,-.099,.165),kt(.2*m,-.126,.213),kt(.211*m,-.15,.277),kt(.208*m,-.19,.322),kt(.201*m,-.238,.365)]),w=kt(1,0,0),S=kt(),M=kt(),C=kt();for(let v=0;v<3;v++){let x=Wn*v/3,T,R;d(8,64,(A,L)=>{if(A===0){T=I(L);let N=L*Wn*2.25+x+.28*m;R=1-.29*L-.44*yt((L-.91)/.09),T.addScaledVector(S,.016*R*Math.sin(N)).addScaledVector(M,.0094*R*Math.sin(2*N))}let U=A*Wn,D=.014*R,k=(.5+.5*Math.sin(L*27+x))**3;return h.copy(o).lerp(a,.46+.36*Math.cos(3*U+x)).lerp(c,.43*k*(.5+.5*Math.cos(U*2+x))),T.clone().addScaledVector(S,D*Math.cos(U)).addScaledVector(M,D*Math.sin(U)).toArray()},!0)}let b=I(1),E=new gt(15684238);d(12,6,(v,x)=>{let T=.015+.002*Math.sin(Math.PI*x)+.0015*Math.sin(Wn*x)**2;return h.copy(E).multiplyScalar(.62+.57*Math.sin(Wn*x)**2),b.clone().addScaledVector(S,T*Math.cos(v*Wn)).addScaledVector(M,T*Math.sin(v*Wn)).addScaledVector(C,(x-.5)*.019).toArray()},!0);for(let v=0;v<12;v++){let x=Wn*v/12,T=.045+s()*.035,R=s()-.5;d(3,6,(A,L)=>{let U=x+(A-.5)*(1-.96*L*L),D=.008+.012*Math.sin(L*2.55);return h.copy(o).lerp(a,.45+.35*Math.sin(Math.PI*A)),b.clone().addScaledVector(S,D*Math.cos(U)-m*.018*L*L).addScaledVector(M,D*Math.sin(U)+.029*R*L*L).addScaledVector(C,T*L).toArray()})}}let f=new ee;f.setAttribute("position",new Nt(e,3)),f.setAttribute("color",new Nt(n,3)),f.setIndex(r),f.computeVertexNormals();let g=de(i,f,new ve({vertexColors:!0,roughness:.6,side:Ee}));return g.castShadow=g.receiveShadow=!0,g}var Bl=2*Math.PI,ji=(i,t)=>Math.exp(-i*i/(t*t));function Fn(i,t,e){let n=[],r=[],s=[],o=new gt;for(let c=0;c<=t;c++)for(let l=0;l<=i;l++){let[h,d,u,f,g=1]=e(l/i,c/t);if(r.push(h,d,u),o.set(f).multiplyScalar(g),s.push(o.r,o.g,o.b),c&&l){let _=c*(i+1)+l;n.push(_-i-2,_-1,_,_-i-2,_,_-i-1)}}let a=new ee;return a.setAttribute("position",new Nt(r,3)),a.setAttribute("color",new Nt(s,3)),a.setIndex(n),a.computeVertexNormals(),a}function Ol(i,t,e={}){let n=de(i,Ka(t),new ve({vertexColors:!0,side:Ee,roughness:.76,...e}));n.receiveShadow=!0,n.castShadow=!0;for(let r of t)r.dispose();return n}function Yx(i){let t=i?[[-.153,.005,.009,-.075],[-.147,.044,.044,-.063],[-.125,.086,.085,-.042],[-.094,.115,.113,-.022],[-.06,.134,.131,-.009],[-.034,.138,.14,-.002],[0,.135,.145,.002],[.055,.139,.155,.008],[.102,.134,.149,.015],[.155,.092,.109,.016],[.186,.001,.004,.017]]:[[-.17,.006,.01,-.07],[-.164,.041,.046,-.065],[-.143,.078,.088,-.04],[-.115,.104,.108,-.026],[-.068,.128,.133,-.009],[-.042,.13,.14,-.003],[0,.129,.144,.001],[.054,.133,.154,.006],[.115,.124,.146,.016],[.16,.087,.111,.019],[.188,.001,.002,.017]];return e=>{let n=1;for(;n<t.length-1&&t[n][0]<e;)n++;let r=t[Math.max(0,n-2)],s=t[n-1],o=t[n],a=t[Math.min(t.length-1,n+1)],c=ae((e-s[0])/(o[0]-s[0])),l=c*c,h=d=>s[d]+c*(o[d]-r[d])*.5+l*(r[d]-2.5*s[d]+2*o[d]-.5*a[d])+c*l*(1.5*(s[d]-o[d])+.5*(a[d]-r[d]));return[h(1),h(2),h(3)]}}function $x(i,t,e,n,r){let{geometry:s,material:o}=i,a=s.getAttribute("position"),c=[],l=[],h=e?[[-.153,1337,658,1300],[-.084,1337,552,1340],[-.055,1337,497,1350],[-.012,1333,418,1360],[.023,1333,363,1350],[.078,1332,276,1340]]:[[-.17,453,627,1370],[-.098,455,514,1410],[-.055,456,445,1430],[-.009,453,364,1440],[.023,451,310,1440],[.078,449,227,1440]];for(let d=0;d<a.count;d++){let u=a.getX(d),f=a.getY(d),g=a.getZ(d),_=1;for(;_<h.length-1&&h[_][0]<f;)_++;let m=h[_-1],p=h[_],w=ae((f-m[0])/(p[0]-m[0])),S=v=>Yt(m[v],p[v],w),[,M,C]=r(f),I=(C-g)/M,b=S(1)-u*S(3),E=S(2);c.push(b/1774,1-E/887),l.push(yt((I-.13)/.4)*yt((f-h[0][0])/.026)*yt((.076-f)/.026)*yt(((e?178:180)-Math.abs(u)*S(3))/31))}s.setAttribute("uv",new Nt(c,2)),s.setAttribute("ink",new Nt(l,1)),t.visible=!1,o.map=n,o.onBeforeCompile=d=>{d.vertexShader=`attribute float ink; varying float vInk;
`+d.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vInk = ink;`),d.fragmentShader=`varying float vInk;
`+d.fragmentShader.replace("#include <map_fragment>","").replace("#include <color_fragment>",`
        diffuseColor.rgb=mix(vColor.rgb, texture2D(map,vMapUv).rgb, vInk);
      `).replace("#include <opaque_fragment>",`
        outgoingLight = mix(outgoingLight, diffuseColor.rgb, vInk*.66);
        #include <opaque_fragment>
      `)},o.needsUpdate=!0}function vd(i,t){let e=te(i),n=t,r=n?16763544:16760201,s=new gt(r),o=new gt(15169913),a=new gt(8737099),c=Yx(n),l=[],h=te(e),d=n?.058:.06,u=n?-.012:-.009,f=n?-.084:-.098,g=(b,E,v,x)=>ji(b,v)*ji(E,x);function _(b,E){let v=Math.abs(b),x=v-d,T=E-u;return .013*g(x,T,.036,.021)-.008*g(x,T-.026,.043,.017)-(n?.012:.009)*g(x-.019,T+.038,.035,.032)-(n?.014:.018)*g(b,E+.023,.016,.047)-(n?.018:.021)*g(b,E+.052,.018,.015)-.011*g(v-.018,E+.058,.009,.009)-.006*g(b,E-f,.048,.025)-.007*g(b,E-f+.036,.038,.017)+.003*g(b,E-f-.014,.005,.012)+.003*g(v-.046,E-f-.006,.008,.008)}function m(b,E){let[v,x,T]=c(E);return T-x*Math.sqrt(Math.max(0,1-(b/v)**2))+_(b,E)}let p=n?-.153:-.17;l.push(Fn(100,72,(b,E)=>{let v=(b-.5)*Bl,x=Yt(p,.186,E),[T,R,A]=c(x),L=-T*Math.sin(v),U=yt(Math.cos(v)*3),D=Math.abs(L),k=s.clone().lerp(o,.47*U*g(D-.079,x+.053,.04,.037)).lerp(a,.34*U*g(D-d,x-u,.036,.021)),N=.99-.27*yt((x-.022)*15)-.18*ji(x+.154,.023)+.032*Math.cos(v*4)-U*(.08*g(D-.022,x+.037,.009,.025)+.17*g(D,x+.064,.025,.008)+.1*g(D,x-f+.014,.028,.007)+.12*g(D-.038,x-f-.004,.009,.008));return[L,x,A-R*Math.cos(v)+U*_(L,x),k,N]}));let w=Ol(e,l.splice(0),{roughness:.89,emissive:3086092,emissiveIntensity:.6}),{ball:S,ring:M,bake:C}=xn();for(let b of[-1,1]){S(e,r,.135*b,-.033,.013,n?.024:.029,.043,.025),S(e,14062205,.15*b,-.036,.011,.007,.022,.013);let E=M(e,16238766,b*.151,-.03,.014,.018,.0042,16);E.rotation.y=Math.PI/2,E.scale.y=1.48,l.push(Fn(10,4,(U,D)=>{let k=b*(.0105+.0105*U),N=-.0615+(D-.62)*.003*Math.sin(U*Math.PI)-.0015*U;return[k,N,m(k,N)-9e-4,10446171,.98+.45*D]}));let v=n?.0253:.0238,x=(U,D)=>{let k=2*U-1,N=Math.pow(Math.max(0,1-k*k),.75),X=b*(d+v*k),nt=u+(n?.0018:.0022)*k+N*Yt(n?-.0082:-.0086,n?.0107:.0102,D);return[X,nt,m(X,nt)-.0014-.006*N*(1-(D*2-1)**2)]};l.push(Fn(50,22,(U,D)=>{let[k,N,X]=x(U,D),et=Math.hypot(k-b*d,N-u-.001)/(n?.0123:.0122),nt=et<.59?1052182:et<.94?D<.48?5518123:2759451:et<1.1?2364954:16246751;return[k,N,X,nt,1-.27*D]}));let[T,R,A]=x(.5-b*.062,.71);S(h,16777215,T,R,A-.0015,.0021,.0021,.0013);for(let U of[!1,!0])l.push(Fn(24,4,(D,k)=>{let[N,X,et]=x(D,+U),nt=Math.sin(Math.PI*D)**.6,G=X+(U?.008:-.004)*k*nt,H=U?k<.1?5649197:k>.95?14131851:16106924:15645360;return[N,G,Math.min(m(N,G)-6e-4,et)-.0016*nt*Math.sin(Math.PI*k),H]}));let L=b<0;l.push(Fn(42,8,(U,D)=>{let k=b*(.02+.07*U),N=u+(n?.031:.034)+(L?6e-4:-7e-4)+Math.sin(U*2.8)*(n?.0035:.005)-.003*U+(D-.5)*.0095*Math.sin(Math.PI*U)**.45,X=(n?.63:.72)*Math.pow(Math.sin(U*Math.PI),.3)*ji(D-.52,.44),et=s.clone().lerp(new gt(3152150),X**.52);return[k,N,m(k,N)-55e-5,et,.86+.036*Math.sin(U*120-D*5)]}))}let I=n?.036:.042;for(let b of[-1,0,1])l.push(Fn(36,6,(E,v)=>{let x=2*E-1,T=1-x*x,R=x*I,A=f+(n?.0055:.007)*x*x+(n?-.0016:7e-4)*x+7e-4*ji(x,.18),L=(n?.0012:.0036)*T**1.26,U=A+L*(2*v-1),D=v>.28&&!n?14469309:9787473;return b&&(U=A+b*(L+v*T*(b>0?.005+.002*ji(Math.abs(x)-.32,.18):.007)),D=new gt(b>0?13203314:15307659).lerp(s,(.06+.56*v**2)*(1-.15*Math.cos(x*4)))),[R,U,m(R,U)-.0018-T*(b?.0014*Math.sin(v*Math.PI):.001),D]}));return Ol(h,l,{roughness:.83,emissive:3349016,emissiveIntensity:.62}),C(h),e.userData.paint=b=>$x(w,h,n,b,c),_d(e,n),C(e),e.scale.setScalar(n?1.015:.91),e}function yd(i,t,e){let n=new gt(t.helmet),r=new gt(790550),s=new gt(3752017),o=[],a=176,c=56;function l(d,u){let f=Math.cos(d),g=Math.cos(u),_=.182*g*Math.sin(d),m=.013-.215*g*f,p=.025+.052*f,w=.239*Math.sin(u)+p*(1-Math.sin(u));return[_,w,m]}o.push(Fn(a,c,(d,u)=>{let f=(d-.5)*Bl,g=u*1.569,[_,m,p]=l(f,g),w=Math.abs(_),S=Math.abs(Math.sin(f)),M=(x,T,R,A)=>Math.hypot((w-x-.012*p)/T,(p-R)/A),C=3;if(u>.06){let x=p<.01,T=x?-.14:.159;C=Math.min(M(.031,.015,T,x?.057:.056),M(.086,.017,T+.02,x?.055:.047),M(.134,.013,x?-.084:.099,.055),M(.052,.017,.011,.062)),S>.79&&(C=Math.min(C,Math.hypot((p+.017)/.11,(u-.159-.203*p)/.082)))}let I=1-yt((C-.7)*2.7),b=ji(C-1.08,.26),E=.0012*b-.007*I;_*=1+5*E,p*=1+5*E,m+=E*Math.sin(g);let v=n.clone().lerp(r,I).multiplyScalar(1-.63*I);return[_,m,p,v,.9+.11*u+.12*b]})),o.push(Fn(a,5,(d,u)=>{let f=(d-.5)*Bl,[g,_,m]=l(f,0),p=.946+.057*Math.sin(Math.PI*u*.63);return[g*p,_-.023*(1-u),m*p,u<.5?r:n,u<.5?.9:.76]}));function h(d,u){let f=d*2-1,g=1-f*f,_=f*(.172+.01*u),m=.096-.04*f*f+.014*g*u,p=-.041-.136*g-u*(.072+.054*g);return[_,m,p]}for(let d of[-1,1])o.push(Fn(48,6,(u,f)=>{let[g,_,m]=h(u,f);return[g,_+d*(.007-.003*f),m,d===1?n:r]}));o.push(Fn(48,3,(d,u)=>{let[f,g,_]=h(d,1);return[f,g+.008*(u-.5),_,e?15790579:s]}));for(let d of[-1,1])for(let u=0;u<3;u++)o.push(Fn(6,2,(f,g)=>{let _=d*(1.86+u*.099+g*.06+f*.135),[m,p,w]=l(_,.12+f*.116);return[m*1.012,p,w*1.012,[t.trim,16763444,16777215][u]]}));Ol(i,o,{roughness:.43,metalness:.06})}var hi=2*Math.PI,Je=987932,_e=2304310,kl=1579293,De=12831701,qe=6714497,En=[-1,1];function Zx(){let i=new ve({vertexColors:!0,metalness:.49,roughness:.3});return i.onBeforeCompile=t=>{t.fragmentShader=t.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 reflectionDir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float skyHeight=reflectionDir.y;
      vec3 ambientReflection=mix(vec3(.27,.18,.12),vec3(.4,.68,1.),smoothstep(-.12,.52,skyHeight));
      ambientReflection+=vec3(.94,.97,1.)*(1.-smoothstep(.02,.17,abs(skyHeight-.14)));
      vec3 tint=diffuseColor.rgb*.46+vec3(.017,.021,.025);
      outgoingLight+=ambientReflection*tint;
      #include <opaque_fragment>
    `)},i}function Jx(i,t,e){let{box:n,tube:r,bake:s}=xn(),o=[];for(let M=0;M<=14;M++){let C=-.06+M/14*(Math.PI+.25);o.push(kt(t,.36+.092*Math.cos(C),.115-.092*Math.sin(C)))}for(let[M,C]of[[.224,.355],[.183,.544],[.185,.559],[.194,.57],[.21,.574],[.258,.61],[.287,.619],[.313,.629],[.349,.628],[.378,.631],[.406,.619],[.417,.593],[.434,.345]])o.push(kt(t,M,C));let a=new Tn(o,!0),c=a.getLength(),l=Math.round(c/(hi*.092/32)),h=c/l,d=new dn;for(let M of En)n(d,De,M*.0045,0,0,.0025,.009,h*.92);r(d,qe,[-.007,0,h*.5],[.007,0,h*.5],.0046);let u=new ii(s(d).geometry,e,l);i.add(u);let f=8,g=a.getSpacedPoints(l*f),_=new Se,m=kt(),p=kt();u.instanceMatrix.setUsage(qi);let w;function S(M){if(w===M)return;w=M;let C=M/hi*32,I=(C-Math.floor(C))*f,b=Math.floor(I),E=I-b;m.lerpVectors(g[b],g[b+1],E);for(let v=0;v<l;v++){let x=(v+1)%l*f+b;p.lerpVectors(g[x],g[x+1],E),_.position.lerpVectors(m,p,.5),_.rotation.x=Math.atan2(m.y-p.y,p.z-m.z),_.updateMatrix(),u.setMatrixAt(v,_.matrix),m.copy(p)}u.instanceMatrix.needsUpdate=!0}return S(0),S}function Md(i,t,e){let{box:n,tube:r,ring:s,bake:o}=xn(),a=te(i,0,.83,-.42),c=te(a,0,-.83,.42),l=te(i,0,.83,-.42),h=te(l,0,-.83,.42),d=[],u=t.frame,f=Zx(),g=new ve({vertexColors:!0,roughness:.92}),_=new Map;function m(G,H,rt){return _.has(H)||_.set(H,new Ze({color:H})),de(G,rt,_.get(H))}function p(G,H=f){o(G).material=H}function w(G,H,rt,j,V,q=V){let it=m(G,H,new zi(q,V,1,16));return Gs(it,kt(...rt),kt(...j))}function S(G,H,rt,j,V=12){let q=new Tn(rt.map(it=>kt(...it)));m(G,H,new wi(q,V,j,6,!1))}function M(G,H,rt,j,V,q,it,ct=32){s(G,H,rt,j,V,q,it,ct).rotation.y=Math.PI/2}function C(G,H,rt,j,V,q,it){w(G,H,[rt-it/2,j,V],[rt+it/2,j,V],q)}function I(G,H,rt,j=56){let V=rt.map(([q,it])=>new It(it,q));m(G,H,new Vi(V,j).rotateZ(-Math.PI/2))}function b(G,H,rt,j=16){let V=[],q=[],it=st=>Math.sign(st)*Math.abs(st)**.78;for(let st=0;st<rt.length;st++){let[ot,Vt,O,Gt,xt]=rt[st],dt=rt[Math.max(st-1,0)],_t=rt[Math.min(st+1,rt.length-1)],Xt=_t[1]-dt[1],lt=_t[2]-dt[2],Mt=Math.hypot(Xt,lt)||1;for(let Wt=0;Wt<j;Wt++){let Pt=hi*Wt/j,F=it(Math.cos(Pt))*xt/Mt;if(V.push(ot+it(Math.sin(Pt))*Gt,Vt-lt*F,O+Xt*F),!st)continue;let y=(st-1)*j+Wt,B=(st-1)*j+(Wt+1)%j;q.push(y,B,y+j,B,B+j,y+j)}}let ct=new ee;ct.setAttribute("position",new Nt(V,3)),ct.setIndex(q),ct.computeVertexNormals(),m(G,H,ct)}function E(G,H,rt,j,V,q=0,it=hi,ct=32){let st=new Es(j,V,ct,1,q,it).rotateY(Math.PI/2).translate(rt,0,0),ot=st.index.array;st.setIndex([...ot,...Array.from(ot).reverse()]),m(G,H,st)}function v(G,H,rt,j){for(let V=0;V<j;V++){let q=hi*V/j;n(G,qe,H,rt*Math.cos(q),rt*Math.sin(q),.005,.01,.009).rotation.x=q}}function x(G,H){let rt=[["110","101","110","101","101"],["111","010","010","010","111"],["110","101","101","101","110"],["111","100","101","101","111"],["111","100","110","100","111"]],j=[],V=[];for(let[it,ct]of rt.entries())for(let st=0;st<5;st++)for(let ot=0;ot<3;ot++){if(ct[st][ot]==="0")continue;let Vt=j.length/3;for(let[O,Gt]of[[0,0],[1,0],[0,1],[1,1]]){let xt=-H*((4*it+ot+1.025*O-.22*(st+Gt)-8.9)*.019),dt=.344-(st+1.025*Gt)*.0055;j.push(H*.0385,dt*Math.cos(xt),dt*Math.sin(xt))}V.push(...(H<0?[0,1,2,1,3,2]:[0,2,1,1,2,3]).map(O=>Vt+O))}let q=new ee;q.setAttribute("position",new Nt(j,3)),q.setIndex(V),q.computeVertexNormals(),m(G,16171862,q)}for(let G of En){let H=te(G<0?h:c,0,.375,G*.59),rt=te(H);d.push(H),I(rt,kl,[[-.016,.282],[-.033,.298],[-.038,.324],[-.037,.344],[-.029,.36],[-.016,.368],[0,.369],[.016,.368],[.029,.36],[.037,.344],[.038,.324],[.033,.298],[.016,.282]],80);for(let j=0;j<56;j++){let V=hi*j/56,q=j%2?1:-1,it=(ct,st,ot,Vt,O,Gt,xt,dt,_t)=>{n(rt,2697516,ct*ot,Vt*Math.cos(st),Vt*Math.sin(st),O,Gt,xt).rotation.set(st,ct*_t,-ct*dt,"XZY")};it(q,V,.006,.369,.036,.012,.019,.08,.28);for(let ct of En)it(ct,V+ct*.031,.028,.36,.021,.012,.025,.62,.14)}for(let j of En)x(rt,j);p(rt,g),I(H,Je,[[-.02,.285],[-.021,.275],[-.012,.263],[.012,.263],[.021,.275],[.02,.285]]),r(H,Je,[0,-.263,0],[0,-.237,0],.004);for(let j of En){M(H,qe,j*.021,0,0,.28,.0018,48),C(H,_e,j*.036,0,0,.032,.008);for(let V=0;V<2;V++){let q=V*Math.PI+.28;E(H,V?De:t.trim,j*.022,.268,.278,q,.41,10);for(let it=0;it<3;it++){let ct=q+.37+it*.028;n(H,16109177,j*.038,.324*Math.sin(ct),-.324*Math.cos(ct),.003,.005,.02).rotation.x=ct}}}for(let j=0;j<24;j++){let V=hi*j/24,q=V+(j%4<2?.56:-.56);r(H,5330786,[j%2?.037:-.037,.026*Math.cos(q),.026*Math.sin(q)],[0,.265*Math.cos(V),.265*Math.sin(V)],.0019),j%4===0&&(r(H,qe,[-.047,.019*Math.cos(q),.019*Math.sin(q)],[-.047,.088*Math.cos(V),.088*Math.sin(V)],.006),C(H,De,-.054,.021*Math.cos(V),.021*Math.sin(V),.004,.006)),E(H,De,-.048,.082,.096,V,.17,3)}if(C(H,_e,0,0,0,.019,.16),C(H,_e,-.047,0,0,.03,.009),M(H,De,-.047,0,0,.096,.0028),M(H,qe,-.047,0,0,.082,.002),G>0)for(let j=0;j<7;j++){let V=.043+j*.007,q=.095-j*.009;E(H,j%2?qe:De,V,q-.01,q),j%3===0&&C(H,4541783,V,0,0,q-.005,.005),(j===0||j===6)&&v(H,V,q,j?14:32)}p(H)}let T=[0,.713,.215],R=[0,.806,-.397];if(b(c,u,[[0,.355,.115,.039,.044],[0,.43,.137,.03,.037],[0,.535,.15,.026,.032],[0,.625,.188,.026,.032],[...T,.026,.026]]),b(c,u,[[0,.36,.12,.04,.046],[0,.365,.04,.037,.045],[0,.386,-.014,.037,.043],[0,.421,-.073,.037,.042],[0,.613,-.36,.037,.042],[0,.659,-.41,.039,.05],[0,.696,-.436,.043,.049]]),w(c,u,R,[0,.669,-.445],.043,.05),e)for(let G of En)r(c,De,[0,.761,-.462],[G*.031,.715,-.479],.0048),r(c,De,[G*.031,.715,-.479],[0,.715,-.481],.0048),r(c,De,[G*.016,.715,-.481],[0,.737,-.473],.0036);b(c,u,[[0,.762,-.408,.041,.048],[0,.755,-.345,.035,.033],[0,.736,-.24,.029,.024],[0,e?.654:.687,.014,.025,.02],[0,e?.609:.648,.124,.024,.022],[0,e?.605:.625,.196,.026,.025]]),w(c,Je,T,[0,.81,.242],.018),w(c,_e,[0,.703,.212],[0,.724,.218],.032),C(c,u,0,.36,.115,.045,.14),b(c,_e,[[0,.319,.099,.035,.005],[0,.323,.039,.036,.006],[0,.349,-.037,.033,.006],[0,.389,-.098,.029,.005]]);for(let G of En){for(let H=0;H<3;H++){let rt=.532+.017*H,j=-.238-.025*H,V=H===2?t.trim:e?De:Je;for(let q of En)r(c,V,[G*.037,rt+.008,j-.012],[G*.036,rt+q*.024,j+q*.016],.0065)}r(c,qe,[G*.028,.786,.238],[G*.028,.826,.109],.006),r(c,qe,[G*.028,.786,.238],[G*.053,.839,.302],.006)}b(c,Je,[[0,.829,.035,.002,.002],[0,.83,.055,.036,.018],[0,.829,.17,.044,.019],[0,.83,.225,.077,.022],[0,.841,.285,.089,.025],[0,.848,.334,.067,.018],[0,.85,.35,.002,.002]]);for(let G of En)if(b(c,u,[[G*.096,.375,.59,.013,.021],[G*.082,.378,.48,.013,.019],[G*.071,.378,.31,.015,e?.019:.023],[G*.058,.371,.215,.017,e?.024:.031],[G*.042,.383,.132,.018,.029]],10),b(c,u,[[G*.096,.375,.59,.013,.023],[G*.093,.412,.547,.012,.016],[G*.067,e?.572:.524,e?.258:.338,.014,e?.017:.021],[G*(e?.022:.058),e?.615:.566,e?.184:.27,.018,e?.022:.026]],10),C(c,u,G*.097,.375,.59,.027,.025),C(c,_e,G*.112,.375,.59,.017,.011),C(c,De,G*.119,.375,.59,.008,.006),!e){b(c,u,[[G*.058,.566,.279,.016,.023],[G*.051,.581,.24,.017,.028],[G*.039,.588,.171,.015,.026],[G*.037,.586,.151,.013,.017]],12);for(let[H,rt,j]of[[.073,.566,.27],[.067,.581,.24],[.054,.587,.169]])C(c,_e,G*H,rt,j,.015,.006),C(c,De,G*(H+.004),rt,j,.008,.005);C(c,_e,G*.046,.38,.148,.033,.062),C(c,De,G*.081,.38,.148,.015,.006)}if(b(c,_e,[[.077,.383,.452,.015,.02],[.068,.382,.294,.017,.023],[.057,.379,.219,.019,.024]],10),!e){let G=kt(0,.581,.24),H=kt(0,.403,.18);w(c,u,[0,.38,.146],H.toArray(),.033,.022);let rt=H.clone().sub(G).normalize(),j=kt(1,0,0).cross(rt),V=[];for(let q=0;q<=70;q++){let it=q/10*hi,ct=G.clone().lerp(H,.13+.68*q/70).addScaledVector(j,.022*Math.cos(it));ct.x=.022*Math.sin(it),V.push(ct)}m(c,Je,new wi(new Tn(V),70,.005,5,!1)),r(c,_e,G.toArray(),H.toArray(),.015);for(let q of[.105,.815]){let it=G.clone().lerp(H,q),ct=G.clone().lerp(H,q+.045);r(c,qe,it.toArray(),ct.toArray(),.027)}for(let q of[G,H])C(c,_e,0,q.y,q.z,.015,.105)}n(c,_e,-.055,.447,.526,.04,.062,.044).rotation.x=-.37;let A=.087;r(c,_e,[.109,.375,.59],[.109,.283,.645],.016),r(c,qe,[.109,.283,.645],[.109,.208,.548],.013);for(let[G,H]of[[.645,.283],[.548,.208]])C(c,_e,A,H,G,.026,.016),C(c,De,.113,H,G,.009,.005);let L=Jx(c,A,f),U=e?.916:.951,D=e?-.476:-.441;for(let G of En){let H=j=>[G*.083,j,-.59+(j-.375)*.435];w(h,e?De:3422535,H(.58),H(.81),.019),b(h,Je,[[...H(.35),.016,.014],[...H(.377),.027,.035],[...H(.414),.023,.028],[...H(.599),.029,.032],[...H(.639),.028,.029]],12),w(h,_e,H(.625),H(.638),.033),w(h,kl,H(.638),H(.648),.028),w(h,t.trim,H(.538),H(.545),.031),w(h,qe,H(.47),H(.474),.028);for(let j=0;j<3;j++){let[V,q,it]=H(.489+.014*j);r(h,j===2?t.trim:De,[V+.025*G,q+.006,it-.016],[V+.026*G,q-.006,it+.01],.004)}C(h,Je,G*.084,.375,-.59,.03,.054),C(h,De,G*.114,.375,-.59,.013,.008),C(h,_e,G*.119,.375,-.59,.007,.003),w(h,2132180,H(.797),H(.825),.023),S(h,Je,[[0,U,D],[G*.112,U,D],[G*.219,.963,-.437],[G*.308,.973,-.415],[G*.449,.98,-.394]],.016);let rt=j=>[G*j,.98+(j-.45)*.052,-.394+(j-.45)*.151];w(h,kl,rt(.323),rt(.449),.025),w(h,qe,rt(.312),rt(.325),.027),w(h,t.trim,rt(.442),rt(.453),.026);for(let j=0;j<7;j++)w(h,_e,rt(.332+.016*j),rt(.335+.016*j),.026);n(h,_e,G*.283,.963,-.443,.042,.039,.072),S(h,qe,[[G*.284,.967,-.467],[G*.31,.953,-.486],[G*.372,.948,-.483],[G*.39,.957,-.477]],.008,8),S(h,Je,[[G*.286,.963,-.468],[G*.193,.899,-.588],[-G*.048,.773,-.573],[-G*.065,.699,-.492],[-G*.043,.619,-.332]],.004,18)}S(h,Je,[[-.083,.617,-.49],[-.069,.738,-.51],[0,.774,-.52],[.069,.738,-.51],[.083,.617,-.49]],.018),e||b(h,_e,[[0,.772,-.62,.033,.002],[0,.777,-.544,.065,.006],[0,.754,-.448,.062,.005],[0,.704,-.355,.044,.004],[0,.688,-.33,.022,.001]],12),r(h,_e,[-.093,.798,-.405],[.093,.798,-.405],.035);let k=[0,U-.011,e?-.367:-.353];w(h,Je,[0,.801,-.405],k,.03),w(h,_e,k,[0,U,D],.033,.03),C(h,Je,0,U,D,.029,.076),n(h,_e,-.051,.457,-.549,.043,.055,.046).rotation.x=.33,S(h,Je,[[-.274,.958,-.46],[-.176,.87,-.575],[-.111,.686,-.509],[-.086,.46,-.552]],.004),p(c),p(h);let N=te(c,0,.36,.115),X=[],et=[];C(N,Je,0,0,0,.028,.24),E(N,_e,A,.075,.091),M(N,qe,A,0,0,.09,.0035),v(N,A,.091,32);for(let G=0;G<5;G++){let H=hi*G/5;r(N,_e,[A,0,0],[A,.09*Math.cos(H),.09*Math.sin(H)],.012),C(N,De,A+.011,.068*Math.cos(H),.068*Math.sin(H),.006,.005)}for(let G of En){w(N,_e,[G*.116,0,0],[G*.118,0,G*.14],.021,.015),C(N,qe,G*.159,0,G*.14,.011,.108);let H=e?16523330:qe,rt=te(N,G*.17,0,G*.14);X.push(rt),et.push(te(rt,0,.013,0));for(let j of En){n(rt,H,0,0,j*.053,.106,.018,.012),n(rt,H,j*.05,0,0,.012,.018,.104),n(rt,H,j*.016,0,0,.009,.013,.1).rotation.y=.35*j;for(let V=-1;V<=1;V++)n(rt,De,V*.042,0,j*.053,.006,.026,.006)}p(rt)}p(N);function nt(G){N.rotation.x=-G;for(let H of X)H.rotation.x=G;L(G)}return{bike:a,fork:l,wheels:d,cranks:N,setCrank:nt,pedals:et}}var Ae=1514537,Kx=725018,jx={Preston:{size:1,frame:13293020,helmet:2830396,shirt:3159363,pants:13020549,pad:Ae,pack:1337531,trim:2415103,shoe:2236973,glove:Ae},Yuki:{size:.83,frame:4475996,helmet:16120569,shirt:16773593,pants:2367289,pad:1397440,pack:11899896,trim:16740764,shoe:6642049,glove:16772452}},ui=Math.PI*2;function Xn(i,t,e,n=18,r=null){let s=[],o=[];e.forEach(([c,l,h=l,d=0],u)=>{for(let f=0;f<n;f++){let g=ui*f/n,_=kt(Math.sin(g)*l,c,d+Math.cos(g)*h);if(r&&r(_,g,u),s.push(_.x,_.y,_.z),u===0)continue;let m=(u-1)*n+f,p=(u-1)*n+(f+1)%n;o.push(m,p,m+n,p,p+n,m+n)}});let a=new ee;return a.setAttribute("position",new Nt(s,3)),a.setIndex(o),a.computeVertexNormals(),de(i,a,new ve({color:t}))}function Ri(i,t,e,n,r=10){let s=new Tn(e.map(o=>kt(...o)));return de(i,new wi(s,r,n,6,!1),new ve({color:t}))}function Qx(i,t,e){let{ball:n,tube:r,bake:s}=xn(),o=vd(i,e);for(let a of[-1,1])Ri(o,Ae,[[a*.145,.058,-.064],[a*.131,-.055,-.048],[a*.105,-.12,-.025],[a*.049,e?-.149:-.159,-.045],[0,e?-.154:-.166,-.055]],.0064),r(o,Ae,[a*.105,-.12,-.025],[a*.15,.06,.081],.0065),n(o,4212312,a*.11,-.11,-.03,.013,.013,.011);return yd(o,t,e),s(o),o}function bd(i,t,e,n,r){let o=e?4632063:4739422,a=e?2639277:2239288,c=16041125,l=r?t.pants:t.shirt,h=r?[[-.271,.004,l],[-.25,.04,l],[-.214,.062,l],[-.164,.081,l],[-.104,.095,l],[-.034,.101,l],[.045,.102,l],[.14,.097,l],[.26,.091,l],[.4,.084,l],[.48,.083,l],[.55,.085,l],[.59,.081,l],[.64,.084,l],[.69,.082,l],[.71,.083,l],[.725,.072,a],[.76,.07,t.pad],[.82,.07,t.pad],[.85,.07,o],[.88,.073,t.pad],[.92,.075,t.pad],[.96,.077,t.pad],[1,.078,t.pad],[1.05,.076,t.pad],[1.11,.073,t.pad],[1.15,.07,t.pad],[1.19,.069,t.pad],[1.26,.067,a],[1.29,.068,o],[1.31,.066,t.pad],[1.35,.062,t.pad],[1.36,.057,e?l:c],[1.41,.058,e?l:c],[1.47,.055,e?l:c],[1.53,.051,e?l:c],[1.56,.049,e?l:c],[1.57,.052,Ae],[1.62,.051,a],[1.64,.05,8885413],[1.66,.049,Ae],[1.69,.048,Ae],[1.71,.047,7635858],[1.73,.046,Ae],[1.79,.043,Ae],[1.88,.039,Ae],[1.99,.039,Ae],[2.04,.033,Ae]]:[[-.23,.014,l],[-.19,.044,l],[-.11,.064,l],[-.04,.076,l],[.04,.079,l],[.15,.076,l],[.26,.071,l],[.31,.073,l],[.39,.069,l],[.44,.072,l],[.46,.072,l],[.47,.054,e?c:Ae],[.52,.053,e?c:Ae],[.6,.049,e?c:Ae],[.62,.049,e?c:Ae],[.63,.056,t.pad],[.67,.057,t.pad],[.7,.056,o],[.73,.055,t.pad],[.8,.055,t.pad],[.88,.056,t.pad],[.93,.058,t.pad],[.98,.059,t.pad],[1.04,.06,t.pad],[1.1,.059,t.pad],[1.17,.058,t.pad],[1.23,.058,t.pad],[1.31,.055,t.pad],[1.38,.054,a],[1.4,.054,o],[1.42,.054,t.pad],[1.45,.053,t.pad],[1.47,.046,e?c:Ae],[1.56,.044,e?c:Ae],[1.68,.039,e?c:Ae],[1.76,.035,e?c:Ae],[1.78,.036,e?1881057:a],[1.84,.038,t.glove],[1.9,.039,t.glove],[2,.024,t.glove]],d=[],u=[],f=new gt,g=[],_=new Te(new Float32Array(h.length*20*3),3).setUsage(qi),m=new ee;for(let L=0;L<h.length;L++){let[U,D,k]=h[L];for(let N=0;N<20;N++){let X=ui*N/20,et=Math.cos(X),nt=Math.sin(X),G=k===l,H=U>=.76&&U<=1.35,rt=G&&U>.19&&N===(n>0?5:15),j=G?Math.max(0,Math.min(1,U*3))*.026:.006,V=D*(1+j*Math.sin(4*X+L*.97)+.004*Math.sin(X*7+L*.54)),q=H&&et>.49,it=q&&(L%3===1||L%3===2),ct=k;if(H&&e){let Vt=Math.sin(X*4+L*.74)+.53*Math.sin(X*7-L*.41);ct=Vt>.5?o:Vt<-.4?1385830:t.pad}if(q&&(ct=it?a:e?2193107:3490129),rt&&(ct=e?r?4536422:15390926:r?11770483:2633789),f.set(ct).multiplyScalar(1+(G?.066:.025)*Math.sin(X*3-L*.9)),u.push(f.r,f.g,f.b),g.push([V*et*(H?1+.12*et+(it?.018:0):1),V*nt,G?.006*Math.cos(3*X+L*.57):0]),!L)continue;let st=(L-1)*20+N,ot=(L-1)*20+(N+1)%20;d.push(st,ot,st+20,ot,ot+20,st+20)}}m.setAttribute("position",_),m.setIndex(d),m.setAttribute("color",new Nt(u,3));let p=de(i,m,new ve({vertexColors:!0,roughness:.86}));p.castShadow=p.receiveShadow=!0,p.frustumCulled=!1;let w=kt(),S=kt(),M=kt(),C=kt(),I=kt(),b=kt(),E=kt(),v=kt(),x=kt(),T=r?kt(n*.14,.04,-1):kt(n*.72,-.42,.97),R=r?e?.36:.371:e?.267:.278,A=r?.267:.32;return(L,U)=>{w.subVectors(U,L);let D=w.length();w.normalize(),S.copy(T).addScaledVector(w,-w.dot(T)).normalize(),M.lerpVectors(L,U,.5).addScaledVector(S,Math.sqrt(Math.max(16e-5,R*R-D*D*.25))),C.subVectors(M,L),I.subVectors(U,M),b.crossVectors(w,S).normalize();for(let k=0;k<h.length;k++){let N=h[k][0];if(N<1-A)x.copy(L).addScaledVector(C,N),v.copy(C);else if(N>1+A)x.copy(M).addScaledVector(I,N-1),v.copy(I);else{let X=(N-1+A)/(2*A);x.copy(M).addScaledVector(C,-A*(1-X)**2).addScaledVector(I,A*X*X),v.lerpVectors(C,I,X)}v.normalize(),E.crossVectors(b,v).normalize();for(let X=0;X<20;X++){let et=k*20+X,[nt,G,H]=g[et];_.setXYZ(et,x.x+nt*E.x+G*b.x+H*v.x,x.y+nt*E.y+G*b.y+H*v.y,x.z+nt*E.z+G*b.z+H*v.z)}}_.needsUpdate=!0,m.computeVertexNormals()}}function t1(i,t,e,n){let{box:r,tube:s,bake:o}=xn(),a=te(i),c=te(i);Xn(a,t.glove,[[.002,.043,.025,.015],[.018,.051,.047,.005],[.034,.05,.049,.008],[.046,.043,.035,.011],[.05,.032,.017,.017]],18);for(let l=-2;l<2;l++){let h=(l+.5)*.022;Ri(a,e?[7855359,16745657,16772982,8644810][l+2]:2304566,[[h,.03,.008],[h,.032,-.018],[h,.019,-.035],[h,-.007,-.035],[h,-.025,-.015],[h,-.021,-.002]],.0108,9)}Ri(a,t.glove,[[-n*.043,.011,.024],[-n*.051,-.008,.024],[-n*.042,-.028,.008]],.014),r(a,t.trim,0,.05,.01,.034,.005,.016);for(let l of[-1,1])Ri(c,e?7820937:3489094,[[l*.046,-.016,-.089],[l*.058,-.015,-.039],[l*.054,.008,.042],[l*.042,.02,.068]],.007);for(let l=-3;l<=2;l++)r(c,e?13484199:3553859,0,-.059,l*.033-.007,.092,.009,.024);Xn(c,e?15261390:6119792,[[-.064,.055,.118,-.025],[-.057,.061,.13,-.024],[-.039,.061,.13,-.024]],20),Xn(c,t.shoe,[[-.04,.061,.129,-.024],[-.013,.06,.128,-.024],[.009,.058,.115,-.02],[.027,.055,.079,.007],[.047,.051,.058,.026],[.056,.049,.043,.026]],18);for(let l=0;l<4;l++)s(c,e?15495080:6711417,[-.034,.014+l*.009,-.091+l*.019],[.034,.014+l*.009,-.091+l*.019],.004);return s(c,t.trim,[n*.055,-.025,-.065],[n*.055,.002,.032],.006),o(c),o(a),{d:n,glove:a,shoe:c,arm:bd(i,t,e,n,!1),leg:bd(i,t,e,n,!0),a:kt(),b:kt()}}function zl(i,t){let e=jx[t],n=t==="Yuki",r=e.size,{ball:s,tube:o,bake:a}=xn(),c=te(i),l=te(c,0,.89*r,0),h=te(l),d=te(h,0,-.89*r,0);d.scale.setScalar(r);let{bike:u,fork:f,wheels:g,setCrank:_,pedals:m}=Md(d,e,n),p=te(d),w=Qx(d,e,n),S=M();function M(){let A=Xn(d,15777182,[[-.5,.095,.086],[-.31,.084,.076],[-.06,.069,.066],[.24,.064,.066],[.42,.068,.07],[.5,.073,.073]],26);return A.material.emissive.setHex(2626316),A.castShadow=!0,A}let C=kt(),I=kt(),b=n?15391941:2370101;Xn(p,e.pants,[[-.101,.045,.044],[-.095,.078,.068],[-.079,.115,.091],[-.061,.135,.105],[-.037,.148,.111],[-.01,.156,.115],[.023,.157,.115],[.052,.151,.111],[.073,.144,.104]],32),Xn(p,e.shirt,[[.002,.151,.114],[.021,.156,.125],[.036,.163,.13],[.043,.167,.13],[.053,.159,.122],[.086,.152,.127],[.106,.155,.121],[.19,.148,.12],[.24,.161,.128],[.332,.181,.124],[.38,.197,.105],[.415,.186,.092],[.444,.134,.079],[.458,.092,.066]],24,(A,L,U)=>{A.z+=Math.sin(L*6-U*.69)*.005,A.y+=.009*Math.cos(L*3+U*.7)}),Xn(p,b,[[.431,.103,.091],[.448,.091,.085],[.463,.089,.082],[.469,.077,.077]],18);let E=Xn(p,e.pack,[[.03,.068,.04],[.063,.132,.06],[.121,.14,.078],[.285,.137,.079],[.36,.118,.069],[.4,.087,.052],[.425,.032,.02]],20);E.position.z=.137;let v=Xn(p,n?8869836:1586264,[[.051,.076,.031],[.086,.116,.045],[.31,.119,.044],[.343,.099,.037],[.351,.05,.023]],16);v.position.z=.184;for(let A of[-1,1]){if(Ri(p,e.pack,[[A*.086,.362,.155],[A*.127,.444,.04],[A*.13,.403,-.078],[A*.142,.264,-.105],[A*.148,.135,-.061],[A*.134,.078,.132]],.022),Ri(p,e.trim,[[A*.082,.08,.212],[A*.117,.151,.202],[A*.11,.312,.204],[A*.075,.353,.204]],.006),o(p,Ae,[A*.134,.226,-.108],[0,.228,-.149],.011),!n)for(let L=0;L<4;L++){let U=Xn(p,L===3?3621714:2831681,[[0,.06,.013],[.012,.078,.016],[.069,.069,.017],[.076,.052,.016]],12);U.position.set(A*.07,.088+L*.067,-.129),U.rotation.set(0,-A*.29,A*.2);for(let D=0;D<4;D++)s(p,Kx,A*(.036+D*.024),.13+L*.067+.005*D,-.154+D*.006,.007,.006,.004)}Ri(p,b,[[A*.141,.1,.025],[A*.149,.21,.017],[A*.17,.34,.008]],.004)}n||Ri(p,1277695,[[-.115,.371,.145],[-.14,.46,.033],[-.123,.422,-.098],[-.159,.256,-.153],[-.116,.11,-.173],[-.082,.12,-.174]],.009),a(p);let x=nn(256,256,(A,L,U)=>{A.fillStyle=n?"#633eba":"#102237",A.fillRect(0,0,L,U),A.fillStyle="#fff",A.textAlign="center",A.font="900 italic 43px Arial",A.fillText(t.toUpperCase(),128,57,232),A.font="900 italic 165px Arial",A.fillText(n?"02":"01",128,206,225),A.fillStyle=n?"#ff83bc":"#3fe6ff",A.fillRect(0,229,L,18)});de(p,new ri(.194,.205),new Ze({map:x}),0,.213,.232);let T=[-1,1].map(A=>t1(d,e,n,A));function R(A,L,U=!1){let D=A.air&&A.started>=0,k=D?cn[A.selected].name:"",N=A.trick,X=yt(N),et=D?yt(N*1.9)*yt((1-A.air)*6.4):0,nt=D?Math.sin(Math.PI*X):0,G=.007*Math.sin(L*2+(n?1:0)),H=A.impact*Math.sin(A.impact*Math.PI),rt=k==="Whip"?et:0,j=k==="Tailwhip"?X:0,V=k==="Superman"?et:0,q=k==="Tsunami"?et:0,it=k==="Nothing"?et:0,ct=k==="No-hander"?et:it,st=k==="Barspin"?nt:0,ot=k==="Tailwhip"?nt:0,Vt=k==="Saran wrap"?nt:0;l.rotation.x=k==="Backflip"?ui*X:k==="Frontflip"?-ui*X:0,l.rotation.z=k==="Flat spin 360"?nt*1.33:k==="Cork spin"?nt*.83:0,h.rotation.y=["360","Flat spin 360","Cork spin"].includes(k)?X*ui:0,h.rotation.x=k==="Cork spin"?X*ui:0,u.rotation.set(.42*q,j*ui+rt*1.15,rt*.94,"YXZ"),f.rotation.set(.42*q,k==="Barspin"?X*ui:-A.steer*.16,rt*.48);for(let lt of g)lt.rotation.x=-A.wheel/r;_(A.crank);let O=U?0:Math.min(1,A.cadence/8)*(1-et),Gt=Math.sin(A.crank),xt=-A.lean*.144+.019*Gt*O,dt=.949+(U?-.01:.02*O)+G+.012*Math.cos(A.crank*2)*O-H*.13+it*.29+ot*.2+V*.18+q*.71+Vt*.11,_t=.202+.021*(1-O)+.074*H+V*.486-q*.441+Vt*.07,Xt=Yt(-.749,-.5,U?1:ct)-.774*V-2.04*q-.19*H-.092*O;p.position.set(xt,dt,_t),p.rotation.set(Xt,0,-A.lean*.18+.028*Gt*O),w.position.set(xt+A.lean*.065,dt+(.552+(n?.008:0))*Math.cos(Xt)-.108*Math.sin(Xt),_t+(.552+(n?.008:0))*Math.sin(Xt)-.108*Math.cos(Xt)),w.rotation.set((U?-.023:Xt*.17)-1.2*q,U?(n?.645:-.67)+G*3:-A.lean*.44,G*2),I.set(xt,dt+.4*Math.cos(Xt),_t+.4*Math.sin(Xt)),C.copy(w.position),C.y-=.046,C.z+=.044,Gs(S,I,C);for(let lt of T){let{d:Mt,a:Wt,b:Pt,glove:F,shoe:y}=lt,B=Mt===1?Vt:0;Wt.set(Mt*.163,.371,0).applyQuaternion(p.quaternion).add(p.position);let Y=Math.max(ct,st,B);Pt.set(Mt*.38,.977-.83,.017).applyQuaternion(f.quaternion),Pt.add(f.position),st&&Pt.set(Mt*.38,.977,-.403),Pt.x=Yt(Pt.x,Mt*.735,Y),Pt.y=Yt(Pt.y,Wt.y+.152,ct)+st*.15+B*.425,Pt.z=Yt(Pt.z,Wt.z,ct)+st*.131+B*.174,F.position.copy(Pt),F.rotation.z=-ct*Mt,Pt.y+=.029,Pt.z+=.024,lt.arm(Wt,Pt),Wt.set(Mt*.081+xt,dt-.002,_t+.008);let J=Math.max(V,q),K=m[Mt>0?1:0];if(Pt.set(0,.064,0),d.worldToLocal(K.localToWorld(Pt)),ot||it||J||B){let St=Math.max(ot,it,J,B);Pt.x=Yt(Pt.x,Mt*.17,St)+Mt*(ot*.295+it*.47),Pt.y=Yt(Pt.y,.437,St)+ot*.58+it*.29,Pt.z=Yt(Pt.z,.115,St)+ot*.35}Pt.y=Yt(Pt.y,dt+.12*V+.685*q,J),Pt.z=Yt(Pt.z,_t+.725*V+.261*q,J),B&&(Pt.x+=B*(.24-.41*Math.sin(ui*X)),Pt.y+=B*.705,Pt.z-=B*.795),y.position.copy(Pt),y.rotation.set(-J*1.21,0,0),rt&&y.quaternion.copy(u.quaternion),Pt.z+=.029,Pt.y+=.012,lt.leg(Wt,Pt)}}return{root:c,pose:R,size:r,pedals:m,wheels:g,limbs:T,head:w,local:d}}var Kt="#102039",Ue="#f7fff6",vn="#dcff26",Ke="#00f4e3",An="#ff571d",sn=[-1,1],Sd=[[70,"SUMMIT PASS",Ke],[167,"CEDAR CREEK",vn],[373,"SUNBURST MEADOW","#ffcd24"],[546,"COPPER BLUFF",An],[879,"LAKE VILLAGE","#47ccff"]];function e1(){let i={},t=nn(2048,2048,(e,n)=>{function r(c,l,h,d,u,f,g){e.save(),e.translate(l,h),e.beginPath(),e.rect(0,0,d,u),e.clip(),e.fillStyle=f,e.fillRect(0,0,d,u),g(d,u),e.restore(),i[c]=[(l+2)/n,1-(h+u-2)/n,(l+d-2)/n,1-(h+2)/n]}function s(c,l,h,d,u,f){e.fillStyle=f,e.textAlign="center",e.textBaseline="middle",e.font="italic 1000 "+d+'px "Arial Black",Arial,sans-serif',e.fillText(c,l,h,u)}function o(c,...l){e.fillStyle=c,e.beginPath();for(let h=0;h<l.length;h+=2)e.lineTo(l[h],l[h+1]);e.closePath(),e.fill()}function a(c,l,h,d,u,f){e.fillStyle=f;for(let g=0;g<h;g++)for(let _=0;_<d;_++)(_+g)%2&&e.fillRect(c+_*u,l+g*u,u,u)}for(let[c,l]of["START","FINISH"].entries())r(l,0,c*256,1024,256,Kt,(h,d)=>{a(0,0,8,32,32,Ue),o(c?An:Ke,132,d,210,0,905,0,827,d),o(Kt,155,d,233,0,882,0,804,d),s("CORGI RIDGE",514,51,48,442,c?An:Ke),s(l,512,156,154,522,Ue),e.fillStyle=c?An:Ke,e.fillRect(0,0,h,11),e.fillRect(0,245,h,11)}),r("JUMP"+c,1024,c*256,512,256,Kt,h=>{e.fillStyle=vn,e.fillRect(0,0,h,44),s("SPEED + STYLE",256,26,34,470,Kt),s("JUDGED",250,111,103,446,Ue),s("0"+(c+1),256,207,106,400,vn)}),r("flag"+c,1536+c*256,0,256,1024,c?An:vn,()=>{a(0,0,4,8,32,Kt),a(0,896,4,8,32,Kt),e.translate(132,512),e.rotate(-Math.PI/2),s("RIDGE",0,-47,111,703,Kt),s("RIVALS",0,56,124,707,Kt)}),r("distance"+c,1024+c*256,512,256,256,Kt,()=>{s("JUMP",128,65,69,238,vn),s(c?"15":"30",110,173,168,182,Ue),s("m",219,199,51,55,Ue)});for(let[c,[,l,h]]of Sd.entries())r("sector"+c,c%2*512,1536+Math.floor(c/2)*128,512,128,Kt,()=>{e.fillStyle=h,e.fillRect(0,0,512,7),e.fillRect(0,121,512,7),s("CORGI RIDGE   /   0"+(c+1),256,34,35,473,h),s(l,256,86,64,487,Ue)});r("boostJump",512,880,512,256,Kt,()=>{e.fillStyle=Ke,e.fillRect(0,0,512,60),s("SKILL JUMP",256,32,49,448,Kt),s("BOOST",256,158,139,450,Ke)}),r("boostDeck",512,1136,512,384,"#6f4430",()=>{for(let c=0;c<16;c++)e.fillStyle=c%2?"#bc7441":"#d09055",e.fillRect(0,c*24,512,21);for(let c of[0,470]){e.fillStyle=Kt,e.fillRect(c,0,42,384);for(let l=0;l<384;l+=32)o(Ke,c,l,c+42,l+16,c+42,l+32,c,l+16)}e.fillStyle=Ke,e.fillRect(0,0,512,18)}),r("turn",1024,768,512,256,vn,()=>{for(let c=0;c<3;c++){let l=c*167;o(Kt,l+10,15,l+98,15,l+175,128,l+98,241,l+10,241,l+87,128)}}),r("boost",0,512,512,1024,"#005269",(c,l)=>{e.fillStyle=Ke,e.fillRect(0,0,c,18),e.fillRect(0,l-18,c,18);for(let h=0;h<3;h++){let d=h*310+34;o(Ke,30,d+151,256,d,482,d+151,482,d+309,256,d+157,30,d+309),o(Ue,30,d+151,256,d,482,d+151,482,d+186,256,d+36,30,d+186)}e.fillStyle=Ke,e.fillRect(0,0,20,l),e.fillRect(c-20,0,20,l)}),r("line",512,512,512,128,Kt,()=>a(0,0,4,16,32,Ue)),r("name",512,640,512,128,Kt,()=>{s("RIDGE",133,69,91,230,Ue),s("RIVALS",376,69,91,248,vn)}),r("tape",512,768,512,64,Ue,()=>{for(let c=-64;c<512;c+=128)o(An,c,64,c+64,64,c+96,0,c+32,0)}),r("deck",1024,1024,1024,1024,"#714428",(c,l)=>{let h=Fe(77);for(let d=0;d<l;d+=32){e.fillStyle=["#bb7643","#c98853","#d79b63","#d7975c"][Math.floor(h()*4)],e.fillRect(0,d,c,29);for(let u=0;u<185;u++)e.fillStyle=u%2?"#43251c29":"#fbe5c530",e.fillRect(h()*c,d+h()*28,h()*118,.5+h());for(let u of[41,77,466,560,948,984])e.fillStyle="#492f28",e.beginPath(),e.arc(u,d+14,3,0,Math.PI*2),e.fill()}for(let d of[0,928]){e.fillStyle=Kt,e.fillRect(d,0,96,l);for(let u=-32;u<l;u+=64)o(vn,d,u,d+96,u+32,d+96,u+64,d,u+32)}e.fillStyle=vn,e.fillRect(0,0,c,21)})});return{tiles:i,map:t}}function Vl(){let i=[],t=[],e=[];function n(s,o,a,c,[l,h,d,u]){let f=i.length/3;i.push(...s,...o,...a,...c),t.push(l,h,d,h,d,u,l,u),e.push(f,f+1,f+3,f+3,f+1,f+2)}function r(s,o){if(!i.length)return;let a=new ee;return a.setAttribute("position",new Nt(i,3)),a.setAttribute("uv",new Nt(t,2)),a.setIndex(e),a.computeVertexNormals(),de(s,a,o)}return{quad:n,build:r}}function Qi([i,t,e,n],r,s,o,a){return[i+(e-i)*r,t+(n-t)*s,i+(e-i)*o,t+(n-t)*a]}function nc(i,t,e,n,r,s,o,a=.025){let c=Math.round((n-e)*2),l=16,h=(d,u)=>{let f=s+(o-s)*d/l,g=e+(n-e)*u/c;return[ne(g)+r*3.65+f,re(g)+ke(g,f)+rn(g)+a,-g]};for(let d=0;d<c;d++)for(let u=0;u<l;u++)i.quad(h(u,d),h(u+1,d),h(u+1,d+1),h(u,d+1),Qi(t,u/l,d/c,(u+1)/l,(d+1)/c))}function n1(i,t,e){let{box:n,tube:r,bake:s}=e,o=new dn;n(o,Kt,0,-2.06,0,2.32,1.96,1.67),n(o,An,0,-2.84,0,2.52,.76,1.82),n(o,Ue,0,-2.5,0,2.54,.14,1.84),n(o,An,0,-1.13,0,2.46,.24,1.8),n(o,Kt,0,-.95,0,2.2,.14,1.47),n(o,Kt,0,-.45,0,.14,.97,.18),n(o,Kt,0,0,0,.79,.18,.24);for(let _ of sn)n(o,"#375777",_*.56,-1.8,.849,.99,1.02,.043),n(o,"#98dffa",_*.56,-1.8,.89,.097,1.04,.018).rotation.z=-.4,n(o,Kt,_*.86,-3.24,0,.14,.12,2.27);let a=s(o,!1),c=[56,...Yr.map(_=>_+58)],l=164,h=6,d=new ii(a.geometry,a.material,h*c.length);d.frustumCulled=!1,i.add(d);let u=(_,m)=>re(_)+19+m*.047+m*m*.001;for(let _ of c){let m=p=>[ne(_)+p,u(_,p),-_];for(let p=-l/2;p<l/2;p+=4)r(t,Kt,m(p),m(p+4),.05);for(let p of sn){let w=p*31,S=ne(_)+w,M=u(_,w);r(t,Kt,[S,_n(_,w)-2,-_-.97],[S,M,-_-.97],.29),n(t,Kt,S,M+.1,-_-.5,3.96,.29,1.56);for(let C of sn)r(t,Kt,[S,M-2,-_-.97],[S+1.76*C,M,-_-.97],.11)}}let f=new Se,g=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;return _=>{for(let m=0;m<d.count;m++){let p=c[Math.floor(m/h)],w=((m+.42)*l/h+(g?0:_*2.4))%l-l/2;f.position.set(ne(p)+w,u(p,w),-p),f.rotation.z=g?0:.023*Math.sin(m+_*1.6),f.updateMatrix(),d.setMatrixAt(m,f.matrix)}d.instanceMatrix.needsUpdate=!0}}function i1(i,t){let{box:e,tube:n,bake:r}=t,s=li(i,390,568,307),o=[],a=[[.85,0],[1.3,1.5],[3.8,4.7],[4.8,7.1],[4.67,8.9],[3.92,10.4],[2.36,11.63],[.08,12.05]];for(let[l,h,d,u]of[[447,27,14,[An,Ue,"#fcbd1e"]],[499,-26,20,[Ke,Ue,Kt]],[550,17,11,[vn,Ue,"#b73751"]]]){let f=te(s,ne(l)+h,re(l)+d,-l),g=new Vi(a.map(([m,p])=>new It(m,p)),24).toNonIndexed(),_=[];for(let m=0;m<g.attributes.position.count;m++){let p=Math.floor(m/6),w=p%7===4?Ue:u[Math.floor(p/7)%3];new gt(w).toArray(_,m*3)}g.setAttribute("color",new Nt(_,3)),de(f,g,new Dn({vertexColors:!0,side:Ee})),e(f,"#674229",0,-1.83,0,1.46,1.24,1.31);for(let m of sn)for(let p of sn)n(f,Kt,[m*.6,-1.24,p*.51],[m*.63,.37,p*.55],.051);r(f,!1),o.push([f,f.position.y])}let c=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;return l=>{if(!c)for(let h=0;h<o.length;h++)o[h][0].position.y=o[h][1]+.89*Math.sin(.23*l+h)}}function wd(i){let{map:t,tiles:e}=e1(),n=xn(),{box:r,bake:s,tube:o}=n,a=new Ze({map:t,side:Ee}),c=new Dn({map:t,side:Ee}),l=Vl(),h=te(i),d=te(i),u=n1(i,d,n),f=i1(i,n),g=new Map;function _(b){let E=Math.floor((b+8)/96),v=E*96-8;if(!g.has(E)){let x=li(i,v,v+96,266);g.set(E,{node:x,posts:te(x),decals:Vl(),deck:Vl()})}return g.get(E)}function m(b,E,v,x,T,R,A,L=0,U=!1){let D=Math.cos(L)*R/2,k=Math.sin(L)*R/2;b.quad([v-D,x-A/2,T+k],[v+D,x-A/2,T-k],[v+D,x+A/2,T-k],[v-D,x+A/2,T+k],U?Qi(e[E],1,0,0,1):e[E])}function p(b,E,v,x){let{posts:T,decals:R}=_(b),A=ne(b)+E,L=Math.sign(E);o(T,Kt,[A,v-.2,-b],[A,v+4.1,-b],.04);for(let D=0;D<9;D++){let k=G=>{let H=.9-.31*G**7;return[[A,v+.8+G*3.3,-b],[A+H*L,v+.8+G*3.3,-b-.3-.19*Math.sin(G*7)]]},[N,X]=k(D/9),[et,nt]=k((D+1)/9);R.quad(N,X,nt,et,Qi(e["flag"+x],L<0?1:0,D/9,L<0?0:1,(D+1)/9))}}for(let b of[4,1050]){let{posts:E,decals:v}=_(b),x=b===1050,T=ne(b),R=re(b),A=x?An:Ke;for(let L of[-1,0,1]){let U=L||x?E:h,D=T+2*3.65*L;r(U,Kt,D,R+2.94,-b,.57,6.46,.8),r(U,A,D,R+1.15,-b,.73,2.55,.96),r(U,Kt,D,R+.55,-b,.77,.56,.99);for(let k=0;k<4;k++)r(U,vn,D,R+2.83+k*.39,-b+.413,.45,.17,.035);if(L){o(U,Kt,[D,R+2.25,-b-.1],[D+L*2.2,R+5.9,-b-.1],.105),r(U,A,D+L*1.04,R+5.59,-b,2.13,.55,.44),r(U,Kt,D+L*1.04,R+5.98,-b,2.13,.3,.51);for(let N=0;N<4;N++)r(U,Ue,D+L*(.38+N*.47),R+5.98,-b+.28,.31,.19,.13);let k=T+L*3.65;m(v,x?"FINISH":"START",k,R+5.22,-b+.43,3.65*2,1.67);for(let N of[-3,0])nc(x?v:l,e.line,b-1,b,L,N,N+3);for(let N of[-3,3,9])p(b+N,L*7.47,_n(b+N,L*7.47),x?1:0)}}r(E,Kt,T,R+5.22,-b,15.15,1.79,.81),r(E,A,T,R+6.19,-b,15.4,.17,.92),r(E,A,T,R+4.29,-b,15.1,.1,.92)}for(let b of sn){for(let[E,v]of Zs)nc(_(E).decals,e.boost,E-3,E+1,b,v-.84,v+.84,.043);for(let{s:E,flight:v,judged:x}of bn){let{deck:T,posts:R,decals:A}=_(E),L=x?13:9,U=Yr.indexOf(E);if(nc(T,x?e.deck:e.boostDeck,E-L,E,b,-3,3),x)for(let N of[30,15]){let X=E-N,et=b*7.45,nt=_n(X,et);r(R,Kt,ne(X)+et,nt+.73,-X,.14,1.75,.15),m(A,"distance"+(N===30?0:1),ne(X)+et,nt+1.54,-X+.09,1.45,1.45,-ln(X))}let D=b*3.65+ne(E),k=rn(E)+1.08;m(A,x?"JUMP"+U:"boostJump",D+b*4.43,re(E)+k,-E+.18,2.04,1.18),r(R,Kt,D+b*4.43,re(E)+k*.5,-E,.17,k+1,.21);for(let N of x?[-9,-5,v,v+5]:[-6,v]){let X=E+N;p(X,b*7.59,re(X)+rn(X)+ke(X,b*3)-.05,x?U:1),r(R,Kt,ne(X)+b*7.59,re(X)+rn(X)*.5,-X,.09,rn(X)+.85,.09)}for(let N of sn){let X=b*3.65+N*3,et=(nt,G)=>[ne(nt)+X,re(nt)+ke(nt,3*N)-.41+G*(rn(nt)+.43),-nt];for(let[nt,G]of[[E-L,E+6],[E+v-9,E+v+L]]){for(let H=nt;H<G;H+=.5)T.quad(et(H,0),et(H+.5,0),et(H+.5,1),et(H,1),Qi(e.deck,.2,0,.25,1));for(let H=nt;H<=G;H+=1.5){let rt=rn(H);rt>.15&&r(R,"#744529",ne(H)+X+N*.05,re(H)+rt*.5,-H,.16,rt+.42,.16)}}}}}let[w,S]=Vr,M=_(w);for(let b=w;b<S;b+=3){let E="#ae4023",v="#582f21";for(let x of sn){let T=(R,A)=>[ne(R)+x*9.4,re(R)+ke(R,x*3)+A,-R];nc(M.deck,Qi(e.deck,.11,0,.89,.24),b,b+3,x,-3,3),r(M.posts,E,...T(b,1.66),.32,4.28,.32);for(let R of[-.12,.87,3.7])o(M.posts,R===.87?"#f7bc57":E,T(b,R),T(b+3,R),.17);o(M.posts,E,T(b,b%2?.04:3.7),T(b+3,b%2?3.7:.04),.16),r(M.posts,v,...T(b,-4),.48,8,.48)}for(let x=0;x<6;x++){let T=(A,L)=>[ne(L)+A*(3.65-3),re(L)+ke(L,-A*3)+.038,-L],R=b+x*.5;M.deck.quad(T(-1,R),T(1,R),T(1,R+.5),T(-1,R+.5),Qi(e.deck,.22,0,.5,.05))}}for(let b of sn)for(let E=-4;E<1070;E+=3){if(bn.some(L=>E>=L.s-16&&E<L.s+L.flight+14)||E>=w-2&&E<=S)continue;let{posts:v,decals:x}=_(E),T=b*7.01,R=(L,U,D=0)=>[ne(L)+T-D*b,_n(L,T)+U,-L],A=E<19||E>1020||Math.abs(ln(E))>.48||E>855&&E<993;if(r(v,"#834c30",...R(E,.42),.135,1.52,.135),r(v,Ue,...R(E,1.12),.143,.125,.143),A){for(let L of[.39,.89])o(v,"#aa6c40",R(E,L),R(E+3,L),.084);E%9===2&&x.quad(R(E,.29,.12),R(E+3,.29,.12),R(E+3,1.04,.12),R(E,1.04,.12),Qi(e.name,b>0?1:0,0,b>0?0:1,1))}else x.quad(R(E,.79),R(E+3,.79),R(E+3,1),R(E,1),e.tape);E%36===20&&p(E,T,_n(E,T),E%72===20?0:1)}for(let b=29;b<1024;b+=5){if(Math.abs(er(b))<.46||rn(b)>0||b>=w-3&&b<=S+3)continue;let E=-Math.sign(er(b)),v=E*7.56,x=_n(b,v),{decals:T,posts:R}=_(b);m(T,"turn",ne(b)+v,x+1.75,-b+.18,2.12,1.06,-E*.66,E>0),r(R,Kt,ne(b)+v,x+.88,-b,.13,2.03,.13),b+=18}for(let[b,[E,,v]]of Sd.entries()){let{posts:x,decals:T}=_(E),R=ne(E),A=re(E);for(let L of sn)r(x,"#825031",R+L*7.28,A+2.76,-E,.32,6.51,.32),r(x,v,R+L*7.28,A+1,-E,.48,1.93,.49),o(x,"#89482b",[R+L*7.28,A+3.13,-E],[R+L*5.72,A+5.56,-E],.14),m(T,"sector"+b,R+L*3.65,A+5.34,-E+.26,5.55,1.38);r(x,"#754126",R,A+5.75,-E,15.28,.56,.43),r(x,v,R,A+6.04,-E,15.34,.12,.47)}let C=Fe(251);for(let b of sn){let{posts:E}=_(1050);for(let v=0;v<19;v++){let x=1029+v*.91,T=b*(8.8+C()*.53),R=_n(x,T),A=ne(x)+T,L=[An,Ue,Ke,"#5d50bf",vn][v%5],U=["#9a5a38","#ffcfad","#c37f4c"][v%3],D=.9+C()*.33;r(E,L,A,R+.93*D,-x,.35,.69*D,.48),r(E,U,A,R+1.42*D,-x,.31,.33,.3),r(E,Kt,A,R+1.59*D,-x,.33,.13,.33),r(E,L,A-b*.1,R+1.53*D,-x,.35,.052,.35);for(let k of sn){r(E,Kt,A,R+.32*D,-x+k*.12,.18,.76*D,.16);let N=1.06+C()*.78;o(E,L,[A,R+1.12*D,-x+k*.18],[A-b*.22,R+N*D,-x+k*.46],.072),r(E,U,A-b*.22,R+N*D,-x+k*.46,.145,.15,.14)}}for(let v=0;v<3;v++){let x=1034+v*10,T=ne(x)+b*14,R=_n(x,b*14),A=[Ke,An,vn][v];for(let L of sn){for(let U of sn)r(E,Kt,T+2.5*L,R+.42,-x+2.5*U,.14,5.8,.14);r(E,A,T+1.45*L,R+3.61,-x,3.24,.17,6.1).rotation.z=-L*.36}r(E,Ue,T,R+2.97,-x,5.95,.35,6)}}s(h),s(d,!1);let I=l.build(i,a);for(let{node:b,posts:E,deck:v,decals:x}of g.values()){s(E),x.build(b,a);let T=v.build(b,c);T&&(T.receiveShadow=!0)}return function(E,v,x){u(E),f(E),h.visible=!x,I.visible=!x}}function r1(){return nn(64,64,i=>{let t=i.createRadialGradient(32,32,1,32,32,31);t.addColorStop(0,"white"),t.addColorStop(.42,"#fff9"),t.addColorStop(1,"#fff0"),i.fillStyle=t,i.fillRect(0,0,64,64)})}function Td(i,t){let n=new Float32Array(300),r=new ee,s=new Te(n,3).setUsage(qi);r.setAttribute("position",s);let o=new vs(r,new Cr({color:16767644,map:t,size:.74,opacity:.39,transparent:!0,depthWrite:!1}));o.frustumCulled=!1,i.add(o);let a=new Float32Array(100),c=0,l=0;return(h,d,u,f,g)=>{if(o.visible=g,!g){a.fill(0);return}for(!h.air&&h.speed>3&&(l+=f*(h.speed*3.2+240*h.impact+Math.abs(h.steer)*37));l>=1;){l--;let _=c;c=(c+1)%100,a[_]=.54+Math.random()*.33,s.setXYZ(_,d+(Math.random()-.5)*.48-Math.sin(ln(h.s))*.62,u+.22,-h.s+.62)}for(let _=0;_<100;_++)a[_]-=f,a[_]<=0?n[3*_+1]=-200:(n[3*_]+=(_%7-3)*f*.5,n[3*_+1]+=(.82+_%3*.47)*f,n[3*_+2]+=f*.72);s.needsUpdate=!0}}function Ed(i,t){let e=new _s,n=new Za({canvas:i,antialias:!0,alpha:!1,powerPreference:"high-performance"});n.setClearColor(10016763),n.shadowMap.enabled=!0,n.shadowMap.type=jo,n.info.autoReset=!1;let r=matchMedia("(prefers-reduced-motion: reduce)").matches,s=new Ir(16771004,2.22);s.castShadow=!0;let o=new Ir(16774639,0);o.position.set(1,1,2.6),e.add(o);let a=s.shadow;a.mapSize.set(2048,2048),a.normalBias=.035,a.bias=-22e-5,Object.assign(a.camera,{near:.5,far:150,top:34,bottom:-34,left:-34,right:34}),a.camera.updateProjectionMatrix(),e.add(new Ls(13823999,16766634,1.68),s,s.target),e.fog=new xs(11985139,.0062);let c=cd(e);ad(e),ud(e);let l=wd(e),h={Preston:zl(e,"Preston"),Yuki:zl(e,"Yuki")};t&&new Is().load(t,R=>{R.colorSpace=Ie,R.anisotropy=4;for(let A of Object.values(h))A.head.userData.paint(R)});let d=[Fl(e,!0),Fl(e,!1)],u=[0,1].map(()=>new He(56,1,.08,1200)),f=r1(),g=[Td(e,f),Td(e,f)],_=Array.from({length:4},()=>de(e,new ri(1,1),new Ze({map:f,color:3217703,opacity:.5,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-4}))),m=kt(),p=kt(),w=kt(),S=kt(),M=kt(-37,42,23),C=0,I=0,b=0,E="high",v=!1;function x(){let R=i.clientWidth,A=i.clientHeight,L=Math.min(devicePixelRatio,E==="high"?1.6:1,Math.sqrt((E==="high"?285e4:128e4)/Math.max(1,R*A)));R===C&&A===I&&L===b||(C=R,I=A,b=L,n.setPixelRatio(L),n.setSize(C,I,!1))}function T(R,A,L,U,D,k=!1,N="",X="Face"){let et=N&&X==="Lineup";et&&(N="");let nt=N&&X==="Face",G=A==="paused"||A==="results"||A==="swap";if(G&&v&&C===i.clientWidth&&I===i.clientHeight)return;v=G,x();let H=A==="lobby",rt=!H&&!L,j=rt&&C<I;o.intensity=H?.73:0;let V=r?0:U;n.info.reset();let q=H?0:R[0].s;l(U,q,H);for(let st=0;st<2;st++){let ot=R[st],Vt=h[ot.name],O=Vt.root,Gt=d[st],xt=H?0:ot.s;O.visible=!k&&(!N||ot.name===N);let dt=N?3.65:H?3.65+(ot.name==="Preston"?-1.01:1.01):ne(xt)+3.65*ot.lane+ot.x,_t=H?re(0)+.004:$r(xt,ot.x)+.006,Xt=N&&!nt?0:H?.09:Math.atan(Math.tan(jl(xt,ot.x))*Math.cos(ln(xt)));O.position.set(dt,_t,-xt),O.rotation.set(Xt,N&&!nt?-Math.PI/2:H?ot.name==="Preston"?4.01:2.29:-ln(xt)-ot.vx*.033,-ot.lean,"YXZ"),N&&!nt?Vt.pose({...ot,gas:1,cadence:5,crank:V*4.6,wheel:V*16},V):Vt.pose(ot,V,H),nt&&(Vt.head.rotation.y+=(.132+.15*Math.sin(V*.78))*(ot.name==="Yuki"?1:-1));let lt=_[st];lt.visible=O.visible,lt.position.set(dt,re(xt)+ke(xt,ot.x)+rn(xt)+.047,-xt),lt.scale.set(.85,2.43,1),lt.rotation.set(-Math.PI/2+(H?-.135:Xt),H?O.rotation.y:-ln(xt),0,"YXZ"),lt.material.opacity=ot.air?.19:.62,g[st](ot,dt,_t,D,!H&&!r);let Mt=3.65+(st?1:-1)*.335;Gt.root.visible=H&&!N,Gt.root.position.set(Mt,re(-.86)+.012,.86),Gt.root.scale.setScalar(st?.9:.96),Gt.pose(V);let Wt=_[st+2];Wt.visible=H&&!N,Wt.rotation.x=-Math.PI/2-.124,Wt.position.set(Mt,re(-.86)+.004,.86),Wt.scale.set(.82,.96,1)}let it=H?0:rt?(q+R[1].s)/2:q;w.set(ne(it)+(H?3.65:0),re(it),-it-(H?0:11)),s.target.position.copy(w),s.position.copy(w).add(M);let ct=H?N?2.9:5:rt?ae(Math.abs(q-R[1].s)*.55+21,31,68):29;Math.abs(a.camera.right-ct)>1&&(Object.assign(a.camera,{top:ct,bottom:-ct,left:-ct,right:ct}),a.camera.updateProjectionMatrix()),n.shadowMap.autoUpdate=!1,n.shadowMap.needsUpdate=!0,n.setScissorTest(!0);for(let st=0;st<(rt?2:1);st++){let ot=u[st],Vt=R[st],O=Vt.s,Gt=rt&&!j?C/2:C,xt=j?I/2:I,dt=j?0:st*Gt,_t=j?(1-st)*xt:0;n.setViewport(dt,_t,Gt,xt),n.setScissor(dt,_t,Gt,xt),ot.clearViewOffset(),ot.aspect=Gt/xt;let Xt=(lt,Mt)=>Wa.radToDeg(2*Math.atan(Math.tan(Wa.degToRad(lt/2))*Math.max(1,Mt/ot.aspect)));if(N){let lt=h[N],Mt=lt.size;if(ot.fov=Xt(29,nt?.9:1.09),nt){lt.head.getWorldPosition(p);let Wt=1.36*Mt;ot.position.set(p.x+.048*Math.sin(V*.5),p.y+.025,p.z+Wt),p.y-=.061*Mt}else p.set(3.65,re(0)+.75*Mt,0),ot.position.set(3.65,re(0)+.87*Mt,4.2*Mt);ot.lookAt(p),ot.setViewOffset(C,I,0,I*.042,C,I)}else if(et)ot.fov=Xt(32,1.62),ot.position.set(3.65+.12*Math.sin(V*.36),2.07,4.37),ot.lookAt(3.65,1.45,0);else if(H){let lt=C<740||C/I<1.07,Mt=k?2.42:lt?7.48:4.93+Math.max(0,1.6-C/I)*2.55;ot.fov=k?Xt(36,1.73):36,ot.position.set(3.65+(k?.05:.13)*Math.sin(V*.36),k?1.31:2.15,Mt),ot.lookAt(3.65,k?1.29:1.58,k?.8:0),ot.setViewOffset(C,I,k||lt?0:-C*.205,k?-I*.03:lt?I*.282:0,C,I)}else{let lt=Math.sin(Math.PI*Vt.air),Mt=r?0:lt*lt,Wt=ln(O)*.31+ln(O+4)*.44+ln(O+9)*.25,Pt=L&&ot.aspect>1.24,F=ae(1-O/11)**2,y=Vt.lane*(1.12+Mt*2.65+(Pt?.81:0)*(1-Mt))*(1-.89*F),B=h[Vt.name],Y=B.size,J=(4.52-.95*Mt+(ot.aspect<1?.46:0))*Y+F*2.21,K=J*Math.cos(Wt),St=J*Math.sin(Wt),ht=ne(O)+Vt.lane*3.65+Vt.x,Ct=$r(O,Vt.x),Lt=re(O-K)+rn(O-K);m.set(ht-St+y*Math.cos(Wt),Math.max(Ct+(2.42-.35*lt)*Y,Lt+1.78*Y),-O+K+y*Math.sin(Wt)),p.set(ht+Math.sin(Wt)*1.8-Vt.lane*(Pt?1.41:.33),Ct+Y*(1.18-.17*lt)+F*.54,-O-Math.cos(Wt)*1.8),Mt&&p.lerp(S.set(ht,Ct+.91*Y,-O),Mt);let ut=r?1:1-Math.exp(-D*16);A==="countdown"||D===0||ot.position.distanceTo(m)>7?ot.position.copy(m):ot.position.lerp(m,ut);let bt=6.22+3*Mt,Bt=ne(-ot.position.z);ot.position.x=ae(ot.position.x,Bt-bt,Bt+bt),ot.fov=(ot.aspect<1?60:54)+(r?0:Vt.boost*1.35)-Mt*4,ot.lookAt(p)}ot.updateProjectionMatrix(),c.position.set(ot.position.x*.68,(H?0:re(O))*.87,ot.position.z*.93),n.render(e,ot)}}return{draw:T,setQuality(R){E=R},stats(){let{render:R,memory:A}=n.info;return{quality:E,dpr:b,calls:R.calls,triangles:R.triangles,textures:A.textures,geometries:A.geometries}},dispose(){let R=new Set;e.traverse(A=>{A.isInstancedMesh&&A.dispose(),A.geometry&&R.add(A.geometry),A.material&&(R.add(A.material),A.material.map&&R.add(A.material.map))}),R.forEach(A=>A.dispose()),a.dispose(),n.dispose()}}}var Ad=["dirt","air","chain","hub","scrub"],s1=[...Ad,"landing","sweep","bell"],Xs=i=>Math.max(0,Math.min(1,i)),Wr=[{id:"low-gravity",name:"Low Gravity",genre:"Hip-hop"},{id:"neon-summit",name:"Neon Summit",genre:"K-pop"},{id:"high-line",name:"High Line",genre:"Skate punk"}];function Cd(i){let t,e,n,r,s=!1,o=.8,a=.45,c="lobby",l=0,h=0,d=null,u=null,f={},g=[],_=new WeakMap;function m(x,T,R=.042){let A=_.get(x);A===T||T!==0&&Math.abs(A-T)<.002||(_.set(x,T),x.setTargetAtTime(T,t.currentTime,R))}function p(x,T=0){let R=t.createGain();return R.gain.value=T,R.connect(x),R}function w(x,T,R,A=1,L=0,U=!1,D=0){let k=f[x];if(!k)return;let N=t.createBufferSource(),X=p(T,R);return N.buffer=k,N.loop=U,N.playbackRate.value=A,N.connect(X),N.start(t.currentTime+L,D),N.onended=()=>{N.disconnect(),X.disconnect()},{source:N,rate:N.playbackRate,level:X.gain}}function S(){!t||s||(m(e.gain,c==="paused"||document.hidden?0:1,.016),m(n.gain,o),m(r.gain,a*(c==="race"?.66:.49),.1))}async function M(x,T,R){try{let A=await fetch(i+T,{signal:R?.signal});if(!A.ok)throw new Error(String(A.status));let L=await A.arrayBuffer();if(s||R?.signal.aborted)return;let U=await t.decodeAudioData(L);if(s||R?.signal.aborted)return;if(f[x]=U,x==="music"){let D=d;d=w(x,r,0,1,0,!0),d.index=h,delete f.music,m(d.level,1,D?.16:.04),D&&(m(D.level,0,.12),D.source.stop(t.currentTime+.7))}else Ad.includes(x)&&g.forEach((D,k)=>{D[x]=w(x,D.bus,0,1,0,!0,k*1.29)})}catch(A){!s&&!R?.signal.aborted&&console.warn("Ridge Rivals audio unavailable",T,A)}finally{R===u&&(u=null)}}function C(x){return s||!Number.isInteger(x)||!Wr[x]||x===h&&u||(h=x,u?.abort(),u=null,t&&d?.index!==h&&(u=new AbortController,M("music",Wr[h].id+".mp3",u))),h}function I(){if(!s){if(!t){let x=window.AudioContext||window.webkitAudioContext;if(!x)return;try{t=new x}catch{return}let T=t.createDynamicsCompressor();T.threshold.value=-10,T.knee.value=8,T.ratio.value=8,T.attack.value=.003,T.release.value=.15,T.connect(t.destination),e=p(T),n=p(e),r=p(e);for(let R=0;R<2;R++){let A=t.createStereoPanner();A.connect(n),g.push({bus:p(A),pan:A.pan,airborne:!1,hit:0,landed:0})}document.addEventListener("visibilitychange",S),S();for(let R of s1)M(R,R+".wav");C(h)}t.state!=="running"&&t.resume().catch(()=>{})}}function b(x,T,R){x&&(m(x.level,T),m(x.rate,R,.064))}function E(x,T,R,A,L){let U=Xs(T.speed/18),D=T.air>0?0:1,k=D*T.gas*(1-T.brake),N=Xs((Math.abs(T.x)-1.6)*1.3),X=Xs(T.brake+Math.abs(T.lean)*.65+Math.abs(T.vx)*.07+N*.36),et=Math.abs(T.s-L.s);m(x.pan,A?R?T.lane*.65:0:R?.52:-.52,.09),m(x.bus.gain,A?R?.32/(1+et*.095):1:.74,.05),b(x.dirt,D*U*(.51+N*.23),.42+.75*U),b(x.air,U*U*(D?.26:.63)+(T.boost>0?.13:0),.62+U*.45+(T.air?.17:0)),b(x.chain,U*k*.32,.42+U*.63),b(x.hub,U*(1-k)*.59,Math.max(.14,T.speed/13.85)),b(x.scrub,D*X*U*.54,.69+U*.42);let nt=R?1.075:1;if(!x.airborne&&T.air>0&&w("sweep",x.bus,.67,.69*nt),x.hit<T.hit&&w("sweep",x.bus,.73,1.19*nt),T.hits.length>x.landed){let G=T.hits.at(-1),H=G.judged?1:.75;w("landing",x.bus,H*(G.failed?1.38:1.13),G.failed?.81:nt),G.bonus&&w("bell",x.bus,.18,G.grade==="Perfect"?1.5:1,.11)}x.airborne=T.air>0,x.hit=T.hit,x.landed=T.hits.length}function v(x,T,R,A){if(!t||s)return;let L=T!==c,U=c==="paused";if(c=T,L&&S(),c==="countdown"){if(L&&!U){l=0;for(let k of g)k.hit=0,k.landed=0,k.airborne=!1}let D=Math.ceil(A);D>0&&D!==l&&w("bell",n,.32,.67),l=D}if(c==="race")L&&!U&&w("bell",n,.48,1.34),E(g[0],x[0],0,R,x[1]),E(g[1],x[1],1,R,x[0]);else if(L){for(let D of g)m(D.bus.gain,0,.085);(c==="results"||c==="swap")&&(w("bell",n,.37,.75),w("bell",n,.34,1,.1),c==="results"&&w("bell",n,.34,1.5,.22))}}return{unlock:I,update:v,selectTrack:C,trackIndex(){return h},nextTrack(){return C((h+1)%Wr.length)},levels(x,T){o=Xs(x),a=Xs(T),S()},dispose(){s=!0,u?.abort(),document.removeEventListener("visibilitychange",S),t&&t.close().catch(()=>{})}}}var di=i=>(i/1e3).toFixed(3),Rd='<svg viewBox="0 0 52 30" fill="currentColor" aria-hidden="true"><path d="M0 28 20 2l7 10 8-12 17 28H40l-7-12-4 7-9-11L9 28Z"/><path d="m13 28 7-10 7 10Z"/></svg>',o1='<svg viewBox="0 0 25 23" fill="currentColor" aria-hidden="true"><ellipse cx="4" cy="10" rx="2.4" ry="3.5"/><ellipse cx="9" cy="5" rx="2.6" ry="4"/><ellipse cx="16" cy="5" rx="2.6" ry="4"/><ellipse cx="21" cy="10" rx="2.4" ry="3.5"/><path d="M6 16Q12 5 19 16Q23 24 13 21Q2 24 6 16"/></svg>',je=(i,t,e="")=>`<button type="button" data-action="${i}" class="${e}">${t}</button>`,Xr=(i,t,e)=>`<div class="rr-options">${t.map(n=>`<button data-action="${i}" data-value="${n}" aria-pressed="${n===e}">${n}</button>`).join("")}</div>`,qs={wasd:["W","A D","S","Q / E","Space"],arrows:["\u2191","\u2190 \u2192","\u2193",", / .","Right Shift"],pad:["RT / R2","Stick","LT / L2","LB RB / L1 R1","A / \xD7"],touch:["Pedal","\u25C0 \u25B6","Brake","\u2212 / +","Trick"]},Hl=i=>qs[i]||qs.pad,a1=[["Frontflip","A \u2192 Y","\xD7 \u2192 \u25B3","G \u2192 T","K \u2192 I"],["Backflip","Y \u2192 A","\u25B3 \u2192 \xD7","T \u2192 G","I \u2192 K"],["360","X \u2194 B","\u25A1 \u2194 \u25CB","F \u2194 H","J \u2194 L"],["Flat spin 360","A \u2194 B","\xD7 \u2194 \u25CB","G \u2194 H","K \u2194 L"],["Cork spin","A \u2194 X","\xD7 \u2194 \u25A1","G \u2194 F","K \u2194 J"],["Saran wrap","Y \u2194 X","\u25B3 \u2194 \u25A1","T \u2194 F","I \u2194 J"],["Tsunami","Y \u2194 B","\u25B3 \u2194 \u25CB","T \u2194 H","I \u2194 L"]],c1=[["Barspin","One","\u2191"],["Whip","One","\u2190 or \u2192"],["Nothing","One","\u2193"],["No-hander","Both","\u2191"],["Tailwhip","Both","\u2190 or \u2192"],["Superman","Both","\u2193"]],l1=`<p class="rr-kicker">Corgi Ridge \u2022 Speed & style</p><h2>How to race</h2>
<p>Pedal downhill and steer onto the turquoise arrows for a boost. Stay off the high edges. All six jumps launch automatically. Land a clean or perfect trick on each of four turquoise ramps for a speed boost. The two yellow jumps are scored.</p>
<h3>Simple \u2022 Pick and hold</h3><table><thead><tr><th>Action</th><th>WASD</th><th>Arrows</th><th>Xbox / PS5</th></tr></thead>
<tbody>${["Pedal","Steer","Brake","Pick trick","Hold trick"].map((i,t)=>`<tr><th>${i}</th><td>${qs.wasd[t]}</td><td>${qs.arrows[t]}${t===4?" or /":""}</td><td>${qs.pad[t]}</td></tr>`).join("")}</tbody></table>
<p>Use <b>Esc</b> or <b>Menu / Options</b> to pause. Choose each controller in the rider menu after pressing one of its buttons.</p>
<h3>Racer \u2022 Tap, then hold</h3>
<p>Within 30 m of a ramp, tap the first button, then hold the second within 0.45 s. Release in green. A double arrow works either way.</p>
<table class="rr-combos"><thead><tr><th>Move</th><th>Xbox</th><th>PS5</th><th>WASD</th><th>Arrows</th></tr></thead><tbody>
${a1.map(([i,...t])=>`<tr><th>${i}</th>${t.map(e=>`<td>${e}</td>`).join("")}</tr>`).join("")}</tbody></table>
<h3>Racer \u2022 Squeeze and steer</h3>
<p>Use one or both triggers (LT / RT or L2 / R2) with the left stick. Squeeze at least one trigger afresh on approach. Pedaling with RT? Add LT to use both. Keep the trigger held, then release in green.</p>
<p>On a keyboard use Q and E with WASD, or comma and period with the arrows. Let go of pedal for \u2193.</p>
<table><thead><tr><th>Move</th><th>Triggers</th><th>Direction</th></tr></thead><tbody>${c1.map(([i,t,e])=>`<tr><th>${i}</th><td>${t}</td><td>${e}</td></tr>`).join("")}</tbody></table>
<h3>Hold on the ramp. Release in green.</h3><p>In Simple mode, pick a trick on the ground. In Racer mode, enter a combo. Hold just before the lip, then release inside the green band. Aim for its center for a perfect score. More difficult moves have narrower windows.</p>
<div class="rr-tricks">${cn.map(i=>`<span>${i.name} <b>${i.points}</b></span>`).join("")}</div>
<p>Each point saves 0.01 s. Execution adds or subtracts up to 10 points. Repeating a move on the two judged jumps in one run costs 50 points. A missed trick earns zero.</p>
<h3>Lowest combined time wins</h3><p>Each run caps the speed gap at 2.250 s before subtracting up to 1.500 s per jump. Riders swap lanes after run one. The second run breaks a tie.</p>`;function h1(i){let{totals:t,tiebreak:e,winner:n}=th(i),r=a=>i[0][a].name,s=(a,c,l="")=>`<tr class="${l}"><th>${a}</th>${[0,1].map(h=>`<td>${c(h)}</td>`).join("")}</tr>`,o=i.length===2;return`<p class="rr-kicker">${Rd} Corgi Ridge \u2022 ${o?"Final results":"Run 1 complete"}</p>
    <h2>${n<0?"Dead heat":r(n)+(o?" wins!":" leads")}</h2>
    <p>${e?"Run 2 breaks the tie.":n<0?"Equal adjusted times.":di(Math.abs(t[0]-t[1]))+" s "+(o?"overall margin":"ahead after tricks")}</p>
    <table><thead>${s("Rider",a=>`<span class="rr-badge ${r(a)}" aria-hidden="true"></span>${r(a)}`)}</thead><tbody>
    ${i.map((a,c)=>s("Run "+(c+1)+" \u2022 raw",l=>sc(a[l].lane)+" \xB7 "+di(a[l].raw))+s("After gap cap",l=>di(a[l].capped))+[0,1].map(l=>s("Jump "+(l+1),h=>{let d=a[h].jumps[l];return`<b>${d.name}</b> \u2212${di(d.bonus)}<small>${d.grade}${d.repeated?" \u2022 Repeat \u221250":""}</small>`})).join("")+s("Adjusted",l=>di(a[l].adjusted)+" s","rr-total")).join("")}
    ${o?s("Combined",a=>di(t[a])+" s","rr-total"):""}</tbody></table>
    <p class="rr-note">Speed gap capped at 2.250 s, then up to 1.500 s off each jump. Lowest total wins. Run 2 breaks ties.</p>
    ${o?"":`<h3>Lanes swapped</h3><p>${r(0)} rides right. ${r(1)} rides left. Your controls stay the same.</p>`}
    <div class="rr-row">${je(o?"start":"next",o?"Race again \u21BB":"Start run 2 \u2192","rr-go")}${je("menu","Main menu")}</div>`}function Id(i,t,e=""){i.innerHTML='<canvas aria-label="Mountain bike race on Corgi Ridge"></canvas><section class="rr-ui"></section>';let n=i.querySelector("canvas"),r=i.querySelector(".rr-ui"),s=new URL("../art/",new URL(t,document.baseURI)),o=new URL("riders.webp",s).href,a=new URL("corgi-ridge.webp",s).href;i.style.setProperty("--portraits",'url("'+o+'")'),i.style.setProperty("--cover",'url("'+a+'")');let c=Ed(n,o),l=lh(),h=Cd(t),d=matchMedia("(pointer: coarse)").matches,u={mode:d?"Solo":"2 players",rider:"Preston",level:"Medium",ids:[d?"touch":"wasd","arrows"],presets:["Simple","Simple"],effects:.8,music:.45,quality:d?"balanced":"high"};try{let y=JSON.parse(localStorage.getItem("ridge-sound")||"{}");for(let B of["music","effects"])Number.isFinite(y[B])&&(u[B]=ae(y[B]))}catch{}c.setQuality(u.quality),h.levels(u.effects,u.music);try{h.selectTrack(Number(localStorage.getItem("ridge-track")||0))}catch{}let f=()=>Wr[h.trackIndex()],g=y=>u.presets[y]==="Racer"&&u.ids[y]!=="touch",_=y=>y==="wasd"?"G \u2192 T":y==="arrows"?"K \u2192 I":"A \u2192 Y / \xD7 \u2192 \u25B3";function m(y){let B=y===void 0?h.nextTrack():h.selectTrack(y);try{localStorage.setItem("ridge-track",String(B))}catch{}let Y=r.querySelector(".rr-song");Y&&(Y.textContent="\u266B "+f().name+" \xB7 "+f().genre)}let p="Preston",w="Face",S="lobby",M="",C="",I="",b=Jr(),E=[],v=1,x=0,T=0,R=0,A=0,L=0,U=0,D,k=0,N="",X=[],et=0,nt=[new Set,new Set],G=new AbortController,H=(y,B,Y)=>y.addEventListener(B,Y,{signal:G.signal}),rt=()=>u.mode==="Solo",j=()=>S==="countdown"||S==="race",V=()=>rt()?[0]:[0,1],q=()=>[...oh(),{id:"touch",label:"Touch"}],it=()=>V().find(y=>!q().some(B=>B.id===u.ids[y])),ct=()=>{l.clear(),nt.forEach(y=>y.clear()),document.activeElement?.blur()};function st(){return V().map(y=>{let B=u.ids[y],Y=Hl(B),J=q(),K=S==="paused"?b[y].name:y?Zr.find(St=>St!==u.rider):u.rider;return`<div class="rr-binding"><div><b><i class="${K}">P${y+1}</i> ${K}</b>
        ${B==="touch"?"":`<select data-preset="${y}" aria-label="${K} tricks">${["Simple","Racer"].map(St=>`<option ${u.presets[y]===St?"selected":""}>${St}</option>`).join("")}</select>`}
        <select aria-label="${K} controls" data-slot="${y}">
        ${J.some(St=>St.id===B)?"":"<option selected disabled>Disconnected</option>"}
        ${J.map(St=>`<option value="${St.id}" ${B===St.id?"selected":""}>${St.label}</option>`).join("")}</select></div>
        <small>${B==="touch"?"Steer with \u25C0 \u25B6 \xB7 Tap Pedal or Brake":Y[0]+" pedal \xB7 "+Y[1]+" steer \xB7 "+Y[2]+" brake"}<br>${g(y)?_(B)+" frontflip \xB7 See How to play":Y[3]+" pick trick \xB7 Hold "+Y[4]+" on ramp"}</small></div>`}).join("")+'<p class="rr-note">Press a controller button to connect. Choose Simple or Racer tricks per rider.</p>'}let ot=()=>`<p class="rr-kicker">Sound & display</p><h2>Settings</h2>
    <h3>Soundtrack</h3><p>Choose a track. The next song plays on run two.</p>
    <div class="rr-playlist">${Wr.map((y,B)=>`<button data-action="song" data-value="${B}" aria-pressed="${h.trackIndex()===B}"><span>${y.genre}</span>${y.name}</button>`).join("")}</div>
    ${["effects","music"].map(y=>`<label class="rr-slider"><span>${y==="music"?"Music \u2022 "+f().name:"Bike & effects"}</span><output>${Math.round(u[y]*100)}%</output>
    <input aria-label="${y}" type="range" data-level="${y}" min="0" max="100" value="${Math.round(u[y]*100)}"></label>`).join("")}
    <h3>Graphics</h3>${Xr("quality",["High","Balanced"],u.quality==="high"?"High":"Balanced")}
    <p>High gives sharper details. Balanced reduces the resolution for slower devices.</p>`;function Vt(){let y=it()!==void 0?'<p class="rr-warning">Controller disconnected. Choose an input.</p>':"";return`<div class="rr-cover" aria-hidden="true"></div><div class="rr-intro"><div class="rr-setup">
      <div class="rr-kicker">${Rd} Speed & style</div><h1>RIDGE<span>RIVALS</span></h1>
      <div class="rr-course"><b>Corgi Ridge</b><span>1,050 m &nbsp; / &nbsp; 2 runs &nbsp; / &nbsp; 6 jumps</span></div>
      ${Xr("mode",["2 players","Solo"],u.mode)}
      ${rt()?`<div class="rr-choose"><small>Rider</small>${Xr("rider",Zr,u.rider)}</div><div class="rr-choose"><small>CPU</small>${Xr("level",["Easy","Medium","Hard"],u.level)}</div>`:""}
      <div class="rr-inputs">${st()}</div>${y}
      ${je("start","Start race <span>\u279C</span>","rr-go")}
      <div class="rr-row">${je("guide","How to play")}${je("settings","Settings")}</div>
      ${e?`<a class="rr-back" href="${e}">\u2190 Back to games</a>`:""}
      </div><div class="rr-show">${je("garage","Riders & bikes","rr-pups")}${je("pups",o1+" Meet the pups","rr-pups")}</div></div>`}function O(y){let B=(Y,J)=>`<button data-touch="${y}:${Y}">${J}</button>`;return`<div class="rr-touch"><div>${B("left","\u25C0")}${B("right","\u25B6")}</div><div>${B("prev","\u2212")}${B("next","+")}${B("trick","Trick")}${B("brake","Brake")}${B("gas","Pedal")}</div></div>`}function Gt(y){let B=b[y],Y=Hl(u.ids[y]);return`<div class="rr-player ${B.name} ${u.ids[y]==="touch"?"has-touch":""}">
      <div class="rr-name"><span class="rr-badge ${B.name}" aria-hidden="true"></span><i>P${y+1}</i> ${B.name} <small>${sc(B.lane)} lane</small></div>
      <div class="rr-track"><i></i>${bn.map(J=>`<b class="${J.judged?"main":"skill"}" style="left:${100*J.s/1050}%"></b>`).join("")}<em></em></div>
      <div class="rr-speed"><strong>0</strong> km/h</div>
      <div class="rr-call"></div>
      <div class="rr-trick"><div><span>${g(y)?"Racer":Y[3]+" \u2039"}</span><b></b><span>${g(y)?"":"\u203A"}</span></div><small></small>
        <div class="rr-timing"><i></i><em></em></div></div>
      <span class="rr-gap"></span>
      ${u.ids[y]==="touch"?O(y):""}</div>`}let xt=(y,B="")=>`<div class="rr-dim"><div class="rr-card ${B}" role="dialog">${y}</div></div>`;function dt(){X=[],M==="pups"?r.innerHTML=`<div class="rr-pet-view"><h2>Shuki & Taco</h2><p>Shuki wears blue. Taco wears red.</p>${je("back","Back to the ridge","rr-go")}</div>`:M==="garage"?r.innerHTML=`<div class="rr-studio">${w==="Lineup"?"":Xr("inspect",Zr,p)}${Xr("detail",["Face","Bike","Lineup"],w)}${je("back","Done")}</div>`:M?r.innerHTML=xt((M==="guide"?l1:ot())+je("back","Done","rr-go")):S==="lobby"?r.innerHTML=Vt():S==="paused"?r.innerHTML=xt(`<p class="rr-kicker">Corgi Ridge \u2022 Run ${v}</p><h2>Paused</h2>
      ${I?'<p class="rr-warning">'+I+"</p>":""}${st()}${je("resume","Resume \u2192","rr-go")}
      <div class="rr-row">${je("guide","Controls")}${je("settings","Settings")}${je("menu","Main menu")}</div>`):S==="swap"||S==="results"?r.innerHTML=xt(h1(E),"rr-results"):(r.innerHTML=`<div class="rr-hud ${rt()?"":"rr-split"}">${V().map(Gt).join("")}</div>
        <div class="rr-clock">Run ${v} / 2 <strong></strong></div>${je("pause","\u2161","rr-pause")}
        <div class="rr-count"></div><button class="rr-song" title="Next song (M)" aria-label="Next song" data-action="skip">\u266B ${f().name} \xB7 ${f().genre}</button>`,r.querySelector(".rr-pause").setAttribute("aria-label","Pause"),X=[...r.querySelectorAll(".rr-player")].map(y=>Object.fromEntries([".rr-track i",".rr-track em",".rr-speed strong",".rr-call",".rr-trick b",".rr-trick small",".rr-timing i",".rr-timing em",".rr-gap"].map(B=>[B,y.querySelector(B)]))),et=0,Xt())}let _t=(y,B)=>{y.textContent!==B&&(y.textContent=B)};function Xt(){let y=r.querySelector(".rr-count");y&&(_t(y,x>0?String(Math.ceil(x)):T<.62?"GO!":""),_t(r.querySelector(".rr-clock strong"),di(Math.round(T*1e3))+" s"),X.forEach((B,Y)=>{let J=b[Y],K=b[1-Y],St=cn[J.selected],ht=bn[J.hits.length],Ct=Math.round(J.s-K.s),Lt=Math.ceil(ht?.s-J.s),ut=Hl(u.ids[Y]),bt=J.hits.at(-1),Bt=g(Y),Dt=Bt&&Number.isInteger(J.queued),wt=ht?.judged?"Judged "+(J.jumps.length+1):"Boost",$t=Bt?Dt?"Hold combo":"Do a combo":"Hold "+ut[4];_t(B[".rr-speed strong"],String(Math.round(J.speed*3.6))),B[".rr-track i"].style.width=ae(J.s/1050)*100+"%",B[".rr-track em"].style.left=ae(K.s/1050)*100+"%";let W=Ct===0?"Side by side":Math.abs(Ct)+" m "+(Ct>0?"ahead of ":"behind ")+K.name;_t(B[".rr-gap"],J.raw!==null?"Finished":W+" \xB7 "+Math.max(0,Math.ceil(1050-J.s))+" m left");let pt=J.raw!==null?di(J.raw)+" s \u2022 Finished":J.feedback?bt.judged?`${bt.grade} ${bt.repeated?"\u2022 Repeat ":""}\u2212${di(bt.bonus)} s`:bt.grade+(bt.boost?" \u2022 Boost!":""):J.air?J.released>=0?"Landing\u2026":J.started<0?$t+"!":"Release in green!":Lt<=30?$t+" now":J.boost?"Speed boost!":"";_t(B[".rr-call"],pt);let vt=!Bt||Dt||J.started>=0;_t(B[".rr-trick b"],ht?vt?St.name:wt+" jump":"Finish"),_t(B[".rr-trick small"],ht?J.air?wt+" jump":(ht.judged&&J.jumps[0]?.id===J.selected&&vt?"Repeat \u221250 \u2022 ":"")+(vt?wt+" in ":"")+Lt+" m \xB7 "+(Bt&&!Dt?_(u.ids[Y]):$t):Math.max(0,Math.ceil(1050-J.s))+" m remaining");let At=B[".rr-timing i"];At.parentElement.hidden=!ht||!vt,At.style.left=(St.target-St.window)*100+"%",At.style.width=St.window*200+"%",B[".rr-timing em"].style.left=(J.started<0?0:Math.max(0,(J.released<0?J.air:J.released)-J.started))*100+"%"}))}function lt(y=""){j()&&(C=S,S="paused",I=y,ct(),dt())}function Mt(y,B){if(h.unlock(),y==="skip"){m(),document.activeElement?.blur();return}if(y==="song")m(Number(B));else if(y==="back")M="";else if(["guide","settings","pups","garage"].includes(y))M=y;else if(y==="inspect")p=B;else if(y==="detail")w=B;else if(["mode","rider","level"].includes(y))u[y]=B;else if(y==="quality")u.quality=B.toLowerCase(),c.setQuality(u.quality);else{if(y==="pause")return lt();if(y==="resume"){if(it()!==void 0){I="Reconnect your controller or choose another input.",dt();return}ct(),S=C}else if(y==="menu")ct(),S="lobby",b=Jr(u.rider),E=[],I="";else if(y==="start"||y==="next"){if(y==="next"&&m(),it()!==void 0){y==="next"?(x=3,T=0,L=0,U=0,S="countdown",lt("Controller disconnected. Choose an input to start run 2.")):(S="lobby",dt());return}y==="start"&&(E=[],v=1,b=Jr(u.rider)),ct(),S="countdown",T=0,U=0,L=0,x=3}}dt()}H(r,"click",y=>{let B=y.target.closest("[data-action]");B&&Mt(B.dataset.action,B.dataset.value)}),H(r,"change",y=>{let B=y.target;if(B.dataset.preset!==void 0){u.presets[Number(B.dataset.preset)]=B.value,dt();return}if(B.dataset.slot===void 0)return;let Y=Number(B.dataset.slot);u.ids[1-Y]===B.value&&(u.ids[1-Y]=u.ids[Y]),u.ids[Y]=B.value,I=it()===void 0?"":"Choose an input for each rider.",dt()}),H(r,"input",y=>{let B=y.target,Y=B.dataset.level;if(Y){u[Y]=Number(B.value)/100,B.previousElementSibling.textContent=B.value+"%",h.unlock(),h.levels(u.effects,u.music);try{localStorage.setItem("ridge-sound",JSON.stringify({effects:u.effects,music:u.music}))}catch{}}}),H(r,"pointerdown",y=>{let B=y.target.closest("[data-touch]");if(!B)return;y.preventDefault(),B.setPointerCapture(y.pointerId);let[Y,J]=B.dataset.touch.split(":");J==="prev"||J==="next"?oc(b[Y],J==="prev"?-1:1):nt[Y].add(J)});for(let y of["lostpointercapture","pointerup","pointercancel"])H(r,y,B=>{let Y=B.target.closest("[data-touch]");if(!Y)return;let[J,K]=Y.dataset.touch.split(":");nt[J].delete(K)});H(window,"keydown",y=>{if(!y.repeat){if(y.code==="KeyM"&&j()&&!y.metaKey&&!y.ctrlKey){Mt("skip");return}y.code==="Escape"?M?Mt("back"):S==="paused"?Mt("resume"):lt():y.code==="Enter"&&!M&&!y.target.closest("button,select,input,a")&&!j()&&Mt(S==="paused"?"resume":S==="swap"?"next":"start")}}),H(window,"blur",()=>lt()),H(document,"visibilitychange",()=>{document.hidden&&lt()});function Wt(y){if(u.ids[y]!=="touch"){let Y=b[y],J=bn[Y.hits.length];return l.read(u.ids[y],{direct:g(y),air:Y.air,inZone:!!J&&J.s-Y.s<=30})}let B=nt[y];return{gas:+B.has("gas"),brake:+B.has("brake"),steer:+B.has("right")-B.has("left"),trick:B.has("trick")}}function Pt(y){let B=V().map(Wt);if(B.some(J=>!J))return lt("Controller disconnected. Reconnect it or select another input.");if(B.some(J=>J.pause))return lt();if(B.forEach((J,K)=>{J.cycle&&oc(b[K],J.cycle),b[K].queued=J.move??null}),x>0){x=Math.max(0,x-y),x||(S="race");return}L+=y;let Y=1/120;for(;L>=Y;)if(ac(b[0],B[0],Y,T),ac(b[1],rt()?eh(b[1],u.level,v):B[1],Y,T),T+=Y,L-=Y,b.every(J=>J.raw!==null)&&(U+=Y,U>.64)){E.push(Ql(b)),ct(),S=v===1?"swap":"results",S==="swap"&&(v=2,b=Jr(u.rider,v)),dt();return}}function F(y){let B=A?Math.min((y-A)/1e3,.12):0;if(A=y,j())Pt(B);else{if(y>k){k=y+400;let Y=q().map(J=>J.id).join();Y!==N&&(N=Y,it()===void 0&&(I=""),!M&&["lobby","paused"].includes(S)&&dt())}!M&&V().some(Y=>u.ids[Y].startsWith("pad")&&Wt(Y)?.pause)&&Mt(S==="paused"?"resume":S==="swap"?"next":"start")}S!=="paused"&&(R+=B),X.length&&y>et&&(Xt(),et=y+32),(S!=="lobby"||M)&&c.draw(b,S,rt(),R,S==="paused"?0:B,M==="pups",M==="garage"?p:"",w),h.update(b,S,rt(),x),D=requestAnimationFrame(F)}return new URLSearchParams(location.search).has("stats")&&(i.snapshot=()=>({phase:S,run:v,countdown:x,clock:T,riders:structuredClone(b),runs:structuredClone(E),stats:c.stats()})),dt(),D=requestAnimationFrame(F),()=>{cancelAnimationFrame(D),G.abort(),l.dispose(),h.dispose(),c.dispose(),delete i.snapshot,i.replaceChildren()}}var Pd=document.querySelector("main");try{Id(Pd,"./audio/")}catch(i){console.error(i),Pd.textContent="Corgi Ridge needs WebGL 2. Enable hardware acceleration and reload."}
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2025 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
