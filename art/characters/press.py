# Builds the press box high above the ground and works out its light, with the tools and paints of tunnel.py.
T=open("tunnel.py").read(); cut=lambda a,b:T[T.index(a):T.index(b)]
exec(T[:T.index("# ---- floor")]+cut("def boxes(","def bricks(")+cut("hole=[","bricks(X0").replace("hole=","_h="))
X0,X1,Y0,Y1,HT=-5.0,5.0,-2.6,2.0,2.95
carpet=mat("carpet","2b3a4d",.98,bump=("noise",240,.004)); carpet2=mat("carpet2","33465c",.98,bump=("noise",240,.004)); rug_=mat("rugp","7c3a2c",.98,bump=("noise",200,.004)); rugb=mat("rugb","d8b982",.98)
wall=mat("wallp","c9bfa6",.8,bump=("noise",40,.002)); oak=mat("oakp","8c5c33",.45,bump=("noise",10,.002)); oak2=mat("oakp2","5d3a20",.5,bump=("noise",10,.002)); foam=mat("foam","2a3036",.98); foam2=mat("foam2","363e46",.98); black=mat("blk","191b1e",.4); grey=mat("gry","4a5057",.45); chair=mat("chair","1f4d49",.75,bump=("noise",160,.002)); paper=mat("paper","f4efe0",.95); inkm=mat("inkm","38404a",.9); screen=mat("scr","11202c",.25,emit=.25); case=mat("case","2a2d31",.55); alu=mat("alu","b9bfc4",.3); foamin=mat("foamin","3b3f45",.98); lampm=mat("lampm","ffe2ae",.4,emit=7); redl=mat("redl","ff3a22",.4,emit=3); greenl=mat("greenl","63e08a",.4,emit=2.4); amber=mat("amberl","ffc04a",.4,emit=2.4); mug=mat("mug","b5432c",.3); coffee=mat("coffee","2b1509",.2); velvet=mat("velvet","6d1f2b",.9); leafm=mat("leafm","2f6b3a",.7); pot=mat("pot","b4643f",.8)
T_=Matrix.Translation; Rot=Matrix.Rotation
def surf(V,F,m,M=Matrix(),smooth=True):
    me=D.meshes.new("s"); me.from_pydata(V,[],F); me.update(); o=D.objects.new("s",me); bpy.context.collection.objects.link(o); me.materials.append(m); [setattr(p,"use_smooth",smooth) for p in me.polygons]; o.matrix_world=M; GR[g_].append(o); return o
def sheet(f,nu,nv,m,M=Matrix()):
    return surf([f(i/(nu-1),j/(nv-1)) for j in range(nv) for i in range(nu)],[(j*nu+i,j*nu+i+1,(j+1)*nu+i+1,(j+1)*nu+i) for j in range(nv-1) for i in range(nu-1)],m,M)
# ---- floor: carpet tiles and a long rug
G("floor")
plane_((0,(Y0+Y1)/2,0),X1-X0,Y1-Y0,carpet); q=.625; A=([],[])
for i in range(16):
    for j in range(8):
        y=Y1-.3125-j*q
        if y>Y0: A[(i+j)%2].append(((X0+.3125+i*q,y,.002),(.310,.310,.003),None))
boxes(A[0],carpet); boxes(A[1],carpet2)
cube_((-.2,.12,.010),(2.7,.60,.006),rug_,.004)
for y in(-.40,.64): cube_((-.2,y,.0165),(2.62,.014,.0012),rugb,0)
for x in(-2.80,2.40): cube_((x,.12,.0165),(.014,.53,.0012),rugb,0)
# ---- walls. The big window runs from -3.7 to 2.55, over the desk
G("walls"); W0,W1,S0,S1=-3.7,2.55,1.02,2.48
def back(a,b,z0,z1,m=wall): cube_(((a+b)/2,Y1+.06,(z0+z1)/2),((b-a)/2,.06,(z1-z0)/2),m,0)
back(X0-.1,W0,0,HT); back(W1,X1+.1,0,HT); back(W0,W1,0,S0); back(W0,W1,S1,HT)
# soft panels to keep the sound in
for x0,x1,z0,z1 in((-4.9,-3.86,1.12,2.62),(2.72,3.40,1.12,2.62)):
    n=max(1,round((x1-x0)/.34)); w=(x1-x0)/n
    for i in range(n):
        for j in range(4): cube_((x0+w*(i+.5),Y1-.022,z0+(z1-z0)/4*(j+.5)),(w/2-.008,.022,(z1-z0)/8-.008),(foam,foam2)[(i+j)%2],.008)
