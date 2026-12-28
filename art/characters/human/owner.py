# Builds the team's owner: a heavy, bald man in a midnight blue suit, with a wine-red tie and a trimmed beard.
from curator import *
from captain import load,soft
import curator
FACE_={"head/head-square":.45,"nose/nose-scale-horiz-incr":.3,"nose/nose-hump-incr":.2,"chin/chin-width-incr":.35,"eyebrows/eyebrows-trans-down":.2,"torso/torso-scale-horiz-decr":.35}
BODY=dict(gender=1.0,age=.84,muscle=.46,weight=.76,proportions=.55,height=.6,race=dict(asian=.15,caucasian=.65,african=.2))
SKIN="middleage_lightskinned_male_diffuse"; HAIR="short02"; BROW="eyebrow001"
def suit(ob):
    A="assets/clothes/male_elegantsuit01/male_elegantsuit01_"; N=2048; d=load(A+"diffuse.png"); L=d@[.3,.59,.11]; st=paint.st
    dark=1-st(.22,.42,L); sat=d.max(-1)-d.min(-1); cloth=dark*(1-st(.06,.12,sat))
    uv,t,co,vi=tri(ob); P,hit=paint.spread(uv,t,co[vi],N); x,y,z=np.moveaxis(P,-1,0)
    det=np.clip(L/(soft(L,10)+.02),.6,1.35)[...,None]; fold=np.clip(L/(soft(L,70)+.02),.75,1.2)[...,None]; weave=(1+.03*paint.fuzz(N,.6)+.02*paint.fuzz(N,9))[...,None]
    wool=np.array([.075,.098,.185])*det*fold*weave
    tie=st(.05,.11,sat)*(z>.98); shirt=np.clip(1-cloth-tie,0,1)
    c=wool*cloth[...,None]+(d*[1.0,.985,.95])*shirt[...,None]+(np.array([.40,.045,.075])*(.55+.9*L[...,None]))*tie[...,None]
    # a gold silk handkerchief in the breast pocket
    pk=(np.abs(x-.105)<.030)&(np.abs(z-ZP-(x-.105)*.10)<.008)&(y<0)&(cloth>.5); pk=soft(pk*1.,1.2)[...,None]; c=c*(1-pk)+np.array([.80,.58,.24])*pk
    Image.fromarray((np.clip(c,0,1)*255).astype("uint8")).save("out/outfit.jpg",quality=88)
    g=np.asarray(Image.fromarray((np.clip(L*1.6,0,1)*255).astype("uint8")).filter(ImageFilter.GaussianBlur(3)).resize((1024,1024))).astype(float)/255; paint.normals(g,3.2).save("out/outfit_n.jpg",quality=88)
