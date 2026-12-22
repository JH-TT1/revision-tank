/* How the animals move. No drawing here, so it can be tested on its own. */
const Sim=(()=>{
const M=(typeof Models!=='undefined'?Models:require('./models.js')).out,T=typeof Scene!=='undefined'?Scene:require('./scene.js');
const{L,W,H,SAND,WATER,obstacles,trunk}=T,rnd=(a,b)=>a+(b-a)*Math.random(),cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* y: preferred depth. cruise: speed. turn: how sharply it can turn. pause: how often it hangs still.
   gap: space between shoal mates, in body lengths. Shoals follow a leader nobody can see. */
const HAB={
 neon:{n:10,y:[37,53],cruise:6.2,turn:2.6,gap:1.35,flat:.75},cardinal:{n:7,y:[24,36],cruise:5.6,turn:2.5,gap:1.35,flat:.7},
 hatchet:{n:4,y:[59.4,60],cruise:3.6,turn:1.8,gap:1.7,flat:0,pause:.45},discus:{n:3,y:[30,50],cruise:3.4,turn:.8,gap:1.7,flat:.3,pause:.45},
 angelfish:{n:3,y:[28,48],cruise:3.2,turn:.85,gap:1.75,flat:.25,pause:.45},archer:{n:1,y:[53,56],cruise:5.2,turn:1.2,pause:.25},
 puffer:{n:1,y:[20,46],cruise:3.2,turn:1.6,pause:.4},ram:{n:2,y:[17,23],cruise:3.6,turn:1.5,gap:1.8,flat:.2,pause:.45},
 cory:{n:4,floor:1,cruise:5.4,turn:2.2,gap:1.7,flat:0,pause:.5},ray:{n:1,y:[14.6,34],low:.7,cruise:4.2,turn:.6,pause:.2},
 axolotl:{n:1,floor:1,cruise:1.7,turn:.55,pause:.5},shrimp:{n:3,floor:1,cruise:1.9,turn:2,pause:.6},pleco:{},snail:{}};
const all=[],leaders=[],movers=[],groups=[];
const free=(x,z,y0,y1,r)=>!obstacles.some(o=>y1>o.y0&&y0<o.y1&&Math.hypot(x-o.x,z-o.z)<o.r+r);
/* low swimmers keep to the open front; near the surface they may pass over the plants */
const zmin=(y,hh)=>-13-18*cl((y-hh-SAND-39)/9,0,1);
/* of several places it could go, an animal picks the one with the most room around it */
function goal(f){const h=f.h,hh=f.hh,m=f.room+3;let best=null,bs=-1;for(let i=0;i<40;i++){const x=rnd(-L/2+m,L/2-m),y=h.floor?f.fy:Math.random()<(h.low||0)?h.y[0]:rnd(h.y[0],h.y[1]),z=rnd(h.floor?10+f.room*.4:zmin(y,hh)+f.room*.5+2,W/2-m-1);if(!free(x,z,y-hh,y+hh,f.rad+1.5))continue;
  let near=60;for(const q of groups)if(q!==f){const w=1/(1+Math.abs(q.y-y)/14);near=Math.min(near,Math.hypot(x-q.x,z-q.z)/w,q.goal?Math.hypot(x-q.goal.x,z-q.goal.z)/w:99)}
  const s=near+Math.min(28,Math.hypot(x-f.x,z-f.z))*.7+rnd(0,14);if(s>bs){bs=s;best={x,y,z}}}return best||{x:f.x,y:f.y,z:f.z}}
const mover=(kind,o)=>({kind,h:HAB[kind],yaw:rnd(0,6.28),om:0,vy:0,pitch:0,sp:0,rest:rnd(0,3),still:false,energy:1,t:rnd(4,12),ph:rnd(0,6),amp:.6,push:0,seed:rnd(0,99),...o});
const DEEP=['hatchet','archer','neon','discus','angelfish','puffer','cardinal','ram','cory','ray','axolotl','shrimp'];
for(const kind of DEEP){const h=HAB[kind],M0=M[kind],fy=h.floor?SAND+M0.hh+.2:(h.y[0]+h.y[1])/2,body=i=>{const m=M0.all[i%M0.all.length];return{m,hh:m.hh,room:m.len/2,rad:Math.max(m.hw,m.len*.17,['ray','axolotl','hatchet'].includes(kind)?m.zw*.9:0)+.35,fy}};
 if(h.gap){const g=h.gap*M0.len,R=g*Math.sqrt(h.n)*.62,l=mover(kind,{x:0,y:fy,z:20,hh:M0.hh+(h.flat?g*h.flat*.5:0),room:R*.85,rad:R*.72,fy,ghost:true,size:M0.len});Object.assign(l,goal(l));l.goal=goal(l);leaders.push(l);groups.push(l);
  for(let i=0;i<h.n;i++){const a=i*2.39996,q=g*.62*Math.sqrt(i+.35),f=mover(kind,{...body(i),lead:l,slot:[Math.cos(a)*q*1.15,((i*.618)%1-.5)*g*h.flat*1.9,Math.sin(a)*q],yaw:l.yaw,x:0,y:0,z:0});f.x=l.x+f.slot[0];f.y=l.y+f.slot[1];f.z=l.z+f.slot[2];all.push(f)}}
 else for(let i=0;i<h.n;i++){const f=mover(kind,{...body(kind==='shrimp'?[0,2,1][i]:i),x:0,y:fy,z:20});Object.assign(f,goal(f));f.goal=goal(f);groups.push(f);all.push(f)}}
/* animals that hold on to something: the glass, or the driftwood */
const patches={
 rightGlass:{o:[L/2-.8,0,0],n:[-1,0,0],a:[0,0,-1],b:[0,1,0],A:[-30,6],B:[SAND+1,WATER-4]},
 frontGlass:{o:[0,0,W/2-.8],n:[0,0,-1],a:[1,0,0],b:[0,1,0],A:[-52,-4],B:[SAND+8,WATER-4]},
 frontGlass2:{o:[0,0,W/2-.8],n:[0,0,-1],a:[1,0,0],b:[0,1,0],A:[8,56],B:[SAND+8,WATER-4]},
 wood:{path:trunk}};
function cling(kind,patch,range,form=0){const m=M[kind].all[form],p=patches[patch],f={kind,m,hh:m.hh,h:HAB[kind],p,ph:rnd(0,6),t:0,still:true,rest:rnd(1,4),sp:0,amp:0,range};
 if(p.path){f.s=rnd(range[0],range[1]);f.dir=Math.random()<.5?1:-1;f.face=f.dir}else{f.a=rnd(p.A[0]+m.len,p.A[1]-m.len);f.b=rnd(p.B[0]+m.len,p.B[1]-m.len);f.ang=rnd(0,6.28);f.want=f.ang}all.push(f);return f}
cling('pleco','rightGlass');cling('pleco','wood',[.13,.34]);cling('snail','frontGlass');cling('snail','frontGlass2',null,1);
cling('shrimp','wood',[.6,.68],3);cling('shrimp','wood',[.86,.95],4);

const spots=f=>{const d=f.m.len*.32,c=Math.cos(f.yaw)*d,s=Math.sin(f.yaw)*d;return[[f.x+c,f.z+s],[f.x,f.z],[f.x-c,f.z-s]]};
const wall=v=>v>0?(v/6)**2*2.2:0;
/* steer round plants, wood and stones, and away from the glass; adds to the wanted direction [ax,az] */
function scenery(f,v){const fr=f.ghost?f.rad*.4:f.rad,R=4+Math.min(fr,4)*1.3;for(const o of obstacles.concat(movers)){if(o.by===f||f.y+f.hh+.8<=o.y0||f.y-f.hh-.8>=o.y1)continue;const ex=f.x-o.x,ez=f.z-o.z,e=Math.hypot(ex,ez)||.1,g=e-o.r-fr;if(g>=R)continue;
  const w=(1-Math.max(0,g)/R)**2*2.4,side=Math.sign(ex*v[1]-ez*v[0])||1;v[0]+=ex/e*w+ez/e*side*w*.75;v[1]+=ez/e*w-ex/e*side*w*.75}
 const B=(f.ghost?f.room*.5+3:f.room)+6,zl=f.h.floor?8:zmin(f.y,f.hh);v[0]+=wall(B-(f.x+L/2))-wall(B-(L/2-f.x));v[1]+=wall(B*.7-(f.z-zl))-wall(B-(W/2-f.z))}
/* look a few seconds ahead: if two paths would cross, both drift aside and pass above or below */
function dodge(f,v){let up=0;const vx=Math.cos(f.yaw)*f.sp,vz=Math.sin(f.yaw)*f.sp;for(const q of f.ghost?groups:all){if(q===f||q.p||(f.lead&&q.lead===f.lead))continue;const dy=f.y-q.y,hs=f.hh+q.hh+1.2;if(Math.abs(dy)>hs+2)continue;
  const dx=f.x-q.x,dz=f.z-q.z,D=Math.hypot(dx,dz);if(D>34)continue;const rx=vx-Math.cos(q.yaw)*q.sp,rz=vz-Math.sin(q.yaw)*q.sp,t=cl(-(dx*rx+dz*rz)/(rx*rx+rz*rz+.01),0,3.2),nx=dx+rx*t,nz=dz+rz*t,n=Math.hypot(nx,nz)||.1,need=f.rad+q.rad+(f.m&&q.m?(f.m.len+q.m.len)*.22:2)+1;if(n>=need)continue;
  const yieldy=q.m&&f.m?q.m.len/(q.m.len+f.m.len)*1.6:.8,w=(1-n/need)*(1-t/4)*yieldy;v[0]+=nx/n*w*1.5;v[1]+=nz/n*w*1.5;if(Math.abs(dy)<hs)up+=(dy||(f.seed>q.seed?1:-1))>0?w*5:-w*5}return up}
function rest(f,dt){f.rest-=dt;if(f.rest<0){f.still=!f.still&&Math.random()<(f.h.pause||.1);f.rest=f.still?rnd(1.5,5):rnd(2.5,8);f.energy=rnd(.65,1.15)}}
/* turn towards [ax,az] and move forwards: nothing ever slides sideways */
function drive(f,v,speed,wantY,up,dt){const h=f.h,th=wrap(Math.atan2(v[1],v[0])-f.yaw),lim=h.turn*(f.ghost?.45:1)*(.35+.65*cl(speed/h.cruise,0,1));f.om+=(cl(th*1.8,-lim,lim)-f.om)*Math.min(1,dt*3);f.yaw+=f.om*dt;
 const s=speed*(1-.55*Math.abs(th)/Math.PI);f.sp+=(s-f.sp)*Math.min(1,dt*(s>f.sp?1.8:1));f.x+=Math.cos(f.yaw)*f.sp*dt;f.z+=Math.sin(f.yaw)*f.sp*dt;
 if(!h.floor){const w=cl((wantY-f.y)*.4,-1.3,1.3)*(.5+f.sp*.22)+cl(up,-2.6,2.6);f.vy+=(w-f.vy)*Math.min(1,dt*1.6);f.y+=f.vy*dt;f.pitch+=(cl(f.vy/(f.sp+2.2)*.7,-.32,.32)-f.pitch)*Math.min(1,dt*2)}
 f.ph+=dt*(1.9+f.sp*(f.m&&f.m.len>11?1.2:1.9));f.amp+=(cl(.3+f.sp/h.cruise*.6+Math.abs(f.om)*.2,.2,1.1)-f.amp)*Math.min(1,dt*3)}
/* leaders and loners wander from place to place */
function wander(f,dt){f.t-=dt;if(f.t<0||f.push>.7||Math.hypot(f.goal.x-f.x,f.goal.z-f.z)<f.room*.6+4){f.goal=goal(f);f.t=rnd(14,30);f.push=0}rest(f,dt);const h=f.h,dx=f.goal.x-f.x,dz=f.goal.z-f.z,d=Math.hypot(dx,dz)||1,bend=Math.sin(f.ph*.13+f.seed)*.35,v=[dx/d-dz/d*bend,dz/d+dx/d*bend];scenery(f,v);const up=dodge(f,v);
 drive(f,v,f.still?(h.floor?0:h.cruise*.1):h.cruise*f.energy*(f.ghost?.72:1),f.goal.y+Math.sin(f.ph*.09+f.seed)*2,up,dt);}
/* nearest open water to a wanted spot */
function open(f,x,z){for(const o of obstacles){if(f.y+f.hh+.8<=o.y0||f.y-f.hh-.8>=o.y1)continue;const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz)||.1,R=o.r+f.rad+f.room*.5+1;if(d<R){x=o.x+dx/d*R;z=o.z+dz/d*R}}for(const q of all){if(q.p||q===f||q.lead===f.lead||q.m.len<f.m.len*1.1||Math.abs(q.y-f.y)>q.hh+f.hh+1)continue;const dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz)||.1,R=q.rad+q.room*.4+f.rad+f.room*.6+1.5;if(d<R){x=q.x+dx/d*R;z=q.z+dz/d*R}}
 const m=f.room+2.5;return[cl(x,-L/2+m,L/2-m),cl(z,(f.h.floor?8:zmin(f.y,f.hh))+m*.7,W/2-m-(f.h.floor?0:2))]}
