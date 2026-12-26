# Builds the captain: a fit young man in a red training shirt and navy joggers, with a short beard. He is always seen sitting down.
from hero import *
from PIL import Image,ImageFilter
FACE_={"head/head-oval":.35,"head/head-rectangular":.2,"chin/chin-width-incr":.15,"chin/chin-prominent-incr":.2,"nose/nose-hump-incr":.1,"nose/nose-scale-horiz-incr":.15,"eyebrows/eyebrows-trans-down":.15,"torso/torso-scale-horiz-decr":.2}
BODY=dict(gender=1.0,age=.53,muscle=.72,weight=.42,proportions=.85,height=.62,race=dict(asian=.25,caucasian=.6,african=.15))
SKIN="young_lightskinned_male_diffuse2"; HAIR="short04"; BROW="eyebrow012"; SUIT="male_casualsuit06"
load=lambda f,n=2048:np.asarray(Image.open(f).convert("RGB").resize((n,n),Image.LANCZOS)).astype(float)/255
soft=lambda a,r:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype("uint8")).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
def kit(ob):
    A=f"assets/clothes/{SUIT}/{SUIT}_"; d=load(A+"diffuse.png"); L=d@[.3,.59,.11]; st=paint.st; N=2048
    ao=np.asarray(Image.open(A+"ao.png").convert("L").resize((N,N))).astype(float)/255
    uv,t,co,vi=tri(ob); P,hit=paint.spread(uv,t,co[vi],N); x,y,z=np.moveaxis(P,-1,0); ax=np.abs(x)
    jeans=st(.03,.12,d[...,2]-d[...,0]); jeans=soft(jeans,3); 
    # which part is shirt: every piece of cloth that lies mostly above the hips and is not blue
    par=list(range(len(co)))
    def f(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for p in ob.data.polygons:
        vs=list(p.vertices); [par.__setitem__(f(a),f(vs[0])) for a in vs[1:]]
    root=np.array([f(i) for i in range(len(co))]); top={r:np.median(co[root==r][:,2]) for r in set(root)}; print("cloth pieces",{int(k):(round(float(v),2),int((root==k).sum())) for k,v in top.items()})
    S,_=paint.spread(uv,t,np.array([[1. if top[r]>1.05 else 0.] for r in root])[vi],N); shirt=st(.4,.6,S[...,0])
    # the shirt comes with a badge: paint it out
    badge=soft(((d.max(-1)-d.min(-1))>.10)*(shirt>.5)*1.,5)>.04; L=np.where(badge,soft(L,40),L)
    det=np.clip(L/(soft(L,12)+.03),.72,1.22); fold=np.clip(L/(soft(L,60)+.03),.62,1.25); sh=(.52+.48*np.clip(.5*det+.5*fold,0,1.2))*(.4+.6*ao)
    red=np.array([.36,.018,.024]); navy=np.array([.035,.05,.105]); cream=np.array([.80,.74,.60])
    c=np.where((shirt>.5)[...,None],red,navy)*1.0
    # the front of the hem meets the lap when he sits, so it takes the colour of the trousers there
    lap=(z<co[:,2][np.array([top[r]>1.05 for r in root])].min()+.05)&(ax<.11)&(y<.0)&(shirt>.5); c=np.where(lap[...,None],navy,c)
    # cream collar, cuffs and shoulder piping, and a cream stripe down each leg
    V=co[np.array([top[r]>1.05 for r in root])]; hi=V[:,2].max(); arm=np.abs(V[:,0]).max(); lo=V[:,2].min(); print("shirt",lo,hi,arm)
    # the arm hangs at a slant, so measure along it
    along=ax*.77-z*.64; far=(np.abs(V[:,0])*.77-V[:,2]*.64)[np.abs(V[:,0])>arm*.8].max(); cuff=st(far-.030,far-.027,along)*(ax>arm*.7)*(shirt>.5); pipe=(1-st(.0045,.0065,np.abs(y-(V[:,1].min()*.35+V[:,1].max()*.65))))*(ax>.075)*(z>hi-.16)*(shirt>.5)
    J=co[~np.array([top[r]>1.05 for r in root])]; zs=np.linspace(.08,1,24); yc=[]
    for q in zs:
        w=J[np.abs(J[:,2]-q)<.03]
        if len(w)<4: yc.append(yc[-1] if yc else 0); continue
        e=np.abs(w[:,0]); yc.append(np.median(w[e>np.quantile(e,.92)][:,1]))
    yc=np.convolve(np.pad(yc,2,mode="edge"),np.ones(5)/5,"valid"); stripe=(1-st(.012,.0145,np.abs(y-np.interp(z,zs,yc))))*(ax>np.interp(z,[.08,.5,1],[.16,.13,.10]))*(shirt<.5)*hit*(z<.97)
    k=np.clip(cuff+pipe+stripe,0,1)[...,None]; c=c*(1-k)+cream*k
    knit=(1+.05*paint.fuzz(N,.6)+.03*paint.fuzz(N,14))[...,None]; c=c*sh[...,None]*knit*1.25
    c=np.where((shirt<.5)[...,None],c*.95+.004,c)
    Image.fromarray((np.clip(c,0,1)**(1/2.0)*255).astype("uint8")).save("out/outfit.jpg",quality=87)
    # keep the big folds, but lose the denim's stitches
    n=np.asarray(Image.open(A+"normal.png").convert("RGB").resize((1024,1024),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))).astype("uint8"); Image.fromarray(n).save("out/outfit_n.jpg",quality=88)
