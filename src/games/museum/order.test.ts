import { describe, expect, it } from "vitest";
import approved from "../name-them-all/conditions.json";
import { askTotal, cardLine, inOrder, lift, lockIn, moveCard, newShelf, ORDER, ORDER_IDS, ORDER_TOPICS, orderLines, orderTopic, PAIRS, pairsRight, pool, readShelf, totalLine, valueOf, type OrderId, type OrderStat, type Shelf } from "./order";

/** The same "random" numbers every time, so that a failure can be repeated. */
function dice(seed: number) {
  let at = seed + 1;
  return () => (at = (at * 16807) % 2147483647) / 2147483647;
}
const stats = ORDER_IDS.flatMap((id) => [...ORDER_TOPICS[id].stats]) as OrderStat[];
const everyShelf = (run: (shelf: Shelf, topic: OrderId) => void) => {
  for (const topic of ORDER_IDS) for (let seed = 1; seed <= 300; seed++) run(newShelf(topic, dice(seed * 7919)), topic);
};

describe("the totals", () => {
  it("are exact, with nobody twice and enough players to change the five", () => {
    for (const stat of stats) {
      const players = pool(stat);
      expect(players.length).toBeGreaterThanOrEqual(7);
      expect(new Set(players.map(({ name }) => name)).size).toBe(players.length);
      for (const { value } of players) expect(Number.isInteger(value) && value > 0).toBe(true);
    }
  });
  it("agree with the approved lists about how many IPL runs there can be", () => {
    const runs = approved.find((one) => one.id === "ipl-runs-5000")!.players;
    for (const { name, value } of pool("ipl-runs-csk")) {
      const all = runs.find((player) => player.name === name);
      if (all) expect(value).toBeLessThanOrEqual(Number(all.stat.replace(/\D/g, "")));
    }
  });
  it("leave out Test players whose totals are still growing", () => {
    for (const stat of ["test-runs-10000", "test-wickets-500", "test-catches"] as const) {
      const names = pool(stat).map(({ name }) => name);
      for (const name of ["Joe Root", "Steve Smith", "Nathan Lyon"]) expect(names).not.toContain(name);
    }
  });
});

describe("arrange in order", () => {
  it("brings out five different players, never too close to call and never nearly done", () => {
    const seen = new Set<string>();
    everyShelf((shelf, topic) => {
      seen.add(shelf.stat);
      expect(orderTopic(shelf.stat)).toBe(topic);
      expect(new Set(shelf.names).size).toBe(5);
      const values = inOrder(shelf).map((name) => valueOf(shelf.stat, name));
      values.slice(1).forEach((value, i) => expect((value - values[i]!) / value).toBeGreaterThanOrEqual(ORDER.gap));
      expect(pairsRight(shelf.stat, shelf.names)).toBeLessThanOrEqual(ORDER.headStart);
    });
    expect([...seen].sort()).toEqual([...stats].sort());
  });
  it("pays one for every pair, up to ten", () => {
    everyShelf((shelf) => {
      const right = inOrder(shelf);
      expect(PAIRS).toBe(10);
      expect(lockIn({ ...shelf, names: right }).points).toBe(10);
      expect(lockIn({ ...shelf, names: [...right].reverse() }).points).toBe(0);
      // Two neighbours the wrong way round spoil one pair.
      expect(lockIn({ ...shelf, names: [right[1]!, right[0]!, ...right.slice(2)] }).points).toBe(9);
    });
  });
  it("moves one card and keeps the rest in line", () => {
    const shelf = { ...newShelf("order-ipl", dice(4)), names: ["a", "b", "c", "d", "e"] };
    expect(moveCard(shelf, "a", 3).names).toEqual(["b", "c", "d", "a", "e"]);
    expect(moveCard(shelf, "e", 0).names).toEqual(["e", "a", "b", "c", "d"]);
    expect(moveCard(shelf, "e", 9)).toBe(shelf);
    expect(moveCard({ ...shelf, points: 4 }, "a", 3).names).toEqual(shelf.names);
  });
  it("gives one total for one evidence, and never goes below nothing", () => {
    const shelf = newShelf("order-tests", dice(8));
    const helped = askTotal(shelf);
    expect(helped.hinted).toBe(inOrder(shelf)[2]);
    expect(askTotal(helped)).toBe(helped);
    expect(lockIn({ ...helped, names: inOrder(helped) }).points).toBe(9);
    expect(lockIn({ ...helped, names: inOrder(helped).reverse() }).points).toBe(0);
  });
  it("counts the first answer only, and lifts the cups after it", () => {
    const shelf = newShelf("order-runs", dice(2));
    expect(lift(shelf)).toBe(shelf);
    const done = lockIn(shelf);
    expect(lockIn(done)).toBe(done);
    expect(lift(done).lifted).toBe(true);
  });
  it("is kept, and a damaged one starts again", () => {
    const shelf = askTotal(newShelf("order-tests", dice(5)));
    for (const one of [shelf, lockIn(shelf), lift(lockIn(shelf))]) expect(readShelf(JSON.parse(JSON.stringify(one)))).toEqual(one);
    for (const bad of [null, undefined, {}, { ...shelf, stat: "toString" }, { ...shelf, names: shelf.names.slice(1) }, { ...shelf, names: ["x", ...shelf.names.slice(1)] }]) expect(readShelf(bad as Shelf)).toBeNull();
    expect(readShelf({ ...shelf, lifted: true })!.lifted).toBe(false);
  });
  it("has something to say for every card and total", () => {
    for (const topic of ORDER_IDS) {
      const lines = orderLines(topic);
      for (const stat of ORDER_TOPICS[topic].stats) for (const { name } of pool(stat)) for (const id of [cardLine(topic, name), totalLine(stat, name)]) expect(lines[id]).toContain(name);
    }
  });
});
