// Questioning a suspect: the One-Minute Quiz, played as a conversation. Kept apart from the screen so it can be tested.
import { buildDeck, skip, startRound, type Question, type Round } from "../quiz/engine";

export type SuspectId = "curator" | "groundsman" | "captain" | "commentator" | "owner";
export type TopicId = "cup" | "worlds" | "players" | "hits" | "bowlers" | "finals" | "captains" | "runs" | "stars" | "ipl" | "takers" | "legends" | "safe-ipl" | "safe-india" | "safe-world";

/** Change these numbers to change the balance. A wrong answer only costs time. */
export const INTERVIEW = {
  /** More time for every clue found near the suspect before talking to them. */
  secondsPerClue: 5,
  pointsPerAnswer: 1,
  /** A pass takes this much off the clock. */
  passCostMs: 2_000,
  mostAnswers: 10,
  /** A topic never repeats a question, unless that would leave fewer than this. */
  fewest: 14,
};

export interface Topic {
  id: TopicId;
  name: string;
  about: string;
  /** Which quiz questions belong to it. The commentator and the owner play games of their own, so theirs have none. */
  fits?: RegExp;
}

export interface Secret {
  /** How many right answers it takes. */
  after: number;
  says: string;
  note: string;
}

export interface Suspect {
  name: string;
  job: string;
  topics: Topic[];
  /** What they admit. They always give the first one. */
  secrets: Secret[];
  yes: string[];
  no: string[];
}

export const SUSPECTS: Record<SuspectId, Suspect> = {
  curator: {
    name: "Mr Mehra",
    job: "the curator",
    topics: [
      { id: "cup", name: "The cup", about: "IPL winners, captains and finals", fits: /^(winner|ipl-captain|final-award|orange-cap|purple-cap|season-sixes)-/ },
      { id: "worlds", name: "World Cups", about: "ODI and T20, from 1975 to now", fits: /^(odi|t20)-wc-/ },
      { id: "players", name: "The players", about: "Nicknames and team records", fits: /^(nickname|team)-/ },
    ],
    secrets: [
      { after: 0, says: "I locked that case at eleven, and that is all I have to say.", note: "Mr Mehra says he locked the case at 11 pm." },
      { after: 2, says: "All right! I never locked it. I was late for dinner, and I forgot.", note: "He never locked the case, so the thief didn’t need a key to it." },
      { after: 5, says: "The groundsman borrowed my tunnel key at half past eleven. I haven’t seen it since.", note: "The groundsman borrowed the tunnel key at 11:30 pm and kept it." },
      { after: 8, says: "An expert was coming tomorrow, to check that the cup was real. Somebody asked me to cancel.", note: "An expert was due to check the cup was real. Somebody wanted that cancelled." },
    ],
    yes: ["Quite right.", "Yes, yes. Of course.", "You do know your cricket.", "Correct. Oh dear."],
    no: ["Ha! No.", "Certainly not.", "Wrong, I’m afraid.", "Oh, come now."],
  },
  groundsman: {
    name: "Mr Das",
    job: "the groundsman",
    topics: [
      { id: "hits", name: "Big hitters", about: "Most sixes and highest IPL scores", fits: /^(season-sixes|team-sixes|team-highest)-/ },
      { id: "bowlers", name: "The bowlers", about: "Most wickets, IPL and World Cups", fits: /^(purple-cap|team-wickets)-|-wc-(top-)?wickets/ },
      { id: "finals", name: "Finals", about: "Match winners and beaten teams", fits: /^final-award-|-wc-final-/ },
    ],
    secrets: [
      { after: 0, says: "I just look after the grass. Go and ask somebody else.", note: "The groundsman says he only looks after the grass." },
      { after: 2, says: "Somebody left me a note. It said to bring the key here at midnight, so I did.", note: "A note told the groundsman to bring the key to the tunnel at midnight." },
      { after: 5, says: "A man in cricket boots took it from me. He was limping, and he hid his face.", note: "The man who took the key wore cricket boots. He was limping." },
      { after: 8, says: "He put the cup in my barrow. I lifted it, and it was far too light to be the real one.", note: "The stolen cup was far too light to be the real one." },
    ],
    yes: ["That’s right.", "Hm. Not bad.", "Yes. I was watching that day.", "Right again."],
    no: ["No.", "Not even close.", "Wrong.", "You should watch more cricket."],
  },
  captain: {
    name: "Kabir Sethi",
    job: "the captain",
    topics: [
      { id: "captains", name: "Lifting the cup", about: "Winning teams and their captains", fits: /^(winner|ipl-captain)-|-wc-winner/ },
      { id: "runs", name: "Run machines", about: "Most runs, IPL and World Cups", fits: /^(orange-cap|team-runs)-|-wc-(top-)?runs/ },
      { id: "stars", name: "World Cup heroes", about: "Best players, and famous nicknames", fits: /^nickname-|-wc-(best|final-motm)/ },
    ],
    secrets: [
      { after: 0, says: "I’m resting. It’s a big day tomorrow.", note: "The captain says he was only resting." },
      { after: 2, says: "Fine. My ankle’s gone. If anybody finds out, I miss the final.", note: "The captain’s ankle is badly hurt, and he’s been hiding it." },
      { after: 5, says: "Somebody found out. He said, move the cup at midnight, or the whole world hears about it.", note: "Somebody forced the captain to move the cup at midnight." },
      { after: 8, says: "I left it outside the press box. And I knew his voice. I’ve heard it on TV a hundred times.", note: "He left the cup outside the press box. He knew the man’s voice from TV." },
    ],
    yes: ["Yes. What a player.", "Good. You know the game.", "That’s the one.", "Right. I grew up on that."],
    no: ["No chance.", "Not him. Not them.", "Come on, you know this.", "No. Think again."],
  },
  commentator: {
    name: "Vivek Walia",
    job: "the commentator",
    topics: [
      { id: "ipl", name: "IPL batting", about: "Runs, sixes and matches" },
      { id: "takers", name: "Wicket takers", about: "IPL, ODIs and Tests" },
      { id: "legends", name: "The legends", about: "ODI and Test runs and matches" },
    ],
    secrets: [
      { after: 0, says: "I only talk about cricket. I’ve got nothing else to say.", note: "The commentator says he only talks about cricket." },
      { after: 2, says: "Fine. I wrote that note to the captain. I needed somebody to carry the cup.", note: "The commentator threatened the captain, so that he would carry the cup." },
      { after: 5, says: "It wasn’t my idea. The team’s owner told me to, and he pays my wages. He wanted the cup gone before that expert saw it.", note: "The team’s owner ordered it. He wanted the cup gone before the expert saw it." },
      { after: 8, says: "The cup’s in his safe, behind that door. And look at it closely. One of the winners on it is wrong.", note: "The cup is in the owner’s safe. One of the winners on it is wrong." },
    ],
    yes: ["Correct. Lucky guess.", "Yes. You’ve done your homework.", "Right you are.", "That’s out of the park!"],
    no: ["Oh, that’s a wicket!", "Straight to the fielder.", "Clean bowled!", "Not this time."],
  },
  owner: {
    name: "Ranjit Bhandari",
    job: "the team’s owner",
    topics: [
      { id: "safe-ipl", name: "The IPL", about: "Top fives for runs and wickets" },
      { id: "safe-india", name: "India", about: "Tests, ODIs and T20Is" },
      { id: "safe-world", name: "The world", about: "Tests, ODIs and World Cups" },
    ],
    secrets: [
      { after: 0, says: "I was only looking after it. You can’t prove anything else.", note: "The owner says he was only looking after the cup." },
      { after: 2, says: "All right. I owe money, more than this team is worth. Nobody was supposed to know.", note: "The owner owes more money than his team is worth." },
      { after: 5, says: "I sold the real cup three weeks ago, and put a copy in the museum. Nobody noticed.", note: "The owner sold the real cup three weeks ago and put a copy in the museum." },
      { after: 8, says: "That expert would have known it was a copy in one minute. So the copy had to be stolen before he came.", note: "He had the copy stolen, so the expert would never see it." },
    ],
    yes: ["How did you know that?", "Hm. Yes.", "That’s one of them.", "Nobody ever gets that one."],
    no: ["Ha! Not on my list.", "The safe stays shut.", "Wrong name.", "You’ll never open it."],
  },
};

