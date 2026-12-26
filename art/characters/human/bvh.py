import numpy as np
def rot(ax,d):
    a=np.radians(d); c,s=np.cos(a),np.sin(a); z=np.zeros_like(a); o=z+1
    m={"X":[o,z,z,z,c,-s,z,s,c],"Y":[c,z,s,z,o,z,-s,z,c],"Z":[c,-s,z,s,c,z,z,z,o]}[ax]
    return np.stack(m,-1).reshape(a.shape+(3,3))
class Bvh:
    """names, parents, world rotations R[frame,joint] and places P[frame,joint]; frame 0 is the T-pose"""
    def __init__(s,path,step=4):
        t=open(path).read().split("MOTION"); s.names=[];s.par=[];off=[];ch=[];stack=[];cur=None
        for ln in t[0].splitlines():
            w=ln.split()
            if not w: continue
            if w[0] in("ROOT","JOINT"): s.names.append(w[1]);s.par.append(stack[-1] if stack else -1);off.append(None);ch.append([]);cur=len(s.names)-1
            elif w[0]=="End": cur=-1
            elif w[0]=="{": stack.append(cur)
            elif w[0]=="}": stack.pop()
            elif w[0]=="OFFSET" and cur!=-1: off[cur]=np.array(w[1:],float)
            elif w[0]=="CHANNELS": ch[cur]=w[2:]
        L=t[1].strip().splitlines(); D=np.array([l.split() for l in L[2:] if l.strip()],float); D=np.concatenate([D[:1],D[1::step]]); n=len(D); J=len(s.names)
        s.R=np.zeros((n,J,3,3)); s.P=np.zeros((n,J,3)); k=0
        for j in range(J):
            r=np.broadcast_to(np.eye(3),(n,3,3)).copy(); p=np.broadcast_to(off[j],(n,3)).copy()
            for c in ch[j]:
                v=D[:,k];k+=1
                if c[1:]=="position": p[:,"XYZ".index(c[0])]=v if s.par[j]<0 else p[:,"XYZ".index(c[0])]+v
                else: r=r@rot(c[0],v)
            q=s.par[j]
            if q<0: s.R[:,j]=r;s.P[:,j]=p
            else: s.R[:,j]=s.R[:,q]@r; s.P[:,j]=s.P[:,q]+np.einsum("nij,nj->ni",s.R[:,q],p)
        s.i={n:i for i,n in enumerate(s.names)}
