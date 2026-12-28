# Builds the museum curator: an older man in a dark suit, with grey hair and glasses. Run it in his own working folder.
from hero import *
from PIL import Image,ImageFilter
FACE_={"head/head-oval":.4,"nose/nose-hump-incr":.35,"nose/nose-scale-horiz-incr":.2,"chin/chin-width-decr":.2,"eyebrows/eyebrows-trans-down":.1,"torso/torso-scale-horiz-decr":.75}
BODY=dict(gender=1.0,age=.86,muscle=.46,weight=.54,proportions=.6,height=.5,race=dict(asian=.1,caucasian=.65,african=.25))
SKIN="old_lightskinned_male_diffuse2"; HAIR="short04"; BROW="eyebrow006"
def suit():
    d=np.asarray(Image.open("assets/clothes/male_elegantsuit01/male_elegantsuit01_diffuse.png").convert("RGB").resize((2048,2048),Image.LANCZOS)).astype(float)/255
    L=d@[.3,.59,.11]; dark=1-paint.st(.22,.42,L); sat=d.max(-1)-d.min(-1); cloth=dark*(1-paint.st(.06,.12,sat))
    weave=1+.09*paint.fuzz(2048,.6)
    wool=(L*.95+.012)[...,None]*np.array([.88,.93,1.10])*weave[...,None]      # charcoal with a little blue
    c=d*(1-cloth[...,None])+wool*cloth[...,None]
    Image.fromarray((np.clip(c,0,1)*255).astype("uint8")).save("out/outfit.jpg",quality=88)
    g=np.asarray(Image.fromarray((np.clip(L*1.6,0,1)*255).astype("uint8")).filter(ImageFilter.GaussianBlur(3)).resize((1024,1024))).astype(float)/255
    paint.normals(g,3.2).save("out/outfit_n.jpg",quality=88)
def painter(b,o,lips):
    d=np.asarray(Image.open(f"assets/skins/textures/{SKIN}.png").convert("RGB").resize((2048,2048),Image.LANCZOS)).astype(float)/255
    L=(d@[.3,.59,.11])[...,None]; blur=np.asarray(Image.fromarray((L[...,0]*255).astype("uint8")).filter(ImageFilter.GaussianBlur(14))).astype(float)[...,None]/255
    d=L+(d-L)*.72; d=d*np.clip(1+(L-blur)*3.2,.55,1.3); d=(np.clip(d,0,1)**1.22)*[.80,.735,.675]*(1+.015*paint.fuzz(2048,1.2)[...,None])   # brown skin, deeper lines
    uv,t,co,vi=tri(b); inb=b.vertex_groups["body"].index; ok=np.array([any(g.group==inb for g in v.groups) for v in b.data.vertices]); t=t[ok[vi[t]].all(-1)]
    P,hit=paint.spread(uv,t,np.concatenate([co[vi],lips[vi][:,None]],-1),2048); x,y,z,l=np.moveaxis(P,-1,0); x=np.abs(x); m=co[lips>.5]; top=m[:,2].max(); front=m[:,1].min(); half=np.abs(m[:,0]).max(); st=paint.st
    lo=top-.0005-.010*st(.3,1.15,x/half); hi=top+.0125-.012*st(.25,1.2,x/half)
    tache=np.clip(st(lo-.0015,lo+.0015,z)*(1-st(hi-.003,hi+.001,z))*(1-st(half*1.02,half*1.2,x))*(y<front+.03)*hit*(1-st(.3,.8,l)),0,1)
    hairs=np.clip(.62+.30*paint.fuzz(2048,.8),.1,1.4); k=(tache*.88)[...,None]; d=d*(1-k)+hairs[...,None]*np.array([.47,.45,.43])*k
    Image.fromarray((np.clip(d,0,1)*255).astype("uint8")).save("out/skin.jpg",quality=88)
    f=np.asarray(Image.fromarray((np.clip(L[...,0],0,1)*255).astype("uint8")).resize((1024,1024),Image.LANCZOS)).astype(float)/255; b_=np.asarray(Image.fromarray((f*255).astype("uint8")).filter(ImageFilter.GaussianBlur(9))).astype(float)/255
    paint.normals(np.clip(.5+(f-b_)*1.3,0,1),2.4).save("out/skin_n.jpg",quality=85)
    paint.rest(BROW,HAIR); paint.cut(f"assets/hair/{HAIR}/{HAIR}_diffuse.png","hair",1024,[.17,.165,.155]); paint.cut(f"assets/eyebrows/{BROW}/{BROW}.png","brows",512,[.085,.08,.075])
    s=Image.open("assets/clothes/shoes01/shoes01_diffuse.png").convert("RGB").resize((512,512),Image.LANCZOS); Image.fromarray((np.asarray(s)*.55).astype("uint8")).save("out/shoes.jpg",quality=88); suit()
