import bpy,numpy as np,math,sys
from mathutils import Matrix,Vector
from poses import POSES,WHO,BATS
import parts
D=bpy.data
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine="CYCLES"; s.cycles.use_denoising=True; s.cycles.denoiser="OPENIMAGEDENOISE"; s.cycles.max_bounces=6; s.view_settings.view_transform="AgX"; s.view_settings.look="AgX - Medium High Contrast"; s.world=D.worlds.new("w"); s.world.use_nodes=True; return s
def lin(h): return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in(0,2,4))+(1,)
def mat(name,color=None,rough=.6,sss=0,bump=None,metal=0,coat=0,sheen=0,emit=0,alpha=None):
    m=D.materials.get(name)
    if m: return m
    m=D.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n["Principled BSDF"]; b.inputs["Roughness"].default_value=rough; b.inputs["Metallic"].default_value=metal; b.inputs["Coat Weight"].default_value=coat
    if color is None: a=n.new("ShaderNodeVertexColor"); a.layer_name="Col"; l.new(a.outputs[0],b.inputs["Base Color"])
    else: b.inputs["Base Color"].default_value=lin(color)
    if sss: b.inputs["Subsurface Weight"].default_value=sss; b.inputs["Subsurface Radius"].default_value=(1,.35,.2); b.inputs["Subsurface Scale"].default_value=.012
    if sheen: b.inputs["Sheen Weight"].default_value=sheen
    if emit: b.inputs["Emission Color"].default_value=lin(color); b.inputs["Emission Strength"].default_value=emit
    if bump:
        kind,scale,dist=bump; t=n.new("ShaderNodeTexCoord"); 
        if kind=="noise": x=n.new("ShaderNodeTexNoise"); x.inputs["Scale"].default_value=scale; x.inputs["Detail"].default_value=6; o=x.outputs[0]
        elif kind=="rib":
            x=n.new("ShaderNodeMath");x.operation="MULTIPLY";l.new(a.outputs[1],x.inputs[0]);x.inputs[1].default_value=scale;y=n.new("ShaderNodeMath");y.operation="SINE";l.new(x.outputs[0],y.inputs[0]);o=y.outputs[0]
        else: x=n.new("ShaderNodeTexWave"); x.bands_direction="X"; x.inputs["Scale"].default_value=scale; x.inputs["Distortion"].default_value=.6; x.inputs["Detail Scale"].default_value=3; o=x.outputs[1]
        l.new(t.outputs["Object"],x.inputs["Vector"]) if kind!="rib" else None; u=n.new("ShaderNodeBump"); u.inputs["Distance"].default_value=dist; l.new(o,u.inputs["Height"]); l.new(u.outputs[0],b.inputs["Normal"])
    return m
def obj(name,V,T,C,m,M=None,parent=None):
    me=D.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set("co",np.asarray(V,np.float32).ravel()); T=np.asarray(T,np.int32); me.loops.add(T.size); me.loops.foreach_set("vertex_index",T.ravel()); me.polygons.add(len(T)); me.polygons.foreach_set("loop_start",np.arange(0,T.size,3,dtype=np.int32)); me.update(); me.shade_smooth()
    if C is not None: a=me.color_attributes.new("Col","FLOAT_COLOR","POINT"); a.data.foreach_set("color",(C if C.shape[1]==4 else np.c_[C,np.ones(len(C))]).astype(np.float32).ravel())
    o=D.objects.new(name,me); me.materials.append(m); bpy.context.collection.objects.link(o)
    if M is not None: o.matrix_world=M
    return o
