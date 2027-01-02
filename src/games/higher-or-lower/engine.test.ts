import { describe, expect, it } from "vitest";
import { winner, type Call } from "../museum/higher";
import { call, goOn, isOver, livesLeft, RULES, startRun, type Run } from "./engine";

const truth = ({ game }: Run): Call => (game.next.value > game.left.value ? "higher" : "lower");
const lie = (run: Run): Call => (truth(run) === "higher" ? "lower" : "higher");

describe("Higher or Lower", () => {
  it("ends after three wrong calls", () => {
    let run = startRun("ipl");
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
    let run = startRun("ipl", undefined, 5);
    for (let i = 1; i <= 5; i++) {
      expect(isOver(run)).toBe(false);
      run = call(run, i === 2 ? truth(run) : lie(run));
      if (i < 5) run = goOn(run);
    }
    expect(isOver(run)).toBe(true);
    expect([run.right, run.wrong]).toEqual([1, 4]);
  });

  it("counts one call for each player", () => {
    const run = startRun("takers");
    const once = call(run, truth(run));
    expect(once.right).toBe(1);
    expect(call(once, "higher")).toBe(once);
  });

  it("keeps the player with the higher total, until they have won three in a row", () => {
    let run = startRun("legends");
    for (let i = 0; i < 40; i++) {
      const done = call(run, truth(run));
      const { card, retires } = winner(done.game);
      run = goOn(done);
      if (!retires && run.game.left.stat === card.stat && run.game.wins > 0) expect(run.game.left).toEqual(card);
      expect(run.game.wins).toBeLessThan(3);
    }
  });

  it("brings on nobody from earlier games until everybody has had a turn", () => {
    for (const topic of ["ipl", "takers", "legends"] as const) {
      let seen: string[] = [];
      let games = 0;
      for (let fresh = true; fresh && games < 500; games++) {
        const run = startRun(topic, undefined, undefined, seen);
        fresh = seen.every((one) => run.game.used.includes(one));
        if (fresh) expect(run.game.used.length).toBe(new Set(run.game.used).size);
        seen = run.game.used;
      }
      expect(games).toBeGreaterThan(30);
      expect(games).toBeLessThan(500);
    }
  });

  it("never runs out of players", () => {
    for (const topic of ["ipl", "takers", "legends"] as const) {
      let run = startRun(topic);
      for (let i = 0; i < 500; i++) run = goOn(call(run, truth(run)));
      expect(run.right).toBe(500);
      expect(run.game.next.name).not.toBe(run.game.left.name);
    }
  });
});
