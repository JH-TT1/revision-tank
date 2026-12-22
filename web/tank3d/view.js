/* WebGL2 drawing: one shader for solid cubes, one for water, shadows and bubbles. */
{
const T=Scene,{L,W,H,SAND,WATER}=T,cv=document.getElementById('c'),gl=cv.getContext('webgl2',{antialias:true,alpha:false});
if(!gl){document.getElementById('msg').textContent='This browser cannot draw 3D graphics. Try opening the page in Chrome.';throw Error('webgl2')}
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};
const solid=prog(`layout(location=0)in vec3 aP;layout(location=1)in vec4 aC;layout(location=2)in float aW;
uniform mat4 uV;uniform mat3 uB;uniform vec3 uO;uniform float uS,uT,uPh,uAmp,uLen,uHead,uRipple,uPlant;out vec3 vC;out vec3 vP;flat out float vK;
const vec3 N[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
void main(){vec3 p=aP;int k=int(aC.a*255.+.5);
 if(uPlant>.5){float a=uT*.75+p.x*.045+p.z*.06;p.x+=aW*sin(a);p.z+=aW*.6*sin(a*.83+1.7);}
 else{float t=clamp((uHead-p.x)/uLen,0.,1.);p.z+=uAmp*t*t*sin(uPh-(uHead-p.x)/uLen*3.6);if(uRipple>0.)p.y+=uRipple*aW*(.5+.5*sin(uPh*1.1+p.x*.33));else if(aW>9.)p.x+=(aW-10.)*1.15*sin(uPh*2.1+p.x*1.35+(p.z>0.?0.:2.6));else p.z+=aW*sin(uPh*1.7)*1.6;}
 vec3 w=uO+uB*(p*uS);vP=w;vK=float(k);float l=1.;if(k<6){vec3 n=uB*N[k];l=.68+.44*max(0.,dot(n,normalize(vec3(.2,.8,.6))));if(uPlant>-.5)l*=mix(.93,1.05,smoothstep(${SAND}.,${WATER}.,w.y));}
 vC=aC.rgb*l;gl_Position=uV*vec4(w,1);}`,
`in vec3 vC;in vec3 vP;flat in float vK;out vec4 o;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){vec3 c=vC;if(vK>6.5){vec2 q=vK>7.5?floor(vec2(vP.x-vP.z,vP.y)):floor(vP.xz);float r=h(q);c*=r>.965?.62:r>.92?1.16:r>.86?.9:1.;c*=.985+.03*h(q+3.);}o=vec4(c,1);}`);
const soft=prog(`layout(location=0)in vec3 aP;layout(location=1)in vec2 aQ;layout(location=2)in vec4 aC;uniform mat4 uV;out vec2 q;out vec4 c;out vec3 w;void main(){q=aQ;c=aC;w=aP;gl_Position=uV*vec4(aP,1);}`,
`in vec2 q;in vec4 c;in vec3 w;uniform float uT,uKind;out vec4 o;void main(){vec4 k=c;
 if(uKind>1.5){float d=length(q);if(d>1.||d<.62)k.a=0.;if(q.x<-.2&&q.y>.2&&d<.62&&d>.3)k.a=c.a*.8;}
 else if(uKind>.5){if(dot(q,q)>1.)discard;}
 else if(c.a<.2&&q.x<9.){vec2 g=floor(w.xz)+.5;float a=0.;for(int i=0;i<5;i++){float f=float(i);vec2 e=vec2(sin(f*2.4+1.)*54.,cos(f*3.7)*30.);float d=length((g-e)*vec2(1.,1.)),r=mod(uT*2.2+f*5.,17.);float ring=step(abs(d-r),.55)+step(abs(d-r*.55),.5);float dash=step(.45,fract(atan(g.y-e.y,g.x-e.x)*(2.+f)+f));a=max(a,ring*dash*(1.-r/17.));}k.a=max(k.a,a*.75);}
 if(k.a<.01)discard;o=k;}`);
const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
const DIR=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],
 QUAD=DIR.map(([x,y,z])=>{const n=[x,y,z],a=x?[0,1,0]:y?[0,0,1]:[1,0,0],b=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]];return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[0,1,2].map(i=>(n[i]+a[i]*s+b[i]*t)/2))});
