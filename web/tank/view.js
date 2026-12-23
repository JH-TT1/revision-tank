/* WebGL2 drawing. View.tank(canvas, options) runs the moving tank; View.thumb(model, canvas) draws one animal for the shop. */
const View=(()=>{
const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
const DIR=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],
 QUAD=DIR.map(([x,y,z])=>{const n=[x,y,z],a=x?[0,1,0]:y?[0,0,1]:[1,0,0],b=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]];return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[0,1,2].map(i=>(n[i]+a[i]*s+b[i]*t)/2))});
function kit(cv){
 const gl=cv.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:!!cv.keep});if(!gl)return null;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
 const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};
 const solid=prog(`layout(location=0)in vec3 aP;layout(location=1)in vec4 aC;layout(location=2)in float aW;
uniform mat4 uV;uniform mat3 uB;uniform vec3 uO;uniform float uS,uT,uPh,uAmp,uLen,uHead,uRipple,uPlant,uStep,uFold,uGait;out vec3 vC;out vec3 vP;flat out float vK;
const vec3 N[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
void main(){vec3 p=aP;int k=int(aC.a*255.+.5);
 if(uPlant>.5){float a=uT*.75+p.x*.045+p.z*.06;p.x+=aW*sin(a);p.z+=aW*.6*sin(a*.83+1.7);}
 else{float t=clamp((uHead-p.x)/uLen,0.,1.);p.z+=uAmp*t*t*sin(uPh-(uHead-p.x)/uLen*3.6);if(uRipple>0.)p.y+=uRipple*aW*(.5+.5*sin(uPh*1.1+p.x*.33));else if(aW>9.){float r=aW-10.,tt=clamp((uHead-p.x)/uLen,0.,1.),f=uPh*.95+(uGait>.5?(tt<.5?0.:3.1416):p.x*1.1)+(p.z>0.?0.:3.1416),c=cos(f);p.x+=r*(1.15*uStep*sin(f)-2.6*uFold);p.y+=r*.7*uStep*max(0.,c)*max(0.,c)*(1.-uFold);}else p.z+=aW*(sin(uPh*mix(1.7,1.,smoothstep(28.,44.,uLen)))*.7+.3)*1.6;}
 vec3 w=uO+uB*(p*uS);vP=w;vK=float(k);float l=1.;if(k<6){vec3 n=uB*N[k];l=.68+.44*max(0.,dot(n,normalize(vec3(.2,.8,.6))));if(uPlant>-.5)l*=mix(.93,1.05,smoothstep(10.,86.,w.y));}
 vC=aC.rgb*l;gl_Position=uV*vec4(w,1);}`,
`in vec3 vC;in vec3 vP;flat in float vK;uniform float uGrit;uniform vec3 uInk;out vec4 o;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){vec3 c=vC;if(vK>6.5){vec2 q=vK>7.5?floor(vec2(vP.x-vP.z,vP.y)):floor(vP.xz);float r=h(q);c*=mix(1.,r>.965?.66:r>.92?1.14:r>.86?.91:1.,uGrit);c*=.985+.03*h(q+3.);}else if(vK>5.5)c*=uInk;o=vec4(c,1);}`);
 const soft=prog(`layout(location=0)in vec3 aP;layout(location=1)in vec2 aQ;layout(location=2)in vec4 aC;uniform mat4 uV;out vec2 q;out vec4 c;out vec3 w;void main(){q=aQ;c=aC;w=aP;gl_Position=uV*vec4(aP,1);}`,
`in vec2 q;in vec4 c;in vec3 w;uniform float uT,uKind,uRings;uniform vec2 uHalf;out vec4 o;void main(){vec4 k=c;
 if(uKind>1.5){float d=length(q);if(d>1.||d<.62)k.a=0.;if(q.x<-.2&&q.y>.2&&d<.62&&d>.3)k.a=c.a*.8;}
 else if(uKind>.5){if(dot(q,q)>1.)discard;}
 else if(q.x<9.){vec2 g=floor(w.xz)+.5;float a=0.;for(int i=0;i<6;i++){float f=float(i);if(f>=uRings)break;vec2 e=vec2(sin(f*2.4+1.)*uHalf.x,cos(f*3.7)*uHalf.y);float d=length(g-e),r=mod(uT*1.3+f*7.,18.);float ring=step(abs(d-r),.55)+step(abs(d-r*.55),.5);float dash=step(.45,fract(atan(g.y-e.y,g.x-e.x)*(2.+f)+f));a=max(a,ring*dash*(1.-r/18.));}k.a=max(k.a,a*.42);}
 if(k.a<.01)discard;o=k;}`);
 function Mesh(){const P=[],C=[],F=[],I=[];return{quad(ps,cs,k,ws){const b=P.length/3,many=Array.isArray(cs[0]);ps.forEach((p,i)=>{const c=many?cs[i]:cs;P.push(...p);C.push(Math.min(255,c[0]),Math.min(255,c[1]),Math.min(255,c[2]),k);F.push(ws||0)});I.push(b,b+1,b+2,b,b+2,b+3)},
  done(){const v=gl.createVertexArray(),bs=[];gl.bindVertexArray(v);const buf=(d,l,n,t,norm)=>{const q=gl.createBuffer();bs.push(q);gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,norm,0,0)};buf(new Float32Array(P),0,3,gl.FLOAT,false);buf(new Uint8Array(C),1,4,gl.UNSIGNED_BYTE,true);buf(new Float32Array(F),2,1,gl.FLOAT,false);const e=gl.createBuffer();bs.push(e);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);return{v,n:I.length,free(){bs.forEach(b=>gl.deleteBuffer(b));gl.deleteVertexArray(v)}}}}}
 const cubes=(m,vox)=>{const KEY=(x,y,z)=>((x+512)*1024+y+512)*1024+z+512,K=new Set(vox.map(v=>KEY(v[0],v[1],v[2])));for(const v of vox){const j=.955+Models.hash(v[0]+7,v[1]+3,v[2]+5)*.09,c=hex(v[3]).map(q=>q*j);for(let k=0;k<6;k++){const d=DIR[k];if(K.has(KEY(v[0]+d[0],v[1]+d[1],v[2]+d[2])))continue;m.quad(QUAD[k].map(q=>[v[0]+q[0],v[1]+q[1],v[2]+q[2]]),c,k,v[4])}}};
 const cache=new Map(),meshOf=v=>{const m=v.base||v;let q=cache.get(m);if(!q){const a=Mesh();cubes(a,m.vox);cache.set(m,q=a.done())}return q};
 const part=(m,o,B,s)=>{const U=solid.u;gl.uniform3fv(U.uO,o);gl.uniformMatrix3fv(U.uB,false,B);gl.uniform1f(U.uS,s);gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)};
 const animal=(m,o,B,ph,amp,foot,step=0,fold=0)=>{const k=m.id,U=solid.u;gl.uniform1f(U.uStep,step);gl.uniform1f(U.uGait,m.id==='axolotl'?1:0);gl.uniform1f(U.uFold,fold);const stiff=['ray','snail','shrimp','crayfish','amano','bamboo','mystery','crab'].includes(k),s=m.s;gl.uniform1f(U.uPh,ph);gl.uniform1f(U.uAmp,stiff?0:amp*(k==='axolotl'?3.4:k==='knife'||k==='kuhli'?1.7:k==='arowana'?3:k==='pleco'?2:k==='stick'?.5:k==='puffer'||k==='fahaka'||k==='mbu'?1.4:k==='eel'?1.7:k==='bichir'?1.9:k==='arapaima'||k==='gar'?3:2.4)*(m.len/s/24));gl.uniform1f(U.uLen,m.len/s);gl.uniform1f(U.uHead,m.x1);gl.uniform1f(U.uRipple,k==='ray'?(foot?3.2*amp:3.2):0);const c=[m.cx,foot?m.y0:m.cy];part(meshOf(m),[0,1,2].map(i=>o[i]-(B[i]*c[0]+B[3+i]*c[1])*s),B,s)};
 return{gl,solid,soft,Mesh,cubes,part,animal}}
