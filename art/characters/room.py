import re,random,os
src=open("render_places.py").read(); src=src[:src.index('if mode=="bowl"')]
import sys; A_=sys.argv[:]; sys.argv=["x","museum","8","8","1","x.png"]; exec(src)
job=A_[1]
bg("22365c",.35); s.cycles.max_bounces=5
wood=tex("parq","as/herringbone_parquet.jpg",.35,4.2,"d8a878"); dw=mat("mahog","5a2c1a",.4,bump=("noise",9,.002)); wall=mat("wall","24695a",.85,bump=("noise",40,.0015)); gold=mat("gold","e0a63f",.35); vel=mat("velvet","6d1020",.95); cream=mat("cream","efe4c8",.9); lea=mat("lea","6d2a1c",.5,bump=("noise",60,.002)); dk=mat("dk","1a1310",.7); ceil=mat("ceil","1b3b35",.9)
GR={"floor":[],"walls":[],"props":[],"gold":[],"glass":[]}; g_="props"
def grab(f):
    def w(*a,**k):
        o=f(*a,**k); GR[g_].append(o); return o
    return w
cube_,cyl_,plane_=grab(cube),grab(cyl),grab(plane); X0,X1,Y0,Y1,HT=-5.2,5.2,-3.4,2.8,3.6
def G(k):
    global g_; g_=k
G("floor"); fl=plane_((0,(Y0+Y1)/2,0),X1-X0,Y1-Y0,wood)
rug=mat("rug","7a1c26",.95,bump=("noise",260,.003)); rg=mat("rugg","c8963e",.95,bump=("noise",260,.003))
cx,cy=.3,.55; cube_((cx,cy,.006),(1.75,1.3,.006),rug,0); 
for a,b,w,h in((0,1.18,1.65,.03),(0,-1.18,1.65,.03),(1.62,0,.03,1.15),(-1.62,0,.03,1.15)): cube_((cx+a,cy+b,.0085),(w,h,.0045),rg,0)
mud=mat("mud","2b1a0d",.9); R=random.Random(2)
PR=[(1.0,-.05),(1.42,.16),(1.86,-.02),(2.32,.22),(2.78,.08),(3.26,.34),(3.74,.26),(4.2,.52),(4.62,.50)]
for k,(x,y) in enumerate(PR):
    yaw=math.radians(100)
    def blob(dx,dy,rx,ry):
        bpy.ops.mesh.primitive_circle_add(vertices=20,radius=1,fill_type="NGON"); o=bpy.context.object; o.data.materials.append(mud)
        for q in o.data.vertices: q.co*=R.uniform(.88,1.08)
        o.matrix_world=Matrix.Translation((x,y,.0145 if k<2 else .0035))@Matrix.Rotation(yaw,4,"Z")@Matrix.Translation((dx,dy,0))@Matrix.Diagonal((rx,ry,1,1)); GR["floor"].append(o)
    for dy in(.115,.085,.052,.018): blob(0,-dy,.052-.25*abs(dy-.07),.0125)
    for dy in(.045,.075,.103): blob(0,dy,.036,.0115)
G("walls")
cube_((0,Y1+.05,HT/2),(X1+.1,.05,HT/2),wall,0); cube_((X1+.05,(Y0+Y1)/2,HT/2),(.05,(Y1-Y0)/2,HT/2),wall,0)
wy0,wy1,wz0,wz1=-1.5,.7,1.25,3.0
for (a,b,c,d) in((Y0,wy0,0,HT),(wy1,Y1,0,HT),(wy0,wy1,0,wz0),(wy0,wy1,wz1,HT)): cube_((X0-.05,(a+b)/2,(c+d)/2),(.05,(b-a)/2,(d-c)/2),wall,0)
for y in np.linspace(wy0,wy1,5): cube_((X0-.03,y,(wz0+wz1)/2),(.03,.022,(wz1-wz0)/2),dw,0)
for z in np.linspace(wz0,wz1,4): cube_((X0-.03,(wy0+wy1)/2,z),(.03,(wy1-wy0)/2+.03,.022),dw,0)
cube_((X0+.04,(wy0+wy1)/2,wz0-.03),(.09,(wy1-wy0)/2+.1,.03),dw)
sky=mat("sky","3a5fa8",1,emit=1.4); plane((X0-1.5,-.4,2),.01,.01,sky)
def wains(horiz,c,a,b,skip=None):
    n=int(round((b-a)/.62)); st=(b-a)/n
    def put(u,z,hu,hz,dep,m,bv): 
        if skip and skip[0]<u<skip[1]: return
        cube_((u,c-dep,z) if horiz else (c+(-dep if c>0 else dep),u,z),(hu,dep,hz) if horiz else (dep,hu,hz),m,bv)
    for k in range(n):
        u=a+st*(k+.5); put(u,.5,st/2,.5,.028,dw,0); put(u,.52,st/2-.075,.3,.040,dw,.012); put(u,1.01,st/2,.028,.05,dw,0); put(u,.07,st/2,.07,.04,dw,0)
