import { describe, expect, it } from "vitest";
import { winner, type Call } from "../museum/higher";
import { LEVELS } from "../../wall/levels";
import { call, goOn, isOver, livesLeft, LISTS, RULES, startRun, type Run } from "./engine";

const truth = ({ game }: Run): Call => (game.next.value > game.left.value ? "higher" : "lower");
const lie = (run: Run): Call => (truth(run) === "higher" ? "lower" : "higher");

describe("Higher or Lower", () => {
  it("ends after three wrong calls", () => {
    let run = startRun("easy");
    for (let i = 1; i <= RULES.lives; i++) {
      run = call(goOn(run), lie(run));
      if (i < RULES.lives) run = goOn(run);
      expect(livesLeft(run)).toBe(RULES.lives - i);
    }
    expect(isOver(run)).toBe(true);
    expect(goOn(run)).toBe(run);
    expect(call(run, "higher")).toBe(run);
  });

  it("stops after a set number of calls in Today's five, right or wrong", () => {
    let run = startRun("easy", undefined, 5);
    for (let i = 1; i <= 5; i++) {
      expect(isOver(run)).toBe(false);
      run = call(run, i === 2 ? truth(run) : lie(run));
      if (i < 5) run = goOn(run);
    }
    expect(isOver(run)).toBe(true);
    expect([run.right, run.wrong]).toEqual([1, 4]);
  });

  it("counts one call for each player", () => {
    const run = startRun("insane");
    const once = call(run, truth(run));
    expect(once.right).toBe(1);
    expect(call(once, "higher")).toBe(once);
  });

  it("keeps the player with the higher total, until they have won three in a row", () => {
    let run = startRun("medium");
    for (let i = 0; i < 40; i++) {
      const done = call(run, truth(run));
      const { card, retires } = winner(done.game);
      run = goOn(done);
      if (!retires && run.game.left.stat === card.stat && run.game.wins > 0) expect(run.game.left).toEqual(card);
      expect(run.game.wins).toBeLessThan(3);
    }
  });

  it("brings on nobody from earlier games until everybody has had a turn", () => {
    for (const { id: level } of LEVELS) {
      let seen: string[] = [];
      let games = 0;
      for (let fresh = true; fresh && games < 500; games++) {
        const run = startRun(level, undefined, undefined, seen);
        fresh = seen.every((one) => run.game.used.includes(one));
        if (fresh) expect(run.game.used.length).toBe(new Set(run.game.used).size);
        seen = run.game.used;
      }
      expect(games).toBeGreaterThan(30);
      expect(games).toBeLessThan(500);
    }
  });

  it("never runs out of players", () => {
    for (const { id: level } of LEVELS) {
      let run = startRun(level);
      for (let i = 0; i < 500; i++) run = goOn(call(run, truth(run)));
      expect(run.right).toBe(500);
      expect(run.game.next.name).not.toBe(run.game.left.name);
    }
  });

  it("keeps the totals of each level as far apart as it says", () => {
    for (const { id: level } of LEVELS) {
      const [least, most] = LISTS[level].field.gap;
      let run = startRun(level);
      let outside = 0;
      for (let i = 0; i < 400; i++) {
        const [a, b] = [run.game.left.value, run.game.next.value];
        const gap = Math.abs(a - b) / Math.max(a, b);
        if (gap < least || gap > most) outside++;
        run = goOn(call(run, truth(run)));
      }
      expect([level, outside]).toEqual([level, 0]);
    }
  });
});
