// Everything that is said aloud, and by whom. The recordings are made from this list by art/voices,
// so after changing a line here, record it again. A test checks that the words and recordings agree.
import type { Question } from "../quiz/engine";
import { NUMBERS, numberLines, type NumbersId } from "./higher";
import { ORDER_IDS, orderLines, type OrderId } from "./order";
import { RECORDS_IDS, recordLines, type RecordsId } from "./records";
import { questionsFor, SUSPECT_IDS, SUSPECTS, type SuspectId, type TopicId } from "./interview";
import type { Ending } from "./finale";
import { AREAS, CLUES, CUP_SEASONS, liesOf, onTheCup, SEASONS, winners, type AreaId } from "./plot";
import { GUIDE, GUIDE_PACKS, guidePackOf, NOTES, TOTALS, type GuidePack } from "./guide";
import { SAFE_IDS, safeLines, type SafeId } from "./safe";

/** The friends Rae can phone. */
export type Helper = "skip" | "boomer" | "chase";
export const isHelper = (who: string): who is Helper => who === "skip" || who === "boomer" || who === "chase";
export type Speaker = "rae" | Helper | "buyer" | SuspectId;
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

/** The pictures that open the story, in order, and what Rae says over each one. */
export const FILM_SCENES = ["ground", "cup", "rae", "visitor", "empty", "five"] as const;
export type FilmScene = (typeof FILM_SCENES)[number];
const FILM: Record<string, Line> = {
  "film-ground": rae("Tomorrow night, every seat in this stadium will be full. It’s the final, and the whole country will be watching."),
  "film-cup": rae("This is what they’re playing for. The gold cup, with every winner’s name on it."),
  "film-rae": rae("I’m Rae. My teammates call me Razor, because I don’t miss much."),
  "film-visitor": rae("But tonight, just before midnight, somebody walked into the museum in the dark."),
  "film-empty": rae("And by the time I got there, the cup was gone."),
  "film-five": rae("Five people were still in the stadium. At least one of them knows where it is."),
  "film-end": rae("I’ve got until the toss to find it. I’ll start with that empty case."),
};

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
};

const SUITE: Record<string, Line> = {
  "suite-in": rae("The owner’s private suite. Nice rug. And that’s a very big safe for a man with nothing to hide."),
  ...clueLines("suite"),
  "owner-empty": { who: "owner", text: "The cup? What would I want with it? And that old safe is empty. I haven’t opened it in years." },
  "empty-ask": rae("Empty for years? Which clue proves that’s a lie?"),
  "empty-none": rae("I don’t believe him, but I need proof. Something in this room will give him away."),
  "owner-nothing": { who: "owner", text: "I don’t see your point." },
  "owner-caught": { who: "owner", text: "Straw. On my rug. I told them to be careful." },
  "owner-dare": { who: "owner", text: "It won’t help you. That lock only opens for five names, and I choose the list." },
  "owner-how": rae("Five lamps, five names. Get them all, and I’ll see what’s in there."),
  "owner-enough": { who: "owner", text: "Enough! I’ll open it myself." },
  ...suspectLines("owner"),
  "safe-shut": rae("Five lamps on the door, and no keyhole. I’ll have to get the owner talking."),
  "cup-look": rae("So this is the stolen cup. It’s light, and the gold is only paint. And one of these winners is wrong. Which one?"),
  "cup-no": rae("No, that one’s right. It must be another."),
  "suite-end": rae("So I’ve found the stolen cup, and it’s only a copy. Then where’s the real one? Wait. There’s a light behind that bookcase."),
  "bookcase-wait": rae("Cricket books, and nobody’s ever opened them. But there are scratches on the floor, right in front of it. Strange."),
};

const RECORDS: Record<string, Line> = {
  "records-in": rae("A secret room, right behind his bookcase. Old files, an old workbench, and a cabinet full of locked drawers."),
  ...clueLines("records"),
  "drawers-look": rae("Ten locked drawers, and not one keyhole. There’s a card on the top. “Every name opens a drawer.”"),
  "drawers-how": rae("It’s another one of his lists. There’s no clock in here, so I can take my time."),
  "names-no-0": rae("No. Still locked."),
  "names-no-1": rae("That one’s not on the card."),
  "names-no-2": rae("Nothing. Let me think."),
  "names-no-3": rae("Not him. Somebody else."),
  "names-half": rae("That’s five. Halfway there."),
  "names-all": rae("That’s all ten! And there’s something in the last one."),
  "names-forced": rae("That’s all I’ve got. But this last lock is old, and one good pull should do it. There!"),
  "drawers-slip": rae("It’s a slip of paper, in the owner’s writing. “The real cup. Hide it in the museum, where nobody will look twice.”"),
  "records-end": rae("So the real cup never left the stadium. It’s been in the museum all along. And I have to find it before the buyer does."),
};

