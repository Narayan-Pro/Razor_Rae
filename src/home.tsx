import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { IconName } from "./icons";
import { Seam, Shirts, Stopwatch, Trophy } from "./pictures";
import { openArena } from "./shared/backdrop";
import { Shell } from "./shared/Shell";

interface Game {
  name: string;
  pitch: string;
  href: string;
  /** The 3D object on the box, and the flat drawing that stands in for it. */
  icon: IconName;
  picture: ReactNode;
}

const games: Game[] = [
  {
    name: "One-Minute Quiz",
    pitch: "Sixty seconds. Answer as many as you can.",
    href: "./one-minute-quiz/",
    icon: "stopwatch",
    picture: <Stopwatch />,
  },
  {
    name: "Name Them All",
    pitch: "One condition. Name every player who fits.",
    href: "./name-them-all/",
    icon: "shirts",
    picture: <Shirts />,
  },
  {
    name: "Top 5",
    pitch: "Fill the five places before you lose three lives.",
    href: "./top-5/",
    icon: "trophy",
    picture: <Trophy />,
  },
];

function Icon({ name, flat }: { name: IconName; flat: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let left = false;
    let stop: (() => void) | undefined;
    import("./icons")
      .then(async ({ showIcon }) => {
        await document.fonts.load('700 40px "Barlow Condensed"');
        if (left) return;
        stop = showIcon(canvas.current!, name);
        setReady(true);
      })
      .catch((error: unknown) => console.warn("An icon could not be drawn in 3D", error));
    return () => {
      left = true;
      stop?.();
    };
  }, []);
  return (
    <div className="icon">
      {!ready && flat}
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}

function Home() {
  return (
    <Shell home="./" wide>
      <Seam />
      <div className="arena-view home-view" />
      <h1 className="home-title">How well do you know your cricket?</h1>
      <ul className="games">
        {games.map((game) => (
          <li key={game.name}>
            <a className={`game glass game-${game.icon}`} href={game.href}>
              <Icon name={game.icon} flat={game.picture} />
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

openArena("title");
createRoot(document.getElementById("root")!).render(<Home />);
