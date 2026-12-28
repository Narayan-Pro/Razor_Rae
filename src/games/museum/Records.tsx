// The cabinet in the records room: every name on the list opens a drawer. There is no timer, and Rae can walk away and come back.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { effect, fetchVoices, hush, say } from "./audio";
import { LINES } from "./lines";
import { askSkip, CABINET, drawerPoints, factAbout, factLine, forceOpen, isOpen, listLine, listOf, nameLine, nameOne, nextHint, openCabinet, playersIn, RECORD_TOPICS, RECORDS_IDS, topicOf, type Drawers } from "./records";
import { CallButton } from "./Phone";
import { Speech, Speeches, useSay, Words } from "./Speech";

const MISSES = ["names-no-0", "names-no-1", "names-no-2", "names-no-3"];

interface Props {
  drawers: Drawers | null;
  change: (drawers: Drawers) => void;
  back: () => void;
  react: (how: "start" | "right" | "wrong" | "end") => void;
  evidence: number;
  most: number;
  /** Straight back to the museum, where the slip points. */
  hunt: () => void;
}

export function Records({ drawers, change, back, react, evidence, most, hunt }: Props) {
  const box = useRef<HTMLDivElement>(null);
  /** The last name is still being read out, so the slip in the drawer can wait. */
  const [ending, setEnding] = useState(false);
  const step = drawers === null ? "choose" : isOpen(drawers) && !ending ? "end" : "names";
  const was = useRef(step);
  useEffect(() => {
    if (was.current === step) return;
    was.current = step;
    // The list puts the cursor in its own box.
    if (step === "end") box.current?.focus({ preventScroll: true });
    box.current?.closest(".panel")?.scrollTo(0, 0);
  }, [step]);

  return (
    <div className="stack" ref={box} tabIndex={-1}>
      {step === "choose" ? (
        <Choose
          back={back}
          choose={(id) => {
            effect("tap");
            void fetchVoices(id).catch(() => {});
            react("start");
            change(openCabinet(id));
          }}
        />
      ) : step === "names" ? (
        <Names
          drawers={drawers!}
          back={back}
          react={react}
          change={(next) => {
            if (isOpen(next)) setEnding(true);
            change(next);
          }}
          open={() => {
            setEnding(false);
            effect("admit");
            react("end");
          }}
        />
      ) : (
        <Slip evidence={evidence} most={most} back={back} hunt={hunt} />
      )}
    </div>
  );
}

function Choose({ back, choose }: { back: () => void; choose: (id: (typeof RECORDS_IDS)[number]) => void }) {
  return (
    <>
      <h2 id="panel-name">The locked drawers</h2>
      <Speeches ids={["drawers-look", "drawers-how"]} />
      <ul className="facts">
        <li><strong>{CABINET.drawers}</strong> drawers, no timer</li>
        <li><strong>{CABINET.namePoints}</strong> evidence per name</li>
        <li><strong>0</strong> off for a wrong name</li>
      </ul>
      <p className="question" id="topic-name">Which list will you try?</p>
      <div className="choices topics" role="group" aria-labelledby="topic-name">
        {RECORDS_IDS.map((id) => (
          <button key={id} className="choice topic" onClick={() => choose(id)}>
            {RECORD_TOPICS[id].name}
            <span>{RECORD_TOPICS[id].about}</span>
          </button>
        ))}
      </div>
      <div className="row">
        <button className="quiet-button" onClick={back}>Come back later</button>
      </div>
    </>
  );
}

