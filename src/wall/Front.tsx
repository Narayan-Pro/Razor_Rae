import { bestKey } from "../games/higher-or-lower/HigherOrLower";
import { QUIZ_BEST } from "../games/quiz/Quiz";
import { load } from "../shared/storage";
import { Drawing } from "./chalk";
import { dayNumber, isDone, MOST, readToday, sum } from "./day";
import { GAMES, type GameId } from "./games";
import { NAME } from "./name";

/** What the player has managed so far, or nothing for a game that has not been played. */
const BEST: Record<GameId, () => string | null> = {
  "higher-or-lower": () => best(Math.max(...(["ipl", "takers", "legends"] as const).map((topic) => load(bestKey(topic), 0)))),
  "arrange-in-order": () => (load("order-perfect", 0) > 0 ? `${load("order-perfect", 0)} perfect` : null),
  "one-minute-quiz": () => best(load(QUIZ_BEST, 0)),
  "top-5": () => best(load("top5-best", 0)),
  "name-them-all": () => best(load("names-most", 0)),
};
const best = (score: number) => (score > 0 ? `best ${score}` : null);

export function Front() {
  const today = readToday(dayNumber(new Date()));
  const started = today.points.length > 0;
  return (
    <div className="front">
      <h1>{NAME}</h1>
      <a className="today" href="#today">
        <Drawing of="ball" />
        <span className="today-words">
          <strong>Today’s five</strong>
          <span>{isDone(today) ? `You got ${sum(today)} out of ${MOST}. New ones tomorrow.` : "Same for everyone, once a day"}</span>
        </span>
        <span className="today-play">{isDone(today) ? "Score" : started ? "Go on" : "Play"} <Arrow /></span>
      </a>
      <ul className="games">
        {GAMES.map(({ id, name, pitch }) => (
          <li key={id}>
            <a href={`#${id}`}>
              <Drawing of={id} />
              <strong>{name}</strong>
              <span>{pitch}</span>
              <em>{BEST[id]() ?? "new!"}</em>
            </a>
          </li>
        ))}
      </ul>
      <p className="story">Got longer? <a href={__STORY_URL__}>Solve The Stolen Trophy <Arrow /></a></p>
    </div>
  );
}

const Arrow = () => <svg className="arrow" viewBox="0 0 34 20" aria-hidden="true"><path d="M2 11Q14 8 31 10M23 3 31 10 23 17" /></svg>;
