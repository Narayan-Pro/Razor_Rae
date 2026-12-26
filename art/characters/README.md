# Character art

The 3D characters for the story game, built in code with Blender. Nothing here is part of the published game yet.

- `parts.py`: body, face, kit and gear shapes. `CHARS` holds each character's colours and proportions.
- `poses.py`: poses. Run `python poses.py <pose>` first.
- `sim.py`: hangs the clothes on a pose. Run `python sim.py <pose> 24` second.
- `render_team.py`, `render_rae.py`, `render_places.py`: make the pictures.
- `pictures/`: the finished pictures.

Poses: `stand`, `bowl`, `sleuth`, `cheer` (Rae), `skip`, `boomer`, `chase`.

Needs Python 3.11 with `bpy==4.5.18`, `scikit-image`, `numpy` and `pillow`.
`render_places.py` also needs free (CC0) files from polyhaven.com in an `as/` folder: `rooitou_park` (4k HDR, saved as `field.hdr`) and `herringbone_parquet` (2k), plus landscape pictures for the frames.
