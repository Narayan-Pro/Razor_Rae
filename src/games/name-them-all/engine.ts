// The rules of Name Them All, kept apart from the screen code so they can be tested.
import { findNames } from "../../shared/matchName";

export interface Player {
  name: string;
  /** What puts this player on the list, such as "233 wickets". Shown after the round for the players who were named. */
  stat: string;
}

export interface Condition {
  id: string;
  text: string;
  /** A short rule, shown under the condition, for when the text alone could be read two ways. */
  note?: string;
  players: Player[];
}

/** Change these numbers to change the game's balance. A wrong name costs nothing, and there is no clock. */
export const RULES = {
  namePoints: 10,
};

export interface Round {
  condition: Condition;
  /** Players named so far, newest last. */
  found: Player[];
  /** Names typed that are not on the list. */
  misses: string[];
}

export type Verdict = "right" | "already" | "unclear" | "wrong";

export function startRound(condition: Condition): Round {
  return { condition, found: [], misses: [] };
}

export function score(round: Round): number {
  return round.found.length * RULES.namePoints;
}

export function isComplete(round: Round): boolean {
  return round.found.length === round.condition.players.length;
}

export function tryName(round: Round, typed: string): { round: Round; verdict: Verdict } {
  const { fits: names, unclear } = findNames(typed, round.condition.players.map((player) => player.name));
  const fits = round.condition.players.filter((player) => names.includes(player.name));
  const left = fits.filter((player) => !round.found.includes(player));

  if (left.length > 1) return { round, verdict: "unclear" };
  if (left.length === 1) {
    return { round: { ...round, found: [...round.found, left[0]!] }, verdict: "right" };
  }
  if (fits.length > 0) return { round, verdict: "already" };
  if (unclear) return { round, verdict: "unclear" };
  return { round: { ...round, misses: [...round.misses, typed] }, verdict: "wrong" };
}
