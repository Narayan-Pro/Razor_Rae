# Builds the players' tunnel and works out its light, the same way room.py does for the museum.
import bpy,math,random,os,sys
import numpy as np
from mathutils import Matrix,Vector
src=open("render_places.py").read(); src=src[:src.index('if mode=="bowl"')]
A_=sys.argv[:]; sys.argv=["x","museum","8","8","1","x.png"]; exec(src)
job=A_[1]
bg("1a2a44",.18); s.cycles.max_bounces=5; R=random.Random(4)
paintg=mat("paintg","24513f",.45,bump=("noise",30,.002)); paintc=mat("paintc","cfc4a4",.6,bump=("noise",26,.003)); grout=mat("grout","17352a",.9); groutc=mat("groutc","a59a7c",.9)
conc=mat("conc","6d6a63",.85,bump=("noise",18,.004)); conc2=mat("conc2","57544e",.9,bump=("noise",14,.005)); rubber=mat("rubber","3a4146",.95,bump=("noise",120,.004)); rubr=mat("rubr","8a2c22",.95)
steel=mat("steel","8d949a",.4); dark=mat("dark","1c1f22",.6); rust=mat("rust","7a4528",.8,bump=("noise",40,.003)); red=mat("red","a32a1e",.45); green=mat("mgreen","2c6b3c",.45); wood=mat("wd","8a5a33",.6,bump=("noise",12,.003)); wood2=mat("wd2","5b3720",.6); cream=mat("cream","e9dfc6",.8); brass=mat("brass","d9a441",.35); yellow=mat("yellow","d8a520",.5); white=mat("white","e9ebe8",.6); straw=mat("straw","c9a552",.95); mud=mat("mud","6b4526",.95); blue=mat("blue","28508a",.6); cork=mat("cork","a87b4c",.95,bump=("noise",70,.002)); grass=mat("grass","2c5a24",.95,bump=("noise",60,.02)); grass2=mat("grass2","376c2a",.95,bump=("noise",60,.02))
GR={"floor":[],"walls":[],"props":[]}; g_="props"
def grab(f):
    def w(*a,**k):
        o=f(*a,**k); GR[g_].append(o); return o
    return w
cube_,cyl_,plane_=grab(cube),grab(cyl),grab(plane); X0,X1,Y0,Y1,HT=-6.0,5.6,-2.6,2.0,2.95
def G(k):
    global g_; g_=k
def turned(o,M): o.matrix_world=M; return o
def at(x,y,z=0,yaw=0): return Matrix.Translation((x,y,z))@Matrix.Rotation(yaw,4,"Z")
def ball_(loc,r,m,sc=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=r,location=loc); o=bpy.context.object; o.scale=sc; bpy.ops.object.shade_smooth(); o.data.materials.append(m); GR[g_].append(o); return o
def ring(loc,R_,r,m,axis=(0,0,1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R_,minor_radius=r,major_segments=36,minor_segments=8,location=loc); o=bpy.context.object; o.rotation_euler=Vector((0,0,1)).rotation_difference(Vector(axis)).to_euler(); bpy.ops.object.shade_smooth(); o.data.materials.append(m); GR[g_].append(o); return o
def tube(pts,r,m,close=False):
    c=D.curves.new("t","CURVE"); c.dimensions="3D"; c.bevel_depth=r; c.bevel_resolution=3; sp=c.splines.new("POLY"); sp.points.add(len(pts)-1); sp.use_cyclic_u=close
    for p,q in zip(sp.points,pts): p.co=(*q,1)
    o=D.objects.new("t",c); bpy.context.collection.objects.link(o); c.materials.append(m); GR[g_].append(o); return o
# ---- floor: worn concrete with a rubber mat for studs, and the grass outside
G("floor")
plane_((0,(Y0+Y1)/2,0),X1-X0,Y1-Y0,conc)
for i in range(9): cube_((X0+.8+i*1.22,-.35,.006),(.6,.75,.006),rubber,0)
for y in(-1.13,.43): cube_(((X0+X1)/2,y,.004),((X1-X0)/2,.03,.004),yellow,0)
for i in range(8): plane_((X1+.6+i*1.2,-.3,-.03),1.2,16,grass if i%2 else grass2)
cube_((X1+.02,-.3,.008),(.05,2.3,.012),steel,0)
for k in range(13):
    x=X0+.5+k*.46; y=-.05+(.17 if k%2 else -.12)
    if x>1.6: break
    for dy in(-.09,-.06,-.03,.0,.045,.075): 
        o=cube_((x+dy*.98,y+dy*.1,.0135),(.011,.050-.25*abs(dy),.001),mud,0); o.rotation_euler[2]=.1
# ---- walls: painted brick, green below and cream above
G("walls")
for a,b,z0,z1 in((X0-.1,-5.225,0,HT),(-5.225,-4.275,2.1,HT),(-4.275,1.35,0,HT),(3.35,X1+.1,0,HT),(1.35,3.35,2.36,HT)): cube_(((a+b)/2,Y1+.10,(z0+z1)/2),((b-a)/2,.075,(z1-z0)/2),grout,0)
def boxes(L,m,back=True):
    # many small boxes as one mesh, because adding them one by one is very slow
    V=[];F=[]
    for (x,y,z),(a,b,c),turn in L:
        n=len(V); q=[Vector((sx*a,sy*b,sz*c)) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)]; V+=[tuple(Vector((x,y,z))+(turn@p if turn else p)) for p in q]; F+=[tuple(n+i for i in f) for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),*(((2,3,7,6),) if back else ()),(0,2,6,4),(1,5,7,3))]
    me=D.meshes.new("boxes"); me.from_pydata(V,[],F); o=D.objects.new("boxes",me); bpy.context.collection.objects.link(o); me.materials.append(m); GR[g_].append(o); return o
