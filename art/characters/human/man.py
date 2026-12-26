# Makes the plain human with MPFB, and a small studio for checking renders.
import faulthandler,sys,os,time; T=time.time()
import bpy,addon_utils,math
from mathutils import Vector
def setup():
    addon_utils.enable("bl_ext.user_default.mpfb",default_set=True)
FACE={"head/head-square":.35,"head/head-rectangular":.25,"chin/chin-width-incr":.3,"chin/chin-prominent-incr":.25,"chin/chin-cleft-incr":.15,"nose/nose-scale-horiz-decr":.15,"nose/nose-hump-incr":.12,"eyebrows/eyebrows-trans-down":.25,"torso/torso-scale-horiz-decr":.35,"arms/l-upperarm-muscle-decr":.5,"arms/r-upperarm-muscle-decr":.5}
def mat(name,col=None,tex=None,normal=None,rough=.6,alpha=False,nstr=1,sss=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n["Principled BSDF"]; b.inputs["Roughness"].default_value=rough
    b.inputs["Specular IOR Level"].default_value=.35
    if tex:
        t=n.new("ShaderNodeTexImage"); t.image=bpy.data.images.load(os.path.abspath(tex)); l.new(t.outputs[0],b.inputs["Base Color"])
        if alpha: l.new(t.outputs[1],b.inputs["Alpha"])
    elif col: b.inputs["Base Color"].default_value=(*col,1)
    if normal:
        t=n.new("ShaderNodeTexImage"); t.image=bpy.data.images.load(os.path.abspath(normal)); t.image.colorspace_settings.name="Non-Color"; q=n.new("ShaderNodeNormalMap"); q.inputs[0].default_value=nstr; l.new(t.outputs[0],q.inputs[1]); l.new(q.outputs[0],b.inputs["Normal"])
    if sss: b.inputs["Subsurface Weight"].default_value=sss; b.inputs["Subsurface Radius"].default_value=(.012,.005,.003); b.inputs["Subsurface Scale"].default_value=1
    return m
def build(skin="young_lightskinned_male_diffuse3",hair="short02",brow="eyebrow001",outfit="male_casualsuit01",rig="game_engine",eye="brown_eye",shoes="shoes05",macro={},face=FACE):
    from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
    from bl_ext.user_default.mpfb.services.targetservice import TargetService as TS
    bpy.ops.wm.read_factory_settings(use_empty=True) if False else [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
    M=dict(gender=1.0,age=.6,muscle=.55,weight=.45,proportions=.8,height=.6,cupsize=.5,firmness=.5,race=dict(asian=.15,caucasian=.75,african=.1)); M.update(macro)
    b=H.create_human(macro_detail_dict=M)
    for k,w in face.items():
        p=TS.target_full_path(os.path.basename(k))
        if p: TS.load_target(b,p,weight=w,name=os.path.basename(k))
        else: print("no target",k)
    TS.bake_targets(b)
    H.add_builtin_rig(b,rig)
    A=os.path.abspath("assets")+"/"; o={}
    def add(key,path,kind): o[key]=H.add_mhclo_asset(A+path,b,asset_type=kind,subdiv_levels=0,material_type="NONE")
    add("eyes","eyes/high-poly/high-poly.mhclo","Eyes"); add("brows",f"eyebrows/{brow}/{brow}.mhclo","Eyebrows"); add("lashes","eyelashes/eyelashes01/eyelashes01.mhclo","Eyelashes"); add("teeth","teeth/teeth_base/teeth_base.mhclo","Teeth")
    if hair: add("hair",f"hair/{hair}/{hair}.mhclo","Hair")
    add("outfit",f"clothes/{outfit}/{outfit}.mhclo","Clothes"); add("shoes",f"clothes/{shoes}/{shoes}.mhclo","Clothes")
    def put(ob,m): ob.data.materials.clear(); ob.data.materials.append(m)
    put(b,mat("skin",tex=f"assets/skins/textures/{skin}.png",rough=.5,sss=.12))
    put(o["eyes"],mat("eyes",tex=f"assets/eyes/materials/{eye}.png",rough=.08,alpha=True)); put(o["teeth"],mat("teeth",tex="assets/teeth/materials/teeth.png",rough=.3))
    put(o["brows"],mat("brows",tex=f"assets/eyebrows/{brow}/{brow}.png",alpha=True)); put(o["lashes"],mat("lashes",tex="assets/eyelashes/eyelashes01/eyelashes01.png",alpha=True))
    if hair: put(o["hair"],mat("hair",tex=f"assets/hair/{hair}/{hair}_diffuse.png",alpha=True,rough=.55))
    C="assets/clothes/"
    if outfit=="male_casualsuit01": put(o["outfit"],mat("whites",tex="whites.png",normal=C+"male_casualsuit01/male_casualsuit01_normal.png",rough=.85))
    put(o["shoes"],mat("shoes",tex=C+f"{shoes}/{shoes}_diffuse.png",rough=.6))
    return b,o
def studio(w=500,h=700,samples=24):
    s=bpy.context.scene; s.render.engine="CYCLES"; s.cycles.device="CPU"; s.cycles.samples=samples; s.cycles.use_denoising=True; s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100
    s.cycles.transparent_max_bounces=16; s.view_settings.view_transform="AgX"
    W=bpy.data.worlds.new("w"); s.world=W; W.use_nodes=True; W.node_tree.nodes["Background"].inputs[0].default_value=(.35,.42,.45,1); W.node_tree.nodes["Background"].inputs[1].default_value=.7
    for p,e,z in (((-2,-3,3),180,1.5),((2.5,-2,2),60,2),((1.5,2.5,3),160,1)):
        L=bpy.data.lights.new("a","AREA"); L.energy=e; L.size=z; q=bpy.data.objects.new("a",L); q.location=p; q.rotation_euler=(Vector((0,0,1.2))-Vector(p)).to_track_quat("-Z","Y").to_euler(); s.collection.objects.link(q)
    c=bpy.data.cameras.new("c"); q=bpy.data.objects.new("c",c); s.collection.objects.link(q); s.camera=q; return q
def shot(cam,eye,at,lens,path):
    cam.location=eye; cam.data.lens=lens; cam.rotation_euler=(Vector(at)-Vector(eye)).to_track_quat("-Z","Y").to_euler(); bpy.context.scene.render.filepath=os.path.abspath(path); bpy.ops.render.render(write_still=True)
def done(): print("time",round(time.time()-T,1)); sys.stdout.flush(); os._exit(0)
