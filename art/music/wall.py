"""Writes Last over, the tune of Tea Break Cricket, with the tools in score.py.
   python wall.py <work folder> <folder in src>     needs the same things as score.py"""
from score import *
EPIANO,FINGER=4,33
KICK,HAT,RIM=36,42,37

def soft_beat(p,b,i,hats=8,snare=RIM):
    """A quiet drum beat, for the tunes to think by."""
    p.n("drums",b,.3,KICK,78); p.n("drums",b+2.5,.3,KICK,62); i%2 and p.n("drums",b+1.75,.3,KICK,46)
    for at in(1,3): p.n("drums",b+at,.2,snare,54)
    for k in range(hats): p.n("drums",b+k*4/hats,.1,HAT,38 if k%2==0 else 24)

def over():
    """Last over: the pulse of the story's tune under the rooftop's electric piano."""
    p=Piece("over",88,16,{"low":(STRINGS,78,64,50),"keys":(EPIANO,64,50,80),"bass":(FINGER,96,64,20),"lead":(VIBES,72,86,90),"high":(STRINGS,38,40,100),"drums":(0,80,64,40)})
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

over()
