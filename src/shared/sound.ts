// The sound switch, and the notes and noises that every effect is made of. The effects themselves are in games/museum/audio.ts.
import { load, save } from "./storage";

let context: AudioContext | undefined;
let output: GainNode;
let hiss: AudioBuffer;
let on = load("sound", true);
/** The game is paused, so everything waits where it is. */
let frozen = false;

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

/** The last seconds of a clock. */
export function tick() {
  if (context) note(900, context.currentTime, 0.05, 0.2, "square");
}

export function soundIsOn() {
  return on;
}

export function setSound(value: boolean) {
  on = value;
  save("sound", value);
  if (context) output.gain.setTargetAtTime(value ? 1 : 0, context.currentTime, 0.02);
}
