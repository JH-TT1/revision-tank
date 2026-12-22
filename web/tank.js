/* A small isometric tank for each module: water rises as cards are mastered,
   plants grow as cards are seen. The full tank arrives in stage 2. */
function drawTank(cv,p,see,master){
 const W=132,H=110;cv.width=W;cv.height=H;const g=cv.getContext('2d');
 let seed=[...p.id].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7);const rnd=()=>((seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296;
 const px=(x,y,c,w=1,h=1)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
 const line=(a,b,c)=>{const n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));for(let i=0;i<=n;i++)px(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,c)};
 /* tank space: u along the long side, v along the short side, h up; all 0..1 */
 const P=(u,v,h)=>[44+u*72-v*36,96-22+u*-0+ (u*18+v*18)-18-h*50+0].map(Math.round);
 const poly=(pts,c)=>{const ys=pts.map(q=>q[1]);for(let y=Math.min(...ys);y<=Math.max(...ys);y++){const xs=[];pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length];if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))xs.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]))});xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)px(xs[i],y,c,Math.max(1,Math.round(xs[i+1])-Math.round(xs[i])))}};
 const S=.16,soil='#79655a',sand='#ad9378',glass='#8fc7ff',water='#86f2da',lvl=S+.08+master*.62;
 poly([P(0,1,0),P(1,1,0),P(1,1,S),P(0,1,S)],soil);poly([P(1,1,0),P(1,0,0),P(1,0,S),P(1,1,S)],'#6a574e');
 poly([P(0,0,S),P(1,0,S),P(1,1,S),P(0,1,S)],sand);
 for(let i=0;i<46;i++){const q=P(rnd(),rnd(),S);px(q[0],q[1],rnd()<.5?'#8f7763':'#c4ab8c')}
 line(P(0,0,S),P(0,0,1),'#6f93c4');line(P(0,0,1),P(1,0,1),glass);line(P(0,0,1),P(0,1,1),glass);
 if(master>0){g.globalAlpha=.16;poly([P(0,1,S),P(1,1,S),P(1,1,lvl),P(0,1,lvl)],water);poly([P(1,1,S),P(1,0,S),P(1,0,lvl),P(1,1,lvl)],water);poly([P(0,0,lvl),P(1,0,lvl),P(1,1,lvl),P(0,1,lvl)],water);g.globalAlpha=1}
 const greens=['#5fcf62','#8fdc62','#1fa678','#b6ea8c'],N=22,spots=[];
 for(let i=0;i<N;i++)spots.push([.06+rnd()*.86,.05+rnd()*.72,rnd(),rnd(),i]);
 spots.filter(s=>s[4]<Math.ceil(see*N)).sort((a,b)=>a[0]+a[1]-b[0]-b[1]).forEach(([u,v,a,b,i])=>{const [x,y]=P(u,v,S),c=greens[i%4],h=7+a*(i%6===0?44:20)*(.45+.55*see);
  if(i%6===0){for(let k=0;k<h;k++)px(x+Math.sin(k/14)*2,y-k,'#5fcf62');const tx=x+Math.sin(h/14)*2,ty=y-h;[[-6,-2,5,3],[2,-3,5,3],[-2,-7,4,5]].forEach(r=>px(tx+r[0],ty+r[1],'#b6ea8c',r[2],r[3]));}
  else for(let s=-1;s<=1;s++)for(let k=0;k<h-Math.abs(s)*3;k++)px(x+s*(1+k*k/(60+b*60)),y-k,s?c:greens[(i+1)%4],k<h*.6?2:1)});
 if(master>0){line(P(0,0,lvl),P(1,0,lvl),water);line(P(0,0,lvl),P(0,1,lvl),water);line(P(0,1,lvl),P(1,1,lvl),water);line(P(1,1,lvl),P(1,0,lvl),water)}
 line(P(0,1,1),P(1,1,1),glass);line(P(1,1,1),P(1,0,1),glass);line(P(0,1,0),P(0,1,1),glass);line(P(1,1,0),P(1,1,1),glass);line(P(1,0,0),P(1,0,1),glass);line(P(0,1,0),P(1,1,0),glass);line(P(1,1,0),P(1,0,0),glass);
}
