// The story and scoring of the museum, kept apart from the 3D so they can be tested.
import type { Question } from "../quiz/engine";
import { answerPoints, TOPICS, type TopicId } from "./interview";

export type PlaceId = "curator" | "case" | "prints" | "book" | "balls" | "board" | "door";
export type Face = "smirk" | "oh" | "grin" | "worried" | "stern";

/** Change these numbers to change the balance. A wrong answer never ends the game or sends the player back. */
export const RULES = {
  cluePoints: 2,
  boardPoints: 10,
  wrongCost: 2,
  hintCost: 2,
  /** The board always pays at least this much, however many tries it takes. */
  boardLeast: 4,
  /** Evidence needed to open the tunnel. An excellent board is enough alone, and so is an average one plus the clues. */
  doorNeeds: 10,
};

export interface Clue {
  /** The name on the marker in the room. */
  place: string;
  /** The line in the notebook. */
  note: string;
  says: string;
  face: Face;
}

export const CLUES: Record<Exclude<PlaceId, "board" | "door" | "curator">, Clue> = {
  case: {
    place: "Empty case",
    note: "The glass isn’t broken. Did the thief have a key?",
    says: "The cup’s gone, but the glass isn’t broken. Did somebody have a key?",
    face: "oh",
  },
  prints: {
    place: "Boot prints",
    note: "Muddy cricket boots went from the case to the tunnel.",
    says: "Mud, and rows of studs. Somebody walked out of here in cricket boots, straight to the tunnel.",
    face: "smirk",
  },
  book: {
    place: "Visitors’ book",
    note: "Someone signed in at 11:52 pm, then rubbed out their name.",
    says: "The last visitor signed in at 11:52 pm. The name’s been rubbed out.",
    face: "oh",
  },
  balls: {
    place: "Old match balls",
    note: "The thief left everything else, so they only wanted the cup.",
    says: "Three famous old balls, and nobody touched them. The thief only came for the cup.",
    face: "smirk",
  },
};

export const BOARD_NOTE = "A note behind the winners’ board: “Tunnel, midnight. Bring the key.”";

export interface Case {
  clues: (keyof typeof CLUES)[];
  /** Which season's plate is missing from the winners' board. */
  season: number;
  misses: string[];
  hinted: boolean;
  /** Points from the board, once it is answered. */
  board: number | null;
  /** How the talk with the curator went, once it is over. */
  curator: { topic: TopicId; right: number } | null;
  finished: boolean;
}

export const SEASONS = 10;

export function newCase(random: () => number = Math.random): Case {
  return { clues: [], season: 1 + Math.floor(random() * SEASONS), misses: [], hinted: false, board: null, curator: null, finished: false };
}

export const isClue = (id: PlaceId): id is keyof typeof CLUES => id in CLUES;

export function findClue(state: Case, id: keyof typeof CLUES): Case {
  return state.clues.includes(id) ? state : { ...state, clues: [...state.clues, id] };
}

/** What a right answer on the board is worth now. */
export function boardWorth(state: Case): number {
  const lost = state.misses.length * RULES.wrongCost + (state.hinted ? RULES.hintCost : 0);
  return Math.max(RULES.boardLeast, RULES.boardPoints - lost);
}

export function boardWrong(state: Case, typed: string): Case {
  return state.board === null ? { ...state, misses: [...state.misses, typed] } : state;
}

export function boardRight(state: Case): Case {
  return state.board === null ? { ...state, board: boardWorth(state) } : state;
}

export const callSkip = (state: Case): Case => (state.board === null ? { ...state, hinted: true } : state);

export function evidence(state: Case): number {
  return state.clues.length * RULES.cluePoints + (state.board ?? 0) + answerPoints(state.curator?.right ?? 0);
}

/** The first talk is the one that counts. */
export function questioned(state: Case, topic: TopicId, right: number): Case {
  return state.curator ? state : { ...state, curator: { topic, right } };
}

export const doorOpens = (state: Case): boolean => evidence(state) >= RULES.doorNeeds;

/** The winners' board, first season first, taken from the approved quiz questions. */
export function winners(questions: readonly Question[]): Question[] {
  return Array.from({ length: SEASONS }, (_, i) => {
    const question = questions.find((q) => q.id === `winner-season-${i + 1}`);
    if (!question) throw new Error(`No approved question for season ${i + 1}`);
    return question;
  });
}

/** Skip's hint: the right team and two others, in an order that gives nothing away. */
export function choices(board: readonly Question[], season: number): string[] {
  const right = board[season - 1]!.answers[0]!;
  const others = [...new Set(board.map((q) => q.answers[0]!))].filter((team) => !board[season - 1]!.answers.includes(team));
  const first = (season * 7) % others.length;
  return [right, others[first]!, others[(first + 1) % others.length]!].sort();
}

/** Reads a saved game, or gives nothing if it is missing or damaged. */
export function readCase(saved: string | null): Case | null {
  try {
    const value = JSON.parse(saved ?? "null") as Partial<Case> | null;
    if (!value || !Array.isArray(value.clues) || !Array.isArray(value.misses)) return null;
    const { season, board } = value;
    const talk = value.curator;
    const curator = talk && TOPICS.some(({ id }) => id === talk.topic) && Number.isInteger(talk.right) && talk.right >= 0 ? { topic: talk.topic, right: talk.right } : null;
    if (!Number.isInteger(season) || season! < 1 || season! > SEASONS) return null;
    if (board !== null && typeof board !== "number") return null;
    const clues = [...new Set(value.clues)].filter((id) => typeof id === "string" && id in CLUES);
    return { clues, season: season!, misses: value.misses.map(String), hinted: value.hinted === true, board, curator, finished: value.finished === true };
  } catch {
    return null;
  }
}