function Mesh(){const P=[],C=[],F=[],I=[];return{quad(ps,c,k,ws){const b=P.length/3;ps.forEach((p,i)=>{P.push(...p);C.push(c[0],c[1],c[2],k);F.push(ws?ws[i]:0)});I.push(b,b+1,b+2,b,b+2,b+3)},
 done(){const v=gl.createVertexArray();gl.bindVertexArray(v);const buf=(d,l,n,t,norm)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,norm,0,0)};buf(new Float32Array(P),0,3,gl.FLOAT,false);buf(new Uint8Array(C),1,4,gl.UNSIGNED_BYTE,true);buf(new Float32Array(F),2,1,gl.FLOAT,false);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);return{v,n:I.length}}}}
function cubes(m,vox,off,weight){const K=new Set(vox.map(v=>v[0]+','+v[1]+','+v[2]));for(const v of vox){const j=.955+Models.hash(v[0]+7,v[1]+3,v[2]+5)*.09,c=hex(v[3]).map(q=>Math.min(255,q*j));
 for(let k=0;k<6;k++){const d=DIR[k];if(K.has((v[0]+d[0])+','+(v[1]+d[1])+','+(v[2]+d[2])))continue;const ps=QUAD[k].map(q=>[v[0]+q[0]-off[0],v[1]+q[1]-off[1],v[2]+q[2]]);m.quad(ps,c,k,ps.map(p=>weight(v,p)))}}}
/* scenery */
const sc=Mesh();cubes(sc,T.vox,[0,0],(v,p)=>v[4]?v[4]:0);const scenery=sc.done();
const bx=Mesh(),x=L/2,z=W/2,sand=hex('#b79c7e'),soil=hex('#7b675c'),soil2=hex('#6b594f');
bx.quad([[-x,SAND-.5,z],[x,SAND-.5,z],[x,SAND-.5,-z],[-x,SAND-.5,-z]],sand,7);bx.quad([[-x,0,z],[x,0,z],[x,SAND-.5,z],[-x,SAND-.5,z]],soil,8);bx.quad([[x,0,z],[x,0,-z],[x,SAND-.5,-z],[x,SAND-.5,z]],soil2,8);bx.quad([[-x,0,-z],[-x,0,z],[-x,SAND-.5,z],[-x,SAND-.5,-z]],soil2,8);bx.quad([[x,0,-z],[-x,0,-z],[-x,SAND-.5,-z],[x,SAND-.5,-z]],soil,8);
const beam=(a,b,r,c)=>{const lo=a.map((v,i)=>Math.min(v,b[i])-r),hi=a.map((v,i)=>Math.max(v,b[i])+r);for(let k=0;k<6;k++)bx.quad(QUAD[k].map(q=>q.map((v,i)=>v<0?lo[i]:hi[i])),hex(c),6)};
const g='#8fc7ff',e=.42;for(const y of[0,H]){beam([-x,y,z],[x,y,z],e,g);beam([-x,y,-z],[x,y,-z],e,g);beam([x,y,-z],[x,y,z],e,g);beam([-x,y,-z],[-x,y,z],e,g)}for(const a of[-x,x])for(const b of[-z,z])beam([a,0,b],[a,H,b],e,g);
const w=.2,tl='#86f2da';beam([-x,WATER,z],[x,WATER,z],w,tl);beam([-x,WATER,-z],[x,WATER,-z],w,tl);beam([x,WATER,-z],[x,WATER,z],w,tl);beam([-x,WATER,-z],[-x,WATER,z],w,tl);const boxm=bx.done();
/* animals */
const mesh=new Map(),forms=[];for(const k in Models.out)for(const m of Models.out[k].all){const a=Mesh();cubes(a,m.vox,[0,0],(v)=>v[4]);mesh.set(m,a.done());forms.push(m);const n={};for(const v of m.vox)n[v[3]]=(n[v[3]]||0)+1;m.main=Object.keys(n).sort((p,q)=>n[q]-n[p])[0]}
/* water, shadows, bubbles are rebuilt each frame */
const sv=gl.createVertexArray(),sb=gl.createBuffer();gl.bindVertexArray(sv);gl.bindBuffer(gl.ARRAY_BUFFER,sb);[[0,3,0],[1,2,12],[2,4,20]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,36,o)});gl.bindVertexArray(null);
const q6=(D,p,uv,c)=>{for(const i of[0,1,2,0,2,3])D.push(...p[i],...uv[i],...c)},UV=[[-1,-1],[1,-1],[1,1],[-1,1]],far=[[9,9],[9,9],[9,9],[9,9]];
const bubbles=[...Array(16)].map(()=>({x:(Math.random()-.5)*134,z:(Math.random()-.5)*60+8,y:SAND+Math.random()*58,r:.5+Math.random()*1.3,v:3+Math.random()*4}));
/* camera */
const HOME={yaw:Math.PI/4,tilt:Math.PI/6,zoom:1,x:0,y:55,z:0},cam={...HOME},aim={...HOME};let follow=null,lineup=false,moved=false;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;let time=0;
const axes=()=>{const s=Math.sin(cam.yaw),c=Math.cos(cam.yaw),a=Math.sin(cam.tilt),b=Math.cos(cam.tilt);return{r:[c,0,-s],u:[-a*s,b,-a*c],b:[b*s,a,b*c]}};
let aspect=1,scale=1;
const area=()=>{const t=document.getElementById('top').offsetHeight,b=document.getElementById('dock').offsetHeight;return{t,b,w:innerWidth,h:innerHeight-t-b}};
function view(){const{r,u,b}=axes(),A=area();scale=Math.min(A.w/192,A.h/204)*cam.zoom;const sx=2*scale/innerWidth,sy=2*scale/innerHeight,oy=(A.b-A.t)/innerHeight,c=[cam.x,cam.y,cam.z],d=v=>v[0]*c[0]+v[1]*c[1]+v[2]*c[2],k=1/600;
 return new Float32Array([r[0]*sx,u[0]*sy,-b[0]*k,0,r[1]*sx,u[1]*sy,-b[1]*k,0,r[2]*sx,u[2]*sy,-b[2]*k,0,-d(r)*sx,-d(u)*sy+oy,d(b)*k,1])}
