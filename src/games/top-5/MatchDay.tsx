// The game on match day: the ground and the glass screens in 3D, with the words and buttons on top.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnswerBox } from "../../shared/AnswerBox";
import { Lives } from "../../shared/Lives";
import { Board, colours, Title } from "./Board";
import { throwConfetti } from "./confetti";
import { isComplete, livesLeft, RULES, score, type Round } from "./engine";
import { creditsFor } from "./match/photos";
import type { MatchScene } from "./match/scene";
import { useRound } from "./useRound";

/** The ball has to fly in and the glass has to break before the result. */
const LAST_SHOT = { won: 2800, lost: 1500 };

interface Props {
  round: Round;
  finished: boolean;
  onFinish: (round: Round) => void;
  onPlay: () => void;
  /** Called with the round so far if 3D cannot start. */
  onFail: (round: Round) => void;
}

export function MatchDay({ round, finished, onFinish, onPlay, onFail }: Props) {
  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  /** The round as it is now, for the scene, which may arrive after the first answers. */
  const latest = useRef(round);
  const [scene, setScene] = useState<MatchScene>();

  useEffect(() => {
    let left = false;
    let started: MatchScene | undefined;
    import("./match/scene")
      .then(({ startScene }) => startScene(canvas.current!))
      .then((made) => {
        started = made;
        if (left) made.stop();
        else setScene(made);
      })
      .catch((error: unknown) => {
        console.warn("3D could not start", error);
        if (!left) onFail(latest.current);
      });
    return () => {
      left = true;
      started?.stop();
    };
  }, []);

  // Fill the part of the page that a phone keyboard leaves free, and keep the screens clear of the words.
  useLayoutEffect(() => {
    const view = window.visualViewport;
    function fit() {
      const box = stage.current!;
      const height = Math.round(view?.height ?? innerHeight);
      box.style.height = `${height}px`;
      box.classList.toggle("match-short", height < 560);
      box.style.transform = `translateY(${view?.offsetTop ?? 0}px)`;
      const from = box.getBoundingClientRect().top;
      scene?.fit({
        width: box.clientWidth,
        height,
        top: top.current!.getBoundingClientRect().bottom - from + 8,
        bottom: height - (bottom.current!.getBoundingClientRect().top - from) + 8,
      });
    }
    const watch = new ResizeObserver(fit);
    watch.observe(top.current!);
    watch.observe(bottom.current!);
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    addEventListener("resize", fit);
    fit();
    return () => {
      watch.disconnect();
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
      removeEventListener("resize", fit);
    };
  }, [scene]);

  useEffect(() => {
    if (!finished) latest.current = round;
    scene?.begin(round.heading, latest.current.found);
  }, [scene, round.heading]);

  useEffect(() => {
    if (!finished) return;
    round.heading.places.forEach(({ names }, place) => {
      if (!names.some((name) => round.found.includes(name))) scene?.missed(place, names);
    });
  }, [scene, finished]);

  return (
    <section ref={stage} className="match" style={colours(round.heading)}>
      <canvas ref={canvas} aria-hidden="true" />
      <div ref={top} className="match-top">
        <Title heading={round.heading} />
      </div>
      {!scene && <p className="match-wait">Opening the ground</p>}
      <div ref={bottom} className="match-bottom">
        {finished ? (
          <Over round={round} onPlay={onPlay} />
        ) : (
          <Controls
            key={round.heading.id}
            start={round}
            scene={scene}
            onChange={(now) => (latest.current = now)}
            onWin={(now) => throwConfetti(stage.current, now.heading.colour)}
            onFinish={onFinish}
          />
        )}
      </div>
    </section>
  );
}

interface ControlsProps {
  start: Round;
  scene: MatchScene | undefined;
  onChange: (round: Round) => void;
  onWin: (round: Round) => void;
  onFinish: (round: Round) => void;
}

function Controls({ start, scene, onChange, onWin, onFinish }: ControlsProps) {
  const { round, typed, message, fact, over, submit, type, hint, giveUp } = useRound(start, {
    onRight(next, name, place) {
      scene?.right(place, name, isComplete(next));
      if (isComplete(next)) onWin(next);
    },
    onWrong: () => scene?.wrong(),
    onFinish,
    lastShot: LAST_SHOT,
  });
  useEffect(() => {
    onChange(round);
  }, [round]);

  return (
    <>
      <div className="unseen"><Board round={round} /></div>
      <p role="status" className={`match-say match-${message ? message.kind ?? "plain" : fact ? "fact" : "plain"}`}>
        {message?.text ?? (fact ? `Hint for number ${fact.rank}: ${fact.text}` : "Name the five, in any order")}
      </p>
      <div className="match-bar">
        <Lives left={livesLeft(round)} of={RULES.lives} />
        <button className="quiet-button" onPointerDown={(event) => event.preventDefault()} onClick={giveUp} disabled={over}>
          Give up
        </button>
        <button
          className="quiet-button"
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => {
            const place = hint();
            if (place !== undefined) scene?.hint(place);
          }}
          disabled={over}
        >
          Hint
        </button>
      </div>
      <AnswerBox value={typed} mark={message?.kind === "wrong" ? "wrong" : undefined} onType={type} onAnswer={submit} />
    </>
  );
}

function Over({ round, onPlay }: { round: Round; onPlay: () => void }) {
  const credits = useRef<HTMLDialogElement>(null);
  const all = isComplete(round);
  const lives = livesLeft(round);
  // The screens show the player who was named, or the first one when players are level.
  const shown = round.heading.places.map(({ names }) => names.find((name) => round.found.includes(name)) ?? names[0]!);

  return (
    <div className="match-over">
      <h2>{all ? "You got the top 5" : round.gaveUp ? "Round over" : "Out of lives"}</h2>
      <p className="match-score"><strong>{score(round)}</strong> points</p>
      <p>{round.found.length} of 5 named{all && `, with ${lives} ${lives === 1 ? "life" : "lives"} left`}</p>
      {round.misses.length > 0 && <p>Not in the top 5: {round.misses.join(", ")}</p>}
      <div className="unseen"><Board round={round} reveal /></div>
      <button className="main-button" onClick={onPlay}>Play another</button>
      <button className="match-link" onClick={() => credits.current?.showModal()}>Photo credits</button>
      <dialog ref={credits} className="match-credits" aria-label="Photo credits">
        <h2>Photo credits</h2>
        <p>The photos are from Wikimedia Commons. We cropped them and split each player
          from the background. Our versions have the same licences.</p>
        <ul>
          {creditsFor(shown).map(({ name, credit }) => (
            <li key={name}>
              <a href={credit.page} target="_blank" rel="noopener">{name}</a>, by {credit.by},{" "}
              {credit.licenceLink ? <a href={credit.licenceLink} target="_blank" rel="noopener">{credit.licence}</a> : credit.licence}
            </li>
          ))}
        </ul>
        <form method="dialog"><button className="main-button">Close</button></form>
      </dialog>
    </div>
  );
}
