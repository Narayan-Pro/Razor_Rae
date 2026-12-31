"""Tunes for the quick games on the chalk wall, made with the tools in score.py.
   python wall.py <work folder> <folder in src> [name]     needs the same things as score.py"""
import sys
from score import *
NYLON,STEEL,EPIANO,CLEAN,UPRIGHT,FINGER,SITAR,SHANAI,MARIMBA,KALIMBA,WHISTLE,PAD,TAIKO,ACCORDION=24,25,4,27,32,33,104,111,12,108,78,89,116,21
KICK,SNARE,CLAP,HAT,OPEN,SHAKER,TAMB,BONGO,BONGO2,RIM=36,38,39,42,46,70,54,60,61,37

def tea():
    """Tea stall: a slow afternoon, with a guitar, a flute and hand drums."""
    p=Piece("tea",88,16,{"guitar":(NYLON,96,50,60),"flute":(FLUTE,78,76,90),"bass":(UPRIGHT,92,64,40),"kalimba":(KALIMBA,70,92,80),"drums":(0,70,64,50)},swing=.08)
    G,Em,C,D,Am,Bm=[43,55,59,62,67],[40,55,59,64,67],[48,55,60,64,67],[50,57,62,66,69],[45,57,60,64,69],[47,54,59,62,66]
    line=[G,Em,C,D, G,Em,Am,D, C,Bm,Am,G, C,D,Em,D]
    for i,c in enumerate(line):
        b=i*4; root=c[0]-12 if c[0]>45 else c[0]
        for at,k in((0,1),(.5,3),(1,2),(1.5,4),(2,1),(2.5,3),(3,2),(3.5,3)): p.n("guitar",b+at,.9,c[k],62 if at%2==0 else 48)
        p.n("bass",b,1.4,root,74); p.n("bass",b+1.5,.4,root,48); p.n("bass",b+2,1.4,root+7,62); p.n("bass",b+3.5,.4,line[(i+1)%16][0]-(12 if line[(i+1)%16][0]>45 else 0)+(2 if i%2 else -2),44)
        for at,d,v in((0,BONGO2,58),(.75,BONGO,34),(1,BONGO,50),(1.5,BONGO2,32),(2,BONGO2,54),(2.5,BONGO,36),(3,BONGO,52),(3.5,BONGO,36)): p.n("drums",b+at,.2,d,v)
        for k in range(8): p.n("drums",b+k/2,.1,SHAKER,34 if k%2 else 24)
        if i%4==3: p.tune("kalimba",b+2,[(c[4]+12,.5),(c[3]+12,.5),(c[2]+12,1)],54,tie=1.5)
    p.tune("flute",0,[(None,.5),(74,.5),(76,.5),(79,1.5),(76,1),(74,1),(71,2),(None,1), (None,.5),(72,.5),(74,.5),(76,1.5),(74,1),(69,3),(None,1)],70)
    p.tune("flute",16,[(None,.5),(74,.5),(76,.5),(79,1.5),(81,1),(83,1.5),(81,.5),(79,1),(None,1),(None,.5),(76,.5),(74,.5),(72,1.5),(72,1),(69,2),(None,2)],72)
    p.tune("flute",32,[(76,1.5),(79,.5),(76,1),(72,1),(74,3),(None,1),(72,1.5),(76,.5),(72,1),(69,1),(71,3),(None,1)],74)
    p.tune("flute",48,[(76,1),(79,1),(84,1.5),(83,.5),(81,2),(78,1),(None,1),(79,1.5),(76,.5),(74,1),(71,1),(69,2.5),(None,1.5)],74)
    p.save(-20)

