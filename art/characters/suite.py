# Builds the owner's suite, with the safe in its wall, and works out its light, with the tools and paints of tunnel.py and press.py.
T=open("tunnel.py").read(); cut=lambda a,b:T[T.index(a):T.index(b)]; Q_=open("press.py").read()
exec(T[:T.index("# ---- floor")]+cut("def boxes(","def bricks(")+cut("hole=[","bricks(X0").replace("hole=","_h="))
X0,X1,Y0,Y1,HT=-5.0,5.0,-2.6,2.0,2.95
exec(Q_[Q_.index('T_=Matrix.Translation'):Q_.index("# ---- floor: carpet")])
paper=mat("paper","f4efe0",.95); inkm=mat("inkm","38404a",.9); lampm=mat("lampm","ffe2ae",.4,emit=7); black=mat("blk","191b1e",.4); velvet=mat("velvet","6d1f2b",.9)
green_=mat("wallg","1f4a40",.75,bump=("noise",50,.002)); green2=mat("wallg2","25564a",.75,bump=("noise",50,.002)); wal=mat("walnut","6a3d22",.38,bump=("noise",9,.002)); wal2=mat("walnut2","47270f",.4,bump=("noise",9,.002)); par=mat("parq","8a5a34",.4,bump=("noise",14,.002)); par2=mat("parq2","7a4c2a",.4,bump=("noise",14,.002)); par3=mat("parq3","986540",.4,bump=("noise",14,.002))
rugm=mat("rugm","7a2430",.98,bump=("noise",200,.004)); rugn=mat("rugn","1f2f47",.98,bump=("noise",200,.004)); rugg=mat("rugg","d2ab63",.98); lea=mat("lea","6b3220",.42,bump=("noise",60,.003)); lea2=mat("lea2","27483f",.42,bump=("noise",60,.003)); safem=mat("safem","39424b",.38); safei=mat("safei","5c1d26",.95); curt=mat("curt","8a2b36",.9,bump=("noise",90,.002)); shade_=mat("shadeg","1d6a4c",.3,emit=.35); lampsh=mat("lampsh","f0d9a8",.8,emit=1.5); red_=mat("stampr","b3281c",.8)
def flat(L,m,wall=False):
    # only the side that is seen, so that the picture has more room for it
    V=[];F=[]
    for (x,y,z),(a,b,c),t in L:
        n=len(V); q=[Vector((sx*a,0,sz*c)) if wall else Vector((sx*a,sz*b,c)) for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1))]; V+=[tuple(Vector((x,y,z))+(t@p if t else p)) for p in q]; F.append((n,n+1,n+2,n+3))
    return surf(V,F,m,smooth=False)
# ---- floor: a herringbone of dark wood, and a fine rug
G("floor"); plane_((0,(Y0+Y1)/2,-.002),X1-X0,Y1-Y0,par2); A=([],[],[]); w=.10; l=.40
for k in range(-90,91):
    for n in range(-12,13):
        for x,y,h in((k+8*n+2,k+.5,(2,.5)),(k+.5,k-5+8*n,(.5,2))):   # one block across, one along
            x*=w; y*=w; p=((x-y)*.7071,(x+y)*.7071-.3)
            if X0-.1<p[0]<X1+.1 and Y0-.1<p[1]<Y1-.02: A[R.randrange(3)].append(((*p,.001),(h[0]*w-.0012,h[1]*w-.0012,.002),Rot(math.pi/4,3,"Z")))
for q,m in zip(A,(par,par2,par3)): flat(q,m)
def rug(cx,cy,hx,hy):
    cube_((cx,cy,.008),(hx,hy,.006),rugn,.003); cube_((cx,cy,.0105),(hx-.10,hy-.10,.0045),rugm,0)
    for d,t in((.10,.034),(.215,.030)):
        for sg in(-1,1): flat([((cx,cy+sg*(hy-d),.0155),(hx-d+t/2,t/2,.0008),None)],rugg); flat([((cx+sg*(hx-d),cy,.0155),(t/2,hy-d-t/2,.0008),None)],rugg)
    D_=[]
    for i in range(int(hx*2/.24)-2): 
        for sg in(-1,1): D_.append(((cx-hx+.36+i*.24,cy+sg*(hy-.157),.0155),(.021,.021,.0008),Rot(math.pi/4,3,"Z")))
    for i in range(int(hx*2/.42)-1): D_.append(((cx-hx+.42+i*.42,cy,.0152),(.075,.075,.0008),Rot(math.pi/4,3,"Z")))
    flat(D_,rugg); flat([((x,y,.0162),(.045,.045,.0008),t) for (x,y,z),(a,b,c),t in D_ if a>.05],rugn)
