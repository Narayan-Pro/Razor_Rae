import { describe, expect, it } from "vitest";
import { inOrder, shelfFor } from "../museum/order";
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
