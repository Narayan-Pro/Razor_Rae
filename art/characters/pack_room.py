import bpy,numpy as np,os,json,struct,sys
# "python pack_room.py" packs the museum, "python pack_room.py tunnel" the tunnel "python pack_room.py dressing" the dressing room "python pack_room.py press" the press box, "python pack_room.py suite" the owner's suite and "python pack_room.py records" the records room.
W=next((w for w in("tunnel","dressing","press","suite","records") if w in sys.argv),""); B={"suite":"o"}.get(W,W[:1])+"bake_"; NAME=W or "room"; PRE=W and W+"-"
O="../../src/games/museum/files/"; os.makedirs(O,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine="CYCLES"; s.cycles.samples=1; s.view_settings.view_transform="AgX"; s.view_settings.look="AgX - Medium High Contrast"; s.view_settings.exposure=-1.75 if W=="records" else -1.15
c=bpy.data.cameras.new("c"); o=bpy.data.objects.new("c",c); s.collection.objects.link(o); s.camera=o
s.use_nodes=True; n=s.node_tree.nodes; l=s.node_tree.links; n.clear(); i=n.new("CompositorNodeImage"); d=n.new("CompositorNodeDenoise"); q=n.new("CompositorNodeComposite"); l.new(i.outputs[0],d.inputs[0]); l.new(d.outputs[0],q.inputs[0])
s.render.resolution_x=s.render.resolution_y=2048; s.render.image_settings.file_format="JPEG"; s.render.image_settings.quality=82
for k in("floor","walls","props"): i.image=bpy.data.images.load(os.path.abspath(f"{B}{k}.exr")); s.render.filepath=os.path.abspath(O+PRE+k+".jpg"); bpy.ops.render.render(write_still=True)
buf=bytearray();views=[];acc=[];meshes=[];nodes=[]
def add(a,ct,ty,t,mm=False):
    while len(buf)%4: buf.append(0)
    b=a.tobytes(); views.append({"buffer":0,"byteOffset":len(buf),"byteLength":len(b),"target":t}); buf.extend(b); r={"bufferView":len(views)-1,"componentType":ct,"count":len(a),"type":ty}
    if mm: r["min"]=a.min(0).tolist(); r["max"]=a.max(0).tolist()
    acc.append(r); return len(acc)-1
def dark(k,z):
    """The narrow sides that came out black, because all but the last bit of them is buried in the block beside them."""
    im=bpy.data.images.load(os.path.abspath(f"{B}{k}.exr"),check_existing=True); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[...,:3].mean(-1); out=[]
    for s,m in z["pt"]:
        u=z["uv"][s:s+m]*(w-1,h-1); c=u.mean(0); g=np.concatenate([c+(u-c)*t for t in(0,.4,.75)]).round().astype(int)
        out.append(np.median(a[g[:,1],g[:,0]])<.001 and np.sort(np.ptp(z["co"][z["li"][s:s+m]],axis=0))[1]<.13)
    return np.array(out)
def tidy(co,uv,li,pt,buried,px=1/2048):
    """Stops dark lines along edges. A buried side, or a bevel thinner than a dot of the picture, takes its colour from the face it joins. Every other piece is pulled in a little from its neighbours."""
    _,v=np.unique(np.c_[li,np.round(uv*65535)].astype(np.int64),axis=0,return_inverse=True); v=v.ravel(); up=np.arange(v.max()+1)
    a=np.concatenate([v[s:s+m] for s,m in pt]); b=np.concatenate([np.roll(v[s:s+m],-1) for s,m in pt])
    while True:
        low=np.minimum(up[a],up[b]); new=up.copy(); np.minimum.at(new,a,low); np.minimum.at(new,b,low); new=new[new]
        if (new==up).all(): break
        up=new
    piece=up[v]; lo=np.full((len(up),2),9.); hi=-lo; np.minimum.at(lo,piece,uv); np.maximum.at(hi,piece,uv); mid=(lo+hi)/2; size=np.maximum(hi-lo,1e-9)
    thin=buried|np.array([np.ptp(uv[s:s+m],axis=0).min()<3*px for s,m in pt]); out=mid[piece]+(uv-mid[piece])*np.maximum(1-2*px/size,.3)[piece]
    at={}  # the corners of the wider faces, by where they are
    for f,(s,m) in enumerate(pt):
        if not thin[f]:
            for c in range(s,s+m): at.setdefault(tuple(np.round(co[li[c]],4)),[]).append(f)
    n=0
    for f,(s,m) in enumerate(pt):
        if not thin[f]: continue
        P=co[li[s:s+m]]; near=[g for p in P for g in at.get(tuple(np.round(p,4)),[])]; best=None
        for g in set(near):
            if near.count(g)<2: continue
            t,k=pt[g]; Q=co[li[t:t+k]]; d=np.linalg.norm(P[:,None]-Q[None],axis=2)
            if not buried[f] and d.min(1).max()>=.02: continue
            away=np.cross(Q[1]-Q[0],Q[2]-Q[1]); face=away/(np.linalg.norm(away)+1e-12)@(np.array([0,0,1.4])-Q.mean(0))  # how much it faces the room
            if best is None or face>best[0]: best=(face,t+d.argmin(1))
        if best: out[s:s+m]=out[best[1]]; n+=1
    print("buried",int(buried.sum()),"thin",int(thin.sum()),"of",len(pt),"joined",n)
    return out
for k in("floor","walls","props"):
    z=dict(np.load(f"{B}{k}.npz")); z["uv"]=tidy(z["co"],z["uv"],z["li"],z["pt"],dark(k,z)); key=np.c_[z["li"],np.round(z["uv"]*65535)].astype(np.int64); u,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); P=z["co"][z["li"][first]]; UV=z["uv"][first]
    T=np.array([(inv[a],inv[a+j],inv[a+j+1]) for a,m in z["pt"] for j in range(1,m-1)],np.uint32); print(k,len(P),len(T))
    at={"POSITION":add(np.stack([P[:,0],P[:,2],-P[:,1]],1).astype(np.float32),5126,"VEC3",34962,True),"TEXCOORD_0":add(np.stack([UV[:,0],1-UV[:,1]],1).astype(np.float32),5126,"VEC2",34962)}
    meshes.append({"name":k,"primitives":[{"attributes":at,"indices":add(T.ravel(),5125,"SCALAR",34963)}]}); nodes.append({"name":k,"mesh":len(meshes)-1})
while len(buf)%4: buf.append(0)
j=json.dumps({"asset":{"version":"2.0"},"scene":0,"scenes":[{"nodes":[0,1,2]}],"nodes":nodes,"meshes":meshes,"accessors":acc,"bufferViews":views,"buffers":[{"byteLength":len(buf)}]}).encode(); j+=b" "*(-len(j)%4)
open(O+NAME+".glb","wb").write(struct.pack("<III",0x46546C67,2,28+len(j)+len(buf))+struct.pack("<II",len(j),0x4E4F534A)+j+struct.pack("<II",len(buf),0x004E4942)+bytes(buf))
