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
    for(let z=-hw;z<=hw;z++){const c=d.col(x,y,z,(y-yc)/h,(x-x0)/(x1-x0));if(c)set(x,y,z,c)} /* no colour: leave a gap, for see-through bodies */}}}
 for(const f of d.fins||[]){const[a,b,c,e]=box(f.p),C=typeof f.c==='function'?f.c:()=>f.c;
  for(let x=a;x<=b;x++)for(let y=c;y<=e;y++){if(!inside(f.p,x+.01,y+.01))continue;
   if(f.flat!==undefined){for(const s of[1,-1])if(!get(x,f.flat,s*y))set(x,Math.round(f.flat+(f.rise||0)*(y-c)),s*y,C(x,y),(f.flap||0)*(y-c))}
   else if(f.side!==undefined){const root=f.p[0],dist=Math.hypot(x-root[0],y-root[1]);for(const s of[1,-1]){const z=s*Math.round(f.side+dist*(f.splay||.3));if(!get(x,y,z))set(x,y,z,C(x,y),(f.flap||.12)*Math.max(0,dist-1.6)*s);if(dist<2.6)for(let k=Math.abs(z)-1;k>=0&&!get(x,y,s*k);k--)if(k===0||get(x,y,0))set(x,y,s*k,C(x,y))}}
   else if(!get(x,y,0))set(x,y,0,C(x,y))}}
 if(d.extra)d.extra(set,get);
 if(d.eye){const{x,y,r=1,ring='#fff',pupil='#111318',top}=d.eye;
  for(const s of[1,-1])for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const q=Math.hypot(i,j),wide=r>1.15;if(q>r+.45)continue; /* a three-cube eye has a square pupil that looks forwards and a little down */
   const c=wide?(i>=0&&j<=0?pupil:ring):q<.5?pupil:ring;
   if(top){let k=20;while(k>-20&&!get(x+i,k,s*(top+j)))k--;if(k>-20)set(x+i,k,s*(top+j),c)}
   else{let k=14;while(k>0&&!get(x+i,y+j,s*k))k--;if(get(x+i,y+j,s*k))set(x+i,y+j,s*k,c)}}}
 /* nothing may float free: a loose piece is joined to the body, inwards if it can be, or else downwards */
 for(let go=0;go<12;go++){const all=[...V.values()],seen=new Set(),id=v=>v[0]+','+v[1]+','+v[2],parts=[];for(const v of all){if(seen.has(id(v)))continue;const st=[v],p=[];seen.add(id(v));while(st.length){const a=st.pop();p.push(a);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let l=-1;l<2;l++){if(Math.abs(i)+Math.abs(j)+Math.abs(l)>2)continue;const w=get(a[0]+i,a[1]+j,a[2]+l);if(w&&!seen.has(id(w))){seen.add(id(w));st.push(w)}}}parts.push(p)}
  if(parts.length<2)break;parts.sort((a,b)=>b.length-a.length);const own=new Set(parts[1].map(id));let best=null;for(const v of parts[1])for(const[dy,dz]of[[0,-Math.sign(v[2])],[-1,-Math.sign(v[2])],[-1,0],[1,-Math.sign(v[2])]]){if(!dy&&!dz)continue;const line=[];for(let k=1;k<9;k++){const q=[v[0],v[1]+dy*k,v[2]+dz*k],w=get(...q);if(w){if(!own.has(id(w))&&(!best||line.length<best.length))best=line.map(q=>[...q,v[3],v[4]]);break}line.push(q)}}
  if(!best||!best.length)break;for(const q of best)set(...q)}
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
 col:(x,y,z,v)=>{if(v<-.3)return v<-.65?'#fbf6e6':'#efe8cf';if(x>22.6)return'#4a4c26';const s=Math.atan2(z,y+1.6)*4.1,r=(a,b)=>Math.hypot(x-a,Math.abs(s)-b);
  if(r(8,3.4)<1.2)return'#17160f';if(r(8,3.4)<2.1)return'#e8cf52';for(const c of[16.6,12.2]){const q=Math.hypot(x-c,s);if(Math.abs(q-2.1)<.55)return'#e2c548'}
  if(Math.abs(Math.abs(s)-4.6)<.5&&x>10&&x<21)return'#cdb440';if(Math.abs(x-20)<.5)return'#cdb440';return hash(x,y,z)>.75?'#2e3218':'#3a3f1e'},
 fins:[{p:[[5,1.6],[-.4,3],[-.4,-3],[5,-1.6]],c:(x,y)=>(y&1)?'#e9c25b':'#d6a742'},{p:[[10,2],[7.4,5],[5.8,4.4],[7,1.4]],c:'#cdbb62'},{p:[[9.6,-2],[7,-5],[5.6,-4.4],[6.8,-1.4]],c:'#e2d38a'},{p:[[16,0],[12.8,2],[11.8,-.4],[13,-2.2]],side:3.4,splay:.5,flap:.3,c:'#eadf9a'}],
 eye:{x:20,y:1,r:1,ring:'#5cc49e'}};
S.archer={name:'Archer fish',latin:'Toxotes jaculatrix',does:'Patrols just under the surface',up:[[5,1.7],[9,4.6],[13,5.6],[18,4],[23,1.8],[25.6,.6]],lo:[[5,-1.7],[9,-3.8],[13,-5.2],[18,-4.8],[22,-2.6],[25.6,-.6]],w:2.6,
 col:(x,y,z,v)=>v>-.12&&[21.4,17.2,12.8,8.6].some((b,i)=>Math.abs(x-b)<(i?1.25:.8)*(.55+.6*v))?'#1b1d20':v>.7?'#a9a765':v>.2?'#d8dcc4':hash(x,y,1)>.82?'#cfd9da':'#f1f5f3',
 fins:[{p:[[13,5.2],[9.4,10],[7,9.4],[7.6,3.4]],c:(x,y)=>y>8?'#1b1d20':'#e3cf55'},{p:[[12.4,-4.8],[8.6,-8.8],[6.8,-8],[7.4,-3]],c:(x,y)=>y<-7?'#1b1d20':'#e3cf55'},{p:[[6,1.9],[-.4,5],[-.4,-5],[6,-1.9]],c:(x,y)=>x<1?'#d3b83e':(y&1)?'#efdd6e':'#e3cf55'},{p:[[19,-4.4],[16,-7.4],[15,-4.6]],c:'#e8e6cf'},{p:[[18.4,-.6],[14.6,1.4],[14,-2]],side:2,splay:.4,flap:.16,c:'#f3f4e2'}],
 eye:{x:22,y:0,r:1.1,ring:'#f4e6a0'}};
/* corydoras: one body, the species told apart by colour. The form order must never change: owned fish are stored by number */
{const cor=q=>({col:(x,y,z,v)=>q.col(x,y,z,v),
 fins:[{p:[[14.6,4.6],[12,10],[10,9],[9.6,3.4]],c:q.dor},{p:[[7,2.4],[5,5],[4.4,1.6]],c:q.fin},{p:[[5,1.4],[1,5],[-.4,5],[1.4,.2],[-.4,-3.4],[1,-3.4],[5,-1]],c:q.tail},{p:[[15.6,2.4],[11.4,6.4],[10.6,5],[12.6,2.4]],flat:-2,c:q.pec},{p:[[10,1.8],[7,4.4],[7,2]],flat:-2,c:q.pel}],
 extra:(set)=>{for(const s of[1,-1]){set(20,-3,s,q.barb);set(21,-3,s*2,q.barb)}},eye:{x:16,y:2,r:1,ring:q.ring,pupil:q.pupil||'#111318'}});
/* an even scatter of small spots: every other cube in every other row, shifted row to row */
const spot=(x,y,k=2)=>((x+(Math.floor(y)&1)*Math.floor(k/2))%k+k)%k===0&&(Math.floor(y)&1)===0;
S.cory={kin:'Corydoras',name:'Sterbai cory',latin:'Corydoras sterbai',does:'Potters over the sand in a small group',up:[[4,1.7],[8,3],[12,5],[15,4.6],[18,2.4],[20,-.2]],lo:[[4,-1.1],[8,-2.3],[14,-2.8],[18,-2.8],[20,-2.2]],w:3.2,forms:{
 'Sterbai':cor({col:(x,y,z,v)=>v<-.62?(x>12?'#f0c890':'#efe2cc'):spot(x+(z>0?1:0),y+20,3)?(x>15?'#d8ccb6':'#cbbfa8'):v>.45?'#2e272a':'#40363a',dor:(x,y)=>spot(Math.round(x),Math.round(y)+20,3)?'#cbbfa8':'#3a3034',fin:'#b8a890',tail:(x,y)=>Math.round(x)%3===0&&(Math.round(y)&1)?'#cbbfa8':'#45393d',pec:'#f08a2a',pel:'#f4a24a',barb:'#d8b496',ring:'#6a5c50'}),
 'Panda':{name:'Panda cory',latin:'Corydoras panda',...cor({col:(x,y,z,v)=>Math.abs(x-16.2)<1.2&&v>-.6?'#1c1a1e':x>=10&&x<=12.5&&v>.6?'#1c1a1e':Math.hypot(x-5.2,y-.6)<1.6?'#1c1a1e':v<-.6?'#fbf4ee':v>.5?'#ecdcd0':'#f4e8de',dor:'#1c1a1e',fin:'#f0e6de',tail:'#ede4dc',pec:'#f0e6de',pel:'#f0e6de',barb:'#f2dcd0',ring:'#1c1a1e',pupil:'#050506'})}}};}
S.hatchet={name:'Hatchetfish',latin:'Gasteropelecus sternicla',does:'Hangs in a group right at the surface',up:[[4,1],[8,1.9],[17,1.8],[18.4,.8]],lo:[[4,-.9],[7,-2.4],[10,-6.6],[13,-7.6],[16,-4.2],[18.4,-.4]],w:1.7,
 col:(x,y,z,v)=>y>=1&&v>.55?'#6f7d62':y===0?'#2d3a3f':y===1?'#e9d98a':hash(x,y,2)>.86?'#c4d2d8':'#dfeaee',
 fins:[{p:[[5,1],[1,4],[-.4,4],[1.6,0],[-.4,-4],[1,-4],[5,-1]],c:'#d3dedf'},{p:[[8.4,1.8],[6,4],[5.4,1.4]],c:'#cdd9da'},{p:[[13.4,0],[5.6,4.6],[5,3.4],[11,-1.6]],side:1.4,splay:.62,flap:.3,c:'#eef6f6'}],
 eye:{x:16,y:0,r:1.1,ring:'#fff6cf'}};
{const up=[[5,2],[9,4.8],[14,5.8],[18,4.6],[21,1.8],[22.6,.4]],lo=[[5,-2],[9,-4.4],[14,-5.2],[18,-4],[21,-1.8],[22.6,-.6]];
const spark=(x,y,c)=>(x*3+y*5)%4===0?'#3fc4ff':c;
S.ram={name:'German blue ram',latin:'Mikrogeophagus ramirezi',does:'Stays low, often in pairs',up,lo,w:2.6,
 col:(x,y,z,v)=>Math.abs(x-19-v*.8)<.8?'#1d1b22':Math.hypot(x-12.4,y-2)<1.9?'#1d1b22':x>17?(v<-.2?'#ff8b5a':'#ffce3a'):v<-.35&&x>11?spark(x,y,'#ff7f7a'):spark(x,y,x<10?'#e7a53a':'#ffd457'),
 fins:[{p:[[17.4,4.8],[17,11],[15.4,11.4],[14,9.4],[8,9.6],[4,8.4],[6.6,3]],c:(x,y)=>x>15?'#1d1b22':y>8.6?'#ff6a3c':spark(x,y,'#f3b13e')},{p:[[13,-5],[9,-8.6],[5,-8],[6.6,-2.8]],c:(x,y)=>y<-7?'#ff5e52':spark(x,y,'#e58a3e')},{p:[[6,2.2],[-.2,5],[-.2,-5],[6,-2.2]],c:(x,y)=>spark(x,y,'#f3b13e')},{p:[[17,-4],[14.6,-9],[13.4,-8.6],[14.4,-4.6]],c:(x,y)=>y<-7?'#3fc4ff':'#e0452f'},{p:[[17,-.4],[13.4,1.8],[12.8,-1.4]],side:2,splay:.42,flap:.2,c:'#ffeab0'}],
 eye:{x:19,y:1,r:1.2,ring:'#ff3a2a'}}}
