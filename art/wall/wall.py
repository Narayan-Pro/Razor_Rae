"""The street wall behind the quick games, and the ball that hits it, drawn in Blender (python 3.11, bpy==4.5.18, pillow, numpy).
   python wall.py wide 2200 20     python wall.py tall 1800 18     python wall.py ball 480 48     python wall.py grain
The last number is how carefully the light is worked out. Everything is saved into src/wall/pictures/."""
import sys, os, math, random
HERE=os.path.dirname(os.path.abspath(__file__)); TOOLS=os.path.join(HERE,"..","characters"); OUT=os.path.join(HERE,"..","..","src","wall","pictures")
WHAT=sys.argv[1]; SIZE,CARE=(int(a) for a in (sys.argv[2:4] or (0,0))); sys.argv=sys.argv[:1]; sys.path.insert(0,TOOLS)
import numpy as np
from PIL import Image
if WHAT=="grain":
    # chalk dust: small gaps where the chalk missed the wall. The page lays it over the words as a mask, so it must repeat without a seam.
    r=np.random.default_rng(3); n=512; f=np.fft.fftfreq(n)*n; d=np.hypot(*np.meshgrid(f,f)); band=lambda a,b:np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*np.exp(-(d/a)**2)*(1-np.exp(-(d/b)**2))).real
    x=band(150,40); x/=x.std(); y=band(26,6); y/=y.std(); v=np.clip((x+.5*y+2.05)*.62,.18,1)
    a=np.zeros((n,n,4),"uint8"); a[...,3]=(v*255).astype("uint8"); Image.fromarray(a).save(os.path.join(OUT,"grain.webp"),quality=60,alpha_quality=70,method=6); sys.exit()
from scene import *
t=open(os.path.join(TOOLS,"render_places.py")).read().split("\n"); a=next(i for i,l in enumerate(t) if l.startswith("def cube(")); b=next(i for i,l in enumerate(t) if l.startswith("def cyl("))+1
while t[b].startswith((" ","\t")): b+=1
exec("\n".join(t[a:b]))   # cube and cyl
s=reset(); s.view_settings.view_transform="Standard"; s.view_settings.look="None"; TALL=WHAT=="tall"; R=random.Random(4)
def sun(power,d,colour,soft): q=D.lights.new("sun","SUN"); q.energy=power; q.angle=soft; q.color=lin(colour)[:3]; o=D.objects.new("sun",q); bpy.context.collection.objects.link(o); o.rotation_euler=Vector(d).to_track_quat("-Z","Y").to_euler()
def taped(x,y,z,r):
    """A tennis ball with two turns of red tape, for cricket in the street."""
    usphere(r,mat("felt","c9e23a",.9,bump=("noise",16/r,r*.04)),Matrix.Translation((x,y,z)),64); m=mat("tape","c4281c",.4)
    for turn in((1.2,.3,0),(.2,1.2,0)): bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=r*.11,major_segments=96,location=(x,y,z),rotation=turn); bpy.context.object.data.materials.append(m)
def save(name,w,h,see_through=False):
    s.render.film_transparent=see_through; p=os.path.join("/tmp",name+".png"); render(p,w,h,CARE); return Image.open(p)
