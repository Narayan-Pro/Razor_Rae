import { Fragment, useEffect, useMemo, useState, type ComponentType } from "react";
import { load, save } from "../shared/storage";
import { answer, callThem, digest, keepSide, pointsText, read, reportsOf, sideOf, sourceOf, titleOf, totals, write, type Challenge, type DuelTurn, type Pack, type Report, type Said } from "./challenge";
import { Drawing } from "./chalk";
import { addRound, dateOf, dayNumber, readToday, seeded, type DayTurn } from "./day";
import { GAMES, type GameId } from "./games";
import { levelName } from "./levels";
import { DAY_LEADS, LEADS } from "./lines";
import { SendBack } from "./Send";
import { effect } from "./sound";
import { Choice } from "./TodaysFive";

export interface Turns {
  today?: DayTurn;
  duel?: DuelTurn;
}

type Play = Record<GameId, ComponentType<Turns>>;

/** What a link from a friend opens: the challenge, or both games next to each other once it has been played. */
export function DuelPage({ address, play }: { address: string; play: Play }) {
  const challenge = useMemo(() => read(address), [address]);
  if (!challenge) {
    return (
      <section className="day">
        <h1>This link doesn’t work</h1>
        <p className="lead">It may have been cut short, or the questions have changed since it was sent. Ask your friend for a new one.</p>
        <a className="button go" href="#">See all the games</a>
      </section>
    );
  }
  return challenge.players.length > 1 ? <Versus challenge={challenge} /> : <Dare challenge={challenge} play={play} />;
}

/** The friend's side: the same questions, in one game or in all of Today's five. */
function Dare({ challenge, play }: { challenge: Challenge; play: Play }) {
  const { id, day, games } = challenge;
  const now = dayNumber(new Date());
  /** What the friend has done so far. Games of Today's five that they have played already are not played twice. */
  const [packs, setPacks] = useState<(Pack | null)[]>(() => {
    const kept = load<{ id?: string; packs?: (Pack | null)[] }>("dare", {});
    if (kept.id === id && Array.isArray(kept.packs)) return games.map((_, i) => kept.packs![i] ?? null);
    const own = day === now && sideOf(id) !== 0 ? readToday(now).parts : [];
    return games.map(({ game, asked }) => own.find((part) => part?.game === game && JSON.stringify(part.asked) === JSON.stringify(asked)) ?? null);
  });
  const [taken, setTaken] = useState(false);
  const [round, setRound] = useState<number | null>(null);
  const [back, setBack] = useState(false);
  const ready = packs.every((pack) => pack !== null);
  const pointsOf = (pack: Pack | null, i: number) => pack && totals({ ...challenge, games: [{ ...games[i]!, asked: pack.asked }], players: [{ name: "", did: [pack.did] }] })[0]!;

  function finish(all: Pack[]) {
    save("dare", {});
    keepSide(id, 1);
    // The address becomes the result, so that it is still there after a reload.
    location.replace(`#${write(answer(challenge, all))}`);
  }

  const duel = useMemo((): DuelTurn | null => round === null ? null : {
    level: games[round]!.level,
    asked: games[round]!.asked,
    short: day !== null,
    random: seeded(digest(id) + round),
    done(pack) {
      const next = packs.with(round, pack);
      // The day's games are the same for everybody, so this was the friend's own turn too.
      if (day === now) addRound(readToday(now), GAMES.findIndex((one) => one.id === games[round]!.game), pointsOf(pack, round)!, { ...games[round]!, ...pack });
      if (next.every((one) => one !== null)) return finish(next);
      save("dare", { id, packs: next });
      setPacks(next);
      setBack(true);
      setRound(null);
      scrollTo(0, 0);
    },
  }, [round, packs]);

  const start = (game: number) => (effect("tap"), scrollTo(0, 0), setRound(game));
  if (duel) {
    const Game = play[games[round!]!.game];
    return <Game duel={duel} />;
  }
  const name = challenge.players[0]!.name || "A friend";
  const five = games.length > 1;
  const beat = pointsText(challenge, totals(challenge)[0]!);
  if (five && taken && !ready) {
    return <Choice title={`Beat ${beat}`} lead={`The same five games that ${challenge.players[0]!.name || "your friend"} played. Start with any one you like.`} points={packs.map(pointsOf)} back={back} start={start} />;
  }
  return (
    <section className="intro">
      {!five && <Drawing of={games[0]!.game} />}
      <h1>{name} challenges you</h1>
      <p className="dared">Beat <strong>{beat}</strong> in {titleOf(challenge)}</p>
      <p className="lead">
        {ready
          ? `You have played ${five ? "these" : "this one"} today already, so you can see both scores now.`
          : five
            ? "You get the same five short games, in any order you like."
            : `You get the same questions, ${day === null ? `on the ${levelName(games[0]!.level)} level` : `from Today’s five, ${dateOf(day)}`}. ${(day === null ? LEADS : DAY_LEADS)[games[0]!.game]}`}
      </p>
      <button className="button go" onClick={() => (ready ? (effect("tap"), finish(packs)) : five ? (effect("tap"), scrollTo(0, 0), setTaken(true)) : start(0))}>{ready ? "See who won" : "Take the challenge"}</button>
    </section>
  );
}

