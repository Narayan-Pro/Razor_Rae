import numpy as np
from parts import *
def rot(x=0,y=0,z=0):
    x,y,z=np.radians([x,y,z]); c,s=np.cos,np.sin
    X=np.array([[1,0,0],[0,c(x),-s(x)],[0,s(x),c(x)]]);Y=np.array([[c(y),0,s(y)],[0,1,0],[-s(y),0,c(y)]]);Z=np.array([[c(z),-s(z),0],[s(z),c(z),0],[0,0,1]]); return Z@Y@X
def ik(a,b,l1,l2,pole):
    d=b-a; L=min(np.linalg.norm(d),(l1+l2)*.999); u=d/np.linalg.norm(d); x=(l1*l1-l2*l2+L*L)/(2*L); h=np.sqrt(max(l1*l1-x*x,0)); p=np.array(pole,float); p=p-(p@u)*u; p/=np.linalg.norm(p); return a+u*x+p*h, a+u*L
# character's RIGHT is -x (faces -y)
def pose(pelvis,Rp,chestR,feet,hands,head,mood,gaze,sway=0,knees=((0,-1,0),(0,-1,0)),elb=((-.5,1,-.3),(.5,1,-.3)),lean=(0,0,0),grips=("ball","relax"),B={}):
    g=lambda k,d:B.get(k,d)
    J={"pelvis":np.array(pelvis,float),"Rp":rot(*Rp),"Rc":rot(*chestR)}
    J["chest"]=J["pelvis"]+(J["Rp"]*.4+J["Rc"]*.6)@np.array([0,0,g('tor',.365)])+np.array(lean)
    for i,s in enumerate("RL"):
        sx=-1 if s=="R" else 1
        J["sh"+s]=J["chest"]+J["Rc"]@np.array([sx*g('sh',.222),.01,.12]); J["hp"+s]=J["pelvis"]+J["Rp"]@np.array([sx*g('hip',.088),0,-.03])
        J["kn"+s],J["an"+s]=ik(J["hp"+s],np.array(feet[i][0],float),g('th',.445),g('shin',.43),knees[i]); J["el"+s],J["wr"+s]=ik(J["sh"+s],np.array(hands[i][0],float),g('ua',.30),g('fa',.275),elb[i])
    hc=J["chest"]+J["Rc"]@np.array([0,.0,.195]); Rh=rot(*head); J["head"]=hc+Rh@np.array([0,-.012,g('nk',.305)])
    return {k:np.asarray(x,F) for k,x in J.items()},dict(Rh=Rh,feet=[rot(*f[1]) for f in feet],hands=[(np.array(h[1],float),np.array(h[2],float)) for h in hands],mood=mood,gaze=gaze,sway=sway,grips=grips)
def hold(side,wr,b,f0):
    b=np.array(b,float);b/=np.linalg.norm(b);f=np.array(f0,float);f-=(f@b)*b;f/=np.linalg.norm(f); return (wr,tuple(f),tuple(np.cross(b if side=="R" else -b,f)))
