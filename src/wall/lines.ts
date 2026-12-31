import type { GameId } from "./games";

/** What each game is about, on the wall before it starts. */
export const LEADS: Record<GameId, string> = {
  "higher-or-lower": "Two players, one stat. Does the new one have more, or fewer?",
  "arrange-in-order": "Five players and one stat. Put them in order, fewest first.",
  "one-minute-quiz": "Type as many answers as you can before the clock runs out. A surname is usually enough.",
  "top-5": "Name the five players at the top of one record, in any order. You have three wickets.",
  "name-them-all": "One condition, and no clock. Name every player who fits. A surname is usually enough.",
};

/** What a round of Today's five asks for. */
export const DAY_LEADS: Record<GameId, string> = {
  "higher-or-lower": "Five calls. A point for each one you get right.",
  "arrange-in-order": "Five players, fewest first. One try, so take your time.",
  "one-minute-quiz": "Five questions in one minute. Plus one if you’re right, minus one for a wrong try or a skip.",
  "top-5": "Name the top five. A point for each one, and three wickets.",
  "name-them-all": "Name any five who fit. A point for each one, and three wickets.",
};
