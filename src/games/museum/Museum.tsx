import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { matchAny } from "../../shared/matchName";
import type { Question } from "../quiz/engine";
import { setSound, soundIsOn } from "../../shared/sound";
import { effect, fetchVoices, hush, say, setArea, startAudio, voice } from "./audio";
import { answerPoints, SUSPECT_IDS, told, type SuspectId } from "./interview";
import { Interview, type Reaction } from "./Interview";
import { boardFound, LINES } from "./lines";
import { Speech, Speeches, useSay, Words } from "./Speech";
import {
  accusations,
  accuse,
  AREAS,
  BOARD_NOTE,
  boardRight,
  boardWorth,
  boardWrong,
  callSkip,
  choices,
  CLUES,
  doorOpens,
  evidence,
  findClue,
  isClue,
  lieWorth,
  MOST,
  newCase,
  questioned,
  readCase,
  RULES,
  winners,
  type AreaId,
  type Case,
  type ClueId,
  type Face,
  type PlaceId,
} from "./plot";
import type { Mood } from "./person";
import type { BoardRow, Room } from "./room";

const SAVE = "museum-test";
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
};
const isSuspect = (id: PlaceId): id is SuspectId => SUSPECT_IDS.some((who) => who === id);
const OPENING: Record<AreaId, string> = { museum: "intro", tunnel: "tunnel-in" };

