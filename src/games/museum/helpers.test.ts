import { describe, expect, it } from "vitest";
import questions from "../quiz/questions.json";
import { boldClue, HELP, holdClock, kindOf, moreTime } from "./helpers";
import { callsMade, HIGHER, isDone, makeCall, newGame, nextPlayer, rightCalls, secondTry, type Game } from "./higher";
import { INTERVIEW, questionsFor, startInterview, SUSPECT_IDS, SUSPECTS } from "./interview";
import { check, inOrder, lockIn, newShelf, PAIRS, pairsRight, readShelf, tryAgain } from "./order";
import { SEASONS } from "./plot";

const topics = SUSPECT_IDS.flatMap((who) => SUSPECTS[who].topics).filter((topic) => topic.fits);

describe("Boomer", () => {
  it("has the right answer and one wrong one for every question that can be asked", () => {
    for (const { id } of topics) {
      const deck = questionsFor(id, questions, SEASONS);
      for (const question of deck) {
        const two = boldClue(question, deck, []);
        expect(two, question.text).toHaveLength(2);
        expect(two!.filter((name) => question.answers.includes(name))).toHaveLength(1);
      }
    }
  });
  it("never mentions a name that has already been tried", () => {
    const deck = questionsFor("cup", questions, SEASONS);
    const question = deck.find((one) => kindOf(one.id) === "ipl-captain")!;
    const wrong = deck.filter((one) => kindOf(one.id) === "ipl-captain").flatMap((one) => one.answers).find((name) => !question.answers.includes(name))!;
    for (let i = 0; i < 50; i++) expect(boldClue(question, deck, [wrong.split(" ").at(-1)!])).not.toContain(wrong);
  });
  it("mixes up players from the same country", () => {
    const deck = questionsFor("runs", questions, SEASONS);
    const afghan = deck.find((one) => one.id === "t20-wc-runs-afghanistan")!;
    expect(boldClue(afghan, deck, [])!.toSorted()).toEqual(["Rahmanullah Gurbaz", "Rahmat Shah"]);
  });
  it("puts the right answer in either place", () => {
    const deck = questionsFor("players", questions, SEASONS);
    const places = Array.from({ length: 60 }, () => boldClue(deck[0]!, deck, [])!.indexOf(deck[0]!.answers[0]!));
    expect(new Set(places)).toEqual(new Set([0, 1]));
  });
  it("stops the clock while he talks", () => {
    const round = startInterview(questionsFor("cup", questions, SEASONS), 60, 0);
    expect(holdClock(round).endsAt - round.endsAt).toBe(HELP.boomerMs);
  });
});

describe("Chase", () => {
  it("gives more time from the moment he is called", () => {
    const round = startInterview(questionsFor("cup", questions, SEASONS), 60, 0);
    expect(moreTime(round, 90_000).endsAt).toBe(90_000 + HELP.chaseMs);
  });
  const play = (game: Game, right: (turn: number) => boolean) => {
    while (!isDone(game)) {
      const call = (game.next.value > game.left.value) === right(game.turns.length) ? "higher" : "lower";
      game = makeCall(game.called ? nextPlayer(game) : game, call);
    }
    return game;
  };
  it("takes back one wrong call in Higher or Lower, and no more", () => {
    const over = play(newGame("ipl"), (turn) => turn > 1);
    expect(isDone(over)).toBe(true);
    const again = secondTry(over);
    expect(callsMade(again)).toBe(HIGHER.calls - 1);
    expect(again.called).toBeNull();
    expect(rightCalls(again)).toBe(rightCalls(over));
    expect(rightCalls(again) + 1).toBeLessThanOrEqual(INTERVIEW.mostAnswers);
  });
  it("is not needed before the end, or when every call was right", () => {
    const fresh = newGame("ipl");
    expect(secondTry(fresh)).toBe(fresh);
    const perfect: Game = { ...fresh, called: { right: true, forgiven: false }, turns: Array.from({ length: HIGHER.calls }, () => ({ right: true, forgiven: false })) };
    expect(secondTry(perfect)).toBe(perfect);
  });
  it("offers one second try at the old cups, and it is remembered", () => {
    const shelf = newShelf("order-ipl");
    const asked = check(shelf);
    expect(asked).toMatchObject({ second: "asked", points: null });
    expect(readShelf(JSON.parse(JSON.stringify(asked)))).toEqual(asked);
    const taken = tryAgain(asked);
    expect(taken.second).toBe("taken");
    expect(tryAgain(taken)).toBe(taken);
    expect(check(taken).points).toBe(pairsRight(shelf.stat, shelf.names));
    expect(check({ ...taken, names: inOrder(taken) }).points).toBe(PAIRS);
    expect(lockIn(asked).points).toBe(pairsRight(shelf.stat, shelf.names));
  });
  it("is not offered when the order is right the first time", () => {
    const shelf = newShelf("order-runs");
    expect(check({ ...shelf, names: inOrder(shelf) })).toMatchObject({ second: null, points: PAIRS });
  });
});
