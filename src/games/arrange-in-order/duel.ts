// Arrange in Order as a challenge: the same five cards, starting in the same order.
import { at, list, need, words } from "../../shared/need";
import type { Pack, Report } from "../../wall/challenge";
import type { LevelId } from "../../wall/levels";
import { total } from "../museum/higher";
import { inOrder, ORDER, orderStat, pool, valueOf, type Shelf } from "../museum/order";
import { LISTS } from "./lists";
import { SPOT_POINTS, spotsRight } from "./marks";

export const unit: [string, string] = ["point", "points"];

/** The list and the places of the five on it, and then the order in which the player left them. */
export const pack = (start: Shelf, end: Shelf): Pack => ({
  asked: [start.stat, ...start.names.map((name) => pool(start.stat).findIndex((player) => player.name === name))],
  did: end.names.map((name) => start.names.indexOf(name)),
});

export function startDuel(level: LevelId, asked: unknown): Shelf {
  const [id, ...places] = list(asked, ORDER.players + 1);
  const stat = need(LISTS[level].stats.find((one) => one === words(id)));
  const names = places.map((place) => at(pool(stat), place).name);
  need(new Set(names).size === ORDER.players);
  return { stat, names, hinted: null, second: null, points: null, lifted: false };
}

export const facts = (level: LevelId, asked: unknown) => {
  const shelf = startDuel(level, asked);
  return [shelf.stat, shelf.names.map((name) => [name, valueOf(shelf.stat, name)])];
};

export function report(level: LevelId, asked: unknown, did: unknown[], short: boolean): Report {
  const start = startDuel(level, asked);
  const ends = did.map((order): Shelf => {
    const names = list(order, ORDER.players).map((place) => at(start.names, place));
    need(new Set(names).size === ORDER.players);
    return { ...start, names };
  });
  return {
    title: `${orderStat(start.stat)}. Fewest first.`,
    points: ends.map((end) => spotsRight(end) * (short ? 1 : SPOT_POINTS)),
    rows: inOrder(start).map((name, i) => ({
      ask: `Number ${i + 1}`,
      answer: `${name}, ${total(valueOf(start.stat, name))}`,
      said: ends.map(({ names }) => ({ text: names[i]!, right: names[i] === name })),
    })),
  };
}