rug(.45,.05,2.05,1.02)
# ---- walls: green paper over walnut panels
G("walls"); W0,W1,S0,S1=-4.0,-1.45,.98,2.50; SX,SZ,SR=.62,1.42,.33     # the window, and the middle of the safe
def back(a,b,z0,z1,m=green_): cube_(((a+b)/2,Y1+.06,(z0+z1)/2),((b-a)/2,.06,(z1-z0)/2),m,0)
back(X0-.1,W0,0,HT); back(W0,W1,0,S0); back(W0,W1,S1,HT); back(W1,SX-SR-.04,0,HT); back(SX+SR+.04,X1+.1,0,HT); back(SX-SR-.04,SX+SR+.04,0,SZ-SR-.04); back(SX-SR-.04,SX+SR+.04,SZ+SR+.04,HT)
flat([((x,Y1-.003,1.98),(.045,.002,.97),None) for x in np.arange(X0+.12,X1,.26) if not(W0-.1<x<W1+.1) and abs(x-SX)>.5],green2,True)
def panels(a,b):
    cube_(((a+b)/2,Y1-.010,.49),((b-a)/2,.012,.49),wal,0); cube_(((a+b)/2,Y1-.026,.985),((b-a)/2,.028,.022),wal2,.006); cube_(((a+b)/2,Y1-.022,.06),((b-a)/2,.026,.06),wal2,.006); n=max(1,round((b-a)/.62)); w=(b-a)/n
    for i in range(n): cube_((a+w*(i+.5),Y1-.026,.52),(w/2-.07,.010,.33),wal2,.006); cube_((a+w*(i+.5),Y1-.034,.52),(w/2-.095,.010,.305),wal,.008)
