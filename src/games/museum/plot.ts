// The story and scoring of the museum, kept apart from the 3D so they can be tested.
import type { Question } from "../quiz/engine";
import { answerPoints, INTERVIEW, SUSPECT_IDS, SUSPECTS, told, type SuspectId, type TopicId } from "./interview";

export type AreaId = "museum" | "tunnel" | "dressing" | "press";
export type ClueId = "case" | "prints" | "book" | "balls" | "keys" | "boots" | "barrow" | "ice" | "locker" | "bin" | "script" | "pad" | "trunk";
export type PlaceId = ClueId | SuspectId | "board" | "door" | "back" | "pitch" | "dressing" | "exit" | "stairs" | "down";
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
  /** Taken off for each wrong clue held up against a lie, which always pays at least the smallest amount. */
  lieWrongCost: 1,
  lieLeast: 1,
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
  ice: {
    place: "Ice bucket",
    note: "Fresh ice and a bandage. Somebody is treating a bad ankle in the dressing room.",
    says: "Fresh ice, and a bandage. Somebody’s treating a bad ankle in here.",
    face: "smirk",
  },
  locker: {
    place: "Captain’s locker",
    note: "The captain’s boots aren’t in his locker. They’re the muddy pair in the tunnel.",
    says: "Everybody’s boots are in their lockers, except the captain’s. His are the muddy pair in the tunnel.",
    face: "oh",
  },
  bin: {
    place: "Rubbish bin",
    note: "A note in the bin: “Move the cup tonight, or everyone hears about your ankle.”",
    says: "“Move the cup tonight, or everyone hears about your ankle.” So the captain’s being threatened.",
    face: "oh",
  },
  script: {
    place: "Tomorrow’s script",
    note: "The commentator’s script says the cup was stolen. It was printed at 10:40 pm, before it happened.",
    says: "“The cup has been stolen.” That’s his script for tomorrow. But it was printed at twenty to eleven, before anybody took it.",
    face: "oh",
  },
  pad: {
    place: "Notepad",
    note: "The threat to the captain was written on the commentator’s notepad.",
    says: "A page is torn out, but the pen pressed through. “Move the cup tonight, or everyone hears about your ankle.”",
    face: "smirk",
  },
  trunk: {
    place: "Camera case",
    note: "Straw, and a round hollow in the foam. The cup was hidden in a camera case in the press box.",
    says: "There’s straw in here, and a round hollow in the foam. The cup was hidden in this case.",
    face: "oh",
  },
};

export const AREAS: Record<AreaId, { clues: ClueId[]; places: PlaceId[] }> = {
  museum: { clues: ["case", "prints", "book", "balls"], places: ["curator", "case", "prints", "book", "balls", "board", "door"] },
  tunnel: { clues: ["keys", "boots", "barrow"], places: ["groundsman", "keys", "boots", "barrow", "dressing", "pitch", "back"] },
  dressing: { clues: ["ice", "locker", "bin"], places: ["captain", "ice", "locker", "bin", "exit"] },
  press: { clues: ["script", "pad", "trunk"], places: ["commentator", "script", "pad", "trunk", "stairs", "down"] },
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
  captain: Talk | null;
  commentator: Talk | null;
  /** Each lie: the clues that did not prove it, and the points once one did. */
  lies: Record<LieId, { misses: ProofId[]; points: number | null }>;
  /** Quiz questions that have come up, so that they do not come up again. */
  asked: string[];
  /** The tunnel door has been opened. */
  finished: boolean;
}

type ProofId = ClueId | "board" | "borrowed";
export type LieId = "key" | "room" | "fit" | "alone" | "news";

export interface Lie {
  who: SuspectId;
  /** Only these notes show that it is a lie. */
  proofs: ProofId[];
  /** Notes that can be offered beside the proof. Any that could also seem to prove it must be left out. */
  others: ProofId[];
  points: number;
  /** More time to question them, once they have been caught out. The commentator lets a wrong call go instead. */
  seconds: number;
  spare?: number;
  note: string;
}

export const LIES: Record<LieId, Lie> = {
  key: {
    who: "groundsman",
    proofs: ["keys", "borrowed"],
    others: ["boots", "board", "prints", "barrow", "case", "balls", "book"],
    points: 4,
    seconds: 15,
    note: "The groundsman lied. He had the tunnel key all along.",
  },
  room: {
    who: "captain",
    proofs: ["locker"],
    others: ["ice", "balls", "book", "case"],
    points: 2,
    seconds: 5,
    note: "The captain lied. He left the dressing room tonight.",
  },
  fit: {
    who: "captain",
    proofs: ["ice"],
    others: ["barrow", "book", "locker", "case", "balls"],
    points: 2,
    seconds: 5,
    note: "The captain lied. He’s hurt, and he’s hiding it.",
  },
  alone: {
    who: "captain",
    proofs: ["bin"],
    others: ["locker", "case", "barrow", "ice", "balls", "book"],
    points: 2,
    seconds: 5,
    note: "The captain lied. Somebody told him to move the cup.",
  },
  news: {
    who: "commentator",
    proofs: ["script"],
    others: ["locker", "balls", "keys", "ice", "book", "case", "barrow"],
    points: 4,
    seconds: 0,
    spare: 1,
    note: "The commentator lied. He knew about the theft before it happened.",
  },
};
const LIE_IDS = Object.keys(LIES) as LieId[];
export const liesOf = (who: SuspectId) => LIE_IDS.filter((id) => LIES[id].who === who);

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
    captain: null,
    commentator: null,
    lies: noLies(),
    asked: [],
    finished: false,
  };
}

