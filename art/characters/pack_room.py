import bpy,numpy as np,os,json,struct,sys
# "python pack_room.py" packs the museum, "python pack_room.py tunnel" the tunnel and "python pack_room.py dressing" the dressing room.
W=next((w for w in("tunnel","dressing") if w in sys.argv),""); B=W[:1]+"bake_"; NAME=W or "room"; PRE=W and W+"-"
O="../../src/games/museum/files/"; os.makedirs(O,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine="CYCLES"; s.cycles.samples=1; s.view_settings.view_transform="AgX"; s.view_settings.look="AgX - Medium High Contrast"; s.view_settings.exposure=-1.15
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
for k in("floor","walls","props"):
    z=np.load(f"{B}{k}.npz"); key=np.c_[z["li"],np.round(z["uv"]*65535)].astype(np.int64); u,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); P=z["co"][z["li"][first]]; UV=z["uv"][first]
    T=np.array([(inv[a],inv[a+j],inv[a+j+1]) for a,m in z["pt"] for j in range(1,m-1)],np.uint32); print(k,len(P),len(T))
    at={"POSITION":add(np.stack([P[:,0],P[:,2],-P[:,1]],1).astype(np.float32),5126,"VEC3",34962,True),"TEXCOORD_0":add(np.stack([UV[:,0],1-UV[:,1]],1).astype(np.float32),5126,"VEC2",34962)}
    meshes.append({"name":k,"primitives":[{"attributes":at,"indices":add(T.ravel(),5125,"SCALAR",34963)}]}); nodes.append({"name":k,"mesh":len(meshes)-1})
while len(buf)%4: buf.append(0)
j=json.dumps({"asset":{"version":"2.0"},"scene":0,"scenes":[{"nodes":[0,1,2]}],"nodes":nodes,"meshes":meshes,"accessors":acc,"bufferViews":views,"buffers":[{"byteLength":len(buf)}]}).encode(); j+=b" "*(-len(j)%4)
open(O+NAME+".glb","wb").write(struct.pack("<III",0x46546C67,2,28+len(j)+len(buf))+struct.pack("<II",len(j),0x4E4F534A)+j+struct.pack("<II",len(buf),0x004E4942)+bytes(buf))