/* what is behind the glass, in dark and in light mode */
const ROOM=['#3f3546','#dfe1e6'];
/* the bed: top, front edge, side edge, how coarse it looks, how much the current has rippled it */
const BEDS=[{name:'River gravel',top:'#bda283',front:'#7b675c',side:'#6b594f',grit:1,ripple:0},{name:'Fine sand',top:'#e4d2aa',front:'#b8a27f',side:'#a08b6b',grit:.3,ripple:.055},{name:'Volcanic sand',top:'#3e3c45',front:'#2b2a31',side:'#242329',grit:.75,ripple:.09}];
/* ---------- the moving tank ---------- */
function tank(cv,opt){const K=kit(cv);if(!K)return null;const{gl,solid,soft,Mesh,cubes,part,animal}=K;let raf=0,light=false,grit=1,T=null,S=null,scenery=null,box=null,bubbles=[],calm=[8,3],run=false,time=0,last=0,follow=null,moved=false,spot=null;
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let big=1; /* the view closes in on smaller tanks, so they fill the screen too */
 const HOME={yaw:Math.PI/4,tilt:Math.PI/6,zoom:1,x:0,y:58,z:0},cam={...HOME},aim={...HOME};
 function load(scene,sim,sand=0){const bed=BEDS[sand]||BEDS[0];grit=bed.grit;T=scene;S=sim;big=(T.L+T.W)/320;if(big<1)big=Math.pow(big,.82); /* the small ones still look a little smaller */HOME.y=.58*T.H;aim.y=cam.y=HOME.y;follow=null;spot=null;if(scenery){scenery.free();box.free()}const sc=Mesh();cubes(sc,T.vox);scenery=sc.done();
  const{L,W,H,WATER,ground}=T,x=L/2,z=W/2,b=Mesh(),tone=hex(bed.top),lit=(a,c)=>{const nx=-(ground(a+1.5,c)-ground(a-1.5,c))/3,nz=-(ground(a,c+1.5)-ground(a,c-1.5))/3,n=Math.hypot(nx,1,nz),l=.62+.42*Math.max(0,(nx*.35+1*.75+nz*.56)/n);const wave=1+bed.ripple*Math.sin(a*.2+c*.62+2.2*Math.sin(a*.045+c*.03));return tone.map(v=>v*l*wave)};
  for(let a=-x;a<x;a+=2)for(let c=-z;c<z;c+=2)b.quad([[a,c+2],[a+2,c+2],[a+2,c],[a,c]].map(([p,q])=>[p,ground(p,q),q]),[[a,c+2],[a+2,c+2],[a+2,c],[a,c]].map(([p,q])=>lit(p,q)),7);
  const soil=hex(bed.front),dark=hex(bed.side),side=(p,q,c)=>b.quad([[p[0],0,p[1]],[q[0],0,q[1]],[q[0],ground(...q),q[1]],[p[0],ground(...p),p[1]]],c,8);
  for(let a=-x;a<x;a+=2){side([a,z],[a+2,z],soil);side([a+2,-z],[a,-z],soil)}for(let c=-z;c<z;c+=2){side([x,c+2],[x,c],dark);side([-x,c],[-x,c+2],dark)}
  const beam=(p,q,r,c)=>{const lo=p.map((v,i)=>Math.min(v,q[i])-r),hi=p.map((v,i)=>Math.max(v,q[i])+r);for(let k=0;k<6;k++)b.quad(QUAD[k].map(t=>t.map((v,i)=>v<0?lo[i]:hi[i])),hex(c),6)};
  const g='#c2ccc8',e=.5;for(const y of[0,H]){beam([-x,y,z],[x,y,z],e,g);beam([-x,y,-z],[x,y,-z],e,g);beam([x,y,-z],[x,y,z],e,g);beam([-x,y,-z],[-x,y,z],e,g)}for(const a of[-x,x])for(const c of[-z,z])beam([a,0,c],[a,H,c],e,g);
  const t='#b4d8d0',w=.24;beam([-x,WATER,z],[x,WATER,z],w,t);beam([-x,WATER,-z],[x,WATER,-z],w,t);beam([x,WATER,-z],[x,WATER,z],w,t);beam([-x,WATER,-z],[-x,WATER,z],w,t);box=b.done();
  calm=[[4,1],[6,2],[8,3],[11,4],[14,5]][Math.max(0,Scene.SIZES.findIndex(q=>q.L===L))];bubbles=[...Array(calm[0])].map(()=>({x:(Math.random()-.5)*160*T.L/204,z:(Math.random()-.5)*80*T.W/116,y:20+Math.random()*(T.WATER-26),r:.5+Math.random()*1.1,v:1.8+Math.random()*2}))}
 const vao=gl.createVertexArray(),vb=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);[[0,3,0],[1,2,12],[2,4,20]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,36,o)});gl.bindVertexArray(null);
 const q6=(D,p,uv,c)=>{for(const i of[0,1,2,0,2,3])D.push(...p[i],...uv[i],...c)},UV=[[-1,-1],[1,-1],[1,1],[-1,1]],far=[[9,9],[9,9],[9,9],[9,9]];
 const axes=()=>{const s=Math.sin(cam.yaw),c=Math.cos(cam.yaw),a=Math.sin(cam.tilt),b=Math.cos(cam.tilt);return{r:[c,0,-s],u:[-a*s,b,-a*c],b:[b*s,a,b*c]}};
 let wide=false;
 let scale=1;const box2=()=>{const w=cv.clientWidth||1,h=cv.clientHeight||1,i=opt.insets?opt.insets():{t:0,b:0};return{w,h,...i}};
 function matrix(){const{r,u,b}=axes(),A=box2();if(wide){const c=Math.abs(Math.cos(cam.yaw)),q=Math.abs(Math.sin(cam.yaw)),e=Math.sin(cam.tilt);scale=Math.min(A.w/((T.L*c+T.W*q)*1.04),A.h/((T.H*1.36)*Math.cos(cam.tilt)+(T.L*q+T.W*c)*e*1.04))}else scale=Math.min(A.w/232,(A.h-A.t-A.b)/246)/big*cam.zoom;const sx=2*scale/A.w,sy=2*scale/A.h,oy=(A.b-A.t)/A.h,c=[cam.x,cam.y,cam.z],d=v=>v[0]*c[0]+v[1]*c[1]+v[2]*c[2],k=1/800/Math.max(1,big);return new Float32Array([r[0]*sx,u[0]*sy,-b[0]*k,0,r[1]*sx,u[1]*sy,-b[1]*k,0,r[2]*sx,u[2]*sy,-b[2]*k,0,-d(r)*sx,-d(u)*sy+oy,d(b)*k,1])}
 const I3=[1,0,0,0,1,0,0,0,1];
 function draw(){if(!T)return;const dpr=Math.min(devicePixelRatio||1,2),pw=Math.round(cv.clientWidth*dpr),ph=Math.round(cv.clientHeight*dpr);if(!pw||!ph)return;if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
  const{L,W,WATER,ground}=T,x=L/2,z=W/2,V=matrix(),U=solid.u;gl.viewport(0,0,pw,ph);gl.clearColor(...hex(ROOM[+light]).map(v=>v/255),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);gl.useProgram(solid.p);gl.uniform1f(U.uT,time);gl.uniform1f(U.uGrit,grit);gl.uniform3fv(U.uInk,light?[.52,.56,.55]:[1,1,1]);gl.uniformMatrix4fv(U.uV,false,V);
  gl.uniform1f(U.uPlant,1);part(scenery,[0,0,0],I3,1);gl.uniform1f(U.uPlant,0);gl.uniform1f(U.uAmp,0);gl.uniform1f(U.uRipple,0);part(box,[0,0,0],I3,1);
  for(const f of S.all){const B=S.basis(f);animal(f.m,[f.x,f.y,f.z],[...B[0],...B[1],...B[2]],f.ph*2.1,f.amp,!!f.p,f.step,f.fold)}
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.useProgram(soft.p);gl.uniformMatrix4fv(soft.u.uV,false,V);gl.uniform1f(soft.u.uT,time);gl.uniform1f(soft.u.uRings,calm[1]);gl.uniform2f(soft.u.uHalf,T.L*.343,T.W*.31);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);
  const go=(D,k)=>{if(!D.length)return;gl.uniform1f(soft.u.uKind,k);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(D),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,D.length/9)};
  let D=[];for(const f of S.all){if(f.p&&!f.ray||f.ray&&f.Y[1]<.8)continue;const c=Math.cos(f.yaw),s=Math.sin(f.yaw),a=f.m.len*.42,b=Math.max(f.m.hw,f.m.zw*.8)*1.05,al=.34-.22*(f.y-ground(f.x,f.z))/70;if(al>.05)q6(D,UV.map(([u,v])=>{const p=f.x+c*a*u-s*b*v,q=f.z+s*a*u+c*b*v;return[p,T.floor(p,q)+.3,q]}),UV,[.22,.15,.14,al])}go(D,1);
  D=[];const t=light?[.16,.56,.68]:[.32,.72,.74],foam=light?[.1,.5,.55]:[.53,.95,.86];for(let a=-x;a<x;a+=12)q6(D,[[a,ground(a,z),z-.1],[a+12,ground(a+12,z),z-.1],[a+12,WATER,z-.1],[a,WATER,z-.1]],far,[...t,.07]);for(let c=-z;c<z-1;c+=W/10)q6(D,[[x-.1,ground(x,c),c],[x-.1,ground(x,c+W/10),c+W/10],[x-.1,WATER,c+W/10],[x-.1,WATER,c]],far,[...t,.1]);q6(D,[[-x,WATER,z],[x,WATER,z],[x,WATER,-z],[-x,WATER,-z]],[[0,0],[0,0],[0,0],[0,0]],[...foam,.08]);go(D,0);
  D=[];const{r,u}=axes();for(const b of bubbles)q6(D,UV.map(([s,v])=>[b.x+(r[0]*s+u[0]*v)*b.r,b.y+(r[1]*s+u[1]*v)*b.r,b.z+(r[2]*s+u[2]*v)*b.r]),UV,[...foam,.6]);go(D,2)}
 function frame(now){if(!run)return;const dt=Math.max(0,Math.min(.05,(now-last)/1000||0)); /* never backwards: the first frame can be stamped before start() */last=now;if(!document.hidden&&T){if(!still){time+=dt;S.step(dt);if(wide)aim.yaw=.3+.16*Math.sin(time*.035);for(const b of bubbles){b.y+=b.v*dt;b.x+=Math.sin(time*2+b.z)*dt*.6;if(b.y>T.WATER-b.r){b.x=(Math.random()-.5)*160*T.L/204;b.z=(Math.random()-.5)*80*T.W/116;b.y=T.ground(b.x,b.z)+1}}}if(follow){aim.x=follow.x;aim.y=follow.y;aim.z=follow.z}const k=still?1:1-Math.exp(-dt*5);for(const q in cam)cam[q]+=(aim[q]-cam[q])*k;draw()}raf=requestAnimationFrame(frame)}
 /* what is under a tap: an animal first, then whichever plant, stone or wood the line of sight meets */
 function pick(px,py){const V=matrix(),A=box2(),at=p=>[(V[0]*p[0]+V[4]*p[1]+V[8]*p[2]+V[12]+1)/2*A.w,(1-(V[1]*p[0]+V[5]*p[1]+V[9]*p[2]+V[13]))/2*A.h];let best=null,bd=1;for(const f of S.all){const[a,b]=at([f.x,f.y,f.z]),d=Math.hypot(a-px,b-py)/Math.max(17,f.m.len*.55*scale);if(d<bd){bd=d;best=f}}if(best)return{animal:best};
  const{r,u,b}=axes(),sx=(px-A.w/2)/scale,sy=-(py-A.h/2-(A.t-A.b)/2)/scale,o=[0,1,2].map(i=>[cam.x,cam.y,cam.z][i]+r[i]*sx+u[i]*sy);for(let t=220*Math.max(1,big);t>-220*Math.max(1,big);t-=.5){const p=o.map((v,i)=>v+b[i]*t),q=p.map(Math.round);for(const d of[0,1,-1]){const c=T.map.get(Scene.key(q[0]+d,q[1],q[2]));if(c&&T.PLANTS[c[5]])return{plant:c[5],at:p}}if(Math.abs(p[0])<T.L/2&&Math.abs(p[2])<T.W/2&&p[1]<T.ground(p[0],p[2]))break}return null}
 function select(s){spot=s;follow=s&&s.animal||null;if(follow)aim.zoom=Math.max(aim.zoom,Math.min(6.5*Math.max(1,big),48/follow.m.len*big));else if(s&&s.plant){aim.zoom=Math.max(aim.zoom,2*Math.max(1,big));[aim.x,aim.y,aim.z]=s.at}opt.onSelect&&opt.onSelect(s)}
 function reset(){Object.assign(aim,HOME);aim.yaw=HOME.yaw+Math.round((cam.yaw-HOME.yaw)/6.2832)*6.2832;moved=false;select(null)}
 const pts=new Map();let gap=0,down=null,mid=null;const pos=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]},chg=()=>opt.onMove&&opt.onMove(api.away());
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,pos(e));down=pts.size===1?pos(e):null;gap=0;mid=null};
 cv.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p)return;const n=pos(e);if(pts.size===1){if(down&&Math.hypot(n[0]-down[0],n[1]-down[1])<7)return;down=null;aim.yaw-=(n[0]-p[0])*.008;aim.tilt=Math.max(.06,Math.min(1.2,aim.tilt+(n[1]-p[1])*.006));cam.yaw=aim.yaw;cam.tilt=aim.tilt;moved=true;chg()}pts.set(e.pointerId,n);
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(gap){aim.zoom=Math.max(.8,Math.min(9*Math.max(1,big),aim.zoom*d/gap));cam.zoom=aim.zoom;if(!follow&&mid){const{r,u}=axes(),dx=(mid[0]-m[0])/scale,dy=(m[1]-mid[1])/scale;['x','y','z'].forEach((k,i)=>{aim[k]=Math.max(i===1?0:-105*big,Math.min(105*big,aim[k]+r[i]*dx+u[i]*dy));cam[k]=aim[k]})}}gap=d;mid=m;moved=true;chg()}};
 cv.onpointerup=cv.onpointercancel=e=>{pts.delete(e.pointerId);gap=0;if(down&&e.type==='pointerup'){const s=pick(...down);if(s)select(s);else if(spot)reset()}down=null};
 cv.onwheel=e=>{e.preventDefault();aim.zoom=Math.max(.8,Math.min(9*Math.max(1,big),aim.zoom*Math.exp(-e.deltaY*.0012)));chg()};
 function study(on){wide=on;follow=null;spot=null;Object.assign(aim,HOME);if(on)Object.assign(aim,{yaw:.3,tilt:.2,y:T?T.H*.63:58});Object.assign(cam,aim);cv.style.pointerEvents=on?'none':''}
 /* other animals in the same tank */
 function swap(sim){S=sim;follow=null;spot=null}
 const api={load,swap,light(on){light=on},study,select,reset,cam,aim,pick,away:()=>!!(spot||Math.abs(aim.zoom-1)>.05||moved),start(){if(run)return;run=true;last=performance.now();raf=requestAnimationFrame(frame)},stop(){run=false;cancelAnimationFrame(raf)},get sim(){return S},get scene(){return T},draw};return api}