function noLies(): Case["lies"] {
  return Object.fromEntries(LIE_IDS.map((id) => [id, { misses: [], points: null }])) as unknown as Case["lies"];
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
  return state.clues.length * RULES.cluePoints + (state.board ?? 0) + LIE_IDS.reduce((sum, id) => sum + (state.lies[id].points ?? 0), 0) + talks;
}

/** The most evidence there is to find so far. */
export const MOST = Object.keys(CLUES).length * RULES.cluePoints + RULES.boardPoints + LIE_IDS.reduce((sum, id) => sum + LIES[id].points, 0) + SUSPECT_IDS.length * answerPoints(INTERVIEW.mostAnswers);

export const cluesIn = (state: Case, area: AreaId): number => state.clues.filter((id) => AREAS[area].clues.includes(id)).length;

/** The first talk is the one that counts. */
export function questioned(state: Case, who: SuspectId, topic: TopicId, right: number, asked: string[] = []): Case {
  return state[who] ? state : { ...state, [who]: { topic, right }, asked: [...new Set([...state.asked, ...asked])] };
}

/** Clues to hold up against a lie: one that proves it, if Rae has one, and up to three that do not. */
export function accusations(state: Case, lie: LieId): { id: ProofId; note: string; proves: boolean }[] {
  const has: { id: ProofId; note: string }[] = state.clues.map((id) => ({ id, note: CLUES[id].note }));
  if (state.board !== null) has.push({ id: "board", note: BOARD_NOTE });
  const borrowed = SUSPECTS.curator.secrets[2]!;
  if (state.curator && told("curator", state.curator.right).includes(borrowed)) has.push({ id: "borrowed", note: borrowed.note });
  const proof = LIES[lie].proofs.map((id) => has.find((one) => one.id === id)).find(Boolean);
  const others = LIES[lie].others.flatMap((id) => has.filter((one) => one.id === id)).slice(0, 3);
  return [...(proof ? [{ ...proof, proves: true }] : []), ...others.map((one) => ({ ...one, proves: false }))].sort((a, b) => a.note.localeCompare(b.note));
}

export const lieWorth = (state: Case, lie: LieId): number => Math.max(RULES.lieLeast, LIES[lie].points - state.lies[lie].misses.length * RULES.lieWrongCost);

export function accuse(state: Case, lie: LieId, id: ProofId): Case {
  const { misses, points } = state.lies[lie];
  if (points !== null || misses.includes(id)) return state;
  const proves = accusations(state, lie).some((one) => one.id === id && one.proves);
  return { ...state, lies: { ...state.lies, [lie]: proves ? { misses, points: lieWorth(state, lie) } : { misses: [...misses, id], points } } };
}

/** More seconds for questioning somebody, for the lies they have been caught in. */
export const caughtSeconds = (state: Case, who: SuspectId): number =>
  liesOf(who).reduce((sum, id) => sum + (state.lies[id].points === null ? 0 : LIES[id].seconds), 0);

/** The groundsman is the one who points Rae to the dressing room. */
export const dressingOpens = (state: Case): boolean => state.groundsman !== null;

/** The captain's story leads up to the press box. */
export const pressOpens = (state: Case): boolean => state.captain !== null;

/** How many wrong calls the commentator has to let go. */
export const spareCalls = (state: Case): number => liesOf("commentator").reduce((sum, id) => sum + (state.lies[id].points === null ? 0 : (LIES[id].spare ?? 0)), 0);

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
    // Games saved before the captain came had one lie, the groundsman's.
    const value = JSON.parse(saved ?? "null") as (Partial<Case> & { lie?: Case["lies"][LieId] }) | null;
    if (!value || !Array.isArray(value.clues) || !Array.isArray(value.misses)) return null;
    const { season, board } = value;
    if (!Number.isInteger(season) || season! < 1 || season! > SEASONS) return null;
    if (board !== null && typeof board !== "number") return null;
    const talk = (who: SuspectId): Talk | null => {
      const { topic, right } = value[who] ?? {};
      return SUSPECTS[who].topics.some(({ id }) => id === topic) && Number.isInteger(right) && right! >= 0 ? { topic: topic!, right: right! } : null;
    };
    const words = (list: unknown) => (Array.isArray(list) ? list.map(String) : []);
    const finished = value.finished === true;
    const [groundsman, captain] = [talk("groundsman"), talk("captain")];
    const lies = noLies();
    for (const id of LIE_IDS) {
      const was = value.lies?.[id] ?? (id === "key" ? value.lie : undefined);
      lies[id] = { misses: words(was?.misses) as ProofId[], points: typeof was?.points === "number" ? was.points : null };
    }
    const area = finished && (value.area === "tunnel" || (value.area === "dressing" && groundsman) || (value.area === "press" && captain)) ? value.area : "museum";
    return {
      area,
      clues: [...new Set(value.clues)].filter((id) => typeof id === "string" && id in CLUES),
      season: season!,
      misses: value.misses.map(String),
      hinted: value.hinted === true,
      board,
      curator: talk("curator"),
      groundsman,
      captain,
      commentator: talk("commentator"),
      lies,
      asked: words(value.asked),
      finished,
    };
  } catch {
    return null;
  }
}
