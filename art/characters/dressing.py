# Builds the dressing room and works out its light, with the tools and paints of tunnel.py.
T=open("tunnel.py").read(); cut=lambda a,b:T[T.index(a):T.index(b)]
exec(T[:T.index("# ---- floor")]+cut("def boxes(","def bricks(")+cut("def bricks(","hole=[")+cut("def boot(",'lea=mat('))
X0,X1,Y0,Y1,HT=-5.0,5.0,-2.6,2.0,2.95
tile=mat("tile","b9b09a",.45,bump=("noise",22,.002)); tile2=mat("tile2","a99e86",.45,bump=("noise",22,.002)); gap=mat("gap","6f6756",.9); oak=mat("oak","9c6a3a",.5,bump=("noise",10,.002)); oak2=mat("oak2","7b4f29",.55,bump=("noise",10,.002)); inside=mat("inside","5f3c20",.7)
kit=mat("kit","a51f26",.9,bump=("noise",160,.001)); navy=mat("navy","1b2742",.8); teal=mat("teal","1d5a52",.8,bump=("noise",140,.004)); towel=mat("towel","ddd3ba",.98,bump=("noise",220,.003)); ice=mat("ice","d8ecf4",.15); willow=mat("willow","d8b378",.5); paper=mat("paper","f4efe0",.95); crepe=mat("crepe","d9b996",.95,bump=("noise",260,.002)); cold=mat("cold","86aede",.5,emit=.9); warm=mat("warm","ffe2b0",.4,emit=8); lea=mat("bootw","e4e2da",.45); black=mat("bootb","26272b",.4); leather=mat("ball","8d1b1b",.4)
T_=Matrix.Translation; Rot=Matrix.Rotation
def surf(V,F,m,M=Matrix(),smooth=True):
    me=D.meshes.new("s"); me.from_pydata(V,[],F); me.update(); o=D.objects.new("s",me); bpy.context.collection.objects.link(o); me.materials.append(m); [setattr(p,"use_smooth",smooth) for p in me.polygons]; o.matrix_world=M; GR[g_].append(o); return o
def sheet(f,nu,nv,m,M=Matrix()):
    return surf([f(i/(nu-1),j/(nv-1)) for j in range(nv) for i in range(nu)],[(j*nu+i,j*nu+i+1,(j+1)*nu+i+1,(j+1)*nu+i) for j in range(nv-1) for i in range(nu-1)],m,M)
# ---- floor: pale tiles, and a teal mat in front of the lockers
G("floor")
plane_((0,(Y0+Y1)/2,0),X1-X0,Y1-Y0,gap); q=.5; A=([],[])
for i in range(20):
    for j in range(10):
        y=Y1-.25-j*q
        if y>Y0: A[(i+j)%2].append(((X0+.25+i*q,y,.002),(.244,.244,.004),None))
boxes(A[0],tile); boxes(A[1],tile2)
cube_((.4,.30,.010),(2.55,.62,.006),teal,.004)
for y in(-.24,.84): cube_((.4,y,.0165),(2.47,.012,.0012),towel,0)
for x in(-2.07,2.87): cube_((x,.30,.0165),(.012,.54,.0012),towel,0)
# ---- walls
G("walls")
cube_((0,Y1+.10,HT/2),(5.1,.075,HT/2),groutc,0); bricks(X0,X1,1.05,HT,paintc)
cube_((0,Y1+.01,.52),(5,.02,.52),teal,0); cube_((0,Y1-.012,1.05),(5,.022,.025),oak2,0); cube_((0,Y1-.01,.05),(5,.025,.05),oak2,0)
for y,h in((-2.0,.6),(1.5,.5)): cube_((X0-.05,y,HT/2),(.05,h,HT/2),paintc,0)
cube_((X0-.05,-.2,2.56),(.05,1.2,.39),paintc,0); cube_((X0-.03,-1.03,1.2),(.045,.37,1.2),paintc,0); cube_((X0-.03,.63,1.2),(.045,.37,1.2),paintc,0)
for y in(-.70,.30): cube_((X0+.02,y,1.06),(.05,.05,1.06),oak2,.006)
cube_((X0+.02,-.2,2.14),(.05,.55,.05),oak2,.006); cube_((X0+.0,-.2,1.05),(.02,.45,1.05),teal,.004); cube_((X0+.02,-.2,1.55),(.012,.26,.26),oak2,.006); cube_((X0+.028,-.2,1.55),(.012,.22,.22),mat("tunl","a9bcd8",.5,emit=.9),0); cube_((X0+.04,.12,1.05),(.012,.03,.10),brass,.004); cyl_((X0+.06,.10,1.06),.011,.12,brass,(0,1,0))
cube_((X1+.05,-.3,HT/2),(.05,2.3,HT/2),paintc,0); cube_((X1,-.3,.52),(.02,2.3,.52),teal,0); cube_((X1-.01,-.3,1.05),(.02,2.3,.025),oak2,0)
# high frosted windows, with the floodlights behind them
for x in(-3.5,-.9,.75,2.4,4.05):
    w=.70; cube_((x,Y1-.01,2.52),(w+.05,.035,.26),oak2,.006); cube_((x,Y1-.035,2.52),(w,.02,.21),cold,0)
    for dx in(-w/3,w/3): cube_((x+dx,Y1-.055,2.52),(.012,.012,.21),oak2,0)
