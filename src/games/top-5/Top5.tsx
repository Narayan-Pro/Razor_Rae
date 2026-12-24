import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnswerBox } from "../../shared/AnswerBox";
import { pickFresh } from "../../shared/pick";
import { bowled, hitSix, Stadium } from "../../shared/Stadium";
import { loseMusic, play, raiseTension, startMusic, stopMusic } from "../../shared/sound";
import { load, save } from "../../shared/storage";
import facts from "./facts.json";
import { askHint, isComplete, isOver, livesLeft, RULES, score, startRound, tryName, type Heading, type Round } from "./engine";

/** How long the last shot stays on screen before the result, in milliseconds. */
const LAST_SHOT = 1600;

const FACTS: Record<string, string> = facts;

export function Top5({ headings }: { headings: Heading[] }) {
  const [round, setRound] = useState<Round>();
  const [finished, setFinished] = useState(false);

  function begin() {
    startMusic();
    const seen = load<string[]>("top5-seen", []);
    const heading = pickFresh(headings, seen);
    save("top5-seen", [...seen.filter((id) => id !== heading.id), heading.id]);
    setFinished(false);
    setRound(startRound(heading));
  }

  function finish(last: Round) {
    if (isComplete(last)) {
      stopMusic();
      play("end");
    } else {
      void loseMusic();
    }
    setRound(last);
    setFinished(true);
  }

  useEffect(() => () => stopMusic(), []);

  if (!round) return <HowToPlay onPlay={begin} />;
  if (finished) return <Result round={round} onPlay={begin} />;
  return <Playing key={round.heading.id} start={round} onFinish={finish} />;
}

function HowToPlay({ onPlay }: { onPlay: () => void }) {
  return (
    <section className="intro">
      <h1>Top 5</h1>
      <p className="lead">
        You get one record. Name the five players at the top of it, in any order, and each one goes to the right
        place. Stuck? Ask for a hint. There is no clock, but you have only {RULES.lives} lives.
      </p>
      <dl className="rules">
        <div><dt className="rule-right">+{RULES.namePoints}</dt><dd>for each player you name</dd></div>
        <div><dt className="rule-wrong">−1 life</dt><dd>for a wrong name</dd></div>
        <div><dt className="rule-right">+{RULES.lifePoints}</dt><dd>for each life left when you get all five</dd></div>
      </dl>
      <button className="big-button" onClick={onPlay}>Start</button>
    </section>
  );
}

function Lives({ left }: { left: number }) {
  return (
    <span className="lives" role="img" aria-label={`${left} of ${RULES.lives} lives left`}>
      {Array.from({ length: RULES.lives }, (_, i) => (
        <svg key={i} className={i < left ? "life" : "life life-lost"} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 3.5Q12.5 12 8 20.5M16 3.5Q11.5 12 16 20.5" />
        </svg>
      ))}
    </span>
  );
}

function rankOf(round: Round, name: string): string {
  return round.heading.places.find(({ names }) => names.includes(name))!.rank.replace("=", ", level with another player");
}

