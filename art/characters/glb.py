import json,struct,numpy as np
def write(path,parts,bones,extra=None):
    """parts: name->(V,N,T,C|None,joints,weights); bones: [(name,parent,pos)] world aligned. Input z-up, output y-up."""
    up=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1); buf=bytearray(); views=[];acc=[];meshes=[];nodes=[];mats=[]
    def add(a,ct,ty,target=None,norm=False,mm=False):
        while len(buf)%4: buf.append(0)
        b=a.tobytes(); v={"buffer":0,"byteOffset":len(buf),"byteLength":len(b)}
        if target: v["target"]=target
        if a.ndim==2 and target==34962: v["byteStride"]=a.itemsize*a.shape[1]
        buf.extend(b); views.append(v); d={"bufferView":len(views)-1,"componentType":ct,"count":len(a),"type":ty}
        if norm: d["normalized"]=True
        if mm: d["min"]=a.min(0).tolist(); d["max"]=a.max(0).tolist()
        acc.append(d); return len(acc)-1
    P=[np.array(p,float) for _,_,p in bones]
    for i,(n,pa,p) in enumerate(bones):
        q=P[i]-(P[pa] if pa is not None else 0); nodes.append({"name":n,"translation":[float(q[0]),float(q[2]),float(-q[1])]})
        if pa is not None: nodes[pa].setdefault("children",[]).append(i)
    inv=np.array([[1,0,0,0,0,1,0,0,0,0,1,0,-p[0],-p[2],p[1],1] for p in P],np.float32); ibm=add(inv,5126,"MAT4"); roots=[0]
    for n,(V,N,T,C,J,W) in parts.items():
        at={"POSITION":add(up(V).astype(np.float32),5126,"VEC3",34962,mm=True)}
        nn=np.c_[np.round(up(N)*127),np.zeros(len(N))].astype(np.int8); at["NORMAL"]=add(nn,5120,"VEC3",34962,True); views[-1]["byteStride"]=4
        if C is not None: at["COLOR_0"]=add(np.round(np.clip(np.c_[C[:,:3],C[:,3:] if C.shape[1]>3 else np.ones(len(C))],0,1)*65535).astype(np.uint16),5123,"VEC4",34962,True)
        w=np.round(W*255).astype(int); w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1)
        at["JOINTS_0"]=add(J.astype(np.uint8),5121,"VEC4",34962); at["WEIGHTS_0"]=add(w.astype(np.uint8),5121,"VEC4",34962,True)
        ix=T.ravel(); idx=add(ix.astype(np.uint16) if len(V)<65535 else ix.astype(np.uint32),5123 if len(V)<65535 else 5125,"SCALAR",34963)
        mats.append({"name":n,"pbrMetallicRoughness":{"metallicFactor":0,"roughnessFactor":.8}}); meshes.append({"name":n,"primitives":[{"attributes":at,"indices":idx,"material":len(mats)-1}]}); nodes.append({"name":n,"mesh":len(meshes)-1,"skin":0}); roots.append(len(nodes)-1)
    while len(buf)%4: buf.append(0)
    g={"asset":{"version":"2.0","generator":"Razor Rae art"},"extensionsUsed":["KHR_mesh_quantization"],"extensionsRequired":["KHR_mesh_quantization"],"scene":0,"scenes":[{"nodes":roots}],"nodes":nodes,"meshes":meshes,"materials":mats,"skins":[{"joints":list(range(len(bones))),"inverseBindMatrices":ibm,"skeleton":0}],"accessors":acc,"bufferViews":views,"buffers":[{"byteLength":len(buf)}]}
    j=json.dumps(g,separators=(",",":")).encode(); j+=b" "*(-len(j)%4)
    open(path,"wb").write(struct.pack("<III",0x46546C67,2,28+len(j)+len(buf))+struct.pack("<II",len(j),0x4E4F534A)+j+struct.pack("<II",len(buf),0x004E4942)+bytes(buf))
