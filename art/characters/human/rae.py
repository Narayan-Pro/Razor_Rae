# Builds Rae: hero.py's man in cricket whites, with a shaved head, a full dark beard, a white towelling headband and wristbands.
# python rae.py draws him for checking. export.py makes the model from it.
from hero import *
from PIL import Image,ImageFilter,ImageDraw
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
SKIN="assets/skins/textures/young_lightskinned_male_diffuse3.png"; SHELLS=7; DEEP=.0125
MARK={}
def soft(a,r): lo,hi=a.min(),a.max(); k=max(hi-lo,1e-6); return np.asarray(Image.fromarray(((a-lo)/k*255).astype("uint8")).filter(ImageFilter.GaussianBlur(r))).astype(float)/255*k+lo
def places(co,lips,eyes):
    m=co[lips>.5]; ez=(eyes[:,2].min()+eyes[:,2].max())/2
    MARK.update(top=m[:,2].max(),low=m[:,2].min(),front=m[:,1].min(),half=np.abs(m[:,0]).max(),ez=ez,crown=co[:,2].max())
def growth(x,y,z,l):
    """How thick the beard is at a place on the face, from 0 to 1."""
    st=paint.st; top,low,front,half,ez=(MARK[k] for k in("top","low","front","half","ez")); ax=np.abs(x); back=y-front
    # its upper edge: under the lower lip, round the mouth, across the cheek and up in front of the ear
    edge=np.interp(back,[0,.012,.030,.050,.070,.088,.106],[low-.004,low+.002,top-.006,top-.002,top+.008,top+.030,ez+.012])
    jaw=(1-st(edge-.006,edge+.005,z))*st(low-.058,low-.036,z-np.maximum(back-.050,0)*.55)*(1-st(.098,.110,back))
    tache=st(top+.0005,top+.004,z)*(1-st(top+.012,top+.017,z))*(1-st(half*1.12,half*1.42,ax))*(back<.040)
    side=(1-st(.0055,.012,np.abs(ax-half*1.20)))*(z<top+.011)*(z>low-.02)*(back<.045)
    return np.clip(np.maximum.reduce([jaw,tache,side]),0,1)*(1-st(.05,.45,l))*(z>low-.10)*(back<.13)
def painter(b,o,lips):
    N=2048; st=paint.st; d=np.asarray(Image.open(SKIN).convert("RGB")).astype(float)/255
    uv,t,co,vi=tri(b); inb=b.vertex_groups["body"].index; ok=np.array([any(g.group==inb for g in v.groups) for v in b.data.vertices]); t=t[ok[vi[t]].all(-1)]
    e=np.array([v.co[:] for v in o["eyes"].data.vertices]); places(co[ok],lips[ok],e); MARK["lips"]=lips.copy()
    P,hit=paint.spread(uv,t,np.concatenate([co[vi],lips[vi][:,None]],-1),N); x,y,z,l=np.moveaxis(P,-1,0); back=y-MARK["front"]; ez=MARK["ez"]
    d=d**1.12*[1.0,.945,.88]
    # the photograph has a shadow of hair on the scalp, so calm it to the colour of the forehead
    brow_=np.median(d[(np.abs(z-ez-.05)<.010)&(np.abs(x)<.03)&(back<.05)&hit],0); up=st(ez+.055,ez+.080,z)*hit; up=np.maximum(up,st(.105,.125,back)*st(ez-.045,ez-.015,z)*hit); up=soft(up,10)[...,None]
    L=d@[.3,.59,.11]; fine=np.clip(L/(soft(L,9)+.02),.85,1.12)[...,None]; d=d*(1-up*.88)+brow_*fine*(1+.05*paint.fuzz(N,45))[...,None]*up*.88
    # what is left of the hair, shaved to nothing: a faint grey round the back and sides
    shade=soft(st(.075,.110,back)*(1-st(ez+.045,ez+.075,z))*st(ez-.075,ez-.04,z)*hit,8)[...,None]; d=d*(1-shade*.13*(1+.5*paint.fuzz(N,.7)[...,None]).clip(0,2))
    d*=1+.018*paint.fuzz(N,1.2)[...,None]+.02*paint.fuzz(N,14)[...,None]
    g=growth(x,y,z,l)*hit; g=np.maximum(soft(g,9)*.9,soft(g,22)*.7)*(1-st(.2,.6,l)); hairs=st(-1.1,1.4,.7*paint.fuzz(N,.5)+.5*paint.fuzz(N,1.0))
    k=(st(.0,1,g)*.55+g*(.15+.30*hairs)).clip(0,.95)[...,None]; d=d*(1-k)+np.array([.105,.068,.048])*(.6+.7*hairs[...,None])*k
    Image.fromarray((np.clip(d,0,1)*255).astype("uint8")).save("out/skin.jpg",quality=88)
    paint.normals(np.asarray(Image.fromarray((np.clip(.5+.10*paint.fuzz(N,1.3)-.2*g*(hairs-.5),0,1)*255).astype("uint8")).resize((1024,1024))).astype(float)/255,1.1).save("out/skin_n.jpg",quality=85)
    uv,t,co,vi=tri(o["outfit"]); paint.whites(uv,t,co[vi]); trim(b.parent,uv,t,co[vi]); paint.rest("eyebrow012","short01"); towel(); strands()
