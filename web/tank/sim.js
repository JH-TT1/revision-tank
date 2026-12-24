/* How the animals move. Sim.make(scene, stock) where stock is [{kind, form, n}]. No drawing here, so it can be tested on its own. */
const Sim=(()=>{
const MODELS=typeof Models!=='undefined'?Models:require('./models.js'),M=MODELS.out;
const rnd=(a,b)=>a+(b-a)*Math.random(),cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* y: preferred height, 0 at the sand to 1 at the surface. cruise: speed. turn: how sharply it can turn. pause: how often it hangs still.
   gap: space between shoal mates in body lengths. plants: how much it likes cover. Shoals follow a leader nobody can see. */
const HAB={
 neon:{y:[.28,.8],plants:.8,cruise:6.2,turn:2.6,gap:1.5,flat:.75},cardinal:{y:[.16,.6],plants:.9,cruise:5.8,turn:2.5,gap:1.5,flat:.7},
 hatchet:{y:[.9,.925],plants:.4,cruise:3.8,turn:1.8,gap:1.8,flat:0,pause:.45},discus:{y:[.24,.72],plants:.6,cruise:3.8,turn:.85,gap:1.9,flat:.3,pause:.45},
 angelfish:{y:[.3,.74],plants:.6,cruise:3.5,turn:.9,gap:1.7,flat:.12,pause:.45},archer:{y:[.78,.86],plants:.4,cruise:5.4,turn:1.2,pause:.25},
 puffer:{y:[.1,.7],plants:1,cruise:3.4,turn:1.6,pause:.4},amazonpuffer:{y:[.18,.62],plants:.4,cruise:4.4,turn:1.9,gap:1.9,flat:.45,pause:.3},dwarfpuffer:{y:[.12,.6],plants:1,cruise:2.4,turn:2.4,gap:2.3,flat:.55,pause:.45,hover:1},ram:{y:[.1,.3],plants:1,cruise:3.8,turn:1.5,gap:2,flat:.2,pause:.45},
 cory:{floor:1,plants:0,cruise:4.8,turn:2.2,gap:1.5,flat:0,pause:.5},axolotl:{amble:1,y:[.02,.05],cruise:2.6,turn:.7,pause:.35,plants:.4},
 shrimp:{floor:1,plants:.8,cruise:1.9,turn:2,pause:.6},ray:{cruise:4.6},pleco:{cruise:4},snail:{cruise:.6},
 rummy:{y:[.22,.66],plants:.7,cruise:6.6,turn:2.7,gap:1.25,flat:.6},pencil:{y:[.4,.86],plants:1,cruise:3.6,turn:2,gap:1.7,flat:.4,pause:.5},
 guppy:{y:[.55,.9],plants:.7,cruise:4.8,turn:2.8,gap:1.7,flat:.4,pause:.15},betta:{y:[.4,.84],plants:1,cruise:3,turn:1.5,pause:.5},
 gourami:{y:[.4,.82],plants:1,cruise:3.4,turn:1.4,pause:.45},apisto:{y:[.06,.22],plants:1,cruise:3.6,turn:1.7,pause:.5},
 stick:{cruise:2},halfbeak:{y:[.93,.955],plants:.3,cruise:4,turn:1.8,gap:1.6,flat:0,pause:.45},glass:{y:[.3,.6],plants:.8,cruise:3.4,turn:1.7,gap:1.4,flat:.6,pause:.6},
 loach:{floor:1,plants:.2,cruise:4.6,turn:1.8,gap:1.4,flat:0,pause:.4},kuhli:{floor:1,plants:.1,cruise:4,turn:2.6,pause:.45},crayfish:{floor:1,plants:.3,cruise:2.2,turn:1.1,pause:.5},
 piranha:{y:[.26,.6],plants:.4,cruise:4.8,turn:1.1,gap:1.6,flat:.3,pause:.25},knife:{y:[.2,.5],plants:.1,cruise:4,turn:1,pause:.3},
 oscar:{y:[.22,.6],plants:.2,cruise:3.6,turn:.8,pause:.4},arowana:{y:[.78,.85],plants:0,cruise:5.8,turn:.95,pause:.1},
 keyhole:{y:[.1,.4],plants:1,cruise:3.2,turn:1.5,pause:.55},firemouth:{y:[.08,.36],plants:.7,cruise:3.6,turn:1.5,pause:.45},severum:{y:[.25,.65],plants:.6,cruise:3.4,turn:1,pause:.45},
 eartheater:{y:[.04,.16],plants:.3,cruise:3.4,turn:1.3,gap:2.2,flat:.15,pause:.55},uaru:{y:[.25,.65],plants:.6,cruise:3.2,turn:.9,pause:.45},peacock:{y:[.3,.66],plants:.2,cruise:4.4,turn:.9,pause:.3},
 fahaka:{y:[.12,.6],plants:.6,cruise:3,turn:1.3,pause:.45},mbu:{y:[.2,.6],plants:.2,cruise:2.8,turn:1,pause:.5},dollar:{y:[.3,.7],plants:.5,cruise:4.4,turn:1.3,gap:1.7,flat:.35,pause:.35},bichir:{y:[.03,.12],plants:.1,cruise:3,turn:1.2,pause:.55},
 eel:{y:[.06,.3],plants:.1,cruise:2.6,turn:.8,pause:.4},redtail:{y:[.04,.16],plants:0,cruise:3,turn:.75,pause:.5},arapaima:{y:[.6,.82],plants:0,cruise:4.2,turn:.7,pause:.1},pacu:{y:[.25,.65],plants:.2,cruise:3.8,turn:.9,gap:2.4,flat:.3,pause:.35},gar:{y:[.56,.8],plants:0,cruise:3.6,turn:.75,pause:.25},
 amano:{floor:1,plants:.3,cruise:2.2,turn:2,pause:.6},crab:{floor:1,plants:.3,cruise:2.4,turn:1.4,pause:.5},bamboo:{cruise:1.6},mystery:{cruise:.6}};
const ORDER=['arapaima','redtail','gar','eel','arowana','peacock','pacu','mbu','oscar','knife','hatchet','halfbeak','archer','piranha','neon','rummy','discus','uaru','severum','dollar','fahaka','angelfish','betta','gourami','guppy','puffer','amazonpuffer','dwarfpuffer','cardinal','glass','pencil','ram','firemouth','keyhole','apisto','eartheater','cory','bichir','loach','kuhli','axolotl','crayfish','crab','shrimp','amano'];
function make(T,stock){
const{L,W,WATER,ground,floor,trunk,room:space,top}=T,all=[],leaders=[],movers=[],groups=[];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)};
const fx=L/204,fz=W/116; /* how much smaller this tank is than the largest */
const high=(h,x,z)=>{const g=ground(x,z);return g+h*(WATER-g)};
/* points along an animal that must stay clear of leaves, and how much space each needs */
const probes=f=>{if(f.ghost)return[[0,0]];const l=f.m.len*.36,h=f.hh;if(['arowana','knife','loach','eel','bichir','arapaima','gar','peacock','redtail'].includes(f.kind))return[[l*1.3,0],[l*.65,0],[0,0],[-l*.65,0],[-l*1.3,0]];return h>4?[[l,0],[0,h*.55],[0,-h*.55],[-l*.5,h*.95],[-l*.5,-h*.95],[0,0],[-l*1.2,0]]:[[l,0],[0,0],[-l,0]]};
const need=f=>f.ghost?2.4+f.size*.24+(f.h.floor?1.5:0):Math.min(f.m.hw,3)+(f.kind==='kuhli'?(L<150?1.7:2.5):['arowana','arapaima','gar','peacock','redtail'].includes(f.kind)?4.5:f.kind==='knife'||f.kind==='eel'||f.kind==='bichir'?2.4:1.4);
const fits=(f,x,y,z,yaw=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw),n=need(f);let m=99;for(const[a,h]of probes(f))m=Math.min(m,space(x+c*a,y+h,z+s*a)-n);return m};
const floorY=(f,x,z)=>floor(x,z)+f.hh+.35;
const clearPath=(f,g)=>{const dx=g.x-f.x,dy=g.y-f.y,dz=g.z-f.z,n=Math.ceil(Math.hypot(dx,dy,dz)/3)||1,yaw=Math.atan2(dz,dx);for(let i=1;i<=n;i++){const x=f.x+dx*i/n,z=f.z+dz*i/n,y=f.h.floor?floorY(f,x,z):f.y+dy*i/n;if(!f.h.floor&&y<ground(x,z)+f.hh||fits(f,x,y,z,yaw)<.2)return false}return true};
/* route finding on a coarse grid, so an animal can find its way out from behind the plants */
const Q=6,NX=Math.floor(L/Q),NY=Math.floor((WATER-2)/6),NZ=Math.floor(W/Q);let budget=0;
function route(f,g){if(budget<=0)return null;budget--;const flat=f.h.floor,n=need(f)+.3,cx=i=>(i+.5)*Q-L/2,cz=k=>(k+.5)*Q-W/2+(W-NZ*Q)/2,cy=(j,i,k)=>flat?floorY(f,cx(i),cz(k)):6+(j+.5)*Q;
 const cell=p=>[cl(Math.floor((p.x+L/2)/Q),0,NX-1),flat?0:cl(Math.floor((p.y-6)/Q),0,NY-1),cl(Math.floor((p.z+W/2)/Q),0,NZ-1)],id=(i,j,k)=>i+NX*(j+NY*k);
 const ok=(i,j,k)=>{const x=cx(i),z=cz(k),y=cy(j,i,k);return(flat||y>ground(x,z)+f.hh&&y<WATER-f.hh)&&Math.abs(x)<L/2-4&&Math.abs(z)<W/2-4&&space(x,y,z)>n&&(f.hh<4||space(x,y+f.hh*.7,z)>n&&space(x,y-f.hh*.7,z)>n)};
 const a=cell(f),b=cell(g),dist=new Map(),from=new Map(),heap=[],push=(c,q)=>{heap.push([c,q]);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}},pop=()=>{const t=heap[0],e=heap.pop();if(heap.length){heap[0]=e;let i=0;for(;;){let m=i;const l=2*i+1,r=l+1;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return t};
 const guess=(i,j,k)=>Math.hypot(i-b[0],j-b[1],k-b[2]),s=id(...a);dist.set(s,0);push(guess(...a),[...a]);let end=null,best=1e9,tries=0;
 while(heap.length&&tries++<2600*Math.max(1,fx*fx)){const[,c]=pop(),i0=id(...c),h=guess(...c);if(h<best){best=h;end=c}if(h<1.5)break;for(let i=-1;i<=1;i++)for(let j=flat?0:-1;j<=(flat?0:1);j++)for(let k=-1;k<=1;k++){if(!i&&!j&&!k)continue;const p=[c[0]+i,c[1]+j,c[2]+k];if(p[0]<0||p[2]<0||p[1]<0||p[0]>=NX||p[1]>=NY||p[2]>=NZ||!ok(...p))continue;const d=dist.get(i0)+Math.hypot(i,j,k),q=id(...p);if(d<(dist.get(q)??1e9)){dist.set(q,d);from.set(q,c);push(d+guess(...p),p)}}}
 if(!end)return null;const out=[];for(let c=end;c&&id(...c)!==s;c=from.get(id(...c)))out.unshift({x:cx(c[0]),y:cy(c[1],c[0],c[2]),z:cz(c[2])});if(!out.length)return null;if(best<1.5)out.push(g);
 const short=[];let at=f;for(let i=0;i<out.length;){let j=Math.min(out.length-1,i+5);while(j>i&&!clearPath({...f,x:at.x,y:at.y,z:at.z},out[j]))j--;short.push(out[j]);at=out[j];i=j+1}return short}
/* of several places, an animal picks one with room around it, near plants if it likes them, and not where it got stuck before */
function goal(f,first){const h=f.h,m=f.room*(f.ghost?.45:1)+2.5;let best=null,bs=-1e9;for(let i=0;i<(first?300:34);i++){const x=rnd(-L/2+m,L/2-m),z=Math.random()<(h.plants||0)*.45?rnd(-W/2+m,0):rnd(-W/2+m,W/2-m),y=h.floor?floorY(f,x,z):h.amble?floorY(f,x,z):Math.max(high(rnd(...h.y),x,z),ground(x,z)+f.hh+1.5);if(y>WATER-f.hh-.6||fits(f,x,y,z)<.3)continue;
  let near=70;for(const o of groups)if(o!==f){const w=1/(1+Math.abs(o.y-y)/14);near=Math.min(near,Math.hypot(x-o.x,z-o.z)/w,o.goal&&!o.ray?Math.hypot(x-o.goal.x,z-o.goal.z)/w:99)}
  let s=near*.8+Math.min(44,Math.hypot(x-f.x,z-f.z))*.55+(space(x,y,z)-need(f)<6?20*(h.plants||0):0)+rnd(0,16);for(const b of f.bad)s-=Math.max(0,40-Math.hypot(x-b.x,z-b.z,y-b.y))*1.6;if(s>bs){bs=s;best={x,y,z}}}
 return best||{x:cl(f.x+rnd(-20,20)*fx,-80*fx,80*fx),y:h.floor?f.y:cl(f.y+rnd(0,8),20,WATER-f.hh-1),z:cl(f.z+rnd(-4,16)*fz,-40*fz,40*fz)}}
/* the axolotl is a walker. It goes round things on foot, and now and then pushes off and swims over them instead */
/* animals that walk the bottom and now and then swim somewhere new: the axolotl */
const WALKS={},SWIMS={};for(const k of['axolotl']){WALKS[k]={...HAB[k],floor:1,amble:0,pause:.6};SWIMS[k]=HAB[k]}const walker=f=>!!WALKS[f.kind];
const high_=f=>f.y-floorY(f,f.x,f.z);
function aim(f){if(walker(f)){const WALK=WALKS[f.kind],SWIM=SWIMS[f.kind];if(f.h===SWIM&&f.swims&&high_(f)>.6){f.h=WALK;const o=nearest(f,.5);f.h=SWIM;f.goal=o||{x:f.x,y:floorY(f,f.x,f.z),z:f.z};f.way=[f.goal];f.t=9;f.landing=true;return}
  f.landing=false;f.swims=(f.jam||0)>1||Math.random()<.05;if(f.swims)f.jam=0;f.h=f.swims?SWIM:WALK;f.off=0;
  /* a hop of a body length or three, to open sand it can see from above */
  if(f.swims){let best=null,bs=1e9;for(let i=0;i<150;i++){const a=f.yaw+(i<60?rnd(-1.3,1.3):rnd(-3.1,3.1)),r=i<60?rnd(26,64):rnd(22,110),x=f.x+Math.cos(a)*r,z=f.z+Math.sin(a)*r;if(Math.abs(x)>L/2-18||Math.abs(z)>W/2-18)continue;const y=floorY(f,x,z),m=fits(f,x,y,z,a);if(m<(i<100?.8:.2))continue;const v=Math.abs(r-42)-Math.min(6,m)*4;if(v<bs){bs=v;best={x,y,z}}}if(best){f.goal=best;f.way=[best];f.t=26;return}f.swims=false;f.h=WALK}}
 f.goal=goal(f);f.t=rnd(18,36);f.way=clearPath(f,f.goal)?[f.goal]:route(f,f.goal)||[f.goal]}
const mover=(kind,o)=>({kind,h:HAB[kind],yaw:rnd(0,6.28),om:0,vy:0,pitch:0,sp:0,rest:rnd(0,3),still:false,energy:1,t:rnd(4,12),ph:rnd(0,6),amp:.6,hit:0,seed:rnd(0,99),bad:[],way:[],mark:[0,0,0],markT:rnd(2,5),off:0,...o});
/* no two of a species are quite the same size, and each keeps its size from day to day: small fish run from 16 percent under to 14 over,
   mostly near the middle. The big ones only come smaller, because the scenery leaves room for the full size and no more */
const GIANTS=['arowana','oscar','knife','piranha','axolotl','ray','arapaima','redtail','gar','eel','peacock','fahaka','pacu','mbu'],sized=(m,form,i)=>{const h=n=>MODELS.hash(i*7+n,form*13+m.vox.length,n+3),t=(h(1)+h(2)+h(3))/3,k=GIANTS.includes(m.id)?(m.id==='ray'?1:.88+.12*t):Math.max(.84,Math.min(1.14,1+(t-.5)*.62));return{...m,base:m,k,s:m.s*k,len:m.len*k,hh:m.hh*k,hw:m.hw*k,zw:m.zw*k}};
const want={};for(const q of stock)for(let i=0;i<q.n;i++)(want[q.kind]=want[q.kind]||[]).push(sized(M[q.kind].all[q.form||0]||M[q.kind],q.form||0,i));
const rad=(kind,m)=>Math.max(m.hw,m.len*.17,['axolotl','hatchet','crayfish','crab'].includes(kind)?m.zw*.85:0)+.35;
/* how far round the trunk each animal will go: shrimp hang on at any angle, even upside down */
const REACH=k=>({shrimp:1,amano:1,bamboo:.9,snail:.85,mystery:.85,stick:.6,pleco:.6})[k]||.5;
const PATCH={right:{o:[L/2-.8,0,0],n:[-1,0,0],a:[0,0,-1],b:[0,1,0],A:[-48*fz,2],B:[22,WATER-5]},front:{o:[0,0,W/2-.8],n:[0,0,-1],a:[1,0,0],b:[0,1,0],A:[-76*fx,76*fx],B:[24,WATER-5]},left:{o:[-L/2+.8,0,0],n:[1,0,0],a:[0,0,1],b:[0,1,0],A:[-40*fz,48*fz],B:[24,WATER-5]},wood:{path:trunk}};
for(const kind of ORDER){const list=want[kind]||[],h=HAB[kind],M0=M[kind];if(!list.length)continue;const extra=kind==='shrimp'||kind==='amano'?list.splice(0,Math.ceil(list.length*.65)):[];
 const body=m=>({m,hh:m.hh,room:m.len/2,rad:rad(kind,m)});
 /* corydoras keep to their own kind: each species makes its own little shoal */
 const subs=kind==='cory'?Object.values(list.reduce((o,m)=>((o[m.form]=o[m.form]||[]).push(m),o),{})):[list];
 for(const list of subs){if(h.gap&&list.length>1){const g=h.gap*M0.len,R=g*Math.sqrt(list.length)*.62,l=mover(kind,{x:0,y:30,z:20,hh:M0.hh+(h.flat?g*h.flat*.4:0),room:R*.85,rad:R*.7,ghost:true,size:M0.len});Object.assign(l,goal(l,1));aim(l);leaders.push(l);groups.push(l);
  list.forEach((m,i)=>{const a=i*2.39996,q=g*.62*Math.sqrt(i+.35),f=mover(kind,{...body(m),lead:l,slot:[Math.cos(a)*q*1.15,((i*.618)%1-.5)*g*h.flat*1.9,Math.sin(a)*q],yaw:l.yaw,x:0,y:0,z:0});for(let k=0;k<240;k++){f.x=cl(l.x+rnd(-1,1)*(R+k*.12),8-L/2,L/2-8);f.z=cl(l.z+rnd(-1,1)*(R+k*.12),8-W/2,W/2-8);f.y=h.floor?floorY(f,f.x,f.z):cl(l.y+rnd(-1,1)*(3+k*.06),ground(f.x,f.z)+f.hh+1,WATER-f.hh-1);if(fits(f,f.x,f.y,f.z,f.yaw)>.1)break}all.push(f)})}
 else for(const m of list){const f=mover(kind,{...body(m),x:0,y:30,z:20});Object.assign(f,goal(f,1));aim(f);groups.push(f);all.push(f)}}
 extra.forEach((m,i)=>i%3===1?cling(kind,m,'wood',[.58+.13*(i%4),.62+.13*(i%4)]):grazer(m,kind))}
/* animals that hold on to something: the glass, or the driftwood */
/* a frame round the trunk at s: its axis k, and e1, e2 at right angles to it, e1 as near to straight up as it can be */
function ring(s){const c=trunk(s),q=trunk(Math.min(1,s+.01)),o=trunk(Math.max(0,s-.01)),k=unit([q.x-o.x,q.y-o.y,q.z-o.z]),d=k[1],e1=unit([-k[0]*d,1-k[1]*d,-k[2]*d]);return{c,k,e1,e2:cross(k,e1)}}
/* the point a little off the bark at s, angle q round the trunk (0 on top), or null where that is under the sand or out of the water */
function onLog(s,q,lift){const R=ring(s),n=R.e1.map((v,i)=>v*Math.cos(q)+R.e2[i]*Math.sin(q)),P=[0,1,2].map(i=>[R.c.x,R.c.y,R.c.z][i]+n[i]*(R.c.r+lift));if(P[1]<floor(P[0],P[2])+.6||P[1]>WATER-1.5)return null;return{P,n,R}}
function cling(kind,m,patch,range){
 /* on the wood each animal has a stretch of its own, wide enough to wander about in */
 const p=PATCH[patch];if(p.path){const c=(range[0]+range[1])/2,w=Math.max((range[1]-range[0])/2,kind==='pleco'?.1:.13);range=[Math.max(.04,c-w),Math.min(.96,c+w)]}
 const f={kind,m,hh:m.hh,h:HAB[kind],p,pk:patch,ph:rnd(0,6),t:0,still:true,rest:rnd(1,4),sp:0,amp:0,range,rad:m.zw,room:m.len/2,roamT:rnd(120,420)};if(p.path){for(let i=0;i<30;i++){f.s=rnd(...range);f.q=rnd(-1.2,1.2)*REACH(kind);if(onLog(f.s,f.q,.6))break}f.hd=rnd(0,6.28)}else{f.a=rnd(p.A[0]+m.len,p.A[1]-m.len);f.b=rnd(p.B[0]+m.len,p.B[1]-m.len);f.ang=rnd(0,6.28);f.want=f.ang}all.push(f);return f}
(want.pleco||[]).forEach((m,i)=>cling('pleco',m,['wood','right','left','front'][i%4],[.1,.26]));(want.stick||[]).forEach((m,i)=>cling('stick',m,(L>204?['left','front','right']:['left','wood','front','right'])[i%(L>204?3:4)],[.2,.34]));(want.snail||[]).forEach((m,i)=>cling('snail',m,['front','right','wood','left'][i%4],[.4,.46]));(want.mystery||[]).forEach((m,i)=>cling('mystery',m,['left','front','right'][i%3],[.2,.26]));(want.bamboo||[]).forEach((m,i)=>(i%3===2?cling('bamboo',m,'left',[.3,.36]):cling('bamboo',m,'wood',[[.18,.22],[.46,.5]][i%3])));
/* the top of a rock or plant to graze on, unless the sand has covered it */
function perch(x,z){const t=top(x,z);return t>floor(x,z)-.2?t:0}
function grazer(m,kind='shrimp'){let bx=0,bz=0,t=0;for(let i=0;i<500;i++){bx=rnd(-90,90)*fx;bz=rnd(-46,24)*fz;t=perch(bx,bz);if(t>ground(bx,bz)+3&&t<WATER-14)break;t=0}if(!t){const f=mover(kind,{m,hh:m.hh,room:m.len/2,rad:rad(kind,m),x:0,y:30,z:20});Object.assign(f,goal(f,1));aim(f);groups.push(f);all.push(f);return}
 all.push({kind,m,h:HAB[kind],p:{},grazer:1,hh:m.hh,room:m.len/2,rad:1,home:[bx,bz],x:bx,z:bz,y:t,yaw:rnd(0,6),want:0,pitch:0,sp:0,rest:1,still:true,ph:rnd(0,6),amp:0})}
/* The stingray roams the whole floor, going round whatever is tall and gliding over whatever is low, and often lies still on open sand.
   Now and then it swims up the front glass, which it treats as one sheet with the floor, joined by a curve. More rarely still it goes
   on to the top and holds its snout out of the water, as pet stingrays do when they hope for food */
const RL=M.ray.len,RW=M.ray.zw,RAD=RL>25?26:20,ZC=W/2-1.7-RAD,EDGE=RL*.5+1.5,ZF=W/2-EDGE,UMAX=L/2-RL*1.15-14,WALL=[ZC+RAD*1.35,Math.max(ZC+RAD*1.571+4,ZC+RAD*1.571+WATER-9-RAD-RL*.6-6)];
/* the height of whatever lies beneath it there */
const under=(u,z)=>{const R=RW*1.05;let m=0;for(let a=-R;a<=R;a+=1.8)for(let b=-R;b<=R;b+=1.8)if(a*a+b*b<=R*R)m=Math.max(m,T.cover(u+a,z+b),T.tall(u+a,z+b));return m};
const TALL=9,rq=5,rnx=Math.floor(L/rq),rnz=Math.floor(W/rq),rx=i=>(i+.5)*rq-L/2,rz=k=>(k+.5)*rq-W/2,rid=(u,s)=>cl(Math.floor((u+L/2)/rq),0,rnx-1)+rnx*cl(Math.floor((s+W/2)/rq),0,rnz-1);
const open_=new Uint8Array(rnx*rnz),bed=[],roads=[];
if((want.ray||[]).length){const low=new Float32Array(open_.length);for(let k=0;k<rnz;k++)for(let i=0;i<rnx;i++){const u=rx(i),z=rz(k);if(Math.abs(u)>L/2-EDGE||Math.abs(z)>W/2-EDGE)continue;let n=0,m=0,c=0;for(let a=-RW;a<=RW;a+=1.9)for(let b=-RW;b<=RW;b+=1.9)if(a*a+b*b<=RW*RW){n++;if(T.tall(u+a,z+b)>TALL)m++;c=Math.max(c,T.cover(u+a,z+b))}if(m<=n*.05){open_[i+rnx*k]=1;low[i+rnx*k]=Math.max(c,under(u,z))}}
 /* only the largest stretch of floor that hangs together */
 const mark=new Int32Array(open_.length);let id=0,best=0,size=0;for(let q=0;q<open_.length;q++){if(!open_[q]||mark[q])continue;id++;const st=[q];mark[q]=id;let n=0;while(st.length){const p=st.pop();n++;for(const d of[1,-1,rnx,-rnx]){const o=p+d;if(open_[o]&&!mark[o]&&!(Math.abs(d)===1&&Math.floor(o/rnx)!==Math.floor(p/rnx))){mark[o]=id;st.push(o)}}}if(n>size){size=n;best=id}}
 for(let q=0;q<open_.length;q++){if(mark[q]!==best)open_[q]=0;if(open_[q]){roads.push(q);if(low[q]<=3)bed.push(q)}}}
const cellAt=q=>[rx(q%rnx),rz(Math.floor(q/rnx))];
/* the way there along the open floor, with the corners taken off */
const clearRun=(a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.5)||1;for(let i=1;i<=n;i++)if(!open_[rid(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n)])return false;return true};
function road(a,b){const near=p=>{const q=rid(...p);if(open_[q])return q;let m=1e9,o=-1;for(const r of roads){const c=cellAt(r),d=Math.hypot(c[0]-p[0],c[1]-p[1]);if(d<m){m=d;o=r}}return o},s0=near(a),e0=near(b);if(s0<0)return[b];
 const dist=new Float32Array(open_.length).fill(1e9),from=new Int32Array(open_.length).fill(-1);let ring=[s0];dist[s0]=0;while(ring.length){const next=[];for(const p of ring)for(let i=-1;i<2;i++)for(let k=-1;k<2;k++){if(!i&&!k)continue;const x=p%rnx+i,o=p+i+k*rnx;if(x<0||x>=rnx||!open_[o]||i&&k&&(!open_[p+i]||!open_[p+k*rnx]))continue;const d=dist[p]+(i&&k?1.414:1);if(d<dist[o]-1e-3){dist[o]=d;from[o]=p;next.push(o)}}ring=next}
 if(dist[e0]>1e8)return[cellAt(s0)];const full=[b];for(let q=e0;q!==s0;q=from[q])full.unshift(cellAt(q));const out=[];let at=a,i=0;while(i<full.length){let j=full.length-1;while(j>i&&!clearRun(at,full[j]))j--;out.push(full[j]);at=full[j];i=j+1}return out}
