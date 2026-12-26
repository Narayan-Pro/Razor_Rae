import numpy as np
from skimage.measure import marching_cubes
F=np.float32
def v(*a): return np.array(a,dtype=F)
def ln(p): return np.sqrt((p*p).sum(-1))
def sph(p,c,r): return ln(p-v(*c))-r
def ell(p,c,r):
    q=p-v(*c); r=v(*r); k0=ln(q/r); k1=ln(q/(r*r)); return k0*(k0-1)/np.maximum(k1,1e-6)
def cone(p,a,b,ra,rb):
    a=v(*a);b=v(*b);ba=b-a; h=np.clip(((p-a)@ba)/max(float(ba@ba),1e-9),0,1); return ln(p-a-h[...,None]*ba)-(ra+(rb-ra)*h)
def box(p,c,h,r):
    q=np.abs(p-v(*c))-(v(*h)-r); return ln(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def U(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def S(a,b,k): return -U(-a,b,k)   # a minus b
def I(a,b,k): return -U(-a,-b,k)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def seg2(x,z,pts):
    d=np.full(x.shape,9,F)
    for (x0,z0),(x1,z1) in zip(pts[:-1],pts[1:]):
        bx,bz=x1-x0,z1-z0; h=np.clip(((x-x0)*bx+(z-z0)*bz)/(bx*bx+bz*bz),0,1); d=np.minimum(d,np.hypot(x-x0-h*bx,z-z0-h*bz))
    return d
def curve(a,b,c,n=14):
    t=np.linspace(0,1,n); return [((1-u)**2*a[0]+2*u*(1-u)*b[0]+u*u*c[0],(1-u)**2*a[1]+2*u*(1-u)*b[1]+u*u*c[1]) for u in t]
def noise(p,f,seed=0):
    r=np.random.RandomState(seed); o=0
    for i in range(6):
        k=r.normal(size=3); k*=f*(.7+.6*r.rand())/np.linalg.norm(k); o=o+np.sin(p@k.astype(F)+r.rand()*6.28)
    return o/3
def mesh(f,lo,hi,step,color=None):
    ax=[np.arange(l,h+step,step,dtype=F) for l,h in zip(lo,hi)]
    out=np.empty([len(a) for a in ax],F)
    n=max(1,int(2e6//(len(ax[1])*len(ax[2]))))
    for i in range(0,len(ax[0]),n):
        g=np.stack(np.meshgrid(ax[0][i:i+n],ax[1],ax[2],indexing="ij"),-1); out[i:i+n]=f(g)
    V,T,_,_=marching_cubes(out,0,spacing=(step,)*3); V=(V+np.array(lo)).astype(F)
    T=T if np.einsum('ij,ij->i',V[T[:,0]]-V.mean(0),np.cross(V[T[:,1]]-V.mean(0),V[T[:,2]]-V.mean(0))).sum()>0 else T[:,::-1]; T=T.copy()
    return V,T,(color(V) if color else None)
