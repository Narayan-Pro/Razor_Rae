import { describe, expect, it } from "vitest";
import approved from "../quiz/questions.json";
import type { Question } from "../quiz/engine";
import { DENIALS, DENIED, endingFor, FINALE, FINALE_MOST, finalePoints, goOn, GUILTY, newFinale, pick, proofsFor, readFinale, stepWorth, TESTS, untilBetter, type EndProof, type Finale } from "./finale";
import { SUSPECT_IDS } from "./interview";
import { AFTER, afterLine, ENDINGS, LINES } from "./lines";
import { CLUES, CUP_SEASONS, endProofs, findClue, MOST, newCase, questioned, realWinners, type ClueId } from "./plot";

const at = (step: Finale["step"]): Finale => ({ ...newFinale(), step });
const everything = [...Object.keys(CLUES), "debts", "sale", "copy"] as EndProof[];

describe("the last scene", () => {
  it("goes from the buyer to the end, and pays for every part once", () => {
    let finale = goOn(newFinale());
    for (const test of TESTS) {
      expect(finale.step).toBe(test);
      finale = pick(finale, "right", true);
    }
    expect(finale.step).toBe("over");
    expect(finalePoints(finale)).toBe(FINALE_MOST);
    expect(goOn(finale)).toBe(finale);
    expect(pick(finale, "again", true)).toBe(finale);
  });
  it("answers a wrong pick, takes a little off, and never stops the story", () => {
    let finale = at("who");
    for (const who of SUSPECT_IDS) if (who !== GUILTY) finale = pick(finale, who, false);
    expect(finale.step).toBe("who");
    expect(finale.misses).toHaveLength(4);
    expect(pick(finale, "curator", false)).toBe(finale);
    expect(stepWorth(finale)).toBe(FINALE.who.least);
    finale = pick(finale, GUILTY, true);
    expect([finale.step, finale.misses, finale.points.who]).toEqual(["rich", [], FINALE.who.least]);
  });
  it("has one proof for each denial among up to four notes, and never one that could also be right", () => {
    for (const denial of DENIALS) {
      const { proofs, others } = DENIED[denial];
      for (const id of others) expect(proofs).not.toContain(id);
      const notes = proofsFor(denial, everything);
      expect(notes).toHaveLength(4);
      expect(notes.filter((one) => one.proves)).toHaveLength(1);
      for (const id of proofs) expect(proofsFor(denial, [id])).toEqual([{ id, proves: true }]);
      expect(proofsFor(denial, others)).toEqual([]);
    }
  });
  it("can go on past a denial that Rae never found the proof of, for nothing", () => {
    const finale = goOn(at("rich"));
    expect([finale.step, finalePoints(finale)]).toEqual(["sold", 0]);
  });
  it("reads what Rae can hold up from the notebook", () => {
    const bare = { ...newCase(), cup: { season: 14, misses: [], points: 6 } };
    expect(Object.keys(endProofs(bare))).toEqual(["copy"]);
    expect(Object.keys(endProofs(questioned(bare, "owner", "safe-ipl", 4))).sort()).toEqual(["copy", "debts"]);
    expect(Object.keys(endProofs(questioned(findClue(bare, "bills" as ClueId), "owner", "safe-ipl", 5))).sort()).toEqual(["bills", "copy", "debts", "sale"]);
  });
  it("offers four teams for the last question, with the wrong one from the copy among them", () => {
    for (const season of CUP_SEASONS) {
      const teams = realWinners(approved as Question[], season);
      expect(new Set(teams.map(({ team }) => team)).size).toBe(4);
      const right = teams.filter((one) => one.right);
      expect(right).toHaveLength(1);
      expect((approved as Question[]).find((question) => question.id === `winner-season-${season}`)!.answers).toContain(right[0]!.team);
    }
  });
  it("is kept, and a damaged one starts again", () => {
    const finale = pick(pick(at("who"), "captain", false), GUILTY, true);
    expect(readFinale(JSON.parse(JSON.stringify(finale)))).toEqual(finale);
    for (const bad of [null, undefined, {}, { ...finale, step: "nowhere" }]) expect(readFinale(bad as Finale)).toBeNull();
    expect(readFinale({ ...finale, points: { who: 99 } })!.points).toEqual({});
  });
});

describe("the endings", () => {
  it("depend on the share of the evidence", () => {
    expect([0, 0.39, 0.4, 0.69, 0.7, 1].map((share) => endingFor(share * 100, 100))).toEqual(["weak", "weak", "solid", "solid", "strong", "strong"]);
    for (let evidence = 0; evidence <= MOST; evidence++) {
      const more = untilBetter(evidence, MOST);
      if (more === null) expect(endingFor(evidence, MOST)).toBe("strong");
      else {
        expect(endingFor(evidence + more, MOST)).not.toBe(endingFor(evidence, MOST));
        expect(endingFor(evidence + more - 1, MOST)).toBe(endingFor(evidence, MOST));
      }
    }
  });
  it("have a line for every picture, every answer and everybody", () => {
    for (const { scenes } of Object.values(ENDINGS)) for (const { line } of scenes) expect(LINES[line]!.who).toBe("rae");
    for (const who of SUSPECT_IDS) expect(LINES[`end-who-${who}`]!.who).toBe(who);
    for (const denial of DENIALS) for (const [id, who] of [[`end-${denial}`, "owner"], [`end-${denial}-ask`, "rae"], [`end-${denial}-caught`, "owner"]] as const) expect(LINES[id]!.who).toBe(who);
    for (const ending of ["weak", "solid", "strong"] as const) for (const who of [...AFTER, GUILTY]) expect(LINES[afterLine(who, ending)]).toBeDefined();
  });
});
