/* How the animals move. No drawing here, so it can be tested on its own. */
const Sim=(()=>{
const M=(typeof Models!=='undefined'?Models:require('./models.js')).out,T=typeof Scene!=='undefined'?Scene:require('./scene.js');
const{L,W,H,SAND,WATER,trunk,room:space,top}=T,rnd=(a,b)=>a+(b-a)*Math.random(),cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* y: preferred depth. cruise: speed. turn: how sharply it can turn. pause: how often it hangs still.
   gap: space between shoal mates, in body lengths. Shoals follow a leader nobody can see. */
const HAB={
 neon:{n:10,y:[26,54],plants:.8,cruise:6.2,turn:2.6,gap:1.35,flat:.75},cardinal:{n:7,y:[21,46],plants:1,cruise:5.6,turn:2.5,gap:1.35,flat:.7},
 hatchet:{n:4,plants:.4,y:[59.4,60],cruise:3.6,turn:1.8,gap:1.7,flat:0,pause:.45},discus:{n:3,y:[24,50],plants:.6,cruise:3.4,turn:.8,gap:1.7,flat:.3,pause:.45},
 angelfish:{n:3,y:[29,50],plants:.6,cruise:3.2,turn:.85,gap:1.5,flat:.12,pause:.45},archer:{n:1,plants:.4,y:[53,56],cruise:5.2,turn:1.2,pause:.25},
 puffer:{n:1,y:[17,50],plants:1,cruise:3.2,turn:1.6,pause:.4},ram:{n:2,y:[16,30],plants:1,cruise:3.6,turn:1.5,gap:1.8,flat:.2,pause:.45},
 cory:{n:4,floor:1,plants:0,cruise:4.8,turn:2.2,gap:1.45,flat:0,pause:.5},ray:{cruise:4.4},
 axolotl:{n:1,floor:1,cruise:1.7,turn:.55,pause:.5},shrimp:{n:2,floor:1,plants:1,cruise:1.9,turn:2,pause:.6},pleco:{},snail:{}};
for(const k in HAB)if(HAB[k].y)HAB[k].y=HAB[k].y.map(v=>SAND+(v-11)*(WATER-SAND)/52);
const all=[],leaders=[],movers=[],groups=[];
/* points along an animal that must stay clear of leaves, and how much space each needs */
const probes=f=>{if(f.ghost)return[[0,0]];const l=f.m.len*.36,h=f.hh;return f.hh>4?[[l,0],[0,h*.55],[0,-h*.55],[-l*.5,h*.95],[-l*.5,-h*.95],[0,0],[-l*1.2,0]]:[[l,0],[0,0],[-l,0]]};
const need=f=>f.ghost?2.6+f.size*.26+(f.h.floor?2.5:0):f.m.hw+1.45;
const fits=(f,x,y,z,yaw=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw),n=need(f);let m=99;for(const[a,h]of probes(f))m=Math.min(m,space(x+c*a,y+h,z+s*a)-n);return m};
const path=(f,g)=>{const dx=g.x-f.x,dy=g.y-f.y,dz=g.z-f.z,n=Math.ceil(Math.hypot(dx,dy,dz)/3)||1,yaw=Math.atan2(dz,dx);for(let i=1;i<=n;i++)if(fits(f,f.x+dx*i/n,f.y+dy*i/n,f.z+dz*i/n,yaw)<.2)return false;return true};
/* of several places it can reach in a clear line, an animal picks one with room around it, and likes to be near plants */
function goal(f,first){const h=f.h,hh=f.hh,m=f.room*(f.ghost?.5:1)+2.5;let best=null,bs=-1e9;for(let i=0;i<46;i++){const g={x:rnd(-L/2+m,L/2-m),y:h.floor?f.fy:rnd(h.y[0],h.y[1]),z:Math.random()<(h.plants||0)*.6?rnd(-W/2+m,2):rnd(-W/2+m,W/2-m)},q=fits(f,g.x,g.y,g.z);if(q<.3||!first&&!path(f,g))continue;
  let near=60;for(const o of groups)if(o!==f){const w=1/(1+Math.abs(o.y-g.y)/14);near=Math.min(near,Math.hypot(g.x-o.x,g.z-o.z)/w,o.goal&&!o.ray?Math.hypot(g.x-o.goal.x,g.z-o.goal.z)/w:99)}
  const s=near*.8+Math.min(36,Math.hypot(g.x-f.x,g.z-f.z))*.6+(q<6?22*(h.plants||0):0)+rnd(0,16);if(s>bs){bs=s;best=g}}return best||{x:cl(f.x+rnd(-14,14),-62,62),y:h.floor?f.fy:cl(f.y+rnd(0,8),h.y[0],h.y[1]),z:cl(f.z+rnd(-4,12),-34,34)}}
const mover=(kind,o)=>({kind,h:HAB[kind],yaw:rnd(0,6.28),om:0,vy:0,pitch:0,sp:0,rest:rnd(0,3),still:false,energy:1,t:rnd(4,12),ph:rnd(0,6),amp:.6,push:0,seed:rnd(0,99),...o});
const DEEP=['hatchet','archer','neon','discus','angelfish','puffer','cardinal','ram','cory','axolotl','shrimp'];
for(const kind of DEEP){const h=HAB[kind],M0=M[kind],fy=h.floor?SAND+M0.hh+.2:(h.y[0]+h.y[1])/2,body=i=>{const m=M0.all[i%M0.all.length];return{m,hh:m.hh,room:m.len/2,rad:Math.max(m.hw,m.len*.17,['ray','axolotl','hatchet'].includes(kind)?m.zw*.9:0)+.35,fy}};
 if(h.gap){const g=h.gap*M0.len,R=g*Math.sqrt(h.n)*.62,l=mover(kind,{x:0,y:fy,z:20,hh:M0.hh+(h.flat?g*h.flat*.5:0),room:R*.85,rad:R*.72,fy,ghost:true,size:M0.len});Object.assign(l,goal(l,1));l.goal=goal(l);leaders.push(l);groups.push(l);
  for(let i=0;i<h.n;i++){const a=i*2.39996,q=g*.62*Math.sqrt(i+.35),f=mover(kind,{...body(i),lead:l,slot:[Math.cos(a)*q*1.15,((i*.618)%1-.5)*g*h.flat*1.9,Math.sin(a)*q],yaw:l.yaw,x:0,y:0,z:0});for(let k=0;k<200;k++){f.x=cl(l.x+rnd(-1,1)*(R+k*.1),-72,72);f.y=h.floor?fy:cl(l.y+rnd(-1,1)*(3+k*.05),h.y[0],h.y[1]);f.z=cl(l.z+rnd(-1,1)*(R+k*.1),-40,40);if(fits(f,f.x,f.y,f.z,f.yaw)>.1)break}all.push(f)}}
 else for(let i=0;i<h.n;i++){const f=mover(kind,{...body(kind==='shrimp'?[0,2,1][i]:i),x:0,y:fy,z:20});Object.assign(f,goal(f,1));f.goal=goal(f);groups.push(f);all.push(f)}}
/* animals that hold on to something: the glass, or the driftwood */
const patches={
 rightGlass:{o:[L/2-.8,0,0],n:[-1,0,0],a:[0,0,-1],b:[0,1,0],A:[-36,8],B:[SAND+1,WATER-4]},
 frontGlass:{o:[0,0,W/2-.8],n:[0,0,-1],a:[1,0,0],b:[0,1,0],A:[-52,-4],B:[SAND+8,WATER-4]},
 frontGlass2:{o:[0,0,W/2-.8],n:[0,0,-1],a:[1,0,0],b:[0,1,0],A:[10,68],B:[SAND+8,WATER-4]},
 wood:{path:trunk}};
function cling(kind,patch,range,form=0){const m=M[kind].all[form],p=patches[patch],f={kind,m,hh:m.hh,h:HAB[kind],p,ph:rnd(0,6),t:0,still:true,rest:rnd(1,4),sp:0,amp:0,range};
 if(p.path){f.s=rnd(range[0],range[1]);f.dir=Math.random()<.5?1:-1;f.face=f.dir}else{f.a=rnd(p.A[0]+m.len,p.A[1]-m.len);f.b=rnd(p.B[0]+m.len,p.B[1]-m.len);f.ang=rnd(0,6.28);f.want=f.ang}all.push(f);return f}
cling('pleco','rightGlass');cling('pleco','wood',[.13,.27]);cling('snail','frontGlass2');cling('snail','wood',[.42,.5],1);
cling('shrimp','wood',[.6,.68],3);cling('shrimp','wood',[.86,.95],4);

const spots=f=>{const d=f.m.len*.32,c=Math.cos(f.yaw)*d,s=Math.sin(f.yaw)*d;return[[f.x+c,f.z+s],[f.x,f.z],[f.x-c,f.z-s]]};
const wall=v=>v>0?(v/6)**2*2.2:0;
const slope=(x,y,z)=>{const e=1.4,gx=space(x+e,y,z)-space(x-e,y,z),gy=space(x,y+e,z)-space(x,y-e,z),gz=space(x,y,z+e)-space(x,y,z-e),n=Math.hypot(gx,gy,gz);if(n<.08){const q=Math.hypot(x/90,.5,.8);return[-x/90/q,.5/q,.8/q]}return[gx/n,gy/n,gz/n]};
/* steer along the leaves, wood and stones rather than into them, and away from the glass; returns a nudge up or down */
function scenery(f,v){let up=0;const n=need(f),c=Math.cos(f.yaw),s=Math.sin(f.yaw),R=3.6;for(const[a,h]of[...probes(f),[(f.m?f.m.len*.36:2)+1.5+f.sp*.7,0]]){const x=f.x+c*a,y=f.y+h,z=f.z+s*a,g=space(x,y,z)-n;if(g>=R)continue;const w=(1-Math.max(0,g)/R)**2*1.5,[gx,gy,gz]=slope(x,y,z),side=Math.sign(gx*v[1]-gz*v[0])||1;v[0]+=gx*w+gz*side*w*.6;v[1]+=gz*w-gx*side*w*.6;up+=gy*w*2.2}
 for(const o of movers){if(f.y+f.hh+.8<=o.y0||f.y-f.hh-.8>=o.y1)continue;const ex=f.x-o.x,ez=f.z-o.z,e=Math.hypot(ex,ez)||.1,g=e-o.r-(f.ghost?2:f.rad);if(g<5){const w=(1-Math.max(0,g)/5)**2*2;v[0]+=ex/e*w;v[1]+=ez/e*w}}
 const B=(f.ghost?f.room*.4+2:f.room)+5;v[0]+=wall(B-(f.x+L/2))-wall(B-(L/2-f.x));v[1]+=wall(B-(f.z+W/2))-wall(B-(W/2-f.z));return up}
/* look a few seconds ahead: if two paths would cross, both drift aside and pass above or below */
const size=f=>f.m?f.m.len:f.size;
function dodge(f,v){let up=0;f.hurry=0;const vx=Math.cos(f.yaw)*f.sp,vz=Math.sin(f.yaw)*f.sp;for(const q of f.ghost?groups:all){if(q===f||q.p||(f.lead&&q.lead===f.lead))continue;const big=size(q)/size(f);if(big<.72)continue;const dy=f.y-q.y,hs=f.hh+q.hh+1.2;if(Math.abs(dy)>hs+3)continue;
  const dx=f.x-q.x,dz=f.z-q.z,D=Math.hypot(dx,dz);if(D>34)continue;const rx=vx-Math.cos(q.yaw)*q.sp,rz=vz-Math.sin(q.yaw)*q.sp,t=cl(-(dx*rx+dz*rz)/(rx*rx+rz*rz+.01),0,3.4),nx=dx+rx*t,nz=dz+rz*t,n=Math.hypot(nx,nz)||.1,wide=f.rad+q.rad+(f.m&&q.m?(f.m.len+q.m.len)*.22:2)+(big>1.4?3.5:1);if(n>=wide)continue;
  const w=(1-n/wide)*(1-t/4.2)*(big>1.4?1.9:.9);v[0]+=nx/n*w*1.5;v[1]+=nz/n*w*1.5;if(big>1.4)f.hurry=Math.max(f.hurry,w);if(Math.abs(dy)<hs)up+=(dy||(f.seed>q.seed?1:-1))>0?w*5:-w*5}return up}
function rest(f,dt){f.rest-=dt;if(f.rest<0){f.still=!f.still&&Math.random()<(f.h.pause||.1);f.rest=f.still?rnd(1.5,5):rnd(2.5,8);f.energy=rnd(.65,1.15)}}
/* turn towards [ax,az] and move forwards: nothing ever slides sideways */
function drive(f,v,speed,wantY,up,dt){const h=f.h;speed+=h.cruise*Math.min(1,f.hurry||0)*(h.floor?.3:.8);const th=wrap(Math.atan2(v[1],v[0])-f.yaw),lim=h.turn*(f.ghost?.45:1)*(.35+.65*cl(speed/h.cruise,0,1));f.om+=(cl(th*1.8,-lim,lim)-f.om)*Math.min(1,dt*3);f.yaw+=f.om*dt;
 const s=speed*(1-.55*Math.abs(th)/Math.PI);f.sp+=(s-f.sp)*Math.min(1,dt*(s>f.sp?1.8:1));f.x+=Math.cos(f.yaw)*f.sp*dt;f.z+=Math.sin(f.yaw)*f.sp*dt;
 if(!h.floor){const w=cl((wantY-f.y)*.4,-1.3,1.3)*(.5+f.sp*.22)+cl(up,-2.6,2.6);f.vy+=(w-f.vy)*Math.min(1,dt*1.6);f.y+=f.vy*dt;f.pitch+=(cl(f.vy/(f.sp+2.2)*.7,-.32,.32)-f.pitch)*Math.min(1,dt*2)}
 f.ph+=dt*(1.9+f.sp*(f.m&&f.m.len>11?1.2:1.9));f.amp+=(cl(.3+f.sp/h.cruise*.6+Math.abs(f.om)*.2,.2,1.1)-f.amp)*Math.min(1,dt*3)}
/* leaders and loners wander from place to place */
function wander(f,dt){f.t-=dt;if(f.t<0||f.push>1||Math.hypot(f.goal.x-f.x,f.goal.z-f.z)<f.room*.6+4){f.goal=goal(f);f.t=rnd(14,30);f.push=0}rest(f,dt);const h=f.h,dx=f.goal.x-f.x,dz=f.goal.z-f.z,d=Math.hypot(dx,dz)||1,bend=Math.sin(f.ph*.13+f.seed)*.35,v=[dx/d-dz/d*bend,dz/d+dx/d*bend];const up=scenery(f,v)+dodge(f,v);
 drive(f,v,f.still?(h.floor?0:h.cruise*.1):h.cruise*f.energy*(f.ghost?.72:1),f.goal.y+Math.sin(f.ph*.09+f.seed)*2,up,dt);}
/* nearest open water to a wanted spot */
function open(f,x,z,y){const n=need(f)+f.room*.35;for(let i=0;i<5;i++){let w=n,q=null;for(const h of f.hh>4?[0,f.hh*.8,-f.hh*.8]:[0]){const g=space(x,y+h,z);if(g<w){w=g;q=slope(x,y+h,z)}}if(!q)break;const k=n-w+.4;x+=q[0]*k;z+=q[2]*k;if(!f.h.floor)y+=q[1]*k}
 for(const q of all){if(q.p||q===f||q.lead===f.lead||q.m.len<f.m.len*1.1||Math.abs(q.y-f.y)>q.hh+f.hh+1)continue;const dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz)||.1,R=q.rad+q.room*.4+f.rad+f.room*.6+1.5;if(d<R){x=q.x+dx/d*R;z=q.z+dz/d*R}}
 const m=f.room+2;return[cl(x,-L/2+m,L/2-m),cl(z,-W/2+m,W/2-m),y]}
