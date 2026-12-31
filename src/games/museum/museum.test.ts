import { goOn, newFinale, pick, TESTS } from "./finale";
import { nextStep, NOTES, proofNote, wayTo } from "./guide";
import { describe, expect, it } from "vitest";
import approved from "../quiz/questions.json";
import { answerPoints, INTERVIEW, passOn, questionsFor, seconds, startInterview, SUSPECT_IDS, SUSPECTS, told, untilNext, type SuspectId } from "./interview";
import { FILM_SCENES, CLAIMS, LINES, packOf, packs, type PackId } from "./lines";
import { FLOORS, PLACES, RETURNS, STARTS } from "./places";
import { accusations, accuse, AREAS, blame, boardRight, boardWorth, boardWrong, callSkip, caughtSeconds, choices, CLUES, CUP_SEASONS, cupWorth, doorOpens, dressingOpens, endProofs, evidence, findClue, LIES, liesOf, MOST, newCase, onTheCup, placesIn, pressOpens, questioned, readCase, realCupFound, recordsOpen, RULES, SEASONS, spareCalls, suiteOpens, winners, type AreaId, type Case, type ClueId, type LieId, type PlaceId } from "./plot";
import { inOrder, newShelf, lift, lockIn } from "./order";
import { listOf, openCabinet } from "./records";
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
    for (const lie of Object.keys(LIES) as LieId[]) state = accuse(state, lie, LIES[lie].proofs[0]!);
    for (const who of SUSPECT_IDS) state = questioned(state, who, SUSPECTS[who].topics[0]!.id, 10);
    state = blame(state, state.cup.season);
    const drawers = openCabinet("names-ipl");
    state = { ...state, drawers: { ...drawers, named: listOf(drawers.list).players.slice(0, 10).map(({ name }) => name) } };
    const shelf = newShelf("order-ipl");
    state = { ...state, shelf: lockIn({ ...shelf, names: inOrder(shelf) }) };
    let finale = goOn(newFinale());
    for (const test of TESTS) finale = pick(finale, test, true);
    state = { ...state, finale };
    expect(evidence(state)).toBe(MOST);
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
  it("takes two seconds off the clock for a pass", () => {
    const round = startInterview(approved, 60, 0);
    const next = passOn(round, 100);
    expect(round.endsAt - next.endsAt).toBe(2_000);
    expect(next.turns.length).toBe(1);
    expect(passOn(next, next.endsAt)).toBe(next);
  });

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
    expect(seconds(3, LIES.key.seconds)).toBe(90);
  });
  it("has plenty of questions on every topic, none shared within a suspect and none answered on the wall", () => {
    // The commentator and the owner play games of their own, which have their own tests.
    for (const who of ["curator", "groundsman", "captain"] as const) {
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
      for (const second of topicsOf("groundsman")) {
        const left = questionsFor(second, approved, SEASONS, asked);
        expect(left.length).toBeGreaterThanOrEqual(INTERVIEW.fewest);
        for (const question of left) expect(asked).not.toContain(question.id);
        const both = [...asked, ...left.slice(0, 25).map((question) => question.id)];
        for (const third of topicsOf("captain")) {
          const rest = questionsFor(third, approved, SEASONS, both);
          expect(rest.length).toBeGreaterThanOrEqual(INTERVIEW.fewest);
          for (const question of rest) expect(both).not.toContain(question.id);
        }
      }
    }
    const everything = approved.map((question) => question.id);
    expect(questionsFor("hits", approved, SEASONS, everything).length).toBeGreaterThan(30);
  });
});

