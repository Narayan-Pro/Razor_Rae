// The rules of Top 5, kept apart from the screen code so they can be tested.
import { findNames, matchName } from "../../shared/matchName";
import { pickFresh } from "../../shared/pick";

export interface Heading {
  id: string;
  /** The big words, such as "Most runs". Together with the scope they make a full heading. */
  stat: string;
  scope: string;
  /** A short rule, shown under the heading, for when the text alone could be read two ways. */
  note?: string;
  /** The team's colour, used for the leaderboard. */
  colour: string;
  /** Five places, top first. */
  places: Place[];
}

export interface Place {
  /** Shown on the leaderboard. Players on the same total share a rank, such as "3=". */
  rank: string;
  /** Usually one name. Two when players are level for the last place, and either one fills it. */
  names: string[];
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
  /** How many wrong names end the round. The safe in the story lets you try for ever. */
  lives: number;
  /** The players hinted at so far, newest last. */
  hinted: string[];
}

export type Verdict = "right" | "already" | "level" | "unclear" | "wrong";

export function startRound(heading: Heading, lives = RULES.lives): Round {
  return { heading, found: [], misses: [], gaveUp: false, lives, hinted: [] };
}

export function livesLeft(round: Round): number {
  return round.lives - round.misses.length;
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
  const { fits, unclear } = findNames(typed, round.heading.places.flatMap((place) => place.names));
  const left = fits.filter((name) => !round.found.includes(name));

  if (left.length > 1) return { round, verdict: "unclear" };
  if (left.length === 1) {
    const name = left[0]!;
    const place = round.heading.places.find(({ names }) => names.includes(name))!;
    if (place.names.some((player) => round.found.includes(player))) return { round, verdict: "level" };
    return { round: { ...round, found: [...round.found, name] }, verdict: "right" };
  }
  if (fits.length > 0) return { round, verdict: "already" };
  if (unclear) return { round, verdict: "unclear" };
  if (round.misses.some((miss) => matchName(typed, miss) === "right")) return { round, verdict: "already" };
  return { round: { ...round, misses: [...round.misses, typed] }, verdict: "wrong" };
}

/** Gives a hint about a place that is still empty, starting with places that have had no hint. */
export function askHint(round: Round, random: () => number = Math.random): Round {
  const empty = round.heading.places.filter(({ names }) => !names.some((name) => round.found.includes(name)));
  if (isOver(round) || empty.length === 0) return round;
  const name = pickFresh(empty.map((place) => ({ id: place.names[0]! })), round.hinted, random).id;
  return { ...round, hinted: [...round.hinted.filter((other) => other !== name), name] };
}