def painter(b,o,lips):
    global ZP
    sh=[v.co.z for v in o["outfit"].data.vertices]; ZP=max(sh)-.24; st=paint.st
    d=load(f"assets/skins/textures/{SKIN}.png"); L=(d@[.3,.59,.11])[...,None]; bl=soft(L[...,0],14)[...,None]
    d=L+(d-L)*.78; d=d*np.clip(1+(L-bl)*2.2,.6,1.25); d=(np.clip(d,0,1)**1.25)*[.82,.715,.625]*(1+.012*paint.fuzz(2048,1.2)+.018*paint.fuzz(2048,18))[...,None]
    uv,t,co,vi=tri(b); inb=b.vertex_groups["body"].index; ok=np.array([any(g.group==inb for g in v.groups) for v in b.data.vertices]); t=t[ok[vi[t]].all(-1)]
    P,hit=paint.spread(uv,t,np.concatenate([co[vi],lips[vi][:,None]],-1),2048); x,y,z,l=np.moveaxis(P,-1,0); ax=np.abs(x); m=co[lips>.5]; top=m[:,2].max(); low=m[:,2].min(); front=m[:,1].min(); half=np.abs(m[:,0]).max(); back=y-front
    # a trimmed silver beard: thick round the mouth and chin, neat on the cheeks
    edge=np.interp(back,[0,.03,.06,.085,.11],[low+.002,top-.010,top-.002,top+.030,top+.078])
    jaw=(1-st(edge-.004,edge+.004,z))*st(low-.032,low-.020,z+back*.30)*(1-st(.104,.116,back))
    tache=st(top-.001,top+.002,z)*(1-st(top+.011,top+.015,z))*(1-st(half*1.05,half*1.25,ax))*(back<.035)
    corner=(1-st(.005,.009,np.abs(ax-half*1.14)))*(z<top+.009)*(z>low-.01)*(back<.04)
    # the skin of the scalp is blotchy in the photograph, so calm it down towards the forehead's colour
    e=np.array([v.co[:] for v in o["eyes"].data.vertices]); ez=(e[:,2].min()+e[:,2].max())/2
    up=st(ez+.045,ez+.075,z)*hit; up=np.maximum(up,st(.075,.10,back)*st(ez-.05,ez-.02,z)*hit*(1-st(.0,.004,ax-.0915)*(back<.115))); up=soft(up,10)[...,None]; brow_=d[(np.abs(z-ez-.05)<.012)&(ax<.03)&hit].mean(0)
    d=d*(1-up*.8)+brow_*(1+.03*paint.fuzz(2048,1.5)+.05*paint.fuzz(2048,40))[...,None]*up*.8
    # hair shaved close round the back and sides, and nothing on top
    e=np.array([v.co[:] for v in o["eyes"].data.vertices]); ez=(e[:,2].min()+e[:,2].max())/2; crown=co[:,2].max(); hairline=np.interp(back,[.05,.085,.12,.19],[ez+.075,ez+.055,ez+.060,ez+.045])
    crop=st(.058,.080,back)*(1-st(hairline-.012,hairline+.014,z))*st(ez-.075,ez-.045,z+back*.10)*hit*(1-st(.0,.012,ax-.088)*(1-st(.012,.03,np.abs(z-ez+.012)))*0); crop=soft(crop,6)
    k=np.clip(crop*(.42+.16*paint.fuzz(2048,.7)),0,.62)[...,None]; d=d*(1-k)+np.array([.17,.16,.155])*k
    face=hit&(z>low-.12); beard=np.clip(np.maximum.reduce([jaw*.86,tache,corner*.9]),0,1)*face*(1-st(.05,.5,l)); beard=soft(beard,3)*(1-st(.3,.8,l))
    hairs=st(-1.0,1.5,.7*paint.fuzz(2048,.5)+.5*paint.fuzz(2048,1.0)); chin=st(.03,.0,back) if False else 1-st(.012,.05,back)
    tone=(np.array([.085,.075,.07])*(1-chin[...,None])+np.array([.23,.215,.205])*chin[...,None])*(.55+.95*hairs[...,None])
    k=(beard*(.62+.32*hairs))[...,None]; d=d*(1-k)+tone*k
    lp=st(.3,.9,l)[...,None]; d=d*(1-lp*.15)+np.array([.42,.24,.21])*lp*.15
    Image.fromarray((np.clip(d,0,1)*255).astype("uint8")).save("out/skin.jpg",quality=88)
    f=np.asarray(Image.fromarray((np.clip(L[...,0],0,1)*255).astype("uint8")).resize((1024,1024),Image.LANCZOS)).astype(float)/255; paint.normals(np.clip(.5+(f-soft(f,9))*1.2,0,1),2.3).save("out/skin_n.jpg",quality=85)
    paint.rest(BROW,HAIR); paint.cut(f"assets/hair/{HAIR}/{HAIR}_diffuse.png","hair",1024,[.105,.100,.098]); paint.cut(f"assets/eyebrows/{BROW}/{BROW}.png","brows",512,[.020,.017,.016])
    s=load("assets/clothes/shoes01/shoes01_diffuse.png",512); Image.fromarray((s*[120,85,65]).clip(0,255).astype("uint8")).save("out/shoes.jpg",quality=88); suit(o["outfit"])
def make_owner(textures=True,down=27):
    if not os.path.exists("out/whites.jpg"): [Image.new("RGB",(4,4)).save(f"out/{n}.jpg") for n in("whites","whites_n")]
    b,o,rig=make(brow=BROW,hair=HAIR,textures=False,painter=painter if textures else None,down=down,skin=SKIN,outfit="male_elegantsuit01",shoes="shoes01",macro=BODY,face=FACE_)
    o["outfit"].data.materials.clear(); o["outfit"].data.materials.append(mat("suit",tex="out/outfit.jpg",normal="out/outfit_n.jpg",rough=.9)); bpy.data.objects.remove(o.pop("hair")); shoulders(o,rig); return b,o,rig
def owner_clips(rig):
    M=move.Mover(rig); r=lambda a,z:list(range(a,z)); A={}; feet=dict(plant=(0.12,13,(.0,.02)))
    # one hand held in the other, in front of him
    front={sd:dict(at=(g*.085,-.235-.04*(g<0),-.035),elbow=(g*.9,.25,-.1),fingers=(-g*.7,.0,-.7),palm=(-g*.2,1,0),grip=1.7,to="pelvis") for sd,g in(("l",1),("r",-1))}
    A["stand"]=M.clip("stand","111_28",r(2,165),loop=20,hands=front,**feet); A["think"]=M.clip("think","111_28",r(288,384),loop=16,**feet)
    A["proud"]=M.clip("proud","79_69",r(48,74),loop=8,hands=move.hips(),**feet); return A
if __name__=="__main__":
    try:
        setup(); b,o,rig=make_owner(); A=owner_clips(rig); s=bpy.context.scene; c=studio(400,560,12)
        def pose(n,t): a=A[n]; rig.animation_data.action=a; rig.animation_data.action_slot=a.slots[0]; s.frame_set(int(a.frame_range[1]*t)); bpy.context.view_layer.update()
        pose("stand",0); h=rig.pose.bones["head"].head; z=h.z+.09
        shot(c,(h.x+.35,h.y-1.6,z+.03),(h.x,h.y,z),95,"c_face.png"); shot(c,(.9,-5,1.4),(0,0,.9),75,"c_stand.png")
        shot(c,(h.x+1.4,h.y+.7,z+.1),(h.x,h.y,z),95,"c_back.png")
        for n in("think",): pose(n,.4); shot(c,(.7,-3.6,1.5),(0,0,1.2),80,f"c_{n}2.png")
    except Exception: traceback.print_exc()
    done()
