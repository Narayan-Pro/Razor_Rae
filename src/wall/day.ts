// Today's five: one short round of each game, the same for everybody on the same date. Kept apart from the screen so it can be tested.
import { load, save } from "../shared/storage";
import type { Part } from "./challenge";
import { GAMES } from "./games";

/** The most points in each round. */
export const DAY_POINTS = 5;

/** What a game gets when it is played as a part of Today's five. */
export interface DayTurn {
  /** The number of the date, which picks the lists. */
  day: number;
  /** The same numbers for everybody today. */
  random: () => number;
  /** The words on the last button. */
  next: string;
  done: (points: number, part: Part) => void;
}

/** The number of this date in the player's own time zone. It goes up by one at midnight. */
export const dayNumber = (date: Date) => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);

/** Numbers from 0 to 1 that look random, and are always the same for the same seed. */
export function seeded(seed: number): () => number {
  let state = (seed * 2_654_435_761) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Goes through a whole list in a mixed order before anything comes back. */
export function takeTurns<T>(list: readonly T[], day: number): T {
  const random = seeded(list.length);
  const mixed = list.map((one) => ({ one, at: random() })).sort((a, b) => a.at - b.at);
  return mixed[day % list.length]!.one;
}

export interface Today {
  day: number;
  /** The points of each game, in the order of GAMES. Null until it has been played. */
  points: (number | null)[];
  /** What was asked and answered in each game, for a friend who gets the same. Games played before this was kept have null. */
  parts: (Part | null)[];
}
/** The run of days on which all five were played. */
export interface Streak {
  last: number;
  days: number;
}

export function readToday(day: number, saved: unknown = load<unknown>("today", null)): Today {
  const { day: when, points, parts } = (saved ?? {}) as Partial<Today>;
  const good = when === day && Array.isArray(points) && points.length <= GAMES.length && points.every((one) => one === null || (Number.isInteger(one) && one >= 0 && one <= DAY_POINTS));
  return { day, points: GAMES.map((_, i) => (good ? points[i] ?? null : null)), parts: GAMES.map((_, i) => (good && Array.isArray(parts) && points[i] !== null ? parts[i] ?? null : null)) };
}

export const nextStreak = (streak: Streak | null, day: number): Streak =>
  streak?.last === day ? streak : { last: day, days: streak?.last === day - 1 ? streak.days + 1 : 1 };

/** Keeps the points of a game, and counts the day once all five are over. Each game counts once, in any order. */
export function addRound(today: Today, game: number, points: number, part: Part | null = null): Today {
  if (today.points[game] !== null) return today;
  const next = { ...today, points: today.points.with(game, points), parts: today.parts.with(game, part) };
  save("today", next);
  if (isDone(next)) save("streak", nextStreak(load<Streak | null>("streak", null), today.day));
  return next;
}

/** How many games are still to be played. */
export const left = (today: Today) => today.points.filter((one) => one === null).length;
export const isDone = (today: Today) => left(today) === 0;
export const sum = (today: Today) => today.points.reduce<number>((all, one) => all + (one ?? 0), 0);
export const MOST = GAMES.length * DAY_POINTS;

export const dateOf = (day: number) => new Date(day * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

const SQUARES = ["🟥", "🟥", "🟧", "🟨", "🟨", "🟩"];
/** What a player sends to friends. It gives nothing away. */
export function shareText(name: string, today: Today, link: string): string {
  return `${name}, ${dateOf(today.day)}: ${sum(today)}/${MOST}\n${today.points.map((points) => SQUARES[points ?? 0]).join("")}\n${link}`;
}
