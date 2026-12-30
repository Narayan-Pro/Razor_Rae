import { useEffect, useRef, useState } from "react";
import picture from "../../home/board.jpg";
import { Intro } from "../../shared/Intro";
import { Lives } from "../../shared/Lives";
import { pose, react } from "../../shared/rae";
import { load, save } from "../../shared/storage";
import { effect, fetchVoices, hush, say, setTune, startAudio } from "../museum/audio";
import { askLine, HIGHER, listLine, statName, tellLine, total, winner, type Call, type NumbersId } from "../museum/higher";
import { SUSPECTS } from "../museum/interview";
import { Speech } from "../museum/Speech";
import { Arrow, Player } from "../museum/Versus";
import { call, goOn, isOver, livesLeft, RULES, startRun, type Run } from "./engine";

const WHO = "commentator";
const { topics, yes, no } = SUSPECTS[WHO];
const bestKey = (topic: NumbersId) => `higher-best-${topic}`;

export function HigherOrLower() {
  const [run, setRun] = useState<Run>();
  const [finished, setFinished] = useState(false);

  function begin(topic: NumbersId) {
    startAudio();
    effect("tap");
    setTune("question");
    pose("think");
    void fetchVoices(topic).catch(() => {});
    setFinished(false);
    setRun(startRun(topic));
  }

  function finish() {
    setTune("search");
    pose("proud");
    setFinished(true);
  }

  if (!run) {
    return (
      <Intro
        name="Higher or Lower"
        picture={picture}
        lead="Two players, one stat. Does the new one have more or fewer? Whoever has more stays on, and somebody else comes in to face them."
        rules={[["+1", "for every right call"], ["−1 life", `for a wrong one. You have ${RULES.lives}, and no clock`], [`${HIGHER.retiresAfter} wins`, "in a row, and a player retires"]]}
      >
        <Topics label="Which numbers do you know best?" pick={begin} />
      </Intro>
    );
  }
  if (finished) return <Result run={run} again={begin} />;
  return <Playing run={run} change={setRun} finish={finish} />;
}

function Topics({ label, pick }: { label: string; pick: (topic: NumbersId) => void }) {
  return (
    <>
      <h2 id="topics">{label}</h2>
      <div className="topics" role="group" aria-labelledby="topics">
        {topics.map(({ id, name, about }) => (
          <button key={id} className="topic" onClick={() => pick(id as NumbersId)}>
            <strong>{name}</strong>
            <span>{about}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function Playing({ run, change, finish }: { run: Run; change: (run: Run) => void; finish: () => void }) {
  const { game, topic } = run;
  const { left, next, called, wins } = game;
  const best = winner(game);
  const buttons = useRef<HTMLDivElement>(null);
  /** What the commentator says about the last call. */
  const [verdict, setVerdict] = useState("");

  // The button that was pressed is replaced each time, so give the keyboard the first of the new ones.
  useEffect(() => buttons.current?.querySelector("button")?.focus({ preventScroll: true }), [called]);
  useEffect(() => {
    if (called) return;
    void say(...(wins === 0 ? [listLine(left.stat), tellLine(left)] : []).concat(askLine(topic, next)).map((id) => ({ who: WHO, id }) as const));
  }, [left, next, called]);
  useEffect(() => hush, []);

  function decide(made: Call) {
    const after = call(run, made);
    const right = after.game.called!.right;
    const id = right ? `${WHO}-yes-${(after.right - 1) % yes.length}` : `${WHO}-no-${(after.wrong - 1) % no.length}`;
    effect(right ? "right" : "wrong");
    react(right);
    setVerdict(id);
    void say({ who: WHO, id }, { who: WHO, id: tellLine(next) });
    change(after);
  }

  return (
    <section className="card play">
      <div className="scores">
        <p><strong>{run.right}</strong> {run.right === 1 ? "right call" : "right calls"}</p>
        <Lives left={livesLeft(run)} of={RULES.lives} />
      </div>
      <h1 className="question">Most {statName(left.stat)}</h1>
      <div className="versus">
        <Player key={`left-${left.name}`} card={left} shown won={called ? best.card === left : null} note={wins > 0 ? `${wins} ${wins === 1 ? "win" : "wins"}` : ""} />
        <Player key={next.name} card={next} shown={called !== null} won={called ? best.card === next : null} note="" />
      </div>
      <p className="unseen">Does {next.name} have more {statName(left.stat)} than {left.name}, or fewer?</p>
      <div role="status">
        {called ? <Speech id={verdict} /> : <Speech id={askLine(topic, next)} who={WHO} text={`What about ${next.name}?`} />}
        {called && <p className="unseen">{next.name}, {total(next.value)}.</p>}
      </div>
      <div className="buttons calls" ref={buttons}>
        {called ? (
          <button key="on" className="main-button" onClick={() => (isOver(run) ? finish() : (effect("tap"), pose("think"), change(goOn(run))))}>
            {isOver(run) ? "See how you did" : best.retires ? "New list" : "Next player"}
          </button>
        ) : (
          <>
            <button key="higher" className="main-button" onClick={() => decide("higher")}><Arrow />Higher</button>
            <button key="lower" className="main-button" onClick={() => decide("lower")}><Arrow down />Lower</button>
          </>
        )}
      </div>
    </section>
  );
}

function Result({ run, again }: { run: Run; again: (topic: NumbersId) => void }) {
  const [oldBest] = useState(() => load(bestKey(run.topic), 0));
  const isBest = run.right > oldBest;
  useEffect(() => {
    effect(isBest ? "crowd" : "admit");
    if (isBest) save(bestKey(run.topic), run.right);
  }, []);
  return (
    <section className="card result">
      <h1>{isBest ? "Your best run yet" : "That’s the third wicket"}</h1>
      <p className="final-score"><strong>{run.right}</strong> {run.right === 1 ? "right call" : "right calls"}</p>
      <p className="soft">{topics.find(({ id }) => id === run.topic)!.name}{!isBest && oldBest > 0 && `. Your best is ${oldBest}`}</p>
      <button className="main-button" onClick={() => again(run.topic)}>Play again</button>
      <Topics label="Or choose your numbers" pick={again} />
    </section>
  );
}
