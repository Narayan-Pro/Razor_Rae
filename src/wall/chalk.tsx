// The drawings on the wall, and the marks that keep the score.
import type { GameId } from "./games";

const stack = (n: number, i: number) => {
  const x = 4 + i * 19;
  const top = 90 - (n - 1) * 8;
  return Array.from({ length: n }, (_, j) => `M${x} ${90 - j * 8}q8 5 15 0`).join("") + `M${x} ${top}q8-6 15 0M${x} 90V${top}M${x + 15} 90V${top}`;
};
const DRAWINGS: Record<GameId | "ball", string> = {
  "higher-or-lower": "M30 88V34M12 52 30 30 48 52M72 14V68M54 50 72 72 90 50",
  "arrange-in-order": [2, 4, 6, 8, 10].map(stack).join(""),
  "ten-balls": "M8 30 24 14V88M10 88H38M68 22C86 22 96 36 96 54S86 88 68 88 40 72 40 54 50 22 68 22M56 26C67 40 67 70 56 84M66 23C77 40 77 70 66 87M58 40 68 37M60 54H71M58 69 68 72",
  "top-5": "M36 92V48H64V92M8 92V64H36M64 72H92V92M4 92H96M50 60V78M45 64 50 60M17 74Q22 68 26 73 26 78 17 85H27M74 78Q82 76 80 81 84 86 74 87M38 8H62Q62 30 50 32 38 30 38 8M50 32V42M42 44H58M38 12Q28 12 32 20 34 24 40 23M62 12Q72 12 68 20 66 24 60 23",
  "name-them-all": "M16 12H84V94H16ZM38 12V5H62V12M25 32 30 38 39 26M47 33H75M25 52 30 58 39 46M47 53H72M25 72 30 78 39 66M47 73H76",
  ball: "M50 8C76 8 92 28 92 50S74 92 50 92 8 73 8 50 24 8 50 8M34 12C48 30 48 70 34 88M46 9C60 30 60 70 46 91M36 26 48 23M42 40 54 38M42 58 54 60M37 74 49 77",
};

export function Drawing({ of }: { of: GameId | "ball" }) {
  return <svg className={`drawing drawing-${of}`} viewBox="0 0 100 100" aria-hidden="true"><path d={DRAWINGS[of]} /></svg>;
}

/** Four strokes and a line through them for every five. */
export function Tally({ count }: { count: number }) {
  return (
    <span className="tally" aria-hidden="true">
      {Array.from({ length: Math.ceil(count / 5) }, (_, group) => {
        const strokes = Math.min(5, count - group * 5);
        return (
          <svg key={group} viewBox="0 0 44 40">
            {Array.from({ length: strokes }, (_, i) => <path key={i} pathLength={1} d={i === 4 ? "M1 30 43 9" : `M${7 + i * 9.5} ${4 + (i % 2) * 2}l-1 32`} />)}
          </svg>
        );
      })}
    </span>
  );
}

/** Three stumps, one for each life. A wrong answer knocks one over. */
export function Wickets({ left, of = 3 }: { left: number; of?: number }) {
  return (
    <span className="wickets" role="img" aria-label={`${left} of ${of} wickets left`}>
      {Array.from({ length: of }, (_, i) => (
        <svg key={i} className={i < left ? "stump" : "stump stump-down"} viewBox="0 0 24 44" aria-hidden="true"><path d="M12 42V9M6 6H18" /></svg>
      ))}
    </span>
  );
}