/* its outline from tail to snout, for finding room to lie down */
const SHAPE=(()=>{const h=new Map();for(const v of M.ray.vox){const x=Math.round((v[0]-M.ray.cx)*M.ray.s/1.5)*1.5;h.set(x,Math.max(h.get(x)||0,(Math.abs(v[2])+.5)*M.ray.s))}return[...h]})();
(want.ray||[]).forEach((m,i)=>{let p=[0,ZC-5];if(bed.length){let far=-1;for(let k=0;k<14;k++){const c=cellAt(bed[Math.floor(Math.random()*bed.length)]),d=Math.min(200,...all.filter(q=>q.ray).map(q=>Math.hypot(q.u-c[0],q.s-c[1])));if(d>far){far=d;p=c}}}
 const f={kind:'ray',m,h:HAB.ray,p:{},ray:1,hh:m.hh,rad:m.zw,room:m.len/2,t:0,u:p[0],s:p[1],want:rnd(-3,3),om:0,sp:0,ph:rnd(0,6),amp:.1,lift:0,yaw:0,x:p[0],y:14,z:p[1],way:[],mode:'rest',nap:rnd(2,18),glass:rnd(15,60)+i*40,up:false,late:0};
 for(let k=0;k<160&&bed.length&&!bare(f);k++){[f.u,f.s]=cellAt(bed[Math.floor(Math.random()*bed.length)]);f.want=rnd(-3,3)}all.push(f);groups.push(f)});
