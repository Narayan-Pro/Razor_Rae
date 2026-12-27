// The story and scoring of the museum, kept apart from the 3D so they can be tested.
import type { Question } from "../quiz/engine";
import { FINALE_MOST, finalePoints, readFinale, type EndProof, type Finale } from "./finale";
import { drawerPoints, CABINET, isOpen, readDrawers, type Drawers } from "./records";
import { PAIRS, ORDER, readShelf, type Shelf } from "./order";
import { answerPoints, INTERVIEW, SUSPECT_IDS, SUSPECTS, told, type SuspectId, type TopicId } from "./interview";

export type AreaId = "museum" | "tunnel" | "dressing" | "press" | "suite" | "records";
export type ClueId = "case" | "prints" | "book" | "balls" | "keys" | "boots" | "barrow" | "ice" | "locker" | "bin" | "script" | "pad" | "trunk" | "bills" | "brochure" | "straw" | "ledger" | "mould" | "machine";
export type PlaceId = ClueId | SuspectId | "board" | "door" | "back" | "pitch" | "dressing" | "exit" | "stairs" | "down" | "safe" | "leave" | "bookcase" | "cabinet" | "out" | "shelf";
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
  /** For finding the wrong winner on the cup. */
  cupPoints: 6,
  cupWrongCost: 2,
  cupLeast: 2,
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
  bills: {
    place: "Owner’s desk",
    note: "The owner’s desk is covered in unpaid bills. He’s in serious debt.",
    says: "Final warning. Final warning. This one’s from the bank. For a rich man, he owes a lot of money.",
    face: "oh",
  },
  brochure: {
    place: "Sale brochure",
    note: "A sale brochure on the owner’s table. A gold cricket cup was sold in private three weeks ago.",
    says: "A sale brochure, with one page folded down. “A gold cricket cup. Sold in private, three weeks ago.” That can’t be right.",
    face: "oh",
  },
  straw: {
    place: "Straw on the rug",
    note: "Fresh straw under the owner’s safe. Something was put in there tonight.",
    says: "Fresh straw, right under the safe. The same straw as in the camera case. So something went in there tonight.",
    face: "smirk",
  },
  ledger: {
    place: "Sales book",
    note: "The owner’s sales book. The real cup was sold and paid for, but nobody has collected it yet.",
    says: "The owner’s sales book. “One gold cup. Sold, and paid in full.” But look at the last box. Nobody’s collected it yet.",
    face: "oh",
  },
  mould: {
    place: "Workbench",
    note: "A plaster mould of the cup, and gold paint that’s still wet. The copy was made in the records room.",
    says: "A plaster mould, the exact shape of the cup. And this gold paint’s still wet. The copy was made right here.",
    face: "smirk",
  },
  machine: {
    place: "Answering machine",
    note: "A message from the buyer: “I’ll be there before the toss. Have my cup ready.”",
    says: "One new message. “I’ll be there before the toss. Have my cup ready.” So the buyer’s coming here, tomorrow.",
    face: "oh",
  },
};

export const AREAS: Record<AreaId, { clues: ClueId[]; places: PlaceId[] }> = {
  museum: { clues: ["case", "prints", "book", "balls"], places: ["curator", "case", "prints", "book", "balls", "board", "shelf", "door"] },
  tunnel: { clues: ["keys", "boots", "barrow"], places: ["groundsman", "keys", "boots", "barrow", "dressing", "pitch", "back"] },
  dressing: { clues: ["ice", "locker", "bin"], places: ["captain", "ice", "locker", "bin", "exit"] },
  press: { clues: ["script", "pad", "trunk"], places: ["commentator", "script", "pad", "trunk", "stairs", "down"] },
  suite: { clues: ["bills", "brochure", "straw"], places: ["owner", "safe", "bills", "brochure", "straw", "bookcase", "leave"] },
  records: { clues: ["ledger", "mould", "machine"], places: ["cabinet", "ledger", "mould", "machine", "out"] },
};

export const BOARD_NOTE = "A note behind the winners’ board: “Tunnel, midnight. Bring the key.”";

export const COPY_NOTE = "The stolen cup is a copy. One of its winners is wrong.";

export const SLIP_NOTE = "A slip in the last drawer: “The real cup. Hide it in the museum.” It never left the stadium.";