/* shoal mates hold a loose place around the leader, each drifting a little on its own */
function flock(f,dt){const l=f.lead,c=Math.cos(l.yaw),s=Math.sin(l.yaw),k=f.seed,j=f.m.len*.22,a=f.slot[0]+Math.sin(f.ph*.11+k)*j,b=f.slot[2]+Math.sin(f.ph*.083+k*2)*j,T=open(f,l.x+c*a-s*b,l.z+s*a+c*b,l.y+f.slot[1]),ex=T[0]-f.x,ez=T[1]-f.z,h=f.h;
 let vx=c*l.sp+ex*.55,vz=s*l.sp+ez*.55;for(const q of all)if(q!==f&&q.lead===l){const dx=f.x-q.x,dz=f.z-q.z,D=Math.hypot(dx,dz,(f.y-q.y)*1.6)||.1,g=f.m.len*1.25;if(D<g){vx+=dx/D*(1-D/g)*h.cruise*1.3;vz+=dz/D*(1-D/g)*h.cruise*1.3}}
 const sp=Math.hypot(vx,vz),v=sp>.4?[vx/sp,vz/sp]:[Math.cos(f.yaw),Math.sin(f.yaw)];if(sp<h.cruise*.5){v[0]+=c*.6;v[1]+=s*.6}const up=scenery(f,v)+dodge(f,v);
 drive(f,v,cl(sp*(1+.18*Math.sin(f.ph*.37+k)),h.floor?0:h.cruise*.08,h.cruise*1.7),T[2]+Math.sin(f.ph*.07+k)*f.m.len*.2,up,dt)}