# oak panels below, and a rail
for a,b in((X0,3.42),(4.72,X1)): cube_(((a+b)/2,Y1-.008,.50),((b-a)/2,.010,.50),oak,0); cube_(((a+b)/2,Y1-.020,1.0),((b-a)/2,.022,.022),oak2,0); cube_(((a+b)/2,Y1-.018,.05),((b-a)/2,.022,.05),oak2,0)
for x in np.arange(X0+.31,3.4,.625): cube_((x,Y1-.022,.52),(.020,.008,.46),oak2,0)
# the frame, the bars and a deep sill
for z in(S0,S1): cube_(((W0+W1)/2,Y1+.01,z),((W1-W0)/2+.05,.075,.035),black,.004)
for x in(W0,-1.62,.47,W1): cube_((x,Y1+.01,(S0+S1)/2),(.032,.065,(S1-S0)/2),black,.004)
cube_((X0+.6,Y1-.06,2.72),(.0,.0,.0),black,0) if False else None
cube_(((W0+W1)/2,Y1-.03,2.70),(.62,.03,.105),black,.012)      # where "On air" goes
# left: the way down. The right wall has pictures
for y,h in((-2.0,.6),(1.5,.5)): cube_((X0-.05,y,HT/2),(.05,h,HT/2),wall,0)
cube_((X0-.05,-.2,2.56),(.05,1.2,.39),wall,0); cube_((X0-.03,-1.03,1.2),(.045,.37,1.2),wall,0); cube_((X0-.03,.63,1.2),(.045,.37,1.2),wall,0)
for y in(-.70,.30): cube_((X0+.02,y,1.06),(.05,.05,1.06),oak2,.006)
cube_((X0+.02,-.2,2.14),(.05,.55,.05),oak2,.006); cube_((X0+.0,-.2,1.05),(.02,.45,1.05),mat("doorp","1d5a52",.5),.004); cube_((X0+.02,-.2,1.55),(.012,.20,.30),black,.006); cube_((X0+.028,-.2,1.55),(.012,.17,.27),mat("stairl","a9bcd8",.5,emit=.8),0); cube_((X0+.04,.12,1.05),(.012,.03,.10),brass,.004); cyl_((X0+.06,.10,1.06),.011,.12,brass,(0,1,0))
cube_((X1+.05,-.3,HT/2),(.05,2.3,HT/2),wall,0); cube_((X1,-.3,.50),(.012,2.3,.50),oak,0); cube_((X1-.012,-.3,1.0),(.02,2.3,.022),oak2,0)
# the owner's private door: dark polished wood, brass, and a step with a red carpet
dx=4.07; dk=mat("doorow","4a2415",.25,bump=("noise",9,.002))
cube_((dx,Y1-.02,1.07),(.50,.03,1.07),oak2,.006); cube_((dx,Y1-.045,1.06),(.42,.02,1.03),dk,.006)
for z,h in((.55,.36),(1.52,.42)):
    for sx in(-1,1): cube_((dx+sx*.20,Y1-.068,z),(.150,.010,h),dk,.010); cube_((dx+sx*.20,Y1-.074,z),(.118,.010,h-.035),mat("doorow2","5d2f1b",.25),.008)
