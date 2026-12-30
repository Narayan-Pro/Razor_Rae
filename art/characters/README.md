# Character art

The 3D characters for the story game, built in code with Blender. The museum test page (`museum/`) uses the Rae and room files made here.

- `parts.py`: body, face, kit and gear shapes. `CHARS` holds each character's colours and proportions.
- `poses.py`: poses. Run `python poses.py <pose>` first.
- `sim.py`: hangs the clothes on a pose. Run `python sim.py <pose> 24` second.
- `render_team.py`, `render_rae.py`, `render_places.py`: make the pictures.
- `pictures/`: the finished pictures.

For the museum page, the files go in `src/games/museum/files/`:

1. `python poses.py rig`, `python sim.py rig 30`, then `python rig.py 4 rae.glb` makes the light Rae with a skeleton. Delete `cache/` first if a part has changed. Copy `rae.glb` across by hand.
2. `python room.py look 1100 620 14` draws a quick picture of the room (`room.png`).
3. `python room.py all 64` works out the light on every surface, which takes about 15 minutes. Use `floor`, `walls` or `props` in place of `all` to redo one part.
4. `python pack_room.py` saves the room and its three pictures into the game.

The five old cups under the winners' board are part of the room. The fourth is the real one, painted black. The game draws the gold over it in `room.ts`, so if its shape or place changes in `room.py`, change it there too.

The three pictures on the museum's walls are in `pictures/`, with where they came from.

The players' tunnel is made the same way, with `tunnel.py` in place of `room.py`, then `python pack_room.py tunnel`.
The dressing room is `dressing.py`, which borrows its tools from `tunnel.py`, then `python pack_room.py dressing`.
The press box is `press.py`, which borrows from `tunnel.py` too, then `python pack_room.py press`.
The owner's suite is `suite.py`, which borrows from `tunnel.py` and `press.py`, then `python pack_room.py suite`. The door of the safe and the stolen cup are made in the game, in `room.ts`.

The records room behind the bookcase is `records.py`, which borrows from all three, then `python pack_room.py records`. The ten locked drawers are made in the game too.

The six pictures that open the story are drawn by `opening.py`, from the museum, a stadium of its own and the people in the game:
`python opening.py ground wide 900 40`, then the same with `tall 1280 40`, for `ground`, `cup`, `rae`, `visitor`, `empty` and `five`.
The pictures for the ending are made the same way: `buyer`, `accused`, `caught`, `free` and `final`.
The blurred figure in `visitor` is `visitor.glb`, the plain man that `make()` in `human/hero.py` gives. Export him the way `human/export.py` does the others.
The front page's pictures are `home` (`wide 1200 36` and `tall 1440 36`), `watch`, `shirts`, `cups`, `coins` and `board` (`wide 540 40`). The quick games stand in front of `wall` (`wide 1080 40` and `tall 1440 40`) with `rae-proud`, `rae-think`, `rae-cheer` and `rae-oops` (`tall 1600 32`). `python pack_home.py` saves them into `src/home/` and `src/shared/room/`.
`python pack_film.py` then saves them into the game, each with a map of how near everything is, which the camera uses to drift through them.

If furniture moves in `room.py`, `tunnel.py`, `dressing.py`, `press.py`, `suite.py` or `records.py`, move it in `src/games/museum/places.ts` too.

Poses: `rig`, `stand`, `bowl`, `sleuth`, `cheer` (Rae), `skip`, `boomer`, `chase`.

Needs Python 3.11 with `bpy==4.5.18`, `scikit-image`, `numpy` and `pillow`.
`render_places.py` also needs free (CC0) files from polyhaven.com in an `as/` folder: `rooitou_park` (4k HDR, saved as `field.hdr`) and `herringbone_parquet` (2k), plus landscape pictures for the frames. Those landscapes were cut from two more CC0 panoramas there, `rooitou_park` and `bryanston_park_sunrise`.

## Note

The cartoon Rae made by the scripts in this folder is no longer in the game. The realistic one is made in [`human/`](human/README.md).
