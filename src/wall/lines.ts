import type { GameId } from "./games";
import type { LevelId } from "./levels";

/** What each game is about, on the wall before it starts. */
export const LEADS: Record<GameId, string> = {
  "higher-or-lower": "Two players, one stat. Does the new one have more, or fewer?",
  "arrange-in-order": "Five players and one stat. Put them in order, fewest first.",
  "ten-balls": "Ten questions of every kind, and no clock. When you type a name, a surname is usually enough.",
  "top-5": "Name the five players at the top of one record, in any order. You have three wickets.",
  "name-them-all": "One condition, and no clock. Name every player who fits. A surname is usually enough.",
};

/** What makes each level harder. The rules never change. */
export const LEVEL_LINES: Record<GameId, Record<LevelId, string>> = {
  "higher-or-lower": { easy: "Big names, far apart", medium: "More names, closer totals", insane: "Rare stats, very close totals" },
  "arrange-in-order": { easy: "Famous lists, totals far apart", medium: "More lists, closer totals", insane: "Rare lists, very close totals" },
  "ten-balls": { easy: "Big names and finals, mostly tap", medium: "Teams and scorecards, mostly type", insane: "Old seasons and names few remember" },
  "top-5": { easy: "India and the big IPL records", medium: "More teams and countries", insane: "Records few people know" },
  "name-them-all": { easy: "Lists of big names", medium: "Lists that need some thought", insane: "Long lists and rare feats" },
};

/** What a round of Today's five asks for. */
export const DAY_LEADS: Record<GameId, string> = {
  "higher-or-lower": "Five calls. A point for each one you get right.",
  "arrange-in-order": "Five players, fewest first. One try, so take your time.",
  "ten-balls": "Five questions, and no clock. A point for each right answer, and nothing taken off.",
  "top-5": "Name the top five. A point for each one, and three wickets.",
  "name-them-all": "Name any five who fit. A point for each one, and three wickets.",
};