cube_((dx,Y1-.03,2.20),(.58,.045,.055),oak2,.010); cube_((dx-.34,Y1-.072,1.05),(.028,.008,.12),brass,.004); ball_((dx-.34,Y1-.115,1.05),.030,brass); cube_((dx,Y1-.03,2.42),(.44,.016,.105),brass,.006)
for sx in(-1,1): cyl_((dx+sx*.66,Y1-.06,1.86),.016,.10,brass,(0,1,0)); ball_((dx+sx*.66,Y1-.13,1.92),.052,lampm); cyl_((dx+sx*.66,Y1-.13,1.85),.032,.035,brass)
G("props"); cube_((dx,Y1-.30,.012),(.44,.24,.010),velvet,.004)
# ---- the desk under the window
DX0,DX1=-3.35,2.25; dm=(DX0+DX1)/2; dh=(DX1-DX0)/2; TOP=.78
cube_((dm,1.62,TOP-.022),(dh,.35,.022),oak,.008); cube_((dm,1.285,TOP-.022),(dh,.012,.026),oak2,.004); cube_((dm,1.90,.38),(dh-.04,.012,.36),black,0)
for x in(DX0+.05,-1.45,.45,DX1-.05): cube_((x,1.62,.38),(.025,.31,.37),oak2,.004)
def monitor(x,yaw,w=.33,h=.20):
    M=at(x,1.66,TOP,yaw); P=lambda o,m:turned(o,M@m)
    P(cyl_((0,0,0),.10,.014,black),T_((0,.03,.007))); P(cube_((0,0,0),(.022,.012,.10),black,.004),T_((0,.05,.10))); P(cube_((0,0,0),(w,.018,h),black,.008),T_((0,.01,.13+h))); P(cube_((0,0,0),(w-.012,.004,h-.012),screen,0),T_((0,-.011,.13+h)))
monitor(-2.45,.10); monitor(-1.70,-.02); monitor(1.35,-.10)
def mic(x,y,lean,tall=.34):
    cyl_((x,y,TOP+.012),.062,.024,black); a=[(x,y,TOP+.02)]+[(x+lean*(t**2)*.14,y-.10*t*t,TOP+.02+tall*math.sin(t*1.45)) for t in np.linspace(.1,1,14)]; tube(a,.0065,steel); p=Vector(a[-1]); d_=(p-Vector(a[-2])).normalized(); q=p+d_*.045; ball_(tuple(q),.034,foam,(1,1,1.25)); cyl_(tuple(p+d_*.008),.016,.03,red,tuple(d_)); return p
mic(-1.05,1.47,.4); mic(.10,1.47,-.4)
# the mixer: rows of faders and knobs
M=at(-.48,1.56,TOP+.045)@Rot(.13,4,"X"); P=lambda o,m:turned(o,M@m); P(cube_((0,0,0),(.33,.19,.030),grey,.008),T_((0,0,0))); P(cube_((0,0,0),(.315,.176,.004),black,.002),T_((0,0,.029)))
for i in range(10):
    x=-.27+i*.060; P(cube_((0,0,0),(.0025,.052,.001),alu,0),T_((x,-.10,.034))); P(cube_((0,0,0),(.013,.009,.009),(cream,red)[i%4==1],.002),T_((x,-.10+R.uniform(-.036,.036),.040)))
    for j in range(3): P(cyl_((0,0,0),.0095,.018,(cream,blue,yellow)[j]),T_((x,-.012+j*.040,.041)))
    P(cube_((0,0,0),(.008,.005,.002),(greenl,greenl,amber,greenl,redl)[i%5],0),T_((x,.145,.034)))
def leaf(x,y,yaw,n=7,z=.0): 
    M=at(x,y,TOP+.004+z,yaw)@Matrix.Diagonal((1.25,1.25,1,1)); turned(cube_((0,0,0),(.105,.148,.0022),paper,0),M); turned(cube_((0,0,0),(.074,.007,.0006),red if n==9 else inkm,0),M@T_((-.012,.118,.0028)))
    for k in range(n): turned(cube_((0,0,0),(.082-.03*(k%3==2),.0032,.0005),inkm,0),M@T_((-.012*(k%3==2)-.004,.086-k*.026,.0028)))