S.pleco={name:'Bristlenose pleco',latin:'Ancistrus cirrhosus',does:'Clings to glass and driftwood',up:[[4,1],[10,2.4],[18,4],[24,3.4],[28.4,.8]],lo:[[4,-.6],[10,-1],[28.4,-1]],w:5.6,wp:[[4,.2],[10,.5],[17,.9],[23,1],[27,.86],[28.4,.6]],sq:.35,
 col:(x,y,z,v)=>y<=-1?'#d8c49c':(hash(x>>1,y>>1,(z+20)>>1)>.85)?'#c8a464':v>.3?'#4d3d2b':'#5a4631',
 fins:[{p:[[19,3.4],[17.4,9.6],[12,8.6],[11,2]],c:(x,y)=>(x+y)%3?'#6d5638':'#d9b36a'},{p:[[5,1.6],[1,5],[-.4,5],[-.4,-1.4],[5,-1.4]],c:(x,y)=>(x+y)%3?'#6d5638':'#d9b36a'},{p:[[23,4.6],[17,10.4],[14.6,9.6],[18,4]],flat:0,c:(x,y)=>(x+y)%3?'#6d5638':'#d9b36a'},{p:[[13.4,2.4],[9,6.6],[7.6,5.4],[10,2]],flat:0,c:'#6d5638'}],
 extra:(set)=>{for(const[x,y,z]of[[29,1,0],[30,1,0],[29,1,2],[30,2,2],[29,1,-2],[30,2,-2],[28,2,4],[29,3,5],[28,2,-4],[29,3,-5],[27,3,1],[28,4,1],[27,3,-1],[28,4,-1]])set(x,y,z,'#a98a5c')},
 eye:{x:22,top:4,r:.8,ring:'#e9c36a'}};
const rayForm=q0=>({extra:(set)=>{const cx=29,R=13;const spots=[[29,0],[34,5],[34,-5],[24,5],[24,-5],[29,9],[29,-9],[20,0],[37,0],[21,8.6],[21,-8.6],[36,8.8],[36,-8.8]];
  for(let x=14;x<=43;x++)for(let z=-13;z<=13;z++){const q=Math.hypot((x-cx)/(R+(x>cx?.6:0)),z/R);if(q>1)continue;const h=Math.round(3.4*Math.sqrt(1-q*q)),w=(Math.abs(z)/R)**2;
   for(let y=0;y<=h;y++){let c=y===0?'#efe3cf':q>.93?q0.rim:hash(x,y,z)>.8?q0.b:q0.a;if(y===h&&y>0)for(const[a,b]of spots){const r=Math.hypot(x-a,z-b);if(r<(q0.big?1.5:1.05))c=q0.in;else if(r<2.1)c=q0.out}set(x,y,z,c,w)}}
  for(let x=0;x<=17;x++)for(let z=x>8?-1:0;z<=(x>8?1:0);z++)for(let y=0;y<=(x>10?1:0);y++)set(x,y,z,x%4<1?q0.tail:q0.b);
  for(const s of[1,-1])for(let i=0;i<4;i++)for(let k=0;k<=3-i;k++)set(16+i,0,s*(2+k+i),q0.a);
  for(let z=-2;z<=2;z++)set(z*z>3?38:37,0,z,'#a8705f');for(const s of[1,-1]){set(40,0,s*2,'#8d6a58');for(let k=0;k<4;k++)set(31+k,0,s*(4+(k>>1)),'#c9a58f',.1)}
  for(const s of[1,-1]){set(36,4,s*3,q0.a);set(37,4,s*3,q0.a);set(36,5,s*3,q0.in);set(37,5,s*3,'#15110d')}}});
S.ray={name:'River stingray',latin:'Potamotrygon species',does:'Ripples over the sand and glides up the glass',w:1,forms:{
 'Motoro':rayForm({a:'#785838',b:'#6b4d30',rim:'#8a6a45',in:'#ffb43a',out:'#2f2117',tail:'#b38d5c'}),
 'Black diamond':rayForm({a:'#26262e',b:'#1c1c23',rim:'#34343e',in:'#f6f4ec',out:'#26262e',tail:'#e8e4d8'}),
 'Albino':rayForm({a:'#f6d9b0',b:'#efcb9c',rim:'#ffe9cc',in:'#ff9f43',out:'#fff6e4',tail:'#ffe9cc'})}};
const axo=p=>({
 col:(x,y,z,v)=>x>33&&y===-1&&x>36?p.mouth:v<-.5?p.belly:hash(x,y,z)>(p.many||.9)?p.fleck:x<13?p.tail:p.skin,
 extra:(set)=>{for(const s of[1,-1]){[[31,3,5,-1],[30,1,6,0],[31,5,3,-1]].forEach(([x,y,z,a],i)=>{for(let k=0;k<6;k++){const X=x-Math.round(k*.8),Y=y+Math.round(k*(i===2?.9:i?.25:.65)),Z=s*(z+Math.round(k*(i===2?.35:.8)));set(X,Y,Z,p.gill,.1*k*s);if(k>0){set(X,Y+1,Z,p.gill2,.1*k*s);set(X-1,Y,Z,p.gill2,.1*k*s)}}});
  for(const[x,d]of[[17,-1],[28,1]]){for(let k=0;k<4;k++)set(x+(k>1?d:0),-2-Math.min(k,2),s*(3+Math.min(k,2)),p.leg,k?10+k*.35:0);for(let k=0;k<3;k++)set(x+d+1,-4,s*(4+k),p.leg,11.2)}
  set(37,2,s*5,p.eye);set(38,2,s*5,p.eye)}}});
S.axolotl={name:'Axolotl',latin:'Ambystoma mexicanum',does:'Walks slowly along the bottom',up:[[0,1],[5,4.4],[13,4.4],[18,3.4],[30,3.8],[36,4],[40.4,1.4]],lo:[[0,0],[5,-1.6],[13,-2],[18,-2.4],[30,-2.6],[40.4,-1.6]],w:4.8,wp:[[0,.05],[12,.16],[17,.6],[24,.82],[30,.7],[34,1.16],[38,1.06],[40.4,.6]],sq:.4,forms:{
 'Leucistic':axo({mouth:'#d88a96',belly:'#fff0ee',fleck:'#f6b9c0',tail:'#fbd6d8',skin:'#ffcfd3',gill:'#e2495f',gill2:'#ff7186',leg:'#ffc3c9',eye:'#1b1518'}),
 'Wild type':axo({mouth:'#3b3a2c',belly:'#7f7a5c',fleck:'#33321f',many:.88,tail:'#55523c',skin:'#4b4a36',gill:'#6b3040',gill2:'#8d4252',leg:'#5c5941',eye:'#e0c25a'}),
 'Golden albino':axo({mouth:'#e0a04a',belly:'#fff3d0',fleck:'#fff0b8',tail:'#ffe39a',skin:'#ffd670',gill:'#ff7a5e',gill2:'#ffa089',leg:'#ffdf92',eye:'#ff8fa0'}),
 'Melanoid':axo({mouth:'#16161c',belly:'#3a3a44',fleck:'#33333d',tail:'#2c2c35',skin:'#25252d',gill:'#4a3a52',gill2:'#5f4c69',leg:'#30303a',eye:'#0c0c10'})}};
const snail=(a,b,f)=>({extra:(set)=>{for(let x=0;x<=12;x++)for(let z=-2;z<=2;z++)if(Math.hypot((x-6)/6.6,z/2.6)<=1)set(x,0,z,'#6d6452');
  for(let x=0;x<=11;x++)for(let y=1;y<=8;y++)for(let z=-4;z<=4;z++)if(((x-5.4)/4.9)**2+((y-3)/4.7)**2+(z/4.4)**2<=1)set(x,y,z,f(x,y,z)?a:b);
  for(const s of[1,-1]){set(12,1,s,'#6d6452');set(13,1,s*2,'#3a352b');set(14,1,s*2,'#3a352b')}}});
S.snail={name:'Nerite snail',latin:'Neritina natalensis',does:'Creeps over the glass',w:1,forms:{'Zebra':snail('#e3c04a','#2a2119',(x,y,z)=>((Math.floor(Math.atan2(y-2,x-9)*7+z*.25)%2)+2)%2),'Tiger':snail('#1f1a16','#e07f2c',(x,y,z)=>((Math.floor(Math.atan2(y-2,x-9)*9+z*.4+hash(x>>2,y>>2,1)*1.4)%2)+2)%2)}};
/* cherry shrimp: a small humped body, tail tucked down, short feelers and tiny legs */
const shr=(c,d,l,leg)=>({col:(x,y,z,v)=>v>.7&&z===0&&x>3&&x<17?l:v<-.45?leg:hash(x,y,z)>.72?d:(x===5||x===8||x===11)?d:c,
 extra:(set)=>{for(const s of[1,-1]){for(const[x,y,z]of[[0,0,0],[0,0,1],[-1,-1,1],[-1,-1,0],[-1,-1,2],[0,-1,1]])set(x,y,s*z,z===2?leg:c);for(const x of[5,7,9]){set(x,x<6?1:2,s,leg,10.5);set(x-1,x<6?0:1,s,leg,10.9)}for(const x of[11,13,15,17])set(x,1,s,leg,10.35),set(x,0,s*2,leg,10.9);
   set(17,5,s*2,'#17090b');for(let k=0;k<4;k++)set(19+k,4+(k>1?1:0),s*(1+(k>>1)),leg,.05*k*s)}set(19,4,0,c);set(20,4,0,c);set(18,2,0,leg);set(19,1,0,leg)}});
S.shrimp={name:'Cherry shrimp',latin:'Neocaridina davidi',does:'Grazes over the wood and sand',up:[[1,1.2],[4,4],[8,6.2],[11,6.4],[15,5.4],[18.4,4]],lo:[[1,.3],[4,1.8],[8,3],[12,2.4],[16,2.2],[18.4,3]],w:2,forms:{
 'Red cherry':shr('#e2282f','#c01a25','#ff6d62','#f39a90'),'Yellow':shr('#ffd21f','#f0b400','#fff07a','#ffe9a0'),'Blue velvet':shr('#2f7fe0','#1f5fbe','#7cc0ff','#a9cdf5'),'Orange':shr('#ff8a1f','#ec6c0a','#ffc070','#ffd0a0'),'Black rose':shr('#3a2a2e','#251a1e','#6d4a50','#7d6468')}};
/* ---------- the second set of species ---------- */
S.rummy={name:'Rummy-nose tetra',latin:'Petitella bleheri',does:'Keeps the tightest shoal in the tank',up:[[4,1],[8,2],[13,2.9],[17,2.5],[20.4,.6]],lo:[[4,-1],[8,-1.9],[13,-2.8],[17,-2.2],[20.4,-.5]],w:1.7,
 col:(x,y,z,v)=>x>15.6-(Math.abs(v)>.6?-1:0)?(v>.5?'#d8352f':'#f04a3e'):v>.6?'#8f9d84':v>.1?'#c8d6ce':'#eef4f0',
 fins:[{p:[[5,.9],[1,4.2],[-.8,4.4],[1.4,0],[-.8,-4.4],[1,-4.2],[5,-.9]],c:(x,y)=>Math.abs(y)<.6||Math.round(Math.abs(y)+x*.2)%2===0?'#17181c':'#f7f7f2'},{p:[[13,2.7],[10.6,6],[8.8,5.4],[9.4,2.2]],c:'#cfdcd8'},{p:[[10,-2.2],[7,-5],[5.8,-4.2],[7,-1.6]],c:'#cfdcd8'}],
 eye:{x:17,y:1,r:1,ring:'#ffd9c9'}};
