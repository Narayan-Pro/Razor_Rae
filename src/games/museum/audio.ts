// The sounds of the story: recorded voices, effects made in the browser, and a quiet night in the background.
import { useEffect, useState } from "react";
import { note, noise, wakeSound } from "../../shared/sound";
import { isHelper, packOf, type PackId, type Speaker } from "./lines";
import type { AreaId } from "./plot";

type Pack = Record<string, { text: string; sound: string }>;
const FILES = import.meta.glob<{ default: Pack }>("./voice/*.json");
const loaded = new Map<PackId, Promise<Pack>>();

/** Downloads a set of recordings once. A failed download is tried again next time, and the game plays on without it. */
export function fetchVoices(id: PackId): Promise<Pack> {
  let pack = loaded.get(id);
  if (!pack) {
    pack = FILES[`./voice/${id}.json`]!().then((file) => file.default);
    pack.catch(() => loaded.delete(id));
    loaded.set(id, pack);
  }
  return pack;
}

export interface Cue {
  who: Speaker;
  id: string;
}

let sound: ReturnType<typeof wakeSound> | undefined;
let voices: GainNode;
let night: GainNode;
/** The hum of the lamps in the tunnel and the records room, of the fridge in the dressing room, or of the screens in the press box. */
let hum: GainNode;
let area: AreaId = "museum";
let meter: AnalyserNode;
let wave: Uint8Array<ArrayBuffer>;
/** Voices on the phone go through here, which leaves only the thin middle of the sound. */
let phone: BiquadFilterNode;
let turn = 0;
let now: { cue: Cue; source: AudioBufferSourceNode; from: number; length: number } | null = null;

const NIGHT = 0.13;
/** How loud the music is, on its own and while somebody speaks. */
const MUSIC = 0.4;
const MUSIC_LOW = 0.15;
const HUM: Record<AreaId, number> = { museum: 0, tunnel: 0.07, dressing: 0.035, press: 0.03, suite: 0, records: 0.025 };

/** Call this from a button press. */
export function startAudio() {
  if (sound) return;
  sound = wakeSound();
  const { context, output } = sound;
  voices = context.createGain();
  voices.gain.value = 1;
  meter = context.createAnalyser();
  meter.fftSize = 512;
  wave = new Uint8Array(meter.fftSize);
  voices.connect(meter).connect(output);
  phone = context.createBiquadFilter();
  phone.type = "highpass";
  phone.frequency.value = 420;
  const thin = context.createBiquadFilter();
  thin.type = "lowpass";
  thin.frequency.value = 3300;
  phone.connect(thin).connect(voices);
  night = context.createGain();
  night.gain.value = 0;
  night.gain.linearRampToValueAtTime(nightLevel(), context.currentTime + 4);
  night.connect(output);
  playNight(context);
  music = context.createGain();
  music.gain.value = MUSIC;
  music.connect(output);
  void fetchSound("crowd").catch(() => {});
  if (tune) void playTune(tune);
}

/** The music, by where it is heard: the opening, the museum, the other rooms, face to face with a suspect, and the end. */
export type Tune = "story" | "search" | "below" | "question" | "proud";
/** The exact length of each tune in seconds, so that it repeats on the beat. art/music/score.py prints them. */
const TUNES: Record<Tune, number> = { story: (64 * 60) / 76, search: (80 * 60) / 108, below: (64 * 60) / 84, question: (64 * 60) / 96, proud: (64 * 60) / 112 };
/** Every file starts a little before the loop does, because some browsers keep the short silence at the start of an MP3. */
const LEAD = 0.12;
let music: GainNode;
let tune: Tune | null = null;
let playing: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

const SOUNDS = import.meta.glob<string>("./music/*.mp3", { eager: true, import: "default", query: "?url" });
const files = new Map<string, Promise<ArrayBuffer>>();
/** Downloads a tune or the crowd once. A failed download is tried again next time, and the game plays on without it. */
export function fetchSound(name: Tune | "crowd"): Promise<ArrayBuffer> {
  let file = files.get(name);
  if (!file) {
    file = fetch(SOUNDS[`./music/${name}.mp3`]!).then((response) => {
      if (!response.ok) throw new Error(`The sound ${name} did not arrive`);
      return response.arrayBuffer();
    });
    file.catch(() => files.delete(name));
    files.set(name, file);
  }
  return file;
}
/** Decoding empties the file it is given, so it gets a copy. */
const decoded = async (name: Tune | "crowd") => sound!.context.decodeAudioData((await fetchSound(name)).slice(0));

