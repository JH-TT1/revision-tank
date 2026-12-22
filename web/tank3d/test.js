/* Puts every cube of every animal back into tank space and checks it against glass, sand, wood, stone, plants and other animals. */
const T=require('./scene.js'),S=require('./sim.js');
console.log('scene cubes',T.vox.length,'animals',S.all.length);
const bad={},note=(f,w,v=1)=>{const k=f.kind+' '+w;bad[k]=(bad[k]||0)+v};let n=0;const seen={},speed={};
const cellsOf=f=>{const B=S.basis(f),m=f.m,out=[];const oy=f.p?m.y0:m.cy;for(const v of m.vox){const len=m.len/m.s,t=Math.max(0,Math.min(1,(m.x1-v[0])/len)),stiff=['ray','snail','shrimp'].includes(f.kind),A=stiff?0:f.amp*({axolotl:3.4,pleco:2,puffer:1.4}[f.kind]||2.4)*(len/24),bend=A*t*t*Math.sin(f.ph*2.1-(m.x1-v[0])/len*3.6);const a=(v[0]-m.cx)*m.s,b=(v[1]-oy)*m.s,c=(v[2]+bend)*m.s;out.push([0,1,2].map(i=>[f.x,f.y,f.z][i]+B[0][i]*a+B[1][i]*b+B[2][i]*c))}return out};
let back=0,leafy=0,tot=0,jerk=0,moves=0,near=0,nn=0;for(let k=0;k<9000;k++){const was=S.all.map(f=>[f.x,f.z]);S.step(1/30);S.all.forEach((f,i)=>{if(f.p)return;const dx=f.x-was[i][0],dz=f.z-was[i][1],sx=dx-Math.cos(f.yaw)*f.sp/30,sz=dz-Math.sin(f.yaw)*f.sp/30;moves++;if(Math.hypot(sx,sz)>.03)jerk++});if(k%30===0){const all3=S.all.filter(f=>!f.p);back+=all3.filter(f=>f.z<-6).length;leafy+=all3.filter(f=>T.room(f.x,f.y,f.z)<6).length;tot+=all3.length;const g=S.leaders.concat(S.all.filter(f=>!f.p&&!f.lead&&!f.h.floor));for(const a of g){near+=Math.min(...g.filter(b=>b!==a).map(b=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)));nn++}}if(k%30)continue;n++;const occ=new Map();
 for(const f of S.all){const C=cellsOf(f);let out=0,plant=0,touch=0;const mine=new Set();
  for(const[x,y,z]of C){if(Math.abs(x)>T.L/2-.4||Math.abs(z)>T.W/2-.4||y<T.SAND-.2||y>T.WATER+.1)out++;const key=Math.round(x)+','+Math.round(y)+','+Math.round(z);const q=T.map.get(key);if(q&&(!f.p||f.ray))plant++;mine.add(key)}
  for(const q of mine){if(occ.has(q)&&occ.get(q)!==f)touch++;}for(const q of mine)occ.set(q,f);
  if(out)note(f,'outside water');if(plant>2)note(f,'in scenery');if(touch>1)note(f,'touching another');
  const s=seen[f.kind]||(seen[f.kind]=[999,-999,999,-999,999,-999]);s[0]=Math.min(s[0],f.x);s[1]=Math.max(s[1],f.x);s[2]=Math.min(s[2],f.y);s[3]=Math.max(s[3],f.y);s[4]=Math.min(s[4],f.z);s[5]=Math.max(s[5],f.z)}}
console.log('checks per animal',n,bad);for(const k in seen)console.log(k.padEnd(10),seen[k].map(v=>v.toFixed(0)).join(' '));

console.log('time spent being pushed',(jerk/moves*100).toFixed(1)+' percent; average gap to nearest other group',(near/nn).toFixed(0),'; in the back half',(back/tot*100).toFixed(0)+'%; within 6 of plants or wood',(leafy/tot*100).toFixed(0)+'%');