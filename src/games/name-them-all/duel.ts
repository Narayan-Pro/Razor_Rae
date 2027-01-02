// Name Them All as a challenge: the same list.
import { at, list, need, words } from "../../shared/need";
import type { Pack, Report } from "../../wall/challenge";
import type { LevelId } from "../../wall/levels";
import { score, startRound, type Condition, type Round } from "./engine";
import { LISTS } from "./levels";

export const unit: [string, string] = ["point", "points"];
/** Wrong names cost nothing here, so there may be a lot of them. Only the newest go in the link. */
const MOST_WRONG = 25;

const conditionOf = (level: LevelId, asked: unknown): Condition => need(LISTS[level].find(({ id }) => id === asked));

/** The places of the players who were named, and then the wrong names. */
export const pack = ({ condition, found, misses }: Round): Pack => ({ asked: condition.id, did: [found.map((player) => condition.players.indexOf(player)), misses.slice(-MOST_WRONG)] });

export const startDuel = (level: LevelId, asked: unknown): Round => startRound(conditionOf(level, asked));

export const facts = conditionOf;

export function report(level: LevelId, asked: unknown, did: unknown[], short: boolean): Report {
  const condition = conditionOf(level, asked);
  const rounds = did.map((one): Round => {
    const [found, misses] = list(one);
    const players = list(found).map((place) => at(condition.players, place));
    need(new Set(players).size === players.length);
    return { condition, found: players, misses: list(misses, MOST_WRONG).map(words) };
  });
  const named = condition.players.filter((player) => rounds.some(({ found }) => found.includes(player)));
  return {
    title: `${condition.text}.`,
    points: rounds.map((round) => (short ? round.found.length : score(round))),
    wrong: rounds.map(({ misses }) => misses),
    rows: named.map((player) => ({
      ask: player.stat,
      answer: player.name,
      said: rounds.map(({ found }) => (found.includes(player) ? { text: "Got it", right: true } : { text: "Missed", right: false })),
    })),
    rest: condition.players.filter((player) => !named.includes(player)).map(({ name }) => name),
  };
}
