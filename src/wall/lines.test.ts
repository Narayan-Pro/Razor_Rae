import { expect, it } from "vitest";
import { allLines } from "./lines";

it("has a recording of every line the commentator says, and no others", () => {
  const recorded = Object.keys(import.meta.glob("./voice/*.mp3")).map((path) => path.slice("./voice/".length, -".mp3".length));
  expect(recorded.sort()).toEqual(Object.keys(allLines()).sort());
});