const sheet=(u,s,up)=>{if(!up||s<ZC)return[u,ground(u,s)+1.1,s];const y=ground(u,ZC)+1.1,a=Math.min(1.5708,(s-ZC)/RAD),e=Math.max(0,s-ZC-RAD*1.5708);return[u,y+RAD*(1-Math.cos(a))+e,ZC+RAD*Math.sin(a)]};
/* where the middle of the ray is when its snout just breaks the surface */
const brim=u=>ZC+RAD*1.5708+WATER+3.2-RL*.5-(ground(u,ZC)+1.1+RAD);
/* what next: a rest, somewhere else on the floor, or the glass */
/* room to lie down where it would come to rest, from snout to tail */
function bare(f){const c=Math.cos(f.want),s=Math.sin(f.want),u=f.u+c*f.sp*.3,z=f.s+s*f.sp*.3;for(const[a,w]of SHAPE)for(let b=-w-.7;b<=w+.7;b+=Math.max(.9,w/6)){const x=u+c*a-s*b,y=z+s*a+c*b;if(T.cover(x,y)>3||T.tall(x,y)>0)return false}return true}
function plan(f){const rays=all.filter(q=>q.ray&&q!==f);f.late=0;
 if(f.mode==='roam'&&(f.glass>=0||f.tired)&&(f.tired||Math.random()<.85)&&!(f.tired=!bare(f))){f.mode='rest';f.nap=rnd(35,100);return}
 if(f.mode==='down'){f.up=false;f.glass=rnd(40,100)}
 if(f.glass<0&&!f.tired&&roads.length&&!rays.some(q=>q.up||q.mode==='climb')){for(let i=0;i<20;i++){const u=rnd(-UMAX,UMAX);if(open_[rid(u,ZC-6)]){f.mode='climb';f.way=[...road([f.u,f.s],[u,ZC-6])];return}}}
 f.mode='roam';let best=null,bs=-1e9;for(let i=0;i<(f.tired?24:9);i++){const l=Math.random()<.9&&bed.length?bed:roads;if(!l.length)break;const c=cellAt(l[Math.floor(Math.random()*l.length)]),v=Math.min(L*.6,Math.hypot(c[0]-f.u,c[1]-f.s))+.6*Math.min(90,...rays.map(q=>Math.hypot(c[0]-q.u,c[1]-q.s)))+rnd(0,50)+(f.tired?400-3*Math.max(20,Math.hypot(c[0]-f.u,c[1]-f.s)):0);if(v>bs){bs=v;best=c}}f.way=best?road([f.u,f.s],best):[[rnd(-UMAX,UMAX),ZC-4]]}
