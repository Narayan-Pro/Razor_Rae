// The cabinet in the records room: Name Them All, with a drawer for every name and no timer. A wrong name costs nothing.
// The lists are the approved ones from Name Them All. Kept apart from the screen so it can be tested.
import approved from "../name-them-all/conditions.json";
import { startRound, tryName, type Condition, type Player, type Verdict } from "../name-them-all/engine";
import facts from "../top-5/facts.json";

/** Change these numbers to change the balance. Ten names without a hint are worth ten evidence. */
export const CABINET = {
  drawers: 10,
  namePoints: 1,
  /** Skip knows something about this many players on each list. */
  hints: 12,
};

export const RECORD_TOPICS = {
  "names-ipl": { name: "IPL greats", about: "Trophies, and wickets in a season", lists: ["ipl-trophies-3", "ipl-season-wickets-25"] },
  "names-double": { name: "Double winners", about: "The IPL and a World Cup", lists: ["ipl-and-t20-world-cup", "ipl-and-odi-world-cup"] },
  "names-legends": { name: "The legends", about: "Most Tests and most ODIs", lists: ["tests-100", "odis-300"] },
} as const;
export type RecordsId = keyof typeof RECORD_TOPICS;
export const RECORDS_IDS = Object.keys(RECORD_TOPICS) as RecordsId[];

/** How far Rae has got with the cabinet. It is kept after every name, so that Rae can walk away and come back. */
export interface Drawers {
  list: string;
  /** The names that opened a drawer, in order. */
  named: string[];
  /** The players Skip has talked about. Naming one of them opens a drawer, but earns nothing. */
  hinted: string[];
  /** Rae could not think of any more names, and pulled the last drawer open. */
  forced: boolean;
}

export function listOf(id: string): Condition {
  const list = (approved as Condition[]).find((one) => one.id === id);
  if (!list) throw new Error(`No approved list called ${id}`);
  return list;
}

export const topicOf = (list: string): RecordsId => RECORDS_IDS.find((id) => (RECORD_TOPICS[id].lists as readonly string[]).includes(list))!;

export function openCabinet(topic: RecordsId, random: () => number = Math.random): Drawers {
  const { lists } = RECORD_TOPICS[topic];
  return { list: lists[Math.floor(random() * lists.length)]!, named: [], hinted: [], forced: false };
}

export const isOpen = ({ named, forced }: Drawers): boolean => forced || named.length >= CABINET.drawers;

export const drawerPoints = ({ named, hinted }: Drawers): number => named.filter((name) => !hinted.includes(name)).length * CABINET.namePoints;

export const playersIn = ({ list, named }: Drawers): Player[] => named.map((name) => listOf(list).players.find((player) => player.name === name)!);

export function nameOne(drawers: Drawers, typed: string): { drawers: Drawers; verdict: Verdict } {
  if (isOpen(drawers)) return { drawers, verdict: "already" };
  const { round, verdict } = tryName({ ...startRound(listOf(drawers.list), Infinity), found: playersIn(drawers) }, typed, 0);
  return { drawers: verdict === "right" ? { ...drawers, named: round.found.map(({ name }) => name) } : drawers, verdict };
}

export const factAbout = (name: string): string => (facts as Record<string, string>)[name]!;
/** The players on a list that Skip can describe. */
export const known = (list: string): string[] => listOf(list).players.map(({ name }) => name).filter((name) => name in facts).slice(0, CABINET.hints);

/** The next player Skip can talk about, or nothing if every one has been named or described. */
export const nextHint = ({ list, named, hinted }: Drawers): string | undefined => known(list).find((name) => !named.includes(name) && !hinted.includes(name));
export function askSkip(drawers: Drawers): Drawers {
  const name = isOpen(drawers) ? undefined : nextHint(drawers);
  return name ? { ...drawers, hinted: [...drawers.hinted, name] } : drawers;
}

/** Whatever happens, the last drawer comes open. */
export const forceOpen = (drawers: Drawers): Drawers => (isOpen(drawers) ? drawers : { ...drawers, forced: true });

/** Reads the cabinet from a saved game, or gives nothing if it is missing or damaged. */
export function readDrawers(saved: Partial<Drawers> | null | undefined): Drawers | null {
  if (!saved || !RECORDS_IDS.some((id) => (RECORD_TOPICS[id].lists as readonly unknown[]).includes(saved.list))) return null;
  const names = new Set(listOf(saved.list!).players.map(({ name }) => name));
  const real = (list: unknown) => (Array.isArray(list) ? [...new Set(list)].filter((name) => names.has(name)) : []);
  return { list: saved.list!, named: real(saved.named).slice(0, CABINET.drawers), hinted: real(saved.hinted), forced: saved.forced === true };
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "-");
export const listLine = (list: string) => `names-list-${list}`;
/** The small print on the card. */
export const ruleLine = (list: string) => `names-rule-${list}`;
export const nameLine = (topic: RecordsId, name: string) => `${topic}-is-${slug(name)}`;
export const factLine = (topic: RecordsId, name: string) => `${topic}-fact-${slug(name)}`;

/** What is said about the lists, by the id of the recording: Rae reads the card and the names, and Skip gives the hints. */
export function recordLines(topic: RecordsId): Record<string, { who: "rae" | "skip"; text: string }> {
  const all: ReturnType<typeof recordLines> = {};
  for (const list of RECORD_TOPICS[topic].lists) {
    const { text, note, players } = listOf(list);
    if (note) all[ruleLine(list)] = { who: "rae", text: note };
    all[listLine(list)] = { who: "rae", text: `${text}.` };
    for (const { name } of players) all[nameLine(topic, name)] = { who: "rae", text: `${name}.` };
    for (const name of known(list)) all[factLine(topic, name)] = { who: "skip", text: factAbout(name) };
  }
  return all;
}
