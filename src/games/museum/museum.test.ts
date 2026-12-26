import { describe, expect, it } from "vitest";
import approved from "../quiz/questions.json";
import { INTERVIEW, questionsFor, seconds, startInterview, SUSPECT_IDS, SUSPECTS, told, untilNext, type SuspectId } from "./interview";
import { packs, type PackId } from "./lines";
import { BY_THE_DOOR, FLOORS, PLACES, STARTS } from "./places";
import { accusations, accuse, AREAS, boardRight, boardWorth, boardWrong, callSkip, choices, CLUES, doorOpens, evidence, findClue, MOST, newCase, questioned, readCase, RULES, SEASONS, winners, type AreaId, type ClueId } from "./plot";
import { findPath, isFree, slide } from "./walk";

const areaIds = Object.keys(AREAS) as AreaId[];
const allClues = (area: AreaId = "museum") => AREAS[area].clues.reduce(findClue, newCase());
const topicsOf = (who: SuspectId) => SUSPECTS[who].topics.map((topic) => topic.id);

describe("evidence", () => {
  it("has every clue in exactly one place", () => {
    expect(areaIds.flatMap((area) => AREAS[area].clues).sort()).toEqual(Object.keys(CLUES).sort());
    expect(areaIds.flatMap((area) => AREAS[area].places).sort()).toEqual(Object.keys(PLACES).sort());
  });

  it("adds up to the most there is, when everything goes well", () => {
    let state = boardRight((Object.keys(CLUES) as ClueId[]).reduce(findClue, newCase()));
    state = accuse(questioned(state, "curator", "cup", 10), "keys");
    expect(evidence(questioned(state, "groundsman", "hits", 10))).toBe(MOST);
  });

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

describe("questioning a suspect", () => {
  it("pays one point for each right answer, up to ten, and only once", () => {
    expect(evidence(questioned(newCase(), "curator", "cup", 4))).toBe(4);
    expect(evidence(questioned(newCase(), "curator", "cup", 30))).toBe(INTERVIEW.mostAnswers);
    const done = questioned(newCase(), "curator", "cup", 4);
    expect(questioned(done, "curator", "worlds", 9)).toBe(done);
    expect(evidence(questioned(done, "groundsman", "hits", 5))).toBe(9);
  });
  it("always tells you something, and more for more right answers", () => {
    for (const who of SUSPECT_IDS) {
      expect(told(who, 0)).toHaveLength(1);
      expect(told(who, INTERVIEW.mostAnswers)).toHaveLength(SUSPECTS[who].secrets.length);
      expect(untilNext(who, 0)).toBe(2);
      expect(untilNext(who, INTERVIEW.mostAnswers)).toBeNull();
    }
  });
  it("gives more time for clues found first, and for catching a lie", () => {
    const round = startInterview(approved, seconds(4), 1000);
    expect(round.endsAt).toBe(1000 + 80_000);
    expect(seconds(0)).toBe(60);
    expect(seconds(3, RULES.lieSeconds)).toBe(90);
  });
  it("has plenty of questions on every topic, none shared within a suspect and none answered on the wall", () => {
    for (const who of SUSPECT_IDS) {
      const lists = topicsOf(who).map((id) => questionsFor(id, approved, SEASONS).map((question) => question.id));
      for (const list of lists) expect(list.length).toBeGreaterThan(30);
      expect(new Set(lists.flat()).size).toBe(lists.flat().length);
    }
    const cup = questionsFor("cup", approved, SEASONS).map((question) => question.id);
    expect(cup).not.toContain("winner-2008");
    expect(cup).not.toContain("winner-season-10");
    expect(cup).toContain("winner-2018");
  });
  it("does not ask the same question twice, and still has enough to ask", () => {
    for (const first of topicsOf("curator")) {
      const asked = questionsFor(first, approved, SEASONS).slice(0, 25).map((question) => question.id);
      for (const next of topicsOf("groundsman")) {
        const left = questionsFor(next, approved, SEASONS, asked);
        expect(left.length).toBeGreaterThanOrEqual(INTERVIEW.fewest);
        for (const question of left) expect(asked).not.toContain(question.id);
      }
    }
    const everything = approved.map((question) => question.id);
    expect(questionsFor("hits", approved, SEASONS, everything).length).toBeGreaterThan(30);
  });
});

describe("the groundsman's lie", () => {
  it("cannot be proved without the right clue", () => {
    const state = boardRight(allClues());
    expect(accusations(state).some((one) => one.proves)).toBe(false);
    for (const { id } of accusations(state)) expect(accuse(state, id).lie.points).toBeNull();
  });
  it("is proved by the key book, or by what the curator said, with one proof among four clues", () => {
    const book = findClue(allClues(), "keys");
    const heard = questioned(allClues(), "curator", "cup", 5);
    for (const state of [book, heard, questioned(book, "curator", "cup", 9)]) {
      const clues = accusations(state);
      expect(clues).toHaveLength(4);
      expect(clues.filter((one) => one.proves)).toHaveLength(1);
      expect(accuse(state, clues.find((one) => one.proves)!.id).lie.points).toBe(RULES.liePoints);
    }
    expect(accusations(questioned(allClues(), "curator", "cup", 4)).some((one) => one.proves)).toBe(false);
  });
  it("pays less for each wrong clue, but always something, and only once", () => {
    let state = findClue(allClues(), "keys");
    for (const { id, proves } of accusations(state)) if (!proves) state = accuse(state, id);
    expect(state.lie.misses).toHaveLength(3);
    state = accuse(state, "keys");
    expect(state.lie.points).toBe(RULES.lieLeast);
    expect(accuse(state, "keys")).toBe(state);
  });
});

describe("the voices", () => {
  const files = import.meta.glob<Record<string, { text: string; sound: string }>>("./voice/*.json", { eager: true, import: "default" });
  const recorded = Object.fromEntries(Object.entries(files).map(([path, pack]) => [path.slice(8, -5), pack])) as Record<PackId, Record<string, { text: string; sound: string }>>;
  it("have no recordings left over", () => expect(Object.keys(recorded).sort()).toEqual(Object.keys(packs(approved)).sort()));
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
    let state = questioned(boardWrong(findClue(newCase(), "book"), "Mumbai"), "curator", "players", 3, ["team-runs-1"]);
    expect(readCase(JSON.stringify(state))).toEqual(state);
    state = questioned(accuse(findClue({ ...state, area: "tunnel", finished: true }, "keys"), "keys"), "groundsman", "finals", 6);
    expect(readCase(JSON.stringify(state))).toEqual(state);
  });
  it("still opens if it was saved before the curator or the groundsman came", () => {
    const { curator, groundsman, lie, area, asked, ...old } = findClue(newCase(), "case");
    const now = { ...old, curator, groundsman, lie, area, asked };
    expect(readCase(JSON.stringify(old))).toEqual(now);
    expect(readCase(JSON.stringify({ ...old, curator: { topic: "cup", right: 5 } }))).toEqual({ ...now, curator: { topic: "cup", right: 5 } });
  });
  it("never starts in the tunnel before the door is open", () => {
    expect(readCase(JSON.stringify({ ...newCase(), area: "tunnel" }))!.area).toBe("museum");
  });
  it("is ignored when it is missing or damaged", () => {
    for (const bad of [null, "", "{", "[]", "{}", '{"clues":[],"misses":[],"season":99,"board":null}']) expect(readCase(bad)).toBeNull();
  });
});