def bricks(x0,x1,z0,z1,m,skip=()):
    bw,bh=.232,.078; L=[]
    for r_ in range(int((z1-z0)/bh)):
        z=z0+bh*(r_+.5); x=x0-(bw/2 if r_%2 else 0)
        while x<x1:
            a,b=max(x,x0),min(x+bw,x1)
            parts=[(a,b)]
            for p,q,u,w in skip:   # cut bricks off flush at an opening
                if u<z<w: parts=[c for e,f in parts for c in((e,min(f,p)),(max(e,q),f)) if c[1]>c[0]]
            for a,b in parts:
                if b-a>.03: L.append((((a+b)/2,Y1+.012,z),((b-a)/2-.005,.018+R.uniform(0,.0035),bh/2-.005),None))
            x+=bw
    boxes(L,m,False)
hole=[(1.35,3.35,0,2.36),(-5.225,-4.275,0,2.1)]
bricks(X0,X1,.12,1.29,paintg,hole); bricks(X0,X1,1.35,HT,paintc,hole)
for a,b in((X0,-5.225),(-4.275,1.35)): cube_(((a+b)/2,Y1-.012,1.32),((b-a)/2,.022,.03),dark,0); cube_(((a+b)/2,Y1-.01,.06),((b-a)/2,.025,.06),dark,0)
cube_(((X1+3.35)/2,Y1-.012,1.32),((X1-3.35)/2,.022,.03),dark,0)
cube_(((X1+3.35)/2,Y1-.01,.06),((X1-3.35)/2,.025,.06),dark,0)
# the dressing room door: teal panels, a frosted window with the light on behind it, and a brass handle
for x in(-5.225,-4.275): cube_((x,Y1-.005,1.06),(.05,.05,1.06),wood2,.006)
cube_((-4.75,Y1-.005,2.13),(.525,.05,.05),wood2,.006); cube_((-4.75,Y1+.07,1.04),(.43,.03,1.04),mat("door3","1d5a52",.5),.004); cube_((-4.75,Y1+.05,.012),(.43,.08,.012),steel,0)
cube_((-4.75,Y1+.035,1.60),(.27,.012,.27),wood2,.006); cube_((-4.75,Y1+.028,1.60),(.23,.012,.23),mat("frost","ffe3b0",.5,emit=2.2),0); cube_((-4.75,Y1+.015,1.60),(.008,.008,.23),wood2,0); cube_((-4.75,Y1+.035,.62),(.28,.012,.40),mat("door4","174b44",.5),.01)
cube_((-4.42,Y1+.03,1.04),(.03,.012,.10),brass,.004); cyl_((-4.44,Y1-.005,1.05),.011,.12,brass,(1,0,0)); cube_((-4.75,Y1-.03,2.30),(.46,.015,.095),cream,.006)
# the grass store: a deep doorway with shelves
D_=1.25
for x in(1.35,3.35): cube_((x+(-.05 if x<2 else .05),Y1+D_/2,1.18),(.05,D_/2,1.18),paintc,0)
cube_((2.35,Y1+D_,1.18),(1.05,.05,1.18),conc2,0); cube_((2.35,Y1+D_/2,2.40),(1.1,D_/2,.05),conc2,0); plane_((2.35,Y1+D_/2,.002),2.0,D_,conc2)
for x in(1.31,3.39): cube_((x,Y1-.02,1.2),(.055,.05,1.2),wood2,.006)
cube_((2.35,Y1-.02,2.43),(1.095,.05,.06),wood2,.006); cube_((2.35,Y1-.075,2.60),(.72,.02,.12),cream,.008)
# the end walls: back to the museum on the left, and out to the ground on the right
for y,h in((-2.0,.6),(1.5,.5)): cube_((X0-.05,y,HT/2),(.05,h,HT/2),paintc,0)
cube_((X0-.05,-.2,2.65),(.05,1.2,.3),paintc,0)
for y in(-1.42,1.02): cube_((X0+.02,y,1.2),(.05,.05,1.2),wood2,.006)
cube_((X0+.02,-.2,2.40),(.05,1.27,.05),wood2,.006)
dg=mat("door2","1d5a52",.5)
for y in(-.80,.40):
    cube_((X0+.0,y,1.17),(.025,.585,1.17),dg,.004)
    for z in(.6,1.62): cube_((X0+.03,y,z),(.012,.44,.42),dg,.01)