S.pencil={kin:'Pencilfish',forms:{'Coral red':{},Golden:{name:'Golden pencilfish',latin:'Nannostomus beckfordi',col:(x,y,z,v)=>y===0&&x>3?'#2a2320':y===1&&x>4?'#f2c75a':v>.8?'#8c7440':y===-1&&x<9?'#e2563a':v<-.8?'#fff4dc':'#d9b66a',fins:[{p:[[4,.7],[.6,3.4],[-.8,3.4],[1,0],[-.8,-3.4],[.6,-3.4],[4,-.7]],c:x=>x>1?'#e2563a':'#f1e6cf'},{p:[[12.6,1.8],[10.6,5],[9,4.6],[9.6,1.8]],c:(x,y)=>y>3?'#f4f0e4':'#e8c98a'},{p:[[9.6,-1.6],[7.4,-4],[6.2,-3.6],[7,-1.4]],c:'#e2563a'},{p:[[13,-1.8],[11.4,-3.6],[10.8,-1.8]],c:'#cfe6f2'}]}},name:'Coral red pencilfish',latin:'Nannostomus mortenthaleri',does:'Hovers in small groups among the stems',up:[[3,.8],[7,1.7],[13,2],[18,1.6],[21.4,.3]],lo:[[3,-.8],[7,-1.7],[13,-2],[18,-1.5],[21.4,-.3]],w:1.6,
 col:(x,y,z,v)=>y===1&&x>4||y===-1&&x<19?'#1d1518':y===2?'#c2281f':v<-.8?'#ffe6d2':'#ef3a28',
 fins:[{p:[[4,.7],[.6,3.4],[-.8,3.4],[1,0],[-.8,-3.4],[.6,-3.4],[4,-.7]],c:(x)=>x>2?'#ef3a28':'#f3d9cf'},{p:[[12.6,1.8],[10.6,5],[9,4.6],[9.6,1.8]],c:(x,y)=>y>3?'#f7ece4':'#e2331f'},{p:[[9.6,-1.6],[7.4,-4],[6.2,-3.6],[7,-1.4]],c:'#e2331f'},{p:[[13,-1.8],[11.4,-3.6],[10.8,-1.8]],c:'#e2331f'}],
 eye:{x:18,y:0,r:1,ring:'#f6e7c9'}};
{/* guppy tails, as in photos: mosaic is dark marbled blue at the base fading to pale blue; cobra is red with small dark spots;
   lace is yellow with a fine darker mesh; half black has a black rear body and a plain red tail */
const gup=q=>({col:(x,y,z,v)=>x>15?(v>.3?'#8f9a86':'#d5dccb'):q.half&&x<12?(v>.4?'#16161c':'#24242c'):q.snake&&x<14&&(x+Math.round(y*1.5))%3===0&&v>-.6?q.snake:v>.4?q.back:q.body,
 fins:[{p:[[8,1],[3,4.6],[-5,7.4],[-7.4,6.4],[-6.4,0],[-7.4,-6.4],[-5,-7.4],[3,-4.6],[8,-1]],c:(x,y)=>q.tail((8-x)/15,Math.round(x),Math.round(y))},{p:[[11,1.8],[7,6.6],[1,6],[8,1.6]],c:(x,y)=>q.tail(Math.min(1,(y-1.6)/5),Math.round(x),Math.round(y)+40)},{p:[[10.4,-1.8],[8.6,-4],[7.8,-1.6]],c:q.half?'#24242c':q.body}]});
S.guppy={name:'Guppy',latin:'Poecilia reticulata',does:'Busy near the surface, showing off its tail',up:[[7,1.2],[11,2.1],[15,1.9],[18.6,.4]],lo:[[7,-1.2],[11,-2.3],[15,-1.8],[18.6,-.2]],w:1.7,eye:{x:16,y:0,r:1,ring:'#f4f2de'},forms:{
 'Blue mosaic':gup({body:'#9fb9c6',back:'#6d8794',tail:(t,x,y)=>t>.93?'#2f6fd0':t<.5?(hash(x,y,3)>.62?'#3a7ee0':'#16306a'):t<.62?(hash(x,y,3)>.5?'#3a7ee0':'#7fc4ff'):'#86c8ff'}),
 'Red cobra':gup({body:'#d9c68a',back:'#8a8152',snake:'#6a5a2a',tail:(t,x,y)=>t>.93?'#b02018':t<.16?'#ff8a3a':hash(x,y,5)>.84?'#7a1a14':'#ea3a2a'}),
 'Yellow lace':gup({body:'#e9deb0',back:'#a59a66',tail:(t,x,y)=>t>.93?'#e8a81c':t<.12?'#f6e08a':hash(x,y,7)>.7?'#b08c1c':'#ffd23a'}),
 'Half black':gup({half:1,body:'#cfd3c4',back:'#7a7f70',tail:(t,x,y)=>t>.93?'#ff6a4a':t<.1?'#a8241c':'#e8302a'})}};}
{const up=[[6,1.4],[10,2.8],[15,3.2],[20,2.6],[23.4,.6]],bet=q=>({eye:{x:20,y:1,r:.6,ring:q.eye},col:(x,y,z,v)=>x>20?q.head:hash(x,y,2)>.74?q.shine:v<-.6?q.low:q.body,
 fins:[{p:[[8,1.8],[3,8],[-5,10.6],[-10,7.4],[-11,0],[-10,-7.4],[-5,-10.6],[3,-8],[8,-1.8]],c:(x,y)=>x<-8.4||Math.abs(y)>8.6?q.edge:Math.round(Math.atan2(y,x-8)*9)%2?q.fin:q.fin2},{p:[[16,3],[14,9.6],[7,12.6],[1.6,11],[9,2.6]],c:(x,y)=>y>10?q.edge:(x&1)?q.fin:q.fin2},{p:[[18,-2.8],[12,-9],[4,-12],[-.6,-10],[8,-2.2]],c:(x,y)=>y<-9.6?q.edge:(x&1)?q.fin:q.fin2},{p:[[19.4,-2.6],[17,-9.6],[15.8,-9.6],[17.4,-2.6]],c:q.fin2},{p:[[19,.2],[15.4,2.2],[14.8,-1.4]],side:2,splay:.5,flap:.3,c:q.fin2}]});
/* short, rounded fins: the wild fish, and the short-finned plakat kept closest to it. rel: how big it is beside the long-finned ones */
const short=q=>({rel:q.rel||.8,eye:{x:20,y:1,r:.6,ring:q.eye},col:q.col,fins:[{p:[[8,2],[4,4.6],[0,5.4],[-2.6,3.6],[-3.4,0],[-2.6,-3.6],[0,-5.4],[4,-4.6],[8,-2]],c:q.tail},{p:[[13.4,3],[11.6,7],[8.4,7.4],[8,2.6]],c:q.dorsal},{p:[[18,-2.8],[15,-5.4],[8,-7.4],[5.4,-7],[8,-2.4]],c:q.anal},{p:[[19.4,-2.4],[16.6,-8],[15.6,-8],[17.4,-2.4]],c:q.vent},{p:[[19,.2],[15.8,2],[15.2,-1.4]],side:2,splay:.5,flap:.3,c:q.pec}]});
const wild=short({rel:.75,eye:'#6a3428',col:(x,y,z,v)=>x>20?'#3a2a22':(x===19||x===17)&&v<.4?'#b3271f':x<17&&(x+Math.round(y)*2)%3===0&&v<.8?'#2fae9a':v>.6?'#3d2c22':v<-.6?'#7a4a34':'#5a3a2a',
 tail:(x,y)=>x<-1.8?'#7d1d1a':Math.round(Math.atan2(y,x-9)*8)%2?'#1f8f8a':'#a3302a',dorsal:(x,y)=>y>6.4?'#7d1d1a':(x&1)?'#23988e':'#2f5f5a',anal:(x,y)=>y<-6?'#b3271f':(x&1)?'#23988e':'#7a2c26',vent:(x,y)=>y<-6.4?'#efe6d6':'#b3271f',pec:'#c9a98a'});
const patch=(x,y,k)=>hash((x+20)>>2,(y+20)>>2,k),koi=(x,y)=>patch(x,y,4)>.68?'#1d1b22':patch(x,y,8)>.55?'#ff6a2e':'#f7f3ee';
const plakat=short({eye:'#e6cfc2',col:(x,y,z,v)=>x>20?'#f3d9cc':koi(x,Math.round(y)),tail:(x,y)=>(x+y)%3?koi(x,y):'#fffaf4',dorsal:koi,anal:koi,vent:'#ff6a2e',pec:'#fbe3d6'});
/* crowntail: the webbing stops short, so the rays stand out like spikes */
const spikes=(cx,cy,a0,a1,n,r1,r0)=>{const p=[];for(let i=0;i<=n*2;i++){const a=(a0+(a1-a0)*i/(n*2))*Math.PI/180,r=i%2?r0:r1;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}return p};
const crown=(()=>{const c=(cx,cy,r)=>(x,y)=>Math.hypot(x-cx,y-cy)>r?'#ff5a6a':Math.round(Math.atan2(y-cy,x-cx)*8)%2?'#7a1fa0':'#a03fd0';return{eye:{x:20,y:1,r:.6,ring:'#6a3a8a'},col:(x,y,z,v)=>x>20?'#3a1c52':hash(x,y,2)>.72?'#c98aff':v<-.6?'#5a1f86':'#7a2fb4',
 fins:[{p:[[8,1.8],...spikes(8,0,104,256,8,18,12),[8,-1.8]],c:c(8,0,12.6)},{p:[[16,3],...spikes(11,3,66,150,4,10.6,6.6),[8.6,2.6]],c:c(11,3,7.2)},{p:[[18,-2.8],...spikes(12,-2,-58,-158,6,12,7.6),[8,-2.2]],c:c(12,-2,8.2)},{p:[[19.4,-2.6],[17,-9.6],[15.8,-9.6],[17.4,-2.6]],c:'#ff5a6a'},{p:[[19,.2],[15.4,2.2],[14.8,-1.4]],side:2,splay:.5,flap:.3,c:'#c98aff'}]}})();
S.betta={name:'Siamese fighting fish',latin:'Betta splendens',does:'Patrols alone with its fins spread',up,lo:mir(up),w:2.2,eye:{x:20,y:1,r:.6,ring:'#8a6a52'},forms:{
 'Wild type':wild,
 'Royal blue':bet({eye:'#2c4aa0',body:'#1f49c8',shine:'#3fa0ff',low:'#16349a',head:'#1b2a5e',fin:'#2257d8',fin2:'#3b86f0',edge:'#8fd6ff'}),
 'Crimson':bet({eye:'#8a1a26',body:'#c21a2c',shine:'#ff5a4a',low:'#93121f',head:'#5a1420',fin:'#d4202f',fin2:'#ef4038',edge:'#ff9a78'}),
 'Copper':bet({eye:'#8a5a34',body:'#a8683c',shine:'#ffcf8a',low:'#7d4a2a',head:'#5a3a2a',fin:'#8f4a34',fin2:'#c07a4a',edge:'#ffd9a0'}),
 'White opal':bet({eye:'#d8cfc8',body:'#eef1f4',shine:'#ffffff',low:'#d3dbe2',head:'#e8d9d2',fin:'#dfe8f0',fin2:'#f8fbff',edge:'#bcd6ee'}),
 'Mustard gas':bet({eye:'#2a4a78',body:'#1d5f9e',shine:'#4fb4e6',low:'#174a7c',head:'#1b2a3e',fin:'#ffc22e',fin2:'#ffdc62',edge:'#1d4f86'}),
 'Purple crowntail':crown,'Koi plakat':plakat}};}
{const up=[[5,1.8],[9,5],[14,6.8],[19,5.8],[23,2.8],[24.8,.6]],gou=q=>({col:(x,y,z,v)=>x>21.6?q.face:q.stripe&&Math.round(x+y*.35)%4<2?q.stripe:hash(x,y,3)>.8?q.b:v<-.6?q.low:q.a,
 fins:[{p:[[18,6],[14,10],[6,9.4],[3,7],[7,3.4]],c:(x,y)=>y>8.4?q.edge:(x+y)%3?q.a:q.fin},{p:[[19,-5.6],[13,-9.6],[5,-9.4],[2.6,-6.6],[7,-3.2]],c:(x,y)=>y<-8.2?q.edge:(x+y)%3?q.a:q.fin},{p:[[6,2.2],[1,4.6],[-.6,4],[-.6,-4],[1,-4.6],[6,-2.2]],c:(x,y)=>x<1?q.edge:(y&1)?q.fin:q.a},{p:[[19,.2],[15.4,2.4],[14.8,-1.2]],side:2,splay:.4,flap:.2,c:q.pec}],
 extra:(set)=>{for(const s of[1,-1])for(let k=0;k<13;k++)set(20-Math.round(k*.5),-5-k,s,q.edge)}});
S.gourami={name:'Dwarf gourami',latin:'Trichogaster lalius',does:'Feels its way about with two long whiskers',up,lo:mir(up),w:2.1,eye:{x:21,y:1,r:1.2,ring:'#ff5a3a'},forms:{
 'Striped':gou({a:'#e2492c',b:'#ff7a4a',low:'#d6e8ec',stripe:'#46c7e8',face:'#5ad0e6',fin:'#7fd8ec',edge:'#ff9a4a',pec:'#ffd0b0'}),
 'Powder blue':gou({a:'#7fd0ea',b:'#a8e6f6',low:'#c9f0f8',face:'#8fdcee',fin:'#5fb8dc',edge:'#ff8a5a',pec:'#d6f2f8'}),
 'Flame':gou({a:'#ff5a26',b:'#ff8a4a',low:'#ff7a3c',face:'#ff9a5a',fin:'#e23c1c',edge:'#3f8fe0',pec:'#ffd0a8'})}};}
{const up=[[5,1.5],[10,3.2],[15,3.6],[20,2.8],[23.4,.5]],api=q=>({col:(x,y,z,v)=>Math.abs(y)<1&&x<20?'#3a2e24':x>20&&Math.abs(y+x-21)<1.2?'#2c241c':v>.5?q.back:v<-.4?q.low:q.a,
 fins:[{p:[[18.6,3],[18,10],[16.6,6.4],[15.6,10.6],[14,6.8],[12.8,9.6],[11,6.4],[5,8.4],[2.6,7],[8,2.4]],c:(x,y)=>y>8?q.tip:(x%3===0)?'#2c241c':q.fin},{p:[[6,1.7],[1,4.6],[-1,5.6],[.4,0],[-1,-5.6],[1,-4.6],[6,-1.7]],c:(x,y)=>Math.abs(y)>3?q.tip:hash(x,y,4)>.7?'#2c241c':q.fin},{p:[[13,-3.4],[7,-7],[3.4,-7.4],[7.4,-2.4]],c:q.fin},{p:[[18,-2.8],[14,-8],[13,-7.6],[15,-3]],c:q.tip},{p:[[18.4,0],[14.8,1.8],[14.4,-1.4]],side:2,splay:.42,flap:.2,c:q.pec}]});
S.apisto={name:'Cockatoo cichlid',latin:'Apistogramma cacatuoides',does:'Guards its own patch near the bottom',up,lo:mir(up),w:2.3,eye:{x:20,y:1,r:1.1,ring:'#ffcf5a'},forms:{
 'Double red':api({a:'#d9c79a',back:'#9a8a5e',low:'#f2e4b8',fin:'#f0a33a',tip:'#ff3f24',pec:'#f7ecc6'}),
 'Wild type':api({a:'#c9c0a0',back:'#8b8564',low:'#e8dfb2',fin:'#b9b48a',tip:'#e2c94a',pec:'#efe8c8'})}};}
