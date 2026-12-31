import { createRoot } from "react-dom/client";
import "@fontsource/karla/latin-400.css";
import "@fontsource/karla/latin-700.css";
import "@fontsource/rokkitt/latin-700.css";
import "@fontsource/rokkitt/latin-800.css";
import board from "./home/board.jpg";
import coins from "./home/coins.jpg";
import cups from "./home/cups.jpg";
import raeTall from "./home/rae-tall.jpg";
import raeWide from "./home/rae-wide.jpg";
import shirts from "./home/shirts.jpg";
import watch from "./home/watch.jpg";
import { SAVE } from "./games/museum/save";
import "./home/home.css";

const QUICK = [
  { name: "Arrange in Order", pitch: "Five players, one stat. Line them up, fewest first.", href: "./quick/#arrange-in-order", picture: coins },
  { name: "Higher or Lower", pitch: "Does the next player have more, or fewer?", href: "./quick/#higher-or-lower", picture: board },
  { name: "One-Minute Quiz", pitch: "Sixty seconds. Answer as many as you can.", href: "./quick/#one-minute-quiz", picture: watch },
  { name: "Name Them All", pitch: "One condition, no clock. Name every player who fits.", href: "./quick/#name-them-all", picture: shirts },
  { name: "Top 5", pitch: "Fill the five places before you lose three lives.", href: "./quick/#top-5", picture: cups },
];

const PLACES: Record<string, string> = {
  museum: "the museum",
  tunnel: "the players’ tunnel",
  dressing: "the dressing room",
  press: "the press box",
  suite: "the owner’s suite",
  records: "the records room",
};

/** Where Rae was left, if a game has been started in this browser. */
function leftOff(): { place: string; solved: boolean } | null {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE) ?? "null");
    const place = PLACES[saved?.area];
    if (!place || (saved.area === "museum" && !saved.clues?.length)) return null;
    return { place, solved: saved.finale?.step === "over" };
  } catch {
    return null;
  }
}

function Home() {
  const left = leftOff();
  return (
    <>
      <header className="hero">
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet={raeTall} />
          <img className="hero-picture" src={raeWide} alt="Rae, in cricket whites and a headband, looks at an empty stand marked The Cup in a full stadium at night." />
        </picture>
        <p className="brand">Razor Rae</p>
        <div className="hero-words">
          <h1>The Stolen Trophy</h1>
          <p>The final is tomorrow, and somebody has taken the cup. Search the stadium, question five suspects and catch the thief with what you know about cricket.</p>
          <a className="main-link" href="./museum/">{left ? (left.solved ? "Open the case again" : "Carry on") : "Take the case"}</a>
          {left && <p className="left-off">{left.solved ? "You’ve solved it once already." : `You left Rae in ${left.place}.`}</p>}
        </div>
      </header>
      <main className="wall">
        <h2>Only got a few minutes?</h2>
        <ul>
          {QUICK.map((game) => (
            <li key={game.name}>
              <a className="hung" href={game.href}>
                <img src={game.picture} alt="" width="960" height="540" />
                <span className="plate">{game.name}</span>
              </a>
              <p>{game.pitch}</p>
            </li>
          ))}
        </ul>
      </main>
      <footer>
        <p>
          Match data from <a href="https://cricsheet.org/">Cricsheet</a>, used under the{" "}
          <a href="https://opendatacommons.org/licenses/by/1-0/">Open Data Commons Attribution License</a>.
        </p>
      </footer>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Home />);
