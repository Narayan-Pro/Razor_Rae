import { useState } from "react";
import { load, save } from "../shared/storage";
import { keepSide, NAME_LENGTH, newId, pointsText, reportOf, write, type Challenge, type Pack } from "./challenge";
import { GAMES, type GameId } from "./games";
import { levelName, type LevelId } from "./levels";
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

/** The button under a score that turns the game into a challenge. */
export function SendChallenge({ game, level, pack }: { game: GameId; level: LevelId; pack: Pack }) {
  const [open, setOpen] = useState(false);
  const [id] = useState(newId);
  const make = (name: string): Challenge => ({ id, game, level, asked: pack.asked, players: [{ name, did: pack.did }] });
  if (!open) return <button className="button dare" onClick={() => (effect("tap"), setOpen(true))}>Challenge a friend</button>;
  const points = pointsText(game, reportOf(make("")).points[0]!);
  return (
    <Send
      title="They get the same questions"
      make={make}
      text={`I got ${points} in ${gameName(game)} (${levelName(level)}) on ${NAME}. Same questions for you. Can you beat me?`}
      sent={() => keepSide(id, 0)}
    />
  );
}

/** What the friend sends back, so that the challenger can see both games too. */
export function SendBack({ challenge, points, to }: { challenge: Challenge; points: number[]; to: string }) {
  const [theirs, mine] = points.map((one) => pointsText(challenge.game, one));
  const how = points[1]! > points[0]! ? "I beat you!" : points[1] === points[0] ? "It’s a tie!" : "You win this time.";
  return (
    <Send
      title={`Show ${to} the result`}
      make={(name) => ({ ...challenge, players: [challenge.players[0]!, { ...challenge.players[1]!, name }] })}
      text={`${how} I got ${mine} and you got ${theirs} in ${gameName(challenge.game)}. See what we both answered:`}
    />
  );
}