const project=(V,p)=>[(V[0]*p[0]+V[4]*p[1]+V[8]*p[2]+V[12]+1)/2*innerWidth,(1-(V[1]*p[0]+V[5]*p[1]+V[9]*p[2]+V[13]))/2*innerHeight];
const I3=[1,0,0,0,1,0,0,0,1];
function part(m,o,B,s){const U=solid.u;gl.uniform3fv(U.uO,o);gl.uniformMatrix3fv(U.uB,false,B);gl.uniform1f(U.uS,s);gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)}
function animal(m,o,B,s,ph,amp,fromFoot){const k=m.id,U=solid.u,stiff=k==='ray'||k==='snail'||k==='shrimp';gl.uniform1f(U.uPh,ph);gl.uniform1f(U.uAmp,stiff?0:amp*(k==='axolotl'?3.4:k==='pleco'?2:k==='puffer'?1.4:2.4)*(m.len/m.s/24));gl.uniform1f(U.uLen,m.len/m.s);gl.uniform1f(U.uHead,m.x1);gl.uniform1f(U.uRipple,k==='ray'?3.2:0);
 const c=[m.cx,fromFoot?m.y0:m.cy,0],q=[0,1,2].map(i=>o[i]-(B[i]*c[0]+B[3+i]*c[1])*s);part(mesh.get(m),q,B,s)}
