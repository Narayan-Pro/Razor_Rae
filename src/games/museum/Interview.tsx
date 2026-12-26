import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useClock } from "../../shared/clock";
import { matchAny } from "../../shared/matchName";
import { answerRight, answerWrong, count, currentQuestion, isOver, RULES as QUIZ, skip, type Question, type Round } from "../quiz/engine";
import { answerPoints, INTERVIEW, questionsFor, seconds, startInterview, told, TOPICS, untilNext, type TopicId } from "./interview";
import { SEASONS, type Case } from "./plot";

export type Reaction = "start" | "right" | "wrong" | "end";

interface Props {
  questions: Question[];
  state: Case;
  back: () => void;
  /** Lets the curator and Rae react in the room. */
  react: (how: Reaction, words?: string) => void;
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
          {secrets.slice(secrets.length > 1 ? 1 : 0).map((secret) => (
            <p className="speech" key={secret.after}>“{secret.says}”</p>
          ))}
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
        react={react}
        finish={(right) => {
          hold(false);
          react("end", told(right).at(-1)!.says);
          finish(asking.topic, right);
        }}
      />
    );
  }

  return (
    <>
      <h2 id="panel-name">Mr Mehra, the curator</h2>
      <p className="speech">
        {state.clues.includes("case") ? "“The glass isn’t broken? How odd. I’m sure I locked it.”" : "“A terrible business. I locked that case myself, at eleven.”"}
      </p>
      <p>
        Get him talking about cricket. Each right answer is worth {INTERVIEW.pointsPerAnswer} evidence, and more of them make him let
        things slip. You have {seconds(state.clues.length)} seconds
        {state.clues.length > 0 ? `, with ${state.clues.length * INTERVIEW.secondsPerClue} extra for your clues` : ". Each clue you find first adds 5 more"}.
      </p>
      <p className="question" id="topic-name">What will you talk about?</p>
      <div className="choices" role="group" aria-labelledby="topic-name">
        {TOPICS.map((topic) => (
          <button
            key={topic.id}
            className="choice topic"
            onClick={() => {
              hold(true);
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

function Questions({ first, react, finish }: { first: Round; react: Props["react"]; finish: (right: number) => void }) {
  const [round, setRound] = useState(first);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const ended = useRef(false);
  const { now, left } = useClock(round.endsAt);
  const right = count(round, "right");
  const next = untilNext(right);
  const question = currentQuestion(round);
  const over = isOver(round, now) || right >= INTERVIEW.mostAnswers;

  // Done straight after the tap, because phones only open the keyboard then.
  useLayoutEffect(() => field.current?.focus({ preventScroll: true }), []);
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
    } else {
      setRound(answerWrong(round, guess, at));
      setMessage(`Not ${guess}. Try again or skip.`);
      react("wrong");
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
      <p className="question" id="interview-question" aria-live="polite">{question.text}</p>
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