CUT=.80   # how far down the upper arm the sleeves reach
def along(rig,sd,P):
    q=rig.data.bones[f"upperarm_{sd}"]; a,z=np.array(q.head_local),np.array(q.tail_local); d=z-a; n=np.linalg.norm(d); d/=n; w=P-a; t=w@d; return t/n,w-t[...,None]*d,d,n,a
def trim(rig,uv,t,pos):
    """A green and a gold line round the end of each sleeve."""
    c=np.asarray(Image.open("out/whites.jpg")).astype(float)/255; st=paint.st
    for sd,g in(("l",1),("r",-1)):
        # only the sleeve itself, because other bits of cloth share its place in the picture
        s,off,_,_,_=along(rig,sd,pos); near=(pos[:,0]*g>.12)&(np.linalg.norm(off,axis=-1)<.13)&(pos[:,2]>1.0)&(s<CUT+.04); P,hit=paint.spread(uv,t[near[t].all(-1)],pos,c.shape[0]); s,off,_,n,_=along(rig,sd,P); far=(CUT-s)*n; on=hit*(P[...,0]*g>.12)*(np.linalg.norm(off,axis=-1)<.13)*(P[...,2]>1.0)
        for lo,hi,col in((-.05,.016,[.035,.19,.12]),(.019,.022,[.72,.50,.16])): k=(st(lo-.0008,lo+.0008,far)*(1-st(hi-.0008,hi+.0008,far))*on)[...,None]; c=c*(1-k)+np.array(col)*(.4+.6*c)*k
    Image.fromarray((c.clip(0,1)*255).astype("uint8")).save("out/whites.jpg",quality=88)
