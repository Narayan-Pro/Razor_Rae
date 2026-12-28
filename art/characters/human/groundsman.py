# Builds the groundsman: a sturdy, sunburnt man in muddy green overalls, with a greying beard. Run it in his own working folder.
from hero import *
from PIL import Image,ImageFilter
FACE_={"head/head-square":.55,"nose/nose-scale-horiz-incr":.45,"nose/nose-hump-incr":.15,"chin/chin-width-incr":.35,"eyebrows/eyebrows-trans-down":.35,"torso/torso-scale-horiz-incr":.35}
BODY=dict(gender=1.0,age=.74,muscle=.62,weight=.66,proportions=.55,height=.47,race=dict(asian=.2,caucasian=.6,african=.2))
SKIN="middleage_lightskinned_male_diffuse2"; HAIR="short02"; BROW="eyebrow001"; SUIT="male_worksuit01"
load=lambda f,n=2048:np.asarray(Image.open(f).convert("RGB").resize((n,n),Image.LANCZOS)).astype(float)/255
soft=lambda a,r:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype("uint8")).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
def overalls(ob,rig):
    A=f"assets/clothes/{SUIT}/{SUIT}_"; d=load(A+"diffuse.png"); L=d@[.3,.59,.11]; st=paint.st; N=2048
    ao=np.asarray(Image.open(A+"ao.png").convert("L").resize((N,N))).astype(float)/255
    uv,t,co,vi=tri(ob); P,hit=paint.spread(uv,t,co[vi],N); x,y,z=np.moveaxis(P,-1,0)
    blue=st(.08,.2,d[...,2]-d[...,0]); white=st(.9,.97,L)*(1-blue)*hit
    det=np.clip(L/(soft(L,22)+.03),.55,1.4); v=(.55+.45*det)*(.45+.55*ao)
    green=v[...,None]*np.array([.115,.135,.075])*1.05*(1+.10*paint.fuzz(N,.7)+.06*paint.fuzz(N,16))[...,None]
    worn=(st(.25,1.9,paint.fuzz(N,24)))[...,None]*.35; green=green*(1-worn)+green*1.45*worn
    # mud on the knees and down to the boots
    mud=np.clip(st(.62,.10,z) if False else (1-st(.10,.62,z)),0,1)*st(-.7,1.1,paint.fuzz(N,9)*.6+paint.fuzz(N,30)*.7+(1-st(.05,.35,z))*1.5+.3)
    knee=np.exp(-((z-.50)/.055)**2)*(y<0)*st(-.6,1.,paint.fuzz(N,14)); mud=np.clip(np.maximum(mud*.8,knee*.55),0,1)[...,None]*hit[...,None]
    green=green*(1-mud)+np.array([.20,.135,.08])*(.8+.2*det)[...,None]*mud
    # a checked work shirt, drawn from the front so the lines hang straight
    s=lambda q,p,w:(np.abs((q/p)%1-.5)<w)*1.
    # on the sleeves the checks run along and around the arm, from a seam at the shoulder
    u,v_=x.copy(),z.copy()
    for sd,g in(("l",1),("r",-1)):
        q=rig.data.bones[f"upperarm_{sd}"]; top,end=np.array(q.head_local),np.array(q.tail_local); d=(end-top)/np.linalg.norm(end-top); w=P-top; along=w@d; off=w-along[...,None]*d; e1=np.cross(d,[0,1.,0]); e1/=np.linalg.norm(e1); turn=np.arctan2(off@e1,off[...,1]); arm=along>-.004
        arm&=(x*g>top[0]*g-.02)&(np.linalg.norm(off,axis=-1)<.12); u=np.where(arm,turn/(2*np.pi)*.05*8,u); v_=np.where(arm,along,v_)
    a=soft(s(u,.05,.17),1.2); b=soft(s(v_,.05,.17),1.2); c1=soft(s(u+.0125,.05,.028),.8); c2=soft(s(v_+.0125,.05,.028),.8)
    base=np.array([.56,.50,.40]); red=np.array([.36,.10,.07]); k=(a+b)[...,None]*.5; shirt=base*(1-k)+red*k; ln=np.clip(c1+c2,0,1)[...,None]*.55; shirt=shirt*(1-ln)+np.array([.10,.09,.12])*ln
    shirt=shirt*(1+.05*paint.fuzz(N,.7))[...,None]*(.5+.5*ao)[...,None]
    c=np.where(L[...,None]<.2,d*.8,d*.6); c=c*(1-blue[...,None])+green*blue[...,None]; c=c*(1-white[...,None])+shirt*white[...,None]
    Image.fromarray((np.clip(c,0,1)**(1/1.25)*255).astype("uint8")).save("out/outfit.jpg",quality=86)
    n=Image.open(A+"normal.png").convert("RGB").resize((1024,1024),Image.LANCZOS); n.save("out/outfit_n.jpg",quality=88)
