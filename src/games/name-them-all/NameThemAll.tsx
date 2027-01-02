import { useEffect, useRef, useState } from "react";
import { AnswerBox } from "../../shared/AnswerBox";
import { pickFresh } from "../../shared/pick";
import { load, save } from "../../shared/storage";
import { throwBall } from "../../wall/ball";
import { Tally, Wickets } from "../../wall/chalk";
import { DAY_POINTS, type DayTurn } from "../../wall/day";
import { Intro } from "../../wall/Intro";
import { keepBest, levelName, seenKey, today as todays, type LevelId } from "../../wall/levels";
import { Levels, OtherLevels } from "../../wall/LevelButtons";
import { Onward } from "../../wall/Onward";
import { SendChallenge } from "../../wall/Send";
import { effect } from "../../wall/sound";
import type { Turns } from "../../wall/Duel";
import { pack, startDuel } from "./duel";
import { isComplete, RULES, score, startRound, tryName, type Condition, type Player, type Round } from "./engine";
import { LISTS } from "./levels";

const GAME = "name-them-all";

/** Long enough for Today's five, where any five names will do. */
const long = (lists: Condition[]) => lists.filter(({ players }) => players.length >= DAY_POINTS * 2);
const DAY_LISTS = { easy: long(LISTS.easy), medium: long(LISTS.medium), insane: long(LISTS.insane) };
/** In Today's five, three wrong names end the round. */
const DAY_WICKETS = 3;
const isDayOver = (round: Round) => round.found.length >= DAY_POINTS || round.misses.length >= DAY_WICKETS;

export function NameThemAll({ today, duel }: Turns) {
  const [level, setLevel] = useState<LevelId>("easy");
  const [round, setRound] = useState<Round | undefined>(() => (duel ? startDuel(duel.level, duel.asked) : today && startRound(todays(DAY_LISTS, today.day, 0).list)));
  const [finished, setFinished] = useState(false);

  function begin(level: LevelId) {
    effect("tap");
    const key = seenKey(GAME, level);
    const seen = load<string[]>(key, []);
    const condition = pickFresh(LISTS[level], seen);
    setLevel(level);
    save(key, [...seen.filter((id) => id !== condition.id), condition.id]);
    setFinished(false);
    setRound(startRound(condition));
  }

  function finish(last: Round) {
    if (duel) return duel.done(pack(last));
    setRound(last);
    setFinished(true);
  }

  if (!round) {
    return (
      <Intro game={GAME} rules={[[`+${RULES.namePoints}`, "for each player you name"], ["0", "for a wrong name, so keep guessing"], ["No clock", "so take all the time you need"]]}>
        <Levels game={GAME} pick={begin} />
      </Intro>
    );
  }
  if (finished) return <Result round={round} level={level} onPlay={begin} today={today} />;
  return <Playing key={round.condition.id} start={round} onFinish={finish} today={today} />;
}

/** The names written on the wall so far. */
function Names({ players, label, stats }: { players: Player[]; label: string; stats?: boolean }) {
  return (
    <ul className="names" aria-label={label}>
      {players.map((player) => <li key={player.name}><span>{player.name}</span>{stats && <small>{player.stat}</small>}</li>)}
    </ul>
  );
}

function Playing({ start, onFinish, today }: { start: Round; onFinish: (round: Round) => void; today?: DayTurn }) {
  const [round, setRound] = useState(start);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<{ text: string; wrong?: boolean }>();
  const { condition, found } = round;
  const title = useRef<HTMLHeadingElement>(null);
  /** The last name of the day stays on the wall for a moment before the result. */
  const over = !!today && isDayOver(round);
  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => onFinish(round), 1400);
    return () => window.clearTimeout(id);
  }, [over]);

  function submit() {
    if (over) return;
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
    if (right) throwBall(title.current);
    setMessage(right ? { text: `${next.found.at(-1)!.name} is on the list` } : { text: name, wrong: true });
    if (isComplete(next)) onFinish(next);
  }

  return (
    <section className="play">
      <h1 ref={title}>{condition.text}.</h1>
      {today && <p className="for-today"><strong>{condition.players.length}</strong> players fit. Name any <strong>{DAY_POINTS}</strong> of them.</p>}
      {condition.note && <p className="soft">{condition.note}</p>}
      <div className="scores">
        <p><strong>{found.length}</strong> of {today ? DAY_POINTS : condition.players.length} named</p>
        <Tally count={found.length} />
        {today && <Wickets left={DAY_WICKETS - round.misses.length} />}
      </div>
      <Names players={found.toReversed()} label="Players you have named" />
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
        <p role="status">{message?.wrong ? <><s>{message.text}</s> Not on the list.</> : message?.text}</p>
        <button className="button small" onClick={() => onFinish(round)}>That’s all I know</button>
      </div>
    </section>
  );
}

function Result({ round, level, onPlay, today }: { round: Round; level: LevelId; onPlay: (level: LevelId) => void; today?: DayTurn }) {
  const { condition, found, misses } = round;
  const key = `names-best-${condition.id}`;
  const [oldBest] = useState(() => load(key, 0));
  const [shown, setShown] = useState(false);
  const isBest = !today && found.length > oldBest;
  const all = isComplete(round) || (!!today && found.length >= DAY_POINTS);
  useEffect(() => {
    effect(isBest || all ? "crowd" : "end");
    if (isBest) save(key, found.length);
    if (!today) keepBest(GAME, level, score(round));
  }, []);
  const rest = condition.players.filter((player) => !found.includes(player));

  return (
    <section className="result long">
      <div>
        <h1>{all ? (today ? "All five named" : "You named them all") : isBest ? "New best for this list" : "Good try"}</h1>
        <p className="final"><strong>{today ? found.length : score(round)}</strong> {today ? "named" : "points"}</p>
        {!today && (
          <p className="soft">
            {found.length} of {condition.players.length} named
            {!isBest && oldBest > found.length && `, your best is ${oldBest}`}. {levelName(level)} level
          </p>
        )}
        <Onward today={today} points={found.length} again={() => onPlay(level)} label="Play another list" />
        {!today && <SendChallenge game={GAME} level={level} pack={pack(round)} />}
        {!today && <OtherLevels level={level} pick={onPlay} />}
      </div>
      <div>
        <h2>{condition.text}</h2>
        {condition.note && <p className="soft">{condition.note}</p>}
        {found.length > 0 && <Names players={found} label="Players you named" stats />}
        {/* The missed names stay hidden until they are asked for, so the list is still worth playing again. */}
        {rest.length > 0 && (shown ? (
          <>
            <h2>The others</h2>
            <Names players={rest} label="Players you missed" stats />
          </>
        ) : (
          <button className="button small" onClick={() => (effect("chalk"), setShown(true))}>Show the other {rest.length}</button>
        ))}
        {misses.length > 0 && <p className="soft">Not on the list: {misses.join(", ")}</p>}
      </div>
    </section>
  );
}
