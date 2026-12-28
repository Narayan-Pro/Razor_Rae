// The pause menu, the message for when the picture is lost, and the last resort when something breaks.
import { Component, useEffect, useRef, type ReactNode } from "react";
import { LINES } from "./lines";
import { SAVE } from "./save";
import { useSay, Words } from "./Speech";

export type Menu = "paused" | "sure";

interface Props {
  menu: Menu;
  loud: boolean;
  /** Whether there is a game to go back to, or only the title. */
  playing: boolean;
  carryOn: () => void;
  restart: () => void;
  sound: () => void;
  exit: () => void;
  startAgain: () => void;
}

export function PauseMenu({ menu, loud, playing, carryOn, restart, sound, exit, startAgain }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    first.current?.focus();
  }, [menu]);
  return (
    <dialog
      ref={dialog}
      className="notebook pause"
      aria-labelledby="pause-name"
      onCancel={(event) => {
        event.preventDefault();
        carryOn();
      }}
    >
      <div className="page">
        <h2 id="pause-name">{menu === "sure" ? "Start a new game?" : "Paused"}</h2>
        {menu === "sure" ? (
          <>
            <Sure />
            <button className="main-button" onClick={startAgain}>Start a new game</button>
            <button ref={first} className="quiet-button" onClick={carryOn}>{playing ? "Keep playing" : "Keep my game"}</button>
          </>
        ) : (
          <>
            <button ref={first} className="main-button" onClick={carryOn}>Carry on</button>
            <button className="quiet-button" onClick={restart}>Start a new game</button>
            <button className="quiet-button" onClick={sound}>{loud ? "Turn sound off" : "Turn sound on"}</button>
            <button className="quiet-button" onClick={exit}>Exit to the title</button>
          </>
        )}
      </div>
    </dialog>
  );
}

function Sure() {
  useSay(["sure-again"]);
  return <p><Words id="sure-again" text={LINES["sure-again"]!.text} /></p>;
}

/** The browser took the 3D picture away. It often gives it back, and if not, opening the game again does. */
export function Lost() {
  useSay(["lost-picture"]);
  return (
    <div className="curtain shut lost" role="alert">
      <p><Words id="lost-picture" text={LINES["lost-picture"]!.text} /></p>
      <button className="main-button" onClick={() => location.reload()}>Open the game again</button>
    </div>
  );
}

/** Instead of an empty page, if something goes wrong that nobody planned for. */
export class Rescue extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="museum">
        <div className="cover" role="alert">
          <p className="cover-title">The Stolen Trophy</p>
          <p>Something went wrong, but your game is saved.</p>
          <button className="begin" onClick={() => location.reload()}>Carry on</button>
          <button
            className="again"
            onClick={() => {
              try {
                localStorage.removeItem(SAVE);
              } catch {
                // Nothing was kept, so there is nothing to clear.
              }
              location.reload();
            }}
          >
            Start a new game
          </button>
        </div>
      </main>
    );
  }
}
