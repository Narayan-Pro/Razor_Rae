from sdf import *
EYE=(.055,-.112,.012); ER=.041
def mix(a,b,t): return a+(b-a)*t[...,None]
BASE=dict(neck=1,ear=1,eye=("16303a","2b6f7d","63b1b4"),skin="e3a684",flush="d17f66",nose_c="cf7560",arm="dfa283",lip="b9604f",t=0,arm_w=0,leg_w=0,belly=0,head=(1.13,)*3,jaw=1,nose=1,brow=1,beard="full",hair=None,hc=("2e1a11","7a4a2e"),bc=("2e1a11","7a4a2e"),base="4a2c1e",kit="f4f1e7",sleeve=None,G="12523f",Y="d99a26",pants="f1eee4",stain=1,gear=())
CF=dict(BASE)
CHARS={"rae":{},
"skip":dict(skin="9c6545",flush="93543b",nose_c="8d4d38",arm="98623f",lip="8a4a3c",eye=("2a130a","5a3018","7d4a26"),t=.022,arm_w=.007,leg_w=.008,head=(1.24,1.16,1.10),jaw=1.1,nose=1.08,beard="none",hair="crop",hc=("0d0b0b","77736f"),bc=("0d0b0b","2b2522"),base="1a1412",kit="f0b51c",sleeve="1d2c5e",G="1d2c5e",Y="ffffff",pants="f0b51c",stain=0,gear=("cap","pads","gloves")),
"boomer":dict(skin="e9ae8e",flush="d2705a",nose_c="cc5f4c",arm="e2a083",lip="b85f50",t=.030,arm_w=.022,leg_w=.016,belly=.10,head=(1.27,1.18,1.12),jaw=1.2,nose=1.2,brow=1.15,beard="stache",hair="mullet",hc=("8a3410","d9803a"),bc=("8a3410","d9803a"),base="a04c1e",kit="d8412f",sleeve="ffffff",G="4a1220",Y="ffd35a",pants="d8412f",stain=0,gear=("bat",)),
"chase":dict(skin="c98e66",flush="c4704f",nose_c="bb6e50",arm="c48a62",lip="b04a48",eye=("2c1408","6b3a18","96602c"),t=-.012,arm_w=-.007,leg_w=-.006,head=(1.15,1.10,1.02),jaw=.84,nose=.80,brow=.50,neck=.74,ear=.8,beard="none",hair="plait",hc=("0c0807","35211a"),bc=("0c0807","2a1a14"),base="1c110d",kit="5c35a6",sleeve=None,G="ff8a3c",Y="ffffff",pants="5c35a6",stain=0,gear=("pads","bat","lash")),
}
def use(n): CF.clear(); CF.update(BASE); CF.update(CHARS[n])
C=lambda h: v(*[((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else 0 for i in(0,2,4)])
def headbase(p):
    d=ell(p,(0,.018,.052),(.136,.157,.146))
    d=U(d,ell(p,(0,-.028,-.07),(.108*CF["jaw"],.108,.105)),.07)
    d=U(d,ell(p,(0,-.088,-.148),(.05,.045,.034)),.05)
    return d
MC=[None]
def gap(x,z): return np.maximum(z-(-.090+4.5*x*x),(-.131+15*x*x)-z)*.75
def beard(p):
    if CF['beard']=='none': return np.zeros(p.shape[:-1],F)
    b=beard0(p)
    if CF['beard']=='stache': ax,z=np.abs(p[...,0]),p[...,2]; b=b*np.maximum(ss(-.092,-.084,z-.25*ax)*ss(.082,.074,ax),ss(.040,.046,ax)*ss(.079,.072,ax)*ss(-.168,-.158,z))*ss(-.045,-.055,z)*(p[...,1]<-.05)
    return b
def hairm(p):
    ax,y,z=np.abs(p[...,0]),p[...,1],p[...,2]; l=np.interp(y,[-.16,-.11,-.055,-.01,.04,.12,.17],[.118,.112,.05,.035,.005,-.075,-.095]).astype(F)+.02*np.exp(-((ax-.07)/.025)**2)*(y<-.08); return ss(-.002,.012,z-l)
def beard0(p):
    ax,y,z=np.abs(p[...,0]),p[...,1],p[...,2]
    top=np.interp(ax,[0,.012,.035,.056,.078,.098,.114],[-.062,-.060,-.065,-.077,-.072,-.045,.05]).astype(F)
    m=ss(.005,-.005,z-top)*ss(.03,.012,y)*ss(.121,.112,ax+np.maximum(y,0)*.25)*ss(-.008,.010,z-np.minimum(-.198+(y+.11)*.85,-.08))
    if MC[0]=="grin": return m*np.where(y<-.05,ss(.006,.0105,gap(p[...,0],z)),1)
    dm=seg2(p[...,0],z,MC[0]); return m*np.where(y<-.05,ss(.0085,.0135,dm*np.where(z<np.interp(p[...,0],[a for a,_ in MC[0]],[b for _,b in MC[0]]),.8,1.25)),1)
def smile(mood):
    if mood=="grin": return curve((-.053,-.083),(0,-.125),(.055,-.077))
    if mood=="oh": return curve((-.016,-.1),(0,-.103),(.016,-.1))
    if mood=="calm": return curve((-.055,-.078),(0,-.120),(.055,-.078))
    if mood=="fierce": return curve((-.043,-.086),(.004,-.122),(.052,-.074))
    return curve((-.044,-.097),(.008,-.115),(.055,-.081))
def head(mood="smirk"):
    M=smile(mood); MC[0]="grin" if mood=="grin" else M; lid={"calm":(.013,.013),"fierce":(.026,.024),"smirk":(.019,.017),"grin":(.018,.020),"oh":(.030,.030),"focus":(.009,.009)}[mood]
    def f(p):
        x,y,z=p[...,0],p[...,1],p[...,2]; ax=np.abs(x); q=np.stack([ax,y,z],-1)
        d=headbase(p)
        d=U(d,cone(p,(0,.03,-.08),(0,.022,-.285),.060*CF["neck"],.064*CF["neck"]),.04)
        d=U(d,ell(q,(.071,-.09,-.042),(.043,.04,.034)),.035)
        d=U(d,cone(q,(.02,-.128,.052),(.085,-.098,.055),.02,.016),.03)
        d=S(d,sph(q,(EYE[0],-.16,EYE[2]),.031),.03)
        k=CF["nose"]; nose=cone(p,(0,-.133,.035),(.002,-.150-.038*k,-.034),.014*k,.025*k); nose=U(nose,sph(q,(.021*k,-.150-.013*k,-.04),.0155*k),.012)
        d=U(d,nose,.018)
        d=S(d,ell(q,(.011*k,-.150-.031*k,-.036-.023*k),(.006,.009,.006)),.006)
        e=CF["ear"]; ear=ell(q,(.143+.003*e,.022,-.006),(.017*e,.034*e,.05*e)); ear=U(ear,sph(q,(.138,.01,-.045*e),.016*e),.02)
        ear=S(ear,ell(q,(.143+.020*e,.01,.0),(.012*e,.02*e,.032*e)),.012); d=U(d,ear,.014)
        front=ss(-.055,-.085,y)
        dm=seg2(x,z,M)
        d=d-(0 if mood=="grin" else 1)*front*.007*np.exp(-((dm-.010)/.008)**2)*ss(.052,.03,np.abs(x-.004))
        if mood=="grin":
            g=gap(x,z); d=d-front*.0055*np.exp(-((g-.005)/.0055)**2); d=S(d,np.maximum(np.maximum(g,y+.05),-(headbase(p)+.034)),.005)
        elif mood=="oh": d=d+front*.02*ss(.018,.006,np.hypot(x,(z+.103)*.9))
        else: d=d+front*.0085*np.exp(-(dm/.0042)**2)-(CF['beard']=='none')*front*.004*np.exp(-((dm-.011)/.007)**2)
        fold=np.minimum(seg2(x,z,curve((.034,-.052),(.062,-.062),(.071,-.092))),seg2(x,z,curve((-.032,-.052),(-.054,-.064),(-.059,-.094))))
        d=d+front*(.0010 if CF['neck']<1 else .0035)*np.exp(-(fold/.006)**2)
        B=beard(p); d=d-B*.0022
        for s,l in((-1,lid[0]),(1,lid[1])):
            e=p-v(s*EYE[0],EYE[1],EYE[2]); r=ln(e)
            up=np.maximum(r-(ER+.0055),l+s*e[...,0]*(-.10 if mood!="oh" else .1)-e[...,2]); lo=np.maximum(r-(ER+.004),e[...,2]+(.022 if mood!="grin" else .017)-e[...,0]**2*3)
            d=np.maximum(d,-(r-ER-.0008)); d=U(d,U(up,lo,.004),.006)
        return d
    def col(p):
        x,y,z=p.T; ax=np.abs(x); c=np.tile(C(CF["skin"]),(len(p),1))
        c=mix(c,C(CF["flush"]),.75*np.exp(-((ax-.078)**2+(z+.035)**2)/.0014)*(y<-.03))
        c=mix(c,C(CF["nose_c"]),.75*np.exp(-(x**2+(z+.036)**2)/.0008)*(y<-.15)); c=mix(c,C(CF["nose_c"]),.6*ss(.137,.15,ax))
        zinc=(np.maximum(np.abs(z+.027+.1*(ax-.07))/.0095,np.abs(ax-.083)/.027)+.16*noise(p,260,8)); c=mix(c,C("8f7468"),.30*ss(.10,.14,z+.12*y)*ss(-.16,-.08,y)) if not CF['hair'] else mix(c,C(CF['base']),.9*hairm(p))
        c=mix(c,C(CF["base"]),ss(.25,.8,beard(p))*.86*ss(.055,-.02,z)); RB=ss(.35,.7,beard(p))
        dm=seg2(x,z,M); lip=np.exp(-(dm/.0095)**2)*(y<-.07)*ss(.056,.04,np.abs(x-.004)); lip=np.exp(-((gap(x,z)-.003)/.006)**2)*(y<-.07) if mood=="grin" else lip; c=mix(c,C(CF["lip"]),.75*lip)
        if mood=="grin": c=mix(c,C("5a1518"),((headbase(p)<-.004)&(gap(x,z)<.004)&(y<-.05)&(y>-.2)).astype(F))
        elif mood=="oh": c=mix(c,C("4d1218"),((headbase(p)<-.0025)&(y<-.05)&(np.hypot(x/2.5,z+.1)<.028)&(z<-.06)).astype(F))
        return np.c_[c,.42+.45*RB]
    return mesh(f,(-.18,-.23,-.33),(.18,.19,.21),.0017,col)
def teeth():
    def f(p):
        x,z=p[...,0],p[...,2]; h=headbase(p); g=np.abs(np.mod(x+.0065,.013)-.0065); e=z-(-.0865+4.5*x*x); d=np.maximum(np.abs(h+.013-.0012*ss(.0025,0,g)*-1)-.005,np.maximum(e-.004,-e-.0165-.0012*ss(.004,0,g)*-1)); d=np.maximum(d,p[...,1]+.05)*.8
        t=ell(p,(0,-.088,-.128),(.034,.036,.014)); return np.minimum(d,t)
    return mesh(f,(-.075,-.16,-.15),(.075,-.04,-.05),.0014,lambda p:np.where((p[:,2]<-.108+4.5*p[:,0]**2)[:,None],C("b5483f"),C("f8f4e8")))
def bandd(p):
    d=headbase(p); s=p[...,2]-.124+.15*(p[...,1]+.14)
    return I(np.abs(d-.003)-.0065,np.abs(s)-.0265,.010)
def band(): return mesh(bandd,(-.17,-.17,.03),(.17,.21,.18),.002)
def tails(sway=0):
    def f(p):
        d=ell(p,(0,.187,.083),(.02,.016,.022))
        for a in((( .008,.19,.08),(.04+sway*.3,.215+sway*.5,.015+sway*.45),(.05+sway*.7,.215+sway*1.3,-.07+sway*1.2)),((-.008,.19,.08),(-.03+sway*.2,.225+sway*.5,.02+sway*.3),(-.035+sway*.4,.24+sway*1.2,-.045+sway*.8))):
            q=p.copy(); 
            for i in range(2):
                n=8
                A,B=v(*a[i]),v(*a[i+1]); s=np.clip(((p-A)@(B-A))/((B-A)@(B-A)),0,1); e=p-A-s[...,None]*(B-A)
                w=.013+.008*(s+i)/2; d=U(d,np.sqrt((e[...,0]/w)**2+(e[...,1]/.0055)**2+(e[...,2]/.012)**2)*.0055-.0055,.008)
        return d
    m=.2*abs(sway)*4
    return mesh(f,(-.12-m*.5,.13,-.12),(.12+m*.5,.29+m,.13+m),.0025)
def brows(mood="smirk"):
    r={"calm":((.056,.063),(.056,.063)),"fierce":((.062,.072),(.063,.075)),"smirk":((.050,.056),(.058,.068)),"grin":((.060,.069),(.060,.069)),"oh":((.068,.077),(.068,.077)),"focus":((.040,.058),(.040,.058))}[mood]
    def f(p):
        d=np.full(p.shape[:-1],9,F)
        for s,(zi,zm) in zip((-1,1),r):
            P=[(.02*s,-.158,zi),(.045*s,-.158,zm-.002),(.072*s,-.142,zm),(.097*s,-.112,zm-.014)]; R=[x*CF['brow'] for x in(.0065,.0082,.007,.003)]
            for i in range(3): d=U(d,cone(p,P[i],P[i+1],R[i],R[i+1]),.008)
        return d+.0006*noise(p,420,2)
    return mesh(f,(-.12,-.19,.02),(.12,-.08,.13),.0017)

# ---- body, posed by joints ----
def rotq(p,c,R): return (p-c)@R.astype(F)
def torso(p,J):
    q=rotq(p,J["chest"],J["Rc"]); h=rotq(p,J["pelvis"],J["Rp"]); w=(J["chest"]*.42+J["pelvis"]*.58)
    d=ell(q,(0,0,0),(.2,.132,.2)); d=U(d,cone(np.stack([np.abs(q[...,0]),q[...,1],q[...,2]],-1),(.03,.012,.15),(.185,.006,.125),.08,.068),.06)
    d=U(d,ell(rotq(p,w,(J["Rc"]+J["Rp"])/2),(0,0,0),(.158,.112,.15)),.09); d=U(d,ell(h,(0,0,0),(.166,.122,.11)),.08); b=CF['belly']; d=U(d,ell(rotq(p,w,(J['Rc']+J['Rp'])/2),(0,-b*.75,-.01),(.15+b*.7,.10+b*1.1,.15+b*.3)),.08) if b else d; return d-CF['t'],q,h
def vneck(q): return (np.abs(q[...,0])-(q[...,2]-.0)*.40)/1.077    # <0 inside the V
def vest(J):
    A=[J["shR"],J["shL"]]
    def parts(p):
        d,q,h=torso(p,J); arm=np.minimum(*[cone(p,J["sh"+s]+(J["el"+s]-J["sh"+s])*.10,J["el"+s],.079,.074) for s in"RL"]); return d-.016,q,h,arm
    def f(p):
        d,q,h,arm=parts(p); fold=.0035*noise(p*v(1,1,2.2),26,11)*ss(.0,-.2,q[...,2]); d=d+fold
        vn=np.where(q[...,1]<.0,vneck(q),9); d=I(d,-vn+.0,.012); d=S(d,cone(q,(0,.03,.14),(0,.0,.4),.088,.11),.012)
        d=S(d,arm-.004,.016); hem=-h[...,2]-.075; d=I(d,hem,.014)
        d=d-.004*ss(-.042,-.034,-h[...,2]*-1*-1-.0+0)*0
        return d
    def col(p):
        d,q,h,arm=parts(p); c=np.tile(C("efe6cf"),(len(p),1)); G,Y=C(CF["G"]),C("e2a62b")
        e=np.where(q[...,1]<.02,vneck(q),9); e=np.minimum(np.maximum(e,0),np.abs(sph(q,(0,.02,.2),.10))+ (q[...,1]<.02)*9)
        for t in(e,h[...,2]+.075):
            t=t+0; c=mix(c,G,ss(.0115,.0145,t)*ss(.0315,.0285,t)); c=mix(c,Y,ss(.0335,.0365,t)*ss(.0445,.0415,t))
        t=arm-.004; c=mix(c,G,ss(.0135,.0105,t))
        return np.c_[c,np.arctan2(q[...,0],-q[...,1]*1.35)]
    lo=np.minimum(J["chest"],J["pelvis"])-v(.33,.3,.32); hi=np.maximum(J["chest"],J["pelvis"])+v(.33,.3,.32)
    return mesh(f,lo,hi,.0028,col)
def shirt(J):
    def f(p):
        d,q,h=torso(p,J); d=np.maximum(d,-h[...,2]-.06)
        for s in"RL":
            S0,E=J["sh"+s],J["el"+s]; W=J["wr"+s]; m=E+(W-E)*.10; a=E+(S0-E)*.02
            arm=U(cone(p,S0,E,.071,.06),cone(p,E,m,.061,.06),.03)+.0035*noise(p,34,7); d=U(d,arm,.035)
            ax=(W-E)/np.linalg.norm(W-E); t=(p-m)@ax; rr=ln(p-m-t[...,None]*ax); cuff=np.maximum(np.abs(rr-.052)-.013,np.abs(t)-.022); d=U(d,cuff-.004,.008)
            d=np.maximum(d,-np.maximum(rr-.045,-(t+.0)))
        # collar
        r=np.hypot(q[...,0]*.98,q[...,1]-.012-.12*(q[...,2]-.2)); z=q[...,2]
        flare=.094+.35*np.maximum(.225-z,0); th=np.arctan2(np.abs(q[...,0]),-(q[...,1]-.012)); low=.175-.05*np.exp(-((th-.55)/.35)**2)
        col=np.maximum(np.maximum(np.abs(r-flare)-.0035,np.maximum(z-.232-.012*np.cos(th)*-1,low-z)),(.42+(z-.15)*.5)-th)*.6-.002
        d=S(d,cone(q,(0,.0,.19),(0,-.0,.4),.075,.095),.01); d=S(d,np.where(q[...,1]<0,np.maximum((np.abs(q[...,0])-(z-.075)*.33),-(z-.07)),9)*.8,.006) if True else d
        return np.minimum(d,col)
    P=np.stack([J[k] for k in("shR","shL","elR","elL","chest","pelvis")]); m={"chest":.27}
    return mesh(f,P.min(0)-v(.13,.16,.13),P.max(0)+v(.13,.16,.17),.0045,lambda p:np.tile(C("fbfaf5"),(len(p),1)))
def pants(J):
    def f(p):
        h=rotq(p,J["pelvis"],J["Rp"]); d=ell(h,(0,.004,-.015),(.158,.122,.12))
        for s in"RL":
            H,K,A=J["hp"+s],J["kn"+s],J["an"+s]; A2=A+(K-A)*.02
            n=noise(p*v(1.5,1,1),24,5); l=U(cone(p,H,K,.099,.080),cone(p,K,A2,.080,.074),.05)
            t=np.clip(1-ln(p-A)/.28,0,1); kn=np.clip(1-ln(p-K)/.16,0,1); l=l+n*(.0018+.0045*t+.004*kn)
            ax=(A-K)/np.linalg.norm(A-K); l=I(l,(p-A)@ax-.03,.012); d=U(d,l,.045)
        return d
    def col(p):
        c=np.tile(C("f3eee0"),(len(p),1)); H,K=J["hpR"],J["knR"]; m=H+(K-H)*.42+J["Rp"]@v(-.045,-.085,0); r=ln((p-m)*v(1.15,.6,.62)); c=mix(c,C("a8453c"),.62*ss(.075,.02,r+.012*noise(p,60,3)))
        return c
    P=np.stack([J[k] for k in("hpR","hpL","knR","knL","anR","anL","pelvis")]); return mesh(f,P.min(0)-v(.2,.2,.1),P.max(0)+v(.2,.2,.14),.0048,col)
def forearm(J,s):
    E,W=J["el"+s],J["wr"+s]; m=E+(W-E)*.3
    f=lambda p:U(cone(p,E,m,.044,.047),cone(p,m,W,.047,.0285),.03)
    return mesh(f,np.minimum(E,W)-.08,np.maximum(E,W)+.08,.004)
def shoe():
    def f(p):
        x,y,z=p[...,0],p[...,1],p[...,2]; w=.052+.012*np.exp(-((y+.12)/.06)**2)
        up=U(ell(p,(0,-.09,.03),(.057,.105,.052)),ell(p,(0,.045,.045),(.047,.062,.06)),.05); up=U(up,cone(p,(0,.03,.07),(0,.035,.12),.05,.047),.03); up=S(up,cone(p,(0,.035,.125),(0,.035,.2),.036,.045),.008)
        up=np.maximum(up,.012-z); up=up-.003*(np.abs(np.sin((y+.03)*105))>.75)*(np.abs(x)<.026)*(y>-.13)*(y<-.015)
        sole=np.maximum(U(ell(p*v(1,1,0),(0,-.1,0),(.064,.105,1)),ell(p*v(1,1,0),(0,.04,0),(.054,.075,1)),.07),np.abs(z-.012)-.016)-.003
        return np.minimum(up,sole)
    def col(p):
        x,y,z=p.T; c=np.tile(C("f6f6f2"),(len(p),1)); c=mix(c,C(CF["G"]),((z<.033)&(z>.004)).astype(F)); st=np.abs(((y+.02)*.8+z*.9)%.034-.017)<.0065
        c=mix(c,C(CF["G"]),(st&(np.abs(x)>.035)&(y>-.09)&(y<.02)&(z>.04)&(z<.085)).astype(F)); return c
    return mesh(f,(-.09,-.23,-.02),(.09,.14,.15),.0025,col)
GRIP={"ball":([(28,42,34),(24,44,34),(52,62,44),(66,66,46)],[(.055,-.03,.045),(.052,-.066,.07),(.036,-.088,.098)],[-3,3,0,0]),
"relax":([(12,20,14),(18,26,18),(24,30,20),(28,34,22)],[(.058,-.016,.045),(.066,-.03,.078),(.064,-.04,.105)],[2,0,-2,-5]),
"fist":([(78,88,50),(80,90,50),(82,90,50),(84,90,50)],[(.05,-.035,.045),(.036,-.062,.07),(.008,-.071,.082)],[0,0,0,0]),
"open":([(4,8,6),(2,6,5),(4,8,6),(8,12,8)],[(.068,-.008,.04),(.092,-.012,.062),(.108,-.016,.088)],[9,2,-5,-13]),
"point":([(3,5,4),(78,88,50),(82,90,50),(84,90,50)],[(.05,-.035,.045),(.036,-.062,.07),(.012,-.071,.08)],[0,0,0,0])}
def hand(g):
    cur,th,sp=GRIP[g]
    def f(p):
        d=box(p,(0,0,.052),(.041,.0175,.046),.016); d=U(d,cone(p,(0,0,-.03),(0,0,.03),.026,.027),.03); d=U(d,ell(p,(.026,-.010,.035),(.019,.016,.032)),.02)
        for i,(x,L,r) in enumerate(((.031,.088,.0135),(.0105,.097,.014),(-.0105,.09,.0135),(-.031,.072,.012))):
            a=0; P=v(x,0,.092); f0=None; s=np.radians(sp[i])
            for k,(c,l) in enumerate(zip(cur[i],(.45,.31,.24))):
                a+=np.radians(c); D=v(np.sin(s),-np.sin(a)*np.cos(s),np.cos(a)*np.cos(s)); Q=P+D*L*l*1.05; t=cone(p,P,Q,r-.001*k,r-.001*(k+1)); f0=t if f0 is None else U(f0,t,.006); P=Q
            d=U(d,f0,.009)
        T=[(.028,-.004,.018)]+th; t=None
        for a,b,ra,rb in zip(T[:-1],T[1:],(.02,.0165,.0145),(.0165,.0145,.0125)): c=cone(p,a,b,ra,rb); t=c if t is None else U(t,c,.008)
        return U(d,t,.012)
    def col(p): c=np.tile(C(CF["skin"]),(len(p),1)); return np.c_[mix(c,C(CF["flush"]),.35*np.clip(noise(p,45,6),0,1)),np.full(len(p),.45)]
    return mesh(f,(-.075,-.13,-.05),(.13,.05,.23),.002,col)

def armm(J,s):
    S0,E,W=J["sh"+s],J["el"+s],J["wr"+s]; m=E+(W-E)*.28; b=S0+(E-S0)*.55; n=np.cross(E-S0,W-E); f=np.cross(n,E-S0); f=f/(np.linalg.norm(f)+1e-6)
    def g(p):
        d=U(cone(p,S0,b,.060,.053),cone(p,b,E,.053,.041),.03); d=U(d,ell(p,b+f*.014,(.043,.043,.043)),.05); d=U(d,U(cone(p,E,m,.042,.0475),cone(p,m,W,.0475,.0285),.03),.035); return U(d,sph(p,E-f*.012,.036),.03)-CF['arm_w']*np.clip(1.15-ln(p-S0)/np.linalg.norm(W-S0),0.15,1)
    P=np.stack([S0,E,W]); return mesh(g,P.min(0)-.1,P.max(0)+.1,.004,lambda p:np.c_[mix(np.tile(C(CF["arm"]),(len(p),1)),C(CF["flush"]),.3*np.clip(noise(p,22,6),0,1)),np.full(len(p),.45)])
SL=.70
def sleeve(p,J,s,g=0):
    S0,E=J["sh"+s],J["el"+s]; e=S0+(E-S0)*SL; return cone(p,S0,e,.080+g+CF['arm_w'],.090+g+CF['arm_w']),(p-e)@((E-S0)/np.linalg.norm(E-S0))
def shirt0(J):   # closed, slightly loose shell; openings are cut later
    def f(p):
        d,q,h=torso(p,J); d=d-.013
        for s in "RL":
            a,t=sleeve(p,J,s); d=U(d,np.maximum(a,t),.04)
        return I(d,-h[...,2]-.03,.004)
    P=np.stack([J[k] for k in("shR","shL","elR","elL","chest","pelvis")]); return mesh(f,P.min(0)-v(.2,.22,.2),P.max(0)+v(.2,.22,.2),.007)
def pants0(J):
    def f(p):
        h=rotq(p,J["pelvis"],J["Rp"]); d=ell(h,(0,.006,-.015),(.172,.137,.135))-CF['t']
        for s in"RL":
            H,K,A=J["hp"+s],J["kn"+s],J["an"+s]; l=U(cone(p,H,K,.106,.083),cone(p,K,A,.083,.071),.05)-CF['leg_w']; l=np.maximum(l,(p-A)@((A-K)/np.linalg.norm(A-K))-.045); d=U(d,l,.04)
        return I(d,h[...,2]-.03,.004)
    P=np.stack([J[k] for k in("hpR","hpL","knR","knL","anR","anL","pelvis")]); return mesh(f,P.min(0)-v(.22,.22,.15),P.max(0)+v(.22,.22,.18),.007)
def bodycol(J):
    def f(p):
        d,q,h=torso(p,J); d=U(d,cone(q,(0,.0,.15),(0,-.005,.3),.07,.068),.03)
        for s in"RL": d=np.minimum(d,U(cone(p,J["hp"+s],J["kn"+s],.088,.062),cone(p,J["kn"+s],J["an"+s],.062,.045),.04)-CF['leg_w'])
        for s in"RL": d=np.minimum(d,cone(p,J["sh"+s],J["el"+s],.066+CF["arm_w"],.056+CF["arm_w"]))
        return d
    P=np.stack(list(J[k] for k in J if J[k].ndim==1)); return mesh(f,P.min(0)-.25,P.max(0)+.1,.013)
def waistband(J):
    def f(p):
        d,q,h=torso(p,J); a=np.arctan2(h[...,0],-h[...,1]*1.3); return I(np.abs(d-.016-.0016*np.sin(a*46))-.006,np.abs(h[...,2]-.010)-.021,.008)
    c=J["pelvis"]; return mesh(f,c-.26,c+.26,.0032,lambda p:np.tile(C(CF["pants"]),(len(p),1)))
def collar(J):
    def f(p):
        t,q,h=torso(p,J); x,y,z=q[...,0],q[...,1]-.010-.10*(q[...,2]-.2),q[...,2]; r=np.hypot(x*.98,y); th=np.arctan2(np.abs(x),-y)
        rout=.118+.036*np.exp(-((th-.50)/.20)**2)+.006*np.cos(th); lift=.024+.030*ss(.115,.082,r); gap=(.20+(.27-z)*1.5)-th
        leaf=np.maximum(np.maximum(np.abs(t-lift)-.003,(r-rout)*.8),np.maximum(np.maximum(gap*.09,.079-r),(.186-.036*np.exp(-((th-.50)/.24)**2)-z)*.8))
        stand=np.maximum(np.maximum(np.abs(r-.0805)-.003,np.maximum(z-.268,.18-z)),(.16-th)*.09); return np.maximum(U(leaf,stand,.012),z-.272)-.0012
    def col(p):
        q=rotq(p,J["chest"],J["Rc"]); return np.tile(C(CF["kit"]),(len(p),1))
    c=J["chest"]+J["Rc"]@v(0,0,.2); return mesh(f,c-v(.2,.2,.14),c+v(.2,.2,.14),.0026,col)
def shirtcol(p,J):
    d,q,h=torso(p,J); c=np.tile(C(CF["kit"]),(len(p),1)); G,Y=C(CF["G"]),C(CF["Y"]); x,y,z=q.T; fr=y<-.02
    for s in"RL":
        a,t=sleeve(p,J,s); on=(a<.02); c=mix(c,C(CF['sleeve'] or CF['kit']),ss(.018,.014,a)*(t<.02)); c=mix(c,G,ss(-.021,-.018,t)*ss(-.006,-.009,t)*on); c=mix(c,Y,ss(-.029,-.026,t)*ss(-.0225,-.0245,t)*on)
        sx=-1 if s=="R" else 1; pip=np.abs(a-.016); c=mix(c,G,ss(.0034,.0014,pip)*(t<-.06))
    plc=(np.abs(x)<.0165)&(z>.035)&fr; ln_=np.minimum(np.abs(np.abs(x)-.0165),np.where(np.abs(x)<.0165,np.abs(z-.035),9)); c=mix(c,(C(CF["kit"])*.75),ss(.0022,.0008,ln_)*fr*(z>.034))
    op=(np.abs(x)-(z-.125)*.20); c=mix(c,G,ss(.0015,-.0015,op)*fr*(z>.125)); return c
def pantscol(p,J):
    h=rotq(p,J["pelvis"],J["Rp"]); c=np.tile(C(CF["pants"]),(len(p),1)); H,K=J["hpR"],J["knR"]; m=H+(K-H)*.42+J["Rp"]@v(-.045,-.1,0); r=ln((p-m)*v(1.15,.6,.62)); c=mix(c,C("a8453c"),.5*CF['stain']*ss(.08,.015,r+.014*noise(p,60,3)))
    for s in"RL":
        H,K,A=J["hp"+s],J["kn"+s],J["an"+s]; o=(J["Rp"]@v(-1 if s=="R" else 1,0,0)); up=ln(p-H)<ln(p-A); B=np.where(up[:,None],H,A); a,b=(K-H),(A-K); w=np.where(up[:,None],a/np.linalg.norm(a),b/np.linalg.norm(b)); e=p-K; e=e-(e*w).sum(1)[:,None]*w; e=e/np.maximum(ln(e),1e-6)[:,None]; fwd=np.cross(w,np.tile(o,(len(p),1))); c=mix(c,C(CF["G"]),ss(.045,.028,np.abs((e*fwd).sum(1)))*((e@o)>0)*(h[:,2]<-.02)*((p-J["hp"+("L" if s=="R" else "R")])@o>.05))
    return c

def cap():
    def f(p):
        x,y,z=p[...,0],p[...,1],p[...,2]; h=headbase(p*v(.97,.97,.95)); e=z-.088+.12*(y+.14); d=np.maximum(np.abs(h-.010)-.005,-e)
        zb=.094-2.6*x*x+.30*(y+.14); br=np.maximum(np.maximum(np.abs(z-zb)-.0045,(np.hypot(x/.108,(y+.13)/.125)-1)*.1),np.maximum(y+.10,-h+.006)); d=U(d,br*.8,.006); return U(d,ell(p,(0,.018,.222),(.012,.012,.007)),.004)
    def col(p):
        x,y,z=p.T; c=np.tile(C(CF["G"]),(len(p),1)); a=np.arctan2(x,-(y-.018)); return mix(c,C(CF["kit"]),((z>.105)*(np.abs(a)<.62)*(headbase(p)>.0)*(z<.20)).astype(F)*0+ss(.010,.007,np.abs(z-.094+.12*(y+.14)))*(y>-.09))
    return mesh(f,(-.18,-.29,.03),(.18,.21,.25),.0022,col)
def plait(sway=0):
    P=[]; 
    for i in range(15):
        u=i/14; K=np.array([(0,.172,.06),(.07,.165,-.02),(.128,.085,-.115),(.150,-.02,-.185),(.140,-.118,-.27),(.118,-.150,-.38)]); P.append(tuple(np.interp(u*5,range(6),np.convolve(np.pad(K[:,i_],1,mode='edge'),[.2,.6,.2],'valid')) for i_ in range(3)))
    def f(p):
        d=ell(p,(0,.172,.05),(.034,.03,.034))
        for i in range(1,15):
            w=.033*(1-.45*i/14); o=(1 if i%2 else -1)*w*.26; a=P[i]; b=P[i-1]; d=U(d,cone(p,(b[0]-o,b[1],b[2]),(a[0]+o,a[1],a[2]),w*.80,w*.80),.004)
        a=P[-1]; return U(d,cone(p,a,(a[0]-.01,a[1]-.004,a[2]-.06),.014,.003),.006)
    def col(p): a=np.array(P[-1]); b=np.array(P[0]); c=np.tile(C("20130e"),(len(p),1)); return mix(c,C(CF["G"]),np.maximum(ss(.019,.016,ln(p-a)),0*p[:,0]))
    return mesh(f,(-.08,-.22,-.50),(.22,.25,.12),.003,col)
def lash(mood):
    def f(p):
        d=np.full(p.shape[:-1],9,F)
        for s_ in(-1,1):
            Q=[]
            for a in np.linspace(-1.15,1.25,9): r=ER+.0062; zl=(.024 if mood=='fierce' else .0135)+.10*r*np.sin(a)*(-1)*0+.004*max(a,0); Q.append((s_*(EYE[0]+np.sqrt(r*r-zl*zl)*np.sin(a)+(.006 if a>1.2 else 0)),EYE[1]-np.sqrt(r*r-zl*zl)*np.cos(a),EYE[2]+zl+(.007 if a>1.2 else 0)))
            for i in range(8): d=U(d,cone(p,Q[i],Q[i+1],.0016+.0024*(i/8),.0016+.0024*((i+1)/8)*(i<7)),.002)
        return d
    return mesh(f,(-.13,-.18,0),(.13,-.06,.06),.0013)
def pads(J,feet):
    L=[]
    for i,s_ in enumerate("RL"):
        K,A=J["kn"+s_],J["an"+s_]; ax=(A-K)/np.linalg.norm(A-K); fw=feet[i]@v(0,-1,0); fw=fw-(fw@ax)*ax; fw/=np.linalg.norm(fw); L.append((K,A,ax,fw,np.cross(ax,fw),float(np.linalg.norm(A-K))))
    def one(p,Q):
        K,A,ax,fw,sd,n=Q; e=p-K; l=e@ax; w=e@fw; u=e@sd; return l,w,u,n
    def f(p):
        d=np.full(p.shape[:-1],9,F)
        for Q in L:
            l,w,u,n=one(p,Q); ws=.104+CF["leg_w"]-4.2*u*u+.0065*np.abs(np.cos(u*72))*(l>.05)+.010*np.abs(np.cos((l+.10)*42))*(l<.05)-.10*np.maximum(-l-.02,0)
            b=np.maximum(np.maximum(np.abs(w-ws)-.017,np.abs(u)-.083),np.maximum(-l-.135,l-n+.045)); d=np.minimum(d,b*.75-.004)
            for h in(.02,.17,.29): pass
        return d
    def col(p):
        c=np.tile(C("f5f4ee"),(len(p),1))
        for Q in L:
            l,w,u,n=one(p,Q); on=(ln(p-Q[0]-l[:,None]*Q[2])<.2)*(l>-.2)*(l<n+.05)*(np.abs(u)<.2); c=mix(c,C(CF["G"]),ss(.028,.024,np.abs(l-.02)*1.)*on*(w>.06)); c=mix(c,C(CF["kit"]),(w<.055)*on*1.)
        return c
    P=np.stack([J[k] for k in("knR","knL","anR","anL")]); return mesh(f,P.min(0)-.24,P.max(0)+.24,.0045,col)
def glove(g):
    cur,th,sp=GRIP[g]; V,T,c=hand(g)   # bounds reference only
    def f(p):
        q=p*v(1,1,1); d=np.full(p.shape[:-1],9,F)
        for i,(x,Lg,r) in enumerate(((.036,.090,.019),(.012,.099,.0195),(-.013,.094,.019),(-.037,.078,.018))):
            a=0;P=v(x,0,.088);s_=np.radians(sp[i]);f0=None
            for k,(cc,l) in enumerate(zip(cur[i],(.45,.31,.24))):
                a+=np.radians(cc);D=v(np.sin(s_),-np.sin(a)*np.cos(s_),np.cos(a)*np.cos(s_));Q=P+D*Lg*l;t=cone(p,P,Q,r,r-.001);f0=t if f0 is None else U(f0,t,.004);P=Q
            d=U(d,f0,.006)
        d=U(d,box(p,(0,0,.048),(.056,.027,.055),.022),.012); T_=[(.03,-.004,.018)]+th; t=None
        for a,b in zip(T_[:-1],T_[1:]): cc=cone(p,a,b,.0205,.0195); t=cc if t is None else U(t,cc,.006)
        d=U(d,t,.012); r=np.hypot(p[...,0]/1.12,p[...,1]); cuff=np.maximum(np.abs(r-.047-.12*np.maximum(-p[...,2],0))-.006,np.abs(p[...,2]+.045)-.05)-.002; return U(d,cuff,.01)
    def col(p):
        c=np.tile(C(CF["kit"]),(len(p),1)); x,y,z=p.T; c=mix(c,C(CF["G"]),((z<-.0)|((y<-.012)&(z<.10))).astype(F)); c=mix(c,C("f5f4ee"),(np.abs(z+.002)<.006).astype(F)); return c
    return mesh(f,(-.1,-.15,-.11),(.16,.07,.24),.0024,col)
def bat():
    def f(p):
        x,y,z=p[...,0],p[...,1],p[...,2]; ax=np.abs(x); sw=.030*np.exp(-((z+.40)/.13)**2); w=.054*ss(.03,-.05,z)+.016*ss(-.05,.03,z)
        bl=np.maximum(np.maximum(ax-w,np.maximum(z-.02,-(z+.60)+9*x*x)),np.maximum(-(y+.014),y-(.016+sw-ax*.42)))*.8-.002
        hd=cone(p,(0,.0,-.06),(0,.0,.275),.0165,.0165); return U(bl,hd,.02)
    def col(p):
        x,y,z=p.T; c=np.tile(C("dcb77c"),(len(p),1)); c=mix(c,C("c99c5c"),.35*ss(-.2,.8,np.sin(x*420+noise(p*v(1,1,.1),40,2)))); fr=(y<-.004)
        c=mix(c,C(CF["kit"]),((z>-.27)&(z<-.10)&fr).astype(F)); c=mix(c,C(CF["Y"]),((np.abs(z+.185-.5*x)<.022)&fr).astype(F)); return mix(c,C(CF["G"]) if CF["G"]!="4a1220" else C("20262b"),(z>.035).astype(F))
    return mesh(f,(-.075,-.05,-.62),(.075,.07,.31),.0024,col)
