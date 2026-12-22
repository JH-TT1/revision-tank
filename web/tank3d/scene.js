/* The Amazon tank: x along the long side, z across, y up. Everything solid is also listed as an obstacle. */
const Scene=(()=>{
const M=typeof Models!=='undefined'?Models:require('./models.js'),hash=M.hash;
const L=140,W=78,H=74,SAND=11,WATER=63;
let seed=11;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},rr=(a,b)=>a+(b-a)*R();
const V=new Map(),obstacles=[];
/* sway: how far a cube moves in the current, growing with height above its root */
const put=(x,y,z,c,sway=0)=>{x=Math.round(x);y=Math.round(y);z=Math.round(z);if(y<H+2&&(Math.abs(x)>L/2-2.5||Math.abs(z)>W/2-2.5)||y<SAND)return;V.set(x+','+y+','+z,[x,y,z,c,sway])};
const block=(x,z,r,y0,y1)=>obstacles.push({x,z,r,y0,y1});
const mix=(a,b,t)=>{t=Math.max(0,Math.min(1,t));const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const G=['#128063','#1fa678','#4fc35c','#8fdc62','#bff08c'];
const swayAt=(y,k=1)=>k*Math.pow(Math.max(0,y-SAND)/46,1.5)*2.6;
/* long strap leaves */
function straps(cx,cz,n,h0,h1,spread){for(let i=0;i<n;i++){const a=R()*6.28,h=rr(h0,h1),out=rr(.4,1)*spread,x0=cx+Math.cos(a)*rr(0,3),z0=cz+Math.sin(a)*rr(0,3),b=a+rr(-.5,.5),px=-Math.sin(b),pz=Math.cos(b),tone=rr(0,.35);
 for(let k=0;k<=h;k+=.5){const t=k/h,x=x0+Math.cos(b)*out*t*t,z=z0+Math.sin(b)*out*t*t,w=t<.08?0:t>.9?0:1;for(let j=-w;j<=w;j++)put(x+px*j,SAND+k,z+pz*j,mix(j?G[2]:G[1],j?G[4]:G[3],t*.75+tone),swayAt(SAND+k))}}}
/* a sword plant: broad leaves that rise, arch and droop */
function sword(cx,cz,n,h,reach,wide){for(let i=0;i<n;i++){const a=i/n*6.28+rr(-.25,.25),hh=h*(i%2?rr(.86,1):rr(.45,.62)),rc=reach*rr(.7,1),px=-Math.sin(a),pz=Math.cos(a),dark=rr(0,.5);
 for(let s=0;s<=1;s+=.5/(hh+rc)){const o=rc*Math.pow(s,1.5),y=SAND+hh*Math.sin(Math.min(1,s*1.08)*Math.PI*.58)/.98,w=s<.3?.4:wide*Math.pow(Math.sin(Math.PI*Math.min(1,(s-.3)/.7*.93+.07)),.7);
  for(let j=-w;j<=w;j+=.5)put(cx+Math.cos(a)*o+px*j,y,cz+Math.sin(a)*o+pz*j,Math.abs(j)<.5?mix(G[1],G[2],.5):mix('#0e6f5c',i%2?'#25b886':'#1b9d74',s*.9+dark*.4),swayAt(y,.8))}}}
/* a mound of round leaves */
function bush(cx,cz,r,h,n){for(let i=0;i<n;i++){const a=R()*6.28,q=Math.sqrt(R()),x=cx+Math.cos(a)*q*r,z=cz+Math.sin(a)*q*r,top=h*Math.sqrt(1-q*q*.82),y=SAND+top*rr(.45,1),lr=rr(2.2,3.8),tx=rr(-.35,.35),tz=rr(-.35,.35),t=(y-SAND)/h;
  for(let k=0;k<y-SAND;k+=1)if(i%3===0)put(x,SAND+k,z,G[1],swayAt(SAND+k,.6));
  for(let u=-lr;u<=lr;u++)for(let v=-lr;v<=lr;v++){const d=Math.hypot(u,v);if(d>lr)continue;put(x+u,y+u*tx+v*tz,z+v,d<1?G[4]:mix(G[1],G[3],t*.95+(d>lr-1?-.15:.12)+rr(-.06,.06)),swayAt(y,.6))}}}
/* stems that climb out of the water and open into leaves */
function stem(cx,cz,h,lean,leaves,size){let x=cx,z=cz;for(let k=0;k<=h;k+=.5){const t=k/h;x=cx+lean*t*t;put(x,SAND+k,z,mix(G[2],G[3],t),swayAt(SAND+k,.55))}
 for(let i=0;i<leaves;i++){const a=i/leaves*6.28+.4,up=leaves===2?.3:.55;for(let s=0;s<=1;s+=.3/size){const o=s*size*1.9,w=size*.36*Math.pow(Math.sin(Math.PI*Math.pow(s,1.25)),.8);for(let j=-w;j<=w;j+=.5)put(x+Math.cos(a)*o-Math.sin(a)*j,SAND+h+o*up-s*s*size*(leaves===2?.35:.7),z+Math.sin(a)*o+Math.cos(a)*j,Math.abs(j)<.4?G[2]:mix(G[3],G[4],.35+.65*s),swayAt(SAND+h,.55))}}}
/* fine grass */
for(let i=0;i<520;i++){const x=rr(-62,48),z=rr(-36,-9)+Math.max(0,(-x-20)*.12);if(x>30&&z>-18)continue;const h=rr(3,8.5),lx=rr(-1.6,1.6);for(let k=0;k<h;k+=.7)put(x+lx*(k/h)**2,SAND+k,z,mix(G[1],G[4],k/h*.8+rr(0,.15)),swayAt(SAND+k,2.2))}
bush(-49,-19,14,24,46);bush(-27,-24,12,31,46);bush(-53,3,10,17,26);bush(-9,-27,9,20,24);
sword(-37,-12,9,44,21,2.7);sword(9,-26,8,38,17,2.4);
straps(-61,24,11,30,46,5);straps(59,-29,13,30,47,6);
stem(-55,-28,80,-3,2,8);stem(-42,-31,76,2,2,7);stem(-24,-32,96,4,5,9);stem(-4,-33,86,5,4,11);stem(17,-33,70,4,2,7);
block(-49,-19,17,SAND,SAND+29);block(-27,-24,15,SAND,SAND+36);block(-53,3,13,SAND,SAND+22);block(-9,-27,12,SAND,SAND+25);
block(-37,-12,23,SAND,SAND+49);block(9,-26,19,SAND,SAND+43);block(-61,24,9.5,SAND,H);block(59,-29,10.5,SAND,H);
/* driftwood: a leaning trunk with one branch */
const trunk=t=>{const x=-24+56*t,y=SAND+3+13*t+3*Math.sin(t*3.14),z=4-9*t+2.5*Math.sin(t*5),r=4.6-1.7*t;return{x,y,z,r}};
const branch=t=>({x:8+13*t,y:SAND+13+21*t,z:-2-9*t,r:2.6-1.5*t});
const bark=['#6b4a35','#5a3d2c','#7d5940','#4c3326'];
for(const[f,n]of[[trunk,70],[branch,34]])for(let i=0;i<=n;i++){const c=f(i/n),q=Math.ceil(c.r);for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++)for(let e=-1;e<=1;e++)if(a*a+b*b<=c.r*c.r+.3)put(c.x+e*.5,c.y+a,c.z+b,a>c.r*.55&&hash(i>>2,b,5)>.62?'#5f8f4e':bark[Math.floor(hash(i>>2,Math.round(Math.atan2(a,b)*3),1)*4)])}
for(let i=0;i<=12;i++){const c=trunk(i/12);block(c.x,c.z,c.r+1.2,SAND,c.y+c.r+1)}
for(let i=1;i<=8;i++){const c=branch(i/8);block(c.x,c.z,c.r+1,SAND,c.y+c.r+1)}
/* smooth river stones */
const stones=[[45,-9,9,8,8],[55,1,5.4,4.4,5],[35.5,-13,5,5,5],[-41,17,4.6,3.6,4],[63,-9,4,3.4,4]];
stones.forEach(([cx,cz,a,h,b],n)=>{for(let x=-a;x<=a;x++)for(let y=0;y<=h;y++)for(let z=-b;z<=b;z++)if((x/a)**2+(y/h)**2+(z/b)**2<=1)put(cx+x,SAND+y,cz+z,mix(['#8a8791','#9a8f86','#77747f','#9a8f86','#8a8791'][n],'#c9c3c4',y/h*.45+hash(x+a|0,y,z+b|0)*.16));block(cx,cz,Math.max(a,b)+1,SAND,SAND+h+1)});
/* the climbing stems reach the surface, so fish steer round them too */
for(const[x,z,l]of[[-55,-28,-3],[-42,-31,2],[-24,-32,4],[-4,-33,5],[17,-33,4]])block(x+l*.5,z,2.4+Math.abs(l)*.4,SAND,H);
return{L,W,H,SAND,WATER,vox:[...V.values()],map:V,obstacles,trunk,branch,R};
})();
if(typeof module!=='undefined')module.exports=Scene;
