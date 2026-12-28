# Builds the commentator: a smooth, middle-aged man in a camel blazer with a plum tie, wearing his headset.
from curator import *
from captain import load,soft
FACE_={"head/head-square":.2,"head/head-oval":.25,"nose/nose-scale-horiz-incr":.12,"chin/chin-width-incr":.2,"chin/chin-prominent-incr":.15,"eyebrows/eyebrows-trans-up":.1,"torso/torso-scale-horiz-decr":.6}
BODY=dict(gender=1.0,age=.78,muscle=.48,weight=.60,proportions=.65,height=.56,race=dict(asian=.2,caucasian=.7,african=.1))
SKIN="middleage_lightskinned_male_diffuse2"; HAIR="short02"; BROW="eyebrow001"
def blazer(ob):
    A="assets/clothes/male_elegantsuit01/male_elegantsuit01_"; N=2048; d=load(A+"diffuse.png"); L=d@[.3,.59,.11]; st=paint.st
    dark=1-st(.22,.42,L); sat=d.max(-1)-d.min(-1); cloth=dark*(1-st(.06,.12,sat))
    uv,t,co,vi=tri(ob); par=list(range(len(co)))
    def f(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for p in ob.data.polygons:
        vs=list(p.vertices); [par.__setitem__(f(a),f(vs[0])) for a in vs[1:]]
    root=np.array([f(i) for i in range(len(co))]); mid={r:float(np.median(co[root==r][:,2])) for r in set(root)}; print("pieces",{int(k):(round(v,2),int((root==k).sum())) for k,v in mid.items()})
    P,hit=paint.spread(uv,t,np.concatenate([co[vi],np.array([[1. if mid[r]>.98 else 0.] for r in root])[vi]],-1),N); x,y,z,top=np.moveaxis(P,-1,0); top=st(.4,.6,top)
    det=np.clip(L/(soft(L,10)+.02),.6,1.35)[...,None]; fold=np.clip(L/(soft(L,70)+.02),.75,1.2)[...,None]; weave=(1+.035*paint.fuzz(N,.6)+.02*paint.fuzz(N,9))[...,None]
    camel=np.array([.70,.525,.345])*det*fold*weave; navy=np.array([.105,.12,.17])*det*fold*weave
    wool=camel*top[...,None]+navy*(1-top[...,None])
    # the striped tie turns plum, and the shirt pale blue
    tie=st(.05,.11,sat)*(z>.98); shirt=np.clip(1-cloth-tie,0,1)
    c=wool*cloth[...,None]+(d*[.80,.90,1.0])*shirt[...,None]+(np.array([.36,.09,.17])*(.55+.9*L[...,None]))*tie[...,None]
    # a folded handkerchief in the breast pocket
    pk=(np.abs(x-.098)<.027)&(np.abs(z-ZP-(x-.098)*.10)<.007)&(y<0)&(cloth>.5)&(top>.5); pk=soft(pk*1.,1.2)[...,None]; c=c*(1-pk)+np.array([.86,.84,.80])*pk
    Image.fromarray((np.clip(c,0,1)*255).astype("uint8")).save("out/outfit.jpg",quality=88)
    g=np.asarray(Image.fromarray((np.clip(L*1.6,0,1)*255).astype("uint8")).filter(ImageFilter.GaussianBlur(3)).resize((1024,1024))).astype(float)/255; paint.normals(g,3.2).save("out/outfit_n.jpg",quality=88)
def painter(b,o,lips):
    global ZP
    sh=[v.co.z for v in o["outfit"].data.vertices]; ZP=max(sh)-.235; print("suit top",max(sh)); st=paint.st
    d=load(f"assets/skins/textures/{SKIN}.png"); L=(d@[.3,.59,.11])[...,None]; bl=soft(L[...,0],14)[...,None]
    d=L+(d-L)*.80; d=d*np.clip(1+(L-bl)*3.0,.55,1.3); d=(np.clip(d,0,1)**1.25)*[.83,.725,.64]*(1+.012*paint.fuzz(2048,1.2)+.015*paint.fuzz(2048,18))[...,None]
    uv,t,co,vi=tri(b); inb=b.vertex_groups["body"].index; ok=np.array([any(g.group==inb for g in v.groups) for v in b.data.vertices]); t=t[ok[vi[t]].all(-1)]
    P,hit=paint.spread(uv,t,np.concatenate([co[vi],lips[vi][:,None]],-1),2048); x,y,z,l=np.moveaxis(P,-1,0); m=co[lips>.5]; top=m[:,2].max(); low=m[:,2].min(); front=m[:,1].min(); back=y-front
    # clean shaven, with only the shadow of a beard this late at night
    edge=np.interp(back,[0,.03,.06,.085,.11],[low+.004,top-.006,top+.002,top+.026,top+.06]); jaw=(1-st(edge-.010,edge+.010,z))*st(low-.045,low-.025,z+back*.3)*(1-st(.095,.11,back)); lip=st(top-.001,top+.003,z)*(1-st(top+.010,top+.016,z))*(back<.03)
    sh_=soft(np.clip(np.maximum(jaw,lip),0,1)*hit*(z>low-.12)*(1-st(.05,.5,l)),5)*(.20+.05*paint.fuzz(2048,.7)); k=np.clip(sh_,0,.4)[...,None]; d=d*(1-k)+np.array([.21,.19,.19])*k
    lp=st(.3,.9,l)[...,None]; d=d*(1-lp*.15)+np.array([.44,.25,.22])*lp*.15
    Image.fromarray((np.clip(d,0,1)*255).astype("uint8")).save("out/skin.jpg",quality=88)
    f=np.asarray(Image.fromarray((np.clip(L[...,0],0,1)*255).astype("uint8")).resize((1024,1024),Image.LANCZOS)).astype(float)/255; paint.normals(np.clip(.5+(f-soft(f,9))*1.1,0,1),2.1).save("out/skin_n.jpg",quality=85)
    paint.rest(BROW,HAIR); paint.cut(f"assets/hair/{HAIR}/{HAIR}_diffuse.png","hair",1024,[.016,.013,.012]); paint.cut(f"assets/eyebrows/{BROW}/{BROW}.png","brows",512,[.030,.024,.020])
    s=load("assets/clothes/shoes01/shoes01_diffuse.png",512); Image.fromarray((s*[150,130,120]).clip(0,255).astype("uint8")).save("out/shoes.jpg",quality=88); blazer(o["outfit"])
def headset(b,o,rig):
    """A broadcaster's headset, sized from his own head and held by the head bone."""
    e=np.array([v.co[:] for v in o["eyes"].data.vertices]); ez=(e[:,2].min()+e[:,2].max())/2; ey=e[:,1].min()
    sk=np.array([v.co[:] for v in b.data.vertices]); hr=np.array([v.co[:] for v in o["hair"].data.vertices]); hd=np.concatenate([sk[sk[:,2]>ez-.09],hr])
    ear=sk[(np.abs(sk[:,2]-ez+.008)<.045)&(sk[:,1]>ey+.05)&(sk[:,1]<ey+.15)]; q=ear[np.argmax(ear[:,0])]; wide=q[0]; y0=float(np.median(ear[ear[:,0]>wide-.008][:,1]))-.004; z0=float(np.median(ear[ear[:,0]>wide-.008][:,2]))
    slab=hd[np.abs(hd[:,1]-y0)<.02]; top=slab[:,2].max()+.007; print("ear",wide,y0,z0,"top",top)
    bm=bmesh.new()
    def loft(rings,cap=True):
        R=[[bm.verts.new(p) for p in r] for r in rings]; n=len(R[0])
        for a,b_ in zip(R,R[1:]): [bm.faces.new((a[k],a[(k+1)%n],b_[(k+1)%n],b_[k])) for k in range(n)]
        if cap: bm.faces.new(R[0][::-1]); bm.faces.new(R[-1])
    # the band, flat and springy, never inside his hair
    rad=[]
    for a in np.linspace(math.radians(-4),math.radians(184),41):
        u=np.array([math.cos(a),math.sin(a)]); s_=np.c_[slab[:,0],slab[:,2]-z0]; near=s_[(s_@u)>.92*np.linalg.norm(s_,axis=1)]; rad.append(max((near@u).max() if len(near) else 0,.07)+.006)
    rad=np.array(rad); rad=np.maximum(rad,np.convolve(np.pad(rad,3,mode="edge"),np.ones(7)/7,"valid")); rad=np.convolve(np.pad(rad,2,mode="edge"),np.ones(5)/5,"valid")+.002
    rings=[]
    for a,r in zip(np.linspace(math.radians(-4),math.radians(184),41),rad):
        c,s=math.cos(a),math.sin(a); rings.append([(c*(r+h),y0+w,z0+s*(r+h)) for h,w in((0,-.010),(.0045,-.010),(.0045,.010),(0,.010))])
    loft(rings)
    def cup(g):
        prof=[(-.004,.020),(-.002,.034),(.010,.037),(.016,.036),(.017,.029),(.026,.028),(.030,.024),(.031,.0)]
        loft([[(g*(wide+h),y0+r*.92*math.cos(a),z0+r*1.12*math.sin(a)) for a in np.linspace(0,2*np.pi,24,endpoint=False)] for h,r in prof[:-1]])
    cup(1); cup(-1)
    # the microphone on its arm, just off the corner of his mouth
    lp=b.vertex_groups["lips"].index if "lips" in b.vertex_groups else None; mz=ez-.078; my=ey-.012
    P=[np.array(p) for p in((wide+.022,y0,z0-.012),(wide+.020,y0-.030,z0-.030),(wide+.010,y0-.062,mz+.004),(wide-.008,(y0+my)/2-.014,mz-.012),(.062,my-.002,mz-.014),(.047,my-.013,mz-.012))]
    path=[]; 
    for i in range(len(P)-1):
        for u in np.linspace(0,1,6,endpoint=i==len(P)-2):
            p0,p1,p2,p3=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]; path.append(.5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u**3))
    def tube(path,rs,n=8):
        R=[]
        for i,p in enumerate(path):
            t=path[min(i+1,len(path)-1)]-path[max(i-1,0)]; t/=np.linalg.norm(t); u=np.cross(t,[0,0,1.]); u/=np.linalg.norm(u); v=np.cross(t,u); R.append([tuple(p+(u*math.cos(a)+v*math.sin(a))*rs[i]) for a in np.linspace(0,2*np.pi,n,endpoint=False)])
        loft(R)
    tube(path,[.0022]*len(path)); d=path[-1]-path[-2]; d/=np.linalg.norm(d); tube([path[-1]+d*h for h in(-.006,-.003,.004,.012,.017,.019)],[.004,.0085,.0110,.0105,.007,.002],14)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("headset"); bm.to_mesh(me); bm.free(); me.uv_layers.new(name="uv"); ob=bpy.data.objects.new("headset",me); bpy.context.scene.collection.objects.link(ob)
    ob.parent=rig; ob.vertex_groups.new(name="head").add(range(len(me.vertices)),1,"REPLACE"); ob.modifiers.new("rig","ARMATURE").object=rig
    for p in me.polygons: p.use_smooth=True
    me.materials.append(mat("headset",(.02,.021,.024),rough=.45)); o["headset"]=ob
