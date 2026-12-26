# pictures for the hero: tanned skin with stubble, cricket whites, small copies of the rest
import numpy as np; from PIL import Image,ImageFilter
rng=np.random.default_rng(7)
def spread(verts_uv,tris,vals,size):
    """draws per-corner values into the texture's own layout"""
    out=np.zeros((size,size,vals.shape[-1]),np.float32); hit=np.zeros((size,size),bool)
    P=verts_uv*[size,-size]+[0,size]
    for t in tris:
        p=P[t]; lo=np.floor(p.min(0)-1).astype(int).clip(0,size-1); hi=np.ceil(p.max(0)+1).astype(int).clip(0,size-1)
        X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5); a,b,c=p
        d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9: continue
        u=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d; v=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d; w=1-u-v
        m=(u>-.03)&(v>-.03)&(w>-.03)
        s=(slice(lo[1],hi[1]+1),slice(lo[0],hi[0]+1)); val=u[...,None]*vals[t[0]]+v[...,None]*vals[t[1]]+w[...,None]*vals[t[2]]
        out[s][m]=val[m]; hit[s]|=m
    return out,hit
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def fuzz(n,r): 
    a=rng.random((n,n)).astype(np.float32); im=Image.fromarray((a*255).astype("uint8")); 
    if r: im=im.filter(ImageFilter.GaussianBlur(r))
    a=np.asarray(im).astype(float); return (a-a.mean())/a.std()
def normals(h,k):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; n=np.stack([-gx,gy,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); return Image.fromarray(((n*.5+.5)*255).astype("uint8"))
def skin(src,uv,tris,pos,lips):
    N=2048; d=np.asarray(Image.open(src).convert("RGB")).astype(float)/255
    P,hit=spread(uv,tris,np.concatenate([pos,lips[:,None]],-1),N); x,y,z,l=np.moveaxis(P,-1,0); x=np.abs(x)
    face=hit&(z>1.55)
    top=np.interp(y,[-.17,-.14,-.11,-.08,-.055],[1.672,1.678,1.69,1.71,1.75])
    jaw=(1-st(top-.012,top+.006,z))*st(1.585,1.625,z+ (y+.1)*.25)*(1-st(-.066,-.052,y))
    tache=st(1.676,1.681,z)*(1-st(1.692,1.699,z))*(1-st(.030,.040,x))*(y<-.12)
    side=(1-st(1.745,1.765,z))*st(1.69,1.71,z)*st(-.088,-.078,y)*(1-st(-.066,-.058,y))
    beard=np.clip(np.maximum.reduce([jaw,tache,side*.9]),0,1)*face*(1-st(.05,.5,l))
    beard=np.asarray(Image.fromarray((beard*255).astype("uint8")).filter(ImageFilter.GaussianBlur(4))).astype(float)/255*(1-st(.3,.8,l))
    dots=st(-.2,1.7,.75*fuzz(N,.45)+.45*fuzz(N,.9)+.3*fuzz(N,6))
    d=d**1.12*[1.0,.945,.88]; d*=1+.018*fuzz(N,1.2)[...,None]+.02*fuzz(N,14)[...,None]
    k=(beard*(.44+.24*dots))[...,None]; d=d*(1-k)+np.array([.13,.085,.06])*k
    Image.fromarray((np.clip(d,0,1)*255).astype("uint8")).save("out/skin.jpg",quality=88)
    normals(np.asarray(Image.fromarray((np.clip(.5+.12*fuzz(N,1.3)-.25*beard*(dots-.5),0,1)*255).astype("uint8")).resize((1024,1024))).astype(float)/255,1.1).save("out/skin_n.jpg",quality=85)
def whites(uv,tris,pos):
    A="assets/clothes/male_casualsuit01/male_casualsuit01_"; N=2048
    d=np.asarray(Image.open(A+"diffuse.png").convert("RGB")).astype(float)/255; ao=np.asarray(Image.open(A+"ao.png").convert("L").resize((N,N))).astype(float)/255; L=d@[.3,.59,.11]
    blur=lambda a,r:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype("uint8")).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
    P,hit=spread(uv,tris,pos,N); x,y,z=np.moveaxis(P,-1,0); legs=st(1.0,1.03,1.03+1.0-z)*hit*(np.abs(x)<.36)
    det=np.clip(L/(blur(L,10)+.03),.7,1.25); fold=np.clip(L/(blur(L,40)+.03),.6,1.3)
    v=.9*(.62+.38*(det*(.5+.5*legs)+fold*(.5-.5*legs)))*(.45+.55*ao); v=np.where(legs>.5,.9*(.80+.20*det)*(.45+.55*ao),v)
    c=np.stack([v,v*.985,v*.94],-1); green=np.array([.03,.17,.11])
    # a thin green stripe down the outside of each leg
    V=pos[(pos[:,2]<1.0)&(np.abs(pos[:,0])>.02)]; zs=np.linspace(.08,1,24); yc=[]; 
    for q in zs:
        w=V[np.abs(V[:,2]-q)<.03]; e=np.abs(w[:,0]); o=w[e>np.quantile(e,.93)]; yc.append(np.median(o[:,1]))
    yc=np.convolve(np.pad(yc,2,mode="edge"),np.ones(5)/5,"valid"); ax=np.abs(x); xo=np.interp(z,[.08,.5,1],[.18,.14,.10])
    s_=(1-st(.0065,.0085,np.abs(y-np.interp(z,zs,yc))))*(ax>xo)*hit*(1-st(.965,.975,z))
    c=c*(1-s_[...,None])+green*(v/.8)[...,None]*s_[...,None]
    Image.fromarray((np.clip(c,0,1)*255).astype("uint8")).save("out/whites.jpg",quality=88)
    Image.open(A+"normal.png").convert("RGB").resize((1024,1024),Image.LANCZOS).save("out/whites_n.jpg",quality=88)
