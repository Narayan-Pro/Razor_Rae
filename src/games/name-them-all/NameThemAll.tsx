import { useEffect, useState } from "react";
import picture from "../../home/shirts.jpg";
import { AnswerBox } from "../../shared/AnswerBox";
import { Intro } from "../../shared/Intro";
import { pickFresh } from "../../shared/pick";
import { pose, react } from "../../shared/rae";
import { load, save } from "../../shared/storage";
import { effect, setTune, startAudio } from "../museum/audio";
import { isComplete, RULES, score, startRound, tryName, type Condition, type Player, type Round } from "./engine";

export function NameThemAll({ conditions }: { conditions: Condition[] }) {
  const [round, setRound] = useState<Round>();
  const [finished, setFinished] = useState(false);

  function begin() {
    startAudio();
    effect("tap");
    setTune("question");
    pose("think");
    const seen = load<string[]>("names-seen", []);
    const condition = pickFresh(conditions, seen);
    save("names-seen", [...seen.filter((id) => id !== condition.id), condition.id]);
    setFinished(false);
    setRound(startRound(condition));
  }

  function finish(last: Round) {
    setTune("search");
    pose(isComplete(last) ? "cheer" : "proud");
    setRound(last);
    setFinished(true);
  }

  if (!round) {
    return (
      <Intro
        name="Name Them All"
        picture={picture}
        lead="You get one condition. Name as many players who fit it as you can, in any order. A surname is usually enough, and small spelling mistakes are fine."
        rules={[[`+${RULES.namePoints}`, "for each player you name"], ["0", "for a wrong name, so keep guessing"], ["No clock", "so take all the time you need"]]}
      >
        <button className="main-button" onClick={begin}>Show me the condition</button>
      </Intro>
    );
  }
  if (finished) return <Result round={round} onPlay={begin} />;
  return <Playing key={round.condition.id} start={round} onFinish={finish} />;
}

/** Names in gold on dark wood, like the boards on a clubhouse wall. */
function Honours({ players, label, stats }: { players: Player[]; label: string; stats?: boolean }) {
  return (
    <ul className="honours" aria-label={label}>
      {players.map((player) => <li key={player.name}><span>{player.name}</span>{stats && <small>{player.stat}</small>}</li>)}
    </ul>
  );
}

function Playing({ start, onFinish }: { start: Round; onFinish: (round: Round) => void }) {
  const [round, setRound] = useState(start);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<{ text: string; wrong?: boolean }>();
  const { condition, found } = round;

  function submit() {
    const name = typed.trim();
    const { round: next, verdict } = tryName(round, name);
    setRound(next);
    if (verdict === "unclear") {
      setMessage({ text: `More than one player fits ${name}. Type the full name.` });
      return;
    }
    setTyped("");
    if (verdict === "already") {
      setMessage({ text: `You already have ${name}` });
      return;
    }
    const right = verdict === "right";
    effect(right ? "right" : "wrong");
    react(right);
    setMessage(right ? { text: `${next.found.at(-1)!.name} is on the list` } : { text: `${name} is not on the list`, wrong: true });
    if (isComplete(next)) onFinish(next);
  }

  return (
    <section className="card play">
      <h1 className="question">{condition.text}</h1>
      {condition.note && <p className="soft">{condition.note}</p>}
      <div className="scores">
        <p><strong>{found.length}</strong> of {condition.players.length} named</p>
        <p><strong>{score(round)}</strong> points</p>
      </div>
      <Honours players={found.toReversed()} label="Players you have named" />
      <AnswerBox
        value={typed}
        mark={message?.wrong ? "wrong" : undefined}
        onType={(value) => {
          setTyped(value);
          setMessage(undefined);
        }}
        onAnswer={submit}
      />
      <div className="under-answer">
        <p role="status">{message?.text}</p>
        <button className="quiet-button" onClick={() => onFinish(round)}>That’s all I know</button>
      </div>
    </section>
  );
}

function Result({ round, onPlay }: { round: Round; onPlay: () => void }) {
  const { condition, found, misses } = round;
  const key = `names-best-${condition.id}`;
  const [oldBest] = useState(() => load(key, 0));
  const [shown, setShown] = useState(false);
  const isBest = found.length > oldBest;
  const all = isComplete(round);
  useEffect(() => {
    effect(isBest ? "crowd" : "admit");
    if (isBest) save(key, found.length);
  }, []);
  const rest = condition.players.filter((player) => !found.includes(player));

  return (
    <section className="card result">
      <h1>{all ? "You named them all" : isBest ? "New best for this list" : "Good try"}</h1>
      <p className="final-score"><strong>{score(round)}</strong> points</p>
      <p className="soft">
        {found.length} of {condition.players.length} named
        {!isBest && oldBest > found.length && `, your best is ${oldBest}`}
      </p>
      <button className="main-button" onClick={onPlay}>Play another list</button>
      <h2>{condition.text}</h2>
      {condition.note && <p className="soft">{condition.note}</p>}
      {found.length > 0 && <Honours players={found} label="Players you named" stats />}
      {/* The missed names stay hidden until they are asked for, so the list is still worth playing again. */}
      {!all && (shown ? (
        <>
          <h2>The ones you missed</h2>
          <Honours players={rest} label="Players you missed" stats />
        </>
      ) : (
        <button className="quiet-button" onClick={() => (effect("page"), setShown(true))}>Show the {rest.length} I missed</button>
      ))}
      {misses.length > 0 && <p className="soft">Not on the list: {misses.join(", ")}</p>}
    </section>
  );
}
