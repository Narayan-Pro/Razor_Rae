// The sounds of the quick games: the ball, the chalk, the music and the crowd.
import crowdFile from "../games/museum/music/crowd.mp3";
import { noise, note, wakeSound } from "../shared/sound";
import playFile from "./music/over.mp3";

const MUSIC = 0.22;
/** Where the tune repeats, in seconds. Every file starts a little before its loop does. See art/music/wall.py. */
const LOOP = { from: 0.12, length: (64 * 60) / 88 };

let sound: ReturnType<typeof wakeSound> | undefined;
let playing = false;
const files = new Map<string, Promise<ArrayBuffer>>();

/** Downloads a sound once. A failed download is tried again next time, and the game plays on without it. */
function fetchSound(url: string): Promise<ArrayBuffer> {
  let file = files.get(url);
  if (!file) {
    file = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`${url} did not arrive`);
      return response.arrayBuffer();
    });
    file.catch(() => files.delete(url));
    files.set(url, file);
  }
  return file;
}
/** Decoding empties the file it is given, so it gets a copy. */
const decoded = async (url: string) => sound!.context.decodeAudioData((await fetchSound(url)).slice(0));

/** Starts the music, or wakes it if the browser is holding it back. Browsers allow no sound before a press, so call it from every one. */
export function startAudio() {
  if (sound?.context.state !== "running") sound = wakeSound();
  if (!playing) void playTune();
}

async function playTune() {
  playing = true;
  const buffer = await decoded(playFile).catch(() => null);
  if (!buffer) {
    // The next press tries again.
    playing = false;
    return;
  }
  const { context, output } = sound!;
  const source = context.createBufferSource();
  Object.assign(source, { buffer, loop: true, loopStart: LOOP.from, loopEnd: LOOP.from + LOOP.length });
  const tune = context.createGain();
  tune.gain.value = 0;
  tune.gain.setTargetAtTime(MUSIC, context.currentTime, 0.7);
  source.connect(tune).connect(output);
  source.start(0, LOOP.from);
}

/** How long the ball takes to reach the wall, in seconds. ball.ts draws it. */
export const FLIGHT = 0.24;

export type Effect = "tap" | "chalk" | "rub" | "right" | "wrong" | "end" | "crowd";
export function effect(name: Effect) {
  if (!sound || sound.context.state !== "running") return;
  const at = sound.context.currentTime;
  if (name === "tap") {
    // A knuckle on the wall.
    note(230, at, 0.05, 0.3, "sine", 120);
    noise(1500, at, 0.02, 0.2, 1.2);
  } else if (name === "chalk") {
    for (let i = 0; i < 4; i++) noise(3300 + Math.random() * 1500, at + i * 0.075, 0.05, 0.1, 2.2, 0.02);
  } else if (name === "rub") {
    for (let i = 0; i < 3; i++) noise(900 + i * 120, at + i * 0.13, 0.1, 0.22, 0.7, 0.05);
  } else if (name === "right") {
    // The ball smacks the wall, and then a bright chime.
    noise(700, at + FLIGHT, 0.06, 0.7, 0.9);
    note(170, at + FLIGHT, 0.11, 0.55, "sine", 70);
    [880, 1174.7].forEach((pitch, i) => note(pitch, at + FLIGHT + 0.05 + i * 0.08, 0.6, 0.1, "sine"));
    note(120, at + FLIGHT + 0.62, 0.07, 0.16, "sine", 70);
  } else if (name === "wrong") {
    // The stumps rattle.
    [0, 0.05, 0.11, 0.19].forEach((late, i) => {
      noise(900 + i * 350, at + late, 0.05, 0.8, 5);
      note(520 - i * 60, at + late, 0.06, 0.16, "square", 300);
    });
  } else if (name === "end") [293.7, 440, 587.3, 698.5].forEach((pitch, i) => note(pitch, at + i * 0.11, 0.7, 0.11, "sine"));
  else {
    void decoded(crowdFile).then((buffer) => {
      const source = sound!.context.createBufferSource();
      source.buffer = buffer;
      const gain = sound!.context.createGain();
      gain.gain.value = 0.6;
      source.connect(gain).connect(sound!.output);
      source.start();
    }).catch(() => {});
  }
}
