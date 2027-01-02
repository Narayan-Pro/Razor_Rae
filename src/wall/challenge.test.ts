import { describe, expect, it } from "vitest";
import { pack as packOrder, startDuel as orderDuel } from "../games/arrange-in-order/duel";
import { LISTS as ORDERS } from "../games/arrange-in-order/lists";
import { pack as packHigher, startDuel as higherDuel } from "../games/higher-or-lower/duel";
import { call, goOn, isOver, startRun, type Run } from "../games/higher-or-lower/engine";
import { inOrder, shelfFor } from "../games/museum/order";
import { pack as packNames } from "../games/name-them-all/duel";
import { startRound as startNames, tryName as tryList } from "../games/name-them-all/engine";
import { LISTS as NAMES } from "../games/name-them-all/levels";
import { pack as packTen } from "../games/ten-balls/duel";
import { deal, dealDay, play } from "../games/ten-balls/engine";
import { pack as packTop } from "../games/top-5/duel";
import { startRound as startTop, tryName as tryTop } from "../games/top-5/engine";
import { HEADINGS } from "../games/top-5/levels";
import { answer, callThem, challengeWith, read, reportsOf, totals, write, type Challenge, type Pack } from "./challenge";
import { seeded } from "./day";
import { GAMES, type GameId } from "./games";
import { LEVELS, type LevelId } from "./levels";

const challenge = (game: GameId, level: LevelId, pack: Pack, day: number | null = null): Challenge => challengeWith("abc", day, [{ game, level, ...pack }], "Zoë 🏏");
/** Writes both games in one link, and reads it again. */
const both = (game: GameId, level: LevelId, a: Pack, b: Pack, day: number | null = null) => {
  const found = read(write(answer(challenge(game, level, a, day), [b])))!;
  return { challenge: found, report: reportsOf(found)[0]! };
};

const playRun = (start: Run, random: () => number, luck: number): Run => {
  let run = start;
  while (true) {
    run = call(run, random() < luck === run.game.next.value > run.game.left.value ? "higher" : "lower");
    if (isOver(run)) return run;
    run = goOn(run, random);
  }
};