export const SUSPECT_IDS = Object.keys(SUSPECTS) as SuspectId[];

export const told = (who: SuspectId, right: number) => SUSPECTS[who].secrets.filter((secret) => right >= secret.after);

/** How many more right answers until they admit something new, or null if they have told everything. */
export function untilNext(who: SuspectId, right: number): number | null {
  const next = SUSPECTS[who].secrets.find((secret) => right < secret.after);
  return next ? next.after - right : null;
}

/** Goes on to the next question, for a little of the time that is left. */
export function passOn(round: Round, at: number): Round {
  const next = skip(round, at);
  return next === round ? round : { ...next, endsAt: next.endsAt - INTERVIEW.passCostMs };
}

export const answerPoints = (right: number) => Math.min(right, INTERVIEW.mostAnswers) * INTERVIEW.pointsPerAnswer;

export const seconds = (clues: number, extra = 0) => 60 + clues * INTERVIEW.secondsPerClue + extra;

/** The questions for a topic, without those already asked and those whose answers are hanging on the museum wall. */
export function questionsFor(topic: TopicId, all: readonly Question[], onTheWall: number, asked: readonly string[] = []): Question[] {
  const { fits } = SUSPECT_IDS.flatMap((who) => SUSPECTS[who].topics).find((one) => one.id === topic)!;
  if (!fits) return [];
  const shown = new Set(Array.from({ length: onTheWall }, (_, i) => [`winner-season-${i + 1}`, `winner-${2008 + i}`]).flat());
  const fitting = all.filter((question) => fits.test(question.id) && !shown.has(question.id));
  const fresh = fitting.filter((question) => !asked.includes(question.id));
  return fresh.length >= INTERVIEW.fewest ? fresh : fitting;
}

export function startInterview(questions: readonly Question[], time: number, now: number, random?: () => number): Round {
  return { ...startRound(buildDeck(questions, new Set(), random), now), endsAt: now + time * 1000 };
}
