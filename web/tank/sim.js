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
 puffer:{y:[.1,.7],plants:1,cruise:3.4,turn:1.6,pause:.4},ram:{y:[.1,.3],plants:1,cruise:3.8,turn:1.5,gap:2,flat:.2,pause:.45},
 cory:{floor:1,plants:0,cruise:4.8,turn:2.2,gap:1.5,flat:0,pause:.5},axolotl:{amble:1,y:[.02,.05],cruise:2.6,turn:.7,pause:.35,plants:.4},
 shrimp:{floor:1,plants:.8,cruise:1.9,turn:2,pause:.6},ray:{cruise:4.6},pleco:{cruise:4},snail:{cruise:.6},
 rummy:{y:[.22,.66],plants:.7,cruise:6.6,turn:2.7,gap:1.25,flat:.6},pencil:{y:[.4,.86],plants:1,cruise:3.6,turn:2,gap:1.7,flat:.4,pause:.5},
 guppy:{y:[.55,.9],plants:.7,cruise:4.8,turn:2.8,gap:1.7,flat:.4,pause:.15},betta:{y:[.4,.84],plants:1,cruise:3,turn:1.5,pause:.5},
 gourami:{y:[.4,.82],plants:1,cruise:3.4,turn:1.4,pause:.45},apisto:{y:[.06,.22],plants:1,cruise:3.6,turn:1.7,pause:.5},
 stick:{cruise:2},halfbeak:{y:[.93,.955],plants:.3,cruise:4,turn:1.8,gap:1.6,flat:0,pause:.45},glass:{y:[.3,.6],plants:.8,cruise:3.4,turn:1.7,gap:1.4,flat:.6,pause:.6},
 loach:{floor:1,plants:.2,cruise:4.6,turn:1.8,gap:1.4,flat:0,pause:.4},kuhli:{floor:1,plants:.1,cruise:4,turn:2.6,pause:.45},crayfish:{floor:1,plants:.3,cruise:2.2,turn:1.1,pause:.5},
 piranha:{y:[.26,.6],plants:.4,cruise:4.8,turn:1.1,gap:1.6,flat:.3,pause:.25},knife:{y:[.2,.5],plants:.1,cruise:4,turn:1,pause:.3},
 oscar:{y:[.22,.6],plants:.2,cruise:3.6,turn:.8,pause:.4},arowana:{y:[.78,.85],plants:0,cruise:5.8,turn:.95,pause:.1}};
