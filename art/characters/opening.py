# Draws the pictures for the opening: the empty stadium, the cup, Rae, the visitor, the empty case and the five suspects.
# Then the ones for the ending: the buyer at the door, the owner accused, the owner caught, the owner walking free, and the final.
# python opening.py ground|rae|cup|visitor|empty|five|buyer|accused|caught|free|final wide|tall height samples   ->   op_<name>_<shape>.png and its depth, opd_...png
import sys,os,traceback
A_=sys.argv[:]; name,shape,HH,NN=A_[1],A_[2],int(A_[3]),int(A_[4]); TALL=shape=="tall"
FILES=os.environ.get("FILES","../../src/games/museum/files/"); import json
OUTSIDE=("ground","rae","free","final","home")+tuple("rae-"+k for k in("think","cheer","proud","oops")); HOME=("home","watch","shirts","cups","coins","board","wall","rae-think","rae-cheer","rae-proud","rae-oops")   # HOME is the front page: Rae by the empty plinth, and a picture for each quick game. rae-... is Rae alone, to stand beside those games
if name in OUTSIDE:
    from scene import *
    s=reset(); s.cycles.transparent_max_bounces=24
    src=open("render_places.py").read(); a=src.index("def tex("); exec(src[a:src.index('if mode=="bowl"')].replace("A(img)","D.images.load(os.path.abspath(img))"))
else:
    sys.argv=["x","look"]; src=open("dressing.py" if name=="shirts" else "room.py").read(); src=src[:src.index('if job=="look"')]; exec(src)
import random
PARTS={"skin":(.5,.5),"outfit":(.92,1),"shoes":(.5,0),"eyes":(.12,0),"teeth":(.35,0),"brows":(.8,0),"lashes":(.8,0),"hair":(.75,0),"beard":(.75,0),"band":(.95,1)}
def lights(k,keep=lambda o:False):
    for o in D.objects:
        if o.type=="LIGHT" and not keep(o): o.data.energy*=k
def spot(loc,tgt,p,ang,col,soft=.05,blend=.6):
    q=D.lights.new("sp","SPOT");q.energy=p;q.spot_size=math.radians(ang);q.spot_blend=blend;q.color=lin(col)[:3];q.shadow_soft_size=soft;o=D.objects.new("sp",q);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat("-Z","Y").to_euler();return o
def person(who,clip,t,loc,turn,face=None,shadow=False):
    """One of the game's people, in one of their own poses. turn is in degrees, 0 looks at the camera."""
    before=set(D.objects); bpy.ops.import_scene.gltf(filepath=FILES+who+".glb"); new=[o for o in D.objects if o not in before]
    rig=next(o for o in new if o.type=="ARMATURE"); act=next(a for a in D.actions if a.name.split("_")[0].split(".")[0]==clip and a.name not in USED)
    for a in D.actions: USED.add(a.name)
    rig.animation_data_create(); [rig.animation_data.nla_tracks.remove(x) for x in list(rig.animation_data.nla_tracks)]; rig.animation_data.action=act; rig.animation_data.action_slot=act.slots[0]
    FRAMES.append((rig,act,t))
    top=[o for o in new if o.parent is None or o.parent not in new]; e=D.objects.new(who,None); bpy.context.collection.objects.link(e)
    for o in top: o.parent=e
    e.location=loc; e.rotation_euler[2]=math.radians(turn)
    for o in new:
        if o.type!="MESH": continue
        part=o.name.split(".")[0]; o.data.materials.clear()
        if part not in PARTS and part not in("glasses","headset"): bpy.data.objects.remove(o); continue
        if part in("glasses","headset"): o.data.materials.append(mat(part,"4a3a28" if part=="glasses" else "1b1d20",.4,metal=.7 if part=="glasses" else 0)); continue
        pic=next((p for d in(who,"rae","captain") for x in("webp","jpg") for p in[f"{FILES}{d}/{'whites' if part=='outfit' and d=='rae' else part}.{x}"] if os.path.exists(p)),None); rough,bump=PARTS[part]
        m=D.materials.new(who+part); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n["Principled BSDF"]; b.inputs["Roughness"].default_value=rough; i=n.new("ShaderNodeTexImage"); i.image=D.images.load(os.path.abspath(pic)); i.image.alpha_mode="CHANNEL_PACKED"; c=i.outputs[0]
        l.new(c,b.inputs["Base Color"])
        if part in("brows","lashes","eyes","beard"): l.new(i.outputs[1],b.inputs["Alpha"])
        if part=="hair": b.inputs["Specular IOR Level"].default_value=.12; q=n.new("ShaderNodeMapRange"); q.interpolation_type="SMOOTHSTEP"; q.inputs[1].default_value=.25; q.inputs[2].default_value=.95; l.new(i.outputs[1],q.inputs[0]); l.new(q.outputs[0],b.inputs["Alpha"])
        nm=pic.rsplit(".",1)[0]+"_n.jpg"
        if bump and os.path.exists(nm): j=n.new("ShaderNodeTexImage"); j.image=D.images.load(os.path.abspath(nm)); j.image.colorspace_settings.name="Non-Color"; k=n.new("ShaderNodeNormalMap"); k.inputs[0].default_value=bump*.8; l.new(j.outputs[0],k.inputs[1]); l.new(k.outputs[0],b.inputs["Normal"])
        o.data.materials.append(m)
        if o.data.shape_keys: 
            if o.data.shape_keys.animation_data: o.data.shape_keys.animation_data_clear()
            for k,v in(face or {}).items():
                if k in o.data.shape_keys.key_blocks: o.data.shape_keys.key_blocks[k].value=v
    return e
