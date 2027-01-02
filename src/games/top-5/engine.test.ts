import { describe, expect, it } from "vitest";
import facts from "./facts.json";
import approved from "./headings.json";
import { HEADINGS } from "./levels";
import { askHint, isComplete, isOver, livesLeft, RULES, score, startRound, tryName, type Heading, type Round } from "./engine";
import { plain } from "../../shared/matchName";

const heading: Heading = {
  id: "test",
  stat: "Most runs",
  scope: "in a test",
  colour: "#000000",
  places: [["Virat Kohli"], ["Steve Waugh"], ["Mark Waugh"], ["Rashid Khan"], ["R Ashwin", "Jasprit Bumrah"]].map(
    (names, i) => ({ rank: String(i + 1), names }),
  ),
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

  it("hints at each unnamed player before it repeats one", () => {
    let round = after("kohli", "bumrah");
    for (let i = 0; i < 3; i++) round = askHint(round);
    expect([...round.hinted].sort()).toEqual(["Mark Waugh", "Rashid Khan", "Steve Waugh"]);
    const first = round.hinted[0];
    expect(askHint(round).hinted.at(-1)).toBe(first);
    expect(livesLeft(round)).toBe(RULES.lives);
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

  it("have their own ids and words, and five places", () => {
    expect(new Set(headings.map((h) => h.id)).size).toBe(headings.length);
    expect(new Set(headings.map((h) => h.stat + h.scope)).size).toBe(headings.length);
    for (const h of headings) expect([h.id, h.places.length]).toEqual([h.id, 5]);
  });

  it("are spread over the levels", () => {
    for (const level of Object.values(HEADINGS)) expect(level.length).toBeGreaterThanOrEqual(18);
  });

  it("accept every player by full name", () => {
    for (const h of headings) {
      for (const name of h.places.flatMap((place) => place.names)) {
        const { round, verdict } = tryName(startRound(h), name);
        expect([h.id, name, verdict, round.found[0]]).toEqual([h.id, name, "right", name]);
      }
    }
  });

  it("have a fact for every player that does not give the name away", () => {
    for (const name of headings.flatMap((h) => h.places.flatMap((place) => place.names))) {
      const fact = (facts as Record<string, string>)[name];
      expect([name, typeof fact]).toEqual([name, "string"]);
      const words = plain(fact!).split(" ");
      expect([name, plain(name).split(" ").filter((word) => word.length > 3 && words.includes(word))]).toEqual([name, []]);
    }
  });
});
