# Builds Rae: body, clothes, expressions, lowered-arm shape and recorded movements.
import sys,traceback,os,gzip,numpy as np; from man import *; import bmesh,paint,move
U=os.path.abspath("../human/mpfb2/src/mpfb/data/targets/expression/units/caucasian")
FACES={"smile":{"mouth-corner-puller":.75,"eye-left-slit":.25,"eye-right-slit":.25,"mouth-elevation":.1},"open":{"mouth-open":.62},"brows":{"eyebrows-left-up":.8,"eyebrows-right-up":.8,"eyebrows-left-inner-up":.3,"eyebrows-right-inner-up":.3},"frown":{"eyebrows-left-down":.7,"eyebrows-right-down":.7,"mouth-compression":.4},"blink":{"eye-left-closure":1,"eye-right-closure":1}}
def tgt(n):
    r={}
    for l in gzip.open(f"{U}/{n}.target.gz","rt"):
        w=l.split()
        if len(w)==4 and w[0][0]!="#": r[int(w[0])]=(float(w[1])*.1,-float(w[3])*.1,float(w[2])*.1)
    return r
def deltas(n): 
    out={}
    for f,mix in FACES.items():
        d=np.zeros((n,3))
        for t,w in mix.items():
            for i,v in tgt(t).items(): d[i]+=np.array(v)*w
        out[f]=d
    return out
def follow(path,D):
    rows=[];on=False
    for l in open(path):
        w=l.split()
        if w[:1]==["verts"]: on=True; continue
        if on:
            if not w: continue
            if not w[0].isdigit(): break
            rows.append(([int(w[0])]*3,[1,0,0]) if len(w)==1 else ([int(q) for q in w[:3]],[float(q) for q in w[3:6]]))
    I=np.array([r[0] for r in rows]); W=np.array([r[1] for r in rows]); return {f:np.einsum("nk,nkc->nc",W,d[I]) for f,d in D.items()}