/** Fades from one tune to another. Before the first tap it only remembers which one. */
export function setTune(to: Tune | null) {
  if (to === tune) return;
  tune = to;
  if (!sound) return;
  const { context } = sound;
  if (!now) night.gain.setTargetAtTime(nightLevel(), context.currentTime, 0.6);
  if (playing) {
    const { source, gain } = playing;
    gain.gain.cancelScheduledValues(context.currentTime);
    gain.gain.setTargetAtTime(0, context.currentTime, 0.45);
    source.stop(context.currentTime + 2.5);
    playing = null;
  }
  if (to) void playTune(to);
}

async function playTune(name: Tune) {
  let buffer: AudioBuffer;
  try {
    buffer = await decoded(name);
  } catch {
    return;
  }
  // Another tune may have been asked for while this one was on its way.
  if (tune !== name || playing) return;
  const { context } = sound!;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  source.loop = true;
  source.loopStart = LEAD;
  source.loopEnd = LEAD + TUNES[name];
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(1, context.currentTime, 0.7);
  source.connect(gain).connect(music);
  source.start(0, LEAD);
  playing = { source, gain };
}

/** The clock and the wind belong to the rooms, not to the big music at the start and the end. */
const nightLevel = () => (tune === "story" || tune === "proud" ? 0 : NIGHT);

/** Makes room for a voice, or lets the music come back. */
function duck(speaking: boolean) {
  const { currentTime } = sound!.context;
  night.gain.setTargetAtTime(nightLevel() * (speaking ? 0.45 : 1), currentTime, speaking ? 0.15 : 0.6);
  music.gain.setTargetAtTime(speaking ? MUSIC_LOW : MUSIC, currentTime, speaking ? 0.15 : 0.8);
  roar?.under.gain.setTargetAtTime(speaking ? 0.5 : 1, currentTime, speaking ? 0.2 : 0.8);
}

let roar: { source: AudioBufferSourceNode; gain: GainNode; under: GainNode } | null = null;
/** The whole stadium: a murmur that swells into a roar. art/music/crowd.py makes it out of hundreds of voices. */
async function cheer() {
  const buffer = await decoded("crowd");
  quiet();
  const { context, output } = sound!;
  const source = context.createBufferSource();
  const gain = context.createGain();
  const under = context.createGain();
  source.buffer = buffer;
  under.gain.value = now ? 0.5 : 1;
  source.connect(gain).connect(under).connect(output);
  const mine = { source, gain, under };
  source.onended = () => {
    if (roar === mine) roar = null;
  };
  source.start();
  roar = mine;
}
/** The crowd stops when its picture goes. */
export function quiet() {
  if (!roar || !sound) return;
  const { source, gain } = roar;
  gain.gain.setTargetAtTime(0, sound.context.currentTime, 0.35);
  source.stop(sound.context.currentTime + 2);
  roar = null;
}

