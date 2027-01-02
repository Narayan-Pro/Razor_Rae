import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { load } from "../shared/storage";
import { Drawing, Tally } from "./chalk";
import { addRound, DAY_POINTS, dayNumber, isDone, left, MOST, readToday, seeded, shareText, sum, type DayTurn, type Streak, type Today } from "./day";
import { GAMES, type GameId } from "./games";
import { DAY_LEADS } from "./lines";
import { NAME } from "./name";
import { SendToday } from "./Send";
import { effect } from "./sound";

export function TodaysFive({ play }: { play: Record<GameId, ComponentType<{ today?: DayTurn }>> }) {
  const [today, setToday] = useState(() => readToday(dayNumber(new Date())));
  /** The place in GAMES of the game that is on, or that was on last. */
  const [round, setRound] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const turn = useMemo((): DayTurn => ({
    day: today.day,
    random: seeded(today.day * GAMES.length + (round ?? 0)),
    next: left(today) === 1 ? "See my score" : "Back to today’s five",
    done(points, part) {
      setToday(addRound(today, round!, points, part));
      setPlaying(false);
      scrollTo(0, 0);
    },
  }), [today, round]);

  if (isDone(today)) return <Score today={today} />;
  if (playing) {
    const Play = play[GAMES[round!]!.id];
    return <Play today={turn} />;
  }
  return (
    <Choice
      title="Today’s five"
      lead="Five short games, the same for everybody. Start with any one you like."
      points={today.points}
      back={round !== null}
      start={(game) => {
        effect("tap");
        scrollTo(0, 0);
        setRound(game);
        setPlaying(true);
      }}
    >
      <SendToday today={today} />
    </Choice>
  );
}

/** The five games, to play in any order. Each one can be played once. */
export function Choice({ title, lead, points: all, back, start, children }: {
  title: string;
  lead: string;
  points: Today["points"];
  back: boolean;
  start: (game: number) => void;
  children?: ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  // After a game the keyboard goes on with the first one that is left.
  useEffect(() => {
    if (back) list.current!.querySelector<HTMLButtonElement>("button:enabled")!.focus({ preventScroll: true });
  }, []);
  const begun = all.some((one) => one !== null);
  const so = all.reduce<number>((sum, one) => sum + (one ?? 0), 0);
  return (
    <section className="day">
      <h1>{title}</h1>
      <p className="soft">{begun ? `${so} ${so === 1 ? "point" : "points"} so far. Pick any game that is left.` : lead}</p>
      <ul className="choice" ref={list}>
        {GAMES.map(({ id, name }, i) => {
          const points = all[i]!;
          const over = points !== null;
          return (
            <li key={id}>
              <button disabled={over} onClick={() => start(i)}>
                <Drawing of={id} />
                <strong>{name}</strong>
                <span>{over ? "Played" : DAY_LEADS[id]}</span>
                <em>{over ? <>{points}<span className="unseen"> out of {DAY_POINTS}</span><span aria-hidden="true">/{DAY_POINTS}</span></> : "Play"}</em>
              </button>
            </li>
          );
        })}
      </ul>
      {children}
    </section>
  );
}

/** The five games with the points for each. */
function Rounds({ points }: { points: Today["points"] }) {
  return (
    <ol className="rounds">
      {GAMES.map(({ id, name }, i) => (
        <li key={id}>
          <strong>{points[i]}<span className="unseen"> out of {DAY_POINTS}</span></strong>
          <span>{name}</span>
        </li>
      ))}
    </ol>
  );
}

function Score({ today }: { today: Today }) {
  const [message, setMessage] = useState("");
  const days = load<Streak | null>("streak", null)?.days ?? 1;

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
      <p className="soft">That’s all five. Come back tomorrow for the next lot.</p>
      <div className="buttons pair">
        <button className="button go" onClick={share}>Share my score</button>
        <a className="button" href="#">Play the other games</a>
      </div>
      <p role="status" className="copied">{message}</p>
      <SendToday today={today} />
    </section>
  );
}