/* shoal mates hold a loose place around the leader, each drifting a little on its own */
function flock(f,dt){const l=f.lead,c=Math.cos(l.yaw),s=Math.sin(l.yaw),k=f.seed,j=f.m.len*.22,a=f.slot[0]+Math.sin(f.ph*.11+k)*j,b=f.slot[2]+Math.sin(f.ph*.083+k*2)*j,T=open(f,l.x+c*a-s*b,l.z+s*a+c*b),ex=T[0]-f.x,ez=T[1]-f.z,h=f.h;
 let vx=c*l.sp+ex*.55,vz=s*l.sp+ez*.55;for(const q of all)if(q!==f&&q.lead===l){const dx=f.x-q.x,dz=f.z-q.z,D=Math.hypot(dx,dz,(f.y-q.y)*1.6)||.1,g=f.m.len*1.25;if(D<g){vx+=dx/D*(1-D/g)*h.cruise*1.3;vz+=dz/D*(1-D/g)*h.cruise*1.3}}
 const sp=Math.hypot(vx,vz),v=sp>.4?[vx/sp,vz/sp]:[Math.cos(f.yaw),Math.sin(f.yaw)];if(sp<h.cruise*.5){v[0]+=c*.6;v[1]+=s*.6}scenery(f,v);const up=dodge(f,v);
 drive(f,v,cl(sp*(1+.18*Math.sin(f.ph*.37+k)),h.floor?0:h.cruise*.08,h.cruise*1.7),l.y+f.slot[1]+Math.sin(f.ph*.07+k)*f.m.len*.3,up,dt)}
