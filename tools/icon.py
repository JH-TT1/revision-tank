"""Draws the launcher icon: blocky neon tetras in a clean-lined 3D tank.
Glass, sand and water are smooth shapes with sharp corners. The fish are built from small cubes
in the tank's own perspective. Units are 108 across; phones crop to a circle of radius 36.
Tank space: u along the long side (left corner to front), v towards the back right, h up.
python3 tools/icon.py  (needs Pillow) writes app/src/main/res/drawable-nodpi/ic_tank.png"""
import os
from PIL import Image, ImageChops, ImageDraw
OUT=864; SS=3; K=OUT*SS/108
LU,LV,LH=39.4,23.3,32.0                       # tank size
SAND,WATER=5.4,26.9
def P(u,v,h): return (25+.901*u+.901*v, 68+.353*u-.352*v-h)
px=lambda pts:[(x*K,y*K) for x,y in pts]
im=Image.new('RGBA',(OUT*SS,OUT*SS),(63,53,70,255))
def rgba(s,a=255,f=1): return tuple(min(255,round(int(s[i:i+2],16)*f)) for i in (1,3,5))+(a,)
def poly(pts,c,a=255,f=1):
    global im
    if a==255: ImageDraw.Draw(im).polygon(px(pts),fill=rgba(c,a,f)); return
    o=Image.new('RGBA',im.size,rgba(c,0)); ImageDraw.Draw(o).polygon(px(pts),fill=rgba(c,a)); im=Image.alpha_composite(im,o)
floor=lambda h:[P(0,0,h),P(LU,0,h),P(LU,LV,h),P(0,LV,h)]
left=lambda a,b:[P(0,0,a),P(LU,0,a),P(LU,0,b),P(0,0,b)]
right=lambda a,b:[P(LU,0,a),P(LU,LV,a),P(LU,LV,b),P(LU,0,b)]
glass='#8fc7ff'
# back of the tank
poly([P(0,0,SAND),P(0,0,WATER),P(0,LV,WATER),P(LU,LV,WATER),P(LU,LV,SAND),P(0,LV,SAND)],'#46616c')
poly(left(0,SAND),'#79655a'); poly(right(0,SAND),'#64534a'); poly(floor(SAND),'#b89f7d')
poly([(P(0,LV,SAND)[0]-.45,P(0,LV,SAND)[1]),(P(0,LV,SAND)[0]+.45,P(0,LV,SAND)[1]),(P(0,LV,LH)[0]+.45,P(0,LV,LH)[1]),(P(0,LV,LH)[0]-.45,P(0,LV,LH)[1])],'#6187b8')
# plants: u, v, height. Each stands on the sand and stays inside the glass.
PLANTS=[(4,18,21,'#5fcf62'),(17,20,15,'#2f9a62'),(3,7,13,'#2f9a62'),(30,21,19,'#5fcf62'),(23.5,7,10,'#5fcf62')]
# cube fish, facing left: O back, B blue stripe, R red, W belly, K eye, T fins and tail
SPRITE="""
....OOO.....
.OBBBBBBO..T
OKBBBBBRRRTT
.WWWRRRRRRTT
...W...R...T
""".split()
COL=dict(O='#2d5f6b',B='#38dcff',R='#ff4338',W='#e9f1f3',K='#17131c',T='#f3cfca')
assert len({len(r) for r in SPRITE})==1
NL,NH,ZF=len(SPRITE[0]),len(SPRITE),.92
def cube(u,v,h,c):
    z=ZF; poly([P(u,v,h+z),P(u+z,v,h+z),P(u+z,v+z,h+z),P(u,v+z,h+z)],c,f=1.12)
    poly([P(u,v,h),P(u+z,v,h),P(u+z,v,h+z),P(u,v,h+z)],c); poly([P(u+z,v,h),P(u+z,v+z,h),P(u+z,v+z,h+z),P(u+z,v,h+z)],c,f=.82)
