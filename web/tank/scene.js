/* The Amazon tank. x runs along the long side, z across (front glass is +z), y is up.
   makeScene(growth) plants it: growth.days 0-6, in fractions too, fills the beds in, growth.stems sends plants out of the water,
   growth.flower opens the lily, growth.size (0 to 4) is which tank it is. The same plant always grows in the same place. */
const Scene=(()=>{
const hash=(typeof Models!=='undefined'?Models:require('./models.js')).hash;
/* Five sizes, bought one after another. Each has its own planting and hardscape; they all grow by the same rules.
   Lists: penny [x,z,radius,height,leaves,day], sword [x,z,blades,height,reach,width,day], chain [x,z,day], tape [x,z,n,low,high,day],
   scarlet and feather [x,z,n,low,high,spread,day], stem [x,z,height,lean,leaves,size], stone [x,z,a,height,b,colour], float [x,z,n,spread,day], lily [x,z,small,growth,day,flowers] */
const SIZES=[
{name:'Small tank',carpet:[[-15,10,11,1,0]],L:96,W:60,H:56,WATER:46,wood:0.5,grass:430,chainTop:7,
 penny:[[-35,-16,7,14,24,1],[37,-7,7,11,21,2],[-39,5,5,9,11,3]],sword:[[-23,-13,8,27,12,1.9,0]],bronze:[[30,-16,6,21,10,1.6,0]],
 chain:[[-32,14,0],[33,9,0],[-40,21,2],[39,20,3],[5,-21,2]],tape:[[-41,-24,7,18,29,1],[42,-24,7,18,28,2]],
 scarlet:[[14,-22,7,11,19,4,1],[-42,-5,4,8,13,2,4]],feather:[[-8,-24,4,16,27,3,2],[22,-24,3,15,24,2,3]],
 stem:[[-31,-24,55,-2,2,6],[25,-25,60,2,4,7],[-16,-25,56,1,2,5]],stone:[[16,2,6,6,5,'#8a8791'],[23,7,3.4,3.4,3.4,'#9a8f86']],
 pebbles:[[16,6],[22,8],[-11,5],[3,-2]],float:[[-36,-17,4,6,1],[34,-17,4,6,2],[2,-23,3,4,4]],lily:[[-23,-7,3,2,4,1]]},
{name:'Medium tank',carpet:[[-32,20,17,1,0],[22,-15,12,3,1]],crag:[[-3,-27,9,15,7,'seiryu',3]],L:156,W:96,H:84,WATER:71,wood:.8,sticks:[[-46,14,.5,26,1.8]],grass:760,chainTop:9,
 penny:[[-60,-26,12,22,40,1],[-68,3,8,16,20,2],[64,-11,10,17,28,2],[37,-37,9,18,24,1]],sword:[[-45,-17,9,43,20,2.4,0],[15,-34,7,28,13,2,3]],bronze:[[52,-21,8,33,16,2.1,0]],
 chain:[[-55,22,0],[55,18,0],[-68,33,2],[68,30,2],[39,-6,1],[-38,0,3]],tape:[[-71,-38,9,30,46,1],[71,8,9,26,42,2]],
 scarlet:[[62,-37,10,18,32,6,1],[-68,-13,6,14,24,4,3]],feather:[[-23,-41,5,28,45,5,2],[47,-41,5,28,43,4,3]],
 stem:[[-62,-38,80,-3,2,8],[-37,-42,99,3,5,9],[28,-42,90,3,4,10],[68,-40,79,-2,2,7]],stone:[[48,3,9,9,7.5,'#8a8791'],[59,7,5,5,4.6,'#9a8f86'],[-20,-22,5.4,5,5,'#77747f']],slate:[33,9,.8],
 pebbles:[[47,9],[33,12],[-24,7],[6,-4],[-20,-18],[58,10]],float:[[-61,-28,6,9,1],[62,-30,6,9,1],[-8,-38,4,6,3],[70,14,4,6,3]],lily:[[-38,-10,4,5,3,1]]},
{name:'Large tank',carpet:[[-34,24,21,1,0],[18,-17,15,2,1],[72,34,13,3,0]],crag:[[-4,-33,12,23,9,'seiryu',5]],L:204,W:116,H:100,WATER:86,wood:1,sticks:[[-62,32,.35,34,2.1],[52,-20,2.5,28,1.9]],grass:980,chainTop:9,
 penny:[[-78,-30,16,27,50,1],[-90,2,10,20,26,2],[-52,-42,12,30,40,2],[88,-8,11,20,28,2],[50,-45,11,24,32,1],[8,-47,8,13,16,4]],sword:[[-62,-17,9,54,25,2.8,0],[24,-40,7,34,15,2.3,3]],bronze:[[68,-25,8,42,20,2.4,0]],
 chain:[[-72,24,0],[-50,-2,1],[-90,36,2],[-80,44,3],[74,16,0],[90,32,2],[50,-10,1],[82,30,3],[84,46,4],[-96,46,4]],tape:[[-95,20,11,34,54,1],[-94,-48,10,38,60,2],[95,14,11,32,52,1]],
 scarlet:[[82,-42,12,22,40,7,1],[-88,-14,7,18,30,4,3],[78,-4,6,12,20,4,4]],feather:[[-34,-50,6,36,56,5,2],[64,-50,6,34,54,5,3],[-70,-49,4,30,46,3,4]],
 stem:[[-84,-44,96,-3,2,9],[-64,-50,104,2,2,8],[-42,-51,122,4,5,10],[38,-51,108,4,4,12],[88,-49,94,-3,2,8],[12,-52,92,3,2,7]],stone:[[63,3,11,11,9,'#8a8791'],[77,8,6,6,5.4,'#9a8f86'],[-26,-28,7,6,6,'#77747f'],[-80,12,5,5,5,'#8f8890']],slate:[43,10,1],dragon:[-60,12],
 pebbles:[[60,10],[43,14],[-58,20],[74,10],[-30,8],[8,-4],[-26,-24],[-76,16]],float:[[-80,-34,7,10,1],[-88,22,6,8,2],[82,-36,7,10,1],[90,18,5,7,3],[30,-46,5,7,3],[-22,-48,4,6,4]],lily:[[-50,-12,5,6,3,1],[62,-20,4,5,5,0]]},
{name:'Giant tank',carpet:[[-72,46,28,1,0],[50,42,23,2,1],[-44,-50,20,3,1],[106,34,16,3,0]],crag:[[70,-14,22,34,17,'seiryu',4],[-80,-8,17,24,14,'lava',7],[98,58,12,13,10,'sandstone',2],[24,-62,14,22,10,'lava',9]],L:288,W:176,H:108,WATER:92,grass:1500,chainTop:11,tree:{x:-4,z:-10,k:0.84},
 sticks:[[-100,31,0.3,48,2.8],[76,40,2.7,40,2.4],[57,-40,0.6,44,2.6],[-65,-36,2.2,38,2.4],[20,62,0.15,30,1.8]],
 penny:[[-113,-50,21,28,62,1],[-127,10,13,21,33,2],[-37,-67,14,29,44,2],[124,-14,15,21,37,2],[76,-69,14,26,42,1],[24,-71,10,15,22,4],[129,48,10,14,22,3]],sword:[[-104,-17,10,53,29,3,0],[46,-62,9,40,20,2.6,2],[113,-55,9,46,24,2.8,3]],bronze:[[100,-37,9,43,24,2.6,0],[-122,-36,7,31,17,2.2,3]],
 chain:[[-100,38,0],[-108,52,1],[-129,57,2],[-113,69,3],[103,29,0],[127,50,2],[72,-10,1],[116,67,3],[122,71,4],[-135,71,4],[55,67,4],[-48,69,4],[-72,48,3]],tape:[[-134,29,14,36,58,1],[-133,-74,14,40,65,2],[134,21,14,34,57,1],[-76,-76,11,38,60,3]],
 scarlet:[[116,-71,14,24,43,8,1],[-127,-14,9,19,31,5,3],[109,2,9,14,22,5,4]],feather:[[-50,-76,8,40,62,6,2],[92,-76,8,38,58,6,3],[-100,-75,6,33,50,4,4],[9,-77,7,36,55,5,3]],
 stem:[[-118,-67,105,-4,2,11],[-92,-76,113,3,2,10],[-61,-77,129,5,5,12],[55,-77,117,5,4,14],[124,-74,105,-4,2,10],[17,-78,105,4,2,9]],stone:[[89,7,14,14,11,'#8a8791'],[109,14,8,8,7,'#9a8f86'],[-24,-50,8,7,7,'#77747f'],[-113,21,9,9,8,'#8f8890'],[68,24,5,5,5,'#9a8f86'],[-65,-55,12,13,10,'#8a8791'],[122,40,9,8,8,'#77747f'],[-98,29,5,4,5,'#9a8f86'],[37,-40,8,8,7,'#8f8890']],
 slate:[[61,17,1.2],[-105,-48,0.9],[-37,52,0.7]],dragon:[[-85,24],[127,-40]],pebbles:[[87,19],[61,24],[-83,33],[107,21],[-44,14],[13,-7],[-26,-40],[-109,26]],float:[[-113,-52,8,13,1],[-124,33,7,10,2],[116,-55,8,13,1],[127,29,6,9,3],[44,-69,6,9,3],[-31,-74,5,8,4]],lily:[[-72,-40,7,7,3,1],[91,-35,6,6,5,0],[-118,0,5,5,6,0]]},
{name:'River tank',carpet:[[-102,62,37,1,0],[64,68,31,2,1],[-62,-66,27,2,1],[132,22,24,3,0],[24,-52,20,3,0],[-162,18,18,4,1],[8,96,16,4,0]],crag:[[94,-22,30,47,24,'seiryu',4],[-108,-14,24,34,20,'lava',7],[134,74,16,15,13,'sandstone',2],[38,-78,21,34,16,'lava',11],[-154,-60,17,26,14,'seiryu',9],[-22,-92,20,30,13,'sandstone',5]],L:384,W:232,H:124,WATER:106,grass:2150,chainTop:13,tree:{x:-6,z:-10,k:1.02},
 sticks:[[-137,41,0.3,64,3.6],[106,56,2.75,56,3.2],[77,-53,0.6,60,3.4],[-93,-46,2.2,52,3],[29,85,0.12,42,2.4],[-66,77,2.9,36,2.2],[152,27,1.9,40,2.6]],
 penny:[[-152,-70,26,31,68,1],[-170,12,16,23,40,2],[-51,-92,18,33,51,2],[168,-19,19,25,44,2],[104,-94,17,30,48,1],[31,-97,13,19,26,4],[172,65,13,16,26,3],[-166,75,12,14,24,3]],sword:[[-142,-20,11,59,34,3.2,0],[64,-86,10,45,25,2.8,2],[150,-72,10,53,30,3,3]],bronze:[[128,-48,10,48,29,2.8,0],[-162,-43,8,36,21,2.4,3]],
 chain:[[-136,60,0],[-150,68,1],[-172,48,2],[-148,94,3],[137,39,0],[170,41,2],[95,-15,1],[152,89,3],[157,104,4],[-181,99,4],[181,99,4],[73,94,4],[-62,94,4],[-22,99,5],[-97,65,2]],tape:[[-181,36,16,41,65,1],[-179,-99,16,45,75,2],[181,29,16,39,64,1],[-102,-101,13,42,69,3],[79,-104,12,39,62,4]],
 scarlet:[[154,-94,16,28,48,10,1],[-170,-19,10,22,34,6,3],[146,2,10,16,27,6,4]],feather:[[-66,-101,9,45,70,7,2],[124,-101,9,42,65,7,3],[-135,-99,7,37,56,5,4],[11,-104,8,41,62,6,3]],
 stem:[[-157,-87,119,-5,2,13],[-124,-101,129,4,2,12],[-82,-103,145,6,5,15],[73,-103,134,6,4,17],[166,-97,119,-5,2,12],[24,-104,119,5,2,11],[177,-60,119,-4,2,12]],stone:[[119,10,18,18,15,'#8a8791'],[146,19,10,10,9,'#9a8f86'],[-31,-68,10,9,9,'#77747f'],[-152,29,8,8,8,'#8f8890'],[90,34,7,7,6,'#9a8f86'],[-110,-56,16,18,13,'#8a8791'],[-93,-65,9,9,8,'#8f8890'],[-139,46,13,12,11,'#77747f'],[-121,56,6,6,6,'#9a8f86'],[161,53,12,11,10,'#8f8890'],[60,-48,12,13,10,'#8a8791'],[110,-14,9,9,8,'#77747f'],[-57,41,6,5,6,'#9a8f86']],
 slate:[[82,22,1.6],[-139,-63,1.2],[-38,68,1],[130,73,0.9]],dragon:[[-115,31],[166,-53],[40,-63]],pebbles:[[117,24],[82,31],[-113,44],[143,29],[-60,19],[18,-10],[-33,-56],[-148,36],[66,48]],float:[[-152,-72,10,17,1],[-168,46,8,13,2],[154,-75,10,17,1],[170,39,8,12,3],[57,-92,7,12,3],[-42,-99,6,10,4]],lily:[[-91,-54,9,8,3,1],[120,-46,8,7,5,0],[-159,2,6,6,6,0],[163,-5,6,6,6,0]]}];
/* cubes are looked up by one whole number: much quicker than text on a phone */
const key=(x,y,z)=>((x+512)*1024+y+512)*1024+z+512;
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
 carpet:['Dwarf baby tears','Hemianthus callitrichoides','One of the smallest water plants in the world, from Cuba. In good light it knits into a lawn and lets go of strings of tiny bubbles.'],
 moss:['Java moss','Taxiphyllum barbieri','A soft moss from South East Asia that grips anything it touches. Shrimp pick through it all day, and small fish hide their eggs in it.'],
 wood:['Driftwood','Fallen branch','Sunken wood softens and darkens the water. Bristlenose plecos rasp at its surface.'],
 granite:['Granite boulders','River rock','Smoothed by the current over thousands of years.'],
 slate:['Slate','Layered rock','Splits into flat sheets that make good ledges.'],
 seiryu:['Seiryu stone','Blue-grey limestone','Hard, jagged rock with white veins of calcite. In a real tank it slowly makes the water harder.'],
 lava:['Lava rock','Volcanic rock','Full of tiny holes left by gas as it cooled. Helpful bacteria live in them and keep the water clean.'],
 sandstone:['Sandstone','Layered rock','Old sand, pressed into stone. Each band is a different time when the river dropped its load.'],
 dragon:['Dragon stone','Weathered clay rock','Soft patches wash out and leave the holes that shrimp like to pick over.']};
function make(growth={}){
const D=SIZES[growth.size??2]||SIZES[2],{L,W,H,WATER}=D,fx=L/204,fz=W/116;
/* a gentle bowl: deepest front of centre, rising to both ends and the back, never quite even */
const deep=(fx+1)/2,ground=(x,z)=>{const X=Math.abs(x)/(L/2),Z=z/(W/2);return 7+9.5*deep*Math.pow(X,2.1)+7*deep*Math.pow(Math.max(0,-Z),1.6)+2*Math.pow(Math.max(0,Z),3)+.7*Math.sin(x*.07+z*.05)+.5*Math.sin(z*.13-x*.045)};
const days=growth.days??6,stems=growth.stems??true,flower=growth.flower??true,V=new Map();let pid='',base=0;
let seed=1;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},rr=(a,b)=>a+(b-a)*R();
/* each cube: x, y, z, colour, how far it sways, which plant it belongs to */
/* the sand height under each whole column, worked out once */
const GW=L+81,col=new Float32Array(GW*(W+81)).fill(NaN),sand=(x,z)=>{const i=x+GW/2-.5+GW*(z+W/2+40);if(!(i>=0&&i<col.length))return ground(x,z);const g=col[i];return g===g?g:col[i]=ground(x,z)};
const put=(x,y,z,c,sway=0)=>{x=Math.round(x);y=Math.round(y);z=Math.round(z);if(y<H+2&&(Math.abs(x)>L/2-3||Math.abs(z)>W/2-3)||y<sand(x,z)-1.6)return;const k=key(x,y,z);if(hard){tried++;if(hard.has(k)){hits++;return}}if(buf){buf.push([k,[x,y,z,c,sway,pid]]);return}store(k,[x,y,z,c,sway,pid])};
const store=(k,v)=>{const q=V.get(k);if(q&&q[5]==='aninga'&&v[5]!=='aninga')return; /* nothing may cut through a tall stem */
 V.set(k,v)};
/* the rocks and wood are placed first. whole(draw): one leaf, blade or stem, which must miss all of them. It is drawn again
   at another angle or place until it does, and left out if there is no room for it */
let hard=null,buf=null,hits=0,tried=0;const lost=[];
const whole=(draw,most=0,times=14)=>{for(let i=0;i<times;i++){buf=[];const was=hits,n0=tried;hits=0;draw(i);const bad=hits,b=buf;buf=null;hits=was;if(bad<=most*(tried-n0)){for(const[k,v]of b)store(k,v);return true}}lost.push(pid);return false};
const seen=new Map(),rgb=s=>{let q=seen.get(s);if(q===undefined)seen.set(s,q=parseInt(s.slice(1),16));return q},mix=(a,b,t)=>{t=Math.max(0,Math.min(1,t));const A=rgb(a),B=rgb(b);let o=0;for(const k of[16,8,0]){const v=A>>k&255;o=o<<8|Math.round(v+((B>>k&255)-v)*t)}return'#'+(o+16777216).toString(16).slice(1)};
const G=['#128063','#1fa678','#4fc35c','#8fdc62','#bff08c'],sw=(h,k=1)=>k*Math.pow(Math.max(0,h)/58,1.5)*2.7,at=(x,z)=>ground(x,z)-1;
/* plant(kind, seed, day it first appears, draw): g goes from a small start to 1 as the days pass */
const plant=(kind,s,from,draw)=>{if(days<from)return;pid=kind;seed=s*7919+13;const g=Math.min(1,.38+.62*(days-from)/Math.max(1,6-from));draw(g)};
function straps(cx,cz,n,h0,h1,spread,g){n=Math.ceil(n*(.4+.6*g));for(let i=0;i<n;i++)whole(()=>{const a=R()*6.28,h=rr(h0,h1)*g,out=rr(.4,1)*spread*g,x0=cx+Math.cos(a)*rr(0,4),z0=cz+Math.sin(a)*rr(0,4),b=a+rr(-.5,.5),px=-Math.sin(b),pz=Math.cos(b),tone=rr(0,.35),y0=at(x0,z0);
 for(let k=0;k<=h;k+=.5){const t=k/h,x=x0+Math.cos(b)*out*t*t,z=z0+Math.sin(b)*out*t*t,w=t<.08?0:t>.9?0:1;for(let j=-w;j<=w;j++)put(x+px*j,y0+k,z+pz*j,mix(j?G[2]:G[1],j?G[4]:G[3],t*.75+tone),sw(k))}})}
function sword(cx,cz,n,h,reach,wide,tone,g){const y0=at(cx,cz);n=Math.max(4,Math.round(n*(.5+.5*g)));h*=g;reach*=.4+.6*g;wide=wide>1?wide*(.6+.4*g):wide;for(let i=0;i<n;i++)whole(go=>{const a=i/n*6.28+rr(-.3,.3)+(go?rr(-.25,.25)*go:0),hh=h*(i%2?rr(.84,1):rr(.42,.64)),rc=reach*rr(.7,1)*(1-go*.03),px=-Math.sin(a),pz=Math.cos(a),dark=rr(0,.5);
 for(let s=0;s<=1;s+=.5/(hh+rc)){const o=rc*Math.pow(s,1.5),y=y0+hh*Math.sin(Math.min(1,s*1.08)*Math.PI*.58)/.98,w=s<.3?.4:wide*Math.pow(Math.sin(Math.PI*Math.min(1,(s-.3)/.7*.93+.07)),.7);
  for(let j=-w;j<=w;j+=.5)put(cx+Math.cos(a)*o+px*j,y,cz+Math.sin(a)*o+pz*j,Math.abs(j)<.5&&wide>1?tone[3]:mix(tone[0],i%2?tone[1]:tone[2],s*.9+dark*.4),sw(y-y0,.8))}})}
function bush(cx,cz,r,h,n,g){n=Math.ceil(n*g*g);r*=.55+.45*g;h*=.5+.5*g;for(let i=0;i<n;i++)whole(()=>{const a=R()*6.28,q=Math.sqrt(R()),x=cx+Math.cos(a)*q*r,z=cz+Math.sin(a)*q*r*.85,y0=at(x,z),top=h*Math.sqrt(1-q*q*.82),y=y0+top*rr(.45,1),lr=rr(2.2,3.8),tx=rr(-.35,.35),tz=rr(-.35,.35),t=(y-y0)/h;
  for(let k=0;k<y-y0;k++)if(i%3===0)put(x,y0+k,z,G[1],sw(k,.6));
  for(let u=-lr;u<=lr;u++)for(let v=-lr;v<=lr;v++){const d=Math.hypot(u,v);if(d>lr)continue;put(x+u,y+u*tx+v*tz,z+v,d<1?G[4]:mix(G[1],G[3],t*.95+(d>lr-1?-.15:.12)+rr(-.06,.06)),sw(y-y0,.6))}})}
function stem(cx,cz,h,lean,leaves,size,g){const y0=at(cx,cz);h=stems?h:Math.min(h*.45*g,WATER-y0-14);size=stems?size:size*.6;let x=cx;for(let k=0;k<=h;k+=.5){const t=k/h;x=cx+lean*t*t;put(x,y0+k,cz,mix(G[2],G[3],t),sw(k,.55))}
 for(let i=0;i<leaves;i++){const a=i/leaves*6.28+.4,up=leaves===2?.3:.55;for(let s=0;s<=1;s+=.3/size){const o=s*size*1.9,w=size*.36*Math.pow(Math.sin(Math.PI*Math.pow(s,1.25)),.8);for(let j=-w;j<=w;j+=.5)put(x+Math.cos(a)*o-Math.sin(a)*j,y0+h+o*up-s*s*size*(leaves===2?.35:.7),cz+Math.sin(a)*o+Math.cos(a)*j,Math.abs(j)<.4?G[2]:mix(G[3],G[4],.35+.65*s),sw(h,.55))}}}
function redstem(cx,cz,n,h0,h1,spread,lo,hi,g){n=Math.ceil(n*(.4+.6*g));for(let i=0;i<n;i++)whole(()=>{const a=R()*6.28,q=Math.sqrt(R())*spread,x0=cx+Math.cos(a)*q,z0=cz+Math.sin(a)*q,h=rr(h0,h1)*g,lx=rr(-2,2),y0=at(x0,z0);for(let k=0;k<=h;k++){const t=k/h,x=x0+lx*t*t,s=sw(k,1.1);put(x,y0+k,z0,mix(lo,hi,t*.7),s);
  if(k%3===1){const u=k%6===1?[1,0]:[0,1],w=2.2+1.4*Math.sin(t*3);for(const d of[1,-1])for(let j=1;j<=w;j++)for(let e=-1;e<=1;e++)if(Math.abs(e)<1||j>1&&j<w-.6)put(x+u[0]*j*d+u[1]*e,y0+k+(j>1?1:0),z0+u[1]*j*d+u[0]*e,mix(lo,hi,t*.85+j*.06+rr(-.08,.08)),s)}}})}
function feather(cx,cz,n,h0,h1,spread,g){for(let i=0;i<n;i++)whole(()=>{const a=R()*6.28,q=Math.sqrt(R())*spread,x0=cx+Math.cos(a)*q,z0=cz+Math.sin(a)*q,h=rr(h0,h1)*g,lx=rr(-3,3),y0=at(x0,z0);for(let k=0;k<=h;k++){const t=k/h,x=x0+lx*t*t,s=sw(k,1.3);put(x,y0+k,z0,'#6fbf4a',s);
  if(k%4===2){const len=t>.88?1.6:3.4;for(let m=0;m<8;m++){const b=m/8*6.28+k;for(let j=1;j<=len;j++)put(x+Math.cos(b)*j,y0+k+j*.45,z0+Math.sin(b)*j,mix('#58b04a','#c8f27e',j/len*.6+t*.35),s)}}}})}
const FL=.9;
function frogbit(cx,cz,n,spread,g){n=Math.ceil(n*g);for(let i=0;i<n;i++){const a=R()*6.28,q=Math.sqrt(R())*spread,x=cx+Math.cos(a)*q,z=cz+Math.sin(a)*q,p=rr(1.8,3);for(let u=-3;u<=3;u++)for(let w=-3;w<=3;w++){const d=Math.hypot(u,w);if(d<=p)put(x+u,WATER+(i%3===0?1:0),z+w,d<.8?'#d6f5a0':mix('#5fc25a','#a6e76c',d/p*.7+rr(0,.2)),FL)}const up=i%3===0?1:0,rx=Math.round(x),rz=Math.round(z),long=Math.round(rr(4,10));for(let k=0;k<long+up;k++)put(rx+(k>5?1:0),WATER+up-1-k,rz,mix('#cfe3b0','#8fae78',k/9),FL)}}
/* the stalk is rooted beside the pad, on whichever side is clear */
function lily(cx,cz,p,open){whole(go=>{const w=go*1.3,ox=go?Math.cos(w)*(p*.8+go*.5):p*.8,oz=go?Math.sin(w)*(p*.8+go*.5):2,by=at(cx+ox,cz+oz),tall=WATER-by;for(let k=0;k<=tall*2;k++){const t=k/tall/2,bend=Math.sin(t*Math.PI);put(cx+ox*(1-t)+bend*3.2,by+t*tall,cz+oz*(1-t)-bend*2,mix('#7d5a48','#7fb35a',t),FL*t*t)}},0,24);
 for(let u=-p;u<=p;u++)for(let w=-p;w<=p;w++){const d=Math.hypot(u,w);if(d>p+.3||(u>0&&Math.abs(w)<u*.22&&d>1.5))continue;put(cx+u,WATER,cz+w,d>p-1?'#a7485a':(Math.round(Math.atan2(w,u)*5)%3===0||Math.round(d)%4===0)?'#8fd45e':'#4fae4f',FL);if(d>p-1){put(cx+u,WATER+1,cz+w,'#6fbf55',FL);put(cx+u,WATER+2,cz+w,'#8fd45e',FL)}}
 if(open)for(let m=0;m<12;m++){const a=m/12*6.28;for(let k=0;k<4;k++)put(cx-p*.2+Math.cos(a)*k*(m%2?1:.6),WATER+1+(m%2?k*.6:k*1.1),cz+Math.sin(a)*k*(m%2?1:.6),m%2?(k>2?'#ffb3cf':'#ffe3ee'):'#ffffff',FL)}}
/* a lawn of tiny leaves with a ragged edge, one to three cubes thick. moss is darker and lumpier */
function carpet(cx,cz,r,moss,g){const q=r*(.4+.6*g),a=R()*6,b=R()*6,[lo,hi]=moss?['#2f6b3a','#6f9f45']:['#3f9a3f','#a4dc63'];for(let x=-Math.ceil(q*1.4);x<=q*1.4;x++)for(let z=-Math.ceil(q*1.2);z<=q*1.2;z++){const w=Math.atan2(z,x),d=Math.hypot(x,z*1.2)/(q*(1+.2*Math.sin(w*3+a)+.12*Math.sin(w*5+b)));if(d>1||d>.78&&R()>.55)continue;
 const X=Math.round(cx+x),Z=Math.round(cz+z);if(Math.abs(X)>L/2-3||Math.abs(Z)>W/2-3)continue;const y=Math.round(sand(X,Z)),lump=.5+.3*Math.sin(X*.42+a)*Math.cos(Z*.5+b)+.3*hash(X,1,Z),n=d>.86?1:lump>(moss?.55:.72)?(moss&&lump>.86?3:2):1;for(let k=0;k<n;k++)put(X,y+k,Z,mix(lo,hi,.18+k*.24+hash(X,k,Z)*.5),k*.12);rug[X+L/2+(L+1)*(Z+W/2)]=Math.max(rug[X+L/2+(L+1)*(Z+W/2)],n)}}
const rug=new Uint8Array((L+1)*(W+1)),core=[];
/* a large jagged rock: slabs cut by leaning planes, so that no two look alike */
const ROCK={seiryu:['#4a535e','#8b97a2','#dfe6ea'],lava:['#3a2626','#6d4038','#2a1c1d'],sandstone:['#a87a4c','#dcb27c','#8c6038']};
function crag(cx,cz,w,h,d,kind,n){pid=kind;const[lo,hi,vein]=ROCK[kind],cut=[];seed=n*911+7;for(let i=0;i<7;i++){const a=i/7*6.283+rr(-.35,.35);cut.push([Math.cos(a),rr(.12,.62),Math.sin(a),rr(.72,1.02)])}const peak=[rr(-.3,.3),rr(-.25,.25)],lean=rr(-.16,.16),y0=ground(cx,cz)-2;
 const solidAt=(x,y,z)=>{const u=x/w,v=y/h,q=z/d;if(v>1)return false;for(const[a,b,c,e]of cut)if(a*(u-peak[0]*v)+b*v*1.15+c*(q-peak[1]*v)>e*(1-.12*Math.sin(v*9+a*5)))return false;return kind!=='sandstone'||Math.abs(u)+Math.abs(q)<1.5-.12*(Math.floor(y/3)%3)};
 for(let x=-Math.ceil(w*1.3);x<=w*1.3;x++)for(let z=-Math.ceil(d*1.3);z<=d*1.3;z++)for(let y=-3;y<=h;y++){if(!solidAt(x,y,z))continue;if(kind==='lava'&&hash(cx+x>>1,y>>1,cz+z>>1)>.9&&!solidAt(x*1.12,y+1.5,z*1.12))continue;
  if(solidAt(x+1,y,z)&&solidAt(x-1,y,z)&&solidAt(x,y+1,z)&&solidAt(x,y,z+1)&&solidAt(x,y,z-1)&&!(kind==='lava'&&!solidAt(x*1.16,y+2.2,z*1.16))){if(!((x|y|z)&1))core.push([cx+x,y0+y,cz+z]);continue}
  const t=y/h*.55+hash(cx+x,y,cz+z)*.3,band=kind==='sandstone'?(Math.floor((y+x*lean)/2.4)%3===0?.5:0):.25*Math.sin(x*.5+y*.35+n);put(cx+x,y0+y,cz+z,kind==='seiryu'&&Math.abs(Math.sin(x*.16+y*.21+z*.12+n))<.045?vein:kind==='lava'&&hash(x,y,z+n)>.82?vein:mix(lo,hi,t+band*.5))}}
const green=['#0e6f5c','#25b886','#1b9d74','#38b56b'],bronze=['#5b2f36','#a8574a','#8a4744','#d98a62'],light=['#3f9a45','#a6e06a','#7cc955','#a6e06a'];
/* driftwood: a leaning trunk with one branch, half sunk in the sand. The two largest tanks have the stump of a drowned tree instead, standing in the middle and breaking the surface */
const k=D.wood||1,Tr=D.tree,tg=t=>[k*(-32+72*t),k*(3-13*t+3*Math.sin(t*5))],trunk=t=>{if(Tr)return root0(t*.66);const[x,z]=tg(t);return{x,z,y:ground(-32*k,3*k)+k*(2.4+17*t+3*Math.sin(t*3.14)),r:k*(5.4-2*t)}},b0=Tr?null:trunk(.56),branch=t=>({x:b0.x+18*k*t,y:b0.y+26*k*t,z:b0.z-12*k*t,r:k*(3-1.8*t)});
pid='wood';const bark=['#6b4a35','#5a3d2c','#7d5940','#4c3326'];
/* the stump: thick roots gripping the sand, a hollow broken top above the water, a few snapped boughs. trunk() is its longest root, which animals climb */
const limb=(p,q,r0,r1,lift=0)=>t=>({x:p.x+(q[0]-p.x)*t,y:p.y+(q[1]-p.y)*t+lift*Math.sin(t*Math.PI),z:p.z+(q[2]-p.z)*t+1.5*Math.sin(t*7),r:r0+(r1-r0)*t});
const parts=[];let root0=null;if(Tr){const q=Tr.k,base=ground(Tr.x,Tr.z),mid=y=>[Tr.x+q*2.5*Math.sin(y*.03),Tr.z+q*2*Math.cos(y*.025)],girth=y=>{const t=(y-base)/(WATER-base);return q*(20+12*Math.exp(-t*6)-3.5*t)};
 for(const[a,l]of[[3.5,82],[.3,70],[.85,52],[1.4,58],[2.05,50],[2.65,66],[4.2,46],[4.95,44],[5.65,60]]){const x=Tr.x+Math.cos(a)*l*q,z=Tr.z+Math.sin(a)*l*.72*q,far=[x,ground(x,z)+1.5,z],f=limb({x:far[0],y:far[1],z:far[2]},[Tr.x,base+27*q,Tr.z],3*q,9.5*q,-6*q);if(!root0)root0=f;parts.push([f,Math.round(l*1.7*q)]);
  /* each root splits part of the way along */
  if(f!==root0){const p=f(.42),b=a+(Math.sin(a*9)>0?.62:-.62),m=l*.52*q,u=p.x+Math.cos(b)*m,v=p.z+Math.sin(b)*m*.8;parts.push([limb(p,[u,ground(u,v)-1,v],3.4*q,1.2*q,3*q),Math.round(l*.95*q)])}}
 for(const[h,a,l,up]of[[.36,.5,40,15],[.55,2.7,34,17],[.72,5.6,30,13]]){const y=base+(WATER-base)*h,[x,z]=mid(y),e=[x+Math.cos(a)*l*q,y+up*q,z+Math.sin(a)*l*.8*q],f=limb({x,y,z},e,5*q,2.4*q,3*q);parts.push([f,Math.round(66*q)]);const p=f(.68);parts.push([limb(p,[p.x+Math.cos(a+.9)*13*q,p.y+12*q,p.z+Math.sin(a+.9)*11*q],2*q,.9*q),Math.round(30*q)])}
 pid='wood';const bk=['#6b4a35','#5a3d2c','#7d5940','#4c3326'],top0=WATER+15*q;
 for(let y=Math.floor(base-2);y<=top0+9*q;y++){const[mx,mz]=mid(y),g=girth(y),n=Math.ceil(g+3);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const d=Math.hypot(a,b),w=Math.atan2(b,a),ridge=g+1.3*q*Math.sin(w*7+y*.045)+.8*q*Math.sin(w*13-y*.07);if(d>ridge)continue;
   /* the top snapped off unevenly, and the heart has rotted away */
   if(y>top0+q*(7*Math.sin(w*2+1)+4*Math.sin(w*5)+2.5*hash(Math.round(w*9),3,7)))continue;const open=y>WATER-20*q,shell=ridge-(open?4.2*q:2.4);if(d<shell){if(!open)core.push([mx+a,y,mz+b]);continue}
   const inside=open&&d<shell+1.2,damp=.985-.035*days/6;put(mx+a,y,mz+b,inside?'#33221a':hash(Math.round(mx+a),y,Math.round(mz+b)+9)>damp?'#5d6340':bk[Math.floor(hash(Math.round(w*8),y>>4,1)*4)])}}
 core.push(...Array.from({length:Math.ceil(24*q)},(_,i)=>[mid(WATER)[0],WATER-i,mid(WATER)[1]]))}else parts.push([trunk,90],[branch,44]);
