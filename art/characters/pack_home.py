# Puts the front page's pictures into the site: python pack_home.py
import os
from PIL import Image
O=os.environ.get("OUT","../../src/home/")
for pic,name,w in(("home_wide","rae-wide",2000),("home_tall","rae-tall",810),("watch_wide","watch",960),("shirts_wide","shirts",960),("cups_wide","cups",960)):
    a=Image.open(f"op_{pic}.png").convert("RGB"); a.thumbnail((w,w*2)); a.save(f"{O}{name}.jpg",quality=84,optimize=True,progressive=True); print(name,a.size,os.path.getsize(f"{O}{name}.jpg"))
