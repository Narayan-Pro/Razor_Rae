# Takes the free MakeHuman clothes, hair and skins out of the unpacked package, as files the MPFB add-on can load.
import numpy as np,glob,os,shutil,sys
D="../human/deb/usr/share/makehuman/data/"; O="assets/"
W=["clothes/male_casualsuit01","clothes/male_casualsuit06","clothes/shoes05","clothes/male_elegantsuit01","clothes/male_worksuit01","clothes/shoes04","clothes/shoes01","clothes/shoes03","hair/short03","clothes/shoes06","hair/short01","hair/short02","hair/short04","eyes/high-poly","eyebrows/eyebrow001","eyebrows/eyebrow006","eyebrows/eyebrow010","eyebrows/eyebrow012","eyelashes/eyelashes01","teeth/teeth_base"]
for w in W:
    os.makedirs(O+w,exist_ok=True)
    for f in glob.glob(D+w+"/*"):
        if not f.endswith(".npz"): shutil.copy(f,O+w)
    for f in glob.glob(D+w+"/*.npz"):
        z=np.load(f,allow_pickle=False)
        if w==W[0]: print({k:(z[k].shape,z[k].dtype) for k in z.files})
        c=z["coord"]; t=z["texco"]; fv=z["fvert"]; fu=z["fuvs"]
        with open(O+w+"/"+os.path.basename(f)[:-4]+".obj","w") as h:
            for v in c: h.write("v %f %f %f\n"%tuple(v))
            for v in t: h.write("vt %f %f\n"%tuple(v))
            for a,b in zip(fv,fu):
                s=[];seen=set()
                for i,j in zip(a,b):
                    if i in seen: continue
                    seen.add(i); s.append(f"{i+1}/{j+1}")
                h.write("f "+" ".join(s)+"\n")
        print(w,len(c),len(fv))
for m in ("eyes","teeth","skins"): shutil.copytree(D+m+("/materials" if m!="skins" else ""),O+m+("/materials" if m!="skins" else ""),dirs_exist_ok=True)
