import { useEffect, useRef, useState } from "react";
import { pickFresh } from "../../shared/pick";
import { load, save } from "../../shared/storage";
import { throwBall } from "../../wall/ball";
import type { DayTurn } from "../../wall/day";
import { Intro } from "../../wall/Intro";
import { bestOf, keepBest, levelName, LEVELS, seenKey, today as todays, type LevelId } from "../../wall/levels";
import { Levels, OtherLevels } from "../../wall/LevelButtons";
import { Onward } from "../../wall/Onward";
import { effect } from "../../wall/sound";
import type { Turns } from "../../wall/Duel";
import { CardList } from "../museum/CardList";
import { total } from "../museum/higher";
import { askTotal, check, inOrder, lockIn, orderStat, shelfFor, tryAgain, valueOf, type Shelf } from "../museum/order";
import { pack, startDuel } from "./duel";
import { LISTS } from "./lists";
import { MOST_POINTS, SPOT_POINTS, spotsRight } from "./marks";

const GAME = "arrange-in-order";
const STATS = Object.fromEntries(LEVELS.map(({ id }) => [id, LISTS[id].stats])) as Record<LevelId, (typeof LISTS)[LevelId]["stats"]>;

export function ArrangeInOrder({ today, duel }: Turns) {
  // Today's five gives only one try, so the second counts as taken.
  const [level, setLevel] = useState<LevelId>(() => (today ? todays(STATS, today.day, 1).level : "easy"));
  const [shelf, setShelf] = useState<Shelf | undefined>(() => {
    if (duel) return { ...startDuel(duel.level, duel.asked), second: duel.short ? "taken" : null };
    if (!today) return;
    const { level, list } = todays(STATS, today.day, 1);
    return { ...shelfFor(list, today.random, LISTS[level].spread), second: "taken" };
  });

  /** The cards as they were given out, for a friend who gets the same ones. */
  const [start, setStart] = useState(shelf);

  function begin(level: LevelId) {
    effect("tap");
    const key = seenKey(GAME, level);
    const seen = load<string[]>(key, []);
    const { id } = pickFresh(STATS[level].map((id) => ({ id })), seen);
    save(key, [...seen.filter((one) => one !== id), id]);
    setLevel(level);
    const shelf = shelfFor(id, undefined, LISTS[level].spread);
    setStart(shelf);
    setShelf(shelf);
  }

  if (!shelf) {
    return (
      <Intro game={GAME} rules={[[`+${SPOT_POINTS}`, `for every player in the right spot, so ${MOST_POINTS} for all five`], ["0", "for a wrong spot. Nothing is taken off"], ["2 tries", "at each list, and no clock"]]}>
        <Levels game={GAME} pick={begin} unit=" perfect" />
      </Intro>
    );
  }
  if (shelf.points !== null) return <Told shelf={shelf} start={start!} level={level} next={begin} today={today} />;
  return <Cards key={shelf.stat} shelf={shelf} change={(next) => (duel && next.points !== null ? duel.done(pack(start!, next)) : setShelf(next))} short={!!today || !!duel?.short} />;
}

function Cards({ shelf, change, short }: { shelf: Shelf; change: (shelf: Shelf) => void; short: boolean }) {
  const { stat, names, hinted, second } = shelf;
  const points = spotsRight(shelf) * SPOT_POINTS;
  const title = useRef<HTMLHeadingElement>(null);

  function done() {
    const next = check(shelf);
    const good = points === MOST_POINTS;
    effect(good ? "right" : "wrong");
    if (good) throwBall(title.current);
    change(next);
  }

  return (
    <section className="play">
      <h1 ref={title}>{orderStat(stat)}. Fewest first.</h1>
      {second === "asked" ? (
        <>
          <ol className="cards told">
            {names.map((name, i) => <li key={name}><span className="place">{i + 1}</span><span className="told-name">{name}</span></li>)}
          </ol>
          <p role="status" className="verdict"><strong>{points} out of {MOST_POINTS}.</strong> Not quite. You have one more try.</p>
          <div className="buttons pair">
            <button className="button go" autoFocus onClick={() => (effect("tap"), change(tryAgain(shelf)))}>Move them again</button>
            <button className="button stop" onClick={() => (effect("tap"), change(lockIn(shelf)))}>Show the answer</button>
          </div>
        </>
      ) : (
        <>
          <CardList shelf={shelf} change={change} clink={() => effect("chalk")} />
          <div className="buttons pair">
            <button className="button go" onClick={done}>That’s the order</button>
            {!hinted && !short && (
              <button
                className="button stop"
                onClick={() => {
                  effect("chalk");
                  change(askTotal(shelf));
                }}
              >
                Show one total
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function Told({ shelf, start, level, next, today }: { shelf: Shelf; start: Shelf; level: LevelId; next: (level: LevelId) => void; today?: DayTurn }) {
  const { stat, names } = shelf;
  const right = inOrder(shelf);
  const spots = spotsRight(shelf);
  const points = spots * SPOT_POINTS;
  const perfect = points === MOST_POINTS;
  const [before] = useState(() => bestOf(GAME, level) ?? 0);
  const count = before + Number(perfect && !today);
  useEffect(() => {
    effect(perfect ? "crowd" : "end");
    if (!today) keepBest(GAME, level, count);
  }, []);
  return (
    <section className="result">
      <div>
        <h1>{perfect ? "Every one in its place" : spots >= 3 ? "Nearly there" : "Here’s the right order"}</h1>
        <p className="final"><strong>{points}</strong> out of {MOST_POINTS}</p>
        {!today && <p className="soft">{levelName(level)} level{count > 0 && `. You have put ${count} ${count === 1 ? "list" : "lists"} in perfect order`}</p>}
        <Onward today={today} part={{ game: GAME, level, ...pack(start, shelf) }} points={spots} again={() => next(level)} label="Next five" />
        {!today && <OtherLevels level={level} pick={next} />}
      </div>
      <div>
        <h2>{orderStat(stat)}</h2>
        <ol className="cards told">
          {right.map((name, i) => {
            const was = names.indexOf(name);
            return (
              <li key={name} className={was === i ? "good" : "moved"}>
                <span className="place" aria-hidden="true">{was === i ? "✓" : "✗"}</span>
                <span className="told-name">{name}</span>
                <span className="was">{was === i ? <span className="unseen">You had this one right</span> : `you said ${was + 1}`}</span>
                <strong>{total(valueOf(stat, name))}</strong>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
