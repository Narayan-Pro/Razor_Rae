import { describe, expect, it } from "vitest";
import { askHint, isComplete, isOver, tryName, type Round } from "../top-5/engine";
import { SUSPECTS } from "./interview";
import { factAbout, listsFor, missing, newSafe, SAFE, SAFE_IDS, safeLines, safePoints, type SafeId } from "./safe";

// People from other sports, who are on none of the lists.
const STRANGERS = ["Roger Federer", "Usain Bolt", "Serena Williams", "Pele", "Tiger Woods", "Magnus Carlsen", "Nadia Comaneci", "Zinedine Zidane", "Michael Phelps", "Simone Biles"];
const all = (round: Round) => missing(round).reduce((now, name) => tryName(now, name).round, round);
const bad = (round: Round, times: number) => STRANGERS.slice(0, times).reduce((now, name) => tryName(now, name).round, round);

describe("the owner's safe", () => {
  it("has approved lists of five for every topic he offers, and a fact about every player", () => {
    expect(SUSPECTS.owner.topics.map(({ id }) => id)).toEqual(SAFE_IDS);
    for (const topic of SAFE_IDS) {
      for (const heading of listsFor(topic)) {
        expect(heading.places).toHaveLength(5);
        for (const name of heading.places.flatMap((place) => place.names)) expect(factAbout(name).length).toBeGreaterThan(10);
      }
    }
  });
  it("can be opened with the full names of any list, for ten evidence", () => {
    for (const topic of SAFE_IDS) {
      listsFor(topic).forEach((_, i, lists) => {
        const round = all(newSafe(topic, () => (i + 0.5) / lists.length));
        expect(isComplete(round)).toBe(true);
        expect(safePoints(round, 0)).toBe(10);
      });
    }
  });
  it("never ends because of wrong names, and every name still pays something", () => {
    let round = bad(newSafe("safe-ipl", () => 0), 10);
    expect(round.misses).toHaveLength(10);
    expect(isOver(round)).toBe(false);
    expect(safePoints(round, 0)).toBe(0);
    round = all(round);
    expect(isComplete(round)).toBe(true);
    expect(safePoints(round, 0)).toBe(5);
  });
  it("takes off a point for a wrong name or a hint, and lets one wrong name go for the lie", () => {
    const round = all(askHint(bad(newSafe("safe-world", () => 0), 2)));
    expect(safePoints(round, 0)).toBe(10 - 2 * SAFE.wrongCost - SAFE.hintCost);
    expect(safePoints(round, 1)).toBe(10 - SAFE.wrongCost - SAFE.hintCost);
  });
  it("only gives hints about players who are still missing", () => {
    let round = newSafe("safe-india", () => 0);
    for (let i = 0; i < 5; i++) {
      round = askHint(round);
      expect(missing(round)).toContain(round.hinted.at(-1));
      round = tryName(round, round.hinted.at(-1)!).round;
    }
    expect(isComplete(round)).toBe(true);
    expect(askHint(round)).toBe(round);
  });
  it("has a line for every list, name and hint, with ids that are used once", () => {
    const ids = SAFE_IDS.flatMap((topic: SafeId) => Object.keys(safeLines(topic)));
    expect(new Set(ids).size).toBe(ids.length);
    expect(safeLines("safe-ipl")["safe-name-ipl-wickets-jasprit-bumrah"]).toEqual({ who: "rae", text: "Jasprit Bumrah, joint number 5." });
  });
});
