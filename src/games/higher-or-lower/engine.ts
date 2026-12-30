// The quick game of Higher or Lower: it goes on until three calls are wrong. The players and the totals come from the story's game.
import { makeCall, newGame, nextPlayer, type Call, type Game, type NumbersId } from "../museum/higher";

/** Change these numbers to change the game's balance. */
export const RULES = { lives: 3 };

export interface Run {
  topic: NumbersId;
  game: Game;
  right: number;
  wrong: number;
  /** In Today's five the game stops after this many calls, right or wrong. */
  calls?: number;
}

export const startRun = (topic: NumbersId, random?: () => number, calls?: number): Run => ({ topic, game: newGame(topic, 0, random), right: 0, wrong: 0, calls });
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
