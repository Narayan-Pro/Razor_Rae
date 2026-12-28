// The owner's game: name the top five to open his safe. Nobody runs out of tries, and nobody runs out of time.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { askHint, isComplete, tryName, type Round } from "../top-5/engine";
import { effect, fetchVoices, hush, say, type Cue } from "./audio";
import { SUSPECTS } from "./interview";
import { Told, type Reaction } from "./Interview";
import type { Talk } from "./plot";
import { factAbout, factLine, listLine, missing, nameLine, newSafe, rankText, SAFE, safePoints, title, type SafeId } from "./safe";
import { CallButton } from "./Phone";
import { Said, sayAll, Speech, Speeches, Words, type Bit } from "./Speech";

const WHO = "owner";

interface Props {
  opening: string[];
  /** Wrong names that do not count. */
  spare: number;
  done: Talk | null;
  back: () => void;
  react: (how: Reaction) => void;
  hold: (on: boolean) => void;
  /** Lights this many lamps on the safe. */
  light: (lamps: number) => void;
  finish: (topic: SafeId, right: number) => void;
}

export function Safe({ opening, spare, done, back, react, hold, light, finish }: Props) {
  const { name, job, topics } = SUSPECTS[WHO];
  const [playing, setPlaying] = useState<{ topic: SafeId; round: Round } | null>(null);
  useEffect(() => () => hold(false), []);

  if (done) return <Told who={WHO} right={done.right} back={back} />;
  if (playing) {
    return (
      <Names
        topic={playing.topic}
        first={playing.round}
        spare={spare}
        react={react}
        light={light}
        finish={(right) => {
          hold(false);
          effect("safe");
          react("end");
          finish(playing.topic, right);
        }}
      />
    );
  }
  return (
    <>
      <h2 id="panel-name">{name}, {job}</h2>
      <Speeches ids={opening} then={["how-safe", ...(spare > 0 ? ["spare-name"] : []), "pick-owner"]} />
      <ul className="facts">
        <li><strong>5</strong> names, no timer</li>
        <li><strong>{SAFE.namePoints}</strong> evidence per name</li>
        <li><strong>{SAFE.wrongCost}</strong> off for a wrong name or a hint</li>
        {spare > 0 && <li><strong>{spare}</strong> wrong name won’t count</li>}
      </ul>
      <p className="question" id="topic-name">Which list will I try?</p>
      <div className="choices topics" role="group" aria-labelledby="topic-name">
        {topics.map(({ id, name: heading, about }) => (
          <button
            key={id}
            className="choice topic"
            onClick={() => {
              const topic = id as SafeId;
              hold(true);
              effect("tap");
              void fetchVoices(topic).catch(() => {});
              react("start");
              setPlaying({ topic, round: newSafe(topic) });
            }}
          >
            {heading}
            <span>{about}</span>
          </button>
        ))}
      </div>
      <div className="row">
        <button className="quiet-button" onClick={back}>Come back later</button>
      </div>
    </>
  );
}

function Names({ topic, first, spare, react, light, finish }: { topic: SafeId; first: Round; spare: number; react: Props["react"]; light: Props["light"]; finish: (right: number) => void }) {
  const [round, setRound] = useState(first);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<Bit[]>([]);
  const tell = (...bits: Bit[]) => {
    setMessage(bits);
    sayAll(...bits);
  };
  const field = useRef<HTMLInputElement>(null);
  const open = useRef<HTMLButtonElement>(null);
  const { heading, found, gaveUp } = round;
  const over = gaveUp || isComplete(round);
  const { yes, no } = SUSPECTS[WHO];
  const points = safePoints(round, spare);

  useEffect(() => {
    void say({ who: WHO, id: listLine(heading) });
    field.current?.focus({ preventScroll: true });
    return hush;
  }, []);
  useEffect(() => {
    if (over) open.current?.focus({ preventScroll: true });
  }, [over]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    field.current?.focus({ preventScroll: true });
    const name = typed.trim();
    if (!name || over) return;
    const { round: next, verdict } = tryName(round, name);
    setRound(next);
    if (verdict === "unclear") return tell("unclear");
    setTyped("");
    if (verdict === "level") return tell("level");
    if (verdict === "already") return tell("already");
    if (verdict === "right") {
      const full = next.found.at(-1)!;
      effect("lamp");
      light(next.found.length);
      react("right");
      const place = heading.places.find(({ names }) => names.includes(full))!;
      tell({ id: nameLine(heading, full), text: rankText(full, place.rank) }, `${WHO}-yes-${(next.found.length - 1) % yes.length}`, ...(isComplete(next) ? ["safe-five", `won-${safePoints(next, spare)}`] : []));
    } else {
      const free = next.misses.length <= spare;
      effect("wrong");
      react("wrong");
      tell(`${WHO}-no-${(next.misses.length - 1) % no.length}`, ...(free ? ["spared"] : []));
    }
  };
  const callSkip = () => {
    const next = askHint(round);
    setRound(next);
    setMessage([]);
    effect("tap");
    void say({ who: "skip", id: factLine(topic, next.hinted.at(-1)!) });
    field.current?.focus({ preventScroll: true });
  };
  const giveUp = () => {
    setRound({ ...round, gaveUp: true });
    setMessage([`won-${points}`]);
    react("wrong");
    const rest = missing(round).map((name): Cue => ({ who: "rae", id: nameLine(heading, name) }));
    void say({ who: WHO, id: `${WHO}-enough` }, ...rest, { who: "rae", id: `won-${points}` });
  };

  const hinted = round.hinted.at(-1);
  const hint = !over && hinted !== undefined && missing(round).includes(hinted) ? hinted : null;
  const canHint = missing(round).some((name) => !round.hinted.includes(name));

  return (
    <>
      <div className="asking">
        <h2 id="panel-name"><Words id={listLine(heading)} text={title(heading)} /></h2>
        <p className="step">{found.length} of 5</p>
      </div>
      <ol className="lamps">
        {heading.places.map(({ rank, names }, i) => {
          const name = names.find((one) => found.includes(one));
          return (
            <li key={i} className={name ? "lit" : over ? "told" : ""}>
              <span className="lamp" aria-hidden="true" />
              <span className="rank">{rank}</span>
              <span className="lamp-name">{name ?? (over ? names.join(" or ") : <><span aria-hidden="true">?</span><span className="unseen">not named yet</span></>)}</span>
            </li>
          );
        })}
      </ol>
      {hint && <Speech id={factLine(topic, hint)} who="skip" text={factAbout(hint)} />}
      {gaveUp && <Speech id={`${WHO}-enough`} />}
      {!over && (
        <form className="answer" onSubmit={submit}>
          <input
            ref={field}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            aria-label="Player’s name"
            placeholder="Player’s name"
            autoComplete="off"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
          />
          <button className="main-button">Try it</button>
        </form>
      )}
      <Said className="verdict" status bits={message} />
      <div className="row">
        {over ? (
          <button ref={open} className="main-button" onClick={() => finish(points)}>Open the safe</button>
        ) : (
          <>
            {canHint && <CallButton who="skip" call={callSkip}>for a hint ({SAFE.hintCost} evidence)</CallButton>}
            <button className="quiet-button" onClick={giveUp}>I don’t know the rest</button>
          </>
        )}
      </div>
    </>
  );
}
