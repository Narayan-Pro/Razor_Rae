// All sound is made in the browser, so there are no music files to download or license.
import { load, save } from "./storage";

const BEAT = 60 / 104 / 2; // Half a beat at 104 beats a minute, in seconds.
const BASS = [55, 0, 55, 65.41, 0, 55, 73.42, 0, 49, 0, 49, 58.27, 0, 49, 65.41, 0];
const CHORDS = [
  [220, 261.63, 329.63],
  [196, 233.08, 293.66],
];

let context: AudioContext | undefined;
let output: GainNode;
let timer: number | undefined;
let step = 0;
let nextTime = 0;
let on = load("sound", true);

function note(freq: number, at: number, length: number, volume: number, type: OscillatorType) {
  const osc = context!.createOscillator();
  const gain = context!.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(output);
  osc.start(at);
  osc.stop(at + length);
}

function scheduleMusic() {
  while (nextTime < context!.currentTime + 0.3) {
    const bass = BASS[step % 16]!;
    if (bass) note(bass, nextTime, 0.32, 0.22, "triangle");
    if (step % 8 === 0) {
      for (const freq of CHORDS[Math.floor(step / 8) % 2]!) note(freq, nextTime, 1.9, 0.035, "sine");
    }
    if (step % 2 === 1) note(6200, nextTime, 0.03, 0.012, "square");
    step++;
    nextTime += BEAT;
  }
}

/** Browsers only allow sound after a tap, so call this from a button press. */
export function startMusic() {
  if (!context) {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = on ? 1 : 0;
    output.connect(context.destination);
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
    note(659.25, now, 0.14, 0.16, "sine");
    note(987.77, now + 0.08, 0.22, 0.16, "sine");
  } else if (effect === "wrong") {
    note(155.56, now, 0.28, 0.2, "sawtooth");
  } else if (effect === "skip") {
    note(392, now, 0.1, 0.1, "sine");
  } else if (effect === "tick") {
    note(1200, now, 0.05, 0.08, "square");
  } else {
    [523.25, 659.25, 783.99].forEach((freq, i) => note(freq, now + i * 0.12, 0.5, 0.15, "sine"));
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
