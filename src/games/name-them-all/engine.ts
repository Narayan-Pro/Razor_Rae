// The rules of Name Them All, kept apart from the screen code so they can be tested.
import { matchName } from "../../shared/matchName";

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

/** Change these numbers to change the game's balance. A wrong name costs nothing. */
export const RULES = {
  roundMs: 30_000,
  namePoints: 10,
};

export interface Round {
  condition: Condition;
  /** Players named so far, newest last. */
  found: Player[];
  /** Names typed that are not on the list. */
  misses: string[];
  /** Clock time at which the round ends, in milliseconds. */
  endsAt: number;
}

export type Verdict = "right" | "already" | "unclear" | "wrong";

export function startRound(condition: Condition, now: number): Round {
  return { condition, found: [], misses: [], endsAt: now + RULES.roundMs };
}

export function score(round: Round): number {
  return round.found.length * RULES.namePoints;
}

export function isOver(round: Round, now: number): boolean {
  return now >= round.endsAt || round.found.length === round.condition.players.length;
}

export function tryName(round: Round, typed: string, now: number): { round: Round; verdict: Verdict } {
  const verdicts = round.condition.players.map((player) => ({ player, verdict: matchName(typed, player.name) }));
  const fits = verdicts.filter((entry) => entry.verdict === "right").map((entry) => entry.player);
  const left = fits.filter((player) => !round.found.includes(player));

  if (left.length > 1) return { round, verdict: "unclear" };
  if (left.length === 1) {
    if (isOver(round, now)) return { round, verdict: "wrong" };
    return { round: { ...round, found: [...round.found, left[0]!] }, verdict: "right" };
  }
  if (fits.length > 0) return { round, verdict: "already" };
  if (verdicts.some((entry) => entry.verdict === "unclear")) return { round, verdict: "unclear" };
  return { round: { ...round, misses: [...round.misses, typed] }, verdict: "wrong" };
}

/** Picks a condition this player has not had lately. "seen" is oldest first. */
export function pickCondition(
  conditions: readonly Condition[],
  seen: readonly string[],
  random: () => number = Math.random,
): Condition {
  const fresh = conditions.filter((condition) => !seen.includes(condition.id));
  if (fresh.length > 0) return fresh[Math.floor(random() * fresh.length)]!;
  return [...conditions].sort((a, b) => seen.lastIndexOf(a.id) - seen.lastIndexOf(b.id))[0]!;
}