describe("the groundsman's lie", () => {
  it("cannot be proved without the right clue", () => {
    const state = boardRight(allClues());
    expect(accusations(state, "key").some((one) => one.proves)).toBe(false);
    for (const { id } of accusations(state, "key")) expect(accuse(state, "key", id).lies.key.points).toBeNull();
  });
  it("is proved by the key book, or by what the curator said, with one proof among four clues", () => {
    const book = findClue(allClues(), "keys");
    const heard = questioned(allClues(), "curator", "cup", 5);
    for (const state of [book, heard, questioned(book, "curator", "cup", 9)]) {
      const clues = accusations(state, "key");
      expect(clues).toHaveLength(4);
      expect(clues.filter((one) => one.proves)).toHaveLength(1);
      expect(accuse(state, "key", clues.find((one) => one.proves)!.id).lies.key.points).toBe(LIES.key.points);
    }
    expect(accusations(questioned(allClues(), "curator", "cup", 4), "key").some((one) => one.proves)).toBe(false);
  });
  it("pays less for each wrong clue, but always something, and only once", () => {
    let state = findClue(allClues(), "keys");
    for (const { id, proves } of accusations(state, "key")) if (!proves) state = accuse(state, "key", id);
    expect(state.lies.key.misses).toHaveLength(3);
    state = accuse(state, "key", "keys");
    expect(state.lies.key.points).toBe(RULES.lieLeast);
    expect(accuse(state, "key", "keys")).toBe(state);
  });
});

describe("the captain's lies", () => {
  const dressed = (state = allClues()) => AREAS.dressing.clues.reduce(findClue, state);
  it("have a line, an answer when he is caught, and a clue of their own in the dressing room", () => {
    expect(CLAIMS).toEqual(liesOf("captain"));
    for (const lie of CLAIMS) for (const id of [`captain-${lie}`, `captain-${lie}-caught`]) expect(LINES[id]!.who).toBe("captain");
    expect(CLAIMS.flatMap((lie) => LIES[lie].proofs).sort()).toEqual([...AREAS.dressing.clues].sort());
  });
  it("are each proved by one clue among four, and cannot be proved without it", () => {
    for (const lie of CLAIMS) {
      expect(accusations(allClues(), lie).some((one) => one.proves)).toBe(false);
      const clues = accusations(dressed(), lie);
      expect(clues).toHaveLength(4);
      expect(clues.filter((one) => one.proves).map((one) => one.id)).toEqual(LIES[lie].proofs);
    }
  });
  it("never offer a clue as wrong when it could be right", () => {
    const everything = questioned(boardRight(dressed(allClues("tunnel"))), "curator", "cup", 10);
    const offered = (lie: LieId) => accusations(everything, lie).filter((one) => !one.proves).map((one) => one.id);
    for (const id of ["boots", "prints", "bin"]) for (const lie of ["room", "fit"] as const) expect(offered(lie)).not.toContain(id);
    expect(offered("alone")).not.toContain("board");
  });
  it("can be caught one by one, for evidence and time", () => {
    let state = dressed();
    const before = evidence(state);
    state = accuse(state, "fit", "locker");
    expect(state.lies.fit).toEqual({ misses: ["locker"], points: null });
    state = accuse(accuse(state, "fit", "ice"), "alone", "bin");
    expect(evidence(state) - before).toBe(1 + 2);
    expect(caughtSeconds(state, "captain")).toBe(10);
    expect(caughtSeconds(state, "groundsman")).toBe(0);
    expect(state.lies.room.points).toBeNull();
  });
});

describe("the commentator's lie", () => {
  it("is proved by his script and nothing else, and lets one wrong call go", () => {
    expect(accusations(allClues(), "news").some((one) => one.proves)).toBe(false);
    const state = findClue(allClues(), "script");
    const clues = accusations(state, "news");
    expect(clues).toHaveLength(4);
    expect(clues.filter((one) => one.proves).map((one) => one.id)).toEqual(["script"]);
    expect(spareCalls(state, "commentator")).toBe(0);
    const caught = accuse(state, "news", "script");
    expect(spareCalls(caught, "commentator")).toBe(1);
    expect(evidence(caught) - evidence(state)).toBe(LIES.news.points);
  });
});