function glide(f,dt){f.glass-=dt;f.late+=dt;
 /* held up by something for a few seconds: go somewhere else */
 if(!f.was||Math.hypot(f.u-f.was[0],f.s-f.was[1])>5||f.mode==='rest'||f.mode==='beg')f.was=[f.u,f.s,0];else if((f.was[2]+=dt)>7){f.was=null;f.want+=rnd(1.5,3);if(!f.up){f.mode='roam';plan(f);if(f.mode==='rest')f.nap*=.4}}
 let still=f.mode==='rest',pace=4.9+Math.sin(f.ph*.21)*1.1,v=[Math.cos(f.want),Math.sin(f.want)],quick=.55;
 if(still){f.nap-=dt;if(f.nap<0)plan(f)}
 else if(f.mode==='beg'||f.mode==='sink'){ /* at the surface, snout up, then sliding back down */
  f.nap-=dt;v=[0,1];pace=0;const top=brim(f.u);f.s+=f.mode==='beg'?(top+1.1*Math.sin(f.ph*.9)-f.s)*Math.min(1,dt*1.3):-3.4*dt;if(f.nap<0){if(f.mode==='beg'){f.mode='sink';f.nap=3.2}else{f.mode='down';f.way=[[cl(f.u+rnd(-34,34),-UMAX,UMAX),WALL[0]+4],[f.u,ZC-8]]}}}
 else{const g=f.way[0];if(!g||f.late>70){if(f.up&&f.mode!=='down'){f.mode='down';f.late=0;f.way=[[cl(f.u,-UMAX,UMAX),ZC-8]]}else if(!f.up||f.s<ZC)plan(f)}
  else{const dx=g[0]-f.u,dz=g[1]-f.s,d=Math.hypot(dx,dz)||1;v=[dx/d,dz/d];f.dg=d;
   if(f.mode==='surface'&&f.s>brim(f.u)-7){f.mode='beg';f.nap=rnd(6,11)}
   else if(d<(f.way.length>1?9:f.up?6:4.5)||f.way.length===1&&(f.mode==='climb'&&!f.up&&f.s>ZC-12||f.mode==='down'&&f.s<ZC-6)){f.way.shift();f.late=0;if(!f.way.length){
     if(f.mode==='climb'){if(f.s<ZC){f.up=true;const u=cl(f.u+rnd(-26,26),-UMAX,UMAX);if(Math.random()<.3){f.mode='surface';f.way=[[u,WALL[0]],[u,brim(u)]]}else{f.mode='wall';f.way=[[u,rnd(...WALL)]];for(let i=0;i<2;i++)if(Math.random()<.6)f.way.push([rnd(-UMAX,UMAX),rnd(...WALL)])}}else f.way=[[f.u,ZC-9]]}
     else if(f.mode==='wall'){f.mode='down';f.way=[[cl(f.u+rnd(-30,30),-UMAX,UMAX),ZC-8]]}
     else if(f.mode!=='down'||f.s<ZC)plan(f);else f.way=[[f.u,ZC-9]]}}}
  if(!f.up){ /* off anything tall, and off the glass */
   let bx=0,bz=0;for(let k=0;k<12;k++){const a=k*.5236,c=Math.cos(a),q=Math.sin(a);if(T.tall(f.u+c*RW*1.05,f.s+q*RW*1.05)>TALL){bx-=c;bz-=q}}const n=Math.hypot(bx,bz);if(n>.3){v[0]+=bx/n*.9;v[1]+=bz/n*.9;quick=1;pace*=.75}}}
 if(f.mode!=='beg'&&f.mode!=='sink'){const e=x=>x>0?(x/7)**2*1.8:0,U=f.up?UMAX:L/2-EDGE;v[0]+=e(-U-f.u)-e(f.u-U);if(f.up)v[1]-=f.mode==='surface'?0:e(f.s-WALL[1]);else v[1]+=e(-ZF-f.s)-e(f.s-ZF)}
 if(!still)for(const q of all)if(q.ray&&q!==f){const dx=f.u-q.u,dz=f.s-q.s,D=Math.hypot(dx,dz)||1,w=Math.max(0,1-D/(RL*1.1))*2.4;v[0]+=dx/D*w;v[1]+=dz/D*w}
 const th=still?0:wrap(Math.atan2(v[1],v[0])-f.want);if(Math.abs(th)>1.2)pace*=.55;/* a goal close by and off to one side would be circled for ever: slow down so the turn gets tighter */if(!still&&f.dg!=null){const rt=Math.max(f.sp,1)/quick;if(Math.abs(th)>.45&&f.dg<rt*2.4)pace*=Math.max(.3,f.dg/(rt*2.4))}f.dg=null;/* and if it has still turned a full circle without getting anywhere, choose somewhere else */f.tw=(f.tw||0)+(still?0:f.om*dt);f.tt=(f.tt||0)+dt;if(f.tt>14){f.tt=0;f.tw=0;f.t0=[f.u,f.s]}if(!f.t0)f.t0=[f.u,f.s];if(!still&&!f.up&&f.mode==='roam'&&Math.abs(f.tw)>5.6&&Math.hypot(f.u-f.t0[0],f.s-f.t0[1])<34){f.tw=0;f.tt=0;f.t0=[f.u,f.s];plan(f)}f.om+=(cl(th*.9,-quick,quick)-f.om)*Math.min(1,dt*(still?3:1.6));f.want+=f.om*dt;f.sp+=((still?0:pace)-f.sp)*Math.min(1,dt*(still?3.4:1));f.u=cl(f.u+Math.cos(f.want)*f.sp*dt,-L/2+EDGE-3,L/2-EDGE+3);f.s=cl(f.s+Math.sin(f.want)*f.sp*dt,-ZF-3,f.up?brim(f.u)+3:ZF+3);
 f.amp+=((still?.06:f.mode==='beg'?1:.45+f.sp*.12)-f.amp)*Math.min(1,dt*1.4);f.ph+=dt*(still?.5:1.3+f.sp*.42);f.calm=still;
 let over=0;for(const q of all)if(q!==f&&!q.ray&&(q.h.floor||q.h.amble||q.kind==='snail')&&Math.abs(q.y-f.y)<9)over=Math.max(over,1-Math.max(0,Math.hypot(q.x-f.x,q.z-f.z,(q.y-f.y)*.5)-f.rad-q.m.len/2-1)/7);/* rise over plants, stones and wood in good time, and settle again behind them */
 if(still)over=0;
 /* feel the height of whatever is under the front, back and each side of the body (and a little ahead when moving), so the ray tilts over things like a sheet rather than lifting flat */
 let hf=0,hb=0,hl=0,hr=0,hm=0,ah=0;if(!f.up||f.s<ZC+RAD*.8){const c=Math.cos(f.want),s=Math.sin(f.want),R=f.m.zw;for(const a of still?[-.8,-.4,0,.4,.8]:[-.8,-.4,0,.4,.8,1.2,1.6,2.1,2.7,3.4,4.2])for(const b of[-.85,-.45,0,.45,.85]){if(a<0&&Math.abs(b)>.5&&a<-.6||still&&a*a+b*b>.96)continue;const q=T.cover(f.u+c*a*R-s*b*R,Math.min(W/2-1,f.s+s*a*R+c*b*R));if(!q)continue;
   /* far ahead: start rising early on a gentle slope, so it glides up and over rather than meeting things and lifting */
   if(a>1){ah=Math.max(ah,q+.6-.32*(a-.8)*R);continue}
   if(a>.2)hf=Math.max(hf,q);else if(a<-.2)hb=Math.max(hb,q);else hm=Math.max(hm,q);if(b<-.2)hl=Math.max(hl,q);else if(b>.2)hr=Math.max(hr,q);else hm=Math.max(hm,q)}}
 const pad=still?-.3:1.6,mid=Math.max(hm,(hf+hb)/2,ah),R2=f.m.zw*1.6,front=Math.max(hf,ah+.4);
 const lift=Math.max(over*7.5,(hf||hb||hm||ah)?mid+pad:0);if(still){f.lv=0;f.lift+=(lift-f.lift)*Math.min(1,dt*3);if(lift>3.2)f.nap=Math.min(f.nap,.4)} /* it never settles down on top of something: it moves off to open sand */else{const k=lift>f.lift?3.2:1.1;f.lv=(f.lv||0)+(k*(lift-f.lift)-2*Math.sqrt(k)*(f.lv||0))*Math.min(.1,dt);f.lift+=f.lv*dt;if(f.lift<0){f.lift=0;f.lv=0}} /* a smooth spring, so it eases up and down */
 const tp=f.up?0:cl(Math.atan2(front-hb,R2),-.42,.42),tr=f.up?0:cl(Math.atan2(hr-hl,R2),-.3,.3);f.tp=(f.tp||0)+(tp-(f.tp||0))*Math.min(1,dt*1.4);f.tr=(f.tr||0)+(tr-(f.tr||0))*Math.min(1,dt*1.4);
 const P=sheet(f.u,f.s,f.up),du=unit(sub(sheet(f.u+4,f.s,f.up),sheet(f.u-4,f.s,f.up))),ds=unit(sub(sheet(f.u,f.s+5,f.up),sheet(f.u,f.s-5,f.up)));let X=unit(du.map((q,i)=>q*Math.cos(f.want)+ds[i]*Math.sin(f.want))),Y=unit(cross(ds,du));const a=f.up?cl((f.s-ZC)/RAD,0,1.5708):0,up=f.lift+3.3*Math.sqrt(Math.max(0,Math.sin(2*a)));
 {const cp=Math.cos(f.tp),sp=Math.sin(f.tp),X1=X.map((v,i)=>v*cp+Y[i]*sp),Y1=Y.map((v,i)=>v*cp-X[i]*sp),Z=cross(X1,Y1),cr=Math.cos(f.tr),sr=Math.sin(f.tr);X=unit(X1);Y=unit(Y1.map((v,i)=>v*cr-Z[i]*sr))}
 f.X=X;f.Y=Y;f.x=P[0]+Y[0]*up;f.y=P[1]+Y[1]*up;f.z=P[2]+Y[2]*up;f.yaw=Math.atan2(X[2],X[0])}
