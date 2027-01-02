import { useState } from "react";
import { load, save } from "../shared/storage";
import { challengeWith, keepSide, NAME_LENGTH, newId, pointsText, sourceOf, titleOf, totals, write, type Challenge, type Part } from "./challenge";
import type { Today } from "./day";
import { GAMES, type GameId } from "./games";
import { NAME } from "./name";
import { effect } from "./sound";

const linkTo = (challenge: Challenge) => `${location.href.replace(/#.*/, "")}#${write(challenge)}`;
const gameName = (game: GameId) => GAMES.find(({ id }) => id === game)!.name;

/** A box for the player's name, and two ways to send a link. */
function Send({ title, make, text, sent }: { title: string; make: (name: string) => Challenge; text: string; sent?: () => void }) {
  const [name, setName] = useState(() => load("player-name", ""));
  const [message, setMessage] = useState("");

  function link(): string {
    effect("tap");
    save("player-name", name.trim());
    sent?.();
    return linkTo(make(name.trim()));
  }
  async function copy() {
    const address = link();
    try {
      await navigator.clipboard.writeText(`${text}\n${address}`);
      setMessage("Copied. Now paste it to your friend.");
    } catch {
      setMessage(`Copy this link: ${address}`);
    }
  }
  return (
    <div className="send">
      <h2>{title}</h2>
      <label>
        Your name
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={NAME_LENGTH} placeholder="So they know it’s you" autoComplete="given-name" />
      </label>
      <div className="buttons pair">
        <button className="button go" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${link()}`)}`, "_blank", "noopener")}>WhatsApp</button>
        <button className="button" onClick={copy}>Copy link</button>
      </div>
      <p role="status" className="copied">{message}</p>
    </div>
  );
}

interface Sent {
  /** The date, if the games are from Today's five. */
  day: number | null;
  parts: Part[];
}

/** The button under a score that turns the game into a challenge. */
export function SendChallenge(sent: Sent) {
  const [open, setOpen] = useState(false);
  if (!open) return <button className="button dare" onClick={() => (effect("tap"), setOpen(true))}>Challenge a friend</button>;
  return <SendPicked {...sent} />;
}

function SendPicked({ day, parts }: Sent) {
  const [id] = useState(newId);
  const make = (name: string) => challengeWith(id, day, parts, name);
  const challenge = make("");
  return (
    <Send
      title="They get the same questions"
      make={make}
      text={`I got ${pointsText(challenge, totals(challenge)[0]!)} in ${titleOf(challenge)} (${sourceOf(challenge)}) on ${NAME}. Same questions for you. Can you beat me?`}
      sent={() => keepSide(id, 0)}
    />
  );
}

/** Sends any game of Today's five that is over, or all five. */
export function SendToday({ today }: { today: Today }) {
  const [open, setOpen] = useState(false);
  const played = today.parts.filter((part) => part !== null);
  const all = played.length === GAMES.length;
  const [pick, setPick] = useState<GameId | "all" | null>(null);
  if (played.length === 0) return null;
  if (!open) return <button className="button dare" onClick={() => (effect("tap"), setOpen(true))}>Challenge a friend</button>;
  return (
    <div className="send-today">
      <h2>What do you want to send?</h2>
      <div className="picks">
        {all && <button className="button small" aria-pressed={pick === "all"} onClick={() => (effect("tap"), setPick("all"))}>All five</button>}
        {played.map(({ game }) => (
          <button key={game} className="button small" aria-pressed={pick === game} onClick={() => (effect("tap"), setPick(game))}>{gameName(game)}</button>
        ))}
      </div>
      {pick && <SendPicked key={pick} day={today.day} parts={pick === "all" ? played : played.filter(({ game }) => game === pick)} />}
    </div>
  );
}

/** What the friend sends back, so that the challenger can see both games too. */
export function SendBack({ challenge, points, to }: { challenge: Challenge; points: number[]; to: string }) {
  const [theirs, mine] = points.map((one) => pointsText(challenge, one));
  const how = points[1]! > points[0]! ? "I beat you!" : points[1] === points[0] ? "It’s a tie!" : "You win this time.";
  return (
    <Send
      title={`Show ${to} the result`}
      make={(name) => ({ ...challenge, players: [challenge.players[0]!, { ...challenge.players[1]!, name }] })}
      text={`${how} I got ${mine} and you got ${theirs} in ${titleOf(challenge)}. See what we both answered:`}
    />
  );
}