describe("the owner's lie", () => {
  it("is proved by the straw and nothing else, and lets one wrong name go", () => {
    const before = ["bills", "brochure"].reduce((state, id) => findClue(state, id as ClueId), allClues("dressing"));
    expect(accusations(before, "empty").some((one) => one.proves)).toBe(false);
    const state = findClue(before, "straw");
    const clues = accusations(state, "empty");
    expect(clues).toHaveLength(4);
    expect(clues.filter((one) => one.proves).map((one) => one.id)).toEqual(["straw"]);
    const caught = accuse(state, "empty", "straw");
    expect([spareCalls(state, "owner"), spareCalls(caught, "owner"), spareCalls(caught, "commentator")]).toEqual([0, 1, 0]);
    expect(evidence(caught) - evidence(state)).toBe(LIES.empty.points);
  });
});

describe("the stolen cup", () => {
  it("has exactly one wrong winner on it, whichever season it is", () => {
    for (const season of CUP_SEASONS) {
      const rows = onTheCup(approved, season);
      expect(rows.map((row) => row.season)).toEqual(CUP_SEASONS);
      expect(rows.filter((row) => row.team !== row.right).map((row) => row.season)).toEqual([season]);
      for (const row of rows) expect(approved.find((question) => question.id === `winner-season-${row.season}`)!.answers).toContain(row.right);
    }
  });
  it("costs a little for each season blamed by mistake, but can always be solved, once", () => {
    let state = newCase(() => 0);
    expect(state.cup.season).toBe(CUP_SEASONS[0]);
    for (const season of CUP_SEASONS.slice(1)) state = blame(blame(state, season), season);
    expect(state.cup.misses).toEqual(CUP_SEASONS.slice(1));
    expect(cupWorth(state)).toBe(RULES.cupLeast);
    state = blame(state, CUP_SEASONS[0]!);
    expect(state.cup.points).toBe(RULES.cupLeast);
    expect(blame(state, 12)).toBe(state);
    expect(blame(newCase(() => 0), CUP_SEASONS[0]!).cup.points).toBe(RULES.cupPoints);
  });
});

describe("getting about", () => {
  it("walks to everything without a long way round", () => {
    for (const area of areaIds) {
      const spots = [STARTS[area], ...AREAS[area].places.map((id) => PLACES[id].stand)];
      for (const from of spots) {
        for (const to of spots) {
          let walked = 0;
          let at: { x: number; z: number } = from;
          for (const next of findPath(FLOORS[area], from, to)) {
            walked += Math.hypot(next.x - at.x, next.z - at.z);
            at = next;
          }
          const straight = Math.hypot(from.x - to.x, from.z - to.z);
          expect(walked, `${area}: ${JSON.stringify(from)} to ${JSON.stringify(to)}`).toBeLessThan(straight + 1.3);
        }
      }
    }
  });
  it("goes from the old match balls straight to the curator", () => {
    expect(findPath(FLOORS.museum, PLACES.balls.stand, PLACES.curator.stand)).toHaveLength(1);
  });
  it("leaves out the rooms on the way when the story goes on further away", () => {
    const records = { ...newCase(), finished: true, drawers: { ...openCabinet("names-ipl"), forced: true } };
    for (const area of ["records", "suite", "press", "dressing"] as const) expect(nextStep({ ...records, area })!.far).toBe("museum");
    expect(nextStep({ ...records, area: "tunnel" })!.far).toBeUndefined();
    expect(nextStep({ ...records, area: "museum" })!.place).toBe("shelf");
    expect(RETURNS.museum).toHaveProperty("records");
  });
});