const spots=f=>{const d=f.m.len*.32,c=Math.cos(f.yaw)*d,s=Math.sin(f.yaw)*d;return[[f.x+c,f.z+s],[f.x,f.z],[f.x-c,f.z-s]]};
const wall=v=>v>0?(v/6)**2*2.2:0;
const slope=(x,y,z)=>{const e=1.4,gx=space(x+e,y,z)-space(x-e,y,z),gy=space(x,y+e,z)-space(x,y-e,z),gz=space(x,y,z+e)-space(x,y,z-e),n=Math.hypot(gx,gy,gz);if(n<.08){const q=Math.hypot(x/110/fx,.5,.8);return[-x/110/fx/q,.5/q,.8/q]}return[gx/n,gy/n,gz/n]};
/* steer along the leaves, wood and stones rather than into them, and away from the glass; returns a nudge up or down */
function scenery(f,v){let up=0;const n=need(f),c=Math.cos(f.yaw),s=Math.sin(f.yaw),R=3.6;for(const[a,h]of[...probes(f),[(f.m?f.m.len*.36:2)+1.5+f.sp*.7,0]]){const x=f.x+c*a,y=f.y+h,z=f.z+s*a,g=space(x,y,z)-n;if(g>=R)continue;const w=(1-Math.max(0,g)/R)**2*1.5,[gx,gy,gz]=slope(x,y,z),side=Math.sign(gx*v[1]-gz*v[0])||1;v[0]+=gx*w+gz*side*w*.6;v[1]+=gz*w-gx*side*w*.6;up+=gy*w*2.2}
 for(const o of movers){if(f.y+f.hh+.8<=o.y0||f.y-f.hh-.8>=o.y1)continue;const ex=f.x-o.x,ez=f.z-o.z,e=Math.hypot(ex,ez)||.1,g=e-o.r-(f.ghost?2:f.rad);if(g<5){const w=(1-Math.max(0,g)/5)**2*2;v[0]+=ex/e*w;v[1]+=ez/e*w}}
 const B=(f.ghost?f.room*.4+2:f.room)+5;v[0]+=wall(B-(f.x+L/2))-wall(B-(L/2-f.x));v[1]+=wall(B-(f.z+W/2))-wall(B-(W/2-f.z));return up}
/* look a few seconds ahead: if two paths would cross, drift aside and pass above or below. Small gives way to big */
const size=f=>f.m?f.m.len:f.size;
function dodge(f,v){let up=0;f.hurry=0;const vx=Math.cos(f.yaw)*f.sp,vz=Math.sin(f.yaw)*f.sp;for(const q of f.ghost?groups:all){if(q===f||q.p||f.lead&&q.lead===f.lead)continue;const big=size(q)/size(f);if(big<.72)continue;const dy=f.y-q.y,hs=f.hh+q.hh+1.2;if(Math.abs(dy)>hs+3)continue;
  const dx=f.x-q.x,dz=f.z-q.z,D=Math.hypot(dx,dz);if(D>34)continue;const rx=vx-Math.cos(q.yaw)*q.sp,rz=vz-Math.sin(q.yaw)*q.sp,t=cl(-(dx*rx+dz*rz)/(rx*rx+rz*rz+.01),0,3.4),nx=dx+rx*t,nz=dz+rz*t,n=Math.hypot(nx,nz)||.1,wide=f.rad+q.rad+(f.m&&q.m?(f.m.len+q.m.len)*.22:2)+(big>1.4?3.5:1);if(n>=wide)continue;
  const w=(1-n/wide)*(1-t/4.2)*(big>1.4?1.9:.9);v[0]+=nx/n*w*1.5;v[1]+=nz/n*w*1.5;if(big>1.4)f.hurry=Math.max(f.hurry,w);if(Math.abs(dy)<hs)up+=(dy||(f.seed>q.seed?1:-1))>0?w*5:-w*5}return up}
