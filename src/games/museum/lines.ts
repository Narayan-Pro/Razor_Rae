// Everything that is said aloud, and by whom. The recordings are made from this list by art/voices,
// so after changing a line here, record it again. A test checks that the words and recordings agree.
import type { Question } from "../quiz/engine";
import { questionsFor, SECRETS, TOPICS } from "./interview";
import { CLUES, SEASONS, winners } from "./plot";

export type Speaker = "rae" | "curator" | "skip";
export interface Line {
  who: Speaker;
  text: string;
}

const rae = (text: string): Line => ({ who: "rae", text });
const curator = (text: string): Line => ({ who: "curator", text });

export const YES = ["Quite right.", "Yes, yes. Of course.", "You do know your cricket.", "Correct. Oh dear."];
export const NO = ["Ha! No.", "Certainly not.", "Wrong, I’m afraid.", "Oh, come now."];

export const STORY: Record<string, Line> = {
  intro: rae("It’s the night before the final, and the cup has vanished. I’ve got until the toss to find it. Somebody in this stadium knows something."),
  ...Object.fromEntries(Object.entries(CLUES).map(([id, clue]) => [`clue-${id}`, rae(clue.says)])),
  "board-ask": rae("Somebody took one of the plates. If I know the team, I can work out why."),
  "board-hint": { who: "skip", text: "Stay calm. It’s one of these three." },
  "door-shut": rae("It’s locked. I need a better case before anyone gives me the key."),
  "door-open": rae("Boots, a key and a midnight meeting. Somebody at this ground knows where the cup went."),
  "curator-hello": curator("A terrible business. I locked that case myself, at eleven."),
  "curator-glass": curator("The glass isn’t broken? How odd. I’m sure I locked it."),
  "curator-how": rae("He loves talking cricket. The more I get right, the more he’ll let slip."),
  ...Object.fromEntries(SECRETS.map((secret) => [`secret-${secret.after}`, curator(secret.says)])),
  ...Object.fromEntries(YES.map((text, i) => [`yes-${i}`, curator(text)])),
  ...Object.fromEntries(NO.map((text, i) => [`no-${i}`, curator(text)])),
};

export type PackId = "story" | (typeof TOPICS)[number]["id"];

/** What Rae says when the winners' board is right. */
export const boardFound = (question: Question): Line =>
  rae(`${question.answers.join(" or ")}! And look, there was a note behind the board: “Tunnel, midnight. Bring the key.”`);

/** Every line, sorted into the files they are downloaded in. */
export function packs(questions: readonly Question[]): Record<PackId, Record<string, Line>> {
  const ask = (list: Question[]) => Object.fromEntries(list.map((question) => [question.id, rae(question.text)]));
  const board = winners(questions);
  return {
    story: { ...STORY, ...ask(board), ...Object.fromEntries(board.map((question, i) => [`board-found-${i + 1}`, boardFound(question)])) },
    ...(Object.fromEntries(TOPICS.map(({ id }) => [id, ask(questionsFor(id, questions, SEASONS))])) as Record<(typeof TOPICS)[number]["id"], Record<string, Line>>),
  };
}
