// What Rae does beside the quick games. The Shell draws them, and the games say how they feel.
import { useSyncExternalStore } from "react";

export type Mood = "think" | "cheer" | "proud" | "oops";

let mood: Mood = "proud";
let timer = 0;
const listeners = new Set<() => void>();

function set(to: Mood) {
  if (to === mood) return;
  mood = to;
  listeners.forEach((listener) => listener());
}

/** Changes the pose for good. */
export function pose(to: Mood) {
  clearTimeout(timer);
  set(to);
}

/** Cheers or winces for a moment, then goes back to thinking. */
export function react(right: boolean) {
  pose(right ? "cheer" : "oops");
  timer = window.setTimeout(() => set("think"), 1500);
}

export function useMood(): Mood {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => mood);
}