def gully():
    """Gully beat: a street party, with a sitar, a dhol and claps."""
    p=Piece("gully",104,16,{"sitar":(SITAR,118,48,60),"pipe":(SHANAI,72,80,80),"box":(ACCORDION,52,84,50),"bass":(FINGER,74,64,20),"dhol":(TAIKO,78,60,40),"drums":(0,84,64,40)})
    # D with a flat seventh, the colour of a folk song: D E F# G A B C
    roots=[38,38,36,38, 38,43,36,38, 43,43,38,38, 36,36,43,38]
    for i,r in enumerate(roots):
        b=i*4; third={38:66,36:64,43:59}[r]; chord={38:[62,66,69],36:[60,64,67],43:[59,62,67]}[r]
        # the chaal: a long, loping beat in swung eighths
        for at,q,v in((0,45,92),(.67,52,50),(1,52,62),(1.67,45,74),(2,52,62),(2.67,52,50),(3,45,80),(3.67,52,56)): p.n("dhol",b+at,.4,q,v)
        for at in(1,3): p.n("drums",b+at,.2,CLAP,66); p.n("drums",b+at,.2,TAMB,42)
        for k in range(4): p.n("drums",b+k,.1,HAT,38); p.n("drums",b+k+.67,.1,HAT,28)
        p.n("drums",b,.3,KICK,78); p.n("drums",b+1.67,.3,KICK,58); p.n("drums",b+3,.3,KICK,64)
        p.n("bass",b,.6,r,82); p.n("bass",b+1.67,.3,r,62); p.n("bass",b+2,.6,r+7,66); p.n("bass",b+3,.4,r+12,60); p.n("bass",b+3.67,.3,r+10 if r!=43 else r+7,54)
        for at in(.67,1.67,2.67,3.67): p.n("box",b+at,.25,chord,46)
        if i%4==3: [p.n("dhol",b+2+k/3,.25,52 if k%3 else 45,56+k*6) for k in range(6)]
    a=[(74,.67),(74,.33),(76,.67),(78,.33),(79,.67),(78,.33),(76,1)]; z=[(78,.67),(76,.33),(74,.67),(72,.33),(74,2)]
    p.tune("sitar",0,a+z,78); p.tune("sitar",8,[(76,.67),(76,.33),(79,.67),(76,.33),(72,.67),(76,.33),(79,1)]+z,78)
    p.tune("sitar",16,a+[(79,.67),(81,.33),(83,.67),(81,.33),(79,2)],80); p.tune("sitar",24,[(84,.67),(83,.33),(81,.67),(79,.33),(76,.67),(79,.33),(81,1)]+z,80)
    h=[(83,1),(81,.67),(79,.33),(83,.67),(81,.33),(79,1)]
    p.tune("pipe",32,h+[(83,.67),(84,.33),(83,.67),(81,.33),(79,2),(81,1),(79,.67),(78,.33),(81,.67),(79,.33),(78,1),(78,.67),(79,.33),(78,.67),(76,.33),(74,2)],76)
    p.tune("sitar",48,[(72,.67),(76,.33),(79,.67),(76,.33),(84,1),(79,1),(76,.67),(79,.33),(81,.67),(79,.33),(76,2),(79,.67),(83,.33),(81,.67),(79,.33),(78,.67),(76,.33),(79,1)]+z,82)
    p.save(-20)

def roof():
    """Rooftop: a lazy evening beat, with an electric piano."""
    p=Piece("roof",76,16,{"keys":(EPIANO,100,54,80),"lead":(VIBES,76,84,90),"bass":(FINGER,100,64,20),"pad":(PAD,40,64,100),"drums":(0,82,64,30)},swing=.12)
    # each chord: bass, then the notes above it
    F,E,D,G,C,A=(41,[60,64,67,69]),(40,[59,62,67,71]),(38,[60,65,69,72]),(43,[59,65,69,76]),(36,[59,64,67,74]),(45,[60,64,67,71])
    line=[F,E,D,G, F,E,D,C, F,G,E,A, D,G,C,G]
    for i,(r,c) in enumerate(line):
        b=i*4; p.n("keys",b,1.7,c,58); p.n("keys",b+1.75,.6,c[1:],40); p.n("keys",b+2.5,1.3,c,50); p.n("pad",b,4,c[:3],38)
        p.n("bass",b,1.4,r,80); p.n("bass",b+1.75,.3,r,52); p.n("bass",b+2.5,.9,r+7,66); p.n("bass",b+3.5,.4,line[(i+1)%16][0]+1 if i%2 else r+12,50)
        p.n("drums",b,.3,KICK,84); p.n("drums",b+1.75,.3,KICK,50); p.n("drums",b+2.5,.3,KICK,72)
        p.n("drums",b+1,.2,SNARE,56); p.n("drums",b+3,.2,SNARE,60); p.n("drums",b+3,.2,RIM,34); i%4==3 and p.n("drums",b+3.75,.2,SNARE,30)
        for k in range(8): p.n("drums",b+k/2,.1,HAT,42 if k%2==0 else 26)
        i%4==1 and p.n("drums",b+3.5,.4,OPEN,30)
    p.tune("lead",0,[(None,1),(76,.5),(79,.5),(81,1.5),(79,.5),(76,1),(74,1),(None,2),(None,1),(77,.5),(76,.5),(74,1.5),(72,.5),(71,2),(None,2)],62,tie=1.3)
    p.tune("lead",16,[(None,1),(76,.5),(79,.5),(84,1.5),(83,.5),(79,2),(None,2),(None,1),(81,.5),(79,.5),(77,1),(74,1),(76,3),(None,1)],62,tie=1.3)
    p.tune("lead",32,[(81,1),(84,1),(81,.5),(79,.5),(None,1),(83,1),(81,.5),(79,.5),(74,1),(None,1),(79,1.5),(76,.5),(74,1),(71,1),(76,3),(None,1)],64,tie=1.2)
    p.tune("lead",48,[(None,.5),(74,.5),(77,.5),(81,1.5),(79,1),(74,1.5),(76,.5),(74,1),(71,1),(74,1),(76,1),(79,2),(None,4)],64,tie=1.2)
    p.save(-20)