# the script, under its lamp
sx=.72; leaf(sx+.05,1.53,-.16,7); leaf(sx-.02,1.50,.06,9,.005); 
turned(cyl_((0,0,0),.0045,.14,blue,(1,0,0)),at(sx+.19,1.45,TOP+.008,1.1)@Rot(math.pi/2,4,'Y'))
lx=sx+.27; cyl_((lx,1.74,TOP+.010),.075,.020,brass); tube([(lx,1.74,TOP+.02),(lx+.01,1.76,TOP+.20),(lx-.03,1.72,TOP+.33),(lx-.10,1.64,TOP+.385)],.0075,brass); turned(surf([(r*math.cos(a),r*math.sin(a),z) for r,z in((.028,.05),(.075,-.035),(.068,-.035),(.022,.045)) for a in np.linspace(0,2*math.pi,28,endpoint=False)],[(j*28+i,j*28+(i+1)%28,(j+1)*28+(i+1)%28,(j+1)*28+i) for j in range(3) for i in range(28)],mat("shade","1d5a52",.4)),T_((lx-.13,1.60,TOP+.385))@Rot(.35,4,"X")@Rot(-.45,4,"Y")); ball_((lx-.128,1.595,TOP+.372),.026,lampm)
# the notepad with a torn page, between the two chairs
nx=-2.98; M=at(nx,1.50,TOP+.012,.12)@Matrix.Diagonal((1.3,1.3,1,1)); turned(cube_((0,0,0),(.085,.115,.011),paper,.002),M); turned(cube_((0,0,0),(.087,.013,.013),red,.002),M@T_((0,.106,.002)))
for k in range(6): turned(cube_((0,0,0),(.072,.0016,.0005),blue,0),M@T_((0,.060-k*.028,.0117)))
boxes([((-.075+k*.0126,.088+(.006 if k%2 else 0),.014),(.0055,.007,.0012),None) for k in range(13)],paper).matrix_world=M
for k in range(3): turned(cube_((0,0,0),(.050-.012*k,.0026,.0004),mat("dent","cfc7b2",.95),0),M@T_((-.008,.032-k*.028,.0121)))
turned(cyl_((0,0,0),.005,.145,black,(1,0,0)),at(nx+.17,1.47,TOP+.006,1.2)@Rot(math.pi/2,4,'Y')); turned(cyl_((0,0,0),.0052,.02,red,(1,0,0)),at(nx+.17,1.47,TOP+.006,1.2)@T_((.078,0,0))@Rot(math.pi/2,4,'Y'))
# mugs, a headset stand, a radio with an aerial
for x,y in((-1.36,1.42),(1.93,1.45)):
    surf([(x+r*math.cos(a),y+r*math.sin(a),TOP+z) for r,z in((.034,.0),(.040,.008),(.040,.092),(.035,.092),(.034,.07)) for a in np.linspace(0,2*math.pi,24,endpoint=False)],[(j*24+i,j*24+(i+1)%24,(j+1)*24+(i+1)%24,(j+1)*24+i) for j in range(4) for i in range(24)],mug); cyl_((x,y,TOP+.068),.034,.004,coffee); ring((x+.050,y,TOP+.048),.022,.0055,mug,(0,1,0))
cube_((1.93,1.76,TOP+.10),(.13,.045,.095),mat("radio","8a5a33",.4),.014); cube_((1.93,1.713,TOP+.095),(.112,.004,.076),cream,.004); cyl_((1.89,1.708,TOP+.095),.052,.004,black,(0,1,0)); 
for z in(.06,.13): cyl_((2.01,1.705,TOP+z),.016,.012,brass,(0,1,0))
tube([(2.03,1.77,TOP+.19),(2.12,1.78,TOP+.50)],.0025,steel)
# ---- two swivel chairs
def seat(x,y,yaw):
    M=at(x,y,0,yaw); P=lambda o,m:turned(o,M@m)
    for k in range(5): a=k*1.2566; P(cube_((0,0,0),(.13,.018,.014),black,.006),Rot(a,4,"Z")@T_((.14,0,.075))); P(ball_((0,0,0),.030,black),Rot(a,4,"Z")@T_((.265,0,.032)))
    P(cyl_((0,0,0),.024,.32,steel),T_((0,0,.24))); P(cube_((0,0,0),(.235,.225,.042),chair,.035),T_((0,0,.455))); P(cube_((0,0,0),(.205,.035,.25),chair,.034),T_((0,-.25,.80))@Rot(.12,4,"X")); P(cube_((0,0,0),(.028,.012,.16),black,.004),T_((0,-.245,.56)))
    for sg in(-1,1): P(cube_((0,0,0),(.022,.13,.014),black,.010),T_((sg*.265,-.02,.66))); P(cube_((0,0,0),(.012,.016,.11),black,.004),T_((sg*.265,-.04,.55)))