function hold(f){const c=Math.abs(Math.cos(f.yaw)),s=Math.abs(Math.sin(f.yaw)),m=f.m,hl=m?m.len/2:0,w=m?Math.max(m.hw,m.zw)+.5:0,ex=m?hl*c+w*s+1.2:f.room*.5+3,ez=m?hl*s+w*c+1.2:f.room*.5+3,up=f.hh+Math.abs(Math.sin(f.pitch))*(m?hl:0)+.5;
 f.x=cl(f.x,-L/2+ex,L/2-ex);f.z=cl(f.z,-W/2+ez,W/2-ez-(f.h.floor?0:1));if(!f.h.floor)f.y=cl(f.y,SAND+up,WATER-up-.3)}
/* safety net: slide out of anything solid, gently, and give up on a goal that keeps being blocked */
function clear(f,dt){let worst=0,at=null;const n=need(f)-.3,c=Math.cos(f.yaw),s=Math.sin(f.yaw);for(const[a,h]of probes(f)){const x=f.x+c*a,y=f.y+h,z=f.z+s*a,p=n-space(x,y,z);if(p>worst){worst=p;at=[x,y,z]}}
 if(at){const[gx,gy,gz]=slope(...at),k=Math.min(worst*.6,dt*(f.ghost?8:11));f.x+=gx*k;f.z+=gz*k;if(!f.h.floor)f.y+=gy*k}const hit=worst>.4;
 for(const o of movers){if(f.ghost||f.y+f.hh<=o.y0||f.y-f.hh>=o.y1)continue;for(const[x,z]of spots(f)){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz)||.01,p=o.r+f.rad-d;if(p>0){f.x+=dx/d*Math.min(p*.5,dt*5);f.z+=dz/d*Math.min(p*.5,dt*5)}}}
 f.push=Math.max(0,f.push+(hit?dt:-dt*.5))}