def match():
    """Match day: bright and quick, with a strummed guitar, a whistle and claps."""
    p=Piece("match",122,16,{"strum":(STEEL,84,42,40),"whistle":(WHISTLE,66,70,80),"marimba":(MARIMBA,84,90,60),"bass":(FINGER,98,64,20),"drums":(0,84,64,40)})
    C,G,Am,F,Dm=(36,[60,64,67,72]),(43,[59,62,67,71]),(45,[57,60,64,69]),(41,[57,60,65,69]),(38,[57,62,65,69])
    line=[C,G,Am,F, C,G,F,G, Am,F,C,G, Dm,F,G,G]
    for i,(r,c) in enumerate(line):
        b=i*4
        for at,v in((0,66),(1,58),(1.5,46),(2.5,50),(3,60),(3.5,46)):
            for k,x in enumerate(c if at%1==0 else c[::-1]): p.n("strum",b+at+k*.018,.42,x,v)
        p.n("bass",b,.9,r,84); p.n("bass",b+1.5,.4,r,66); p.n("bass",b+2,.9,r+7,72); p.n("bass",b+3,.4,r+12,64); p.n("bass",b+3.5,.4,r+7,58)
        for at in(0,2,2.5): p.n("drums",b+at,.2,KICK,78 if at!=2.5 else 56)
        for at in(1,3): p.n("drums",b+at,.2,CLAP,72); p.n("drums",b+at,.2,SNARE,40)
        for k in range(8): p.n("drums",b+k/2,.1,SHAKER,46 if k%2 else 32)
        if i%4==3: [p.n("drums",b+3+k/4,.1,CLAP,50+k*8) for k in(2,3)]
        if i<8:
            for at,k in((.5,1),(1,2),(2,3),(2.5,2),(3.5,1)): p.n("marimba",b+at,.4,c[k]+12,54)
    t=[(79,.5),(76,.5),(79,1),(84,1),(83,.5),(81,.5),(79,1.5),(74,.5),(79,1),(None,1)]
    p.tune("whistle",0,t+[(76,.5),(77,.5),(76,1),(72,1),(74,.5),(76,.5),(77,2),(None,2)],72); p.tune("whistle",16,t+[(81,.5),(79,.5),(77,1),(81,1),(79,.5),(77,.5),(79,2.5),(None,1.5)],72)
    p.tune("marimba",32,[(76,.5),(81,.5),(84,.5),(81,.5),(76,1),(81,1),(77,.5),(81,.5),(84,.5),(81,.5),(77,2),(76,.5),(79,.5),(84,.5),(79,.5),(76,1),(79,1),(74,.5),(79,.5),(83,.5),(79,.5),(74,2)],76)
    p.tune("whistle",48,[(77,1),(81,1),(86,1.5),(84,.5),(81,1),(77,1),(81,1),(84,1),(83,.5),(84,.5),(83,1),(79,2),(74,.5),(76,.5),(77,.5),(79,.5),(83,1),(None,1)],74)
    p.save(-20)

def soft_beat(p,b,i,hats=8,snare=RIM):
    """A quiet drum beat, for the tunes to think by."""
    p.n("drums",b,.3,KICK,78); p.n("drums",b+2.5,.3,KICK,62); i%2 and p.n("drums",b+1.75,.3,KICK,46)
    for at in(1,3): p.n("drums",b+at,.2,snare,54)
    for k in range(hats): p.n("drums",b+k*4/hats,.1,HAT,38 if k%2==0 else 24)