const SHELF: Record<string, Line> = {
  "museum-again": rae("Back where it all started. The real cup’s in here somewhere, and it’s something that nobody looks at twice."),
  "shelf-look": rae("Five dusty old cups, under the winners’ board. Everybody walks straight past them. I did too."),
  "shelf-how": rae("The name cards should go in order, fewest to most, and somebody’s mixed them up. I’ll put them right, and check every cup as I go."),
  "shelf-skip": { who: "skip", text: "I remember this one. The rest is up to you." },
  "shelf-all": rae("Perfect! Every card is back where it belongs."),
  "shelf-most": rae("Nearly. That’s the right order now."),
  "shelf-some": rae("Not my best work. But they’re in the right order now."),
  "shelf-heavy": rae("Four of these cups weigh next to nothing. But this one’s heavy. Really heavy."),
  "shelf-gold": rae("The black is only paint. And underneath, it’s solid gold. This is it. This is the real cup!"),
  "shelf-end": rae("So I’ve got the cup. But the buyer’s still on the way, and somebody’s going to be very surprised to see me."),
};

/** The phone calls. Skip's are with the games he helps in. */
const CALLS: Record<string, Line> = {
  friends: rae("If I get stuck, I can phone a friend. Each of them picks up once."),
  "boomer-curator": { who: "boomer", text: "Rae! It’s one of these two. I’d bet my best bat on it!" },
  "boomer-groundsman": { who: "boomer", text: "Easy! It has to be one of these. Come on, swing hard!" },
  "boomer-captain": { who: "boomer", text: "Ha! I know this one! Well, nearly. It’s one of these two." },
  "boomer-higher": { who: "boomer", text: "Higher! Always go big, my friend!" },
  "boomer-lower": { who: "boomer", text: "Lower. And you know I never say that!" },
  "time-up": rae("I’m out of time. But Chase never gives up on anything."),
  "chase-curator": { who: "chase", text: "It’s not over yet. Keep him talking, Rae!" },
  "chase-groundsman": { who: "chase", text: "I’ve won games from worse than this. Go again!" },
  "chase-captain": { who: "chase", text: "Don’t stop now. One more push, and he’ll crack!" },
  "last-call": rae("I didn’t get them all. But Chase always says there’s time for one more."),
  "chase-commentator": { who: "chase", text: "One wrong? Forget it. Here comes another ball." },
  "shelf-nearly": rae("Something’s still in the wrong place. I could leave it like this, or I could call Chase."),
  "chase-shelf": { who: "chase", text: "It’s not over! Never settle for that. Take one more look." },
};

/** The pictures behind the last scene and after it. */
export type EndScene = "buyer" | "five" | "accused" | "caught" | "free" | "final";
/** How the story ends, by how strong the case is: the pictures, each with the line that Rae says over it. */
export const ENDINGS: Record<Ending, { title: string; scenes: { picture: EndScene; line: string }[] }> = {
  strong: { title: "Case closed", scenes: [{ picture: "caught", line: "end-strong-caught" }, { picture: "final", line: "end-strong-final" }] },
  solid: { title: "A solid case", scenes: [{ picture: "caught", line: "end-solid-caught" }, { picture: "final", line: "end-solid-final" }] },
  weak: { title: "He walked free", scenes: [{ picture: "free", line: "end-weak-free" }, { picture: "final", line: "end-weak-final" }] },
};
export const AFTER: SuspectId[] = ["curator", "groundsman", "captain", "commentator"];