export const REAL_CUP_NOTE = "The real cup! It was in the museum all along, painted black, with four old ones around it.";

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
  owner: Talk | null;
  /** The stolen cup: the season with the wrong winner on it, the seasons blamed by mistake, and the points once it is found. */
  cup: { season: number; misses: number[]; points: number | null };
  /** The locked drawers in the records room, once a list is chosen. */
  drawers: Drawers | null;
  /** The old cups in the museum, once a list is chosen. */
  shelf: Shelf | null;
  /** The last scene, once the buyer has come. */
  finale: Finale | null;
  /** Each lie: the clues that did not prove it, and the points once one did. */
  lies: Record<LieId, { misses: ProofId[]; points: number | null }>;
  /** Quiz questions that have come up, so that they do not come up again. */
  asked: string[];
  /** The tunnel door has been opened. */
  finished: boolean;
}

type ProofId = ClueId | "board" | "borrowed";
export type LieId = "key" | "room" | "fit" | "alone" | "news" | "empty";

export interface Lie {
  who: SuspectId;
  /** Only these notes show that it is a lie. */
  proofs: ProofId[];
  /** Notes that can be offered beside the proof. Any that could also seem to prove it must be left out. */
  others: ProofId[];
  points: number;
  /** More time to question them, once they have been caught out. The commentator and the owner let one mistake go instead. */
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
  empty: {
    who: "owner",
    proofs: ["straw"],
    others: ["ice", "bills", "locker", "keys", "book", "balls"],
    points: 4,
    seconds: 0,
    spare: 1,
    note: "The owner lied. He opened his safe tonight.",
  },
};
const LIE_IDS = Object.keys(LIES) as LieId[];
export const liesOf = (who: SuspectId) => LIE_IDS.filter((id) => LIES[id].who === who);

export const SEASONS = 10;
/** The seasons on the stolen cup carry on from the ones on the museum wall. */
export const CUP_SEASONS = [11, 12, 13, 14, 15, 16, 17, 18, 19];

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
    owner: null,
    cup: { season: CUP_SEASONS[Math.floor(random() * CUP_SEASONS.length)]!, misses: [], points: null },
    drawers: null,
    shelf: null,
    finale: null,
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
  return state.clues.length * RULES.cluePoints + (state.board ?? 0) + (state.cup.points ?? 0) + (state.drawers ? drawerPoints(state.drawers) : 0) + (state.shelf?.points ?? 0) + finalePoints(state.finale) + LIE_IDS.reduce((sum, id) => sum + (state.lies[id].points ?? 0), 0) + talks;
}

/** The most evidence there is to find. */
export const MOST = Object.keys(CLUES).length * RULES.cluePoints + RULES.boardPoints + RULES.cupPoints + CABINET.drawers * CABINET.namePoints + PAIRS * ORDER.pairPoints + FINALE_MOST + LIE_IDS.reduce((sum, id) => sum + LIES[id].points, 0) + SUSPECT_IDS.length * answerPoints(INTERVIEW.mostAnswers);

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

/** The commentator is the one who sends Rae to the owner. */
export const suiteOpens = (state: Case): boolean => state.commentator !== null;

/** The safe opens once the five names are in, or once the owner has had enough. */
export const safeOpens = (state: Case): boolean => state.owner !== null;

/** The light behind the owner's bookcase shows once the cup has turned out to be a copy. */
export const recordsOpen = (state: Case): boolean => state.cup.points !== null;

/** The slip in the last drawer has been found. */
export const slipFound = (state: Case): boolean => state.drawers !== null && isOpen(state.drawers);

/** Nobody looks twice at the old cups until the slip says that somebody should. */
export const placesIn = (state: Case, area: AreaId): PlaceId[] => AREAS[area].places.filter((id) => id !== "shelf" || slipFound(state));

export const realCupFound = (state: Case): boolean => state.shelf !== null && state.shelf.lifted;

/** Everything Rae could hold up in the last scene, with its line in the notebook. */
export function endProofs(state: Case): Partial<Record<EndProof, string>> {
  const { owner } = state;
  const [, debts, sale] = SUSPECTS.owner.secrets;
  return {
    ...Object.fromEntries(state.clues.map((id) => [id, CLUES[id].note])),
    ...(owner && owner.right >= debts!.after ? { debts: debts!.note } : {}),
    ...(owner && owner.right >= sale!.after ? { sale: sale!.note } : {}),
    ...(state.cup.points === null ? {} : { copy: COPY_NOTE }),
  };
}