/* fallen branches lying on the sand, each with a side twig */
for(const[x,z,a,l,w]of D.sticks||[]){const e=[x+Math.cos(a)*l,z+Math.sin(a)*l*.5],y=ground(x,z)+w*.6,f=limb({x,y,z},[e[0],ground(...e)+w*.8+l*.12,e[1]],w,w*.5,l*.05);parts.push([f,Math.ceil(l*1.7)]);const p=f(.52);parts.push([limb(p,[p.x+Math.cos(a-1)*l*.36,p.y+l*.24,p.z+Math.sin(a-1)*l*.3],w*.7,w*.35),Math.ceil(l*.7)])}
for(const[f,n]of parts)for(let i=0;i<=n;i++){const c=f(i/n),q=Math.ceil(c.r);for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++)for(let e=-1;e<=1;e++)if(a*a+b*b<=c.r*c.r+.3&&(c.r<5.5||a*a+b*b>(c.r-2.4)**2))put(c.x+e*.5,c.y+a,c.z+b,(Tr?a>0&&hash(Math.round(c.x+e*.5),Math.round(c.y+a),Math.round(c.z+b))>.97:a>c.r*.55&&hash(i>>2,b,5)>.95-.33*days/6)?(Tr?'#5d6340':'#5f8f4e'):bark[Math.floor(hash(i>>2,Math.round(Math.atan2(a,b)*3),1)*4)])}
pid='granite';const granite=(cx,cz,a,h,b,c)=>{const y0=at(cx,cz)-1;for(let x=-a;x<=a;x++)for(let y=-2;y<=h;y++)for(let z=-b;z<=b;z++)if((x/a)**2+(y/h)**2+(z/b)**2<=1){const q=hash(cx+x|0,y,cz+z|0);put(cx+x,y0+y,cz+z,q>.9?'#5f5c66':q>.8?'#d6cfcb':mix(c,'#c9c3c4',y/h*.45+q*.12))}};
for(const q of D.stone)granite(...q);
for(const[sx,sz,k]of D.slate?(Array.isArray(D.slate[0])?D.slate:[D.slate]):[]){pid='slate';[[0,0,12,6.4],[1.5,-.6,10,5.8],[-1,.5,9.4,5.2],[1,0,7.4,4.6],[-.6,.3,5,3.6]].forEach(([dx,dz,a,b],n)=>{a*=k;b*=k;for(let x=-a;x<=a;x++)for(let z=-b;z<=b;z++){if(Math.abs(x)/a+Math.abs(z)/b>1.62+hash(x,n,z)*.2)continue;for(let y=n?0:-2;y<2;y++)put(sx+dx+x,at(sx,sz)+n*2+y,sz+dz+z,y===1?mix('#4d5668','#7a869a',hash(x>>1,n,z>>1)):'#3a4152')}});
}
for(const[dx,dz]of D.dragon?(Array.isArray(D.dragon[0])?D.dragon:[D.dragon]):[]){pid='dragon';for(let x=-11;x<=11;x++)for(let y=-2;y<=18;y++)for(let z=-7;z<=7;z++){const e=hash(Math.floor((x+21)/3),Math.floor((y+3)/3),Math.floor((z+20)/3)),q=(x/10)**2+(z/6.6)**2+(Math.max(0,y)/(17-Math.abs(x+2)*.7))**2;if(q>.72+e*.42)continue;if(e<.2&&q>.42)continue;put(dx+x,at(dx,dz)+y,dz+z,mix(e>.6?'#c08a52':'#a87040','#e6b67a',y/18*.5+hash(x,y,z)*.22))}
}
for(const q of D.crag||[])crag(...q);
hard=new Set(V.keys());
/* the lawn thickens up the slopes and thins to bare sand in the hollow */
plant('grass',3,0,g=>{const N=Math.round(D.grass*g);for(let i=0;i<N;i++){const x=rr(-98,98)*fx,z=rr(-54,46)*fz,X=Math.abs(x)/(102*fx),want=Math.pow(X,1.7)*1.05+Math.pow(Math.max(0,-z/(58*fz)),1.3)*.8-(z>14*fz?.34*(1-X):0);if(R()>want)continue;const h=rr(3,8.5)*(.6+.4*g),lx=rr(-1.6,1.6),y0=at(x,z);for(let k=0;k<h;k+=.7)put(x+lx*(k/h)**2,y0+k,z,mix(G[1],G[4],k/h*.8+rr(0,.15)),sw(k,2.2))}});
(D.carpet||[]).forEach(([x,z,q,d,m],i)=>plant(m?'moss':'carpet',150+i,d,g=>carpet(x,z,q,m,g)));
D.penny.forEach(([x,z,r,h,n,d],i)=>plant('penny',20+i,d,g=>bush(x,z,r,h,n,g)));
D.sword.forEach(([x,z,n,h,q,w,d],i)=>plant('sword',31+i,d,g=>sword(x,z,n,h,q,w,green,g)));
D.bronze.forEach(([x,z,n,h,q,w,d],i)=>plant('bronze',33+i,d,g=>sword(x,z,n,h,q,w,bronze,g)));
D.chain.forEach(([x,z,d],i)=>plant('chain',40+i,d,g=>sword(x,z,10,D.chainTop+i%3,7,.8,light,g)));
D.tape.forEach(([x,z,n,a,b,d],i)=>plant('tape',60+i,d,g=>straps(x,z,n,a,b,6*Math.min(1,fx+.15),g)));
D.scarlet.forEach(([x,z,n,a,b,q,d],i)=>plant('scarlet',70+i,d,g=>redstem(x,z,n,a,b,q,...[['#7c5a34','#ff5a4e'],['#6d6a38','#ff8a5c'],['#7c5a34','#ff6f6a']][i%3],g)));
D.feather.forEach(([x,z,n,a,b,q,d],i)=>plant('cabomba',80+i,d,g=>feather(x,z,n,a,b,q,g)));
D.stem.forEach(([x,z,h,l,n,q],i)=>plant('aninga',90+i,i%3+1,g=>stem(x,z,h,l,n,q,g)));
/* pebbles gather in the hollows round the bigger pieces */
hard=null;pid='granite';seed=4321;for(let i=0;i<110*fx;i++){const[bx,bz]=D.pebbles[i%D.pebbles.length],x=bx+rr(-13,13)*fx,z=bz+rr(-6,7)*fz,p=rr(.8,2),c=['#b9a99a','#8f8890','#d9c7ae','#74707c','#a98a70'][i%5];if(z>26*fz)continue;for(let u=-2;u<=2;u++)for(let w=-2;w<=2;w++)if(Math.hypot(u,w)<=p){const y=ground(x,z);put(x+u,y,z+w,c);if(p>1.5&&Math.hypot(u,w)<.8)put(x+u,y+1,z+w,mix(c,'#ffffff',.18))}}
hard=new Set([...V].filter(([,v])=>PLANTS[v[5]]&&/wood|granite|slate|seiryu|lava|sandstone|dragon/.test(v[5])).map(q=>q[0]));
D.float.forEach(([x,z,n,q,d],i)=>plant('frogbit',110+i,d,g=>frogbit(x,z,n,q,g)));
D.lily.forEach(([x,z,a,b,d,open],i)=>plant('lily',120+i,d,g=>lily(x,z,Math.round(a+b*g),open?flower:false)));
/* room(x,y,z): distance to the nearest leaf, wood or stone, up to 10. Swaying leaves count over their whole swing. */
const C=2,Y0=6,nx=L/C,ny=Math.max(44,Math.ceil((WATER+2)/2)),nz=W/C,F=new Float32Array(nx*ny*nz).fill(10),solid=new Set();
for(const[x,y,z,,w,id]of[...V.values(),...core])if(id!=='carpet'&&id!=='moss')for(const k of w>.6?[-w,0,w]:[0]){const i=Math.floor((x+k+L/2)/C),j=Math.floor((y-Y0)/C),l=Math.floor((z+k*.6+W/2)/C);if(j<ny&&i>=0&&j>=0&&l>=0&&i<nx&&l<nz)solid.add(i+nx*(j+ny*l))}
/* squared distance in cells, one direction after another, up to five cells away */
{const SQ=[0,1,4,9,16,25],n=F.length;let A=new Uint8Array(n).fill(99),B=new Uint8Array(n);for(const q of solid)A[q]=0;
 for(const[step,len]of[[1,nx],[nx,ny],[nx*ny,nz]]){for(let q=0;q<n;q++){const p=Math.floor(q/step)%len;let m=A[q];for(let k=1;k<6;k++){const d=SQ[k];if(d>=m)break;if(p>=k&&A[q-k*step]+d<m)m=A[q-k*step]+d;if(p+k<len&&A[q+k*step]+d<m)m=A[q+k*step]+d}B[q]=m}[A,B]=[B,A]}
 for(let q=0;q<n;q++)if(A[q]<=25)F[q]=Math.sqrt(A[q])*C}