const ENDING: Record<string, Line> = {
  "end-wait": rae("The sun’s going down, and the toss is in twenty minutes. And there’s the buyer, right on time."),
  "end-buyer": { who: "buyer", text: "Good evening. I believe you have something of mine." },
  "end-stay": rae("It isn’t yours, and it isn’t for sale. But don’t go. You’ll want to hear this."),
  "end-who": rae("I’ve asked all five of them to come. They’ve all done something wrong. But only one of them planned it. Who was it?"),
  "end-who-curator": { who: "curator", text: "Me? I forgot to lock a case! That is all I did, I promise you." },
  "end-who-groundsman": { who: "groundsman", text: "All I did was bring a key. Look at my hands. Do I look like I sell gold?" },
  "end-who-captain": { who: "captain", text: "I carried it, and I’m sorry. But I never planned any of this." },
  "end-who-commentator": { who: "commentator", text: "I wrote one little note! And I was told to write it." },
  "end-who-owner": { who: "owner", text: "Me? Be very careful what you say next. I own this team." },
  "end-rich": { who: "owner", text: "Look at this suit. I’m a rich man. Why would I steal my own cup?" },
  "end-rich-ask": rae("He isn’t as rich as he looks. Which clue proves it?"),
  "end-rich-caught": { who: "owner", text: "All right, so I’ve got a few debts. Everybody’s got debts." },
  "end-sold": { who: "owner", text: "And nobody has ever sold that cup. It belongs to this stadium." },
  "end-sold-ask": rae("Then why is there a buyer at the door? Which clue proves it was sold?"),
  "end-sold-caught": { who: "owner", text: "That was a private sale. Private!" },
  "end-one": { who: "owner", text: "It doesn’t matter. There’s only one cup, and it was in my safe. You all saw it." },
  "end-one-ask": rae("Only one? Which clue proves that somebody made another?"),
  "end-one-caught": { who: "owner", text: "Fine! I had a copy made. It fooled every one of you." },
  "end-nothing": { who: "owner", text: "Is that the best you can do?" },
  "end-none": rae("I know that’s a lie. But I never found the proof."),
  "end-black": { who: "owner", text: "And that thing on the stand was black this morning. It’s only another copy. Prove that it isn’t!" },
  "end-winner-no": rae("No. That’s not the name I can see on it."),
  "end-strong-caught": rae("I gave the police my whole notebook, and he didn’t have one answer left. He and the buyer went away in the same car."),
  "end-strong-final": rae("Then they asked me to carry the cup out, in front of the whole stadium. The real one. And I didn’t drop it."),
  "end-solid-caught": rae("It was a solid case, and he couldn’t talk his way out of it. But while we were all watching him, the buyer slipped away."),
  "end-solid-final": rae("Still, the real cup was out there before the toss, with every name on it right. Not bad for one night’s work."),
  "end-weak-free": rae("I knew it was him. But I couldn’t prove enough of it. So he smiled, and he walked out to his seat."),
  "end-weak-final": rae("At least the real cup was back before the toss. And I’m not finished with him yet."),
  "after-curator": rae("Mr Mehra locks the case at eleven now. Then he goes back and checks it, twice."),
  "after-groundsman": rae("Mr Das got his wheelbarrow back. Nobody borrows his keys any more."),
  "after-captain": rae("Kabir Sethi told his team about his ankle. He watched the final from the bench, and slept well for the first time in weeks."),
  "after-commentator": rae("Vivek Walia lost his microphone. He’s writing a book about it, and nobody believes a word."),
  "after-owner-strong": rae("Ranjit Bhandari is waiting for his trial, and so is the buyer. The team has a new owner."),
  "after-owner-solid": rae("Ranjit Bhandari is waiting for his trial. The buyer hasn’t been seen since."),
  "after-owner-weak": rae("Ranjit Bhandari still owns the team. For now."),
};
/** What everybody did next. */
export const afterLine = (who: SuspectId, ending: Ending): string => (who === "owner" ? `after-owner-${ending}` : `after-${who}`);

const said = (texts: Record<string, string>) => Object.fromEntries(Object.entries(texts).map(([id, text]) => [id, rae(text)]));
export const LINES: Record<string, Line> = { ...FILM, ...STORY, ...TUNNEL, ...DRESSING, ...PRESS, ...SUITE, ...RECORDS, ...SHELF, ...CALLS, ...ENDING, ...said(GUIDE), ...said(NOTES), ...said(TOTALS) };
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
export type PackId = GuidePack | "calls" | "film" | "story" | "tunnel" | "dressing" | "press" | "suite" | "records" | "shelf" | "ending" | NumbersId | SafeId | RecordsId | OrderId | keyof typeof FAMILIES;
export const PACK_IDS = [...GUIDE_PACKS, "calls", "film", "story", "tunnel", "dressing", "press", "suite", "records", "shelf", "ending", ...Object.keys(NUMBERS), ...SAFE_IDS, ...RECORDS_IDS, ...ORDER_IDS, ...Object.keys(FAMILIES)] as PackId[];