def over():
    """Last over: the pulse of the story's tune under the rooftop's electric piano."""
    p=Piece("over",88,16,{"low":(STRINGS,78,64,50),"keys":(EPIANO,100,50,80),"bass":(FINGER,96,64,20),"lead":(VIBES,72,86,90),"high":(STRINGS,38,40,100),"drums":(0,80,64,40)})
    D,B,F,C,G,A=(38,[60,65,69]),(34,[62,65,69]),(41,[60,64,69]),(36,[62,64,67]),(43,[58,62,65]),(33,[61,64,67])
    line=[D,D,B,C, D,F,G,A, B,C,D,D, G,B,C,A]
    for i,(r,c) in enumerate(line):
        b=i*4; fifth=r+7
        for k in range(8): p.n("low",b+k/2,.32,r+12,58 if k%4==0 else 42) if k not in(5,7) else p.n("low",b+k/2,.32,fifth+12,42)
        p.n("bass",b,1.6,r,76); p.n("bass",b+2.5,.8,r,58)
        p.n("keys",b,2.3,c,56); p.n("keys",b+2.5,1.2,c,42); i%2==0 and p.n("high",b,4,c[1:],36); soft_beat(p,b,i)
    p.tune("lead",0,[(None,1),(74,1),(77,1),(76,1),(74,3),(None,1),(None,1),(74,1),(77,1),(81,1),(79,3),(None,1)],58,tie=1.2)
    p.tune("lead",16,[(None,1),(81,1),(77,1),(74,1),(76,3),(None,1),(None,1),(74,1),(70,1),(74,1),(73,3),(None,1)],58,tie=1.2)
    p.tune("lead",32,[(None,1),(77,.5),(81,.5),(86,2),(84,1),(79,3),(81,1.5),(77,.5),(74,2),(None,4)],60,tie=1.2)
    p.tune("lead",48,[(None,1),(82,1),(79,1),(74,1),(77,3),(None,1),(None,1),(79,1),(76,1),(72,1),(73,2),(None,2)],60,tie=1.2)
    p.save(-20)

def lights():
    """Floodlights: a late, jazzy walk, with vibes, plucked strings and a double bass."""
    p=Piece("lights",92,16,{"bass":(UPRIGHT,108,64,30),"vibes":(VIBES,82,84,90),"keys":(EPIANO,80,46,80),"pizz":(PIZZ,66,96,70),"drums":(0,76,64,40)},swing=.14)
    # each chord: four walking notes, then the notes above
    A,D,F,E,C,G=([45,48,52,43],[60,64,67]),([38,41,45,48],[60,65,69]),([41,45,48,43],[60,64,69]),([40,44,47,50],[56,62,64]),([36,40,43,40],[59,64,67]),([43,47,50,41],[59,65,69])
    line=[A,A,D,E, A,F,D,E, D,G,C,F, D,E,A,E]
    for i,(w,c) in enumerate(line):
        b=i*4
        for j,x in enumerate(w): p.n("bass",b+j,.85,x,80 if j%2==0 else 66)
        p.n("keys",b+.5,.9,c,44); p.n("keys",b+2.5,1.2,c,50)
        if i%2: p.n("pizz",b+1,.3,c[1:],50); p.n("pizz",b+3.5,.3,c[1:],44)
        for at in(1,3): p.n("drums",b+at,.2,RIM,48)
        for at in(0,1,1.5,2,3,3.5): p.n("drums",b+at,.1,HAT,34 if at%1==0 else 24)
        p.n("drums",b,.3,KICK,54)
    p.tune("vibes",0,[(76,1.5),(72,.5),(69,2),(None,1),(72,.5),(74,.5),(76,2),(77,1.5),(74,.5),(69,2),(68,2),(None,2)],62,tie=1.2)
    p.tune("vibes",16,[(76,1.5),(79,.5),(81,2),(None,1),(79,.5),(76,.5),(72,2),(74,1.5),(77,.5),(74,2),(71,2),(None,2)],62,tie=1.2)
    p.tune("vibes",32,[(None,1),(77,.5),(81,.5),(84,2),(83,1.5),(81,.5),(79,2),(None,1),(76,.5),(79,.5),(83,2),(81,3),(None,1)],64,tie=1.2)
    p.tune("vibes",48,[(77,1),(74,1),(69,2),(68,1),(71,1),(74,2),(72,1.5),(71,.5),(69,2),(None,4)],62,tie=1.2)
    p.save(-20)

