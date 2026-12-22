"""Draws the launcher icon: a wild-type discus in the Amazon tank, as 108x108 pixel art.
python3 tools/icon.py  (needs Pillow) writes app/src/main/res/drawable-nodpi/ic_tank.png"""
import math, os, random
from PIL import Image, ImageDraw
N=108; im=Image.new('RGBA',(N,N),(0,0,0,0)); px=im.load(); d=ImageDraw.Draw(im)
h=lambda s:tuple(int(s[i:i+2],16) for i in (1,3,5))
mix=lambda a,b,t:tuple(round(a[i]+(b[i]-a[i])*max(0,min(1,t))) for i in range(3))
def put(x,y,c):
    x,y=int(round(x)),int(round(y))
    if 0<=x<N and 0<=y<N: px[x,y]=c+(255,)
random.seed(4)
# tank: L left, R right, F front, B back corners

L,R,F,B=(26,0),(82,0),(54,14),(54,-14)
P=lambda c,y:(c[0],y+c[1])
GL,GLd,W=h('#8fc7ff'),h('#6187b8'),h('#86f2da')
yt,yb,ys,yw=34,74,69,40
d.polygon([P(L,yw),P(B,yw),P(R,yw),P(R,ys),P(F,ys),P(L,ys)],fill=h('#48606b')+(255,))
d.polygon([P(L,ys),P(B,ys),P(R,ys),P(F,ys)],fill=h('#b09a7b')+(255,))
d.polygon([P(L,ys),P(F,ys),P(F,yb),P(L,yb)],fill=h('#79655a')+(255,))
d.polygon([P(R,ys),P(F,ys),P(F,yb),P(R,yb)],fill=h('#64534a')+(255,))
for _ in range(60):
    a,b=random.random(),random.random(); x=54+(a-b)*27; y=ys+(a+b-1)*14; put(x,y,h(random.choice(['#94806a','#c9b392'])))
d.line([P(B,yt),P(B,ys)],fill=GLd+(255,))
# plants behind the fish
def blade(x,y,ht,lean,c1,c2,w=2):
    for k in range(ht):
        t=k/ht; ww=w if t<.7 else 1
        for j in range(ww): put(x+lean*t*t+j,y-k,mix(c1,c2,t) if j==0 else mix(c1,c2,t*.6))
g=[h('#23875f'),h('#3fae62'),h('#8fdc62'),h('#b6ea8c')]
for x,y,ht,ln,c in [(29,70,24,-1,0),(31,72,31,2,1),(34,73,21,-3,0),(38,70,36,4,0),(44,66,35,-3,0),(62,66,36,4,0),(68,69,33,-3,0),(73,72,24,3,1),(76,71,34,2,1),(78,70,20,-2,0),(50,62,30,2,0)]: blade(x,y,ht,ln,g[c],g[c+2],3)
for a,b in ((L,B),(B,R)): d.line([P(a,yt),P(b,yt)],fill=GL+(255,)); d.line([P(a,yw),P(b,yw)],fill=W+(255,))
for a,b in ((L,F),(F,R)): d.line([P(a,yw),P(b,yw)],fill=W+(255,)); d.line([P(a,yb),P(b,yb)],fill=GL+(255,)); d.line([P(a,yt),P(b,yt)],fill=GL+(255,))
for c in (L,F,R): d.line([P(c,yt),P(c,yb)],fill=GL+(255,))
# ---- discus, facing left ----
cx,cy,rx,ry=52.0,53.0,20.0,17.0
amber,gold,rust,blue,blued,dark,ink=map(h,['#e8893a','#f7c25c','#a8452a','#6fe9e4','#2fa7b8','#4a2430','#23161f'])
def rim(x):                      # body half-height: steep forehead, narrow tail root
    u=(x-cx)/rx
    if abs(u)>=1: return 0
    v=ry*math.sqrt(1-u*u)
    if u<-.55: v*=1-.35*((-u-.55)/.45)
    return v
