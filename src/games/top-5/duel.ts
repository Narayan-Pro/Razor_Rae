// Top 5 as a challenge: the same record.
import { at, list, need, words } from "../../shared/need";
import type { Pack, Report } from "../../wall/challenge";
import type { LevelId } from "../../wall/levels";
import { RULES, score, startRound, type Heading, type Round } from "./engine";
import { HEADINGS } from "./levels";

export const unit: [string, string] = ["point", "points"];

const everybody = (heading: Heading) => heading.places.flatMap(({ names }) => names);
const headingOf = (level: LevelId, asked: unknown): Heading => need(HEADINGS[level].find(({ id }) => id === asked));

/** The places of the players who were named, and then the wrong names. */
export const pack = ({ heading, found, misses }: Round): Pack => ({ asked: heading.id, did: [found.map((name) => everybody(heading).indexOf(name)), misses] });

export const startDuel = (level: LevelId, asked: unknown): Round => startRound(headingOf(level, asked));

export const facts = headingOf;

export function report(level: LevelId, asked: unknown, did: unknown[], short: boolean): Report {
  const heading = headingOf(level, asked);
  const rounds = did.map((one): Round => {
    const [found, misses] = list(one);
    const names = list(found, 5).map((place) => at(everybody(heading), place));
    need(new Set(names).size === names.length);
    return { ...startRound(heading), found: names, misses: list(misses, RULES.lives).map(words) };
  });
  return {
    title: `${heading.stat} ${heading.scope}`,
    points: rounds.map((round) => (short ? round.found.length : score(round))),
    wrong: rounds.map(({ misses }) => misses),
    rows: heading.places.map(({ rank, names }) => ({
      ask: `Number ${rank.replace("=", ", level")}`,
      answer: names.join(" or "),
      said: rounds.map(({ found }) => {
        const named = found.find((name) => names.includes(name));
        return named ? { text: "Got it", right: true } : { text: "Missed", right: false };
      }),
    })),
  };
}
