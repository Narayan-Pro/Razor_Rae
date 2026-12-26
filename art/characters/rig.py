import bpy,sys,numpy as np
from scene import obj,reset,M4
from poses import POSES
from parts import *
import parts,glb
reset(); use("rae"); z=np.load("m_rig.npz"); J,X=POSES["rig"]; mt=bpy.data.materials.new("m")
def light(V,T,C,n,M=None,trim=False):
    V=np.asarray(V,float); 
    if M is not None: M=np.array(M); V=V@M[:3,:3].T+M[:3,3]
    o=obj("x",V,T,np.asarray(C) if C is not None else np.ones((len(V),4)),mt); m=o.modifiers.new("d","DECIMATE"); m.ratio=min(1,n/len(T))
    if trim:
        c0=np.asarray(C)[:,:3]; E=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); g=np.zeros(len(V)); d=np.abs(c0[E[:,0]]-c0[E[:,1]]).max(1); np.maximum.at(g,E[:,0],d); np.maximum.at(g,E[:,1],d)
        for _ in range(2): h=g.copy(); np.maximum.at(h,E[:,0],g[E[:,1]]); np.maximum.at(h,E[:,1],g[E[:,0]]); g=h
        on=np.nonzero(g>TRIM)[0]; vg=o.vertex_groups.new(name="k"); vg.add(on.tolist(),1.0,"REPLACE"); m.vertex_group="k"; m.invert_vertex_group=True; m.vertex_group_factor=FAC; print("trim",len(on),len(V))
    bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier="d"); me=o.data; me.calc_loop_triangles()
    a=np.empty(len(me.vertices)*3,F); me.vertices.foreach_get("co",a); b=np.empty(len(me.vertices)*3,F); me.vertices.foreach_get("normal",b); t=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get("vertices",t); c=np.empty(len(me.vertices)*4,F); me.color_attributes[0].data.foreach_get("color",c); return a.reshape(-1,3),b.reshape(-1,3),t.reshape(-1,3),c.reshape(-1,4)
B=[("hips",None,J["pelvis"]),("spine",0,J["pelvis"]*.6+J["chest"]*.4),("chest",1,J["pelvis"]*.25+J["chest"]*.75),("head",2,J["chest"]+v(0,.012,.235))]
for s in"LR": k=len(B); B+=[("arm"+s,2,J["sh"+s]),("fore"+s,k,J["el"+s]),("hand"+s,k+1,J["wr"+s])]
for s in"LR": k=len(B); B+=[("thigh"+s,0,J["hp"+s]),("shin"+s,k,J["kn"+s]),("foot"+s,k+1,J["an"+s])]
ID={n:i for i,(n,_,_) in enumerate(B)}
def pack(n,d):   # d: list of (bone, weight array)
    W=np.zeros((n,len(B))); 
    for b,w in d: W[:,ID[b]]+=w
    W/=np.maximum(W.sum(1),1e-6)[:,None]; j=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,j,1); w/=w.sum(1)[:,None]; j=np.where(w>0,j,0); return j,w
one=lambda b:lambda V:pack(len(V),[(b,np.ones(len(V)))])
def bend(p,a,b,c,wd):  # weight of the lower segment around joint b
    d=(c-a)/np.linalg.norm(c-a); return ss(-wd,wd,(p-b)@d)
def spine(V):
    z_=V[:,2]; s=ss(B[0][2][2]+.0,B[1][2][2]+.08,z_); c=ss(B[1][2][2]+.02,B[2][2][2]+.1,z_); return [("hips",1-s),("spine",s*(1-c)),("chest",s*c)]
def under(V,sg,d,u):   # below the armpit, split sleeve from body along the line half way between them
    A=np.array([sg*.206,0,1.262]); dn=np.array([0,0,-1.]); h=d*np.array([1,0,1]); h/=np.linalg.norm(h); m=h-dn; m/=np.linalg.norm(m); return u*ss(-.03,.03,(V-A)@m+np.maximum(0,V[:,2]-1.27)*.9)
def shirtw(V):
    out=spine(V); tot=np.zeros(len(V))
    for s in"RL":
        S0,E=J["sh"+s],J["el"+s]; d=(E-S0)/np.linalg.norm(E-S0); sg=-1 if s=="R" else 1; t=(V-S0)@d; u=ss(-.07,.09,t+.25*np.maximum(V[:,0]*sg-.20,0))*ss(.13,.235,V[:,0]*sg); u=under(V,sg,d,u); out.append(("arm"+s,u)); tot+=u
    return pack(len(V),[(b,w*(1 if b.startswith("arm") else 1-tot)) for b,w in out])
