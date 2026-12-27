import { describe, expect, it } from "vitest";
import { askSkip, CABINET, drawerPoints, factAbout, forceOpen, isOpen, known, listOf, nameOne, openCabinet, readDrawers, RECORD_TOPICS, RECORDS_IDS, topicOf, type Drawers } from "./records";

const lists = RECORDS_IDS.flatMap((id) => [...RECORD_TOPICS[id].lists]);
const start = (list: string): Drawers => ({ list, named: [], hinted: [], forced: false });
const names = (drawers: Drawers, typed: string[]) => typed.reduce((now, name) => nameOne(now, name).drawers, drawers);
const players = (list: string) => listOf(list).players.map(({ name }) => name);

describe("the cabinet in the records room", () => {
  it("uses approved lists with more names than there are drawers, and something to say for every hint", () => {
    for (const list of lists) {
      expect(players(list).length).toBeGreaterThan(CABINET.drawers * 1.5);
      expect(known(list).length).toBeGreaterThanOrEqual(8);
      for (const name of known(list)) expect(factAbout(name).length).toBeGreaterThan(10);
    }
  });
  it("offers both lists of a topic", () => {
    for (const id of RECORDS_IDS) {
      expect([0, 0.99].map((at) => openCabinet(id, () => at).list)).toEqual(RECORD_TOPICS[id].lists);
      for (const list of RECORD_TOPICS[id].lists) expect(topicOf(list)).toBe(id);
    }
  });
  it("opens with any ten names from the list, for ten evidence", () => {
    for (const list of lists) {
      for (const ten of [players(list).slice(0, 10), players(list).slice(-10)]) {
        const nine = names(start(list), ten.slice(0, 9));
        expect(isOpen(nine)).toBe(false);
        const all = names(nine, ten.slice(9));
        expect(all.named).toEqual(ten);
        expect(isOpen(all)).toBe(true);
        expect(drawerPoints(all)).toBe(10);
        expect(nameOne(all, players(list)[10]!).drawers).toBe(all);
      }
    }
  });
  it("takes nothing away for wrong names, however many there are", () => {
    const some = names(start("odis-300"), ["Sachin Tendulkar", "Wasim Akram"]);
    let now = some;
    for (let i = 0; i < 50; i++) {
      const { drawers, verdict } = nameOne(now, "Roger Federer");
      expect(verdict).toBe("wrong");
      now = drawers;
    }
    expect(now).toEqual(some);
    expect(nameOne(now, "Sachin Tendulkar").verdict).toBe("already");
  });
  it("pays nothing for a name that Skip helped with, but its drawer still opens", () => {
    const helped = askSkip(start("tests-100"));
    const after = names(helped, [helped.hinted[0]!, "Joe Root", "Nathan Lyon"]);
    expect(after.named).toHaveLength(3);
    expect(drawerPoints(after)).toBe(after.named.filter((name) => name !== helped.hinted[0]).length);
  });
  it("runs out of hints without repeating one", () => {
    let now = start("ipl-season-wickets-25");
    for (let i = 0; i < 30; i++) now = askSkip(now);
    expect(now.hinted).toEqual(known(now.list));
  });
  it("always ends with the last drawer open, even with no names at all", () => {
    const none = forceOpen(start("ipl-trophies-3"));
    expect(isOpen(none)).toBe(true);
    expect(drawerPoints(none)).toBe(0);
  });
  it("comes back from a saved game, without anything that is not on the list", () => {
    const some = askSkip(names(start("tests-100"), ["Joe Root"]));
    expect(readDrawers(JSON.parse(JSON.stringify(some)))).toEqual(some);
    expect(readDrawers({ ...some, named: ["Joe Root", "Joe Root", "Nobody"] })!.named).toEqual(["Joe Root"]);
    for (const bad of [null, undefined, {}, { list: "nothing" }]) expect(readDrawers(bad)).toBeNull();
  });
});