def M4(R,t,s=1): M=np.eye(4); M[:3,:3]=np.array(R)*s; M[:3,3]=t; return Matrix(M.tolist())
def eyemat():
    E_=parts.CF["eye"]; m=mat("eye"+E_[1],"ffffff",.05,coat=1); n=m.node_tree.nodes;l=m.node_tree.links
    if n.get("Color Ramp"): return m
    t=n.new("ShaderNodeTexCoord"); a=n.new("ShaderNodeVectorMath"); a.operation="NORMALIZE"; d=n.new("ShaderNodeVectorMath"); d.operation="DOT_PRODUCT"; d.inputs[1].default_value=(0,-1,0); r=n.new("ShaderNodeValToRGB"); r.name="Color Ramp"
    e=r.color_ramp.elements; e[0].position=0; e[0].color=lin("f7f4ee"); e[1].position=.842; e[1].color=lin("f7f4ee")
    for p,c in((.85,E_[0]),(.868,E_[1]),(.93,E_[2]),(.952,E_[1]),(.958,"070a0c")): x=e.new(p); x.color=lin(c)
    l.new(t.outputs["Object"],a.inputs[0]); l.new(a.outputs[0],d.inputs[0]); l.new(d.outputs["Value"],r.inputs[0]); l.new(r.outputs[0],n["Principled BSDF"].inputs["Base Color"]); return m
def usphere(r,m,M,seg=64):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=r); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); o.matrix_world=M; return o
def ball(M,r=.05):
    usphere(r,mat("leather","8e1418",.28,bump=("noise",70,.0006),coat=.5),M,96); w=mat("stitch","f3e6cc",.7)
    bpy.ops.mesh.primitive_torus_add(major_radius=r*1.0,minor_radius=r*.045,major_segments=96); o=bpy.context.object; o.data.materials.append(mat("seam","741013",.5)); o.matrix_world=M; bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6,radius=1); s=bpy.context.object; s.data.materials.append(w); me=s.data; D.objects.remove(s)
    for k in range(44):
        for z in(-.17,-.085,.085,.17):
            a=k/44*2*math.pi; q=math.sqrt(1-z*z)*r*1.004; o=D.objects.new("st",me); bpy.context.collection.objects.link(o); o.matrix_world=M@Matrix.Rotation(a,4,"Z")@Matrix.Translation((q,0,z*r))@Matrix.Rotation(.35*(1 if z>0 else -1),4,"X")@Matrix.Diagonal((r*.022,r*.05,r*.018,1))
