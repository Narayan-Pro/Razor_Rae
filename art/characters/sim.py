import bpy,numpy as np,sys,time
from scene import obj,reset
from poses import POSES,WHO
from parts import *
name=sys.argv[1]; use(WHO.get(name,'rae')); frames=int(sys.argv[2]); t0=time.time(); z=dict(np.load(f"m_{name}.npz")); J,X=POSES[name]; s=reset(); s.gravity=(0,0,-9.8)
def collider(V,T):
    o=obj("c",V,T,None,bpy.data.materials.new("x")); m=o.modifiers.new("d","DECIMATE"); m.ratio=min(1,9000/len(T)); bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier="d"); o.modifiers.new("c","COLLISION"); o.collision.thickness_outer=.004; o.collision.cloth_friction=12
collider(z["body_V"],z["body_T"])
def hem(b,key):
    L=[q for q in b.verts if q.is_boundary]; P=np.array([q.co for q in L],F)
    for k in"RL":
        if key=="shirt": a,t=sleeve(P,J,k); on=(np.abs(t)<.03)&(np.abs(a)<.05); ax=J["el"+k]-J["sh"+k]; to=-.006
        else: ax=J["an"+k]-J["kn"+k]; t=(P-J["an"+k])@(ax/np.linalg.norm(ax)); on=(np.abs(t-.038)<.03)&(ln(P-J["an"+k])<.2); to=.038
        ax=ax/np.linalg.norm(ax)
        for q,o_,t_ in zip(L,on,t):
            if o_: q.co=[float(c) for c in np.array(q.co)+ax*(to-t_)]
def cloth(key,vox,pinf,cutf,colf,shrink):
    o=obj(key,z[key+"0_V"],z[key+"0_T"],None,bpy.data.materials.new("y")); bpy.context.view_layer.objects.active=o; o.select_set(True)
    m=o.modifiers.new("r","REMESH"); m.mode="VOXEL"; m.voxel_size=vox; bpy.ops.object.modifier_apply(modifier="r"); m=o.modifiers.new("s","SMOOTH"); m.iterations=3; bpy.ops.object.modifier_apply(modifier="s")
    import bmesh; b=bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); P=np.array([q.co for q in b.verts],F); cut=cutf(P); bmesh.ops.delete(b,geom=[q for q,c in zip(b.verts,cut) if c],context="VERTS"); hem(b,key); b.to_mesh(o.data); b.free()
    P=np.empty(len(o.data.vertices)*3,F); o.data.vertices.foreach_get("co",P); P=P.reshape(-1,3); a=o.data.attributes.new("rest","FLOAT_VECTOR","POINT"); a.data.foreach_set("vector",P.ravel())
    g=o.vertex_groups.new(name="pin"); w=pinf(P); [g.add([int(i)],float(w[i]),"REPLACE") for i in np.nonzero(w>.01)[0]]
    c=o.modifiers.new("cl","CLOTH"); q=c.settings; q.quality=6; q.mass=.22; q.tension_stiffness=q.compression_stiffness=22; q.shear_stiffness=6; q.bending_stiffness=.05; q.tension_damping=q.compression_damping=8; q.air_damping=2; q.vertex_group_mass="pin"; q.shrink_min=-shrink; c.collision_settings.distance_min=.004; c.collision_settings.collision_quality=3; c.point_cache.frame_end=frames; return o,colf
def pin_s(P):
    d,q,h=torso(P,J); return np.maximum(ss(.07,.03,h[:,2]),ss(.115,.09,np.hypot(q[:,0],q[:,1]))*(q[:,2]>.1))
def cut_s(P):
    d,q,h=torso(P,J); c=(h[:,2]<.0)|((np.hypot(q[:,0],q[:,1]-.01)<.074)&(q[:,2]>.1))
    for k in"RL": a,t=sleeve(P,J,k); c|=(t>-.006)&(a<.02)&(a>-.2)&(ln(P-J["el"+k])<.17)
    return c
def pin_p(P): h=rotq(P,J["pelvis"],J["Rp"]); return ss(-.025,.005,h[:,2])
def cut_p(P):
    h=rotq(P,J["pelvis"],J["Rp"]); c=h[:,2]>.023
    for k in"RL": A,K=J["an"+k],J["kn"+k]; c|=((P-A)@((A-K)/np.linalg.norm(A-K))>.038)&(ln(P-A)<.16)
    return c
O=[cloth("shirt",.0092,pin_s,cut_s,shirtcol,.085),cloth("pants",.0105,pin_p,cut_p,pantscol,.085)]
for f in range(1,frames+1): s.frame_set(f)
dg=bpy.context.evaluated_depsgraph_get()
for (o,colf),key in zip(O,("shirt","pants")):
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); n=bpy.data.objects.new("n",me); bpy.context.collection.objects.link(n)
    m=n.modifiers.new("s","SUBSURF"); m.levels=m.render_levels=2; e=n.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    V=np.empty(len(e.vertices)*3,F); e.vertices.foreach_get("co",V); R=np.empty_like(V); e.attributes["rest"].data.foreach_get("vector",R); T=np.empty(len(e.loop_triangles)*3,np.int32); e.loop_triangles.foreach_get("vertices",T)
    V=V.reshape(-1,3); z[key+"_V"]=V; z[key+"_T"]=T.reshape(-1,3); z[key+"_C"]=colf(R.reshape(-1,3),J); z[key+"_R"]=R.reshape(-1,3); print(name,key,len(V),"moved",np.abs(V-R.reshape(-1,3)).max().round(3))
for k in"RL":
    V=z["arm"+k+"_V"]; S0,E=J["sh"+k],J["el"+k]; ax=(E-S0)/np.linalg.norm(E-S0); u=(V-S0)@ax; _,t=sleeve(V,J,k); w=.32*ss(-.004,-.03,t)*(ln(V-S0-u[:,None]*ax)<.09); z["arm"+k+"_V"]=(V-(V-S0-u[:,None]*ax)*w[:,None]).astype(F)
np.savez(f"m_{name}.npz",**z); print(name,round(time.time()-t0,1),"s")
