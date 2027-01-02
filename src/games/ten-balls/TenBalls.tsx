import { useEffect, useRef, useState } from "react";
import { AnswerBox } from "../../shared/AnswerBox";
import { load, save } from "../../shared/storage";
import { throwBall } from "../../wall/ball";
import { DAY_POINTS, type DayTurn } from "../../wall/day";
import { Intro } from "../../wall/Intro";
import { bestOf, keepBest, levelName, seenKey, type LevelId } from "../../wall/levels";
import { Levels, minus, OtherLevels } from "../../wall/LevelButtons";
import { Onward } from "../../wall/Onward";
import { SendChallenge } from "../../wall/Send";
import { effect } from "../../wall/sound";
import type { Turns } from "../../wall/Duel";
import { pack, startDuel } from "./duel";
import { count, current, deal, dealDay, inShort, isOver, judge, KINDS, play, RULES, score, type Game, type Outcome, type Question, type Turn } from "./engine";

const GAME = "ten-balls";
const MARK: Record<Outcome, string> = { right: "✓", wrong: "✗", skipped: "–" };
const signed = (points: number) => (points > 0 ? `+${points}` : minus(points));

export function TenBalls({ today, duel }: Turns) {
  const [game, setGame] = useState<Game | undefined>(() => (duel ? startDuel(duel.level, duel.asked) : today && dealDay(today.day)));
  const [finished, setFinished] = useState(false);

  function begin(level: LevelId) {
    effect("tap");
    const { game: next, again } = deal(level, load<string[]>(seenKey(GAME, level), []));
    if (again) save(seenKey(GAME, level), []);
    setFinished(false);
    setGame(next);
    scrollTo(0, 0);
  }

  if (!game) {
    return (
      <Intro game={GAME} rules={[[signed(RULES.right), "for a right answer"], [signed(RULES.skipped), "if you skip the question"], [signed(RULES.wrong), "for a wrong answer. You get one try"]]}>
        <Levels game={GAME} pick={begin} />
      </Intro>
    );
  }
  if (finished) return <Result game={game} again={begin} today={today} />;
  return (
    <Ball
      key={current(game)?.id}
      game={game}
      today={today}
      duel={!!duel}
      onDone={(next) => {
        // After a challenge the page moves on to both results, so the last question stays up until then.
        if (duel && isOver(next)) return duel.done(pack(next));
        setGame(next);
        if (isOver(next)) setFinished(true);
        scrollTo(0, 0);
      }}
    />
  );
}

/** One mark for each ball, as on a scorer's sheet. */
function Over({ game, turns }: { game: Game; turns: Turn[] }) {
  return (
    <ol className="over-marks" aria-hidden="true">
      {game.balls.map(({ id }, i) => <li key={id} className={turns[i]?.outcome ?? (i === turns.length ? "now" : undefined)}>{turns[i] && MARK[turns[i].outcome]}</li>)}
    </ol>
  );
}

