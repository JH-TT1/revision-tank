/* Voxel models. x runs tail (0) to snout, y is up, z is sideways. Every species is described by
   an outline, a width, fins and a colour rule, then filled in with small cubes. */
const Models=(()=>{
const hash=(x,y,z)=>{let h=Math.imul(x*374761393^y*668265263^z*2147483647,1274126177);h^=h>>>13;h=Math.imul(h,1103515245);return((h^h>>>16)>>>0)/4294967296};
const at=(pts,x)=>{if(x<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(x<=pts[i][0]){const[a,b]=pts[i-1],[c,d]=pts[i],t=(x-a)/(c-a),s=t*t*(3-2*t)*.5+t*.5;return b+(d-b)*s}return pts[pts.length-1][1]};
const inside=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
const box=p=>[Math.floor(Math.min(...p.map(q=>q[0]))),Math.ceil(Math.max(...p.map(q=>q[0]))),Math.floor(Math.min(...p.map(q=>q[1]))),Math.ceil(Math.max(...p.map(q=>q[1])))];
function build(d){
 const V=new Map(),set=(x,y,z,c,w=0)=>V.set(x+','+y+','+z,[x,y,z,c,w]),get=(x,y,z)=>V.get(x+','+y+','+z);
 if(d.up){const x0=Math.ceil(d.up[0][0]),x1=Math.floor(d.up[d.up.length-1][0]);
  for(let x=x0;x<=x1;x++){const u=at(d.up,x),l=at(d.lo,x),yc=(u+l)/2,h=(u-l)/2+.45,wx=d.w*at(d.wp||[[x0,.3],[x0+(x1-x0)*.35,.8],[x0+(x1-x0)*.65,1],[x1,.45]],x);
   for(let y=Math.round(l);y<=Math.round(u);y++){const q=1-((y-yc)/h)**2;if(q<=0)continue;const hw=Math.round(wx*Math.pow(q,d.sq||.5));
    for(let z=-hw;z<=hw;z++)set(x,y,z,d.col(x,y,z,(y-yc)/h,(x-x0)/(x1-x0)))}}}
 for(const f of d.fins||[]){const[a,b,c,e]=box(f.p),C=typeof f.c==='function'?f.c:()=>f.c;
  for(let x=a;x<=b;x++)for(let y=c;y<=e;y++){if(!inside(f.p,x+.01,y+.01))continue;
   if(f.flat!==undefined){for(const s of[1,-1])if(!get(x,f.flat,s*y))set(x,Math.round(f.flat+(f.rise||0)*(y-c)),s*y,C(x,y),(f.flap||0)*(y-c))}
   else if(f.side!==undefined){const root=f.p[0],dist=Math.hypot(x-root[0],y-root[1]);for(const s of[1,-1]){const z=s*Math.round(f.side+dist*(f.splay||.3));if(!get(x,y,z))set(x,y,z,C(x,y),(f.flap||.12)*dist*s)}}
   else if(!get(x,y,0))set(x,y,0,C(x,y))}}
 if(d.extra)d.extra(set,get);
 if(d.eye){const{x,y,r=1,ring='#fff',pupil='#111318',top}=d.eye;
  for(const s of[1,-1])for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const q=Math.hypot(i,j);if(q>r+.45)continue;
   const c=q<(r>1.2?1.05:.5)?pupil:ring;
   if(top){let k=20;while(k>-20&&!get(x+i,k,s*(top+j)))k--;if(k>-20)set(x+i,k,s*(top+j),c)}
   else{let k=14;while(k>0&&!get(x+i,y+j,s*k))k--;if(get(x+i,y+j,s*k))set(x+i,y+j,s*k,c)}}}
 const vox=[...V.values()],lim=k=>[Math.min(...vox.map(v=>v[k])),Math.max(...vox.map(v=>v[k]))],X=lim(0),Y=lim(1),Z=lim(2),s=d.s;
 const body=vox.filter(v=>v[4]===0);
 return{...d,vox,cx:(X[0]+X[1])/2,cy:(Y[0]+Y[1])/2,y0:Y[0]-.5,len:(X[1]-X[0]+1)*s,hh:(Y[1]-Y[0]+1)/2*s,hw:Math.max(...body.map(v=>Math.abs(v[2]))) *s+.5*s,zw:(Z[1]+.5)*s,x1:X[1]};
}
const mir=p=>p.map(([x,y])=>[x,-y]);
const S={};
const tetra=(full)=>({up:[[4,1],[8,2.2],[13,3.2],[17,2.6],[20,.6]],lo:[[4,-1],[8,-2.1],[13,-3.1],[17,-2.3],[20,-.5]],w:1.8,
 col:(x,y,z,v,t)=>v>.62?'#4a6f5f':v>.02&&x>5?(v>.45?'#17b9f2':'#3fe6ff'):(full?x<18:x<13)?(v<-.75&&x>11?'#ffd9d2':'#ff2e3b'):v>-.1?'#c9d6d6':'#eef3f2',
 fins:[{p:[[5,.9],[1,4],[-.6,4],[1.6,0],[-.6,-4],[1,-4],[5,-.9]],c:(x)=>x>2?(full?'#ff6a66':'#f06a6a'):'#c4d6d6'},{p:[[13,3],[10.4,6.6],[8.6,6],[9.4,2.4]],c:'#bcd0d0'},{p:[[10,-2.4],[7,-5.4],[5.6,-4.6],[7,-1.6]],c:'#d3bfc0'},{p:[[14,-3],[12.4,-5.2],[11.6,-3]],c:'#d9e4e4'}],
 eye:{x:17,y:1,r:1,ring:'#d8f6ff'}});
S.neon={name:'Neon tetra',latin:'Paracheirodon innesi',does:'Shoals through mid-water',...tetra(false)};
S.cardinal={name:'Cardinal tetra',latin:'Paracheirodon axelrodi',does:'Shoals, a little lower down',...tetra(true)};
{const up=[[5,1.6],[7,4],[10,8.6],[14,11.6],[18,12],[22,10.4],[25,7.4],[28,2.8],[29.4,1]],lo=mir(up);
const dor=[[23,9],[20,14.4],[14,17],[9,16.4],[5.4,12],[6.6,3]];
const disc=q=>{const fin=(x,y)=>{const k=Math.abs(y)-at(up,x),l=(x<8?6.5:x<20?5.4:2.6);return k>l-1.2?q.edge:k>l-2.6?q.dark:(x+Math.round(y))%3?q.fin:q.fin2};
 return{col:(x,y,z,v)=>{const wave=Math.round(y+1.5*Math.sin(x*.55)),lines=q.all?wave%3===0:(Math.abs(v)>.5||x>23)&&wave%4===0&&Math.abs(v)<.93;if(q.line&&lines)return q.line;
  if(q.eyebar&&Math.abs(x-25)<1)return q.eyebar;if(q.bar&&[8,11.5,15,18.5,22].some(b=>Math.abs(x-b-1.2*(1-v*v))<.6))return q.bar;if(q.spot&&hash(x>>1,y>>1,9)>.7)return q.spot;return v>.55?q.top:v<-.5?q.low:q.mid},
 fins:[{p:dor,c:fin},{p:mir(dor),c:fin},{p:[[7,2.6],[3,5],[-.4,6],[-.4,-6],[3,-5],[7,-2.6]],c:(x,y)=>x<1?q.edge:x<2?q.dark:(y&1)?q.tail:q.fin2},{p:[[22,-10],[18.6,-19],[17,-19],[18,-10.6]],c:(x,y)=>y<-16?q.edge:q.fin},{p:[[21,0],[16,3.4],[14.4,0],[17,-2.6]],side:2,splay:.35,flap:.16,c:q.pec}]}};
S.discus={name:'Discus',latin:'Symphysodon aequifasciatus',does:'Glides slowly in a loose group',up,lo,w:2.7,eye:{x:25,y:2,r:1.4,ring:'#ff3126'},forms:{
 'Striped wild type':disc({top:'#e07a30',mid:'#ffa03f',low:'#ffb84f',line:'#4fd8e0',bar:'#c4541f',eyebar:'#5a2b1d',edge:'#58e0dc',dark:'#1d1a22',fin:'#b8472c',fin2:'#d4622f',tail:'#f2b45a',pec:'#ffd08a'}),
 'Blue diamond':disc({top:'#1f9ed0',mid:'#3cc4ea',low:'#6fdcf2',edge:'#a8f2f6',dark:'#1a4a78',fin:'#2388bf',fin2:'#3fb4dc',tail:'#8be4f2',pec:'#c5f5fa'}),
 'Red melon':disc({top:'#e8402c',mid:'#ff5a36',low:'#ff8a52',edge:'#ffe9d8',dark:'#c22a22',fin:'#e23a2a',fin2:'#ff6a42',tail:'#ffc9a8',pec:'#ffd9c2'}),
 'Pigeon blood':disc({top:'#fff0dc',mid:'#ffe2bd',low:'#fff3e2',line:'#ff7a2e',all:1,edge:'#8fe6ea',dark:'#2a2026',fin:'#f2783a',fin2:'#ffb27a',tail:'#ffe2bd',pec:'#fff0dc'})}};}
{const bar=x=>Math.abs(x-21)<1||Math.abs(x-14.6)<1.5||Math.abs(x-8)<.9,up=[[6,1.6],[9,4.6],[13,8],[17,8.4],[21,5.8],[24,2.6],[25.6,.8]];
const dor=[[18.5,7.6],[14,18],[9,25],[6.6,26],[7.4,20],[10.4,11],[8.4,3.8]];
const ang=q=>({col:(x,y,z,v)=>q.patch?(hash(x>>2,(y+30)>>2,q.patch)>.72&&x<20?'#23232b':v>.35&&x>12?'#ff9a3a':hash(x,y,3)>.8?'#e6e2da':'#fbf8f1'):bar(x)&&!q.black?'#23232b':v>.72&&x>15&&!q.black?'#e2c04c':hash(x,y,3)>.8?q.b:v<-.3?q.c:q.a,
 fins:[{p:dor,c:(x,y)=>!q.patch&&!q.black&&bar(x+(y-9)*.42)?'#23232b':(x+y)%3?q.f:q.g},{p:mir(dor),c:(x,y)=>!q.patch&&!q.black&&bar(x+(-y-9)*.42)?'#23232b':(x+y)%3?q.f:q.g},{p:[[7.4,2.2],[2,6],[-.4,7.6],[1.6,0],[-.4,-7.6],[2,-6],[7.4,-2.2]],c:(x,y)=>x===4&&!q.black?'#5b626c':(y&1)?q.f:q.a},{p:[[20.4,-5.6],[16.4,-20],[15.2,-20],[18.8,-5.6]],c:q.c},{p:[[19,0],[15.6,2.4],[14.6,-.6],[17.4,-2]],side:1.4,splay:.4,flap:.18,c:q.f}]});
S.angelfish={name:'Angelfish',latin:'Pterophyllum scalare',does:'Drifts among the tall plants',up,lo:mir(up),w:2.1,eye:{x:21,y:2,r:1.2,ring:'#ff9a2e'},forms:{
 'Silver':ang({a:'#d9e2e3',b:'#b9c6ca',c:'#f4f7f5',f:'#c9d3d4',g:'#a9b5ba'}),'Black lace':ang({black:1,a:'#34343f',b:'#4a4a58',c:'#2a2a33',f:'#2b2b35',g:'#44444f'}),'Koi':ang({patch:5,a:'#fbf8f1',b:'#e6e2da',c:'#ffffff',f:'#ece7dd',g:'#d6d0c5'})}};}
S.puffer={name:'Figure 8 puffer',latin:'Dichotomyctere ocellatus',does:'Hovers and pokes about, always curious',up:[[4,1.4],[8,2],[13,3.1],[18,3.2],[21.4,2.4],[24,1]],lo:[[4,-1.3],[8,-1.9],[13,-2.8],[18,-2.7],[21.4,-1.8],[24,-.9]],w:3.5,wp:[[4,.3],[8,.55],[14,1],[20,.98],[24,.42]],
 col:(x,y,z,v)=>{if(v<-.3)return v<-.65?'#fbf6e6':'#efe8cf';if(x>22.6)return'#d9a78f';const s=Math.atan2(z,y+1.6)*4.1,r=(a,b)=>Math.hypot(x-a,Math.abs(s)-b);
  if(r(8,3.4)<1.2)return'#17160f';if(r(8,3.4)<2.1)return'#e4ea4a';for(const c of[16.6,12.2]){const q=Math.hypot(x-c,s);if(Math.abs(q-2.1)<.55)return'#dbe63c'}
  if(Math.abs(Math.abs(s)-4.6)<.5&&x>10&&x<21)return'#c9d838';if(Math.abs(x-20)<.5)return'#c9d838';return hash(x,y,z)>.75?'#3c4a1c':'#4b5a22'},
 fins:[{p:[[5,1.6],[-.4,3],[-.4,-3],[5,-1.6]],c:(x,y)=>(y&1)?'#e9c25b':'#d6a742'},{p:[[10,2],[7.4,5],[5.8,4.4],[7,1.4]],c:'#cdbb62'},{p:[[9.6,-2],[7,-5],[5.6,-4.4],[6.8,-1.4]],c:'#e2d38a'},{p:[[16,0],[12.8,2],[11.8,-.4],[13,-2.2]],side:3.4,splay:.5,flap:.3,c:'#eadf9a'}],
 eye:{x:20,y:1,r:1.1,ring:'#4fe0b0'}};
S.archer={name:'Archer fish',latin:'Toxotes jaculatrix',does:'Patrols just under the surface',up:[[5,1.7],[9,4.6],[13,5.6],[18,4],[23,1.8],[25.6,.6]],lo:[[5,-1.7],[9,-3.8],[13,-5.2],[18,-4.8],[22,-2.6],[25.6,-.6]],w:2.6,
 col:(x,y,z,v)=>v>-.12&&[21.4,17.2,12.8,8.6].some((b,i)=>Math.abs(x-b)<(i?1.25:.8)*(.55+.6*v))?'#1b1d20':v>.7?'#a9a765':v>.2?'#d8dcc4':hash(x,y,1)>.82?'#cfd9da':'#f1f5f3',
 fins:[{p:[[13,5.2],[9.4,10],[7,9.4],[7.6,3.4]],c:(x,y)=>y>8?'#1b1d20':'#e3cf55'},{p:[[12.4,-4.8],[8.6,-8.8],[6.8,-8],[7.4,-3]],c:(x,y)=>y<-7?'#1b1d20':'#e3cf55'},{p:[[6,1.9],[-.4,5],[-.4,-5],[6,-1.9]],c:(x,y)=>x<1?'#d3b83e':(y&1)?'#efdd6e':'#e3cf55'},{p:[[19,-4.4],[16,-7.4],[15,-4.6]],c:'#e8e6cf'},{p:[[18.4,-.6],[14.6,1.4],[14,-2]],side:2,splay:.4,flap:.16,c:'#f3f4e2'}],
 eye:{x:22,y:0,r:1.1,ring:'#f4e6a0'}};
S.cory={name:'Sterbai cory',latin:'Corydoras sterbai',does:'Potters over the sand in a small group',up:[[4,1.7],[8,3],[12,5],[15,4.6],[18,2.4],[20,-.2]],lo:[[4,-1.1],[8,-2.3],[14,-2.8],[18,-2.8],[20,-2.2]],w:3.2,
 col:(x,y,z,v)=>v<-.6?'#f0ddc4':(x*7+y*3)%5===0||(x>13&&(x+y*2)%3===0)?'#f7ead2':v>.4?'#3b3036':'#544149',
 fins:[{p:[[14.6,4.6],[12,10],[10,9],[9.6,3.4]],c:(x,y)=>(x+y)&1?'#cbb79e':'#6d5a5c'},{p:[[7,2.4],[5,5],[4.4,1.6]],c:'#b9a690'},{p:[[5,1.4],[1,5],[-.4,5],[1.4,.2],[-.4,-3.4],[1,-3.4],[5,-1]],c:(x,y)=>(x+y)%3?'#d9c7ac':'#5f4d52'},{p:[[15.6,2.4],[11.4,6.4],[10.6,5],[12.6,2.4]],flat:-2,c:'#ff9a2a'},{p:[[10,1.8],[7,4.4],[7,2]],flat:-2,c:'#ffb655'}],
 extra:(set)=>{for(const s of[1,-1]){set(20,-3,s,'#e2b99a');set(21,-3,s*2,'#e2b99a')}},
 eye:{x:16,y:2,r:1,ring:'#f3d9a8'}};
S.hatchet={name:'Hatchetfish',latin:'Gasteropelecus sternicla',does:'Hangs in a group right at the surface',up:[[4,1],[8,1.9],[17,1.8],[18.4,.8]],lo:[[4,-.9],[7,-2.4],[10,-6.6],[13,-7.6],[16,-4.2],[18.4,-.4]],w:1.7,
 col:(x,y,z,v)=>y>=1&&v>.55?'#6f7d62':y===0?'#2d3a3f':y===1?'#e9d98a':hash(x,y,2)>.72?'#a9bcc4':'#dfeaee',
 fins:[{p:[[5,1],[1,4],[-.4,4],[1.6,0],[-.4,-4],[1,-4],[5,-1]],c:'#d3dedf'},{p:[[8.4,1.8],[6,4],[5.4,1.4]],c:'#cdd9da'},{p:[[13.4,0],[5.6,4.6],[5,3.4],[11,-1.6]],side:1.4,splay:.62,flap:.3,c:'#eef6f6'}],
 eye:{x:16,y:0,r:1.1,ring:'#fff6cf'}};
{const up=[[5,2],[9,4.8],[14,5.8],[18,4.6],[21,1.8],[22.6,.4]],lo=[[5,-2],[9,-4.4],[14,-5.2],[18,-4],[21,-1.8],[22.6,-.6]];
const spark=(x,y,c)=>(x*3+y*5)%4===0?'#3fc4ff':c;
S.ram={name:'German blue ram',latin:'Mikrogeophagus ramirezi',does:'Stays low, often in pairs',up,lo,w:2.6,
 col:(x,y,z,v)=>Math.abs(x-19-v*.8)<.8?'#1d1b22':Math.hypot(x-12.4,y-2)<1.9?'#1d1b22':x>17?(v<-.2?'#ff8b5a':'#ffce3a'):v<-.35&&x>11?spark(x,y,'#ff7f7a'):spark(x,y,x<10?'#e7a53a':'#ffd457'),
 fins:[{p:[[17.4,4.8],[17,11],[15.4,11.4],[14,9.4],[8,9.6],[4,8.4],[6.6,3]],c:(x,y)=>x>15?'#1d1b22':y>8.6?'#ff6a3c':spark(x,y,'#f3b13e')},{p:[[13,-5],[9,-8.6],[5,-8],[6.6,-2.8]],c:(x,y)=>y<-7?'#ff5e52':spark(x,y,'#e58a3e')},{p:[[6,2.2],[-.2,5],[-.2,-5],[6,-2.2]],c:(x,y)=>spark(x,y,'#f3b13e')},{p:[[17,-4],[14.6,-9],[13.4,-8.6],[14.4,-4.6]],c:(x,y)=>y<-7?'#3fc4ff':'#e0452f'},{p:[[17,-.4],[13.4,1.8],[12.8,-1.4]],side:2,splay:.42,flap:.2,c:'#ffeab0'}],
 eye:{x:19,y:1,r:1.2,ring:'#ff3a2a'}}}
S.pleco={name:'Bristlenose pleco',latin:'Ancistrus cirrhosus',does:'Clings to glass and driftwood',up:[[4,1],[10,2.4],[18,4],[24,3.4],[28.4,.8]],lo:[[4,-.6],[10,-1],[28.4,-1]],w:5.6,wp:[[4,.2],[10,.5],[17,.9],[23,1],[27,.86],[28.4,.6]],sq:.35,
 col:(x,y,z,v)=>y<=-1?'#d8c49c':(hash(x>>1,y>>1,(z+20)>>1)>.76)?'#d9b36a':v>.3?'#4d3d2b':'#5f4a33',
 fins:[{p:[[19,3.4],[17.4,9.6],[12,8.6],[11,2]],c:(x,y)=>(x+y)%3?'#6d5638':'#d9b36a'},{p:[[5,1.6],[1,5],[-.4,5],[-.4,-1.4],[5,-1.4]],c:(x,y)=>(x+y)%3?'#6d5638':'#d9b36a'},{p:[[23,4.6],[17,10.4],[14.6,9.6],[18,4]],flat:0,c:(x,y)=>(x+y)%3?'#6d5638':'#d9b36a'},{p:[[13.4,2.4],[9,6.6],[7.6,5.4],[10,2]],flat:0,c:'#6d5638'}],
 extra:(set)=>{for(const[x,y,z]of[[29,1,0],[30,1,0],[29,1,2],[30,2,2],[29,1,-2],[30,2,-2],[28,2,4],[29,3,5],[28,2,-4],[29,3,-5],[27,3,1],[28,4,1],[27,3,-1],[28,4,-1]])set(x,y,z,'#a98a5c')},
 eye:{x:22,top:4,r:.6,ring:'#e9c36a'}};
const rayForm=q0=>({extra:(set)=>{const cx=29,R=13;const spots=[[29,0],[34,5],[34,-5],[24,5],[24,-5],[29,9],[29,-9],[20,0],[37,0],[21,8.6],[21,-8.6],[36,8.8],[36,-8.8]];
  for(let x=14;x<=43;x++)for(let z=-13;z<=13;z++){const q=Math.hypot((x-cx)/(R+(x>cx?.6:0)),z/R);if(q>1)continue;const h=Math.round(3.4*Math.sqrt(1-q*q)),w=(Math.abs(z)/R)**2;
   for(let y=0;y<=h;y++){let c=y===0?'#efe3cf':q>.93?q0.rim:hash(x,y,z)>.8?q0.b:q0.a;if(y===h&&y>0)for(const[a,b]of spots){const r=Math.hypot(x-a,z-b);if(r<(q0.big?1.5:1.05))c=q0.in;else if(r<2.1)c=q0.out}set(x,y,z,c,w)}}
  for(let x=0;x<=17;x++)for(let z=x>8?-1:0;z<=(x>8?1:0);z++)for(let y=0;y<=(x>10?1:0);y++)set(x,y,z,x%4<1?q0.tail:q0.b);
  for(const s of[1,-1])for(let i=0;i<4;i++)for(let k=0;k<=3-i;k++)set(16+i,0,s*(2+k+i),q0.a);
  for(let z=-2;z<=2;z++)set(z*z>3?38:37,0,z,'#a8705f');for(const s of[1,-1]){set(40,0,s*2,'#8d6a58');for(let k=0;k<4;k++)set(31+k,0,s*(4+(k>>1)),'#c9a58f',.1)}
  for(const s of[1,-1]){set(36,4,s*3,q0.a);set(37,4,s*3,q0.a);set(36,5,s*3,q0.in);set(37,5,s*3,'#15110d')}}});
S.ray={name:'River stingray',latin:'Potamotrygon species',does:'Ripples over the sand and glides up the glass',w:1,forms:{
 'Motoro':rayForm({a:'#785838',b:'#6b4d30',rim:'#8a6a45',in:'#ffb43a',out:'#2f2117',tail:'#b38d5c'}),
 'Black diamond':rayForm({a:'#26262e',b:'#1c1c23',rim:'#34343e',in:'#f6f4ec',out:'#26262e',tail:'#e8e4d8',big:1}),
 'Albino':rayForm({a:'#f6d9b0',b:'#efcb9c',rim:'#ffe9cc',in:'#ff9f43',out:'#fff6e4',tail:'#ffe9cc'})}};
const axo=p=>({
 col:(x,y,z,v)=>x>33&&y===-1&&x>36?p.mouth:v<-.5?p.belly:hash(x,y,z)>(p.many||.9)?p.fleck:x<13?p.tail:p.skin,
 extra:(set)=>{for(const s of[1,-1]){[[31,3,5,-1],[30,1,6,0],[31,5,3,-1]].forEach(([x,y,z,a],i)=>{for(let k=0;k<6;k++){const X=x-Math.round(k*.8),Y=y+Math.round(k*(i===2?.9:i?.25:.65)),Z=s*(z+Math.round(k*(i===2?.35:.8)));set(X,Y,Z,p.gill,.1*k*s);if(k>0){set(X,Y+1,Z,p.gill2,.1*k*s);set(X-1,Y,Z,p.gill2,.1*k*s)}}});
  for(const[x,d]of[[17,-1],[28,1]]){for(let k=0;k<4;k++)set(x+(k>1?d:0),-2-Math.min(k,2),s*(3+Math.min(k,2)),p.leg,k?10+k*.35:0);for(let k=0;k<3;k++)set(x+d+1,-4,s*(4+k),p.leg,11.2)}
  set(37,2,s*5,p.eye);set(38,2,s*5,p.eye)}}});
S.axolotl={name:'Axolotl',latin:'Ambystoma mexicanum',does:'Walks slowly along the bottom',up:[[0,1],[5,4.4],[13,4.4],[18,3.4],[30,3.8],[36,4],[40.4,1.4]],lo:[[0,0],[5,-1.6],[13,-2],[18,-2.4],[30,-2.6],[40.4,-1.6]],w:4.8,wp:[[0,.05],[12,.16],[17,.6],[24,.82],[30,.7],[34,1.16],[38,1.06],[40.4,.6]],sq:.4,forms:{
 'Leucistic':axo({mouth:'#d88a96',belly:'#fff0ee',fleck:'#f6b9c0',tail:'#fbd6d8',skin:'#ffcfd3',gill:'#e2495f',gill2:'#ff7186',leg:'#ffc3c9',eye:'#1b1518'}),
 'Wild type':axo({mouth:'#3b3a2c',belly:'#7f7a5c',fleck:'#a99c5e',many:.76,tail:'#55523c',skin:'#4b4a36',gill:'#6b3040',gill2:'#8d4252',leg:'#5c5941',eye:'#e0c25a'}),
 'Golden albino':axo({mouth:'#e0a04a',belly:'#fff3d0',fleck:'#fff0b8',tail:'#ffe39a',skin:'#ffd670',gill:'#ff7a5e',gill2:'#ffa089',leg:'#ffdf92',eye:'#ff8fa0'}),
 'Melanoid':axo({mouth:'#16161c',belly:'#3a3a44',fleck:'#33333d',tail:'#2c2c35',skin:'#25252d',gill:'#4a3a52',gill2:'#5f4c69',leg:'#30303a',eye:'#0c0c10'})}};
const snail=(a,b,f)=>({extra:(set)=>{for(let x=0;x<=12;x++)for(let z=-2;z<=2;z++)if(Math.hypot((x-6)/6.6,z/2.6)<=1)set(x,0,z,'#6d6452');
  for(let x=0;x<=11;x++)for(let y=1;y<=8;y++)for(let z=-4;z<=4;z++)if(((x-5.4)/4.9)**2+((y-3)/4.7)**2+(z/4.4)**2<=1)set(x,y,z,f(x,y,z)?a:b);
  for(const s of[1,-1]){set(12,1,s,'#6d6452');set(13,1,s*2,'#3a352b');set(14,1,s*2,'#3a352b')}}});
S.snail={name:'Nerite snail',latin:'Neritina natalensis',does:'Creeps over the glass',w:1,forms:{'Zebra':snail('#e3c04a','#2a2119',(x,y,z)=>((Math.floor(Math.atan2(y-2,x-9)*7+z*.25)%2)+2)%2),'Tiger':snail('#1f1a16','#e07f2c',(x,y,z)=>hash(x>>1,y,z>>1)>.66)}};
/* cherry shrimp: a small humped body, tail tucked down, short feelers and tiny legs */
const shr=(c,d,l,leg)=>({col:(x,y,z,v)=>v>.7&&z===0&&x>3&&x<17?l:v<-.45?leg:hash(x,y,z)>.72?d:(x===5||x===8||x===11)?d:c,
 extra:(set)=>{for(const s of[1,-1]){for(const[x,y,z]of[[0,0,0],[0,0,1],[-1,-1,1],[-1,-1,0],[-1,-1,2],[0,-1,1]])set(x,y,s*z,z===2?leg:c);for(const x of[5,7,9]){set(x,x<6?1:2,s,leg,10.5);set(x-1,x<6?0:1,s,leg,10.9)}for(const x of[11,13,15,17])set(x,1,s,leg,10.35),set(x,0,s*2,leg,10.9);
   set(17,5,s*2,'#17090b');for(let k=0;k<4;k++)set(19+k,4+(k>1?1:0),s*(1+(k>>1)),leg,.05*k*s)}set(19,4,0,c);set(20,4,0,c);set(18,2,0,leg);set(19,1,0,leg)}});
S.shrimp={name:'Cherry shrimp',latin:'Neocaridina davidi',does:'Grazes over the wood and sand',up:[[1,1.2],[4,4],[8,6.2],[11,6.4],[15,5.4],[18.4,4]],lo:[[1,.3],[4,1.8],[8,3],[12,2.4],[16,2.2],[18.4,3]],w:2,forms:{
 'Red cherry':shr('#e2282f','#c01a25','#ff6d62','#f39a90'),'Yellow':shr('#ffd21f','#f0b400','#fff07a','#ffe9a0'),'Blue velvet':shr('#2f7fe0','#1f5fbe','#7cc0ff','#a9cdf5'),'Orange':shr('#ff8a1f','#ec6c0a','#ffc070','#ffd0a0'),'Black rose':shr('#3a2a2e','#251a1e','#6d4a50','#7d6468')}};
const CM={neon:3.5,cardinal:4.5,hatchet:5.5,shrimp:3,snail:2.6,cory:6.5,ram:6.5,puffer:8,archer:14,angelfish:9.5,discus:15,pleco:12,axolotl:23,ray:34};
const out={};for(const k in S){const d=S[k],F=d.forms||{'':{}},L=Object.entries(F).map(([form,f])=>({...build({id:k,s:1,...d,...f}),form})),t=1.78*Math.pow(CM[k],.72);
 L.forEach(m=>{const q=t/m.len;m.s=q;for(const p of['len','hh','hw','zw'])m[p]*=q});out[k]=L[0];out[k].all=L}
return{out,hash,at};
})();
if(typeof module!=='undefined')module.exports=Models;
