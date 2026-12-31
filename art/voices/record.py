"""Records the spoken lines with Kokoro, a free voice model (Apache 2.0).
   python record.py lines.json kokoro.onnx voices.bin <work folder> <part> <parts>   records a share of the lines
   python record.py lines.json pack <work folder> <voice folder in src>             puts them into the game's files
   python record.py wall.json files <work folder> src/wall/voice                    puts the quick games' lines there, one file each"""
import sys,json,re,os,base64,subprocess,hashlib
VOICES={"rae":("am_michael",1.0,"en-us"),"curator":("bm_george",.95,"en-gb"),"skip":("am_puck",.98,"en-us"),"groundsman":("hm_omega",1.04,"en-gb"),"captain":("hm_psi",.99,"en-gb"),"commentator":("bm_daniel",1.04,"en-gb"),"owner":("bm_lewis",.98,"en-gb"),"buyer":("bm_fable",.9,"en-gb"),"boomer":("am_fenrir",1.06,"en-us"),"chase":("am_eric",1.04,"en-us")}
DEEPER={"groundsman":.92}   # played a little slower, for a rougher, older voice
ONES="zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(); TENS="_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def two(n): return ONES[n] if n<20 else TENS[n//10]+(" "+ONES[n%10] if n%10 else "")
def year(m):
    a,b=divmod(int(m[0]),100); return "two thousand"+(" and "+two(b) if b else "") if a==20 and b<10 else two(a)+" "+two(b)
def big(n):
    a,b=divmod(n,1000); h,t=divmod(b,100); w=[two(a)+" thousand"] if a else []
    if h: w.append(ONES[h]+" hundred")
    return " ".join(w+(["and "+two(t)] if t and w else [two(t)] if t else []))
def spoken(t):
    t=re.sub(r"\b\d{1,2},\d{3}\b",lambda m:big(int(m[0].replace(",",""))),t)
    t=t.replace("“","").replace("”","").replace("’","'").replace(" v "," versus ").replace("T20Is","T twenty internationals").replace("T20I","T twenty international").replace("T20","T twenty").replace("ODIs","O D I's").replace("ODI","O D I").replace("IPL","I P L").replace("360","three sixty").replace("11:52 pm","eleven fifty-two P M")
    return re.sub(r"\b(19|20)\d\d\b",year,t)
def say(l):
    """Initials are read out one letter at a time."""
    return spoken(re.sub(r"\b(VVS|MS|AB|KL|JP|RP|CSK|KKR)\b",lambda m:" ".join(m[0]),l["text"]))
def key(l): return hashlib.sha1((l["who"]+"|"+say(l)+str(VOICES[l["who"]])).encode()).hexdigest()[:16]
packs=json.load(open(sys.argv[1]))
if sys.argv[2]=="pack":
    for name,lines in packs.items():
        out={i:{"text":l["text"],"sound":base64.b64encode(open(f"{sys.argv[3]}/{key(l)}.mp3","rb").read()).decode()} for i,l in lines.items()}
        json.dump(out,open(f"{sys.argv[4]}/{name}.json","w"),ensure_ascii=False,indent=0); print(name,len(out),os.path.getsize(f"{sys.argv[4]}/{name}.json"))
elif sys.argv[2]=="files":
    import shutil
    for i,l in packs["wall"].items(): shutil.copyfile(f"{sys.argv[3]}/{key(l)}.mp3",f"{sys.argv[4]}/{i}.mp3")
else:
    import numpy as np; from kokoro_onnx import Kokoro; import onnxruntime as rt
    work,part,parts=sys.argv[4],int(sys.argv[5]),int(sys.argv[6]); o=rt.SessionOptions(); o.intra_op_num_threads=1
    k=Kokoro.from_session(rt.InferenceSession(sys.argv[2],o,providers=["CPUExecutionProvider"]),sys.argv[3])
    todo=sorted({key(l):l for p in packs.values() for l in p.values()}.items())[part::parts]
    for h,l in todo:
        f=f"{work}/{h}.mp3"
        if os.path.exists(f): continue
        v,s,lang=VOICES[l["who"]]; a,r=k.create(say(l),voice=v,speed=s,lang=lang); r=int(r*DEEPER.get(l["who"],1))
        loud=np.flatnonzero(np.abs(a)>.01); a=a[max(0,loud[0]-600):loud[-1]+2400]; a=a/np.abs(a).max()*.89
        subprocess.run(["ffmpeg","-loglevel","error","-y","-f","f32le","-ar",str(r),"-ac","1","-i","-","-ar","24000","-codec:a","libmp3lame","-b:a","32k","-f","mp3",f+".part"],input=a.astype("float32").tobytes(),check=True); os.replace(f+".part",f)
        print(h,round(len(a)/r,2),l["text"][:60],flush=True)
