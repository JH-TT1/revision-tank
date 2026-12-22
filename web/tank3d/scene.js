/* The Amazon tank: x along the long side, z across, y up. */
const Scene=(()=>{
const M=typeof Models!=='undefined'?Models:require('./models.js'),hash=M.hash;
const L=168,W=94,H=85,SAND=11,WATER=73;
let seed=11;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},rr=(a,b)=>a+(b-a)*R();
const V=new Map();
/* sway: how far a cube moves in the current, growing with height above its root */
const put=(x,y,z,c,sway=0)=>{x=Math.round(x);y=Math.round(y);z=Math.round(z);if(y<H+2&&(Math.abs(x)>L/2-2.5||Math.abs(z)>W/2-2.5)||y<SAND)return;V.set(x+','+y+','+z,[x,y,z,c,sway])};
const mix=(a,b,t)=>{t=Math.max(0,Math.min(1,t));const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const G=['#128063','#1fa678','#4fc35c','#8fdc62','#bff08c'];
const swayAt=(y,k=1)=>k*Math.pow(Math.max(0,y-SAND)/54,1.5)*2.6;
/* long strap leaves */
function straps(cx,cz,n,h0,h1,spread){for(let i=0;i<n;i++){const a=R()*6.28,h=rr(h0,h1),out=rr(.4,1)*spread,x0=cx+Math.cos(a)*rr(0,3),z0=cz+Math.sin(a)*rr(0,3),b=a+rr(-.5,.5),px=-Math.sin(b),pz=Math.cos(b),tone=rr(0,.35);
 for(let k=0;k<=h;k+=.5){const t=k/h,x=x0+Math.cos(b)*out*t*t,z=z0+Math.sin(b)*out*t*t,w=t<.08?0:t>.9?0:1;for(let j=-w;j<=w;j++)put(x+px*j,SAND+k,z+pz*j,mix(j?G[2]:G[1],j?G[4]:G[3],t*.75+tone),swayAt(SAND+k))}}}
/* a sword plant: broad leaves that rise, arch and droop */
function sword(cx,cz,n,h,reach,wide,tone=['#0e6f5c','#25b886','#1b9d74','#38b56b']){for(let i=0;i<n;i++){const a=i/n*6.28+rr(-.25,.25),hh=h*(i%2?rr(.86,1):rr(.45,.62)),rc=reach*rr(.7,1),px=-Math.sin(a),pz=Math.cos(a),dark=rr(0,.5);
 for(let s=0;s<=1;s+=.5/(hh+rc)){const o=rc*Math.pow(s,1.5),y=SAND+hh*Math.sin(Math.min(1,s*1.08)*Math.PI*.58)/.98,w=s<.3?.4:wide*Math.pow(Math.sin(Math.PI*Math.min(1,(s-.3)/.7*.93+.07)),.7);
  for(let j=-w;j<=w;j+=.5)put(cx+Math.cos(a)*o+px*j,y,cz+Math.sin(a)*o+pz*j,Math.abs(j)<.5&&wide>1?tone[3]:mix(tone[0],i%2?tone[1]:tone[2],s*.9+dark*.4),swayAt(y,.8))}}}
/* a mound of round leaves */
function bush(cx,cz,r,h,n){for(let i=0;i<n;i++){const a=R()*6.28,q=Math.sqrt(R()),x=cx+Math.cos(a)*q*r,z=cz+Math.sin(a)*q*r,top=h*Math.sqrt(1-q*q*.82),y=SAND+top*rr(.45,1),lr=rr(2.2,3.8),tx=rr(-.35,.35),tz=rr(-.35,.35),t=(y-SAND)/h;
  for(let k=0;k<y-SAND;k+=1)if(i%3===0)put(x,SAND+k,z,G[1],swayAt(SAND+k,.6));
  for(let u=-lr;u<=lr;u++)for(let v=-lr;v<=lr;v++){const d=Math.hypot(u,v);if(d>lr)continue;put(x+u,y+u*tx+v*tz,z+v,d<1?G[4]:mix(G[1],G[3],t*.95+(d>lr-1?-.15:.12)+rr(-.06,.06)),swayAt(y,.6))}}}
/* stems that climb out of the water and open into leaves */
function stem(cx,cz,h,lean,leaves,size){let x=cx,z=cz;for(let k=0;k<=h;k+=.5){const t=k/h;x=cx+lean*t*t;put(x,SAND+k,z,mix(G[2],G[3],t),swayAt(SAND+k,.55))}
 for(let i=0;i<leaves;i++){const a=i/leaves*6.28+.4,up=leaves===2?.3:.55;for(let s=0;s<=1;s+=.3/size){const o=s*size*1.9,w=size*.36*Math.pow(Math.sin(Math.PI*Math.pow(s,1.25)),.8);for(let j=-w;j<=w;j+=.5)put(x+Math.cos(a)*o-Math.sin(a)*j,SAND+h+o*up-s*s*size*(leaves===2?.35:.7),z+Math.sin(a)*o+Math.cos(a)*j,Math.abs(j)<.4?G[2]:mix(G[3],G[4],.35+.65*s),swayAt(SAND+h,.55))}}}
/* red stem plants: upright stems with leaves in pairs, redder towards the light */
function redstem(cx,cz,n,h0,h1,spread,lo='#7c5a34',hi='#ff5a4e'){for(let i=0;i<n;i++){const a=R()*6.28,q=Math.sqrt(R())*spread,x0=cx+Math.cos(a)*q,z0=cz+Math.sin(a)*q,h=rr(h0,h1),lx=rr(-2,2);for(let k=0;k<=h;k++){const t=k/h,x=x0+lx*t*t;put(x,SAND+k,z0,mix(lo,hi,t*.7),swayAt(SAND+k,1.1));
  if(k%3===1){const u=k%6===1?[1,0]:[0,1],w=2.2+1.4*Math.sin(t*3);for(const g of[1,-1])for(let j=1;j<=w;j++)for(let e=-1;e<=1;e++)if(Math.abs(e)<1||j>1&&j<w-.6)put(x+u[0]*j*g+u[1]*e,SAND+k+(j>1?1:0),z0+u[1]*j*g+u[0]*e,mix(lo,hi,t*.85+j*.06+rr(-.08,.08)),swayAt(SAND+k,1.1))}}}}
/* cabomba: feathery whorls of fine needles */
function feather(cx,cz,n,h0,h1,spread){for(let i=0;i<n;i++){const a=R()*6.28,q=Math.sqrt(R())*spread,x0=cx+Math.cos(a)*q,z0=cz+Math.sin(a)*q,h=rr(h0,h1),lx=rr(-3,3);for(let k=0;k<=h;k++){const t=k/h,x=x0+lx*t*t,w=swayAt(SAND+k,1.3);put(x,SAND+k,z0,'#6fbf4a',w);
  if(k%4===2){const len=t>.88?1.6:3.4;for(let m=0;m<8;m++){const b=m/8*6.28+k;for(let j=1;j<=len;j++)put(x+Math.cos(b)*j,SAND+k+j*.45,z0+Math.sin(b)*j,mix('#58b04a','#c8f27e',j/len*.6+t*.35),w)}}}}}
/* fine grass */
for(let i=0;i<620;i++){const x=rr(-75,60),z=rr(-43,-11)+Math.max(0,(-x-24)*.12);if(x>36&&z>-22)continue;const h=rr(3,8.5),lx=rr(-1.6,1.6);for(let k=0;k<h;k+=.7)put(x+lx*(k/h)**2,SAND+k,z,mix(G[1],G[4],k/h*.8+rr(0,.15)),swayAt(SAND+k,2.2))}
bush(-59,-23,15,27,50);bush(-32,-31,13,36,50);bush(-65,5,10,18,26);bush(-9,-34,9,22,24);
sword(-44,-13,9,52,24,2.8);sword(14,-31,8,40,19,2.4,['#5b2f36','#a8574a','#8a4744','#d98a62']);
sword(-51,27,10,9,7,.8,['#3f9a45','#a6e06a','#7cc955','#a6e06a']);sword(63,-22,10,11,8,.8,['#3f9a45','#a6e06a','#7cc955','#a6e06a']);sword(3,-9,9,9,7,.8,['#3f9a45','#a6e06a','#7cc955','#a6e06a']);
straps(-74,30,12,36,56,6);straps(72,-36,13,36,57,6);
redstem(37,-37,11,20,36,6.5);redstem(-76,-12,7,16,27,4,'#6d6a38','#ff8a5c');
feather(54,-38,6,30,50,5);feather(-20,-41,5,34,52,5);
stem(-66,-34,92,-3,2,9);stem(-50,-38,88,2,2,8);stem(-29,-39,110,4,5,10);stem(-3,-40,99,5,4,12);stem(22,-40,83,4,2,8);
/* driftwood: a leaning trunk with one branch */
const trunk=t=>({x:-29+67*t,y:SAND+3.4+15*t+3.4*Math.sin(t*3.14),z:4-10*t+3*Math.sin(t*5),r:5.2-1.9*t});
const branch=t=>({x:10+16*t,y:SAND+16+25*t,z:-2-11*t,r:3-1.8*t});
const bark=['#6b4a35','#5a3d2c','#7d5940','#4c3326'];
for(const[f,n]of[[trunk,84],[branch,42]])for(let i=0;i<=n;i++){const c=f(i/n),q=Math.ceil(c.r);for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++)for(let e=-1;e<=1;e++)if(a*a+b*b<=c.r*c.r+.3)put(c.x+e*.5,c.y+a,c.z+b,a>c.r*.55&&hash(i>>2,b,5)>.62?'#5f8f4e':bark[Math.floor(hash(i>>2,Math.round(Math.atan2(a,b)*3),1)*4)])}
/* rounded granite, speckled */
const granite=(cx,cz,a,h,b,c)=>{for(let x=-a;x<=a;x++)for(let y=0;y<=h;y++)for(let z=-b;z<=b;z++)if((x/a)**2+(y/h)**2+(z/b)**2<=1){const q=hash(cx+x|0,y,cz+z|0);put(cx+x,SAND+y,cz+z,q>.9?'#5f5c66':q>.8?'#d6cfcb':mix(c,'#c9c3c4',y/h*.45+q*.12))}};
granite(56,-11,10,9,9,'#8a8791');granite(68,-1,6,5,5.4,'#9a8f86');granite(76,-14,4.6,4,4.6,'#77747f');
/* slate: thin dark slabs stacked unevenly */
[[0,0,11,6],[1.5,-.6,9.5,5.4],[-1,.5,9,5],[1,0,7,4.4],[-.6,.3,5,3.4]].forEach(([dx,dz,a,b],n)=>{for(let x=-a;x<=a;x++)for(let z=-b;z<=b;z++){if(Math.abs(x)/a+Math.abs(z)/b>1.62+hash(x,n,z)*.2)continue;for(let y=0;y<2;y++)put(46+dx+x,SAND+n*2+y,5+dz+z,y?mix('#4d5668','#7a869a',hash(x>>1,n,z>>1)):'#3a4152')}});
/* dragon stone: warm, craggy, full of holes */
for(let x=-10;x<=10;x++)for(let y=0;y<=16;y++)for(let z=-7;z<=7;z++){const e=hash(Math.floor((x+20)/3),Math.floor(y/3),Math.floor((z+20)/3)),q=(x/9.4)**2+(z/6.4)**2+(y/(15-Math.abs(x+2)*.7))**2;if(q>.72+e*.42)continue;if(e<.2&&q>.42)continue;put(-55+x,SAND+y,12+z,mix(e>.6?'#c08a52':'#a87040','#e6b67a',y/16*.5+hash(x,y,z)*.22))}
/* pebbles, gathered round the bigger pieces */
for(let i=0;i<70;i++){const[bx,bz]=[[56,-1],[46,-4],[-55,3],[66,6],[-40,6],[10,-1]][i%6],x=bx+rr(-11,11),z=Math.min(bz+rr(-5,6),13),p=rr(.8,2),c=['#b9a99a','#8f8890','#d9c7ae','#74707c','#a98a70'][i%5];for(let u=-2;u<=2;u++)for(let w=-2;w<=2;w++)if(Math.hypot(u,w)<=p){put(x+u,SAND,z+w,c);if(p>1.5&&Math.hypot(u,w)<.8)put(x+u,SAND+1,z+w,mix(c,'#ffffff',.18))}}
/* floating plants: frogbit pads with trailing roots, and two big Amazon lily pads, one in flower */
const FL=.9;function frogbit(cx,cz,n,spread){for(let i=0;i<n;i++){const a=R()*6.28,q=Math.sqrt(R())*spread,x=cx+Math.cos(a)*q,z=cz+Math.sin(a)*q,p=rr(1.8,3);for(let u=-3;u<=3;u++)for(let w=-3;w<=3;w++){const d=Math.hypot(u,w);if(d<=p)put(x+u,WATER+(i%3===0?1:0),z+w,d<.8?'#d6f5a0':mix('#5fc25a','#a6e76c',d/p*.7+rr(0,.2)),FL)}for(let k=1;k<rr(4,10);k++)put(x+(k>4?1:0),WATER-k,z,mix('#cfe3b0','#8fae78',k/9),FL)}}
frogbit(-62,-26,7,9);frogbit(-70,14,6,7);frogbit(62,-30,7,9);frogbit(30,-38,5,6);frogbit(-14,-36,4,6);
function lily(cx,cz,p,flower){for(let u=-p;u<=p;u++)for(let w=-p;w<=p;w++){const d=Math.hypot(u,w);if(d>p+.3||(u>0&&Math.abs(w)<u*.22&&d>1.5))continue;put(cx+u,WATER,cz+w,d>p-1?'#a7485a':(Math.round(Math.atan2(w,u)*5)%3===0||Math.round(d)%4===0)?'#8fd45e':'#4fae4f',FL);if(d>p-1){put(cx+u,WATER+1,cz+w,'#6fbf55',FL);put(cx+u,WATER+2,cz+w,'#8fd45e',FL)}}
 if(flower)for(let m=0;m<12;m++){const a=m/12*6.28;for(let k=0;k<4;k++)put(cx-p*.2+Math.cos(a)*k*(m%2?1:.6),WATER+1+(m%2?k*.6:k*1.1),cz+Math.sin(a)*k*(m%2?1:.6),m%2?(k>2?'#ffb3cf':'#ffe3ee'):'#ffffff',FL)}}
lily(-41,-6,10,true);lily(52,-14,8,false);
/* room(x,y,z): how far a point is from the nearest leaf, wood or stone (up to 12). Swaying leaves count over their whole swing. */
const C=2,nx=L/C,ny=36,nz=W/C,F=new Float32Array(nx*ny*nz).fill(12),solid=new Set();
for(const[x,y,z,,w]of V.values())for(const k of w>.6?[-w,0,w]:[0]){const i=Math.floor((x+k+L/2)/C),j=Math.floor((y-SAND)/C),l=Math.floor((z+k*.6+W/2)/C);if(j<ny&&i>=0&&l>=0&&i<nx&&l<nz)solid.add(i+nx*(j+ny*l))}
{const near=[];for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++)for(let c=-6;c<=6;c++){const d=Math.hypot(a,b,c)*C;if(d<=12)near.push([a,b,c,d])}
 for(const q of solid){const i=q%nx,j=Math.floor(q/nx)%ny,l=Math.floor(q/nx/ny);for(const[a,b,c,d]of near){const x=i+a,y=j+b,z=l+c;if(x<0||y<0||z<0||x>=nx||y>=ny||z>=nz)continue;const n=x+nx*(y+ny*z);if(d<F[n])F[n]=d}}}
const room=(x,y,z)=>{const c=(v,n)=>Math.max(0,Math.min(n-1.001,v)),a=c((x+L/2)/C-.5,nx),b=c((y-SAND)/C-.5,ny),d=c((z+W/2)/C-.5,nz),i=a|0,j=b|0,k=d|0,u=a-i,v=b-j,w=d-k,g=(p,q,r)=>F[i+p+nx*(j+q+ny*(k+r))];
 return(1-w)*((1-v)*((1-u)*g(0,0,0)+u*g(1,0,0))+v*((1-u)*g(0,1,0)+u*g(1,1,0)))+w*((1-v)*((1-u)*g(0,0,1)+u*g(1,0,1))+v*((1-u)*g(0,1,1)+u*g(1,1,1)))};
/* top of the leafy mounds, for shrimp to graze over */
const top=(x,z)=>{for(let y=54;y>SAND;y--)if(V.has(Math.round(x)+','+y+','+Math.round(z)))return y+.5;return SAND};
return{L,W,H,SAND,WATER,room,top,vox:[...V.values()],map:V,trunk,branch,R};
})();
if(typeof module!=='undefined')module.exports=Scene;
