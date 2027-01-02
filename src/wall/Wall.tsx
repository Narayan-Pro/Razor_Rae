import { useState, type ReactNode } from "react";
import { setSound, soundIsOn } from "../shared/sound";
import { NAME } from "./name";
import tall from "./pictures/wall-tall.jpg";
import wide from "./pictures/wall-wide.jpg";

function SoundButton() {
  const [on, setOn] = useState(soundIsOn());
  return (
    <button
      className="icon"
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

/** The street wall, with the way back and the sound switch at the top. */
export function Wall({ front, children }: { front: boolean; children: ReactNode }) {
  return (
    <div className={front ? "wall at-front" : "wall"}>
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet={tall} />
        <img className="bricks" src={wide} alt="" />
      </picture>
      <header>
        {!front && (
          <>
            <a className="icon back" href="#" aria-label="Back to all the games">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7" /></svg>
              <span>All games</span>
            </a>
            <a className="name" href="#" aria-label={`${NAME}, to the front page`}>{NAME}</a>
          </>
        )}
        <SoundButton />
      </header>
      <main tabIndex={-1}>{children}</main>
      <footer>
        Match data from <a href="https://cricsheet.org/">Cricsheet</a>, used under the{" "}
        <a href="https://opendatacommons.org/licenses/by/1-0/">Open Data Commons Attribution License</a>.
      </footer>
    </div>
  );
}
