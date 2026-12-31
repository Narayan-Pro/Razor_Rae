"""Writes the music of The Stolen Trophy, plays it with the FluidR3 sounds (MIT licence) and saves loops that repeat without a gap.
   python score.py <work folder> <folder in src>     needs fluidsynth, ffmpeg and the packages mido and numpy"""
import sys,random,subprocess,os,mido,numpy as np
WORK,OUT=sys.argv[1],sys.argv[2]; SF="/usr/share/sounds/sf2/FluidR3_GM.sf2"; RATE=44100
PIANO,VIBES,BELLS,PIZZ,HARP,TIMP,STRINGS,TREM,CELLO,BASS,HORN,TRUMPET,CLAR,BASSOON,FLUTE,CHOIR,CELESTA=0,11,14,45,46,47,48,44,42,43,60,56,71,70,73,52,8
class Piece:
    def __init__(s,name,bpm,bars,parts,swing=0):
        """parts: name -> (program, volume 0-127, pan 0-127, reverb)"""
        s.name,s.bpm,s.beats,s.parts,s.swing=name,bpm,bars*4,parts,swing; s.ev=[]; s.r=random.Random(name); s.ch={p:(9 if p=="drums" else [c for c in range(16) if c!=9][i]) for i,p in enumerate(parts)}
    def n(s,part,at,long,pitch,vel=70):
        """at and long in beats. pitch is a number or a list of them."""
        if s.swing and abs(at%1-.5)<.01: at+=s.swing
        for p in pitch if isinstance(pitch,(list,tuple)) else [pitch]: s.ev.append((at+s.r.uniform(0,.014),long,s.ch[part],p,max(1,min(127,int(vel+s.r.uniform(-5,5))))))
    def tune(s,part,at,notes,vel=70,up=0,tie=.95):
        """notes: (pitch or None, beats)"""
        for p,d in notes:
            if p is not None: s.n(part,at,d*tie,[q+up for q in p] if isinstance(p,(list,tuple)) else p+up,vel)
            at+=d
        return at
    def save(s,loud=-19):
        T=480; m=mido.MidiFile(ticks_per_beat=T); t=mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage("set_tempo",tempo=mido.bpm2tempo(s.bpm))); q=[]
        for p,(prog,vol,pan,rev) in s.parts.items():
            c=s.ch[p]; q+=[(0,0,mido.Message("program_change",channel=c,program=prog))]+[(0,0,mido.Message("control_change",channel=c,control=k,value=v)) for k,v in((7,vol),(10,pan),(91,rev))]
        for turn in range(3):   # three times over, so that the middle one starts with the end of the last still ringing
            for at,long,c,p,v in s.ev: a=(at+turn*s.beats)*T; q+=[(int(a),2,mido.Message("note_on",channel=c,note=p,velocity=v)),(int(a+long*T),1,mido.Message("note_off",channel=c,note=p))]
        now=0
        for a,_,e in sorted(q,key=lambda x:x[:2]): t.append(e.copy(time=a-now)); now=a
        f=f"{WORK}/{s.name}"; m.save(f+".mid"); subprocess.run(["fluidsynth","-ni","-q","-g","0.6","-r",str(RATE),"-o","synth.reverb.room-size=0.75","-o","synth.reverb.level=0.7","-o","synth.polyphony=512","-F",f+".wav",SF,f+".mid"],check=True,capture_output=True)
        a=np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error","-i",f+".wav","-f","f32le","-ac","2","-ar",str(RATE),"-"],capture_output=True,check=True).stdout,np.float32).reshape(-1,2); L=s.beats*60/s.bpm
        a=a[int((L-.2)*RATE):int((2*L+.4)*RATE)].copy(); g=np.sqrt((a**2).mean()); a*=10**(loud/20)/g; top=np.abs(a).max(); a=np.where(np.abs(a)>.7,np.sign(a)*(.7+.28*np.tanh((np.abs(a)-.7)/.28)),a)
        # the last bit turns into the first bit again, so that there is no click where the loop joins
        k,z,w=round(L*RATE),int((L+.04)*RATE),int(.04*RATE); fade=np.linspace(0,1,w)[:,None]; back=a[z-k:len(a)-k].copy(); a[z:z+w]=a[z:z+w]*(1-fade)+back[:w]*fade; a[z+w:]=back[w:]
        o=f"{OUT}/{s.name}.mp3"; subprocess.run(["ffmpeg","-loglevel","error","-y","-f","f32le","-ar",str(RATE),"-ac","2","-i","-","-codec:a","libmp3lame","-b:a","72k","-ar","32000",o],input=a.astype("float32").tobytes(),check=True)
        print(s.name,"loop",round(L,4),"s  peak",round(float(top),2),os.path.getsize(o)//1024,"KB")
# D minor all the way through, until the last piece turns it into D major. Everybody shares the same five notes: D F E A, G
Dm,Bb,F,C,Gm,A7,Em7b5=[50,57,62,65],[46,53,58,62],[41,48,57,60],[48,55,60,64],[43,50,58,62],[45,52,55,61],[40,46,50,55]

def story():
    """The opening pictures: something precious, on a quiet night."""
    p=Piece("story",76,16,{"strings":(STRINGS,78,64,90),"harp":(HARP,88,40,90),"piano":(PIANO,92,74,80),"cello":(CELLO,84,88,80),"bass":(BASS,80,64,60),"bells":(CELESTA,64,30,100)})
    for i,c in enumerate([Dm,Bb,F,C,Gm,Dm,Em7b5,A7, Dm,Bb,Gm,A7,Bb,C,Dm,A7]):
        b=i*4; p.n("strings",b,4.1,[x+12 for x in c[1:]],46+(i%8)*2); p.n("bass",b,3.8,c[0]-12 if c[0]>45 else c[0],62)
        up=[c[0]+12,c[1]+12,c[2]+12,c[3]+12,c[2]+24,c[3]+12,c[2]+12,c[1]+12]
        for k,x in enumerate(up): p.n("harp",b+k/2,1.2,x,52+(8 if k==0 else 0))
    p.tune("piano",0,[(74,1.5),(77,.5),(76,1),(81,1),(79,2),(77,1),(74,1),(72,3),(69,1),(76,2),(74,1),(72,1),(74,1.5),(77,.5),(79,1),(82,1),(81,3),(77,1),(76,2),(74,1),(70,1),(73,3),(None,1)],76)
    p.tune("cello",32,[(50,3),(53,1),(58,2),(57,1),(53,1),(55,2),(58,2),(57,4),(62,2),(58,2),(60,2),(64,2),(62,4),(61,3),(None,1)],80)
    p.tune("bells",32,[(None,2),(86,.5),(89,.5),(88,1),(None,4),(None,2),(86,.5),(82,.5),(79,1),(None,4),(None,2),(89,.5),(86,.5),(82,1),(None,4),(None,2),(93,.5),(89,.5),(86,1)],58)
    p.save(-20)

def search():
    """Tiptoeing round the museum."""
    p=Piece("search",108,20,{"bass":(PIZZ,104,60,50),"low":(BASS,74,60,40),"vibes":(VIBES,82,88,80),"clar":(CLAR,78,42,70),"piano":(PIANO,66,78,60),"strings":(TREM,46,64,90),"drums":(0,64,64,40)},swing=.13)
    walk={"D":[38,41,45,44],"G":[43,46,50,49],"A":[45,49,52,40],"B":[46,45,43,41],"E":[40,43,46,45]}
    line=list("DDGDBAD"+"D"+"GGDDBEAA"+"DBAD")
    for i,k in enumerate(line):
        b=i*4
        for j,x in enumerate(walk[k]): p.n("bass",b+j,.5,x,84 if j%2==0 else 70); (j%2==0) and p.n("low",b+j,.9,x,50)
        for j in(1,3): p.n("drums",b+j,.2,37,44)
        for j in(0,1,1.5,2,3,3.5): p.n("drums",b+j,.1,42,26 if j%1 else 36)
        top={"D":[65,69,74],"G":[65,70,74],"A":[64,67,73],"B":[65,68,74],"E":[62,67,70]}[k]
        if i%2: p.n("piano",b+1.5,.3,top,44); p.n("piano",b+3,.3,top,38)
    riff=[(74,.5),(None,.5),(77,.5),(76,.5),(None,.5),(74,.5),(None,1)]
    p.tune("vibes",0,riff,66,tie=1.6); p.tune("vibes",4,[(None,1),(69,.5),(68,.5),(69,2)],58,tie=1.4); p.tune("vibes",8,[(x+5 if x else x,d) for x,d in riff],66,tie=1.6); p.tune("vibes",12,[(None,1),(74,.5),(73,.5),(74,2)],58,tie=1.4)
    p.tune("vibes",16,[(77,.5),(None,.5),(74,.5),(70,.5),(73,.5),(None,.5),(76,1),(79,1),(76,.5),(73,.5),(74,2)],64,tie=1.4)
    p.tune("clar",32,[(67,1.5),(70,.5),(69,.5),(67,.5),(None,1),(62,1),(None,1),(65,.5),(64,.5),(62,1),(None,4),(62,1.5),(65,.5),(64,.5),(62,.5),(None,1),(57,2),(None,2)],68)
    p.tune("clar",48,[(58,1),(62,1),(65,1),(68,1),(67,1.5),(65,.5),(62,2),(61,3),(None,1),(64,1),(67,1),(70,1),(73,1)],70)
    for b,c in((32,[55,62,67]),(48,[58,62,68]),(56,[57,61,67]),(60,[57,64,70])): p.n("strings",b,4 if b>50 else 7.8,c,42)
    p.tune("vibes",64,riff,66,tie=1.6); p.tune("vibes",68,[(None,1),(77,.5),(74,.5),(73,2)],60,tie=1.4); p.tune("vibes",72,[(76,.5),(None,.5),(73,.5),(69,.5),(74,2)],60,tie=1.4)
    p.save(-21)

def below():
    """Under the stands, and up in the rooms where nobody should be."""
    p=Piece("below",84,16,{"strings":(TREM,58,64,100),"cello":(CELLO,82,50,80),"bassoon":(BASSOON,84,84,70),"harp":(HARP,76,36,90),"bass":(PIZZ,92,64,60),"choir":(CHOIR,36,64,110),"drums":(0,58,64,80)})
    for i,(c,t) in enumerate([(38,[57,62,65]),(38,[57,62,65]),(46,[58,62,65]),(45,[57,61,64]),(38,[57,62,65]),(43,[58,62,67]),(40,[58,62,64]),(45,[57,61,67])]*2):
        b=i*4; p.n("strings",b,4,t,40); p.n("bass",b,1,c,74); p.n("bass",b+2.5,.5,c+7,50); p.n("bass",b+3,.5,c+12 if i%2 else c,56)
        for k,x in enumerate([t[0]+12,t[1]+12,t[2]+12,t[1]+12]): p.n("harp",b+.5+k*.5+(2 if i%2 else 0),1,x,44)
        i%4==3 and p.n("drums",b+3,1,41,34); i%2==0 and p.n("drums",b,.5,76,24); 
        if i>=8: p.n("choir",b,4,[t[0],t[2]],50)
    p.tune("bassoon",0,[(50,1.5),(53,.5),(52,1),(50,1),(None,1),(57,1),(56,1),(57,1),(58,1.5),(57,.5),(53,1),(50,1),(49,3),(None,1)],74); p.tune("bassoon",16,[(50,1.5),(53,.5),(57,1),(62,1),(58,1.5),(57,.5),(55,1),(53,1),(52,2),(50,1),(46,1),(49,3),(None,1)],76)
    p.tune("cello",32,[(62,3),(60,.5),(58,.5),(57,3),(None,1),(53,2),(58,2),(57,2),(55,1),(52,1),(53,3),(55,1),(58,3),(57,1),(55,2),(52,2),(57,3),(None,1)],78)
    p.save(-21)

def question():
    """Face to face with somebody who is hiding something."""
    p=Piece("question",96,16,{"low":(STRINGS,86,64,50),"bass":(BASS,86,64,40),"piano":(PIANO,82,78,80),"high":(STRINGS,42,40,100),"pizz":(PIZZ,72,90,60),"timp":(TIMP,72,64,80),"drums":(0,52,64,50)})
    for i,(r,t) in enumerate([(38,[74,77]),(38,[74,76]),(36,[72,76]),(34,[70,74]),(38,[74,77]),(41,[72,77]),(40,[70,76]),(33,[73,79])]*2):
        b=i*4
        for k in range(8): x=[0,0,12,0,0,10 if r not in(33,40) else 9,0,7][k]; p.n("low",b+k/2,.32,r+12+(x if x!=12 else 0),62 if k%4==0 else 46)
        p.n("bass",b,1.6,r,70); p.n("bass",b+2.5,.5,r,54)
        for k in range(4): p.n("drums",b+k,.1,76 if k%2==0 else 77,26)
        i%2==0 and p.n("high",b,8,t,40); i%4==0 and p.n("timp",b,1,38,58); i%8==7 and [p.n("timp",b+2+k/4,.25,33,30+k*5) for k in range(8)]
        if i%4 in(0,2): p.n("piano",b,3,[r+24,r+36],62); p.n("piano",b+3,.8,r+39 if r!=36 else 75,46); p.n("piano",b+3.5,1,r+38 if r!=36 else 74,44)
        if i>=8:
            for k in(1.5,3.5): p.n("pizz",b+k,.3,t,52)
    p.save(-21)

def proud():
    """The cup is back, and the final can start."""
    p=Piece("proud",112,16,{"strings":(STRINGS,90,64,80),"horn":(HORN,92,44,80),"trumpet":(TRUMPET,84,84,80),"low":(CELLO,86,64,60),"bass":(BASS,92,64,50),"timp":(TIMP,92,64,80),"harp":(HARP,70,30,80),"drums":(0,76,64,70)})
    D,G,A,B_,E_=[50,57,62,66],[43,55,62,67],[45,57,61,64],[47,54,62,66],[40,55,59,64]
    for i,c in enumerate([D,D,G,A,B_,G,E_,A, D,D,G,A,B_,G,A,D]):
        b=i*4; p.n("strings",b,3.9,[x+12 for x in c[1:]],66); p.n("bass",b,1.8,c[0]-12 if c[0]>45 else c[0],78); p.n("bass",b+2,1.8,c[0],66); [p.n("low",b+k/2,.4,c[0] if k%2==0 else c[1],58) for k in range(8)]
        for k,x in enumerate([c[1],c[2],c[3],c[2]+12]*2): p.n("harp",b+k/2,1,x+12,50)
        p.n("timp",b,.9,38 if c is not A else 45,70); i%2 and [p.n("timp",b+3+k/3,.3,45,48+k*8) for k in range(3)]
        for k in(0,1,1.5,2,3,3.5): p.n("drums",b+k,.1,38,34 if k%1 else 42)
        i%8==0 and p.n("drums",b,3,49,72)
    tune=[(62,1),(69,1.5),(66,.5),(62,1),(64,.5),(66,.5),(69,3),(71,1.5),(69,.5),(67,1),(64,1),(69,3),(None,1),(74,1.5),(73,.5),(71,1),(66,1),(67,1.5),(71,.5),(74,2),(71,1),(67,1),(64,1),(67,1),(69,4)]
    p.tune("horn",0,tune,82); p.tune("trumpet",32,tune[:18],80,12-12); p.tune("horn",32,tune[:18],70,-12)
    p.tune("trumpet",56,[(73,1),(69,.5),(73,.5),(76,1),(73,1),(74,3.5),(None,.5)],88); p.tune("horn",56,[(64,1),(61,1),(64,1),(67,1),([62,66],3.5),(None,.5)],82)
    p.save(-18)
if __name__=="__main__":
    for f in(story,search,below,question,proud): f()
