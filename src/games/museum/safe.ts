// The owner's safe: Top 5, with a lamp for every name. A wrong name or a hint costs a point, but it never ends the game.
// The lists are the approved ones from Top 5. Kept apart from the screen so it can be tested.
import facts from "../top-5/facts.json";
import approved from "../top-5/headings.json";
import { startRound, type Heading, type Round } from "../top-5/engine";
import { pickFresh } from "../../shared/pick";
import type { TopicId } from "./interview";

/** Change these numbers to change the balance. Five names without a mistake are worth ten evidence. */
export const SAFE = {
  namePoints: 2,
  wrongCost: 1,
  hintCost: 1,
};

export type SafeId = Extract<TopicId, `safe-${string}`>;
export const LISTS: Record<SafeId, string[]> = {
  "safe-ipl": ["ipl-runs", "ipl-wickets", "ipl-runs-chennai-super-kings", "ipl-runs-mumbai-indians", "ipl-wickets-mumbai-indians", "ipl-runs-royal-challengers-bengaluru"],
  "safe-india": ["test-runs-india", "test-wickets-india", "odi-runs-india", "odi-wickets-india", "t20i-runs-india", "t20i-wickets-india"],
  "safe-world": ["test-runs", "test-wickets", "odi-runs", "odi-wickets", "odi-wc-runs", "odi-wc-wickets", "t20-wc-runs"],
};
export const SAFE_IDS = Object.keys(LISTS) as SafeId[];

export function listsFor(topic: SafeId): Heading[] {
  return LISTS[topic].map((id) => {
    const heading = approved.find((one) => one.id === id);
    if (!heading) throw new Error(`No approved list called ${id}`);
    return heading;
  });
}

export const newSafe = (topic: SafeId, random?: () => number): Round => startRound(pickFresh(listsFor(topic), [], random), Infinity);

/** The evidence for this round so far. Every name is worth at least one, whatever went wrong. */
export function safePoints({ found, misses, hinted }: Round, spare: number): number {
  const lost = Math.max(0, misses.length - spare) * SAFE.wrongCost + hinted.length * SAFE.hintCost;
  return Math.max(found.length, found.length * SAFE.namePoints - lost);
}

/** The players at places that nobody has named. */
export const missing = ({ heading, found }: Round): string[] => heading.places.filter(({ names }) => !names.some((name) => found.includes(name))).map(({ names }) => names[0]!);

export const factAbout = (name: string): string => (facts as Record<string, string>)[name]!;
/** "Most runs in the IPL" */
export const title = ({ stat, scope }: Heading) => `${stat} ${scope}`;

const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "-");
export const listLine = (heading: Heading) => `safe-list-${heading.id}`;
export const nameLine = (heading: Heading, name: string) => `safe-name-${heading.id}-${slug(name)}`;
export const factLine = (topic: SafeId, name: string) => `fact-${topic}-${slug(name)}`;

export const rankText = (name: string, rank: string) => `${name}, ${rank.endsWith("=") ? "joint " : ""}number ${rank.replace("=", "")}.`;

/** What is said about the lists, by the id of the recording: the owner asks, Rae answers, and Skip gives the hints. */
export function safeLines(topic: SafeId): Record<string, { who: "owner" | "rae" | "skip"; text: string }> {
  const all: ReturnType<typeof safeLines> = {};
  for (const heading of listsFor(topic)) {
    all[listLine(heading)] = { who: "owner", text: `${title(heading)}. Name the top five.` };
    for (const { rank, names } of heading.places) {
      for (const name of names) {
        all[nameLine(heading, name)] = { who: "rae", text: rankText(name, rank) };
        all[factLine(topic, name)] = { who: "skip", text: factAbout(name) };
      }
    }
  }
  return all;
}
