import { useEffect, useState } from "react";
import { play } from "./sound";

/** Counts down to endsAt, ticking through the last five seconds. Returns the time now and the seconds left. */
export function useClock(endsAt: number): { now: number; left: number } {
  const [now, setNow] = useState(Date.now);
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (left > 0 && left <= 5) play("tick");
  }, [left]);

  return { now, left };
}
