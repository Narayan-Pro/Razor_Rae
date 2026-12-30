import { useEffect, useState } from "react";
import { react } from "../../shared/rae";
import { effect } from "../museum/audio";
import facts from "./facts.json";
import { askHint, isComplete, isOver, tryName, type Round } from "./engine";

const FACTS: Record<string, string> = facts;

interface Options {
  /** What to show for a right name, given its place from 0 to 4. */
  onRight: (round: Round, name: string, place: number) => void;
  onWrong: () => void;
  onFinish: (round: Round) => void;
  /** How long the last shot stays on screen before the result, in milliseconds. */
  lastShot: { won: number; lost: number };
}

export interface Message { text: string; kind?: "right" | "wrong" }

export const placeOf = (round: Round, name: string) => round.heading.places.findIndex(({ names }) => names.includes(name));

function rankOf(round: Round, name: string): string {
  return round.heading.places[placeOf(round, name)]!.rank.replace("=", ", level with another player");
}

/** Everything that happens while a round is played, whatever it looks like. */
export function useRound(start: Round, { onRight, onWrong, onFinish, lastShot }: Options) {
  const [round, setRound] = useState(start);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<Message>();
  const over = isOver(round);

  function submit() {
    if (over) return;
    const name = typed.trim();
    const { round: next, verdict } = tryName(round, name);
    setRound(next);
    if (verdict === "unclear") {
      setMessage({ text: `More than one player fits ${name}. Type the full name.` });
      return;
    }
    setTyped("");
    if (verdict === "right") {
      const full = next.found.at(-1)!;
      effect("right");
      react(true);
      setMessage({ text: `${full} is number ${rankOf(next, full)}`, kind: "right" });
      onRight(next, full, placeOf(next, full));
    } else if (verdict === "level") {
      setMessage({ text: `${name} is level with a player you named. That place is filled.` });
    } else if (verdict === "already") {
      setMessage({ text: `You already tried ${name}` });
    } else {
      effect("wrong");
      react(false);
      setMessage({ text: `${name} is not in the top 5`, kind: "wrong" });
      onWrong();
    }
  }

  function type(value: string) {
    setTyped(value);
    setMessage(undefined);
  }

  /** Gives a fact about a player who is not named yet, and returns that player's place. */
  function hint(): number | undefined {
    const next = askHint(round);
    if (next === round) return undefined;
    setRound(next);
    setMessage(undefined);
    return placeOf(next, next.hinted.at(-1)!);
  }

  useEffect(() => {
    if (!over) return;
    const wait = round.gaveUp ? 0 : isComplete(round) ? lastShot.won : lastShot.lost;
    const id = window.setTimeout(() => onFinish(round), wait);
    return () => window.clearTimeout(id);
  }, [over]);

  // The newest hint, until its player is named.
  const hinted = round.hinted.at(-1);
  const place = hinted === undefined ? undefined : round.heading.places[placeOf(round, hinted)]!;
  const showHint = place && !place.names.some((name) => round.found.includes(name));

  return {
    round,
    typed,
    message,
    over,
    fact: showHint ? { rank: place.rank, text: FACTS[hinted!]! } : undefined,
    submit,
    type,
    hint,
    giveUp: () => setRound({ ...round, gaveUp: true }),
  };
}
