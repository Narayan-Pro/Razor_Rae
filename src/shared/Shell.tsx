import { useState, type ReactNode } from "react";
import { setSound, soundIsOn } from "./sound";
import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-700.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "./styles.css";

function ThemeButton() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      className="icon-button"
      aria-label={`Switch to ${next} theme`}
      onClick={() => {
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem("theme", next);
        } catch {
          // The theme still changes for this visit.
        }
        setTheme(next);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {theme === "dark" ? (
          <path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z" />
        ) : (
          <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />
        )}
      </svg>
    </button>
  );
}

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

/** The frame around every page. "wide" gives the page more room on a computer. */
export function Shell({ home, wide, children }: { home: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? "shell shell-wide" : "shell"}>
      <header className="top-bar">
        <a className="brand" href={home}>Razor Rae</a>
        <div className="top-bar-buttons">
          <SoundButton />
          <ThemeButton />
        </div>
      </header>
      <main>{children}</main>
      <footer className="footer">
        Match data from <a href="https://cricsheet.org/">Cricsheet</a>, used under the{" "}
        <a href="https://opendatacommons.org/licenses/by/1-0/">Open Data Commons Attribution License</a>.
      </footer>
    </div>
  );
}
