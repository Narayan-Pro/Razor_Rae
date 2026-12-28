// Where to go and what to do next, and the lines that say so. Kept apart from the screen so it can be tested.
import { HELP } from "./helpers";
import { INTERVIEW, SUSPECT_IDS, SUSPECTS, untilNext, type SuspectId } from "./interview";
import { ORDER, PAIRS } from "./order";
import { AREAS, BOARD_NOTE, CLUES, COPY_NOTE, doorOpens, dressingOpens, isClue, LIES, MOST, pressOpens, REAL_CUP_NOTE, realCupFound, recordsOpen, RULES, safeOpens, SLIP_NOTE, slipFound, suiteOpens, type AreaId, type Case, type LieId, type PlaceId } from "./plot";
import { CABINET } from "./records";
import { SAFE } from "./safe";

export const PLAN_NOTE = "Ranjit Bhandari planned it all. I told everybody how.";

const NEXT: Partial<Record<PlaceId | "buyer", string>> = {
  case: "First, the empty case, in the middle of the room.",
  prints: "Next, those muddy marks on the floor, by the case.",
  book: "Next, the visitors’ book on the desk. I’ll see who was here tonight.",
  balls: "Next, the old match balls. Did the thief touch anything else?",
  curator: "Now I’ll question the curator. He’s the one who locks the case.",
  board: "One name is missing from the winners’ board, up on the wall. I’ll find out why.",
  door: "I’ve got enough to go on. Time to try the tunnel door.",
  keys: "First, the key book. It’ll show me who took the tunnel key.",
  boots: "Next, those muddy boots. I want a closer look.",
  barrow: "Next, that wheelbarrow, with the straw in it.",
  groundsman: "Now I’ll question the groundsman.",
  ice: "First, that bucket of ice.",
  locker: "Next, the captain’s locker.",
  bin: "Next, the rubbish bin. People throw away the strangest things.",
  captain: "Now I’ll question the captain.",
  script: "First, the papers on the commentator’s desk.",
  pad: "Next, his notepad.",
  trunk: "Next, that big camera case.",
  commentator: "Now I’ll question the commentator.",
  bills: "First, the owner’s desk.",
  brochure: "Next, that brochure on the table.",
  straw: "Next, there’s something on the rug, under the safe.",
  owner: "Now I’ll question the owner.",
  safe: "The safe’s open. I’ll take a good look at that cup.",
  ledger: "First, the owner’s sales book.",
  mould: "Next, the workbench.",
  machine: "Next, the answering machine.",
  cabinet: "Now for those locked drawers.",
  shelf: "Now I’ll check the old cups, under the winners’ board.",
  buyer: "I’ve got the real cup. All that’s left is to wait for the buyer.",
};
const GO: Record<AreaId, string> = {
  museum: "I need to go back to the museum.",
  tunnel: "Next, I’ll go down the players’ tunnel.",
  dressing: "Next, the dressing room. The door’s in the tunnel.",
  press: "Next, the press box. The way up is at the pitch end of the tunnel.",
  suite: "Next, the owner’s suite. The stairs are in the press box.",
  records: "Next, the light behind the bookcase, in the owner’s suite.",
};

/** The ways out of each place, and where they lead. */
const WAYS: Record<AreaId, Partial<Record<AreaId, PlaceId>>> = {
  museum: { tunnel: "door" },
  tunnel: { museum: "back", dressing: "dressing", press: "pitch" },
  dressing: { tunnel: "exit" },
  press: { tunnel: "down", suite: "stairs" },
  suite: { press: "leave", records: "bookcase" },
  records: { suite: "out" },
};

/** The way out to take first, to get from one place to another. */
export function wayTo(from: AreaId, to: AreaId): PlaceId {
  const trails: { at: AreaId; first: PlaceId | null }[] = [{ at: from, first: null }];
  for (const { at, first } of trails) {
    if (at === to) return first!;
    for (const [next, door] of Object.entries(WAYS[at]) as [AreaId, PlaceId][]) if (!trails.some((one) => one.at === next)) trails.push({ at: next, first: first ?? door });
  }
  throw new Error(`No way from ${from} to ${to}`);
}

/** What the story needs next, wherever Rae is. Everything else can still be done in any order. */
function goal(state: Case): { area: AreaId; place: PlaceId; line: string } | null {
  const at = (area: AreaId, place: PlaceId, line = `next-${place}`) => ({ area, place, line });
  /** The clues of a place come before whoever is waiting there, because they help. */
  const search = (area: AreaId) => AREAS[area].clues.find((id) => !state.clues.includes(id));
  if (state.finale?.step === "over") return null;
  if (realCupFound(state)) return at("museum", "shelf", "next-buyer");
  if (slipFound(state)) return at("museum", "shelf");
  if (recordsOpen(state)) return at("records", search("records") ?? "cabinet");
  if (safeOpens(state)) return at("suite", "safe");
  if (suiteOpens(state)) return at("suite", search("suite") ?? "owner");
  if (pressOpens(state)) return at("press", search("press") ?? "commentator");
  if (dressingOpens(state)) return at("dressing", search("dressing") ?? "captain");
  if (state.finished) return at("tunnel", search("tunnel") ?? "groundsman");
  const clue = search("museum");
  if (clue) return at("museum", clue);
  if (!state.curator) return at("museum", "curator");
  return at("museum", state.board === null || !doorOpens(state) ? "board" : "door");
}

