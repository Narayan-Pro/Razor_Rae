import { useState, type ReactNode } from "react";
import { setSound, soundIsOn } from "./sound";
import { useMood, type Mood } from "./rae";
import cheer from "./room/cheer.webp";
import oops from "./room/oops.webp";
import proud from "./room/proud.webp";
import think from "./room/think.webp";
import wallTall from "./room/wall-tall.jpg";
import wallWide from "./room/wall-wide.jpg";
import "@fontsource/karla/latin-400.css";
import "@fontsource/karla/latin-700.css";
import "@fontsource/rokkitt/latin-700.css";
import "@fontsource/rokkitt/latin-800.css";
import "../games/museum/tables.css";
import "./styles.css";

const POSES: Record<Mood, string> = { think, cheer, proud, oops };

function SoundButton() {
  const [on, setOn] = useState(soundIsOn());
  return (
    <button
      className="icon-button"
      aria-label={on ? "Turn sound off" : "Turn sound on"}
      onClick={() => {
        setSound(!on);
        setOn(!on);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5V5.5L7.5 9.5H4Z" />
        {on ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
      </svg>
    </button>
  );
}

function Rae() {
  const mood = useMood();
  return (
    <div className={`rae rae-${mood}`} aria-hidden="true">
      {(Object.keys(POSES) as Mood[]).map((name) => <img key={name} src={POSES[name]} alt="" className={name === mood ? "now" : undefined} />)}
    </div>
  );
}

/** The frame around the quick games: the museum's wall, with Rae standing beside the board. */
export function Shell({ home, children }: { home: string; children: ReactNode }) {
  return (
    <div className="shell">
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet={wallTall} />
        <img className="wall" src={wallWide} alt="" />
      </picture>
      <header className="top-bar">
        <a className="brand" href={home}>Razor Rae</a>
        <SoundButton />
      </header>
      <Rae />
      <main>{children}</main>
      <footer className="footer">
        Match data from <a href="https://cricsheet.org/">Cricsheet</a>, used under the{" "}
        <a href="https://opendatacommons.org/licenses/by/1-0/">Open Data Commons Attribution License</a>.
      </footer>
    </div>
  );
}
