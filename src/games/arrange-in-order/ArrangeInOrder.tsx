import { useEffect, useRef, useState } from "react";
import { pickFresh } from "../../shared/pick";
import { load, save } from "../../shared/storage";
import { throwBall } from "../../wall/ball";
import { takeTurns, type DayTurn } from "../../wall/day";
import { Intro } from "../../wall/Intro";
import { nameLine, said } from "../../wall/lines";
import { Onward } from "../../wall/Onward";
import { effect, hush, say, setMusic, useSay } from "../../wall/sound";
import { Words } from "../../wall/Speech";
import { CardList } from "../museum/CardList";
import { total } from "../museum/higher";
import { askTotal, check, inOrder, lockIn, ORDER, ORDER_STATS, orderStat, PAIRS, pairsRight, shelfFor, statLine, totalLine, tryAgain, valueOf, type Shelf } from "../museum/order";

const LISTS = ORDER_STATS.map((id) => ({ id }));

export function ArrangeInOrder({ today }: { today?: DayTurn }) {
  // Today's five gives only one try, so the second counts as taken.
  const [shelf, setShelf] = useState<Shelf | undefined>(() => today && { ...shelfFor(takeTurns(ORDER_STATS, today.day), today.random), second: "taken" });

  function begin() {
    effect("tap");
    const seen = load<string[]>("order-seen", []);
    const { id } = pickFresh(LISTS, seen);
    save("order-seen", [...seen.filter((one) => one !== id), id]);
    setShelf(shelfFor(id));
  }

  if (!shelf) {
    return (
      <Intro game="arrange-in-order" rules={[[`+${ORDER.pairPoints}`, `for every two players the right way round, up to ${PAIRS * ORDER.pairPoints}`], [`−${ORDER.hintCost}`, "to see one player’s total"], ["2 tries", "at each list, and no clock"]]}>
        <button className="button go" onClick={begin}>Write up the names</button>
      </Intro>
    );
  }
  if (shelf.points !== null) return <Told shelf={shelf} next={begin} today={today} />;
  return <Cards key={shelf.stat} shelf={shelf} change={setShelf} today={today} />;
}

function Cards({ shelf, change, today }: { shelf: Shelf; change: (shelf: Shelf) => void; today?: DayTurn }) {
  const { stat, names, hinted, second } = shelf;
  const title = useRef<HTMLHeadingElement>(null);
  useSay(statLine(stat));
  useEffect(() => setMusic(true), []);

  function done() {
    const next = check(shelf);
    const good = pairsRight(stat, names) === PAIRS;
    effect(good ? "right" : "wrong");
    if (good) throwBall(title.current);
    if (next.second === "asked") void say("order-again");
    change(next);
  }

  return (
    <section className="play">
      <h1 ref={title}><Words id={statLine(stat)} text={`${orderStat(stat)}. Fewest first.`} /></h1>
      {second === "asked" ? (
        <>
          <ol className="cards told">
            {names.map((name, i) => <li key={name}><span className="place">{i + 1}</span><span className="told-name">{name}</span></li>)}
          </ol>
          <p role="status" className="verdict"><strong>{pairsRight(stat, names)} out of {PAIRS}.</strong> <Words id="order-again" text={said("order-again")} /></p>
          <div className="buttons pair">
            <button className="button go" autoFocus onClick={() => (effect("tap"), hush(), change(tryAgain(shelf)))}>Move them again</button>
            <button className="button stop" onClick={() => (effect("tap"), change(lockIn(shelf)))}>Show the answer</button>
          </div>
        </>
      ) : (
        <>
          <CardList shelf={shelf} change={change} read={(name) => void say(nameLine(name))} clink={() => effect("chalk")} />
          <div className="buttons pair">
            <button className="button go" onClick={done}>That’s the order</button>
            {!hinted && !today && (
              <button
                className="button stop"
                onClick={() => {
                  const next = askTotal(shelf);
                  effect("chalk");
                  void say(totalLine(stat, next.hinted!));
                  change(next);
                }}
              >
                Show one total (−{ORDER.hintCost})
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function Told({ shelf, next, today }: { shelf: Shelf; next: () => void; today?: DayTurn }) {
  const { stat, names, points } = shelf;
  const right = inOrder(shelf);
  const pairs = pairsRight(stat, names);
  const perfect = pairs === PAIRS;
  const [before] = useState(() => load("order-perfect", 0));
  const count = before + Number(perfect && !today);
  useEffect(() => {
    effect(perfect ? "crowd" : "end");
    if (count > before) save("order-perfect", count);
    void say(perfect ? "end-all" : pairs >= PAIRS * 0.7 ? "end-good" : "end-poor", ...right.map((name) => totalLine(stat, name)));
    return hush;
  }, []);
  return (
    <section className="result">
      <div>
        <h1>{perfect ? "Every one in its place" : pairs >= PAIRS * 0.7 ? "Nearly there" : "Here’s the right order"}</h1>
        <p className="final"><strong>{today ? pairs : points}</strong> out of {PAIRS * ORDER.pairPoints}</p>
        {!today && count > 0 && <p className="soft">You have put {count} {count === 1 ? "list" : "lists"} in perfect order.</p>}
        <Onward today={today} points={Math.floor(pairs / 2)} again={next} label="Next five" />
      </div>
      <div>
        <h2>{orderStat(stat)}</h2>
        <ol className="cards told">
          {right.map((name, i) => {
            const was = names.indexOf(name);
            return (
              <li key={name} className={was === i ? "good" : "moved"}>
                <span className="place" aria-hidden="true">{was === i ? "✓" : "✗"}</span>
                <span className="told-name"><Words id={totalLine(stat, name)} text={name} /></span>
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