def painter(b,o,lips):
    st=paint.st; d=load(f"assets/skins/textures/{SKIN}.png"); L=(d@[.3,.59,.11])[...,None]; bl=soft(L[...,0],14)[...,None]
    d=L+(d-L)*.8; d=d*np.clip(1+(L-bl)*2.6,.55,1.3); d=(np.clip(d,0,1)**1.3)*[.70,.60,.52]*(1+.016*paint.fuzz(2048,1.2)+.03*paint.fuzz(2048,18))[...,None]
    uv,t,co,vi=tri(b); inb=b.vertex_groups["body"].index; ok=np.array([any(g.group==inb for g in v.groups) for v in b.data.vertices]); t=t[ok[vi[t]].all(-1)]
    P,hit=paint.spread(uv,t,np.concatenate([co[vi],lips[vi][:,None]],-1),2048); x,y,z,l=np.moveaxis(P,-1,0); ax=np.abs(x); m=co[lips>.5]; top=m[:,2].max(); low=m[:,2].min(); front=m[:,1].min(); half=np.abs(m[:,0]).max(); print("lips",top,low,front,half)
    back=y-front
    edge=np.interp(back,[0,.03,.06,.085,.11],[low+.004,top-.004,top+.004,top+.026,top+.066])           # where the beard stops on the cheek
    jaw=(1-st(edge-.008,edge+.008,z))*st(low-.052,low-.026,z+back*.42)*(1-st(.105,.118,back))
    tache=st(top-.003,top+.001,z)*(1-st(top+.012,top+.018,z))*(1-st(half*1.05,half*1.3,ax))*(back<.035)
    face=hit&(z>low-.12); beard=np.clip(np.maximum(jaw,tache),0,1)*face*(1-st(.05,.5,l)); beard=soft(beard,4)*(1-st(.3,.8,l))
    hairs=st(-1.0,1.5,.7*paint.fuzz(2048,.5)+.5*paint.fuzz(2048,1.0)); grey=st(.35,1.5,paint.fuzz(2048,.7)+.8*(1-st(.0,.035,ax))*(z<low))
    k=(beard*(.52+.42*hairs))[...,None]; col=np.array([.10,.080,.068])*(1-grey[...,None])+np.array([.44,.42,.40])*grey[...,None]; d=d*(1-k)+col*k
    # dirty hands from a night's work
    arms=hit&(ax>.45); d=np.where(arms[...,None],d*(1-.35*st(.2,1.6,paint.fuzz(2048,8))*st(.55,.72,ax))[...,None],d)
    Image.fromarray((np.clip(d,0,1)*255).astype("uint8")).save("out/skin.jpg",quality=88)
    f=np.asarray(Image.fromarray((np.clip(L[...,0],0,1)*255).astype("uint8")).resize((1024,1024),Image.LANCZOS)).astype(float)/255
    bb=np.asarray(Image.fromarray((beard*(hairs-.5)*255+127).clip(0,255).astype("uint8")).resize((1024,1024),Image.LANCZOS)).astype(float)/255-.5
    paint.normals(np.clip(.5+(f-soft(f,9))*1.2+bb*.5,0,1),2.2).save("out/skin_n.jpg",quality=85)
    paint.rest(BROW,HAIR); paint.cut(f"assets/hair/{HAIR}/{HAIR}_diffuse.png","hair",1024,[.026,.022,.019]); paint.cut(f"assets/eyebrows/{BROW}/{BROW}.png","brows",512,[.045,.036,.03])
    q=load("assets/clothes/shoes01/shoes01_diffuse.png",512); mm=(paint.st(-.6,1.0,paint.fuzz(512,7)))[...,None]*.7; Image.fromarray(((q*.6*(1-mm)+np.array([.24,.17,.10])*mm).clip(0,1)*255).astype("uint8")).save("out/shoes.jpg",quality=88)
    overalls(o["outfit"],b.parent)
def shoulders(o,rig):
    """Broad, square shoulders under the shirt."""
    j=np.array(rig.data.bones["upperarm_l"].head_local); st=paint.st
    for v in o["outfit"].data.vertices:
        x=abs(v.co.x); w=float(st(j[0]-.10,j[0]-.01,x)*(1-st(j[0]+.02,j[0]+.085,x))*st(j[2]-.05,j[2]+.03,v.co.z)); v.co.z+=.016*w
def make_groundsman(textures=True,down=27):
    if not os.path.exists("out/whites.jpg"): [Image.new("RGB",(4,4)).save(f"out/{n}.jpg") for n in("whites","whites_n")]
    b,o,rig=make(brow=BROW,hair=HAIR,painter=painter if textures else None,textures=False,down=down,skin=SKIN,outfit=SUIT,shoes="shoes01",macro=BODY,face=FACE_)
    o["outfit"].data.materials.clear(); shoulders(o,rig); o["outfit"].data.materials.append(mat("overalls",tex="out/outfit.jpg",normal="out/outfit_n.jpg",rough=.95)); return b,o,rig
def groundsman_clips(rig):
    M=move.Mover(rig); r=lambda a,z:list(range(a,z)); A={}; feet=dict(plant=(0.125,13,(.02,-.02)))
    A["stand"]=M.clip("stand","111_28",r(100,250),loop=20,twist=20,drop=1,**feet); A["think"]=M.clip("think","111_28",r(288,384),loop=16,drop=1,**feet)
    A["proud"]=M.clip("proud","79_69",r(48,74),loop=8,hands=move.hips(),drop=1,**feet); return A
if __name__=="__main__":
    try:
        setup(); b,o,rig=make_groundsman(); A=groundsman_clips(rig); s=bpy.context.scene; c=studio(400,560,16)
        for k,ob in {"skin":b,**o}.items(): print(k,len(ob.data.vertices))
        def pose(n,t): a=A[n]; rig.animation_data.action=a; rig.animation_data.action_slot=a.slots[0]; s.frame_set(int(a.frame_range[1]*t)); bpy.context.view_layer.update()
        pose("stand",0); h=rig.pose.bones["head"].head; z=h.z+.08
        shot(c,(h.x+.35,h.y-1.6,z+.03),(h.x,h.y,z),95,"g_face.png"); shot(c,(.9,-5,1.4),(0,0,.9),75,"g_stand.png")
        for n in A: pose(n,.4); shot(c,(.7,-3.6,1.5),(0,0,1.22),85,f"g_{n}1.png")
        pose("stand",.5); shot(c,(3.4,-1,1.5),(0,0,1.22),85,"g_side.png")
    except Exception: traceback.print_exc()
    done()
