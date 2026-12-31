import { useEffect, useRef, useState } from "react";
import { AnswerBox } from "../../shared/AnswerBox";
import { useClock } from "../../shared/clock";
import { matchAny } from "../../shared/matchName";
import { load, save } from "../../shared/storage";
import { throwBall } from "../../wall/ball";
import { Tally } from "../../wall/chalk";
import { DAY_POINTS, type DayTurn } from "../../wall/day";
import { Intro } from "../../wall/Intro";
import { questionLine } from "../../wall/lines";
import { Onward } from "../../wall/Onward";
import { effect, fetchLines, hush, say, setMusic, useSay } from "../../wall/sound";
import { Words } from "../../wall/Speech";
import {
  answerRight, answerWrong, buildDeck, closeRound, count, countMisses, currentQuestion, isOver, RULES, skip,
  startRound,
  type Outcome, type Question, type Round,
} from "./engine";

/** How long "Correct" stays on screen before the next question. */
const PAUSE_MS = 500;

export function Quiz({ questions, today }: { questions: Question[]; today?: DayTurn }) {
  const [round, setRound] = useState<Round | undefined>(() => today && startRound(buildDeck(questions, new Set(), today.random).slice(0, DAY_POINTS), Date.now()));
  const [finished, setFinished] = useState(false);

  function begin() {
    effect("tap");
    const seen = new Set(load<string[]>("quiz-seen", []));
    setFinished(false);
    setRound(startRound(buildDeck(questions, seen), Date.now()));
  }

  function finish(last: Round) {
    if (!today) {
      // Remember recent questions, but only half of them, so the order keeps changing.
      const seen = [...load<string[]>("quiz-seen", []), ...last.turns.map((t) => t.question.id)];
      save("quiz-seen", [...new Set(seen)].slice(-Math.ceil(questions.length / 2)));
    }
    setRound(last);
    setFinished(true);
  }

  if (!round) {
    return (
      <Intro game="one-minute-quiz" rules={[[`+${RULES.rightPoints}`, "for a right answer"], [`−${RULES.wrongPoints}`, "for a wrong one, then try again"], [`−${RULES.skipCostMs / 1000}s`, "off the clock if you skip"]]}>
        <button className="button go" onClick={begin}>Start the clock</button>
      </Intro>
    );
  }
  if (finished) return <Result round={round} onPlay={begin} today={today} />;
  return <Playing key={round.endsAt} start={round} onFinish={finish} today={today} />;
}