describe("what to do next", () => {
  /** Does what the guide says, and nothing else, until there is nothing left to do. */
  const follow = (start: Case): { state: Case; steps: string[] } => {
    let state = start;
    const steps: string[] = [];
    for (let i = 0; i < 80; i++) {
      const step = nextStep(state);
      if (!step) return { state, steps };
      expect(LINES[step.line]?.who, step.line).toBe("rae");
      expect(placesIn(state, state.area), `${step.place} in ${state.area}`).toContain(step.place);
      steps.push(step.place);
      const { place } = step;
      const lead: Partial<Record<PlaceId, AreaId>> = { back: "museum", exit: "tunnel", down: "tunnel", dressing: "dressing", pitch: "press", leave: "press", stairs: "suite", out: "suite", bookcase: "records" };
      if (place in CLUES) state = findClue(state, place as ClueId);
      else if (SUSPECT_IDS.some((who) => who === place)) state = questioned(state, place as SuspectId, topicsOf(place as SuspectId)[0]!, 0);
      else if (place === "board") state = boardRight(CUP_SEASONS.slice(0, 5).reduce((now, one) => boardWrong(now, `Team ${one}`), state));
      else if (place === "door") {
        expect(doorOpens(state)).toBe(true);
        state = { ...state, finished: true, area: "tunnel" };
      } else if (place === "safe") state = blame(state, state.cup.season);
      else if (place === "cabinet") state = { ...state, drawers: { ...openCabinet("names-ipl"), forced: true } };
      else if (place === "shelf") state = realCupFound(state) ? { ...state, finale: { ...newFinale(), step: "over" } } : { ...state, shelf: lift(lockIn(newShelf("order-ipl"))) };
      else state = { ...state, area: lead[place]! };
    }
    throw new Error(`Went round in circles: ${steps.slice(-6).join(", ")}`);
  };

  it("leads from the first clue to the end, even for somebody who gets everything wrong", () => {
    const { state, steps } = follow(newCase());
    expect(steps[0]).toBe("case");
    expect(state.finale!.step).toBe("over");
    expect(state.clues).toHaveLength(Object.keys(CLUES).length);
    expect(Object.keys(AREAS).length).toBe(6);
  });
  it("finds the way back from every place", () => {
    for (const area of areaIds) for (const to of areaIds) if (area !== to) expect(AREAS[area].places).toContain(wayTo(area, to));
    expect(nextStep({ ...newCase(), finished: true, area: "records" })!.place).toBe("out");
  });
  it("has a recorded line for every score that can be shown", () => {
    for (const lie of Object.keys(LIES) as LieId[]) {
      for (let worth = RULES.lieLeast; worth <= LIES[lie].points; worth++) expect(LINES).toHaveProperty([`worth-${worth}`]);
      expect(LINES).toHaveProperty([LIES[lie].spare ? "bonus-call" : `bonus-${LIES[lie].seconds}`]);
      expect(LINES).toHaveProperty([`note-lie-${lie}`]);
    }
    for (const who of SUSPECT_IDS) {
      for (let right = 0; right <= INTERVIEW.mostAnswers; right++) for (const id of [`right-${right}`, `won-${answerPoints(right)}`]) expect(LINES).toHaveProperty([id]);
      const extra = who === "commentator" || who === "owner" ? 0 : liesOf(who).reduce((sum, id) => sum + (LIES[id].seconds ?? 0), 0);
      const most = Math.max(...areaIds.map((area) => AREAS[area].clues.length));
      for (let clues = 0; clues <= most; clues++) for (let more = 0; more <= extra; more += 5) expect(LINES).toHaveProperty([`time-${seconds(clues, more)}`]);
    }
    for (let n = 1; n <= RULES.boardPoints; n++) for (const kind of ["worth", "still", "won"]) expect(LINES).toHaveProperty([`${kind}-${n}`]);
    for (let n = 1; n <= RULES.doorNeeds; n++) expect(LINES).toHaveProperty([`need-${n}`]);
    for (let n = 0; n <= MOST; n++) expect(LINES).toHaveProperty([`total-${n}`]);
    for (const id of [...Object.keys(CLUES), "copy", "debts", "sale", "borrowed", "board"]) expect(NOTES, id).toHaveProperty([proofNote(id)]);
  });
  it("reads every note with the words that are in the notebook", () => {
    for (const who of SUSPECT_IDS) for (const { after, note } of SUSPECTS[who].secrets) expect(LINES[`note-${who}-${after}`]!.text).toBe(note);
    const everything = { ...newCase(), clues: Object.keys(CLUES) as ClueId[], board: 4, curator: { topic: topicsOf("curator")[0]!, right: 10 } };
    for (const lie of Object.keys(LIES) as LieId[]) for (const { id, note } of accusations(everything, lie)) expect(LINES[proofNote(id)]!.text).toBe(note);
    const owner = { ...everything, cup: { ...everything.cup, points: 2 }, owner: { topic: topicsOf("owner")[0]!, right: 10 } };
    for (const [id, note] of Object.entries(endProofs(owner))) expect(LINES[proofNote(id)]!.text).toBe(note);
  });
});

