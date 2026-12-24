import { describe, expect, it } from "vitest";
import {
  answer, buildDeck, count, currentQuestion, isOver, optionsFor, RULES, skip, startRound,
  type Question,
} from "./engine";
import approved from "./questions.json";

const deck: Question[] = ["a", "b", "c"].map((id) => ({
  id, text: `Question ${id}?`, answer: `${id}1`, wrong: [`${id}2`, `${id}3`, `${id}4`],
}));

describe("scoring", () => {
  it("adds points for a right answer and moves on", () => {
    const round = answer(startRound(deck, 0), "a1", 100);
    expect(round.score).toBe(RULES.rightPoints);
    expect(currentQuestion(round)?.id).toBe("b");
  });

  it("takes points for a wrong answer", () => {
    let round = answer(startRound(deck, 0), "a1", 100);
    round = answer(round, "b2", 200);
    expect(round.score).toBe(RULES.rightPoints - RULES.wrongPoints);
    expect(count(round, "wrong")).toBe(1);
  });

  it("never goes below zero", () => {
    expect(answer(startRound(deck, 0), "a2", 100).score).toBe(0);
  });

  it("charges time, not points, for a skip", () => {
    const round = skip(startRound(deck, 0), 100);
    expect(round.score).toBe(0);
    expect(round.endsAt).toBe(RULES.roundMs - RULES.skipCostMs);
  });
});

describe("ending", () => {
  it("ignores answers after time is up", () => {
    const round = startRound(deck, 0);
    expect(isOver(round, RULES.roundMs)).toBe(true);
    expect(answer(round, "a1", RULES.roundMs)).toBe(round);
  });

  it("ends when the questions run out", () => {
    let round = startRound(deck, 0);
    for (const q of deck) round = answer(round, q.answer, 100);
    expect(isOver(round, 200)).toBe(true);
  });
});

describe("deck", () => {
  it("puts unseen questions first and keeps every question", () => {
    const result = buildDeck(deck, new Set(["a", "b"]));
    expect(result[0]?.id).toBe("c");
    expect(result.map((q) => q.id).sort()).toEqual(["a", "b", "c"]);
  });

  it("offers the answer and the three wrong options", () => {
    expect(optionsFor(deck[0]!).sort()).toEqual(["a1", "a2", "a3", "a4"]);
  });
});

describe("approved questions", () => {
  it("each have a unique id and four different options", () => {
    const questions: Question[] = approved;
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
    for (const q of questions) {
      expect(new Set([q.answer, ...q.wrong]).size, q.id).toBe(4);
    }
  });
});
