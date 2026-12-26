# Puts the opening's pictures and depth maps into the game: python pack_film.py
import glob,os,numpy as np
from PIL import Image,ImageFilter
O=os.environ.get("FILES","../../src/games/museum/files/")+"film/"; os.makedirs(O,exist_ok=True)
for f in sorted(glob.glob("op_*_*.png")):
    n=f[3:-4].replace("_","-"); a=np.asarray(Image.open(f).convert("RGB")).astype(float)/255
    # a soft glow round the brightest lights
    hot=Image.fromarray((np.clip((a-.82)/.18,0,1)*255).astype("uint8")); w=a.shape[1]; g=sum(np.asarray(hot.filter(ImageFilter.GaussianBlur(max(a.shape[:2])*k))).astype(float)/255*q for k,q in((.006,.25),(.03,.28)))
    Image.fromarray((np.clip(1-(1-a)*(1-g*(1 if "ground" in n or "visitor" in n else .35)),0,1)*255).astype("uint8")).save(f"{O}{n}.jpg",quality=84,optimize=True,progressive=True)
    # near things a little wider, so that their edges stay whole when they slide
    d=Image.open("opd"+f[2:]).convert("L"); d.thumbnail((560,560)); d.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2)).save(f"{O}{n}-depth.jpg",quality=88)
print(sum(os.path.getsize(p) for p in glob.glob(O+"*")),len(glob.glob(O+"*")))