wains(True,Y1,X0,X1); wains(False,X1,Y0,Y1,(-.02,1.12)); wains(False,X0,Y0,Y1)
cube_((0,Y1-.04,HT-.06),(X1,.04,.06),dw,0); cube_((X1-.04,(Y0+Y1)/2,HT-.06),(.04,(Y1-Y0)/2,.06),dw,0); cube_((X0+.04,(Y0+Y1)/2,HT-.06),(.04,(Y1-Y0)/2,.06),dw,0)
# tunnel door on the right wall
dg=mat("door","14382f",.45); 
for y in(-.03,1.13): cube_((X1-.05,y,1.2),(.06,.06,1.2),dw)
cube_((X1-.05,.55,2.44),(.06,.64,.07),dw)
for y in(.27,.83): 
    cube_((X1-.03,y,1.17),(.03,.272,1.17),dg,.006)
    for z in(.62,1.62): cube_((X1-.065,y,z),(.012,.19,.40),dg,.01)
for y in(.50,.60): cube_((X1-.075,y,1.15),(.015,.018,.12),gold,.006)
cube_((X1-.05,.55,2.72),(.03,.55,.14),gold,.01)     # sign, words added in the game
G("props")
def frame(x,z,w,h,img=None,m=None,y=Y1):
    for a,b,c,d in((0,h+.03,w+.06,.03),(0,-h-.03,w+.06,.03),(w+.03,0,.03,h),(-w-.03,0,.03,h)): cube_((x+a,y-.045,z+b),(c,.045,d),gold,.012)
    if img:
        bpy.ops.mesh.primitive_plane_add(size=1,location=(x,y-.03,z),rotation=(math.pi/2,0,0)); q=bpy.context.object; q.scale=(w*2,h*2,1); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); q.data.materials.append(tex("pic"+img+str(x),img,.5)); GR["props"].append(q)
    else: cube_((x,y-.02,z),(w,.02,h),m,0)
frame(-2.55,2.15,.82,.50,"pictures/ground-1861.jpg"); frame(-4.35,2.12,.36,.50,"pictures/grace.jpg"); frame(.55,2.35,.36,.50,"pictures/nannultera.jpg"); frame(2.35,2.10,.80,.80,None,mat("board","2a130a",.5)); frame(4.25,2.12,.52,.62,None,cream)
# framed old shirt
sh=mat("shirt","f0b51c",.9,bump=("noise",30,.01)); nv=mat("navy","1d2c5e",.9)
cube_((4.25,Y1-.055,2.08),(.21,.016,.36),sh,.014)
for sg in(-1,1): o=cube_((4.25+sg*.27,Y1-.055,2.33),(.13,.015,.085),nv,.014); o.rotation_euler[1]=sg*.55
bm=mat("willow","d8b378",.5); gr=mat("grip","8e1418",.8)
for sg in(-1,1):
    M_=Matrix.Translation((-.85,Y1-.06-.025*sg,2.15))@Matrix.Rotation(sg*.6,4,"Y"); o=cube_((0,0,0),(.055,.018,.29),bm,.012); o.matrix_world=M_@Matrix.Translation((0,0,-.12)); o=cyl_((0,0,0),.017,.3,gr); o.matrix_world=M_@Matrix.Translation((0,0,.31))
# plinth and cushion
cube_((cx,cy,.075),(.40,.40,.065),dw,.02); cube_((cx,cy,.53),(.31,.31,.42),dw,.015); cube_((cx,cy,.97),(.37,.37,.035),dw,.015); cube_((cx,cy-.315,.70),(.20,.008,.075),gold,.004)
bpy.ops.mesh.primitive_cube_add(size=1,location=(cx,cy,1.055)); o=bpy.context.object; o.scale=(.56,.56,.10); q=o.modifiers.new("s","SUBSURF"); q.levels=q.render_levels=3; o.data.materials.append(vel); bpy.ops.object.shade_smooth(); GR["props"].append(o)
bpy.ops.mesh.primitive_torus_add(major_radius=.10,minor_radius=.0045,location=(cx,cy,1.0885)); o=bpy.context.object; o.data.materials.append(mat("dust","b99a63",.9)); GR["props"].append(o)
# display cabinet with old balls and a cap
bx,by_=-2.55,2.36; cube_((bx,by_,.42),(.92,.27,.42),dw,.012); cube_((bx,by_,.86),(.95,.30,.025),dw,.008); cube_((bx,by_,.89),(.88,.23,.006),vel,0)
for i,(dx,c) in enumerate(((-.6,"8e1418"),(-.2,"e9e4d8"),(.2,"e58aa6"))):
    cyl_((bx+dx,by_,.915),.05,.035,gold); bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=.075,location=(bx+dx,by_,.995)); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(mat("oldball"+c,c,.5)); GR["props"].append(o)
bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=.12,location=(bx+.6,by_,.90)); o=bpy.context.object; o.scale=(1,1,.85); bpy.ops.object.shade_smooth(); o.data.materials.append(mat("oldcap","1d5a3f",.9)); GR["props"].append(o); cube_((bx+.6,by_-.13,.915),(.09,.075,.006),mat("oldcap","1d5a3f",.9),.004)
# curator's desk
dx,dy=-3.95,1.15; cube_((dx,dy,.76),(.78,.40,.025),dw,.01); cube_((dx,dy-.01,.755),(.60,.28,.027),mat("blotter","1c4a3a",.9),.004)
for sg in(-1,1):
    cube_((dx+sg*.58,dy,.37),(.17,.36,.37),dw,.01)
    for z in(.18,.42,.63): cube_((dx+sg*.58,dy-.365,z),(.14,.012,.095),dw,.008); cyl_((dx+sg*.58,dy-.385,z),.016,.02,gold,(0,1,0))
for sg in(-1,1): o=cube_((dx+sg*.135,dy-.02,.803),(.13,.17,.014),cream,.006); o.rotation_euler[1]=-sg*.06
ink=mat("inkl","5b5a66",.9)
for sg in(-1,1):
    for k in range(7): cube_((dx+sg*.135,dy+.10-k*.036,.8205),(.095-(.03 if k%3==2 else 0),.0035,.0012),ink,0)
cyl_((dx-.52,dy+.18,.80),.085,.03,gold); cyl_((dx-.52,dy+.18,.93),.012,.26,gold); shade=mat("shade","2f8f5b",.35,emit=.7); o=cyl_((dx-.52,dy+.14,1.10),.06,.36,shade,(1,0,0)); cyl_((dx+.45,dy+.17,.83),.042,.09,mat("mug","d9d3c2",.4))
cube_((dx,dy+.62,.46),(.24,.23,.03),lea,.02); cube_((dx,dy+.85,.80),(.23,.03,.30),lea,.02)
for a in(-.2,.2):
    for b in(.44,.82): cube_((dx+a,dy+b,.22),(.02,.02,.22),dw,0)
# bench and stumps
cube_((3.1,-1.75,.44),(.75,.24,.055),lea,.035)
for a in(-.62,.62): cube_((3.1+a,-1.75,.2),(.035,.2,.2),dw,.008)
cube_((4.45,2.25,.06),(.32,.16,.06),dw,.012); st=mat("stump","e0b777",.4)
for a in(-.115,0,.115): cyl_((4.45+a,2.25,.47),.019,.72,st)
for a in(-.057,.057): cyl_((4.45+a,2.25,.84),.011,.11,st,(1,0,0))
# five old cups that nobody looks at, on a low cabinet under the winners' board. The fourth is the real one, painted black: room.ts draws the gold over it, so its outline has to match
def lathe_(outline,m,x,y,z,k=1,n=40):
    P=[(r*k,h*k) for r,h in outline]; V=[(x+r*math.cos(a),y+r*math.sin(a),z+h) for r,h in P for a in np.linspace(0,2*math.pi,n,endpoint=False)]; F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(P)-1) for j in range(n)]
    me=D.meshes.new("oldcup"); me.from_pydata(V,[],F); me.shade_smooth(); me.materials.append(m); o=D.objects.new("oldcup",me); bpy.context.collection.objects.link(o); GR["props"].append(o)
def ears(pts,m,x,y,z,k=1,w=.009):
    for sg in(-1,1):
        c=D.curves.new("ear","CURVE"); c.dimensions="3D"; c.bevel_depth=w*k; c.bevel_resolution=2; c.resolution_u=6; sp=c.splines.new("NURBS"); sp.points.add(len(pts)-1); sp.use_endpoint_u=True; sp.order_u=3
        for q,(r,h) in zip(sp.points,pts): q.co=(x+sg*r*k,y,z+h*k,1)
        o=D.objects.new("ear",c); bpy.context.collection.objects.link(o); c.materials.append(m); GR["props"].append(o)
