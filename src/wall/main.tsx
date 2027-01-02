// The quick games: one page, a chalked wall. The part of the address after # says which game is on it.
import { useEffect, useRef, useSyncExternalStore, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { ArrangeInOrder } from "../games/arrange-in-order/ArrangeInOrder";
import { HigherOrLower } from "../games/higher-or-lower/HigherOrLower";
import { NameThemAll } from "../games/name-them-all/NameThemAll";
import { TenBalls } from "../games/ten-balls/TenBalls";
import { Top5 } from "../games/top-5/Top5";
import { isChallenge } from "./challenge";
import { DuelPage, type Turns } from "./Duel";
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

const PLAY: Record<GameId, ComponentType<Turns>> = {
  "higher-or-lower": HigherOrLower,
  "arrange-in-order": ArrangeInOrder,
  "ten-balls": TenBalls,
  "top-5": Top5,
  "name-them-all": NameThemAll,
};

/** Ten Balls took the place of the one-minute quiz, and links to that still work. */
function useAddress(): string {
  return useSyncExternalStore((changed) => {
    addEventListener("hashchange", changed);
    return () => removeEventListener("hashchange", changed);
  }, () => location.hash.slice(1).replace("one-minute-quiz", "ten-balls"));
}

function App() {
  const address = useAddress();
  const game = GAMES.find(({ id }) => id === address);
  const place = game?.name ?? (address === "today" ? "Today’s five" : isChallenge(address) ? "A challenge" : null);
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
      {Play ? <Play key={address} /> : isChallenge(address) ? <DuelPage key={address} address={address} play={PLAY} /> : place ? <TodaysFive play={PLAY} /> : <Front />}
    </Wall>
  );
}

// Most browsers keep the music silent until the first press, and some phones stop it again later.
startAudio();
for (const press of ["click", "keydown", "touchend"]) addEventListener(press, startAudio, { capture: true, passive: true });
createRoot(document.getElementById("root")!).render(<App />);
