// Everything that is said aloud, and by whom. The recordings are made from this list by art/voices,
// so after changing a line here, record it again. A test checks that the words and recordings agree.
import type { Question } from "../quiz/engine";
import { NUMBERS, numberLines, type NumbersId } from "./higher";
import { questionsFor, SUSPECT_IDS, SUSPECTS, type SuspectId, type TopicId } from "./interview";
import { AREAS, CLUES, liesOf, SEASONS, winners, type AreaId } from "./plot";

export type Speaker = "rae" | "skip" | SuspectId;
export interface Line {
  who: Speaker;
  text: string;
}

const rae = (text: string): Line => ({ who: "rae", text });

const clueLines = (area: AreaId) => Object.fromEntries(AREAS[area].clues.map((id) => [`clue-${id}`, rae(CLUES[id].says)]));
function suspectLines(who: SuspectId): Record<string, Line> {
  const { secrets, yes, no } = SUSPECTS[who];
  return Object.fromEntries([
    ...secrets.map((secret) => [`${who}-secret-${secret.after}`, { who, text: secret.says }]),
    ...yes.map((text, i) => [`${who}-yes-${i}`, { who, text }]),
    ...no.map((text, i) => [`${who}-no-${i}`, { who, text }]),
  ]);
}

const STORY: Record<string, Line> = {
  intro: rae("It’s the night before the final, and the cup has vanished. I’ve got until the toss to find it. Somebody in this stadium knows something."),
  ...clueLines("museum"),
  "board-ask": rae("Somebody took one of the plates. If I know the team, I can work out why."),
  "board-hint": { who: "skip", text: "Stay calm. It’s one of these three." },
  "door-shut": rae("It’s locked. I need a better case before anyone gives me the key."),
  "door-open": rae("Boots, a key and a midnight meeting. Somebody at this ground knows where the cup went."),
  "curator-hello": { who: "curator", text: "A terrible business. I locked that case myself, at eleven." },
  "curator-glass": { who: "curator", text: "The glass isn’t broken? How odd. I’m sure I locked it." },
  "curator-how": rae("He loves talking cricket. The more I get right, the more he’ll let slip."),
  ...suspectLines("curator"),
};

const TUNNEL: Record<string, Line> = {
  "tunnel-in": rae("The players’ tunnel. It’s past midnight, and somebody’s still working down here."),
  ...clueLines("tunnel"),
  "groundsman-lie": { who: "groundsman", text: "Me? I’ve been out on the grass all night. I never touched that key." },
  "lie-ask": rae("I don’t believe him. Which clue proves he’s lying?"),
  "lie-none": rae("I don’t believe him, but I can’t prove it yet. There must be something down here about that key."),
  "groundsman-nothing": { who: "groundsman", text: "That proves nothing." },
  "groundsman-caught": { who: "groundsman", text: "All right, I had the key. But I’m no thief." },
  "groundsman-how": rae("He’s seen every match on this ground. If I know my cricket, he’ll talk."),
  ...suspectLines("groundsman"),
  "pitch-wait": rae("The pitch can wait. That groundsman is hiding something."),
  "dressing-shut": rae("The players’ dressing room. I’ll talk to the groundsman before I go in there."),
  "pitch-next": rae("Nobody out there. But there’s a light on in the dressing room."),
};

const DRESSING: Record<string, Line> = {
  "dressing-in": rae("The dressing room. The captain’s still awake, and he doesn’t want to get off that bench."),
  ...clueLines("dressing"),
  "captain-room": { who: "captain", text: "I haven’t left this room all night." },
  "captain-fit": { who: "captain", text: "And I’ve never felt better. I’m ready for tomorrow." },
  "captain-alone": { who: "captain", text: "And nobody’s asked me to do anything." },
  "claim-ask": rae("Which clue proves that’s a lie?"),
  "claim-none": rae("I can’t prove that’s a lie yet. There’s more to find in here."),
  "captain-nothing": { who: "captain", text: "So what?" },
  "captain-room-caught": { who: "captain", text: "All right. I went for a walk." },
  "captain-fit-caught": { who: "captain", text: "Keep your voice down. It’s only a twist." },
  "captain-alone-caught": { who: "captain", text: "Where did you find that?" },
  "captain-how": rae("He lives for cricket. If I can keep up with him, he’ll tell me the truth."),
  "captain-caught": { who: "captain", text: "You already know most of it, don’t you?" },
  ...suspectLines("captain"),
  "tunnel-again": rae("There’s still a light on out there, past the pitch."),
};