def pantw(V):
    x=V[:,0]; r=ss(.03,-.03,x); hipw=ss(J["hpR"][2]-.13,J["hpR"][2]+.05,V[:,2]); out=[("hips",hipw)]
    for s,w in(("R",r),("L",1-r)): k=bend(V,J["hp"+s],J["kn"+s],J["an"+s],.07); out+=[("thigh"+s,(1-hipw)*w*(1-k)),("shin"+s,(1-hipw)*w*k)]
    return pack(len(V),out)
P={}
TRIM=.06; FAC=float(sys.argv[1])
def put(name,V,T,C,n,wf,M=None,fix=None):
    import pickle,os; cf=f"cache/{name}.pkl"; os.makedirs("cache",exist_ok=True)
    if os.path.exists(cf): P[name]=pickle.load(open(cf,"rb")); return
    if name in('shirt','pants'): V,_,T,C=light(V,T,C,60000)
    a,b,t,c=light(V,T,C,n,M)
    if fix is not None: c=fix(a,c)
    j,w=wf(a); P[name]=(a,b,t,c,j,w); pickle.dump(P[name],open(cf,'wb'))
H=M4(np.diag(CF["head"]),J["head"])
for mood in("smirk","oh","grin"):
    V,T,C_=head(mood); parts.MC[0]="grin" if mood=="grin" else smile(mood); w=beard(V); keep=np.ones(len(T),bool)
    put("head_"+mood,V,T,np.c_[C_[:,:3],np.ones(len(V))],6500,one("head"),H)
    m=(w[T].min(1)>.12); idx=np.unique(T[m]); re=np.zeros(len(V),int); re[idx]=np.arange(len(idx)); put("beard_"+mood,V[idx],re[T[m]],np.c_[np.repeat(C("4a2c1e")[None],len(idx),0),w[idx]],2600,one("head"),H)
    V,T,C_=brows(mood); put("brows_"+mood,V,T,np.c_[np.repeat(C("3a2217")[None],len(V),0),np.ones(len(V))],900,one("head"),H)
V,T,C_=teeth(); put("teeth_grin",V,T,np.c_[C_,np.ones(len(V))],1500,one("head"),H)
V,T,_=band(); put("band",V,T,np.tile(np.r_[C("f8f8f4"),1],(len(V),1)),1600,one("head"),H)
for s,sx in(("L",1),("R",-1)):
    # eye: rings around the front pole, doubled where the colour changes, so edges stay sharp
    rings=[(0,"070a0c"),(16.5,"070a0c"),(16.5,"63b1b4"),(24,"4d9fa4"),(30,"2b6f7d"),(30,"16303a"),(33,"16303a"),(33,"f7f4ee"),(50,"f7f4ee"),(75,"f4ece6"),(100,"f0ded6")]; V=[];cc=[];n=28
    for a,c in rings:
        a=np.radians(a)
        for k in range(n): q=2*np.pi*k/n; V.append((ER*np.sin(a)*np.cos(q),-ER*np.cos(a),ER*np.sin(a)*np.sin(q))); cc.append(np.r_[C(c),1])
    T=np.array([t for i in range(len(rings)-1) for k in range(n) for t in((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n),(i*n+k,(i+1)*n+(k+1)%n,(i+1)*n+k))])[:,::-1]; V=np.array(V); N=V/ER; M=np.array(H); c0=M[:3,:3]@np.array([sx*EYE[0],EYE[1],EYE[2]])+M[:3,3]
    B.append(("eye"+s,ID["head"],c0)); ID["eye"+s]=len(B)-1; W=V*CF["head"][0]+c0; j,w=one("eye"+s)(W); P["eye"+s]=(W,N,T,np.array(cc),j,w)
enc=lambda f:.5+np.clip(f,-.1,.1)*5
def shirtf(p):   # how far each point is from each trim line; the game draws the lines from these
    d,q,h=torso(p,J); x,y,z_=q.T; A=[sleeve(p,J,s) for s in"RL"]; R_=p[:,0]<0; a=np.where(R_,A[0][0],A[1][0]); t=np.where(R_,A[0][1],A[1][1]); op=np.maximum(np.abs(x)-(z_-.125)*.20,(y+.02)); return np.c_[enc(a),enc(t),enc(op),np.ones(len(p))]