const room=(x,y,z)=>{const c=(v,n)=>Math.max(0,Math.min(n-1.001,v)),a=c((x+L/2)/C-.5,nx),b=c((y-Y0)/C-.5,ny),d=c((z+W/2)/C-.5,nz),i=a|0,j=b|0,k=d|0,u=a-i,v=b-j,w=d-k,g=(p,q,r)=>F[i+p+nx*(j+q+ny*(k+r))];
 return(1-w)*((1-v)*((1-u)*g(0,0,0)+u*g(1,0,0))+v*((1-u)*g(0,1,0)+u*g(1,1,0)))+w*((1-v)*((1-u)*g(0,0,1)+u*g(1,0,1))+v*((1-u)*g(0,1,1)+u*g(1,1,1)))};
/* floor(x,z): the sand, or the top of a carpet lying on it, smoothed so that nothing walks in steps */
const soft=new Float32Array(rug.length);if(D.carpet)for(let z=2;z<W-1;z++)for(let x=2;x<L-1;x++){let n=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)n+=rug[x+a+(L+1)*(z+b)];soft[x+(L+1)*z]=n/25*1.25}
const floor=(x,z)=>{const a=Math.round(x+L/2),b=Math.round(z+W/2);return ground(x,z)+(a<0||b<0||a>L||b>W?0:soft[a+(L+1)*b])};
/* cover(x,z): how high the low things stand above the sand here, for the stingray to clear. Tall stems do not count: it brushes past those */
const lowest=new Uint8Array((L+1)*(W+1));for(const[x,y,z,,w]of V.values())if(w<.89){const h=y-sand(x,z);if(h>0&&h<20){const i=x+L/2+(L+1)*(z+W/2);if(h+1>lowest[i])lowest[i]=h+1}}
/* tall(x,z): the same with nothing left out but lone stems and floating plants, so that the stingray knows what to swim round */
const peak=new Uint8Array(lowest.length);{const soft=/aninga|frogbit|lily|cabomba|tape|grass|carpet|moss/;const lift=(x,y,z)=>{const i=Math.round(x)+L/2+(L+1)*(Math.round(z)+W/2),h=y-sand(Math.round(x),Math.round(z));if(h>peak[i]&&h<250)peak[i]=h};for(const[x,y,z,,,id]of V.values())if(!soft.test(id)&&Math.abs(x)<=L/2&&Math.abs(z)<=W/2)lift(x,y,z);for(const[x,y,z]of core)if(Math.abs(x)<=L/2&&Math.abs(z)<=W/2)lift(x,y,z)}
const tall=(x,z)=>{const a=Math.round(x+L/2),b=Math.round(z+W/2);return a<0||b<0||a>L||b>W?99:peak[a+(L+1)*b]};
const cover=(x,z)=>{const a=Math.round(x+L/2),b=Math.round(z+W/2);return a<0||b<0||a>L||b>W?0:lowest[a+(L+1)*b]};
/* top of the leafy mounds, for shrimp to graze over */
const top=(x,z)=>{for(let y=60;y>5;y--){const q=V.get(key(Math.round(x),y,Math.round(z)));if(q)return q[5]==='penny'||q[5]==='dragon'||q[5]==='slate'||q[5]==='granite'?y+.5:0}return 0};
return{lost,tall,L,W,H,WATER,size:growth.size??2,ground,floor,room,top,cover,trunk,trunkLen:Tr?66*Tr.k:76*fx,vox:[...V.values()],map:V,PLANTS}}
return{make,PLANTS,SIZES,key};
})();
if(typeof module!=='undefined')module.exports=Scene;
