import { describe, expect, it } from "vitest";
import approved from "./conditions.json";
import { isOver, pickCondition, RULES, score, startRound, tryName, type Condition } from "./engine";

const condition: Condition = {
  id: "test",
  text: "Test",
  players: ["Virat Kohli", "Rohit Sharma", "Sandeep Sharma", "Rashid Khan"].map((name) => ({ name, stat: "1" })),
};

describe("Name Them All", () => {
  it("adds a right name once", () => {
    const first = tryName(startRound(condition, 0), "kohli", 1);
    expect(first.verdict).toBe("right");
    expect(score(first.round)).toBe(RULES.namePoints);
    const second = tryName(first.round, "virat kohli", 2);
    expect(second.verdict).toBe("already");
    expect(score(second.round)).toBe(RULES.namePoints);
  });

  it("does not take points away for a wrong name", () => {
    const { round, verdict } = tryName(startRound(condition, 0), "Dhoni", 1);
    expect(verdict).toBe("wrong");
    expect(round.misses).toEqual(["Dhoni"]);
    expect(score(round)).toBe(0);
  });

  it("asks for more when a name fits several players", () => {
    const round = startRound(condition, 0);
    expect(tryName(round, "sharma", 1).verdict).toBe("unclear");
    expect(tryName(round, "rohit", 1).verdict).toBe("right");
  });

  it("ends when time runs out or everyone is named", () => {
    let round = startRound(condition, 0);
    expect(isOver(round, RULES.roundMs)).toBe(true);
    expect(tryName(round, "kohli", RULES.roundMs).round.found).toHaveLength(0);
    for (const player of condition.players) round = tryName(round, player.name, 1).round;
    expect(isOver(round, 1)).toBe(true);
  });

  it("gives conditions the player has not seen, then the oldest one", () => {
    const list = ["a", "b", "c"].map((id) => ({ ...condition, id }));
    expect(pickCondition(list, ["a", "c"]).id).toBe("b");
    expect(pickCondition(list, ["b", "a", "c"]).id).toBe("b");
  });
});

describe("approved conditions", () => {
  const conditions: Condition[] = approved;

  it("have their own ids", () => {
    expect(new Set(conditions.map((c) => c.id)).size).toBe(conditions.length);
  });

  it("accept every player on the list", () => {
    for (const c of conditions) {
      for (const player of c.players) {
        const { round, verdict } = tryName(startRound(c, 0), player.name, 1);
        expect([c.id, player.name, verdict]).toEqual([c.id, player.name, "right"]);
        expect(round.found[0]).toBe(player);
      }
    }
  });
});