def fish(u,v,h,axis,sign):                    # centre, the axis it swims along, and which way
    cubes=[]
    for j,row in enumerate(SPRITE):
        for i,c in enumerate(row):
            if c=='.': continue
            thin=c=='T' or j in (0,NH-1)
            for w in ((1,) if thin else (0,1,2)):
                k='O' if c=='K' and w==1 else c
                a=(i if sign<0 else NL-1-i)-NL/2; b=w-1.5; y=(NH-1-j)-NH/2
                q=(u+(a if axis=='u' else b)*ZF, v+(b if axis=='u' else a)*ZF, h+y*ZF)
                assert .8<=q[0]<=LU-.8-ZF and .8<=q[1]<=LV-.8-ZF and SAND+.5<=q[2]<=WATER-.5-ZF,('fish outside the water',u,v,h,q)
                cubes.append((q,COL[k]))
    for q,c in sorted(cubes,key=lambda t:(round(t[0][0]-t[0][1],3),t[0][2])): cube(*q,c)
FISH=[(10.5,20,23.4,'u',1),(14,6,14.2,'u',-1),(33.5,14.6,12.4,'v',-1)]
things=[(u-v,'p',(u,v,h,c)) for u,v,h,c in PLANTS]+[(f[0]-f[1],'f',f) for f in FISH]
for _,kind,t in sorted(things,key=lambda t:t[0]):
    if kind=='f': fish(*t); continue
    u,v,h,c=t; assert 1<=u<=LU-3 and 1<=v<=LV-1 and SAND+h<LH+4,('plant is not on the sand',u,v)
    x,y=P(u,v,SAND); poly([(x-1.1,y),(x+1.1,y),(x+1.1,y-h),(x-1.1,y-h)],c)
# water and front glass over everything
poly(floor(WATER),'#86f2da',50); poly(left(SAND,WATER),'#86f2da',16); poly(right(SAND,WATER),'#86f2da',34)
def offset(pts,r):                            # grow a convex loop by r, keeping corners sharp
    n=len(pts); area=sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(pts,pts[1:]+pts[:1])); r=r if area>0 else -r; out=[]
    for i in range(n):
        (ax,ay),(bx,by),(cx,cy)=pts[i-1],pts[i],pts[(i+1)%n]
        l1,l2=((bx-ax)**2+(by-ay)**2)**.5,((cx-bx)**2+(cy-by)**2)**.5
        n1,n2=((by-ay)/l1,(ax-bx)/l1),((cy-by)/l2,(bx-cx)/l2); k=r/(1+n1[0]*n2[0]+n1[1]*n2[1])
        out.append((bx+(n1[0]+n2[0])*k,by+(n1[1]+n2[1])*k))
    return out
def frame(pts,w):
    m=Image.new('L',im.size,0); q=ImageDraw.Draw(m); q.polygon(px(offset(pts,w/2)),fill=255); q.polygon(px(offset(pts,-w/2)),fill=0); return m
E=1.4; edge=[P(0,0,LH),P(0,LV,LH),P(LU,LV,LH),P(LU,LV,0),P(LU,0,0),P(0,0,0)]
clip=Image.new('L',im.size,0); ImageDraw.Draw(clip).polygon(px(offset(edge,E/2)),fill=255)
def paint(m,c): im.paste(Image.new('RGBA',im.size,rgba(c)),(0,0),ImageChops.darker(m,clip))
w=Image.new('L',im.size,0); ImageDraw.Draw(w).line(px([P(0,0,WATER),P(LU,0,WATER),P(LU,LV,WATER)]),fill=255,width=round(.8*K),joint='curve'); paint(w,'#86f2da')
paint(ImageChops.lighter(frame(edge,E),ImageChops.lighter(frame(left(0,LH),E),frame(right(0,LH),E))),glass)
im.resize((OUT,OUT),Image.LANCZOS).save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../app/src/main/res/drawable-nodpi/ic_tank.png'))
