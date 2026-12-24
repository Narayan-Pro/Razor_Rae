import { describe, expect, it } from "vitest";
import approved from "./headings.json";
import { isComplete, isOver, livesLeft, RULES, score, startRound, tryName, type Heading, type Round } from "./engine";

const heading: Heading = {
  id: "test",
  text: "Test",
  places: [["Virat Kohli"], ["Steve Waugh"], ["Mark Waugh"], ["Rashid Khan"], ["R Ashwin", "Jasprit Bumrah"]],
};

function after(...names: string[]): Round {
  return names.reduce((round, name) => tryName(round, name).round, startRound(heading));
}

describe("Top 5", () => {
  it("takes names in any order", () => {
    const round = after("rashid", "bumrah", "mark waugh", "kohli", "steve waugh");
    expect(isComplete(round)).toBe(true);
    expect(isOver(round)).toBe(true);
    expect(score(round)).toBe(5 * RULES.namePoints + RULES.lives * RULES.lifePoints);
  });

  it("takes a life for each new wrong name and ends after the last one", () => {
    const round = after("kohli", "Dhoni", "dhoni", "Lara");
    expect(livesLeft(round)).toBe(RULES.lives - 2);
    expect(isOver(round)).toBe(false);
    const last = tryName(round, "Root").round;
    expect(isOver(last)).toBe(true);
    expect(score(last)).toBe(RULES.namePoints);
  });

  it("does not take a life for a repeated or unclear name", () => {
    const round = after("kohli");
    expect(tryName(round, "virat").verdict).toBe("already");
    expect(tryName(round, "waugh").verdict).toBe("unclear");
    expect(tryName(round, "khan").verdict).toBe("unclear");
    expect(livesLeft(after("kohli", "virat", "waugh", "khan"))).toBe(RULES.lives);
  });

  it("lets either of two level players fill the place, but not both", () => {
    const { round, verdict } = tryName(after("ashwin"), "bumrah");
    expect(verdict).toBe("level");
    expect(round.found).toEqual(["R Ashwin"]);
    expect(livesLeft(round)).toBe(RULES.lives);
  });
});

describe("headings", () => {
  const headings: Heading[] = approved;

  it("have their own ids and texts, and five places", () => {
    expect(new Set(headings.map((h) => h.id)).size).toBe(headings.length);
    expect(new Set(headings.map((h) => h.text)).size).toBe(headings.length);
    for (const h of headings) expect([h.id, h.places.length]).toEqual([h.id, 5]);
  });

  it("accept every player by full name", () => {
    for (const h of headings) {
      for (const name of h.places.flat()) {
        const { round, verdict } = tryName(startRound(h), name);
        expect([h.id, name, verdict, round.found[0]]).toEqual([h.id, name, "right", name]);
      }
    }
  });
});