function rest(f,dt){f.rest-=dt;if(f.rest<0){f.still=!f.still&&Math.random()<(f.h.pause||.1);f.rest=f.still?rnd(1.5,5):rnd(2.5,8);f.energy=rnd(.65,1.15)}}
/* turn towards v and move forwards: nothing ever slides sideways */
function drive(f,v,speed,wantY,up,dt){const h=f.h;
 /* hoverers (the pea puffer) hang in the water on their little side fins, then now and then dart a short way with a flick of the tail */
 if(h.hover&&!f.ghost){f.bt=(f.bt===undefined?rnd(1,5):f.bt)-dt;if(f.burst>0){f.burst-=dt;speed=Math.max(speed,h.cruise*2.8)}else{if(speed>h.cruise*1.15)f.bt-=dt*1.5;if(f.bt<0){f.burst=rnd(.22,.4);f.bt=rnd(2.2,6.5)}speed=Math.min(speed*.35,h.cruise*.45)}}speed+=h.cruise*Math.min(1,f.hurry||0)*(h.floor?.3:.8);const th=wrap(Math.atan2(v[1],v[0])-f.yaw),lim=h.turn*(f.ghost?.45:1)*(.35+.65*cl(speed/h.cruise,0,1));f.om+=(cl(th*1.8,-lim,lim)-f.om)*Math.min(1,dt*3);f.yaw+=f.om*dt;
 const s=speed*(1-.55*Math.abs(th)/Math.PI);f.sp+=(s-f.sp)*Math.min(1,dt*(s>f.sp?1.8:1));f.x+=Math.cos(f.yaw)*f.sp*dt;f.z+=Math.sin(f.yaw)*f.sp*dt;
 if(h.floor){const y=floorY(f,f.x,f.z),l=f.room||2,a=ground(f.x+Math.cos(f.yaw)*l,f.z+Math.sin(f.yaw)*l),b=ground(f.x-Math.cos(f.yaw)*l,f.z-Math.sin(f.yaw)*l);f.y=y;f.pitch+=(Math.atan2(a-b,2*l)-f.pitch)*Math.min(1,dt*4)}
 else{const w=cl((wantY-f.y)*.4,-1.3,1.3)*(.5+f.sp*.22)+cl(up,-2.6,2.6);f.vy+=(w-f.vy)*Math.min(1,dt*1.6);f.y+=f.vy*dt;f.pitch+=(cl(f.vy/(f.sp+2.2)*.7,-.32,.32)-f.pitch)*Math.min(1,dt*2)}
 f.ph+=dt*(1.9+f.sp*(f.m&&f.m.len>11?1.2:1.9))*(f.m&&f.m.len>9?Math.pow(9/f.m.len,.55):1); /* the longer the fish, the slower it beats */f.amp+=((h.hover&&!f.ghost?(f.burst>0?1.15:.1):cl(.3+f.sp/h.cruise*.6+Math.abs(f.om)*.2,.2,1.1))-f.amp)*Math.min(1,dt*(h.hover?8:3));
 /* legs step only while they carry it along, and fold back against the body in open water */
 if(walker(f)&&h.floor)f.amp=Math.min(f.amp,.34);f.step=(f.step||0)+((h.floor?cl(f.sp/1.4,0,1):0)-(f.step||0))*Math.min(1,dt*4);f.fold=(f.fold||0)+((h.floor||f.y-floorY(f,f.x,f.z)<1.2?0:1)-(f.fold||0))*Math.min(1,dt*2.2)}
/* every few seconds, notice whether it has been getting anywhere; if not, remember the spot as bad and plan a way out */
function stuck(f,dt){f.markT-=dt;if(f.markT>0)return false;f.markT=3.2;const d=Math.hypot(f.x-f.mark[0],f.y-f.mark[1],f.z-f.mark[2]),jam=!f.still&&d<f.h.cruise*.75||f.hit>1.3;f.mark=[f.x,f.y,f.z];f.hit=0;f.bad=f.bad.filter(b=>(b.t-=3.2)>0);if(!jam){if(d>f.h.cruise)f.jam=0;return false}f.jam=(f.jam||0)+1;f.bad.push({x:f.x,y:f.y,z:f.z,t:45});if(f.bad.length>4)f.bad.shift();
 /* the same place twice: slip straight out to the nearest open water */
 if(!walker(f)&&f.bad.filter(b=>Math.hypot(b.x-f.x,b.y-f.y,b.z-f.z)<9).length>1){const best=nearest(f,2);if(best){f.slip=best;f.bad=[]}}return true}
function slip(f,dt){const g=f.slip,dx=g.x-f.x,dz=g.z-f.z,d=Math.hypot(dx,dz,g.y-f.y);f.slipT=(f.slipT||0)+dt;if(d<2||f.slipT>9){f.slip=null;f.slipT=0;f.way=[];f.t=0;return}drive(f,[dx,dz],f.h.cruise*.8,g.y,cl(g.y-f.y,-2,2),dt)}
/* the end of a swim: legs out, it sinks gently on to the spot it picked */
function touch(f,dt){const WALK=WALKS[f.kind],SWIM=SWIMS[f.kind],g=f.goal,dx=g.x-f.x,dz=g.z-f.z,d=Math.hypot(dx,dz),y=floorY(f,f.x,f.z),fall=Math.max(y-f.y,-3*dt),th=d>3?wrap(Math.atan2(dz,dx)-f.yaw):0;f.om+=(cl(th,-.6,.6)-f.om)*Math.min(1,dt*2);f.yaw+=f.om*dt;f.sp+=((d>2?1.6:.2)-f.sp)*Math.min(1,dt*1.5);const m=d>.5?Math.min(d,2*dt)/d:0;f.x+=dx*m;f.z+=dz*m;f.y+=fall;f.vy=0;f.pitch+=((f.y-y>5?-.12:0)-f.pitch)*Math.min(1,dt*3);f.ph+=dt*2;f.amp+=(.35-f.amp)*Math.min(1,dt*2);f.fold=(f.fold||0)*(1-Math.min(1,dt*1.5));f.step=0;
 if(f.y-y<.8){f.landing=false;f.h=WALK;f.off=0;f.still=true;f.rest=rnd(2,6);aim(f);if(f.h===SWIM){f.h=WALK;f.swims=false;f.way=[]}}}
function wander(f,dt){if(f.landing)return touch(f,dt);
 /* an axolotl still pottering about the same small spot after a while swims somewhere new */
 if(walker(f)&&(f.roam=(f.roam||0)+dt)>50){f.roam=0;const o=f.spot0;f.spot0=[f.x,f.z];if(o&&f.h===WALKS[f.kind]&&Math.hypot(f.x-o[0],f.z-o[1])<13){f.jam=2;f.still=false;aim(f)}}
 f.t-=dt;if(stuck(f,dt)||f.t<0||!f.way.length)aim(f);const g=f.way[0],dx=g.x-f.x,dz=g.z-f.z,d=Math.hypot(dx,dz)||1;if(d<(f.way.length>1?5:f.room*.6+4)&&(f.h.floor||f.h.amble||Math.abs(g.y-f.y)<8||d<2)){f.way.shift();if(!f.way.length)aim(f)}
 rest(f,dt);const h=f.h,bend=f.way.length>1?0:Math.sin(f.ph*.13+f.seed)*.35,v=[dx/d-dz/d*bend,dz/d+dx/d*bend];let up=scenery(f,v)+dodge(f,v),y=g.y+Math.sin(f.ph*.09+f.seed)*2;
 /* the axolotl walks on the sand, and swims up and over whatever is in its way */
 if(h.amble){const c=Math.cos(f.yaw),s=Math.sin(f.yaw),n=need(f)+1;let block=0;const end=f.way[f.way.length-1],left=f.landing?0:Math.hypot(end.x-f.x,end.z-f.z);for(const a of[2,6,10,15])for(const k of[0,3])if(a<left+3&&space(f.x+c*a,f.y+k,f.z+s*a)<n)block=1;f.off=cl(f.off+(left>20?dt*(block?5:f.off<11?4:0):!block?-dt*4.5:dt*2),0,30);y=floorY(f,f.x,f.z)+f.off;if(block)up=Math.max(up,1.6)}
 drive(f,v,f.still&&f.off<1?(h.floor||h.amble?0:h.cruise*.1):h.cruise*f.energy*(f.ghost?.75:1)*(h.amble&&f.off>1?1.5:1),y,up,dt)}
/* nearest open water to a wanted spot */
function open(f,x,y,z){const n=need(f)+f.room*.35;for(let i=0;i<5;i++){let w=n,q=null;for(const h of f.hh>4?[0,f.hh*.8,-f.hh*.8]:[0]){const g=space(x,y+h,z);if(g<w){w=g;q=slope(x,y+h,z)}}if(!q)break;const k=n-w+.4;x+=q[0]*k;z+=q[2]*k;if(!f.h.floor)y+=q[1]*k}
 for(const q of all){if(q.p||q===f||q.lead===f.lead||q.m.len<f.m.len*1.1||Math.abs(q.y-f.y)>q.hh+f.hh+1)continue;const dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz)||.1,R=q.rad+q.room*.4+f.rad+f.room*.6+1.5;if(d<R){x=q.x+dx/d*R;z=q.z+dz/d*R}}
 const m=f.room+2;return{x:cl(x,-L/2+m,L/2-m),y,z:cl(z,-W/2+m,W/2-m)}}