def rain():
    """Rain break: slow piano over a warm hum, like waiting for the covers to come off."""
    p=Piece("rain",72,16,{"piano":(PIANO,92,58,95),"keys":(EPIANO,72,40,90),"pad":(PAD,46,64,100),"drops":(CELESTA,50,98,110),"bass":(FINGER,96,64,20),"drums":(0,76,64,40)},swing=.1)
    D,B,F,C,G,A=(38,[60,65,69]),(34,[62,65,69]),(41,[60,64,69]),(36,[62,64,67]),(43,[58,62,65]),(45,[60,64,67])
    line=[D,B,F,C, D,B,G,A, B,C,A,D, B,C,D,A]
    for i,(r,c) in enumerate(line):
        b=i*4; p.n("pad",b,4,c,40); p.n("keys",b,1.8,c,44); p.n("keys",b+2.5,1.3,c,34)
        p.n("bass",b,2.2,r,74); p.n("bass",b+2.5,1.2,r,54); soft_beat(p,b,i)
        for k,x in enumerate([c[2]+12,c[1]+12,c[0]+12]): p.n("drops",b+[.5,1.5,3.5][k],1,x+(12 if i%4==2 else 0),36)
    p.tune("piano",0,[(77,1.5),(76,.5),(74,2),(None,1),(74,.5),(77,.5),(81,2),(79,1.5),(76,.5),(72,2),(74,1),(76,3)],62,tie=1.2)
    p.tune("piano",16,[(77,1.5),(76,.5),(74,2),(None,1),(74,.5),(77,.5),(81,1),(77,1),(82,1),(79,1),(74,2),(76,3),(None,1)],64,tie=1.1)
    p.tune("piano",32,[(86,1.5),(84,.5),(81,2),(79,1.5),(76,.5),(74,2),(76,1.5),(79,.5),(84,2),(81,3),(None,1)],66,tie=1.1)
    p.tune("piano",48,[(74,1),(77,1),(81,2),(79,1),(76,1),(74,2),(77,1),(76,1),(74,2),(None,4)],62,tie=1.2)
    p.save(-20)

def umpire():
    """Third umpire: everybody waits for the big screen. A ticking clock and a muted guitar."""
    p=Piece("umpire",100,16,{"mute":(28,80,44,50),"keys":(EPIANO,92,70,85),"bass":(FINGER,100,64,20),"high":(STRINGS,44,64,100),"bells":(KALIMBA,66,92,90),"drums":(0,78,64,50)})
    E,C,G,D,A,B=(40,[59,62,67]),(36,[59,64,67]),(43,[59,62,66]),(38,[57,62,66]),(45,[60,64,67]),(35,[57,63,66])
    line=[E,E,C,D, E,G,A,B, C,D,E,G, A,C,B,B]
    for i,(r,c) in enumerate(line):
        b=i*4; low=r+12 if r<43 else r
        for k in range(8): p.n("mute",b+k/2,.25,[low,low,low+7,low,low+12,low,low+7,low][k],62 if k%4==0 else 46)
        p.n("bass",b,1.3,r,80); p.n("bass",b+1.5,.4,r,58); p.n("bass",b+3,.8,r,62)
        p.n("keys",b,1.4,c,54); p.n("keys",b+1.5,2.2,c,44); i%2==0 and p.n("high",b,4,[x+12 for x in c[1:]],38)
        for k in range(4): p.n("drums",b+k,.1,76 if k%2==0 else 77,30)
        soft_beat(p,b,i,8,CLAP if i>=8 else RIM)
    for b in(0,16): p.tune("bells",b,[(None,2),(79,.5),(83,.5),(78,1),(None,2),(79,.5),(76,.5),(71,1),(None,2),(79,.5),(76,.5),(71,1),(None,2),(74,.5),(78,.5),(81,1)] if b==0 else [(None,2),(79,.5),(83,.5),(86,1),(None,2),(83,.5),(78,.5),(74,1),(None,2),(76,.5),(79,.5),(84,1),(None,2),(78,.5),(75,.5),(71,1)],64,tie=1.5)
    p.tune("bells",32,[(79,1),(76,1),(83,2),(78,1),(81,1),(86,2),(83,1),(79,1),(76,2),(74,1),(78,1),(83,2),(84,1),(81,1),(76,2),(79,1),(76,1),(71,2),(75,1),(78,1),(83,2),(None,4)],64,tie=1.3)
    p.save(-20)

TUNES={"tea":tea,"gully":gully,"roof":roof,"match":match,"over":over,"lights":lights,"rain":rain,"umpire":umpire}
for name in sys.argv[3:] or TUNES: TUNES[name]()