for y in(-.30,-.10): cube_((X0+.05,y,1.12),(.015,.018,.13),brass,.006)
cube_((X1,Y1-.12,HT/2),(.09,.22,HT/2),conc2,0); cube_((X1,.9,HT-.16),(.12,1.15,.2),conc2,0)
0
# ceiling beams, pipes and lamps
for x in np.arange(X0+.9,X1,1.9): cube_((x,Y1-.45,HT-.06),(.09,.45,.09),conc2,0)
for z,r_,m in((2.62,.045,rust),(2.74,.03,steel),(2.50,.022,rust)):
    cyl_(((X0+X1)/2,Y1-.10,z),r_,X1-X0,m,(1,0,0))
    for x in np.arange(X0+.7,X1,1.3): cube_((x,Y1-.06,z),(.018,.06,r_+.012),dark,0)
lamps=[-3.35,-1.05,.42,4.2]
glow=mat("lampglow","ffe9c0",.4,emit=9)
for x in lamps:
    cube_((x,Y1-.10,2.24),(.17,.05,.085),dark,.012); cube_((x,Y1-.155,2.24),(.135,.02,.055),glow,.01)
    for dx in(-.08,0,.08): cube_((x+dx,Y1-.185,2.24),(.005,.006,.075),steel,0)
# ---- things in the tunnel
G("props")
# key book on a small shelf, with a board of hooks above
kx=-3.35
cube_((kx,Y1-.03,1.72),(.50,.02,.31),wood2,.008); cube_((kx,Y1-.052,1.72),(.455,.006,.265),cork,0)
for j,z in enumerate((1.84,1.60)):
    for i in range(5):
        x=kx-.34+i*.17; cyl_((x,Y1-.085,z+.055),.005,.06,brass,(0,1,0)); cube_((x,Y1-.062,z+.095),(.055,.003,.017),cream,0)
        if (i,j)!=(2,0):
            ring((x,Y1-.10,z+.03),.022,.003,steel,(0,1,0)); cube_((x,Y1-.10,z-.03),(.006,.003,.045),brass if (i+j)%2 else steel,0); cube_((x+.012,Y1-.10,z-.062),(.010,.003,.008),brass if (i+j)%2 else steel,0)
cube_((kx,Y1-.22,1.10),(.52,.22,.02),wood,.006)
for sg in(-1,1): cube_((kx+sg*.42,Y1-.14,1.0),(.018,.12,.09),wood2,.004)
M=at(kx-.02,Y1-.24,1.13)@Matrix.Rotation(.10,4,"X")
for sg in(-1,1):
    turned(cube_((0,0,0),(.145,.17,.013),cream,.004),M@Matrix.Translation((sg*.147,0,0)))
    for k in range(8): turned(cube_((0,0,0),(.115,.0022,.0008),dark,0),M@Matrix.Translation((sg*.147,.12-k*.034,.0138)))
    turned(cube_((0,0,0),(.152,.178,.004),red,.002),M@Matrix.Translation((sg*.152,0,-.015)))
