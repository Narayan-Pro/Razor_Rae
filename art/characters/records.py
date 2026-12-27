# Builds the hidden records room, and works out its light, with the tools and paints of tunnel.py, press.py and suite.py.
U_=open("suite.py").read(); exec(U_[:U_.index("\n# ---- floor")])
green_=mat("wallr","24405a",.8,bump=("noise",40,.003)); green2=mat("wallr2","1d3449",.8,bump=("noise",40,.003)); oak3=mat("oak3","a06a38",.42,bump=("noise",12,.002)); oak4=mat("oak4","7c4c26",.45,bump=("noise",12,.002)); bd=[mat("bd%d"%i,h,.6,bump=("noise",16,.003)) for i,h in enumerate(("7d5836","6f4c2d","8a633f","654428"))]; card=mat("card","b98f5c",.9); plaster=mat("plaster","ece5d6",.95,bump=("noise",60,.002)); goldp=mat("goldp","e0a92e",.3); tin=mat("tin","55606a",.4); runner=mat("runner","8c3b25",.98,bump=("noise",200,.004)); runner2=mat("runner2","d9ab5a",.98); shadeb=mat("shadeb","b5472a",.35,emit=.25); bench=mat("bench","9a7044",.7,bump=("noise",14,.004))
redl=mat("redl","ff3a22",.4,emit=3);mug=mat("mug","b5432c",.3)
# ---- floor: wide old boards and a runner in front of the drawers
G("floor"); plane_((0,(Y0+Y1)/2,-.002),X1-X0,Y1-Y0,bd[3]); A=[[] for _ in bd]; w=.165
for j in range(int((Y1-Y0)/w)+1):
    x=X0-R.uniform(0,1.4)
    while x<X1:
        l=R.uniform(1.1,1.9); a,b=max(x,X0),min(x+l,X1); y=Y0+w*(j+.5)
        if b>a+.02 and y<Y1: A[R.randrange(4)].append((((a+b)/2,y,.001),((b-a)/2-.002,w/2-.003,.002),None))
        x+=l
