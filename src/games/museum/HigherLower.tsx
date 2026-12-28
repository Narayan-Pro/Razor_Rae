// The commentator's game: whose total is higher? The winner stays on, and he lets things slip as he loses.
import { useEffect, useRef, useState } from "react";
import { effect, fetchVoices, hush, say } from "./audio";
import { askLine, callsMade, HIGHER, isDone, listLine, makeCall, newGame, nextPlayer, rightCalls, secondTry, statName, tellLine, total, winner, type Call, type Card, type Game, type NumbersId } from "./higher";
import { INTERVIEW, SUSPECTS, told } from "./interview";
import { Told, type Reaction } from "./Interview";
import type { Talk } from "./plot";
import { CallButton, Friends } from "./Phone";
import { slipSoon } from "./guide";
import { Said, Speech, Speeches, type Bit } from "./Speech";

const WHO = "commentator";
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Props {
  opening: string[];
  /** Wrong calls that do not count. */
  spare: number;
  done: Talk | null;
  back: () => void;
  react: (how: Reaction) => void;
  hold: (on: boolean) => void;
  finish: (topic: NumbersId, right: number) => void;
}

export function HigherLower({ opening, spare, done, back, react, hold, finish }: Props) {
  const { name, job, topics } = SUSPECTS[WHO];
  const [playing, setPlaying] = useState<{ topic: NumbersId; game: Game } | null>(null);
  useEffect(() => {
    void fetchVoices("calls").catch(() => {});
    return () => hold(false);
  }, []);

  if (done) return <Told who={WHO} right={done.right} back={back} />;
  if (playing) {
    return (
      <Calls
        topic={playing.topic}
        first={playing.game}
        react={react}
        finish={(right) => {
          hold(false);
          effect("admit");
          react("end");
          finish(playing.topic, right);
        }}
      />
    );
  }
  return (
    <>
      <h2 id="panel-name">{name}, {job}</h2>
      <Speeches ids={opening} then={["how-calls", ...(spare > 0 ? ["spare-call"] : []), "friends", "friends-numbers", "pick-commentator"]} />
      <ul className="facts">
        <li><strong>{HIGHER.calls}</strong> calls, no timer</li>
        <li><strong>{INTERVIEW.pointsPerAnswer}</strong> evidence per right call</li>
        {spare > 0 && <li><strong>{spare}</strong> wrong call won’t count</li>}
      </ul>
      <Friends boomer="shouts higher or lower" chase="gets me one more call at the end" />
      <p className="question" id="topic-name">Which numbers will I take on?</p>
      <div className="choices topics" role="group" aria-labelledby="topic-name">
        {topics.map(({ id, name: title, about }) => (
          <button
            key={id}
            className="choice topic"
            onClick={() => {
              const topic = id as NumbersId;
              hold(true);
              effect("tap");
              void fetchVoices(topic).catch(() => {});
              react("start");
              setPlaying({ topic, game: newGame(topic, spare) });
            }}
          >
            {title}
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

function Calls({ topic, first, react, finish }: { topic: NumbersId; first: Game; react: Props["react"]; finish: (right: number) => void }) {
  const [game, setGame] = useState(first);
  const buttons = useRef<HTMLDivElement>(null);
  /** The player that Boomer has called about. */
  const [bold, setBold] = useState<string | null>(null);
  const [chased, setChased] = useState(false);
  const chaseSpeaks = useRef(false);
  /** What is said about the last call. */
  const [verdict, setVerdict] = useState<Bit[]>([]);
  const { left, next, called, wins } = game;
  const right = rightCalls(game);
  const stat = statName(left.stat);
  const best = winner(game);
  const newList = game.wins === 0;
  /** The calls are over, but Chase can still be called. */
  const lastChance = isDone(game) && right < HIGHER.calls && !chased;
  const tip = `boomer-${next.value > left.value ? "higher" : "lower"}`;

  const soon = slipSoon(WHO, right);

  // The button that was pressed is replaced each time, so give the keyboard the first of the new ones.
  useEffect(() => buttons.current?.querySelector("button")?.focus({ preventScroll: true }), [called]);
  useEffect(() => {
    const cue = (id: string) => ({ who: WHO, id }) as const;
    if (!called) void say(...(chaseSpeaks.current ? [{ who: "chase", id: "chase-commentator" } as const] : []), ...(newList ? [cue(listLine(left.stat)), cue(tellLine(left))] : []), cue(askLine(topic, next)), ...soon.map((id) => ({ who: "rae", id }) as const));
    if (!called) chaseSpeaks.current = false;
  }, [left, next, called]);
  useEffect(() => hush, []);

  const decide = (call: Call) => {
    const after = makeCall(game, call);
    const { yes, no } = SUSPECTS[WHO];
    const ok = after.called!.right;
    const now = rightCalls(after);
    setGame(after);
    react(ok ? "right" : "wrong");
    effect(!ok ? "wrong" : told(WHO, now).length > told(WHO, right).length ? "admit" : "right");
    const misses = after.turns.length - now;
    const ended = isDone(after);
    const first = ok ? `${WHO}-yes-${(now - 1) % yes.length}` : `${WHO}-no-${(misses - 1) % no.length}`;
    const more = [...(after.called!.forgiven ? ["spared"] : []), ...(winner(after).retires && !ended ? ["retires"] : [])];
    setVerdict([first, { id: tellLine(next), text: `${next.name}, ${total(next.value)}.` }, ...more]);
    void say({ who: WHO, id: first }, { who: WHO, id: tellLine(next) }, ...more.map((id) => ({ who: "rae", id }) as const), ...(ended && now < HIGHER.calls && !chased ? [{ who: "rae", id: "last-call" } as const] : []));
  };
  const goOn = () => {
    if (isDone(game)) return finish(right);
    effect("tap");
    setGame(nextPlayer(game));
  };

  return (
    <>
      <div className="asking">
        <h2 id="panel-name">Most {stat}</h2>
        <p className="step">Call {Math.min(HIGHER.calls, callsMade(game) + (called && !called.forgiven ? 0 : 1))} of {HIGHER.calls}</p>
      </div>
      <div className="secrets" aria-hidden="true">
        {Array.from({ length: HIGHER.calls }, (_, i) => (
          <span key={i} className={[i < right ? "got" : "", told(WHO, i + 1).length > told(WHO, i).length ? "slip" : ""].join(" ")} />
        ))}
      </div>
      <div className="versus">
        <Player card={left} shown won={called ? best.card === left : null} note={wins > 0 ? `${wins} ${wins === 1 ? "win" : "wins"}` : ""} />
        <Player key={next.name} card={next} shown={called !== null} won={called ? best.card === next : null} note="" />
      </div>
      <p className="unseen">Does {next.name} have more {stat} than {left.name}, or fewer?</p>
      <Said className="verdict" status bits={called ? verdict : [{ id: askLine(topic, next), text: `What about ${next.name}?` }, ...(bold === next.name ? [] : soon)]} />
      {bold === next.name && !called && <Speech id={tip} />}
      {lastChance && <Speech id="last-call" />}
      <div className={lastChance ? "row tight" : "row calls"} ref={buttons}>
        {lastChance && (
          <CallButton
            who="chase"
            call={() => {
              chaseSpeaks.current = true;
              setChased(true);
              setGame(secondTry(game));
            }}
          />
        )}
        {called ? (
          <button key="on" className="main-button" onClick={goOn}>{isDone(game) ? "Hear what he says" : best.retires ? "New list" : "Next player"}</button>
        ) : (
          <>
            <button key="higher" className="main-button" onClick={() => decide("higher")}><Arrow />Higher</button>
            <button key="lower" className="main-button" onClick={() => decide("lower")}><Arrow down />Lower</button>
          </>
        )}
      </div>
      {bold === null && !called && (
        <div className="row tight">
          <CallButton
            who="boomer"
            call={() => {
              setBold(next.name);
              void say({ who: "boomer", id: tip });
              buttons.current?.querySelector("button")?.focus({ preventScroll: true });
            }}
          />
        </div>
      )}
    </>
  );
}

const Arrow = ({ down }: { down?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={down ? "M12 5v14m-6-6 6 6 6-6" : "M12 19V5m-6 6 6-6 6 6"} /></svg>
);

function Player({ card, shown, won, note }: { card: Card; shown: boolean; won: boolean | null; note: string }) {
  return (
    <div className={won === null ? "player" : won ? "player won" : "player lost"}>
      <p className="player-name">{card.name}</p>
      <p className="player-total">{shown ? <Total value={card.value} /> : <>?<span className="unseen"> not shown yet</span></>}</p>
      <p className="player-note">{note}</p>
    </div>
  );
}

/** Counts up to the total when it is revealed. */
function Total({ value }: { value: number }) {
  const [part, setPart] = useState(calm() ? 1 : 0);
  useEffect(() => {
    if (part === 1) return;
    const from = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, now - from) / 650);
      setPart(t);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return <><span aria-hidden="true">{total(Math.round(value * (1 - (1 - part) ** 3)))}</span><span className="unseen">{total(value)}</span></>;
}
