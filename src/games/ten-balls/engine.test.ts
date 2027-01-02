import { describe, expect, it } from "vitest";
import { LEVELS } from "../../wall/levels";
import { seeded } from "../../wall/day";
import old from "../quiz/questions.json";
import classic from "./classic.json";
import { count, current, deal, dealDay, inLevel, isOver, judge, play, QUESTIONS, RULES, score, type Game } from "./engine";

const game = (): Game => deal("easy", [], seeded(1)).game;
const finish = (outcome: "right" | "wrong" | "skipped") => {
  let one = game();
  while (!isOver(one)) one = play(one, outcome, "x");
  return one;
};

describe("Ten Balls", () => {
  it("gives a point for a right answer, nothing for a skip, and takes one off for a wrong answer", () => {
    const one = play(play(play(game(), "right"), "skipped"), "wrong", "x");
    expect(score(one)).toBe(0);
    expect(one.turns.map(({ said }) => said)).toEqual([undefined, undefined, "x"]);
    expect([score(finish("right")), score(finish("skipped")), score(finish("wrong"))]).toEqual([10, 0, -10]);
  });

  it("ends after ten questions", () => {
    const over = finish("right");
    expect([over.balls.length, count(over, "right")]).toEqual([RULES.balls, 10]);
    expect(current(over)).toBeUndefined();
    expect(play(over, "right")).toBe(over);
  });

  it("repeats nothing until the whole level has been seen", () => {
    for (const { id } of LEVELS) {
      const all = inLevel(id);
      let seen: string[] = [];
      for (let i = 0; i < Math.floor(all.length / RULES.balls); i++) {
        const { game, again } = deal(id, seen);
        expect(again).toBe(false);
        seen = [...seen, ...game.balls.map((question) => question.id)];
        expect(new Set(seen).size).toBe(seen.length);
      }
      const last = deal(id, seen);
      expect(last.again).toBe(true);
      const ids = last.game.balls.map((question) => question.id);
      expect(new Set(ids).size).toBe(RULES.balls);
      for (const one of all) if (!seen.includes(one.id)) expect(ids).toContain(one.id);
    }
  });

  it("mixes the kinds", () => {
    for (const { id } of LEVELS) {
      for (let i = 0; i < 50; i++) {
        const { balls } = deal(id, []).game;
        expect(balls.filter(({ kind }) => kind === "plain").length).toBe(3);
        expect(new Set(balls.map(({ kind }) => kind)).size).toBe(8);
      }
    }
  });

  it("has five different questions from all the levels each day, the same for everybody", () => {
    for (let day = 20_000; day < 20_040; day++) {
      const { balls } = dealDay(day);
      expect(dealDay(day).balls).toEqual(balls);
      expect(new Set(balls.map(({ id }) => id)).size).toBe(5);
      expect(new Set(balls.map(({ level }) => level)).size).toBe(3);
    }
  });
});

describe("the questions of Ten Balls", () => {
  it("have their own ids, and every old question has a level", () => {
    expect(new Set(QUESTIONS.map(({ id }) => id)).size).toBe(QUESTIONS.length);
    expect(Object.keys(classic).sort()).toEqual(old.map(({ id }) => id).sort());
    for (const { level, id } of QUESTIONS) expect([id, LEVELS.some((one) => one.id === level)]).toEqual([id, true]);
  });

  it("are not asked twice in other words", () => {
    const words = QUESTIONS.map((q) => JSON.stringify([q.ask, q.trail, q.clues, q.card, q.scene, q.kind === "odd" && q.options?.toSorted()]));
    expect(words.filter((one, i) => words.indexOf(one) !== i)).toEqual([]);
  });

  it("accept every right answer, and have it once among the options", () => {
    for (const question of QUESTIONS) {
      const { id, answers, options } = question;
      expect([id, answers.length > 0]).toEqual([id, true]);
      for (const name of options ? [] : answers) expect([id, judge(question, name)]).toEqual([id, "right"]);
      if (!options) continue;
      expect([id, options.filter((one) => judge(question, one) === "right").length]).toEqual([id, 1]);
      expect([id, new Set(options).size, options.length]).toEqual([id, options.length, question.kind === "truth" ? 2 : 4]);
    }
  });

  it("do not give the answer away", () => {
    for (const { id, kind, ask, answers, clues = [], card, trail = [], scene = [] } of QUESTIONS) {
      if (kind === "truth") continue;
      const shown = [ask, ...clues, ...trail.flat(), ...scene, card?.title ?? "", ...(card?.rows.map(([name]) => name!) ?? [])];
      for (const name of answers) expect([id, shown.filter((text) => text.includes(name))]).toEqual([id, []]);
      if (card) expect([id, card.rows.filter(([name]) => name === "").length]).toEqual([id, 1]);
    }
  });
});
