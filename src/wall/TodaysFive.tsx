import { useMemo, useState, type ComponentType } from "react";
import { load } from "../shared/storage";
import { Drawing, Tally } from "./chalk";
import { addRound, DAY_POINTS, dayNumber, isDone, MOST, readToday, seeded, shareText, sum, type DayTurn, type Streak } from "./day";
import { GAMES, type GameId } from "./games";
import { DAY_LEADS, said } from "./lines";
import { NAME } from "./name";
import { effect, useSay } from "./sound";
import { Words } from "./Speech";

export function TodaysFive({ play }: { play: Record<GameId, ComponentType<{ today?: DayTurn }>> }) {
  const [today, setToday] = useState(() => readToday(dayNumber(new Date())));
  const [playing, setPlaying] = useState(false);
  const round = today.points.length;
  const turn = useMemo((): DayTurn => ({
    day: today.day,
    random: seeded(today.day * GAMES.length + round),
    next: round === GAMES.length - 1 ? "See my score" : "Back to today’s five",
    done(points) {
      setToday(addRound(today, points));
      setPlaying(false);
      scrollTo(0, 0);
    },
  }), [today]);

  if (isDone(today)) return <Score today={today} />;
  const game = GAMES[round]!;
  if (playing) {
    const Play = play[game.id];
    return <Play today={turn} />;
  }
  return <Next key={round} points={today.points} start={() => (effect("tap"), scrollTo(0, 0), setPlaying(true))} />;
}

/** The five rounds, with the points for each one that is over. */
function Rounds({ points }: { points: number[] }) {
  return (
    <ol className="rounds">
      {GAMES.map(({ id, name }, i) => (
        <li key={id} className={i < points.length ? "over" : i === points.length ? "next" : undefined} aria-current={i === points.length ? "step" : undefined}>
          <Drawing of={id} />
          <span>{name}</span>
          {i < points.length && <strong>{points[i]}<span className="unseen"> out of {DAY_POINTS}</span></strong>}
        </li>
      ))}
    </ol>
  );
}

function Next({ points, start }: { points: number[]; start: () => void }) {
  const game = GAMES[points.length]!;
  const line = `day-${game.id}`;
  const opening = points.length === 0;
  useSay(...(opening ? ["day-start", line] : [line]));
  return (
    <section className="day">
      <h1>Today’s five</h1>
      {opening && <p className="soft"><Words id="day-start" text={said("day-start")} /></p>}
      <Rounds points={points} />
      <h2>{points.length + 1}. {game.name}</h2>
      <p className="lead"><Words id={line} text={DAY_LEADS[game.id]} /></p>
      <button className="button go" autoFocus={!opening} onClick={start}>{game.id === "one-minute-quiz" ? "Start the clock" : "Play this one"}</button>
    </section>
  );
}

function Score({ today }: { today: { day: number; points: number[] } }) {
  const [message, setMessage] = useState("");
  const days = load<Streak | null>("streak", null)?.days ?? 1;
  useSay("day-done");

  async function share() {
    effect("tap");
    const text = shareText(NAME, today, location.href.replace(/#.*/, ""));
    // Phones have a proper share menu. On a computer it is quicker to paste.
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        return await navigator.share({ text });
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Copied. Paste it to your friends.");
    } catch {
      setMessage(text);
    }
  }

  return (
    <section className="day">
      <h1>Today’s five</h1>
      <p className="final"><strong>{sum(today)}</strong> out of {MOST}</p>
      <Rounds points={today.points} />
      {days > 1 && <p className="streak"><Tally count={Math.min(days, 25)} /> {days} days in a row</p>}
      <p className="soft"><Words id="day-done" text={said("day-done")} /></p>
      <div className="buttons pair">
        <button className="button go" onClick={share}>Share my score</button>
        <a className="button" href="#">Play the other games</a>
      </div>
      <p role="status" className="copied">{message}</p>
    </section>
  );
}
