import type { DayTurn } from "./day";
import { DAY_POINTS } from "./day";
import { effect } from "./sound";

/** The button at the end of a game: play it again, or go on with Today's five. */
export function Onward({ today, points, again, label }: { today?: DayTurn; points: number; again: () => void; label: string }) {
  if (!today) return <button className="button go" onClick={again}>{label}</button>;
  return (
    <>
      <p className="for-today"><strong>{points}</strong> out of {DAY_POINTS} for today</p>
      <button className="button go" autoFocus onClick={() => (effect("tap"), today.done(points))}>{today.next}</button>
    </>
  );
}
