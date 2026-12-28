import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useClock } from "../../shared/clock";
import { matchAny } from "../../shared/matchName";
import { answerRight, answerWrong, count, currentQuestion, isOver, RULES as QUIZ, skip, type Question, type Round } from "../quiz/engine";
import { effect, fetchVoices, hush, say } from "./audio";
import { boldClue, HELP, holdClock, moreTime } from "./helpers";
import { packOf } from "./lines";
import { CallButton, Friends } from "./Phone";
import { Speech, Speeches, useSay, Words } from "./Speech";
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
  useEffect(() => {
    void fetchVoices("calls").catch(() => {});
    return () => hold(false);
  }, []);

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
      <Opening ids={opening} friends={who === "curator"} />
      <ul className="facts">
        <li><strong>{time}</strong> seconds</li>
        <li><strong>{INTERVIEW.pointsPerAnswer}</strong> evidence per right answer</li>
        <li><strong>+{clues * INTERVIEW.secondsPerClue + extra || INTERVIEW.secondsPerClue}</strong> seconds {extra > 0 ? "for catching him out and your clues" : clues > 0 ? "from your clues" : "per clue you find first"}</li>
      </ul>
      <Friends boomer="narrows it down to two answers" chase={`gets you ${HELP.chaseMs / 1000} more seconds at the end`} />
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

/** The first suspect is where Rae tells the player about the phone. */
function Opening({ ids, friends }: { ids: string[]; friends: boolean }) {
  useSay(friends ? [...ids, "friends"] : ids);
  return ids.map((id) => <Speech key={id} id={id} />);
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
  /** Boomer's two answers, once he has been called, and the question they are for. */
  const [bold, setBold] = useState<{ id: string; two: string[] } | null>(null);
  const [chased, setChased] = useState(false);
  const two = bold && bold.id === question?.id ? bold.two : null;
  const stopped = isOver(round, now) || right >= INTERVIEW.mostAnswers;
  /** The time is up, but Chase can still be called. */
  const lastChance = stopped && !chased && question !== undefined && right < INTERVIEW.mostAnswers;
  const over = stopped && !lastChance;
  const box = useRef<HTMLDivElement>(null);
  const picks = useRef<HTMLDivElement>(null);

  // Done straight after the tap, because phones only open the keyboard then.
  useLayoutEffect(() => {
    if (lastChance) box.current?.focus({ preventScroll: true });
    else if (two) picks.current?.focus({ preventScroll: true });
    else field.current?.focus({ preventScroll: true });
  }, [lastChance, two === null]);
  // His answer to the last one, and then the next question.
  useEffect(() => {
    if (!question || stopped || asked.current === question.id) return;
    asked.current = question.id;
    const next = { who: "rae", id: question.id } as const;
    if (reply.current) void say({ who, id: reply.current }, next);
    else void say(next);
    reply.current = null;
  }, [question, stopped]);
  useEffect(() => hush, []);
  // Chase speaks once the screen before has gone, because that hushes everybody.
  useEffect(() => {
    if (chased) void say({ who: "chase", id: `chase-${who}` });
  }, [chased]);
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
    answer(typed.trim());
  };
  const answer = (guess: string) => {
    if (!guess || stopped) return;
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
      const next = answerWrong(round, guess, at);
      // Only one of Boomer's two is left, so there is nothing more to guess.
      setRound(two ? skip(next, at) : next);
      setMessage(two ? `No, it was ${question.answers[0]}.` : `Not ${guess}. Try again or pass.`);
      react("wrong");
      effect("wrong");
      const nope = `${who}-no-${round.misses.length % no.length}`;
      if (two) reply.current = nope;
      else void say({ who, id: nope });
    }
    setTyped("");
  };

  if (lastChance) {
    return (
      <div className="stack" ref={box} tabIndex={-1}>
        <h2 id="panel-name">Time’s up</h2>
        <Speeches ids={["time-up"]} />
        <p className="verdict">
          {right} right so far. {next !== null && `${next} more and he lets something slip.`}
        </p>
        <div className="row tight">
          <CallButton
            who="chase"
            call={() => {
              setRound(moreTime(round, Date.now()));
              setMessage("");
              setChased(true);
            }}
          >
            for {HELP.chaseMs / 1000} more seconds
          </CallButton>
          <button className="quiet-button" onClick={end}>That’s enough</button>
        </div>
      </div>
    );
  }

  const callBoomer = () => {
    const clue = boldClue(question, round.deck, round.misses);
    if (!clue) return;
    setBold({ id: question.id, two: clue });
    setRound(holdClock(round));
    setMessage("");
    setTyped("");
    void say({ who: "boomer", id: `boomer-${who}` });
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
      {two && (
        <>
          <Speech id={`boomer-${who}`} />
          <div className="choices" ref={picks} tabIndex={-1} role="group" aria-labelledby="interview-question">
            {two.map((name) => <button key={name} className="choice" onClick={() => answer(name)}>{name}</button>)}
          </div>
        </>
      )}
      {!two && <form className="answer" onSubmit={submit}>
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
      </form>}
      <p className="verdict" role="status">
        {message || (two ? "" : "Last names are fine.")} {next !== null && !two && `${next} more and he lets something slip.`}
      </p>
      <div className="row tight">
        {!bold && <CallButton who="boomer" call={callBoomer} />}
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
          Pass (−{QUIZ.skipCostMs / 1000}<span aria-hidden="true">s</span><span className="unseen"> seconds</span>)
        </button>
        <button className="quiet-button" onClick={end}>Stop here</button>
      </div>
    </>
  );
}
