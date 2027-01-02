// Ten Balls as a challenge: the same questions, and what each player said.
import { at, list, need, words } from "../../shared/need";
import type { Pack, Report, Said } from "../../wall/challenge";
import { DAY_POINTS } from "../../wall/day";
import type { LevelId } from "../../wall/levels";
import { count, inShort, judge, QUESTIONS, RULES, score, type Game, type Question } from "./engine";

export const unit: [string, string] = ["point", "points"];

const ballsOf = (asked: unknown, short: boolean): Question[] => {
  const balls = list(asked, RULES.balls).map((id) => need(QUESTIONS.find((question) => question.id === id)));
  need(balls.length === (short ? DAY_POINTS : RULES.balls));
  return balls;
};

/** A question that was skipped is 0, an option is its place counted from 1, and a typed name is itself. */
export const pack = (game: Game): Pack => ({
  asked: game.balls.map(({ id }) => id),
  did: game.turns.map(({ question, said }) => (said === undefined ? 0 : question.options ? question.options.indexOf(said) + 1 : said)),
});

export const startDuel = (level: LevelId, asked: unknown, short: boolean): Game => ({ level: short ? null : level, balls: ballsOf(asked, short), turns: [] });

export const facts = (_: LevelId, asked: unknown, short: boolean) => ballsOf(asked, short);

export function report(level: LevelId, asked: unknown, did: unknown[], short: boolean): Report {
  const balls = ballsOf(asked, short);
  const games = did.map((all): Game => {
    need(list(all).length === balls.length);
    return {
      level,
      balls,
      turns: balls.map((question, i) => {
        const one = (all as unknown[])[i];
        if (one === 0) return { question, outcome: "skipped" };
        const said = question.options ? at(question.options, (one as number) - 1) : words(one);
        return { question, said, outcome: judge(question, said) === "right" ? "right" : "wrong" };
      }),
    };
  });
  return {
    points: games.map((game) => (short ? count(game, "right") : score(game))),
    rows: balls.map((question, i) => ({
      ask: inShort(question),
      answer: question.answers.join(" or "),
      said: games.map(({ turns }): Said => ({ text: turns[i]!.said ?? "Skipped", right: turns[i]!.outcome === "skipped" ? null : turns[i]!.outcome === "right" })),
    })),
  };
}