turned(cyl_((0,0,0),.004,.15,blue,(1,0,0)),at(kx+.40,Y1-.26,1.126,.5)@Matrix.Rotation(math.pi/2,4,"Y"))
# boot rack: a bench with a shelf underneath, one muddy pair on its own
bx=-.35
for z in(.44,.16): 
    for y in(Y1-.20,Y1-.33,Y1-.46): cube_((bx,y,z),(.86,.052,.017),wood,.006)
for sg in(-1,1):
    for y in(Y1-.17,Y1-.49): cube_((bx+sg*.80,y,.22),(.028,.028,.22),dark,.004)
def boot(M,m,sole,trim,dirt=False):
    prof=[(-.105,.032,.030),(-.075,.040,.036),(-.03,.040,.030),(.02,.043,.026),(.07,.050,.022),(.115,.047,.018),(.150,.032,.013)]
    V=[];F=[];n=16
    for y,w,h in prof:
        for a in np.linspace(0,2*math.pi,n,endpoint=False): V.append((w*math.cos(a),y,.022+h+h*math.sin(a)*(1.0 if math.sin(a)>0 else .8)))
    L=len(prof)
    for i in range(L-1):
        for k in range(n): F.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    F+= [tuple(range(n))[::-1],tuple((L-1)*n+k for k in range(n))]
    # the ankle
    b0=len(V); ank=[(.040,-.058,.050,.046),(.075,-.066,.040,.043),(.105,-.070,.041,.044),(.135,-.072,.045,.048)]
    for z,yc,rx,ry in ank:
        for a in np.linspace(0,2*math.pi,n,endpoint=False): V.append((rx*.9*math.cos(a),yc+ry*math.sin(a),z))
    for i in range(3):
        for k in range(n): F.append((b0+i*n+k,b0+i*n+(k+1)%n,b0+(i+1)*n+(k+1)%n,b0+(i+1)*n+k))
    me=D.meshes.new("boot"); me.from_pydata(V,[],F); me.update(); o=D.objects.new("boot",me); bpy.context.collection.objects.link(o); me.materials.append(m); [setattr(p,"use_smooth",True) for p in me.polygons]; o.matrix_world=M; o.modifiers.new("s","SUBSURF").render_levels=1; GR[g_].append(o)
    q=cyl_((0,0,0),.036,.006,dark); q.matrix_world=M@Matrix.Translation((0,-.072,.131))@Matrix.Diagonal((1,1.1,1,1))
    for y,w in((-.065,.040),(.0,.040),(.06,.048),(.112,.040)): q=cube_((0,0,0),(w,.036,.011),sole,.005); q.matrix_world=M@Matrix.Translation((0,y,.016))
    for k in range(4): q=cube_((0,0,0),(.024,.0035,.003),trim,0); q.matrix_world=M@Matrix.Translation((0,-.012+k*.022,.083-k*.0065))@Matrix.Rotation(-.28,4,"X")
    for sx in(-1,1): q=cube_((0,0,0),(.002,.030,.007),trim,0); q.matrix_world=M@Matrix.Translation((sx*.0425,.005,.050))@Matrix.Rotation(.5,4,"X")
    if dirt:
        for k in range(16):
            a=R.uniform(0,2*math.pi); y=R.uniform(-.09,.13); q=ball_((0,0,0),R.uniform(.008,.017),mud,(1,1,.5)); q.matrix_world=M@Matrix.Translation(((1 if math.cos(a)>0 else -1)*R.uniform(.028,.044),y,R.uniform(.012,.04)))
lea=mat("bootw","e4e2da",.45); 
for i,x in enumerate((-.62,-.40)): 
    for sg in(-1,1): boot(at(bx+x*1.05+sg*.055,Y1-.33,.177,math.pi+sg*.05)@Matrix.Scale(1.0,4),lea if i else mat("bootb","26272b",.4),dark if i else red,blue if i else white)
