from hero import *
try:
    setup(); paints="paint" in sys.argv
    if "curator" in sys.argv: from curator import make_curator,curator_clips; b,o,rig=make_curator(textures=paints); curator_clips(rig)
    elif "commentator" in sys.argv: from commentator import make_commentator,commentator_clips; b,o,rig=make_commentator(textures=paints); commentator_clips(rig)
    elif "owner" in sys.argv: from owner import make_owner,owner_clips; b,o,rig=make_owner(textures=paints); owner_clips(rig)
    elif "captain" in sys.argv: from captain import make_captain,captain_clips; b,o,rig=make_captain(textures=paints); captain_clips(rig)
    elif "groundsman" in sys.argv: from groundsman import make_groundsman,groundsman_clips; b,o,rig=make_groundsman(textures=paints); groundsman_clips(rig)
    else: from rae import make_rae; b,o,rig=make_rae(textures=paints); clips(rig)
    for ob in [b,*o.values()]:
        ob.data.materials.clear()
        for g in list(ob.vertex_groups):
            if g.name not in rig.data.bones: ob.vertex_groups.remove(g)
        while len(ob.data.uv_layers)>1: ob.data.uv_layers.remove(ob.data.uv_layers[-1])
        ob.select_set(True)
    rig.animation_data.action=None; rig.select_set(True)
    for p in rig.pose.bones: p.rotation_quaternion=(1,0,0,0); p.location=(0,0,0)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath("raw.glb"),use_selection=True,export_animation_mode="ACTIONS",export_morph=True,export_morph_normal=False,export_morph_animation=False,export_skins=True,export_influence_nb=4,export_tangents=False,export_materials="NONE",export_force_sampling=False,export_optimize_animation_size=True,export_apply=False,export_yup=True)
    print("exported",time.time()-T)
except Exception: traceback.print_exc()
done()