# ---- lockers: six open ones in oak, with a light in each, and a long bench
G("props")
L0,W,YF=-2.0,.8,1.55; ym=(YF+Y1)/2; yh=(Y1-YF)/2
for i in range(7): cube_((L0+i*W,ym,1.06),(.018,yh,1.06),oak,.003)
xm=L0+3*W; hw=3*W
cube_((xm,Y1-.015,1.06),(hw,.012,1.06),inside,0); cube_((xm,ym-.01,2.10),(hw+.04,yh+.03,.03),oak2,.006); cube_((xm,ym,1.72),(hw,yh,.014),oak,0); cube_((xm,ym,.60),(hw,yh,.016),oak,0); cube_((xm,YF+.03,.30),(hw,.015,.29),oak2,0); cube_((xm,YF,.03),(hw,.02,.03),dark,0); cube_((xm,YF-.005,1.97),(hw+.02,.014,.075),oak2,.004)
for i in range(6): cube_((L0+(i+.5)*W,YF-.022,1.97),(.25,.006,.052),cream,.004); cube_((L0+(i+.5)*W,YF+.05,1.695),(.30,.014,.008),warm,0)
def shirt(M,m):
    def f(u,v):
        a=1-u*2; s=max(0,min(1,(v-.36)/.05)); w=(.17+.095*min(1,v/.34))*(1-s)+.185*s; top=.055*abs(a)**1.5*(1-min(1,v*3)); x=a*w
        return (x,-.055*math.sqrt(max(0,1-a*a))-.012*math.sin(a*11+v*2)*v,-top-v*.68)
    q=sheet(f,41,30,m,M); q=ring((0,0,0),.050,.009,cream); q.matrix_world=M@T_((0,-.030,-.006))@Rot(.62,4,"X"); q=tube([(0,0,.10),(0,0,.03),(-.17,0,-.035),(.17,0,-.035),(0,0,.03)],.005,steel); q.matrix_world=M
def helmet(M):
    P=lambda o,m:turned(o,M@m)
    P(ball_((0,0,0),.125,navy,(1,1,1)),T_((0,.0,.10))@Matrix.Diagonal((.92,1.08,.88,1))); P(cube_((0,0,0),(.095,.055,.008),navy,.006),T_((0,-.155,.105))@Rot(-.12,4,"X"))
    for z in(.075,.045,.015): P(tube([(.108*math.cos(a),-.05-.115*math.sin(a),z) for a in np.linspace(0,math.pi,14)],.0035,steel),Matrix())
def folded(x,y,z,n,m=towel):
    for k in range(n): cube_((x,y,z+.028+k*.052),(.13-.004*k,.10,.024),(m,teal)[k%3==1],.018)
