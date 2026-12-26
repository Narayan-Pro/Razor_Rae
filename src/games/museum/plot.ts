// The story and scoring of the museum, kept apart from the 3D so they can be tested.
import type { Question } from "../quiz/engine";
import { answerPoints, INTERVIEW, SUSPECT_IDS, SUSPECTS, told, type SuspectId, type TopicId } from "./interview";

export type AreaId = "museum" | "tunnel";
export type ClueId = "case" | "prints" | "book" | "balls" | "keys" | "boots" | "barrow";
export type PlaceId = ClueId | SuspectId | "board" | "door" | "back" | "pitch";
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
  /** For picking the clue that proves the groundsman is lying. */
  liePoints: 4,
  lieWrongCost: 1,
  lieLeast: 1,
  /** More time to question him, once he has been caught out. */
  lieSeconds: 15,
};

export interface Clue {
  /** The name on the marker in the room. */
  place: string;
  /** The line in the notebook. */
  note: string;
  says: string;
  face: Face;
}

export const CLUES: Record<ClueId, Clue> = {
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
  keys: {
    place: "Key book",
    note: "The groundsman signed for the tunnel key at 11:30 pm and never gave it back.",
    says: "The tunnel key. Signed out at half past eleven, by the groundsman. It never came back.",
    face: "oh",
  },
  boots: {
    place: "Muddy boots",
    note: "The muddy cricket boots have an ankle support in one of them. The groundsman wears work boots.",
    says: "Cricket boots, still wet with mud. And there’s an ankle support in this one. These aren’t the groundsman’s.",
    face: "smirk",
  },
  barrow: {
    place: "Wheelbarrow",
    note: "Something round sat in the straw. The cup left in the wheelbarrow.",
    says: "There’s a round dent in the straw, just the size of the cup. So that’s how it left.",
    face: "oh",
  },
};

export const AREAS: Record<AreaId, { clues: ClueId[]; places: PlaceId[] }> = {
  museum: { clues: ["case", "prints", "book", "balls"], places: ["curator", "case", "prints", "book", "balls", "board", "door"] },
  tunnel: { clues: ["keys", "boots", "barrow"], places: ["groundsman", "keys", "boots", "barrow", "pitch", "back"] },
};

export const BOARD_NOTE = "A note behind the winners’ board: “Tunnel, midnight. Bring the key.”";

export interface Talk {
  topic: TopicId;
  right: number;
}

export interface Case {
  area: AreaId;
  clues: ClueId[];
  /** Which season's plate is missing from the winners' board. */
  season: number;
  misses: string[];
  hinted: boolean;
  /** Points from the board, once it is answered. */
  board: number | null;
  /** How the talk with each suspect went, once it is over. */
  curator: Talk | null;
  groundsman: Talk | null;
  /** The groundsman's lie: the clues that did not prove it, and the points once one did. */
  lie: { misses: ProofId[]; points: number | null };
  /** Quiz questions that have come up, so that they do not come up again. */
  asked: string[];
  /** The tunnel door has been opened. */
  finished: boolean;
}

export const SEASONS = 10;

export function newCase(random: () => number = Math.random): Case {
  return {
    area: "museum",
    clues: [],
    season: 1 + Math.floor(random() * SEASONS),
    misses: [],
    hinted: false,
    board: null,
    curator: null,
    groundsman: null,
    lie: { misses: [], points: null },
    asked: [],
    finished: false,
  };
}

export const isClue = (id: string): id is ClueId => id in CLUES;

export function findClue(state: Case, id: ClueId): Case {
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
  const talks = SUSPECT_IDS.reduce((sum, who) => sum + answerPoints(state[who]?.right ?? 0), 0);
  return state.clues.length * RULES.cluePoints + (state.board ?? 0) + (state.lie.points ?? 0) + talks;
}

/** The most evidence there is to find so far. */
export const MOST = Object.keys(CLUES).length * RULES.cluePoints + RULES.boardPoints + RULES.liePoints + SUSPECT_IDS.length * answerPoints(INTERVIEW.mostAnswers);

export const cluesIn = (state: Case, area: AreaId): number => state.clues.filter((id) => AREAS[area].clues.includes(id)).length;

/** The first talk is the one that counts. */
export function questioned(state: Case, who: SuspectId, topic: TopicId, right: number, asked: string[] = []): Case {
  return state[who] ? state : { ...state, [who]: { topic, right }, asked: [...new Set([...state.asked, ...asked])] };
}

// The groundsman says that he never touched the key. Only these two notes show that he did.
type ProofId = ClueId | "board" | "borrowed";
const PROOFS: ProofId[] = ["keys", "borrowed"];

/** Clues to hold up against his lie: one that proves it, if Rae has one, and up to three that do not. */
export function accusations(state: Case): { id: ProofId; note: string; proves: boolean }[] {
  const has: { id: ProofId; note: string }[] = state.clues.map((id) => ({ id, note: CLUES[id].note }));
  if (state.board !== null) has.push({ id: "board", note: BOARD_NOTE });
  const borrowed = SUSPECTS.curator.secrets[2]!;
  if (state.curator && told("curator", state.curator.right).includes(borrowed)) has.push({ id: "borrowed", note: borrowed.note });
  const proof = PROOFS.map((id) => has.find((one) => one.id === id)).find(Boolean);
  const others = ["boots", "board", "prints", "barrow", "case", "balls", "book"].flatMap((id) => has.filter((one) => one.id === id)).slice(0, 3);
  return [...(proof ? [{ ...proof, proves: true }] : []), ...others.map((one) => ({ ...one, proves: false }))].sort((a, b) => a.note.localeCompare(b.note));
}

export const lieWorth = (state: Case): number => Math.max(RULES.lieLeast, RULES.liePoints - state.lie.misses.length * RULES.lieWrongCost);

export function accuse(state: Case, id: ProofId): Case {
  if (state.lie.points !== null || state.lie.misses.includes(id)) return state;
  const proves = accusations(state).some((one) => one.id === id && one.proves);
  return { ...state, lie: proves ? { ...state.lie, points: lieWorth(state) } : { ...state.lie, misses: [...state.lie.misses, id] } };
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
    const { season, board, lie } = value;
    if (!Number.isInteger(season) || season! < 1 || season! > SEASONS) return null;
    if (board !== null && typeof board !== "number") return null;
    const talk = (who: SuspectId): Talk | null => {
      const { topic, right } = value[who] ?? {};
      return SUSPECTS[who].topics.some(({ id }) => id === topic) && Number.isInteger(right) && right! >= 0 ? { topic: topic!, right: right! } : null;
    };
    const words = (list: unknown) => (Array.isArray(list) ? list.map(String) : []);
    const finished = value.finished === true;
    return {
      area: finished && value.area === "tunnel" ? "tunnel" : "museum",
      clues: [...new Set(value.clues)].filter((id) => typeof id === "string" && id in CLUES),
      season: season!,
      misses: value.misses.map(String),
      hinted: value.hinted === true,
      board,
      curator: talk("curator"),
      groundsman: talk("groundsman"),
      lie: { misses: words(lie?.misses) as ProofId[], points: typeof lie?.points === "number" ? lie.points : null },
      asked: words(value.asked),
      finished,
    };
  } catch {
    return null;
  }
}