sx,sy,sz=2.35,2.55,.76
cube_((sx,sy,.05),(.90,.17,.05),dw,.006); cube_((sx,sy,.41),(.93,.19,.32),dw,.012); cube_((sx,sy-.005,sz-.015),(.97,.215,.02),dw,.008)
for i in range(4): cube_((sx-.69+i*.46,sy-.195,.41),(.205,.012,.27),dw,.01); cyl_((sx-.69+i*.46+(.16 if i%2==0 else -.16),sy-.215,.50),.013,.022,gold,(0,1,0))
sz+=.005; old={k:mat("old"+k,c,.6,bump=("noise",30,.003)) for k,c in(("silver","8e9088"),("copper","8a4f30"),("pewter","62676a"),("brass","8d7334"),("black","191615"),("wood","2a1810"))}
sw=[sx+(i-2)*.37 for i in range(5)]
def foot(x,r,h): cyl_((x,sy+.03,sz+h/2),r,h,old["wood"])
# a tall thin one, a wide bowl, a tankard, the real one, and a little egg cup with a lid
foot(sw[0],.075,.05); lathe_([(0,.05),(.055,.05),(.05,.065),(.014,.09),(.012,.16),(.022,.17),(.012,.18),(.03,.20),(.055,.25),(.062,.34),(.072,.36),(.066,.36),(.055,.30),(0,.22)],old["silver"],sw[0],sy+.03,sz)
foot(sw[1],.085,.045); lathe_([(0,.045),(.07,.045),(.06,.06),(.02,.08),(.02,.12),(.06,.14),(.12,.19),(.14,.245),(.146,.25),(.138,.25),(.115,.20),(0,.155)],old["copper"],sw[1],sy+.03,sz)
lathe_([(0,0),(.085,0),(.09,.012),(.075,.03),(.072,.10),(.078,.105),(.072,.11),(.068,.21),(.074,.22),(.066,.22),(.062,.12),(0,.02)],old["pewter"],sw[2],sy+.03,sz); ears([(.068,.19),(.12,.195),(.13,.12),(.10,.05),(.07,.045)],old["pewter"],sw[2],sy+.03,sz,1,.008)
K=.86; cyl_((sw[3],sy+.03,sz+.06*K),.13*K,.12*K,old["black"],r2=.115*K); lathe_([(0,.12),(.085,.12),(.088,.135),(.04,.155),(.02,.185),(.03,.2),(.018,.215),(.022,.245),(.06,.275),(.095,.335),(.11,.42),(.122,.47),(.127,.475),(.118,.47),(.104,.42),(0,.29)],old["black"],sw[3],sy+.03,sz,K); ears([(.108,.44),(.17,.462),(.198,.39),(.15,.325),(.084,.312)],old["black"],sw[3],sy+.03,sz,K)
foot(sw[4],.07,.06); lathe_([(0,.06),(.05,.06),(.045,.075),(.014,.095),(.014,.125),(.045,.15),(.066,.20),(.062,.235),(.07,.24),(.06,.26),(.03,.285),(.01,.295),(.018,.31),(.012,.328),(0,.332)],old["brass"],sw[4],sy+.03,sz); ears([(.062,.225),(.11,.24),(.115,.18),(.07,.165),(.052,.16)],old["brass"],sw[4],sy+.03,sz,1,.006)
for x in sw: o=cube_((x,sy-.145,sz+.045),(.158,.004,.045),cream,.002); o.rotation_euler[0]=-.18    # name cards, written in the game
# rope: two posts still up, one knocked over
def post(x,y): cyl_((x,y,.5),.02,1,gold); cyl_((x,y,.015),.14,.03,gold); bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=10,radius=.038,location=(x,y,1.02)); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(gold); GR["props"].append(o)
post(-1.05,-.55); post(-1.05,1.15)   # it ends early, so that there is a straight way to the curator
M_=Matrix.Translation((1.55,-.62,.03))@Matrix.Rotation(math.radians(-24),4,"Z")@Matrix.Rotation(math.radians(88),4,"Y")
for r_,d,z in((.02,1,.5),(.14,.03,.0)): o=cyl_((0,0,0),r_,d,gold); o.matrix_world=M_@Matrix.Translation((-.10,0,z))
def rope(pts):
    c=D.curves.new("r","CURVE"); c.dimensions="3D"; c.bevel_depth=.022; c.bevel_resolution=2; sp=c.splines.new("POLY"); sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts): p.co=(*q,1)
    o=D.objects.new("r",c); bpy.context.collection.objects.link(o); c.materials.append(vel); GR["props"].append(o)
