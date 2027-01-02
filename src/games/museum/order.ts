// Arrange in Order: five players to put in order, fewest first. Every two players the right way round earn a point, so
// five players make ten. Kept apart from the screen so it can be tested.
import { cards, statName, total, type StatId } from "./higher";
import totals from "./totals.json";

/** Change these numbers to change the balance. */
export const ORDER = {
  players: 5,
  pairPoints: 1,
  /** Skip gives one player's total for this. */
  hintCost: 1,
  /** Two totals closer than this share never come up together. It would be a pure guess. */
  gap: 0.03,
  /** The most pairs that can already be right when the cards come out. */
  headStart: 3,
};
export const PAIRS = (ORDER.players * (ORDER.players - 1)) / 2;

const STATS = {
  "ipl-runs-csk": "Runs for CSK",
  "ipl-sixes-200": "IPL sixes",
  "ipl-wickets-150": "IPL wickets",
  "odi-runs-10000": "ODI runs",
  "test-runs-10000": "Test runs",
  "test-catches": "Catches in Tests",
  "test-wickets-500": "Test wickets",
};
type StoryStat = keyof typeof STATS;
/** The quick game can use every list of Higher or Lower too. */
export type OrderStat = StoryStat | StatId;
export const ORDER_TOPICS = {
  "order-ipl": { name: "The IPL", about: "Runs for CSK, sixes or wickets", stats: ["ipl-runs-csk", "ipl-sixes-200", "ipl-wickets-150"] },
  "order-runs": { name: "Big scorers", about: "Runs in ODIs or Tests", stats: ["odi-runs-10000", "test-runs-10000"] },
  "order-tests": { name: "Test cricket", about: "Catches or wickets", stats: ["test-catches", "test-wickets-500"] },
} as const;
export type OrderId = keyof typeof ORDER_TOPICS;
export const ORDER_IDS = Object.keys(ORDER_TOPICS) as OrderId[];
export const orderStat = (stat: OrderStat): string => STATS[stat as StoryStat] ?? statName(stat as StatId).replace(/^./, (first) => first.toUpperCase());
export const orderTopic = (stat: OrderStat): OrderId => ORDER_IDS.find((id) => (ORDER_TOPICS[id].stats as readonly string[]).includes(stat))!;

/** Still playing Tests, so their totals there can overtake somebody else's. */
const PLAYING = ["Joe Root", "Steve Smith", "Nathan Lyon"];

interface Player {
  name: string;
  value: number;
}
export function pool(stat: OrderStat): Player[] {
  if (stat === "ipl-runs-csk" || stat === "test-catches") return (totals[stat].players as [string, number][]).map(([name, value]) => ({ name, value }));
  return cards(stat as StatId).filter(({ name }) => !stat.startsWith("test") || !PLAYING.includes(name)).map(({ name, value }) => ({ name, value }));
}
export const valueOf = (stat: OrderStat, name: string): number => pool(stat).find((player) => player.name === name)!.value;

/** The name cards on the shelf. They are kept after every move, so that Rae can walk away and come back. */
export interface Shelf {
  stat: OrderStat;
  /** The names in the order the player has them now, fewest first. */
  names: string[];
  /** The player Skip gave the total of. */
  hinted: string | null;
  /** Chase offers a second try if the first is not right, and can only be called once. */
  second: "asked" | "taken" | null;
  /** The evidence, once the player has said that the order is right. */
  points: number | null;
  /** Rae has picked up the cups, and found the real one. */
  lifted: boolean;
}

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  return list.map((one) => ({ one, at: random() })).sort((a, b) => a.at - b.at).map(({ one }) => one);
}

const farApart = (a: Player, b: Player, gap: number) => Math.abs(a.value - b.value) >= Math.max(a.value, b.value) * gap;
/** Makes the five easier or harder: how far apart two totals are, and how many neighbours on the list the five come from. */
export interface Spread {
  gap: number;
  top?: number;
  near?: number;
}

/** How many of the ten pairs are the right way round. */
export function pairsRight(stat: OrderStat, names: readonly string[]): number {
  const values = names.map((name) => valueOf(stat, name));
  return values.reduce((sum, value, i) => sum + values.slice(i + 1).filter((later) => later > value).length, 0);
}

export function newShelf(topic: OrderId, random: () => number = Math.random): Shelf {
  const { stats } = ORDER_TOPICS[topic];
  return shelfFor(stats[Math.floor(random() * stats.length)]!, random);
}