for sg in(-1,1): boot(at(bx+.42+sg*.075,Y1-.34,.457,math.pi+sg*.16)@Matrix.Scale(1.12,4),lea,mud,red,True)
cube_((bx+.42,Y1-.34,.4585),(.20,.17,.003),mat("news","bdb8a8",.95),0)
ring((bx+.345,Y1-.26,.62),.058,.013,mat("strap","caa98a",.95),(0,.1,1)) if False else None
turned(cube_((0,0,0),(.045,.012,.055),mat("strap","d3b596",.95),.008),at(bx+.355,Y1-.265,.64,.16)); turned(cube_((0,0,0),(.047,.014,.010),blue,.004),at(bx+.355,Y1-.268,.655,.16))
# kit bag beside the bench
o=cyl_((bx-1.33,Y1-.36,.20),.19,.78,blue,(1,0,.0)); [ring((bx-1.33+dx,Y1-.36,.20),.192,.008,white,(1,0,0)) for dx in(-.2,.2)]; tube([(bx-1.53,Y1-.55,.27),(bx-1.5,Y1-.60,.44),(bx-1.16,Y1-.60,.44),(bx-1.13,Y1-.55,.27)],.012,white)
for sg in(-1,1): turned(cube_((0,0,0),(.052,.018,.36),mat("willow","d8b378",.5),.012),at(bx-1.92+sg*.07,Y1-.13-(.02 if sg>0 else 0),.37)@Matrix.Rotation(sg*.06,4,"Y")@Matrix.Rotation(-.16,4,"X")); turned(cyl_((0,0,0),.017,.28,red if sg>0 else dark),at(bx-1.92+sg*.07,Y1-.13-(.02 if sg>0 else 0),.37)@Matrix.Rotation(sg*.06,4,"Y")@Matrix.Rotation(-.16,4,"X")@Matrix.Translation((0,0,.5)))
# in the store: shelves, tins, sacks, brooms and a rolled hose
for z in(1.0,1.5,1.98): cube_((2.35,Y1+D_-.20,z),(.98,.17,.018),wood,.004)
for i in range(13):
    z=(1.018,1.518,1.998)[i%3]; x=1.50+i*.135; m=(red,green,cream,blue,steel,yellow)[i%6]; h=R.uniform(.12,.24); cyl_((x,Y1+D_-.21+R.uniform(-.04,.04),z+h/2),R.uniform(.045,.062),h,m)
for i,(x,y,z) in enumerate(((1.68,.80,.13),(2.08,.86,.13),(1.88,.82,.36))): o=cube_((x,Y1+y,z),(.21,.15,.12),mat("sack","b9a47c",.95,bump=("noise",120,.004)),.07)
for i,x in enumerate((2.72,2.92,3.10)): turned(cyl_((0,0,0),.014,1.5,wood),at(x,Y1+.86,.78)@Matrix.Rotation(-.14,4,"X")); turned(cube_((0,0,0),(.16 if i<2 else .13,.03,.045),(green,red,steel)[i],.01),at(x,Y1+.76,.06))
for k in range(4): ring((2.98,Y1-.10+.02*k,.62+.0*k),.21-.012*k,.017,green,(0,1,.02)) if False else None
for k in range(5): ring((.78,Y1-.075-.032*(k%3),1.62),.20-.013*k,.015,green,(0,1,0))
cyl_((.78,Y1-.06,1.74),.03,.12,dark,(0,1,0))
# the heavy roller, at the front by the way out
def roller(M):
    P=lambda o,*m:turned(o,M@m[0])
    T_=Matrix.Translation; Rx=lambda a:Matrix.Rotation(a,4,"X"); Ry=lambda a:Matrix.Rotation(a,4,"Y")
    P(cyl_((0,0,0),.40,.95,mat("rollg","49525a",.45)),T_((0,0,.40))@Ry(math.pi/2))
    for sg in(-1,1):
        P(cyl_((0,0,0),.31,.012,dark),T_((sg*.478,0,.40))@Ry(math.pi/2)); P(cyl_((0,0,0),.05,.06,steel),T_((sg*.50,0,.40))@Ry(math.pi/2))
        P(cube_((0,0,0),(.022,.34,.030),green,.005),T_((sg*.535,-.30,.52))@Rx(-.38))
    P(cube_((0,0,0),(.555,.030,.032),green,.005),T_((0,-.62,.645)))
    for sg in(-1,1): P(cyl_((0,0,0),.018,.78,green),T_((sg*.22,-.92,.86))@Rx(.96))
    P(cyl_((0,0,0),.021,.85,wood),T_((0,-1.24,1.08))@Ry(math.pi/2))
