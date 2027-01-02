import { describe, expect, it } from "vitest";
import { isComplete, RULES, score, startRound, tryName, type Condition } from "./engine";
import { LISTS } from "./levels";

const condition: Condition = {
  id: "test",
  text: "Test",
  players: ["Virat Kohli", "Rohit Sharma", "Sandeep Sharma", "Rashid Khan"].map((name) => ({ name, stat: "1" })),
};

describe("Name Them All", () => {
  it("adds a right name once", () => {
    const first = tryName(startRound(condition), "kohli");
    expect(first.verdict).toBe("right");
    expect(score(first.round)).toBe(RULES.namePoints);
    const second = tryName(first.round, "virat kohli");
    expect(second.verdict).toBe("already");
    expect(score(second.round)).toBe(RULES.namePoints);
  });

  it("does not take points away for a wrong name", () => {
    const { round, verdict } = tryName(startRound(condition), "Dhoni");
    expect(verdict).toBe("wrong");
    expect(round.misses).toEqual(["Dhoni"]);
    expect(score(round)).toBe(0);
  });

  it("asks for more when a name fits several players", () => {
    const round = startRound(condition);
    expect(tryName(round, "sharma").verdict).toBe("unclear");
    expect(tryName(round, "rohit").verdict).toBe("right");
  });

  it("ends when everyone is named, however long it takes", () => {
    let round = startRound(condition);
    for (const player of condition.players) {
      expect(isComplete(round)).toBe(false);
      round = tryName(round, player.name).round;
    }
    expect(isComplete(round)).toBe(true);
  });
});

describe("approved conditions", () => {
  const conditions: Condition[] = Object.values(LISTS).flat();

  it("are spread over the levels", () => {
    expect(conditions.length).toBe(32);
    for (const lists of Object.values(LISTS)) expect(lists.length).toBeGreaterThanOrEqual(9);
  });

  it("have their own ids", () => {
    expect(new Set(conditions.map((c) => c.id)).size).toBe(conditions.length);
  });

  it("accept every player on the list", () => {
    for (const c of conditions) {
      for (const player of c.players) {
        const { round, verdict } = tryName(startRound(c), player.name);
        expect([c.id, player.name, verdict]).toEqual([c.id, player.name, "right"]);
        expect(round.found[0]).toBe(player);
      }
    }
  });
});