USED=set(); FRAMES=[]; HAIR={"curator":("4d4a47","a9a49d"),"captain":("070605","1c1512"),"groundsman":("1a1715","5a534d"),"commentator":("140e0a","3d2c20")}
def grow():
    # real hairs over the painted ones, so that nobody seems to wear a cap
    dg=bpy.context.evaluated_depsgraph_get()
    for o in [o for o in D.objects if o.type=="MESH" and o.name.split(".")[0]=="hair"]:
        who=o.data.materials[0].name[:-4]
        if who not in HAIR: continue
        e=o.evaluated_get(dg); me=e.to_mesh(); me.calc_loop_triangles(); V=np.empty(len(me.vertices)*3); me.vertices.foreach_get("co",V); W=np.array(o.matrix_world); V=V.reshape(-1,3)@W[:3,:3].T+W[:3,3]
        T=np.empty(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get("vertices",T); T=T.reshape(-1,3); c=(V.min(0)+V.max(0))/2; c[2]-=.02; P,N,_=sample(V,T,np.ones(len(V)),42000,5); N=np.where(((P-c)*N).sum(1)[:,None]<0,-N,N); out=P-c; out/=np.linalg.norm(out,axis=1)[:,None]; N=N*.5+out*.5; N/=np.linalg.norm(N,axis=1)[:,None]
        rg=o; 
        while rg.parent: rg=rg.parent
        back=np.array(rg.matrix_world.to_3x3()@Vector((0,1,0))); f=((P-c)@back)/.1; up=(P[:,2]-c[2])/.1; R=np.random.RandomState(7)
        flow=back[None]*np.clip(.55+.5*up,0,1)[:,None]+np.array([0,0,1])[None]*(np.clip(-f,0,1)*.8-np.clip(1-up,0,1)*.9)[:,None]+R.normal(size=P.shape)*.12; flow-=N*((flow*N).sum(1)[:,None])*.92; flow/=np.linalg.norm(flow,axis=1)[:,None]
        L=np.where(up>.35,R.uniform(.010,.019,len(P)),R.uniform(.004,.008,len(P)))
        strands("grown"+who,P,N,L,.000075,hairmat("grown"+who,*HAIR[who]) if who!="nobody" else None,Matrix(),flow,3,5,.22,.12)
        # fine short hairs on the skin along the hairline, fewer the further they are from the hair
        from mathutils.kdtree import KDTree
        kd=KDTree(len(P)); [kd.insert(p,i) for i,p in enumerate(P)]; kd.balance()
        for b in [b for b in D.objects if b.type=="MESH" and b.data.materials and b.data.materials[0] and b.data.materials[0].name==who+"skin"]:
            be=b.evaluated_get(dg); bm=be.to_mesh(); bm.calc_loop_triangles(); V2=np.empty(len(bm.vertices)*3); bm.vertices.foreach_get("co",V2); W=np.array(b.matrix_world); V2=V2.reshape(-1,3)@W[:3,:3].T+W[:3,3]
            T2=np.empty(len(bm.loop_triangles)*3,int); bm.loop_triangles.foreach_get("vertices",T2); T2=T2.reshape(-1,3); T2=T2[(np.linalg.norm(V2[T2[:,0]]-c,axis=1)<.2)&(V2[T2[:,0],2]>c[2]-.03)]
            if not len(T2): continue
            Q,M2,_=sample(V2,T2,np.ones(len(V2)),60000,11); M2=np.where(((Q-c)*M2).sum(1)[:,None]<0,-M2,M2); far=np.array([kd.find(q)[2] for q in Q]); keep=R.rand(len(Q))<np.clip(1-far/.013,0,1)**1.3; Q,M2=Q[keep],M2[keep]
            if len(Q): print("hairline",who,len(Q)); fl=back[None]*.5+np.array([0,0,.8])[None]+R.normal(size=Q.shape)*.25; strands("line"+who,Q,M2,R.uniform(.004,.009,len(Q)),.00006,D.materials["grown"+who],Matrix(),fl,4,4,.25,.2)
            be.to_mesh_clear()
        e.to_mesh_clear()
def board():
    ink=mat("boardink","f3d48a",.6)
    def words(t,x,z,size,al="CENTER"): bpy.ops.object.text_add(location=(x,Y1-.045,z),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.data.body=t; o.data.size=size; o.data.align_x=al; o.data.materials.append(ink)
    if name!="five": bpy.ops.object.text_add(location=(cx,cy-.3245,.672),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.data.body="The Cup"; o.data.size=.066; o.data.align_x="CENTER"; o.data.materials.append(mat("engraved","2a1406",.6))
    words("IPL winners",2.35,2.68,.18)
    for i in range(9): words(str(i+1),1.80,2.50-i*.135,.09,"RIGHT"); cube((2.36,Y1-.042,2.53-i*.135),(.46,.002,.012),mat("boardline","8a6430",.7),0)
def freeze():
    # everyone holds their own moment, so shift each recording to the same frame
    for rig,act,t in FRAMES:
        f=act.frame_range[0]+(act.frame_range[1]-act.frame_range[0])*t; tr=rig.animation_data.nla_tracks.new(); st=tr.strips.new("p",100,act); st.action_slot=act.slots[0]; st.action_frame_start=f; st.action_frame_end=f+.5; st.frame_start=100; st.frame_end=101; rig.animation_data.action=None
    s.frame_set(100); bpy.context.view_layer.update()
    if name!="visitor": grow()
def lathe(outline,m,loc):
    import bmesh; n=64; V=[]; F=[]
    for r,h in outline: V+=[(loc[0]+r*math.cos(a),loc[1]+r*math.sin(a),loc[2]+h) for a in np.linspace(0,2*math.pi,n,endpoint=False)]
    for i in range(len(outline)-1): F+=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for j in range(n)]
    me=D.meshes.new("cup"); me.from_pydata(V,[],F); me.shade_smooth(); me.materials.append(m); o=D.objects.new("cup",me); bpy.context.collection.objects.link(o); return o
def cup(x,y,z):
    g=mat("cupgold","ffcf62",.24,metal=1); lathe([(0,.12),(.085,.12),(.088,.135),(.04,.155),(.02,.185),(.03,.2),(.018,.215),(.022,.245),(.06,.275),(.095,.335),(.11,.42),(.122,.47),(.127,.475),(.118,.47),(.104,.42),(0,.29)],g,(x,y,z))
    for w in(-1,1):
        c=D.curves.new("h","CURVE"); c.dimensions="3D"; c.bevel_depth=.009; c.bevel_resolution=5; sp=c.splines.new("NURBS"); P=[(.108,.44),(.17,.462),(.198,.39),(.15,.325),(.084,.312)]; sp.points.add(4); sp.use_endpoint_u=True; sp.order_u=3
        for p,(r,h) in zip(sp.points,P): p.co=(x+w*r,y,z+h,1)
        o=D.objects.new("h",c); bpy.context.collection.objects.link(o); c.materials.append(g)
    cyl((x,y,z+.06),.13,.12,mat("cupbase","24130b",.3),r2=.115)
    for h in(.03,.06,.09): cyl((x,y,z+h),.1285-h*.11,.018,g,r2=.1275-h*.11)
def case(door=None):
    gl=D.materials.new("glass"); gl.use_nodes=True; n=gl.node_tree.nodes; l=gl.node_tree.links; t=n.new("ShaderNodeBsdfTransparent"); gs=n.new("ShaderNodeBsdfGlossy"); gs.inputs["Roughness"].default_value=.02; f=n.new("ShaderNodeFresnel"); f.inputs[0].default_value=1.35; x=n.new("ShaderNodeMixShader"); mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=.22; l.new(f.outputs[0],mu.inputs[0]); l.new(mu.outputs[0],x.inputs[0]); l.new(t.outputs[0],x.inputs[1]); l.new(gs.outputs[0],x.inputs[2]); l.new(x.outputs[0],n["Material Output"].inputs[0])
    hf,z0,z1=.32,1.01,1.80; m=(z0+z1)/2; h=(z1-z0)/2
    P=[((cx,cy+hf,m),(hf,.002,h),0),((cx-hf,cy,m),(.002,hf,h),0),((cx+hf,cy,m),(.002,hf,h),0),((cx,cy,z1),(hf,hf,.002),0)]
    if door is None: P.append(((cx,cy-hf,m),(hf,.002,h),0))
    else: a=math.radians(door); P.append(((cx-hf+math.cos(a)*hf,cy-hf-math.sin(a)*hf,m),(hf,.002,h),-a))
    for c,q,r in P: o=cube(c,q,gl,0); o.rotation_euler[2]=r; o.name="glass"
    for a in(-1,1):
        for b in(-1,1): cube((cx+a*hf,cy+b*hf,m),(.008,.008,h),gold,.002)
        cube((cx,cy+a*hf,z1),(hf,.009,.009),gold,.002); cube((cx+a*hf,cy,z1),(.009,hf,.009),gold,.002)
def gone(name): [D.objects.remove(o) for o in list(D.objects) if any(m and m.name==name for m in(getattr(o.data,"materials",None) or []))]
def tidy():
    gone("dust"); gone("mud")
    for o in list(D.objects):
        if o.type=="CURVE" and o.name.startswith("r"):
            if max(p.co.x for q in o.data.splines for p in q.points)>0: D.objects.remove(o)
        elif o.type=="MESH" and o.data.materials and o.data.materials[0] and o.data.materials[0].name=="gold" and (o.matrix_world.translation-Vector((1.9,-.75,.05))).length<.8 and o.matrix_world.translation.z<.3: D.objects.remove(o)
def view(loc,tgt,lens,fstop=None):
    cam(loc,tgt,lens,fstop); c=s.camera.data; c.sensor_fit="VERTICAL"; c.sensor_height=24
def stadium():
    R=random.Random(3); bg("0b1730",.55)
    w=s.world.node_tree; n=w.nodes; l=w.links; t=n.new("ShaderNodeTexCoord"); x=n.new("ShaderNodeSeparateXYZ"); r=n.new("ShaderNodeValToRGB"); e=r.color_ramp.elements; e[0].color=lin("35507c"); e[1].position=.55; e[1].color=lin("060b18"); l.new(t.outputs["Generated"],x.inputs[0]); l.new(x.outputs[2],r.inputs[0]); l.new(r.outputs[0],n["Background"].inputs[0])
    m=D.materials.new("turf"); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; t=n.new("ShaderNodeTexCoord"); w=n.new("ShaderNodeTexWave"); w.inputs["Scale"].default_value=.055; w.bands_direction="Y"; r=n.new("ShaderNodeValToRGB"); r.color_ramp.interpolation="EASE"; e=r.color_ramp.elements; e[0].color=lin("3f7a2c"); e[1].color=lin("5c9a3d"); e[0].position=.42; e[1].position=.58
    f=n.new("ShaderNodeTexNoise"); f.inputs["Scale"].default_value=3; f.inputs["Detail"].default_value=12; mx=n.new("ShaderNodeMix"); mx.data_type="RGBA"; mx.blend_type="OVERLAY"; mx.inputs[0].default_value=.45; l.new(t.outputs["Object"],f.inputs[0]); l.new(t.outputs["Object"],w.inputs[0]); l.new(w.outputs[1],r.inputs[0]); l.new(r.outputs[0],mx.inputs[6]); l.new(f.outputs[0],mx.inputs[7]); l.new(mx.outputs[2],n["Principled BSDF"].inputs[0]); n["Principled BSDF"].inputs["Roughness"].default_value=.95
    plane((0,0,0),190,190,m); plane((0,0,.01),3.05,20.1,mat("pitch","c9ac78",.95,bump=("noise",26,.006))); wh=mat("chalk","ffffff",.9)
    for sg in(-1,1):
        plane((0,sg*8.84,.02),3.6,.07,wh); plane((0,sg*10.06,.02),2.64,.07,wh)
        for q in(-.115,0,.115): cyl((q,sg*10.06,.36),.022,.72,mat("stump","f0cf92",.4))
    bpy.ops.mesh.primitive_torus_add(major_radius=66,minor_radius=.16,major_segments=220,location=(0,0,.1)); bpy.context.object.data.materials.append(wh)
    # two decks of seats, row by row, with stairs between the blocks
    seat=[mat("seatA","1f6a63",.55),mat("seatB","c9953b",.55),mat("seatC","23486b",.55)]; con=mat("concr","50555c",.9); B=[[],[],[]]; NS=360
    def rows(r0,z0,k,dr,dz):
        V=[];F=[]
        for i in range(k):
            r1=r0+i*dr; z=z0+i*dz; a_=np.linspace(0,2*math.pi,181)[:-1]; b0=len(V)
            for rr,zz in((r1,z-dz),(r1,z),(r1+dr,z)): V+=[(rr*math.cos(a),rr*math.sin(a),zz) for a in a_]
            for q in range(2): F+=[(b0+q*180+j,b0+q*180+(j+1)%180,b0+q*180+180+(j+1)%180,b0+q*180+180+j) for j in range(180)]
            for j in range(NS):
                if j%15==0: continue
                a=j/NS*2*math.pi; blk=j//15; B[1 if blk%6==2 and i%k>k*.35 else 2 if blk%3==1 else 0].append((r1+dr*.55,a,z,r1*math.pi/NS*.80))
        me=D.meshes.new("deck"); me.from_pydata(V,[],F); me.materials.append(con); bpy.context.collection.objects.link(D.objects.new("deck",me))
    rows(72,1.6,17,.95,.55); rows(86,14.5,19,.95,.72)
    if name in("free","final","home"): crowd([p for L in B for p in L],R)
    for q,L in enumerate(B):
        V=[];F=[]
        for r1,a,z,hw in L:
            c,sn=math.cos(a),math.sin(a); b0=len(V)
            for dr_,dz_ in((-.26,.42),(.20,.42),(.32,.95)): V+=[((r1+dr_)*c-u*hw*sn,(r1+dr_)*sn+u*hw*c,z+dz_) for u in(-1,1)]
            F+=[(b0,b0+1,b0+3,b0+2),(b0+2,b0+3,b0+5,b0+4)]
        me=D.meshes.new("seats"); me.from_pydata(V,[],F); me.materials.append(seat[q]); bpy.context.collection.objects.link(D.objects.new("seats",me))
    def ring(P,m,seg=120):
        V=[];F=[]; k=len(P)
        for r1,z in P: V+=[(r1*math.cos(a),r1*math.sin(a),z) for a in np.linspace(0,2*math.pi,seg,endpoint=False)]
        for q in range(k-1): F+=[(q*seg+j,q*seg+(j+1)%seg,q*seg+seg+(j+1)%seg,q*seg+seg+j) for j in range(seg)]
        me=D.meshes.new("ring"); me.from_pydata(V,[],F); me.materials.append(m); bpy.context.collection.objects.link(D.objects.new("ring",me))
    ring([(71,0),(71,1.25),(71.4,1.25)],mat("hoard","12353a",.6)); ring([(85.6,11.2),(85.6,14.4),(86.2,14.4)],mat("fascia","d9d2bf",.6)); ring([(85.55,12.4),(85.55,12.75)],mat("strip","ffd890",1,emit=5)); ring([(103,8),(105,30)],con)
    ring([(88,31.5),(106,33.5),(106,34.3),(88,32.0),(88,31.5)],mat("roof","d5d9dc",.5)); 
    for j in range(40): a=j/40*2*math.pi+.04; c_,s_=math.cos(a),math.sin(a); cyl((101*c_,101*s_,31),.22,7,mat("post","9aa2a8",.5))
    # four floodlight towers
    lamp=mat("lamp","fff6dc",1,emit=60); st=mat("tower","5d666e",.5)
    for a in(48,132,228,312):
        c_,s_=math.cos(math.radians(a)),math.sin(math.radians(a)); q=Vector((112*c_,112*s_,58)); cyl((q.x,q.y,28),1.1,58,st,r2=.6); M=Matrix.Translation(q)@(Vector((0,0,0))-q).to_track_quat("Y","Z").to_matrix().to_4x4()
        o=cube((0,0,0),(8.4,.3,4.4),st,0); o.matrix_world=M
        for i in range(8):
            for j in range(4): o=cube((0,0,0),(.78,.12,.78),lamp,0); o.matrix_world=M@Matrix.Translation(((i-3.5)*2.05,.45,(j-1.5)*2.1))
        spot(q+Vector((-2*c_,-2*s_,0)),(0,0,0),470000,75,"f4f3ff",3,.5)
    global gold
def crowd(seats,R):
    """Somebody in nearly every seat, in all the colours that people wear."""
    P=[mat("shirt"+c,c,.9) for c in("d8d2c4","c9953b","b23a2c","23486b","1f6a63","e6b24a","4a4f58","8e2f4a","efece4")]; S=[mat("face"+c,c,.8) for c in("6b4630","8d5f43","a87556")]; M=[([],[]) for _ in P+S]
    def box(k,o,u,v,w,z0,z1):
        V,F=M[k]; b=len(V); V+=[(o[0]+a*u[0]*w+c*v[0]*w*.7,o[1]+a*u[1]*w+c*v[1]*w*.7,z) for z in(z0,z1) for a,c in((-1,-1),(1,-1),(1,1),(-1,1))]; F+=[(b+4,b+5,b+6,b+7)]+[(b+i,b+(i+1)%4,b+4+(i+1)%4,b+4+i) for i in range(4)]
    for r1,a,z,hw in seats:
        if R.random()<.05: continue
        c,sn=math.cos(a),math.sin(a); o=((r1+.02)*c,(r1+.02)*sn); up=R.random()*.22+(.3 if R.random()<.25 else 0); k=R.randrange(len(P))
        box(k,o,(-sn,c),(c,sn),hw*.62,z+.3,z+1.12+up); box(len(P)+R.randrange(3),o,(-sn,c),(c,sn),.12,z+1.14+up,z+1.42+up)
        if up>.3 and R.random()<.6: [box(k,(o[0]-sn*s_*.3,o[1]+c*s_*.3),(-sn,c),(c,sn),.05,z+.95+up,z+1.75+up) for s_ in(-1,1)]
    for m,(V,F) in zip(P+S,M): me=D.meshes.new("crowd"); me.from_pydata(V,[],F); me.materials.append(m); bpy.context.collection.objects.link(D.objects.new("crowd",me))
def shade(p,cap=False):
    """Turns somebody into a dark shape against the light, with a peaked cap for a police officer."""
    black=mat("nobody","040506",1); top=(0,Vector((0,0,0)))
    for o in list(p.children_recursive):
        if o.type!="MESH": continue
        if o.name.split(".")[0] in("brows","lashes"): D.objects.remove(o); continue
        o.data.materials.clear(); o.data.materials.append(black)
    if cap: CAPS.append(p)
CAPS=[]
def caps():
    # put on once everybody holds still, so that the caps sit on their heads
    dg=bpy.context.evaluated_depsgraph_get()
    for p in CAPS:
        V=[]
        for o in p.children_recursive:
            if o.type=="MESH" and o.name.split(".")[0] in("skin","hair"): e=o.evaluated_get(dg); V+=[e.matrix_world@v.co for v in e.data.vertices]
        z=max(v.z for v in V); H=[v for v in V if v.z>z-.10]; x=sum(v.x for v in H)/len(H); y=sum(v.y for v in H)/len(H); m=D.materials["nobody"]
        cyl((x,y,z-.045),.094,.05,m,r2=.098); cyl((x,y,z-.005),.099,.035,m,r2=.128); cyl((x,y,z+.018),.128,.014,m,r2=.105); f=p.matrix_world.to_3x3()@Vector((0,-1,0)); o=cyl((x+f.x*.07,y+f.y*.07,z-.068),.078,.010,m)
def evening(k=1):
    # the tunnel door stands open on the evening sun
    cube((X1-.10,.55,1.17),(.004,.55,1.17),mat("beyond","ffb469",1,emit=3.4*k),0)
    q=area((X1-.13,.55,1.25),(0,.35,.9),1.2,260*k,"ffa85c"); q.data.shape="RECTANGLE"; q.data.size=1.0; q.data.size_y=2.2; q.data.spread=2.2; q.visible_camera=False
def go():
    if name=="ground": stadium(); view((-9,-99,27),(1,0,3.5),24) if not TALL else view((-3,-86.5,25),(0,0,15),14)
    if name=="rae":
        stadium(); person("rae","proud",.35,(0,-40,0),-14,{"smile":.4}); lights(.24)
        # the light comes from one side, as it would under the lamps
        area((1.7,-42.0,2.6),(0,-40,1.60),.8,125,"ffe6c8"); area((-2.2,-41.4,1.9),(0,-40,1.5),1.4,20,"a9c4ff"); spot((-1.9,-37.8,2.9),(0,-40,1.5),420,50,"dfe8ff",.2); spot((2.0,-38.0,2.9),(0,-40,1.5),260,50,"dfe8ff",.2)
        view((-.75,-42.5,1.50),(-.32,-40,1.50),50,1.4) if not TALL else view((-.1,-43.0,1.45),(0,-40,1.22),36,1.6)
    if name=="free":
        # he walks out to his seat, in front of everybody
        stadium(); person("owner","proud",.4,(0,-40,0),-10,{"smile":.75}); lights(.24)
        area((1.7,-42.0,2.6),(0,-40,1.60),.8,125,"ffe6c8"); area((-2.2,-41.4,1.9),(0,-40,1.5),1.4,24,"a9c4ff"); spot((-1.9,-37.8,2.9),(0,-40,1.5),420,50,"dfe8ff",.2); spot((2.0,-38.0,2.9),(0,-40,1.5),260,50,"dfe8ff",.2)
        view((-.75,-42.6,1.52),(-.34,-40,1.48),46,1.4) if not TALL else view((-.1,-43.2,1.47),(0,-40,1.2),36,1.6)
    if name=="final":
        stadium(); y=-34; person("rae","proud",.4,(.40,y+.05,0),-6,{"smile":.85}); lights(.3); dwood=mat("plinth","2a1610",.5); trim=mat("trim","d9a441",.4,metal=.6)
        cube((-.42,y,.45),(.27,.27,.45),dwood,.012); cube((-.42,y,.03),(.33,.33,.03),dwood,.01); cube((-.42,y,.92),(.31,.31,.025),dwood,.01); cube((-.42,y,.885),(.285,.285,.008),trim,.002); cup(-.42,y,.945)
        cyl((.1,y,.012),1.75,.024,mat("carpet","7a1f2b",.95)); cyl((.1,y,.010),1.86,.020,trim)
        area((1.9,y-2.4,2.8),(.1,y,1.3),1.0,150,"ffe9cc"); area((-.9,y-1.5,.75),(-.42,y,1.2),1.3,22,"ffe2b0"); area((-2.4,y-1.8,2.1),(-.2,y,1.3),1.4,60,"bcd0ff"); spot((-2.2,y+2.4,3.4),(.1,y,1.3),620,60,"e6edff",.2); spot((2.6,y+2.2,3.2),(.1,y,1.3),460,60,"ffe2b8",.2)
        view((-.62,y-2.9,1.36),(.02,y,1.36),38,2.2) if not TALL else view((-.25,y-4.2,1.35),(.03,y,1.24),30,2.4)
    if name=="home":
        # the final is tomorrow, the lights are on, and there is nothing on the plinth
        stadium(); y=-34; person("rae","think",.45,(.50,y+.02,0),-14,{"brows":.5}); lights(.13); dwood=mat("plinth","2a1610",.5); trim=mat("trim","d9a441",.4,metal=.6); x=-.42
        cube((x,y,.45),(.27,.27,.45),dwood,.012); cube((x,y,.03),(.33,.33,.03),dwood,.01); cube((x,y,.92),(.31,.31,.025),dwood,.01); cube((x,y,.885),(.285,.285,.008),trim,.002)
        cube((x,y-.274,.66),(.17,.006,.065),trim,.004); bpy.ops.object.text_add(location=(x,y-.283,.637),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.data.body="The Cup"; o.data.size=.075; o.data.align_x="CENTER"; o.data.materials.append(mat("engraved","2a1406",.6))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=1,location=(x,y,.975)); o=bpy.context.object; o.data.materials.append(mat("velvet","9c2140",.85)); [setattr(v,"co",Vector((math.copysign(abs(v.co.x)**.72,v.co.x)*.21,math.copysign(abs(v.co.y)**.72,v.co.y)*.21,v.co.z*.042))) for v in o.data.vertices]; o.data.shade_smooth()
        # the beam, a faint cone of lit dust, brightest near the lamp
        bpy.ops.mesh.primitive_cone_add(vertices=96,radius1=.36,radius2=.12,depth=4.6,end_fill_type="NOTHING",location=(x,y,3.25)); o=bpy.context.object; o.data.shade_smooth(); o.visible_shadow=False
        m=D.materials.new("beam"); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); out=n.new("ShaderNodeOutputMaterial"); ad=n.new("ShaderNodeAddShader"); tr=n.new("ShaderNodeBsdfTransparent"); em=n.new("ShaderNodeEmission"); em.inputs[0].default_value=lin("ffe3a6")
        lw=n.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value=.5; r=n.new("ShaderNodeMapRange"); r.inputs[1].default_value=.75; r.inputs[2].default_value=.05; r.inputs[3].default_value=0; r.inputs[4].default_value=.085; l.new(lw.outputs[1],r.inputs[0]); l.new(r.outputs[0],em.inputs[1]); l.new(tr.outputs[0],ad.inputs[0]); l.new(em.outputs[0],ad.inputs[1]); l.new(ad.outputs[0],out.inputs[0]); o.data.materials.append(m)
        cyl((.08,y,.012),1.75,.024,mat("carpet","7a1f2b",.95)); cyl((.08,y,.010),1.86,.020,trim)
        spot((x-.3,y-.5,5.5),(x,y,.95),520,12,"fff0c8",.05,.35)
        area((2.1,y-2.3,2.7),(.5,y,1.35),.9,105,"ffe0b8"); area((-2.6,y-1.8,2.0),(0,y,1.3),1.4,40,"a9c4ff"); spot((-2.0,y+2.4,3.4),(.4,y,1.3),700,60,"dfe8ff",.2); spot((2.8,y+2.2,3.2),(.6,y,1.3),520,60,"ffe2b8",.2)
        view((-.80,y-3.5,1.22),(-.86,y,1.36),40,2.0) if not TALL else view((-.05,y-6.0,1.30),(.04,y,.16),32,2.6)
    if name=="watch":
        # the clock for the one-minute quiz, on the cushion where the cup should be
        tidy(); lights(.55); y=cy-.02; z=1.222; g=mat("cupgold","ffcf62",.24,metal=1); face=mat("dial","f6eeda",.5); ink=mat("dialink","1c1512",.5); red=mat("hand","b3261a",.4); S=.135; ax=(0,1,0)
        cyl((cx,y,z),S,.040,g,ax); cyl((cx,y-.0205,z),S*.99,.004,g,ax,r2=S*.90); cyl((cx,y-.0215,z),S*.875,.004,face,ax)
        for i in range(60):
            a=i/60*2*math.pi; k=i%5==0; r=S*(.79 if k else .815); o=cube((cx+math.sin(a)*r,y-.0240,z+math.cos(a)*r),(.0022 if k else .0009,.0006,.010 if k else .006),ink,0); o.rotation_euler[1]=a
        for n_ in(15,30,45,60):
            a=n_/60*2*math.pi; bpy.ops.object.text_add(location=(cx+math.sin(a)*S*.60,y-.0242,z+math.cos(a)*S*.60-.0125),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.data.body=str(n_); o.data.size=.036; o.data.align_x="CENTER"; o.data.extrude=.0004; o.data.materials.append(ink)
        a=math.radians(48); o=cube((cx+math.sin(a)*S*.33,y-.0275,z+math.cos(a)*S*.33),(.0024,.0008,S*.43),red,0); o.rotation_euler[1]=a; cyl((cx,y-.0285,z),.008,.004,red,ax)
        cyl((cx,y,z+S+.012),.011,.030,g); cyl((cx,y,z+S+.036),.019,.022,g); bpy.ops.mesh.primitive_torus_add(major_radius=.030,minor_radius=.0042,location=(cx,y,z+S+.052),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(g)
        for sg in(-1,1): a=math.radians(38*sg); cyl((cx+math.sin(a)*(S+.012),y,z+math.cos(a)*(S+.012)),.010,.024,g,(math.sin(a),0,math.cos(a)))
        area((cx-1.2,cy-1.6,2.0),(cx,cy,1.25),.8,62,"ffe9c4"); area((cx+1.3,cy-1.0,1.7),(cx,cy,1.25),.5,30,"fff1da"); area((cx+.2,cy+1.4,2.4),(cx,cy,1.3),.7,60,"cfdcff"); view((cx-.42,cy-1.22,1.36),(cx-.005,cy,1.225),44,2.4)
    if name.startswith("rae-"):
        # nothing behind Rae, so that the page can stand them in front of its own wall. The camera never moves, so the poses can be swapped
        clip,t,turn,face={"think":("think",.45,10,{"brows":.5}),"cheer":("cheer",.5,8,{"smile":.9,"open":.3}),"proud":("proud",.4,12,{"smile":.85}),"oops":("think",.15,-12,{"frown":1,"brows":.9,"open":.25})}[name[4:]]
        person("rae",clip,t,(0,0,0),turn,face); s.render.film_transparent=True; bg("3b4a44",.55)
        area((1.5,-2.2,2.7),(0,0,1.3),1.0,120,"ffe6c4"); area((-2.4,-1.6,1.8),(0,0,1.2),1.6,42,"bfe0d2"); spot((-1.6,2.0,3.0),(0,0,1.4),420,60,"ffe2ae",.2); spot((1.9,1.8,2.8),(0,0,1.3),260,60,"dfe8ff",.2)
        view((0,-6.6,1.25),(0,0,1.02),52 if TALL else 60)
    if name=="wall":
        # the quiet end of the museum, behind the quick games
        tidy(); lights(.5)
        for o in list(D.objects):
            if o.type=="MESH" and o.location.y<1.9 and abs(o.location.x-cx)<2.9 and o.location.z>.012 and o.name not in("Plane",): D.objects.remove(o)
            elif o.type in("CURVE","FONT"): D.objects.remove(o)
        for x in(-1.7,0,1.7): spot((x,1.2,3.0),(x,2.7,1.3),150,64,"ffdca6",.1,.8)
        view((0,-3.4,1.35),(0,2.0,1.30),34) if not TALL else view((0,-3.4,1.35),(0,2.0,1.30),30)
    if name=="coins":
        # five piles of coins that are nearly in order, for Arrange in Order
        tidy(); lights(.55); y=cy-.06; gold=mat("coin","f2b94a",.28,metal=1); rim=mat("coinrim","c98a2a",.4,metal=1); z0=1.088
        for i,k in enumerate((5,11,24,17,31)):
            x=cx+(i-2)*.088
            for j in range(k):
                q=(x+random.uniform(-.0016,.0016),y+random.uniform(-.0016,.0016),z0+.0037+j*.0074); cyl(q,.036,.0064,gold); cyl(q,.0345,.0074,rim)
        area((cx-1.2,cy-1.6,2.0),(cx,cy,1.2),.8,62,"ffe9c4"); area((cx+1.3,cy-1.0,1.7),(cx,cy,1.2),.5,30,"fff1da"); area((cx+.2,cy+1.4,2.4),(cx,cy,1.3),.7,60,"cfdcff"); view((cx-.36,cy-1.22,1.42),(cx+.0,cy,1.175),66,2.6)
    if name=="board":
        # an old scoreboard with one total still turned over, for Higher or Lower
        tidy(); gone("velvet"); lights(.55); y=cy-.02; z=1.160; w=mat("boardwood","4a2413",.5); tin=(mat("tin1","16463c",.45),mat("tin2","1b3350",.45)); cream=mat("numbers","f7ecd0",.5); g=mat("cupgold","ffcf62",.24,metal=1)
        cube((cx,y,z),(.255,.020,.125),w,.006); [cube((cx+k*.225,y,1.020),(.020,.060,.016),w,.004) for k in(-1,1)]
        for k,t in((-1,"9,378"),(1,"?")):
            x=cx+k*.128; cube((x,y-.020,z),(.108,.006,.098),tin[k>0],.004)
            bpy.ops.object.text_add(location=(x,y-.0275,z-(.027 if k<0 else .046)),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.data.body=t; o.data.size=.080 if k<0 else .135; o.data.align_x="CENTER"; o.data.extrude=.0006; o.data.materials.append(cream)
        for k in(-1,1):
            bpy.ops.mesh.primitive_cone_add(vertices=3,radius1=.026,radius2=.026,depth=.012,location=(cx,y-.032,z+k*.034),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.rotation_euler=(math.pi/2,math.pi if k<0 else 0,0); o.data.materials.append(g)
        area((cx-1.2,cy-1.6,2.0),(cx,cy,1.25),.8,62,"ffe9c4"); area((cx+1.3,cy-1.0,1.7),(cx,cy,1.25),.5,30,"fff1da"); area((cx+.2,cy+1.4,2.4),(cx,cy,1.3),.7,60,"cfdcff"); view((cx-.30,cy-1.26,1.29),(cx+.0,cy,1.145),62,2.6)
    if name=="shirts":
        for i in range(6): bpy.ops.object.text_add(location=(L0+(i+.5)*W,YF-.030,1.935),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.data.body="?"; o.data.size=.105; o.data.align_x="CENTER"; o.data.materials.append(mat("signink","2a1406",.6))
        view((-.25,-1.55,1.62),(-.42,1.5,1.22),40,2.8)
    if name=="cups": tidy(); lights(.5); area((1.4,.6,2.1),(2.35,2.5,.95),.7,34,"ffe6bf"); area((3.5,1.2,1.7),(2.4,2.5,.95),.5,16,"a9c4ff"); view((1.90,.70,1.17),(2.33,2.5,.925),42,3.2)
    if name=="cups":
        for i,x in enumerate(sw):
            bpy.ops.object.text_add(location=(x,sy-.166,sz+.018),rotation=(math.pi/2-.18,0,0)); o=bpy.context.object; o.data.body=str(i+1); o.data.size=.075; o.data.align_x="CENTER"; o.data.materials.append(mat("cardink","8b2a1c",.6))
    if name=="buyer":
        tidy(); case(118); lights(.10); gone("shade"); evening(); p=person("curator","stand",.3,(X1-1.05,.42,0),-88); shade(p)
        # and something heavy enough to be full of money
        b=mat("bag","0a0807",.8); cube_((X1-1.15,.04,.165),(.055,.21,.155),b,.02); cube_((X1-1.15,.04,.345),(.010,.055,.008),b,.003); [cube_((X1-1.15,.04+k,.33),(.010,.008,.02),b,.003) for k in(-.05,.05)]
        area((-3,-3,3),(cx,cy,1),2.5,30,"8fa6d8"); view((-1.7,-1.9,1.42),(3.0,.42,1.18),32) if not TALL else view((-.6,-1.75,1.42),(3.6,.42,1.12),26)
    if name=="accused":
        tidy(); case(118); cup(cx,cy,1.095); lights(.55); evening(.55); person("owner","proud",.4,(cx+1.0,cy-.12,0),-26,{"frown":.9})
        area((cx+.1,cy-2.2,2.1),(cx+.9,cy,1.5),1.0,60,"ffe9cf"); view((cx-.35,cy-2.75,1.60),(cx+.62,cy,1.36),34,3.2) if not TALL else view((cx-.1,cy-3.6,1.6),(cx+.60,cy,.98),30,3.2)
    if name=="caught":
        tidy(); lights(.16); gone("shade"); person("owner","think",.55,(1.5,-.55,0),18,{"brows":.9,"frown":.7})
        for (x,y),a,q in(((X1-.75,1.05),-74,"curator"),((X1-.95,.16),-96,"groundsman")): shade(person(q,"stand",.3,(x,y,0),a),True)
        cube((X1-.10,.55,1.17),(.004,.55,1.17),mat("beyond","6f97ff",1,emit=1.5),0); q=area((X1-.13,.55,1.25),(0,.35,.9),1.2,300,"3f6bff"); q.data.shape="RECTANGLE"; q.data.size=1.0; q.data.size_y=2.2; q.data.spread=2.2; q.visible_camera=False
        spot((X1-.5,-1.6,2.6),(1.5,-.5,1.3),260,50,"ff4a3a",.2); area((.3,-3.0,2.1),(1.5,-.55,1.4),1.0,62,"ffe9cf"); view((.55,-3.35,1.5),(2.35,-.2,1.28),32,4) if not TALL else view((.35,-4.3,1.5),(2.54,.0,1.05),20,4)
    if name=="cup":
        tidy(); case(); cup(cx,cy,1.095); lights(.62); area((cx-1.5,cy-1.6,2.0),(cx,cy,1.4),1.1,75,"ffe9c4"); area((cx+1.5,cy-1.1,1.9),(cx,cy,1.4),.7,55,"fff1da"); area((cx+.2,cy+1.6,2.6),(cx,cy,1.4),.8,60,"cfdcff"); area((cx-.7,cy-3.0,1.7),(cx,cy,1.35),1.8,60,"fff0d2")
        view((cx-.52,cy-2.15,1.52),(cx+.02,cy,1.40),36,2.8) if not TALL else view((cx-.5,cy-2.6,1.52),(cx,cy,1.26),36,2.8)
    if name=="visitor":
        tidy(); case(); cup(cx,cy,1.095); lights(.03); gone("shade")
        for o in D.objects:
            if o.type=="LIGHT" and o.data.type=="SUN": o.data.energy=1.1
        # somebody who could be anybody: visitor.glb is the plain man that hero.py makes, before rae.py turns him into Rae
        p=person("visitor","think",.2,(cx+1.18,cy-.12,0),-84); black=mat("nobody","040506",1)
        for o in p.children_recursive:
            if o.type=="MESH":
                if o.name.split(".")[0] in("brows","lashes"): D.objects.remove(o); continue
                if o.name.split(".")[0]=="hair": b=o.data.materials[0].node_tree; [b.links.remove(q) for q in list(b.links) if q.to_socket.name=="Base Color"]; b.nodes["Principled BSDF"].inputs["Base Color"].default_value=(.002,.002,.002,1); continue
                o.data.materials.clear(); o.data.materials.append(black)
        # the tunnel door stands open behind them, with the light on
        cube((X1-.10,.55,1.17),(.004,.55,1.17),mat("beyond","ffc987",1,emit=3.2),0)
        q=area((X1-.13,.55,1.25),(0,.35,.9),1.2,230,"ffc078"); q.data.shape="RECTANGLE"; q.data.size=1.0; q.data.size_y=2.2; q.data.spread=2.2; q.visible_camera=False
        area((-3,-3,3),(cx,cy,1),2.5,22,"6f93d8"); view((-2.3,-1.9,1.38),(2.0,.45,1.22),26) if not TALL else view((-2.35,-2.05,1.42),(1.35,.42,1.18),20)
    if name=="empty":
        case(118); lights(.8); person("rae","think",.5,(cx+1.0,cy-.10,0),-62,{"brows":.7,"open":.2})
        view((cx-1.15,cy-2.75,1.62),(cx+.42,cy,1.30),30,4) if not TALL else view((cx-.95,cy-3.3,1.6),(cx+.42,cy,1.18),30,4)
    if name=="five":
        tidy(); lights(.16); gone("shade"); W_=[("curator","stand",.4,8,{"brows":.7}),("captain","stand",.3,6,{"frown":.6}),("owner","stand",.4,0,{"frown":.7}),("commentator","think",.5,-6,{"smile":.4}),("groundsman","proud",.5,-8,{"frown":.8})]
        L=[(-1.62,.1),(-.80,-.28),(.04,.12),(.86,-.28),(1.66,.1)] if not TALL else [(-.86,.62),(-.46,-.62),(.02,.30),(.52,-.50),(.98,.55)]
        # an empty corner of the museum, with only the light above
        for o in list(D.objects):
            if o.type=="MESH" and o.location.y<1.9 and abs(o.location.x-cx)<2.9 and o.location.z>.012 and o.name not in("Plane",): D.objects.remove(o)
        for o in list(D.objects):
            if o.type=="CURVE" or (o.type=="FONT" and abs(o.location.x-cx)<.6 and o.location.z<1.2): print("gone",o.name,o.type); D.objects.remove(o)
        for (w,c,t,a,f),(x,y) in zip(W_,L): person(w,c,t,(x,y,0),a-x*8,f)
        for i,x in enumerate((-1.65,-.82,.03,.86,1.68)): spot((x*1.02,-1.5,3.4),(x,.1,1.1),330,36,"ffe2b4",.08,.6)
        for x in(-2.6,2.6): spot((x,2.2,2.9),(0,-.1,1.2),190,60,"9db8ff",.2)
        area((0,-3.6,1.7),(0,0,1.1),2.6,75,"ffe9cf"); view((0,-4.9,1.42),(0,0,1.02),40) if not TALL else view((.04,-5.6,1.62),(.04,0,.96),29)
        x,y=L[1]; cube_((x,y+.16,.43),(.55,.20,.05),lea,.03); [cube_((x+a,y+.16,.19),(.03,.17,.19),dw,.008) for a in(-.45,.45)]
    if name not in OUTSIDE and name!="shirts": board()
    if name=="wall": [D.objects.remove(o) for o in list(D.objects) if o.type=="FONT" and o.data.body=="The Cup"]
    if FRAMES: freeze()
    if CAPS: caps()
    w,h=(HH*16//9,HH) if not TALL else (HH*9//16,HH)
    if name=="five": s.view_settings.exposure=.2
    render(f"op_{name}_{shape}.png",w,h,NN)
    # how far away everything is, as grey: white is near
    if name in HOME: return
    if NN<20 and "depth" not in A_: return
    c=s.camera.location; near,far={"ground":(30,220),"rae":(3.0,90),"cup":(1.7,6),"visitor":(3,9),"empty":(2,8),"five":(4.2,8.5),"buyer":(2,9),"accused":(2,8),"caught":(2.4,8),"free":(3.0,90),"final":(3.4,90)}[name]
    m=D.materials.new("far"); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; k=n.new("ShaderNodeCameraData"); d=n.new("ShaderNodeMath"); d.operation="DIVIDE"; d.inputs[0].default_value=1; l.new(k.outputs["View Z Depth"],d.inputs[1]); r=n.new("ShaderNodeMapRange"); r.inputs[1].default_value=1/far; r.inputs[2].default_value=1/near; l.new(d.outputs[0],r.inputs[0]); e=n.new("ShaderNodeEmission"); l.new(r.outputs[0],e.inputs[0]); l.new(e.outputs[0],n["Material Output"].inputs[0])
    for o in list(D.objects):
        if o.name.startswith("glass"): D.objects.remove(o)
        elif o.name.split(".")[0] in("lashes",): D.objects.remove(o)
        elif o.type=="LIGHT": D.objects.remove(o)
    bpy.context.view_layer.material_override=m; bg("000000",0); s.camera.data.dof.use_dof=False; s.cycles.use_denoising=False; s.cycles.max_bounces=0; s.view_settings.view_transform="Raw"; s.view_settings.look="None"; s.view_settings.exposure=0; [s.world.node_tree.links.remove(q) for q in list(s.world.node_tree.links) if q.to_node.name=="Background"]
    render(f"opd_{name}_{shape}.png",w//2,h//2,4)
try: go()
except Exception: traceback.print_exc(); sys.stdout.flush()
os._exit(0)
