import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { matchAny } from "../../shared/matchName";
import type { Question } from "../quiz/engine";
import { setSound, soundIsOn } from "../../shared/sound";
import { effect, fetchSound, fetchVoices, hush, setArea, setTune, startAudio, voice } from "./audio";
import { answerPoints, SUSPECT_IDS, SUSPECTS, told, type SuspectId } from "./interview";
import { Interview, type Reaction } from "./Interview";
import { onLoading } from "./loading";
import { Finale } from "./Finale";
import { finalePoints, newFinale } from "./finale";
import { Film, loadFilm, loadPictures } from "./Film";
import { HigherLower } from "./HigherLower";
import { drawerPoints } from "./records";
import { inOrder } from "./order";
import { Order } from "./Order";
import { Records } from "./Records";
import { Safe } from "./Safe";
import { boardFound, CLAIMS, cupFake, LINES } from "./lines";
import { nextStep, PLAN_NOTE, proofNote, type Step } from "./guide";
import { CallButton } from "./Phone";
import { PEOPLE, Said, sayAll, Speech, Speeches, useSay, Words, type Bit } from "./Speech";
import {
  accusations,
  accuse,
  AREAS,
  blame,
  BOARD_NOTE,
  COPY_NOTE,
  boardRight,
  boardWorth,
  boardWrong,
  callSkip,
  caughtSeconds,
  choices,
  CLUES,
  cupWorth,
  doorOpens,
  dressingOpens,
  evidence,
  findClue,
  isClue,
  LIES,
  liesOf,
  lieWorth,
  MOST,
  newCase,
  onTheCup,
  placesIn,
  pressOpens,
  questioned,
  readCase,
  REAL_CUP_NOTE,
  realCupFound,
  recordsOpen,
  RULES,
  safeOpens,
  SLIP_NOTE,
  slipFound,
  spareCalls,
  suiteOpens,
  winners,
  type AreaId,
  type Case,
  type ClueId,
  type Face,
  type LieId,
  type PlaceId,
} from "./plot";
import { Lost, PauseMenu, type Menu } from "./Pause";
import { pauseClock, resumeClock, soundInMenu } from "./gameClock";
import type { Mood } from "./person";
import type { BoardRow, Room } from "./room";
import { SAVE } from "./save";

const NAMES: Record<PlaceId, string> = {
  curator: "The curator",
  case: CLUES.case.place,
  prints: CLUES.prints.place,
  book: CLUES.book.place,
  balls: CLUES.balls.place,
  board: "Winners’ board",
  door: "Tunnel door",
  groundsman: "The groundsman",
  keys: CLUES.keys.place,
  boots: CLUES.boots.place,
  barrow: CLUES.barrow.place,
  pitch: "Way to the pitch",
  back: "Back to the museum",
  dressing: "Dressing room",
  captain: "The captain",
  ice: CLUES.ice.place,
  locker: CLUES.locker.place,
  bin: CLUES.bin.place,
  exit: "Back to the tunnel",
  commentator: "The commentator",
  script: CLUES.script.place,
  pad: CLUES.pad.place,
  trunk: CLUES.trunk.place,
  stairs: "Owner’s suite",
  down: "Back to the tunnel",
  owner: "The owner",
  safe: "The safe",
  bills: CLUES.bills.place,
  brochure: CLUES.brochure.place,
  straw: CLUES.straw.place,
  leave: "Back to the press box",
  bookcase: "The bookcase",
  cabinet: "Locked drawers",
  ledger: CLUES.ledger.place,
  mould: CLUES.mould.place,
  machine: CLUES.machine.place,
  out: "Back to the suite",
  shelf: "The old cups",
};
const isSuspect = (id: PlaceId): id is SuspectId => SUSPECT_IDS.some((who) => who === id);
/** On a wide screen these panels sit at the side, so that the faces and the cups stay in view. */
const beside = (id: PlaceId) => id === "shelf" || isSuspect(id);
/** How to get around, for a finger or for a mouse and keys. */
const HOW = matchMedia("(hover: none)").matches ? "how-tap" : "how-keys";
const OPENING: Record<AreaId, string> = { museum: "intro", tunnel: "tunnel-in", dressing: "dressing-in", press: "press-in", suite: "suite-in", records: "records-in" };
const TITLES: Record<AreaId, string> = { museum: "the museum", tunnel: "the players’ tunnel", dressing: "the dressing room", press: "the press box", suite: "the owner’s suite", records: "the records room" };
/** How each suspect waits, and how they look when the questions begin. */
const WAITS: Record<SuspectId, [Mood, Face]> = { curator: ["rest", "worried"], groundsman: ["proud", "stern"], captain: ["rest", "worried"], commentator: ["proud", "smirk"], owner: ["proud", "stern"] };
const BEGINS: Record<SuspectId, [Mood, Face]> = { curator: ["think", "smirk"], groundsman: ["proud", "stern"], captain: ["proud", "stern"], commentator: ["proud", "smirk"], owner: ["proud", "stern"] };

/** Where a doorway leads, once it is open. */
function wayThrough(id: PlaceId, state: Case): AreaId | null {
  if (leadsHome(id, state)) return "museum";
  if (id === "back") return "museum";
  if (id === "exit" || id === "down") return "tunnel";
  if (id === "leave" || (id === "pitch" && pressOpens(state))) return "press";
  if (id === "out" || (id === "stairs" && suiteOpens(state))) return "suite";
  if (id === "bookcase" && recordsOpen(state)) return "records";
  return id === "dressing" && dressingOpens(state) ? "dressing" : null;
}

/** When the story ends in the museum, the marked door leads straight there. Everything on the way has been seen already. */
function leadsHome(id: PlaceId, state: Case): boolean {
  const step = nextStep(state);
  return step?.far === "museum" && step.place === id;
}

type Proof = Parameters<typeof accuse>[2];

function load(): Case {
  try {
    return readCase(localStorage.getItem(SAVE)) ?? newCase();
  } catch {
    return newCase();
  }
}

/** The cards by the old cups: as the player has them, then in the right order. */
const shelfNames = ({ shelf }: Case): string[] => (shelf === null ? [] : shelf.points === null ? shelf.names : inOrder(shelf));

function rowsFor(board: Question[], state: Case): BoardRow[] {
  return board.map((question, i) => {
    const missing = i + 1 === state.season;
    return { season: String(i + 1), team: missing && state.board === null ? null : question.answers.join(" / "), fresh: missing && state.board !== null };
  });
}

