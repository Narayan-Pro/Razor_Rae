import { useEffect, useMemo, useState, type ComponentType } from "react";
import { answer, callThem, digest, keepSide, pointsText, read, sideOf, write, type Challenge, type DuelTurn, type Report, type Said } from "./challenge";
import { Drawing } from "./chalk";
import type { DayTurn } from "./day";
import { seeded } from "./day";
import { GAMES, type GameId } from "./games";
import { levelName } from "./levels";
import { LEADS } from "./lines";
import { SendBack } from "./Send";
import { effect } from "./sound";

export interface Turns {
  today?: DayTurn;
  duel?: DuelTurn;
}

/** What a link from a friend opens: the challenge, or both games next to each other once it has been played. */
export function DuelPage({ address, play }: { address: string; play: Record<GameId, ComponentType<Turns>> }) {
  const challenge = useMemo(() => read(address), [address]);
  const [playing, setPlaying] = useState(false);
  const duel = useMemo((): DuelTurn | null => challenge && {
    level: challenge.level,
    asked: challenge.asked,
    random: seeded(digest(challenge.id)),
    done(pack) {
      keepSide(challenge.id, 1);
      // The address becomes the result, so that it is still there after a reload.
      location.replace(`#${write(answer(challenge, pack))}`);
    },
  }, [challenge]);

  if (!challenge || !duel) {
    return (
      <section className="day">
        <h1>This link doesn’t work</h1>
        <p className="lead">It may have been cut short, or the questions have changed since it was sent. Ask your friend for a new one.</p>
        <a className="button go" href="#">See all the games</a>
      </section>
    );
  }
  if (challenge.players.length > 1) return <Versus challenge={challenge} report={challenge.report} />;
  const { id, name } = GAMES.find((one) => one.id === challenge.game)!;
  if (playing) {
    const Play = play[id];
    return <Play duel={duel} />;
  }
  return (
    <section className="intro">
      <Drawing of={id} />
      <h1>{challenge.players[0]!.name || "A friend"} challenges you</h1>
      <p className="dared">Beat <strong>{pointsText(id, challenge.report.points[0]!)}</strong> in {name}</p>
      <p className="lead">You get the same questions, on the {levelName(challenge.level)} level. {LEADS[id]}</p>
      <button className="button go" onClick={() => (effect("tap"), scrollTo(0, 0), setPlaying(true))}>Take the challenge</button>
    </section>
  );
}

const SIGN = (right: boolean | null) => (right === null ? "–" : right ? "✓" : "✗");

function Versus({ challenge, report }: { challenge: Challenge; report: Report }) {
  const { game, level, players } = challenge;
  const [mine] = useState(() => sideOf(challenge.id));
  const names = callThem(players, mine);
  const [a, b] = report.points as [number, number];
  const best = a === b ? null : a > b ? 0 : 1;
  useEffect(() => effect(best !== null && best === mine ? "crowd" : "end"), []);
  return (
    <section className="result long duel">
      <div>
        <h1>{best === null ? "It’s a tie" : names[best] === "You" ? "You win!" : `${names[best]} wins`}</h1>
        <ul className="sides">
          {names.map((name, side) => (
            <li key={side} className={side === best ? "best" : undefined}>
              <span>{name}</span>
              <strong>{String(report.points[side]).replace("-", "−")}</strong>
            </li>
          ))}
        </ul>
        <p className="soft">{GAMES.find(({ id }) => id === game)!.name}, {levelName(level)} level</p>
        {mine === 1 && <SendBack challenge={challenge} points={report.points} to={players[0]!.name || "your friend"} />}
        <a className={mine === 1 ? "button" : "button go"} href={`#${game}`}>{mine === 1 ? "Play another game" : "Play again and challenge back"}</a>
      </div>
      <div>
        <h2>{report.title ?? "What you both answered"}</h2>
        <ul className="answers both">
          {report.rows.map(({ ask, answer: right, said }, i) => (
            <li key={i}>
              <p>{ask}<strong>{right}</strong></p>
              <dl>{said.map((one, side) => <Answer key={side} name={names[side]!} said={one} />)}</dl>
            </li>
          ))}
        </ul>
        {report.rows.length === 0 && <p>Nobody got one right this time.</p>}
        {report.wrong?.map((wrong, side) => wrong.length > 0 && <p key={side} className="soft">{names[side]} also tried: {wrong.join(", ")}</p>)}
        {!!report.rest?.length && <p className="soft">Nobody named: {report.rest.join(", ")}</p>}
      </div>
    </section>
  );
}

const Answer = ({ name, said: { text, right } }: { name: string; said: Said }) => (
  <div>
    <dt>{name}</dt>
    <dd className={right === null ? undefined : right ? "right" : "wrong"}><span role="img" aria-label={right === null ? "no answer" : right ? "right" : "wrong"}>{SIGN(right)}</span> {text}</dd>
  </div>
);