function hold(f){const c=Math.abs(Math.cos(f.yaw)),s=Math.abs(Math.sin(f.yaw)),m=f.m,hl=m?m.len/2:0,w=m?Math.max(m.hw,m.zw)+.5:0,ex=m?hl*c+w*s+1.2:f.room*.5+3,ez=m?hl*s+w*c+1.2:f.room*.5+3,up=f.hh+Math.abs(Math.sin(f.pitch))*(m?hl:0)+.5;
 f.x=cl(f.x,-L/2+ex,L/2-ex);f.z=cl(f.z,(f.h.floor?8:zmin(f.y,f.hh))+ez*.6,W/2-ez-(f.h.floor?0:2));if(!f.h.floor)f.y=cl(f.y,SAND+up,WATER-up-.3)}
/* safety net: slide out of anything solid, gently, and give up on a goal that keeps being blocked */
function clear(f,dt){let hit=0;for(const o of obstacles.concat(movers)){if(o.by===f||f.y+f.hh<=o.y0||f.y-f.hh>=o.y1)continue;for(const[x,z]of f.m?spots(f):[[f.x,f.z]]){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz)||.01,p=o.r+(f.ghost?f.rad*.35:f.rad)-d;if(p<=0)continue;hit=1;const lift=o.y1-(f.y-f.hh);if(!f.h.floor&&lift<p&&lift<3)f.y+=Math.min(lift,dt*6);else{f.x+=dx/d*p*.5;f.z+=dz/d*p*.5}}}
 f.push=Math.max(0,f.push+(hit?dt:-dt*.5))}