/** How many mistakes somebody has to let go, for being caught in a lie. */
export const spareCalls = (state: Case, who: SuspectId): number => liesOf(who).reduce((sum, id) => sum + (state.lies[id].points === null ? 0 : (LIES[id].spare ?? 0)), 0);

export const doorOpens = (state: Case): boolean => evidence(state) >= RULES.doorNeeds;

function winnerOf(questions: readonly Question[], season: number): Question {
  const question = questions.find((q) => q.id === `winner-season-${season}`);
  if (!question) throw new Error(`No approved question for season ${season}`);
  return question;
}

/** The winners' board, first season first, taken from the approved quiz questions. */
export const winners = (questions: readonly Question[]): Question[] => Array.from({ length: SEASONS }, (_, i) => winnerOf(questions, i + 1));

/** The winners cut into the stolen cup. The team beside the wrong season is a real winner from another year. */
export function onTheCup(questions: readonly Question[], wrong: number): { season: number; team: string; right: string }[] {
  const all = CUP_SEASONS.map((season) => ({ season, right: winnerOf(questions, season).answers[0]! }));
  const truth = all.find((one) => one.season === wrong)!.right;
  const others = [...new Set(all.map((one) => one.right))].filter((team) => team !== truth);
  return all.map((one) => ({ ...one, team: one.season === wrong ? others[(wrong * 5) % others.length]! : one.right }));
}

export const cupWorth = (state: Case): number => Math.max(RULES.cupLeast, RULES.cupPoints - state.cup.misses.length * RULES.cupWrongCost);

/** Rae says that this season on the cup is wrong. */
export function blame(state: Case, season: number): Case {
  const { cup } = state;
  if (cup.points !== null || cup.misses.includes(season)) return state;
  return { ...state, cup: season === cup.season ? { ...cup, points: cupWorth(state) } : { ...cup, misses: [...cup.misses, season] } };
}

/** The teams to choose from in the last scene: the right one, the wrong one from the copy, and two others. */
export function realWinners(questions: readonly Question[], season: number): { team: string; right: boolean }[] {
  const rows = onTheCup(questions, season);
  const { team: wrong, right } = rows.find((row) => row.season === season)!;
  const others = [...new Set(rows.map((row) => row.right))].filter((team) => team !== right && team !== wrong);
  return [right, wrong, ...others.slice(0, 2)].sort().map((team) => ({ team, right: team === right }));
}

/** Skip's hint: the right team and two others, in an order that gives nothing away. */
export function choices(board: readonly Question[], season: number): string[] {
  const right = board[season - 1]!.answers[0]!;
  const others = [...new Set(board.map((q) => q.answers[0]!))].filter((team) => !board[season - 1]!.answers.includes(team));
  const first = (season * 7) % others.length;
  return [right, others[first]!, others[(first + 1) % others.length]!].sort();
}

/** Games saved before the owner came have no cup, so they get a new one. */
function readCup(saved: Partial<Case["cup"]> | undefined): Case["cup"] {
  const cup = saved && CUP_SEASONS.includes(saved.season!) ? saved : newCase().cup;
  return {
    season: cup.season!,
    misses: Array.isArray(cup.misses) ? cup.misses.filter((season) => CUP_SEASONS.includes(season)) : [],
    points: typeof cup.points === "number" ? cup.points : null,
  };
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
    const [groundsman, captain, commentator] = [talk("groundsman"), talk("captain"), talk("commentator")];
    const lies = noLies();
    for (const id of LIE_IDS) {
      const was = value.lies?.[id] ?? (id === "key" ? value.lie : undefined);
      lies[id] = { misses: words(was?.misses) as ProofId[], points: typeof was?.points === "number" ? was.points : null };
    }
    const cup = readCup(value.cup);
    const shelf = readShelf(value.shelf);
    const area = finished && (value.area === "tunnel" || (value.area === "dressing" && groundsman) || (value.area === "press" && captain) || (value.area === "suite" && commentator) || (value.area === "records" && cup.points !== null)) ? value.area : "museum";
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
      commentator,
      owner: talk("owner"),
      cup,
      drawers: readDrawers(value.drawers),
      shelf,
      finale: shelf?.lifted ? readFinale(value.finale) : null,
      lies,
      asked: words(value.asked),
      finished,
    };
  } catch {
    return null;
  }
}
