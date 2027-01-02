// The quick game of Higher or Lower: it goes on until three calls are wrong. The rules for two players come from the story's game.
import type { LevelId } from "../../wall/levels";
import { makeCall, newGame, nextPlayer, type Call, type Field, type Game, type StatId } from "../museum/higher";

/** Change these numbers to change the game's balance. */
export const RULES = { lives: 3 };

/** The lists of each level, which players come from them, and how far apart two totals are. */
export const LISTS: Record<LevelId, { stats: StatId[]; field: Field }> = {
  easy: {
    stats: ["ipl-runs", "ipl-sixes", "ipl-fours", "ipl-matches", "ipl-wickets", "ipl-awards", "odi-runs-10000", "odi-wickets-300", "test-wickets-500"],
    field: { top: 30, gap: [0.2, 1] },
  },
  medium: {
    stats: ["ipl-runs", "ipl-sixes", "ipl-fours", "ipl-matches", "ipl-wickets", "ipl-awards", "ipl-best-score", "ipl-catches", "test-runs-10000", "odi-runs-10000", "odi-wickets-300", "odis-300"],
    field: { top: 50, gap: [0.07, 0.4] },
  },
  insane: {
    stats: ["ipl-runs", "ipl-sixes", "ipl-fours", "ipl-matches", "ipl-wickets", "ipl-ducks", "ipl-catches", "ipl-best-score", "ipl-season-wickets", "ipl-runs-given", "tests-100", "odis-300"],
    field: { top: 80, gap: [0.03, 0.14] },
  },
};

export interface Run {
  level: LevelId;
  game: Game;
  right: number;
  wrong: number;
  /** In Today's five the game stops after this many calls, right or wrong. */
  calls?: number;
}

/** "seen" holds the players from earlier games. Nobody comes back until everybody in the level has had a turn. */
export function startRun(level: LevelId, random?: () => number, calls?: number, seen: readonly string[] = []): Run {
  const begin = (used: readonly string[]): Run => ({ level, game: newGame(LISTS[level].stats, 0, random, used, LISTS[level].field), right: 0, wrong: 0, calls });
  try {
    return begin(seen);
  } catch {
    return begin([]);
  }
}
export const isOver = (run: Run) => (run.calls ? run.right + run.wrong >= run.calls : run.wrong >= RULES.lives);
export const livesLeft = (run: Run) => RULES.lives - run.wrong;

export function call(run: Run, made: Call): Run {
  if (run.game.called || isOver(run)) return run;
  // The story stops after ten calls, so its count is wiped clean each time.
  const game = makeCall({ ...run.game, turns: [] }, made);
  const right = game.called!.right;
  return { ...run, game, right: run.right + Number(right), wrong: run.wrong + Number(!right) };
}

/** The next player. In a very long game everybody has had a turn, and then they may all come back. */
export function goOn(run: Run, random?: () => number): Run {
  if (!run.game.called || isOver(run)) return run;
  const game = { ...run.game, turns: [] };
  try {
    return { ...run, game: nextPlayer(game, random) };
  } catch {
    return { ...run, game: nextPlayer({ ...game, used: [] }, random) };
  }
}