def bottle(x,y,z,m=blue): cyl_((x,y,z+.085),.033,.17,m); cyl_((x,y,z+.19),.018,.04,white)
for i in range(6):
    x=L0+(i+.5)*W
    cyl_((x,ym,1.60),.010,W-.04,steel,(1,0,0)); shirt(at(x+(-.03 if i%2 else .02),ym-.02,1.50),kit if i!=2 else navy)
    if i:   # every locker has its boots, except the captain's
        for sg in(-1,1): boot(at(x+.03+sg*.062,ym-.03,.614,math.pi+.35+sg*.06),(lea,black)[i%2],dark,(red,white,blue)[i%3])
    if i in(0,3,5): helmet(at(x-.12,ym-.02,1.732,.25))
    if i in(1,3,4): folded(x+(.14 if i==3 else 0),ym,1.734,3)
    if i in(2,5): bottle(x+.18,ym-.05,1.734)
    if i==2: ball_((x-.12,ym-.05,1.77),.036,leather); cube_((x-.02,ym,1.75),(.05,.07,.016),dark,.01)
x=L0+.5*W
# the captain's shelf: two clean outlines in the dust, and dried mud where his boots should be
cube_((x,ym-.02,.6172),(.30,.17,.0008),mat("dust","a98a62",.95),0)
for sg in(-1,1): q=cyl_((0,0,0),.05,.001,oak2); q.matrix_world=at(x+sg*.075,ym-.03,.6184,.1*sg)@Matrix.Diagonal((.95,2.5,1,1))
boxes([((x+R.gauss(0,.13),ym-.05+R.gauss(0,.06),.622),(R.uniform(.006,.016),R.uniform(.005,.012),.004),Rot(R.uniform(0,6),3,"Z")) for k in range(16)],mud)
for y in(1.10,1.22,1.34,1.46): cube_((xm,y,.414),(hw,.052,.016),oak,.005)
for x in np.linspace(L0+.15,L0+2*hw-.15,5):
    for y in(1.12,1.44): cube_((x,y,.20),(.022,.022,.20),dark,.003)
    cube_((x,1.28,.385),(.022,.18,.014),dark,0)
# on the bench: gloves, pads and a towel
folded(-.15,1.30,.43,2)
for sg in(-1,1):
    M=at(.75+sg*.13,1.28,.45,.2*sg); [turned(cube_((0,0,0),(.017,.055,.020),white,.012),M@T_((k*.036-.054,-.07,.012))) for k in range(4)]; turned(cube_((0,0,0),(.072,.055,.026),white,.016),M@T_((0,.03,.012))); turned(cube_((0,0,0),(.070,.028,.022),red,.010),M@T_((0,.10,.010)))
# ---- the physio's corner: a couch, a bandage and a bucket of ice
px,py=-3.55,1.42
cube_((px,py,.70),(.85,.31,.045),navy,.03); cube_((px-.62,py,.765),(.18,.24,.035),towel,.03); cube_((px,py,.64),(.80,.27,.02),steel,.004)
for sx in(-1,1):
    for sy in(-1,1): cyl_((px+sx*.70,py+sy*.22,.32),.018,.64,steel)
    cyl_((px+sx*.70,py,.18),.012,.44,steel,(0,1,0))