def painter(b,o,lips):
    st=paint.st; d=load(f"assets/skins/textures/{SKIN}.png"); L=(d@[.3,.59,.11])[...,None]; bl=soft(L[...,0],14)[...,None]
    d=L+(d-L)*.85; d=d*np.clip(1+(L-bl)*1.2,.7,1.2); d=(np.clip(d,0,1)**1.3)*[.76,.645,.555]*(1+.012*paint.fuzz(2048,1.2)+.02*paint.fuzz(2048,18))[...,None]
    uv,t,co,vi=tri(b); inb=b.vertex_groups["body"].index; ok=np.array([any(g.group==inb for g in v.groups) for v in b.data.vertices]); t=t[ok[vi[t]].all(-1)]
    P,hit=paint.spread(uv,t,np.concatenate([co[vi],lips[vi][:,None]],-1),2048); x,y,z,l=np.moveaxis(P,-1,0); ax=np.abs(x); m=co[lips>.5]; top=m[:,2].max(); low=m[:,2].min(); front=m[:,1].min(); half=np.abs(m[:,0]).max(); print("lips",top,low,front,half)
    back=y-front
    edge=np.interp(back,[0,.03,.06,.085,.11],[low+.001,top-.012,top-.006,top+.022,top+.066])           # a neat line on the cheek
    jaw=(1-st(edge-.004,edge+.004,z))*st(low-.030,low-.018,z+back*.30)*(1-st(.100,.110,back))
    tache=st(top-.002,top+.001,z)*(1-st(top+.009,top+.013,z))*(1-st(half*1.0,half*1.2,ax))*(back<.035)
    corner=(1-st(.004,.007,np.abs(ax-half*1.12)))*(z<top+.008)*(z>low-.01)*(back<.04)
    face=hit&(z>low-.12); beard=np.clip(np.maximum.reduce([jaw,tache,corner*.8]),0,1)*face*(1-st(.05,.5,l)); beard=soft(beard,3)*(1-st(.3,.8,l))
    hairs=st(-1.0,1.5,.7*paint.fuzz(2048,.5)+.5*paint.fuzz(2048,1.0))
    k=(beard*(.50+.38*hairs))[...,None]; d=d*(1-k)+np.array([.075,.055,.045])*k
    lp=st(.3,.9,l)[...,None]; d=d*(1-lp*.12)+np.array([.42,.22,.2])*lp*.12
    Image.fromarray((np.clip(d,0,1)*255).astype("uint8")).save("out/skin.jpg",quality=88)
    f=np.asarray(Image.fromarray((np.clip(L[...,0],0,1)*255).astype("uint8")).resize((1024,1024),Image.LANCZOS)).astype(float)/255
    bb=np.asarray(Image.fromarray((beard*(hairs-.5)*255+127).clip(0,255).astype("uint8")).resize((1024,1024),Image.LANCZOS)).astype(float)/255-.5
    paint.normals(np.clip(.5+(f-soft(f,9))*.8+bb*.5,0,1),1.8).save("out/skin_n.jpg",quality=85)
    paint.rest(BROW,HAIR); paint.cut(f"assets/hair/{HAIR}/{HAIR}_diffuse.png","hair",1024,[.011,.009,.008]); paint.cut(f"assets/eyebrows/{BROW}/{BROW}.png","brows",512,[.022,.017,.014])
    s=load("assets/clothes/shoes05/shoes05_diffuse.png",512); g=s.mean(-1,keepdims=True); Image.fromarray(((g+(s-g)*.15).clip(0,1)*[250,247,240]).astype("uint8")).save("out/shoes.jpg",quality=88)
    kit(o["outfit"])