/* ---------- still pictures for the shop and species pages ---------- */
let studio=null;
function thumb(m,out,a=.45,light=false){if(studio&&studio.k&&studio.k.gl.isContextLost())studio=null;if(!studio){const c=document.createElement('canvas');c.width=320;c.height=220;c.keep=1;studio={c,k:kit(c)}}const{c,k}=studio;if(!k)return;const{gl,solid,animal}=k,U=solid.u,w=out.width/2,h=out.height/2;if(c.width!==out.width||c.height!==out.height){c.width=out.width;c.height=out.height}
 gl.viewport(0,0,c.width,c.height);const bg=opt=>hex(opt).map(v=>v/255);gl.clearColor(...bg(ROOM[+light]),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(solid.p);gl.uniform1f(U.uPlant,-1);gl.uniform3f(U.uInk,1,1,1);gl.uniform1f(U.uT,0);
 const s=Math.min(w*.86/m.len,h*.86/(m.hh*2),h*.9/(m.zw*1.5+m.hh)),e=m.id==='ray'?.62:m.id==='pleco'||m.id==='stick'||m.id==='axolotl'||m.id==='crayfish'||m.id==='crab'||m.id==='bichir'?.42:.22,se=Math.sin(e),ce=Math.cos(e),C=Math.cos(a),q=Math.sin(a),sx=2*s/w,sy=2*s/h;gl.uniformMatrix4fv(U.uV,false,new Float32Array([-sx,0,0,0,0,ce*sy,-se/90,0,0,-se*sy,-ce/90,0,0,0,0,1]));
 animal(m,[0,0,0],[C,0,q,0,1,0,-q,0,C],1,.5,false);out.getContext('2d').drawImage(c,0,0)}
return{tank,thumb,BEDS,ROOM};
})();
