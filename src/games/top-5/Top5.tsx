import { useEffect, useRef, useState } from "react";
import { AnswerBox } from "../../shared/AnswerBox";
import { pickFresh } from "../../shared/pick";
import { load, save } from "../../shared/storage";
import { throwBall } from "../../wall/ball";
import { Wickets } from "../../wall/chalk";
import type { DayTurn } from "../../wall/day";
import { Intro } from "../../wall/Intro";
import { bestOf, keepBest, levelName, seenKey, today as todays, type LevelId } from "../../wall/levels";
import { Levels, OtherLevels } from "../../wall/LevelButtons";
import { Onward } from "../../wall/Onward";
import { SendChallenge } from "../../wall/Send";
import { effect } from "../../wall/sound";
import type { Turns } from "../../wall/Duel";
import { pack, startDuel } from "./duel";
import { isComplete, livesLeft, RULES, score, startRound, type Heading, type Round } from "./engine";
import { HEADINGS } from "./levels";
import { useRound } from "./useRound";

const GAME = "top-5";
/** How long the last name stays on the wall before the result, in milliseconds. */
const LAST_SHOT = { won: 1700, lost: 1500 };

export function Top5({ today, duel }: Turns) {
  const [level, setLevel] = useState<LevelId>("easy");
  const [round, setRound] = useState<Round | undefined>(() => (duel ? startDuel(duel.level, duel.asked) : today && startRound(todays(HEADINGS, today.day, 2).list)));
  const [finished, setFinished] = useState(false);

  function begin(level: LevelId) {
    effect("tap");
    const key = seenKey(GAME, level);
    const seen = load<string[]>(key, []);
    const heading = pickFresh(HEADINGS[level], seen);
    setLevel(level);
    save(key, [...seen.filter((id) => id !== heading.id), heading.id]);
    setFinished(false);
    setRound(startRound(heading));
  }

  if (!round) {
    return (
      <Intro game={GAME} rules={[[`+${RULES.namePoints}`, "for each player you name"], [`${RULES.lives} wickets`, "and you lose one for a wrong name"], [`+${RULES.lifePoints}`, "for each wicket left when you get all five"]]}>
        <Levels game={GAME} pick={begin} />
      </Intro>
    );
  }
  if (finished) return <Result round={round} level={level} onPlay={begin} today={today} />;
  return (
    <Playing
      key={round.heading.id}
      start={round}
      onFinish={(last) => {
        if (duel) return duel.done(pack(last));
        setRound(last);
        setFinished(true);
      }}
    />
  );
}

function Title({ heading, ref }: { heading: Heading; ref?: React.Ref<HTMLHeadingElement> }) {
  return (
    <>
      <h1 ref={ref}>{heading.stat} {heading.scope}</h1>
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

function Result({ round, level, onPlay, today }: { round: Round; level: LevelId; onPlay: (level: LevelId) => void; today?: DayTurn }) {
  const { heading, found, misses } = round;
  const [oldBest] = useState(() => bestOf(GAME, level) ?? 0);
  const all = isComplete(round);
  const isBest = !today && score(round) > oldBest;
  const lives = livesLeft(round);
  useEffect(() => {
    effect(all ? "crowd" : "end");
    if (!today) keepBest(GAME, level, score(round));
  }, []);

  return (
    <section className="result">
      <div>
        <h1>{all ? "You got the top 5" : round.gaveUp ? "Here they are" : "That’s the last wicket"}</h1>
        <p className="final"><strong>{today ? found.length : score(round)}</strong> {today ? "named" : "points"}</p>
        {!today && (
          <p className="soft">
            {found.length} of 5 named{all && `, with ${lives} ${lives === 1 ? "wicket" : "wickets"} left`}
            . {levelName(level)} level{!isBest && oldBest > 0 && `. Your best is ${oldBest}`}
          </p>
        )}
        <Onward today={today} points={found.length} again={() => onPlay(level)} label="Play another" />
        {!today && <SendChallenge game={GAME} level={level} pack={pack(round)} />}
        {!today && <OtherLevels level={level} pick={onPlay} />}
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
