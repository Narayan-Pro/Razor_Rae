// The game without 3D, for devices that cannot draw it.
import { useRef } from "react";
import { AnswerBox } from "../../shared/AnswerBox";
import { bowled, hitSix, Stadium } from "../../shared/Stadium";
import { Board, colours, Lives, Title } from "./Board";
import { throwConfetti } from "./confetti";
import { isComplete, livesLeft, score, type Round } from "./engine";
import { useRound } from "./useRound";

const LAST_SHOT = { won: 1600, lost: 1600 };

export function SimplePlaying({ start, onFinish }: { start: Round; onFinish: (round: Round) => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const { round, typed, message, over, submit, type, hint, giveUp } = useRound(start, {
    onRight(next) {
      hitSix(stage.current);
      if (isComplete(next)) throwConfetti(stage.current, next.heading.colour);
    },
    onWrong: () => bowled(stage.current),
    onFinish,
    lastShot: LAST_SHOT,
  });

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
              onClick={hint}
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
          mark={message?.kind === "wrong" ? "wrong" : undefined}
          onType={type}
          onAnswer={submit}
        />
      }
      under={
        <div className="under-answer">
          <p role="status">{message?.text}</p>
          <button className="skip" onClick={giveUp} disabled={over}>Give up</button>
        </div>
      }
    />
  );
}

export function SimpleResult({ round, onPlay }: { round: Round; onPlay: () => void }) {
  const { heading, found, misses } = round;
  const all = isComplete(round);
  const lives = livesLeft(round);

  return (
    <section className="result glass">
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