turned(cyl_((0,0,0),.045,.085,crepe),at(px+.52,py-.13,.787,.4)); sheet(lambda u,v:(px+.10+.40*u+.012*math.sin(v*9),py-.10-.05*math.sin(u*7)+.075*v,.750+.012*abs(math.sin(u*11))),40,4,crepe)
sheet(lambda u,v:(px+.05-.06*(1-u)+.075*v,py-.30-.022*math.sin(min(1,u*3)*1.57),.752-.33*u+.0*v),24,4,crepe)
turned(cube_((0,0,0),(.05,.10,.012),mat("scis","c8ccd0",.3),.004),at(px+.68,py+.05,.758,.5))
cube_((px-.1,Y1-.13,1.42),(.62,.13,.016),oak,.004); cube_((px-.42,Y1-.14,1.53),(.17,.09,.095),mat("aid","2f7d4d",.5),.012); cube_((px-.42,Y1-.233,1.53),(.055,.004,.018),white,0); cube_((px-.42,Y1-.233,1.53),(.018,.004,.055),white,0)
for k in range(4): cyl_((px-.02+k*.13,Y1-.13,1.436+.05+.012*(k%2)),.036,.10+.024*(k%2),(white,blue,cream,white)[k]); 
for k in range(3): turned(cyl_((0,0,0),.032,.07,crepe),at(px+.46,Y1-.10-.0*k,1.468)@T_((-.03+.068*(k%2)+.034*(k//2),0,.056*(k//2)))@Rot(math.pi/2,4,"X"))
bx,by=-2.62,.98
surf([(bx+r*math.cos(a),by+r*math.sin(a),z) for r,z in((.125,.006),(.165,.32),(.172,.335),(.158,.33),(.150,.26)) for a in np.linspace(0,2*math.pi,32,endpoint=False)],[(j*32+i,j*32+(i+1)%32,(j+1)*32+(i+1)%32,(j+1)*32+i) for j in range(4) for i in range(32)],steel); cyl_((bx,by,.24),.15,.02,mat("water","9cc4d4",.1))
boxes([((bx+r*math.cos(a),by+r*math.sin(a),.285+R.uniform(-.02,.045)*(1.3-r/.15)),(.021,.021,.018),(Rot(R.uniform(0,6),3,"Z")@Rot(R.uniform(-.7,.7),3,"X"))) for r,a in((.135*math.sqrt(R.random()),R.uniform(0,6.28)) for _ in range(46))],ice)
tube([(bx-.168,by,.30),(bx-.12,by-.13,.17),(bx,by-.185,.12),(bx+.12,by-.13,.17),(bx+.168,by,.30)],.006,steel)
sheet(lambda u,v:(bx+.09+.13*v+.01*math.sin(u*8),by-.10*math.cos(u*3.1)-.02,.350-.0*u if u<.35 else .350-.42*(u-.35)),20,6,towel) if False else None
for dx,dy,r in((.02,-.30,.12),(.17,-.33,.07),(-.14,-.27,.06)): q=cyl_((bx+dx,by+dy,.0066),r,.0016,mat("wet","5d5a4e",.08)); q.scale=(1.2,.75,1)
boxes([((bx+.05+R.gauss(0,.10),by-.30+R.gauss(0,.05),.016),(.017,.017,.012),Rot(R.uniform(0,6),3,"Z")) for k in range(6)],ice)
# ---- the far corner: a small fridge, the team's whiteboard and the bin
fx=3.30
cube_((fx,1.70,.44),(.29,.27,.43),mat("fridge","24303a",.4),.012); cube_((fx,1.425,.46),(.245,.006,.36),mat("glow2","e9f3ff",.4,emit=1.3),0)
for z in(.14,.38,.62):
    cube_((fx,1.40,z),(.245,.02,.006),steel,0)
    for k in range(6): cyl_((fx-.19+k*.076,1.40,z+.085),.026,.14,(blue,yellow,red,green)[(k+int(z*10))%4])
for sx in(-1,1): cube_((fx+sx*.262,1.41,.46),(.018,.02,.385),dark,.004)
for z in(.082,.838): cube_((fx,1.41,z),(.28,.02,.018),dark,.004)
cube_((fx+.225,1.375,.52),(.008,.012,.12),steel,.003); folded(fx-.05,1.68,.87,2)
wx,wz=3.95,1.66; cube_((wx,Y1-.03,wz),(.84,.02,.46),steel,.006); cube_((wx,Y1-.045,wz),(.80,.012,.42),mat("wb","f2f4f1",.25),0); cube_((wx,Y1-.075,wz-.47),(.40,.04,.008),steel,0)
for k,m in enumerate((red,blue,dark)): cyl_((wx-.2+k*.16,Y1-.08,wz-.452),.009,.12,m,(1,.1*k,0))
nx,ny=4.22,1.42
surf([(nx+r*math.cos(a),ny+r*math.sin(a),z) for r,z in((.115,.006),(.150,.40),(.158,.41),(.145,.40),(.125,.16)) for a in np.linspace(0,2*math.pi,28,endpoint=False)],[(j*28+i,j*28+(i+1)%28,(j+1)*28+(i+1)%28,(j+1)*28+i) for j in range(4) for i in range(28)],teal); cyl_((nx,ny,.16),.125,.01,dark)
def crumple(x,y,z,r,m=paper):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=r,location=(x,y,z)); o=bpy.context.object
    for v in o.data.vertices: v.co*=R.uniform(.78,1.12)
    o.data.materials.append(m); GR[g_].append(o)
for k in range(9): a=k*2.4; crumple(nx+.075*math.cos(a)*(k%3)/2,ny+.075*math.sin(a)*(k%3)/2,.27+.035*(k//3),.050)
crumple(nx-.33,ny-.12,.045,.043); crumple(nx+.27,ny-.27,.043,.040)
# the note, pulled open again on top of the bin
sheet(lambda u,v:(-.115+.23*u,-.085+.17*v,.012*math.sin(u*9+v*4)*(.4+abs(u-.5))+.010*math.sin(v*12)),18,14,paper,at(nx-.01,ny-.04,.425,-.15)@Rot(.42,4,"X"))
for k in range(4): turned(cube_((0,0,0),(.080-.02*(k==3),.0035,.001),dark,0),at(nx-.01,ny-.04,.425,-.15)@Rot(.42,4,"X")@T_((-.012*(k==3),.052-k*.032,.019)))
# hooks with towels on the right-hand wall
for k,y in enumerate((1.05,.45,-.15)):
    cyl_((X1-.05,y,1.62),.012,.08,brass,(1,0,0)); sheet(lambda u,v:(X1-.055-.030*math.sin(u*9+1)*(.3+v*.7)-.03,y-(.05+.11*min(1,v*2.2))+2*(.05+.11*min(1,v*2.2))*u,1.63-.72*v),26,16,(towel,teal,towel)[k])
cube_((X1-.02,.45,1.62),(.02,.85,.05),oak2,.006)
# ---- in front: a kit bag with bats, pads, and a crate of balls
o=cyl_((3.55,-1.72,.20),.20,.95,navy,(1,.18,0)); 
for dx in(-.26,.26): ring((3.55+dx,-1.72+dx*.18,.20),.202,.010,cream,(1,.18,0))
for k in range(2): M=at(3.00+k*.02,-1.60-k*.13,.27,-.1+.2*k)@Rot(math.pi/2-.22,4,"Y"); turned(cube_((0,0,0),(.018,.052,.30),willow,.012),M); turned(cyl_((0,0,0),.016,.26,(red,blue)[k]),M@T_((0,0,-.42)))
def crate(M):
    P=lambda o,m:turned(o,M@m)
    for z in(.05,.13,.21):
        for sg in(-1,1): P(cube_((0,0,0),(.24,.010,.030),oak,.003),T_((0,sg*.17,z))); P(cube_((0,0,0),(.010,.17,.030),oak,.003),T_((sg*.24,0,z)))
    P(cube_((0,0,0),(.235,.165,.008),oak2,0),T_((0,0,.02)))
    for k in range(26): x,y=(k%6-2.5)*.074+R.uniform(-.006,.006),(k//6%4-1.5)*.076+R.uniform(-.006,.006); P(ball_((0,0,0),.036,leather if k%5 else white),T_((x,y,.19+.05*(k>=24)+R.uniform(0,.03))))
crate(at(-3.35,-1.75,0,.3)); ball_((-2.85,-1.52,.036),.036,leather); ball_((-2.74,-1.83,.036),.036,leather)
# ---- light
def pt(loc,p,col,r=.06): q=D.lights.new("p","POINT");q.energy=p;q.color=lin(col)[:3];q.shadow_soft_size=r;o=D.objects.new("p",q);bpy.context.collection.objects.link(o);o.location=loc
for i in range(6): pt((L0+(i+.5)*W,YF+.0,1.62),3.2,"ffcf90",.10)
area((-1.6,.2,2.9),(-1.6,.2,0),1.6,84,"ffd9a4"); area((2.0,.2,2.9),(2.0,.2,0),1.6,84,"ffd9a4"); area((-4.0,.5,2.8),(-3.7,.9,0),1.0,42,"ffe2bc"); area((4.3,.4,2.8),(4.1,1.2,.3),1.0,46,"ffe2bc")
area((0,-4.4,4.2),(0,.6,.7),6,170,"a9bfe6"); area((0,1.7,2.5),(0,-1.5,0),2.6,46,"b9d4ff")
bpy.context.view_layer.update()
if job=="look":
    cx=float(A_[5]); z_=A_[6:]; cam(*((eval(z_[0]),eval(z_[1]),42) if z_ else ((cx,-7.0,3.7),(cx,.6,1.05),38))); render(f"dre{A_[5]}.png",int(A_[2]),int(A_[3]),int(A_[4])); os._exit(0)
exec(T[T.index("def join(k):"):].replace("tbake_","dbake_"))
