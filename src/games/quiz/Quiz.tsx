import { useEffect, useRef, useState } from "react";
import { play, startMusic, stopMusic } from "../../shared/sound";
import { load, save } from "../../shared/storage";
import {
  answer, buildDeck, count, currentQuestion, isOver, optionsFor, RULES, skip, startRound,
  type Outcome, type Question, type Round,
} from "./engine";
import "./quiz.css";

/** A round uses up to about 20 questions, so fewer than this is not a fair game. */
const FEWEST_QUESTIONS = 20;
/** How long the result of an answer stays on screen. Wrong answers stay longer, to show the right one. */
const PAUSE_MS = { right: 300, wrong: 900 };

const seconds = (ms: number) => Math.max(0, Math.ceil(ms / 1000));

export function Quiz({ questions }: { questions: Question[] }) {
  const [round, setRound] = useState<Round>();
  const [finished, setFinished] = useState(false);

  function begin() {
    startMusic();
    const seen = new Set(load<string[]>("quiz-seen", []));
    setFinished(false);
    setRound(startRound(buildDeck(questions, seen), Date.now()));
  }

  function finish(last: Round) {
    stopMusic();
    play("end");
    // Remember recent questions, but only half of them, so the order keeps changing.
    const seen = [...load<string[]>("quiz-seen", []), ...last.turns.map((t) => t.question.id)];
    save("quiz-seen", [...new Set(seen)].slice(-Math.ceil(questions.length / 2)));
    setRound(last);
    setFinished(true);
  }

  useEffect(() => stopMusic, []);

  if (!round) return <HowToPlay ready={questions.length >= FEWEST_QUESTIONS} onPlay={begin} />;
  if (finished) return <Result round={round} onPlay={begin} />;
  return <Playing key={round.endsAt} start={round} onFinish={finish} />;
}

function HowToPlay({ ready, onPlay }: { ready: boolean; onPlay: () => void }) {
  return (
    <section className="intro">
      <h1>One-Minute Quiz</h1>
      <p className="lead">Answer as many questions as you can before the clock runs out.</p>
      <dl className="rules">
        <div><dt className="rule-right">+{RULES.rightPoints}</dt><dd>for a right answer</dd></div>
        <div><dt className="rule-wrong">−{RULES.wrongPoints}</dt><dd>for a wrong answer</dd></div>
        <div><dt className="rule-skip">−{RULES.skipCostMs / 1000}s</dt><dd>off the clock if you skip</dd></div>
      </dl>
      {ready ? (
        <button className="big-button" onClick={onPlay}>Start the clock</button>
      ) : (
        <p className="notice">The questions are still being checked. Come back soon to play.</p>
      )}
    </section>
  );
}

function Playing({ start, onFinish }: { start: Round; onFinish: (round: Round) => void }) {
  const [round, setRound] = useState(start);
  const [now, setNow] = useState(Date.now);
  // While an answer's result is showing, this holds the round that comes next.
  const [shown, setShown] = useState<{ next: Round; picked: string }>();
  const question = currentQuestion(round)!;
  const [options, setOptions] = useState(() => optionsFor(question));
  const left = seconds(round.endsAt - now);
  const ended = useRef(false);

  function moveOn(next: Round) {
    setShown(undefined);
    setRound(next);
    const following = currentQuestion(next);
    if (following) setOptions(optionsFor(following));
  }

  function end(last: Round) {
    if (ended.current) return;
    ended.current = true;
    onFinish(last);
  }

  function choose(picked: string) {
    if (shown) return;
    const next = answer(round, picked, Date.now());
    if (next === round) return;
    play(picked === question.answer ? "right" : "wrong");
    setShown({ next, picked });
  }

  function pass() {
    if (shown) return;
    const next = skip(round, Date.now());
    if (next === round) return;
    play("skip");
    if (isOver(next, Date.now())) end(next);
    else moveOn(next);
  }

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (now >= round.endsAt) end(shown?.next ?? round);
  });

  useEffect(() => {
    if (left > 0 && left <= 5) play("tick");
  }, [left]);

  useEffect(() => {
    if (!shown) return;
    const right = shown.picked === question.answer;
    const id = window.setTimeout(() => {
      if (isOver(shown.next, Date.now())) end(shown.next);
      else moveOn(shown.next);
    }, right ? PAUSE_MS.right : PAUSE_MS.wrong);
    return () => window.clearTimeout(id);
  }, [shown]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const option = options[Number(event.key) - 1];
      if (option) choose(option);
      else if (event.key.toLowerCase() === "s") pass();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function optionClass(option: string) {
    if (!shown) return "option";
    if (option === question.answer) return "option option-right";
    return option === shown.picked ? "option option-wrong" : "option option-quiet";
  }

  return (
    <section className={left <= 10 ? "playing playing-late" : "playing"}>
      <div className="scoreboard">
        <div><span className="big-number" role="timer">{left}</span><span className="unit">seconds</span></div>
        <div className="score"><span className="big-number">{shown?.next.score ?? round.score}</span><span className="unit">points</span></div>
      </div>
      <OverStrip left={left} />
      <h1 className="question" aria-live="polite">{question.text}</h1>
      <div className="options">
        {options.map((option, i) => (
          <button key={question.id + option} className={optionClass(option)} aria-disabled={!!shown} onClick={() => choose(option)}>
            <kbd>{i + 1}</kbd>{option}
          </button>
        ))}
      </div>
      <button className="skip" aria-disabled={!!shown} onClick={pass}>
        Skip <span>−{RULES.skipCostMs / 1000}s</span>
      </button>
    </section>
  );
}

/** The minute drawn as ten overs of six balls. One ball goes each second. */
function OverStrip({ left }: { left: number }) {
  const bowled = RULES.roundMs / 1000 - left;
  return (
    <div className="overs" aria-hidden="true">
      {Array.from({ length: 10 }, (_, over) => (
        <span key={over} className="over">
          {Array.from({ length: 6 }, (_, ball) => (
            <i key={ball} className={over * 6 + ball < bowled ? "bowled" : ""} />
          ))}
        </span>
      ))}
    </div>
  );
}

const MARK: Record<Outcome, string> = { right: "✓", wrong: "✗", skipped: "–" };

function Result({ round, onPlay }: { round: Round; onPlay: () => void }) {
  const [oldBest] = useState(() => load("quiz-best", 0));
  const isBest = round.score > oldBest;
  useEffect(() => {
    if (isBest) save("quiz-best", round.score);
  }, []);
  const missed = round.turns.filter((turn) => turn.outcome !== "right");

  return (
    <section className="result">
      <h1>{isBest ? "New best score" : "Time’s up"}</h1>
      <p className="final-score"><span className="big-number">{round.score}</span><span className="unit">points</span></p>
      {!isBest && oldBest > 0 && <p className="best">Your best is {oldBest}</p>}
      <p className="tally">
        {count(round, "right")} right, {count(round, "wrong")} wrong, {count(round, "skipped")} skipped
      </p>
      <button className="big-button" onClick={onPlay}>Play again</button>
      {missed.length > 0 && (
        <>
          <h2>The ones you missed</h2>
          <ul className="missed">
            {missed.map((turn) => (
              <li key={turn.question.id}>
                <span className={`mark mark-${turn.outcome}`} aria-label={turn.outcome}>{MARK[turn.outcome]}</span>
                <span>
                  {turn.question.text}
                  <strong>{turn.question.answer}</strong>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
