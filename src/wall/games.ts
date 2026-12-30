// The five games, in the order they stand on the wall. Today's five plays them in this order too.
export type GameId = "higher-or-lower" | "arrange-in-order" | "one-minute-quiz" | "top-5" | "name-them-all";

export const GAMES: { id: GameId; name: string; pitch: string }[] = [
  { id: "higher-or-lower", name: "Higher or Lower", pitch: "Has the next player got more?" },
  { id: "arrange-in-order", name: "Arrange in Order", pitch: "Five players, fewest first" },
  { id: "one-minute-quiz", name: "One-Minute Quiz", pitch: "Beat the clock" },
  { id: "top-5", name: "Top 5", pitch: "Five places, three wickets" },
  { id: "name-them-all", name: "Name Them All", pitch: "The whole list, no clock" },
];