S.loach={name:'Clown loach',latin:'Chromobotia macracanthus',does:'Noses over the sand with its friends',up:[[4,1.8],[9,3.2],[15,4.2],[20,3.2],[24.6,.2]],lo:[[4,-1.6],[9,-2.4],[20,-2.8],[24.6,-2]],w:2.6,
 col:(x,y,z,v)=>[[21,1.3],[15,2],[8,1.7]].some(([b,w])=>Math.abs(x-b+y*.3)<w)?'#1a1613':v<-.7?'#ffd9a0':v>.6?'#f08a1c':'#ffa52e',
 fins:[{p:[[5,1.8],[1,5.4],[-1,5.4],[1.4,0],[-1,-5.4],[1,-5.4],[5,-1.6]],c:(x,y)=>x<1?'#ff5a34':'#f0401f'},{p:[[15,3.8],[11,8.2],[9,7.6],[9.6,3]],c:(x,y)=>y>6?'#ff7a4a':'#1a1613'},{p:[[20,-2.6],[16,-4.8],[15,-2.6]],c:'#f0401f'},{p:[[11,-2.4],[8,-4.8],[7,-2.2]],c:'#f0401f'},{p:[[20,2],[16,5],[15,3.6],[17,2]],flat:-2,c:'#f0401f'}],
 extra:(set)=>{for(const s of[1,-1]){set(24,-3,s,'#f0b070');set(25,-3,s,'#f0b070');set(25,-3,s*2,'#f0b070')}},
 eye:{x:21,y:2,r:.6,ring:'#1a1613',pupil:'#e8d8a0'}};
S.stick={name:'Twig catfish',latin:'Farlowella vittata',does:'Holds on to wood and glass, pretending to be a stick',up:[[2,.4],[14,.9],[24,1.8],[31,1.7],[36,1],[44,.6]],lo:[[2,-.4],[14,-.6],[24,-1],[36,-1],[44,-.6]],w:2.6,wp:[[2,.16],[14,.3],[24,.95],[31,.9],[36,.4],[44,.22]],sq:.4,
 col:(x,y,z,v)=>y<=-1?'#c8b48a':Math.abs(z)===(x>20&&x<34?2:1)?'#3d2d1e':hash(x,y,z)>.8?'#a48a5e':v>.4?'#8a7048':'#745c3a',
 fins:[{p:[[24,1.4],[22.6,6.4],[19.4,5.6],[20,1]],c:(x,y)=>(x+y)%3?'#8a7048':'#5a452c'},{p:[[4,.4],[-1,3.6],[-4,5],[-1,0],[-4,-3.6],[-1,-2.4],[4,-.4]],c:(x)=>(x&1)?'#8a7048':'#5a452c'},{p:[[30,2],[25.6,7],[23.8,6],[26.6,2]],flat:0,c:(x,y)=>(x+y)%3?'#8a7048':'#5a452c'},{p:[[22,1.4],[19.6,4],[18.6,3],[19.6,1.2]],flat:0,c:'#745c3a'}],
 eye:{x:32,top:2,r:.5,ring:'#e2c98a'}};
S.halfbeak={forms:{'Wild type':{},Gold:{col:(x,y,z,v)=>v>.55?'#e0b04a':y===0?'#fff0b0':v<-.6?'#fff8e6':hash(x,y,6)>.8?'#fff3c4':'#f3cf78',extra:(set)=>{for(let k=0;k<9;k++)set(28+k,-1,0,k>6?'#e2492f':'#e6b95a');set(28,0,0,'#f3cf78');set(29,0,0,'#f3cf78')}}},name:'Wrestling halfbeak',latin:'Dermogenys pusilla',does:'Hangs at the very top, beak just under the surface',up:[[3,.8],[8,1.6],[18,2],[25,1.6],[28.6,.6]],lo:[[3,-.8],[8,-1.5],[18,-1.8],[25,-1.3],[28.6,-.6]],w:1.5,
 col:(x,y,z,v)=>v>.55?'#a7b98a':y===0?'#7fc6d0':v<-.6?'#f3f4ea':hash(x,y,6)>.8?'#e9f0ea':'#cfdcd6',
 fins:[{p:[[4,.7],[0,3.2],[-1.6,2.6],[-1.6,-2.6],[0,-3.2],[4,-.7]],c:(x)=>x<0?'#e8b45a':'#dfe6da'},{p:[[10,1.4],[7,4.4],[4.6,3.4],[6,1.2]],c:(x,y)=>y>3?'#e2492f':'#efe0b0'},{p:[[10,-1.4],[7,-3.8],[4.6,-3],[6,-1.2]],c:'#efe0b0'},{p:[[23,.4],[19.4,3],[18.6,1.4]],side:1.4,splay:.5,flap:.24,c:'#eef3ea'}],
 extra:(set)=>{for(let k=0;k<9;k++)set(28+k,-1,0,k>6?'#e2492f':'#8fa07a');set(28,0,0,'#cfdcd6');set(29,0,0,'#cfdcd6')},
 eye:{x:25,y:1,r:1,ring:'#f4f0c8'}};
S.glass={name:'Glass catfish',latin:'Kryptopterus vitreolus',does:'Hovers in a slanting group, almost invisible',up:[[3,.7],[9,1.7],[17,2.6],[23,2.6],[26.6,.8]],lo:[[3,-.7],[9,-2],[17,-3.2],[22,-3.4],[26.6,-1.4]],w:1.3,
 col:(x,y,z,v)=>x>19.6?(x>24||v>.5?'#c9d8dc':hash(x,y,z)>.5?'#eef6f8':'#b8cdd6'):y===1&&z===0?'#f4fbff':z===0&&x%2===0&&v>-.86?'#a9c4d0':z===0&&v<-.7?'#8fb0be':z===0&&v>.8?'#8fb0be':null,
 fins:[{p:[[5,.9],[1,4],[-1,4.6],[1.4,0],[-1,-4.6],[1,-4],[5,-.9]],c:(x,y)=>(x+Math.round(y))%2?'#a9c4d0':'#7f9fae'},{p:[[19,-3.2],[12,-4.6],[4,-2.6],[5,-1.2]],c:(x)=>(x&1)?'#a9c4d0':'#7f9fae'},{p:[[20.6,-.4],[17.4,1],[17,-1.4]],side:1.4,splay:.5,flap:.3,c:'#b8d0da'}],
 extra:(set)=>{for(const s of[1,-1])for(let k=0;k<8;k++)set(27+k,Math.round(k*.35),s*(1+(k>>2)),'#dbe9ee',.05*k*s)},
 eye:{x:24,y:0,r:1,ring:'#dfeaf0'}};
S.kuhli={forms:{Banded:{},Black:{name:'Black kuhli loach',latin:'Pangio oblonga',extra:(set)=>{for(const s of[1,-1]){set(34,-1,s,'#6b4b3c');set(35,-2,s*2,'#6b4b3c');set(33,-2,s*2,'#6b4b3c')}},col:(x,y,z,v)=>v<-.45?'#7a5340':v>.6?'#33221c':hash(x,y,3)>.85?'#5b3c30':'#472f27',fins:[{p:[[3,1],[0,2.6],[-1.6,2],[-1.6,-2],[0,-2.6],[3,-1]],c:'#5d4033'},{p:[[13,2],[11,4],[9.6,3.4],[10.4,1.8]],c:'#6b4b3c'},{p:[[8.6,-1.6],[7,-3],[6.2,-1.6]],c:'#6b4b3c'},{p:[[29,1.6],[26.6,3.4],[26,2]],flat:-1,c:'#6b4b3c'}]}},name:'Kuhli loach',latin:'Pangio kuhlii',does:'Wriggles through the plants and under the wood like a tiny eel',up:[[2,1],[8,1.9],[24,2.3],[30,1.9],[33.6,.2]],lo:[[2,-1],[8,-1.7],[24,-1.9],[30,-1.7],[33.6,-1]],w:2,
 col:(x,y,z,v)=>v<-.45?'#ffcf8a':[29.6,25.4,21,16.6,12.2,7.8].some(b=>Math.abs(x-b)<1.25+(v>.3?.5:0))?'#3a2219':v>.6?'#e8913a':'#f7ab52',
 fins:[{p:[[3,1],[0,2.6],[-1.6,2],[-1.6,-2],[0,-2.6],[3,-1]],c:(x)=>x>1?'#3a2219':'#f3c48a'},{p:[[13,2],[11,4],[9.6,3.4],[10.4,1.8]],c:'#f3c48a'},{p:[[8.6,-1.6],[7,-3],[6.2,-1.6]],c:'#f3c48a'},{p:[[29,1.6],[26.6,3.4],[26,2]],flat:-1,c:'#f3c48a'}],
 extra:(set)=>{for(const s of[1,-1]){set(34,-1,s,'#d98a4a');set(35,-2,s*2,'#d98a4a');set(33,-2,s*2,'#d98a4a')}},
 eye:{x:31,y:1,r:.5,ring:'#17110e',pupil:'#17110e'}};
{const up=[[4,1.8],[9,5.6],[14,7.6],[19,6.8],[23,4],[25.8,.8]],lo=[[4,-1.8],[9,-5],[14,-6.8],[19,-6.2],[23,-3.8],[25.8,-1.4]];
S.piranha={name:'Red-bellied piranha',latin:'Pygocentrus nattereri',does:'Cruises in a wary group',up,lo,w:3,
 col:(x,y,z,v)=>v<-.3?(x>10?'#e2341f':'#c8705a'):v>.6?'#4a555c':hash(x,y,z)>.9?'#d8dcc8':'#8b99a0',
 fins:[{p:[[5,2],[.6,6],[-1,6],[1,0],[-1,-6],[.6,-6],[5,-2]],c:(x)=>x<1?'#23282c':'#5b666c'},{p:[[15,7.2],[11,12],[8.6,11],[9.6,5.6]],c:'#4a555c'},{p:[[7.6,4.4],[6,6.4],[5.4,3.4]],c:'#4a555c'},{p:[[13,-6.6],[7,-9.4],[4.6,-7.4],[6.4,-3.4]],c:'#e2492f'},{p:[[20,-1.6],[16.4,.4],[16,-3]],side:2.4,splay:.36,flap:.18,c:'#e2492f'}],
 extra:(set)=>{for(const z of[-1,0,1])set(25,-2,z,'#f6efe0');set(24,-3,1,'#f6efe0');set(24,-3,-1,'#f6efe0')},
 eye:{x:22,y:1,r:1.3,ring:'#ff4a2a'}};}
S.knife={name:'Black ghost knifefish',latin:'Apteronotus albifrons',does:'Slides forwards and backwards on one rippling fin',up:[[0,.4],[8,1.8],[18,3.4],[27,3.6],[33,2.2],[35.6,.2]],lo:[[0,-.4],[8,-1.6],[18,-2.6],[27,-3],[33,-2.4],[35.6,-1.6]],w:2.2,wp:[[0,.1],[8,.3],[20,.7],[28,1],[33,.8],[35.6,.4]],
 col:(x,y,z,v)=>x>=1&&x<=2||x>=5&&x<=6||(x>30&&v>.72)?'#f3f1ea':hash(x,y,z)>.8?'#41414e':'#2c2c36',
 fins:[{p:[[28,-2.8],[24,-6],[14,-5.8],[7,-3.6],[6,-1.4]],c:(x)=>(x&1)?'#565666':'#3f3f4c'},{p:[[29.6,.4],[26.6,2.2],[26,-1]],side:2,splay:.5,flap:.3,c:'#5a5a6a'}],
 eye:{x:33,y:0,r:.5,ring:'#4a4a55',pupil:'#c9c9d2'}};
{const up=[[5,3],[9,6.4],[15,8],[21,6.8],[26,3.6],[28.8,.8]],lo=[[5,-3],[9,-6],[15,-7.2],[21,-6.2],[26,-3.8],[28.8,-1.6]],osc=q=>({col:(x,y,z,v)=>hash(x>>2,(y+20)>>2,q.k)>q.m||hash(x>>1,(y+20)>>1,q.k+1)>.86?q.b:x>25?q.face:v>.6?q.back:q.a,
 fins:[{p:[[22,6.4],[17,10.4],[9,11.4],[4,10],[7,4.6]],c:(x,y)=>y>9.6?q.edge:q.fin},{p:[[15,-6.8],[9,-10.4],[4,-9.6],[7,-4.6]],c:(x,y)=>y<-9?q.edge:q.fin},{p:[[6,3.4],[1,5.8],[-1.6,4.4],[-1.6,-4.4],[1,-5.8],[6,-3.4]],c:(x,y)=>Math.hypot(x-3.4,y-1.8)<1.3?'#16161c':Math.hypot(x-3.4,y-1.8)<2.4?'#ff8a2e':q.fin},{p:[[21,-6],[17,-10.6],[15.8,-9.8],[17.6,-6]],c:q.fin},{p:[[21.6,-.6],[16.4,2.4],[15.4,-2.6]],side:3,splay:.36,flap:.18,c:q.fin}]});
S.oscar={name:'Oscar',latin:'Astronotus ocellatus',does:'Big, slow and nosy',up,lo,w:3.6,eye:{x:24,y:2,r:1.2,ring:'#ff7a3a'},forms:{
 'Tiger':osc({k:21,m:.58,a:'#33363a',b:'#ff7a26',back:'#26282c',face:'#3d4044',fin:'#26282c',edge:'#4a4d52'}),
 'Albino':osc({k:21,m:.55,a:'#fff1e4',b:'#ff9440',back:'#ffe6d2',face:'#fff6ee',fin:'#ffe9d8',edge:'#ffffff'}),
 'Lemon':osc({k:25,m:.8,a:'#ffd84a',b:'#ffb52e',back:'#f6c530',face:'#ffe68a',fin:'#ffe07a',edge:'#fff2b8'})}};}
