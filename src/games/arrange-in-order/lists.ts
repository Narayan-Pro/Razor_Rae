// The lists of each level, and how far apart the five totals are.
import type { LevelId } from "../../wall/levels";
import type { OrderStat, Spread } from "../museum/order";

export const LISTS: Record<LevelId, { stats: OrderStat[]; spread: Spread }> = {
  easy: {
    stats: ["ipl-runs", "ipl-runs-csk", "ipl-sixes", "ipl-fours", "ipl-wickets", "ipl-awards", "odi-runs-10000", "odi-wickets-300", "test-wickets-500"],
    spread: { gap: 0.1, top: 25 },
  },
  medium: {
    stats: ["ipl-runs", "ipl-sixes", "ipl-wickets", "ipl-matches", "ipl-best-score", "ipl-catches", "test-runs-10000", "test-catches", "tests-100", "odis-300", "ipl-season-wickets"],
    spread: { gap: 0.05, top: 50 },
  },
  insane: {
    stats: ["ipl-runs", "ipl-sixes", "ipl-fours", "ipl-wickets", "ipl-matches", "ipl-catches", "ipl-ducks", "ipl-best-score", "ipl-runs-given", "tests-100", "odis-300", "test-catches"],
    spread: { gap: 0.02, near: 22 },
  },
};