for q,m in zip(A,bd): flat(q,m)
cube_((.25,.12,.008),(2.0,.62,.006),runner,.003)
for sg in(-1,1): flat([((.25,.12+sg*.52,.0150),(1.92,.022,.0006),None),((.25+sg*1.88,.12,.0150),(.022,.50,.0006),None),((.25,.12+sg*.455,.0150),(1.80,.006,.0006),None)],runner2)
flat([((.25-1.5+i*.5,.12,.0150),(.10,.10,.0006),Rot(math.pi/4,3,"Z")) for i in range(7)],runner2); flat([((.25-1.5+i*.5,.12,.0158),(.055,.055,.0006),Rot(math.pi/4,3,"Z")) for i in range(7)],runner)
# the marks that wet paint left by the bench
flat([((2.9+R.uniform(-.5,.9),1.0+R.uniform(-.25,.2),.0045),(.012*R.uniform(.5,1.6),.012*R.uniform(.5,1.6),.0005),Rot(R.uniform(0,3),3,"Z")) for _ in range(16)],goldp)
# ---- walls: dark blue over boards
G("walls"); cube_((0,Y1+.06,HT/2),(5.1,.06,HT/2),green_,0)
flat([((X0+.156+i*.313,Y1-.004,.52),(.150,.002,.49),None) for i in range(32)],wal,True); cube_((0,Y1-.02,1.03),(5,.028,.022),wal2,.006); cube_((0,Y1-.02,.06),(5,.026,.06),wal2,.006); cube_((0,Y1-.03,HT-.05),(5,.05,.05),wal2,.01)
exec(U_[U_.index("for y,h in((-2.0,.6)"):U_.index("cube_((X1+.05,-.3,HT/2)")])
cube_((X1+.05,-.3,HT/2),(.05,2.3,HT/2),green_,0); cube_((X1,-.3,.50),(.012,2.3,.50),wal,0); cube_((X1-.012,-.3,1.03),(.022,2.3,.022),wal2,0)
# a plan of the stadium over the bench. The game draws it
cube_((3.42,Y1-.02,1.98),(.66,.02,.42),brass,.006); cube_((3.42,Y1-.042,1.98),(.63,.006,.39),paper,0)
# pipes along the top
for z,r in((2.74,.035),(2.64,.022)): cyl_((0,Y1-.12,z),r,10.0,tin,(1,0,0)); [ring((x,Y1-.12,z),r+.006,.008,dark,(1,0,0)) for x in np.arange(-4.4,4.8,1.45)]
# ---- the shelves of files, with a ladder
G("props"); SX0,SX1=-4.25,-1.38; n_=3; sw=(SX1-SX0)/n_
cube_(((SX0+SX1)/2,1.955,1.20),((SX1-SX0)/2,.012,1.20),wal2,0); [cube_((SX0+i*sw,1.78,1.21),(.024,.19,1.21),oak4,.004) for i in range(n_+1)]
LV=(.08,.60,1.09,1.58,2.07); [cube_(((SX0+SX1)/2,1.78,z),((SX1-SX0)/2,.185,.018),oak4,.004) for z in LV]; cube_(((SX0+SX1)/2,1.77,2.44),((SX1-SX0)/2+.05,.22,.03),wal2,.010)
fc=[mat("fc%d"%i,h,.75) for i,h in enumerate(("a33b28","2c5f78","c08a35","3d6b4b","6c4632","d5c7a3"))]; FB=[[] for _ in fc]; LB=[]; KN=[]
for li,z in enumerate(LV[:4]):
    for i in range(n_):
        x=SX0+i*sw+.035; e=SX0+(i+1)*sw-.035
        if (li,i) in((0,1),(2,2)):   # cardboard boxes
            for k in range(2): X=x+.22+k*.43; cube_((X,1.76,z+.018+.155),(.195,.16,.155),card,.004); cube_((X,1.755,z+.018+.30),(.202,.168,.026),card,.004); cube_((X,1.590,z+.19),(.085,.005,.045),paper,0)
            continue
        c=R.randrange(6)
        while x<e-.075:
            t=R.choice((.034,.034,.026)); h=R.uniform(.165,.178)
            if R.random()<.06: x+=.10; c=R.randrange(6); continue
            if R.random()<.25: c=R.randrange(6)
            y=1.755+R.uniform(0,.012); FB[c].append(((x+t,y,z+.018+h),(t-.0012,.13,h),None)); LB.append(((x+t,y-.1315,z+.018+h*1.25),(t*.66,1,.052),None)); KN.append(((x+t,y-.1312,z+.018+h*.42),(.0095,1,.0095),Rot(math.pi/4,3,"Y"))); x+=2*t+.001
for q,m in zip(FB,fc): boxes(q,m)
flat(LB,paper,True); flat(KN,dark,True)
for x,a in((-3.9,.1),(-3.35,-.1),(-1.85,.05)): cube_((x,1.76,2.088+.09),(.17,.12,.09),card,.004)
M=at(-2.35,1.17,0,0)@Rot(-.16,4,"X"); P=lambda o,m:turned(o,M@m)
for sg in(-1,1): P(cube_((0,0,0),(.022,.035,1.24),oak3,.004),T_((sg*.22,0,1.24)))
for k in range(8): P(cyl_((0,0,0),.015,.44,oak3,(1,0,0)),T_((0,0,.26+k*.29))@Rot(math.pi/2,4,"Y"))
# ---- the cabinet. The ten drawers in the middle are made in the game
CX,CW,CF=.2,1.20,1.62; Z0,Z1,DW,DH=.88,1.64,.46,.36
cube_((CX,1.985,1.10),(CW,.012,1.10),wal2,0); [cube_((CX+sg*(CW-.02),1.80,1.12),(.022,.185,1.12),oak3,.004) for sg in(-1,1)]
cube_((CX,1.80,Z0-.02),(CW-.04,.185,.022),oak3,.003); cube_((CX,1.80,Z1+.02),(CW-.04,.185,.022),oak3,.003); cube_((CX,1.80,2.24),(CW+.05,.225,.032),oak4,.010); cube_((CX,1.79,.05),(CW-.01,.175,.05),oak4,.004); cube_((CX,1.79,.845),(CW+.02,.205,.020),oak4,.006)
for i in range(6): cube_((CX-CW+.05+i*DW,1.80,(Z0+Z1)/2),(.018 if 0<i<5 else .030,.18,(Z1-Z0)/2),oak4,.002)
cube_((CX,1.80,(Z0+Z1)/2),(CW-.04,.18,.012),oak4,.002)
for i in range(4): x=CX-.87+i*.58; cube_((x,1.70,.46),(.285,.075,.355),oak4,0); [cube_((x+sg*.255,1.619,.46),(.030,.008,.355),oak3,0) for sg in(-1,1)]; [cube_((x,1.619,.46+sg*.325),(.225,.008,.030),oak3,0) for sg in(-1,1)]; ball_((x+(.235 if i%2==0 else -.235),1.610,.47),.017,brass)
SD=[];SL=[]
for r_ in range(3):
    for c_ in range(12): x=CX-1.045+c_*.19; z=1.755+r_*.17; SD.append(((x,1.71,z),(.090,.085,.080),None)); SL.append(((x,1.6238,z+.022),(.045,1,.020),None)); ball_((x,1.618,z-.030),.0105,brass)
