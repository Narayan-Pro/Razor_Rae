// The quick games: one page, a chalked wall. The part of the address after # says which game is on it.
import { useEffect, useRef, useSyncExternalStore, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { ArrangeInOrder } from "../games/arrange-in-order/ArrangeInOrder";
import { HigherOrLower } from "../games/higher-or-lower/HigherOrLower";
import conditions from "../games/name-them-all/conditions.json";
import { NameThemAll } from "../games/name-them-all/NameThemAll";
import questions from "../games/quiz/questions.json";
import { Quiz } from "../games/quiz/Quiz";
import headings from "../games/top-5/headings.json";
import { Top5 } from "../games/top-5/Top5";
import type { DayTurn } from "./day";
import { Front } from "./Front";
import { GAMES, type GameId } from "./games";
import { NAME, TITLE } from "./name";
import { startAudio } from "./sound";
import { TodaysFive } from "./TodaysFive";
import { Wall } from "./Wall";
import "@fontsource/fredericka-the-great/latin-400.css";
import "@fontsource/karla/latin-400.css";
import "@fontsource/patrick-hand/latin-400.css";
import "@fontsource/permanent-marker/latin-400.css";
import "./wall.css";

const PLAY: Record<GameId, ComponentType<{ today?: DayTurn }>> = {
  "higher-or-lower": HigherOrLower,
  "arrange-in-order": ArrangeInOrder,
  "one-minute-quiz": ({ today }) => <Quiz questions={questions} today={today} />,
  "top-5": ({ today }) => <Top5 headings={headings} today={today} />,
  "name-them-all": ({ today }) => <NameThemAll conditions={conditions} today={today} />,
};

function useAddress(): string {
  return useSyncExternalStore((changed) => {
    addEventListener("hashchange", changed);
    return () => removeEventListener("hashchange", changed);
  }, () => location.hash.slice(1));
}

function App() {
  const address = useAddress();
  const game = GAMES.find(({ id }) => id === address);
  const place = game?.name ?? (address === "today" ? "Today’s five" : null);
  const first = useRef(true);

  useEffect(() => {
    document.title = place ? `${place} | ${NAME}` : TITLE;
    scrollTo(0, 0);
    // Tell screen readers, and move the keyboard on, but not when the page has only just opened.
    if (!first.current) document.querySelector("main")!.focus({ preventScroll: true });
    first.current = false;
  }, [place]);

  const Play = game && PLAY[game.id];
  return (
    <Wall front={!place}>
      {Play ? <Play key={address} /> : place ? <TodaysFive play={PLAY} /> : <Front />}
    </Wall>
  );
}

// Most browsers keep the music silent until the first press, and some phones stop it again later.
startAudio();
for (const press of ["click", "keydown", "touchend"]) addEventListener(press, startAudio, { capture: true, passive: true });
createRoot(document.getElementById("root")!).render(<App />);