def rae(name,root=Matrix()):
    parts.use(WHO.get(name,"rae")); cf=dict(parts.CF)
    z=np.load(f"m_{name}.npz"); J,X=POSES[name]; g=lambda k:(z[k+"_V"],z[k+"_T"],z[k+"_C"] if k+"_C" in z else None); before=set(D.objects)
    skin=mat("skin",None,.42,sss=.22,bump=("noise",190,.0004)); cloth=mat("cloth",None,.85,bump=("noise",420,.0008),sheen=.25); knit=mat("knit",None,.92,bump=("rib",62,.004),sheen=.5); towel=mat("towel","f8f8f4",.95,bump=("noise",330,.0035),sheen=.6); l_=skin.node_tree; l_.links.new(l_.nodes["Color Attribute"].outputs[1],l_.nodes["Principled BSDF"].inputs["Roughness"]); hair=mat("hair"+cf["base"],cf["base"],.7,bump=("noise",260,.0015)); shoe=mat("shoe",None,.35,coat=.2)
    H=M4(X["Rh"]@np.diag(cf["head"]),J["head"]); obj("head",*g("head"),skin,H); (obj("band",*g("band"),towel,H) if "band_V" in z else None); obj("brows",*g("brows"),hair,H); fur(z,X,H)
    if "cap_V" in z: obj("cap",*g("cap"),fabric(),H)
    if "plait_V" in z: obj("plait",*g("plait"),mat("plaitm",None,.38,bump=("noise",120,.004)),H)
    if "lash_V" in z: obj("lash",*g("lash"),mat("lashm","0c0807",.5),H)
    if "pads_V" in z: obj("pads",*g("pads"),mat("padm",None,.55,bump=("noise",220,.0008)))
    from parts import EYE,ER
    for s in(-1,1):
        d=Vector(X["gaze"]).normalized(); q=Vector((0,-1,0)).rotation_difference(d); usphere(ER,eyemat(),H@Matrix.Translation((s*EYE[0],EYE[1],EYE[2]))@q.to_matrix().to_4x4())
    if X["mood"]=="grin":
        obj("teeth",*g("teeth"),mat("teeth",None,.25,coat=.5),H)
    for k in("shirt","pants"):
        o=obj(k,*g(k),fabric()); m=o.modifiers.new("t","SOLIDIFY"); m.thickness=.0035; m.offset=-1
    obj("collar",*g("collar"),fabric()); obj("waist",*g("waist"),fabric())
    R=z["shirt_R"]; q=(R-J["chest"])@J["Rc"]
    for zz in(.055,.085,.115):
        i_=np.argmin(((q-np.array([0,-.14,zz]))**2)@np.array([1,.05,1.])); a=J["Rc"]@np.array([0,-1,.1]); bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.0058,depth=.003); o=bpy.context.object; o.data.materials.append(mat("button"+cf["G"],cf["G"],.3,coat=.5)); o.modifiers.new("b","BEVEL").width=.0009; o.matrix_world=Matrix.Translation(Vector((z["shirt_V"][i_]+a*.0025).tolist()))@Vector((0,0,1)).rotation_difference(Vector(a.tolist())).to_matrix().to_4x4()
    info={"head":H}
    for i,s in enumerate("RL"):
        obj("arm"+s,*g("arm"+s),skin)
        obj("shoe"+s,*g("shoe"),shoe,M4(X["feet"][i],J["an"+s]-X["feet"][i]@np.array([0,.035,.095])*1.12,1.12))
        f,n=X["hands"][i]; f=f/np.linalg.norm(f); n=n-(n@f)*f; n/=np.linalg.norm(n); R=np.stack([np.cross(-n,f),-n,f],1); V,T,C=g("hand"+s)
        if s=="L": V=V*np.array([-1,1,1]); T=T[:,::-1]
        HM=M4(R,J["wr"+s],1.16); obj("hand"+s,V,T,C,mat("glovem",None,.6,bump=("noise",300,.0012)) if "gloves" in cf["gear"] else skin,HM); info["hand"+s]=HM
        if "gloves" in cf["gear"]: continue
        ax=J["wr"+s]-J["el"+s]; ax=ax/np.linalg.norm(ax); a=np.linspace(0,2*np.pi,65)[:-1]; pr=[(.030,-.036),(.0375,-.036),(.0405,-.031),(.0415,0),(.0385,.031),(.0355,.036),(.028,.036)]
        V=np.array([(r_*np.cos(t),r_*np.sin(t),h_) for r_,h_ in pr for t in a]); T=np.array([t for i_ in range(len(pr)-1) for k in range(64) for t in((i_*64+k,i_*64+(k+1)%64,i_*64+64+(k+1)%64),(i_*64+k,i_*64+64+(k+1)%64,i_*64+64+k))])
        obj("wb"+s,V,T,None,towel,Matrix.Translation(Vector((J["wr"+s]-ax*.045).tolist()))@Vector((0,0,1)).rotation_difference(Vector(ax.tolist())).to_matrix().to_4x4()@Matrix.Diagonal((1.2,1.2,1.05,1)))
    if X["grips"][0]=="ball": ball(info["handR"]@Matrix.Translation((.004,-.066,.118))@Matrix.Rotation(math.radians(90),4,"Y")@Matrix.Rotation(.2,4,"Y"),.044)
    if name in BATS:
        sd,sg=BATS[name]; B=info["hand"+sd]@Matrix.Translation((0,-.036,.088))@Matrix.Rotation(math.radians(-90),4,"Y")@Matrix.Translation((0,0,-.13)); obj("bat",*g("bat"),mat("batm",None,.42,coat=.35),B)
    if name=="skip": ball(info["handR"]@Matrix.Translation((.0,-.068,.085))@Matrix.Rotation(1.1,4,"X")@Matrix.Rotation(.5,4,"Y"),.044)
    bpy.context.view_layer.update()
    for o in set(D.objects)-before: o.matrix_world=root@o.matrix_world
    return info