function apart(a,b,dt){if(Math.abs(a.y-b.y)>=a.hh+b.hh)return;const wa=b.m.len/(a.m.len+b.m.len),most=dt*(a.lead&&a.lead===b.lead?1:2);for(const[ax,az]of spots(a))for(const[bx,bz]of spots(b)){const dx=ax-bx,dz=az-bz,d=Math.hypot(dx,dz)||.01,p=Math.min(most,a.rad+b.rad-d);if(p<=0)continue;a.x+=dx/d*p*wa;a.z+=dz/d*p*wa;b.x-=dx/d*p*(1-wa);b.z-=dz/d*p*(1-wa)}}
function creep(f,dt){const p=f.p,m=f.m;f.rest-=dt;f.t+=dt;const slow=f.kind==='snail';if(f.rest<0){f.still=!f.still;f.rest=f.still?(slow?rnd(1,4):rnd(3,9)):(slow?rnd(6,14):rnd(1,3.2));
   if(p.path){if(!f.still&&Math.random()<.5)f.dir*=-1}else if(!f.still)f.want=f.ang+rnd(-1.6,1.6)}
 const top=slow?.55:f.kind==='shrimp'?2.2:4.6;f.sp+=((f.still?0:top)-f.sp)*Math.min(1,dt*3);f.ph+=dt*(1+f.sp*2.2);f.amp=cl(f.sp/top,0,1)*.8;
 if(p.path){const len=70;f.s+=f.dir*f.sp*dt/len;if(f.s<f.range[0]||f.s>f.range[1]){f.s=cl(f.s,...f.range);f.dir*=-1}f.face+=cl(f.dir-f.face,-dt*2.2,dt*2.2);
  const c=p.path(f.s),q=p.path(f.s+.02),t=[q.x-c.x,q.y+q.r-c.y-c.r,q.z-c.z],n=Math.hypot(...t),k=t.map(v=>v/n),a=(1-f.face)/2*Math.PI,side=[-k[2],0,k[0]],sl=Math.hypot(...side)||1,s=side.map(v=>v/sl);
  f.X=k.map((v,i)=>v*Math.cos(a)+s[i]*Math.sin(a));const up=[k[1]*s[2]-k[2]*s[1],k[2]*s[0]-k[0]*s[2],k[0]*s[1]-k[1]*s[0]],g=up[1]<0?-1:1;f.Y=up.map(v=>v*g);f.x=c.x;f.y=c.y+c.r+.7;f.z=c.z}
 else{const e=m.len/2+1,ex=Math.abs(Math.cos(f.ang))*e+Math.abs(Math.sin(f.ang))*m.zw,ey=Math.abs(Math.sin(f.ang))*e+Math.abs(Math.cos(f.ang))*m.zw;f.ang+=cl(wrap(f.want-f.ang),-dt*(slow?.25:.9),dt*(slow?.25:.9));
  f.a+=Math.cos(f.ang)*f.sp*dt;f.b+=Math.sin(f.ang)*f.sp*dt;const a0=p.A[0]+ex,a1=p.A[1]-ex,b0=p.B[0]+ey,b1=p.B[1]-ey;if(f.a<a0||f.a>a1||f.b<b0||f.b>b1){f.want=Math.atan2((b0+b1)/2-f.b,(a0+a1)/2-f.a)+rnd(-.5,.5)}f.a=cl(f.a,a0,a1);f.b=cl(f.b,b0,b1);
  f.X=p.a.map((v,i)=>v*Math.cos(f.ang)+p.b[i]*Math.sin(f.ang));f.Y=p.n;[f.x,f.y,f.z]=p.o.map((v,i)=>v+p.a[i]*f.a+p.b[i]*f.b)}}
