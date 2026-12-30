// Two players side by side, and the total that counts up when it is shown. The story and the quick game share them.
import { useEffect, useState } from "react";
import { total, type Card } from "./higher";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const Arrow = ({ down }: { down?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={down ? "M12 5v14m-6-6 6 6 6-6" : "M12 19V5m-6 6 6-6 6 6"} /></svg>
);

export function Player({ card, shown, won, note }: { card: Card; shown: boolean; won: boolean | null; note: string }) {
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