export interface Step {
  /** The marker to go to in this room. */
  place: PlaceId;
  /** What Rae says about it. */
  line: string;
  /** Where the story goes on, when that is more than one door away. */
  far?: AreaId;
}

export function nextStep(state: Case, area: AreaId = state.area): Step | null {
  const next = goal(state);
  if (!next) return null;
  if (next.area === area) return { place: next.place, line: next.line };
  const place = wayTo(area, next.area);
  return { place, line: `go-${next.area}`, ...(WAYS[area][next.area] ? {} : { far: next.area }) };
}

const upTo = (from: number, to: number, line: (n: number) => [string, string], step = 1) =>
  Object.fromEntries(Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => line(from + i * step)));
const names = (who: SuspectId) => {
  const [a, b, c] = SUSPECTS[who].topics.map(({ name }) => name.replace(/^The /, "the "));
  return `${a!.replace(/^t/, "T")}, ${b}, or ${c}?`;
};

/** Everything Rae says about the rules and the score. */
export const GUIDE: Record<string, string> = {
  ...Object.fromEntries(Object.entries(NEXT).map(([place, text]) => [`next-${place}`, text])),
  ...Object.fromEntries(Object.entries(GO).map(([area, text]) => [`go-${area}`, text])),
  "sure-again": "All my evidence will be gone, and the case starts from the very beginning.",
  "lost-picture": "The picture’s dropped out. Give it a moment, or open the game again. My evidence is saved.",
  "room-slow": "The next room is still on its way.",
  "room-failed": "The next room couldn’t open. Check the connection, then try again.",
  "how-tap": "Tap the floor to walk, or tap a marker to look closer. The gold trail shows where to go next.",
  "how-keys": "Click the floor or use the arrow keys to walk. Click a marker to look closer. The gold trail shows where to go next.",

  ...upTo(0, 10, (n) => [`won-${n}`, n === 0 ? "That’s no evidence this time." : `That’s ${n} evidence for my notebook.`]),
  ...upTo(1, RULES.boardPoints, (n) => [`worth-${n}`, `It’s worth ${n} evidence.`]),
  ...upTo(1, RULES.boardPoints, (n) => [`still-${n}`, `Try again. It’s still worth ${n} evidence.`]),
  ...upTo(1, RULES.doorNeeds, (n) => [`need-${n}`, `I need ${n} more evidence to get through the tunnel door.`]),
  "still-hiding": "But he’s still hiding something.",

  ...upTo(60, 100, (n) => [`time-${n}`, `I’ve got ${n} seconds. Every right answer is one evidence, and last names are fine.`], INTERVIEW.secondsPerClue),
  "time-bonus": `Every clue I find in here first gives me ${INTERVIEW.secondsPerClue} more seconds.`,
  "time-extra": "And I get more time for catching him out.",
  "friends-quiz": `Boomer narrows it down to two answers. Chase gets me ${HELP.chaseMs / 1000} more seconds at the end.`,
  "friends-numbers": "Boomer shouts higher or lower. Chase gets me one more call at the end.",
  "slip-1": "One more, and he’ll let something slip.",
  "try-again": "I’ll try again, or pass.",
  unclear: "That could be more than one. I need the full name.",
  already: "I’ve tried that one already.",
  ...upTo(0, INTERVIEW.mostAnswers, (n) => [`right-${n}`, n === 0 ? "None right so far." : `That’s ${n} right so far.`]),

  "pick-curator": `What will we talk about? ${names("curator")}`,
  "pick-groundsman": `What will we talk about? ${names("groundsman")}`,
  "pick-captain": `What will we talk about? ${names("captain")}`,
  "pick-commentator": `Which numbers will I take on? ${names("commentator")}`,
  "pick-owner": `Which list will I try? ${names("owner")}`,
  "pick-records": "Which list will I try?",
  "pick-order": "What’s on the cards?",

  "try-clue": "I’ll try another clue.",
  "bonus-15": "If I’m right, I get 15 more seconds with him too.",
  "bonus-5": "If I’m right, I get 5 more seconds with him too.",
  "bonus-call": "If I’m right, one wrong call won’t count.",
  "bonus-name": "If I’m right, one wrong name won’t count.",

  "how-calls": "Ten calls, and no clock. Every one I get right is one evidence.",
  "spare-call": "And one wrong call won’t count, because I caught him out.",
  spared: "But that one doesn’t count.",
  retires: "That’s three wins in a row, so here comes a new list.",

  "how-safe": `Five names, and no clock. Each one’s worth ${SAFE.namePoints} evidence. A wrong name or a hint costs one.`,
  "spare-name": "And one wrong name won’t count, because I caught him out.",
  level: "He’s level with somebody I’ve named, so that lamp’s already on.",
  "safe-five": "That’s all five. The safe’s unlocked.",

  "how-drawers": `${CABINET.namePoints === 1 ? "One" : CABINET.namePoints} evidence for every name, and a wrong one costs nothing.`,
  helped: "Skip helped with that one, so it earns nothing.",

  "how-order": `Five players, no clock, and up to ${PAIRS * ORDER.pairPoints} evidence.`,
  "how-cards": "Drag the cards, or use the arrows.",
  ...upTo(0, PAIRS, (n) => [`pairs-${n}`, n === 0 ? "None of the pairs are the right way round." : `${n} of the ${PAIRS} pairs ${n === 1 ? "is" : "are"} the right way round.`]),
  "less-skip": "Skip’s help cost me one.",
  "cup-home": "It’s back where it belongs, and this time the case is locked.",
  "case-weak": "My case is still weak. The more evidence I have, the better this ends.",
  "case-solid": "I’ve got a solid case. The more evidence I have, the better this ends.",
  "case-strong": "I’ve got a strong case. He won’t talk his way out of this.",

  "door-missed": "There are still clues in here, if I want them. I can always come back.",
  "door-all": "I’ve found every clue in here.",
  "door-curator": "And I haven’t questioned the curator yet.",

  "title-strong": "Case closed.",
  "title-solid": "A solid case.",
  "title-weak": "He walked free.",
  "better-solid": "With a bit more evidence, the buyer wouldn’t have got away.",
  "better-weak": "With a bit more evidence, he wouldn’t have walked free.",
};