def make_captain(textures=True,down=27):
    if not os.path.exists("out/whites.jpg"): [Image.new("RGB",(4,4)).save(f"out/{n}.jpg") for n in("whites","whites_n")]
    b,o,rig=make(brow=BROW,hair=HAIR,painter=painter if textures else None,textures=False,down=down,skin=SKIN,outfit=SUIT,shoes="shoes05",macro=BODY,face=FACE_)
    o["outfit"].data.materials.clear(); o["outfit"].data.materials.append(mat("kit",tex="out/outfit.jpg",normal="out/outfit_n.jpg",rough=.9)); return b,o,rig
def captain_clips(rig):
    # every one of his movements is a recording of somebody sitting on a low stool
    M=move.Mover(rig); r=lambda a,z:list(range(a,z)); A={}; f=dict(seat=(.50,dict(l=(.20,-.60,16),r=(-.19,-.44,14))))
    A["stand"]=M.clip("stand","13_05",r(560,716),loop=20,**f); A["think"]=M.clip("think","13_04",r(424,506),loop=16,**f)
    A["proud"]=M.clip("proud","13_06",r(884,1000),loop=16,**f); A["crouch"]=M.clip("crouch","13_05",r(178,262),loop=14,level=False,**f); return A
if __name__=="__main__":
    try:
        setup(); b,o,rig=make_captain(); A=captain_clips(rig); s=bpy.context.scene; c=studio(400,480,14)
        bpy.ops.mesh.primitive_cube_add(location=(0,.12,.22)); q=bpy.context.object; q.scale=(.5,.22,.22)
        def pose(n,t): a=A[n]; rig.animation_data.action=a; rig.animation_data.action_slot=a.slots[0]; s.frame_set(int(a.frame_range[1]*t)); bpy.context.view_layer.update()
        for n in A:
            pose(n,.4); B=lambda k:rig.pose.bones[k].head; print(n,"pelvis",[round(v,3) for v in B("pelvis")],"feet",[round(v,3) for k in("foot_l","ball_l","foot_r","ball_r") for v in B(k)])
            q.location=(B("pelvis").x,B("pelvis").y+.05,.21); shot(c,(1.0,-3.0,1.3),(0,-.1,.72),75,f"c_{n}.png")
        pose("stand",.1); h=rig.pose.bones["head"].head; shot(c,(h.x+.35,h.y-1.6,h.z+.1),(h.x,h.y,h.z+.07),110,"c_face.png")
        pose("stand",.5); shot(c,(3.2,-.4,1.1),(0,-.1,.68),75,"c_side.png")
    except Exception: traceback.print_exc()
    done()
