import type { CSSProperties } from "react";
import facts from "./facts.json";
import type { Heading, Round } from "./engine";
import { inkOn } from "./match/ink";

const FACTS: Record<string, string> = facts;

export function colours(heading: Heading) {
  return { "--team": heading.colour, "--on-team": inkOn(heading.colour) } as CSSProperties;
}

export function Title({ heading }: { heading: Heading }) {
  return (
    <h1 className="board-title">
      <span className="board-stat">{heading.stat}</span> <span>{heading.scope}</span>
      {heading.note && <small>{heading.note}</small>}
    </h1>
  );
}

/** The five places. "reveal" fills the empty ones too, once the round is over. */
export function Board({ round, reveal }: { round: Round; reveal?: boolean }) {
  const hint = round.hinted.at(-1);
  return (
    <ol className="board">
      {round.heading.places.map(({ rank, names }, i) => {
        const named = names.find((name) => round.found.includes(name));
        const hinted = !named && !reveal && hint !== undefined && names.includes(hint);
        const kind = named ? "row-named" : reveal ? "row-missed" : hinted ? "row-hint" : "row-empty";
        return (
          <li key={rank + names[0]} className={`place-row ${kind}`} style={{ "--row": i } as CSSProperties}>
            <span className="row-rank">{rank}</span>
            <span className="row-name">
              {reveal ? names.join(" or ") : named ?? (hinted ? FACTS[hint] : <span className="unseen">Empty</span>)}
            </span>
            {reveal && <span className="row-mark" role="img" aria-label={named ? "named" : "missed"}>{named ? "✓" : "✗"}</span>}
          </li>
        );
      })}
    </ol>
  );
}
