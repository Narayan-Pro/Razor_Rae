import { createRoot } from "react-dom/client";
import type { ReactNode } from "react";
import { Shell } from "./shared/Shell";

interface Game {
  name: string;
  pitch: string;
  href?: string;
  picture: ReactNode;
}

const games: Game[] = [
  {
    name: "One-Minute Quiz",
    pitch: "Sixty seconds. Answer as many as you can.",
    href: "./one-minute-quiz/",
    picture: <span className="picture-clock">60</span>,
  },
  {
    name: "Name Them All",
    pitch: "One condition. Name every player who fits.",
    picture: <span className="picture-lines"><i /><i /><i /></span>,
  },
  {
    name: "Top 5",
    pitch: "Fill the five places before you lose three lives.",
    picture: <span className="picture-slots"><i /><i /><i /><i /><i /></span>,
  },
  {
    name: "Put in Order",
    pitch: "Drag five players from lowest to highest.",
    picture: <span className="picture-bars"><i /><i /><i /><i /><i /></span>,
  },
  {
    name: "Higher or Lower",
    pitch: "Two players, one stat. Remove the smaller.",
    picture: <span className="picture-versus"><i /><i /></span>,
  },
];

function Home() {
  return (
    <Shell home="./">
      <h1 className="home-title">How well do you know your cricket?</h1>
      <ul className="games">
        {games.map((game) => {
          const inside = (
            <>
              <span className="picture" aria-hidden="true">{game.picture}</span>
              <span className="game-words">
                <span className="game-name">{game.name}</span>
                <span className="game-pitch">{game.pitch}</span>
              </span>
              <span className="game-action">{game.href ? "Play" : "Coming soon"}</span>
            </>
          );
          return (
            <li key={game.name}>
              {game.href ? <a className="game" href={game.href}>{inside}</a> : <div className="game game-soon">{inside}</div>}
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}

createRoot(document.getElementById("root")!).render(<Home />);
