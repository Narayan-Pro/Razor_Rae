// The old cups in the museum: five name cards to put in order, fewest first. Rae can walk away and come back.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { effect, fetchVoices, hush, say } from "./audio";
import { CASE } from "./Finale";
import { endingFor } from "./finale";
import { total } from "./higher";
import { askTotal, cardLine, inOrder, lift, check, lockIn, tryAgain, moveCard, newShelf, ORDER, ORDER_IDS, ORDER_TOPICS, orderStat, orderTopic, PAIRS, pairsRight, statLine, totalLine, valueOf, type OrderId, type Shelf } from "./order";
import { CallButton } from "./Phone";
import { Speech, Speeches, useSay, Words } from "./Speech";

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
      <Speeches ids={["shelf-look", "shelf-how"]} />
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
  const { stat, names, hinted } = shelf;
  const topic = orderTopic(stat);
  const list = useRef<HTMLOListElement>(null);
  /** The card that is being dragged. */
  const [held, setHeld] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const tops = useRef(new Map<string, number>());
  /** The card that has just moved, and which of its buttons did it. */
  const moved = useRef<{ name: string; way: "card" | "up" | "down" } | null>(null);
  const heading = `${orderStat(stat)}. Fewest first.`;

  useEffect(() => {
    void say(shelf.second === "taken" ? { who: "chase", id: "chase-shelf" } : { who: "rae", id: statLine(stat) });
    return hush;
  }, []);

  // The cards that make room slide to their new places instead of jumping.
  useLayoutEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const row of list.current!.children as HTMLCollectionOf<HTMLElement>) {
      const name = row.dataset.name!;
      const from = tops.current.get(name);
      if (!calm && from !== undefined && from !== row.offsetTop) row.animate([{ transform: `translateY(${from - row.offsetTop}px)` }, { transform: "none" }], { duration: 160, easing: "ease-out" });
      tops.current.set(name, row.offsetTop);
    }
    // A card that changes places in the page loses the keyboard focus, so give it back.
    if (!moved.current) return;
    const { name, way } = moved.current;
    moved.current = null;
    const row = [...(list.current!.children as HTMLCollectionOf<HTMLElement>)].find((one) => one.dataset.name === name)!;
    const button = row.querySelector<HTMLButtonElement>(`[data-way="${way}"]`)!;
    (button.disabled ? row.querySelector("button")! : button).focus({ preventScroll: true });
  }, [names]);

  const move = (name: string, to: number, way: "card" | "up" | "down" = "card") => {
    const next = moveCard(shelf, name, to);
    if (next === shelf) return;
    effect("clink");
    moved.current = { name, way };
    setMessage(`${name} is now number ${next.names.indexOf(name) + 1}.`);
    change(next);
  };
  // Followed on the whole window, because the card itself is taken out of the page and put back when it moves.
  const drag = useRef((_y: number) => {});
  drag.current = (y) => {
    // The place whose middle is nearest to the finger, leaving out how far a row still has to slide.
    const from = list.current!.getBoundingClientRect().top - list.current!.offsetTop;
    const gaps = [...(list.current!.children as HTMLCollectionOf<HTMLElement>)].map((row) => Math.abs(from + row.offsetTop + row.offsetHeight / 2 - y));
    move(held!, gaps.indexOf(Math.min(...gaps)));
  };
  useEffect(() => {
    if (held === null) return;
    const follow = (event: PointerEvent) => event.isPrimary && drag.current(event.clientY);
    const drop = () => setHeld(null);
    window.addEventListener("pointermove", follow);
    for (const end of ["pointerup", "pointercancel", "blur"]) window.addEventListener(end, drop);
    return () => {
      window.removeEventListener("pointermove", follow);
      for (const end of ["pointerup", "pointercancel", "blur"]) window.removeEventListener(end, drop);
    };
  }, [held]);
  const keys = (event: KeyboardEvent, name: string, i: number) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    move(name, i + (event.key === "ArrowUp" ? -1 : 1));
  };

  return (
    <>
      <h2 id="panel-name"><Words id={statLine(stat)} text={heading} /></h2>
      <p className="rule">Drag the cards, or use the arrows.</p>
      <p className="end" aria-hidden="true">Fewest</p>
      <ol className="cards" ref={list}>
        {names.map((name, i) => (
          <li key={name} data-name={name} className={held === name ? "held" : undefined}>
            <button
              className="name-card"
              data-way="card"
              aria-label={`${name}, number ${i + 1} of ${names.length}${hinted === name ? `, ${total(valueOf(stat, name))}` : ""}. Use the up and down arrow keys to move this card.`}
              onKeyDown={(event) => keys(event, name, i)}
              onPointerDown={(event) => {
                if (!event.isPrimary || event.button !== 0) return;
                setHeld(name);
                void say({ who: "rae", id: cardLine(topic, name) });
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7h.01M8 12h.01M8 17h.01M15 7h.01M15 12h.01M15 17h.01" /></svg>
              <span>{name}</span>
              {hinted === name && <strong>{total(valueOf(stat, name))}</strong>}
            </button>
            {([["up", -1, "m6 15 6-6 6 6"], ["down", 1, "m6 9 6 6 6-6"]] as const).map(([way, by, path]) => (
              <button key={way} className="nudge" data-way={way} aria-label={`Move ${name} ${way}`} disabled={i + by < 0 || i + by >= names.length} onClick={() => move(name, i + by, way)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
              </button>
            ))}
          </li>
        ))}
      </ol>
      <p className="end" aria-hidden="true">Most</p>
      {hinted ? <Speech id="shelf-skip" /> : shelf.second === "taken" && <Speech id="chase-shelf" />}
      <p className="unseen" role="status">{message}</p>
      <div className="row tight">
        <button className="main-button" onClick={done}>That’s the order</button>
        {!hinted && (
          <CallButton
            who="skip"
            call={() => {
              const next = askTotal(shelf);
              effect("tap");
              setMessage(`${next.hinted} has ${total(valueOf(stat, next.hinted!))}.`);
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
  return (
    <>
      <h2 id="panel-name">{orderStat(shelf.stat)}</h2>
      <Speeches ids={["shelf-nearly"]} />
      <p className="verdict"><strong>{pairsRight(shelf.stat, shelf.names)}</strong> of {PAIRS} pairs are the right way round.</p>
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
  useSay([says, ...right.map((name) => totalLine(stat, name))]);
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
      <p className="verdict">
        {pairs} of {PAIRS} pairs the right way round{hinted ? `, less ${ORDER.hintCost} for Skip’s help` : ""}. <strong>{points} evidence</strong>
      </p>
      <div className="row">
        <button className="main-button" onClick={pick}>Pick up each cup</button>
      </div>
    </>
  );
}

/** One of the old cups is the real one. All that is left is to wait for the buyer. */
function Found({ evidence, most, over, back, close }: { evidence: number; most: number; over: boolean; back: () => void; close: () => void }) {
  const ending = endingFor(evidence, most);
  return (
    <>
      <h2 id="panel-name">The real cup</h2>
      {!over && <Speeches ids={["shelf-heavy", "shelf-gold", "shelf-end"]} />}
      {over && <p>It’s back where it belongs, and this time the case is locked.</p>}
      <p className="total"><strong>{evidence}</strong> of {most} evidence</p>
      {!over && <p className="noted">{CASE[ending]} The more evidence you have, the better it ends.</p>}
      <div className="row">
        <button className="main-button" onClick={close}>{over ? "See how it ended" : "Wait for the buyer"}</button>
        <button className="quiet-button" onClick={back}>{over ? "Stay in the museum" : "Look for more clues first"}</button>
      </div>
    </>
  );
}
