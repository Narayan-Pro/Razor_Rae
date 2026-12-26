import { useEffect, useRef, useState } from "react";
import { AnswerBox } from "../../shared/AnswerBox";
import { useClock } from "../../shared/clock";
import { pickFresh } from "../../shared/pick";
import { bowled, hitSix, Stadium } from "../../shared/Stadium";
import { play, startMusic, stopMusic } from "../../shared/sound";
import { load, save } from "../../shared/storage";
import { isOver, RULES, score, startRound, tryName, type Condition, type Round } from "./engine";

export function NameThemAll({ conditions }: { conditions: Condition[] }) {
  const [round, setRound] = useState<Round>();
  const [finished, setFinished] = useState(false);

  function begin() {
    startMusic();
    const seen = load<string[]>("names-seen", []);
    const condition = pickFresh(conditions, seen);
    save("names-seen", [...seen.filter((id) => id !== condition.id), condition.id]);
    setFinished(false);
    setRound(startRound(condition, Date.now()));
  }

  function finish(last: Round) {
    stopMusic();
    play("end");
    setRound(last);
    setFinished(true);
  }

  useEffect(() => stopMusic, []);

  if (!round) return <HowToPlay ready={conditions.length > 0} onPlay={begin} />;
  if (finished) return <Result round={round} onPlay={begin} />;
  return <Playing key={round.endsAt} start={round} onFinish={finish} />;
}

function HowToPlay({ ready, onPlay }: { ready: boolean; onPlay: () => void }) {
  return (
    <section className="intro glass">
      <h1>Name Them All</h1>
      <p className="lead">
        You get one condition. Name as many players who fit it as you can in {RULES.roundMs / 1000} seconds, in any
        order. A surname is usually enough, and small spelling mistakes are fine.
      </p>
      <dl className="rules">
        <div><dt className="rule-right">+{RULES.namePoints}</dt><dd>for each player you name</dd></div>
        <div><dt>0</dt><dd>for a wrong name, so keep guessing</dd></div>
      </dl>
      {ready ? (
        <button className="big-button" onClick={onPlay}>Start the clock</button>
      ) : (
        <p className="notice">The lists are still being checked. Come back soon to play.</p>
      )}
    </section>
  );
}

function Playing({ start, onFinish }: { start: Round; onFinish: (round: Round) => void }) {
  const [round, setRound] = useState(start);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<{ text: string; wrong?: boolean }>();
  const { now, left } = useClock(round.endsAt);
  const ended = useRef(false);
  const stage = useRef<HTMLDivElement>(null);
  const total = round.condition.players.length;

  function submit() {
    const name = typed.trim();
    const { round: next, verdict } = tryName(round, name, Date.now());
    setRound(next);
    if (verdict === "unclear") {
      setMessage({ text: `More than one player fits ${name}. Type the full name.` });
      return;
    }
    setTyped("");
    if (verdict === "right") {
      play("right");
      hitSix(stage.current);
      setMessage({ text: `${next.found.at(-1)!.name} is on the list` });
    } else if (verdict === "already") {
      setMessage({ text: `You already have ${name}` });
    } else {
      play("wrong");
      bowled(stage.current);
      setMessage({ text: `${name} is not on the list`, wrong: true });
    }
  }

  useEffect(() => {
    if (ended.current || !isOver(round, now)) return;
    ended.current = true;
    onFinish(round);
  });

  return (
    <Stadium
      stage={stage}
      screen={
        <>
          <div className={left <= 5 ? "scoreboard late" : "scoreboard"}>
            <div><span className="big-number" role="timer">{left}</span><span className="unit">seconds</span></div>
            <div><span className="big-number">{round.found.length}</span><span className="unit">of {total} named</span></div>
          </div>
          <h1 className="question condition">{round.condition.text}</h1>
          {round.condition.note && <p className="condition-note">{round.condition.note}</p>}
          <ul className="named" aria-label="Players you have named">
            {round.found.toReversed().map((player) => <li key={player.name}>{player.name}</li>)}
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
      under={<div className="under-answer"><p role="status">{message?.text}</p></div>}
    />
  );
}

function Result({ round, onPlay }: { round: Round; onPlay: () => void }) {
  const { condition, found, misses } = round;
  const key = `names-best-${condition.id}`;
  const [oldBest] = useState(() => load(key, 0));
  const isBest = found.length > oldBest;
  useEffect(() => {
    if (isBest) save(key, found.length);
  }, []);
  const all = found.length === condition.players.length;

  return (
    <section className="result glass">
      <h1>{all ? "You named them all" : isBest ? "New best for this list" : "Time’s up"}</h1>
      <p className="final-score"><span className="big-number">{score(round)}</span><span className="unit">points</span></p>
      <p className="tally">
        {found.length} of {condition.players.length} named
        {!isBest && oldBest > found.length && `, your best is ${oldBest}`}
      </p>
      <button className="big-button" onClick={onPlay}>Play another list</button>
      <h2>{condition.text}</h2>
      {condition.note && <p className="condition-note">{condition.note}</p>}
      {found.length > 0 && (
        <ul className="answers">
          {found.map((player) => (
            <li key={player.name}>
              <span className="mark mark-right" role="img" aria-label="named">✓</span>
              <span>{player.name}<span className="stat">{player.stat}</span></span>
            </li>
          ))}
        </ul>
      )}
      {/* The missed names stay hidden, so the list is still worth playing again. */}
      {!all && <p>{condition.players.length - found.length} still to find. You may get this list again.</p>}
      {misses.length > 0 && <p className="you-typed">Not on the list: {misses.join(", ")}</p>}
    </section>
  );
}
