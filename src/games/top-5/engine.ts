// The rules of Top 5, kept apart from the screen code so they can be tested.
import { findNames, matchName } from "../../shared/matchName";

export interface Heading {
  id: string;
  text: string;
  /** A short rule, shown under the heading, for when the text alone could be read two ways. */
  note?: string;
  /** Five places, top first. A place holds two names when those players are level, and either one fills it. */
  places: string[][];
}

/** Change these numbers to change the game's balance. */
export const RULES = {
  lives: 3,
  namePoints: 10,
  /** For each life left once all five places are filled. */
  lifePoints: 10,
};

export interface Round {
  heading: Heading;
  /** Players named so far, in the order they were named. */
  found: string[];
  /** Names typed that are not in the top 5. Each one cost a life. */
  misses: string[];
  gaveUp: boolean;
}

export type Verdict = "right" | "already" | "level" | "unclear" | "wrong";

export function startRound(heading: Heading): Round {
  return { heading, found: [], misses: [], gaveUp: false };
}

export function livesLeft(round: Round): number {
  return RULES.lives - round.misses.length;
}

export function isComplete(round: Round): boolean {
  return round.found.length === round.heading.places.length;
}

export function isOver(round: Round): boolean {
  return round.gaveUp || livesLeft(round) <= 0 || isComplete(round);
}

export function score(round: Round): number {
  return round.found.length * RULES.namePoints + (isComplete(round) ? livesLeft(round) * RULES.lifePoints : 0);
}

/** Only a new wrong name costs a life. An unclear or repeated name is free. */
export function tryName(round: Round, typed: string): { round: Round; verdict: Verdict } {
  if (isOver(round)) return { round, verdict: "already" };
  const { fits, unclear } = findNames(typed, round.heading.places.flat());
  const left = fits.filter((name) => !round.found.includes(name));

  if (left.length > 1) return { round, verdict: "unclear" };
  if (left.length === 1) {
    const name = left[0]!;
    const place = round.heading.places.find((players) => players.includes(name))!;
    if (place.some((player) => round.found.includes(player))) return { round, verdict: "level" };
    return { round: { ...round, found: [...round.found, name] }, verdict: "right" };
  }
  if (fits.length > 0) return { round, verdict: "already" };
  if (unclear) return { round, verdict: "unclear" };
  if (round.misses.some((miss) => matchName(typed, miss) === "right")) return { round, verdict: "already" };
  return { round: { ...round, misses: [...round.misses, typed] }, verdict: "wrong" };
}