function Names({ drawers, change, back, react, open }: { drawers: Drawers; change: (drawers: Drawers) => void; back: () => void; react: Props["react"]; open: () => void }) {
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState("");
  const [misses, setMisses] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const pull = useRef<HTMLButtonElement>(null);
  const { list, named, hinted, forced } = drawers;
  const topic = topicOf(list);
  const { text, note } = listOf(list);
  const over = isOpen(drawers);
  const players = playersIn(drawers);
  const points = drawerPoints(drawers);

  useEffect(() => {
    void say({ who: "rae", id: listLine(list) });
    field.current?.focus({ preventScroll: true });
    return hush;
  }, []);
  useEffect(() => {
    if (over) pull.current?.focus({ preventScroll: true });
  }, [over]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    field.current?.focus({ preventScroll: true });
    const name = typed.trim();
    if (!name || over) return;
    const { drawers: next, verdict } = nameOne(drawers, name);
    if (verdict === "unclear") return setMessage(`More than one player fits ${name}. Type the full name.`);
    setTyped("");
    if (verdict === "already") return setMessage(`You’ve named ${name} already.`);
    if (verdict === "wrong") {
      effect("locked");
      react("wrong");
      setMessage(`${name} isn’t on this list. It costs nothing, so try another.`);
      setMisses(misses + 1);
      return void say({ who: "rae", id: MISSES[misses % MISSES.length]! });
    }
    const full = next.named.at(-1)!;
    const [left, helped] = [CABINET.drawers - next.named.length, hinted.includes(full)];
    effect("drawer");
    react("right");
    setMessage(`${full} opens a drawer${helped ? ", but Skip helped, so it earns nothing" : ""}. ${left > 0 ? `${left} to go.` : "That’s all ten."}`);
    void say({ who: "rae", id: nameLine(topic, full) }, ...(left === 5 ? [{ who: "rae" as const, id: "names-half" }] : left === 0 ? [{ who: "rae" as const, id: "names-all" }] : []));
    change(next);
  };
  const callSkip = () => {
    const next = askSkip(drawers);
    setMessage("");
    effect("tap");
    void say({ who: "skip", id: factLine(topic, next.hinted.at(-1)!) });
    field.current?.focus({ preventScroll: true });
    change(next);
  };
  const giveUp = () => {
    setMessage("");
    effect("crack");
    void say({ who: "rae", id: "names-forced" });
    change(forceOpen(drawers));
  };

  const last = hinted.at(-1);
  const hint = !over && last !== undefined && !named.includes(last) ? last : null;

  return (
    <>
      <div className="asking">
        <h2 id="panel-name"><Words id={listLine(list)} text={`${text}.`} /></h2>
        <p className="step">{named.length} of {CABINET.drawers}</p>
      </div>
      {note && !over && <p className="rule">{note}</p>}
      <ol className="drawers">
        {Array.from({ length: CABINET.drawers }, (_, i) => {
          const player = players[i];
          return (
            <li key={i} className={player ? "pulled" : ""}>
              {player ? <><span className="drawer-name">{player.name}</span><span className="drawer-stat">{player.stat}</span></> : <span className="unseen">locked</span>}
            </li>
          );
        })}
      </ol>
      {hint && <Speech id={factLine(topic, hint)} who="skip" text={factAbout(hint)} />}
      {over && <Speech id={forced ? "names-forced" : "names-all"} />}
      {!over && (
        <form className="answer" onSubmit={submit}>
          <input
            ref={field}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            aria-label="Player’s name"
            placeholder="Player’s name"
            autoComplete="off"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
          />
          <button className="main-button">Try it</button>
        </form>
      )}
      <p className="verdict" role="status">{message} {over || named.length > 0 ? `${points} evidence from these drawers.` : ""}</p>
      <div className="row tight">
        {over ? (
          <button ref={pull} className="main-button" onClick={open}>Look in the last drawer</button>
        ) : (
          <>
            {nextHint(drawers) && <CallButton who="skip" call={callSkip}>(that name earns 0)</CallButton>}
            <button className="quiet-button" onClick={giveUp}>I don’t know any more</button>
            <button className="quiet-button" onClick={back}>Come back later</button>
          </>
        )}
      </div>
    </>
  );
}

/** What was in the last drawer. It sends Rae back to the museum. */
function Slip({ evidence, most, back, hunt }: { evidence: number; most: number; back: () => void; hunt: () => void }) {
  useSay(["drawers-slip", "records-end"]);
  return (
    <>
      <h2 id="panel-name">The last drawer</h2>
      <Speech id="drawers-slip" text={LINES["drawers-slip"]!.text} />
      <Speech id="records-end" />
      <p className="total"><strong>{evidence}</strong> of {most} evidence</p>
      <div className="row">
        <button className="main-button" onClick={hunt}>Go back to the museum</button>
        <button className="quiet-button" onClick={back}>Stay in the records room</button>
      </div>
    </>
  );
}
