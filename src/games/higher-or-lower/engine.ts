// The quick game of Higher or Lower: it goes on until three calls are wrong. The rules for two players come from the story's game.
import { makeCall, newGame, nextPlayer, type Call, type Game, type NumbersId, type StatId } from "../museum/higher";

/** Change these numbers to change the game's balance. */
export const RULES = { lives: 3 };

/** Lists that are long enough to play again and again. */
export const LISTS: Record<NumbersId, StatId[]> = {
  ipl: ["ipl-runs", "ipl-sixes", "ipl-fours", "ipl-matches", "ipl-best-score", "ipl-awards", "ipl-ducks", "ipl-catches"],
  takers: ["ipl-wickets", "ipl-season-wickets", "ipl-runs-given", "odi-wickets-300", "test-wickets-500"],
  legends: ["odi-runs-10000", "test-runs-10000", "tests-100", "odis-300"],
};

export interface Run {
  topic: NumbersId;
  game: Game;
  right: number;
  wrong: number;
  /** In Today's five the game stops after this many calls, right or wrong. */
  calls?: number;
}

/** "seen" holds the players from earlier games. Nobody comes back until everybody in the topic has had a turn. */
export function startRun(topic: NumbersId, random?: () => number, calls?: number, seen: readonly string[] = []): Run {
  const begin = (used: readonly string[]): Run => ({ topic, game: newGame(topic, 0, random, LISTS[topic], used), right: 0, wrong: 0, calls });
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