function load(): Case {
  try {
    return readCase(localStorage.getItem(SAVE)) ?? newCase();
  } catch {
    return newCase();
  }
}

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
  /** The line at the bottom of the screen, until the player does something. */
  const [tip, setTip] = useState<AreaId | null>(state.area);
  /** The screen is dark while Rae walks from one place to the other. */
  const [walking, setWalking] = useState<"" | "dark" | "failed">("");
  const [started, setStarted] = useState(false);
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
              if (isClue(id)) {
                effect(now.clues.includes(id) ? "tap" : "clue");
                setState(findClue(now, id));
                made.react(id === "prints" || id === "boots" ? "crouch" : "think", CLUES[id].face);
              } else if (id === "curator") {
                made.react("rest", "smirk");
                made.suspectReact(id, "think", "worried");
              } else if (id === "groundsman") {
                made.react("rest", "smirk");
                made.suspectReact(id, now.groundsman ? "think" : "proud", now.groundsman ? "worried" : "stern");
              } else if (id === "back") go.current("museum");
              else if (id === "pitch") made.react("rest", "smirk");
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
        void fetchVoices("story").catch(() => {});
        await made.load(rowsFor(board, latest.current));
        if (latest.current.area === "tunnel") {
          await made.prepareTunnel();
          made.enter("tunnel");
          setArea("tunnel");
        } else if (latest.current.finished) void made.prepareTunnel().catch(() => {});
        if (!left) setStatus("ready");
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
  useEffect(() => room.current?.setDoor(state.finished), [state.finished, status]);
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
      if (innerHeight <= 520) room.current?.setCovered(box.offsetWidth, 0);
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
    const start: [Mood, Face] = who === "curator" ? ["think", "smirk"] : ["proud", "stern"];
    const him: Record<Reaction, [Mood, Face]> = { start, right: ["think", "worried"], wrong: ["proud", "stern"], end: ["rest", "worried"] };
    room.current?.suspectReact(who, ...him[how]);
    if (how === "right") room.current?.react("rest", "grin");
    else room.current?.react(how === "wrong" ? "think" : "rest", how === "end" ? "oh" : "smirk");
  };

  const goBack = () => {
    const from = here;
    room.current?.stepBack();
    if (from) requestAnimationFrame(() => markers.current.get(from)?.focus({ preventScroll: true }));
  };

  const go = useRef<(to: AreaId) => void>(() => {});
  go.current = (to) => {
    const made = room.current;
    if (!made || walking === "dark") return;
    hush();
    setWalking("dark");
    made.hold(true);
    void (async () => {
      try {
        // Wait for the screen to go dark, and for the tunnel if it is still on its way.
        await Promise.all([new Promise((done) => setTimeout(done, 450)), to === "tunnel" && made.prepareTunnel()]);
        if (room.current !== made) return;
        made.enter(to);
        setArea(to);
        setState((now) => ({ ...now, area: to }));
        setWalking("");
        setTip(to === "tunnel" ? to : null);
        if (to === "tunnel") void say({ who: "rae", id: OPENING.tunnel });
      } catch (error) {
        console.error(error);
        if (room.current === made) setWalking("failed");
      } finally {
        made.hold(false);
      }
    })();
  };
  useEffect(() => {
    if (state.finished) void room.current?.prepareTunnel().catch(() => {});
  }, [state.finished]);

  // The first tap also lets the browser play sound.
  const begin = () => {
    startAudio();
    room.current?.hold(false);
    setStarted(true);
    void say({ who: "rae", id: OPENING[state.area] });
  };
  useEffect(() => {
    if (status === "ready") start.current?.focus();
  }, [status]);

  const startAgain = () => {
    notebook.current?.close();
    hush();
    setState(newCase());
    room.current?.stepBack();
    if (state.area !== "museum") {
      room.current?.enter("museum");
      setArea("museum");
    }
    setTip("museum");
    void say({ who: "rae", id: OPENING.museum });
    SUSPECT_IDS.forEach((who) => room.current?.suspectReact(who, who === "curator" ? "think" : "proud", who === "curator" ? "worried" : "stern"));
  };

  const found = (id: PlaceId) => (isSuspect(id) ? state[id] !== null : id === "board" ? state.board !== null : id === "door" ? state.finished : isClue(id) && state.clues.includes(id));

  return (
    <main className="museum" onKeyDown={(event) => event.key === "Escape" && here && !talking.current && !notebook.current?.open && goBack()}>
      <h1 className="unseen">The Stolen Trophy: {state.area === "tunnel" ? "the players’ tunnel" : "the museum"}</h1>
      <canvas ref={canvas} className="stage" aria-hidden="true" />

      <header className="hud">
        <a className="chip" href="../">Home</a>
        {started && (
          <div className="chips">
            <button
              className="chip round"
              aria-label={loud ? "Turn sound off" : "Turn sound on"}
              onClick={() => {
                setSound(!loud);
                setLoud(!loud);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9.5v5h3.5L12 18.5V5.5L7.5 9.5H4Z" />
                {loud ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
              </svg>
            </button>
        <button
          className="chip notebook-button"
          onClick={() => {
            effect("page");
            notebook.current?.showModal();
          }}
        >
          Notebook
          <span className="score" key={evidence(state)}>
            {evidence(state)}<span className="unseen"> points of</span> evidence
          </span>
        </button>
          </div>
        )}
      </header>

      {started && (
        <nav aria-label="Things to look at" className={here ? "markers away" : "markers"} inert={here !== null}>
          {AREAS[state.area].places.map((id) => (
            <button
              key={id}
              ref={(button) => {
                if (button) markers.current.set(id, button);
                else markers.current.delete(id);
              }}
              className={found(id) ? "marker seen" : "marker"}
              onClick={() => {
                setTip(null);
                effect("tap");
                hush();
                room.current?.visit(id);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {found(id) ? <path d="m6 12.5 4 4 8-9" /> : isSuspect(id) ? <path d="M5 6h14v9h-7l-4 4v-4H5Z" /> : <path d="M10.5 5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Zm4 9.5L19 19" />}
              </svg>
              <span>{NAMES[id]}<span className="unseen">{found(id) ? " (done)" : ""}</span></span>
            </button>
          ))}
        </nav>
      )}

      {started && !here && tip === state.area && !walking && (
        <div className="tip">
          <p className="intro"><Words id={OPENING[tip]} text={LINES[OPENING[tip]]!.text} /></p>
          <p>Tap the floor to walk, or tap a marker to look closer or talk.
          <span className="keys"> The arrow keys work too.</span></p>
        </div>
      )}

      {!started && (
        <div className={status === "ready" ? "cover open" : "cover"} role="status">
          <p className="cover-title">The Stolen Trophy</p>
          {status === "ready" ? (
            <>
              <p className="hook">One night. One missing cup. Everybody is hiding something.</p>
              <button ref={start} className="begin" onClick={begin}>{evidence(state) > 0 ? "Carry on" : "Start the case"}</button>
              <p className="hint">Best with the sound on</p>
            </>
          ) : status === "loading" ? (
            <p>Opening the museum…</p>
          ) : (
            <p>
              The museum could not open. Check your connection and reload the page. If that does not help, this browser may have 3D
              graphics turned off.
            </p>
          )}
        </div>
      )}

      <div className={walking ? "curtain shut" : "curtain"} role="status">
        {walking === "failed" && (
          <>
            <p>The tunnel could not open. Check your connection.</p>
            <button
              className="main-button"
              onClick={() => {
                setWalking("");
                room.current?.stepBack();
              }}
            >
              Back to the museum
            </button>
          </>
        )}
      </div>

      {here && here !== "back" && !walking && (
        <section className="panel" ref={panel} tabIndex={-1} aria-labelledby="panel-name" key={here}>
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
            <Groundsman
              state={state}
              back={goBack}
              accuse={(id) => {
                const next = accuse(state, id);
                const caught = next.lie.points !== null;
                setState(next);
                effect(caught ? "admit" : "wrong");
                room.current?.suspectReact("groundsman", caught ? "think" : "proud", caught ? "worried" : "stern");
                room.current?.react(caught ? "rest" : "think", caught ? "grin" : "oh");
              }}
            >
              <Interview
                who="groundsman"
                area="tunnel"
                extra={state.lie.points === null ? 0 : RULES.lieSeconds}
                opening={state.lie.points === null ? ["groundsman-how"] : ["groundsman-caught", "groundsman-how"]}
                questions={questions}
                state={state}
                back={goBack}
                react={suspectReacts("groundsman")}
                hold={hold}
                finish={(topic, right, asked) => setState((now) => questioned(now, "groundsman", topic, right, asked))}
              />
            </Groundsman>
          )}
          {here === "pitch" && <Pitch state={state} back={goBack} again={startAgain} />}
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

      <Notebook dialog={notebook} state={state} again={startAgain} />
    </main>
  );
}

/** He starts with a lie. Prove it, or question him without. */
function Groundsman(props: { state: Case; back: () => void; accuse: (id: Parameters<typeof accuse>[1]) => void; children: ReactNode }) {
  const { state, back, accuse, children } = props;
  const [letGo, setLetGo] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const clues = accusations(state);
  const proof = clues.some((one) => one.proves);
  const { misses, points } = state.lie;
  const settled = points !== null || letGo || state.groundsman !== null;
  useSay(settled ? [] : ["groundsman-lie", proof ? "lie-ask" : "lie-none"]);
  // The button that was pressed has gone, so keep the keyboard focus in the panel.
  const wasSettled = useRef(settled);
  useEffect(() => {
    if (!settled || wasSettled.current) return;
    box.current?.focus({ preventScroll: true });
    box.current?.closest(".panel")?.scrollTo(0, 0);
  }, [settled]);

  if (settled) return <div className="stack" ref={box} tabIndex={-1}>{children}</div>;
  return (
    <>
      <h2 id="panel-name">Mr Das, the groundsman</h2>
      <Speech id="groundsman-lie" />
      <Speech id={proof ? "lie-ask" : "lie-none"} />
      {proof && (
        <div className="choices proofs" ref={box} tabIndex={-1} role="group" aria-label="Which clue proves he’s lying?">
          {clues.map((clue) => (
            <button
              key={clue.id}
              className="choice"
              disabled={misses.includes(clue.id)}
              onClick={() => {
                accuse(clue.id);
                if (!clue.proves) {
                  void say({ who: "groundsman", id: "groundsman-nothing" });
                  box.current?.focus({ preventScroll: true });
                }
              }}
            >
              {clue.note}
            </button>
          ))}
        </div>
      )}
      {proof && (
        <p className="verdict" role="status">
          {misses.length > 0 && "“That proves nothing.” Try another clue. "}Worth {lieWorth(state)} evidence and {RULES.lieSeconds} more seconds
        </p>
      )}
      <div className="row">
        <button className={proof ? "quiet-button" : "main-button"} onClick={back}>{proof ? "Come back later" : "Look for proof"}</button>
        <button className="quiet-button" onClick={() => setLetGo(true)}>Question him without proof</button>
      </div>
    </>
  );
}

function ClueCard({ id, back }: { id: ClueId; back: () => void }) {
  return (
    <>
      <h2 id="panel-name">{CLUES[id].place}</h2>
      <Speeches ids={[`clue-${id}`]} />
      <p className="noted">In your notebook, worth {RULES.cluePoints} evidence</p>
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
  const [message, setMessage] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const after = useRef<HTMLButtonElement>(null);
  const choicesBox = useRef<HTMLDivElement>(null);
  const done = state.board !== null;
  const found = `board-found-${state.season}`;
  useSay(done ? [found] : state.hinted ? ["board-hint"] : ["board-ask", question.id]);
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
        <p className="noted">In your notebook, worth {state.board} evidence</p>
        <div className="row">
          <button ref={after} className="main-button" onClick={back}>Keep looking</button>
        </div>
      </>
    );
  }

  const check = (guess: string) => {
    const verdict = matchAny(guess, question.answers);
    if (verdict === "unclear") return setMessage("That could be more than one team. Give the full name.");
    if (verdict === "wrong") {
      const next = boardWorth(boardWrong(state, guess));
      effect("wrong");
      setMessage(`Not ${guess}. Try again, the plate is still worth ${next} evidence.`);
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
      <p className="verdict" role="status">{message || `Worth ${boardWorth(state)} evidence`}</p>
      <div className="row">
        {!state.hinted && (
          <button className="quiet-button" onClick={() => { setMessage(""); hint(); }}>
            Call Skip for a hint ({boardWorth(state) - boardWorth(callSkip(state))} evidence)
          </button>
        )}
        <button className="quiet-button" onClick={back}>Come back later</button>
      </div>
    </>
  );
}

function Door({ state, back, enter }: { state: Case; back: () => void; enter: () => void }) {
  if (!doorOpens(state)) {
    return (
      <>
        <h2 id="panel-name">Tunnel door</h2>
        <Speeches ids={["door-shut"]} />
        <p className="noted">
          {evidence(state)} of the {RULES.doorNeeds} evidence you need
        </p>
        <div className="row">
          <button className="main-button" onClick={back}>Keep looking</button>
        </div>
      </>
    );
  }
  const missed = AREAS.museum.clues.filter((id) => !state.clues.includes(id)).length;
  return (
    <>
      <h2 id="panel-name">The tunnel is open</h2>
      <Speeches ids={["door-open"]} />
      <p className="noted">
        {missed > 0 ? `You can still find ${missed} more ${missed === 1 ? "clue" : "clues"} in here. ` : "You found every clue in here. "}
        {!state.curator && "You haven’t questioned the curator yet. "}
        You can always come back.
      </p>
      <div className="row">
        <button className="main-button" onClick={enter}>Go into the tunnel</button>
        <button className="quiet-button" onClick={back}>Stay in the museum</button>
      </div>
    </>
  );
}

/** The way out to the ground, where the story stops for now. */
function Pitch({ state, back, again }: { state: Case; back: () => void; again: () => void }) {
  if (!state.groundsman) {
    return (
      <>
        <h2 id="panel-name">Way to the pitch</h2>
        <Speeches ids={["pitch-wait"]} />
        <div className="row">
          <button className="main-button" onClick={back}>Stay in the tunnel</button>
        </div>
      </>
    );
  }
  return (
    <>
      <h2 id="panel-name">Way to the pitch</h2>
      <Speeches ids={["pitch-end"]} />
      <p className="total">
        <strong>{evidence(state)}</strong> of {MOST} evidence
      </p>
      <p className="noted">This is the end of the story so far.</p>
      <div className="row">
        <button className="main-button" onClick={back}>Stay in the tunnel</button>
        <button className="quiet-button" onClick={again}>Play it again</button>
      </div>
    </>
  );
}

function Notebook({ dialog, state, again }: { dialog: RefObject<HTMLDialogElement | null>; state: Case; again: () => void }) {
  // What a suspect admitted, with the points for the answers it took.
  const admitted = (who: SuspectId) => {
    const right = state[who]?.right;
    if (right === undefined) return [];
    return told(who, right).map(({ note, after }, i, all) => ({ text: note, points: answerPoints(all[i + 1]?.after ?? right) - answerPoints(after) }));
  };
  const clues = (area: AreaId) => state.clues.filter((id) => AREAS[area].clues.includes(id)).map((id) => ({ text: CLUES[id].note, points: RULES.cluePoints }));
  const notes = [
    ...clues("museum"),
    ...(state.board === null ? [] : [{ text: BOARD_NOTE, points: state.board }]),
    ...admitted("curator"),
    ...clues("tunnel"),
    ...(state.lie.points === null ? [] : [{ text: "The groundsman lied. He had the tunnel key all along.", points: state.lie.points }]),
    ...admitted("groundsman"),
  ];
  return (
    <dialog ref={dialog} className="notebook" aria-labelledby="notebook-name" onClick={(event) => event.target === dialog.current && dialog.current.close()}>
      <div className="page">
        <h2 id="notebook-name">Rae’s notebook</h2>
        {notes.length === 0 ? (
          <p>No clues yet. Look at the things marked in the room.</p>
        ) : (
          <ul>
            {notes.map((note) => (
              <li key={note.text}>
                <span>{note.text}</span>
                <span className="points">{note.points}<span className="unseen"> evidence</span></span>
              </li>
            ))}
          </ul>
        )}
        <p className="page-total">
          {evidence(state)} evidence{state.finished ? `, out of ${MOST} so far.` : `. The tunnel door opens at ${RULES.doorNeeds}.`}
        </p>
        <div className="row">
          <button className="main-button" onClick={() => dialog.current?.close()}>Close</button>
          {notes.length > 0 && <button className="quiet-button" onClick={again}>Start again</button>}
        </div>
      </div>
    </dialog>
  );
}
