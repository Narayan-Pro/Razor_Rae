from scene import *
import random
mode=sys.argv[1]; W,H,N=map(int,sys.argv[2:5]); s=reset(); A=lambda f:D.images.load(__import__("os").path.abspath(f))
def tex(name,img,rough=.5,scale=1,tint=None,coat=0,rot=0,emit=0):
    m=D.materials.new(name); m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=n["Principled BSDF"]; t=n.new("ShaderNodeTexCoord");g=n.new("ShaderNodeMapping");i=n.new("ShaderNodeTexImage");i.image=A(img);g.inputs["Scale"].default_value=(scale,)*3;g.inputs["Rotation"].default_value[2]=rot
    l.new(t.outputs["UV"],g.inputs[0]);l.new(g.outputs[0],i.inputs[0]);o=i.outputs[0]
    if tint: x=n.new("ShaderNodeMix");x.data_type="RGBA";x.blend_type="MULTIPLY";x.inputs[0].default_value=1;x.inputs[7].default_value=lin(tint);l.new(o,x.inputs[6]);o=x.outputs[2]
    l.new(o,b.inputs["Base Color"]);b.inputs["Roughness"].default_value=rough;b.inputs["Coat Weight"].default_value=coat;return m
def cube(c,h,m,bev=.008):
    bpy.ops.mesh.primitive_cube_add(size=2,location=c);o=bpy.context.object;o.scale=h;bpy.ops.object.transform_apply(location=False,scale=True)
    if bev: b=o.modifiers.new("b","BEVEL");b.width=min(bev,min(h)*.9);b.segments=3
    o.data.materials.append(m);return o
def cyl(c,r,d,m,axis=(0,0,1),r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=64,radius1=r,radius2=r if r2 is None else r2,depth=d);o=bpy.context.object;o.data.materials.append(m);bpy.ops.object.shade_auto_smooth();o.matrix_world=Matrix.Translation(c)@Vector((0,0,1)).rotation_difference(Vector(axis)).to_matrix().to_4x4();return o
def plane(c,sx,sy,m):
    bpy.ops.mesh.primitive_plane_add(size=1,location=c);o=bpy.context.object;o.scale=(sx,sy,1);bpy.ops.object.transform_apply(location=False,scale=True);o.data.materials.append(m);return o
