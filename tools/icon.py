"""Draws the launcher icon: a flat, blocky discus seen front-on, on a 36x36 grid of 3px blocks.
Phones crop the edges: only blocks 6 to 29 are sure to show.
python3 tools/icon.py  (needs Pillow) writes app/src/main/res/drawable-nodpi/ic_tank.png"""
import os
from PIL import Image, ImageDraw
Z=3; G=36; N=G*Z; im=Image.new('RGBA',(N,N)); d=ImageDraw.Draw(im)
h=lambda s:tuple(int(s[i:i+2],16) for i in (1,3,5))+(255,)
def block(x,y,c,w=1,ht=1): d.rectangle([x*Z,y*Z,(x+w)*Z-1,(y+ht)*Z-1],fill=h(c))
block(0,0,'#3f3546',G,G)                      # room
block(0,8,'#2c5a6e',G,G)                      # water, darker lower down
block(0,17,'#274f63',G,G)
block(0,8,'#86f2da',G,1)                      # surface
for x,w in ((9,3),(17,5),(26,2)): block(x,9,'#4b8a94',w,1)
block(0,27,'#b89f7d',G,G); block(0,29,'#79655a',G,G)      # sand and soil
for x in (10,15,22): block(x,28,'#9c8468')
# plants: x, top, colour, leaves
for x,top,c in ((7,16,'#2f9a62'),(9,20,'#5fcf62'),(26,19,'#2f9a62'),(28,14,'#5fcf62')):
    block(x,top,c,1,27-top)
    for k,y in enumerate(range(top+1,26,3)): block(x+(1 if k%2 else -1),y,c)
for x,y in ((8,12),(9,14)): block(x,y,'#86f2da')          # bubbles
# discus, facing left: an original sprite
SPRITE="""
.......BBBBB.....
.....BBRRRRRBB...
....BRRRRRRRRRB..
....AADAAADARRB..
...AAADAAADAAR.BB
..AEEADAAADAA.AAB
.AAEKADAAADAAAAAB
.KAAAADAAADAAAAAB
..AAAADAAADAA.SSB
...SSSDSSSDSSR.BB
....SSDSSSDSRRB..
....BRRRRRRRRRB..
.....BBRRRRRBB...
.......BBBBB.....
""".split()
assert len({len(r) for r in SPRITE})==1
COL=dict(A='#f7a040',S='#dd7731',D='#9c4426',R='#bb4a2c',B='#6fe9e4',E='#ff3b30',K='#23161f')
for j,row in enumerate(SPRITE):
    for i,c in enumerate(row):
        if c!='.': block(9+i,11+j,COL[c])
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../app/src/main/res/drawable-nodpi'); os.makedirs(out,exist_ok=True)
im.resize((864,864),Image.NEAREST).save(os.path.join(out,'ic_tank.png'))