describe("walking", () => {
  it("can reach every place from every other place without going through anything", () => {
    for (const area of areaIds) {
      const floor = FLOORS[area];
      const stops = [STARTS[area], ...(area === "museum" ? [BY_THE_DOOR] : []), ...AREAS[area].places.map((id) => PLACES[id].stand)].map(({ x, z }) => ({ x, z }));
      for (const from of stops) {
        expect(isFree(floor, from)).toBe(true);
        for (const to of stops) {
          const path = findPath(floor, from, to);
          expect(path.at(-1)).toEqual(to);
          let at = from;
          for (const next of path) {
            for (let t = 0; t <= 1; t += 0.05) expect(isFree(floor, { x: at.x + (next.x - at.x) * t, z: at.z + (next.z - at.z) * t }, 0.26)).toBe(true);
            at = next;
          }
        }
      }
    }
  });
  it("stops beside something that is in the way", () => {
    const end = findPath(FLOORS.museum, STARTS.museum, { x: 0.3, z: -0.55 }).at(-1)!;
    expect(isFree(FLOORS.museum, end)).toBe(true);
  });
  it("slides along a wall and never leaves the floor", () => {
    let at: { x: number; z: number } = { x: STARTS.museum.x, z: STARTS.museum.z };
    for (let i = 0; i < 400; i++) at = slide(FLOORS.museum, at, 0.05, 0.05);
    expect(isFree(FLOORS.museum, at)).toBe(true);
    expect(at.x).toBeGreaterThan(4);
  });
});
