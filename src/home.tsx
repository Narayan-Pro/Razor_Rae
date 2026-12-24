import { createRoot } from "react-dom/client";
import type { ReactNode } from "react";
import { Bats, Seam, Shirts, Stopwatch, Trophy, TwoCards } from "./pictures";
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
    picture: <Stopwatch />,
  },
  {
    name: "Name Them All",
    pitch: "One condition. Name every player who fits.",
    href: "./name-them-all/",
    picture: <Shirts />,
  },
  {
    name: "Top 5",
    pitch: "Fill the five places before you lose three lives.",
    href: "./top-5/",
    picture: <Trophy />,
  },
  {
    name: "Put in Order",
    pitch: "Drag five players from lowest to highest.",
    picture: <Bats />,
  },
  {
    name: "Higher or Lower",
    pitch: "Two players, one stat. Remove the smaller.",
    picture: <TwoCards />,
  },
];

function Home() {
  return (
    <Shell home="./" wide>
      <Seam />
      <h1 className="home-title">How well do you know your cricket?</h1>
      <ul className="games">
        {games.map((game) => {
          const inside = (
            <>
              {game.picture}
              <div className="game-words">
                <h2>{game.name}</h2>
                <p>{game.pitch}</p>
                <span className={game.href ? "game-play" : "game-later"}>{game.href ? "Play" : "Coming soon"}</span>
              </div>
            </>
          );
          return (
            <li key={game.name}>
              {game.href ? <a className="game" href={game.href}>{inside}</a> : <div className="game">{inside}</div>}
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}

createRoot(document.getElementById("root")!).render(<Home />);
