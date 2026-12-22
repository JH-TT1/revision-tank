/* The Amazon tank. x runs along the long side, z across (front glass is +z), y is up.
   makeScene(growth) plants it: growth.days 0-6 fills the beds in, growth.stems sends plants out of the water,
   growth.flower opens the lily. The same plant always grows in the same place. */
const Scene=(()=>{
const hash=(typeof Models!=='undefined'?Models:require('./models.js')).hash;
const L=204,W=116,H=100,WATER=86;
/* a gentle bowl: deepest front of centre, rising to both ends and the back, never quite even */
const ground=(x,z)=>{const X=Math.abs(x)/(L/2),Z=z/(W/2);return 7+9.5*Math.pow(X,2.1)+7*Math.pow(Math.max(0,-Z),1.6)+2*Math.pow(Math.max(0,Z),3)+.7*Math.sin(x*.07+z*.05)+.5*Math.sin(z*.13-x*.045)};
const PLANTS={
 grass:['Dwarf hairgrass','Eleocharis parvula','A tiny sedge that spreads by runners into a lawn. In the wild it carpets the muddy edges of still water.'],
 penny:['Brazilian pennywort','Hydrocotyle leucocephala','Round leaves on trailing stems. It can root in the bed or float free, and small fish hide beneath it.'],
 sword:['Amazon sword','Echinodorus grisebachii','A rosette of long blades. Discus and angelfish often lay their eggs on leaves like these.'],
 bronze:['Red sword','Echinodorus hybrid','A garden-bred sword plant. New leaves open bronze and turn greener with age.'],
 chain:['Pygmy chain sword','Helanthium tenellum','The smallest sword plant. Each one sends out runners with daughter plants along them, like links in a chain.'],
 tape:['Tape grass','Vallisneria americana','Ribbon leaves that bend with the current. Its tiny female flowers rise to the surface on coiled stalks.'],
 scarlet:['Scarlet temple','Alternanthera reineckii','A South American stem plant. The brighter the light, the redder its leaves.'],
 cabomba:['Fanwort','Cabomba caroliniana','Feathery whorls of fine leaves. The fine foliage shelters newly hatched fish.'],
 aninga:['Aninga','Montrichardia linifera','A giant relative of the peace lily that stands in the shallows of the Amazon, with its leaves held well above the water.'],
 frogbit:['Amazon frogbit','Hydrocharis laevigata','Floating pads with spongy undersides. The trailing roots soak up nutrients and give surface fish cover.'],
 lily:['Giant Amazon water lily','Victoria amazonica','Its pads can grow over two metres wide. Each flower opens white on its first night and turns pink by the second.'],
 wood:['Driftwood','Fallen branch','Sunken wood softens and darkens the water. Bristlenose plecos rasp at its surface.'],
 granite:['Granite boulders','River rock','Smoothed by the current over thousands of years.'],
 slate:['Slate','Layered rock','Splits into flat sheets that make good ledges.'],
 dragon:['Dragon stone','Weathered clay rock','Soft patches wash out and leave the holes that shrimp like to pick over.']};
function make(growth={}){
const days=growth.days??6,stems=growth.stems??true,flower=growth.flower??true,V=new Map();let pid='',base=0;
let seed=1;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},rr=(a,b)=>a+(b-a)*R();
/* each cube: x, y, z, colour, how far it sways, which plant it belongs to */
const put=(x,y,z,c,sway=0)=>{x=Math.round(x);y=Math.round(y);z=Math.round(z);if(y<H+2&&(Math.abs(x)>L/2-3||Math.abs(z)>W/2-3)||y<ground(x,z)-1.6)return;V.set(x+','+y+','+z,[x,y,z,c,sway,pid])};
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),mix=(a,b,t)=>{t=Math.max(0,Math.min(1,t));const A=rgb(a),B=rgb(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const G=['#128063','#1fa678','#4fc35c','#8fdc62','#bff08c'],sw=(h,k=1)=>k*Math.pow(Math.max(0,h)/58,1.5)*2.7,at=(x,z)=>ground(x,z)-1;
/* plant(kind, seed, day it first appears, draw): g goes from a small start to 1 as the days pass */
const plant=(kind,s,from,draw)=>{if(days<from)return;pid=kind;seed=s*7919+13;const g=Math.min(1,.38+.62*(days-from)/Math.max(1,6-from));draw(g)};
function straps(cx,cz,n,h0,h1,spread,g){n=Math.ceil(n*(.4+.6*g));for(let i=0;i<n;i++){const a=R()*6.28,h=rr(h0,h1)*g,out=rr(.4,1)*spread*g,x0=cx+Math.cos(a)*rr(0,4),z0=cz+Math.sin(a)*rr(0,4),b=a+rr(-.5,.5),px=-Math.sin(b),pz=Math.cos(b),tone=rr(0,.35),y0=at(x0,z0);
 for(let k=0;k<=h;k+=.5){const t=k/h,x=x0+Math.cos(b)*out*t*t,z=z0+Math.sin(b)*out*t*t,w=t<.08?0:t>.9?0:1;for(let j=-w;j<=w;j++)put(x+px*j,y0+k,z+pz*j,mix(j?G[2]:G[1],j?G[4]:G[3],t*.75+tone),sw(k))}}}
function sword(cx,cz,n,h,reach,wide,tone,g){const y0=at(cx,cz);n=Math.max(4,Math.round(n*(.5+.5*g)));h*=g;reach*=.4+.6*g;wide=wide>1?wide*(.6+.4*g):wide;for(let i=0;i<n;i++){const a=i/n*6.28+rr(-.3,.3),hh=h*(i%2?rr(.84,1):rr(.42,.64)),rc=reach*rr(.7,1),px=-Math.sin(a),pz=Math.cos(a),dark=rr(0,.5);
 for(let s=0;s<=1;s+=.5/(hh+rc)){const o=rc*Math.pow(s,1.5),y=y0+hh*Math.sin(Math.min(1,s*1.08)*Math.PI*.58)/.98,w=s<.3?.4:wide*Math.pow(Math.sin(Math.PI*Math.min(1,(s-.3)/.7*.93+.07)),.7);
  for(let j=-w;j<=w;j+=.5)put(cx+Math.cos(a)*o+px*j,y,cz+Math.sin(a)*o+pz*j,Math.abs(j)<.5&&wide>1?tone[3]:mix(tone[0],i%2?tone[1]:tone[2],s*.9+dark*.4),sw(y-y0,.8))}}}
function bush(cx,cz,r,h,n,g){n=Math.ceil(n*g*g);r*=.55+.45*g;h*=.5+.5*g;for(let i=0;i<n;i++){const a=R()*6.28,q=Math.sqrt(R()),x=cx+Math.cos(a)*q*r,z=cz+Math.sin(a)*q*r*.85,y0=at(x,z),top=h*Math.sqrt(1-q*q*.82),y=y0+top*rr(.45,1),lr=rr(2.2,3.8),tx=rr(-.35,.35),tz=rr(-.35,.35),t=(y-y0)/h;
  for(let k=0;k<y-y0;k++)if(i%3===0)put(x,y0+k,z,G[1],sw(k,.6));
  for(let u=-lr;u<=lr;u++)for(let v=-lr;v<=lr;v++){const d=Math.hypot(u,v);if(d>lr)continue;put(x+u,y+u*tx+v*tz,z+v,d<1?G[4]:mix(G[1],G[3],t*.95+(d>lr-1?-.15:.12)+rr(-.06,.06)),sw(y-y0,.6))}}}
function stem(cx,cz,h,lean,leaves,size,g){const y0=at(cx,cz);h=stems?h:Math.min(h*.45*g,WATER-y0-14);size=stems?size:size*.6;let x=cx;for(let k=0;k<=h;k+=.5){const t=k/h;x=cx+lean*t*t;put(x,y0+k,cz,mix(G[2],G[3],t),sw(k,.55))}
 for(let i=0;i<leaves;i++){const a=i/leaves*6.28+.4,up=leaves===2?.3:.55;for(let s=0;s<=1;s+=.3/size){const o=s*size*1.9,w=size*.36*Math.pow(Math.sin(Math.PI*Math.pow(s,1.25)),.8);for(let j=-w;j<=w;j+=.5)put(x+Math.cos(a)*o-Math.sin(a)*j,y0+h+o*up-s*s*size*(leaves===2?.35:.7),cz+Math.sin(a)*o+Math.cos(a)*j,Math.abs(j)<.4?G[2]:mix(G[3],G[4],.35+.65*s),sw(h,.55))}}}
function redstem(cx,cz,n,h0,h1,spread,lo,hi,g){n=Math.ceil(n*(.4+.6*g));for(let i=0;i<n;i++){const a=R()*6.28,q=Math.sqrt(R())*spread,x0=cx+Math.cos(a)*q,z0=cz+Math.sin(a)*q,h=rr(h0,h1)*g,lx=rr(-2,2),y0=at(x0,z0);for(let k=0;k<=h;k++){const t=k/h,x=x0+lx*t*t,s=sw(k,1.1);put(x,y0+k,z0,mix(lo,hi,t*.7),s);
  if(k%3===1){const u=k%6===1?[1,0]:[0,1],w=2.2+1.4*Math.sin(t*3);for(const d of[1,-1])for(let j=1;j<=w;j++)for(let e=-1;e<=1;e++)if(Math.abs(e)<1||j>1&&j<w-.6)put(x+u[0]*j*d+u[1]*e,y0+k+(j>1?1:0),z0+u[1]*j*d+u[0]*e,mix(lo,hi,t*.85+j*.06+rr(-.08,.08)),s)}}}}
function feather(cx,cz,n,h0,h1,spread,g){for(let i=0;i<n;i++){const a=R()*6.28,q=Math.sqrt(R())*spread,x0=cx+Math.cos(a)*q,z0=cz+Math.sin(a)*q,h=rr(h0,h1)*g,lx=rr(-3,3),y0=at(x0,z0);for(let k=0;k<=h;k++){const t=k/h,x=x0+lx*t*t,s=sw(k,1.3);put(x,y0+k,z0,'#6fbf4a',s);
  if(k%4===2){const len=t>.88?1.6:3.4;for(let m=0;m<8;m++){const b=m/8*6.28+k;for(let j=1;j<=len;j++)put(x+Math.cos(b)*j,y0+k+j*.45,z0+Math.sin(b)*j,mix('#58b04a','#c8f27e',j/len*.6+t*.35),s)}}}}}
const FL=.9;
function frogbit(cx,cz,n,spread,g){n=Math.ceil(n*g);for(let i=0;i<n;i++){const a=R()*6.28,q=Math.sqrt(R())*spread,x=cx+Math.cos(a)*q,z=cz+Math.sin(a)*q,p=rr(1.8,3);for(let u=-3;u<=3;u++)for(let w=-3;w<=3;w++){const d=Math.hypot(u,w);if(d<=p)put(x+u,WATER+(i%3===0?1:0),z+w,d<.8?'#d6f5a0':mix('#5fc25a','#a6e76c',d/p*.7+rr(0,.2)),FL)}for(let k=1;k<rr(4,10);k++)put(x+(k>4?1:0),WATER-k,z,mix('#cfe3b0','#8fae78',k/9),FL)}}
function lily(cx,cz,p,open){for(let u=-p;u<=p;u++)for(let w=-p;w<=p;w++){const d=Math.hypot(u,w);if(d>p+.3||(u>0&&Math.abs(w)<u*.22&&d>1.5))continue;put(cx+u,WATER,cz+w,d>p-1?'#a7485a':(Math.round(Math.atan2(w,u)*5)%3===0||Math.round(d)%4===0)?'#8fd45e':'#4fae4f',FL);if(d>p-1){put(cx+u,WATER+1,cz+w,'#6fbf55',FL);put(cx+u,WATER+2,cz+w,'#8fd45e',FL)}}
 if(open)for(let m=0;m<12;m++){const a=m/12*6.28;for(let k=0;k<4;k++)put(cx-p*.2+Math.cos(a)*k*(m%2?1:.6),WATER+1+(m%2?k*.6:k*1.1),cz+Math.sin(a)*k*(m%2?1:.6),m%2?(k>2?'#ffb3cf':'#ffe3ee'):'#ffffff',FL)}}
const green=['#0e6f5c','#25b886','#1b9d74','#38b56b'],bronze=['#5b2f36','#a8574a','#8a4744','#d98a62'],light=['#3f9a45','#a6e06a','#7cc955','#a6e06a'];
/* the lawn thickens up the slopes and thins to bare sand in the hollow */
plant('grass',3,0,g=>{const N=Math.round(980*g);for(let i=0;i<N;i++){const x=rr(-98,98),z=rr(-54,46),X=Math.abs(x)/102,want=Math.pow(X,1.7)*1.05+Math.pow(Math.max(0,-z/58),1.3)*.8-(z>14?.34*(1-X):0);if(R()>want)continue;const h=rr(3,8.5)*(.6+.4*g),lx=rr(-1.6,1.6),y0=at(x,z);for(let k=0;k<h;k+=.7)put(x+lx*(k/h)**2,y0+k,z,mix(G[1],G[4],k/h*.8+rr(0,.15)),sw(k,2.2))}});
[[-78,-30,16,27,50,1],[-90,2,10,20,26,2],[-52,-42,12,30,40,2],[88,-8,11,20,28,2],[50,-45,11,24,32,1],[8,-47,8,13,16,4]].forEach(([x,z,r,h,n,d],i)=>plant('penny',20+i,d,g=>bush(x,z,r,h,n,g)));
plant('sword',31,0,g=>sword(-62,-17,9,54,25,2.8,green,g));plant('sword',32,3,g=>sword(24,-40,7,34,15,2.3,green,g));
plant('bronze',33,0,g=>sword(68,-25,8,42,20,2.4,bronze,g));
[[-72,24,0],[-50,-2,1],[-90,36,2],[-80,44,3],[74,16,0],[90,32,2],[50,-10,1],[82,30,3],[84,46,4],[-96,46,4]].forEach(([x,z,d],i)=>plant('chain',40+i,d,g=>sword(x,z,10,9+i%3,7,.8,light,g)));
[[-95,20,11,34,54,1],[-94,-48,10,38,60,2],[95,14,11,32,52,1]].forEach(([x,z,n,a,b,d],i)=>plant('tape',60+i,d,g=>straps(x,z,n,a,b,6,g)));
plant('scarlet',70,1,g=>redstem(82,-42,12,22,40,7,'#7c5a34','#ff5a4e',g));plant('scarlet',71,3,g=>redstem(-88,-14,7,18,30,4,'#6d6a38','#ff8a5c',g));plant('scarlet',72,4,g=>redstem(78,-4,6,12,20,4,'#7c5a34','#ff6f6a',g));
plant('cabomba',80,2,g=>feather(-34,-50,6,36,56,5,g));plant('cabomba',81,3,g=>feather(64,-50,6,34,54,5,g));plant('cabomba',82,4,g=>feather(-70,-49,4,30,46,3,g));
[[-84,-44,96,-3,2,9],[-64,-50,104,2,2,8],[-42,-51,122,4,5,10],[38,-51,108,4,4,12],[88,-49,94,-3,2,8],[12,-52,92,3,2,7]].forEach(([x,z,h,l,n,s],i)=>plant('aninga',90+i,i%3+1,g=>stem(x,z,h,l,n,s,g)));
/* driftwood: a leaning trunk with one branch, half sunk in the sand */
const tg=t=>[-32+72*t,3-13*t+3*Math.sin(t*5)],trunk=t=>{const[x,z]=tg(t);return{x,z,y:ground(-32,3)+2.4+17*t+3*Math.sin(t*3.14),r:5.4-2*t}},b0=trunk(.56),branch=t=>({x:b0.x+18*t,y:b0.y+26*t,z:b0.z-12*t,r:3-1.8*t});
pid='wood';const bark=['#6b4a35','#5a3d2c','#7d5940','#4c3326'];
for(const[f,n]of[[trunk,90],[branch,44]])for(let i=0;i<=n;i++){const c=f(i/n),q=Math.ceil(c.r);for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++)for(let e=-1;e<=1;e++)if(a*a+b*b<=c.r*c.r+.3)put(c.x+e*.5,c.y+a,c.z+b,a>c.r*.55&&hash(i>>2,b,5)>.95-.33*days/6?'#5f8f4e':bark[Math.floor(hash(i>>2,Math.round(Math.atan2(a,b)*3),1)*4)])}
pid='granite';const granite=(cx,cz,a,h,b,c)=>{const y0=at(cx,cz)-1;for(let x=-a;x<=a;x++)for(let y=-2;y<=h;y++)for(let z=-b;z<=b;z++)if((x/a)**2+(y/h)**2+(z/b)**2<=1){const q=hash(cx+x|0,y,cz+z|0);put(cx+x,y0+y,cz+z,q>.9?'#5f5c66':q>.8?'#d6cfcb':mix(c,'#c9c3c4',y/h*.45+q*.12))}};
granite(63,3,11,11,9,'#8a8791');granite(77,8,6,6,5.4,'#9a8f86');granite(-26,-28,7,6,6,'#77747f');granite(-80,12,5,5,5,'#8f8890');
pid='slate';[[0,0,12,6.4],[1.5,-.6,10,5.8],[-1,.5,9.4,5.2],[1,0,7.4,4.6],[-.6,.3,5,3.6]].forEach(([dx,dz,a,b],n)=>{for(let x=-a;x<=a;x++)for(let z=-b;z<=b;z++){if(Math.abs(x)/a+Math.abs(z)/b>1.62+hash(x,n,z)*.2)continue;for(let y=n?0:-2;y<2;y++)put(43+dx+x,at(43,10)+n*2+y,10+dz+z,y===1?mix('#4d5668','#7a869a',hash(x>>1,n,z>>1)):'#3a4152')}});
pid='dragon';for(let x=-11;x<=11;x++)for(let y=-2;y<=18;y++)for(let z=-7;z<=7;z++){const e=hash(Math.floor((x+21)/3),Math.floor((y+3)/3),Math.floor((z+20)/3)),q=(x/10)**2+(z/6.6)**2+(Math.max(0,y)/(17-Math.abs(x+2)*.7))**2;if(q>.72+e*.42)continue;if(e<.2&&q>.42)continue;put(-60+x,at(-60,12)+y,12+z,mix(e>.6?'#c08a52':'#a87040','#e6b67a',y/18*.5+hash(x,y,z)*.22))}
/* pebbles gather in the hollows round the bigger pieces */
pid='granite';seed=4321;for(let i=0;i<110;i++){const[bx,bz]=[[60,10],[43,14],[-58,20],[74,10],[-30,8],[8,-4],[-26,-24],[-76,16]][i%8],x=bx+rr(-13,13),z=bz+rr(-6,7),p=rr(.8,2),c=['#b9a99a','#8f8890','#d9c7ae','#74707c','#a98a70'][i%5];if(z>26)continue;for(let u=-2;u<=2;u++)for(let w=-2;w<=2;w++)if(Math.hypot(u,w)<=p){const y=ground(x,z);put(x+u,y,z+w,c);if(p>1.5&&Math.hypot(u,w)<.8)put(x+u,y+1,z+w,mix(c,'#ffffff',.18))}}
[[-80,-34,7,10,1],[-88,22,6,8,2],[82,-36,7,10,1],[90,18,5,7,3],[30,-46,5,7,3],[-22,-48,4,6,4]].forEach(([x,z,n,s,d],i)=>plant('frogbit',110+i,d,g=>frogbit(x,z,n,s,g)));
plant('lily',120,3,g=>lily(-50,-12,Math.round(5+6*g),flower));plant('lily',121,5,g=>lily(62,-20,Math.round(4+5*g),false));
/* room(x,y,z): distance to the nearest leaf, wood or stone, up to 10. Swaying leaves count over their whole swing. */
const C=2,Y0=6,nx=L/C,ny=44,nz=W/C,F=new Float32Array(nx*ny*nz).fill(10),solid=new Set();
for(const[x,y,z,,w]of V.values())for(const k of w>.6?[-w,0,w]:[0]){const i=Math.floor((x+k+L/2)/C),j=Math.floor((y-Y0)/C),l=Math.floor((z+k*.6+W/2)/C);if(j<ny&&i>=0&&j>=0&&l>=0&&i<nx&&l<nz)solid.add(i+nx*(j+ny*l))}
{const near=[];for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++)for(let c=-5;c<=5;c++){const d=Math.hypot(a,b,c)*C;if(d<=10)near.push([a,b,c,d])}
 for(const q of solid){const i=q%nx,j=Math.floor(q/nx)%ny,l=Math.floor(q/nx/ny);for(const[a,b,c,d]of near){const x=i+a,y=j+b,z=l+c;if(x<0||y<0||z<0||x>=nx||y>=ny||z>=nz)continue;const n=x+nx*(y+ny*z);if(d<F[n])F[n]=d}}}
const room=(x,y,z)=>{const c=(v,n)=>Math.max(0,Math.min(n-1.001,v)),a=c((x+L/2)/C-.5,nx),b=c((y-Y0)/C-.5,ny),d=c((z+W/2)/C-.5,nz),i=a|0,j=b|0,k=d|0,u=a-i,v=b-j,w=d-k,g=(p,q,r)=>F[i+p+nx*(j+q+ny*(k+r))];
 return(1-w)*((1-v)*((1-u)*g(0,0,0)+u*g(1,0,0))+v*((1-u)*g(0,1,0)+u*g(1,1,0)))+w*((1-v)*((1-u)*g(0,0,1)+u*g(1,0,1))+v*((1-u)*g(0,1,1)+u*g(1,1,1)))};
/* top of the leafy mounds, for shrimp to graze over */
const top=(x,z)=>{for(let y=60;y>5;y--){const q=V.get(Math.round(x)+','+y+','+Math.round(z));if(q)return q[5]==='penny'||q[5]==='dragon'||q[5]==='slate'||q[5]==='granite'?y+.5:0}return 0};
return{L,W,H,WATER,ground,room,top,trunk,vox:[...V.values()],map:V,PLANTS}}
return{make,PLANTS,L,W,H,WATER,ground};
})();
if(typeof module!=='undefined')module.exports=Scene;
