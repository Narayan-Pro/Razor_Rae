// Questioning a suspect: the One-Minute Quiz, played as a conversation. Kept apart from the screen so it can be tested.
import { buildDeck, startRound, type Question, type Round } from "../quiz/engine";

export type TopicId = "cup" | "worlds" | "players";

/** Change these numbers to change the balance. A wrong answer only costs time. */
export const INTERVIEW = {
  /** More time for every clue found before talking to him. */
  secondsPerClue: 5,
  pointsPerAnswer: 1,
  mostAnswers: 10,
};

export const TOPICS: { id: TopicId; name: string; about: string; fits: RegExp }[] = [
  { id: "cup", name: "The cup", about: "IPL winners, captains and finals", fits: /^(winner|ipl-captain|final-award|orange-cap|purple-cap|season-sixes)-/ },
  { id: "worlds", name: "World Cups", about: "ODI and T20, from 1975 to now", fits: /^(odi|t20)-wc-/ },
  { id: "players", name: "The players", about: "Nicknames and team records", fits: /^(nickname|team)-/ },
];

/** What he admits, and how many right answers it takes. He always gives the first one. */
export const SECRETS: { after: number; says: string; note: string }[] = [
  { after: 0, says: "I locked that case at eleven, and that is all I have to say.", note: "Mr Mehra says he locked the case at 11 pm." },
  { after: 2, says: "All right! I never locked it. I was late for dinner, and I forgot.", note: "He never locked the case, so the thief didn’t need a key to it." },
  { after: 5, says: "The groundsman borrowed my tunnel key at half past eleven. I haven’t seen it since.", note: "The groundsman borrowed the tunnel key at 11:30 pm and kept it." },
  { after: 8, says: "An expert was coming tomorrow, to check that the cup was real. Somebody asked me to cancel.", note: "An expert was due to check the cup was real. Somebody wanted that cancelled." },
];

export const told = (right: number) => SECRETS.filter((secret) => right >= secret.after);

/** How many more right answers until he admits something new, or null if he has told everything. */
export function untilNext(right: number): number | null {
  const next = SECRETS.find((secret) => right < secret.after);
  return next ? next.after - right : null;
}

export const answerPoints = (right: number) => Math.min(right, INTERVIEW.mostAnswers) * INTERVIEW.pointsPerAnswer;

export const seconds = (clues: number) => 60 + clues * INTERVIEW.secondsPerClue;

/** The questions for a topic, without those whose answers are hanging on the museum wall. */
export function questionsFor(topic: TopicId, all: readonly Question[], onTheWall: number): Question[] {
  const { fits } = TOPICS.find((one) => one.id === topic)!;
  const shown = new Set(Array.from({ length: onTheWall }, (_, i) => [`winner-season-${i + 1}`, `winner-${2008 + i}`]).flat());
  return all.filter((question) => fits.test(question.id) && !shown.has(question.id));
}

export function startInterview(questions: readonly Question[], clues: number, now: number, random?: () => number): Round {
  return { ...startRound(buildDeck(questions, new Set(), random), now), endsAt: now + seconds(clues) * 1000 };
}