function draw(){const dpr=Math.min(devicePixelRatio||1,2),pw=Math.round(innerWidth*dpr),ph=Math.round(innerHeight*dpr);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
 gl.viewport(0,0,pw,ph);gl.clearColor(63/255,53/255,70/255,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);
 gl.useProgram(solid.p);gl.uniform1f(solid.u.uT,time);
 if(lineup){sheet();return}
 const V=view();gl.uniformMatrix4fv(solid.u.uV,false,V);
 gl.uniform1f(solid.u.uPlant,1);part(scenery,[0,0,0],I3,1);gl.uniform1f(solid.u.uPlant,0);gl.uniform1f(solid.u.uAmp,0);gl.uniform1f(solid.u.uRipple,0);part(boxm,[0,0,0],I3,1);
 for(const f of Sim.all){const B=Sim.basis(f);animal(f.m,[f.x,f.y,f.z],[...B[0],...B[1],...B[2]],f.m.s,f.ph*2.1,f.amp,!!f.p)}
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.useProgram(soft.p);gl.uniformMatrix4fv(soft.u.uV,false,V);gl.uniform1f(soft.u.uT,time);gl.bindVertexArray(sv);gl.bindBuffer(gl.ARRAY_BUFFER,sb);
 const go=(D,k)=>{gl.uniform1f(soft.u.uKind,k);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(D),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,D.length/9)};
 let D=[];for(const f of Sim.all){if(f.p&&!f.ray||f.y>WATER-2||f.ray&&f.X[1]*f.X[1]+f.Y[2]*f.Y[2]>.35)continue;const c=Math.cos(f.yaw),s=Math.sin(f.yaw),a=f.m.len*.42,b=Math.max(f.m.hw,f.m.zw*.8)*1.05,y=SAND-.35,al=.34-.2*(f.y-SAND)/(WATER-SAND);q6(D,UV.map(([u,v])=>[f.x+c*a*u-s*b*v,y,f.z+s*a*u+c*b*v]),UV,[.22,.15,.14,al])}go(D,1);
 D=[];const t=[.32,.72,.74];q6(D,[[-x,SAND,z-.1],[x,SAND,z-.1],[x,WATER,z-.1],[-x,WATER,z-.1]],far,[...t,.07]);q6(D,[[x-.1,SAND,z],[x-.1,SAND,-z],[x-.1,WATER,-z],[x-.1,WATER,z]],far,[...t,.1]);q6(D,[[-x,WATER,z],[x,WATER,z],[x,WATER,-z],[-x,WATER,-z]],[[0,0],[0,0],[0,0],[0,0]],[.53,.95,.86,.09]);go(D,0);
 D=[];const{r,u}=axes();for(const b of bubbles)q6(D,UV.map(([s,v])=>[b.x+(r[0]*s+u[0]*v)*b.r,b.y+(r[1]*s+u[1]*v)*b.r,b.z+(r[2]*s+u[2]*v)*b.r]),UV,[.53,.95,.86,.85]);go(D,2)}
/* species sheet: each one turning slowly, sized to fit its cell */

function sheet(){gl.uniform1f(solid.u.uPlant,-1);const dpr=cv.width/innerWidth;gl.enable(gl.SCISSOR_TEST);const top=document.getElementById('top').getBoundingClientRect().bottom;document.querySelectorAll('#sheet button').forEach((el,i)=>{const b=el.getBoundingClientRect(),h=b.height-42;if(b.bottom<top||b.top>innerHeight)return;
  const m=forms[i],k=m.id,s=Math.min(b.width*.84/m.len,h*.86/(m.hh*2),h*.9/(m.zw*1.5+m.hh)),a=still?.5:.3+Math.sin(time*.5+i)*.6,c=Math.cos(a),q=Math.sin(a),e=k==='ray'?.62:k==='pleco'||k==='axolotl'?.42:.22,se=Math.sin(e),ce=Math.cos(e);
  gl.viewport(b.left*dpr,(innerHeight-b.top-h)*dpr,b.width*dpr,h*dpr);const y0=Math.max(0,innerHeight-b.top-h),y1=innerHeight-Math.max(b.top,top);gl.scissor(b.left*dpr,y0*dpr,b.width*dpr,Math.max(0,y1-y0)*dpr);
  const sx=2*s/b.width,sy=2*s/h;gl.uniformMatrix4fv(solid.u.uV,false,new Float32Array([-sx,0,0,0,0,ce*sy,-se/90,0,0,-se*sy,-ce/90,0,0,0,0,1]));
  animal(m,[0,0,0],[c,0,q,0,1,0,q,0,-c].map((v,j)=>j>5?-v:v),m.s,time*5+i,.8,false)});gl.disable(gl.SCISSOR_TEST)}
