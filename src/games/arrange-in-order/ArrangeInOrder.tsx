import { useEffect, useState } from "react";
import picture from "../../home/coins.jpg";
import { Intro } from "../../shared/Intro";
import { pickFresh } from "../../shared/pick";
import { pose, react } from "../../shared/rae";
import { load, save } from "../../shared/storage";
import { effect, fetchVoices, hush, say, setTune, startAudio } from "../museum/audio";
import { CardList } from "../museum/CardList";
import { total } from "../museum/higher";
import { LINES } from "../museum/lines";
import { askTotal, check, inOrder, lockIn, ORDER, ORDER_STATS, orderStat, orderTopic, PAIRS, pairsRight, shelfFor, statLine, totalLine, tryAgain, valueOf, type Shelf } from "../museum/order";
import { Words } from "../museum/Speech";

const LISTS = ORDER_STATS.map((id) => ({ id }));
const rae = (...ids: string[]) => void say(...ids.map((id) => ({ who: "rae", id }) as const));

export function ArrangeInOrder() {
  const [shelf, setShelf] = useState<Shelf>();

  function begin() {
    startAudio();
    effect("tap");
    setTune("question");
    pose("think");
    const seen = load<string[]>("order-seen", []);
    const { id } = pickFresh(LISTS, seen);
    save("order-seen", [...seen.filter((one) => one !== id), id]);
    void fetchVoices(orderTopic(id)).catch(() => {});
    setShelf(shelfFor(id));
  }

  if (!shelf) {
    return (
      <Intro
        name="Arrange in Order"
        picture={picture}
        lead="Five players and one stat, such as Test catches or runs for CSK. Put them in order, fewest first."
        rules={[[`+${ORDER.pairPoints}`, `for every two players the right way round, up to ${PAIRS * ORDER.pairPoints}`], [`−${ORDER.hintCost}`, "to see one player’s total"], ["2 tries", "at each list, and no clock"]]}
      >
        <button className="main-button" onClick={begin}>Lay out the cards</button>
      </Intro>
    );
  }
  if (shelf.points !== null) return <Told shelf={shelf} next={begin} />;
  return <Cards key={shelf.stat} shelf={shelf} change={setShelf} />;
}

function Cards({ shelf, change }: { shelf: Shelf; change: (shelf: Shelf) => void }) {
  const { stat, names, hinted, second } = shelf;
  const right = pairsRight(stat, names);
  const nearly = second === "asked";
  useEffect(() => {
    rae(statLine(stat));
    return hush;
  }, []);

  function done() {
    const next = check(shelf);
    const good = right === PAIRS;
    effect(good ? "right" : "wrong");
    react(good);
    if (next.second === "asked") rae(`pairs-${right}`);
    change(next);
  }

  return (
    <section className="card play">
      <h1 className="question"><Words id={statLine(stat)} text={`${orderStat(stat)}. Fewest first.`} /></h1>
      {nearly ? (
        <>
          <ol className="cards told">
            {names.map((name, i) => <li key={name}><span className="place">{i + 1}</span><span className="told-name">{name}</span></li>)}
          </ol>
          <p className="verdict" role="status">{LINES[`pairs-${right}`]!.text} You have one more try.</p>
          <div className="buttons">
            <button className="main-button" autoFocus onClick={() => (effect("tap"), pose("think"), hush(), change(tryAgain(shelf)))}>Move them again</button>
            <button className="quiet-button" onClick={() => (effect("tap"), change(lockIn(shelf)))}>Show the answer</button>
          </div>
        </>
      ) : (
        <>
          <CardList shelf={shelf} change={change} />
          <div className="buttons">
            <button className="main-button" onClick={done}>That’s the order</button>
            {!hinted && (
              <button
                className="quiet-button"
                onClick={() => {
                  const next = askTotal(shelf);
                  effect("clue");
                  rae(totalLine(stat, next.hinted!));
                  change(next);
                }}
              >
                Show me one total (−{ORDER.hintCost})
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function Told({ shelf, next }: { shelf: Shelf; next: () => void }) {
  const { stat, names, points } = shelf;
  const right = inOrder(shelf);
  const pairs = pairsRight(stat, names);
  const perfect = pairs === PAIRS;
  const [before] = useState(() => load("order-perfect", 0));
  const count = before + Number(perfect);
  useEffect(() => {
    setTune("search");
    pose(perfect ? "cheer" : "proud");
    if (perfect) {
      effect("crowd");
      save("order-perfect", count);
    }
    rae(`pairs-${pairs}`, ...right.map((name) => totalLine(stat, name)));
    return hush;
  }, []);
  return (
    <section className="card result">
      <h1>{perfect ? "Every one in its place" : pairs >= PAIRS * 0.7 ? "Nearly there" : "Here’s the right order"}</h1>
      <p className="final-score"><strong>{points}</strong> out of {PAIRS * ORDER.pairPoints}</p>
      {count > 0 && <p className="soft">You have put {count} {count === 1 ? "list" : "lists"} in perfect order.</p>}
      <h2>{orderStat(stat)}</h2>
      <ol className="cards told">
        {right.map((name, i) => {
          const was = names.indexOf(name);
          return (
            <li key={name} className={was === i ? "right" : "moved"}>
              <span className="place" aria-hidden="true">{was === i ? "✓" : ""}</span>
              <span className="told-name"><Words id={totalLine(stat, name)} text={name} /></span>
              <span className="was">{was === i ? <span className="unseen">You had this one right</span> : `You said ${was + 1}`}</span>
              <strong>{total(valueOf(stat, name))}</strong>
            </li>
          );
        })}
      </ol>
      <div className="buttons"><button className="main-button" onClick={next}>Next five</button></div>
    </section>
  );
}
