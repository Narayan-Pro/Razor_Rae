from scene import *
kind=sys.argv[1]; out=sys.argv[2]; w,h,n=map(int,sys.argv[3:6]); reset()
def lights(x=0): area((x-3.0,-1.9,3.1),(x,0,1.3),1.1,105,"fff0dc"); area((x+2.8,-1.6,1.8),(x,0,1.2),2.4,48,"d5e8ff"); area((x+1.2,2.6,2.8),(x,0,1.5),1.2,80)
if kind=="turn":
    studio(); lights(); c=((0,),(90,),(180,))
    ang=float(sys.argv[6]); rae("stand",Matrix.Rotation(math.radians(ang),4,"Z")); cam((0,-6.6,1.25),(0,0,1.05),90)
elif kind=="party":
    studio("86a9cf"); lights(); rae("cheer"); cam((-.5,-6.2,1.15),(0,0,1.22),72)
else:
    studio(sys.argv[6] if len(sys.argv)>6 else "7fbfc0"); lights(); rae(kind); c=POSES[kind][0]["head"]; R=POSES[kind][1]["Rh"]; f=R@np.array([-.16,-2.3,.03]); cam(Vector((c+f).tolist()),(c[0],c[1],c[2]+.0),105)
render(out,w,h,n)