def tailor(b,o,rig):
    """Cuts the long sleeves short, with a loose hem, and says which skin that uncovers."""
    ob=o["outfit"]; bare=set(); co=np.array([v.co[:] for v in b.data.vertices])
    for sd,g in(("l",1),("r",-1)):
        s,off,d,n,a=along(rig,sd,co); arm={b.vertex_groups[k].index for k in(f"upperarm_{sd}",f"lowerarm_{sd}",f"hand_{sd}") if k in b.vertex_groups}|{q.index for q in b.vertex_groups if q.name.endswith("_"+sd) and any(k in q.name for k in("arm","hand","thumb","index","middle","ring","pinky"))}
        for v in b.data.vertices:
            if s[v.index]>CUT-.28 and sum(q.weight for q in v.groups if q.group in arm)>.5:
                bare.add(v.index); slim=float(1-paint.st(CUT-.14,CUT-.03,s[v.index]))   # inside the sleeve the arm keeps clear of the cloth
                if slim>0: v.co-=Vector(off[v.index]/np.linalg.norm(off[v.index])*.012*slim)
        bm=bmesh.new(); bm.from_mesh(ob.data); dl=bm.verts.layers.deform.active; names={q.index for q in ob.vertex_groups if any(k in q.name for k in("upperarm_"+sd,"lowerarm_"+sd,"hand_"+sd))}; ms={v for v in bm.verts if sum(w for q,w in v[dl].items() if q in names)>.35}; mine=list(ms)
        geom=mine+[e for e in bm.edges if all(v in ms for v in e.verts)]+[f for f in bm.faces if all(v in ms for v in f.verts)]; at=Vector(a+d*n*CUT)
        r=bmesh.ops.bisect_plane(bm,geom=geom,plane_co=at,plane_no=Vector(d),clear_outer=True)
        rim=[e for e in bm.edges if e.is_boundary and all(abs((v.co-at)@Vector(d))<1e-4 and v.co.x*g>.12 for v in e.verts)]
        for v in bm.verts:
            if sum(w for q,w in v[dl].items() if q in names)<.35: continue
            q,w,_,_,_=along(rig,sd,np.array(v.co[:])); 
            if q<.45: continue
            v.co+=Vector(w/np.linalg.norm(w)*.010*paint.st(.45,CUT,q))
        # a turned-in hem, so that the sleeve has a thickness
        e=bmesh.ops.extrude_edge_only(bm,edges=rim)["geom"]
        for v in [v for v in e if isinstance(v,bmesh.types.BMVert)]: w=Vector(along(rig,sd,np.array(v.co[:]))[1]); v.co-=w.normalized()*.004+Vector(d)*.014
        print("sleeve",sd,len(rim)); bm.to_mesh(ob.data); bm.free()
    # nobody sees the waist, so it is drawn in to keep clear of the shirt
    for v in b.data.vertices:
        if .86<v.co.z<1.32 and abs(v.co.x)<.21: k=1-.14*float(paint.st(.86,.94,v.co.z)*(1-paint.st(1.2,1.32,v.co.z))); v.co.x*=k; v.co.y=.01+(v.co.y-.01)*k
    return bare
