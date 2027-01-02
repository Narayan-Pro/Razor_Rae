import { useEffect, useRef, useState } from "react";
import { load, save } from "../../shared/storage";
import { throwBall } from "../../wall/ball";
import { Tally, Wickets } from "../../wall/chalk";
import { DAY_POINTS, takeTurns, type DayTurn } from "../../wall/day";
import { Intro } from "../../wall/Intro";
import { Onward } from "../../wall/Onward";
import { effect } from "../../wall/sound";
import { HIGHER, NUMBERS, statName, total, winner, type Call, type NumbersId } from "../museum/higher";
import { Arrow, Player } from "../museum/Versus";
import { call, goOn, isOver, livesLeft, RULES, startRun, type Run } from "./engine";

const TOPICS: { id: NumbersId; name: string; about: string }[] = [
  { id: "ipl", name: "The IPL", about: "Runs, sixes, catches, ducks and more" },
  { id: "takers", name: "Wicket takers", about: "Bowlers in the IPL, ODIs and Tests" },
  { id: "legends", name: "Legends", about: "Big totals in ODIs and Tests" },
];
const YES = ["That’s out of the park!", "Right you are.", "Lovely shot.", "Yes! Right off the middle."];
const NO = ["No. That’s hit the stumps.", "Edged, and caught behind.", "That one went straight past the bat."];
const seenKey = (topic: NumbersId) => `higher-seen-${topic}`;
export const bestKey = (topic: NumbersId) => `higher-best-${topic}`;

export function HigherOrLower({ today }: { today?: DayTurn }) {
  const [run, setRun] = useState<Run | undefined>(() => today && startRun(takeTurns(Object.keys(NUMBERS) as NumbersId[], today.day), today.random, DAY_POINTS));
  const [finished, setFinished] = useState(false);

  function begin(topic: NumbersId) {
    effect("tap");
    setFinished(false);
    setRun(startRun(topic, undefined, undefined, load<string[]>(seenKey(topic), [])));
  }

  // Remember who has been on, so that the next game brings on other players.
  useEffect(() => {
    if (run && !today) save(seenKey(run.topic), run.game.used);
  }, [run?.game.used]);

  if (!run) {
    return (
      <Intro game="higher-or-lower" rules={[["+1", "for every right call"], [`${RULES.lives} wickets`, "and you lose one for a wrong call"], [`${HIGHER.retiresAfter} wins`, "in a row, and a player retires"]]}>
        <Topics label="Which numbers do you know best?" pick={begin} />
      </Intro>
    );
  }
  if (finished) return <Result run={run} again={begin} today={today} />;
  return <Playing run={run} change={setRun} finish={() => setFinished(true)} random={today?.random} />;
}

function Topics({ label, pick }: { label: string; pick: (topic: NumbersId) => void }) {
  return (
    <>
      <h2 id="topics">{label}</h2>
      <div className="topics" role="group" aria-labelledby="topics">
        {TOPICS.map(({ id, name, about }) => (
          <button key={id} className="button topic" onClick={() => pick(id)}><strong>{name}</strong><span>{about}</span></button>
        ))}
      </div>
    </>
  );
}

function Playing({ run, change, finish, random }: { run: Run; change: (run: Run) => void; finish: () => void; random?: () => number }) {
  const { game } = run;
  const { left, next, called, wins } = game;
  const best = winner(game);
  const buttons = useRef<HTMLDivElement>(null);
  const newcomer = useRef<HTMLDivElement>(null);
  /** What is written up after the last call. */
  const [verdict, setVerdict] = useState("");

  // The button that was pressed is replaced each time, so give the keyboard the first of the new ones.
  useEffect(() => buttons.current?.querySelector("button")?.focus({ preventScroll: true }), [called]);

  function decide(made: Call) {
    const after = call(run, made);
    const right = after.game.called!.right;
    effect(right ? "right" : "wrong");
    if (right) throwBall(newcomer.current);
    setVerdict(right ? YES[(after.right - 1) % YES.length]! : NO[(after.wrong - 1) % NO.length]!);
    change(after);
  }

  return (
    <section className="play">
      <div className="scores">
        <p><strong>{run.right}</strong> <span>{run.right === 1 ? "right call" : "right calls"}</span></p>
        <Tally count={run.right} />
        {run.calls ? <p className="right">{Math.min(run.calls, run.right + run.wrong + Number(!called))} of {run.calls}</p> : <Wickets left={livesLeft(run)} of={RULES.lives} />}
      </div>
      <h1>Most {statName(left.stat)}</h1>
      <div className="versus" ref={newcomer}>
        <Player key={`left-${left.name}`} card={left} shown won={called ? best.card === left : null} note={wins > 0 ? `${wins} ${wins === 1 ? "win" : "wins"} in a row` : ""} />
        <Player key={next.name} card={next} shown={called !== null} won={called ? best.card === next : null} note="" />
      </div>
      <p className="unseen">Does {next.name} have more {statName(left.stat)} than {left.name}, or fewer?</p>
      <div role="status">
        <p className="verdict">{called ? verdict : `What about ${next.name}?`}</p>
        {called && <p className="unseen">{next.name}, {total(next.value)}.</p>}
      </div>
      <div className="buttons pair" ref={buttons}>
        {called ? (
          <button key="on" className="button go" onClick={() => (isOver(run) ? finish() : (effect("tap"), change(goOn(run, random))))}>
            {isOver(run) ? "See how you did" : best.retires ? "New list" : "Next player"}
          </button>
        ) : (
          <>
            <button key="higher" className="button go" onClick={() => decide("higher")}><Arrow />Higher</button>
            <button key="lower" className="button stop" onClick={() => decide("lower")}><Arrow down />Lower</button>
          </>
        )}
      </div>
    </section>
  );
}

function Result({ run, again, today }: { run: Run; again: (topic: NumbersId) => void; today?: DayTurn }) {
  const [oldBest] = useState(() => load(bestKey(run.topic), 0));
  const isBest = !today && run.right > oldBest;
  const all = today && run.right === DAY_POINTS;
  useEffect(() => {
    effect(isBest || all ? "crowd" : "end");
    if (isBest) save(bestKey(run.topic), run.right);
  }, []);
  return (
    <section className="result">
      <div>
        <h1>{all ? "Every call right" : today ? "That’s five calls" : isBest ? "Your best run yet" : "That’s the last wicket"}</h1>
        <p className="final"><strong>{run.right}</strong> {run.right === 1 ? "right call" : "right calls"}</p>
        <Tally count={run.right} />
        {!today && <p className="soft">{TOPICS.find(({ id }) => id === run.topic)!.name}{!isBest && oldBest > 0 && `. Your best is ${oldBest}.`}</p>}
        <Onward today={today} points={run.right} again={() => again(run.topic)} label="Play again" />
      </div>
      {!today && <div><Topics label="Or choose your numbers" pick={again} /></div>}
    </section>
  );
}