def glasses(b,o,rig):
    """Round wire glasses, sized from his own eyes and held by the head bone."""
    e=np.array([v.co[:] for v in o["eyes"].data.vertices]); L=e[e[:,0]>0]; ex=(L[:,0].min()+L[:,0].max())/2; ez=(L[:,2].min()+L[:,2].max())/2-.004; front=e[:,1].min()-.014
    sk=np.array([v.co[:] for v in b.data.vertices]); near=sk[(np.abs(sk[:,2]-ez)<.012)&(np.abs(sk[:,0])<.12)]; side=near[(near[:,1]>front+.045)&(near[:,1]<front+.08)]; wide=np.abs(side[:,0]).max()+.002; print('eyes',ex,'side',wide)
    bm=bmesh.new(); R=.0225
    def tube(pts,r,closed=False,n=6):
        pts=[Vector(p) for p in pts]; rings=[]; m=len(pts)
        for i,p in enumerate(pts):
            t=(pts[(i+1)%m]-pts[i-1]) if closed else (pts[min(i+1,m-1)]-pts[max(i-1,0)]); t.normalize(); u=t.cross(Vector((0,0,1)) if abs(t.z)<.9 else Vector((0,1,0))).normalized(); v=t.cross(u)
            rings.append([bm.verts.new(p+u*r*math.cos(a)+v*r*math.sin(a)) for a in [2*math.pi*k/n for k in range(n)]])
        for i in range(m if closed else m-1):
            A,B=rings[i],rings[(i+1)%m]; off=0 if not closed or i<m-1 else min(range(n),key=lambda q:sum((A[k].co-B[(k+q)%n].co).length for k in range(n)))
            for k in range(n): bm.faces.new((A[k],A[(k+1)%n],B[(k+1+off)%n],B[(k+off)%n]))
    for g in(1,-1):
        tube([(g*ex+R*1.08*math.cos(a),front+.10*max(0,abs(ex*g+R*math.cos(a))-ex),ez+R*.92*math.sin(a)) for a in np.linspace(0,2*np.pi,28,endpoint=False)],.0011,True)
        x=g*(ex+R*1.08); tube([(x,front+.002,ez+.004),(x+(g*wide-x)*.42,front+.028,ez+.005),(x+(g*wide-x)*.85,front+.062,ez+.005),(g*wide,front+.098,ez+.004),(g*(wide-.001),front+.112,ez-.012)],.0011)
    w=ex-R*1.08; tube([(-w,front,ez+.005),(-w*.5,front-.003,ez+.0085),(0,front-.004,ez+.0095),(w*.5,front-.003,ez+.0085),(w,front,ez+.005)],.0011)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("glasses"); bm.to_mesh(me); bm.free(); me.uv_layers.new(name="uv"); ob=bpy.data.objects.new("glasses",me); bpy.context.scene.collection.objects.link(ob)
    ob.parent=rig; ob.vertex_groups.new(name="head").add(range(len(me.vertices)),1,"REPLACE"); ob.modifiers.new("rig","ARMATURE").object=rig; [setattr(p,"use_smooth",True) for p in me.polygons]
    m=mat("glasses",(.10,.075,.05),rough=.3); m.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value=.9; me.materials.append(m); o["glasses"]=ob
def shoulders(o,rig):
    """A jacket has padded shoulders, so lift the cloth over the ends of the collar bones."""
    j=np.array(rig.data.bones["upperarm_l"].head_local); print("shoulder",j)
    for v in o["outfit"].data.vertices:
        x=abs(v.co.x); w=float(paint.st(j[0]-.09,j[0]-.005,x)*(1-paint.st(j[0]+.015,j[0]+.075,x))*paint.st(j[2]-.045,j[2]+.02,v.co.z)); v.co.z+=PAD*w
PAD=.013
def make_curator(textures=True,hair=None,down=27):
    global HAIR; HAIR=hair or HAIR
    if not os.path.exists("out/whites.jpg"): [Image.new("RGB",(4,4)).save(f"out/{n}.jpg") for n in("whites","whites_n")]
    b,o,rig=make(brow=BROW,hair=HAIR,textures=False,painter=painter if textures else None,down=down,skin=SKIN,outfit="male_elegantsuit01",shoes="shoes01",macro=BODY,face=FACE_)
    o["outfit"].data.materials.clear(); o["outfit"].data.materials.append(mat("suit",tex="out/outfit.jpg",normal="out/outfit_n.jpg",rough=.9)); glasses(b,o,rig); shoulders(o,rig); return b,o,rig
def curator_clips(rig):
    M=move.Mover(rig); r=lambda a,z:list(range(a,z)); A={}; feet=dict(plant=(0.112,11,(.0,.01)))
    # he waits with his hands behind his back, as people who look after museums do
    back={sd:dict(at=(g*.06,.185+.035*(g<0),.05),elbow=(g*.8,.5,.1),fingers=(-g*.6,-.12,-.8),palm=(-g*.25,1,0),grip=2.1,to="pelvis") for sd,g in(("l",1),("r",-1))}
    A["stand"]=M.clip("stand","111_28",r(100,250),loop=20,hands=back,**feet); A["think"]=M.clip("think","111_28",r(288,384),loop=16,**feet)
    A["proud"]=M.clip("proud","79_69",r(48,74),loop=8,hands=move.hips(),**feet); return A
if __name__=="__main__":
    try:
        setup(); b,o,rig=make_curator(); A=curator_clips(rig); s=bpy.context.scene; c=studio(400,560,16)
        for k,ob in o.items(): print(k,len(ob.data.vertices))
        def pose(n,t): a=A[n]; rig.animation_data.action=a; rig.animation_data.action_slot=a.slots[0]; s.frame_set(int(a.frame_range[1]*t)); bpy.context.view_layer.update()
        pose("stand",0); h=rig.pose.bones["head"].head; z=h.z+.09
        shot(c,(h.x+.35,h.y-1.6,z+.03),(h.x,h.y,z),95,"c_face.png"); shot(c,(.9,-5,1.4),(0,0,.9),75,"c_stand.png")
        for n in A:
            pose(n,.4); shot(c,(.7,-3.6,1.5),(0,0,1.22),85,f"c_{n}1.png")
        pose("stand",.5); shot(c,(3.4,-1,1.5),(0,0,1.22),85,"c_side.png")
    except Exception: traceback.print_exc()
    done()