/* the Asian species is deeper, with a short back fin set far behind and a broad tail */
const ASIA=[{p:[[15,3.6],[12,8],[7,8.4],[4,5.4],[5,2.4]],n:0},{p:[[20,-4.4],[14,-9.4],[6,-8.6],[3,-4.6],[5,-1.8]],n:0},{p:[[4,2],[-1,5.4],[-4.4,4],[-5.2,0],[-4.4,-4],[-1,-5.4],[4,-2]],n:0},{p:[[36.6,-3],[28,-7.4],[25.6,-6],[32.6,-3]],side:2,splay:.3,flap:.16,n:1}];
const osteo=(q,o={})=>({col:(x,y,z,v)=>v>.72?q.back:x>36?q.face:(x+(Math.round(y)&1)*2)%4===0?q.rim:v<-.6?q.belly:hash(x,y,5)>.86?q.glint:q.scale,...o});
const asian=(q,o)=>osteo(q,{name:'Asian arowana',latin:'Scleropages formosus',up:[[2,1.4],[8,3.2],[18,4.6],[30,4.6],[38,3.6],[42.6,2.4]],lo:[[2,-1.2],[8,-3],[18,-5.2],[30,-5.8],[37,-4],[42.6,.4]],fins:ASIA.map(f=>({...f,c:(x,y)=>(x+Math.round(y))&1?q.fin:q.fin2})),...o});
const south=(a,b)=>[[[21,3.4],[15,6.8],[5,5.4],[1.4,3],[4,1.4]],[[24,-4.6],[17,-8],[5,-5.8],[1.4,-3],[4,-1.2]],[[3.4,1.6],[-.6,2.8],[-1.6,0],[-.6,-2.8],[3.4,-1.4]]].map(p=>({p,c:(x,y)=>Math.abs(y)>5.6?b:(x&1)?a:b})).concat({p:[[36.6,-3],[28,-6.6],[26,-5.6],[32.6,-3]],side:2,splay:.3,flap:.16,c:b});
S.arowana={kin:'Arowana',forms:{Silver:{},
 Black:osteo({back:'#2c3444',face:'#4a5568',rim:'#39445a',belly:'#8894a8',glint:'#8fa6d8',scale:'#5b6a86'},{name:'Black arowana',latin:'Osteoglossum ferreirai',fins:south('#2b3040','#a8703c')}),
 'Super red':asian({back:'#5a2420',face:'#c8452c',rim:'#8e1f1a',belly:'#f08a5a',glint:'#ff9a5e',scale:'#d8372a',fin:'#c21f1f',fin2:'#e2452f'}),
 'Gold crossback':asian({back:'#d9a736',face:'#efc75e',rim:'#a87a22',belly:'#fbe9b4',glint:'#fff2b8',scale:'#e8b843',fin:'#b98a3a',fin2:'#d6a94e'}),
 Platinum:osteo({back:'#e6e8ea',face:'#f6f4ee',rim:'#d9dde0',belly:'#ffffff',glint:'#ffeef0',scale:'#f1f3f3'},{fins:south('#e4e8ea','#f6f7f7')})},
 name:'Silver arowana',latin:'Osteoglossum bicirrhosum',does:'Glides just under the surface, watching for insects',up:[[2,.9],[8,2],[18,3.1],[30,3.6],[38,3.4],[42.6,2.8]],lo:[[2,-.9],[8,-2.2],[18,-4],[28,-5.2],[37,-4],[42.6,.8]],w:2.3,wp:[[2,.3],[10,.7],[24,1],[36,.95],[42.6,.5]],
 /* large scales two cubes high and four long, set like bricks, with a blue back and a pale belly */
 col:(x,y,z,v)=>{const r=Math.floor((y+8)/2);if(x>37)return v>.45?'#8fa3a8':v<-.3?'#f1efe6':'#cfdcdc';if(v>.7)return'#7f959c';if(v<-.72)return'#f3f6f2';const k=((x+(r&1)*2)%4+4)%4;return k===0?'#a3b8bd':hash((x+(r&1)*2)>>2,r,5)>.8?'#efd3cd':'#d6e2e2'},
 fins:(()=>{const c=(x,y)=>{const e=Math.abs(y),n=y>0?4.6+(x-2)*.09:4.4+(x-2)*.15;return e>n?'#d39c86':(x&1)?'#6f858d':'#8299a0'};return[{p:[[19,2.6],[17,5.4],[10,5.8],[4,5],[2.4,3.2],[3,.8]],c},{p:[[24,-4],[21,-7],[13,-7.2],[5,-5.6],[2.4,-3.2],[3,-.8]],c},{p:[[2.6,1.2],[.6,2.2],[-1.4,1.6],[-2.2,0],[-1.4,-1.6],[.6,-2.2],[2.6,-1.2]],c:(x)=>x<-1?'#d39c86':'#6f858d'},{p:[[36.6,-3],[28,-7.4],[25.6,-6.4],[32.6,-3]],side:2,splay:.3,flap:.16,c:'#b9cacb'}]})(),
 extra:(set)=>{for(const s of[1,-1])for(let k=0;k<4;k++)set(42+k,1+(k>>1),s,'#e8c9b0')},
 eye:{x:39,y:2,r:1.2,ring:'#f0dca0'}};
{const cray=q=>({extra:(set)=>{const R=(x0,x1,y0,h,w,c)=>{for(let x=x0;x<=x1;x++)for(let z=-w;z<=w;z++){const k=h*Math.sqrt(Math.max(0,1-(z/(w+.6))**2));for(let y=0;y<=Math.round(k);y++)set(x,y0+y,z,c(x,y,z))}};
  R(10,20,2,4,3,(x,y,z)=>x===14&&y>1?q.d:hash(x,y,z)>.78?q.l:q.a);for(let i=0;i<5;i++)R(1+i*2,2+i*2,2,2.6+i*.25,2+(i>1?1:0),(x)=>(x&1)?q.a:q.d);
  for(let x=-3;x<=0;x++)for(let z=-4;z<=4;z++)if(Math.abs(z)<=4+x*.4+.6)set(x,2,z,(z===0||Math.abs(z)===3)?q.d:q.l);
  set(21,4,0,q.a);set(22,4,0,q.l);for(const s of[1,-1]){set(20,5,s*2,q.a);set(21,6,s*2,'#101014');for(let k=0;k<11;k++)set(21+k-(k>6?k-6:0),5+Math.round(k*.35),s*(1+Math.round(k*.55)),q.l,.06*k*s);
   for(const x of[11,13,15,17]){set(x,1,s*3,q.d,10.4);set(x,1,s*4,q.d,10.6);set(x,0,s*5,q.d,10.9);set(x,-1,s*6,q.d,11.2)}
   for(let k=0;k<5;k++){set(19+k,2,s*(4+(k>>1)),q.a);set(19+k,3,s*(4+(k>>1)),q.a)}
   for(let x=24;x<=31;x++)for(let z=0;z<=3;z++)for(let y=2;y<=4;y++){if(x>27&&(z===1||z===2&&x>29))continue;if(x===31&&z===3||x===24&&z!==1&&z!==2)continue;set(x,y,s*(4+z),y===4?q.l:x>29?q.tip:q.a)}}}});
S.crayfish={name:'Everglades crayfish',latin:'Procambarus alleni',does:'Marches over the sand with its claws up',w:1,forms:{'Electric blue':cray({a:'#1f6fe0',d:'#154aa8',l:'#58a8ff',tip:'#ff9a5a'}),'Bright orange':cray({a:'#ff7a26',d:'#cf4f12',l:'#ffb070',tip:'#ffe0b8'}),'Snow white':cray({a:'#eef0f2',d:'#c6ccd3',l:'#ffffff',tip:'#ffd2c0'})}};}
/* ---------- the third set: more cichlids, river giants and invertebrates ---------- */
S.keyhole={name:'Keyhole cichlid',latin:'Cleithracara maronii',does:'Potters shyly near the plants',up:[[5,1.8],[9,4.8],[14,6],[19,5.2],[22.6,2.8],[24.6,.8]],lo:[[5,-1.8],[9,-4.2],[14,-5.2],[19,-4.6],[22.6,-2.6],[24.6,-1]],w:2.4,
 col:(x,y,z,v)=>Math.hypot(x-12.5,y-.4)<1.6||(Math.abs(x-12.9)<.8&&y>.4&&y<4.6&&v<.86)?'#2e241d':Math.abs(x-20.6+y*.35)<.7&&v<.9?'#3a2d22':v>.6?'#a8865a':v<-.5?'#eedcb8':hash(x,y,z)>.82?'#e6cf9a':'#cfb07a',
 fins:[{p:[[19,5],[17,8],[8,8.4],[4.6,6],[7,3.6]],c:(x,y)=>y>7.4?'#e9d6a8':'#b99a68'},{p:[[13,-4.8],[9,-7.6],[4.6,-6],[7,-3]],c:'#b99a68'},{p:[[6,2],[1,5],[-.6,4],[-.6,-4],[1,-5],[6,-2]],c:(x,y)=>(y&1)?'#c8a874':'#b48f5c'},{p:[[18,-4],[15.6,-8],[14.6,-7.4],[15.4,-4.2]],c:'#d8bb85'},{p:[[19,-.4],[15.6,1.6],[15,-1.6]],side:2,splay:.42,flap:.2,c:'#efe3c8'}],
 eye:{x:21,y:1,r:1.1,ring:'#e8a43a'}};