const LIST_PACKS = new Map<string, SafeId | RecordsId | OrderId>([
  ...ORDER_IDS.flatMap((topic) => Object.keys(orderLines(topic)).map((id) => [id, topic] as const)),
  ...SAFE_IDS.flatMap((topic) => Object.keys(safeLines(topic)).map((id) => [id, topic] as const)),
  ...RECORDS_IDS.flatMap((topic) => Object.keys(recordLines(topic)).map((id) => [id, topic] as const)),
]);
const NUMBER_PACKS = Object.keys(NUMBERS) as NumbersId[];
const onTheWall = (id: string) => Number(/^winner-season-(\d+)$/.exec(id)?.[1] ?? Infinity) <= SEASONS;

/** Which download holds the recording of a line or a question. */
export function packOf(id: string): PackId {
  const guide = guidePackOf(id);
  if (guide) return guide;
  // The answer to a question comes with the question.
  if (id.startsWith("answer-")) return packOf(id.slice(7));
  if (id in FILM) return "film";
  if (id in TUNNEL) return "tunnel";
  if (id in DRESSING) return "dressing";
  if (id in PRESS) return "press";
  if (id in SUITE || id.startsWith("cup-fake-")) return "suite";
  if (id in RECORDS) return "records";
  if (id in SHELF) return "shelf";
  if (id in CALLS) return "calls";
  if (id in ENDING || /^end-(ask|real)-\d+$/.test(id)) return "ending";
  const list = LIST_PACKS.get(id);
  if (list) return list;
  const numbers = NUMBER_PACKS.find((topic) => id.startsWith(`ask-${topic}-`) || NUMBERS[topic].some((stat) => id === `list-${stat}` || id.startsWith(`tell-${stat}-`)));
  if (numbers) return numbers;
  if (id in STORY || id.startsWith("board-found-") || onTheWall(id)) return "story";
  return (Object.keys(FAMILIES) as (keyof typeof FAMILIES)[]).find((name) => FAMILIES[name].test(id)) ?? "story";
}

/** What Rae says when an answer has to be given away. */
export const answerLine = (question: Question): string => `answer-${question.id}`;
export const answerText = (question: Question): string => `It was ${question.answers.join(" or ")}.`;

/** What Rae says when the winners' board is right. */
export const boardFound = (question: Question): Line =>
  rae(`${question.answers.join(" or ")}! And look, there was a note behind the board: “Tunnel, midnight. Bring the key.”`);

/** What Rae says on finding the wrong winner on the cup. */
export const cupFake = (questions: readonly Question[], season: number): Line =>
  rae(`${onTheCup(questions, season).find((one) => one.season === season)!.right} won season ${season}. Whoever made this got it wrong. It isn’t the real cup at all.`);

/** The last question: what the real cup says about the season that is wrong on the copy. */
export const endAsk = (season: number): Line => rae(`The copy has the wrong winner for season ${season}. The real cup won’t. So who won season ${season}?`);
export const endReal = (questions: readonly Question[], season: number): Line =>
  rae(`${onTheCup(questions, season).find((one) => one.season === season)!.right}. And that’s what it says right here, cut deep into the gold. This is the real cup.`);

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
  for (const topic of topics) for (const question of questionsFor(topic, questions, SEASONS)) {
    add(question.id, rae(question.text));
    add(answerLine(question), rae(answerText(question)));
  }
  for (const topic of NUMBER_PACKS) for (const [id, text] of Object.entries(numberLines(topic))) add(id, { who: "commentator", text });
  for (const topic of SAFE_IDS) for (const [id, line] of Object.entries(safeLines(topic))) add(id, line);
  for (const topic of RECORDS_IDS) for (const [id, line] of Object.entries(recordLines(topic))) add(id, line);
  for (const topic of ORDER_IDS) for (const [id, text] of Object.entries(orderLines(topic))) add(id, rae(text));
  for (const season of CUP_SEASONS) {
    add(`cup-fake-${season}`, cupFake(questions, season));
    add(`end-ask-${season}`, endAsk(season));
    add(`end-real-${season}`, endReal(questions, season));
  }
  return all;
}