/** Picks dark or white letters, whichever is easier to read on the colour. */
function inkOn(colour: string): string {
  const [r = 0, g = 0, b = 0] = [1, 3, 5]
    .map((at) => parseInt(colour.slice(at, at + 2), 16) / 255)
    .map((part) => (part <= 0.04 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? "#0b1524" : "#ffffff";
}

function colours(heading: Heading) {
  return { "--team": heading.colour, "--on-team": inkOn(heading.colour) } as CSSProperties;
}

function Title({ heading }: { heading: Heading }) {
  return (
    <h1 className="board-title">
      <span className="board-stat">{heading.stat}</span> <span>{heading.scope}</span>
      {heading.note && <small>{heading.note}</small>}
    </h1>
  );
}

/** The five places. "reveal" fills the empty ones too, once the round is over. */
function Board({ round, reveal }: { round: Round; reveal?: boolean }) {
  const hint = round.hinted.at(-1);
  return (
    <ol className="board">
      {round.heading.places.map(({ rank, names }, i) => {
        const named = names.find((name) => round.found.includes(name));
        const hinted = !named && !reveal && hint !== undefined && names.includes(hint);
        const kind = named ? "row-named" : reveal ? "row-missed" : hinted ? "row-hint" : "row-empty";
        return (
          <li key={rank + names[0]} className={`row ${kind}`} style={{ "--row": i } as CSSProperties}>
            <span className="row-rank">{rank}</span>
            <span className="row-name">
              {reveal ? names.join(" or ") : named ?? (hinted ? FACTS[hint] : <span className="hidden-text">Empty</span>)}
            </span>
            {reveal && <span className="row-mark" role="img" aria-label={named ? "named" : "missed"}>{named ? "✓" : "✗"}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** Paper in the team's colour falls over the stadium when all five are named. */
function throwConfetti(stage: HTMLElement | null, colour: string) {
  if (!stage || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 70; i++) {
    const paper = document.createElement("i");
    paper.className = "confetti";
    paper.style.background = [colour, "#e6b450", "#f0f4f8"][i % 3]!;
    paper.style.left = `${Math.random() * 100}%`;
    stage.append(paper);
    paper.animate(
      [
        { transform: "translateY(-2rem) rotate(0)" },
        { transform: `translate(${Math.random() * 160 - 80}px, 44rem) rotate(${Math.random() * 1400 - 700}deg)` },
      ],
      { duration: 1300 + Math.random() * 900, delay: Math.random() * 300, easing: "ease-in", fill: "both" },
    ).onfinish = () => paper.remove();
  }
}

function Playing({ start, onFinish }: { start: Round; onFinish: (round: Round) => void }) {
  const [round, setRound] = useState(start);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<{ text: string; wrong?: boolean }>();
  const stage = useRef<HTMLDivElement>(null);
  const over = isOver(round);

  function submit() {
    if (over) return;
    const name = typed.trim();
    const { round: next, verdict } = tryName(round, name);
    setRound(next);
    if (verdict === "unclear") {
      setMessage({ text: `More than one player fits ${name}. Type the full name.` });
      return;
    }
    setTyped("");
    if (verdict === "right") {
      play("right");
      hitSix(stage.current);
      const name = next.found.at(-1)!;
      setMessage({ text: `${name} is number ${rankOf(next, name)}` });
      if (isComplete(next)) throwConfetti(stage.current, next.heading.colour);
    } else if (verdict === "level") {
      setMessage({ text: `${name} is level with a player you named. That place is filled.` });
    } else if (verdict === "already") {
      setMessage({ text: `You already tried ${name}` });
    } else {
      play("wrong");
      bowled(stage.current);
      if (livesLeft(next) === 1) raiseTension();
      setMessage({ text: `${name} is not in the top 5`, wrong: true });
    }
  }

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => onFinish(round), round.gaveUp ? 0 : LAST_SHOT);
    return () => window.clearTimeout(id);
  }, [over]);

  return (
    <Stadium
      stage={stage}
      screen={
        <>
          <div className="scoreboard">
            <div><span className="big-number">{round.found.length}</span><span className="unit">of 5</span></div>
            <Lives left={livesLeft(round)} />
            <button
              className="hint"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => setRound(askHint(round))}
              disabled={over}
            >
              Hint
            </button>
          </div>
          <div style={colours(round.heading)}>
            <Title heading={round.heading} />
            <Board round={round} />
          </div>
        </>
      }
      answer={
        <AnswerBox
          value={typed}
          mark={message?.wrong ? "wrong" : undefined}
          onType={(value) => {
            setTyped(value);
            setMessage(undefined);
          }}
          onAnswer={submit}
        />
      }
      under={
        <div className="under-answer">
          <p role="status">{message?.text}</p>
          <button className="skip" onClick={() => setRound({ ...round, gaveUp: true })} disabled={over}>Give up</button>
        </div>
      }
    />
  );
}

function Result({ round, onPlay }: { round: Round; onPlay: () => void }) {
  const { heading, found, misses } = round;
  const all = isComplete(round);
  const lives = livesLeft(round);

  return (
    <section className="result">
      <h1 className="result-title">{all ? "You got the top 5" : round.gaveUp ? "Round over" : "Out of lives"}</h1>
      <p className="final-score"><span className="big-number">{score(round)}</span><span className="unit">points</span></p>
      <p className="tally">
        {found.length} of 5 named{all && `, with ${lives} ${lives === 1 ? "life" : "lives"} left`}
      </p>
      <button className="big-button" onClick={onPlay}>Play another</button>
      <div className="result-board" style={colours(heading)}>
        <Title heading={heading} />
        <Board round={round} reveal />
      </div>
      {misses.length > 0 && <p className="you-typed">Not in the top 5: {misses.join(", ")}</p>}
    </section>
  );
}
