import type { ReactNode } from "react";
import { Drawing } from "./chalk";
import { GAMES, type GameId } from "./games";
import { LEADS } from "./lines";
import { useSay } from "./sound";
import { Words } from "./Speech";

/** The first thing a game shows: its drawing, what to do, and a button. */
export function Intro({ game, rules, children }: { game: GameId; rules: [string, string][]; children: ReactNode }) {
  const line = `lead-${game}`;
  useSay(line);
  return (
    <section className="intro">
      <Drawing of={game} />
      <h1>{GAMES.find(({ id }) => id === game)!.name}</h1>
      <p className="lead"><Words id={line} text={LEADS[game]} /></p>
      <dl className="rules">
        {rules.map(([what, why]) => <div key={what + why}><dt>{what}</dt><dd>{why}</dd></div>)}
      </dl>
      {children}
    </section>
  );
}