rope([(-1.05,-.55+1.7*u,.94-.30*4*u*(1-u)) for u in np.linspace(0,1,20)]); rope([(-1.05+2.75*u+.12*math.sin(u*9),-.55-.25*math.sin(u*3.1)-.1*u,max(.024,.94*(1-u*3.2)**2 if u<.31 else .024)) for u in np.linspace(0,1,40)])
# picture lamps
for x,z in((-2.55,2.78),(-4.35,2.75),(.55,2.98),(2.35,3.03),(4.25,2.87)): cyl_((x,Y1-.17,z),.022,.34,gold,(1,0,0)); cyl_((x,Y1-.08,z+.02),.008,.17,gold,(0,1,0))
# ---- light
def spot(loc,tgt,p,ang,col,soft=.05,blend=.6):
    q=D.lights.new("sp","SPOT");q.energy=p;q.spot_size=math.radians(ang);q.spot_blend=blend;q.color=lin(col)[:3];q.shadow_soft_size=soft;o=D.objects.new("sp",q);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat("-Z","Y").to_euler()
spot((cx,cy-.5,3.5),(cx,cy,.6),420,50,"ffe0ac",.06,.5)
for x in(-2.55,-4.35,.55,2.35,4.25): spot((x,Y1-.75,3.5),(x,Y1,1.9),85 if x!=2.35 else 120,66,"ffd9a0",.08,.9)
spot((sx,Y1-1.5,3.4),(sx,sy,.9),70,42,"ffe2b8",.1,.9)
def pt(loc,p,col,r=.06): q=D.lights.new("p","POINT");q.energy=p;q.color=lin(col)[:3];q.shadow_soft_size=r;o=D.objects.new("p",q);bpy.context.collection.objects.link(o);o.location=loc
pt((dx-.50,dy-.02,1.02),16,"ffd08a",.08); pt((X1-.5,.55,2.95),9,"ffb870",.05)
su=D.lights.new("m","SUN");su.energy=7;su.angle=.01;su.color=(.45,.63,1);o=D.objects.new("m",su);bpy.context.collection.objects.link(o);o.rotation_euler=Vector((1,-.10,-.62)).to_track_quat("-Z","Y").to_euler()
area((0,-3.6,4.6),(0,.6,.6),5,210,"b9cdf5"); area((-1,0,4.2),(0,.4,0),4,120,"ffe6c4")
bpy.context.view_layer.update()
if job=="look":
    cam((.2,-7.6,4.3),(.2,.75,1.0),40); render("room.png",int(A_[2]),int(A_[3]),int(A_[4])); sys.exit()
# ---- bake each group into one picture
def join(k,extra=()):
    L=GR[k]; 
    for o in L: bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.ops.object.convert(target="MESH")
    bpy.ops.object.select_all(action="DESELECT")
    for o in L:
        o.select_set(True)
        if not o.data.uv_layers: o.data.uv_layers.new(name="UVMap")
        o.data.uv_layers[0].name="UVMap"
    bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.join(); o=bpy.context.object; o.name=k; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); return o
objs={k:join(k) for k in("floor","walls","props")}
import time
for k,size in(("floor",2048),("walls",2048),("props",2048)):
    if job!="all" and k!=job: continue
    t=time.time(); o=objs[k]; me=o.data; u=me.uv_layers.new(name="bake"); me.uv_layers.active=u; me.uv_layers["UVMap"].active_render=True
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.0015,area_weight=0,correct_aspect=True,scale_to_bounds=False); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0015); bpy.ops.object.mode_set(mode="OBJECT")
    im=D.images.new("b"+k,size,size,float_buffer=True)
    for m in me.materials: n=m.node_tree.nodes.new("ShaderNodeTexImage"); n.image=im; m.node_tree.nodes.active=n
    s.cycles.samples=int(A_[2]); s.cycles.use_denoising=False; b=s.render.bake; b.use_pass_glossy=False; b.margin=6
    bpy.ops.object.bake(type="COMBINED",margin=6); im.filepath_raw=os.path.abspath(f"bake_{k}.exr"); im.file_format="OPEN_EXR"; im.save(); print("BAKED",k,round(time.time()-t))
    # keep only what the game needs
    np.savez(f"bake_{k}.npz",co=np.array([q.co for q in me.vertices]),uv=np.array([q.uv for q in me.uv_layers["bake"].data]),li=np.array([l.vertex_index for l in me.loops]),pt=np.array([(p.loop_start,p.loop_total) for p in me.polygons]))
