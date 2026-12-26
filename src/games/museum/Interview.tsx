import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useClock } from "../../shared/clock";
import { matchAny } from "../../shared/matchName";
import { answerRight, answerWrong, count, currentQuestion, isOver, RULES as QUIZ, skip, type Question, type Round } from "../quiz/engine";
import { effect, fetchVoices, hush, say } from "./audio";
import { NO, YES } from "./lines";
import { Speeches, Words } from "./Speech";
import { answerPoints, INTERVIEW, questionsFor, seconds, startInterview, told, TOPICS, untilNext, type TopicId } from "./interview";
import { SEASONS, type Case } from "./plot";

export type Reaction = "start" | "right" | "wrong" | "end";

interface Props {
  questions: Question[];
  state: Case;
  back: () => void;
  /** Lets the curator and Rae react in the room. */
  react: (how: Reaction) => void;
  /** Stops Rae from wandering off in the middle. */
  hold: (on: boolean) => void;
  finish: (topic: TopicId, right: number) => void;
}

export function Interview({ questions, state, back, react, hold, finish }: Props) {
  const [asking, setAsking] = useState<{ topic: TopicId; round: Round } | null>(null);
  const after = useRef<HTMLButtonElement>(null);
  const done = state.curator;
  const wasDone = useRef(done !== null);

  useEffect(() => {
    if (done && !wasDone.current) after.current?.focus({ preventScroll: true });
  }, [done]);
  useEffect(() => () => hold(false), []);

  if (done) {
    const secrets = told(done.right);
    const points = answerPoints(done.right);
    return (
      <>
        <h2 id="panel-name">Mr Mehra, the curator</h2>
        <div role="status" className="admits">
          <Speeches ids={secrets.slice(secrets.length > 1 ? 1 : 0).map((secret) => `secret-${secret.after}`)} />
        </div>
        <p className="noted">
          {done.right} right {done.right === 1 ? "answer" : "answers"}, worth {points} evidence.
          {untilNext(done.right) !== null && " He’s still hiding something."}
        </p>
        <div className="row">
          <button ref={after} className="main-button" onClick={back}>Keep looking</button>
        </div>
      </>
    );
  }

  if (asking) {
    return (
      <Questions
        first={asking.round}
        topic={asking.topic}
        react={react}
        finish={(right) => {
          hold(false);
          effect("admit");
          react("end");
          finish(asking.topic, right);
        }}
      />
    );
  }

  return (
    <>
      <h2 id="panel-name">Mr Mehra, the curator</h2>
      <Speeches ids={[state.clues.includes("case") ? "curator-glass" : "curator-hello", "curator-how"]} />
      <ul className="facts">
        <li><strong>{seconds(state.clues.length)}</strong> seconds</li>
        <li><strong>{INTERVIEW.pointsPerAnswer}</strong> evidence per right answer</li>
        <li><strong>+{state.clues.length > 0 ? state.clues.length * INTERVIEW.secondsPerClue : INTERVIEW.secondsPerClue}</strong> seconds {state.clues.length > 0 ? "from your clues" : "per clue you find first"}</li>
      </ul>
      <p className="question" id="topic-name">What will you talk about?</p>
      <div className="choices topics" role="group" aria-labelledby="topic-name">
        {TOPICS.map((topic) => (
          <button
            key={topic.id}
            className="choice topic"
            onClick={() => {
              hold(true);
              effect("tap");
              void fetchVoices(topic.id).catch(() => {});
              react("start");
              setAsking({ topic: topic.id, round: startInterview(questionsFor(topic.id, questions, SEASONS), state.clues.length, Date.now()) });
            }}
          >
            {topic.name}
            <span>{topic.about}</span>
          </button>
        ))}
      </div>
      <div className="row">
        <button className="quiet-button" onClick={back}>Come back later</button>
      </div>
    </>
  );
}

function Questions({ first, topic, react, finish }: { first: Round; topic: TopicId; react: Props["react"]; finish: (right: number) => void }) {
  const [round, setRound] = useState(first);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const ended = useRef(false);
  const asked = useRef<string | null>(null);
  const reply = useRef<string | null>(null);
  const { now, left } = useClock(round.endsAt);
  const right = count(round, "right");
  const next = untilNext(right);
  const question = currentQuestion(round);
  const over = isOver(round, now) || right >= INTERVIEW.mostAnswers;

  // Done straight after the tap, because phones only open the keyboard then.
  useLayoutEffect(() => field.current?.focus({ preventScroll: true }), []);
  // His answer to the last one, and then the next question.
  useEffect(() => {
    if (!question || over || asked.current === question.id) return;
    asked.current = question.id;
    const next = { who: "rae", id: question.id, pack: topic } as const;
    if (reply.current) void say({ who: "curator", id: reply.current }, next);
    else void say(next);
    reply.current = null;
  }, [question, over]);
  useEffect(() => hush, []);
  const end = () => {
    if (ended.current) return;
    ended.current = true;
    finish(right);
  };
  useEffect(() => {
    if (over) end();
  }, [over]);
  if (!question) return null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const guess = typed.trim();
    if (!guess || over) return;
    const verdict = matchAny(guess, question.answers);
    if (verdict === "unclear") return setMessage("That could be more than one. Give the full name.");
    const at = Date.now();
    if (verdict === "right") {
      setRound(answerRight(round, at));
      setMessage(`Yes, ${question.answers[0]}.`);
      react("right");
      effect(told(right + 1).length > told(right).length ? "admit" : "right");
      reply.current = `yes-${right % YES.length}`;
    } else {
      setRound(answerWrong(round, guess, at));
      setMessage(`Not ${guess}. Try again or skip.`);
      react("wrong");
      effect("wrong");
      void say({ who: "curator", id: `no-${round.misses.length % NO.length}` });
    }
    setTyped("");
  };

  return (
    <>
      <div className="asking">
        <h2 id="panel-name">Questioning Mr Mehra</h2>
        <p className={left <= 10 ? "clock short" : "clock"} role="timer" aria-label={`${left} seconds left`}>{left}</p>
      </div>
      <div className="secrets" aria-hidden="true">
        {Array.from({ length: INTERVIEW.mostAnswers }, (_, i) => (
          <span key={i} className={[i < right ? "got" : "", told(i + 1).length > told(i).length ? "slip" : ""].join(" ")} />
        ))}
      </div>
      <p className="question" id="interview-question" aria-live="polite"><Words id={question.id} text={question.text} /></p>
      <form className="answer" onSubmit={submit}>
        <input
          ref={field}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          aria-labelledby="interview-question"
          placeholder="Your answer"
          autoComplete="off"
          autoCapitalize="words"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
        />
        <button className="main-button">Answer</button>
      </form>
      <p className="verdict" role="status">
        {message || "Last names are fine."} {next !== null && `${next} more and he lets something slip.`}
      </p>
      <div className="row">
        <button
          className="quiet-button"
          onClick={() => {
            effect("skip");
            setRound(skip(round, Date.now()));
            setMessage(`It was ${question.answers.join(" or ")}.`);
            setTyped("");
            field.current?.focus({ preventScroll: true });
          }}
        >
          Skip (−{QUIZ.skipCostMs / 1000} seconds)
        </button>
        <button className="quiet-button" onClick={end}>Stop here</button>
      </div>
    </>
  );
}
