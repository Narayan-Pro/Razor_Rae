import { describe, expect, it, vi } from "vitest";
import { addRound, dayNumber, isDone, MOST, nextStreak, readToday, seeded, shareText, sum, takeTurns } from "./day";

describe("Today's five", () => {
  it("goes up by one at the player's midnight, whatever the time of day", () => {
    const evening = dayNumber(new Date(2026, 11, 31, 23, 59));
    expect(dayNumber(new Date(2026, 11, 31, 0, 1))).toBe(evening);
    expect(dayNumber(new Date(2027, 0, 1, 0, 0))).toBe(evening + 1);
  });

  it("gives everybody the same numbers, and other days other numbers", () => {
    const draw = (seed: number) => Array.from({ length: 200 }, seeded(seed));
    expect(draw(7)).toEqual(draw(7));
    expect(draw(7)).not.toEqual(draw(8));
    expect(draw(7).every((one) => one >= 0 && one < 1)).toBe(true);
    const mean = draw(7).reduce((all, one) => all + one) / 200;
    expect(mean).toBeGreaterThan(0.4);
    expect(mean).toBeLessThan(0.6);
  });

  it("uses every list once before one comes back", () => {
    const lists = ["a", "b", "c", "d", "e", "f"];
    const days = lists.map((_, day) => takeTurns(lists, 20_000 + day));
    expect(new Set(days).size).toBe(lists.length);
  });

  it("starts again on a new day, and when what was kept is broken", () => {
    expect(readToday(10, { day: 10, points: [3, 5] }).points).toEqual([3, 5, null, null, null]);
    expect(readToday(10, { day: 10, points: [null, 5, null, 0, null] }).points).toEqual([null, 5, null, 0, null]);
    for (const saved of [null, "x", { day: 9, points: [3] }, { day: 10, points: [6] }, { day: 10, points: "33" }, { day: 10, points: [1, 1, 1, 1, 1, 1] }]) {
      expect(readToday(10, saved)).toEqual({ day: 10, points: [null, null, null, null, null], parts: [null, null, null, null, null] });
    }
  });

  it("takes the games in any order, and each one once", () => {
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });
    let today = readToday(10, null);
    for (const game of [3, 0, 4, 2]) today = addRound(today, game, game);
    expect(isDone(today)).toBe(false);
    expect(addRound(today, 3, 5)).toBe(today);
    today = addRound(today, 1, 5);
    expect(today.points).toEqual([0, 5, 2, 3, 4]);
    expect([isDone(today), sum(today)]).toEqual([true, 14]);
    vi.unstubAllGlobals();
  });

  it("counts days in a row, and the same day only once", () => {
    const one = nextStreak(null, 10);
    expect(one).toEqual({ last: 10, days: 1 });
    expect(nextStreak(one, 10)).toEqual(one);
    expect(nextStreak(one, 11)).toEqual({ last: 11, days: 2 });
    expect(nextStreak(one, 12)).toEqual({ last: 12, days: 1 });
  });

  it("shares the score without giving anything away", () => {
    const today = { day: dayNumber(new Date(2026, 11, 30)), points: [2, 1, 5, 5, 0], parts: [] };
    expect(isDone(today)).toBe(true);
    expect(sum(today)).toBe(13);
    expect(shareText("Game", today, "https://example.com/")).toBe(`Game, 30 December: 13/${MOST}\n🟧🟥🟩🟩🟥\nhttps://example.com/`);
  });
});