def tri(ob):
    me=ob.data; me.calc_loop_triangles(); uv=np.zeros(len(me.loops)*2); me.uv_layers[0].data.foreach_get("uv",uv); vi=np.zeros(len(me.loops),int); me.loops.foreach_get("vertex_index",vi); t=np.zeros(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get("loops",t); co=np.zeros(len(me.vertices)*3); me.vertices.foreach_get("co",co); return uv.reshape(-1,2),t.reshape(-1,3),co.reshape(-1,3),vi
def morph(ob,D):
    n=len(ob.data.vertices); co=np.zeros(n*3); ob.data.vertices.foreach_get("co",co); ob.shape_key_add(name="Basis",from_mix=False)
    for f,d in D.items(): k=ob.shape_key_add(name=f,from_mix=False); k.data.foreach_set("co",(co.reshape(-1,3)+d[:n]).ravel())
def keep(ob,fn):
    bm=bmesh.new(); bm.from_mesh(ob.data); dead=[v for v in bm.verts if not fn(v,bm)]; bmesh.ops.delete(bm,geom=dead,context="VERTS"); bm.to_mesh(ob.data); bm.free()
def make(brow="eyebrow012",hair="short01",textures=True,painter=None,down=27,tailor=None,**more):
    b,o=build(hair=hair,brow=brow,**more); rig=b.parent; rig.name="rig"
    D=deltas(len(b.data.vertices))
    lips=np.zeros(len(b.data.vertices)); li=b.vertex_groups["lips"].index
    for v in b.data.vertices:
        for g in v.groups:
            if g.group==li: lips[v.index]=g.weight
    if painter: painter(b,o,lips)
    elif textures:
        uv,t,co,vi=tri(b); inb=b.vertex_groups["body"].index; ok=np.array([any(g.group==inb for g in v.groups) for v in b.data.vertices]); t=t[ok[vi[t]].all(-1)]
        paint.skin("assets/skins/textures/young_lightskinned_male_diffuse3.png",uv,t,co[vi],lips[vi])
        uv,t,co,vi=tri(o["outfit"]); paint.whites(uv,t,co[vi]); paint.rest(brow,hair)
    P={"eyes":"eyes/high-poly/high-poly","brows":f"eyebrows/{brow}/{brow}","lashes":"eyelashes/eyelashes01/eyelashes01","teeth":"teeth/teeth_base/teeth_base"}
    for k in("brows","lashes","teeth"): morph(o[k],follow(f"assets/{P[k]}.mhclo",D))
    # what the clothes and shoes hide is really taken away
    masks=[(m.vertex_group,m.invert_vertex_group) for m in b.modifiers if m.type=="MASK"]
    for m in [m for m in b.modifiers if m.type=="MASK"]: b.modifiers.remove(m)
    bare=tailor(b,o,rig) if tailor else set()   # skin that shows after all, because the clothes were cut shorter
    ix={n:b.vertex_groups[n].index for n,_ in masks}; morph(b,D)
    gone=set()
    for v in b.data.vertices:
        G={g.group for g in v.groups if g.weight>.5}
        if any((ix[n] in G)==inv for n,inv in masks) and v.index not in bare: gone.add(v.index)
    keep(b,lambda v,bm:v.index not in gone); keep(o["shoes"],lambda v,bm:v.co.z<.115)
    for k,ob in {"skin":b,**o}.items(): ob.name=k; ob.data.name=k; [setattr(p,"use_smooth",True) for p in ob.data.polygons]
    # the pictures just painted
    I=lambda f:"out/"+f
    def put(ob,m): ob.data.materials.clear(); ob.data.materials.append(m)
    put(b,mat("skin",tex=I("skin.jpg"),normal=I("skin_n.jpg"),nstr=.5,rough=.5,sss=.1)); put(o["outfit"],mat("whites",tex=I("whites.jpg"),normal=I("whites_n.jpg"),rough=.9)); put(o["shoes"],mat("shoes",tex=I("shoes.jpg"),rough=.6)); put(o["eyes"],mat("eyes",tex="blend/eyes.png",alpha=True,rough=.08)); put(o["teeth"],mat("teeth",tex=I("teeth.jpg"),rough=.3))
    for k in("brows","lashes","hair"): put(o[k],mat(k,tex="blend/"+k+".png",alpha=True,rough=.75))
    lower_arms(b,o,rig,down)
    return b,o,rig
def ease_shoulders(ob,rig,far=.17,rounds=26):
    """Spreads the bend of each shoulder over the cloth around it, so that it neither folds nor balloons."""
    me=ob.data; n=len(me.vertices); names=[q.name for q in ob.vertex_groups]; use=[i for i,q in enumerate(names) if q in rig.data.bones]; at={g:k for k,g in enumerate(use)}; W=np.zeros((n,len(use))); co=np.zeros(n*3); me.vertices.foreach_get("co",co); co=co.reshape(-1,3)
    for v in me.vertices:
        for q in v.groups:
            if q.group in at: W[v.index,at[q.group]]=q.weight
    W/=np.maximum(W.sum(1,keepdims=True),1e-6); e=np.array([x.vertices[:] for x in me.edges]); m=np.zeros(n)
    for sd in "lr": m=np.maximum(m,1-paint.st(far*.55,far,np.linalg.norm(co-np.array(rig.data.bones[f"upperarm_{sd}"].head_local),axis=1)))
    for _ in range(rounds):
        s=W.copy(); c=np.ones(n); np.add.at(s,e[:,0],W[e[:,1]]); np.add.at(s,e[:,1],W[e[:,0]]); np.add.at(c,e[:,0],1); np.add.at(c,e[:,1],1); W+=(s/c[:,None]-W)*m[:,None]
    for i in np.nonzero(m)[0]:
        top=set(np.argsort(W[i])[-4:]); t=W[i][list(top)].sum()
        for k,g in enumerate(use):
            if k in top and W[i,k]>1e-3: ob.vertex_groups[g].add([int(i)],W[i,k]/t,"REPLACE")
            else: ob.vertex_groups[g].remove([int(i)])
def lower_arms(b,o,rig,down=27):
    """Makes 'arms nearly down' the model's own shape, so hanging arms do not swell the shoulders."""
    from mathutils import Matrix
    ease_shoulders(o["outfit"],rig)
    bpy.context.view_layer.objects.active=rig; bpy.context.view_layer.update()
    for sd,g in(("l",1),("r",-1)):
        for q,a in((f"clavicle_{sd}",5),(f"upperarm_{sd}",down)):
            pb=rig.pose.bones[q]; m=pb.matrix.copy(); at=m.to_translation(); pb.matrix=Matrix.Translation(at)@Matrix.Rotation(np.radians(g*a),4,"Y")@Matrix.Translation(-at)@m; bpy.context.view_layer.update()
    arm=[m for m in o["outfit"].modifiers if m.type=="ARMATURE"][0]; arm.use_deform_preserve_volume=True
    cs=o["outfit"].modifiers.new("cs","CORRECTIVE_SMOOTH"); cs.iterations=18; cs.factor=.6; cs.smooth_type="LENGTH_WEIGHTED"
    dg=bpy.context.evaluated_depsgraph_get(); dg.update()
    for ob in(o["outfit"],b):
        n=len(ob.data.vertices); e=np.zeros(n*3); ob.evaluated_get(dg).data.vertices.foreach_get("co",e); old=np.zeros(n*3); ob.data.vertices.foreach_get("co",old)
        if ob.data.shape_keys:
            for k in ob.data.shape_keys.key_blocks: c=np.zeros(n*3); k.data.foreach_get("co",c); k.data.foreach_set("co",c+e-old)
        ob.data.vertices.foreach_set("co",e); ob.data.update()
    o["outfit"].modifiers.remove(cs); arm.use_deform_preserve_volume=False
    bpy.ops.object.mode_set(mode="POSE"); bpy.ops.pose.armature_apply(selected=False); bpy.ops.object.mode_set(mode="OBJECT")
def clips(rig):
    M=move.Mover(rig); r=lambda a,z:list(range(a,z)); A={}
    feet=dict(plant=(.112,9,(.035,-.02)))
    # one hand at the beard, with the other arm folded under it: nobody else thinks like this
    chin=dict(r=dict(at=(-.055,-.238,.268),elbow=(-.45,-.15,-1),fingers=(.35,.25,.9),palm=(.25,1,.1),grip=2.6),l=dict(at=(-.075,-.215,-.012),elbow=(.7,.15,-.7),fingers=(-1,-.15,.12),palm=(-.1,.35,1)))
    A["stand"]=M.clip("stand","111_28",r(2,165),loop=20,twist=20,**feet)
    a,l=move.cycle("08_01",8,24); A["walk"]=M.clip("walk","08_01",r(a,a+l+1),loop=0,inplace=True,twist=20,apart=1)
    A["crouch"]=M.clip("crouch","77_08",r(74,106),loop=8,level=False); A["think"]=M.clip("think","111_28",r(288,384),loop=16,hands=chin,**feet)
    A["cheer"]=M.clip("cheer","79_69",r(92,126),loop=10,level=False,**feet)
    A["proud"]=M.clip("proud","79_69",r(48,74),loop=8,hands=move.hips(),**feet); return A
