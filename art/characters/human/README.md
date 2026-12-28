# The realistic people

`src/games/museum/files/rae.glb` and the pictures in `src/games/museum/files/rae/` are made here.
Rae's own look is in `rae.py`: the bald head, the beard, the headband and wristbands, and the short sleeves. `python rae.py` draws pictures of it to check.
The thief in the opening film is the plain man that Rae is built from, without any of that, so that nobody takes them for Rae.
The curator, Mr Mehra, is `curator.glb` and `files/curator/`. The groundsman, Mr Das, is `groundsman.glb` and `files/groundsman/`.
The captain, Kabir Sethi, is `captain.glb` and `files/captain/`. The commentator, Vivek Walia, is `commentator.glb` and `files/commentator/`.
The team's owner, Ranjit Bhandari, is `owner.glb` and `files/owner/`.
The three helpers Rae can phone, Skip, Boomer and Chase, are only small pictures: `python helpers.py skip`, `boomer` or `chase`, cut square and saved at 192 pixels in `files/`.
The faces are invented. None was modelled on a photo of anyone real.
The others share Rae's eyes, lashes and teeth pictures. Mr Mehra's glasses and the commentator's headset are our own model.

## Where it all comes from

| What | Source | Terms |
| --- | --- | --- |
| Body, face shapes, expressions | [MPFB2](https://github.com/makehumancommunity/mpfb2) `data/` | Assets CC0 |
| Skin, clothes, shoes, hair, eyes, teeth | `makehuman-data` 1.1.1 from the Ubuntu archive | See below |
| Movements | [CMU motion capture](https://github.com/una-dinosauria/cmu-mocap), clips 08_01, 77_08, 79_69 and 111_28, and 13_04, 13_05 and 13_06 for sitting down | Free to use, commercially too |

The 2017 MakeHuman package labels its files AGPLv3, with an exception that puts exported models under CC0.
MakeHuman's current `LICENSE.md` says its bundled assets, clothes and skins included, are released under CC0.
We ship only an exported, reworked model and pictures, never the package's own files.

The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.

## Making it again

1. Install Blender 4.5 as the `bpy` Python package, and MPFB2 as an extension in its `user_default` folder.
2. In a working folder next to `human/` (holding `mpfb2/` and the unpacked package as `deb/`), put these scripts,
   a `bvh/` folder with the clips, and empty `out/` and `blend/` folders.
3. `python unpack.py`, then `python export.py paint` for Rae or `python export.py curator paint`, `python export.py groundsman paint`, `python export.py captain paint`, `python export.py commentator paint` or `python export.py owner paint` for the others. This writes `raw.glb` and the pictures in `out/`.
4. `gltf-transform resample raw.glb a.glb`, then `gltf-transform quantize a.glb rae.glb` (or `curator.glb`, `groundsman.glb`, `captain.glb`, `commentator.glb`, `owner.glb`).