def fabric():
    m=D.materials.get("fabric")
    if m: return m
    m=mat("fabric",None,.82,bump=("noise",55,.0012),sheen=.2); n=m.node_tree.nodes;l=m.node_tree.links;t=n.new("ShaderNodeTexCoord");x=n.new("ShaderNodeTexNoise");x.inputs["Scale"].default_value=900;l.new(t.outputs["Object"],x.inputs[0]);u=n.new("ShaderNodeBump");u.inputs["Distance"].default_value=.0006;l.new(x.outputs[0],u.inputs["Height"]);o=n["Bump"];l.new(o.outputs[0],u.inputs["Normal"]);l.new(u.outputs[0],n["Principled BSDF"].inputs["Normal"]);return m
def strands(name,P,Nn,L,rad,m,M,flow,seed=0,k=5,lift=.55,jit=.2):
    r=np.random.RandomState(seed); n=len(P); d=Nn*lift+flow+r.normal(size=(n,3))*jit; d/=np.linalg.norm(d,axis=1)[:,None]; curl=(flow-Nn*.25)+r.normal(size=(n,3))*.25; t=np.linspace(0,1,k)[None,:,None]
    Q=P[:,None]-Nn[:,None]*.001+d[:,None]*t*L[:,None,None]+curl[:,None]*t*t*L[:,None,None]*.35
    h=D.hair_curves.new(name); h.add_curves([k]*n); h.attributes["position"].data.foreach_set("vector",Q.astype(np.float32).ravel()) if "position" in h.attributes else h.position_data.foreach_set("vector",Q.astype(np.float32).ravel())
    a=h.attributes.get("radius") or h.attributes.new("radius","FLOAT","POINT"); a.data.foreach_set("value",(rad*np.repeat((1-.75*np.linspace(0,1,k)**2)[None],n,0)).astype(np.float32).ravel()); h.materials.append(m); o=D.objects.new(name,h); bpy.context.collection.objects.link(o); o.matrix_world=M
def hairmat(name,c1,c2):
    m=mat(name,c1,.42);n=m.node_tree.nodes;l=m.node_tree.links;i=n.new("ShaderNodeHairInfo");r=n.new("ShaderNodeValToRGB");r.color_ramp.elements[0].color=lin(c1);r.color_ramp.elements[1].color=lin(c2);l.new(i.outputs["Random"],r.inputs[0]);l.new(r.outputs[0],n["Principled BSDF"].inputs["Base Color"]);return m
def sample(V,T,w,n,seed):
    r=np.random.RandomState(seed);a,b,c=V[T[:,0]],V[T[:,1]],V[T[:,2]];N=np.cross(b-a,c-a);A=np.linalg.norm(N,axis=1);p=A*w[T].mean(1);p=p/p.sum();i=r.choice(len(T),n,p=p);u,v_=r.rand(2,n);f=u+v_>1;u[f],v_[f]=1-u[f],1-v_[f];P=a[i]+(b[i]-a[i])*u[:,None]+(c[i]-a[i])*v_[:,None];return P,N[i]/A[i][:,None],w[T[i]].mean(1)