/* the stingray treats the sand and the front glass as one sheet joined by a curve, so it can glide up the glass and back down */
const RAD=20;const ray=(()=>{const m=M.ray,f={kind:'ray',m,h:HAB.ray,p:{},ray:1,hh:m.hh,rad:m.zw,room:m.len/2,t:0,s:30,u:0,want:0,om:0,sp:3,ph:0,amp:1,lift:0,wait:0,goal:null,yaw:0,x:0,y:SAND+3,z:30};all.push(f);groups.push(f);return f})();
const ZC=W/2-1.7-RAD,SMAX=ZC+RAD*1.571+27;
function sheet(s){if(s<ZC)return[SAND+1,s,1,0];const a=Math.min(1.5708,(s-ZC)/RAD),e=Math.max(0,s-ZC-RAD*1.5708);return[SAND+1+RAD*(1-Math.cos(a))+e,ZC+RAD*Math.sin(a),Math.cos(a),Math.sin(a)]}
function glide(f,dt){f.wait-=dt;const far=!f.goal||Math.hypot(f.goal[0]-f.u,f.goal[1]-f.s)<9;if(far||f.wait<0){const onGlass=f.s>ZC+RAD;for(let i=0;i<30;i++){const g=[rnd(-54,64),Math.random()<(onGlass?.45:.55)?rnd(ZC+RAD*1.2,SMAX):rnd(20,ZC+7)];if(Math.hypot(g[0]-f.u,g[1]-f.s)>26||i>24){f.goal=g;break}}f.wait=rnd(16,30)}
 const v=[f.goal[0]-f.u,f.goal[1]-f.s],d=Math.hypot(...v)||1;v[0]/=d;v[1]/=d;const e=x=>x>0?(x/7)**2*1.8:0,B=m=>m+7;v[0]+=e(B(-60)-f.u)-e(f.u-64+7);v[1]+=e(21-f.s)-e(f.s-SMAX+5);
 const th=wrap(Math.atan2(v[1],v[0])-f.want);f.om+=(cl(th*.9,-.55,.55)-f.om)*Math.min(1,dt*1.6);f.want+=f.om*dt;f.sp+=((4.6+Math.sin(f.ph*.21)*1.1)-f.sp)*dt;f.u+=Math.cos(f.want)*f.sp*dt;f.s+=Math.sin(f.want)*f.sp*dt;f.u=cl(f.u,-64,68);f.s=cl(f.s,12,SMAX+3);f.ph+=dt*(1.5+f.sp*.42);
 let over=0;for(const q of all)if(q!==f&&(q.h.floor||q.kind==='snail')&&Math.abs(q.y-f.y)<9)over=Math.max(over,1-Math.max(0,Math.hypot(q.x-f.x,q.z-f.z,(q.y-f.y)*.5)-f.rad-q.m.len/2-1)/7);f.lift+=(over*7.5-f.lift)*Math.min(1,dt*1.6);
 const[y,z,c,s]=sheet(f.s);f.Y=[0,c,-s];f.X=[Math.cos(f.want),Math.sin(f.want)*s,Math.sin(f.want)*c];const up=f.lift+3.3*Math.sqrt(Math.max(0,2*s*c));f.x=f.u;f.y=y+up*c;f.z=z-up*s;f.yaw=Math.atan2(f.X[2],f.X[0])}