function Playing({ start, onFinish, today }: { start: Round; onFinish: (round: Round) => void; today?: DayTurn }) {
  const [round, setRound] = useState(start);
  const [typed, setTyped] = useState("");
  const [hint, setHint] = useState("");
  const [wrong, setWrong] = useState("");
  // While "Correct" is showing, this holds the round that comes next.
  const [shown, setShown] = useState<Round>();
  const question = currentQuestion(round)!;
  const { now, left } = useClock(round.endsAt);
  const ended = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  useSay(questionLine(question.id));
  useEffect(() => setMusic(true), []);
  // Have the next question's recording ready, so that it starts with the question.
  useEffect(() => {
    const next = round.deck[round.turns.length + 1];
    if (next) fetchLines(questionLine(next.id));
  }, [round.turns.length]);

  function moveOn(next: Round) {
    setShown(undefined);
    setTyped("");
    setHint("");
    setWrong("");
    setRound(next);
  }

  function end(last: Round) {
    if (ended.current) return;
    ended.current = true;
    onFinish(last);
  }

  function submit() {
    if (shown) return;
    const verdict = matchAny(typed, question.answers);
    if (verdict === "unclear") {
      setWrong("");
      setHint(`More than one answer fits ${typed.trim()}. Type the full name.`);
      return;
    }
    const time = Date.now();
    const next = verdict === "right" ? answerRight(round, time) : answerWrong(round, typed.trim(), time);
    if (next === round) return;
    effect(verdict);
    if (verdict === "right") {
      hush();
      throwBall(title.current);
      setShown(next);
      return;
    }
    setRound(next);
    setTyped("");
    setHint("");
    setWrong(typed.trim());
  }

  function pass() {
    if (shown) return;
    const next = skip(round, Date.now());
    if (next === round) return;
    effect("rub");
    if (isOver(next, Date.now())) end(next);
    else moveOn(next);
  }

  useEffect(() => {
    if (now >= round.endsAt) end(shown ?? closeRound(round));
  });

  useEffect(() => {
    if (!shown) return;
    const id = window.setTimeout(() => {
      if (isOver(shown, Date.now())) end(shown);
      else moveOn(shown);
    }, PAUSE_MS);
    return () => window.clearTimeout(id);
  }, [shown]);

  return (
    <section className="play">
      <div className={left <= 10 ? "scores late" : "scores"}>
        <p><strong role="timer">{left}</strong> seconds</p>
        <Tally count={count(shown ?? round, "right")} />
        {today ? <p className="right">{Math.min(DAY_POINTS, round.turns.length + 1)} of {DAY_POINTS}</p> : <p className="right"><strong>{(shown ?? round).score}</strong> points</p>}
      </div>
      <div className="fuse" aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, Math.max(0, (round.endsAt - now) / RULES.roundMs))})` }} /></div>
      <h1 ref={title} className="question" aria-live="polite"><span><Words id={questionLine(question.id)} text={question.text} /></span></h1>
      <AnswerBox
        value={typed}
        mark={shown ? "right" : wrong ? "wrong" : undefined}
        onType={(value) => {
          if (shown) return;
          setTyped(value);
          setHint("");
          setWrong("");
        }}
        onAnswer={submit}
      />
      <div className="under-answer">
        <p role="status">
          {shown ? <strong>Correct</strong> : wrong ? <><s>{wrong}</s> Try again.</> : hint}
        </p>
        <button className="button small" type="button" onPointerDown={(event) => event.preventDefault()} onClick={pass}>
          Skip (−{RULES.skipCostMs / 1000}s)
        </button>
      </div>
    </section>
  );
}

const MARK: Record<Outcome, string> = { right: "✓", skipped: "–", unanswered: "✗" };

function Result({ round, onPlay, today }: { round: Round; onPlay: () => void; today?: DayTurn }) {
  const [oldBest] = useState(() => load("quiz-best", 0));
  const right = count(round, "right");
  const isBest = !today && round.score > oldBest;
  const all = today && right === DAY_POINTS;
  useEffect(() => {
    effect(isBest || all ? "crowd" : "end");
    if (isBest) save("quiz-best", round.score);
    void say(all ? "end-all" : isBest ? "end-best" : right >= 3 ? "end-good" : "end-poor");
    return hush;
  }, []);

  return (
    <section className="result long">
      <div>
        <h1>{all ? "All five right" : isBest ? "New best score" : right === round.turns.length ? "That’s all of them" : "Time’s up"}</h1>
        <p className="final"><strong>{today ? right : round.score}</strong> {today ? "right" : "points"}</p>
        {!today && !isBest && oldBest > 0 && <p className="soft">Your best is {oldBest}</p>}
        <p className="soft">
          {right} right, {countMisses(round)} wrong, {count(round, "skipped")} skipped
        </p>
        <Onward today={today} points={right} again={onPlay} label="Play again" />
      </div>
      <div>
        <h2>All the answers</h2>
        <ul className="answers">
          {round.turns.map((turn) => (
            <li key={turn.question.id}>
              <span className={`mark mark-${turn.outcome}`} role="img" aria-label={turn.outcome}>{MARK[turn.outcome]}</span>
              <span>
                {turn.question.text}
                <strong>{turn.question.answers.join(" or ")}</strong>
                {turn.misses.length > 0 && <span className="you-typed">You tried {turn.misses.join(", ")}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