panels(X0,X1)
cube_((0,Y1-.03,HT-.05),(5,.05,.05),wal2,.01)
# the window's frame, its bars and its curtains
for z in(S0,S1): cube_(((W0+W1)/2,Y1+.01,z),((W1-W0)/2+.06,.07,.035),wal2,.006)
for x in(W0,(W0+W1)/2,W1): cube_((x,Y1+.01,(S0+S1)/2),(.034,.06,(S1-S0)/2),wal2,.006)
cyl_(((W0+W1)/2,Y1-.12,2.68),.018,W1-W0+.9,brass,(1,0,0)); [ball_((x,Y1-.12,2.68),.036,brass) for x in(W0-.46,W1+.46)]
for a,b in((W0-.42,W0+.16),(W1-.16,W1+.42)): sheet(lambda u,v:(a+(b-a)*((u-.5)*(1-.34*math.exp(-((v-.38)/.16)**2))+.5),Y1-.115-.032*math.sin(u*math.pi*10),2.66-2.60*(1-v)),90,14,curt); cube_(((a+b)/2,Y1-.115,1.05),((b-a)*.34,.048,.022),rugg,.008)
# left: the door back. Right: a wall with framed photographs
for y,h in((-2.0,.6),(1.5,.5)): cube_((X0-.05,y,HT/2),(.05,h,HT/2),green_,0)
cube_((X0-.05,-.2,2.56),(.05,1.2,.39),green_,0); cube_((X0-.03,-1.03,1.2),(.045,.37,1.2),green_,0); cube_((X0-.03,.63,1.2),(.045,.37,1.2),green_,0)
for y in(-.70,.30): cube_((X0+.02,y,1.06),(.05,.05,1.06),wal2,.006)
cube_((X0+.02,-.2,2.14),(.05,.55,.05),wal2,.006); cube_((X0+.0,-.2,1.05),(.02,.45,1.05),wal,.004); [cube_((X0+.022,-.2,z),(.010,.32,h),wal2,.008) for z,h in((.55,.36),(1.52,.42))]; ball_((X0+.07,.13,1.05),.030,brass); cube_((X0+.028,.13,1.05),(.008,.028,.11),brass,.004)
cube_((X1+.05,-.3,HT/2),(.05,2.3,HT/2),green_,0); cube_((X1,-.3,.49),(.012,2.3,.49),wal,0); cube_((X1-.012,-.3,.985),(.022,2.3,.022),wal2,0)
for y,m in((1.0,mat("p1","3f6b45",.8)),(.1,mat("p2","2d4f72",.8)),(-.8,mat("p3","8a4a2b",.8))): cube_((X1-.015,y,1.80),(.018,.34,.26),brass,.006); cube_((X1-.030,y,1.80),(.010,.31,.23),paper,0); cube_((X1-.036,y,1.80),(.008,.26,.18),m,0); [cube_((X1-.042,y-.18+k*.09,1.74),(.004,.017,.062+.01*(k%2)),rugg,0) for k in range(5)]; [ball_((X1-.046,y-.18+k*.09,1.822+.01*(k%2)),.0145,cork) for k in range(5)]
# the safe: a deep box behind the wall, lined with red velvet, inside a heavy steel frame. Its door is made in the game
B_=.46; cube_((SX,Y1+B_+.02,SZ),(SR+.02,.02,SR+.02),safei,0); cube_((SX,Y1+B_/2,SZ-SR-.01),(SR+.02,B_/2+.02,.01),safei,0); cube_((SX,Y1+B_/2,SZ+SR+.01),(SR+.02,B_/2+.02,.01),safei,0); [cube_((SX+sg*(SR+.01),Y1+B_/2,SZ),(.01,B_/2+.02,SR+.02),safei,0) for sg in(-1,1)]
for sg in(-1,1): cube_((SX+sg*(SR+.045),Y1-.02,SZ),(.047,.045,SR+.092),safem,.012); cube_((SX,Y1-.02,SZ+sg*(SR+.045)),(SR+.092,.045,.047),safem,.012)
for sx in(-1,1):
    for sz in(-1,1): ball_((SX+sx*(SR+.048),Y1-.066,SZ+sz*(SR+.048)),.014,steel)
# the lights over it, and the hook where the painting hung
cube_((SX,Y1-.035,SZ+SR+.235),(.36,.035,.055),brass,.012)
# ---- props
G("props")
# the painting that hid the safe, now leaning on the panels
M=at(1.52,1.80,.0)@Rot(-.20,4,"X"); P=lambda o,m:turned(o,M@m); P(cube_((0,0,0),(.44,.022,.36),brass,.012),T_((0,0,.37))); P(cube_((0,0,0),(.385,.010,.305),mat("sky_","5b7fa3",.8),0),T_((0,-.018,.37))); P(cube_((0,0,0),(.385,.004,.12),mat("pit","4d7a45",.8),0),T_((0,-.027,.185))); P(cube_((0,0,0),(.385,.003,.035),mat("std","7b5a48",.8),0),T_((0,-.028,.335))); P(cube_((0,0,0),(.09,.003,.045),mat("ptc","c4a36a",.8),0),T_((.06,-.031,.16))); P(cube_((0,0,0),(.016,.003,.055),paper,0),T_((.03,-.034,.225))); P(ball_((0,0,0),.017,cork,(1,.3,1)),T_((.03,-.034,.295))); P(cube_((0,0,0),(.005,.003,.045),cork,0),T_((.062,-.034,.20))@Rot(.5,4,"Y"))
# straw on the floor under the safe
S_=[((SX+.50+R.gauss(0,.20),1.12+R.gauss(0,.13),.022+R.uniform(0,.018)),(R.uniform(.025,.065),.0022,.0016),Rot(R.uniform(0,6.28),3,"Z")@Rot(R.uniform(-.12,.12),3,"Y")) for k in range(120)]+[((SX+.45+R.uniform(-.5,.35),1.25+R.uniform(-.5,.3),.02),(R.uniform(.02,.05),.002,.0014),Rot(R.uniform(0,6.28),3,"Z")) for k in range(30)]
boxes(S_,straw)
# ---- the desk in front of the window, with its chair, its lamp and the bills
KX,KY,TOP=-2.72,.98,.78
cube_((KX,KY,TOP-.022),(.88,.42,.024),wal,.010); cube_((KX,KY,TOP+.0025),(.62,.30,.0015),lea2,.001); [cube_((KX+sg*.60,KY,.375),(.24,.37,.375),wal,.006) for sg in(-1,1)]; cube_((KX,KY-.30,.48),(.40,.012,.27),wal2,0); [cube_((KX+sg*.60,KY-.374,z),(.205,.010,h),wal2,.006) for sg in(-1,1) for z,h in((.20,.15),(.48,.10),(.66,.055))]; [cube_((KX+sg*.60,KY-.385,z),(.178,.006,h),wal,.005) for sg in(-1,1) for z,h in((.20,.125),(.48,.075),(.66,.034))]; [ball_((KX+sg*.60,KY-.398,z),.015,brass) for sg in(-1,1) for z in(.20,.48,.66)]
def armchair(x,y,yaw,s,wide=.34,m=lea):
    M=at(x,y,0,yaw)@Matrix.Scale(s,4); P=lambda o,m_:turned(o,M@m_); P(cube_((0,0,0),(wide,.30,.10),m,.05),T_((0,0,.36))); P(cube_((0,0,0),(wide-.015,.28,.055),m,.05),T_((0,.03,.48))); P(cube_((0,0,0),(wide+.08,.10,.33),m,.08),T_((0,-.31,.68))@Rot(.13,4,"X"))
    for sg in(-1,1): P(cube_((0,0,0),(.075,.33,.20),m,.06),T_((sg*(wide+.06),-.01,.44))); [P(cyl_((0,0,0),.022,.22,wal2),T_((sg*(wide+.02),yy,.11))) for yy in(-.26,.26)]
    for i in range(max(3,int(wide*10))): 
        for j in range(2): P(ball_((0,0,0),.013,wal2,(1,.5,1)),T_((-wide+.07+(2*wide-.14)*i/(max(3,int(wide*10))-1),-.205-.02*j,.72+.14*j)))