/** Two low notes that drift slowly, a little wind, and the tick of an old clock. */
function playNight(context: AudioContext) {
  const wind = context.createBufferSource();
  const air = context.createBuffer(1, context.sampleRate * 6, context.sampleRate);
  const samples = air.getChannelData(0);
  let last = 0;
  for (let i = 0; i < samples.length; i++) samples[i] = last = last * 0.985 + (Math.random() * 2 - 1) * 0.03;
  // Melt the end into the beginning, so the loop has no click.
  const melt = context.sampleRate;
  for (let i = 0; i < melt; i++) samples[samples.length - melt + i] = samples[samples.length - melt + i]! * (1 - i / melt) + samples[i]! * (i / melt);
  wind.buffer = air;
  wind.loop = true;
  wind.loopStart = 1;
  const soft = context.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 420;
  wind.connect(soft).connect(night);
  wind.start();
  for (const [pitch, wobble] of [[73.42, 0.07], [110, 0.05], [174.61, 0.031]] as const) {
    const tone = context.createOscillator();
    tone.frequency.value = pitch;
    const level = context.createGain();
    level.gain.value = 0.035;
    const drift = context.createOscillator();
    drift.frequency.value = wobble;
    const depth = context.createGain();
    depth.gain.value = 0.025;
    drift.connect(depth).connect(level.gain);
    tone.connect(level).connect(night);
    tone.start();
    drift.start();
  }
  hum = context.createGain();
  hum.gain.value = HUM[area];
  hum.connect(night);
  for (const [pitch, volume] of [[100, 0.5], [200, 0.3], [301, 0.12]] as const) {
    const tone = context.createOscillator();
    const level = context.createGain();
    tone.frequency.value = pitch;
    level.gain.value = volume;
    tone.connect(level).connect(hum);
    tone.start();
  }
  let odd = false;
  window.setInterval(() => {
    if (document.hidden || context.state !== "running") return;
    if (area === "press") {
      // Now and then the radio on the desk crackles.
      if (Math.random() < 0.12) for (let i = 0; i < 5; i++) noise(2100 + Math.random() * 1600, context.currentTime + i * 0.05 + Math.random() * 0.04, 0.03, 0.035, 2);
      return;
    }
    if (area === "tunnel" || area === "dressing") {
      // Water drips somewhere, with an echo. In the dressing room it is one of the showers.
      if (Math.random() < (area === "tunnel" ? 0.3 : 0.16)) for (const [late, volume] of [[0, 0.05], [0.17, 0.02], [0.36, 0.009]] as const) note(1250, context.currentTime + late, 0.05, volume, "sine", 2100);
      return;
    }
    if (area === "records") {
      // The pipes along the wall knock now and then.
      if (Math.random() < 0.09) for (const late of [0, 0.14]) note(196, context.currentTime + late, 0.09, 0.035, "triangle", 120);
      return;
    }
    odd = !odd;
    noise(odd ? 2300 : 1800, context.currentTime, 0.025, 0.05, 6);
  }, 1000);
}

/** Changes the background for the place Rae is in: a clock in the museum and in the owner's suite, a radio in the press box, and drips and a hum below. */
export function setArea(to: AreaId) {
  area = to;
  if (sound) hum.gain.setTargetAtTime(HUM[to], sound.context.currentTime, 0.4);
}