function apart(a,b,dt){if(Math.abs(a.y-b.y)>=a.hh+b.hh)return;const wa=b.m.len/(a.m.len+b.m.len),most=dt*(a.lead&&a.lead===b.lead?1:2);for(const[ax,az]of spots(a))for(const[bx,bz]of spots(b)){const dx=ax-bx,dz=az-bz,d=Math.hypot(dx,dz)||.01,p=Math.min(most,a.rad+b.rad-d);if(p<=0)continue;a.x+=dx/d*p*wa;a.z+=dz/d*p*wa;b.x-=dx/d*p*(1-wa);b.z-=dz/d*p*(1-wa)}}
function creep(f,dt){const p=f.p,m=f.m;f.rest-=dt;f.t+=dt;const slow=f.kind==='snail';if(f.rest<0){f.still=!f.still;f.rest=f.still?(slow?rnd(1,4):rnd(3,9)):(slow?rnd(6,14):rnd(1,3.2));
   if(p.path){if(!f.still&&Math.random()<.5)f.dir*=-1}else if(!f.still)f.want=f.ang+rnd(-1.6,1.6)}
 const top=slow?.55:f.kind==='shrimp'?2.2:4.6;f.sp+=((f.still?0:top)-f.sp)*Math.min(1,dt*3);f.ph+=dt*(1+f.sp*2.2);f.amp=cl(f.sp/top,0,1)*.8;
 if(p.path){const len=58;f.s+=f.dir*f.sp*dt/len;if(f.s<f.range[0]||f.s>f.range[1]){f.s=cl(f.s,...f.range);f.dir*=-1}f.face+=cl(f.dir-f.face,-dt*2.2,dt*2.2);
  const c=p.path(f.s),q=p.path(f.s+.02),t=[q.x-c.x,q.y+q.r-c.y-c.r,q.z-c.z],n=Math.hypot(...t),k=t.map(v=>v/n),a=(1-f.face)/2*Math.PI,side=[-k[2],0,k[0]],sl=Math.hypot(...side)||1,s=side.map(v=>v/sl);
  f.X=k.map((v,i)=>v*Math.cos(a)+s[i]*Math.sin(a));const up=[k[1]*s[2]-k[2]*s[1],k[2]*s[0]-k[0]*s[2],k[0]*s[1]-k[1]*s[0]],g=up[1]<0?-1:1;f.Y=up.map(v=>v*g);f.x=c.x;f.y=c.y+c.r+.7;f.z=c.z}
 else{const e=m.len/2+1,ex=Math.abs(Math.cos(f.ang))*e+Math.abs(Math.sin(f.ang))*m.zw,ey=Math.abs(Math.sin(f.ang))*e+Math.abs(Math.cos(f.ang))*m.zw;f.ang+=cl(wrap(f.want-f.ang),-dt*(slow?.25:.9),dt*(slow?.25:.9));
  f.a+=Math.cos(f.ang)*f.sp*dt;f.b+=Math.sin(f.ang)*f.sp*dt;const a0=p.A[0]+ex,a1=p.A[1]-ex,b0=p.B[0]+ey,b1=p.B[1]-ey;if(f.a<a0||f.a>a1||f.b<b0||f.b>b1){f.want=Math.atan2((b0+b1)/2-f.b,(a0+a1)/2-f.a)+rnd(-.5,.5)}f.a=cl(f.a,a0,a1);f.b=cl(f.b,b0,b1);
  f.X=p.a.map((v,i)=>v*Math.cos(f.ang)+p.b[i]*Math.sin(f.ang));f.Y=p.n;[f.x,f.y,f.z]=p.o.map((v,i)=>v+p.a[i]*f.a+p.b[i]*f.b)}}
