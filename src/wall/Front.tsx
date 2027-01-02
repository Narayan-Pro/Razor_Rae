import { Drawing } from "./chalk";
import { dayNumber, isDone, left, MOST, readToday, sum } from "./day";
import { GAMES, type GameId } from "./games";
import { minus } from "./LevelButtons";
import { bestOf, hardest } from "./levels";
import { NAME } from "./name";

/** The best score on the hardest level played so far. */
function best(game: GameId): string {
  const level = hardest(game);
  return level ? `${level.name}: ${minus(bestOf(game, level.id)!)}` : "new!";
}

export function Front() {
  const today = readToday(dayNumber(new Date()));
  const started = left(today) < GAMES.length;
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
              <em>{best(id)}</em>
            </a>
          </li>
        ))}
      </ul>
      <p className="story">Got longer? <a href={__STORY_URL__}>Solve The Stolen Trophy <Arrow /></a></p>
    </div>
  );
}

const Arrow = () => <svg className="arrow" viewBox="0 0 34 20" aria-hidden="true"><path d="M2 11Q14 8 31 10M23 3 31 10 23 17" /></svg>;
