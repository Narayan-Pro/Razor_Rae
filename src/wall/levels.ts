// The three levels. Every game has the same three, with the same rules in each. Only what is asked gets harder.
import { load, save } from "../shared/storage";
import { takeTurns } from "./day";
import type { GameId } from "./games";

export type LevelId = "easy" | "medium" | "insane";

export const LEVELS: { id: LevelId; name: string }[] = [
  { id: "easy", name: "Easy" },
  { id: "medium", name: "Medium" },
  { id: "insane", name: "Insane" },
];
export const levelName = (level: LevelId) => LEVELS.find(({ id }) => id === level)!.name;

const bestKey = (game: GameId, level: LevelId) => `best-${game}-${level}`;
/** The best score in a level, or null if it has not been played. */
export const bestOf = (game: GameId, level: LevelId) => load<number | null>(bestKey(game, level), null);
/** Keeps the score if it beats the best one, and says whether it did. */
export function keepBest(game: GameId, level: LevelId, score: number): boolean {
  const before = bestOf(game, level);
  if (before !== null && score <= before) return false;
  save(bestKey(game, level), score);
  return true;
}
/** The hardest level that has been played, for the front page. */
export const hardest = (game: GameId) => LEVELS.findLast(({ id }) => bestOf(game, id) !== null);

/** What a level has shown already, so that other things come first. */
export const seenKey = (game: GameId, level: LevelId) => `seen-${game}-${level}`;

/** In Today's five the levels go round, so that each day has some of every one. */
export function today<T>(lists: Record<LevelId, readonly T[]>, day: number, place: number): { level: LevelId; list: T } {
  const level = LEVELS[(day + place) % LEVELS.length]!.id;
  return { level, list: takeTurns(lists[level], Math.floor((day + place) / LEVELS.length)) };
}
