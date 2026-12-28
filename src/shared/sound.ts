// The tune is our own. The other sounds are made in the browser.
import lateChill from "./music/late-chill.mp3";
import { load, save } from "./storage";

/** The exact length of the tune in seconds, so it repeats on the beat. */
const TUNE_LENGTH = 46.8293;

/** Quieter than the bat and the crowd, so those stand out. */
const MUSIC_VOLUME = 0.45;
/** How long the music takes to fade out, in seconds. */
const FADE = 0.3;

let context: AudioContext | undefined;
let output: GainNode;
let hiss: AudioBuffer;
let on = load("sound", true);
let wanted = false;
/** The game is paused, so everything waits where it is. */
let frozen = false;
let playing: { source: AudioBufferSourceNode; gain: GainNode } | undefined;
let tune: Promise<AudioBuffer> | undefined;

const pitch = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Turns a sound up and then lets it fade. */
function fade(volume: number, at: number, rise: number, fall: number): GainNode {
  const gain = context!.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + rise);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + rise + fall);
  gain.connect(output);
  return gain;
}

/** A plain note. With "slideTo" it drops in pitch, like a drum. */
export function note(freq: number, at: number, length: number, volume: number, type: OscillatorType, slideTo?: number) {
  const osc = context!.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + length);
  osc.connect(fade(volume, at, 0.004, length));
  osc.start(at);
  osc.stop(at + length + 0.1);
}

/** Filtered noise: claps, the crack of the bat and the roar of the crowd. */
export function noise(freq: number, at: number, length: number, volume: number, width = 1, rise = 0.003) {
  const source = context!.createBufferSource();
  const filter = context!.createBiquadFilter();
  source.buffer = hiss;
  source.loop = true;
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = width;
  source.connect(filter).connect(fade(volume, at, rise, length));
  source.start(at, Math.random());
  source.stop(at + rise + length + 0.05);
}

function horn(midi: number, at: number, length: number) {
  for (const detune of [-7, 7]) {
    const osc = context!.createOscillator();
    const filter = context!.createBiquadFilter();
    osc.type = "sawtooth";
    osc.frequency.value = pitch(midi);
    osc.detune.value = detune;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(700, at);
    filter.frequency.linearRampToValueAtTime(2400, at + 0.06);
    osc.connect(filter).connect(fade(0.075, at, 0.03, length));
    osc.start(at);
    osc.stop(at + length + 0.2);
  }
}

/** Loads the tune once and keeps it. A failed download is tried again next time. */
function fetchTune(): Promise<AudioBuffer> {
  return (tune ??= fetch(lateChill)
    .then((response) => response.arrayBuffer())
    .then((bytes) => context!.decodeAudioData(bytes))
    .catch((error: unknown) => {
      tune = undefined;
      throw error;
    }));
}

async function playTune() {
  wanted = true;
  const buffer = await fetchTune().catch(() => undefined);
  // The round may have ended while the tune was loading.
  if (!buffer || !wanted) return;
  stopMusic();
  wanted = true;
  const source = context!.createBufferSource();
  const gain = context!.createGain();
  source.buffer = buffer;
  source.loop = true;
  // Some browsers keep the short silence that MP3 files start with, so skip it.
  source.loopStart = Math.min(0.025, Math.max(0, buffer.duration - TUNE_LENGTH));
  source.loopEnd = source.loopStart + TUNE_LENGTH;
  gain.gain.value = MUSIC_VOLUME;
  source.connect(gain).connect(output);
  source.start(0, source.loopStart);
  playing = { source, gain };
}

/** Gets the sound ready. Browsers only allow sound after a tap, so call this from a button press. */
export function wakeSound(): { context: AudioContext; output: GainNode } {
  if (!context) {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = on ? 1 : 0;
    output.connect(context.destination);
    hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = hiss.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || frozen) void context!.suspend();
      else void context!.resume();
    });
  }
  void context.resume();
  return { context, output };
}

/** Holds every sound where it is, or lets it go on. */
export function freezeSound(value: boolean) {
  frozen = value;
  if (value) void context?.suspend();
  else if (!document.hidden) void context?.resume();
}

/** Starts the music. Call this from a button press too. */
export function startMusic() {
  wakeSound();
  void playTune();
}

export function stopMusic() {
  wanted = false;
  if (!playing) return;
  const { source, gain } = playing;
  const end = context!.currentTime + FADE;
  gain.gain.setValueAtTime(MUSIC_VOLUME, context!.currentTime);
  gain.gain.linearRampToValueAtTime(0, end);
  source.stop(end);
  playing = undefined;
}

export function play(effect: "right" | "wrong" | "skip" | "tick" | "end") {
  if (!context) return;
  const now = context.currentTime;
  if (effect === "right") {
    // The bat hits the ball, then the crowd roars.
    noise(1700, now, 0.06, 0.9, 1.5);
    note(240, now, 0.1, 0.5, "triangle", 110);
    noise(750, now + 0.12, 1.5, 0.5, 0.6, 0.35);
  } else if (effect === "wrong") {
    // The stumps rattle.
    [0, 0.05, 0.11, 0.19].forEach((late, i) => {
      noise(900 + i * 350, now + late, 0.05, 0.6, 5);
      note(520 - i * 60, now + late, 0.06, 0.25, "square", 300);
    });
  } else if (effect === "skip") {
    noise(1200, now, 0.25, 0.4, 0.8, 0.1);
  } else if (effect === "tick") {
    note(900, now, 0.05, 0.2, "square");
  } else {
    [62, 69, 74].forEach((midi, i) => horn(midi, now + i * 0.16, 0.6));
  }
}

export function soundIsOn() {
  return on;
}

export function setSound(value: boolean) {
  on = value;
  save("sound", value);
  if (context) output.gain.setTargetAtTime(value ? 1 : 0, context.currentTime, 0.02);
}
