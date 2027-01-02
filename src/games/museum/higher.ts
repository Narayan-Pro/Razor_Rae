// Higher or Lower: the winner stays on until they have won three in a row, and a wrong call only loses its point.
// The numbers come from the approved Name Them All lists. Kept apart from the screen so it can be tested.
import longer from "../higher-or-lower/lists.json";
import approved from "../name-them-all/conditions.json";
import type { TopicId } from "./interview";

/** Change these numbers to change the balance. */
export const HIGHER = {
  calls: 10,
  /** A player who wins this many in a row retires, or the biggest name would never leave. */
  retiresAfter: 3,
  /** Two totals closer than this share are never put together. It would be a pure guess. */
  gap: 0.03,
};

const STATS = {
  "ipl-runs-5000": "IPL runs",
  "ipl-sixes-200": "IPL sixes",
  "ipl-matches-200": "IPL matches",
  "ipl-wickets-150": "IPL wickets",
  "odi-wickets-300": "ODI wickets",
  "test-wickets-500": "Test wickets",
  "odi-runs-10000": "ODI runs",
  "test-runs-10000": "Test runs",
  "tests-100": "Test matches",
  "odis-300": "ODI matches",
  // The longer lists, which only the quick game uses. The story has recordings for its own lists.
  "ipl-runs": "IPL runs",
  "ipl-sixes": "IPL sixes",
  "ipl-fours": "IPL fours",
  "ipl-matches": "IPL matches",
  "ipl-best-score": "runs in one IPL innings",
  "ipl-awards": "Man of the Match awards in the IPL",
  "ipl-ducks": "ducks in the IPL",
  "ipl-catches": "IPL catches",
  "ipl-wickets": "IPL wickets",
  "ipl-season-wickets": "wickets in one IPL season",
  "ipl-runs-given": "runs given away in the IPL",
};
export type StatId = keyof typeof STATS;
export type NumbersId = Extract<TopicId, "ipl" | "takers" | "legends">;
export const statName = (id: StatId) => STATS[id];
export const NUMBERS: Record<NumbersId, StatId[]> = {
  ipl: ["ipl-runs-5000", "ipl-sixes-200", "ipl-matches-200"],
  takers: ["ipl-wickets-150", "odi-wickets-300", "test-wickets-500"],
  legends: ["odi-runs-10000", "test-runs-10000", "tests-100", "odis-300"],
};

export interface Card {
  stat: StatId;
  name: string;
  value: number;
}
export type Call = "higher" | "lower";
interface Turn {
  right: boolean;
  /** A wrong call that did not count, as a reward for catching his lie. */
  forgiven: boolean;
}
export interface Game {
  /** The lists still to come, in order. The first is the one being played. */
  stats: StatId[];
  /** The player who stayed on, and how many they have won in a row. */
  left: Card;
  wins: number;
  /** The player whose total is hidden until the call. */
  next: Card;
  /** The last call, until the next player comes. */
  called: Turn | null;
  turns: Turn[];
  used: string[];
  /** Wrong calls that will still be let off. */
  spare: number;
  /** Which players the quick game uses. The story uses everybody. */
  field?: Field;
}
/** Makes a game easier or harder. */
export interface Field {
  /** Only this many from the top of each list. */
  top: number;
  /** How far apart two totals are, as a share of the bigger one. */
  gap: readonly [least: number, most: number];
}
const EVERYBODY: Field = { top: Infinity, gap: [HIGHER.gap, 1] };

/** The players in a list whose total is one exact number. Only the first 40, so that they are names people know. */
export function cards(stat: StatId): Card[] {
  if (stat in longer) return longer[stat as keyof typeof longer].map(([name, value]) => ({ stat, name: String(name), value: Number(value) }));
  const list = approved.find((one) => one.id === stat);
  if (!list) throw new Error(`No approved list called ${stat}`);
  return list.players.slice(0, 40).flatMap(({ name, stat: total }) => {
    const digits = /^([\d,]+) \w+$/.exec(total)?.[1];
    return digits ? [{ stat, name, value: Number(digits.replaceAll(",", "")) }] : [];
  });
}

const key = ({ stat, name }: Card) => `${stat}:${name}`;
const pick = <T,>(list: readonly T[], random: () => number): T => list[Math.min(list.length - 1, Math.floor(random() * list.length))]!;
const apart = (a: Card, b: Card) => Math.abs(a.value - b.value) / Math.max(a.value, b.value);