/** Five players from one list, in a mixed order that is never close to right. */
export function shelfFor(stat: OrderStat, random: () => number = Math.random, { gap, top, near }: Spread = { gap: ORDER.gap }): Shelf {
  const all = pool(stat).slice(0, top);
  let five: Player[] = [];
  for (let tries = 0; five.length < ORDER.players; tries++) {
    five = [];
    // A short list may not have five players that far apart. Then they come a little closer.
    const least = gap * 0.9 ** Math.floor(tries / 40);
    // Only the quick game asks for neighbours, so the story draws the same five as ever.
    const from = near ? Math.floor(random() * Math.max(1, all.length - near + 1)) : 0;
    for (const player of shuffle(near ? all.slice(from, from + near) : all, random)) if (five.length < ORDER.players && five.every((one) => farApart(one, player, least))) five.push(player);
  }
  let names = five.map(({ name }) => name);
  // Turned round, a lucky start becomes an unlucky one.
  if (pairsRight(stat, names) > PAIRS / 2) names = names.reverse();
  while (pairsRight(stat, names) > ORDER.headStart) names = shuffle(names, random);
  return { stat, names, hinted: null, second: null, points: null, lifted: false };
}

export const inOrder = ({ stat, names }: Shelf): string[] => [...names].sort((a, b) => valueOf(stat, a) - valueOf(stat, b));

/** Moves a card to another place, and the ones between make room. */
export function moveCard(shelf: Shelf, name: string, to: number): Shelf {
  const from = shelf.names.indexOf(name);
  const place = Math.max(0, Math.min(shelf.names.length - 1, to));
  if (shelf.points !== null || from < 0 || from === place) return shelf;
  const names = shelf.names.filter((one) => one !== name);
  names.splice(place, 0, name);
  return { ...shelf, names };
}

/** Skip knows the total in the middle, which helps with the most pairs. */
export const askTotal = (shelf: Shelf): Shelf => (shelf.points !== null || shelf.hinted ? shelf : { ...shelf, hinted: inOrder(shelf)[Math.floor(shelf.names.length / 2)]! });

/** The player says the order is right. The first time that it is not, Chase can still be called. */
export const check = (shelf: Shelf): Shelf => (shelf.second === null && pairsRight(shelf.stat, shelf.names) < PAIRS ? { ...shelf, second: "asked" } : lockIn(shelf));

export const tryAgain = (shelf: Shelf): Shelf => (shelf.second === "asked" && shelf.points === null ? { ...shelf, second: "taken" } : shelf);

export const lockIn = (shelf: Shelf): Shelf =>
  shelf.points !== null ? shelf : { ...shelf, points: Math.max(0, pairsRight(shelf.stat, shelf.names) * ORDER.pairPoints - (shelf.hinted ? ORDER.hintCost : 0)) };

export const lift = (shelf: Shelf): Shelf => (shelf.points === null ? shelf : { ...shelf, lifted: true });

/** Reads the shelf from a saved game, or gives nothing if it is missing or damaged. */
export function readShelf(saved: Partial<Shelf> | null | undefined): Shelf | null {
  if (!saved || !Object.hasOwn(STATS, String(saved.stat)) || !Array.isArray(saved.names)) return null;
  const stat = saved.stat!;
  const names = [...new Set(saved.names)];
  if (names.length !== ORDER.players || !names.every((name) => pool(stat).some((player) => player.name === name))) return null;
  const points = Number.isInteger(saved.points) && saved.points! >= 0 && saved.points! <= PAIRS ? saved.points! : null;
  return { stat, names, hinted: names.includes(saved.hinted!) ? saved.hinted! : null, second: saved.second === "asked" || saved.second === "taken" ? saved.second : null, points, lifted: points !== null && saved.lifted === true };
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "-");
export const statLine = (stat: OrderStat) => `order-list-${stat}`;
export const cardLine = (topic: OrderId, name: string) => `${topic}-is-${slug(name)}`;
export const totalLine = (stat: OrderStat, name: string) => `order-tell-${stat}-${slug(name)}`;

/** What Rae reads from the cards, by the id of the recording. */
export function orderLines(topic: OrderId): Record<string, string> {
  const all: Record<string, string> = {};
  for (const stat of ORDER_TOPICS[topic].stats) {
    all[statLine(stat)] = `${STATS[stat]}. Fewest first.`;
    for (const { name, value } of pool(stat)) {
      all[cardLine(topic, name)] = `${name}.`;
      all[totalLine(stat, name)] = `${name}, ${total(value)}.`;
    }
  }
  return all;
}