WHO={"skip":"skip","boomer":"boomer","chase":"chase"}
BATS={"boomer":("R",1),"chase":("R",1)}
POSES={
"rig":pose((0,0,.970),(0,0,0),(0,0,0),[((-.225,0,.1),(0,0,-8)),((.225,0,.1),(0,0,8))],
  [((-.575,-.03,1.08),(-.42,-.12,-.9),(.75,.35,-.35)),((.575,-.03,1.08),(.42,-.12,-.9),(-.75,.35,-.35))],(0,0,0),"smirk",(0,-1,0),knees=((0,-1,0),(0,-1,0)),elb=((-.2,1,0),(.2,1,0)),grips=("relax","relax")),
"skip":pose((0,0,.90),(0,-2,5),(-2,2,3),[((-.16,0,.1),(0,0,-24)),((.17,-.03,.1),(0,0,22))],
  [((-.30,-.34,1.10),(-.15,-.95,.22),(.12,.25,1)),((.36,.03,.98),(-.35,-.72,-.6),(-.85,.45,.2))],(2,2,5),"calm",(.03,-1,0),elb=((-.8,.5,-.8),(1,.6,.1)),grips=("open","relax"),B=dict(th=.405,shin=.39,ua=.28,fa=.262,sh=.232,hip=.1,tor=.36,nk=.29)),
"boomer":pose((0,0,1.02),(0,2,-4),(-5,-3,-6),[((-.21,.02,.1),(0,0,-28)),((.21,-.05,.1),(0,0,26))],
  [hold("R",(-.40,-.27,1.44),(-.22,.80,.52),(.25,-.55,.8)),((.60,-.42,1.86),(.42,-.32,.85),(.2,-.95,-.4))],(-8,3,9),"grin",(.12,-1,.10),elb=((-.7,-.1,-1),(.6,.2,-1)),grips=("fist","point"),B=dict(th=.46,shin=.44,ua=.31,fa=.285,sh=.262,hip=.125,tor=.40,nk=.315)),
"chase":pose((0,0,.90),(14,0,8),(20,3,-14),[((-.09,.50,.42),(72,0,-4)),((.10,-.40,.30),(-16,0,4))],
  [hold("R",(-.24,-.44,1.16),(.10,-.86,-.36),(-.1,-.35,.9)),((.36,.36,1.06),(.1,-.35,-.93),(-1,0,0))],(-4,-3,8),"fierce",(.0,-1,.02),sway=.34,knees=((0,-1,.1),(.1,-1,.5)),elb=((-.8,.9,-.5),(.6,1,.5)),grips=("fist","fist"),B=dict(th=.41,shin=.40,ua=.275,fa=.255,sh=.198,hip=.085,tor=.335,nk=.288)),

"stand":pose((.025,0,.985),(0,2.5,-6),(-3,-3,8),[((-.13,.0,.1),(0,0,-22)),((.17,-.03,.1),(0,0,24))],
  [((-.33,-.30,1.36),(-.12,-.25,.96),(.35,-.9,-.1)),((.262,.0,1.03),(-.4,-.75,-.5),(-.75,.5,.2))],(2,-3,-6),"smirk",(-.05,-1,.0),elb=((-.75,.7,-.6),(1,.55,.1)),grips=("ball","relax")),
"bowl":pose((0,0,1.13),(4,-6,-58),(6,-13,-38),[((.10,.42,.50),(62,0,-40)),((.20,-.72,.42),(-26,0,-8))],
  [((-.42,.44,1.98),(-.25,.2,.95),(.55,-.8,.25)),((.34,-.52,1.93),(.12,-.35,.93),(-.6,-.6,.0))],(4,-8,4),"focus",(.05,-1,-.05),sway=-.16,knees=((.35,-1,.1),(.1,-1,.35)),elb=((-1,.5,-.2),(1,.3,-.4)),grips=("ball","open")),
"sleuth":pose((0,0,.965),(0,1,-6),(8,2,-8),[((-.15,.07,.1),(0,0,-26)),((.13,-.14,.1),(0,0,10))],
  [((-.13,-.47,1.40),(.10,-1,.18),(1,.1,0)),((.33,-.10,1.0),(0,.05,-1),(-1,-.1,0))],(5,3,-8),"oh",(-.04,-1,-.16),knees=((-.2,-1,0),(.15,-1,0)),elb=((-1,.2,-1.1),(.8,1,-.2)),grips=("fist","fist")),
"cheer":pose((0,0,1.0),(-4,0,0),(-10,0,4),[((-.17,.10,.12),(12,0,-16)),((.17,-.10,.1),(0,0,18))],
  [((-.70,-.10,1.66),(-.9,-.15,.42),(.2,-.95,.1)),((.70,-.10,1.63),(.93,-.15,.35),(-.2,-.95,.1))],(-15,4,10),"grin",(.0,-1,.03),sway=.05,elb=((-.2,.6,-1),(.2,.6,-1)),grips=("point","point")),
}
def build(name):
    use(WHO.get(name,'rae'))
    J,X=POSES[name]; m=X["mood"]; jobs={"head":(head,m),"band":(band,),"brows":(brows,m),"armR":(armm,J,"R"),"armL":(armm,J,"L"),"shoe":(shoe,),"handR":(hand,X["grips"][0]),"handL":(hand,X["grips"][1]),"collar":(collar,J),"waist":(waistband,J),"shirt0":(shirt0,J),"pants0":(pants0,J),"body":(bodycol,J)}
    if m=="grin": jobs["teeth"]=(teeth,)
    g=CF["gear"]
    if "cap" in g: jobs["cap"]=(cap,)
    if CF["hair"]=="plait": jobs["plait"]=(plait,X["sway"])
    if "lash" in g: jobs["lash"]=(lash,m)
    if "pads" in g: jobs["pads"]=(pads,J,X["feet"])
    if "bat" in g: jobs["bat"]=(bat,)
    if "gloves" in g: jobs["handR"]=(glove,X["grips"][0]); jobs["handL"]=(glove,X["grips"][1])
    if CF["hair"]: del jobs["band"]
    out={}
    for k,a in jobs.items():
        V,T,c=a[0](*a[1:]); out[k+"_V"],out[k+"_T"]=V,T
        if c is not None: out[k+"_C"]=c
    np.savez(f"m_{name}.npz",**out)
if __name__=="__main__":
    import sys
    for n in sys.argv[1:]: build(n)