def make_commentator(textures=True,down=27):
    if not os.path.exists("out/whites.jpg"): [Image.new("RGB",(4,4)).save(f"out/{n}.jpg") for n in("whites","whites_n")]
    b,o,rig=make(brow=BROW,hair=HAIR,textures=False,painter=painter if textures else None,down=down,skin=SKIN,outfit="male_elegantsuit01",shoes="shoes01",macro=BODY,face=FACE_)
    o["outfit"].data.materials.clear(); o["outfit"].data.materials.append(mat("suit",tex="out/outfit.jpg",normal="out/outfit_n.jpg",rough=.9)); shoulders(o,rig); headset(b,o,rig); return b,o,rig
def commentator_clips(rig):
    M=move.Mover(rig); r=lambda a,z:list(range(a,z)); A={}; feet=dict(plant=(0.112,12,(-.02,.04)))
    A["stand"]=M.clip("stand","111_28",r(100,250),loop=20,twist=20,**feet); A["think"]=M.clip("think","111_28",r(288,384),loop=16,**feet)
    A["proud"]=M.clip("proud","79_69",r(48,74),loop=8,hands=move.hips(),**feet); return A
if __name__=="__main__":
    try:
        setup(); b,o,rig=make_commentator(); A=commentator_clips(rig); s=bpy.context.scene; c=studio(400,560,14)
        def pose(n,t): a=A[n]; rig.animation_data.action=a; rig.animation_data.action_slot=a.slots[0]; s.frame_set(int(a.frame_range[1]*t)); bpy.context.view_layer.update()
        pose("stand",0); h=rig.pose.bones["head"].head; z=h.z+.09; print("headset faces",len(o["headset"].data.polygons))
        shot(c,(h.x+.35,h.y-1.6,z+.03),(h.x,h.y,z),95,"c_face.png"); shot(c,(h.x+1.5,h.y-.5,z+.03),(h.x,h.y,z),95,"c_ear.png"); shot(c,(.9,-5,1.4),(0,0,.9),75,"c_stand.png"); shot(c,(.5,-3.4,1.5),(0,0,1.25),85,"c_top.png")
        for n in("think","proud"): pose(n,.4); shot(c,(.7,-3.6,1.5),(0,0,1.22),85,f"c_{n}.png")
    except Exception: traceback.print_exc()
    done()
