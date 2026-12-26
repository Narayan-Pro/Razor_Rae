// The stadium that every game is played in. The ground, the bat and the stumps are in 3D behind the page
// (three/arena.ts). The flat drawings here show only while 3D is loading, or when a device cannot draw it.
import type { ReactNode, RefObject } from "react";
import { theArena } from "./backdrop";
import "./game.css";

const CROWD = ["crowd-a", "crowd-b", "crowd-c", "crowd-d", "crowd-e"];

function Crowd() {
  return (
    <svg className="crowd" viewBox="0 0 1200 112" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {Array.from({ length: 7 * 76 }, (_, i) => {
        const row = Math.floor(i / 76);
        const seat = i % 76;
        const colour = CROWD[(seat * 7 + row * 13 + seat * row) % 5];
        return <circle key={i} className={colour} cx={seat * 16 + (row % 2) * 8} cy={11 + row * 15} r="5" />;
      })}
    </svg>
  );
}

function Floodlight({ side }: { side: "left" | "right" }) {
  return (
    <svg className={`floodlight floodlight-${side}`} viewBox="0 0 124 600" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <path d="M55 40H69L80 600H44Z" />
      <rect width="124" height="64" rx="6" />
      {Array.from({ length: 10 }, (_, i) => (
        <circle key={i} className="lamp" cx={16 + (i % 5) * 23} cy={i < 5 ? 18 : 45} r="9" />
      ))}
    </svg>
  );
}

function Pitch() {
  return (
    <svg className="pitch" viewBox="0 0 860 236" aria-hidden="true">
      <path fill="#cdb183" d="M90 190H790L830 236H50Z" />
      <path fill="#fff" d="M640 190H645L662 236H655ZM210 190H215L195 236H188Z" />
      <g className="stumps" fill="#fff6df" stroke="#4a3517" strokeWidth="1.5">
        {[690, 707, 724].map((x) => <rect key={x} className="stump" x={x} y="86" width="9" height="104" rx="4" />)}
        {[691, 710].map((x) => <rect key={x} className="bail" x={x} y="79" width="22" height="7" rx="3" />)}
      </g>
      <g className="bat">
        <rect fill="#070d17" x="622" y="58" width="11" height="46" rx="5" />
        <path fill="#e6c78e" d="M615 104Q627 90 640 104V182Q640 190 627 190 615 190 615 182Z" />
        <path fill="#070d17" d="M621 99H634L627 122Z" />
      </g>
    </svg>
  );
}

interface Parts {
  /** The outer element, which hitSix and bowled need. */
  stage: RefObject<HTMLDivElement | null>;
  /** What the big screen shows. */
  screen: ReactNode;
  answer: ReactNode;
  under: ReactNode;
}

export function Stadium({ stage, screen, answer, under }: Parts) {
  return (
    <div className="stadium" ref={stage}>
      <div className="stands">
        <Floodlight side="left" />
        <Floodlight side="right" />
        <Crowd />
        <div className="stadium-middle">
          <div className="screen">{screen}</div>
          {answer}
        </div>
      </div>
      <div className="field">
        <div className="stadium-middle">{under}</div>
        <div className="arena-view arena-play" />
        <Pitch />
      </div>
      <svg className="ball" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="19" fill="#a5282d" />
        <path d="M14 2Q22 20 14 38M20 1Q28 20 20 39" fill="none" stroke="#f6e8d4" strokeWidth="2" strokeDasharray="3 2.5" />
      </svg>
    </div>
  );
}

const lessMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function centre(stage: Element, name: string): { x: number; y: number } {
  const outer = stage.getBoundingClientRect();
  const box = stage.querySelector(name)!.getBoundingClientRect();
  return { x: box.left - outer.left + box.width / 2, y: box.top - outer.top + box.height * 0.65 };
}

/** One point on the ball's path. "at" is the moment it gets there, from 0 to 1. */
function ballAt(x: number, y: number, at: number, size = 1): Keyframe {
  return { transform: `translate(${x}px, ${y}px) scale(${size}) rotate(${at * 900}deg)`, opacity: 1, offset: at };
}

/** A right answer: the bat hits the ball out of the ground. */
export function hitSix(stage: Element | null) {
  if (!stage || lessMotion()) return;
  const arena = theArena();
  if (arena) {
    arena.six();
    return;
  }
  const bat = centre(stage, ".bat");
  const middle = stage.clientWidth * 0.3;
  stage.querySelector(".bat")!.animate(
    [{ transform: "rotate(35deg)" }, { transform: "rotate(-75deg)", offset: 0.35 }, { transform: "none" }],
    800,
  );
  stage.querySelector(".ball")!.animate(
    [
      ballAt(Math.max(20, bat.x - 420), bat.y - 60, 0),
      ballAt(bat.x - 150, bat.y + 34, 0.12),
      ballAt(bat.x, bat.y, 0.22),
      ballAt(middle, bat.y - 260, 0.6, 1.5),
      ballAt(-60, -60, 1, 2.4),
    ],
    1000,
  );
  stage.querySelectorAll(".lamp").forEach((lamp, i) =>
    lamp.animate([{ opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }], {
      duration: 800,
      delay: (i % 5) * 40,
    }),
  );
}

/** A wrong answer: the ball beats the bat and the stumps go flying. */
export function bowled(stage: Element | null) {
  if (!stage || lessMotion()) return;
  const arena = theArena();
  if (arena) {
    arena.bowled();
    return;
  }
  const stumps = centre(stage, ".stumps");
  const timing = { duration: 900, delay: 320, easing: "ease-out" };
  stage.querySelector(".bat")!.animate(
    [{ transform: "none" }, { transform: "rotate(-28deg)" }, { transform: "none" }],
    700,
  );
  stage.querySelector(".ball")!.animate(
    [
      ballAt(Math.max(20, stumps.x - 460), stumps.y - 90, 0),
      ballAt(stumps.x - 170, stumps.y + 24, 0.55),
      ballAt(stumps.x, stumps.y, 0.8),
      ballAt(stumps.x + 50, stumps.y + 40, 1),
    ],
    420,
  );
  stage.querySelectorAll(".stump").forEach((stump, i) => {
    const fallen = `rotate(${[-12, 16, 34][i]}deg)`;
    stump.animate(
      [{ transform: "none" }, { transform: fallen, offset: 0.3 }, { transform: fallen, offset: 0.75 }, { transform: "none" }],
      timing,
    );
  });
  stage.querySelectorAll(".bail").forEach((bail, i) => {
    const way = i === 0 ? -1 : 1;
    bail.animate(
      [
        { transform: "none" },
        { transform: `translate(${way * 35}px, -48px) rotate(${way * 270}deg)`, offset: 0.35 },
        { transform: `translate(${way * 57}px, 96px) rotate(${way * 470}deg)`, offset: 0.75 },
        { transform: "none" },
      ],
      timing,
    );
  });
}
