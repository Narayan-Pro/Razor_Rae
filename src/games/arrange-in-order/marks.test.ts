import { describe, expect, it } from "vitest";
import { LEVELS } from "../../wall/levels";
import { inOrder, orderStat, shelfFor, valueOf } from "../museum/order";
import { LISTS } from "./lists";
import { MOST_POINTS, SPOT_POINTS, spotsRight } from "./marks";

describe("Arrange in Order marks", () => {
  const shelf = shelfFor("ipl-sixes-200");
  const right = inOrder(shelf);

  it("gives 10 when every player is in the right spot", () => {
    expect(spotsRight({ ...shelf, names: right }) * SPOT_POINTS).toBe(10);
    expect(MOST_POINTS).toBe(10);
  });

  it("gives 2 for each right spot and nothing for a wrong one", () => {
    const swapped = [right[1]!, right[0]!, ...right.slice(2)];
    expect(spotsRight({ ...shelf, names: swapped }) * SPOT_POINTS).toBe(6);
    // Everybody one place along: all wrong, and still not below zero.
    expect(spotsRight({ ...shelf, names: [...right.slice(1), right[0]!] }) * SPOT_POINTS).toBe(0);
  });
});

describe("Arrange in Order levels", () => {
  it("always find five different players, as far apart as the level says", () => {
    for (const { id } of LEVELS) {
      for (const stat of LISTS[id].stats) {
        expect(orderStat(stat)).toMatch(/^[A-Z]/);
        for (let i = 0; i < 60; i++) {
          const shelf = shelfFor(stat, undefined, LISTS[id].spread);
          const totals = inOrder(shelf).map((name) => valueOf(stat, name));
          expect([id, stat, new Set(shelf.names).size]).toEqual([id, stat, 5]);
          for (let j = 1; j < 5; j++) expect((totals[j]! - totals[j - 1]!) / totals[j]!, `${id} ${stat}`).toBeGreaterThan(LISTS[id].spread.gap * 0.7);
        }
      }
    }
  });
});
