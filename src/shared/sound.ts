// All sound is made in the browser, so there are no music files to download or license.
import { load, save } from "./storage";

const STEP = 60 / 124 / 4; // A quarter of a beat at 124 beats a minute, in seconds.
/** The horn call: at which of the 64 steps, which note (as a MIDI number), and for how many steps. */
const HORNS: Record<number, [note: number, steps: number]> = {
  0: [62, 2], 3: [62, 1], 4: [65, 2], 6: [69, 2], 8: [67, 3], 11: [65, 1], 12: [62, 3],
  32: [62, 2], 35: [65, 1], 36: [69, 2], 38: [72, 2], 40: [74, 4], 45: [72, 1], 46: [69, 4],
};
const BASS = [38, 38, 41, 36];
const LOW_DRUM = [0, 6, 8, 14];
const HIGH_DRUM = [3, 6, 10, 11, 14];
const CLAPS = [0, 4, 6, 8, 12];

let context: AudioContext | undefined;
let output: GainNode;
let hiss: AudioBuffer;
let timer: number | undefined;
let step = 0;
let nextTime = 0;
let on = load("sound", true);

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
function note(freq: number, at: number, length: number, volume: number, type: OscillatorType, slideTo?: number) {
  const osc = context!.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + length);
  osc.connect(fade(volume, at, 0.004, length));
  osc.start(at);
  osc.stop(at + length + 0.1);
}

/** Filtered noise: claps, the crack of the bat and the roar of the crowd. */
function noise(freq: number, at: number, length: number, volume: number, width = 1, rise = 0.003) {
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

function scheduleMusic() {
  while (nextTime < context!.currentTime + 0.3) {
    const place = step % 64;
    const inBar = place % 16;
    if (LOW_DRUM.includes(inBar)) note(150, nextTime, 0.2, 0.5, "sine", 48);
    if (HIGH_DRUM.includes(inBar)) note(330, nextTime, 0.07, 0.12, "triangle", 240);
    // The crowd claps back after each horn call.
    if (((place >= 16 && place < 32) || place >= 52) && CLAPS.includes(inBar)) {
      for (const late of [0, 0.012, 0.024]) noise(1500, nextTime + late, 0.09, 0.13, 1.2);
    }
    if (inBar % 8 === 0) note(pitch(BASS[Math.floor(place / 16)]!), nextTime, 0.3, 0.2, "triangle");
    const call = HORNS[place];
    if (call) horn(call[0], nextTime, call[1] * STEP * 1.1);
    step++;
    nextTime += STEP;
  }
}

/** Browsers only allow sound after a tap, so call this from a button press. */
export function startMusic() {
  if (!context) {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = on ? 1 : 0;
    output.connect(context.destination);
    hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = hiss.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void context!.suspend();
      else void context!.resume();
    });
  }
  void context.resume();
  stopMusic();
  step = 0;
  nextTime = context.currentTime + 0.05;
  timer = window.setInterval(scheduleMusic, 100);
}

export function stopMusic() {
  window.clearInterval(timer);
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