def finh(x):                     # dorsal and anal fins: low at the front, sweeping up and back
    u=(x-(cx-12))/33
    return 0 if u<0 or u>1 else 9.5*math.sin(min(1,u*1.18)*math.pi*.60)**1.0*(1 if u<.86 else max(0,(1-u)/.14))
for x in range(28,78):
    e=rim(x)
    if x>cx+15: e=max(e,3.2 if x<cx+22 else 0)
    f=finh(x)
    for s in (-1,1):
        if f<1: continue
        base=e if x<=cx+17 else max(e,9.5-(x-cx-17)*.4)
        lim=max(e,ry*.62)+f if x>cx+8 else e+f
        for k in range(int(base)-1 if x<=cx+17 else int(base),int(lim)+1):
            t=(k-e)/max(1,lim-e)
            c=blue if k>=int(lim) else ink if t>.72 else rust if (x+k)%3==0 else mix(amber,rust,.55)
            put(x,cy+s*k,c)
# tail fan
for x in range(70,81):
    t=(x-70)/10; hh=3+5.5*t**.8
    for y in range(-int(hh),int(hh)+1): put(x,cy+y,blue if x==80 else ink if x==79 else gold if y%3==0 else mix(amber,gold,t))
# body
bars=[-13.5,-8.2,-3.6,.8,5.2,9.4,13.2,17]
for x in range(30,74):
    e=rim(x) if x<=cx+rx else 0
    if x>cx+13: e=max(e,3.4 if x<72 else 0)
    for y in range(-int(e),int(e)+1):
        u=(x-cx)/rx; v=y/ry
        c=mix(gold,amber,.35+.9*abs(v+.12)) if v<.35 else mix(amber,rust,(v-.2))
        c=mix(c,rust,.45*max(0,v-.1)+.25*(abs(v)>.8))
        bow=2.2*(1-v*v)
        for i,b in enumerate(bars):
            if abs(x-(cx+b+bow-1.5))<(1.25 if i in(0,4) else .9): c=mix(c,rust if i not in(0,4) else dark,.62)
        wave=y+1.7*math.sin(x*.42+(1 if y>0 else 0))
        if (abs(v)>.42 or x<cx-9) and round(wave)%4==0 and e-abs(y)>1: c=blue if v<0 else mix(blue,blued,.45)
        if int(e)-abs(y)<1: c=mix(c,dark,.55)
        put(x,cy+y,c)
# mouth, eye bar, eye, gill
for x,y,c in [(31,55,rust),(31,56,dark),(32,56,dark),(31,57,rust),(30,55,amber),(30,57,amber)]: put(x,y,c)
ex,ey=38,50
for y in range(-3,4):
    for x in range(-3,4):
        r=math.hypot(x,y)
        if r<=3.2: put(ex+x,ey+y,ink if r<1.5 else h('#ff3b30') if r<2.7 else dark)
put(ex-1,ey-1,(255,255,255))
for a in range(-5,7): put(45+1.6*math.cos(a/5),cy+2+a,mix(rust,dark,.4))
# pectoral and trailing pelvic fins
for k in range(7):
    for j in range(-int(k*.5),int(k*.5)+1): put(47+k,cy+4+j+k*.3,mix(gold,(255,236,190),.55) if (k+j)%2 else mix(gold,amber,.4))
for k in range(17):
    put(43+k*.55,cy+15+k*.95,h('#ff6a4d') if k<12 else blue); put(44+k*.5,cy+15+k*.9,rust)
# bubbles
for x,y in [(31,44),(29,47),(76,45)]:
    for a,b in ((0,-1),(1,0),(0,1),(-1,0)): put(x+a,y+b,W)
out=os.path.join(os.path.dirname(__file__),'../app/src/main/res/drawable-nodpi'); os.makedirs(out,exist_ok=True)
im.resize((N*8,N*8),Image.NEAREST).save(os.path.join(out,'ic_tank.png'))