describe("the voices", () => {
  const packed = packs(approved) as Record<string, object>;
  it("say everything a suspect can admit or answer", () => {
    for (const who of SUSPECT_IDS) {
      const { secrets, yes, no } = SUSPECTS[who];
      const ids = [...secrets.map((secret) => `secret-${secret.after}`), ...yes.map((_, i) => `yes-${i}`), ...no.map((_, i) => `no-${i}`), "nothing", "caught"];
      for (const id of ids) if (who !== "curator" || !["nothing", "caught"].includes(id)) expect(LINES[`${who}-${id}`]?.who, `${who}-${id}`).toBe(who);
    }
  });
  it("open and close the story with a wide and a tall picture for every scene, each with its depth", () => {
    const pictures = Object.keys(import.meta.glob("./files/film/*.jpg")).map((path) => path.slice(13, -4));
    const wanted = [...FILM_SCENES, "buyer", "accused", "caught", "free", "final"].flatMap((scene) => ["wide", "tall"].flatMap((shape) => [`${scene}-${shape}`, `${scene}-${shape}-depth`]));
    expect(pictures.sort()).toEqual(wanted.sort());
    for (const scene of FILM_SCENES) expect(LINES[`film-${scene}`]?.who).toBe("rae");
  });
  const files = import.meta.glob<Record<string, { text: string; sound: string }>>("./voice/*.json", { eager: true, import: "default" });
  const recorded = Object.fromEntries(Object.entries(files).map(([path, pack]) => [path.slice(8, -5), pack])) as Record<PackId, Record<string, { text: string; sound: string }>>;
  it("have no recordings left over", () => expect(Object.keys(recorded).sort()).toEqual(Object.keys(packs(approved)).sort()));
  it("are looked for in the file they are kept in", () => {
    for (const [pack, lines] of Object.entries(packs(approved))) for (const id of Object.keys(lines)) expect(Object.keys(packed[packOf(id)]!), `${id} in ${pack}`).toContain(id);
  });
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
    state = questioned(accuse(findClue({ ...state, area: "tunnel", finished: true }, "keys"), "key", "keys"), "groundsman", "finals", 6);
    expect(readCase(JSON.stringify(state))).toEqual(state);
    state = questioned(accuse(findClue({ ...state, area: "dressing" }, "bin"), "alone", "bin"), "captain", "runs", 7);
    expect(readCase(JSON.stringify(state))).toEqual(state);
    state = questioned(accuse(findClue({ ...state, area: "press" }, "script"), "news", "script"), "commentator", "legends", 8);
    expect(readCase(JSON.stringify(state))).toEqual(state);
    state = blame(blame(questioned(accuse(findClue({ ...state, area: "suite" }, "straw"), "empty", "straw"), "owner", "safe-india", 6), 19), 12);
    expect(readCase(JSON.stringify(state))).toEqual(state);
    state = { ...findClue(blame({ ...state, area: "records" }, state.cup.season), "ledger"), drawers: { list: "tests-100", named: ["Joe Root"], hinted: ["Steve Waugh"], forced: true } };
    expect(readCase(JSON.stringify(state))).toEqual(state);
    state = { ...state, area: "museum", shelf: lift(lockIn(newShelf("order-tests"))) };
    expect(readCase(JSON.stringify(state))).toEqual(state);
  });
  it("still opens if it was saved before any of the suspects came", () => {
    const { curator, groundsman, captain, commentator, owner, cup, drawers, shelf, lies, area, asked, ...old } = findClue(newCase(), "case");
    const now = { ...old, curator, groundsman, captain, commentator, owner, cup: { ...cup, season: expect.any(Number) }, drawers, shelf, lies, area, asked };
    expect(CUP_SEASONS).toContain(readCase(JSON.stringify(old))!.cup.season);
    expect(readCase(JSON.stringify(old))).toEqual(now);
    expect(readCase(JSON.stringify({ ...old, curator: { topic: "cup", right: 5 } }))).toEqual({ ...now, curator: { topic: "cup", right: 5 } });
  });
  it("keeps the groundsman's lie from before the captain came", () => {
    const { captain, lies, ...old } = { ...newCase(), area: "tunnel" as const, finished: true };
    const now = readCase(JSON.stringify({ ...old, lie: { misses: ["boots"], points: 3 } }))!;
    expect(now.lies.key).toEqual({ misses: ["boots"], points: 3 });
    expect(now.lies.room).toEqual(lies.room);
    expect(now.area).toBe("tunnel");
  });
  it("only starts in the owner's suite if the commentator has talked", () => {
    const inside = { ...newCase(), area: "suite" as const, finished: true };
    expect(suiteOpens(inside)).toBe(false);
    expect(readCase(JSON.stringify(inside))!.area).toBe("museum");
    expect(readCase(JSON.stringify(questioned(inside, "commentator", "ipl", 0)))!.area).toBe("suite");
  });
  it("only starts in the records room if the cup has turned out to be a copy", () => {
    const inside = { ...newCase(), area: "records" as const, finished: true };
    expect(recordsOpen(inside)).toBe(false);
    expect(readCase(JSON.stringify(inside))!.area).toBe("museum");
    expect(readCase(JSON.stringify(blame(inside, inside.cup.season)))!.area).toBe("records");
  });
  it("only points out the old cups once the slip has been found", () => {
    const before = newCase();
    expect(placesIn(before, "museum")).not.toContain("shelf");
    const after = { ...before, drawers: { ...openCabinet("names-ipl"), forced: true } };
    expect(placesIn(after, "museum")).toContain("shelf");
    expect(placesIn(after, "tunnel")).toEqual(AREAS.tunnel.places);
    expect(realCupFound({ ...after, shelf: lockIn(newShelf("order-ipl")) })).toBe(false);
    expect(realCupFound({ ...after, shelf: lift(lockIn(newShelf("order-ipl"))) })).toBe(true);
  });
  it("only starts in the dressing room if the groundsman has talked", () => {
    const inside = { ...newCase(), area: "dressing" as const, finished: true };
    expect(dressingOpens(inside)).toBe(false);
    expect(readCase(JSON.stringify(inside))!.area).toBe("museum");
    expect(readCase(JSON.stringify(questioned(inside, "groundsman", "hits", 0)))!.area).toBe("dressing");
  });
  it("only starts in the press box if the captain has talked", () => {
    const inside = { ...newCase(), area: "press" as const, finished: true };
    expect(pressOpens(inside)).toBe(false);
    expect(readCase(JSON.stringify(inside))!.area).toBe("museum");
    expect(readCase(JSON.stringify(questioned(inside, "captain", "runs", 0)))!.area).toBe("press");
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
      const stops = [STARTS[area], ...Object.values(RETURNS[area] ?? {}), ...AREAS[area].places.map((id) => PLACES[id].stand)].map(({ x, z }) => ({ x, z }));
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
