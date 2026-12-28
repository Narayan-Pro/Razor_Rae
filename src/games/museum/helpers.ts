// The friends Rae can phone. Skip gives hints for the lists and puzzles. Boomer gives one bold clue, and Chase one second try,
// in every game they are in. Kept apart from the screen so it can be tested.
import { shuffle, type Question, type Round } from "../quiz/engine";

/** Change these numbers to change the balance. */
export const HELP = {
  /** The clock waits about this long while Boomer talks. */
  /** How long the clock waits while Rae reads out an answer nobody got. */
  answerMs: 2000,
  boomerMs: 5_000,
  /** Chase gets this much more time out of a suspect. */
  chaseMs: 20_000,
};

/** What sort of answer a question wants, so that the wrong name Boomer mentions could really be right. */
export function kindOf(id: string): string {
  const simple = /^(winner|ipl-captain|final-award|orange-cap|purple-cap|season-sixes|nickname|team-[a-z]+)-/.exec(id)?.[1];
  if (simple) return simple;
  if (/-wc-(winner|final-lost)/.test(id)) return "country";
  if (/-wc-(final-motm|best)/.test(id)) return "best";
  return /-wc-(top-)?wickets/.test(id) ? "wickets" : "runs";
}

/** The country or the IPL team that a question is about, if it is about one. */
const sideOf = (id: string): string | undefined => (/-wc-(?:runs|wickets)-([a-z-]+)$/.exec(id) ?? /^team-[a-z]+-(.+)$/.exec(id))?.[1];

/** Boomer's bold clue: the right answer and one that is wrong, or nothing if he has no idea. */
export function boldClue(question: Question, all: readonly Question[], misses: readonly string[], random: () => number = Math.random): string[] | null {
  const tried = misses.map((miss) => miss.toLowerCase());
  const free = (alike: (id: string) => boolean) => [
    ...new Set(
      all
        .filter((one) => alike(one.id))
        .flatMap((one) => one.answers)
        .filter((name) => !question.answers.includes(name) && !tried.some((miss) => name.toLowerCase().includes(miss))),
    ),
  ];
  // Somebody from another country would give it away, so first look for a player from the same one, or the same IPL team.
  const side = sideOf(question.id);
  const near = side ? free((id) => sideOf(id) === side) : [];
  const others = near.length > 0 ? near : free((id) => kindOf(id) === kindOf(question.id));
  const wrong = shuffle(others, random)[0];
  return wrong === undefined ? null : shuffle([question.answers[0]!, wrong], random);
}

/** Stops the clock for a while: when Boomer is on the phone, or an answer is read out. */
export const holdClock = (round: Round, ms: number = HELP.boomerMs): Round => ({ ...round, endsAt: round.endsAt + ms });

export const moreTime = (round: Round, now: number): Round => ({ ...round, endsAt: now + HELP.chaseMs });
