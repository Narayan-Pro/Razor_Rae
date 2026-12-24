import { useEffect, useRef, useState } from "react";
import { AnswerBox } from "../../shared/AnswerBox";
import { pickFresh } from "../../shared/pick";
import { bowled, hitSix, Stadium } from "../../shared/Stadium";
import { play, startMusic, stopMusic } from "../../shared/sound";
import { load, save } from "../../shared/storage";
import { isComplete, isOver, livesLeft, RULES, score, startRound, tryName, type Heading, type Round } from "./engine";

/** How long the last shot stays on screen before the result, in milliseconds. */
const LAST_SHOT = 900;

export function Top5({ headings }: { headings: Heading[] }) {
  const [round, setRound] = useState<Round>();
  const [finished, setFinished] = useState(false);

  function begin() {
    startMusic();
    const seen = load<string[]>("top5-seen", []);
    const heading = pickFresh(headings, seen);
    save("top5-seen", [...seen.filter((id) => id !== heading.id), heading.id]);
    setFinished(false);
    setRound(startRound(heading));
  }

  function finish(last: Round) {
    stopMusic();
    play("end");
    setRound(last);
    setFinished(true);
  }

  useEffect(() => stopMusic, []);

  if (!round) return <HowToPlay onPlay={begin} />;
  if (finished) return <Result round={round} onPlay={begin} />;
  return <Playing key={round.heading.id} start={round} onFinish={finish} />;
}

function HowToPlay({ onPlay }: { onPlay: () => void }) {
  return (
    <section className="intro">
      <h1>Top 5</h1>
      <p className="lead">
        You get one record. Name the five players at the top of it, in any order. There is no clock, but you have
        only {RULES.lives} lives.
      </p>
      <dl className="rules">
        <div><dt className="rule-right">+{RULES.namePoints}</dt><dd>for each player you name</dd></div>
        <div><dt className="rule-wrong">−1 life</dt><dd>for a wrong name</dd></div>
        <div><dt className="rule-right">+{RULES.lifePoints}</dt><dd>for each life left when you get all five</dd></div>
      </dl>
      <button className="big-button" onClick={onPlay}>Start</button>
    </section>
  );
}

function Lives({ left }: { left: number }) {
  return (
    <span className="lives" role="img" aria-label={`${left} of ${RULES.lives} lives left`}>
      {Array.from({ length: RULES.lives }, (_, i) => (
        <svg key={i} className={i < left ? "life" : "life life-lost"} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 3.5Q12.5 12 8 20.5M16 3.5Q11.5 12 16 20.5" />
        </svg>
      ))}
    </span>
  );
}

function Playing({ start, onFinish }: { start: Round; onFinish: (round: Round) => void }) {
  const [round, setRound] = useState(start);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<{ text: string; wrong?: boolean }>();
  const stage = useRef<HTMLDivElement>(null);
  const over = isOver(round);

  function submit() {
    if (over) return;
    const name = typed.trim();
    const { round: next, verdict } = tryName(round, name);
    setRound(next);
    if (verdict === "unclear") {
      setMessage({ text: `More than one player fits ${name}. Type the full name.` });
      return;
    }
    setTyped("");
    if (verdict === "right") {
      play("right");
      hitSix(stage.current);
      setMessage({ text: `${next.found.at(-1)!} is in the top 5` });
    } else if (verdict === "level") {
      setMessage({ text: `${name} is level with a player you named. That place is filled.` });
    } else if (verdict === "already") {
      setMessage({ text: `You already tried ${name}` });
    } else {
      play("wrong");
      bowled(stage.current);
      setMessage({ text: `${name} is not in the top 5`, wrong: true });
    }
  }

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => onFinish(round), round.gaveUp ? 0 : LAST_SHOT);
    return () => window.clearTimeout(id);
  }, [over]);

  return (
    <Stadium
      stage={stage}
      screen={
        <>
          <div className="scoreboard">
            <div><span className="big-number">{round.found.length}</span><span className="unit">of 5 named</span></div>
            <Lives left={livesLeft(round)} />
          </div>
          <h1 className="question condition">{round.heading.text}</h1>
          {round.heading.note && <p className="condition-note">{round.heading.note}</p>}
          <ul className="places" aria-label="Players you have named">
            {round.heading.places.map((_, i) => (
              <li key={i} className={round.found[i] ? "place-filled" : undefined}>
                {round.found[i] ?? <span className="hidden-text">Empty place</span>}
              </li>
            ))}
          </ul>
        </>
      }
      answer={
        <AnswerBox
          value={typed}
          mark={message?.wrong ? "wrong" : undefined}
          onType={(value) => {
            setTyped(value);
            setMessage(undefined);
          }}
          onAnswer={submit}
        />
      }
      under={
        <div className="under-answer">
          <p role="status">{message?.text}</p>
          <button className="skip" onClick={() => setRound({ ...round, gaveUp: true })} disabled={over}>Give up</button>
        </div>
      }
    />
  );
}

function Result({ round, onPlay }: { round: Round; onPlay: () => void }) {
  const { heading, found, misses } = round;
  const all = isComplete(round);
  const lives = livesLeft(round);

  return (
    <section className="result">
      <h1>{all ? "You got the top 5" : round.gaveUp ? "Round over" : "Out of lives"}</h1>
      <p className="final-score"><span className="big-number">{score(round)}</span><span className="unit">points</span></p>
      <p className="tally">
        {found.length} of 5 named{all && `, with ${lives} ${lives === 1 ? "life" : "lives"} left`}
      </p>
      <button className="big-button" onClick={onPlay}>Play another</button>
      <h2>{heading.text}</h2>
      {heading.note && <p className="condition-note">{heading.note}</p>}
      <ul className="answers">
        {heading.places.map((players) => {
          const named = players.find((player) => found.includes(player));
          return (
            <li key={players[0]}>
              {named ? (
                <span className="mark mark-right" role="img" aria-label="named">✓</span>
              ) : (
                <span className="mark mark-unanswered" role="img" aria-label="missed">✗</span>
              )}
              <span>{players.join(" or ")}</span>
            </li>
          );
        })}
      </ul>
      {misses.length > 0 && <p className="you-typed">Not in the top 5: {misses.join(", ")}</p>}
    </section>
  );
}
