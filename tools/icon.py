"""Draws the launcher icon: a small cube of the app's own tank, with its neon tetras and a few plants.
It uses the real models and drawing code from web/tank/, so the icon always matches the app.
Phones crop the 108-unit picture to a circle of radius 36; everything stays inside radius 33.
python3 tools/icon.py  (needs Playwright with Chromium, and Pillow) writes app/src/main/res/drawable-nodpi/ic_tank.png"""
import io,os
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
read=lambda f:open(os.path.join(ROOT,'web/tank',f),encoding='utf8').read()
view=read('view.js')
for a,b in (("e=.5;for(const y of[0,H])","e=.55;for(const y of[0,H])"),("w=.24;beam","w=.3;beam"),("bubbles=[...Array(18)].map(()=>({x:(Math.random()-.5)*160,z:(Math.random()-.5)*80,y:20+Math.random()*60,r:.5+Math.random()*1.4","bubbles=[[-3,14,22,.9],[1,15,26,.6],[15,-8,25,.8],[17,2,12,.6]].map(([x,z,y,r])=>({x,z,y,r")):   # bolder lines: this is seen at a few millimetres
    assert a in view,a; view=view.replace(a,b)
SCENE="""
const L=40,W=40,H=36,WATER=31,ground=(x,z)=>5.5+.5*Math.sin(x*.22+z*.1)+1.6*Math.max(0,-z/20)+1.2*Math.max(0,-x/20);
const V=new Map(),put=(x,y,z,c)=>{x=Math.round(x);y=Math.round(y);z=Math.round(z);if(y<H&&(Math.abs(x)>18||Math.abs(z)>18))return;V.set([x,y,z]+'',[x,y,z,c,0,'p'])};
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),mix=(a,b,t)=>'#'+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*Math.max(0,Math.min(1,t))).toString(16).padStart(2,'0')).join('');
/* a rosette of blades */
const sword=(cx,cz,n,h,reach,wide,lo,hi)=>{const y0=ground(cx,cz)-1;for(let i=0;i<n;i++){const a=i/n*6.283+.35,hh=h*(i%2?1:.62),px=-Math.sin(a),pz=Math.cos(a);for(let s=0;s<=1;s+=.02){const o=reach*Math.pow(s,1.5),w=s<.25?.3:wide*Math.sin(Math.PI*Math.min(1,(s-.25)/.75*.9+.1));for(let j=-w;j<=w;j+=.5)put(cx+Math.cos(a)*o+px*j,y0+hh*Math.sin(s*1.8)/.98,cz+Math.sin(a)*o+pz*j,mix(lo,hi,s*.95))}}};
/* an upright stem with pairs of leaves; the tall one leaves the water */
const stem=(cx,cz,h,lo,hi)=>{const y0=ground(cx,cz)-1;for(let k=0;k<=h;k++){put(cx,y0+k,cz,mix(lo,hi,k/h));if(k%4===2)for(const d of[1,-1])for(let j=1;j<=3;j++){const c=mix(lo,hi,k/h+j*.1);if(k%8===2){put(cx+d*j,y0+k+(j>1),cz,c);if(j===2)put(cx+d*j,y0+k+1,cz+1,c)}else{put(cx,y0+k+(j>1),cz+d*j,c);if(j===2)put(cx+1,y0+k+1,cz+d*j,c)}}}};
sword(-11,-13,9,25,9,1.9,'#0e7f62','#4fd08a');stem(8,-15,24,'#4fae4f','#bff08c');stem(13,-13,18,'#4fae4f','#a6e06a');stem(-15,8,17,'#8a4a34','#ff6a5a');stem(-12,12,12,'#8a4a34','#ff8a6c');
for(const[x,z,h]of[[2,-15,4],[5,-12,3],[-4,-15,5],[-16,1,4],[-15,-3,3],[15,-6,4],[16,-3,3],[-6,16,3],[-3,15,4],[15,14,3],[13,15,4]])for(let k=0;k<h;k++)put(x,ground(x,z)+k,z,mix('#4fae4f','#bff08c',k/h));
for(let x=-6;x<=6;x++)for(let y=-1;y<=5;y++)for(let z=-5;z<=5;z++)if((x/5.4)**2+(y/4.8)**2+(z/4.4)**2<=1)put(12+x,ground(12,4)+y,4+z,mix('#74707c','#c3bcc0',y/5+.12*((x*7+z*3)&1)));
const base=Models.out.neon,size=(len)=>{const k=len/base.len;return{...base,s:base.s*k,len:base.len*k,hh:base.hh*k,hw:base.hw*k,zw:base.zw*k}};
const fish=(x,y,z,yaw,len,ph)=>({m:size(len),x,y,z,yaw:yaw*Math.PI/180,pitch:0,ph,amp:.25});
/* across the picture, towards the viewer, height, heading: kept clear of the front corner post */
const TURN=.49,place=(a,d,y,yaw,len,ph)=>fish(a*Math.cos(TURN)+d*Math.sin(TURN),y,-a*Math.sin(TURN)+d*Math.cos(TURN),yaw,len,ph);
const all=[place(-6.5,0,17.6,160,20,0),place(-5.5,10,11,-36,19,2),place(16.2,-1,16.5,172,12.5,4)];
const basis=f=>{const c=Math.cos(f.yaw),s=Math.sin(f.yaw);return[[c,0,s],[0,1,0],[-s,0,c]]};
const v=View.tank(document.getElementById('c'),{});v.load({L,W,H,WATER,ground,room:()=>10,vox:[...V.values()],map:V,PLANTS:{}},{all,basis,step(){}});
v.sim;Object.assign(v.cam,{yaw:TURN,tilt:Math.PI/6,zoom:2.4,x:0,y:17.6,z:0});window.shoot=()=>v.draw();shoot();"""
page='<!DOCTYPE html><style>body{margin:0;background:#3f3546}canvas{display:block;width:864px;height:864px}</style><canvas id=c></canvas><script>'+read('models.js')+'\n'+view+'\n'+SCENE+'</script>'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    t=b.new_page(viewport={'width':864,'height':864},device_scale_factor=2); t.on('pageerror',lambda e:print('ERROR',e)); t.set_content(page)
    data=t.evaluate("()=>{shoot();return document.getElementById('c').toDataURL('image/png')}"); b.close()
import base64
im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB').resize((864,864),Image.LANCZOS)
im.save(os.path.join(ROOT,'app/src/main/res/drawable-nodpi/ic_tank.png'))