boxes(SD,oak3); flat(SL,paper,True)
# ---- the bench where the copy was made
BX,BY,BT=3.42,1.62,.90
cube_((BX,BY,BT-.03),(.94,.36,.032),bench,.006); [cube_((BX+a*.86,BY+b*.28,.42),(.04,.04,.42),oak4,.004) for a in(-1,1) for b in(-1,1)]; cube_((BX,BY,.24),(.86,.30,.016),oak4,.003); cube_((BX,BY-.30,.78),(.86,.018,.06),oak4,.003)
def bowl(x,y,z,s,m,half=False):
    pr=((.0,.0),(.060,.0),(.062,.018),(.030,.030),(.014,.050),(.012,.085),(.030,.105),(.058,.150),(.066,.215),(.060,.215),(.0,.150)); n=36; surf([(x+s*r*math.cos(a),y+s*r*math.sin(a),z+s*h) for r,h in pr for a in np.linspace(0,2*math.pi,n,endpoint=False)],[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(pr)-1) for i in range(n)],m); [ring((x+sg*s*.072,y,z+s*.165),s*.030,s*.0055,m,(0,1,0)) for sg in(-1,1)]
# two halves of a plaster mould, leaning open like a book, and the game draws the shape of the cup in each
for sg,yaw in((-1,.30),(1,-.30)):
    M=at(BX-.36+sg*.175,BY+.06,BT,yaw)@Rot(-.20,4,"X"); P=lambda o,m:turned(o,M@m); P(cube_((0,0,0),(.160,.050,.215),plaster,.012),T_((0,.0,.217)))
