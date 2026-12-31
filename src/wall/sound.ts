// The sounds of the quick games: the commentator's recordings, the ball, the chalk, the music and the crowd.
import { useEffect, useState } from "react";
import crowdFile from "../games/museum/music/crowd.mp3";
import playFile from "../games/museum/music/question.mp3";
import { noise, note, wakeSound } from "../shared/sound";

const VOICE = import.meta.glob<string>("./voice/*.mp3", { eager: true, import: "default", query: "?url&no-inline" });
const MUSIC = 0.22;
const MUSIC_LOW = 0.08;
/** Where the tune repeats, in seconds. Every file starts a little before its loop does. See art/music/score.py. */
const LOOP = { from: 0.12, length: (64 * 60) / 96 };

let sound: ReturnType<typeof wakeSound> | undefined;
let music: GainNode;
let tune: GainNode | null = null;
let wanted = false;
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
const voiceUrl = (id: string) => VOICE[`./voice/${id}.mp3`];

/** Gets lines ready, so that they start without a wait. */
export function fetchLines(...ids: string[]) {
  for (const url of ids.map(voiceUrl)) if (url) void fetchSound(url).catch(() => {});
}

/** Call this from a press. Browsers allow no sound before one. */
export function startAudio() {
  if (sound) return;
  sound = wakeSound();
  music = sound.context.createGain();
  music.gain.value = MUSIC;
  music.connect(sound.output);
  if (wanted) void playTune();
}

/** The music plays during a game and stops at the wall. */
export function setMusic(on: boolean) {
  if (on === wanted) return;
  wanted = on;
  if (!sound) return;
  if (on) void playTune();
  else if (tune) {
    tune.gain.setTargetAtTime(0, sound.context.currentTime, 0.4);
    const old = tune;
    tune = null;
    window.setTimeout(() => old.disconnect(), 2500);
  }
}

async function playTune() {
  const buffer = await decoded(playFile).catch(() => null);
  if (!buffer || !wanted || tune) return;
  const { context } = sound!;
  const source = context.createBufferSource();
  Object.assign(source, { buffer, loop: true, loopStart: LOOP.from, loopEnd: LOOP.from + LOOP.length });
  tune = context.createGain();
  tune.gain.value = 0;
  tune.gain.setTargetAtTime(1, context.currentTime, 0.7);
  source.connect(tune).connect(music);
  source.start(0, LOOP.from);
}

let turn = 0;
let now: { id: string; source: AudioBufferSourceNode; from: number; length: number } | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());
const duck = (speaking: boolean) => music.gain.setTargetAtTime(speaking ? MUSIC_LOW : MUSIC, sound!.context.currentTime, speaking ? 0.12 : 0.6);

/** Says these lines one after another, instead of anything still being said. */
export async function say(...ids: string[]) {
  hush();
  if (!sound) return;
  const mine = turn;
  const { context, output } = sound;
  fetchLines(...ids);
  for (const id of ids) {
    const url = voiceUrl(id);
    const buffer = url ? await decoded(url).catch(() => null) : null;
    if (mine !== turn) return;
    if (!buffer) continue;
    duck(true);
    await new Promise<void>((done) => {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(output);
      source.onended = () => done();
      source.start();
      now = { id, source, from: context.currentTime, length: buffer.duration };
      tell();
    });
    if (mine !== turn) return;
    now = null;
    tell();
  }
  duck(false);
}

export function hush() {
  turn++;
  if (!now) return;
  const { source } = now;
  now = null;
  source.stop();
  duck(false);
  tell();
}

/** Says these lines when a screen opens, and stops when it closes. */
export function useSay(...ids: string[]) {
  useEffect(() => {
    void say(...ids);
    return hush;
  }, [ids.join()]);
}

/** How much of a line has been said, from 0 to 1, or null when it is not being said. */
export function useSpoken(id: string): number | null {
  const [part, setPart] = useState<number | null>(null);
  useEffect(() => {
    let frame = 0;
    const look = () => {
      cancelAnimationFrame(frame);
      if (now?.id !== id) return setPart(null);
      setPart(Math.min(1, (sound!.context.currentTime - now.from) / now.length));
      frame = requestAnimationFrame(look);
    };
    listeners.add(look);
    look();
    return () => {
      listeners.delete(look);
      cancelAnimationFrame(frame);
    };
  }, [id]);
  return part;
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
