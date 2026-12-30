import { useEffect, useRef, useState } from "react";
import { AnswerBox } from "../../shared/AnswerBox";
import { pickFresh } from "../../shared/pick";
import { load, save } from "../../shared/storage";
import { throwBall } from "../../wall/ball";
import { Wickets } from "../../wall/chalk";
import { takeTurns, type DayTurn } from "../../wall/day";
import { Intro } from "../../wall/Intro";
import { headingLine } from "../../wall/lines";
import { Onward } from "../../wall/Onward";
import { effect, hush, say, setMusic, useSay } from "../../wall/sound";
import { Words } from "../../wall/Speech";
import { isComplete, livesLeft, RULES, score, startRound, type Heading, type Round } from "./engine";
import { useRound } from "./useRound";

/** How long the last name stays on the wall before the result, in milliseconds. */
const LAST_SHOT = { won: 1700, lost: 1500 };

export function Top5({ headings, today }: { headings: Heading[]; today?: DayTurn }) {
  const [round, setRound] = useState<Round | undefined>(() => today && startRound(takeTurns(headings, today.day)));
  const [finished, setFinished] = useState(false);

  function begin() {
    effect("tap");
    const seen = load<string[]>("top5-seen", []);
    const heading = pickFresh(headings, seen);
    save("top5-seen", [...seen.filter((id) => id !== heading.id), heading.id]);
    setFinished(false);
    setRound(startRound(heading));
  }

  if (!round) {
    return (
      <Intro game="top-5" rules={[[`+${RULES.namePoints}`, "for each player you name"], [`${RULES.lives} wickets`, "and you lose one for a wrong name"], [`+${RULES.lifePoints}`, "for each wicket left when you get all five"]]}>
        <button className="button go" onClick={begin}>Show me the record</button>
      </Intro>
    );
  }
  if (finished) return <Result round={round} onPlay={begin} today={today} />;
  return (
    <Playing
      key={round.heading.id}
      start={round}
      onFinish={(last) => {
        setRound(last);
        setFinished(true);
      }}
    />
  );
}

function Title({ heading, ref }: { heading: Heading; ref?: React.Ref<HTMLHeadingElement> }) {
  return (
    <>
      <h1 ref={ref}><Words id={headingLine(heading.id)} text={`${heading.stat} ${heading.scope}`} /></h1>
      {heading.note && <p className="soft">{heading.note}</p>}
    </>
  );
}

/** The five places. "reveal" fills the empty ones too, once the round is over. */
function Board({ round, reveal, ref }: { round: Round; reveal?: boolean; ref?: React.Ref<HTMLOListElement> }) {
  return (
    <ol className="board" ref={ref}>
      {round.heading.places.map(({ rank, names }) => {
        const named = names.find((name) => round.found.includes(name));
        return (
          <li key={rank + names[0]} className={named ? "named" : reveal ? "missed" : "empty"}>
            <span className="rank">{rank}</span>
            <span className="who">{reveal ? names.join(" or ") : named ?? <span className="unseen">Empty</span>}</span>
            {reveal && <span role="img" aria-label={named ? "named" : "missed"}>{named ? "✓" : "✗"}</span>}
          </li>
        );
      })}
    </ol>
  );
}

function Playing({ start, onFinish }: { start: Round; onFinish: (round: Round) => void }) {
  const board = useRef<HTMLOListElement>(null);
  const { round, typed, message, fact, over, submit, type, hint, giveUp } = useRound(start, {
    onRight: (place) => throwBall(board.current!.children[place]!),
    onFinish,
    lastShot: LAST_SHOT,
  });
  useSay(headingLine(start.heading.id));
  useEffect(() => setMusic(true), []);

  return (
    <section className="play top5">
      <div className="with-wickets"><div><Title heading={round.heading} /></div><Wickets left={livesLeft(round)} of={RULES.lives} /></div>
      <Board round={round} ref={board} />
      <AnswerBox value={typed} mark={message?.kind === "wrong" ? "wrong" : undefined} onType={type} onAnswer={submit} />
      <div className="under-answer">
        <p role="status">
          {message?.kind === "wrong" ? <><s>{message.text}</s> Not in the top 5.</> : message?.text ?? (fact && <><strong>Number {fact.rank}:</strong> {fact.text}</>)}
        </p>
        <button className="button small" onClick={giveUp} disabled={over}>Give up</button>
        <button className="button small" onPointerDown={(event) => event.preventDefault()} onClick={hint} disabled={over}>Hint</button>
      </div>
    </section>
  );
}

function Result({ round, onPlay, today }: { round: Round; onPlay: () => void; today?: DayTurn }) {
  const { heading, found, misses } = round;
  const [oldBest] = useState(() => load("top5-best", 0));
  const all = isComplete(round);
  const isBest = !today && score(round) > oldBest;
  const lives = livesLeft(round);
  useEffect(() => {
    effect(all ? "crowd" : "end");
    if (isBest) save("top5-best", score(round));
    void say(all ? "end-all" : found.length > 2 ? "end-good" : "end-poor");
    return hush;
  }, []);

  return (
    <section className="result">
      <div>
        <h1>{all ? "You got the top 5" : round.gaveUp ? "Here they are" : "That’s the last wicket"}</h1>
        <p className="final"><strong>{today ? found.length : score(round)}</strong> {today ? "named" : "points"}</p>
        {!today && (
          <p className="soft">
            {found.length} of 5 named{all && `, with ${lives} ${lives === 1 ? "wicket" : "wickets"} left`}
            {!isBest && oldBest > 0 && `. Your best is ${oldBest}.`}
          </p>
        )}
        <Onward today={today} points={found.length} again={onPlay} label="Play another" />
      </div>
      <div>
        <h2>{heading.stat} {heading.scope}</h2>
        {heading.note && <p className="soft">{heading.note}</p>}
        <Board round={round} reveal />
        {misses.length > 0 && <p className="soft">Not in the top 5: <s>{misses.join(", ")}</s></p>}
      </div>
    </section>
  );
}