seat(-2.05,.92,.35); seat(-.42,.95,-.30)
# ---- the camera on its legs, looking out at the ground
cx,cy=3.02,1.18
for a in(.5,2.6,4.7): tube([(cx,cy,1.16),(cx+.33*math.cos(a),cy+.33*math.sin(a),.02)],.013,black); ball_((cx+.33*math.cos(a),cy+.33*math.sin(a),.018),.018,black)
cyl_((cx,cy,1.20),.034,.12,steel); M=at(cx,cy,1.36,.42)@Rot(-.12,4,"X"); P=lambda o,m:turned(o,M@m)
P(cube_((0,0,0),(.075,.18,.085),grey,.014),Matrix()); P(cyl_((0,0,0),.052,.20,black,(0,1,0)),T_((0,.27,.0))); P(cyl_((0,0,0),.060,.03,grey,(0,1,0)),T_((0,.37,0))); P(cube_((0,0,0),(.045,.05,.032),black,.008),T_((-.09,-.13,.06))); P(cube_((0,0,0),(.012,.11,.012),black,.005),T_((0,.0,.13))); [P(cube_((0,0,0),(.010,.010,.025),black,.003),T_((0,y,.105))) for y in(-.09,.09)]; P(ball_((0,0,0),.009,redl),T_((.04,-.183,.05))); tube([tuple(M@Vector(p)) for p in((.02,-.05,-.10),(.07,-.28,-.16),(.09,-.42,-.19))],.009,black)
# ---- the open camera case, with straw in it
kx,ky=1.15,-1.35; M=at(kx,ky,0,.12); P=lambda o,m:turned(o,M@m); w,l,h=.40,.29,.15
P(cube_((0,0,0),(w,l,.012),case,0),T_((0,0,.014)))
for sg in(-1,1): P(cube_((0,0,0),(w,.012,h),case,.004),T_((0,sg*l,h+.01))); P(cube_((0,0,0),(.012,l,h),case,.004),T_((sg*w,0,h+.01))); P(cube_((0,0,0),(w+.010,.016,.010),alu,.002),T_((0,sg*l,2*h+.01))); P(cube_((0,0,0),(.016,l+.010,.010),alu,.002),T_((sg*w,0,2*h+.01)))
for sx_ in(-1,1):
    for sy in(-1,1): P(ball_((0,0,0),.022,alu),T_((sx_*w,sy*l,2*h+.008)))
L=T_((0,l,2*h+.02))@Rot(-1.92,4,"X"); P(cube_((0,0,0),(w,l,.012),case,.004),L@T_((0,-l,.035*2))); [P(cube_((0,0,0),(w,.012,.035),case,.004),L@T_((0,-l+sg*l,.035))) for sg in(-1,1)]; [P(cube_((0,0,0),(.012,l,.035),case,.004),L@T_((sg*w,-l,.035))) for sg in(-1,1)]; P(cube_((0,0,0),(w-.02,l-.02,.010),foamin,.004),L@T_((0,-l,.058)))
# grey foam with a round hollow, and straw left behind
sheet(lambda u,v:((lambda a,r:(a,r))(0,0) and (0,0,0)) or ((u*2-1)*(w-.014),(v*2-1)*(l-.014),.235-.095*max(0,1-(math.hypot((u*2-1)*(w-.014)/.185,(v*2-1)*(l-.014)/.185))**4)),46,34,foamin,M)
S_=[]
for k in range(230):
    a=R.uniform(0,6.28); r=.19*math.sqrt(R.uniform(.35,1.6)); x,y=r*math.cos(a)*1.35,r*math.sin(a); 
    if abs(x)<w-.05 and abs(y)<l-.05: S_.append(((x,y,.245+R.uniform(-.004,.022)),(R.uniform(.022,.055),.0018,.0014),Rot(R.uniform(0,6.28),3,"Z")@Rot(R.uniform(-.3,.3),3,"Y")))