/* shoal mates hold a loose place around the leader, each drifting a little; one that is cut off finds its own way back */
function flock(f,dt){const l=f.lead,c=Math.cos(l.yaw),s=Math.sin(l.yaw),k=f.seed,j=f.m.len*.22,a=f.slot[0]+Math.sin(f.ph*.11+k)*j,b=f.slot[2]+Math.sin(f.ph*.083+k*2)*j,h=f.h,T=open(f,l.x+c*a-s*b,l.y+f.slot[1],l.z+s*a+c*b);f.lost=(f.lost||0)-dt;
 if(stuck(f,dt)||f.lost<-6&&Math.hypot(T.x-f.x,T.z-f.z)>22&&!clearPath(f,T)){f.way=route(f,l)||[];f.lost=f.way.length?9:0}
 if(f.lost>0&&f.way.length){const g=f.way[0],d=Math.hypot(g.x-f.x,g.z-f.z)||1;if(d<4)f.way.shift();if(Math.hypot(l.x-f.x,l.z-f.z)<12&&clearPath(f,T))f.lost=0;const v=[(g.x-f.x)/d,(g.z-f.z)/d],up=scenery(f,v)+dodge(f,v);return drive(f,v,h.cruise*1.35,g.y,up,dt)}
 const ex=T.x-f.x,ez=T.z-f.z;let vx=c*l.sp+ex*.55,vz=s*l.sp+ez*.55;for(const q of all)if(q!==f&&q.lead===l){const dx=f.x-q.x,dz=f.z-q.z,D=Math.hypot(dx,dz,(f.y-q.y)*1.6)||.1,g=f.m.len*1.25;if(D<g){vx+=dx/D*(1-D/g)*h.cruise*1.3;vz+=dz/D*(1-D/g)*h.cruise*1.3}}
 const sp=Math.hypot(vx,vz),v=sp>.4?[vx/sp,vz/sp]:[Math.cos(f.yaw),Math.sin(f.yaw)];if(sp<h.cruise*.5){v[0]+=c*.6;v[1]+=s*.6}const up=scenery(f,v)+dodge(f,v);
 drive(f,v,cl(sp*(1+.18*Math.sin(f.ph*.37+k)),h.floor?0:h.cruise*.08,h.cruise*1.7),T.y+Math.sin(f.ph*.07+k)*f.m.len*.2,up,dt)}
function hold(f){const c=Math.abs(Math.cos(f.yaw)),s=Math.abs(Math.sin(f.yaw)),m=f.m,hl=m?m.len/2:0,w=m?Math.max(m.hw,m.zw)+.5:0,ex=m?hl*c+w*s+1.2:f.room*.5+3,ez=m?hl*s+w*c+1.2:f.room*.5+3,up=f.hh+Math.abs(Math.sin(f.pitch))*(m?hl:0)+.35;
 f.x=cl(f.x,-L/2+ex,L/2-ex);f.z=cl(f.z,-W/2+ez,W/2-ez-(f.h.floor?0:1));if(!f.h.floor){const g=m?Math.max(ground(f.x,f.z),ground(f.x+Math.cos(f.yaw)*hl,f.z+Math.sin(f.yaw)*hl)-hl*.1):ground(f.x,f.z);f.y=cl(f.y,g+up,WATER-up-.3)}}
/* the closest place with room to spare, facing the way it would arrive */
function nearest(f,spare){let best=null,bd=1e9;for(let i=0;i<260;i++){const r=4+i*.12,x=cl(f.x+rnd(-r,r),-L/2+f.room+4,L/2-f.room-4),z=cl(f.z+rnd(-r,r),-W/2+f.room+4,W/2-f.room-4),y=f.h.floor?floorY(f,x,z):cl(f.y+rnd(-r*.6,r),ground(x,z)+f.hh+1,WATER-f.hh-1);if(fits(f,x,y,z,f.h.floor?Math.atan2(z-f.z,x-f.x):0)<spare)continue;const d=Math.hypot(x-f.x,(y-f.y)*1.2,z-f.z);if(d<bd){bd=d;best={x,y,z}}}return best}
/* safety net: slide out of anything solid, gently */
function clear(f,dt){if(f.slip||f.landing)return;let worst=0,at=null;const n=need(f)-.3,c=Math.cos(f.yaw),s=Math.sin(f.yaw);for(const[a,h]of probes(f)){const x=f.x+c*a,y=f.y+h,z=f.z+s*a,p=n-space(x,y,z);if(p>worst){worst=p;at=[x,y,z]}}
 if(at){const[gx,gy,gz]=slope(...at),k=Math.min(worst*.6,dt*(f.ghost?8:11));f.x+=gx*k;f.z+=gz*k;if(!f.h.floor)f.y+=gy*k;if(worst>.5)f.hit+=dt}
 f.deep=worst>n*.3&&!f.ghost?(f.deep||0)+dt:0;if(f.deep>1.2&&walker(f)){f.deep=0;if(f.h===WALKS[f.kind]){f.jam=2;aim(f)}}else if(f.deep>1.2){f.deep=0;const o=nearest(f,.9);if(o)f.slip=o}
 for(const o of movers){if(f.ghost||f.y+f.hh<=o.y0||f.y-f.hh>=o.y1)continue;for(const[x,z]of spots(f)){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz)||.01,p=o.r+f.rad-d;if(p>0){f.x+=dx/d*Math.min(p*.5,dt*5);f.z+=dz/d*Math.min(p*.5,dt*5)}}}}
function apart(a,b,dt){if(Math.abs(a.y-b.y)>=a.hh+b.hh||Math.abs(a.x-b.x)>30)return;const wa=b.m.len/(a.m.len+b.m.len),most=dt*(a.lead&&a.lead===b.lead?1:2);for(const[ax,az]of spots(a))for(const[bx,bz]of spots(b)){const dx=ax-bx,dz=az-bz,d=Math.hypot(dx,dz)||.01,p=Math.min(most,a.rad+b.rad-d);if(p<=0)continue;a.x+=dx/d*p*wa;a.z+=dz/d*p*wa;b.x-=dx/d*p*(1-wa);b.z-=dz/d*p*(1-wa)}}
/* where and how an animal sits on a patch: position, forwards and outwards */
function seat(pk,f){const p=PATCH[pk];if(p.path){for(let i=0;i<30;i++){const s2=rnd(.06,.55),q2=rnd(-1.1,1.1),L1=onLog(s2,q2,.6);if(L1){const hd=rnd(0,6.28),t=L1.R.e1.map((v,i)=>-v*Math.sin(q2)+L1.R.e2[i]*Math.cos(q2));return{P:L1.P,X:unit(L1.R.k.map((v,i)=>v*Math.cos(hd)+t[i]*Math.sin(hd))),Y:L1.n,set:g=>{g.s=s2;g.q=q2;g.hd=hd;g.range=[Math.max(.04,s2-.1),Math.min(.96,s2+.1)]}}}}return null}
 const m=f.m,a=rnd(p.A[0]+m.len+2,p.A[1]-m.len-2),b=rnd(p.B[0]+m.len+2,p.B[1]-m.len-2),ang=rnd(0,6.28);return{P:p.o.map((v,i)=>v+p.a[i]*a+p.b[i]*b),X:p.a.map((v,i)=>v*Math.cos(ang)+p.b[i]*Math.sin(ang)),Y:p.n,set:g=>{g.a=a;g.b=b;g.ang=ang;g.want=ang}}}
/* now and then a pleco lets go and swims, in one sweeping arc above the plants, to another surface */
function startTrip(f){const ks=Object.keys(PATCH).filter(k=>k!==f.pk&&(k!=='wood'||!T.tree||true));const pk=ks[Math.floor(Math.random()*ks.length)],S=seat(pk,f);if(!S){f.roamT=rnd(40,90);return}
 const P0=[f.x,f.y,f.z],P2=S.P,mid=[(P0[0]+P2[0])/2*.55,Math.min(WATER-6,Math.max(P0[1],P2[1])+14),(P0[2]+P2[2])/2*.55],D=Math.hypot(...sub(P2,P0))+10;f.trip={u:0,T:D/6.5,P0,P1:mid,P2,X0:f.X,Y0:f.Y,X2:S.X,Y2:S.Y,pk,S};f.still=false}
