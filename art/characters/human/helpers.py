# Draws the faces of the three helpers that Rae can phone: python helpers.py skip|boomer|chase. Run each in a working folder of its own.
# They are only ever seen as small pictures, so they borrow the captain's training shirt in another colour.
import sys
import captain as C
from captain import *
WHO={
"skip":dict(face={"head/head-square":.25,"head/head-oval":.2,"nose/nose-scale-horiz-incr":.25,"chin/chin-width-incr":.2,"eyebrows/eyebrows-trans-up":.1},
  body=dict(gender=1.0,age=.80,muscle=.55,weight=.58,proportions=.65,height=.55,race=dict(asian=.2,caucasian=.45,african=.35)),
  skin="middleage_lightskinned_male_diffuse",tone=(1.35,[.66,.555,.475]),hair="short02",dark=[.055,.052,.050],brow="eyebrow006",brows=[.05,.045,.042],beard=(.62,[.36,.35,.34]),shirt=[.018,.032,.085],smile=1.1,turn=.35),
"boomer":dict(face={"head/head-square":.55,"nose/nose-scale-horiz-incr":.3,"chin/chin-width-incr":.45,"chin/chin-prominent-incr":.2},
  body=dict(gender=1.0,age=.60,muscle=.80,weight=.72,proportions=.6,height=.7,race=dict(asian=0,caucasian=1,african=0)),
  skin="young_lightskinned_male_diffuse3",tone=(1.10,[1.0,.86,.77]),hair="short01",dark=[.15,.085,.036],brow="eyebrow001",brows=[.14,.085,.045],beard=(.34,[.42,.28,.17]),shirt=[.42,.12,.008],smile=1.3,open=.22,turn=-.35),
"chase":dict(face={"head/head-oval":.5,"nose/nose-scale-horiz-incr":.3,"chin/chin-width-decr":.15},
  body=dict(gender=1.0,age=.47,muscle=.55,weight=.36,proportions=.85,height=.6,race=dict(asian=0,caucasian=.15,african=.85)),
  skin="young_darkskinned_male_diffuse",tone=(1.0,[1.0,.97,.93]),hair="short04",dark=[.006,.005,.005],brow="eyebrow012",brows=[.012,.010,.009],beard=(0,[.05,.04,.03]),shirt=[.008,.085,.05],smile=1.2,turn=.35),
}
def painter(b,o,lips):
    st=paint.st; d=load(f"assets/skins/textures/{W['skin']}.png"); L=(d@[.3,.59,.11])[...,None]; bl=soft(L[...,0],14)[...,None]; p,t_=W["tone"]
    d=L+(d-L)*.85; d=d*np.clip(1+(L-bl)*1.6,.65,1.25); d=(np.clip(d,0,1)**p)*t_*(1+.012*paint.fuzz(2048,1.2)+.02*paint.fuzz(2048,18))[...,None]
    uv,t,co,vi=tri(b); inb=b.vertex_groups["body"].index; ok=np.array([any(g.group==inb for g in v.groups) for v in b.data.vertices]); t=t[ok[vi[t]].all(-1)]
    P,hit=paint.spread(uv,t,np.concatenate([co[vi],lips[vi][:,None]],-1),2048); x,y,z,l=np.moveaxis(P,-1,0); ax=np.abs(x); m=co[lips>.5]; top=m[:,2].max(); low=m[:,2].min(); front=m[:,1].min(); half=np.abs(m[:,0]).max(); back=y-front
    much,shade=W["beard"]; edge=np.interp(back,[0,.03,.06,.085,.11],[low+.001,top-.012,top-.006,top+.022,top+.066])
    jaw=(1-st(edge-.005,edge+.005,z))*st(low-.040,low-.022,z+back*.30)*(1-st(.100,.110,back)); tache=st(top-.002,top+.001,z)*(1-st(top+.009,top+.014,z))*(1-st(half*1.0,half*1.25,ax))*(back<.035)
    beard=soft(np.clip(np.maximum(jaw,tache),0,1)*hit*(z>low-.12)*(1-st(.05,.5,l)),3)*(1-st(.3,.8,l)); hairs=st(-1.0,1.5,.7*paint.fuzz(2048,.5)+.5*paint.fuzz(2048,1.0))
    k=(beard*much*(.75+.5*hairs)).clip(0,.95)[...,None]; d=d*(1-k)+np.array(shade)*(.6+.6*hairs[...,None])*k
    if who=="boomer":   # too much sun on the nose and cheeks
        red=soft(((back<.045)&(z>top+.012)&(z<top+.055)&hit)*1.,28)[...,None]*.55; d=d*(1-red+red*np.array([1.0,.80,.76]))
    Image.fromarray((np.clip(d,0,1)*255).astype("uint8")).save("out/skin.jpg",quality=90)
    f=np.asarray(Image.fromarray((np.clip(L[...,0],0,1)*255).astype("uint8")).resize((1024,1024),Image.LANCZOS)).astype(float)/255; paint.normals(np.clip(.5+(f-soft(f,9))*1.0,0,1),2.0).save("out/skin_n.jpg",quality=88)
    paint.rest(W["brow"],W["hair"]); paint.cut(f"assets/hair/{W['hair']}/{W['hair']}_diffuse.png","hair",1024,W["dark"]); paint.cut(f"assets/eyebrows/{W['brow']}/{W['brow']}.png","brows",512,W["brows"])
    Image.new("RGB",(64,64),(200,200,200)).save("out/shoes.jpg"); kit(o["outfit"])
    # the captain's red becomes the helper's own colour
    c=load("out/outfit.jpg")**2; r=paint.st(.02,.07,c[...,0]-c[...,2]*1.6)*(c[...,1]<c[...,0]*.35); c=c*(1-r[...,None])+(c[...,:1]/.36)*np.array(W["shirt"])*r[...,None]; Image.fromarray((np.clip(c,0,1)**.5*255).astype("uint8")).save("out/outfit.jpg",quality=90)
