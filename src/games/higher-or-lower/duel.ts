// Higher or Lower as a challenge: the same pairs in the same order. They do not depend on the calls, so both players meet the same ones.
import { at, list, need } from "../../shared/need";
import type { Pack, Report, Said } from "../../wall/challenge";
import { DAY_POINTS } from "../../wall/day";
import type { LevelId } from "../../wall/levels";
import { cards, statName, total, type Call } from "../museum/higher";
import { LISTS, startScript, type Pair, type Run } from "./engine";

export const unit: [string, string] = ["right call", "right calls"];

/** Three numbers for each pair: the list, and the places of its two players. The calls are letters. */
export const pack = ({ level, log }: Run): Pack => ({
  asked: log.flatMap(({ left, next }) => [LISTS[level].stats.indexOf(left.stat), ...[left, next].map(({ name }) => cards(left.stat).findIndex((card) => card.name === name))]),
  did: log.map(({ made }) => made[0]).join(""),
});

function pairsOf(level: LevelId, asked: unknown): Pair[] {
  const numbers = list(asked, 6000);
  need(numbers.length > 0 && numbers.length % 3 === 0);
  return Array.from({ length: numbers.length / 3 }, (_, i) => {
    const all = cards(at(LISTS[level].stats, numbers[i * 3]));
    return { left: at(all, numbers[i * 3 + 1]), next: at(all, numbers[i * 3 + 2]) };
  });
}

export const startDuel = (level: LevelId, asked: unknown, short: boolean): Run => startScript(level, pairsOf(level, asked), short ? DAY_POINTS : undefined);

export const facts = (level: LevelId, asked: unknown) => pairsOf(level, asked);

export function report(level: LevelId, asked: unknown, did: unknown[]): Report {
  const pairs = pairsOf(level, asked);
  const games = did.map((calls) => {
    need(typeof calls === "string" && /^[hl]+$/.test(calls) && calls.length <= pairs.length);
    return [...(calls as string)].map((letter, i): Said => {
      const made: Call = letter === "h" ? "higher" : "lower";
      return { text: made === "higher" ? "Higher" : "Lower", right: pairs[i]!.next.value > pairs[i]!.left.value === (made === "higher") };
    });
  });
  return {
    points: games.map((game) => game.filter(({ right }) => right).length),
    rows: pairs.map(({ left, next }, i) => ({
      ask: `${statName(left.stat).replace(/^./, (first) => first.toUpperCase())}: ${left.name} has ${total(left.value)}. What about ${next.name}?`,
      answer: `${next.value > left.value ? "Higher" : "Lower"}, ${total(next.value)}`,
      said: games.map((game) => game[i] ?? { text: "Already out", right: null }),
    })),
  };
}
