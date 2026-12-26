import numpy as np,bpy; from mathutils import Matrix,Quaternion,Vector; from bvh import Bvh
B=np.array([[1,0,0],[0,0,-1],[0,1,0.]])   # recorded (Y up, facing Z) -> Blender (Z up, facing -Y)
MAP={"pelvis":"Hips","spine_01":"LowerBack","spine_02":"Spine","spine_03":"Spine1","neck_01":"Neck1","head":"Head"}
for s,S in(("l","Left"),("r","Right")): MAP.update({f"clavicle_{s}":S+"Shoulder",f"upperarm_{s}":S+"Arm",f"lowerarm_{s}":S+"ForeArm",f"hand_{s}":S+"Hand",f"thigh_{s}":S+"UpLeg",f"calf_{s}":S+"Leg",f"foot_{s}":S+"Foot",f"ball_{s}":S+"ToeBase"})
NEXT={"upperarm":"lowerarm","lowerarm":"hand","thigh":"calf","calf":"foot"}
CHILD={"Arm":"ForeArm","ForeArm":"Hand","UpLeg":"Leg","Leg":"Foot"}
FPS=30
DROP=8
def between(a,b): return np.array(Vector(a).rotation_difference(Vector(b)).to_matrix())
def orth(m): u,_,v=np.linalg.svd(m); return u@v
class Mover:
    def __init__(s,rig):
        s.rig=rig; s.bones=[x for x in rig.data.bones]; s.rest={x.name:np.array(x.matrix_local.to_3x3()) for x in s.bones}; s.head={x.name:np.array(x.head_local) for x in s.bones}
        for p in rig.pose.bones: p.rotation_mode="QUATERNION"
        s.leg=s.head["pelvis"][2]
        # a natural half-closed hand
        s.curl={}; s.shut={}
        for sd in "lr":
            across=s.head[f"index_01_{sd}"]-s.head[f"pinky_01_{sd}"]; across/=np.linalg.norm(across)
            t=s.head[f"thumb_02_{sd}"]-s.head[f"thumb_01_{sd}"]; k=s.head[f"index_01_{sd}"]-s.head[f"thumb_01_{sd}"]; s.shut[f"thumb_01_{sd}"]=between(t,t/np.linalg.norm(t)*.62+k/np.linalg.norm(k)*.38)
            for f in("index","middle","ring","pinky"):
                d=s.head[f"{f}_02_{sd}"]-s.head[f"{f}_01_{sd}"]; ax=across
                inward=np.array([-1 if sd=="l" else 1,0,-.8]); 
                if np.dot(np.cross(ax,d),inward)<0: ax=-ax
                m=s.head[f"middle_02_{sd}"]-s.head[f"middle_01_{sd}"]; s.shut[f"{f}_01_{sd}"]=between(d,d/np.linalg.norm(d)*.3+m/np.linalg.norm(m)*.7)
                for i,a in((1,16),(2,26),(3,18)): s.curl[f"{f}_0{i}_{sd}"]=(ax,np.radians(a+{"index":-5,"middle":0,"ring":4,"pinky":6}[f]))
    def clip(s,name,file,frames,loop=0,inplace=False,level=True,flat=False,tuck=0,twist=0,apart=0,fps=FPS,seat=None):
        b=Bvh(f"bvh/{file}.bvh",4); i=b.i; T=b.R[0]; align={}
        for n,m in MAP.items():
            stem=n[:-2]
            if stem in NEXT:
                S=m[:4] if m[0]=="L" else m[:5]; c=S+CHILD[m[len(S):]]
                align[n]=between(s.head[NEXT[stem]+n[-2:]]-s.head[n],B@(b.P[0,i[c]]-b.P[0,i[m]]))
            else: align[n]=np.eye(3)
        for sd in "lr": align[f"hand_{sd}"]=align[f"lowerarm_{sd}"]
        F=np.array(frames); hip=b.P[F,0]; scale=s.leg/(b.P[0,0,1]-b.P[0][:,1].min()); 
        # face the front: take away the average heading
        f=(b.R[F,0]@T[0].T)@np.array([0,0,1.]); 
        if inplace: v=hip[-1]-hip[0]; yaw=np.arctan2(v[0],v[2])
        else: yaw=np.arctan2(f[:,0].mean(),f[:,2].mean())
        c_,s_=np.cos(-yaw),np.sin(-yaw); Y=np.array([[c_,0,s_],[0,1,0],[-s_,0,c_]])
        n=len(F); W={}
        for t,m in MAP.items():
            D=np.einsum("ab,nbc,dc->nad",Y,b.R[F,i[m]],T[i[m]]); W[t]=np.einsum("ab,nbc,dc->nad",B,D,B)@(align[t]@s.rest[t])
        turn=lambda ax,a:np.array(Matrix.Rotation(a,3,ax))
        for sd,g in(("l",1),("r",-1)): W[f"clavicle_{sd}"]=turn("Y",g*np.radians(DROP))@W[f"clavicle_{sd}"]
        for sd,g in(("l",1),("r",-1)):
            for q in("upperarm","lowerarm","hand"): W[f"{q}_{sd}"]=turn("Y",g*np.radians(tuck))@W[f"{q}_{sd}"]
            for q in("thigh","calf"): W[f"{q}_{sd}"]=turn("Y",-g*np.radians(apart))@W[f"{q}_{sd}"]
            if twist:
                d=s.rest[f"lowerarm_{sd}"].T@(s.head[f"hand_{sd}"]-s.head[f"lowerarm_{sd}"]); full=np.array(Matrix.Rotation(np.radians(g*twist),3,Vector(d))); half=np.array(Matrix.Rotation(np.radians(g*twist*.5),3,Vector(d)))
                k=s.rest[f"hand_{sd}"].T@s.rest[f"lowerarm_{sd}"]; W[f"hand_{sd}"]=W[f"hand_{sd}"]@k@full@k.T; W[f"lowerarm_{sd}"]=W[f"lowerarm_{sd}"]@half
        if flat:
            for sd in "lr":
                D=W[f"foot_{sd}"]@s.rest[f"foot_{sd}"].T; h=np.arctan2(D[:,1,0],D[:,0,0])
                for q in("foot","ball"): W[f"{q}_{sd}"]=np.array([turn("Z",a) for a in h])@s.rest[f"{q}_{sd}"]
        if level:
            look=(W["head"]@s.rest["head"].T)@np.array([0,-1.,0]); up=np.arctan2(look[:,2],np.hypot(look[:,0],look[:,1])).mean(); side=np.arctan2(look[:,0],-look[:,1]).mean()
            print("  head was",round(np.degrees(up)),round(np.degrees(side)))
            for q,k in(("neck_01",.45),("head",1)): W[q]=turn("X",up*k)@turn("Z",-side*k)@W[q]
        pos=(hip@Y.T)*scale; low=min(b.P[1:,i[j],1].min() for j in("LeftToeBase","RightToeBase"))*scale
        floor=np.percentile(np.minimum(b.P[F,i["LeftToeBase"],1],b.P[F,i["RightToeBase"],1]),20)*scale; toe=s.head["ball_l"][2]
        pos[:,1]+=toe-floor
        if inplace: lin=np.linspace(0,1,n)[:,None]; dist=np.linalg.norm((pos[-1]-pos[0])[[0,2]]); mid=pos-lin*(pos[-1]-pos[0])*[1,0,1]; pos=mid-mid.mean(0)*[1,0,1]
        else: dist=0; pos=pos-pos.mean(0)*[1,0,1]
        pos=pos@B.T
        if seat:  # sitting: the hips stay on the bench and both feet stay on the floor
            up,feet=seat; pos=(pos-pos.mean(0))*.6+[0,0,up]; H=W["pelvis"]@s.rest["pelvis"].T; unit=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True)
            def frame(d,h): h=unit(h-d*np.sum(d*h,-1,keepdims=True)); return np.stack([d,h,np.cross(d,h)],-1)
            for sd,g in(("l",1),("r",-1)):
                hip_,knee,ank=(s.head[f"{q}_{sd}"] for q in("thigh","calf","foot")); a,c=np.linalg.norm(knee-hip_),np.linalg.norm(ank-knee)
                x,y,out=feet[sd]; A=np.array([x,y,ank[2]]); h=pos+np.einsum("nab,b->na",H,hip_-s.head["pelvis"]); v=A-h; L=np.minimum(np.linalg.norm(v,axis=1,keepdims=True),(a+c)*.995); v=unit(v)
                t=(a*a+L*L-c*c)/(2*a*L); pole=np.array([g*.22,-.6,.8]); pole=unit(pole-v*np.sum(v*pole,1,keepdims=True)); k=h+v*a*t+pole*a*np.sqrt(np.maximum(0,1-t*t)); d1=unit(k-h); d2=unit(h+v*L-k); hinge=np.cross(d1,d2)
                x0=np.array([1.,0,0]); 
                for q,d0,d in(("thigh",knee-hip_,d1),("calf",ank-knee,d2)): d0=unit(d0); W[f"{q}_{sd}"]=frame(d,hinge)@frame(d0,x0).T@s.rest[f"{q}_{sd}"]
                for q in("foot","ball"): W[f"{q}_{sd}"]=np.broadcast_to(turn("Z",g*np.radians(out))@s.rest[f"{q}_{sd}"],(n,3,3))
        # local rotations
        par={x.name:(x.parent.name if x.parent else None) for x in s.bones}; world={}; Q={}
        for x in s.bones:
            nme=x.name; p=par[nme]; pw=world[p] if p else np.broadcast_to(np.eye(3),(n,3,3)); rl=s.rest[p].T@s.rest[nme] if p else s.rest[nme]
            base=pw@rl
            if nme in W: w=W[nme]
            elif nme in s.curl: ax,a=s.curl[nme]; la=s.rest[nme].T@ax; w=base@np.array(Matrix.Rotation(a,3,Vector(la)))
            else: w=base
            if nme in s.shut: rr=s.rest[nme]; w=base@(rr.T@s.shut[nme]@rr)@(np.swapaxes(base,1,2)@w)
            world[nme]=w; L=np.einsum("nba,nbc->nac",base,w); q=np.array([Matrix(orth(m)).to_quaternion()[:] for m in L])
            for k in range(1,n):
                if q[k]@q[k-1]<0: q[k]=-q[k]
            Q[nme]=q
        rp=s.rest["pelvis"]; loc=(pos-s.head["pelvis"])@rp
        if loop:  # melt the end into the beginning
            k=loop; w=(np.arange(k)+1)/(k+1); w=w*w*(3-2*w)
            def melt(a,quat):
                e=a[n-k:].copy(); st=a[:k]
                # a holds k extra frames before the start; blend towards them
                r=e*(1-w[:,None])+(st if not quat else np.where((np.sum(e*st,-1)<0)[:,None],-st,st))*w[:,None]; o=a[k:].copy(); o[-k:]=r; return o
            Q={a:melt(q,True) for a,q in Q.items()}; loc=melt(loc,False); n-=k
            for a in Q: Q[a]/=np.linalg.norm(Q[a],axis=-1,keepdims=True); Q[a]=np.concatenate([Q[a],Q[a][:1]*(np.sign(Q[a][-1]@Q[a][0]) or 1)])
            loc=np.concatenate([loc,loc[:1]]); n+=1
        act=bpy.data.actions.new(name); s.rig.animation_data_create(); s.rig.animation_data.action=act
        for a,q in Q.items():
            for c in range(4):
                fc=act.fcurves.new(f'pose.bones["{a}"].rotation_quaternion',index=c,action_group=a); fc.keyframe_points.add(n); fc.keyframe_points.foreach_set("co",np.stack([np.arange(n)*FPS/fps,q[:,c]],-1).ravel()); fc.update()
        for c in range(3):
            fc=act.fcurves.new('pose.bones["pelvis"].location',index=c,action_group="pelvis"); fc.keyframe_points.add(n); fc.keyframe_points.foreach_set("co",np.stack([np.arange(n)*FPS/fps,loc[:,c]],-1).ravel()); fc.update()
        act.use_fake_user=True
        if len(act.slots): s.rig.animation_data.action_slot=act.slots[0]
        print(name,"frames",n,"seconds",round((n-1)/fps,2),"stride",round(dist,3)); return act
def cycle(file,lo,hi):
    """finds one full pair of steps"""
    b=Bvh(f"bvh/{file}.bvh",4); X=(b.P-b.P[:,:1]).reshape(len(b.P),-1); best=None
    for a in range(lo,hi):
        for l in range(24,46):
            if a+l+1<len(X):
                e=np.linalg.norm(X[a]-X[a+l])+np.linalg.norm(X[a+1]-X[a+l+1])
                if best is None or e<best[0]: best=(e,a,l)
    print("cycle",file,best); return best[1],best[2]
