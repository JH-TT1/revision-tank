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
  for(const s of[1,-1])for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const q=Math.hypot(i,j);if(q>r+.45)continue;
   const c=q<(r>1.2?1.05:.5)?pupil:ring;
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
 'Black diamond':rayForm({a:'#26262e',b:'#1c1c23',rim:'#34343e',in:'#f6f4ec',out:'#26262e',tail:'#e8e4d8',big:1}),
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
 col:(x,y,z,v)=>{if(v<-.35)return v<-.7?'#f6f1e6':'#ece4cf';if(x>28)return'#6a6038';const a=Math.atan2(Math.abs(z),y+.4);if(a>.6)return(Math.round(y)&1)?'#e8ac38':'#4a4228';return hash(x>>1,y,z>>1)>.6?'#c8b47a':'#5a5236'},
 fins:[{p:[[5,1.8],[-.6,3.6],[-1.4,0],[-.6,-3.6],[5,-1.8]],c:(x,y)=>(y&1)?'#f0b23a':'#e0962a'},{p:[[10,2.4],[7,6],[5.4,5.4],[6.6,1.8]],c:'#e8a83a'},{p:[[9.6,-2.4],[6.8,-5.8],[5.4,-5.2],[6.6,-1.6]],c:'#e8a83a'},{p:[[19,0],[15.6,2.2],[14.6,-.4],[15.8,-2.4]],side:4.2,splay:.5,flap:.3,c:'#f2d48a'}],
 eye:{x:25,y:1,r:1.2,ring:'#f0a03a'}};
/* Mbu puffer: the giant of freshwater puffers. From a distance a yellow-olive fish covered in dark maze-like lines, pale beneath */
S.mbu={name:'Mbu puffer',latin:'Tetraodon mbu',does:'Hovers slowly, turning its big eyes to follow you',up:[[0,1.4],[4,1.8],[9,3.4],[15,4.8],[21,5],[26,4],[30,1.6]],lo:[[0,-1.3],[4,-1.7],[9,-3.2],[15,-4.6],[21,-4.4],[26,-3],[30,-1.4]],w:4.8,wp:[[0,.22],[4,.3],[9,.55],[16,1],[24,.96],[30,.42]],
 col:(x,y,z,v)=>{if(v<-.45)return v<-.75?'#f4eedc':'#e6dcb8';if(x>29)return'#a89058';const f=t=>t-Math.floor(t);return f((x+1.6*Math.sin(y*.9+z*.4))/3.2)<.28||f((y+1.2*Math.sin(x*.6+z*.3))/2.8)<.2?'#3a3220':hash(x,y,z)>.8?'#b89e56':'#ccb468'},
 fins:[{p:[[1,1.4],[-4,5.2],[-6,4.4],[-6.6,0],[-6,-4.4],[-4,-5.2],[1,-1.4]],c:(x,y)=>(y&1)?'#c8a848':'#b89838'},{p:[[10,3],[7,6.8],[5.4,6.2],[6.6,2.4]],c:'#c0a24a'},{p:[[9.6,-3],[6.8,-6.6],[5.4,-6],[6.6,-2.2]],c:'#c0a24a'},{p:[[21,0],[17.4,2.4],[16.4,-.4],[17.6,-2.6]],side:4.6,splay:.5,flap:.3,c:'#d8c27a'}],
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
const CM={neon:2.8,cardinal:3.6,hatchet:5,shrimp:3,snail:2.6,cory:6.5,ram:6.5,puffer:8,archer:13,angelfish:7.6,discus:11.5,pleco:12,axolotl:22,ray:34,
 rummy:3.6,pencil:3,guppy:4,betta:7.5,gourami:7,apisto:6.5,loach:11,kuhli:10,stick:16,halfbeak:7,glass:6.5,crayfish:9,piranha:14,knife:22,oscar:19,arowana:34,
 keyhole:7,firemouth:9,severum:11,eartheater:12,uaru:13,peacock:26,fahaka:16,dollar:9,bichir:18,eel:40,redtail:40,arapaima:46,gar:42,pacu:30,mbu:30,amano:4.5,bamboo:8.5,mystery:4,crab:3.5};
/* the giants keep more of their real size, because they only live in the larger tanks */
const BIG={ray:36,arowana:36,oscar:19,knife:21,piranha:14,discus:12,peacock:26,fahaka:16,eel:40,redtail:40,arapaima:46,gar:42,bichir:18,pacu:30,mbu:30};
const out={};for(const k in S){const d=S[k],F=d.forms||{'':{}},L=Object.entries(F).map(([form,f])=>({...build({id:k,s:1,...d,...f}),form})),t=BIG[k]||1.78*Math.pow(CM[k],.72);
 L.forEach(m=>{const q=t*(m.rel||1)/m.len;m.s=q;for(const p of['len','hh','hw','zw'])m[p]*=q});out[k]=L[0];out[k].all=L}
return{out,hash,at};
})();
if(typeof module!=='undefined')module.exports=Models;
