// Today's five: one short round of each game, the same for everybody on the same date. Kept apart from the screen so it can be tested.
import { load, save } from "../shared/storage";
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
  done: (points: number) => void;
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
  /** The points of the rounds that are over. */
  points: number[];
}
/** The run of days on which all five were played. */
export interface Streak {
  last: number;
  days: number;
}

export function readToday(day: number, saved: unknown = load<unknown>("today", null)): Today {
  const { day: when, points } = (saved ?? {}) as Partial<Today>;
  const good = when === day && Array.isArray(points) && points.length <= GAMES.length && points.every((one) => Number.isInteger(one) && one >= 0 && one <= DAY_POINTS);
  return { day, points: good ? points : [] };
}

export const nextStreak = (streak: Streak | null, day: number): Streak =>
  streak?.last === day ? streak : { last: day, days: streak?.last === day - 1 ? streak.days + 1 : 1 };

/** Keeps the points of a round, and counts the day once all five are over. */
export function addRound(today: Today, points: number): Today {
  if (isDone(today)) return today;
  const next = { ...today, points: [...today.points, points] };
  save("today", next);
  if (isDone(next)) save("streak", nextStreak(load<Streak | null>("streak", null), today.day));
  return next;
}

export const isDone = (today: Today) => today.points.length >= GAMES.length;
export const sum = (today: Today) => today.points.reduce((all, one) => all + one, 0);
export const MOST = GAMES.length * DAY_POINTS;

const SQUARES = ["🟥", "🟥", "🟧", "🟨", "🟨", "🟩"];
/** What a player sends to friends. It gives nothing away. */
export function shareText(name: string, today: Today, link: string): string {
  const date = new Date(today.day * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  return `${name}, ${date}: ${sum(today)}/${MOST}\n${today.points.map((points) => SQUARES[points]).join("")}\n${link}`;
}