/** Somebody new to compare: higher or lower with an even chance, so that neither call is always the safe one. */
function rival(left: Card, used: readonly string[], random: () => number, { top, gap }: Field): Card | null {
  const free = cards(left.stat).slice(0, top).filter((card) => !used.includes(key(card)) && card.name !== left.name && apart(card, left) >= gap[0] && apart(card, left) <= gap[1]);
  const sides = [free.filter((card) => card.value > left.value), free.filter((card) => card.value < left.value)].filter((side) => side.length > 0);
  return sides.length > 0 ? pick(pick(sides, random), random) : null;
}

/** Two new players from the first list that still has them. */
function freshPair(stats: StatId[], used: readonly string[], random: () => number, field: Field): Pick<Game, "stats" | "left" | "next" | "wins"> {
  for (let i = 0; i < stats.length; i++) {
    const order = [...stats.slice(i), ...stats.slice(0, i)];
    const free = cards(order[0]!).slice(0, field.top).filter((card) => !used.includes(key(card)));
    // Not one of the biggest totals, who would only stay on until they retire.
    const starters = free.slice(Math.floor(free.length / 3));
    const left = starters.length > 0 ? pick(starters, random) : null;
    const next = left && rival(left, used, random, field);
    if (left && next) return { stats: order, left, next, wins: 0 };
  }
  throw new Error("Every player has been used");
}

/** A game from a topic of the story, or from any lists. "used" holds players who have been on lately, and who should wait. */
export function newGame(from: NumbersId | readonly StatId[], spare = 0, random: () => number = Math.random, used: readonly string[] = [], field?: Field): Game {
  const lists = typeof from === "string" ? NUMBERS[from] : from;
  const stats = lists.map((stat) => ({ stat, at: random() })).sort((a, b) => a.at - b.at).map(({ stat }) => stat);
  const pair = freshPair(stats, used, random, field ?? EVERYBODY);
  return { ...pair, called: null, turns: [], used: [...used, key(pair.left), key(pair.next)], spare, ...(field && { field }) };
}

export const rightCalls = (game: Game) => game.turns.filter((turn) => turn.right).length;
export const callsMade = (game: Game) => game.turns.filter((turn) => !turn.forgiven).length;
export const isDone = (game: Game) => callsMade(game) >= HIGHER.calls;

export function makeCall(game: Game, call: Call): Game {
  if (game.called || isDone(game)) return game;
  const right = (game.next.value > game.left.value) === (call === "higher");
  const called = { right, forgiven: !right && game.spare > 0 };
  return { ...game, called, turns: [...game.turns, called], spare: game.spare - Number(called.forgiven) };
}

/** Who has the higher total, and how many they have now won in a row. */
export function winner(game: Game): { card: Card; wins: number; retires: boolean } {
  const [card, wins] = game.next.value > game.left.value ? [game.next, 1] : [game.left, game.wins + 1];
  return { card, wins, retires: wins >= HIGHER.retiresAfter };
}

/** Chase's second try: one wrong call is forgotten, and there is one more to make. */
export function secondTry(game: Game, random: () => number = Math.random): Game {
  const wrong = game.turns.findLastIndex((turn) => !turn.right && !turn.forgiven);
  if (!isDone(game) || wrong < 0) return game;
  return nextPlayer({ ...game, turns: game.turns.map((turn, i) => (i === wrong ? { ...turn, forgiven: true } : turn)) }, random);
}

/** Brings on the next player, or a new list if the winner retires or nobody is left to play them. */
export function nextPlayer(game: Game, random: () => number = Math.random): Game {
  if (!game.called || isDone(game)) return game;
  const { card, wins, retires } = winner(game);
  const field = game.field ?? EVERYBODY;
  const next = retires ? null : rival(card, game.used, random, field);
  if (next) return { ...game, left: card, wins, next, called: null, used: [...game.used, key(next)] };
  const pair = freshPair([...game.stats.slice(1), game.stats[0]!], game.used, random, field);
  return { ...game, ...pair, called: null, used: [...game.used, key(pair.left), key(pair.next)] };
}

export const total = (value: number) => value.toLocaleString("en-US");

const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "-");
export const listLine = (stat: StatId) => `list-${stat}`;
export const askLine = (topic: NumbersId, { name }: Card) => `ask-${topic}-${slug(name)}`;
export const tellLine = ({ stat, name }: Card) => `tell-${stat}-${slug(name)}`;

/** What the commentator says about the players, by the id of the recording. */
export function numberLines(topic: NumbersId): Record<string, string> {
  const all: Record<string, string> = {};
  for (const stat of NUMBERS[topic]) {
    all[listLine(stat)] = `Most ${STATS[stat]}.`;
    for (const card of cards(stat)) {
      all[askLine(topic, card)] = `What about ${card.name}?`;
      all[tellLine(card)] = `${card.name}, ${total(card.value)}.`;
    }
  }
  return all;
}
