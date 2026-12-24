// The rules of the one-minute quiz, kept apart from the screen code so they can be tested.

export interface Question {
  id: string;
  text: string;
  answer: string;
  /** Three wrong options. */
  wrong: string[];
}

/** Change these numbers to change the game's balance. */
export const RULES = {
  roundMs: 60_000,
  rightPoints: 10,
  wrongPoints: 5,
  skipCostMs: 2_000,
};

export type Outcome = "right" | "wrong" | "skipped";

export interface Turn {
  question: Question;
  outcome: Outcome;
  picked?: string;
}

export interface Round {
  deck: Question[];
  turns: Turn[];
  score: number;
  /** Clock time at which the round ends, in milliseconds. */
  endsAt: number;
}

export function startRound(deck: Question[], now: number): Round {
  return { deck, turns: [], score: 0, endsAt: now + RULES.roundMs };
}

export function currentQuestion(round: Round): Question | undefined {
  return round.deck[round.turns.length];
}

export function isOver(round: Round, now: number): boolean {
  return now >= round.endsAt || currentQuestion(round) === undefined;
}

export function answer(round: Round, picked: string, now: number): Round {
  const question = currentQuestion(round);
  if (!question || isOver(round, now)) return round;
  const right = picked === question.answer;
  const score = right
    ? round.score + RULES.rightPoints
    : Math.max(0, round.score - RULES.wrongPoints);
  return {
    ...round,
    score,
    turns: [...round.turns, { question, picked, outcome: right ? "right" : "wrong" }],
  };
}

export function skip(round: Round, now: number): Round {
  const question = currentQuestion(round);
  if (!question || isOver(round, now)) return round;
  return {
    ...round,
    endsAt: round.endsAt - RULES.skipCostMs,
    turns: [...round.turns, { question, outcome: "skipped" }],
  };
}

export function count(round: Round, outcome: Outcome): number {
  return round.turns.filter((turn) => turn.outcome === outcome).length;
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Shuffles the questions, putting ones this player has not seen lately first. */
export function buildDeck(
  questions: readonly Question[],
  seen: ReadonlySet<string>,
  random: () => number = Math.random,
): Question[] {
  const mixed = shuffle(questions, random);
  return [...mixed.filter((q) => !seen.has(q.id)), ...mixed.filter((q) => seen.has(q.id))];
}

export function optionsFor(question: Question, random: () => number = Math.random): string[] {
  return shuffle([question.answer, ...question.wrong], random);
}
