import type { GameId } from "./games";
import { bestOf, LEVELS, type LevelId } from "./levels";
import { LEVEL_LINES } from "./lines";

/** The choice before a game: three big buttons. A press starts the game. */
export function Levels({ game, pick, unit = "" }: { game: GameId; pick: (level: LevelId) => void; unit?: string }) {
  return (
    <>
      <h2 id="levels">Pick a level to start</h2>
      <div className="levels" role="group" aria-labelledby="levels">
        {LEVELS.map(({ id, name }) => {
          const best = bestOf(game, id);
          return (
            <button key={id} className={`button level ${id}`} onClick={() => pick(id)}>
              <strong>{name}</strong>
              <span>{LEVEL_LINES[game][id]}</span>
              {best !== null && <em>Your best: {minus(best)}{unit}</em>}
            </button>
          );
        })}
      </div>
    </>
  );
}

/** The choice after a game, in one small row. */
export function OtherLevels({ level, pick }: { level: LevelId; pick: (level: LevelId) => void }) {
  return (
    <div className="other-levels" role="group" aria-label="Play another level">
      {LEVELS.filter(({ id }) => id !== level).map(({ id, name }) => <button key={id} className={`button small ${id}`} onClick={() => pick(id)}>Try {name}</button>)}
    </div>
  );
}

/** A score under zero gets a proper minus sign. */
export const minus = (score: number) => String(score).replace("-", "−");
