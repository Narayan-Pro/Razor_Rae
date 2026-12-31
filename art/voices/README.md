# The voices

Every spoken line in the story is recorded ahead of time with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx),
a free voice model (Apache 2.0). They are made-up voices, not copies of anyone. Rae is `am_michael`,
Mr Mehra is `bm_george`, Skip is `am_puck` and Mr Das, the groundsman, is `hm_omega`, played a little deeper. The captain is `hm_psi`, the commentator is `bm_daniel` and the owner is `bm_lewis`.
On the phone, Boomer is `am_fenrir` and Chase is `am_eric`. The game makes the helpers sound thin, like a phone call.
The lines are split into small files by subject, so that the game only downloads the ones it needs.

Rae also reads the rules, the score, the notebook and what to do next. Those words are in `src/games/museum/guide.ts`,
in whole sentences for each number, so that nothing has to be spoken by the browser's own voice. If a screen shows new words, add a line for them there.

The effects and the night in the background are made in the browser, in `src/games/museum/audio.ts`.
The music and the crowd are recordings in `src/games/museum/music/`, made by the scripts in `art/music/`.

## Recording again after changing a line

1. Install `kokoro-onnx` and `soundfile`, and have `ffmpeg`. Download `kokoro-v1.0.onnx` and `voices-v1.0.bin`
   from the `model-files-v1.0` release of kokoro-onnx.
2. From the repository's folder: `node art/voices/list.mjs lines.json`
3. `mkdir clips`, then `python art/voices/record.py lines.json kokoro-v1.0.onnx voices-v1.0.bin clips 0 1`.
   Lines that are already in `clips` are skipped.
4. `python art/voices/record.py lines.json pack clips src/games/museum/voice`

## The quick games

The commentator reads these, one recording for each line in `src/wall/lines.ts`. The steps are the same, except:

- Step 2 is `node art/voices/list.mjs wall.json wall`.
- Step 4 is `python art/voices/record.py wall.json files clips src/wall/voice`.
