import { describe, expect, it } from "vitest";
import approved from "../quiz/questions.json";
import { INTERVIEW, questionsFor, seconds, SECRETS, startInterview, told, TOPICS, untilNext } from "./interview";
import { packs, type PackId } from "./lines";
import cup from "./voice/cup.json";
import players from "./voice/players.json";
import story from "./voice/story.json";
import worlds from "./voice/worlds.json";
import { FLOOR, PLACES, START } from "./places";
import { boardRight, boardWorth, boardWrong, callSkip, choices, CLUES, doorOpens, evidence, findClue, newCase, questioned, readCase, RULES, SEASONS, winners } from "./plot";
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

describe("questioning the curator", () => {
  it("pays one point for each right answer, up to ten, and only once", () => {
    expect(evidence(questioned(newCase(), "cup", 4))).toBe(4);
    expect(evidence(questioned(newCase(), "cup", 30))).toBe(INTERVIEW.mostAnswers);
    const done = questioned(newCase(), "cup", 4);
    expect(questioned(done, "worlds", 9)).toBe(done);
  });
  it("always tells you something, and more for more right answers", () => {
    expect(told(0)).toHaveLength(1);
    expect(told(INTERVIEW.mostAnswers)).toHaveLength(SECRETS.length);
    expect(untilNext(0)).toBe(2);
    expect(untilNext(INTERVIEW.mostAnswers)).toBeNull();
  });
  it("gives more time for clues found first", () => {
    const round = startInterview(approved, 4, 1000);
    expect(round.endsAt).toBe(1000 + 80_000);
    expect(seconds(0)).toBe(60);
  });
  it("has plenty of questions on every topic, none shared and none answered on the wall", () => {
    const lists = TOPICS.map(({ id }) => questionsFor(id, approved, SEASONS).map((question) => question.id));
    for (const list of lists) expect(list.length).toBeGreaterThan(30);
    expect(new Set(lists.flat()).size).toBe(lists.flat().length);
    expect(lists[0]).not.toContain("winner-2008");
    expect(lists[0]).not.toContain("winner-season-10");
    expect(lists[0]).toContain("winner-2018");
  });
});

describe("the voices", () => {
  const recorded: Record<PackId, Record<string, { text: string; sound: string }>> = { story, cup, worlds, players };
  it("have a recording of every line, with the words that are on the screen", () => {
    for (const [pack, lines] of Object.entries(packs(approved)) as [PackId, Record<string, { text: string }>][]) {
      expect(Object.keys(recorded[pack])).toEqual(Object.keys(lines));
      for (const [id, { text }] of Object.entries(lines)) {
        expect(recorded[pack][id]!.text).toBe(text);
        expect(recorded[pack][id]!.sound.length).toBeGreaterThan(1500);
      }
    }
  });
});

describe("a saved game", () => {
  it("comes back the same", () => {
    const state = questioned(boardWrong(findClue(newCase(), "book"), "Mumbai"), "players", 3);
    expect(readCase(JSON.stringify(state))).toEqual(state);
  });
  it("still opens if it was saved before the curator came", () => {
    const { curator, ...old } = findClue(newCase(), "case");
    expect(curator).toBeNull();
    expect(readCase(JSON.stringify(old))).toEqual({ ...old, curator: null });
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