/** Says these lines one after another, instead of anything still being said. */
export async function say(...cues: Cue[]) {
  hush();
  if (!sound) return;
  const mine = turn;
  const { context } = sound;
  for (const cue of cues) {
    let buffer: AudioBuffer;
    try {
      const line = (await fetchVoices(packOf(cue.id)))[cue.id];
      if (!line) continue;
      if (mine !== turn) return;
      buffer = await context.decodeAudioData(Uint8Array.from(atob(line.sound), (letter) => letter.charCodeAt(0)).buffer);
    } catch {
      continue;
    }
    if (mine !== turn) return;
    const calling = isHelper(cue.who);
    if (calling) {
      effect("ring");
      await new Promise((done) => setTimeout(done, 700));
      if (mine !== turn) return;
    }
    duck(true);
    await new Promise<void>((done) => {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(calling ? phone : voices);
      source.onended = () => done();
      source.start();
      now = { cue, source, from: context.currentTime, length: buffer.duration };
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
  if (!sound || !now) return;
  const { source } = now;
  now = null;
  source.stop();
  duck(false);
  tell();
}

/** Who is speaking, and how loudly from 0 to 1, to move their mouth. */
export function voice(): { who: Speaker; level: number } | null {
  if (!now) return null;
  meter.getByteTimeDomainData(wave);
  let sum = 0;
  for (const point of wave) sum += ((point - 128) / 128) ** 2;
  return { who: now.cue.who, level: Math.min(1, Math.sqrt(sum / wave.length) * 5) };
}

const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

/** How much of a line has been said, from 0 to 1, or null when it is not being said. */
export function useSpoken(id: string): number | null {
  const [part, setPart] = useState<number | null>(null);
  useEffect(() => {
    let frame = 0;
    const look = () => {
      cancelAnimationFrame(frame);
      if (now?.cue.id !== id) return setPart(null);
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

let foot = false;
export type Effect = "tap" | "clue" | "page" | "right" | "wrong" | "skip" | "admit" | "locked" | "door" | "lamp" | "safe" | "drawer" | "crack" | "clink" | "rub" | "floodlights" | "shimmer" | "footsteps" | "sting" | "siren" | "crowd" | "ring" | "boards" | "rug" | "concrete" | "mat" | "tile";

export function effect(name: Effect) {
  if (!sound || sound.context.state !== "running") return;
  const at = sound.context.currentTime;
  const chime = (pitches: number[], gap: number, volume: number) =>
    pitches.forEach((pitch, i) => {
      note(pitch, at + i * gap, 0.7, volume, "sine");
      note(pitch * 2.01, at + i * gap, 0.35, volume * 0.35, "sine");
    });
  if (name === "concrete" || name === "mat") {
    // Shoes in a tunnel: a dry scrape, and the walls answer.
    foot = !foot;
    const loud = name === "concrete" ? 1 : 0.6;
    for (const [late, share] of [[0, 1], [0.11, 0.28], [0.21, 0.11]] as const) {
      noise(foot ? 1500 : 1300, at + late, 0.045, 0.2 * loud * share, 0.9);
      note(foot ? 104 : 94, at + late, 0.06, 0.14 * loud * share, "sine", 52);
    }
  } else if (name === "tile") {
    foot = !foot;
    noise(foot ? 2500 : 2200, at, 0.028, 0.17, 1.3);
    note(foot ? 150 : 136, at, 0.05, 0.12, "sine", 74);
    noise(1900, at + 0.09, 0.03, 0.03, 1);
  } else if (name === "boards" || name === "rug") {
    foot = !foot;
    const hard = name === "boards";
    note(foot ? 128 : 112, at, 0.07, hard ? 0.16 : 0.09, "sine", 58);
    noise(hard ? (foot ? 950 : 820) : 330, at, hard ? 0.035 : 0.06, hard ? 0.13 : 0.1, 1.1);
  } else if (name === "tap") note(620, at, 0.05, 0.16, "triangle", 430);
  else if (name === "clue") chime([587.3, 740, 880], 0.09, 0.13);
  else if (name === "page") {
    noise(3200, at, 0.16, 0.4, 0.7, 0.05);
    noise(1700, at + 0.1, 0.12, 0.26, 0.8, 0.03);
  } else if (name === "right") {
    // The crack of a bat, then a bright chime.
    noise(1700, at, 0.05, 0.55, 1.5);
    note(240, at, 0.09, 0.3, "triangle", 110);
    chime([880, 1174.7], 0.08, 0.11);
  } else if (name === "wrong") {
    // The stumps rattle.
    [0, 0.05, 0.11, 0.19].forEach((late, i) => {
      noise(900 + i * 350, at + late, 0.05, 0.8, 5);
      note(520 - i * 60, at + late, 0.06, 0.16, "square", 300);
    });
  } else if (name === "lamp") {
    // A bolt slides back inside the safe, and its lamp comes on.
    noise(700, at, 0.06, 0.6, 2);
    note(92, at, 0.16, 0.45, "triangle", 60);
    note(66, at + 0.09, 0.2, 0.35, "sine", 44);
    chime([987.8, 1318.5], 0.07, 0.1);
  } else if (name === "drawer") {
    // A latch clicks back, and a wooden drawer slides out and stops.
    noise(2400, at, 0.018, 0.5, 4);
    for (let i = 0; i < 9; i++) noise(460 + i * 45, at + 0.05 + i * 0.026, 0.04, 0.16 + i * 0.012, 1.1);
    note(150, at + 0.3, 0.08, 0.32, "triangle", 84);
    chime([784, 1046.5], 0.08, 0.09);
  } else if (name === "clink") {
    // An old cup is moved along a wooden shelf.
    noise(620, at, 0.07, 0.2, 1);
    for (const [pitch, loud] of [[1420, 0.09], [2310, 0.05], [3570, 0.025]] as const) note(pitch * (0.94 + Math.random() * 0.12), at + 0.05, 0.22, loud, "sine");
  } else if (name === "rub") {
    // A sleeve rubs the paint away, and the gold starts to shine.
    for (let i = 0; i < 6; i++) noise(i % 2 ? 1900 : 1500, at + i * 0.17, 0.13, 0.3, 0.7, 0.05);
    [784, 1046.5, 1318.5, 1568, 2093].forEach((pitch, i) => {
      note(pitch, at + 0.95 + i * 0.1, 0.9, 0.1, "sine");
      note(pitch * 2.01, at + 0.95 + i * 0.1, 0.5, 0.035, "sine");
    });
  } else if (name === "crack") {
    // Old wood gives way.
    for (const [late, pitch] of [[0, 900], [0.07, 1500], [0.16, 700], [0.21, 2100]] as const) noise(pitch, at + late, 0.045, 0.75, 2);
    note(120, at + 0.16, 0.22, 0.5, "triangle", 58);
    for (let i = 0; i < 6; i++) noise(480 + i * 50, at + 0.3 + i * 0.03, 0.04, 0.2, 1.1);
  } else if (name === "safe") {
    // The wheel spins, the last bolt drops, and the heavy door swings out.
    for (let i = 0; i < 9; i++) noise(2600 - i * 90, at + i * 0.055, 0.02, 0.22, 5);
    noise(520, at + 0.6, 0.09, 0.8, 1.5);
    note(78, at + 0.6, 0.35, 0.5, "triangle", 42);
    for (let i = 0; i < 14; i++) note(112 + Math.sin(i * 0.9) * 22 + i * 4, at + 0.85 + i * 0.07, 0.07, 0.045, "sawtooth", 100 + i * 4);
  } else if (name === "floodlights") {
    // The big lamps clunk on, one bank after another, and the empty stands answer.
    [0, 0.42, 0.8].forEach((late, i) => {
      for (const [echo, share] of [[0, 1], [0.16, 0.3], [0.33, 0.12]] as const) {
        noise(420 - i * 40, at + late + echo, 0.09, 0.5 * share, 1.2);
        note(74 - i * 6, at + late + echo, 0.3, 0.4 * share, "triangle", 44);
      }
    });
  } else if (name === "shimmer") chime([1174.7, 1480, 1760, 2349.3], 0.12, 0.06);
  else if (name === "footsteps") {
    // Slow steps across the wooden floor, coming closer.
    for (let i = 0; i < 6; i++) {
      const loud = 0.4 + i * 0.12;
      note(i % 2 ? 128 : 112, at + 1.7 + i * 0.62, 0.08, 0.3 * loud, "sine", 56);
      noise(i % 2 ? 950 : 800, at + 1.7 + i * 0.62, 0.04, 0.26 * loud, 1.1);
    }
  } else if (name === "sting") {
    note(55, at, 1.5, 0.5, "triangle", 36);
    note(82.4, at, 1.3, 0.22, "sine", 77.8);
    noise(260, at, 0.7, 0.35, 0.7, 0.02);
  } else if (name === "siren") {
    // Two notes, over and over, coming up the road outside.
    for (let i = 0; i < 8; i++) note(i % 2 ? 466 : 622, at + i * 0.42, 0.44, 0.03 + i * 0.006, "triangle");
  } else if (name === "crowd") {
    void cheer().catch(() => {
      // Without the recording, a plainer roar has to do.
      for (const [pitch, loud, late] of [[480, 0.5, 0], [900, 0.42, 0.25], [1500, 0.2, 0.5]] as const) noise(pitch, sound!.context.currentTime + late, 4.2, loud, 0.6, 0.9);
    });
  } else if (name === "ring") {
    // The phone buzzes, and somebody picks up.
    for (let i = 0; i < 9; i++) note(i % 2 ? 480 : 440, at + i * 0.045, 0.05, 0.09, "sine");
    noise(2600, at + 0.56, 0.02, 0.3, 4);
  } else if (name === "skip") noise(1200, at, 0.22, 0.25, 0.8, 0.09);
  else if (name === "admit") chime([293.7, 440, 587.3, 698.5], 0.11, 0.12);
  else if (name === "locked") {
    [0, 0.09, 0.24].forEach((late) => {
      noise(1500, at + late, 0.03, 0.4, 3);
      note(150, at + late, 0.06, 0.25, "triangle", 90);
    });
  } else {
    // The bolt slides back, then the old hinges creak.
    noise(1300, at, 0.05, 0.5, 3);
    note(120, at + 0.02, 0.12, 0.4, "triangle", 70);
    for (let i = 0; i < 16; i++) note(190 + Math.sin(i * 1.1) * 45 + i * 9, at + 0.3 + i * 0.055, 0.05, 0.05, "sawtooth", 170 + i * 9);
    note(70, at + 1.35, 0.35, 0.4, "sine", 45);
  }
}