bowl(BX+.20,BY+.04,BT+.004,1.55,plaster)        # a first try, never painted
bowl(BX+.52,BY+.10,BT+.004,1.25,goldp)
for x,y,h,m in((.40,-.17,.085,goldp),(.62,-.14,.070,goldp),(-.70,-.10,.10,tin)): cyl_((BX+x,BY+y,BT+h/2),.048,h,tin); cyl_((BX+x,BY+y,BT+h+.001),.042,.004,m); ring((BX+x,BY+y,BT+h),.047,.004,tin)
for k in range(4): turned(cyl_((0,0,0),.0065,.20,oak3,(1,0,0)),at(BX+.12+k*.045,BY-.20,BT+.010,1.1+k*.13)@Rot(math.pi/2,4,"Y")); 
for k in range(3): a=.6+k*.9; tube([(BX-.70,BY-.10,BT+.06),(BX-.70+.05*math.cos(a),BY-.10+.05*math.sin(a),BT+.24)],.006,oak3); ball_((BX-.70+.054*math.cos(a),BY-.10+.054*math.sin(a),BT+.262),.013,goldp if k else plaster,(1,1,2))
turned(cube_((0,0,0),(.17,.12,.0018),paper,0),at(BX-.20,BY-.19,BT+.003,-.15)); flat([((BX+R.uniform(-.7,.7),BY-R.uniform(.05,.3),BT+.0035),(.010*R.uniform(.5,2),.010*R.uniform(.5,2),.0005),Rot(R.uniform(0,3),3,"Z")) for _ in range(20)],goldp)
for x,h in((-.55,.15),(.1,.12),(.55,.17)): cube_((BX+x,BY,.256+h),(.20,.20,h),card,.004)
# a lamp on an arm
lx,ly=BX+.80,BY+.24; cyl_((lx,ly,BT+.012),.07,.024,dark); tube([(lx,ly,BT+.02),(lx-.04,ly,BT+.40),(lx-.36,ly-.06,BT+.62)],.010,brass); turned(sheet(lambda u,v:((.030+.075*v)*math.cos(u*2*math.pi),(.030+.075*v)*math.sin(u*2*math.pi),-.11*v),30,4,shadeb),at(lx-.38,ly-.06,BT+.63)); ball_((lx-.38,ly-.06,BT+.55),.030,lampm)
# ---- the stand with the sales book
QX,QY=-2.05,.42; cube_((QX,QY,.03),(.25,.20,.03),wal2,.008); cube_((QX,QY+.02,.52),(.055,.055,.48),wal,.006); M=at(QX,QY,1.03)@Rot(.42,4,"X"); P=lambda o,m:turned(o,M@m); P(cube_((0,0,0),(.33,.235,.018),wal,.008),T_((0,0,0))); P(cube_((0,0,0),(.33,.014,.026),wal2,.004),T_((0,-.232,.022))); P(cube_((0,0,0),(.265,.185,.010),mat("cover","4a1c1c",.6),.003),T_((0,.0,.028)))
[P(cube_((0,0,0),(.124,.172,.008),paper,.002),T_((sg*.126,.0,.040))@Rot(-sg*.05,4,"Y")) for sg in(-1,1)]; P(cube_((0,0,0),(.006,.20,.001),red_,0),T_((.012,-.03,.052)))
# ---- the desk with the answering machine
HX,HY,HTT=4.42,-.45,.76
cube_((HX,HY,HTT-.022),(.44,.62,.024),wal,.010); cube_((HX-.04,HY,HTT+.0025),(.30,.44,.0015),lea2,.001); [cube_((HX+.02,HY+sg*.42,.365),(.36,.18,.365),wal,.006) for sg in(-1,1)]; [cube_((HX-.345,HY+sg*.42,z),(.010,.150,h),wal2,.005) for sg in(-1,1) for z,h in((.20,.15),(.53,.14))]; [ball_((HX-.362,HY+sg*.42,z),.014,brass) for sg in(-1,1) for z in(.20,.53)]
px,py=HX-.06,HY-.06; M=at(px,py,HTT,-.55); P=lambda o,m:turned(o,M@m)
P(cube_((0,0,0),(.150,.105,.030),black,.012),T_((0,0,.034))); P(cube_((0,0,0),(.095,.052,.004),mat("win","3a4650",.2),.002),T_((.035,-.030,.065))); [P(cyl_((0,0,0),.018,.004,cream),T_((.035+q*.045,-.030,.070))) for q in(-1,1)]; [P(cube_((0,0,0),(.013,.009,.005),cream,.002),T_((-.10+q*.036,-.086,.066))) for q in range(5)]; P(ball_((0,0,0),.0085,redl),T_((-.115,-.030,.066))); P(cube_((0,0,0),(.120,.020,.015),black,.012),T_((0,.062,.100))); [P(ball_((0,0,0),.028,black),T_((q*.100,.062,.090))) for q in(-1,1)]
lx2,ly2=HX+.16,HY+.36; cyl_((lx2,ly2,HTT+.012),.07,.022,brass); cyl_((lx2,ly2,HTT+.16),.010,.29,brass); sheet(lambda u,v:(lx2+(.075+.075*v)*math.cos(u*2*math.pi),ly2+(.075+.075*v)*math.sin(u*2*math.pi),HTT+.42-.17*v),36,4,lampsh); ball_((lx2,ly2,HTT+.30),.030,lampm)
turned(cube_((0,0,0),(.10,.14,.022),card,.002),at(HX+.02,HY-.42,HTT+.025,.25)); turned(cube_((0,0,0),(.095,.135,.004),paper,0),at(HX+.02,HY-.42,HTT+.050,.18)); cyl_((HX-.18,HY+.30,HTT+.045),.032,.085,mug)
# a stool, two crates with straw, and a stack of boxes by the door
cyl_((3.28,-.42,.46),.17,.045,lea); [tube([(3.28+.10*math.cos(a),-.42+.10*math.sin(a),.44),(3.28+.17*math.cos(a),-.42+.17*math.sin(a),.01)],.014,wal2) for a in(.4,1.97,3.54,5.11)]
def crate(x,y,yaw,a,b,h,open_=True):
    M=at(x,y,0,yaw); P=lambda o,m:turned(o,M@m)
    for k in range(3):
        z=.045+h*2*(k+.5)/3; [P(cube_((0,0,0),(a,.010,h/3-.006),bench,.002),T_((0,sg*b,z))) for sg in(-1,1)]; [P(cube_((0,0,0),(.010,b,h/3-.006),bench,.002),T_((sg*a,0,z))) for sg in(-1,1)]
    [P(cube_((0,0,0),(.022,.022,h+.02),oak4,.002),T_((p*(a-.02),q*(b+.012),h+.03))) for p in(-1,1) for q in(-1,1)]; P(cube_((0,0,0),(a-.01,b-.01,.012),oak4,0),T_((0,0,.05)))
    if open_: P(cube_((0,0,0),(a-.012,b-.012,.012),straw,0),T_((0,0,h*1.75))); boxes([(tuple(M@Vector((R.uniform(-a*.85,a*.85),R.uniform(-b*.85,b*.85),h*1.75+R.uniform(.012,.04)))),(R.uniform(.03,.07),.0025,.002),Rot(R.uniform(0,6.28),3,"Z")@Rot(R.uniform(-.35,.35),3,"Y")) for _ in range(90)],straw)
    else: P(cube_((0,0,0),(a+.01,b+.01,.012),bench,.002),T_((0,0,h*2+.06)))