S.firemouth={name:'Firemouth cichlid',latin:'Thorichthys meeki',does:'Flares its red throat at anything that comes close',up:[[5,2],[9,5],[14,6.6],[19,6.2],[23,3.8],[26,.8]],lo:[[5,-2],[9,-4.6],[14,-6],[19,-5.8],[23,-3.6],[26,-1.4]],w:2.5,
 col:(x,y,z,v)=>{const r=Math.hypot(x-20,y+1.6);if(r<1.1)return'#16161a';if(r<1.9)return'#e8e070';if(v<-.2&&x>11)return v<-.6?'#ff4a2e':'#e8452f';if(v<-.4)return'#c87a62';if(Math.hypot(x-12,y)<1.3)return'#2a2a30';if([9,13,17].some(b=>Math.abs(x-b)<.7)&&v>-.2)return'#606a74';return hash(x,y,z)>.84?'#8fd0e8':v>.6?'#5d6670':'#808b94'},
 fins:[{p:[[21,5.6],[19,9],[9,9.4],[4.4,7],[7,3.6]],c:(x,y)=>y>8.4?'#ff5a3a':hash(x,y,4)>.7?'#7fd0f0':'#4f7c96'},{p:[[14,-5.6],[9,-8.6],[4.4,-7],[7,-3]],c:(x,y)=>y<-7.8?'#ff5a3a':hash(x,y,4)>.7?'#7fd0f0':'#4f7c96'},{p:[[6,2],[1,5.4],[-.6,4.4],[-.6,-4.4],[1,-5.4],[6,-2]],c:(x,y)=>x<0?'#ff5a3a':hash(x,y,5)>.7?'#7fd0f0':'#4f7c96'},{p:[[19,-5],[16.4,-9],[15.4,-8.4],[16.2,-5]],c:'#ff6a48'},{p:[[20,-.4],[16.4,1.6],[15.8,-1.6]],side:2,splay:.42,flap:.2,c:'#e6ecf0'}],
 eye:{x:22,y:1,r:1.1,ring:'#ff6a3a'}};
{const up=[[5,2.4],[9,6.6],[14,9],[19,8.6],[23,5.8],[26.4,1.6]],lo=[[5,-2.4],[9,-6.2],[14,-8.2],[19,-7.6],[23,-4.8],[26.4,-1.2]];
const sev=q=>({col:(x,y,z,v)=>{if(q.bar&&Math.abs(x-7.2+y*.15)<.9&&Math.abs(v)<.9)return q.bar;if(x>19&&hash(x,y,z)>.82&&v<.6)return q.dot;if(q.bands&&[10,13.5,17].some(b=>Math.abs(x-b)<.8)&&v>-.3&&v<.8)return q.bands;return v>.55?q.back:v<-.5?q.belly:hash(x,y,8)>.85?q.glint:q.mid},
 fins:[{p:[[22,5.4],[18,10.6],[10,11.6],[3,9],[2,4],[6,3]],c:(x,y)=>(x+y)%4===0?q.dot:q.fin},{p:[[14,-7.8],[10,-11],[2,-8],[2,-4],[6,-2.6]],c:(x,y)=>(x+y)%4===0?q.dot:q.fin},{p:[[6,2.4],[1,5.6],[-1,4.4],[-1,-4.4],[1,-5.6],[6,-2.4]],c:q.fin},{p:[[20,-6.6],[17,-11],[15.8,-10.4],[17.4,-6.6]],c:q.pel},{p:[[21,-.6],[17,1.8],[16.2,-1.8]],side:2.4,splay:.4,flap:.18,c:q.pec}]});
S.severum={name:'Severum',latin:'Heros severus',does:'Cruises calmly through the middle of the tank',up,lo,w:2.6,eye:{x:23,y:2,r:1.3,ring:'#ff7a2e'},forms:{
 'Green':sev({back:'#6f7a3a',mid:'#b9b45a',belly:'#e7dca0',glint:'#d8d47a',bar:'#3a3a24',bands:'#8f8c48',dot:'#b4472a',fin:'#a59a52',pel:'#c86a3a',pec:'#eae6c0'}),
 'Gold':sev({back:'#f2b23a',mid:'#ffcc4a',belly:'#ffe9a6',glint:'#fff0b0',dot:'#ff7a2a',fin:'#f6c65a',pel:'#ff9a3a',pec:'#fff2c8'})}};}
S.eartheater={name:'Eartheater',latin:'Geophagus altifrons',does:'Takes mouthfuls of sand and sieves out the food',up:[[4,2],[9,4.8],[15,6.6],[20,7.2],[24,5.6],[28,2.4],[29.4,.6]],lo:[[4,-2],[9,-4],[15,-5],[21,-4.8],[26,-3.2],[29.4,-1.4]],w:2.8,
 col:(x,y,z,v)=>Math.hypot(x-15,y-.4)<1.3?'#2a2622':x>22&&v<.5&&v>-.5&&Math.round(y*1.2+x*.3)%3===0?'#5fd0e0':(x+(Math.round(y)&1)*2)%4===0&&Math.abs(v)<.6&&hash(x,y,z)>.72?'#8fd6e0':v>.6?'#8a7e56':v<-.55?'#f2e6c8':'#d6b468',
 fins:[{p:[[23,5.8],[21,9],[10,10],[4,8],[5,3.6]],c:(x,y)=>y>9?'#ff6a4a':hash(x,y,7)>.7?'#7fd8e8':'#b98a5a'},{p:[[13,-4.8],[9,-8],[4,-6.4],[5,-3]],c:(x,y)=>hash(x,y,7)>.7?'#7fd8e8':'#b98a5a'},{p:[[5,2],[0,6],[-1.4,4],[-.4,0],[-1.4,-4],[0,-6],[5,-2]],c:(x,y)=>(x+y)&1?'#d0a060':'#7fc8d8'},{p:[[21,-4.6],[18,-9],[17,-8.4],[18,-4.6]],c:'#ff8a5a'},{p:[[22,-.6],[18.4,1.6],[17.8,-1.6]],side:2.4,splay:.4,flap:.2,c:'#f2ead6'}],
 eye:{x:25,y:2,r:1.2,ring:'#e8b84a'}};
S.uaru={name:'Uaru',latin:'Uaru amphiacanthoides',does:'Drifts slowly, picking at leaves',up:[[5,2.6],[9,7],[14,9.6],[20,9.4],[24,6.4],[27.4,1.8]],lo:[[5,-2.6],[9,-6.8],[14,-9.2],[20,-8.6],[24,-5.4],[27.4,-1.4]],w:2.7,
 col:(x,y,z,v)=>Math.hypot((x-13)/5.5,(y+2.4)/3.2)<1||Math.hypot(x-6.2,y)<1.5?'#2a221c':v>.6?'#7b6d4f':v<-.6?'#d6cbb0':hash(x,y,z)>.84?'#cdbf9a':'#b0a07a',
 fins:[{p:[[22,6.4],[18,11.6],[9,12.4],[3,9.6],[4,4]],c:(x,y)=>y>11?'#3a2e24':'#8a7a5a'},{p:[[15,-8],[10,-11.6],[3,-9],[4,-3.4]],c:(x,y)=>y<-10.6?'#3a2e24':'#8a7a5a'},{p:[[6,2.6],[1,5.6],[-1,4.4],[-1,-4.4],[1,-5.6],[6,-2.6]],c:'#7d6c4e'},{p:[[21,-7],[18,-11.4],[17,-10.8],[18.4,-7]],c:'#8a7a5a'},{p:[[22,-.6],[18,1.8],[17.2,-1.8]],side:2.4,splay:.4,flap:.18,c:'#d9d4c0'}],
 eye:{x:24,y:2,r:1.3,ring:'#ff7a2a'}};
{const up=[[4,2.4],[10,5.4],[18,7.2],[26,6.8],[33,4.6],[37,2.4],[38.6,1.6]],lo=[[4,-2.4],[10,-5],[18,-6.4],[26,-6.4],[33,-4.6],[37,-3],[38.6,-2.6]];
const pea=q=>({col:(x,y,z,v)=>{if([14,21,28].some(b=>Math.abs(x-b+y*.12)<(q.thin?.7:1.1))&&v>-.45)return q.bar;if(q.spots&&v>-.5&&v<.85&&(x+(Math.round(y)&2))%4===0&&(Math.round(y)&1))return q.spot;return v>.6?q.back:v<-.5?q.belly:hash(x,y,3)>.85?q.glint:q.mid},
 fins:[{p:[[27,6.4],[24,10.6],[18,10],[16,8.4],[14,10.4],[8,10],[5,6],[7,3.6]],c:(x,y)=>x<15?q.fin2:q.fin},{p:[[12,-5.6],[8,-8.6],[4,-7],[6,-3]],c:q.fin2},{p:[[5,2.4],[0,6.4],[-2,5],[-2,-5],[0,-6.4],[5,-2.4]],c:(x,y)=>Math.hypot(x-2.4,y-1.4)<1.3?'#16161a':Math.hypot(x-2.4,y-1.4)<2.3?q.ocel:q.tail},{p:[[30,-5.6],[27,-9.6],[25.6,-9],[27.4,-5.6]],c:q.pel},{p:[[30,-.6],[25.4,2],[24.6,-1.8]],side:2.6,splay:.38,flap:.18,c:q.pec}],
 extra:(set)=>{for(const z of[-1,0,1])set(39,-3,z,q.belly)}});
S.peacock={kin:'Peacock bass',name:'Butterfly peacock bass',latin:'Cichla ocellaris',does:'Patrols the open water, always hunting',up,lo,w:3.2,eye:{x:34,y:2,r:1.2,ring:'#ff4a2a'},forms:{
 'Butterfly':pea({back:'#5e7032',mid:'#c8c44a',belly:'#f0ead0',glint:'#e8e27a',bar:'#2c2e22',fin:'#9a9a44',fin2:'#d86a2a',tail:'#a8a448',ocel:'#f0d050',pel:'#e8602a',pec:'#e8e4c0'}),
 'Speckled':{name:'Speckled peacock bass',latin:'Cichla temensis',...pea({back:'#55625a',mid:'#8f9a8c',belly:'#e2e4d8',glint:'#b8c2b0',bar:'#3c4440',thin:1,spots:1,spot:'#f2f0e6',fin:'#6e786e',fin2:'#c8582c',tail:'#7c8678',ocel:'#e8c84a',pel:'#d85a2a',pec:'#dfe2d8'})}}};}
/* pacu: a deep, blunt-headed cousin of the piranha, with flat teeth for nuts and fruit */
{const up=[[4,2],[9,6.6],[15,9],[21,8.4],[26,5],[29,1.4]],lo=[[4,-2],[9,-6.6],[15,-9],[21,-8.4],[26,-5],[29,-2]];
const pac=q=>({col:(x,y,z,v)=>v<-.56||(v<-.36&&x>17)?(hash(x,y,z)>.7?q.belly2:q.belly):v>.6?q.back:hash(x,y,z)>.84?q.glint:q.mid,
 fins:[{p:[[17,8.4],[13,13.6],[10.6,12.8],[11.6,7.6]],c:q.dor},{p:[[8,5.4],[6.4,7],[5.4,5]],c:q.dor},{p:[[14,-8.6],[8,-11],[5,-7.6],[6.4,-4]],c:q.anal},{p:[[5,2],[.4,6.6],[-1.4,6],[.4,0],[-1.4,-6],[.4,-6.6],[5,-2]],c:(x)=>x<1?q.edge:q.tail},{p:[[20,-7.6],[17,-11],[16,-10.4],[17.6,-7.4]],c:q.anal},{p:[[23,-2],[19,0],[18.6,-3]],side:2.6,splay:.36,flap:.18,c:q.pec}],
 extra:(set)=>{for(const z of[-1,0,1])set(29,-1,z,'#f2ece0')},eye:{x:25,y:2,r:1.2,ring:q.ring}});
S.pacu={kin:'Pacu',name:'Red-bellied pacu',latin:'Piaractus brachypomus',does:'Cruises the middle of the tank in a slow group',up,lo,w:3.2,forms:{
 'Grey adult':pac({back:'#5a6064',mid:'#8a9194',glint:'#a8aeb0',belly:'#b4a89a',belly2:'#a89888',dor:'#50575a',anal:'#8a6a5a',tail:'#5a6064',edge:'#2e3234',pec:'#9a9fa0',ring:'#d8cca0'}),
 'Red-bellied young':pac({back:'#4e575c',mid:'#98a2a4',glint:'#c8d0d0',belly:'#e0542f',belly2:'#c8402a',dor:'#4a5256',anal:'#e04a2a',tail:'#5a6266',edge:'#24282a',pec:'#c8ccca',ring:'#e8d8a0'}),
 'Black':{name:'Black pacu',latin:'Colossoma macropomum',...pac({back:'#1e2022',mid:'#383c3e',glint:'#565a5a',belly:'#5c5a4a',belly2:'#4a4a3c',dor:'#1e2022',anal:'#262828',tail:'#262828',edge:'#121314',pec:'#3a3e40',ring:'#c8b888'})}}};}
S.fahaka={name:'Fahaka puffer',latin:'Tetraodon lineatus',does:'Hovers and turns to watch you, every bit as curious as it is grumpy',up:[[4,1.8],[9,2.8],[15,4.2],[21,4.4],[26,3.4],[29.4,1.2]],lo:[[4,-1.6],[9,-2.6],[15,-4],[21,-3.8],[26,-2.6],[29.4,-1.2]],w:4.4,wp:[[4,.3],[9,.55],[16,1],[24,.95],[29.4,.4]],
 col:(x,y,z,v)=>{if(v<-.35)return v<-.7?'#f6f1e6':'#ece4cf';if(x>28)return'#6a6038';const a=Math.atan2(Math.abs(z),y+.4);if(a>.42&&x<27)return(Math.round(y)&1)?'#eca636':'#3e3620';return hash(x>>1,y,z>>1)>.6?'#c8b47a':'#5a5236'},
 fins:[{p:[[5,1.8],[-.6,3.6],[-1.4,0],[-.6,-3.6],[5,-1.8]],c:(x,y)=>(y&1)?'#f0b23a':'#e0962a'},{p:[[10,2.4],[7,6],[5.4,5.4],[6.6,1.8]],c:'#e8a83a'},{p:[[9.6,-2.4],[6.8,-5.8],[5.4,-5.2],[6.6,-1.6]],c:'#e8a83a'},{p:[[19,0],[15.6,2.2],[14.6,-.4],[15.8,-2.4]],side:4.2,splay:.5,flap:.3,c:'#f2d48a'}],
 eye:{x:25,y:1,r:1.2,ring:'#f0a03a'}};
