import { expect, it } from "vitest";
import { pickFresh } from "./pick";

it("gives lists the player has not seen, then the oldest one", () => {
  const lists = [{ id: "a" }, { id: "b" }, { id: "c" }];
  expect(pickFresh(lists, ["a", "c"]).id).toBe("b");
  expect(pickFresh(lists, ["b", "a", "c"]).id).toBe("b");
});