crate(-4.30,-1.72,.12,.34,.27,.20); crate(4.45,-1.95,-.15,.30,.26,.21,False)
for x,y,z,a in((-4.62,.98,0,.0),(-4.60,1.02,.34,.15)): turned(cube_((0,0,0),(.20,.16,.165),card,.004),at(x,y,z+.166,a)); turned(cube_((0,0,0),(.085,.004,.045),paper,0),at(x,y,z+.18,a)@T_((0,-.163,0)))
# ---- light: three lamps on cords, and the small ones
def pt(loc,p,col,r=.06): q=D.lights.new("p","POINT");q.energy=p;q.color=lin(col)[:3];q.shadow_soft_size=r;o=D.objects.new("p",q);bpy.context.collection.objects.link(o);o.location=loc
for x in(-2.8,.2): cyl_((x,1.12,2.80),.006,.40,dark); sheet(lambda u,v:(x+(.035+.165*v**1.4)*math.cos(u*2*math.pi),1.12+(.035+.165*v**1.4)*math.sin(u*2*math.pi),2.61-.13*v),40,7,shadeb); ball_((x,1.12,2.49),.045,lampm); pt((x,1.12,2.44),44,"ffe6c6",.06)
pt((lx-.38,ly-.06,BT+.50),12,"ffe8c8",.04); pt((lx2,ly2,HTT+.30),16,"ffe2bc",.05)
area((-2.8,.55,2.85),(-2.8,1.7,1.2),1.2,42,"ffeacf"); area((.2,.45,2.85),(.2,1.7,1.2),1.1,46,"ffecd4"); area((3.4,.6,2.85),(3.4,1.8,1.0),1.0,30,"ffeacf")
area((-1.5,-.6,2.9),(-1.4,-.2,0),1.9,60,"ffe9cf"); area((2.6,-.7,2.9),(2.6,-.3,0),1.9,62,"ffe9cf"); area((-4.2,-.4,2.9),(-4.3,-.2,0),1.2,34,"ffe9cf"); area((0,-4.4,4.2),(0,.6,.7),6,190,"b4c8e6")
bpy.context.view_layer.update()
if job=="look":
    z_=A_[6:]; cx=float(A_[5]); cam(*((eval(z_[0]),eval(z_[1]),42) if z_ else ((cx,-7.0,3.7),(cx,.6,1.05),38))); render(f"rec{A_[5]}.png",int(A_[2]),int(A_[3]),int(A_[4])); os._exit(0)
exec(T[T.index("def join(k):"):].replace("tbake_","rbake_"))
