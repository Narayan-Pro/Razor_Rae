import { describe, expect, it } from "vitest";
import { matchAny } from "../../shared/matchName";
import {
  answerRight, answerWrong, buildDeck, closeRound, count, countMisses, currentQuestion, isOver, RULES, skip,
  startRound, type Question,
} from "./engine";
import approved from "./questions.json";

const deck: Question[] = ["a", "b", "c"].map((id) => ({ id, text: `Question ${id}?`, answers: [`${id}1`] }));

describe("answering", () => {
  it("adds points for a right answer and moves on", () => {
    const round = answerRight(startRound(deck, 0), 100);
    expect(round.score).toBe(RULES.rightPoints);
    expect(currentQuestion(round)?.id).toBe("b");
  });

  it("takes points for a wrong answer and stays on the question", () => {
    let round = answerRight(startRound(deck, 0), 100);
    round = answerWrong(round, "x", 200);
    expect(round.score).toBe(RULES.rightPoints - RULES.wrongPoints);
    expect(currentQuestion(round)?.id).toBe("b");
    round = answerRight(round, 300);
    expect(round.turns.at(-1)).toMatchObject({ outcome: "right", misses: ["x"] });
    expect(round.misses).toEqual([]);
    expect(countMisses(round)).toBe(1);
  });

  it("takes a point for every wrong try, even below zero", () => {
    const round = answerWrong(answerWrong(startRound(deck, 0), "x", 100), "y", 200);
    expect(round.score).toBe(-2);
    expect(answerRight(round, 300).score).toBe(-1);
  });

  it("takes a point for a skip, but no time, and moves on", () => {
    const round = skip(startRound(deck, 0), 100);
    expect(round.score).toBe(-1);
    expect(round.endsAt).toBe(RULES.roundMs);
    expect(currentQuestion(round)?.id).toBe("b");
  });
});

describe("ending", () => {
  it("ignores everything after time is up", () => {
    const round = startRound(deck, 0);
    expect(isOver(round, RULES.roundMs)).toBe(true);
    expect(answerRight(round, RULES.roundMs)).toBe(round);
    expect(answerWrong(round, "x", RULES.roundMs)).toBe(round);
    expect(skip(round, RULES.roundMs)).toBe(round);
  });

  it("keeps the question that was on screen when time ran out", () => {
    const round = closeRound(answerWrong(startRound(deck, 0), "x", 100));
    expect(round.turns).toEqual([{ question: deck[0], outcome: "unanswered", misses: ["x"] }]);
    expect(count(round, "unanswered")).toBe(1);
  });

  it("ends when the questions run out", () => {
    let round = startRound(deck, 0);
    for (const _ of deck) round = answerRight(round, 100);
    expect(isOver(round, 200)).toBe(true);
    expect(closeRound(round)).toBe(round);
  });
});

describe("deck", () => {
  it("puts unseen questions first and keeps every question", () => {
    const result = buildDeck(deck, new Set(["a", "b"]));
    expect(result[0]?.id).toBe("c");
    expect(result.map((q) => q.id).sort()).toEqual(["a", "b", "c"]);
  });
});

describe("approved questions", () => {
  it("each have a unique id and answers the game accepts", () => {
    const questions: Question[] = approved;
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
    for (const q of questions) {
      expect(q.answers.length, q.id).toBeGreaterThan(0);
      for (const name of q.answers) expect(matchAny(name, q.answers), q.id).toBe("right");
    }
  });
});