armchair(KX+.05,1.56,math.pi,.92)
lx,ly=KX-.62,KY+.12; cyl_((lx,ly,TOP+.012),.075,.022,brass); cyl_((lx,ly,TOP+.16),.010,.29,brass); sheet(lambda u,v:(lx-.15+.30*u,ly-.075*math.cos(v*math.pi),TOP+.285+.070*math.sin(v*math.pi)),14,16,shade_); [sheet(lambda u,v:(lx+sg*.15,ly-.075*u*math.cos(v*math.pi),TOP+.285+.070*u*math.sin(v*math.pi)),4,16,shade_) for sg in(-1,1)]; cyl_((lx,ly,TOP+.30),.022,.22,lampm,(1,0,0))
def bill(x,y,yaw,z,stamp=True):
    M=at(x,y,TOP+.006+z,yaw); turned(cube_((0,0,0),(.105,.148,.0016),paper,0),M); turned(cube_((0,0,0),(.05,.008,.0005),inkm,0),M@T_((-.035,.118,.002)))
    for k in range(5): turned(cube_((0,0,0),(.082-.02*(k%2),.0032,.0005),inkm,0),M@T_((-.01*(k%2),.080-k*.024,.002)))
for i,(x,y,a) in enumerate(((-.20,.06,.5),(.12,.10,-.35),(.30,-.02,.22),(-.02,-.06,-.08))): bill(KX+.12+x,KY-.05+y,a,i*.0045)
turned(cube_((0,0,0),(.10,.145,.030),paper,.002),at(KX+.62,KY-.05,TOP+.033,.12)); turned(cube_((0,0,0),(.10,.145,.004),red_,.001),at(KX+.62,KY-.05,TOP+.067,.16))
cyl_((KX+.50,KY+.24,TOP+.045),.036,.085,mat("glassy","b98a45",.08)); turned(cyl_((0,0,0),.006,.15,brass,(1,0,0)),at(KX-.30,KY-.18,TOP+.010,.6))
# an old telephone
px,py=KX-.32,KY+.22; cube_((px,py,TOP+.035),(.085,.075,.032),black,.02); cyl_((px,py-.025,TOP+.072),.045,.014,brass,(0,-.35,1)); cube_((px,py+.02,TOP+.105),(.115,.018,.014),black,.012); [ball_((px+sg*.10,py+.02,TOP+.095),.028,black) for sg in(-1,1)]; [cube_((px+sg*.05,py+.02,TOP+.082),(.008,.02,.014),brass,.003) for sg in(-1,1)]
# ---- shelves of books and trophies
BX0,BX1=2.55,4.30; bm_=(BX0+BX1)/2; bh=(BX1-BX0)/2; cube_((bm_,1.94,1.2),(bh,.02,1.2),wal2,0); [cube_((x,1.77,1.2),(.022,.19,1.2),wal,.004) for x in(BX0,bm_,BX1)]; [cube_((bm_,1.77,z),(bh,.185,.018),wal,.004) for z in(.05,.52,.95,1.40,1.85,2.38)]; cube_((bm_,1.76,2.43),(bh+.05,.22,.035),wal2,.010)
cols=[mat("bk%d"%i,h,.8) for i,h in enumerate(("7a2430","1f3d5c","2f5a40","b58a3c","5a3a24","8c8371"))]; BK=[[] for _ in cols]
for z in(.068,.538,1.418):
    for a,b in((BX0+.04,bm_-.03),(bm_+.04,BX1-.03)):
        x=a; 
        while x<b-.06:
            if R.random()<.07: x+=.09; continue
            t=R.uniform(.012,.026); h=R.uniform(.115,.165); BK[R.randrange(6)].append(((x+t,1.75+R.uniform(0,.02),z+h),(t-.001,.10,h),None)); x+=2*t+.001
