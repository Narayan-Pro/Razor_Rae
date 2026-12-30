// The old cups in the museum: five name cards to put in order, fewest first. Rae can walk away and come back.
import { useEffect, useRef } from "react";
import { effect, fetchVoices, hush, say } from "./audio";
import { CardList } from "./CardList";
import { endingFor } from "./finale";
import { total } from "./higher";
import { askTotal, cardLine, inOrder, lift, check, lockIn, tryAgain, newShelf, ORDER, ORDER_IDS, ORDER_TOPICS, orderStat, orderTopic, PAIRS, pairsRight, statLine, totalLine, valueOf, type OrderId, type Shelf } from "./order";
import { CallButton } from "./Phone";
import { Said, Speech, Speeches, useSay, Words } from "./Speech";

interface Props {
  shelf: Shelf | null;
  change: (shelf: Shelf) => void;
  back: () => void;
  react: (how: "start" | "right" | "wrong" | "found") => void;
  evidence: number;
  most: number;
  /** The story has ended already. */
  over: boolean;
  /** On to the last scene. */
  close: () => void;
}

export function Order({ shelf, change, back, react, evidence, most, over, close }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const step = shelf === null ? "choose" : shelf.points === null ? (shelf.second === "asked" ? "nearly" : "cards") : shelf.lifted ? "found" : "told";
  const was = useRef(step);
  useEffect(() => {
    if (was.current === step) return;
    was.current = step;
    box.current?.focus({ preventScroll: true });
    box.current?.closest(".panel")?.scrollTo(0, 0);
  }, [step]);

  return (
    <div className="stack" ref={box} tabIndex={-1}>
      {step === "choose" ? (
        <Choose
          back={back}
          choose={(id) => {
            effect("tap");
            void fetchVoices("calls").catch(() => {});
            void fetchVoices(id).catch(() => {});
            react("start");
            change(newShelf(id));
          }}
        />
      ) : step === "cards" ? (
        <Cards
          shelf={shelf!}
          back={back}
          change={change}
          done={() => {
            const next = check(shelf!);
            const good = pairsRight(next.stat, next.names) >= PAIRS * 0.7;
            effect(good ? "right" : "wrong");
            react(good ? "right" : "wrong");
            change(next);
          }}
        />
      ) : step === "nearly" ? (
        <Nearly
          shelf={shelf!}
          again={() => change(tryAgain(shelf!))}
          settle={() => {
            effect("tap");
            change(lockIn(shelf!));
          }}
        />
      ) : step === "told" ? (
        <Told
          shelf={shelf!}
          pick={() => {
            effect("rub");
            react("found");
            change(lift(shelf!));
          }}
        />
      ) : (
        <Found evidence={evidence} most={most} over={over} back={back} close={close} />
      )}
    </div>
  );
}

function Choose({ back, choose }: { back: () => void; choose: (id: OrderId) => void }) {
  return (
    <>
      <h2 id="panel-name">The old cups</h2>
      <Speeches ids={["shelf-look", "shelf-how"]} then={["how-order", "pick-order"]} />
      <ul className="facts">
        <li><strong>{ORDER.players}</strong> players, no timer</li>
        <li>Up to <strong>{PAIRS * ORDER.pairPoints}</strong> evidence</li>
      </ul>
      <p className="question" id="topic-name">What’s on the cards?</p>
      <div className="choices topics" role="group" aria-labelledby="topic-name">
        {ORDER_IDS.map((id) => (
          <button key={id} className="choice topic" onClick={() => choose(id)}>
            {ORDER_TOPICS[id].name}
            <span>{ORDER_TOPICS[id].about}</span>
          </button>
        ))}
      </div>
      <div className="row">
        <button className="quiet-button" onClick={back}>Come back later</button>
      </div>
    </>
  );
}

function Cards({ shelf, change, back, done }: { shelf: Shelf; change: (shelf: Shelf) => void; back: () => void; done: () => void }) {
  const { stat, hinted } = shelf;
  const heading = `${orderStat(stat)}. Fewest first.`;

  useEffect(() => {
    void say(shelf.second === "taken" ? { who: "chase", id: "chase-shelf" } : { who: "rae", id: statLine(stat) }, { who: "rae", id: "how-cards" });
    return hush;
  }, []);

  return (
    <>
      <h2 id="panel-name"><Words id={statLine(stat)} text={heading} /></h2>
      <Said className="rule" bits={["how-cards"]} />
      <CardList shelf={shelf} change={change} read={(name) => void say({ who: "rae", id: cardLine(orderTopic(shelf.stat), name) })} clink={() => effect("clink")} />
      {hinted ? <Speech id="shelf-skip" /> : shelf.second === "taken" && <Speech id="chase-shelf" />}
      <div className="row tight">
        <button className="main-button" onClick={done}>That’s the order</button>
        {!hinted && (
          <CallButton
            who="skip"
            call={() => {
              const next = askTotal(shelf);
              effect("tap");
              void say({ who: "skip", id: "shelf-skip" }, { who: "rae", id: totalLine(stat, next.hinted!) });
              change(next);
            }}
          >
            for one total ({ORDER.hintCost} evidence)
          </CallButton>
        )}
        <button className="quiet-button" onClick={back}>Come back later</button>
      </div>
    </>
  );
}

/** Not every card is right, but Chase can still be called. */
function Nearly({ shelf, again, settle }: { shelf: Shelf; again: () => void; settle: () => void }) {
  const pairs = `pairs-${pairsRight(shelf.stat, shelf.names)}`;
  return (
    <>
      <h2 id="panel-name">{orderStat(shelf.stat)}</h2>
      <Speeches ids={["shelf-nearly"]} then={[pairs]} />
      <Said className="verdict" bits={[pairs]} />
      <div className="row tight">
        <CallButton who="chase" call={again}>for a second try</CallButton>
        <button className="quiet-button" onClick={settle}>Leave it like this</button>
      </div>
    </>
  );
}

/** The right order, with every total. */
function Told({ shelf, pick }: { shelf: Shelf; pick: () => void }) {
  const { stat, names, points, hinted } = shelf;
  const right = inOrder(shelf);
  const pairs = pairsRight(stat, names);
  const says = pairs === PAIRS ? "shelf-all" : pairs >= PAIRS * 0.7 ? "shelf-most" : "shelf-some";
  const score = [`pairs-${pairs}`, ...(hinted ? ["less-skip"] : []), `won-${points}`];
  useSay([says, ...right.map((name) => totalLine(stat, name)), ...score]);
  return (
    <>
      <h2 id="panel-name">{orderStat(stat)}</h2>
      <Speech id={says} />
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
      <Said className="verdict" bits={score} />
      <div className="row">
        <button className="main-button" onClick={pick}>Pick up each cup</button>
      </div>
    </>
  );
}

/** One of the old cups is the real one. All that is left is to wait for the buyer. */
function Found({ evidence, most, over, back, close }: { evidence: number; most: number; over: boolean; back: () => void; close: () => void }) {
  const strength = `case-${endingFor(evidence, most)}`;
  return (
    <>
      <h2 id="panel-name">The real cup</h2>
      <Speeches ids={over ? ["cup-home"] : ["shelf-heavy", "shelf-gold", "shelf-end"]} then={over ? [] : [strength]} />
      {!over && <Said bits={[strength]} />}
      <div className="row">
        <button className="main-button" onClick={close}>{over ? "See how it ended" : "Wait for the buyer"}</button>
        <button className="quiet-button" onClick={back}>{over ? "Stay in the museum" : "Look for more clues first"}</button>
      </div>
    </>
  );
}
