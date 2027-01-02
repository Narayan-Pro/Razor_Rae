// Challenging a friend. Everything is in the link itself: the questions, and what each player answered. Nothing is kept anywhere else,
// and browsers never send the part of an address after # to a server. Kept apart from the screens so it can be tested.
import * as arrange from "../games/arrange-in-order/duel";
import * as higher from "../games/higher-or-lower/duel";
import * as names from "../games/name-them-all/duel";
import * as ten from "../games/ten-balls/duel";
import * as top from "../games/top-5/duel";
import { list, need } from "../shared/need";
import { load, save } from "../shared/storage";
import { dateOf, DAY_POINTS } from "./day";
import { GAMES, type GameId } from "./games";
import { levelName, LEVELS, type LevelId } from "./levels";

/** What was asked and what the player did, short enough for a link. Each game has its own way to write them. */
export interface Pack {
  asked: unknown;
  did: unknown;
}

/** One game that was played, with the level its questions came from. */
export interface Part extends Pack {
  game: GameId;
  level: LevelId;
}

/** What a game gets when it is played as a challenge. */
export interface DuelTurn {
  level: LevelId;
  asked: unknown;
  /** The short round of Today's five, with its own points. */
  short: boolean;
  /** For questions that the challenger never got to. */
  random: () => number;
  done: (pack: Pack) => void;
}

/** One player's answer to one question. */
export interface Said {
  text: string;
  /** Null if the player did not get that far, or said nothing. */
  right: boolean | null;
}
export interface Row {
  ask: string;
  answer: string;
  said: Said[];
}
/** Both games next to each other, ready to be shown. The first place in each list is the challenger's. */
export interface Report {
  /** The list that was asked for, if the whole game was about one. */
  title?: string;
  points: number[];
  /** Other wrong names that each player typed. */
  wrong?: string[][];
  rows: Row[];
  /** What nobody got. */
  rest?: string[];
}

interface Duel {
  /** Reads what the players did. It throws if something in the link does not fit. */
  report: (level: LevelId, asked: unknown, did: unknown[], short: boolean) => Report;
  /** Everything about the questions that must still be as it was when the link was made. */
  facts: (level: LevelId, asked: unknown, short: boolean) => unknown;
  unit: [one: string, more: string];
}
const DUELS: Record<GameId, Duel> = { "higher-or-lower": higher, "arrange-in-order": arrange, "ten-balls": ten, "top-5": top, "name-them-all": names };

export interface Player {
  name: string;
  /** What they did in each game. */
  did: unknown[];
}
export interface Challenge {
  id: string;
  /** The number of the date if it is from Today's five, or else null. */
  day: number | null;
  /** One game, or all of Today's five. */
  games: Omit<Part, "did">[];
  /** The challenger, and the friend once they have played. */
  players: Player[];
}

const CODES: Record<GameId, string> = { "higher-or-lower": "h", "arrange-in-order": "a", "ten-balls": "b", "top-5": "t", "name-them-all": "n" };
const START = "c=";

/** A short number for a text, to notice that something has changed. */
export function digest(text: string): number {
  let sum = 2_166_136_261;
  for (let i = 0; i < text.length; i++) sum = Math.imul(sum ^ text.charCodeAt(i), 16_777_619);
  return sum >>> 0;
}
const check = ({ day, games }: Pick<Challenge, "day" | "games">) => digest(JSON.stringify(games.map(({ game, level, asked }) => DUELS[game].facts(level, asked, day !== null)))).toString(36);

export const NAME_LENGTH = 20;
// eslint-disable-next-line no-control-regex
const tidy = (name: unknown) => String(name ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, "").trim().slice(0, NAME_LENGTH);

/** The part of the address after #. */
export function write(challenge: Challenge): string {
  const { id, day, games, players } = challenge;
  const asked = games.map((one) => [CODES[one.game], LEVELS.findIndex(({ id }) => id === one.level), one.asked]);
  const bytes = new TextEncoder().encode(JSON.stringify([id, day, check(challenge), asked, ...players.flatMap(({ name, did }) => [tidy(name), did])]));
  return START + btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join("")).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export const isChallenge = (address: string) => address.startsWith(START);