const SIGN = (right: boolean | null) => (right === null ? "–" : right ? "✓" : "✗");

function Versus({ challenge }: { challenge: Challenge }) {
  const { day, games, players } = challenge;
  const [mine] = useState(() => sideOf(challenge.id));
  const names = callThem(players, mine);
  const reports = reportsOf(challenge);
  const points = totals(challenge);
  const [a, b] = points as [number, number];
  const best = a === b ? null : a > b ? 0 : 1;
  const again = mine !== 1 && day === null;
  useEffect(() => effect(best !== null && best === mine ? "crowd" : "end"), []);
  return (
    <section className="result long duel">
      <div>
        <h1>{best === null ? "It’s a tie" : names[best] === "You" ? "You win!" : `${names[best]} wins`}</h1>
        <ul className="sides">
          {names.map((name, side) => (
            <li key={side} className={side === best ? "best" : undefined}>
              <span>{name}</span>
              <strong>{String(points[side]).replace("-", "−")}</strong>
            </li>
          ))}
        </ul>
        <p className="soft">{titleOf(challenge)}{day === null ? ", " : ". "}{sourceOf(challenge)}</p>
        {mine === 1 && <SendBack challenge={challenge} points={points} to={players[0]!.name || "your friend"} />}
        <a className={mine === 1 ? "button" : "button go"} href={day === null ? `#${games[0]!.game}` : "#"}>{again ? "Play again and challenge back" : "Play another game"}</a>
      </div>
      <div>
        {reports.map((report, i) => (
          <Fragment key={games[i]!.game}>
            {reports.length > 1 && <h2 className="round">{GAMES.find(({ id }) => id === games[i]!.game)!.name}<span>{report.points.map((one, side) => `${names[side]} ${one}`).join(", ")}</span></h2>}
            <Answers report={report} names={names} small={reports.length > 1} />
          </Fragment>
        ))}
      </div>
    </section>
  );
}

function Answers({ report, names, small }: { report: Report; names: string[]; small: boolean }) {
  const title = report.title ?? (small ? null : "What you both answered");
  return (
    <>
      {title && (small ? <h3>{title}</h3> : <h2>{title}</h2>)}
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
    </>
  );
}

const Answer = ({ name, said: { text, right } }: { name: string; said: Said }) => (
  <div>
    <dt>{name}</dt>
    <dd className={right === null ? undefined : right ? "right" : "wrong"}><span role="img" aria-label={right === null ? "no answer" : right ? "right" : "wrong"}>{SIGN(right)}</span> {text}</dd>
  </div>
);
