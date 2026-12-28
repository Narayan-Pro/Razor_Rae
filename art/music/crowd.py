"""Makes a stadium crowd out of hundreds of single voices, recorded with Kokoro (Apache 2.0): a murmur that swells into a roar.
   python crowd.py kokoro.onnx voices.bin <work folder> <folder in src>"""
import sys,os,subprocess,numpy as np
from kokoro_onnx import Kokoro; import onnxruntime as rt
R=24000; rng=np.random.default_rng(7); o=rt.SessionOptions(); o.intra_op_num_threads=2; k=Kokoro.from_session(rt.InferenceSession(sys.argv[1],o,providers=["CPUExecutionProvider"]),sys.argv[2]); work,out=sys.argv[3:5]
SAY=["Yeaaaaah!","Woooooo!","Come oooon!","Aaaaaah!","Heeeeey!","Yeeees!"]; WHO=["af_bella","af_nova","af_sky","am_adam","am_echo","am_liam","am_onyx","am_puck","bf_emma","bm_daniel","bm_fable","em_alex","hf_alpha","hf_beta","hm_omega","hm_psi","im_nicola","pm_alex"]
f=f"{work}/shouts.npz"
if not os.path.exists(f):
    L=[]
    for i,w in enumerate(WHO):
        for j in(0,2,4): a,_=k.create(SAY[(i+j)%len(SAY)],voice=w,speed=.8,lang="en-us"); q=np.flatnonzero(np.abs(a)>.02); L.append(a[q[0]:q[-1]]/np.abs(a).max())
    np.savez(f,*L)
z=np.load(f); L=[z[n] for n in z.files]; T=10.5; N=int(T*R); t=np.arange(N)/R
# how loud the stadium is: a murmur, then the roar, then it dies away
env=lambda t:np.interp(t,[0,.5,1.5,2.4,5.5,8.5,10.5],[0,.12,.45,1,.85,.3,0])
def add(mix,a,at,g): i=int(at*R); m=min(len(a),len(mix)-i); mix[i:i+m]+=a[:m]*g
def band(x,lo,hi): X=np.fft.rfft(x,axis=0); q=np.fft.rfftfreq(len(x),1/R); w=1/(1+(lo/np.maximum(q,1))**4)/(1+(q/hi)**4); return np.fft.irfft(X*(w if x.ndim==1 else w[:,None]),len(x),axis=0)
M=np.zeros((N,2))
for i in range(1500):
    a=L[rng.integers(len(L))]; s=rng.uniform(.78,1.3); a=np.interp(np.arange(0,len(a)-1,s),np.arange(len(a)),a); n=len(a); a=a*np.minimum(1,np.minimum(np.arange(n)/(.08*R),(n-np.arange(n))/(.25*R)))
    at=rng.uniform(0,T-.6); near=rng.random()<.05; g=env(at+.4)*(.9 if near else rng.uniform(.15,.5)); pan=rng.random()
    for c,q in((0,1-pan),(1,pan)): add(M[:,c],a,at,g*np.sqrt(q))
# far away, all of it melts together
n=int(1.9*R); h=rng.normal(size=(n,2))*np.exp(-np.arange(n)/R*3.4)[:,None]; h/=np.sqrt((h**2).sum(0)); pad=N+n
wet=np.stack([np.fft.irfft(np.fft.rfft(M[:,c],pad)*np.fft.rfft(h[:,c],pad),pad)[:N] for c in(0,1)],1); mix=band(.35*M+.9*wet,180,4200)
hiss=np.stack([band(rng.normal(size=N),350,1900)*(1+.25*np.sin(2*np.pi*(.7+.3*c)*t+c)) for c in(0,1)],1)*env(t)[:,None]
mix=mix/np.sqrt((mix**2).mean())+.45*hiss/np.sqrt((hiss**2).mean())
for i in range(500):   # hands clapping
    at=rng.uniform(1.2,T-1.2); m=int(.03*R); a=band(rng.normal(size=1024),900,3500)[:m]*np.exp(-np.arange(m)/R*160); pan=rng.random(); g=env(at)*rng.uniform(.2,1.1)
    for c,q in((0,1-pan),(1,pan)): add(mix[:,c],a,at,g*np.sqrt(q))
mix*=np.minimum(1,(T-t)/1.2)[:,None]; mix*=.16/np.sqrt((mix**2).mean()); mix=np.tanh(mix*1.1)/1.1
p=f"{out}/crowd.mp3"; subprocess.run(["ffmpeg","-loglevel","error","-y","-f","f32le","-ar",str(R),"-ac","2","-i","-","-codec:a","libmp3lame","-b:a","64k",p],input=mix.astype("float32").tobytes(),check=True); print("crowd",T,"peak",round(float(np.abs(mix).max()),2),os.path.getsize(p)//1024,"KB")
