from scene import *
out=sys.argv[1]; w,h,n=map(int,sys.argv[2:5]); mode=sys.argv[5]; reset()
if mode=="team":
    studio("7fb4b8"); T=Matrix.Translation; R=lambda a:Matrix.Rotation(math.radians(a),4,"Z")
    rae("chase",T((-1.72,-.10,0))@R(14)); rae("skip",T((-.78,.12,0))@R(8)); rae("stand",T((.12,-.30,0))); rae("boomer",T((1.10,.10,0))@R(-10))
    area((-4,-3.2,3.8),(0,0,1.2),1.8,330,"fff0dc"); area((3.8,-3,2.2),(0,0,1.2),3.2,130,"d5e8ff"); area((-1.5,3,3.2),(-.8,0,1.5),1.5,120); area((2.2,3,3.2),(.8,0,1.5),1.5,120)
    cam((-.12,-8.6,1.3),(-.12,0,1.10),67)
else:
    studio(sys.argv[6]); area((-3.0,-1.9,3.1),(0,0,1.3),1.1,105,"fff0dc"); area((2.8,-1.6,1.8),(0,0,1.2),2.4,48,"d5e8ff"); area((1.2,2.6,2.8),(0,0,1.5),1.2,80)
    rae(mode); x={"boomer":.12}.get(mode,0); cam((x-.4,-6.6,1.25),(x,0,{"boomer":1.17,"chase":1.0}.get(mode,.98)),{"boomer":80}.get(mode,92))
render(out,w,h,n)