/** The lines in the notebook, by the id of the recording. */
export const NOTES: Record<string, string> = {
  "notes-none": "No clues yet. I’ll look at the things marked in the room.",
  ...Object.fromEntries(Object.entries(CLUES).map(([id, { note }]) => [`note-${id}`, note])),
  "note-board": BOARD_NOTE,
  "note-copy": COPY_NOTE,
  "note-slip": SLIP_NOTE,
  "note-shelf": REAL_CUP_NOTE,
  "note-plan": PLAN_NOTE,
  ...Object.fromEntries((Object.keys(LIES) as LieId[]).map((lie) => [`note-lie-${lie}`, LIES[lie].note])),
  ...Object.fromEntries(SUSPECT_IDS.flatMap((who) => SUSPECTS[who].secrets.map(({ after, note }) => [`note-${who}-${after}`, note]))),
};

/** The recording of a clue that can be held up against somebody. */
export const proofNote = (id: string): string => (isClue(id) || id === "board" || id === "copy" ? `note-${id}` : { borrowed: "note-curator-5", debts: "note-owner-2", sale: "note-owner-5" }[id]!);

/** The score so far, for the notebook and the end of the story. */
export const TOTALS: Record<string, string> = upTo(0, MOST, (n) => [`total-${n}`, `${n} evidence.`]);

/** Said when the next right answer gets something out of a suspect. */
export const slipSoon = (who: SuspectId, right: number): string[] => (untilNext(who, right) === 1 ? ["slip-1"] : []);

/** The lines for small files, so that the game only downloads what it is about to need. */
const GROUPS = {
  steps: /^(next|go)-|^how-(tap|keys)$|^(sure-again|lost-picture|room-slow|room-failed)$/,
  score: /^(won|worth|still|need|door)-/,
  talks: /^(time|right|slip|bonus)-|^pick-(curator|groundsman|captain)$|^(friends-quiz|try-again|try-clue|unclear|already)$/,
  games: /./,
};
type Group = keyof typeof GROUPS;
const groupOf = (id: string) => (Object.keys(GROUPS) as Group[]).find((group) => GROUPS[group].test(id))!;
/** How many totals go in one file. */
const TOTALS_EACH = 40;
export type GuidePack = Group | "notes" | `totals-${0 | 1 | 2 | 3 | 4}`;
export const guidePackOf = (id: string): GuidePack | null =>
  id in TOTALS ? (`totals-${Math.floor(Number(id.slice(6)) / TOTALS_EACH)}` as GuidePack) : id in NOTES ? "notes" : id in GUIDE ? groupOf(id) : null;
export const GUIDE_PACKS = [...new Set(Object.keys({ ...GUIDE, ...NOTES, ...TOTALS }).map((id) => guidePackOf(id)!))];
