import { createRoot } from "react-dom/client";
import type { ReactNode } from "react";
import { Seam, Shirts, Stopwatch, Trophy } from "./pictures";
import { Shell } from "./shared/Shell";

interface Game {
  name: string;
  pitch: string;
  href: string;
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
];

function Home() {
  return (
    <Shell home="./" wide>
      <Seam />
      <h1 className="home-title">How well do you know your cricket?</h1>
      <ul className="games">
        {games.map((game) => (
          <li key={game.name}>
            <a className="game" href={game.href}>
              {game.picture}
              <div className="game-words">
                <h2>{game.name}</h2>
                <p>{game.pitch}</p>
                <span className="game-play">Play</span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

createRoot(document.getElementById("root")!).render(<Home />);