function swimTo(f,dt){const r=f.trip;r.u=Math.min(1,r.u+dt/r.T);const u=r.u,v=1-u,B=[0,1,2].map(i=>v*v*r.P0[i]+2*v*u*r.P1[i]+u*u*r.P2[i]),dB=unit([0,1,2].map(i=>2*v*(r.P1[i]-r.P0[i])+2*u*(r.P2[i]-r.P1[i])));
 const sm=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)},w0=1-sm(0,.18,u),w2=sm(.78,1,u),wp=Math.max(0,1-w0-w2),up=unit([-dB[0]*dB[1],1-dB[1]*dB[1],-dB[2]*dB[1]]);
 const X=unit([0,1,2].map(i=>r.X0[i]*w0+dB[i]*wp+r.X2[i]*w2)),Y0=[0,1,2].map(i=>r.Y0[i]*w0+up[i]*wp+r.Y2[i]*w2),Y=unit(Y0.map((q,i)=>q-X[i]*(Y0[0]*X[0]+Y0[1]*X[1]+Y0[2]*X[2])));
 f.X=X;f.Y=Y;[f.x,f.y,f.z]=B;f.sp=4.5;f.amp+=((wp>.3?1:.35)-f.amp)*Math.min(1,dt*3);f.ph+=dt*(1+f.sp*1.6);f.step=0;
 if(u>=1){f.p=PATCH[r.pk];f.pk=r.pk;r.S.set(f);f.trip=null;f.still=true;f.sp=0;f.rest=rnd(20,50);f.roamT=rnd(360,720);f.goal=null}}
function creep(f,dt){if(f.kind==='pleco'){if(f.trip)return swimTo(f,dt);f.roamT-=dt;if(f.still&&f.roamT<0)startTrip(f);if(f.trip)return swimTo(f,dt)}const p=f.p,m=f.m;f.rest-=dt;f.t+=dt;const slow=f.kind==='snail'||f.kind==='mystery',busy=f.kind==='shrimp'||f.kind==='amano'; /* cherry and amano shrimp keep busy; the bamboo shrimp mostly sits and fans */if(f.rest<0){f.still=!f.still;f.rest=f.still?(slow?rnd(1,4):f.kind==='stick'?rnd(10,26):f.kind==='bamboo'?rnd(20,50):f.kind==='pleco'?rnd(15,45):busy?rnd(1,4):rnd(3,9)):(slow?rnd(6,14):f.kind==='pleco'?rnd(.8,2.2):busy?rnd(3,7):rnd(1,3.2));if(p.path){if(f.still)f.goal=null}else if(!f.still)f.want=f.ang+rnd(-1.6,1.6)}
 const fast=slow?.55:f.kind==='shrimp'?2.2:f.kind==='amano'?2.6:f.kind==='bamboo'?.7:f.kind==='stick'?2:4.6;f.sp+=((f.still?0:fast)-f.sp)*Math.min(1,dt*3);f.ph+=dt*(1+f.sp*2.2);f.amp=cl(f.sp/fast,0,1)*.8;f.step=cl(f.sp/fast,0,1);
 if(p.path){const len=T.trunkLen,lim=Math.PI*REACH(f.kind);
  if(!f.still&&!f.goal){/* somewhere new: usually close by, sometimes further along or round the other side */for(let i=0;i<16;i++){const near=Math.random()<(f.kind==='pleco'?.85:busy?.45:.6),s2=cl(near?f.s+rnd(-.1,.1):rnd(...f.range),...f.range),q2=cl(near?f.q*.8+rnd(-1.1,1.1):(Math.random()<.5?-1:1)*lim*Math.pow(Math.random(),1.5),-lim,lim);if(onLog(s2,q2,.6)){f.goal=[s2,q2];break}}if(!f.goal){f.still=true;f.rest=rnd(1,3)}}
  if(!f.still&&f.goal){const L0=onLog(f.s,f.q,.6),r=(L0?L0.R.c.r:3)+.6,ds=(f.goal[0]-f.s)*len,dq=wrap(f.goal[1]-f.q)*r,d=Math.hypot(ds,dq);
   if(d<.6&&busy&&Math.random()<.55)f.goal=null; /* busy shrimp often carry straight on to somewhere else */
   else if(d<.6){f.goal=null;f.still=true;f.rest=f.kind==='pleco'?rnd(15,45):f.kind==='bamboo'?rnd(20,50):slow?rnd(2,6):f.kind==='stick'?rnd(10,26):busy?rnd(.6,2.5):rnd(2,7)}
   else{const turn=slow?.5:1.8;f.hd+=cl(wrap(Math.atan2(dq,ds)-f.hd),-dt*turn,dt*turn);const s2=f.s+Math.cos(f.hd)*f.sp*dt/len,q2=f.q+Math.sin(f.hd)*f.sp*dt/r;if(onLog(s2,q2,.6)&&s2>=f.range[0]-.01&&s2<=f.range[1]+.01&&Math.abs(q2)<=lim+.05){f.s=s2;f.q=q2}else{f.goal=null;f.still=true;f.rest=rnd(.5,2)}}}
  const L1=onLog(f.s,f.q,.6)||onLog(f.s,0,.6);if(!L1)return;const{P,n,R}=L1,t=R.e1.map((v,i)=>-v*Math.sin(f.q)+R.e2[i]*Math.cos(f.q));
  f.X=unit(R.k.map((v,i)=>v*Math.cos(f.hd)+t[i]*Math.sin(f.hd)));f.Y=n;[f.x,f.y,f.z]=P}
 else{const e=m.len/2+1,ex=Math.abs(Math.cos(f.ang))*e+Math.abs(Math.sin(f.ang))*m.zw,ey=Math.abs(Math.sin(f.ang))*e+Math.abs(Math.cos(f.ang))*m.zw;f.ang+=cl(wrap(f.want-f.ang),-dt*(slow?.25:.9),dt*(slow?.25:.9));f.a+=Math.cos(f.ang)*f.sp*dt;f.b+=Math.sin(f.ang)*f.sp*dt;
  const a0=p.A[0]+ex,a1=p.A[1]-ex,b0=p.B[0]+ey,b1=p.B[1]-ey;if(f.a<a0||f.a>a1||f.b<b0||f.b>b1)f.want=Math.atan2((b0+b1)/2-f.b,(a0+a1)/2-f.a)+rnd(-.5,.5);f.a=cl(f.a,a0,a1);f.b=cl(f.b,b0,b1);f.X=p.a.map((v,i)=>v*Math.cos(f.ang)+p.b[i]*Math.sin(f.ang));f.Y=p.n;[f.x,f.y,f.z]=p.o.map((v,i)=>v+p.a[i]*f.a+p.b[i]*f.b)}}
function graze(f,dt){f.rest-=dt;if(f.rest<0){f.still=!f.still;f.rest=f.still?rnd(2,7):rnd(1,3);if(!f.still)f.want=f.yaw+rnd(-1.4,1.4)}f.yaw+=cl(wrap(f.want-f.yaw),-dt*2.4,dt*2.4);f.sp+=((f.still?0:1.7)-f.sp)*Math.min(1,dt*4);
 const nx=f.x+Math.cos(f.yaw)*f.sp*dt,nz=f.z+Math.sin(f.yaw)*f.sp*dt,a=perch(f.x+Math.cos(f.yaw)*1.6,f.z+Math.sin(f.yaw)*1.6),b=perch(nx,nz);if(!b||Math.abs(a-f.y)>2.4||Math.hypot(nx-f.home[0],nz-f.home[1])>8)f.want=Math.atan2(f.home[1]-f.z,f.home[0]-f.x)+rnd(-.5,.5);else{f.x=nx;f.z=nz}
 const g=Math.max(perch(f.x,f.z)||f.y,floor(f.x,f.z)+.3);f.y+=(g-f.y)*Math.min(1,dt*5);f.pitch+=(cl(((a||g)-f.y)*.3,-.6,.6)-f.pitch)*Math.min(1,dt*4);const c=Math.cos(f.yaw),s=Math.sin(f.yaw),p=Math.cos(f.pitch),q=Math.sin(f.pitch);f.X=[c*p,q,s*p];f.Y=[-c*q,p,-s*q];f.ph+=dt*(1.6+f.sp*2);f.step=.25+.75*cl(f.sp/1.7,0,1)} /* legs paddle a little even while it picks at food */
function basis(f){if(f.p)return[f.X,f.Y,cross(f.X,f.Y)];const c=Math.cos(f.yaw),s=Math.sin(f.yaw),p=Math.cos(f.pitch),q=Math.sin(f.pitch);return[[c*p,q,s*p],[-c*q,p,-s*q],[-s,0,c]]}
function step(dt){budget=1;for(const l of leaders){wander(l,dt);clear(l,dt);hold(l)}for(const f of all)f.slip?slip(f,dt):f.ray?glide(f,dt):f.grazer?graze(f,dt):f.p?creep(f,dt):f.lead?flock(f,dt):wander(f,dt);
 movers.length=0;for(const f of all)if(f.p&&!f.grazer){const r=f.ray?f.rad*.8:Math.max(f.m.hh*2,f.m.len*.36);for(const k of[-.33,0,.33])movers.push({x:f.x+f.X[0]*f.m.len*k,z:f.z+f.X[2]*f.m.len*k,r,y0:f.y-(f.ray?2+Math.abs(f.X[1])*f.m.len*.4:f.p.path?1:f.m.len/2),y1:f.y+(f.ray?3+Math.abs(f.X[1])*f.m.len*.4:f.p.path?f.m.hh*2+1:f.m.len/2)})}
 const w=all.filter(f=>!f.p);for(let a=0;a<w.length;a++)for(let b=a+1;b<w.length;b++)apart(w[a],w[b],dt);for(let i=0;i<2;i++)for(const f of w){clear(f,dt/2);hold(f)}}
step(1/30);return{all,step,basis,leaders,movers}}
return{make,HAB};
})();
if(typeof module!=='undefined')module.exports=Sim;
