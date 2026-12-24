import type { CSSProperties } from "react";
import facts from "./facts.json";
import { RULES, type Heading, type Round } from "./engine";
import { inkOn } from "./match/ink";

const FACTS: Record<string, string> = facts;

export function Lives({ left }: { left: number }) {
  return (
    <span className="lives" role="img" aria-label={`${left} of ${RULES.lives} lives left`}>
      {Array.from({ length: RULES.lives }, (_, i) => (
        <svg key={i} className={i < left ? "life" : "life life-lost"} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 3.5Q12.5 12 8 20.5M16 3.5Q11.5 12 16 20.5" />
        </svg>
      ))}
    </span>
  );
}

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
          <li key={rank + names[0]} className={`row ${kind}`} style={{ "--row": i } as CSSProperties}>
            <span className="row-rank">{rank}</span>
            <span className="row-name">
              {reveal ? names.join(" or ") : named ?? (hinted ? FACTS[hint] : <span className="hidden-text">Empty</span>)}
            </span>
            {reveal && <span className="row-mark" role="img" aria-label={named ? "named" : "missed"}>{named ? "✓" : "✗"}</span>}
          </li>
        );
      })}
    </ol>
  );
}