roller(at(4.1,1.15,0,math.radians(115)))
# wheelbarrow with straw and a round dent
def barrow(M):
    T_=Matrix.Translation; P=lambda o,m:turned(o,M@m)
    prof=[(-.30,.24,.36),(.36,.31,.36)]; b=[(-.21,-.26,.34),(.21,-.26,.34),(.17,.24,.34),(-.17,.24,.34)]; t=[(-.33,-.42,.64),(.33,-.42,.64),(.28,.46,.70),(-.28,.46,.70)]; th=.012
    V=b+t+[(x*.95,y*.95,z+th) for x,y,z in b]+[(x*.95,y*.95,z) for x,y,z in t]; F=[(0,3,2,1)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]+[(8,9,10,11)]+[(8+(i+1)%4,8+i,12+i,12+(i+1)%4) for i in range(4)]+[(4+i,4+(i+1)%4,12+(i+1)%4,12+i) for i in range(4)]
    me=D.meshes.new("tray"); me.from_pydata(V,[],F); o=D.objects.new("tray",me); bpy.context.collection.objects.link(o); me.materials.append(red); GR[g_].append(o); P(o,Matrix())
    P(cyl_((0,0,0),.19,.075,dark),T_((0,.66,.19))@Matrix.Rotation(math.pi/2,4,"Y")); P(cyl_((0,0,0),.10,.085,steel),T_((0,.66,.19))@Matrix.Rotation(math.pi/2,4,"Y"))
    for sg in(-1,1):
        q=tube([(sg*.05,.68,.20),(sg*.16,.30,.325),(sg*.24,-.35,.36),(sg*.27,-.95,.62)],.017,steel); P(q,Matrix()); P(cyl_((0,0,0),.022,.15,dark),T_((sg*.272,-.97,.63))@Matrix.Rotation(1.17,4,"X"))
        q=tube([(sg*.21,-.22,.34),(sg*.22,-.30,.02),(sg*.22,-.12,.02),(sg*.20,.02,.33)],.013,steel); P(q,Matrix())
    # straw: a soft heap with a round hollow, and loose stalks
    n=34; V=[];F=[]
    for i in range(n):
        for j in range(n):
            u,v=i/(n-1)*2-1,j/(n-1)*2-1; k=.5*(v+1); hx=.262*(1-k)+.225*k; x=u*hx; y=v*.365+.015; e=max(abs(u),abs(v)); q=math.hypot(x,y+.02); z=.60+.085*(1-e**4)-.075*math.exp(-(q/.115)**6)+.020*math.exp(-((q-.15)/.03)**2)+R.uniform(-.008,.008); V.append((x,y,z))
    for i in range(n-1):
        for j in range(n-1): F.append((i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1))
    me=D.meshes.new("straw"); me.from_pydata(V,[],F); o=D.objects.new("straw",me); bpy.context.collection.objects.link(o); me.materials.append(straw); GR[g_].append(o); P(o,Matrix())
    st2=mat("straw2","e0c274",.95)
    LL=([],[])
    for i in range(170):
        a=R.uniform(0,6.28); q=R.uniform(.125,.36); x,y=q*math.cos(a)*.74,q*math.sin(a)*1.05
        if abs(x)>.27 or abs(y)>.41: continue
        LL[i%2].append(((x,y,.685+R.uniform(-.015,.02)),(R.uniform(.03,.075),.0022,.0022),(Matrix.Rotation(R.uniform(0,6.28),3,"Z")@Matrix.Rotation(R.uniform(-.35,.35),3,"Y"))))
    P(boxes(LL[0],straw),Matrix()); P(boxes(LL[1],st2),Matrix())