function basis(f){if(f.p){const X=f.X,Y=f.Y;return[X,Y,[X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0]]]}
 const c=Math.cos(f.yaw),s=Math.sin(f.yaw),p=Math.cos(f.pitch),q=Math.sin(f.pitch);return[[c*p,q,s*p],[-c*q,p,-s*q],[-s,0,c]]}
function step(dt){for(const l of leaders){wander(l,dt);clear(l,dt);hold(l)}for(const f of all)f.p?creep(f,dt):f.lead?flock(f,dt):wander(f,dt);
 movers.length=0;for(const f of all)if(f.p){const r=Math.max(f.m.hh*2,f.m.len*.3);for(const k of[-.33,0,.33])movers.push({by:f,x:f.x+f.X[0]*f.m.len*k,z:f.z+f.X[2]*f.m.len*k,r,y0:f.y-(f.p.path?1:f.m.len/2),y1:f.y+(f.p.path?f.m.hh*2+1:f.m.len/2)})}
 const w=all.filter(f=>!f.p);for(let a=0;a<w.length;a++)for(let b=a+1;b<w.length;b++)apart(w[a],w[b],dt);for(let i=0;i<2;i++)for(const f of w){clear(f,dt/2);hold(f)}}
for(let i=0;i<900;i++)step(1/30);
return{all,step,basis,HAB,movers,leaders};
})();
if(typeof module!=='undefined')module.exports=Sim;