def fur(z,X,H):
    import parts; m=X["mood"]; parts.MC[0]="grin" if m=="grin" else parts.smile(m); V,T=z["head_V"],z["head_T"]; w=parts.beard(V)*(.25+.75*parts.ss(.06,-.03,V[:,2])); w=np.where(w>.12,w,0)
    cf=parts.CF; bm=hairmat('bh'+cf['bc'][0],*cf['bc'])
    if w.max()>0:
        P,N,q=sample(V,T,w,52000,1); c=np.array([0,-.02,-.05])
        if np.mean(np.einsum("ij,ij->i",N,P-c))<0: N=-N
        flow=np.stack([np.sign(P[:,0])*.05*0+P[:,0]*2,np.full(len(P),-.12),np.full(len(P),-.85)],1); low=parts.ss(-.09,-.18,P[:,2]); L=(.0055+.0085*low)*(.35+.65*q)*np.random.RandomState(3).uniform(.7,1.2,len(P)); tash=(P[:,2]>-.09)&(np.abs(P[:,0])<.05); L[tash]*=.8
        strands("beard",P,N,L,.00042,bm,H,flow,2)
    if cf["hair"]:
        w=parts.hairm(V)*(np.abs(V[:,0])<.139); w=w*(V[:,2]<.105) if cf["hair"]=="crop" else w; P,N,q=sample(V,T,w,{"crop":16000,"mullet":42000,"plait":42000}[cf["hair"]],8); c=np.array([0,.02,.04])
        if np.mean(np.einsum("ij,ij->i",N,P-c))<0: N=-N
        R=np.random.RandomState(9); hm=hairmat("hh"+cf["hc"][0],*cf["hc"]); x=P[:,0]
        if cf["hair"]=="crop": strands("hair",P,N,R.uniform(.005,.009,len(P)),.00042,hm,H,np.stack([x*0,x*0+.3,x*0-.8],1),9)
        elif cf["hair"]=="mullet":
            back=parts.ss(.0,.10,P[:,1])*parts.ss(.10,.02,P[:,2]); L=(.040+.085*back)*R.uniform(.6,1.1,len(P))*(.4+.6*q); sd=parts.ss(.07,.12,np.abs(x)); fl=np.stack([x*1.6+.3*np.sin(P[:,1]*60),.75+0*x,.35-1.3*back-1.0*sd+.2*np.sin(x*70)],1); strands("hair",P,N,L,.00062,hm,H,fl,9,7,.30,.12)
        else:
            to=np.array([0,.185,.05])-P; to-=np.einsum("ij,ij->i",to,N)[:,None]*N; di=np.linalg.norm(to,axis=1); to/=di[:,None]+1e-6; strands("hair",P,N,np.minimum(.045,di*.8+.006)*R.uniform(.7,1.1,len(P)),.0006,hm,H,to*1.6,9,6,.22,.05)
            for s_ in(-1,1): usphere(.0105,mat('ear','e0a83a',.2,metal=1),H@Matrix.Translation((s_*.143,.004,-.056)),24)
    V,T=z["brows_V"],z["brows_T"]; P,N,q=sample(V,T,(V[:,1]<np.interp(np.abs(V[:,0]),[0,.05,.1],[-.15,-.148,-.10])).astype(float)+.05,5000,4)
    if np.mean(N[:,1])>0: N=-N
    strands("browh",P,N,np.random.RandomState(5).uniform(.005,.0095,len(P)),.00042,bm,H,np.stack([np.sign(P[:,0])*.9,np.full(len(P),-.1),np.full(len(P),.12)],1),6)
def area(loc,target,size,power,color="ffffff"):
    l=D.lights.new("a","AREA"); l.size=size; l.energy=power; l.color=lin(color)[:3]; o=D.objects.new("a",l); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); return o
def cam(loc,target,lens,fstop=None):
    c=D.cameras.new("c"); c.lens=lens; o=D.objects.new("c",c); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); bpy.context.scene.camera=o
    if fstop: c.dof.use_dof=True; c.dof.aperture_fstop=fstop; c.dof.focus_distance=(Vector(target)-Vector(loc)).length
def bg(color,s=1): b=bpy.context.scene.world.node_tree.nodes["Background"]; b.inputs[0].default_value=lin(color); b.inputs[1].default_value=s
def studio(color="7fbfc0",floor=True):
    n=24; P=[(y,0) for y in(-14,-6,1.5)]+[(1.5+3*math.sin(t*math.pi/2/n),3-3*math.cos(t*math.pi/2/n)) for t in range(1,n+1)]+[(4.5,16)]
    V=[(x,y,z) for y,z in P for x in(-20,20)]; me=D.meshes.new("cyc"); me.from_pydata(V,[],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(P)-1)]); me.shade_smooth(); me.materials.append(mat("floor"+color,color,.95)); o=D.objects.new("cyc",me); bpy.context.collection.objects.link(o); bg(color,.42)
def render(path,w,h,n):
    s=bpy.context.scene; s.render.resolution_x=w; s.render.resolution_y=h; s.cycles.samples=n; s.render.filepath=path; bpy.ops.render.render(write_still=True)
