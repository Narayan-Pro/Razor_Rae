import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { matchAny } from "../../shared/matchName";
import { play, startMusic, stopMusic } from "../../shared/sound";
import { load, save } from "../../shared/storage";
import {
  answerRight, answerWrong, buildDeck, closeRound, count, countMisses, currentQuestion, isOver, RULES, skip,
  startRound,
  type Outcome, type Question, type Round,
} from "./engine";
import "./quiz.css";

/** A fast typist answers about 10 questions a round, so fewer than this is not a fair game. */
const FEWEST_QUESTIONS = 10;
/** How long "Correct" stays on screen before the next question. */
const PAUSE_MS = 350;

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
      <p className="lead">
        Type as many answers as you can before the clock runs out. A surname is usually enough, and small
        spelling mistakes are fine. All the answers are shown when the minute is over.
      </p>
      <dl className="rules">
        <div><dt className="rule-right">+{RULES.rightPoints}</dt><dd>for a right answer</dd></div>
        <div><dt className="rule-wrong">−{RULES.wrongPoints}</dt><dd>for a wrong answer, then try again</dd></div>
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
  const [typed, setTyped] = useState("");
  const [hint, setHint] = useState("");
  const [wrong, setWrong] = useState("");
  // While "Correct" is showing, this holds the round that comes next.
  const [shown, setShown] = useState<Round>();
  const question = currentQuestion(round)!;
  const left = seconds(round.endsAt - now);
  const ended = useRef(false);
  const box = useRef<HTMLInputElement>(null);

  // Open the keyboard straight away, but keep the clock in view above it.
  useLayoutEffect(() => {
    box.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);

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

  function submit(event: FormEvent) {
    event.preventDefault();
    if (shown || !typed.trim()) return;
    const verdict = matchAny(typed, question.answers);
    if (verdict === "unclear") {
      setWrong("");
      setHint(`More than one answer fits ${typed.trim()}. Type the full name.`);
      return;
    }
    const time = Date.now();
    const next = verdict === "right" ? answerRight(round, time) : answerWrong(round, typed.trim(), time);
    if (next === round) return;
    play(verdict);
    if (verdict === "right") {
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
    play("skip");
    if (isOver(next, Date.now())) end(next);
    else moveOn(next);
  }

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (now >= round.endsAt) end(shown ?? closeRound(round));
  });

  useEffect(() => {
    if (left > 0 && left <= 5) play("tick");
  }, [left]);

  useEffect(() => {
    if (!shown) return;
    const id = window.setTimeout(() => {
      if (isOver(shown, Date.now())) end(shown);
      else moveOn(shown);
    }, PAUSE_MS);
    return () => window.clearTimeout(id);
  }, [shown]);

  return (
    <section className={left <= 10 ? "playing playing-late" : "playing"}>
      <div className="scoreboard">
        <div><span className="big-number" role="timer">{left}</span><span className="unit">seconds</span></div>
        <div className="score"><span className="big-number">{(shown ?? round).score}</span><span className="unit">points</span></div>
      </div>
      <OverStrip left={left} />
      <h1 className="question" aria-live="polite">{question.text}</h1>
      <form className="answer" onSubmit={submit}>
        <input
          ref={box}
          className={shown ? "answer-box answer-right" : wrong ? "answer-box answer-wrong" : "answer-box"}
          aria-label="Your answer"
          placeholder="Type your answer"
          value={typed}
          onChange={(event) => {
            if (shown) return;
            setTyped(event.target.value);
            setHint("");
            setWrong("");
          }}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="go"
          maxLength={60}
        />
        {/* Keeping the focus in the box stops the phone keyboard closing between questions. */}
        <button className="answer-go" onPointerDown={(event) => event.preventDefault()}>Go</button>
      </form>
      <div className="under-answer">
        <p role="status">
          {shown ? <strong>Correct</strong> : wrong ? <>Not <strong>{wrong}</strong>. Try again.</> : hint}
        </p>
        <button className="skip" type="button" onPointerDown={(event) => event.preventDefault()} onClick={pass}>
          Skip <span>−{RULES.skipCostMs / 1000}s</span>
        </button>
      </div>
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

const MARK: Record<Outcome, string> = { right: "✓", skipped: "–", unanswered: "✗" };

function Result({ round, onPlay }: { round: Round; onPlay: () => void }) {
  const [oldBest] = useState(() => load("quiz-best", 0));
  const isBest = round.score > oldBest;
  useEffect(() => {
    if (isBest) save("quiz-best", round.score);
  }, []);

  return (
    <section className="result">
      <h1>{isBest ? "New best score" : "Time’s up"}</h1>
      <p className="final-score"><span className="big-number">{round.score}</span><span className="unit">points</span></p>
      {!isBest && oldBest > 0 && <p className="best">Your best is {oldBest}</p>}
      <p className="tally">
        {count(round, "right")} right, {countMisses(round)} wrong, {count(round, "skipped")} skipped
      </p>
      <button className="big-button" onClick={onPlay}>Play again</button>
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
    </section>
  );
}