BW=at(-1.95,-1.62,0,math.radians(-62)); barrow(BW)
boxes([((-1.9+R.gauss(0,.45),-1.6+R.gauss(0,.35),.004),(R.uniform(.03,.06),.002,.002),Matrix.Rotation(R.uniform(0,6.28),3,'Z')) for i in range(26)],straw)
# line marker, bucket and cones near the store
def marker(M):
    T_=Matrix.Translation; P=lambda o,m=Matrix():turned(o,M@m)
    P(cube_((0,0,0),(.17,.24,.15),white,.02),T_((0,0,.33))); P(cube_((0,0,0),(.13,.13,.02),blue,.01),T_((0,0,.49)))
    for sg in(-1,1):
        for y in(-.24,.24): P(cyl_((0,0,0),.10,.035,dark),T_((sg*.19,y,.10))@Matrix.Rotation(math.pi/2,4,"Y"))
        P(tube([(sg*.14,-.20,.42),(sg*.15,-.52,.92),(sg*.15,-.66,.96)],.012,steel))
    P(cyl_((0,0,0),.013,.34,dark),T_((0,-.67,.96))@Matrix.Rotation(math.pi/2,4,"Y"))
marker(at(3.25,Y1-.42,0,math.radians(-70)))
cyl_((1.02,Y1-.30,.14),.13,.28,steel); ring((1.02,Y1-.30,.28),.132,.007,steel); 
for i in range(5): cyl_((5.0,-1.95,.05+i*.035),.10-.0*i,.03,mat("cone","d4541a",.6))
# posters
for x,w,h,m in((4.72,.24,.34,cream),(-1.75,.30,.22,cream)): cube_((x,Y1-.022,1.86),(w,.010,h),m,.004); 
# ---- light
def pt(loc,p,col,r=.06): q=D.lights.new("p","POINT");q.energy=p;q.color=lin(col)[:3];q.shadow_soft_size=r;o=D.objects.new("p",q);bpy.context.collection.objects.link(o);o.location=loc
for x in lamps: pt((x,Y1-.42,2.20),34,"ffcf8c",.09)
pt((2.35,Y1+.55,2.15),20,"ffd9a0",.08)
area((X1+4.2,-1.2,4.6),(X1-2.6,.2,.2),2.2,1150,"cfe0ff"); area((X1+3,-.3,8),(X1+4,-.3,0),7,1500,"dbe8ff")
area((-1,-4.4,4.4),(0,.6,.7),6,260,"a9c0ea")
bpy.context.view_layer.update()
if job=="look":
    cx=float(A_[5]); z_=A_[6:]; cam(*((eval(z_[0]),eval(z_[1]),42) if z_ else ((cx,-7.4,3.6),(cx,.75,1.05),38))); render(f"tun{A_[5] if len(A_)>5 else ''}.png",int(A_[2]),int(A_[3]),int(A_[4])); os._exit(0)
def join(k):
    L=GR[k]
    for o in L: bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.ops.object.convert(target="MESH")
    bpy.ops.object.select_all(action="DESELECT")
    for o in L:
        o.select_set(True)
        if not o.data.uv_layers: o.data.uv_layers.new(name="UVMap")
        o.data.uv_layers[0].name="UVMap"
    bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.join(); o=bpy.context.object; o.name=k; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); return o
objs={k:join(k) for k in GR}
import time
for k in GR:
    if job!="all" and k!=job: continue
    t=time.time(); size=2048; o=objs[k]; me=o.data; u=me.uv_layers.new(name="bake"); me.uv_layers.active=u; me.uv_layers["UVMap"].active_render=True
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.0012,area_weight=0,correct_aspect=True,scale_to_bounds=False); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0012); bpy.ops.object.mode_set(mode="OBJECT")
    im=D.images.new("b"+k,size,size,float_buffer=True)
    for m in me.materials: n=m.node_tree.nodes.new("ShaderNodeTexImage"); n.image=im; m.node_tree.nodes.active=n
    s.cycles.samples=int(A_[2]); s.cycles.use_denoising=False; b=s.render.bake; b.use_pass_glossy=False; b.margin=6
    bpy.ops.object.bake(type="COMBINED",margin=6); im.filepath_raw=os.path.abspath(f"tbake_{k}.exr"); im.file_format="OPEN_EXR"; im.save(); print("BAKED",k,round(time.time()-t))
    np.savez(f"tbake_{k}.npz",co=np.array([q.co for q in me.vertices]),uv=np.array([q.uv for q in me.uv_layers["bake"].data]),li=np.array([l.vertex_index for l in me.loops]),pt=np.array([(p.loop_start,p.loop_total) for p in me.polygons]))
os._exit(0)
