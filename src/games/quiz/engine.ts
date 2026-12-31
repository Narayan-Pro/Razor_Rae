// The rules of the one-minute quiz, kept apart from the screen code so they can be tested.

export interface Question {
  id: string;
  text: string;
  /** Usually one. More than one when players are level, and then any of them is right. */
  answers: string[];
}

/** Change these numbers to change the game's balance. */
export const RULES = {
  roundMs: 60_000,
  rightPoints: 1,
  wrongPoints: 1,
  skipPoints: 1,
};

export type Outcome = "right" | "skipped" | "unanswered";

export interface Turn {
  question: Question;
  outcome: Outcome;
  /** Wrong answers typed for this question. */
  misses: string[];
}

export interface Round {
  deck: Question[];
  turns: Turn[];
  /** Wrong answers typed so far for the current question. */
  misses: string[];
  score: number;
  /** Clock time at which the round ends, in milliseconds. */
  endsAt: number;
}

export function startRound(deck: Question[], now: number): Round {
  return { deck, turns: [], misses: [], score: 0, endsAt: now + RULES.roundMs };
}

export function currentQuestion(round: Round): Question | undefined {
  return round.deck[round.turns.length];
}

export function isOver(round: Round, now: number): boolean {
  return now >= round.endsAt || currentQuestion(round) === undefined;
}

function finishTurn(round: Round, question: Question, outcome: Outcome): Round {
  return { ...round, misses: [], turns: [...round.turns, { question, outcome, misses: round.misses }] };
}

export function answerRight(round: Round, now: number): Round {
  const question = currentQuestion(round);
  if (!question || isOver(round, now)) return round;
  return finishTurn({ ...round, score: round.score + RULES.rightPoints }, question, "right");
}

/** A wrong answer costs a point, and the player stays on the same question. */
export function answerWrong(round: Round, typed: string, now: number): Round {
  if (isOver(round, now)) return round;
  return {
    ...round,
    score: round.score - RULES.wrongPoints,
    misses: [...round.misses, typed],
  };
}

/** A skip costs a point, but no time. */
export function skip(round: Round, now: number): Round {
  const question = currentQuestion(round);
  if (!question || isOver(round, now)) return round;
  return finishTurn({ ...round, score: round.score - RULES.skipPoints }, question, "skipped");
}

/** Adds the question that was on screen when time ran out, so its answer is shown too. */
export function closeRound(round: Round): Round {
  const question = currentQuestion(round);
  return question ? finishTurn(round, question, "unanswered") : round;
}

export function count(round: Round, outcome: Outcome): number {
  return round.turns.filter((turn) => turn.outcome === outcome).length;
}

export function countMisses(round: Round): number {
  return round.turns.reduce((sum, turn) => sum + turn.misses.length, 0);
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