/* shrimp grazing over the leafy mounds */
function graze(f,dt){f.rest-=dt;if(f.rest<0){f.still=!f.still;f.rest=f.still?rnd(2,7):rnd(1,3);if(!f.still)f.want=f.yaw+rnd(-1.4,1.4)}f.yaw+=cl(wrap(f.want-f.yaw),-dt*2.4,dt*2.4);f.sp+=((f.still?0:1.7)-f.sp)*Math.min(1,dt*4);
 const nx=f.x+Math.cos(f.yaw)*f.sp*dt,nz=f.z+Math.sin(f.yaw)*f.sp*dt,a=top(f.x+Math.cos(f.yaw)*1.6,f.z+Math.sin(f.yaw)*1.6),b=top(nx,nz);if(Math.abs(a-f.y)>2.4||b<SAND+8||Math.hypot(nx-f.home[0],nz-f.home[1])>8)f.want=Math.atan2(f.home[1]-f.z,f.home[0]-f.x)+rnd(-.5,.5);else{f.x=nx;f.z=nz}
 const g=top(f.x,f.z);f.y+=(g-f.y)*Math.min(1,dt*5);const tilt=cl((a-f.y)*.3,-.6,.6);f.pitch+=(tilt-f.pitch)*Math.min(1,dt*4);const c=Math.cos(f.yaw),s=Math.sin(f.yaw),p=Math.cos(f.pitch),q=Math.sin(f.pitch);f.X=[c*p,q,s*p];f.Y=[-c*q,p,-s*q];f.ph+=dt*(1.6+f.sp*2)}