if __name__=="__main__":
    try:
        who=sys.argv[-1]; W=WHO[who]; os.makedirs("out",exist_ok=True); os.makedirs("blend",exist_ok=True); setup()
        if not os.path.exists("out/whites.jpg"): [Image.new("RGB",(4,4)).save(f"out/{n}.jpg") for n in("whites","whites_n")]
        b,o,rig=make(brow=W["brow"],hair=W["hair"],painter=painter,textures=False,down=27,skin=W["skin"],outfit=C.SUIT,shoes="shoes05",macro=W["body"],face=W["face"])
        o["outfit"].data.materials.clear(); o["outfit"].data.materials.append(mat("kit",tex="out/outfit.jpg",normal="out/outfit_n.jpg",rough=.9))
        for ob in [b,*o.values()]:
            if ob.data.shape_keys and "smile" in ob.data.shape_keys.key_blocks: ob.data.shape_keys.key_blocks["smile"].slider_max=2; ob.data.shape_keys.key_blocks["smile"].value=W["smile"]; ob.data.shape_keys.key_blocks["brows"].value=.25; ob.data.shape_keys.key_blocks["open"].value=W.get("open",0)
        M=move.Mover(rig); a=M.clip("stand","111_28",list(range(2,165)),loop=20,flat=True,twist=20,apart=3.2); rig.animation_data.action=a; rig.animation_data.action_slot=a.slots[0]; bpy.context.scene.frame_set(0); bpy.context.view_layer.update()
        c=studio(384,384,40); h=rig.pose.bones["head"].head; z=h.z+.07
        shot(c,(h.x+W["turn"]*1.5,h.y-1.6,z+.03),(h.x,h.y,z),165,f"{who}.png")
    except Exception: traceback.print_exc()
    done()