/** Gives null for a link that is broken, or so old that its questions have changed. */
export function read(address: string): Challenge | null {
  try {
    const text = atob(address.slice(START.length).replaceAll("-", "+").replaceAll("_", "/"));
    const [id, day, was, asked, nameA, didA, ...friend] = JSON.parse(new TextDecoder().decode(Uint8Array.from(text, (char) => char.charCodeAt(0)))) as unknown[];
    const games = list(asked, GAMES.length).map((one) => {
      const [code, at, questions] = list(one);
      return { game: GAMES.find(({ id }) => CODES[id] === code)!.id, level: LEVELS[at as number]!.id, asked: questions };
    });
    need(games.length === 1 || (day !== null && games.length === GAMES.length && GAMES.every(({ id }, i) => games[i]!.game === id)));
    need(day === null || (Number.isInteger(day) && Math.abs(day as number) < 1e6));
    const player = (name: unknown, did: unknown): Player => {
      need(list(did).length === games.length);
      return { name: tidy(name), did: did as unknown[] };
    };
    const players = [player(nameA, didA), ...(friend.length > 0 ? [player(friend[0], friend[1])] : [])];
    const challenge: Challenge = { id: String(id).slice(0, 20), day: day as number | null, games, players };
    need(check(challenge) === was);
    reportsOf(challenge);
    return challenge;
  } catch {
    return null;
  }
}

/** A report on each game. */
export const reportsOf = ({ day, games, players }: Challenge): Report[] =>
  games.map(({ game, level, asked }, i) => DUELS[game].report(level, asked, players.map(({ did }) => did[i]), day !== null));

/** The points of each player in all the games together. */
export const totals = (challenge: Challenge): number[] => {
  const reports = reportsOf(challenge);
  return challenge.players.map((_, side) => reports.reduce((sum, { points }) => sum + points[side]!, 0));
};

export const newId = () => Math.random().toString(36).slice(2, 10);

export const challengeWith = (id: string, day: number | null, parts: Part[], name = ""): Challenge => ({
  id,
  day,
  games: parts.map(({ game, level, asked }) => ({ game, level, asked })),
  players: [{ name, did: parts.map(({ did }) => did) }],
});

/** Adds the friend's games. A longer game of Higher or Lower brings on more players than the challenger saw. */
export function answer(challenge: Challenge, packs: Pack[]): Challenge {
  const games = challenge.games.map((one, i) => {
    const { asked } = packs[i]!;
    return Array.isArray(asked) && Array.isArray(one.asked) && asked.length > one.asked.length ? { ...one, asked } : one;
  });
  return { ...challenge, games, players: [challenge.players[0]!, { name: load("player-name", ""), did: packs.map(({ did }) => did) }] };
}

export const pointsText = ({ day, games }: Challenge, points: number) =>
  day !== null ? `${points} out of ${games.length * DAY_POINTS}` : `${points} ${DUELS[games[0]!.game].unit[Math.abs(points) === 1 ? 0 : 1]}`.replace("-", "−");
export const titleOf = ({ games }: Challenge) => (games.length > 1 ? "Today’s five" : GAMES.find(({ id }) => id === games[0]!.game)!.name);
/** Where the questions are from: a level, or the day's games. */
export const sourceOf = ({ day, games }: Challenge) => (day === null ? `${levelName(games[0]!.level)} level` : games.length > 1 ? dateOf(day) : `Today’s five, ${dateOf(day)}`);

/** Which of the two players is holding this phone: 0 for the challenger, 1 for the friend. */
type Mine = Record<string, number>;
export const sideOf = (id: string): number | null => load<Mine>("duels", {})[id] ?? null;
export function keepSide(id: string, side: number): void {
  const rest = Object.entries(load<Mine>("duels", {})).filter(([other]) => other !== id);
  save("duels", Object.fromEntries([...rest.slice(-99), [id, side]]));
}

/** What both players are called on this phone. */
export function callThem(players: Player[], mine: number | null): string[] {
  return [0, 1].map((side) => (side === mine ? "You" : players[side]?.name || (mine === null ? `Player ${side + 1}` : "Your friend")));
}