def pantsf(p):
    out=np.zeros(len(p)); 
    for s in"RL":
        m=(p[:,0]<0) if s=="R" else (p[:,0]>=0); H,K,A=J["hp"+s],J["kn"+s],J["an"+s]; o=J["Rp"]@v(-1 if s=="R" else 1,0,0); up=ln(p-H)<ln(p-A); a,b=K-H,A-K; w=np.where(up[:,None],a/np.linalg.norm(a),b/np.linalg.norm(b)); e=p-K; e=e-(e*w).sum(1)[:,None]*w; e/=np.maximum(ln(e),1e-6)[:,None]; g=np.abs((e*np.cross(w,np.tile(o,(len(p),1)))).sum(1)); out[m]=np.where((e@o)>0,g,2-g)[m]
    H,K=J["hpR"],J["knR"]; m=H+(K-H)*.42+v(-.045,-.1,0); r=ln((p-m)*v(1.15,.6,.62)); return np.c_[out/2,ss(.08,.015,r+.014*noise(p,60,3)),np.zeros(len(p)),np.ones(len(p))]
put("shirt",z["shirt_V"],z["shirt_T"],shirtf(z["shirt_R"]),19000,shirtw)
put("pants",z["pants_V"],z["pants_T"],pantsf(z["pants_R"]),13000,pantw)
put("collar",z["collar_V"],z["collar_T"],np.c_[z["collar_C"][:,:3],np.ones(len(z["collar_V"]))],2400,one("chest")); put("waist",z["waist_V"],z["waist_T"],np.c_[z["waist_C"][:,:3],np.ones(len(z["waist_V"]))],2600,one("hips"))
R=z["shirt_R"]; q=(R-J["chest"])@J["Rc"]
for i,s in enumerate("RL"):
    fw=lambda V,s=s:pack(len(V),[("arm"+s,1-bend(V,J["sh"+s],J["el"+s],J["wr"+s],.05)),("fore"+s,bend(V,J["sh"+s],J["el"+s],J["wr"+s],.05))]); op=lambda c:np.c_[c[:,:3],np.ones(len(c))]
    put("arm"+s,z["arm"+s+"_V"],z["arm"+s+"_T"],op(z["arm"+s+"_C"]),1500,fw)
    put("shoe"+s,z["shoe_V"],z["shoe_T"],op(z["shoe_C"]),2200,one("foot"+s),M4(X["feet"][i],J["an"+s]-X["feet"][i]@np.array([0,.035,.095])*1.12,1.12))
    f,n=X["hands"][i]; f=f/np.linalg.norm(f); n=n-(n@f)*f; n/=np.linalg.norm(n); Rm=np.stack([np.cross(-n,f),-n,f],1); V,T,C_=z["hand"+s+"_V"],z["hand"+s+"_T"],z["hand"+s+"_C"]
    if s=="L": V=V*np.array([-1,1,1]); T=T[:,::-1]
    put("hand"+s,V,T,op(C_),2600,one("hand"+s),M4(Rm,J["wr"+s],1.16))
    ax=J["wr"+s]-J["el"+s]; ax=ax/np.linalg.norm(ax); pr=[(.030,-.036),(.044,-.036),(.048,-.031),(.049,0),(.046,.031),(.042,.036),(.028,.036)]; a=np.linspace(0,2*np.pi,33)[:-1]; e1=np.cross(ax,[0,1,0]); e1/=np.linalg.norm(e1); e2=np.cross(ax,e1); c0=J["wr"+s]-ax*.045
    V=np.array([c0+ax*h+(e1*np.cos(t)+e2*np.sin(t))*r for r,h in pr for t in a]); T=np.array([t for i_ in range(len(pr)-1) for k in range(32) for t in((i_*32+k,i_*32+(k+1)%32,i_*32+32+(k+1)%32),(i_*32+k,i_*32+32+(k+1)%32,i_*32+32+k))]); put("wrist"+s,V,T,np.tile(np.r_[C("f8f8f4"),1],(len(V),1)),9999,one("fore"+s))
glb.write(sys.argv[2] if len(sys.argv)>2 else "rae.glb",P,B); import os; print({k:len(a[2]) for k,a in P.items()},sum(len(a[2]) for a in P.values()),"")