/* Amazon puffer: a slim yellow puffer with black saddles across its back, white beneath. One of the few that lives in shoals */
S.amazonpuffer={name:'Amazon puffer',latin:'Colomesus asellus',does:'Swims in a busy little shoal, darting about together',up:[[4,1.2],[8,1.8],[13,2.7],[18,2.8],[21.4,2.1],[24,.9]],lo:[[4,-1.1],[8,-1.7],[13,-2.5],[18,-2.4],[21.4,-1.6],[24,-.8]],w:2.9,wp:[[4,.3],[8,.55],[14,1],[20,.96],[24,.4]],
 col:(x,y,z,v)=>{if(v<-.3)return v<-.62?'#f6f3e6':'#ece6c8';if(x>23)return'#7e7a34';const a=Math.atan2(Math.abs(z),y+.6),b=((x-5.2)%4.4+4.4)%4.4;if(a<1.05&&x<22.4&&b<1.8)return'#202018';if(a>1.25)return hash(x,y,z)>.75?'#e6dc7a':'#ddd16a';return hash(x>>1,y,z>>1)>.7?'#bdb446':'#cdc252'},
 fins:[{p:[[5,1.3],[-.4,3],[-1,0],[-.4,-3],[5,-1.3]],c:(x,y)=>(y&1)?'#d6cc72':'#cbbf62'},{p:[[8.6,2],[6.4,4.4],[5.4,4],[6.2,1.6]],c:'#c6bb56'},{p:[[8.4,-2],[6.2,-4.2],[5.4,-3.8],[6.2,-1.4]],c:'#e2dcae'},{p:[[18.8,.2],[17,1.5],[16.3,.3],[16.5,-1],[17.4,-1.4]],side:2.7,splay:.6,flap:.45,c:'#efe9bc'}],
 eye:{x:21,y:1,r:1.45,ring:'#e6c43a'}};
/* Dwarf puffer: the pea puffer. A tiny round puffer, yellow-green with dark blotches and a pale belly, with bright green eyes */
S.dwarfpuffer={name:'Dwarf puffer',latin:'Carinotetraodon travancoricus',does:'Hovers among the plants and inspects everything, its eyes swivelling',up:[[4,1.5],[8,2.5],[13,3.4],[18,3.3],[21.4,2.4],[24,1.1]],lo:[[4,-1.4],[8,-2.4],[13,-3.4],[18,-3.1],[21.4,-2],[24,-1]],w:3.6,wp:[[4,.32],[8,.6],[14,1],[20,.98],[24,.46]],
 col:(x,y,z,v)=>{if(v<-.38)return v<-.68?'#f4f1df':'#e8e2bc';if(x>23.2)return'#868a3c';const n=hash((x+1)>>1,(y+5)>>1,(z+6)>>1);if(n>.6&&v>-.2)return n>.82?'#3e4220':'#545a2a';return hash(x,y,z)>.8?'#cfd068':'#c0c45a'},
 fins:[{p:[[5,1.3],[-.2,2.8],[-.8,0],[-.2,-2.8],[5,-1.3]],c:'#d8d6a8'},{p:[[8.4,2.6],[6.6,4.6],[5.6,4.2],[6.4,2.2]],c:'#d0cc94'},{p:[[8.2,-2.6],[6.4,-4.4],[5.6,-4],[6.4,-2]],c:'#e0dcb4'},{p:[[18.6,.2],[16.6,1.7],[15.9,.3],[16.1,-1.1],[17.1,-1.6]],side:3.3,splay:.6,flap:.6,c:'#e6e4c4'}],
 eye:{x:21,y:1,r:1.25,ring:'#5ac8a0'}};
/* Mbu puffer: the giant of freshwater puffers. From a distance a yellow-olive fish covered in dark maze-like lines, pale beneath */
S.mbu={name:'Mbu puffer',latin:'Tetraodon mbu',does:'Hovers slowly, turning its big eyes to follow you',up:[[0,1.4],[4,1.8],[9,3.4],[15,4.8],[21,5],[26,4],[30,1.6]],lo:[[0,-1.3],[4,-1.7],[9,-3.2],[15,-4.6],[21,-4.4],[26,-3],[30,-1.4]],w:4.8,wp:[[0,.22],[4,.3],[9,.55],[16,1],[24,.96],[30,.42]],
 col:(x,y,z,v)=>{if(v<-.45)return v<-.75?'#f4eedc':'#e6dcb8';if(x>29)return'#a89058';const f=t=>t-Math.floor(t);return f((x+1.6*Math.sin(y*.9+z*.4))/3.2)<.28||f((y+1.2*Math.sin(x*.6+z*.3))/2.8)<.2?'#3a3220':hash(x,y,z)>.8?'#b89e56':'#ccb468'},
 fins:[{p:[[1,1.5],[-4,3.4],[-9,4.4],[-13,4],[-15.4,2.2],[-16,0],[-15.4,-2.2],[-13,-4],[-9,-4.4],[-4,-3.4],[1,-1.5]],c:(x,y)=>x<-14.6?'#d8c070':(y&1)?'#c4a444':'#ba983c'},{p:[[10,3],[7,6.8],[5.4,6.2],[6.6,2.4]],c:'#c0a24a'},{p:[[9.6,-3],[6.8,-6.6],[5.4,-6],[6.6,-2.2]],c:'#c0a24a'},{p:[[21,0],[17.4,2.4],[16.4,-.4],[17.6,-2.6]],side:4.6,splay:.5,flap:.3,c:'#d8c27a'}],
 eye:{x:25,y:1,r:1.3,ring:'#efe6c0'}};
S.dollar={name:'Silver dollar',latin:'Metynnis argenteus',does:'Shoals in a shining flock',up:[[5,2],[9,6.4],[13,8.4],[18,8],[22,5],[24.6,1.4]],lo:[[5,-2],[9,-6.4],[13,-8.6],[18,-8],[22,-5],[24.6,-1]],w:2,
 col:(x,y,z,v)=>v>.7?'#9aa8a8':Math.hypot(x-19,y-2)<1?'#6a7276':hash(x,y,z)>.8?'#ffffff':v<-.5?'#f4f6f4':'#d8e2e4',
 fins:[{p:[[16,7.6],[13,12],[10,11.6],[10.6,7.4]],c:'#c8d2d4'},{p:[[9.4,6.2],[7.2,5.6],[5.4,3.4],[5.4,2.2],[7.4,4]],c:'#b8c4c6'},{p:[[16,-7.6],[12,-11],[5,-6.4],[6,-3.6]],c:(x,y)=>x>13&&y<-8.6?'#e2402f':'#d4dcdc'},{p:[[5,2],[0,5.6],[-1.4,5],[0,0],[-1.4,-5],[0,-5.6],[5,-2]],c:(x)=>x<0?'#7a8286':'#cfd8da'},{p:[[20,-.6],[16.6,1.4],[16,-1.6]],side:1.8,splay:.42,flap:.2,c:'#eef2f2'}],
 eye:{x:21,y:1,r:1.2,ring:'#dfe4e2'}};
{/* bichir: a thick, scaly body, a row of little sails along the back, big fan-like fins behind the head and a rounded tail */
const fr=v=>v-Math.floor(v);
const bic=q=>({col:(x,y,z,v)=>{if(v<-.72)return q.net&&hash(x>>1,y,z>>1)>.8?q.a:q.belly;if(!q.net)return hash(x,y,z)>.86?q.b:x>41&&v>.2?q.head:q.a;
  /* read from a distance it is a brown fish crossed by broken black bands, so that is what the cubes show */
  const u=x+1.4*Math.sin(y*.7+(z>0?.9:0))+.8*Math.sin(x*.9);if(v>-.55&&fr(u/5.4)<.34&&hash(x>>1,y,z>>1)>.12)return q.a;return hash(x,y,z)>.82?q.b2:x>41?q.head:q.b},
 fins:[...Array.from({length:10},(_,i)=>{const x=10+i*3.2;return{p:[[x+1.8,2.8],[x+.8,5.6],[x-.2,5.2],[x-.6,2.8]],c:(X,Y)=>X>x+.5?q.spine:Y>4.6?q.b:q.fin}}),
  {p:[[3,1.6],[-1,3.8],[-3.4,2.6],[-4.2,0],[-3.4,-2.6],[-1,-3.8],[3,-1.6]],c:(x)=>Math.floor(x+5)%2?q.fin:q.b},
  {p:[[7,-2.4],[4,-4.4],[2.4,-2.6]],c:q.fin},{p:[[20,-2.8],[17.4,-4.6],[16.4,-2.8]],c:q.fin},
  {p:[[40,-.6],[36.4,3.2],[33.2,2.8],[32.4,-.2],[34,-2.8]],side:2.8,splay:.42,flap:.22,c:(x)=>Math.floor(x)%2?q.pec:q.b}],
 eye:{x:44,y:1,r:.7,ring:q.ring,pupil:q.pupil||'#111318'}});
S.bichir={kin:'Bichir',name:'Ornate bichir',latin:'Polypterus ornatipinnis',does:'Rests on the sand and noses about like a little dragon',up:[[0,1],[5,2.4],[12,3.2],[28,3.4],[38,3.2],[43,2.6],[46,1.6],[47.6,.6]],lo:[[0,-1],[5,-2.2],[12,-3],[28,-3.2],[38,-3],[43,-2.2],[47.6,-1]],w:3,wp:[[0,.35],[8,.75],[20,.95],[38,1],[44,.9],[47.6,.5]],sq:.45,forms:{
 'Ornate':bic({a:'#221d18',b:'#8a7247',b2:'#a08654',belly:'#cfbf8e',head:'#7a6440',net:1,fin:'#6e5a38',spine:'#221d18',pec:'#8a7247',ring:'#d8b84a'}),
 'Albino Senegal':{name:'Senegal bichir',latin:'Polypterus senegalus',...bic({a:'#f4e2d0',b:'#f8d8c8',belly:'#fff4ea',head:'#f8e8da',fin:'#f6e6d8',spine:'#efd6c6',pec:'#f8dcca',ring:'#ff9a9a',pupil:'#c8303a'})}}};}
S.eel={name:'Electric eel',latin:'Electrophorus electricus',does:'Slides slowly along the bottom, rising now and then to gulp air',up:[[0,.4],[10,1.6],[28,2.8],[48,3.2],[58,3],[63,2],[65.6,.8]],lo:[[0,-.6],[10,-2],[28,-3],[48,-3.2],[58,-2.8],[65.6,-1.6]],w:3,wp:[[0,.2],[10,.5],[30,.9],[50,1],[60,.9],[65.6,.5]],
 col:(x,y,z,v)=>x>52&&v<-.35?'#e8602a':v<-.55?'#c8783a':v>.5?'#33332a':hash(x,y,z)>.86?'#6a6a52':'#45443a',
 fins:[{p:[[50,-3],[46,-5.6],[10,-5],[2,-2.4],[3,-.6]],c:(x)=>(x&1)?'#5a5444':'#3f3c32'},{p:[[58,-1],[55.4,1.2],[54.6,-1.6]],side:2.6,splay:.5,flap:.3,c:'#6a6450'}],
 eye:{x:62,y:1,r:.7,ring:'#b8a070'}};