describe("a challenge", () => {
  it("keeps the questions and the answers of Ten Balls", () => {
    for (const { id } of LEVELS) {
      let { game } = deal(id, [], seeded(3));
      game = play(game, "skipped");
      while (game.turns.length < 10) {
        const { options, answers } = game.balls[game.turns.length]!;
        const wrong = game.turns.length === 4;
        game = play(game, wrong ? "wrong" : "right", wrong ? options?.find((one) => !answers.includes(one)) ?? "Zog “B” ह" : answers[0]);
      }
      const one = read(write(challenge("ten-balls", id, packTen(game))))!;
      expect(one.players[0]!.name).toBe("Zoë 🏏");
      expect(reportsOf(one)[0]!.points).toEqual([7]);
      expect(reportsOf(one)[0]!.rows.map(({ said }) => said[0]!.right)).toEqual([null, true, true, true, false, true, true, true, true, true]);
      expect(both("ten-balls", id, packTen(game), packTen(game)).report.points).toEqual([7, 7]);
    }
  });

  it("brings on the same players in Higher or Lower, whatever is called, and goes on after them", () => {
    for (const { id } of LEVELS) {
      for (let seed = 1; seed < 15; seed++) {
        const first = playRun(startRun(id, seeded(seed)), seeded(seed + 50), 0.7);
        const second = playRun(higherDuel(id, packHigher(first).asked, false), seeded(seed + 90), 0.9);
        const same = Math.min(first.log.length, second.log.length);
        expect(second.log.slice(0, same).map(({ left, next }) => [left, next])).toEqual(first.log.slice(0, same).map(({ left, next }) => [left, next]));
        expect(second.log.every(({ left, next }) => left.stat === next.stat && left.name !== next.name)).toBe(true);
        const { report } = both("higher-or-lower", id, packHigher(first), packHigher(second));
        expect(report.points).toEqual([first.right, second.right]);
        expect(report.rows.length).toBe(Math.max(first.log.length, second.log.length));
      }
    }
  });

  it("gives the same five cards in the same order", () => {
    for (const { id } of LEVELS) {
      for (const stat of ORDERS[id].stats) {
        const start = shelfFor(stat, undefined, ORDERS[id].spread);
        const perfect = packOrder(start, { ...start, names: inOrder(start) });
        expect(orderDuel(id, perfect.asked).names).toEqual(start.names);
        const { report } = both("arrange-in-order", id, perfect, packOrder(start, { ...start, names: inOrder(start).reverse() }));
        expect(report.points).toEqual([10, 2]);
      }
    }
  });

  it("keeps the names of Top 5 and Name Them All", () => {
    for (const { id } of LEVELS) {
      for (const heading of HEADINGS[id]) {
        const none = tryTop(startTop(heading), "Zog").round;
        const all = heading.places.reduce((round, { names }) => tryTop(round, names.at(-1)!).round, none);
        const { report } = both("top-5", id, packTop(all), packTop(none));
        expect([heading.id, report.points, report.wrong]).toEqual([heading.id, [70, 0], [["Zog"], ["Zog"]]]);
      }
      for (const condition of NAMES[id]) {
        const all = condition.players.reduce((round, { name }) => tryList(round, name).round, startNames(condition));
        const one = tryList(startNames(condition), condition.players[2]!.name).round;
        const { report } = both("name-them-all", id, packNames(one), packNames(all));
        expect(report.points).toEqual([10, condition.players.length * 10]);
        expect([report.rows.length, report.rest]).toEqual([condition.players.length, []]);
      }
    }
  });

  it("says so when a link is broken, or its questions have changed", () => {
    const good = write(challenge("top-5", "easy", packTop(startTop(HEADINGS.easy[0]!))));
    expect(read(good)).not.toBeNull();
    for (const bad of ["c=", "c=zzz", good.slice(0, -9), write(challenge("top-5", "easy", packTop(startTop(HEADINGS.easy[0]!)))).replace(/.{6}$/, "AAAAAA")]) expect(read(bad)).toBeNull();
    const pack = packTop(startTop(HEADINGS.easy[0]!));
    for (const did of [null, 5, [], [[99], []], [[0, 0], []], [[], [{}]], "x"]) expect(read(write(challenge("top-5", "easy", { asked: pack.asked, did })))).toBeNull();
  });

  it("sends one game of Today's five, or all of them, with the points of the day", () => {
    for (let day = 20_455; day < 20_470; day++) {
      const run = playRun(startRun(LEVELS[day % 3]!.id, seeded(day), 5), seeded(day), 0.6);
      const again = playRun(higherDuel(run.level, packHigher(run).asked, true), seeded(1), 0.2);
      expect([run.log.length, again.log.length]).toEqual([5, 5]);
      expect(packHigher(again).asked).toEqual(packHigher(run).asked);
      let ten = dealDay(day);
      for (const { answers } of ten.balls) ten = play(ten, "right", answers[0]);
      const shelf = shelfFor("ipl-runs", seeded(day));
      const heading = HEADINGS.medium[0]!;
      const list = NAMES.easy[0]!;
      const packs: Pack[] = [
        packHigher(run),
        packOrder(shelf, { ...shelf, names: inOrder(shelf) }),
        packTen(ten),
        packTop(tryTop(startTop(heading), heading.places[0]!.names[0]!).round),
        packNames(tryList(startNames(list), list.players[0]!.name).round),
      ];
      const levels: LevelId[] = [run.level, "easy", "easy", "medium", "easy"];
      const five = challengeWith("abc", day, GAMES.map(({ id }, i) => ({ game: id, level: levels[i]!, ...packs[i]! })), "Zoë");
      const one = read(write(five))!;
      expect(reportsOf(one).map(({ points }) => points[0])).toEqual([run.right, 5, 5, 1, 1]);
      expect(totals(read(write(answer(one, packs.with(0, packHigher(again)))))!)).toEqual([run.right + 12, again.right + 12]);
      GAMES.forEach(({ id }, i) => expect(totals(both(id, levels[i]!, packs[i]!, packs[i]!, day).challenge)[1]).toBe([run.right, 5, 5, 1, 1][i]));
      expect(read(write({ ...five, games: five.games.slice(0, 2), players: [{ name: "", did: five.players[0]!.did.slice(0, 2) }] }))).toBeNull();
      expect(write(five).length).toBeLessThan(1200);
    }
  });

  it("calls the players what they are on this phone", () => {
    const players = [{ name: "Asha", did: [] }, { name: "", did: [] }];
    expect(callThem(players, 0)).toEqual(["You", "Your friend"]);
    expect(callThem(players, 1)).toEqual(["Asha", "You"]);
    expect(callThem(players, null)).toEqual(["Asha", "Player 2"]);
  });
});
