// The last scene: everybody is in the museum, the buyer is at the door, and Rae says who did it.
import { useEffect, useMemo, useRef, useState } from "react";
import { effect, fetchVoices, setTune } from "./audio";
import { endingFor, goOn, GUILTY, isDenial, pick, proofsFor, stepWorth, untilBetter, type Denial, type EndProof, type Ending, type Finale as Scene, type Step } from "./finale";
import { loadPictures, Picture, Reel, type PictureId } from "./Film";
import { SUSPECT_IDS, SUSPECTS } from "./interview";
import { AFTER, afterLine, endAsk, ENDINGS, endReal, LINES } from "./lines";
import { endProofs, evidence, MOST, realWinners, type Case } from "./plot";
import type { Question } from "../quiz/engine";
import { proofNote } from "./guide";
import { PEOPLE, Said, Speech, useSay, Words } from "./Speech";

const PICTURES: Record<Step, PictureId> = { buyer: "buyer", who: "five", rich: "accused", sold: "accused", one: "accused", winner: "cup", over: "final" };

interface Props {
  state: Case;
  questions: Question[];
  change: (finale: Scene) => void;
  /** Back to the museum, once it is over. */
  stay: () => void;
  again: () => void;
}

export function Finale({ state, questions, change, stay, again }: Props) {
  const finale = state.finale!;
  const { step } = finale;
  /** The closing film plays when the last answer is in, and again when the player asks. */
  const [film, setFilm] = useState(false);
  const total = evidence(state);
  const ending = endingFor(total, MOST);
  const { title, scenes } = ENDINGS[ending];
  const { season } = state.cup;
  const frames = useMemo(
    () => [{ picture: "cup" as const, line: `end-real-${season}`, text: endReal(questions, season).text }, ...scenes.map((scene, i) => ({ ...scene, confetti: i === scenes.length - 1 && ending !== "weak" }))],
    [ending, season, questions],
  );
  useEffect(() => {
    for (const pack of ["ending", "notes", "score"] as const) void fetchVoices(pack).catch(() => {});
    void loadPictures(["buyer", "five", "accused", "cup", ...scenes.map(({ picture }) => picture)]);
  }, [ending]);
  useEffect(() => setTune(step !== "over" ? "question" : ending === "weak" ? "story" : "proud"), [step, ending]);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (film) return;
    box.current?.focus({ preventScroll: true });
    box.current?.scrollTo(0, 0);
  }, [step, film]);

  const choose = (choice: string, right: boolean) => {
    const next = pick(finale, choice, right);
    if (next === finale) return;
    effect(right ? "admit" : "wrong");
    change(next);
    if (next.step === "over") setFilm(true);
    else if (!right) box.current?.focus({ preventScroll: true });
  };

  if (film) return <Reel name={title} frames={frames} end="What happened next" done={() => setFilm(false)} skip={() => setFilm(false)} />;
  return (
    <div className={`film finale at-${step}`}>
      <Picture scene={step === "over" && ending === "weak" ? "free" : PICTURES[step]} time={26000} />
      <section className="panel" ref={box} tabIndex={-1} aria-labelledby="panel-name" key={step}>
        {step === "buyer" && <Buyer next={() => {
          effect("tap");
          change(goOn(finale));
        }} />}
        {step === "who" && <Who finale={finale} choose={choose} />}
        {isDenial(step) && <Denies denial={step} finale={finale} notes={endProofs(state)} choose={choose} next={() => {
          effect("tap");
          change(goOn(finale));
        }} />}
        {step === "winner" && <Winner finale={finale} season={season} questions={questions} choose={choose} />}
        {step === "over" && <Over title={title} ending={ending} total={total} stay={stay} again={again} watch={() => setFilm(true)} />}
      </section>
    </div>
  );
}

function Buyer({ next }: { next: () => void }) {
  const lines = ["end-wait", "end-buyer", "end-stay"];
  useSay(lines);
  return (
    <>
      <h2 id="panel-name">The buyer is here</h2>
      {lines.map((id) => <Speech key={id} id={id} />)}
      <div className="row">
        <button className="main-button" onClick={next}>Bring everybody in</button>
      </div>
    </>
  );
}

type Choose = (choice: string, right: boolean) => void;
const worth = (finale: Scene) => `${finale.misses.length > 0 ? "still" : "worth"}-${stepWorth(finale)}`;
const Worth = ({ finale }: { finale: Scene }) => <Said className="verdict" status bits={[worth(finale)]} />;

function Who({ finale, choose }: { finale: Scene; choose: Choose }) {
  const last = finale.misses.at(-1);
  // Whoever is accused by mistake answers back.
  const says = last ? `end-who-${last}` : "end-who";
  useSay([says, worth(finale)]);
  return (
    <>
      <h2 id="panel-name">Who planned it?</h2>
      <Speech key={says} id={says} />
      <div className="faces" role="group" aria-labelledby="panel-name">
        {SUSPECT_IDS.map((who) => (
          <button key={who} className="choice" disabled={finale.misses.includes(who)} onClick={() => choose(who, who === GUILTY)}>
            <img src={PEOPLE[who].face} alt="" width="60" height="60" />
            {SUSPECTS[who].name}
            <span>{SUSPECTS[who].job}</span>
          </button>
        ))}
      </div>
      <Worth finale={finale} />
    </>
  );
}