export function Museum({ questions }: { questions: Question[] }) {
  const board = useMemo(() => winners(questions), [questions]);
  const [state, setState] = useState(load);
  const [here, setHere] = useState<PlaceId | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [percent, setPercent] = useState(0);
  /** Nothing has arrived for a while. */
  const [slow, setSlow] = useState(false);
  /** The opening can play while the museum is still on its way. */
  const [filmReady, setFilmReady] = useState(false);
  /** The film is over but the museum is not here yet: the line that Rae will open with. */
  const [waiting, setWaiting] = useState<string | null>(null);
  /** The line at the bottom of the screen, until the player does something. */
  const [tip, setTip] = useState<AreaId | null>(state.area);
  /** The screen is dark while Rae walks from one place to the other. */
  const [walking, setWalking] = useState<"" | "dark" | "slow" | "failed">("");
  /** Goes up with every walk, so that one that was called off is ignored when it is ready at last. */
  const trip = useRef(0);
  const [menu, setMenu] = useState<Menu | null>(null);
  /** The browser has taken the 3D picture away. */
  const [lost, setLost] = useState(false);
  /** Goes up when the opening starts over. */
  const [showing, setShowing] = useState(0);
  const [started, setStarted] = useState(false);
  /** The opening pictures are on the screen. */
  const [film, setFilm] = useState(false);
  /** The last scene is on the screen. */
  const [closing, setClosing] = useState(false);
  /** What Rae says first in the museum: a player who saw the opening already knows about the cup. */
  const [first, setFirst] = useState("intro");
  /** With the slip in hand, Rae knows what to look for in the museum. */
  const hunting = slipFound(state) && !realCupFound(state);
  const opening = (area: AreaId) => (area !== "museum" ? OPENING[area] : hunting ? "museum-again" : first);
  const [loud, setLoud] = useState(soundIsOn);
  const start = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const panel = useRef<HTMLElement>(null);
  const notebook = useRef<HTMLDialogElement>(null);
  const markers = useRef(new Map<PlaceId, HTMLButtonElement>());
  const room = useRef<Room | null>(null);
  const latest = useRef(state);
  latest.current = state;

  useEffect(() => {
    let left = false;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    void (async () => {
      try {
        const { Room } = await import("./room");
        if (left) return;
        const made = new Room(
          canvas.current!,
          {
            arrive: (id) => {
              setHere(id);
              setTip(null);
              const now = latest.current;
              const way = wayThrough(id, now);
              if (way) {
                if (id === "dressing" || id === "pitch" || id === "stairs" || id === "bookcase") effect("door");
                go.current(way);
              } else if (isClue(id)) {
                effect(now.clues.includes(id) ? "tap" : "clue");
                setState(findClue(now, id));
                made.react(id === "prints" || id === "boots" ? "crouch" : "think", CLUES[id].face);
              } else if (id === "curator") {
                made.react("rest", "smirk");
                made.suspectReact(id, "think", "worried");
              } else if (id === "groundsman") {
                made.react("rest", "smirk");
                made.suspectReact(id, now.groundsman ? "think" : "proud", now.groundsman ? "worried" : "stern");
              } else if (id === "captain") {
                made.react("rest", "smirk");
                made.suspectReact(id, now.captain ? "crouch" : "proud", now.captain ? "worried" : "stern");
              } else if (id === "commentator") {
                made.react("rest", "smirk");
                made.suspectReact(id, now.commentator ? "think" : "proud", now.commentator ? "worried" : "smirk");
              } else if (id === "owner") {
                made.react("rest", "smirk");
                made.suspectReact(id, now.owner ? "think" : "proud", now.owner ? "worried" : "stern");
              } else if (id === "safe") {
                if (!safeOpens(now)) effect("locked");
                made.react("think", safeOpens(now) ? "smirk" : "oh");
              } else if (id === "pitch" || id === "stairs") made.react("rest", "smirk");
              else if (id === "bookcase" || id === "cabinet" || id === "shelf") made.react("think", (id === "cabinet" && slipFound(now)) || (id === "shelf" && realCupFound(now)) ? "grin" : "smirk");
              else if (id === "board") made.react("think", "smirk");
              else if (doorOpens(now)) {
                if (!now.finished) effect("door");
                setState({ ...now, finished: true });
                made.react("proud", "grin");
              } else {
                effect("locked");
                made.react("rest", "oh");
              }
            },
            leave: () => setHere(null),
            lost: (gone) => !left && setLost(gone),
            step: effect,
            voice,
            markers: (at) => {
              for (const [id, spot] of at) {
                const button = markers.current.get(id);
                if (!button) continue;
                button.dataset.side = spot.side;
                button.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px) translate(-50%, -50%)`;
              }
            },
          },
          calm,
        );
        room.current = made;
        // Rae waits for the opening screen to close.
        made.hold(true);
        onLoading((now) => !left && setPercent(now));
        // The film is small, so it comes first and plays while the rest arrives.
        if (evidence(latest.current) === 0) {
          await Promise.race([loadFilm(), new Promise((done) => setTimeout(done, 15000))]);
          if (left) return;
          setFilmReady(true);
        }
        await made.load(rowsFor(board, latest.current));
        const { area, finished } = latest.current;
        if (area !== "museum") {
          await made.prepare(area);
          made.enter(area);
          setArea(area);
        }
        if (!left) setStatus("ready");
        for (const pack of ["steps", "story", "score", "talks", "notes"] as const) await fetchVoices(pack).catch(() => {});
        for (const name of ["search", "question", "below"] as const) await fetchSound(name).catch(() => {});
        // The other open rooms come one at a time, so that they never hold up what the player is doing.
        const now = latest.current;
        const open: [AreaId, boolean][] = [["tunnel", finished], ["dressing", dressingOpens(now)], ["press", pressOpens(now)], ["suite", suiteOpens(now)], ["records", recordsOpen(now)]];
        for (const [room, isOpen] of open) if (isOpen && !left) await made.prepare(room).catch(() => {});
      } catch (error) {
        console.error(error);
        if (!left) setStatus("failed");
      }
    })();
    return () => {
      left = true;
      room.current?.close();
      room.current = null;
    };
  }, [board]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVE, JSON.stringify(state));
    } catch {
      // The game still works, but it is not kept for next time.
    }
  }, [state]);

  useEffect(() => hush, []);
  // The last scene picks its own music.
  const tense = here !== null && (isSuspect(here) || here === "safe" || here === "cabinet");
  const tune = film || !started ? "story" : tense ? "question" : state.area === "museum" ? "search" : "below";
  useEffect(() => {
    if (!closing) setTune(tune);
  }, [tune, closing]);
  useEffect(() => () => setTune(null), []);
  useEffect(() => room.current?.setDoor(state.finished), [state.finished, status]);
  useEffect(() => room.current?.setSafe(safeOpens(state) ? 5 : 0, safeOpens(state)), [safeOpens(state), status]);
  useEffect(() => room.current?.setDrawers(state.drawers?.named ?? [], slipFound(state)), [state.drawers, status, state.area]);
  useEffect(() => room.current?.setShelf(shelfNames(state), realCupFound(state)), [state.shelf, status]);
  useEffect(() => room.current?.setGlow(recordsOpen(state)), [recordsOpen(state), status]);
  useEffect(() => room.current?.showBoard(rowsFor(board, state)), [board, state.board, state.season]);

  // Tell the camera how much of the screen the panel hides, and move the keyboard focus into it.
  useEffect(() => {
    const box = panel.current;
    if (!here || !box) {
      room.current?.setCovered(0, 0);
      return;
    }
    box.focus({ preventScroll: true });
    const watch = new ResizeObserver(() => {
      // On a phone held sideways the panel sits at the side instead.
      if (innerHeight <= 520 || (beside(here) && innerWidth >= 1000)) room.current?.setCovered(box.offsetWidth, 0);
      else room.current?.setCovered(0, innerWidth >= 900 ? box.offsetHeight * 0.6 : box.offsetHeight);
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, [here]);

  // Lift the panel above a phone's on-screen keyboard.
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const fit = () => document.documentElement.style.setProperty("--keyboard", `${Math.max(0, Math.round(innerHeight - view.height - view.offsetTop))}px`);
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, []);

  const talking = useRef(false);
  const hold = (on: boolean) => {
    talking.current = on;
    room.current?.hold(on);
  };
  const suspectReacts = (who: SuspectId) => (how: Reaction) => {
    const him: Record<Reaction, [Mood, Face]> = { start: BEGINS[who], right: ["think", "worried"], wrong: ["proud", "stern"], end: [who === "captain" ? "crouch" : "rest", "worried"] };
    room.current?.suspectReact(who, ...him[how]);
    if (how === "right") room.current?.react("rest", "grin");
    else room.current?.react(how === "wrong" ? "think" : "rest", how === "end" ? "oh" : "smirk");
  };

  /** Rae holds a clue up against a lie. */
  const holdUp = (who: SuspectId, lie: LieId, id: Proof) => {
    const next = accuse(state, lie, id);
    const caught = next.lies[lie].points !== null;
    setState(next);
    effect(caught ? "admit" : "wrong");
    room.current?.suspectReact(who, caught ? "think" : "proud", caught ? "worried" : "stern");
    room.current?.react(caught ? "rest" : "think", caught ? "grin" : "oh");
    if (!caught) sayAll(`${who}-nothing`, `still-${lieWorth(next, lie)}`);
  };

  const goBack = () => {
    const from = here;
    room.current?.stepBack();
    if (from) requestAnimationFrame(() => markers.current.get(from)?.focus({ preventScroll: true }));
  };

  /** The places Rae has said something about already. */
  const heard = useRef(new Set<AreaId>(["museum"]));
  /** Rae has said what the last search in the museum is for. */
  const returned = useRef(false);
  /** What Rae says on coming in, before what to do next. */
  const greeting = useRef<string[]>([]);
  /** The last thing Rae said about what to do next. */
  const spoken = useRef("");
  const step = nextStep(state);
  const roaming = started && !film && !closing && !here && walking === "";
  useEffect(() => {
    if (!roaming) return;
    const lines = greeting.current;
    greeting.current = [];
    if (step && step.line !== spoken.current) lines.push(step.line);
    spoken.current = step?.line ?? "";
    if (lines.length > 0) sayAll(...lines);
  }, [roaming, state.area, step?.line]);
  useEffect(() => room.current?.pointTo(roaming ? (step?.place ?? null) : null), [roaming, state.area, step?.place]);
  const visit = (id: PlaceId) => {
    setTip(null);
    effect("tap");
    hush();
    room.current?.visit(id);
  };

  const go = useRef<(to: AreaId) => void>(() => {});
  go.current = (to) => {
    const made = room.current;
    if (!made || walking === "dark" || walking === "slow") return;
    const mine = ++trip.current;
    hush();
    setWalking("dark");
    made.hold(true);
    // A dark screen without a word would look broken.
    const slow = setTimeout(() => mine === trip.current && setWalking("slow"), 3000);
    void (async () => {
      try {
        // Wait for the screen to go dark, and for the next place if it is still on its way.
        await Promise.all([new Promise((done) => setTimeout(done, 450)), made.prepare(to)]);
        if (room.current !== made || mine !== trip.current) return;
        made.enter(to);
        setArea(to);
        setState((now) => ({ ...now, area: to }));
        setWalking("");
        const back = to === "museum" && slipFound(latest.current) && !realCupFound(latest.current) && !returned.current;
        if (back) returned.current = true;
        const first = !heard.current.has(to);
        heard.current.add(to);
        setTip(first || back ? to : null);
        greeting.current = back ? ["museum-again"] : first ? [OPENING[to]] : [];
      } catch (error) {
        console.error(error);
        if (room.current === made && mine === trip.current) setWalking("failed");
      } finally {
        clearTimeout(slow);
        if (mine === trip.current) made.hold(false);
      }
    })();
  };
  /** To what comes next. Rooms that Rae would only pass through are left out. */
  const follow = ({ place, far }: Step) => {
    if (!far) return visit(place);
    setTip(null);
    effect("door");
    go.current(far);
  };
  useEffect(() => {
    if (slipFound(state)) void fetchVoices("shelf").catch(() => {});
  }, [slipFound(state)]);
  useEffect(() => {
    if (!realCupFound(state)) return;
    void fetchVoices("ending").catch(() => {});
    void loadPictures(["buyer", "five", "accused"]);
  }, [realCupFound(state)]);
  useEffect(() => {
    if (state.finished) void room.current?.prepare("tunnel").catch(() => {});
    if (dressingOpens(state)) void room.current?.prepare("dressing").catch(() => {});
    if (pressOpens(state)) void room.current?.prepare("press").catch(() => {});
    if (suiteOpens(state)) void room.current?.prepare("suite").catch(() => {});
    if (recordsOpen(state)) void room.current?.prepare("records").catch(() => {});
  }, [state.finished, dressingOpens(state), pressOpens(state), suiteOpens(state), recordsOpen(state)]);

  // The first tap also lets the browser play sound.
  const watch = () => {
    startAudio();
    hush();
    room.current?.hold(true);
    room.current?.rest(true);
    setFilm(true);
  };
  const begin = (line = "intro") => {
    startAudio();
    setFilm(false);
    if (status !== "ready") return setWaiting(line);
    setWaiting(null);
    setFirst(line);
    room.current?.rest(false);
    room.current?.hold(false);
    setStarted(true);
    if (state.area === "museum" && hunting) returned.current = true;
    // Every other place is reached through the tunnel.
    if (state.area !== "museum") heard.current.add("tunnel").add(state.area);
    if (state.captain) heard.current.add("dressing");
    if (state.commentator) heard.current.add("press");
    if (recordsOpen(state)) heard.current.add("suite");
    // The last scene goes on where it stopped.
    if (state.finale && state.finale.step !== "over") return close();
    greeting.current = state.finale ? [] : [state.area === "museum" ? (hunting ? "museum-again" : line) : OPENING[state.area], ...(evidence(state) === 0 ? [HOW] : [])];
    spoken.current = "";
  };
  useEffect(() => {
    if (status === "ready" && waiting !== null) begin(waiting);
    else if ((status === "ready" || filmReady) && !film) start.current?.focus();
  }, [status, film, filmReady, waiting, started]);
  useEffect(() => {
    if (status !== "loading") return;
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), 25000);
    return () => clearTimeout(timer);
  }, [status, percent]);

  /** On to the last scene, or back to how it ended. */
  const close = () => {
    hush();
    effect("tap");
    room.current?.stepBack();
    room.current?.hold(true);
    room.current?.rest(true);
    setState((now) => ({ ...now, finale: now.finale ?? newFinale() }));
    setClosing(true);
  };
  const stay = () => {
    hush();
    setClosing(false);
    room.current?.rest(false);
    room.current?.hold(false);
  };
  const pause = () => {
    pauseClock();
    room.current?.rest(true);
    setMenu("paused");
  };
  const unpause = () => {
    resumeClock();
    room.current?.rest(film || closing);
    setMenu(null);
  };
  const stayHere = () => {
    trip.current++;
    setWalking("");
    room.current?.stepBack();
    room.current?.hold(false);
  };
  /** Back to the title. Everything found so far is kept. */
  const exit = () => {
    unpause();
    hush();
    room.current?.stepBack();
    room.current?.rest(false);
    setFilm(false);
    setClosing(false);
    setWaiting(null);
    setStarted(false);
    setTip(state.area);
  };
  // Rae stays put behind the title. This comes after any talk that was going on has let go.
  useEffect(() => {
    if (!started) room.current?.hold(true);
  }, [started]);
  /** Asks first, because the evidence would be gone. */
  const restart = () => {
    if (evidence(state) === 0) return startAgain();
    hush();
    soundInMenu();
    setMenu("sure");
  };
  // On the whole window, because after a tap on the floor nothing on the page has the focus.
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || menu || walking || notebook.current?.open) return;
      if (here && !talking.current) goBack();
      else if (started && !film) {
        // Or the same press would close the menu again.
        event.preventDefault();
        pause();
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  });
  // Nobody can answer a question from another tab.
  useEffect(() => {
    const away = () => document.hidden && talking.current && pause();
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
  });
  const startAgain = () => {
    unpause();
    trip.current++;
    setWalking("");
    setShowing((now) => now + 1);
    setClosing(false);
    hush();
    setState(newCase());
    room.current?.stepBack();
    if (state.area !== "museum") {
      room.current?.enter("museum");
      setArea("museum");
    }
    heard.current = new Set(["museum"]);
    returned.current = false;
    setTip("museum");
    watch();
    SUSPECT_IDS.forEach((who) => room.current?.suspectReact(who, ...WAITS[who]));
  };

  const found = (id: PlaceId) => (isSuspect(id) ? state[id] !== null : id === "board" ? state.board !== null : id === "safe" ? state.cup.points !== null : id === "cabinet" ? slipFound(state) : id === "shelf" ? realCupFound(state) : id === "door" ? state.finished : isClue(id) && state.clues.includes(id));

  return (
    <main className="museum">
      <h1 className="unseen">The Stolen Trophy: {TITLES[state.area]}</h1>
      <canvas ref={canvas} className="stage" aria-hidden="true" />

      <header className="hud">
        <a className="chip" href="../">Home</a>
        {(started || film) && (
          <div className="chips">
            <button className="chip round" aria-label="Pause" onClick={pause}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8.5 6v12M15.5 6v12" />
              </svg>
            </button>
        {!film && <button
          className="chip notebook-button"
          onClick={() => {
            effect("page");
            notebook.current?.showModal();
            sayAll(...(evidence(state) === 0 ? ["notes-none"] : []), `total-${evidence(state)}`, ...(doorOpens(state) ? [] : [`need-${RULES.doorNeeds - evidence(state)}`]), ...(step ? [step.line] : []));
          }}
        >
          Notebook
          <span className="score" key={evidence(state)}>
            {evidence(state)}<span className="unseen"> points of</span> evidence
          </span>
        </button>}
          </div>
        )}
      </header>

      {started && !film && !closing && (
        <nav aria-label="Things to look at" className={here ? "markers away" : "markers"} inert={here !== null}>
          {placesIn(state, state.area).map((id) => (
            <button
              key={id}
              ref={(button) => {
                if (button) markers.current.set(id, button);
                else markers.current.delete(id);
              }}
              className={id === step?.place ? "marker next" : found(id) ? "marker seen" : "marker"}
              onClick={() => visit(id)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {found(id) ? <path d="m6 12.5 4 4 8-9" /> : isSuspect(id) ? <path d="M5 6h14v9h-7l-4 4v-4H5Z" /> : <path d="M10.5 5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Zm4 9.5L19 19" />}
              </svg>
              <span>{id === step?.place && <span className="next-word">Next: </span>}{leadsHome(id, state) ? NAMES.back : id === "pitch" && pressOpens(state) ? "Up to the press box" : id === "bookcase" && recordsOpen(state) ? "Light behind the bookcase" : id === "shelf" && realCupFound(state) ? "The real cup" : NAMES[id]}<span className="unseen">{found(id) ? " (done)" : ""}</span></span>
            </button>
          ))}
        </nav>
      )}

      {roaming && (
        <div className="guide">
          {tip === state.area && !state.finale && (
            <div className="tip">
              <p className="intro"><Words id={opening(tip)} text={LINES[opening(tip)]!.text} /></p>
              {evidence(state) === 0 && <p><Words id={HOW} text={LINES[HOW]!.text} /></p>}
            </div>
          )}
          {step && <NextStep step={step} go={() => follow(step)} />}
        </div>
      )}

      {film && <Film key={showing} done={begin} />}
      {closing && state.finale && (
        <Finale state={state} questions={questions} change={(finale) => setState((now) => ({ ...now, finale }))} stay={stay} again={startAgain} />
      )}

      {!started && !film && (
        <div className={status === "ready" ? "cover open" : "cover"} role="status" aria-live="off">
          <p className="cover-title">The Stolen Trophy</p>
          {waiting === null && (status === "ready" || (status === "loading" && filmReady)) ? (
            <>
              <p className="hook">One night. One missing cup. Everybody is hiding something.</p>
              <button ref={start} className="begin" onClick={evidence(state) > 0 ? () => begin() : watch}>{evidence(state) > 0 ? "Carry on" : "Start the case"}</button>
              {evidence(state) > 0 && (
                <>
                  <button className="second" onClick={() => {
                    startAudio();
                    setMenu("sure");
                  }}>Start a new game</button>
                  <button className="again" onClick={watch}>Watch the opening</button>
                </>
              )}
              <p className="hint">Best with the sound on</p>
            </>
          ) : status !== "failed" ? (
            <>
              <p>Opening the museum… {status === "ready" ? 100 : percent}%</p>
              <progress className="arriving" max="100" value={status === "ready" ? 100 : percent} aria-label="Opening the museum" />
              {slow && (
                <>
                  <p>This is taking a while. It may be a slow connection.</p>
                  <button className="again" onClick={() => location.reload()}>Try again</button>
                </>
              )}
            </>
          ) : (
            <>
            <p>
              The museum could not open. Check your connection and reload the page. If that does not help, this browser may have 3D
              graphics turned off.
            </p>
            <button className="again" onClick={() => location.reload()}>Try again</button>
            </>
          )}
        </div>
      )}

      <div className={walking ? "curtain shut" : "curtain"} role="status">
        {walking === "failed" && (
          <>
            <Trouble id="room-failed" />
            <button className="main-button" onClick={stayHere}>Stay here</button>
          </>
        )}
        {walking === "slow" && (
          <>
            <Trouble id="room-slow" />
            <button className="main-button" onClick={stayHere}>Stay here</button>
          </>
        )}
      </div>

      {here && !wayThrough(here, state) && !walking && (
        <section className={isSuspect(here) ? "panel aside talk" : beside(here) ? "panel aside" : "panel"} ref={panel} tabIndex={-1} aria-labelledby="panel-name" key={here}>
          {isClue(here) && <ClueCard id={here} back={goBack} />}
          {here === "curator" && (
            <Interview
              who="curator"
              area="museum"
              opening={[state.clues.includes("case") ? "curator-glass" : "curator-hello", "curator-how"]}
              questions={questions}
              state={state}
              back={goBack}
              react={suspectReacts("curator")}
              hold={hold}
              finish={(topic, right, asked) => setState((now) => questioned(now, "curator", topic, right, asked))}
            />
          )}
          {here === "groundsman" && (
            <Liar who="groundsman" lie="key" state={state} back={goBack} accuse={(id) => holdUp("groundsman", "key", id)}>
              <Interview
                who="groundsman"
                area="tunnel"
                extra={caughtSeconds(state, "groundsman")}
                opening={state.lies.key.points === null ? ["groundsman-how"] : ["groundsman-caught", "groundsman-how"]}
                questions={questions}
                state={state}
                back={goBack}
                react={suspectReacts("groundsman")}
                hold={hold}
                finish={(topic, right, asked) => setState((now) => questioned(now, "groundsman", topic, right, asked))}
              />
            </Liar>
          )}
          {here === "captain" && (
            <Captain state={state} back={goBack} accuse={(lie, id) => holdUp("captain", lie, id)}>
              {(reply) => <Interview
                who="captain"
                area="dressing"
                extra={caughtSeconds(state, "captain")}
                opening={CLAIMS.every((lie) => state.lies[lie].points !== null) ? ["captain-caught", "captain-how"] : [...reply, "captain-how"]}
                questions={questions}
                state={state}
                back={goBack}
                react={suspectReacts("captain")}
                hold={hold}
                finish={(topic, right, asked) => setState((now) => questioned(now, "captain", topic, right, asked))}
              />}
            </Captain>
          )}
          {here === "commentator" && (
            <Liar who="commentator" lie="news" state={state} back={goBack} accuse={(id) => holdUp("commentator", "news", id)}>
              <HigherLower
                opening={[...(state.lies.news.points === null ? [] : ["commentator-caught"]), "commentator-dare", "commentator-how"]}
                spare={spareCalls(state, "commentator")}
                done={state.commentator}
                back={goBack}
                react={suspectReacts("commentator")}
                hold={hold}
                finish={(topic, right) => setState((now) => questioned(now, "commentator", topic, right))}
              />
            </Liar>
          )}
          {here === "owner" && (
            <Liar who="owner" lie="empty" state={state} back={goBack} accuse={(id) => holdUp("owner", "empty", id)}>
              <Safe
                opening={[...(state.lies.empty.points === null ? [] : ["owner-caught"]), "owner-dare", "owner-how"]}
                spare={spareCalls(state, "owner")}
                done={state.owner}
                back={goBack}
                react={suspectReacts("owner")}
                hold={hold}
                light={(lamps) => room.current?.setSafe(lamps, false)}
                finish={(topic, right) => setState((now) => questioned(now, "owner", topic, right))}
              />
            </Liar>
          )}
          {here === "safe" && !safeOpens(state) && <Shut name="The safe" says="safe-shut" back={goBack} stay="Stay in the suite" />}
          {here === "safe" && safeOpens(state) && (
            <Cup
              questions={questions}
              state={state}
              back={goBack}
              accuse={(season) => {
                const next = blame(state, season);
                const right = next.cup.points !== null;
                setState(next);
                effect(right ? "admit" : "wrong");
                room.current?.react(right ? "proud" : "think", right ? "grin" : "oh");
                if (right) room.current?.suspectReact("owner", "think", "worried");
              }}
            />
          )}
          {here === "bookcase" && <Shut name="The bookcase" says="bookcase-wait" back={goBack} stay="Stay in the suite" />}
          {here === "cabinet" && (
            <Records
              drawers={state.drawers}
              change={(drawers) => setState((now) => ({ ...now, drawers }))}
              back={goBack}
              react={(how) => room.current?.react(how === "right" ? "rest" : how === "end" ? "proud" : "think", how === "right" || how === "end" ? "grin" : how === "wrong" ? "oh" : "smirk")}
              hunt={() => {
                room.current?.stepBack();
                go.current("museum");
              }}
            />
          )}
          {here === "shelf" && (
            <Order
              shelf={state.shelf}
              change={(shelf) => setState((now) => ({ ...now, shelf }))}
              back={goBack}
              react={(how) => room.current?.react(how === "right" ? "rest" : how === "found" ? "proud" : "think", how === "right" || how === "found" ? "grin" : how === "wrong" ? "oh" : "smirk")}
              evidence={evidence(state)}
              most={MOST}
              over={state.finale?.step === "over"}
              close={close}
            />
          )}
          {here === "dressing" && <Shut name="Dressing room" says="dressing-shut" back={goBack} />}
          {here === "pitch" && <Shut name="Way to the pitch" says={state.groundsman ? "pitch-next" : "pitch-wait"} back={goBack} />}
          {here === "stairs" && <Shut name="Owner’s suite" says="stairs-wait" back={goBack} stay="Stay in the press box" />}
          {here === "board" && (
            <Board
              question={board[state.season - 1]!}
              teams={choices(board, state.season)}
              state={state}
              back={goBack}
              hint={() => setState(callSkip(state))}
              answer={(right, typed) => {
                setState(right ? boardRight(state) : boardWrong(state, typed));
                if (right) room.current?.react("cheer", "grin");
                else room.current?.react("think", "oh");
              }}
            />
          )}
          {here === "door" && <Door state={state} back={goBack} enter={() => go.current("tunnel")} />}
        </section>
      )}

      <Notebook dialog={notebook} state={state} />
      {lost && started && !film && !closing && !menu && <Lost />}
      {menu && (
        <PauseMenu
          menu={menu}
          loud={loud}
          playing={started}
          carryOn={unpause}
          restart={restart}
          sound={() => {
            setSound(!loud);
            setLoud(!loud);
          }}
          exit={exit}
          startAgain={startAgain}
        />
      )}
    </main>
  );
}

/** What went wrong on the way to the next room. */
function Trouble({ id }: { id: string }) {
  useSay([id]);
  return <p><Words id={id} text={LINES[id]!.text} /></p>;
}

/** Always on the screen while Rae walks around: what to do next, and a button that goes there. */
function NextStep({ step, go }: { step: Step; go: () => void }) {
  return (
    <div className="next-step">
      <img src={PEOPLE.rae.face} alt="" width="44" height="44" />
      <p><Words id={step.line} text={LINES[step.line]!.text} /></p>
      <button className="main-button" onClick={go}>Take me there</button>
    </div>
  );
}

/** Moves the keyboard focus into the panel after the button that was pressed has gone. */
function useRefocus(step: string) {
  const box = useRef<HTMLDivElement>(null);
  const was = useRef(step);
  useEffect(() => {
    if (was.current === step) return;
    was.current = step;
    box.current?.focus({ preventScroll: true });
    box.current?.closest(".panel")?.scrollTo(0, 0);
  }, [step]);
  return box;
}

/** The clues that Rae can hold up against a lie. */
function Proofs({ state, lie, accuse }: { state: Case; lie: LieId; accuse: (id: Proof) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const { misses } = state.lies[lie];
  return (
    <>
      <div className="choices proofs" ref={box} tabIndex={-1} role="group" aria-label="Which clue proves it’s a lie?">
        {accusations(state, lie).map((clue) => (
          <button
            key={clue.id}
            className="choice"
            disabled={misses.includes(clue.id)}
            onClick={() => {
              accuse(clue.id);
              if (!clue.proves) box.current?.focus({ preventScroll: true });
            }}
          >
            <Words id={proofNote(clue.id)} text={clue.note} />
          </button>
        ))}
      </div>
      <Said className="verdict" status bits={misses.length > 0 ? [`${LIES[lie].who}-nothing`, `still-${lieWorth(state, lie)}`] : prize(state, lie)} />
    </>
  );
}

/** What catching a lie is worth. */
const prize = (state: Case, lie: LieId): string[] => [`worth-${lieWorth(state, lie)}`, LIES[lie].spare ? (lie === "news" ? "bonus-call" : "bonus-name") : `bonus-${LIES[lie].seconds}`];
/** The clues to choose from, and what is at stake. */
const evidenceLines = (state: Case, lie: LieId): string[] => [...accusations(state, lie).map(({ id }) => proofNote(id)), ...prize(state, lie)];

const provable = (state: Case, lie: LieId) => accusations(state, lie).some((one) => one.proves);

interface LiarProps {
  who: SuspectId;
  lie: LieId;
  state: Case;
  back: () => void;
  accuse: (id: Proof) => void;
  children: ReactNode;
}

/** He starts with a lie. Prove it, or question him without. */
function Liar({ who, lie, state, back, accuse, children }: LiarProps) {
  const [letGo, setLetGo] = useState(false);
  const proof = provable(state, lie);
  const settled = state.lies[lie].points !== null || letGo || state[who] !== null;
  const box = useRefocus(String(settled));
  const claim = who === "groundsman" ? "groundsman-lie" : `${who}-${lie}`;
  // One line for when the proof is in the notebook, and one for when it is not.
  const next = `${lie === "key" ? "lie" : lie}-${proof ? "ask" : "none"}`;
  // Read out once, and not again after a wrong clue.
  useSay(useMemo(() => (settled ? [] : [claim, next, ...(proof ? evidenceLines(state, lie) : [])]), [settled, claim, next, proof]));

  if (settled) return <div className="stack" ref={box} tabIndex={-1}>{children}</div>;
  return (
    <>
      <h2 id="panel-name">{SUSPECTS[who].name}, {SUSPECTS[who].job}</h2>
      <Speech id={claim} />
      <Speech id={next} />
      {proof && <Proofs state={state} lie={lie} accuse={accuse} />}
      <div className="row">
        <button className={proof ? "quiet-button" : "main-button"} onClick={back}>{proof ? "Come back later" : "Look for proof"}</button>
        <button className="quiet-button" onClick={() => setLetGo(true)}>Question him without proof</button>
      </div>
    </>
  );
}

/** He says three things, one after another, and each is a lie. Any of them can be let go. */
function Captain({ state, back, accuse, children }: { state: Case; back: () => void; accuse: (lie: LieId, id: Proof) => void; children: (reply: string[]) => ReactNode }) {
  const [letGo, setLetGo] = useState<LieId[]>([]);
  /** What he says when he is caught, before he tries the next one. */
  const [caught, setCaught] = useState<string | null>(null);
  const claim = state.captain ? undefined : CLAIMS.find((lie) => state.lies[lie].points === null && !letGo.includes(lie));
  const proof = claim !== undefined && provable(state, claim);
  const ask = proof ? "claim-ask" : "claim-none";
  const box = useRefocus(claim ?? "");
  useSay(useMemo(() => (claim ? [...(caught ? [caught] : []), `captain-${claim}`, ask, ...(proof ? evidenceLines(state, claim) : [])] : []), [claim, caught, ask, proof]));

  if (!claim) return <div className="stack" ref={box} tabIndex={-1}>{children(caught ? [caught] : [])}</div>;
  return (
    <div className="stack" ref={box} tabIndex={-1}>
      <h2 id="panel-name">Kabir Sethi, the captain</h2>
      <p className="step">{caught && <span>“{LINES[caught]!.text}” </span>}Claim {CLAIMS.indexOf(claim) + 1} of {CLAIMS.length}</p>
      <Speech id={`captain-${claim}`} />
      <Speech id={ask} />
      {proof && (
        <Proofs
          key={claim}
          state={state}
          lie={claim}
          accuse={(id) => {
            if (LIES[claim].proofs.includes(id)) setCaught(`captain-${claim}-caught`);
            accuse(claim, id);
          }}
        />
      )}
      <div className="row">
        <button className={proof ? "quiet-button" : "main-button"} onClick={back}>{proof ? "Come back later" : "Look for proof"}</button>
        <button
          className="quiet-button"
          onClick={() => {
            setCaught(null);
            setLetGo([...letGo, claim]);
          }}
        >
          Let that one go
        </button>
      </div>
    </div>
  );
}

function Shut({ name, says, back, stay = "Stay in the tunnel" }: { name: string; says: string; back: () => void; stay?: string }) {
  return (
    <>
      <h2 id="panel-name">{name}</h2>
      <Speeches ids={[says]} />
      <div className="row">
        <button className="main-button" onClick={back}>{stay}</button>
      </div>
    </>
  );
}

function ClueCard({ id, back }: { id: ClueId; back: () => void }) {
  return (
    <>
      <h2 id="panel-name">{CLUES[id].place}</h2>
      <Speeches ids={[`clue-${id}`]} then={[`won-${RULES.cluePoints}`]} />
      <Said bits={[`won-${RULES.cluePoints}`]} />
      <div className="row">
        <button className="main-button" onClick={back}>Keep looking</button>
      </div>
    </>
  );
}

function Board(props: {
  question: Question;
  teams: string[];
  state: Case;
  back: () => void;
  hint: () => void;
  answer: (right: boolean, typed: string) => void;
}) {
  const { question, teams, state, back, hint, answer } = props;
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<Bit[]>([]);
  const tell = (...bits: Bit[]) => {
    setMessage(bits);
    sayAll(...bits);
  };
  const field = useRef<HTMLInputElement>(null);
  const after = useRef<HTMLButtonElement>(null);
  const choicesBox = useRef<HTMLDivElement>(null);
  const done = state.board !== null;
  const found = `board-found-${state.season}`;
  // Read out once, and not again after a wrong team.
  useSay(useMemo(() => (done ? [found, `won-${state.board}`] : [...(state.hinted ? ["board-hint"] : ["board-ask", question.id]), `worth-${boardWorth(state)}`]), [done, state.hinted]));
  const wasDone = useRef(done);

  useEffect(() => {
    if (done && !wasDone.current) after.current?.focus({ preventScroll: true });
  }, [done]);
  useEffect(() => {
    if (state.hinted) choicesBox.current?.focus({ preventScroll: true });
  }, [state.hinted]);

  if (done) {
    return (
      <>
        <h2 id="panel-name">Winners’ board</h2>
        <div role="status">
          <Speech id={found} {...boardFound(question)} />
        </div>
        <Said bits={[`won-${state.board}`]} />
        <div className="row">
          <button ref={after} className="main-button" onClick={back}>Keep looking</button>
        </div>
      </>
    );
  }

  const check = (guess: string) => {
    const verdict = matchAny(guess, question.answers);
    if (verdict === "unclear") return tell("unclear");
    if (verdict === "wrong") {
      const next = boardWorth(boardWrong(state, guess));
      effect("wrong");
      tell(`still-${next}`);
    }
    if (verdict === "right") effect("right");
    setTyped("");
    answer(verdict === "right", guess);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const guess = typed.trim();
    if (guess) check(guess);
    field.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <h2 id="panel-name">Winners’ board</h2>
      {!state.hinted && <Speech id="board-ask" />}
      <p className="question" id="board-question"><Words id={question.id} text={question.text} /></p>
      {state.hinted ? (
        <>
          <Speech id="board-hint" />
          <div className="choices" ref={choicesBox} tabIndex={-1} role="group" aria-labelledby="board-question">
            {teams.map((team) => (
              <button
                key={team}
                className="choice"
                disabled={state.misses.includes(team)}
                onClick={() => {
                  check(team);
                  choicesBox.current?.focus({ preventScroll: true });
                }}
              >
                {team}
              </button>
            ))}
          </div>
        </>
      ) : (
        <form className="answer" onSubmit={submit}>
          <input
            ref={field}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            aria-labelledby="board-question"
            placeholder="Team name"
            autoComplete="off"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
          />
          <button className="main-button">Answer</button>
        </form>
      )}
      <Said className="verdict" status bits={message.length > 0 ? message : [`worth-${boardWorth(state)}`]} />
      <div className="row">
        {!state.hinted && (
          <CallButton who="skip" call={() => { setMessage([]); hint(); }}>
            for a hint ({boardWorth(state) - boardWorth(callSkip(state))} evidence)
          </CallButton>
        )}
        <button className="quiet-button" onClick={back}>Come back later</button>
      </div>
    </>
  );
}

function Door({ state, back, enter }: { state: Case; back: () => void; enter: () => void }) {
  if (!doorOpens(state)) {
    const need = `need-${RULES.doorNeeds - evidence(state)}`;
    return (
      <>
        <h2 id="panel-name">Tunnel door</h2>
        <Speeches ids={["door-shut"]} then={[need]} />
        <Said bits={[need]} />
        <div className="row">
          <button className="main-button" onClick={back}>Keep looking</button>
        </div>
      </>
    );
  }
  const left = [AREAS.museum.clues.every((id) => state.clues.includes(id)) ? "door-all" : "door-missed", ...(state.curator ? [] : ["door-curator"])];
  return (
    <>
      <h2 id="panel-name">The tunnel is open</h2>
      <Speeches ids={["door-open"]} then={left} />
      <Said bits={left} />
      <div className="row">
        <button className="main-button" onClick={enter}>Go into the tunnel</button>
        <button className="quiet-button" onClick={back}>Stay in the museum</button>
      </div>
    </>
  );
}

/** The stolen cup, with one wrong winner on it. */
function Cup({ questions, state, back, accuse }: { questions: Question[]; state: Case; back: () => void; accuse: (season: number) => void }) {
  const { season, misses, points } = state.cup;
  const rows = useMemo(() => onTheCup(questions, season), [questions, season]);
  const done = points !== null;
  const fake = `cup-fake-${season}`;
  const list = useRef<HTMLDivElement>(null);
  const box = useRefocus(String(done));
  useSay(useMemo(() => (done ? [fake, "suite-end", `won-${points}`] : ["cup-look", `worth-${cupWorth(state)}`]), [done]));

  if (done) {
    return (
      <div className="stack" ref={box} tabIndex={-1}>
        <h2 id="panel-name">The stolen cup</h2>
        <Speech id={fake} {...cupFake(questions, season)} />
        <Speech id="suite-end" />
        <Said bits={[`won-${points}`]} />
        <div className="row">
          <button className="main-button" onClick={back}>Keep looking</button>
        </div>
      </div>
    );
  }
  return (
    <div className="stack" ref={box} tabIndex={-1}>
      <h2 id="panel-name">The stolen cup</h2>
      <Speech id="cup-look" />
      <div className="choices engraved" ref={list} tabIndex={-1} role="group" aria-label="Which winner on the cup is wrong?">
        {rows.map((row) => (
          <button
            key={row.season}
            className="choice"
            disabled={misses.includes(row.season)}
            onClick={() => {
              accuse(row.season);
              if (row.season === season) return;
              sayAll("cup-no", `still-${cupWorth(blame(state, row.season))}`);
              list.current?.focus({ preventScroll: true });
            }}
          >
            <span>Season {row.season}</span> {row.team}
          </button>
        ))}
      </div>
      <Said className="verdict" status bits={misses.length > 0 ? ["cup-no", `still-${cupWorth(state)}`] : [`worth-${cupWorth(state)}`]} />
      <div className="row">
        <button className="quiet-button" onClick={back}>Come back later</button>
      </div>
    </div>
  );
}

function Notebook({ dialog, state }: { dialog: RefObject<HTMLDialogElement | null>; state: Case }) {
  // What a suspect admitted, with the points for the answers it took.
  const admitted = (who: SuspectId) => {
    const right = state[who]?.right;
    if (right === undefined) return [];
    return told(who, right).map(({ note, after }, i, all) => ({ id: `note-${who}-${after}`, text: note, points: answerPoints(all[i + 1]?.after ?? right) - answerPoints(after) }));
  };
  const caught = (who: SuspectId) =>
    liesOf(who).flatMap((lie) => {
      const { points } = state.lies[lie];
      return points === null ? [] : [{ id: `note-lie-${lie}`, text: LIES[lie].note, points }];
    });
  const clues = (area: AreaId) => state.clues.filter((id) => AREAS[area].clues.includes(id)).map((id) => ({ id: `note-${id}`, text: CLUES[id].note, points: RULES.cluePoints }));
  const notes = [
    ...clues("museum"),
    ...(state.board === null ? [] : [{ id: "note-board", text: BOARD_NOTE, points: state.board }]),
    ...admitted("curator"),
    ...clues("tunnel"),
    ...caught("groundsman"),
    ...admitted("groundsman"),
    ...clues("dressing"),
    ...caught("captain"),
    ...admitted("captain"),
    ...clues("press"),
    ...caught("commentator"),
    ...admitted("commentator"),
    ...clues("suite"),
    ...caught("owner"),
    ...admitted("owner"),
    ...(state.cup.points === null ? [] : [{ id: "note-copy", text: COPY_NOTE, points: state.cup.points }]),
    ...clues("records"),
    ...(state.drawers && slipFound(state) ? [{ id: "note-slip", text: SLIP_NOTE, points: drawerPoints(state.drawers) }] : []),
    ...(realCupFound(state) ? [{ id: "note-shelf", text: REAL_CUP_NOTE, points: state.shelf!.points! }] : []),
    ...(state.finale && finalePoints(state.finale) > 0 ? [{ id: "note-plan", text: PLAN_NOTE, points: finalePoints(state.finale) }] : []),
  ];
  const step = nextStep(state);
  const total = [`total-${evidence(state)}`, ...(doorOpens(state) ? [] : [`need-${RULES.doorNeeds - evidence(state)}`])];
  return (
    <dialog ref={dialog} className="notebook" aria-labelledby="notebook-name" onClose={hush} onClick={(event) => event.target === dialog.current && dialog.current.close()}>
      <div className="page">
        <h2 id="notebook-name">Rae’s notebook</h2>
        {notes.length === 0 ? (
          <p><Words id="notes-none" text={LINES["notes-none"]!.text} /></p>
        ) : (
          <ul>
            {notes.map((note) => (
              <li key={note.id}>
                <span><Words id={note.id} text={note.text} /></span>
                <span className="points">{note.points}<span className="unseen"> evidence</span></span>
              </li>
            ))}
          </ul>
        )}
        <Said className="page-total" bits={total} />
        {step && <p className="page-next"><strong>What to do next</strong> <Words id={step.line} text={LINES[step.line]!.text} /></p>}
        <div className="row">
          <button className="main-button" onClick={() => dialog.current?.close()}>Close</button>
          {notes.length > 0 && <button className="quiet-button" onClick={() => sayAll(...notes.map(({ id }) => id))}>Read my notes aloud</button>}
        </div>
      </div>
    </dialog>
  );
}