const ORDER=['arowana','oscar','knife','hatchet','halfbeak','archer','piranha','neon','rummy','discus','angelfish','betta','gourami','guppy','puffer','cardinal','glass','pencil','ram','apisto','cory','loach','kuhli','axolotl','crayfish','shrimp'];
function make(T,stock){
const{L,W,WATER,ground,floor,trunk,room:space,top}=T,all=[],leaders=[],movers=[],groups=[];
const fx=L/204,fz=W/116; /* how much smaller this tank is than the largest */
const high=(h,x,z)=>{const g=ground(x,z);return g+h*(WATER-g)};
/* points along an animal that must stay clear of leaves, and how much space each needs */
const probes=f=>{if(f.ghost)return[[0,0]];const l=f.m.len*.36,h=f.hh;if(['arowana','knife','loach'].includes(f.kind))return[[l*1.3,0],[l*.65,0],[0,0],[-l*.65,0],[-l*1.3,0]];return h>4?[[l,0],[0,h*.55],[0,-h*.55],[-l*.5,h*.95],[-l*.5,-h*.95],[0,0],[-l*1.2,0]]:[[l,0],[0,0],[-l,0]]};
const need=f=>f.ghost?2.4+f.size*.24+(f.h.floor?1.5:0):Math.min(f.m.hw,3)+(f.kind==='kuhli'?(L<150?1.7:2.5):f.kind==='arowana'?4.5:f.kind==='knife'?2.4:1.4);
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
function aim(f){f.goal=goal(f);f.t=rnd(18,36);f.way=clearPath(f,f.goal)?[f.goal]:route(f,f.goal)||[f.goal]}
const mover=(kind,o)=>({kind,h:HAB[kind],yaw:rnd(0,6.28),om:0,vy:0,pitch:0,sp:0,rest:rnd(0,3),still:false,energy:1,t:rnd(4,12),ph:rnd(0,6),amp:.6,hit:0,seed:rnd(0,99),bad:[],way:[],mark:[0,0,0],markT:rnd(2,5),off:0,...o});
/* no two of a species are quite the same size, and each keeps its size from day to day: small fish run from 16 percent under to 14 over,
   mostly near the middle. The big ones only come smaller, because the scenery leaves room for the full size and no more */
const GIANTS=['arowana','oscar','knife','piranha','axolotl','ray'],sized=(m,form,i)=>{const h=n=>MODELS.hash(i*7+n,form*13+m.vox.length,n+3),t=(h(1)+h(2)+h(3))/3,k=GIANTS.includes(m.id)?(m.id==='ray'?1:.88+.12*t):Math.max(.84,Math.min(1.14,1+(t-.5)*.62));return{...m,base:m,k,s:m.s*k,len:m.len*k,hh:m.hh*k,hw:m.hw*k,zw:m.zw*k}};
const want={};for(const q of stock)for(let i=0;i<q.n;i++)(want[q.kind]=want[q.kind]||[]).push(sized(M[q.kind].all[q.form||0]||M[q.kind],q.form||0,i));
const rad=(kind,m)=>Math.max(m.hw,m.len*.17,['axolotl','hatchet','crayfish'].includes(kind)?m.zw*.85:0)+.35;
for(const kind of ORDER){const list=want[kind]||[],h=HAB[kind],M0=M[kind];if(!list.length)continue;const extra=kind==='shrimp'?list.splice(0,Math.ceil(list.length*.65)):[];
 const body=m=>({m,hh:m.hh,room:m.len/2,rad:rad(kind,m)});
 if(h.gap&&list.length>1){const g=h.gap*M0.len,R=g*Math.sqrt(list.length)*.62,l=mover(kind,{x:0,y:30,z:20,hh:M0.hh+(h.flat?g*h.flat*.4:0),room:R*.85,rad:R*.7,ghost:true,size:M0.len});Object.assign(l,goal(l,1));aim(l);leaders.push(l);groups.push(l);
  list.forEach((m,i)=>{const a=i*2.39996,q=g*.62*Math.sqrt(i+.35),f=mover(kind,{...body(m),lead:l,slot:[Math.cos(a)*q*1.15,((i*.618)%1-.5)*g*h.flat*1.9,Math.sin(a)*q],yaw:l.yaw,x:0,y:0,z:0});for(let k=0;k<240;k++){f.x=cl(l.x+rnd(-1,1)*(R+k*.12),8-L/2,L/2-8);f.z=cl(l.z+rnd(-1,1)*(R+k*.12),8-W/2,W/2-8);f.y=h.floor?floorY(f,f.x,f.z):cl(l.y+rnd(-1,1)*(3+k*.06),ground(f.x,f.z)+f.hh+1,WATER-f.hh-1);if(fits(f,f.x,f.y,f.z,f.yaw)>.1)break}all.push(f)})}
 else for(const m of list){const f=mover(kind,{...body(m),x:0,y:30,z:20});Object.assign(f,goal(f,1));aim(f);groups.push(f);all.push(f)}
 extra.forEach((m,i)=>i%3===1?cling('shrimp',m,'wood',[.58+.13*(i%4),.62+.13*(i%4)]):grazer(m))}
/* animals that hold on to something: the glass, or the driftwood */
function cling(kind,m,patch,range){const patches={right:{o:[L/2-.8,0,0],n:[-1,0,0],a:[0,0,-1],b:[0,1,0],A:[-48*fz,2],B:[22,WATER-5]},front:{o:[0,0,W/2-.8],n:[0,0,-1],a:[1,0,0],b:[0,1,0],A:[-76*fx,76*fx],B:[24,WATER-5]},left:{o:[-L/2+.8,0,0],n:[1,0,0],a:[0,0,1],b:[0,1,0],A:[-40*fz,48*fz],B:[24,WATER-5]},wood:{path:trunk}};
 const p=patches[patch],f={kind,m,hh:m.hh,h:HAB[kind],p,ph:rnd(0,6),t:0,still:true,rest:rnd(1,4),sp:0,amp:0,range,rad:m.zw,room:m.len/2};if(p.path){f.s=rnd(...range);f.dir=Math.random()<.5?1:-1;f.face=f.dir}else{f.a=rnd(p.A[0]+m.len,p.A[1]-m.len);f.b=rnd(p.B[0]+m.len,p.B[1]-m.len);f.ang=rnd(0,6.28);f.want=f.ang}all.push(f);return f}
(want.pleco||[]).forEach((m,i)=>cling('pleco',m,['wood','right','left','front'][i%4],[.1,.26]));(want.stick||[]).forEach((m,i)=>cling('stick',m,(L>204?['left','front','right']:['left','wood','front','right'])[i%(L>204?3:4)],[.2,.34]));(want.snail||[]).forEach((m,i)=>cling('snail',m,['front','right','wood','left'][i%4],[.4,.46]));
/* the top of a rock or plant to graze on, unless the sand has covered it */
function perch(x,z){const t=top(x,z);return t>floor(x,z)-.2?t:0}
function grazer(m){let bx=0,bz=0,t=0;for(let i=0;i<500;i++){bx=rnd(-90,90)*fx;bz=rnd(-46,24)*fz;t=perch(bx,bz);if(t>ground(bx,bz)+3&&t<WATER-14)break;t=0}if(!t){const f=mover('shrimp',{m,hh:m.hh,room:m.len/2,rad:rad('shrimp',m),x:0,y:30,z:20});Object.assign(f,goal(f,1));aim(f);groups.push(f);all.push(f);return}
 all.push({kind:'shrimp',m,h:HAB.shrimp,p:{},grazer:1,hh:m.hh,room:m.len/2,rad:1,home:[bx,bz],x:bx,z:bz,y:t,yaw:rnd(0,6),want:0,pitch:0,sp:0,rest:1,still:true,ph:rnd(0,6),amp:0})}
/* the stingray treats the sand and the front glass as one sheet joined by a curve, so it can glide up the glass and back down */
const RL=M.ray.len,RAD=RL>25?26:20,ZC=W/2-1.7-RAD,UMAX=L/2-RL*1.15-14,SLO=ZC-W*.11,SMAX=Math.max(ZC+RAD*1.571+8,ZC+RAD*1.571+WATER-9-RAD-RL*.6-6);
(want.ray||[]).forEach((m,i)=>{const f={kind:'ray',m,h:HAB.ray,p:{},ray:1,hh:m.hh,rad:m.zw,room:m.len/2,t:0,s:SLO+2+(i%2)*RL,u:(i%2?1:-1)*UMAX*(.3+.3*(i>>1)),want:0,om:0,sp:3,ph:rnd(0,6),amp:1,lift:0,wait:0,goal:null,yaw:0,x:0,y:14,z:26};all.push(f);groups.push(f)});
const sheet=(u,s)=>{if(s<ZC)return[u,ground(u,s)+1.1,s];const y=ground(u,ZC)+1.1,a=Math.min(1.5708,(s-ZC)/RAD),e=Math.max(0,s-ZC-RAD*1.5708);return[u,y+RAD*(1-Math.cos(a))+e,ZC+RAD*Math.sin(a)]};
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)};
function glide(f,dt){f.wait-=dt;const far=!f.goal||Math.hypot(f.goal[0]-f.u,f.goal[1]-f.s)<9;if(far||f.wait<0){const up=f.s>ZC+RAD;for(let i=0;i<30;i++){const g=[rnd(-UMAX,UMAX),Math.random()<(up?.45:.5)?rnd(ZC+RAD*1.2,SMAX):rnd(SLO,ZC+7)];if(Math.hypot(g[0]-f.u,g[1]-f.s)>34||i>24){f.goal=g;break}}f.wait=rnd(18,34)}
 const v=[f.goal[0]-f.u,f.goal[1]-f.s],d=Math.hypot(...v)||1;v[0]/=d;v[1]/=d;const e=x=>x>0?(x/7)**2*1.8:0;v[0]+=e(-UMAX-f.u)-e(f.u-UMAX);v[1]+=e(SLO+1-f.s)-e(f.s-SMAX+5);
 for(const q of all)if(q.ray&&q!==f){const dx=f.u-q.u,dz=f.s-q.s,D=Math.hypot(dx,dz)||1,w=Math.max(0,1-D/(RL*1.5))*2.4;v[0]+=dx/D*w;v[1]+=dz/D*w}
 const th=wrap(Math.atan2(v[1],v[0])-f.want);f.om+=(cl(th*.9,-.55,.55)-f.om)*Math.min(1,dt*1.6);f.want+=f.om*dt;f.sp+=((4.8+Math.sin(f.ph*.21)*1.2)-f.sp)*dt;f.u=cl(f.u+Math.cos(f.want)*f.sp*dt,-UMAX-9,UMAX+9);f.s=cl(f.s+Math.sin(f.want)*f.sp*dt,SLO-6,SMAX+3);f.ph+=dt*(1.5+f.sp*.42);
 let over=0;for(const q of all)if(q!==f&&!q.ray&&(q.h.floor||q.h.amble||q.kind==='snail')&&Math.abs(q.y-f.y)<9)over=Math.max(over,1-Math.max(0,Math.hypot(q.x-f.x,q.z-f.z,(q.y-f.y)*.5)-f.rad-q.m.len/2-1)/7);/* rise over plants, stones and wood in good time, and settle again behind them */
 let high=0;if(f.s<ZC+RAD*.8){const c=Math.cos(f.want),s=Math.sin(f.want),R=f.m.zw;for(const a of[-.8,-.4,0,.4,.8,1.15,1.5])for(const b of[-.85,-.45,0,.45,.85]){if(a<0&&Math.abs(b)>.5&&a<-.6)continue;const q=T.cover(f.u+c*a*R-s*b*R,Math.min(W/2-1,f.s+s*a*R+c*b*R));if(q>high)high=q}}
 const lift=Math.max(over*7.5,high?high+2.2:0);f.lift+=(lift-f.lift)*Math.min(1,dt*(lift>f.lift?2.6:.8));
 const P=sheet(f.u,f.s),du=unit(sub(sheet(f.u+4,f.s),sheet(f.u-4,f.s))),ds=unit(sub(sheet(f.u,f.s+5),sheet(f.u,f.s-5))),X=unit(du.map((q,i)=>q*Math.cos(f.want)+ds[i]*Math.sin(f.want))),Y=unit(cross(ds,du)),a=cl((f.s-ZC)/RAD,0,1.5708),up=f.lift+3.3*Math.sqrt(Math.max(0,Math.sin(2*a)));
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
function drive(f,v,speed,wantY,up,dt){const h=f.h;speed+=h.cruise*Math.min(1,f.hurry||0)*(h.floor?.3:.8);const th=wrap(Math.atan2(v[1],v[0])-f.yaw),lim=h.turn*(f.ghost?.45:1)*(.35+.65*cl(speed/h.cruise,0,1));f.om+=(cl(th*1.8,-lim,lim)-f.om)*Math.min(1,dt*3);f.yaw+=f.om*dt;
 const s=speed*(1-.55*Math.abs(th)/Math.PI);f.sp+=(s-f.sp)*Math.min(1,dt*(s>f.sp?1.8:1));f.x+=Math.cos(f.yaw)*f.sp*dt;f.z+=Math.sin(f.yaw)*f.sp*dt;
 if(h.floor){const y=floorY(f,f.x,f.z),l=f.room||2,a=ground(f.x+Math.cos(f.yaw)*l,f.z+Math.sin(f.yaw)*l),b=ground(f.x-Math.cos(f.yaw)*l,f.z-Math.sin(f.yaw)*l);f.y=y;f.pitch+=(Math.atan2(a-b,2*l)-f.pitch)*Math.min(1,dt*4)}
 else{const w=cl((wantY-f.y)*.4,-1.3,1.3)*(.5+f.sp*.22)+cl(up,-2.6,2.6);f.vy+=(w-f.vy)*Math.min(1,dt*1.6);f.y+=f.vy*dt;f.pitch+=(cl(f.vy/(f.sp+2.2)*.7,-.32,.32)-f.pitch)*Math.min(1,dt*2)}
 f.ph+=dt*(1.9+f.sp*(f.m&&f.m.len>11?1.2:1.9))*(f.m&&f.m.len>9?Math.pow(9/f.m.len,.55):1); /* the longer the fish, the slower it beats */f.amp+=(cl(.3+f.sp/h.cruise*.6+Math.abs(f.om)*.2,.2,1.1)-f.amp)*Math.min(1,dt*3)}
/* every few seconds, notice whether it has been getting anywhere; if not, remember the spot as bad and plan a way out */
function stuck(f,dt){f.markT-=dt;if(f.markT>0)return false;f.markT=3.2;const d=Math.hypot(f.x-f.mark[0],f.y-f.mark[1],f.z-f.mark[2]),jam=!f.still&&d<f.h.cruise*.75||f.hit>1.3;f.mark=[f.x,f.y,f.z];f.hit=0;f.bad=f.bad.filter(b=>(b.t-=3.2)>0);if(!jam)return false;f.bad.push({x:f.x,y:f.y,z:f.z,t:45});if(f.bad.length>4)f.bad.shift();
 /* the same place twice: slip straight out to the nearest open water */
 if(f.bad.filter(b=>Math.hypot(b.x-f.x,b.y-f.y,b.z-f.z)<9).length>1){const best=nearest(f,2);if(best){f.slip=best;f.bad=[]}}return true}
function slip(f,dt){const g=f.slip,dx=g.x-f.x,dz=g.z-f.z,d=Math.hypot(dx,dz,g.y-f.y);f.slipT=(f.slipT||0)+dt;if(d<2||f.slipT>9){f.slip=null;f.slipT=0;f.way=[];f.t=0;return}drive(f,[dx,dz],f.h.cruise*.8,g.y,cl(g.y-f.y,-2,2),dt)}
function wander(f,dt){f.t-=dt;if(stuck(f,dt)||f.t<0||!f.way.length)aim(f);const g=f.way[0],dx=g.x-f.x,dz=g.z-f.z,d=Math.hypot(dx,dz)||1;if(d<(f.way.length>1?5:f.room*.6+4)&&(f.h.floor||f.h.amble||Math.abs(g.y-f.y)<8||d<2)){f.way.shift();if(!f.way.length)aim(f)}
 rest(f,dt);const h=f.h,bend=f.way.length>1?0:Math.sin(f.ph*.13+f.seed)*.35,v=[dx/d-dz/d*bend,dz/d+dx/d*bend];let up=scenery(f,v)+dodge(f,v),y=g.y+Math.sin(f.ph*.09+f.seed)*2;
 /* the axolotl walks on the sand, and swims up and over whatever is in its way */
 if(h.amble){const c=Math.cos(f.yaw),s=Math.sin(f.yaw),n=need(f)+1;let block=0;for(const a of[2,6,10,15])for(const k of[0,3])if(space(f.x+c*a,f.y+k,f.z+s*a)<n)block=1;f.off=cl(f.off+(block?dt*5:-dt*1.6),0,34);y=Math.max(floorY(f,f.x,f.z)+f.off,f.way.length>1?g.y:0);if(block)up=Math.max(up,1.6)}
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
function clear(f,dt){if(f.slip)return;let worst=0,at=null;const n=need(f)-.3,c=Math.cos(f.yaw),s=Math.sin(f.yaw);for(const[a,h]of probes(f)){const x=f.x+c*a,y=f.y+h,z=f.z+s*a,p=n-space(x,y,z);if(p>worst){worst=p;at=[x,y,z]}}
 if(at){const[gx,gy,gz]=slope(...at),k=Math.min(worst*.6,dt*(f.ghost?8:11));f.x+=gx*k;f.z+=gz*k;if(!f.h.floor)f.y+=gy*k;if(worst>.5)f.hit+=dt}
 f.deep=worst>n*.3&&!f.ghost?(f.deep||0)+dt:0;if(f.deep>1.2){f.deep=0;const o=nearest(f,.9);if(o)f.slip=o}
 for(const o of movers){if(f.ghost||f.y+f.hh<=o.y0||f.y-f.hh>=o.y1)continue;for(const[x,z]of spots(f)){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz)||.01,p=o.r+f.rad-d;if(p>0){f.x+=dx/d*Math.min(p*.5,dt*5);f.z+=dz/d*Math.min(p*.5,dt*5)}}}}
function apart(a,b,dt){if(Math.abs(a.y-b.y)>=a.hh+b.hh||Math.abs(a.x-b.x)>30)return;const wa=b.m.len/(a.m.len+b.m.len),most=dt*(a.lead&&a.lead===b.lead?1:2);for(const[ax,az]of spots(a))for(const[bx,bz]of spots(b)){const dx=ax-bx,dz=az-bz,d=Math.hypot(dx,dz)||.01,p=Math.min(most,a.rad+b.rad-d);if(p<=0)continue;a.x+=dx/d*p*wa;a.z+=dz/d*p*wa;b.x-=dx/d*p*(1-wa);b.z-=dz/d*p*(1-wa)}}
function creep(f,dt){const p=f.p,m=f.m;f.rest-=dt;f.t+=dt;const slow=f.kind==='snail';if(f.rest<0){f.still=!f.still;f.rest=f.still?(slow?rnd(1,4):f.kind==='stick'?rnd(10,26):rnd(3,9)):(slow?rnd(6,14):rnd(1,3.2));if(p.path){if(!f.still&&Math.random()<.5)f.dir*=-1}else if(!f.still)f.want=f.ang+rnd(-1.6,1.6)}
 const fast=slow?.55:f.kind==='shrimp'?2.2:f.kind==='stick'?2:4.6;f.sp+=((f.still?0:fast)-f.sp)*Math.min(1,dt*3);f.ph+=dt*(1+f.sp*2.2);f.amp=cl(f.sp/fast,0,1)*.8;
 if(p.path){f.s+=f.dir*f.sp*dt/T.trunkLen;if(f.s<f.range[0]||f.s>f.range[1]){f.s=cl(f.s,...f.range);f.dir*=-1}f.face+=cl(f.dir-f.face,-dt*2.2,dt*2.2);const c=p.path(f.s),q=p.path(f.s+.02),k=unit([q.x-c.x,q.y+q.r-c.y-c.r,q.z-c.z]),a=(1-f.face)/2*Math.PI,s=unit([-k[2],0,k[0]]);f.X=k.map((v,i)=>v*Math.cos(a)+s[i]*Math.sin(a));const up=cross(k,s),g=up[1]<0?-1:1;f.Y=up.map(v=>v*g);f.x=c.x;f.y=Math.max(c.y+c.r+.7,floor(c.x,c.z)+.7);f.z=c.z}
 else{const e=m.len/2+1,ex=Math.abs(Math.cos(f.ang))*e+Math.abs(Math.sin(f.ang))*m.zw,ey=Math.abs(Math.sin(f.ang))*e+Math.abs(Math.cos(f.ang))*m.zw;f.ang+=cl(wrap(f.want-f.ang),-dt*(slow?.25:.9),dt*(slow?.25:.9));f.a+=Math.cos(f.ang)*f.sp*dt;f.b+=Math.sin(f.ang)*f.sp*dt;
  const a0=p.A[0]+ex,a1=p.A[1]-ex,b0=p.B[0]+ey,b1=p.B[1]-ey;if(f.a<a0||f.a>a1||f.b<b0||f.b>b1)f.want=Math.atan2((b0+b1)/2-f.b,(a0+a1)/2-f.a)+rnd(-.5,.5);f.a=cl(f.a,a0,a1);f.b=cl(f.b,b0,b1);f.X=p.a.map((v,i)=>v*Math.cos(f.ang)+p.b[i]*Math.sin(f.ang));f.Y=p.n;[f.x,f.y,f.z]=p.o.map((v,i)=>v+p.a[i]*f.a+p.b[i]*f.b)}}
function graze(f,dt){f.rest-=dt;if(f.rest<0){f.still=!f.still;f.rest=f.still?rnd(2,7):rnd(1,3);if(!f.still)f.want=f.yaw+rnd(-1.4,1.4)}f.yaw+=cl(wrap(f.want-f.yaw),-dt*2.4,dt*2.4);f.sp+=((f.still?0:1.7)-f.sp)*Math.min(1,dt*4);
 const nx=f.x+Math.cos(f.yaw)*f.sp*dt,nz=f.z+Math.sin(f.yaw)*f.sp*dt,a=perch(f.x+Math.cos(f.yaw)*1.6,f.z+Math.sin(f.yaw)*1.6),b=perch(nx,nz);if(!b||Math.abs(a-f.y)>2.4||Math.hypot(nx-f.home[0],nz-f.home[1])>8)f.want=Math.atan2(f.home[1]-f.z,f.home[0]-f.x)+rnd(-.5,.5);else{f.x=nx;f.z=nz}
 const g=Math.max(perch(f.x,f.z)||f.y,floor(f.x,f.z)+.3);f.y+=(g-f.y)*Math.min(1,dt*5);f.pitch+=(cl(((a||g)-f.y)*.3,-.6,.6)-f.pitch)*Math.min(1,dt*4);const c=Math.cos(f.yaw),s=Math.sin(f.yaw),p=Math.cos(f.pitch),q=Math.sin(f.pitch);f.X=[c*p,q,s*p];f.Y=[-c*q,p,-s*q];f.ph+=dt*(1.6+f.sp*2)}
function basis(f){if(f.p)return[f.X,f.Y,cross(f.X,f.Y)];const c=Math.cos(f.yaw),s=Math.sin(f.yaw),p=Math.cos(f.pitch),q=Math.sin(f.pitch);return[[c*p,q,s*p],[-c*q,p,-s*q],[-s,0,c]]}
function step(dt){budget=1;for(const l of leaders){wander(l,dt);clear(l,dt);hold(l)}for(const f of all)f.slip?slip(f,dt):f.ray?glide(f,dt):f.grazer?graze(f,dt):f.p?creep(f,dt):f.lead?flock(f,dt):wander(f,dt);
 movers.length=0;for(const f of all)if(f.p&&!f.grazer){const r=f.ray?f.rad*.8:Math.max(f.m.hh*2,f.m.len*.36);for(const k of[-.33,0,.33])movers.push({x:f.x+f.X[0]*f.m.len*k,z:f.z+f.X[2]*f.m.len*k,r,y0:f.y-(f.ray?2+Math.abs(f.X[1])*f.m.len*.4:f.p.path?1:f.m.len/2),y1:f.y+(f.ray?3+Math.abs(f.X[1])*f.m.len*.4:f.p.path?f.m.hh*2+1:f.m.len/2)})}
 const w=all.filter(f=>!f.p);for(let a=0;a<w.length;a++)for(let b=a+1;b<w.length;b++)apart(w[a],w[b],dt);for(let i=0;i<2;i++)for(const f of w){clear(f,dt/2);hold(f)}}
step(1/30);return{all,step,basis,leaders,movers}}
return{make,HAB};
})();
if(typeof module!=='undefined')module.exports=Sim;