if WHAT=="ball":
    bg("dfe9f2",.7); taped(0,0,0,1); area((-2.6,-4,4.2),(0,0,0),2.2,300,"fff3dc"); area((3.4,-2.6,1.2),(0,0,0),2.4,90,"cfe4ff")
    cam((0,-12,0),(0,0,0),50); s.camera.data.type="ORTHO"; s.camera.data.ortho_scale=2.36
    save("ball",SIZE,SIZE,True).resize((SIZE//2,)*2,Image.LANCZOS).save(os.path.join(OUT,"ball.webp"),quality=88,method=6); sys.exit()
# a street wall in the afternoon sun, with a bat, a taped ball and a crate for a wicket
m=D.materials.new("wall"); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n["Principled BSDF"]; tc=n.new("ShaderNodeTexCoord"); br=n.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value=1; br.inputs["Brick Width"].default_value=.23; br.inputs["Row Height"].default_value=.078; br.inputs["Mortar Size"].default_value=.0065; br.inputs["Mortar Smooth"].default_value=.3; br.inputs["Color1"].default_value=lin("9c4a30"); br.inputs["Color2"].default_value=lin("b8603f"); br.inputs["Mortar"].default_value=lin("b7a590")
mp=n.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value=(math.pi/2,0,0); l.new(tc.outputs["Object"],mp.inputs[0]); l.new(mp.outputs[0],br.inputs[0])
def speckle(sc,d=8,r=.6): q=n.new("ShaderNodeTexNoise"); q.inputs["Scale"].default_value=sc; q.inputs["Detail"].default_value=d; q.inputs["Roughness"].default_value=r; l.new(tc.outputs["Object"],q.inputs[0]); return q
big=speckle(.85,10,.62); fine=speckle(9,8,.7); step=n.new("ShaderNodeMapRange"); step.inputs[1].default_value=.395; step.inputs[2].default_value=.41; sx=n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Object"],sx.inputs[0]); half=1.95 if not TALL else 1.04
ab=n.new("ShaderNodeMath"); ab.operation="ABSOLUTE"; l.new(sx.outputs[0],ab.inputs[0]); ed=n.new("ShaderNodeMapRange"); ed.inputs[1].default_value=half*.74; ed.inputs[2].default_value=half*1.12; ed.inputs[3].default_value=.24; ed.inputs[4].default_value=-.10; l.new(ab.outputs[0],ed.inputs[0]); ad=n.new("ShaderNodeMath"); ad.operation="ADD"; l.new(big.outputs[0],ad.inputs[0]); l.new(ed.outputs[0],ad.inputs[1]); l.new(ad.outputs[0],step.inputs[0])
pl=n.new("ShaderNodeValToRGB"); pl.color_ramp.elements[0].color=lin("1b6a78"); pl.color_ramp.elements[0].position=.3; pl.color_ramp.elements[1].color=lin("2b8391"); pl.color_ramp.elements[1].position=.72; l.new(fine.outputs[0],pl.inputs[0])
mx=n.new("ShaderNodeMix"); mx.data_type="RGBA"; l.new(step.outputs[0],mx.inputs[0]); l.new(br.outputs[0],mx.inputs[6]); bd=n.new("ShaderNodeMix"); bd.data_type="RGBA"; wob=n.new("ShaderNodeMath"); wob.operation="MULTIPLY_ADD"; wob.inputs[1].default_value=.05; l.new(fine.outputs[0],wob.inputs[0]); l.new(sx.outputs[2],wob.inputs[2]); lt=n.new("ShaderNodeMath"); lt.operation="LESS_THAN"; lt.inputs[1].default_value=-2.5+.52; l.new(wob.outputs[0],lt.inputs[0]); l.new(lt.outputs[0],bd.inputs[0]); l.new(pl.outputs[0],bd.inputs[6]); bd.inputs[7].default_value=lin("7e2f2a"); l.new(bd.outputs[2],mx.inputs[7]); l.new(mx.outputs[2],b.inputs["Base Color"]); b.inputs["Roughness"].default_value=.92
ht=n.new("ShaderNodeMix"); ht.data_type="FLOAT"; inv=n.new("ShaderNodeMath"); inv.operation="SUBTRACT"; inv.inputs[0].default_value=.6; l.new(br.outputs[1],inv.inputs[1]); f2=n.new("ShaderNodeMath"); f2.operation="MULTIPLY_ADD"; f2.inputs[1].default_value=.22; f2.inputs[2].default_value=1.0; l.new(fine.outputs[0],f2.inputs[0]); l.new(step.outputs[0],ht.inputs[0]); l.new(inv.outputs[0],ht.inputs[2]); l.new(f2.outputs[0],ht.inputs[3]); bu=n.new("ShaderNodeBump"); bu.inputs["Distance"].default_value=.012; bu.inputs["Strength"].default_value=.8; l.new(ht.outputs[0],bu.inputs["Height"]); l.new(bu.outputs[0],b.inputs["Normal"])
cube((0,.1,2.5),(8,.1,2.5),m,0); road=mat("road","8a7f74",.95,bump=("noise",40,.01)); cube((0,-4,-.05),(9,4.2,.05),road,0); cube((0,-.16,.05),(8,.16,.06),mat("kerb","b5aa9a",.9,bump=("noise",30,.006)),.015)
X=1.50 if not TALL else .40
# a bat against the wall
wl=mat("willow","e2bd80",.5,bump=("noise",18,.002)); gr=mat("grip","c4281c",.6); e=D.objects.new("bat",None); bpy.context.collection.objects.link(e); b4=set(D.objects)
cube((0,0,.29),(.054,.020,.28),wl,.016); cube((0,-.018,.25),(.026,.014,.22),wl,.012); cyl((0,0,.71),.0165,.30,gr); cube((0,-.021,.44),(.034,.002,.05),mat("stk","1d57b8",.5),0)
for o in set(D.objects)-b4: o.parent=e
e.location=(X+.46,-.30,.11); e.rotation_euler=(-.26,.10,.3)
e.scale=(1.25 if not TALL else .78,)*3
# a plastic crate
cr=mat("crate","e8a21a",.45); x,y=X-.05,-.42
for z in(.04,.16,.28,.40): 
    for a,h in(((0,-.17),(.23,.012,.035)),((0,.17),(.23,.012,.035)),((-.23,0),(.012,.17,.035)),((.23,0),(.012,.17,.035))): cube((x+a[0],y+a[1],z),(h[0],h[1],h[2]),cr,.006)
for a in(-.22,-.075,.075,.22): 
    for c_ in(-.165,.165): cube((x+a,y+c_,.22),(.016,.014,.21),cr,.004)
for a in(-.16,0,.16):
    for c_ in(-.225,.225): cube((x+c_,y+a,.22),(.014,.016,.21),cr,.004)
taped(X-.62,-.62,.054,.054)
if not TALL:
    sx_,sy_=-1.62,-.44; wd=mat("stool","7a4522",.55,bump=("noise",22,.003)); cyl((sx_,sy_,.46),.17,.035,wd); [cyl((sx_+a*.10,sy_+b*.10,.22),.014,.46,wd) for a in(-1,1) for b in(-1,1)]; cube((sx_,sy_-.10,.2),(.10,.008,.012),wd,.003); cube((sx_,sy_+.10,.2),(.10,.008,.012),wd,.003)
    gl=mat("tea","b5652a",.12,coat=1); cyl((sx_-.03,sy_-.03,.525),.030,.075,gl,r2=.038); cyl((sx_-.03,sy_-.03,.572),.0385,.022,mat("rimg","dfe9e6",.1),r2=.040)
# leaves off camera throw their shade on the wall
lf=mat("lv","2c5a20",.8)
for i in range(120): a=R.uniform(-1,1); o=cube((-4.6+R.gauss(0,.55),-3.0+R.gauss(0,.35),5.5+R.gauss(0,.40)),(.07,.10,.002),lf,0); o.rotation_euler=(R.uniform(-1,1),R.uniform(-1,1),R.uniform(0,6))
bg("a9cbe8",.55); sun(4.3,(.62,.75,-.72),"ffe2b0",.03)
cam((0,-5.2,1.45),(0,0,1.22),34) if not TALL else cam((0,-5.2,1.83),(0,0,1.83),42)
save("wall",*((SIZE//2,SIZE) if TALL else (SIZE,round(SIZE*.512)))).convert("RGB").save(os.path.join(OUT,f"wall-{WHAT}.jpg"),quality=80,optimize=True,progressive=True)