if mode=="bowl":
    n=s.world.node_tree.nodes;l=s.world.node_tree.links;e=n.new("ShaderNodeTexEnvironment");e.image=A("as/field.hdr");g=n.new("ShaderNodeMapping");t=n.new("ShaderNodeTexCoord");l.new(t.outputs["Generated"],g.inputs[0]);l.new(g.outputs[0],e.inputs[0]);l.new(e.outputs[0],n["Background"].inputs[0]);g.inputs["Rotation"].default_value[2]=math.radians(float(sys.argv[6]) if len(sys.argv)>6 else 150);n["Background"].inputs[1].default_value=.8
    # ground: mown stripes and a worn pitch
    m=D.materials.new("turf");m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;t=n.new("ShaderNodeTexCoord");w=n.new("ShaderNodeTexWave");w.wave_profile="SIN";w.inputs["Scale"].default_value=.17;w.bands_direction="Y";r=n.new("ShaderNodeValToRGB");r.color_ramp.elements[0].color=lin("4b7a30");r.color_ramp.elements[1].color=lin("63913f");r.color_ramp.elements[0].position=.45;r.color_ramp.elements[1].position=.55
    l.new(t.outputs["Object"],w.inputs[0]);l.new(w.outputs[1],r.inputs[0]);l.new(r.outputs[0],n["Principled BSDF"].inputs[0]);n["Principled BSDF"].inputs["Roughness"].default_value=.9
    plane((0,0,0),120,120,m)
    p=plane((0,-8,.006),3.05,22,mat("pitch","c9ac78",.95,bump=("noise",26,.006)));wm=mat("chalk","ffffff",.9)
    plane((0,.55,.010),3.0,.05,wm);plane((0,-.72,.010),3.3,.05,wm)
    sm=mat("stump","e0b777",.4,coat=.4)
    for x in(-.115,0,.115): cyl((x+.95,.55,.36),.019,.72,sm)
    for x in(-.057,.057): cyl((x+.95,.55,.73),.012,.11,sm,(1,0,0))
    gm=mat("blade","5d8c39",.7);V=[(-.004,0,0),(.004,0,0),(.0028,.006,.03),(-.0028,.006,.03),(0,.02,.055)];me=D.meshes.new("bl");me.from_pydata(V,[],[(0,1,2,3),(3,2,4)]);me.materials.append(gm);R=random.Random(4)
    tufts=[]
    for k in range(6):
        vs=[];fs=[]
        for _ in range(420):
            a=R.random()*6.28;q=R.uniform(.7,1.3);cx,cy=R.uniform(-.25,.25),R.uniform(-.25,.25);b0=len(vs);vs+=[(cx+(x*math.cos(a)-y*math.sin(a)),cy+(x*math.sin(a)+y*math.cos(a)),z*q*.8) for x,y,z in V];fs+=[(b0,b0+1,b0+2,b0+3),(b0+3,b0+2,b0+4)]
        q=D.meshes.new("tf");q.from_pydata(vs,[],fs);q.materials.append(gm);tufts.append(q)
    for i in range(-28,29):
        for j in range(-12,60):
            x,y=i*.5,j*.5
            if abs(x)<1.7 and y<3.1: continue
            o=D.objects.new("t",R.choice(tufts));o.location=(x+(.05 if x>0 else -.05),y,0);o.rotation_euler[2]=R.choice((0,1,2,3))*math.pi/2;bpy.context.collection.objects.link(o)
    bpy.ops.mesh.primitive_torus_add(major_radius=30,minor_radius=.07,major_segments=200,location=(0,0,.06));bpy.context.object.data.materials.append(wm)
    L=[o.location for o in D.objects if o.name.startswith("t.") or o.name=="t"];print("TUFTS",len(L),sum(q.x<0 for q in L),min(q.x for q in L))
    rae("bowl");su=D.lights.new("s","SUN");su.energy=2.6;su.angle=.02;su.color=(1,.88,.7);o=D.objects.new("s",su);bpy.context.collection.objects.link(o);o.rotation_euler=(math.radians(52),0,math.radians(-48))
    cam((-1.55,-3.7,.38),(.03,-.1,1.28),42,2.6);s.view_settings.exposure=-.15