[[-59,-21,0],[-32,-28,1],[-9,-33,2],[-63,6,4]].forEach(([x,z,k])=>{let bx=x,bz=z;for(let i=0;i<60&&top(bx,bz)<SAND+12;i++){bx=x+rnd(-6,6);bz=z+rnd(-6,6)}all.push({kind:'shrimp',m:M.shrimp.all[k],h:HAB.shrimp,p:{},grazer:1,hh:M.shrimp.hh,home:[bx,bz],x:bx,z:bz,y:top(bx,bz),yaw:rnd(0,6),want:0,pitch:0,sp:0,rest:1,still:true,ph:rnd(0,6),amp:0})});

function basis(f){if(f.p){const X=f.X,Y=f.Y;return[X,Y,[X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0]]]}
 const c=Math.cos(f.yaw),s=Math.sin(f.yaw),p=Math.cos(f.pitch),q=Math.sin(f.pitch);return[[c*p,q,s*p],[-c*q,p,-s*q],[-s,0,c]]}
function step(dt){for(const l of leaders){wander(l,dt);clear(l,dt);hold(l)}for(const f of all)f.ray?glide(f,dt):f.grazer?graze(f,dt):f.p?creep(f,dt):f.lead?flock(f,dt):wander(f,dt);
 movers.length=0;for(const f of all)if(f.p&&!f.grazer){const r=f.ray?f.rad*.8:Math.max(f.m.hh*2,f.m.len*.3);for(const k of[-.33,0,.33])movers.push({by:f,x:f.x+f.X[0]*f.m.len*k,z:f.z+f.X[2]*f.m.len*k,r,y0:f.y-(f.ray?2+Math.abs(f.X[1])*f.m.len*.4:f.p.path?1:f.m.len/2),y1:f.y+(f.ray?3+Math.abs(f.X[1])*f.m.len*.4:f.p.path?f.m.hh*2+1:f.m.len/2)})}
 const w=all.filter(f=>!f.p);for(let a=0;a<w.length;a++)for(let b=a+1;b<w.length;b++)apart(w[a],w[b],dt);for(let i=0;i<2;i++)for(const f of w){clear(f,dt/2);hold(f)}}
for(let i=0;i<900;i++)step(1/30);
return{all,step,basis,HAB,movers,leaders};
})();
if(typeof module!=='undefined')module.exports=Sim;
