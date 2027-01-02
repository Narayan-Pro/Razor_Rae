// Challenging a friend. Everything is in the link itself: the questions, and what each player answered. Nothing is kept anywhere else,
// and browsers never send the part of an address after # to a server. Kept apart from the screens so it can be tested.
import * as arrange from "../games/arrange-in-order/duel";
import * as higher from "../games/higher-or-lower/duel";
import * as names from "../games/name-them-all/duel";
import * as ten from "../games/ten-balls/duel";
import * as top from "../games/top-5/duel";
import { load, save } from "../shared/storage";
import { GAMES, type GameId } from "./games";
import { LEVELS, type LevelId } from "./levels";

/** What was asked and what the player did, short enough for a link. Each game has its own way to write them. */
export interface Pack {
  asked: unknown;
  did: unknown;
}

/** What a game gets when it is played as a challenge. */
export interface DuelTurn {
  level: LevelId;
  asked: unknown;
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
  report: (level: LevelId, asked: unknown, did: unknown[]) => Report;
  /** Everything about the questions that must still be as it was when the link was made. */
  facts: (level: LevelId, asked: unknown) => unknown;
  unit: [one: string, more: string];
}
const DUELS: Record<GameId, Duel> = { "higher-or-lower": higher, "arrange-in-order": arrange, "ten-balls": ten, "top-5": top, "name-them-all": names };

export interface Player {
  name: string;
  did: unknown;
}
export interface Challenge {
  id: string;
  game: GameId;
  level: LevelId;
  asked: unknown;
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
const check = ({ game, level, asked }: Pick<Challenge, "game" | "level" | "asked">) => digest(JSON.stringify(DUELS[game].facts(level, asked))).toString(36);

export const NAME_LENGTH = 20;
// eslint-disable-next-line no-control-regex
const tidy = (name: unknown) => String(name ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, "").trim().slice(0, NAME_LENGTH);

/** The part of the address after #. */
export function write(challenge: Challenge): string {
  const { id, game, level, asked, players } = challenge;
  const bytes = new TextEncoder().encode(JSON.stringify([CODES[game], LEVELS.findIndex((one) => one.id === level), id, check(challenge), asked, ...players.flatMap(({ name, did }) => [tidy(name), did])]));
  return START + btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join("")).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export const isChallenge = (address: string) => address.startsWith(START);

/** Gives null for a link that is broken, or so old that its questions have changed. */
export function read(address: string): (Challenge & { report: Report }) | null {
  try {
    const text = atob(address.slice(START.length).replaceAll("-", "+").replaceAll("_", "/"));
    const [code, at, id, was, asked, nameA, didA, ...friend] = JSON.parse(new TextDecoder().decode(Uint8Array.from(text, (char) => char.charCodeAt(0)))) as unknown[];
    const game = GAMES.find((one) => CODES[one.id] === code)!.id;
    const level = LEVELS[at as number]!.id;
    const players = [{ name: tidy(nameA), did: didA }, ...(friend.length > 0 ? [{ name: tidy(friend[0]), did: friend[1] }] : [])];
    const challenge: Challenge = { id: String(id).slice(0, 20), game, level, asked, players };
    if (check(challenge) !== was) return null;
    return { ...challenge, report: reportOf(challenge) };
  } catch {
    return null;
  }
}

export const reportOf = ({ game, level, asked, players }: Challenge): Report => DUELS[game].report(level, asked, players.map(({ did }) => did));

export const newId = () => Math.random().toString(36).slice(2, 10);

/** Adds the friend's game. A longer game of Higher or Lower brings on more players than the challenger saw. */
export function answer(challenge: Challenge, pack: Pack): Challenge {
  const longer = Array.isArray(pack.asked) && Array.isArray(challenge.asked) && pack.asked.length > challenge.asked.length;
  return { ...challenge, asked: longer ? pack.asked : challenge.asked, players: [challenge.players[0]!, { name: load("player-name", ""), did: pack.did }] };
}

export const pointsText = (game: GameId, points: number) => `${points} ${DUELS[game].unit[Math.abs(points) === 1 ? 0 : 1]}`.replace("-", "−");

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
