// The clock of the game, which stands still while the game is paused.
import { useEffect, useState } from "react";
import { freezeSound, play } from "../../shared/sound";

let stoppedAt: number | null = null;
let missed = 0;

/** The time in milliseconds, without the time spent in the pause menu. */
export const gameNow = (): number => (stoppedAt ?? Date.now()) - missed;

export function pauseClock() {
  stoppedAt ??= Date.now();
  freezeSound(true);
}

/** Lets the menu be read aloud. The clock still waits. */
export const soundInMenu = () => freezeSound(false);

export function resumeClock() {
  if (stoppedAt !== null) missed += Date.now() - stoppedAt;
  stoppedAt = null;
  freezeSound(false);
}

/** Counts down to endsAt, ticking through the last five seconds, and waits while the game is paused. */
export function useGameClock(endsAt: number): { now: number; left: number } {
  const [now, setNow] = useState(gameNow);
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  useEffect(() => {
    const timer = setInterval(() => setNow(gameNow()), 100);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (left > 0 && left <= 5) play("tick");
  }, [left]);
  return { now, left };
}