/** What he says when the one before is proved, or when he is first accused. */
const BEFORE: Record<Denial, string> = { rich: "end-who-owner", sold: "end-rich-caught", one: "end-sold-caught" };
const EARLIER: Partial<Record<Denial, Denial>> = { sold: "rich", one: "sold" };
const TITLES: Record<Denial, string> = { rich: "“I’m a rich man”", sold: "“Nobody has sold it”", one: "“There’s only one cup”" };

interface DeniesProps {
  denial: Denial;
  finale: Scene;
  notes: Partial<Record<EndProof, string>>;
  choose: Choose;
  next: () => void;
}

function Denies({ denial, finale, notes, choose, next }: DeniesProps) {
  const proofs = proofsFor(denial, Object.keys(notes) as EndProof[]);
  const earlier = EARLIER[denial];
  // He only gives in to a proof. If Rae had none, he goes straight on.
  const before = !earlier || finale.points[earlier] !== undefined ? [BEFORE[denial]] : [];
  const ask = proofs.length > 0 ? `end-${denial}-ask` : "end-none";
  const missed = finale.misses.length > 0;
  const score = proofs.length > 0 ? [worth(finale)] : [];
  const lines = missed ? ["end-nothing", ...score] : [...before, `end-${denial}`, ask, ...proofs.map(({ id }) => proofNote(id)), ...score];
  useSay(lines, finale.misses.length);
  return (
    <>
      <h2 id="panel-name">{TITLES[denial]}</h2>
      {!missed && before.map((id) => <p className="step" key={id}>“<Words id={id} text={LINES[id]!.text} />”</p>)}
      <Speech key={missed ? "nothing" : denial} id={missed ? "end-nothing" : `end-${denial}`} />
      <Speech id={ask} />
      {proofs.length > 0 ? (
        <>
          <div className="choices proofs" role="group" aria-label="Which clue proves it?">
            {proofs.map(({ id, proves }) => (
              <button key={id} className="choice" disabled={finale.misses.includes(id)} onClick={() => choose(id, proves)}><Words id={proofNote(id)} text={notes[id]!} /></button>
            ))}
          </div>
          <Worth finale={finale} />
        </>
      ) : (
        <div className="row">
          <button className="main-button" onClick={next}>Go on without it</button>
        </div>
      )}
    </>
  );
}

function Winner({ finale, season, questions, choose }: { finale: Scene; season: number; questions: Question[]; choose: Choose }) {
  const missed = finale.misses.length > 0;
  const ask = `end-ask-${season}`;
  const lines = [...(missed ? ["end-winner-no"] : [...(finale.points.one === undefined ? [] : ["end-one-caught"]), "end-black", ask]), worth(finale)];
  useSay(lines, finale.misses.length);
  return (
    <>
      <h2 id="panel-name">Is this the real cup?</h2>
      {!missed && finale.points.one !== undefined && <p className="step">“<Words id="end-one-caught" text={LINES["end-one-caught"]!.text} />”</p>}
      {missed ? <Speech id="end-winner-no" /> : <Speech id="end-black" />}
      <Speech id={ask} text={endAsk(season).text} who="rae" />
      <div className="choices" role="group" aria-label={`Who won season ${season}?`}>
        {realWinners(questions, season).map(({ team, right }) => (
          <button key={team} className="choice" disabled={finale.misses.includes(team)} onClick={() => choose(team, right)}>{team}</button>
        ))}
      </div>
      <Worth finale={finale} />
    </>
  );
}

function Over({ title, ending, total, stay, again, watch }: { title: string; ending: Ending; total: number; stay: () => void; again: () => void; watch: () => void }) {
  const people = [GUILTY, ...AFTER];
  const better = untilBetter(total, MOST) === null ? [] : [`better-${ending}`];
  useSay([`title-${ending}`, `total-${total}`, ...better, ...people.map((who) => afterLine(who, ending))]);
  return (
    <>
      <h2 id="panel-name">{title}</h2>
      <p className="total"><strong>{total}</strong> of {MOST} evidence</p>
      {better.length > 0 && <Said bits={better} />}
      <ul className="after">
        {people.map((who) => (
          <li key={who}>
            <img src={PEOPLE[who].face} alt="" width="44" height="44" />
            <span><Words id={afterLine(who, ending)} text={LINES[afterLine(who, ending)]!.text} /></span>
          </li>
        ))}
      </ul>
      <div className="row">
        <button className="main-button" onClick={again}>Play it again</button>
        <button className="quiet-button" onClick={watch}>Watch the ending again</button>
        <button className="quiet-button" onClick={stay}>Stay in the museum</button>
      </div>
    </>
  );
}
