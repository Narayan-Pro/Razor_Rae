// The game without 3D, for devices that cannot draw it.
import { useRef } from "react";
import { AnswerBox } from "../../shared/AnswerBox";
import { Lives } from "../../shared/Lives";
import { Board, colours, Title } from "./Board";
import { throwConfetti } from "./confetti";
import { isComplete, livesLeft, RULES, score, type Round } from "./engine";
import { useRound } from "./useRound";

const LAST_SHOT = { won: 1600, lost: 1600 };

export function SimplePlaying({ start, onFinish }: { start: Round; onFinish: (round: Round) => void }) {
  const stage = useRef<HTMLElement>(null);
  const { round, typed, message, over, submit, type, hint, giveUp } = useRound(start, {
    onRight(next) {
      if (isComplete(next)) throwConfetti(stage.current, next.heading.colour);
    },
    onWrong: () => {},
    onFinish,
    lastShot: LAST_SHOT,
  });

  return (
    <section className="card play" ref={stage} style={colours(round.heading)}>
      <Title heading={round.heading} />
      <div className="scores">
        <p><strong>{round.found.length}</strong> of 5 named</p>
        <Lives left={livesLeft(round)} of={RULES.lives} />
      </div>
      <Board round={round} />
      <AnswerBox value={typed} mark={message?.kind === "wrong" ? "wrong" : undefined} onType={type} onAnswer={submit} />
      <div className="under-answer">
        <p role="status">{message?.text}</p>
        <button className="quiet-button" onClick={giveUp} disabled={over}>Give up</button>
        <button className="quiet-button" onPointerDown={(event) => event.preventDefault()} onClick={hint} disabled={over}>Hint</button>
      </div>
    </section>
  );
}

export function SimpleResult({ round, onPlay }: { round: Round; onPlay: () => void }) {
  const { heading, found, misses } = round;
  const all = isComplete(round);
  const lives = livesLeft(round);

  return (
    <section className="card result">
      <h1>{all ? "You got the top 5" : round.gaveUp ? "Round over" : "Out of lives"}</h1>
      <p className="final-score"><strong>{score(round)}</strong> points</p>
      <p className="soft">
        {found.length} of 5 named{all && `, with ${lives} ${lives === 1 ? "life" : "lives"} left`}
      </p>
      <button className="main-button" onClick={onPlay}>Play another</button>
      <div style={colours(heading)}>
        <Title heading={heading} />
        <Board round={round} reveal />
      </div>
      {misses.length > 0 && <p className="soft">Not in the top 5: {misses.join(", ")}</p>}
    </section>
  );
}
