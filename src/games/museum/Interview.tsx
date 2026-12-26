import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useClock } from "../../shared/clock";
import { matchAny } from "../../shared/matchName";
import { answerRight, answerWrong, count, currentQuestion, isOver, RULES as QUIZ, skip, type Question, type Round } from "../quiz/engine";
import { effect, fetchVoices, hush, say } from "./audio";
import { packOf } from "./lines";
import { Speeches, Words } from "./Speech";
import { answerPoints, INTERVIEW, questionsFor, seconds, startInterview, SUSPECTS, told, untilNext, type SuspectId, type TopicId } from "./interview";
import { cluesIn, SEASONS, type AreaId, type Case } from "./plot";

export type Reaction = "start" | "right" | "wrong" | "end";

interface Props {
  who: SuspectId;
  /** The clues found here give more time. */
  area: AreaId;
  /** More seconds, for having caught them in a lie. */
  extra?: number;
  /** What is said before the first question. */
  opening: string[];
  questions: Question[];
  state: Case;
  back: () => void;
  /** Lets the suspect and Rae react in the room. */
  react: (how: Reaction) => void;
  /** Stops Rae from wandering off in the middle. */
  hold: (on: boolean) => void;
  finish: (topic: TopicId, right: number, asked: string[]) => void;
}

/** Everything a suspect admitted, once their questions are over. */
export function Told({ who, right, of, back }: { who: SuspectId; right: number; of: "answer" | "call" | null; back: () => void }) {
  const { name, job } = SUSPECTS[who];
  const secrets = told(who, right);
  const after = useRef<HTMLButtonElement>(null);
  // The button that was pressed last has gone, so the keyboard needs a new place.
  useEffect(() => {
    if (document.activeElement === document.body) after.current?.focus({ preventScroll: true });
  }, []);
  return (
    <>
      <h2 id="panel-name">{name}, {job}</h2>
      <div role="status" className="admits">
        <Speeches ids={secrets.slice(secrets.length > 1 ? 1 : 0).map((secret) => `${who}-secret-${secret.after}`)} />
      </div>
      <p className="noted">
        {of ? `${right} right ${right === 1 ? of : `${of}s`}, worth ${answerPoints(right)} evidence.` : `Worth ${answerPoints(right)} evidence.`}
        {untilNext(who, right) !== null && " He’s still hiding something."}
      </p>
      <div className="row">
        <button ref={after} className="main-button" onClick={back}>Keep looking</button>
      </div>
    </>
  );
}

export function Interview({ who, area, extra = 0, opening, questions, state, back, react, hold, finish }: Props) {
  const { name, job, topics } = SUSPECTS[who];
  const clues = cluesIn(state, area);
  const time = seconds(clues, extra);
  const [asking, setAsking] = useState<{ topic: TopicId; round: Round } | null>(null);
  const done = state[who];
  useEffect(() => () => hold(false), []);

  if (done) return <Told who={who} right={done.right} of="answer" back={back} />;

  if (asking) {
    return (
      <Questions
        who={who}
        first={asking.round}
        react={react}
        finish={(right, asked) => {
          hold(false);
          effect("admit");
          react("end");
          finish(asking.topic, right, asked);
        }}
      />
    );
  }

  return (
    <>
      <h2 id="panel-name">{name}, {job}</h2>
      <Speeches ids={opening} />
      <ul className="facts">
        <li><strong>{time}</strong> seconds</li>
        <li><strong>{INTERVIEW.pointsPerAnswer}</strong> evidence per right answer</li>
        <li><strong>+{clues * INTERVIEW.secondsPerClue + extra || INTERVIEW.secondsPerClue}</strong> seconds {extra > 0 ? "for catching him out and your clues" : clues > 0 ? "from your clues" : "per clue you find first"}</li>
      </ul>
      <p className="question" id="topic-name">What will you talk about?</p>
      <div className="choices topics" role="group" aria-labelledby="topic-name">
        {topics.map((topic) => (
          <button
            key={topic.id}
            className="choice topic"
            onClick={() => {
              hold(true);
              effect("tap");
              const asked = questionsFor(topic.id, questions, SEASONS, state.asked);
              for (const pack of new Set(asked.map((question) => packOf(question.id)))) void fetchVoices(pack).catch(() => {});
              react("start");
              setAsking({ topic: topic.id, round: startInterview(asked, time, Date.now()) });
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

function Questions({ who, first, react, finish }: { who: SuspectId; first: Round; react: Props["react"]; finish: (right: number, asked: string[]) => void }) {
  const { name, yes, no } = SUSPECTS[who];
  const [round, setRound] = useState(first);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const ended = useRef(false);
  const asked = useRef<string | null>(null);
  const reply = useRef<string | null>(null);
  const { now, left } = useClock(round.endsAt);
  const right = count(round, "right");
  const next = untilNext(who, right);
  const question = currentQuestion(round);
  const over = isOver(round, now) || right >= INTERVIEW.mostAnswers;

  // Done straight after the tap, because phones only open the keyboard then.
  useLayoutEffect(() => field.current?.focus({ preventScroll: true }), []);
  // His answer to the last one, and then the next question.
  useEffect(() => {
    if (!question || over || asked.current === question.id) return;
    asked.current = question.id;
    const next = { who: "rae", id: question.id } as const;
    if (reply.current) void say({ who, id: reply.current }, next);
    else void say(next);
    reply.current = null;
  }, [question, over]);
  useEffect(() => hush, []);
  const end = () => {
    if (ended.current) return;
    ended.current = true;
    finish(right, [...round.turns.map((turn) => turn.question.id), ...(question ? [question.id] : [])]);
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
      effect(told(who, right + 1).length > told(who, right).length ? "admit" : "right");
      reply.current = `${who}-yes-${right % yes.length}`;
    } else {
      setRound(answerWrong(round, guess, at));
      setMessage(`Not ${guess}. Try again or skip.`);
      react("wrong");
      effect("wrong");
      void say({ who, id: `${who}-no-${round.misses.length % no.length}` });
    }
    setTyped("");
  };

  return (
    <>
      <div className="asking">
        <h2 id="panel-name">Questioning {name}</h2>
        <p className={left <= 10 ? "clock short" : "clock"} role="timer" aria-label={`${left} seconds left`}>{left}</p>
      </div>
      <div className="secrets" aria-hidden="true">
        {Array.from({ length: INTERVIEW.mostAnswers }, (_, i) => (
          <span key={i} className={[i < right ? "got" : "", told(who, i + 1).length > told(who, i).length ? "slip" : ""].join(" ")} />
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
