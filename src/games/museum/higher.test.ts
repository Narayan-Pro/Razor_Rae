import { describe, expect, it } from "vitest";
import { callsMade, cards, HIGHER, isDone, makeCall, newGame, nextPlayer, NUMBERS, numberLines, rightCalls, winner, type Game, type NumbersId, type StatId } from "./higher";

const topics = Object.keys(NUMBERS) as NumbersId[];
/** The same "random" numbers every time, so that a failure can be repeated. */
function dice(seed: number) {
  let at = seed + 1;
  return () => (at = (at * 16807) % 2147483647) / 2147483647;
}
const truth = (game: Game) => (game.next.value > game.left.value ? "higher" : "lower");
const lie = (game: Game) => (truth(game) === "higher" ? "lower" : "higher");
const everyGame = (run: (topic: NumbersId, random: () => number) => void) => {
  for (const topic of topics) for (let seed = 1; seed <= 200; seed++) run(topic, dice(seed * 7919));
};

describe("the numbers", () => {
  it("are exact totals from the approved lists, with enough players in each", () => {
    for (const stat of Object.values(NUMBERS).flat() as StatId[]) {
      const list = cards(stat);
      expect(list.length).toBeGreaterThanOrEqual(9);
      for (const { value } of list) expect(Number.isInteger(value) && value > 0).toBe(true);
    }
    expect(cards("ipl-runs-5000")[0]).toMatchObject({ name: "Virat Kohli", value: 9336 });
  });
  it("leave out a total that is only a rough number", () => {
    expect(cards("odi-runs-10000").map((card) => card.name)).not.toContain("Rohit Sharma");
  });
  it("have a spoken line for every player who can come up", () => {
    for (const topic of topics) {
      const lines = Object.entries(numberLines(topic));
      expect(new Set(lines.map(([id]) => id)).size).toBe(lines.length);
      for (const stat of NUMBERS[topic]) expect(lines.filter(([id]) => id.startsWith(`tell-${stat}-`))).toHaveLength(cards(stat).length);
    }
  });
});

describe("higher or lower", () => {
  it("always lasts ten calls, with nobody twice in a list and no totals too close to call", () => {
    everyGame((topic, random) => {
      let game = newGame(topic, 0, random);
      while (!isDone(game)) {
        const { left, next } = game;
        expect(left.stat).toBe(next.stat);
        expect(NUMBERS[topic]).toContain(left.stat);
        expect(Math.abs(left.value - next.value) / Math.max(left.value, next.value)).toBeGreaterThanOrEqual(HIGHER.gap);
        expect(new Set(game.used).size).toBe(game.used.length);
        game = nextPlayer(makeCall(game, random() < 0.5 ? "higher" : "lower"), random);
      }
      expect(callsMade(game)).toBe(HIGHER.calls);
    });
  });
  it("keeps the player with the higher total, and retires them after three wins in a row", () => {
    let retired = 0;
    everyGame((topic, random) => {
      let game = newGame(topic, 0, random);
      while (!isDone(game)) {
        const called = makeCall(game, "higher");
        const { card, wins, retires } = winner(called);
        expect(card.value).toBe(Math.max(game.left.value, game.next.value));
        expect(wins).toBeLessThanOrEqual(HIGHER.retiresAfter);
        const then = nextPlayer(called, random);
        if (!isDone(called) && retires) {
          retired++;
          expect(then.left).not.toEqual(card);
          expect(then.left.stat).not.toBe(card.stat);
          expect(then.wins).toBe(0);
        } else if (!isDone(called) && then.wins > 0) expect(then.left).toEqual(card);
        game = then;
      }
    });
    expect(retired).toBeGreaterThan(100);
  });
  it("does not make one call the safe one", () => {
    let [higher, all] = [0, 0];
    everyGame((topic, random) => {
      let game = newGame(topic, 0, random);
      while (!isDone(game)) {
        all++;
        if (truth(game) === "higher") higher++;
        game = nextPlayer(makeCall(game, "higher"), random);
      }
    });
    expect(higher / all).toBeGreaterThan(0.35);
    expect(higher / all).toBeLessThan(0.65);
  });
  it("pays for right calls, and a wrong one only loses its point", () => {
    let game = newGame("ipl", 0, dice(5));
    for (let i = 0; !isDone(game); i++) game = nextPlayer(makeCall(game, i < 4 ? lie(game) : truth(game)), dice(i));
    expect(rightCalls(game)).toBe(6);
    expect(callsMade(game)).toBe(10);
  });
  it("lets one wrong call go for catching his lie", () => {
    let game = newGame("takers", 1, dice(9));
    for (let i = 0; !isDone(game); i++) game = nextPlayer(makeCall(game, i < 2 ? lie(game) : truth(game)), dice(i));
    expect(game.turns).toHaveLength(11);
    expect(game.turns.map((turn) => turn.forgiven).filter(Boolean)).toHaveLength(1);
    expect(rightCalls(game)).toBe(9);
  });
  it("takes one call for each player", () => {
    const game = newGame("legends", 0, dice(3));
    const once = makeCall(game, truth(game));
    expect(makeCall(once, lie(game))).toBe(once);
    expect(nextPlayer(game)).toBe(game);
  });
});