S.redtail={name:'Red-tail catfish',latin:'Phractocephalus hemioliopterus',does:'Prowls the bottom of the river tank, whiskers spread',up:[[2,1.4],[8,3],[16,4.4],[26,4.6],[34,3.2],[39,1.6],[41.6,.4]],lo:[[2,-1.2],[8,-2.6],[16,-3.6],[26,-3.8],[34,-3.2],[39,-2.6],[41.6,-1.6]],w:5.4,wp:[[2,.25],[10,.6],[22,1],[33,1.12],[39,1.05],[41.6,.75]],sq:.28,
 col:(x,y,z,v)=>v<-.25||(x<34&&Math.abs(v+.05)<.16)?'#f2f0e8':hash(x>>1,y,z>>1)>.86?'#1e2226':v>.4?'#2f353a':'#454b52',
 fins:[{p:[[4,1.8],[-1,6],[-3,5],[-1,0],[-3,-5],[-1,-6],[4,-1.8]],c:(x,y)=>(x+y)&1?'#e0402a':'#c8301f'},{p:[[26,4.4],[22,9],[19,8.4],[20,4]],c:(x,y)=>y>7.6?'#e0402a':'#2e3236'},{p:[[10,3.4],[7,5.4],[5,3.2]],c:'#e04a2f'},{p:[[10,-3],[6,-6],[4,-2.8]],c:'#e04a2f'},{p:[[32,-2],[27,-.6],[26.4,-3.6]],side:4,splay:.5,flap:.16,c:'#3c4248'}],
 extra:(set)=>{for(const s of[1,-1]){for(let k=0;k<12;k++)set(41-Math.round(k*.7),-1-Math.round(k*.2),s*(3+Math.round(k*.75)),'#e8e2d0',.05*k*s);for(const z0 of[1,2])for(let k=0;k<5;k++)set(40-k,-3-(k>>1),s*(z0+(k>>1)),'#e8e2d0',.05*k*s)}},
 eye:{x:37,y:1,r:.7,ring:'#d8c88a'}};
{const ara=q=>({col:(x,y,z,v)=>{const rim=(x+(Math.round(y)&1)*2)%4===0,rear=x<26;if(x>51&&Math.abs(y-(1.4+(x-57)*.42))<.55&&Math.abs(v)<.9)return q.lip;if(v>.7)return q.back;if(x>50)return v<-.4?q.belly:q.face;if(rim&&Math.abs(v)<.85)return rear?q.red:q.rim;return v<-.55?q.belly:rear&&x<14?q.red2:q.scale},
 fins:[{p:[[16,4.4],[12,8],[4,7],[1.4,3.4],[4,1.6]],c:(x)=>(x&1)?q.fin:q.red},{p:[[16,-4.4],[12,-8],[4,-7],[1.4,-3.4],[4,-1.6]],c:(x)=>(x&1)?q.fin:q.red},{p:[[2,2],[-3,5],[-5,3],[-5,-3],[-3,-5],[2,-2]],c:(x,y)=>(x+y)&1?q.red:q.tail},{p:[[50,-3.4],[45,-6],[43.6,-5.4],[46,-3.4]],side:2.8,splay:.3,flap:.16,c:q.fin}],
 eye:{x:52,y:2,r:.9,ring:q.ring,pupil:q.pupil||'#111318'}});
S.arapaima={name:'Arapaima',latin:'Arapaima gigas',does:'Rises slowly to breathe, then sinks back into the deep',up:[[0,1.6],[6,3.4],[16,4.8],[30,5],[44,4.6],[50,3.8],[54,2.8],[57.4,2.2]],lo:[[0,-1.4],[6,-3.2],[16,-4.6],[30,-5],[44,-4.8],[50,-4.2],[54,-2.8],[57.4,.4]],w:3.4,wp:[[0,.3],[8,.65],[24,.95],[44,1],[57,.6]],forms:{
 'Wild':ara({back:'#3a4438',face:'#55604e',rim:'#2e3a30',scale:'#5e6c58',belly:'#c9c8b0',glint:'#8a9a80',red:'#c42a22',red2:'#9a3a2a',fin:'#3e4a40',tail:'#7a2a22',ring:'#d8c890',lip:'#20261e'}),
 'Albino':ara({back:'#f2e6d6',face:'#fbf2e8',rim:'#e6d6c4',scale:'#f6ece0',belly:'#fffaf2',glint:'#ffffff',red:'#ff8a6a',red2:'#ffb8a0',fin:'#f2dccb',tail:'#ff9a80',ring:'#ff9a9a',pupil:'#c8303a',lip:'#d8b0a0'})}};}
{const gar=q=>({col:(x,y,z,v)=>{if(x>50&&v<-.3)return q.belly;const d=((x+2*Math.round(y))&3)===0||((x-2*Math.round(y))&3)===0;if(v>.6)return d?q.rim:q.back;if(v<-.55)return q.belly;if(q.spots&&hash(x>>1,(y+9)>>1,z>0?1:2)>.78)return q.spot;return d?q.rim:q.scale},
 fins:[{p:[[12,3],[9,6.4],[4,5.6],[3,2.4]],c:q.fin},{p:[[13,-3],[9,-6.4],[4,-5.6],[3,-2.4]],c:q.fin},{p:[[3,1.4],[-2,4.6],[-4,3.4],[-4,-2.6],[-2,-4],[3,-1.4]],c:(x,y)=>q.spots&&hash(x,y,11)>.7?q.spot:q.fin},{p:[[28,-3.4],[25,-6],[24,-3.6]],c:q.fin},{p:[[46,-1.6],[42,.6],[41,-2.4]],side:2.6,splay:.4,flap:.2,c:q.fin}]});
S.gar={name:'Alligator gar',latin:'Atractosteus spatula',does:'Hangs still near the surface like a floating log',up:[[0,1],[6,2.4],[14,3.4],[30,3.6],[40,3.2],[46,2.2],[50,1.6],[58,1.2],[62,.8]],lo:[[0,-1],[6,-2.4],[14,-3.4],[30,-3.8],[40,-3.4],[46,-2.4],[50,-1.6],[58,-1.2],[62,-.8]],w:3,wp:[[0,.3],[8,.65],[24,.95],[40,1],[48,.75],[54,.6],[62,.35]],
 eye:{x:49,y:1,r:.7,ring:'#e8d27a'},forms:{
 'Wild':gar({back:'#5a5a3e',scale:'#8a8660',rim:'#4a4a32',belly:'#e6e0c6',spot:'#2a2a1e',spots:1,fin:'#7a6e48'}),
 'Platinum':gar({back:'#e2e4e0',scale:'#f4f4f0',rim:'#d6d8d6',belly:'#ffffff',fin:'#ecece6'})}};}
/* Amano shrimp: longer and clear grey, with a dashed line along each side */
S.amano={name:'Amano shrimp',latin:'Caridina multidentata',does:'Picks over every surface for algae',up:[[1,1.2],[5,3.6],[10,5.4],[14,5.6],[19,4.8],[22.4,3.6]],lo:[[1,.3],[5,1.6],[10,2.6],[15,2.2],[19,2],[22.4,2.8]],w:2.1,
 col:(x,y,z,v)=>v>.72&&z===0?'#e6e0cc':Math.abs(v+.05)<.16&&x>3&&x<20&&x%3!==0?'#6a5048':v<-.45?'#c8c2b2':'#c4c2b4',
 extra:(set)=>{const leg='#d6d0c0';for(const s of[1,-1]){for(const[x,y,z]of[[0,0,0],[0,0,1],[-1,-1,1],[-1,-1,0],[-1,-1,2],[0,-1,1]])set(x,y,s*z,'#c4c2b4');for(const x of[6,9,12]){set(x,x<7?1:2,s,leg,10.5);set(x-1,x<7?0:1,s,leg,10.9)}for(const x of[14,16,18,20])set(x,1,s,leg,10.35),set(x,0,s*2,leg,10.9);
   set(21,5,s*2,'#17110e');for(let k=0;k<5;k++)set(23+k,4+(k>1?1:0),s*(1+(k>>1)),leg,.05*k*s)}set(23,4,0,'#c4c2b4')}};
/* bamboo shrimp: a stout body and four fans held out to catch food from the current */
const bam=q=>({col:(x,y,z,v)=>v>.75&&Math.abs(z)<=1?q.stripe:hash(x,y,z)>.75?q.d:q.a,
 extra:(set)=>{for(const s of[1,-1]){for(const[x,y,z]of[[0,1,0],[-1,1,1],[-1,0,2],[0,0,1],[-2,0,1]])set(x,y,s*z,q.d);for(const x of[7,10,13,16,19,22]){set(x,1,s*2,q.leg,10.4);set(x,0,s*3,q.leg,10.8)}set(23,6,s*2,'#110c0a');
   for(const a of[0,1]){const y0=3+a*2,z0=1+a;for(let k=0;k<3;k++)set(26+k,y0-(k>>1),s*z0,q.leg,.04*k*s);for(let r=1;r<=4;r++){const R=r*.62;for(let t=0;t<12;t++){const g=t/12*6.283,Y=Math.round(y0-1+Math.sin(g)*R),Z=s*Math.max(0,Math.round(z0+a*.5+Math.cos(g)*R*.9));set(28+r,Y,Z,r>3?q.tip:q.fan,.05*r*s)}}}}}});
S.bamboo={name:'Bamboo shrimp',latin:'Atyopsis moluccensis',does:'Perches on the wood with its fans open to the current',up:[[1,1.4],[5,4.4],[10,6.4],[16,6.6],[22,5.8],[26,4.4]],lo:[[1,.4],[5,2],[10,3],[16,2.8],[22,2.6],[26,3.4]],w:2.8,forms:{
 'Brown':bam({a:'#a06a44',d:'#7a4c30',stripe:'#efe2c8',leg:'#b88a60',fan:'#d8b890',tip:'#ece0c8'}),'Red':bam({a:'#b0402a',d:'#8a2a1c',stripe:'#f2d8c0',leg:'#c8604a',fan:'#e8a890',tip:'#f6d8c8'})}};
/* mystery snail: a tall spiral shell, long feelers and a breathing tube */
const mys=(a,b,body)=>({extra:(set)=>{for(let x=0;x<=14;x++)for(let z=-3;z<=3;z++)if(Math.hypot((x-7)/7.4,z/3.3)<=1)set(x,0,z,body);
  for(let x=1;x<=13;x++)for(let y=1;y<=11;y++)for(let z=-5;z<=5;z++){const q=((x-6.6)/5.8)**2+((y-4)/3.9)**2+(z/4.6)**2,t=((x-4.6)/2.6)**2+((y-7.6)/2.2)**2+(z/2.4)**2;if(q<=1||t<=1)set(x,y,z,(x+y*2)%7===0&&hash(x,y,z)>.3||t<=1&&q>1&&(y&1)?b:a)}
  for(const s of[1,-1]){set(14,1,s,body);for(let k=0;k<4;k++)set(15+k,1,s*(2+(k>>1)),body,.05*k*s);set(14,2,s*2,'#16140e')}for(let k=0;k<3;k++)set(12+k,6+k,3,body)}});
S.mystery={name:'Mystery snail',latin:'Pomacea diffusa',does:'Glides over the glass and wood on one big foot',w:1,forms:{'Wild type':mys('#8a7a42','#4e4426','#3a3a3c'),'Gold':mys('#f0c04a','#d8a238','#e8dcb4'),'Blue':mys('#6d84a8','#55698a','#34363c'),'Ivory':mys('#f2ead8','#ddd2bc','#ece4d2')}};
/* pom pom crab: a round shell, eight walking legs and claws holding two fluffy pom poms */
S.crab={name:'Pom pom crab',latin:'Ptychognathus barbatus',does:'Scuttles over the sand, waving its fluffy claws',w:1,extra:(set)=>{
  for(let x=4;x<=14;x++)for(let z=-6;z<=6;z++){const e=Math.pow(Math.abs(x-9)/5.6,3)+Math.pow(Math.abs(z)/6.4,3);if(e>1)continue;const h=e<.45?2:1;for(let y=1;y<=h+1;y++)set(x,y,z,y===1?'#b89a6a':hash(x>>1,y,z>>1)>.7?'#9a8456':hash(x,y,z)>.8?'#5a4a2c':'#6e5c36')}
  for(const s of[1,-1]){for(const x of[5,7,9,11]){const b=x<8?-1:x>10?1:0;set(x,2,s*7,'#6e5c36',10.4);set(x+b,1,s*8,'#6e5c36',10.6);set(x+b,1,s*9,'#7c6a44',10.8);set(x+b*2,0,s*10,'#7c6a44',11);set(x+b*2,-1,s*11,'#8a7650',11.2);if(x===7||x===9)set(x+b,2,s*9,'#b8a478',10.8)}
   set(14,3,s*4,'#6e5c36');set(14,4,s*4,'#6e5c36');set(14,5,s*4,'#0e0c0a');for(let k=0;k<3;k++)set(15+k,2,s*(3+(k>>1)),'#7c6a44',.04*k*s);
   for(let x=17;x<=19;x++)for(let y=1;y<=3;y++)for(let z=2;z<=4;z++)if(Math.hypot(x-18,y-2,z-3)<=1.5)set(x,y,s*z,hash(x,y,z)>.45?'#efe6d2':'#d6c8a8',.06*s)}}};
const CM={neon:2.8,cardinal:3.6,hatchet:5,amazonpuffer:8,dwarfpuffer:2.6,shrimp:3,snail:2.6,cory:6.5,ram:6.5,puffer:8,archer:13,angelfish:7.6,discus:11.5,pleco:12,axolotl:22,ray:34,
 rummy:3.6,pencil:3,guppy:4,betta:7.5,gourami:7,apisto:6.5,loach:11,kuhli:10,stick:16,halfbeak:7,glass:6.5,crayfish:9,piranha:14,knife:22,oscar:19,arowana:34,
 keyhole:7,firemouth:9,severum:11,eartheater:12,uaru:13,peacock:26,fahaka:16,dollar:9,bichir:18,eel:40,redtail:40,arapaima:46,gar:42,pacu:30,mbu:30,amano:4.5,bamboo:8.5,mystery:4,crab:3.5};
/* the giants keep more of their real size, because they only live in the larger tanks */
const BIG={ray:36,arowana:36,oscar:19,knife:21,piranha:14,discus:12,peacock:26,fahaka:16,eel:40,redtail:40,arapaima:46,gar:42,bichir:18,pacu:30,mbu:30};
const out={};for(const k in S){const d=S[k],F=d.forms||{'':{}},L=Object.entries(F).map(([form,f])=>({...build({id:k,s:1,...d,...f}),form})),t=BIG[k]||1.78*Math.pow(CM[k],.72);
 L.forEach(m=>{const q=t*(m.rel||1)/m.len;m.s=q;for(const p of['len','hh','hw','zw'])m[p]*=q});out[k]=L[0];out[k].all=L}
return{out,hash,at};
})();
if(typeof module!=='undefined')module.exports=Models;
