import type { Part } from "./challenge";
import type { DayTurn } from "./day";
import { DAY_POINTS } from "./day";
import { SendChallenge } from "./Send";
import { effect } from "./sound";

/** The buttons at the end of a game: play it again or go on with Today's five, and send it to a friend. */
export function Onward({ today, part, points, again, label }: { today?: DayTurn; part: Part; points: number; again: () => void; label: string }) {
  if (!today) {
    return (
      <>
        <button className="button go" onClick={again}>{label}</button>
        <SendChallenge day={null} parts={[part]} />
      </>
    );
  }
  return (
    <>
      <p className="for-today"><strong>{points}</strong> out of {DAY_POINTS} for today</p>
      <button className="button go" autoFocus onClick={() => (effect("tap"), today.done(points, part))}>{today.next}</button>
      <SendChallenge day={today.day} parts={[part]} />
    </>
  );
}
