import { describe, expect, it } from "vitest";
import approved from "../quiz/questions.json";
import { FLOOR, PLACES, START } from "./places";
import { boardRight, boardWorth, boardWrong, callSkip, choices, CLUES, doorOpens, evidence, findClue, newCase, readCase, RULES, SEASONS, winners } from "./plot";
import { findPath, isFree, slide } from "./walk";

const ids = Object.keys(CLUES) as (keyof typeof CLUES)[];
const allClues = () => ids.reduce(findClue, newCase());

describe("evidence", () => {
  it("counts each clue once", () => {
    const once = findClue(newCase(), "case");
    expect(evidence(once)).toBe(RULES.cluePoints);
    expect(findClue(once, "case")).toBe(once);
  });

  it("opens the tunnel for an excellent board alone", () => {
    expect(doorOpens(boardRight(newCase()))).toBe(true);
  });

  it("opens the tunnel for every clue plus the worst possible board", () => {
    let state = callSkip(allClues());
    for (let i = 0; i < 20; i++) state = boardWrong(state, "nobody");
    expect(boardWorth(state)).toBe(RULES.boardLeast);
    expect(doorOpens(boardRight(state))).toBe(true);
  });

  it("does not open the tunnel for clues alone, so the board always matters", () => {
    expect(doorOpens(allClues())).toBe(false);
  });

  it("does not pay twice for the board", () => {
    const done = boardRight(newCase());
    expect(boardRight(boardWrong(callSkip(done), "x"))).toEqual(done);
  });
});

describe("the winners' board", () => {
  const board = winners(approved);
  it("has an approved answer for each season", () => expect(board).toHaveLength(SEASONS));
  it("picks a season that is on the board", () => {
    expect(newCase(() => 0).season).toBe(1);
    expect(newCase(() => 0.999).season).toBe(SEASONS);
  });
  it("gives three different teams as a hint, with exactly one right", () => {
    for (let season = 1; season <= SEASONS; season++) {
      const teams = choices(board, season);
      expect(new Set(teams).size).toBe(3);
      expect(teams.filter((team) => board[season - 1]!.answers.includes(team))).toHaveLength(1);
    }
  });
});

describe("a saved game", () => {
  it("comes back the same", () => {
    const state = boardWrong(findClue(newCase(), "book"), "Mumbai");
    expect(readCase(JSON.stringify(state))).toEqual(state);
  });
  it("is ignored when it is missing or damaged", () => {
    for (const bad of [null, "", "{", "[]", "{}", '{"clues":[],"misses":[],"season":99,"board":null}']) expect(readCase(bad)).toBeNull();
  });
});

describe("walking", () => {
  it("can reach every place from every other place without going through anything", () => {
    const stops = [START, ...Object.values(PLACES).map((place) => place.stand)];
    for (const from of stops) {
      expect(isFree(FLOOR, from)).toBe(true);
      for (const to of stops) {
        const path = findPath(FLOOR, from, to);
        expect(path.at(-1)).toEqual(to);
        let at = from;
        for (const next of path) {
          for (let t = 0; t <= 1; t += 0.05) expect(isFree(FLOOR, { x: at.x + (next.x - at.x) * t, z: at.z + (next.z - at.z) * t }, 0.26)).toBe(true);
          at = next;
        }
      }
    }
  });
  it("stops beside something that is in the way", () => {
    const end = findPath(FLOOR, START, { x: 0.3, z: -0.55 }).at(-1)!;
    expect(isFree(FLOOR, end)).toBe(true);
  });
  it("slides along a wall and never leaves the floor", () => {
    let at = START;
    for (let i = 0; i < 400; i++) at = slide(FLOOR, at, 0.05, 0.05);
    expect(isFree(FLOOR, at)).toBe(true);
    expect(at.x).toBeGreaterThan(4);
  });
});