def cut(src,n,z,colour=None):
    a=np.asarray(Image.open(src).convert("RGBA")).astype(float)/255; al=a[...,3:]; c=a[...,:3]*al; w=al.copy()
    def B(q,r):
        for ax in(0,1):
            c=np.cumsum(np.pad(q,[(r+1,r) if i==ax else (0,0) for i in range(3)],mode='edge'),axis=ax); n=c.shape[ax]; q=(np.take(c,range(2*r+1,n),ax)-np.take(c,range(0,n-2*r-1),ax))/(2*r+1)
        return q
    f=B(c,6)/(B(w,6)+1e-4); mean=c.sum((0,1))/al.sum(); f=np.where(B(w,6)>.02,f,mean); rgb=np.where(al>.6,a[...,:3],f)
    if n=="hair": g=rgb@[.3,.59,.11]; g=g/ (g*al[...,0]).sum()*al.sum(); g=np.clip(g,0,2.6)**1.9; rgb=g[...,None]*np.array(colour or [.062,.036,.021])
    if n in("brows","lashes"): rgb=rgb*0+np.array(colour or ([.035,.02,.013] if n=="brows" else [.03,.02,.02]))
    o=np.concatenate([rgb**(1/2.2) if n in("hair","brows","lashes") else rgb,al],-1); im=Image.fromarray((np.clip(o,0,1)*255).astype("uint8")).resize((z,z),Image.LANCZOS); im.save(f"out/{n}.webp",quality=88,exact=True); im.save(f"blend/{n}.png")
def rest(brow,hair):
    A="assets/"
    e=np.asarray(Image.open(A+"eyes/materials/brown_eye.png").convert("RGBA").resize((512,512),Image.LANCZOS)).astype(float); g=e[...,:3].mean(-1,keepdims=True); e[...,:3]=(g+(e[...,:3]-g)*.6)*[1.0,1.0,.98]; Image.fromarray(e.clip(0,255).astype("uint8")).save("out/eyes.webp",quality=92,exact=True); Image.open("out/eyes.webp").save("blend/eyes.png")
    Image.open(A+"teeth/materials/teeth.png").convert("RGB").resize((512,512)).save("out/teeth.jpg",quality=85)
    for s,n,z in((f"eyebrows/{brow}/{brow}.png","brows",512),("eyelashes/eyelashes01/eyelashes01.png","lashes",512),(f"hair/{hair}/{hair}_diffuse.png","hair",1024)): cut(A+s,n,z)
    s=np.asarray(Image.open(A+"clothes/shoes05/shoes05_diffuse.png").convert("RGB").resize((512,512),Image.LANCZOS)).astype(float); g=s.mean(-1,keepdims=True); s=g+(s-g)*[.35]; Image.fromarray(s.clip(0,255).astype("uint8")).save("out/shoes.jpg",quality=88)