for k in range(34): S_.append(((R.uniform(-.75,.6),R.uniform(-.62,-.33),.012),(R.uniform(.025,.055),.0018,.0014),Rot(R.uniform(0,6.28),3,"Z")))
boxes(S_,straw).matrix_world=M
# ---- pictures and shelves
for y,w_,h_,m in((1.0,.34,.26,mat("p1","3f6b45",.8)),(.05,.34,.26,mat("p2","2d4f72",.8)),(-.9,.34,.26,mat("p3","8a4a2b",.8))): cube_((X1-.015,y,1.78),(.018,w_,h_),oak2,.006); cube_((X1-.030,y,1.78),(.010,w_-.035,h_-.035),cream,0); cube_((X1-.036,y,1.78),(.008,w_-.085,h_-.085),m,0); cube_((X1-.040,y,1.72),(.008,.028,.10),rugb,0)
cube_((4.62,-1.62,.33),(.26,.40,.33),oak,.008); cube_((4.62,-1.62,.675),(.29,.43,.018),oak2,.006)
cyl_((-4.55,1.52,.16),.17,.32,pot); 
for k in range(15):
    a=k*2.4; b=.25+.42*((k*7)%5)/5; H_=.62+.34*((k*3)%5)/5
    sheet(lambda u,v:(-4.55+math.cos(a)*b*v**1.6+math.cos(a+1.57)*(u-.5)*.085*math.sin(min(1,v*1.05)*math.pi)**.7,1.45+math.sin(a)*b*.55*v**1.6+math.sin(a+1.57)*(u-.5)*.085*math.sin(min(1,v*1.05)*math.pi)**.7,.30+H_*v-.32*v**3),4,12,leafm)
for k in range(4): cube_((4.55,-1.75+k*.055,.77),(.10,.022,.085+.012*(k%2)),(red,blue,green,cream)[k],.004)
# a coat stand with a scarf, and a case for headphones by the door
tx,ty=-4.45,-1.75; cyl_((tx,ty,.9),.018,1.8,oak2); [tube([(tx,ty,.10),(tx+.24*math.cos(a),ty+.24*math.sin(a),.015)],.016,oak2) for a in(.4,2.5,4.6)]; [tube([(tx,ty,1.70),(tx+.12*math.cos(a),ty+.12*math.sin(a),1.72),(tx+.15*math.cos(a),ty+.15*math.sin(a),1.80)],.010,oak2) for a in(.2,1.8,3.4,5)]
sheet(lambda u,v:(tx+.13+.045*math.sin(u*5)+(u-.5)*.13,ty-.13+.02*math.cos(u*7),1.76-.95*v),12,10,velvet)
# ---- light
def pt(loc,p,col,r=.06): q=D.lights.new("p","POINT");q.energy=p;q.color=lin(col)[:3];q.shadow_soft_size=r;o=D.objects.new("p",q);bpy.context.collection.objects.link(o);o.location=loc
for sx_ in(-1,1): pt((dx+sx_*.66,Y1-.24,1.92),9,"ffcf90")
pt((lx-.13,1.58,TOP+.33),11,"ffd49a",.03)
for x in(-2.45,-1.70,1.35): area((x,1.55,TOP+.35),(x,.4,.6),.45,5,"9fd0ff")
area((-2.4,.2,2.9),(-2.2,.4,0),1.7,82,"ffdcae"); area((1.4,.2,2.9),(1.2,.3,0),1.7,82,"ffdcae"); area((4.2,-.2,2.8),(4.1,.9,.3),1.0,34,"ffe0b4")
area((-.6,3.6,3.3),(-.5,.2,.6),4.2,300,"bcd2ff"); area((0,-4.4,4.2),(0,.6,.7),6,150,"a9bfe6")
bpy.context.view_layer.update()
if job=="look":
    cx=float(A_[5]); z_=A_[6:]; cam(*((eval(z_[0]),eval(z_[1]),42) if z_ else ((cx,-7.0,3.7),(cx,.6,1.05),38))); render(f"pre{A_[5]}.png",int(A_[2]),int(A_[3]),int(A_[4])); os._exit(0)
exec(T[T.index("def join(k):"):].replace("tbake_","pbake_"))
