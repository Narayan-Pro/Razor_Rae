// Five name cards that are put in order by dragging, with buttons or with the keyboard. The story and the quick game share them.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { total } from "./higher";
import { moveCard, valueOf, type Shelf } from "./order";

interface Props {
  shelf: Shelf;
  change: (shelf: Shelf) => void;
  /** Says a name when its card is touched. */
  read?: (name: string) => void;
  /** The sound of a card that moves. */
  clink: () => void;
}

export function CardList({ shelf, change, read, clink }: Props) {
  const { stat, names, hinted } = shelf;
  const list = useRef<HTMLOListElement>(null);
  /** The card that is being dragged. */
  const [held, setHeld] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const tops = useRef(new Map<string, number>());
  /** The card that has just moved, and which of its buttons did it. */
  const moved = useRef<{ name: string; way: "card" | "up" | "down" } | null>(null);
  useEffect(() => {
    if (hinted) setMessage(`${hinted} has ${total(valueOf(stat, hinted))}.`);
  }, [hinted]);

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
    clink();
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
                read?.(name);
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
      <p className="unseen" role="status">{message}</p>
    </>
  );
}