function Ball({ game, onDone, today, duel }: { game: Game; onDone: (game: Game) => void; today?: DayTurn; duel: boolean }) {
  const question = current(game)!;
  const [typed, setTyped] = useState("");
  const [say, setSay] = useState("");
  const [clues, setClues] = useState(1);
  /** The game with this ball in it, once it has been played. */
  const [after, setAfter] = useState<Game>();
  const turn = after?.turns.at(-1);
  const title = useRef<HTMLHeadingElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  // Remember what has been asked, so that other questions come first next time.
  useEffect(() => {
    if (!game.level || duel) return;
    const key = seenKey(GAME, game.level);
    save(key, [...new Set([...load<string[]>(key, []), question.id])]);
  }, []);
  useEffect(() => {
    if (!after) return;
    next.current!.focus({ preventScroll: true });
    next.current!.scrollIntoView({ block: "nearest" });
  }, [after]);

  function end(outcome: Outcome, said?: string) {
    if (after) return;
    effect(outcome === "skipped" ? "rub" : outcome);
    if (outcome === "right") throwBall(title.current);
    setAfter(play(game, outcome, said));
  }
  function submit() {
    const said = typed.trim();
    const verdict = judge(question, said);
    if (verdict === "unclear") setSay(`More than one player fits ${said}. Type the full name.`);
    else end(verdict, said);
  }

  const answer = question.answers.join(" or ");
  const told = question.kind === "truth" ? answer.toLowerCase() : answer;
  const points = score(after ?? game);
  return (
    <section className="play ten">
      <div className="scores">
        <p className="kind">{KINDS[question.kind]}</p>
        <p>{today ? <><strong>{count(after ?? game, "right")}</strong> right</> : <><strong>{minus(points)}</strong> {Math.abs(points) === 1 ? "point" : "points"}</>}</p>
      </div>
      <Over game={game} turns={(after ?? game).turns} />
      <h1 ref={title} aria-live="polite"><span className="unseen">Question {game.turns.length + 1} of {game.balls.length}. </span>{question.ask}</h1>
      <Picture question={question} clues={after ? undefined : clues} told={after ? answer : undefined} />
      {question.options ? (
        <div className={question.options.length === 2 ? "options two" : "options"}>
          {question.options.map((option) => (
            <button
              key={option}
              className={`button ${after ? (question.answers.includes(option) ? "yes" : option === turn!.said ? "no" : "") : ""}`}
              disabled={!!after}
              onClick={() => end(judge(question, option) === "right" ? "right" : "wrong", option)}
            >
              {option}
            </button>
          ))}
        </div>
      ) : !after && (
        <AnswerBox
          value={typed}
          onType={(value) => {
            setTyped(value);
            setSay("");
          }}
          onAnswer={submit}
        />
      )}
      {!after && (
        <div className="under-answer">
          <p role="status">{say}</p>
          {question.clues && clues < question.clues.length && (
            <button className="button small" type="button" onPointerDown={(event) => event.preventDefault()} onClick={() => (effect("chalk"), setClues(clues + 1))}>Free clue</button>
          )}
          <button className="button small" type="button" onPointerDown={(event) => event.preventDefault()} onClick={() => end("skipped")}>Skip</button>
        </div>
      )}
      {turn && (
        <div className={`outcome ${turn.outcome}`} role="status">
          <p className="word">
            {turn.outcome === "right" ? `Correct! It’s ${told}` : turn.outcome === "skipped" ? `Skipped. It’s ${told}` : <>{turn.said && !question.options && <s>{turn.said}</s>} No, it’s {told}</>}
            {!today && <span className="points">{signed(RULES[turn.outcome])}</span>}
          </p>
          {question.fact && <p>{question.fact}</p>}
          <button ref={next} className="button go" onClick={() => (effect("tap"), onDone(after!))}>{isOver(after!) ? "See my score" : "Next ball"}</button>
        </div>
      )}
    </section>
  );
}

/** What some kinds of question show under their words. With "told", the gap in a scorecard is filled. */
function Picture({ question: { trail, clues, card }, clues: shown, told }: { question: Question; clues?: number; told?: string }) {
  return (
    <>
      {trail && <ol className="trail">{trail.map(([team, years], i) => <li key={i}><strong>{team}</strong> {years}</li>)}</ol>}
      {clues && <ol className="clues" aria-live="polite">{clues.slice(0, shown).map((clue) => <li key={clue}>{clue}</li>)}</ol>}
      {card && (
        <table className="scorecard">
          <caption>{card.title}</caption>
          <thead><tr><th>Batter</th><th>Runs</th><th>Balls</th></tr></thead>
          <tbody>{card.rows.map(([name, runs, balls], i) => <tr key={i} className={name ? undefined : "gap"}><td>{name || told || "?"}</td><td>{runs}</td><td>{balls}</td></tr>)}</tbody>
        </table>
      )}
    </>
  );
}

/** The question in a few words, for the list at the end. */

function Result({ game, again, today }: { game: Game; again: (level: LevelId) => void; today?: DayTurn }) {
  const points = score(game);
  const right = count(game, "right");
  const { level } = game;
  const [before] = useState(() => (level ? bestOf(GAME, level) : null));
  const isBest = level !== null && (before === null || points > before);
  useEffect(() => {
    effect((isBest && points > 0) || right === game.balls.length ? "crowd" : "end");
    if (level) keepBest(GAME, level, points);
  }, []);
  return (
    <section className="result long">
      <div>
        <h1>{right === game.balls.length ? (today ? "All five right" : "Ten out of ten!") : isBest && before !== null ? "New best score" : points >= 5 ? "Well played" : today ? "That’s five balls" : "That’s ten balls"}</h1>
        <p className="final"><strong>{today ? right : minus(points)}</strong> {today ? "right" : Math.abs(points) === 1 ? "point" : "points"}</p>
        <p className="soft">{right} right, {count(game, "wrong")} wrong, {count(game, "skipped")} skipped</p>
        {level && <p className="soft">{levelName(level)} level{!isBest && `. Your best is ${minus(before!)}`}</p>}
        <Onward today={today} points={Math.min(DAY_POINTS, right)} again={() => again(level!)} label="Ten more balls" />
        {level && <SendChallenge game={GAME} level={level} pack={pack(game)} />}
        {level && <OtherLevels level={level} pick={again} />}
      </div>
      <div>
        <h2>All the answers</h2>
        <ul className="answers">
          {game.turns.map(({ question, outcome, said }) => (
            <li key={question.id}>
              <span className={`mark mark-${outcome}`} role="img" aria-label={outcome}>{MARK[outcome]}</span>
              <span>
                {inShort(question)}
                <strong>{question.answers.join(" or ")}</strong>
                {outcome === "wrong" && <span className="you-typed">You said {said}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
