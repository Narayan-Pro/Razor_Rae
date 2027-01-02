// The rules of Ten Balls, kept apart from the screen code so they can be tested.
import { matchAny } from "../../shared/matchName";
import { takeTurns } from "../../wall/day";
import type { LevelId } from "../../wall/levels";
import old from "../quiz/questions.json";
import { shuffle } from "../quiz/engine";
import classic from "./classic.json";
import fresh from "./questions.json";

export type Kind = "plain" | "trail" | "clues" | "innings" | "card" | "rival" | "odd" | "truth";

export const KINDS: Record<Kind, string> = {
  plain: "Quick Question",
  trail: "Follow the Teams",
  clues: "Who Am I?",
  innings: "Famous Knocks",
  card: "Missing Name",
  rival: "Who Got Who?",
  odd: "Odd One Out",
  truth: "True or False",
};

export interface Question {
  id: string;
  kind: Kind;
  level: LevelId;
  ask: string;
  /** Usually one. More than one when players are level, and then any of them is right. */
  answers: string[];
  /** Said after the answer. */
  fact?: string;
  /** With options the player taps. Without them the player types. */
  options?: string[];
  trail?: string[][];
  /** Given one at a time, the hardest first. They are free. */
  clues?: string[];
  /** One row has no name. That is the answer. */
  card?: { title: string; rows: string[][] };
}

/** Change these numbers to change the game's balance. The score can go below zero. */
export const RULES = { balls: 10, right: 1, skipped: 0, wrong: -1 };
/** At most this many of the older questions in a game, while there are new ones left. */
const PLAIN = 3;

const LEVEL = classic as Record<string, { level: LevelId; options?: string[] }>;
/** The older questions, which the story asks too, and the newer kinds. */
export const QUESTIONS: Question[] = [
  ...(fresh as Question[]),
  ...old.map(({ id, text, answers }): Question => ({ id, kind: "plain", ask: text, answers, ...LEVEL[id]! })),
];
export const inLevel = (level: LevelId) => QUESTIONS.filter((question) => question.level === level);

export type Outcome = "right" | "wrong" | "skipped";
export interface Turn {
  question: Question;
  outcome: Outcome;
  /** What the player said, if it was not skipped. */
  said?: string;
}
export interface Game {
  level: LevelId | null;
  balls: Question[];
  turns: Turn[];
}

/**
 * Ten questions of different kinds. Nothing comes back until the whole level has been seen: then "again" is true, and what was seen
 * before this game no longer counts.
 */
export function deal(level: LevelId, seen: readonly string[], random: () => number = Math.random): { game: Game; again: boolean } {
  const old = new Set(seen);
  const pool = shuffle(inLevel(level), random);
  let left = pool.filter(({ id }) => !old.has(id));
  const again = left.length < RULES.balls;
  const balls: Question[] = [];
  const take = (question: Question) => {
    balls.push(question);
    left = left.filter((one) => one !== question);
  };
  if (again) {
    left.forEach(take);
    left = pool.filter((question) => !balls.includes(question));
  }
  const taken = (kind: Kind) => balls.filter((question) => question.kind === kind).length;
  while (balls.length < RULES.balls) {
    const newer = left.filter(({ kind }) => kind !== "plain");
    const plain = left.find(({ kind }) => kind === "plain");
    if (plain && (taken("plain") < PLAIN || newer.length === 0)) {
      take(plain);
      continue;
    }
    // The kind with the fewest in this game, and the most still to come. The questions are already in a mixed order.
    const waiting = (kind: Kind) => newer.filter((question) => question.kind === kind).length;
    take(newer.toSorted((a, b) => taken(a.kind) - taken(b.kind) || waiting(b.kind) - waiting(a.kind))[0]!);
  }
  return { game: { level, balls: shuffle(balls, random), turns: [] }, again };
}

/** Today's five questions: two easy, two medium and one insane. */
export function dealDay(day: number): Game {
  const two = (level: LevelId) => [takeTurns(inLevel(level), day * 2), takeTurns(inLevel(level), day * 2 + 1)];
  return { level: null, balls: [...two("easy"), ...two("medium"), takeTurns(inLevel("insane"), day)], turns: [] };
}

export const current = (game: Game): Question | undefined => game.balls[game.turns.length];
export const isOver = (game: Game) => current(game) === undefined;
export const count = (game: Game, outcome: Outcome) => game.turns.filter((turn) => turn.outcome === outcome).length;
export const score = (game: Game) => game.turns.reduce((sum, { outcome }) => sum + RULES[outcome], 0);

/** Right, wrong, or unclear when the name fits more than one player. An unclear name costs nothing. */
export const judge = ({ options, answers }: Question, said: string) => (options ? (answers.includes(said) ? "right" : "wrong") : matchAny(said, answers));

/** The question in a few words, for a list. */
export function inShort({ ask, trail, card, clues }: Question): string {
  if (trail) return trail.map(([team, years]) => `${team} ${years}`).join(", ");
  if (card) return `${ask} ${card.title}`;
  return clues ? `${ask} ${clues.at(-1)}` : ask;
}

/** There is one try at each question. */
export function play(game: Game, outcome: Outcome, said?: string): Game {
  const question = current(game);
  return question ? { ...game, turns: [...game.turns, said === undefined ? { question, outcome } : { question, outcome, said }] } : game;
}