def towel():
    n=512; a=paint.fuzz(n,1.1)*.6+paint.fuzz(n,2.2)*.5; a=(a+np.roll(a,(n//2,n//2),(0,1)))/2; y,x=np.mgrid[0:n,0:n]; a=a+.55*np.sin(x*2*np.pi*32/n)*(.6+.4*np.sin(y*2*np.pi*40/n))
    v=np.clip(.90+.035*a,0,1); Image.fromarray((np.stack([v,v*.985,v*.955],-1).clip(0,1)*255).astype("uint8")).save("out/band.jpg",quality=86); paint.normals(np.clip(.5+.16*a,0,1),3.2).save("out/band_n.jpg",quality=62)
def strands():
    """The beard's hairs: one strip of the picture for each layer, with fewer and thinner hairs further out."""
    r=np.random.default_rng(3); W,Hh=2048,512; out=[]
    for k in range(SHELLS):
        f=k/(SHELLS-1); im=Image.new("RGBA",(W,Hh),(38,24,17,0)); dr=ImageDraw.Draw(im)
        for _ in range(int(15000*(1-f)**.55+4200)):
            x,y=r.uniform(-20,W),r.uniform(-60,Hh); n=r.uniform(26,64); a=r.normal((x/W-.5)*.5,.30); bend=r.normal(0,.35); c=np.array([1,.68,.50])*r.uniform(20,62)*(.75+.5*f)
            if r.random()<.10: c=np.array([1,.62,.40])*r.uniform(70,105)
            pts=[]
            for s in np.linspace(0,1,5): pts.append((x,y)); x+=np.sin(a+bend*s)*n/4; y+=np.cos(a+bend*s)*n/4
            dr.line(pts,fill=(*[int(q) for q in c.clip(0,255)],255),width=3 if r.random()<.75-.5*f else 2)
        out.append(np.asarray(im))
    a=np.concatenate(out,0).astype(float); al=a[...,3]; Image.fromarray(np.dstack([a[...,:3],al]).astype("uint8")).resize((1024,256*SHELLS),Image.LANCZOS).save("out/beard.webp",quality=86,exact=True); Image.open("out/beard.webp").save("blend/beard.png")
def solid(name,V,F,UV,W,rig,keys=None):
    """A mesh that moves with the skeleton. W has the bones and shares of every corner, and keys the way each expression moves it."""
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],F); u=me.uv_layers.new(name="uv"); ix=np.zeros(len(me.loops),int); me.loops.foreach_get("vertex_index",ix); u.data.foreach_set("uv",np.array(UV)[ix].ravel()); ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth=True
    for i,ws in enumerate(W):
        for n,w in ws.items(): (ob.vertex_groups.get(n) or ob.vertex_groups.new(name=n)).add([i],w,"REPLACE")
    if keys:
        ob.shape_key_add(name="Basis",from_mix=False)
        for f,d in keys.items(): k=ob.shape_key_add(name=f,from_mix=False); k.data.foreach_set("co",(np.array(V)+d).ravel())
    ob.parent=rig; m=ob.modifiers.new("arm","ARMATURE"); m.object=rig; return ob
def beard(b,rig,fresh):
    me=b.data; n=len(me.vertices); co=np.zeros(n*3); me.vertices.foreach_get("co",co); co=co.reshape(-1,3); N=np.array([v.normal[:] for v in me.vertices]); g=growth(*co.T,MARK["lips_now"]); names={q.index:q.name for q in b.vertex_groups}
    # two rounds of smoothing keep the edge from following the corners of the face
    edges=np.array([e.vertices[:] for e in me.edges]); 
    for _ in range(1): s=g.copy(); c=np.ones(n); np.add.at(s,edges[:,0],g[edges[:,1]]); np.add.at(s,edges[:,1],g[edges[:,0]]); np.add.at(c,edges[:,0],1); np.add.at(c,edges[:,1],1); g=.5*g+.5*s/c
    P=[p.vertices[:] for p in me.polygons if max(g[list(p.vertices)])>.04 and MARK["lips_now"][list(p.vertices)].max()<.6]; used=sorted({i for p in P for i in p}); at={i:k for k,i in enumerate(used)}; U=np.array(used)
    K={k.name:np.array([q.co[:] for q in k.data])-co for k in me.shape_keys.key_blocks[1:]}; x,y,z=co[U].T; back=y-MARK["front"]
    # longer on the chin than on the cheeks and the lip
    long=np.interp(z,[MARK["low"]-.045,MARK["low"]-.012,MARK["top"]+.004,MARK["ez"]],[1.0,.95,.42,.16])*np.interp(back,[0,.03,.09],[1,.85,.55]); u=.5+np.arctan2(x,-(y-MARK["front"]-.085))/(2*np.pi)*1.45; v=(z-back*.35-(MARK["low"]-.095))/.20
    V=[];F=[];UV=[];W=[];D={k:[] for k in K}; ws=[{names[q.group]:q.weight for q in me.vertices[i].groups if names[q.group] in rig.data.bones} for i in used]
    for s in range(SHELLS):
        f=(s+.35)/SHELLS; off=N[U]*(DEEP*f*long*np.clip(g[U]*1.35-.12,0,1))[:,None]; off[:,2]-=.0045*f*f*long*np.clip(g[U],0,1); base=len(V); V+=list(co[U]+off); W+=ws; F+=[tuple(base+at[i] for i in p) for p in P]
        # past its edge the layers thin out, by sliding down into the skin
        V[base:]=[q-nn*.0025*(1-min(1,gg*2.2)) for q,nn,gg in zip(V[base:],N[U],g[U])]
        UV+=list(np.stack([u*1.0,1-(s+np.clip(1-v,.01,.99))/SHELLS],-1)); [D[k].append(K[k][U]) for k in K]
    ob=solid("beard",V,F,UV,W,rig,{k:np.concatenate(d) for k,d in D.items()}); q=len(P); fresh and edge(ob,co[U],[p for p in F[:q]],np.array(UV[:len(U)]),MARK["lips_now"][U]); return ob
def edge(ob,P,F,UV,lips):
    """Thins the hairs out along the beard's own edge, which the corners of the mesh are too far apart to follow."""
    im=np.asarray(Image.open("out/beard.webp").convert("RGBA")).copy(); w,h=1024,im.shape[0]//SHELLS; T=np.array([(f[0],f[i],f[i+1]) for f in F for i in range(1,len(f)-1)]); many=growth(*P.T,lips); T=T[np.argsort(many[T].mean(1))]   # where two places share a spot, the thicker one wins
    uv=np.stack([UV[:,0],1-(1-UV[:,1])*SHELLS],-1); out,hit=paint.spread(uv,T,np.concatenate([P,lips[:,None]],-1),1024); g=soft(growth(*np.moveaxis(out,-1,0))*hit,10); g=np.asarray(Image.fromarray((g*255).clip(0,255).astype("uint8")).resize((w,h),Image.LANCZOS)).astype(float)/255
    r=np.random.default_rng(5); cl=np.asarray(Image.fromarray((r.random((h//5,w//2))*255).astype("uint8")).resize((w,h),Image.BICUBIC)).astype(float)/255
    for s in range(SHELLS): f=s/(SHELLS-1); keep_=paint.st(-.06,.10,g-(.16+.42*f)-(cl-.5)*.42); im[s*h:(s+1)*h,:,3]=(im[s*h:(s+1)*h,:,3]*keep_).astype("uint8")
    Image.fromarray(im).save("out/beard.webp",quality=48,alpha_quality=35,method=6,exact=True); Image.fromarray(im).save("blend/beard.png")
def rounder(b):
    """Rounds off the top of the head, now that there is no hair over it."""
    bm=bmesh.new(); bm.from_mesh(b.data); z0=MARK["ez"]+.030; E=[e for e in bm.edges if all(v.co.z>z0 for v in e.verts)]; bm.normal_update(); mid={}
    keys=[l for l in bm.verts.layers.shape.values()]; N={}
    for e in E:
        p,q=e.verts; d=q.co-p.co; bulge=(p.normal-q.normal).dot(d)*-.125; N[(round((p.co.x+q.co.x)*5e4),round((p.co.y+q.co.y)*5e4),round((p.co.z+q.co.z)*5e4))]=(p.normal+q.normal).normalized()*bulge
    old=set(bm.verts); bmesh.ops.subdivide_edges(bm,edges=E,cuts=1,use_grid_fill=True)
    for v in bm.verts:
        if v in old: continue
        k=N.get(tuple(round(c*1e5) for c in v.co))
        if k is None: k=sum((N.get(tuple(round(c*1e5) for c in e.other_vert(v).co),Vector()) for e in v.link_edges),Vector())/max(1,len(v.link_edges))*1.5
        mid[v]=k
    for v,k in mid.items():
        v.co+=k
        for l in keys: v[l]=v[l]+k
    bm.to_mesh(b.data); bm.free(); [setattr(p,"use_smooth",True) for p in b.data.polygons]
def ring(name,skin,rig,at,axis,front,h,out,turns,bone=None,tilt=0,seg=72,plump=.0042):
    """A towelling band pulled over a part of the body: h is half its width, and out is how far it stands off the skin."""
    me=skin.data; T=BVHTree.FromPolygons([v.co[:] for v in me.vertices],[p.vertices[:] for p in me.polygons]); axis=Vector(axis).normalized(); front=(Vector(front)-axis*Vector(front).dot(axis)).normalized(); side=axis.cross(front); rows=9; R=np.zeros((rows,seg))
    for j in range(rows):
        c=Vector(at)+axis*(h*(j/(rows-1)*2-1))
        for i in range(seg):
            a=2*math.pi*i/seg; d=front*math.cos(a)+side*math.sin(a); c2=c+axis*(tilt*(1-math.cos(a))/2); hit=T.ray_cast(c2+d*.22,-d,.215); R[j,i]=(.22-hit[3]) if hit[0] is not None else np.nan
    R=np.nanmax(np.stack([np.roll(R,q,1) for q in(-1,0,1)]),0); R=np.where(np.isnan(R),np.nanmedian(R),R)
    # elastic pulls straight across hollows and does not dig into bumps
    for _ in range(6): R=np.maximum(R,(np.roll(R,1,1)+np.roll(R,-1,1))/2*.999)
    for _ in range(3): R=(R+np.roll(R,1,1)+np.roll(R,-1,1))/3
    R=np.maximum(R,(R.max(0)*.35+R*.65)); V=[];UV=[];F=[]
    prof=[(-1,-.006)]+[(math.sin(t)*1.0,plump*math.cos(t)**.55) for t in np.linspace(-1.45,1.45,11)]+[(1,-.006)]; m=len(prof)
    for q,(p,r) in enumerate(prof):
        for i in range(seg+1):
            a=2*math.pi*i/seg; d=front*math.cos(a)+side*math.sin(a); rr=np.interp((p+1)/2*(rows-1),range(rows),R[:,i%seg]); V.append(Vector(at)+axis*(h*p+tilt*(1-math.cos(a))/2)+d*(rr+out+r)); UV.append((i/seg*turns,q/(m-1)*turns*2*h/(2*math.pi*np.median(R))))
    for q in range(m-1):
        for i in range(seg): a=q*(seg+1)+i; F.append((a,a+1,a+seg+2,a+seg+1))
    names={q.index:q.name for q in skin.vertex_groups}; kd=KDTree(len(me.vertices)); [kd.insert(v.co,v.index) for v in me.vertices]; kd.balance(); W=[]
    for v in V:
        if bone: W.append({bone:1}); continue
        w={}
        for _,i,dist in kd.find_n(v,4):
            for q in me.vertices[i].groups:
                if names[q.group] in rig.data.bones: w[names[q.group]]=w.get(names[q.group],0)+q.weight
        t=sum(w.values()); W.append({k:x/t for k,x in sorted(w.items(),key=lambda e:-e[1])[:4]})
    return solid(name,V,F,UV,W,rig)
def make_rae(textures=True):
    if not os.path.exists("whites.png"): Image.new("RGB",(4,4),(230,)*3).save("whites.png")   # man.py's first draft of the clothes, not used here
    if not textures:
        def look(b,o,lips): uv,t,co,vi=tri(b); inb=b.vertex_groups["body"].index; ok=np.array([any(g.group==inb for g in v.groups) for v in b.data.vertices]); places(co[ok],lips[ok],np.array([v.co[:] for v in o["eyes"].data.vertices]))
    b,o,rig=make(brow="eyebrow012",hair="short01",textures=False,painter=painter if textures else look,tailor=tailor)
    bpy.data.objects.remove(o.pop("hair")); li=b.vertex_groups["lips"].index; MARK["lips_now"]=np.array([next((g.weight for g in v.groups if g.group==li),0) for v in b.data.vertices])
    o["beard"]=beard(b,rig,textures); rounder(b); m=mat("beard",tex="blend/beard.png",alpha=True,rough=.7); o["beard"].data.materials.append(m)
    zc=MARK["ez"]+.0585; near=np.array([v.co[:] for v in b.data.vertices]); h_=near[np.abs(near[:,2]-zc)<.02]; cy=(h_[:,1].min()+h_[:,1].max())/2
    band=ring("band",b,rig,(0,cy,zc),(0,0,1),(0,-1,0),.0185,.0012,8,bone="head",tilt=-.018); parts=[band]
    for sd in"lr":
        q=rig.data.bones[f"lowerarm_{sd}"]; a,z=q.head_local,q.tail_local; d=(z-a).normalized(); parts.append(ring("cuff"+sd,b,rig,z-d*.052,d,(0,-1,0),.036,.0012,3,seg=48))
    bpy.ops.object.select_all(action="DESELECT"); [p.select_set(True) for p in parts]; bpy.context.view_layer.objects.active=band; bpy.ops.object.join(); band.data.materials.clear(); band.data.materials.append(mat("band",tex="out/band.jpg",normal="out/band_n.jpg",rough=.95)); o["band"]=band
    return b,o,rig
if __name__=="__main__":
    try:
        setup(); b,o,rig=make_rae("fast" not in sys.argv); A=clips(rig); s=bpy.context.scene; c=studio(420,560,14)
        def pose(n,t): a=A[n]; rig.animation_data.action=a; rig.animation_data.action_slot=a.slots[0]; s.frame_set(int(a.frame_range[1]*t)); bpy.context.view_layer.update()
        pose("stand",0); h=rig.pose.bones["head"].head; z=h.z+.07
        shot(c,(h.x+.35,h.y-1.6,z+.03),(h.x,h.y,z),95,"c_face.png"); shot(c,(h.x+1.5,h.y-.25,z+.03),(h.x,h.y,z),95,"c_side.png"); shot(c,(h.x-.9,h.y+1.4,z+.1),(h.x,h.y,z),95,"c_back.png"); shot(c,(.9,-5,1.4),(0,0,.95),75,"c_stand.png"); shot(c,(-1.1,-2.6,1.45),(0,0,1.25),70,"c_top.png")
    except Exception: traceback.print_exc()
    done()