let last=0;function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;if(!document.hidden&&!still){time+=dt;if(!lineup)Sim.step(dt);for(const b of bubbles){b.y+=b.v*dt;b.x+=Math.sin(time*2+b.z)*dt*.6;if(b.y>WATER-b.r){b.y=SAND+1;b.x=(Math.random()-.5)*134;b.z=(Math.random()-.5)*60+8}}}
 if(follow){aim.x=follow.x;aim.y=follow.y;aim.z=follow.z}const k=still?1:1-Math.exp(-dt*5);for(const q in cam)cam[q]+=(aim[q]-cam[q])*k;draw();requestAnimationFrame(frame)}
/* touch: drag to turn, pinch or scroll to zoom, tap an animal to follow it */
const pts=new Map();let gap=0,down=null;const info=document.getElementById('info'),reset=document.getElementById('reset');
const pickAt=(px,py)=>{const V=view();let best=null,bd=1e9;for(const f of Sim.all){const[a,b]=project(V,[f.x,f.y,f.z]),d=Math.hypot(a-px,b-py),r=Math.max(22,f.m.len*.55*scale);if(d<r&&d/r<bd){bd=d/r;best=f}}return best};
function select(f){follow=f;const m=f&&f.m;if(f){aim.zoom=Math.max(aim.zoom,Math.min(6.5,41/f.m.len));info.innerHTML='';const b=document.createElement('b'),i=document.createElement('i'),p=document.createElement('span');b.textContent=m.name;i.textContent=m.latin;p.textContent=m.form||m.does;info.append(b,i,p);const all=Models.out[f.kind].all;if(all.length>1){const d=document.createElement('div');d.className='sw';all.forEach(q=>{const w=document.createElement('button');w.style.setProperty('--c',q.main);w.setAttribute('aria-label',q.form);w.setAttribute('aria-pressed',q===f.m);w.onclick=()=>{f.m=q;select(f)};d.append(w)});info.append(d)}}else info.innerHTML='<span>Drag to turn the tank, pinch to zoom, tap an animal to follow it.</span>';show()}
function show(){reset.hidden=!(follow||Math.abs(aim.zoom-1)>.05||moved)}
function home(){Object.assign(aim,HOME);aim.yaw=HOME.yaw+Math.round((cam.yaw-HOME.yaw)/6.2832)*6.2832;moved=false;select(null)}
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);down=pts.size===1?[e.clientX,e.clientY]:null;gap=0};
cv.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p)return;const n=[e.clientX,e.clientY];if(pts.size===1){if(down&&Math.hypot(n[0]-down[0],n[1]-down[1])<7)return;down=null;aim.yaw-=(n[0]-p[0])*.008;aim.tilt=Math.max(.06,Math.min(1.2,aim.tilt+(n[1]-p[1])*.006));cam.yaw=aim.yaw;cam.tilt=aim.tilt;moved=true;show()}pts.set(e.pointerId,n);
 if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap){aim.zoom=Math.max(.8,Math.min(9,aim.zoom*d/gap));cam.zoom=aim.zoom}gap=d;show()}};
cv.onpointerup=cv.onpointercancel=e=>{pts.delete(e.pointerId);gap=0;if(down&&e.type==='pointerup'){const f=pickAt(...down);if(f)select(f);else if(follow)home()}down=null};
cv.onwheel=e=>{e.preventDefault();aim.zoom=Math.max(.8,Math.min(9,aim.zoom*Math.exp(-e.deltaY*.0012)));show()};
reset.onclick=home;
const sheetEl=document.getElementById('sheet');sheetEl.innerHTML=forms.map((m,i)=>`<button data-i="${i}"><b>${m.form||m.name}</b><i>${m.form?m.name:m.latin}</i></button>`).join('');
const tabs=[...document.querySelectorAll('nav button')],tab=n=>{lineup=n===1;tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===n));sheetEl.hidden=!lineup;document.body.classList.toggle('list',lineup);if(!lineup)show();else reset.hidden=true};
tabs.forEach((b,i)=>b.onclick=()=>tab(i));sheetEl.querySelectorAll('button').forEach(b=>b.onclick=()=>{const m=forms[b.dataset.i],f=Sim.all.find(f=>f.m===m)||Sim.all.find(f=>f.kind===m.id);f.m=m;tab(0);select(f)});
select(null);tab(0);document.getElementById('msg').remove();requestAnimationFrame(frame);
window.demo={cam,aim,select,tab,Sim,draw,set:t=>{time=t}};
}