for q,m in zip(BK,cols): boxes(q,m)
def cup(x,y,z,s,m=brass):
    pr=((.0,.0),(.060,.0),(.062,.018),(.030,.030),(.014,.050),(.012,.085),(.030,.105),(.058,.150),(.066,.215),(.060,.215),(.0,.150)); n=28; surf([(x+s*r*math.cos(a),y+s*r*math.sin(a),z+s*h) for r,h in pr for a in np.linspace(0,2*math.pi,n,endpoint=False)],[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(pr)-1) for i in range(n)],m); [ring((x+sg*s*.072,y,z+s*.165),s*.030,s*.0055,m,(0,1,0)) for sg in(-1,1)]
for x,big_,m in((BX0+.22,1.25,brass),(BX0+.62,1.5,steel),(bm_+.25,1.4,brass)): cup(x,1.74,.968,big_,m)
for i in range(4): ball_((bm_+.48+i*.085,1.72,1.005),.036,red)
for x,m in((BX0+.45,cream),(bm_+.45,brass)): cube_((x,1.76,1.985),(.16,.02,.11),wal2,.006); cube_((x,1.738,1.985),(.135,.006,.088),m,0)
# ---- a leather sofa against the right wall, a low table with the brochure, and a tall lamp
armchair(4.36,-.42,math.pi/2,1.0,.78,lea2)
tx,ty=3.10,-.52; cube_((tx,ty,.40),(.36,.52,.022),wal,.010); cube_((tx,ty,.12),(.31,.47,.012),wal2,.004); [cube_((tx+a*.31,ty+b*.47,.20),(.026,.026,.20),wal2,.005) for a in(-1,1) for b in(-1,1)]
M=at(tx-.02,ty-.05,.424,.10); P=lambda o,m:turned(o,M@m); [P(cube_((0,0,0),(.125,.175,.004),paper,.001),T_((sg*.126,0,.006))@Rot(-sg*.03,4,"Y")) for sg in(-1,1)]
cyl_((tx+.12,ty+.36,.432),.085,.016,brass); [cyl_((tx+.09+.06*k,ty+.36,.475),.026,.07,mat("gl%d"%k,"c9d6d8",.08)) for k in(0,1)]
fx,fy=4.55,.95; cyl_((fx,fy,.015),.15,.03,brass); cyl_((fx,fy,.75),.012,1.46,brass); sheet(lambda u,v:(fx+(.13+.09*v)*math.cos(u*2*math.pi),fy+(.13+.09*v)*math.sin(u*2*math.pi),1.80-.32*v),40,4,lampsh); ball_((fx,fy,1.62),.045,lampm)
# a globe on its stand, and a cart with bottles by the door
gx,gy=-.62,1.62; cyl_((gx,gy,.30),.018,.56,wal2); [tube([(gx,gy,.12),(gx+.20*math.cos(a),gy+.20*math.sin(a),.015)],.015,wal2) for a in(.5,2.6,4.7)]; ball_((gx,gy,.80),.20,mat("sea","3c6f86",.4)); ring((gx,gy,.80),.225,.010,brass); ring((gx,gy,.80),.222,.008,brass,(1,.3,0)); [ball_((gx+.045*math.cos(a),gy-.02+.045*math.sin(a),.80+dz),.172,mat("land","b59a5c",.7),(1,1,.8)) for a,dz in((4.2,.05),(5.6,-.03))]
cx_,cy_=-4.50,-1.72; [cube_((cx_,cy_,z),(.24,.38,.014),wal,.005) for z in(.30,.74)]; [cyl_((cx_+a*.22,cy_+b*.36,.42),.011,.82,brass) for a in(-1,1) for b in(-1,1)]
for i,(y,h,c) in enumerate(((-.22,.13,"7a4a1e"),(-.06,.16,"2c5a3a"),(.10,.12,"c8b27a"),(.23,.15,"6b2030"))): m=mat("bt%d"%i,c,.1); cyl_((cx_+.03*(-1)**i,cy_+y,.755+h/1.0*.5+.0),.042,h,m); cyl_((cx_+.03*(-1)**i,cy_+y,.755+h+.045),.014,.09,m); cyl_((cx_+.03*(-1)**i,cy_+y,.755+h+.095),.017,.02,brass)
# a team bat on a stand, on the wall between the window and the safe
turned(cube_((0,0,0),(.045,.014,.21),mat("willow","d9b981",.6),.012),at(-.62,Y1-.045,1.72)@Rot(.75,4,"Y")); turned(cyl_((0,0,0),.013,.24,velvet),at(-.62,Y1-.045,1.72)@Rot(.75,4,"Y")@T_((0,0,.32))); turned(cube_((0,0,0),(.045,.014,.21),mat("willow2","c9a56b",.6),.012),at(-.62,Y1-.072,1.72)@Rot(-.75,4,"Y")); turned(cyl_((0,0,0),.013,.24,velvet),at(-.62,Y1-.072,1.72)@Rot(-.75,4,"Y")@T_((0,0,.32))); ball_((-.62,Y1-.05,2.02),.036,red)
# ---- light
def pt(loc,p,col,r=.06): q=D.lights.new("p","POINT");q.energy=p;q.color=lin(col)[:3];q.shadow_soft_size=r;o=D.objects.new("p",q);bpy.context.collection.objects.link(o);o.location=loc
pt((lx,ly,TOP+.25),9,"ffe0a0",.05); pt((fx,fy,1.62),42,"ffcf90",.10); pt((SX,Y1+.12,SZ+SR-.05),2.2,"ffe2b0",.04)
area((SX,1.2,2.85),(SX,1.95,1.3),.4,16,"ffdcae"); area((3.4,1.0,2.85),(3.4,1.9,1.3),.8,18,"ffd9a4")
area((-2.4,.2,2.9),(-2.3,.4,0),1.7,62,"ffd8a8"); area((1.2,.2,2.9),(1.0,.3,0),1.7,84,"ffd8a8"); area((3.7,-.6,2.9),(3.6,-.3,0),1.3,40,"ffd8a8")
area((-4.2,-.4,2.9),(-4.3,-.2,0),1.2,40,"ffd8a8"); area((-2.7,3.4,3.2),(-2.6,.4,.5),2.6,190,"bcd2ff"); area((0,-4.4,4.2),(0,.6,.7),6,150,"a9bfe6")
bpy.context.view_layer.update()
if job=="look":
    cx=float(A_[5]); z_=A_[6:]; cam(*((eval(z_[0]),eval(z_[1]),42) if z_ else ((cx,-7.0,3.7),(cx,.6,1.05),38))); render(f"own{A_[5]}.png",int(A_[2]),int(A_[3]),int(A_[4])); os._exit(0)
exec(T[T.index("def join(k):"):].replace("tbake_","obake_"))