const PRESS: Record<string, Line> = {
  "press-in": rae("The press box, high above the pitch. And the most famous voice in cricket is still up here, working late."),
  ...clueLines("press"),
  "commentator-news": { who: "commentator", text: "The cup’s gone? Good heavens! That’s the first I’ve heard of it." },
  "news-ask": rae("The first he’s heard of it? Which clue proves that’s a lie?"),
  "news-none": rae("I don’t believe a word of it, but I can’t prove it yet. There must be something on that desk."),
  "commentator-nothing": { who: "commentator", text: "And what does that prove?" },
  "commentator-caught": { who: "commentator", text: "Ah. I do like to write my scripts early." },
  "commentator-dare": { who: "commentator", text: "Nobody knows the numbers like I do. Higher or lower? Go on, try me." },
  "commentator-how": rae("He can’t stand losing. If I keep getting them right, he’ll crack."),
  ...suspectLines("commentator"),
  "stairs-wait": rae("The owner’s private door. I’ll find out what the commentator knows before I knock."),
  "stairs-end": rae("The owner’s suite. Whoever is behind this door has the last piece of the puzzle. That’s where I’m going next."),
};

export const LINES: Record<string, Line> = { ...STORY, ...TUNNEL, ...DRESSING, ...PRESS };
/** Every lie the captain tells has a line with its name, and another for when he is caught. */
export const CLAIMS = liesOf("captain");

/** The quiz questions are split up like this, so that a topic only downloads the recordings it needs. */
const FAMILIES = {
  cup: /^(winner|ipl-captain|orange-cap)-/,
  awards: /^final-award-/,
  purple: /^purple-cap-/,
  sixes: /^season-sixes-/,
  hits: /^team-(sixes|highest)-/,
  wickets: /^team-wickets-/,
  players: /^(nickname|team-runs)-/,
  "world-finals": /-wc-final-/,
  "world-wickets": /-wc-(top-)?wickets/,
  worlds: /-wc-/,
};
export type PackId = "story" | "tunnel" | "dressing" | "press" | NumbersId | keyof typeof FAMILIES;
export const PACK_IDS = ["story", "tunnel", "dressing", "press", ...Object.keys(NUMBERS), ...Object.keys(FAMILIES)] as PackId[];

const NUMBER_PACKS = Object.keys(NUMBERS) as NumbersId[];
const onTheWall = (id: string) => Number(/^winner-season-(\d+)$/.exec(id)?.[1] ?? Infinity) <= SEASONS;

/** Which download holds the recording of a line or a question. */
export function packOf(id: string): PackId {
  if (id in TUNNEL) return "tunnel";
  if (id in DRESSING) return "dressing";
  if (id in PRESS) return "press";
  const numbers = NUMBER_PACKS.find((topic) => id.startsWith(`ask-${topic}-`) || NUMBERS[topic].some((stat) => id === `list-${stat}` || id.startsWith(`tell-${stat}-`)));
  if (numbers) return numbers;
  if (id in STORY || id.startsWith("board-found-") || onTheWall(id)) return "story";
  return (Object.keys(FAMILIES) as (keyof typeof FAMILIES)[]).find((name) => FAMILIES[name].test(id)) ?? "story";
}

/** What Rae says when the winners' board is right. */
export const boardFound = (question: Question): Line =>
  rae(`${question.answers.join(" or ")}! And look, there was a note behind the board: “Tunnel, midnight. Bring the key.”`);

/** Every line, sorted into the files they are downloaded in. */
export function packs(questions: readonly Question[]): Record<PackId, Record<string, Line>> {
  const all = Object.fromEntries(PACK_IDS.map((id) => [id, {}])) as Record<PackId, Record<string, Line>>;
  const add = (id: string, line: Line) => (all[packOf(id)][id] = line);
  for (const [id, line] of Object.entries(LINES)) add(id, line);
  winners(questions).forEach((question, i) => {
    add(question.id, rae(question.text));
    add(`board-found-${i + 1}`, boardFound(question));
  });
  const topics: TopicId[] = SUSPECT_IDS.flatMap((who) => SUSPECTS[who].topics.map((topic) => topic.id));
  for (const topic of topics) for (const question of questionsFor(topic, questions, SEASONS)) add(question.id, rae(question.text));
  for (const topic of NUMBER_PACKS) for (const [id, text] of Object.entries(numberLines(topic))) add(id, { who: "commentator", text });
  return all;
}