else:
    bg("1a2a44",.25);wood=tex("parq","as/herringbone_parquet.jpg",.28,3.2,"d8a878",coat=.3);dw=mat("mahog","4a2415",.3,coat=.5,bump=("noise",9,.002));wall=mat("wall","1f5a4c",.8,bump=("noise",40,.0015));gold=mat("gold","d9a441",.25,metal=1);vel=mat("velvet","5a0c18",.95,sheen=.12)
    plane((0,0,0),12,12,wood);by=1.7
    cube((0,by+.05,2),(6,.05,2.2),wall,0);cube((0,by-.03,.48),(6,.03,.48),dw,0);cube((0,by-.05,.98),(6,.05,.03),dw);cube((0,by-.04,.07),(6,.045,.07),dw)
    for k in range(-7,8): cube((k*.62,by-.065,.52),(.235,.012,.3),dw,.012)
    def frame(x,z,w,h,img):
        o=cube((x,by-.03,z),(w+.05,.03,h+.05),gold,.02);bpy.ops.mesh.primitive_plane_add(size=1,location=(x,by-.066,z),rotation=(math.pi/2,0,0));q=bpy.context.object;q.scale=(w*2,h*2,1);q.data.materials.append(tex("pic"+img+str(x),img,.35))
    frame(-1.95,1.95,.42,.55,"../style/up/evening-c.jpg");frame(.62,2.02,.62,.40,"as/pic1.jpg");frame(2.55,1.95,.36,.48,"../style/up/evening-b.jpg")
    # crossed bats
    bm=mat("willow","d8b378",.4,coat=.3);gr=mat("grip","8e1418",.8)
    for sg in(-1,1):
        o=cube((-.72,by-.05-(.02*sg),1.95),(.055,.018,.29),bm,.012);h=cyl((0,0,0),.017,.3,gr);R_=Matrix.Translation((-.72,by-.06-.025*sg,2.0))@Matrix.Rotation(sg*.6,4,"Y");o.matrix_world=R_@Matrix.Translation((0,0,-.12));h.matrix_world=R_@Matrix.Translation((0,0,.31))
    # plinth, cushion, open glass case
    px,py=1.25,-.05;cube((px,py,.06),(.36,.36,.06),dw,.02);cube((px,py,.52),(.29,.29,.42),dw,.015);cube((px,py,.97),(.35,.35,.035),dw,.015)
    bpy.ops.mesh.primitive_cube_add(size=1,location=(px,py,1.055));o=bpy.context.object;o.scale=(.56,.56,.10);q=o.modifiers.new("s","SUBSURF");q.levels=q.render_levels=4;o.data.materials.append(vel);bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_torus_add(major_radius=.10,minor_radius=.0045,location=(px,py,1.0885));bpy.context.object.data.materials.append(mat("dust","b99a63",.9))
    gl=D.materials.new("glass");gl.use_nodes=True;b=gl.node_tree.nodes["Principled BSDF"];b.inputs["Transmission Weight"].default_value=1;b.inputs["Roughness"].default_value=0;b.inputs["IOR"].default_value=1.12
    def pane(c,h,rz=0): o=cube(c,h,gl,.002);o.rotation_euler[2]=rz;return o
    t=.004;pane((px,py+.31,1.36),(.31,t,.35));pane((px+.31,py,1.36),(t,.31,.35));pane((px-.31,py,1.36),(t,.31,.35))
    a=math.radians(-62);pane((px+.31+.31*-math.cos(a),py-.31+.31*-math.sin(a)*-1*1,1.36),(.31,t,.35),0).rotation_euler[2]=-a if 0 else a
    for x in(-1,1):
        for y in(-1,1): cube((px+x*.31,py+y*.31,1.36),(.009,.009,.355),gold,.003)
    for y in(-1,1): cube((px,py+y*.31,1.715),(.318,.010,.010),gold,.003)
    for x in(-1,1): cube((px+x*.31,py,1.715),(.010,.318,.010),gold,.003)
    cube((px,py-.293,.72),(.19,.006,.07),mat("plaque","e3b45a",.45),.004);bpy.ops.object.text_add(location=(px,py-.3015,.697),rotation=(math.pi/2,0,0));o=bpy.context.object;o.data.body="THE CUP";o.data.size=.088;o.data.align_x="CENTER";o.data.extrude=.001;o.data.materials.append(mat("ink","1c120a",.6))
    # muddy boot prints leading away
    mud=mat("mud","2a1a0e",.8);R=random.Random(2)
    for k in range(7):
        x=.62-k*.30;y=-.62-k*.10+(.10 if k%2 else -.10)
        if k==0: x,y=.75,-.42
        yaw=math.radians(-72)
        for dy,rx,ry in((.075,.045,.075),(-.065,.037,.045)):
            bpy.ops.mesh.primitive_circle_add(vertices=28,radius=1,fill_type="NGON");o=bpy.context.object;o.data.materials.append(mud);o.matrix_world=Matrix.Translation((x,y,.004))@Matrix.Rotation(yaw+math.pi,4,"Z")@Matrix.Translation((0,dy,0))@Matrix.Diagonal((rx,ry,1,1))
            for v_ in o.data.vertices: v_.co*=R.uniform(.9,1.06)
    # rope barrier
    for x in(-2.7,-1.5): cyl((x,.75,.5),.018,1,gold);cyl((x,.75,.015),.13,.03,gold);usphere(.035,gold,Matrix.Translation((x,.75,1.02)))
    c=D.curves.new("r","CURVE");c.dimensions="3D";c.bevel_depth=.022;sp=c.splines.new("POLY");sp.points.add(24)
    for i,p in enumerate(sp.points): u=i/24;p.co=(-2.7+1.2*u,.75,.95-.28*4*u*(1-u),1)
    o=D.objects.new("r",c);bpy.context.collection.objects.link(o);c.materials.append(vel)
    root=Matrix.Translation((-.12,.12,0))@Matrix.Rotation(math.radians(47),4,"Z");info=rae("sleuth",root)
    brass=mat("brass","c98f35",.22,metal=1);hw=mat("handle","3a1a0f",.3,coat=.6)
    G=root@info["handR"]@Matrix.Translation((0,-.036,.088));B=G@Matrix.Rotation(math.radians(90),4,"Y")
    h=cyl((0,0,0),.0145,.15,hw);h.matrix_world=B;h=cyl((0,0,0),.017,.02,brass);h.matrix_world=B@Matrix.Translation((0,0,.08))
    L=B@Matrix.Translation((0,0,.158))@Matrix.Rotation(math.radians(90),4,"X")@Matrix.Rotation(math.radians(-12),4,"Y")
    bpy.ops.mesh.primitive_torus_add(major_radius=.071,minor_radius=.0085,major_segments=80);o=bpy.context.object;o.data.materials.append(brass);bpy.ops.object.shade_smooth();o.matrix_world=L
    lg=D.materials.new("lens");lg.use_nodes=True;b=lg.node_tree.nodes["Principled BSDF"];b.inputs["Transmission Weight"].default_value=1;b.inputs["Roughness"].default_value=0;b.inputs["IOR"].default_value=1.45
    usphere(1,lg,L@Matrix.Diagonal((.069,.069,.013,1)),96)
    T=root@info["handL"]@Matrix.Translation((0,-.036,.088))@Matrix.Rotation(math.radians(-90),4,"Y");blk=mat("torch","20262b",.35,metal=.6)
    h=cyl((0,0,0),.021,.2,blk);h.matrix_world=T@Matrix.Translation((0,0,.02));h=cyl((0,0,0),.022,.05,blk,r2=.036);h.matrix_world=T@Matrix.Translation((0,0,.145));h=cyl((0,0,0),.031,.004,mat("bulb","ffe9b0",emit=14));h.matrix_world=T@Matrix.Translation((0,0,.1715))
    tl=(T@Matrix.Translation((0,0,.20))).to_translation()
    def spot(loc,tgt,p,ang,col,soft=.02,blend=.35):
        q=D.lights.new("sp","SPOT");q.energy=p;q.spot_size=math.radians(ang);q.spot_blend=blend;q.color=lin(col)[:3];q.shadow_soft_size=soft;o=D.objects.new("sp",q);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat("-Z","Y").to_euler()
    spot(tl,(.72,-.45,.0),60,52,"ffe0a0")
    spot((px,py-.25,3.6),(px,py,1.0),85,26,"ffe3b5",.05,.5)
    for x in(-1.95,.62,2.55): spot((x,by-.6,3.0),(x,by,1.9),26,60,"ffd59a",.05,.8)
    # moonlight through a window grid out of frame on the left
    for i in range(3):
        for j in range(3): pass
    cube((-4.2,-1.6+0,1.0),(.02,2.2,.6),wall,0)
    for y in(-2.05,-1.35,-.65,.05): cube((-4.2,y,2.4),(.02,.05,1),dw,0)
    for z in(1.6,2.25,2.9): cube((-4.2,-1,z),(.02,1.3,.05),dw,0)
    su=D.lights.new("m","SUN");su.energy=5;su.angle=.012;su.color=(.42,.6,1);o=D.objects.new("m",su);bpy.context.collection.objects.link(o);o.rotation_euler=(Vector((.2,.6,.9))-Vector((-4.2,-1.4,3.1))).to_track_quat("-Z","Y").to_euler()
    area((-2.2,-3.2,2.6),(-.1,0,1.4),1.6,62,"a9c4ff");area((.9,-2.2,2.3),(-.1,0,1.6),.8,42,"ffd9a8");area((-1.4,1.3,2.9),(-.1,.1,1.6),.7,55,"9fc0ff")
    spot((px-.4,-2.4,1.7),(px,py,.7),24,26,"ffd9a8",.1,.8);cam((-.2,-5.3,1.62),(.36,0,1.06),45,3.5);s.view_settings.exposure=.25
render(sys.argv[5],W,H,N)
