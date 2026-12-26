import { useEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from "react";
import { matchAny } from "../../shared/matchName";
import type { Question } from "../quiz/engine";
import { setSound, soundIsOn } from "../../shared/sound";
import { effect, fetchVoices, hush, say, startAudio, voice } from "./audio";
import { answerPoints, INTERVIEW, told } from "./interview";
import { Interview, type Reaction } from "./Interview";
import { boardFound, STORY } from "./lines";
import { Speech, Speeches, useSay, Words } from "./Speech";
import {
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
  newCase,
  questioned,
  readCase,
  RULES,
  winners,
  type Case,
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
};
const PLACE_IDS = Object.keys(NAMES) as PlaceId[];
const MOST = Object.keys(CLUES).length * RULES.cluePoints + RULES.boardPoints + INTERVIEW.mostAnswers * INTERVIEW.pointsPerAnswer;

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
  const [moved, setMoved] = useState(false);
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
              setMoved(true);
              const now = latest.current;
              if (isClue(id)) {
                effect(now.clues.includes(id) ? "tap" : "clue");
                setState(findClue(now, id));
                made.react(id === "prints" ? "crouch" : "think", CLUES[id].face);
              } else if (id === "curator") {
                made.react("rest", "smirk");
                made.curatorReact("think", "worried");
              } else if (id === "board") made.react("think", "smirk");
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
            step: (rug) => effect(rug ? "rug" : "step"),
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
  const curatorReacts = (how: Reaction) => {
    const him: Record<Reaction, [Mood, Face]> = { start: ["think", "smirk"], right: ["think", "worried"], wrong: ["proud", "stern"], end: ["rest", "worried"] };
    room.current?.curatorReact(...him[how]);
    if (how === "right") room.current?.react("rest", "grin");
    else room.current?.react(how === "wrong" ? "think" : "rest", how === "end" ? "oh" : "smirk");
  };

  const goBack = () => {
    const from = here;
    room.current?.stepBack();
    if (from) requestAnimationFrame(() => markers.current.get(from)?.focus({ preventScroll: true }));
  };

  // The first tap also lets the browser play sound.
  const begin = () => {
    startAudio();
    room.current?.hold(false);
    setStarted(true);
    void say({ who: "rae", id: "intro" });
  };
  useEffect(() => {
    if (status === "ready") start.current?.focus();
  }, [status]);

  const startAgain = () => {
    notebook.current?.close();
    setState(newCase());
    room.current?.stepBack();
  };

  const found = (id: PlaceId) => (id === "curator" ? state.curator !== null : id === "board" ? state.board !== null : id === "door" ? state.finished : state.clues.includes(id));

  return (
    <main className="museum" onKeyDown={(event) => event.key === "Escape" && here && !talking.current && !notebook.current?.open && goBack()}>
      <h1 className="unseen">The Stolen Trophy: the museum</h1>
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
          {PLACE_IDS.map((id) => (
            <button
              key={id}
              ref={(button) => {
                if (button) markers.current.set(id, button);
                else markers.current.delete(id);
              }}
              className={found(id) ? "marker seen" : "marker"}
              onClick={() => {
                setMoved(true);
                effect("tap");
                hush();
                room.current?.visit(id);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {found(id) ? <path d="m6 12.5 4 4 8-9" /> : id === "curator" ? <path d="M5 6h14v9h-7l-4 4v-4H5Z" /> : <path d="M10.5 5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Zm4 9.5L19 19" />}
              </svg>
              <span>{NAMES[id]}<span className="unseen">{found(id) ? " (done)" : ""}</span></span>
            </button>
          ))}
        </nav>
      )}

      {started && !here && !moved && (
        <div className="tip">
          <p className="intro"><Words id="intro" text={STORY.intro!.text} /></p>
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

      {here && (
        <section className="panel" ref={panel} tabIndex={-1} aria-labelledby="panel-name" key={here}>
          {isClue(here) && <ClueCard id={here} back={goBack} />}
          {here === "curator" && (
            <Interview
              questions={questions}
              state={state}
              back={goBack}
              react={curatorReacts}
              hold={hold}
              finish={(topic, right) => setState((now) => questioned(now, topic, right))}
            />
          )}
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
          {here === "door" && <Door state={state} back={goBack} again={startAgain} />}
        </section>
      )}

      <Notebook dialog={notebook} state={state} again={startAgain} />
    </main>
  );
}

function ClueCard({ id, back }: { id: keyof typeof CLUES; back: () => void }) {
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

function Door({ state, back, again }: { state: Case; back: () => void; again: () => void }) {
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
  const missed = (Object.keys(CLUES) as (keyof typeof CLUES)[]).filter((id) => !state.clues.includes(id)).length;
  return (
    <>
      <h2 id="panel-name">The tunnel is open</h2>
      <Speeches ids={["door-open"]} />
      <p className="total">
        <strong>{evidence(state)}</strong> of {MOST} evidence
      </p>
      <p className="noted">
        {missed > 0 ? `You can still find ${missed} more ${missed === 1 ? "clue" : "clues"} in here. ` : "You found every clue. "}
        {!state.curator && "You haven’t questioned the curator yet. "}
        This is the end of the museum test.
      </p>
      <div className="row">
        <button className="main-button" onClick={back}>Stay in the museum</button>
        <button className="quiet-button" onClick={again}>Play it again</button>
      </div>
    </>
  );
}

function Notebook({ dialog, state, again }: { dialog: RefObject<HTMLDialogElement | null>; state: Case; again: () => void }) {
  const right = state.curator?.right ?? 0;
  const notes = [
    ...state.clues.map((id) => ({ text: CLUES[id].note, points: RULES.cluePoints })),
    ...(state.board === null ? [] : [{ text: BOARD_NOTE, points: state.board }]),
    // What he admitted, with the points for the answers it took.
    ...(state.curator ? told(right).map(({ note, after }, i, all) => ({ text: note, points: answerPoints(all[i + 1]?.after ?? right) - answerPoints(after) })) : []),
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
          {evidence(state)} evidence. The tunnel door opens at {RULES.doorNeeds}.
        </p>
        <div className="row">
          <button className="main-button" onClick={() => dialog.current?.close()}>Close</button>
          {notes.length > 0 && <button className="quiet-button" onClick={again}>Start again</button>}
        </div>
      </div>
    </dialog>
  );
}
