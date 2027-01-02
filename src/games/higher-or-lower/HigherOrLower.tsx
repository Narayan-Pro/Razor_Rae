import { useEffect, useRef, useState } from "react";
import { load, save } from "../../shared/storage";
import { throwBall } from "../../wall/ball";
import { Tally, Wickets } from "../../wall/chalk";
import { DAY_POINTS, type DayTurn } from "../../wall/day";
import { Intro } from "../../wall/Intro";
import { bestOf, keepBest, levelName, LEVELS, seenKey, type LevelId } from "../../wall/levels";
import { Levels, OtherLevels } from "../../wall/LevelButtons";
import { Onward } from "../../wall/Onward";
import { SendChallenge } from "../../wall/Send";
import { effect } from "../../wall/sound";
import type { Turns } from "../../wall/Duel";
import { HIGHER, statName, total, winner, type Call } from "../museum/higher";
import { Arrow, Player } from "../museum/Versus";
import { pack, startDuel } from "./duel";
import { call, goOn, isOver, livesLeft, RULES, startRun, type Run } from "./engine";

const GAME = "higher-or-lower";
const YES = ["That’s out of the park!", "Right you are.", "Lovely shot.", "Yes! Right off the middle."];
const NO = ["No. That’s hit the stumps.", "Edged, and caught behind.", "That one went straight past the bat."];

export function HigherOrLower({ today, duel }: Turns) {
  const [run, setRun] = useState<Run | undefined>(() => (duel ? startDuel(duel.level, duel.asked) : today && startRun(LEVELS[today.day % LEVELS.length]!.id, today.random, DAY_POINTS)));
  const [finished, setFinished] = useState(false);

  function begin(level: LevelId) {
    effect("tap");
    setFinished(false);
    setRun(startRun(level, undefined, undefined, load<string[]>(seenKey(GAME, level), [])));
  }

  // Remember who has been on, so that the next game brings on other players.
  useEffect(() => {
    if (run && !today && !duel) save(seenKey(GAME, run.level), run.game.used);
  }, [run?.game.used]);

  if (!run) {
    return (
      <Intro game={GAME} rules={[["+1", "for every right call"], [`${RULES.lives} wickets`, "and you lose one for a wrong call"], [`${HIGHER.retiresAfter} wins`, "in a row, and a player retires"]]}>
        <Levels game={GAME} pick={begin} />
      </Intro>
    );
  }
  if (finished) return <Result run={run} again={begin} today={today} />;
  return <Playing run={run} change={setRun} finish={() => (duel ? duel.done(pack(run)) : setFinished(true))} random={today?.random ?? duel?.random} />;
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

function Result({ run, again, today }: { run: Run; again: (level: LevelId) => void; today?: DayTurn }) {
  const [before] = useState(() => bestOf(GAME, run.level) ?? 0);
  const isBest = !today && run.right > before;
  const all = today && run.right === DAY_POINTS;
  useEffect(() => {
    effect(isBest || all ? "crowd" : "end");
    if (!today) keepBest(GAME, run.level, run.right);
  }, []);
  return (
    <section className="result">
      <div>
        <h1>{all ? "Every call right" : today ? "That’s five calls" : isBest ? "Your best run yet" : "That’s the last wicket"}</h1>
        <p className="final"><strong>{run.right}</strong> {run.right === 1 ? "right call" : "right calls"}</p>
        <Tally count={run.right} />
        {!today && <p className="soft">{levelName(run.level)} level{!isBest && before > 0 && `. Your best is ${before}`}</p>}
        <Onward today={today} points={run.right} again={() => again(run.level)} label="Play again" />
        {!today && <SendChallenge game={GAME} level={run.level} pack={pack(run)} />}
        {!today && <OtherLevels level={run.level} pick={again} />}
      </div>
    </section>
  );
}
