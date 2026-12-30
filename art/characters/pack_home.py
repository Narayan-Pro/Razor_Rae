# Puts the front page's pictures, and the room and Rae for the quick games, into the site: python pack_home.py
import os
from PIL import Image
O=os.environ.get("OUT","../../src/home/"); R=os.environ.get("ROOM","../../src/shared/room/")
def keep(pic,path,w,q=84):
    a=Image.open(f"op_{pic}.png").convert("RGB"); a.thumbnail((w,w*2)); a.save(path,quality=q,optimize=True,progressive=True); print(path,a.size,os.path.getsize(path))
for pic,name,w in(("home_wide","rae-wide",2000),("home_tall","rae-tall",810),("watch_wide","watch",960),("shirts_wide","shirts",960),("cups_wide","cups",960),("coins_wide","coins",960),("board_wide","board",960)): keep(pic,f"{O}{name}.jpg",w)
for s in("wide","tall"): keep(f"wall_{s}",f"{R}wall-{s}.jpg",1920 if s=="wide" else 810,80)
# the same cut for every pose, so that they can take each other's place
P=[(k,Image.open(f"op_rae-{k}_tall.png").convert("RGBA")) for k in("proud","think","cheer","oops")]
b=[a.getbbox() for _,a in P]; box=(min(q[0] for q in b)-4,min(q[1] for q in b)-4,max(q[2] for q in b)+4,max(q[3] for q in b)+4); print(box)
# as far to the left of the feet as to the right
m=P[0][1].width//2; h=max(m-box[0],box[2]-m); box=(max(0,m-h),box[1],min(2*m,m+h),box[3])
for k,a in P: a=a.crop(box); a.save(f"{R}{k}.webp",quality=86,alpha_quality=90,method=6); print(k,a.size,os.path.getsize(f"{R}{k}.webp"))
# The tall wall shows a little sky and cornice above the plaster, so its top is cut off.
im=Image.open(f"{R}wall-tall.jpg"); im.crop((0,im.height//14,im.width,im.height)).save(f"{R}wall-tall.jpg",quality=88)
