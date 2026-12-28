import { useEffect } from "react";
import boomerFace from "./files/boomer.jpg";
import buyerFace from "./files/buyer.jpg";
import captainFace from "./files/captain.jpg";
import chaseFace from "./files/chase.jpg";
import commentatorFace from "./files/commentator.jpg";
import curatorFace from "./files/curator.jpg";
import groundsmanFace from "./files/groundsman.jpg";
import ownerFace from "./files/owner.jpg";
import raeFace from "./files/rae.jpg";
import skipFace from "./files/skip.jpg";
import { hush, say, useSpoken, type Cue } from "./audio";
import { isHelper, LINES, type Speaker } from "./lines";

export const PEOPLE: Record<Speaker, { name: string; face: string }> = {
  rae: { name: "Rae", face: raeFace },
  curator: { name: "Mr Mehra", face: curatorFace },
  groundsman: { name: "Mr Das", face: groundsmanFace },
  captain: { name: "Kabir Sethi", face: captainFace },
  commentator: { name: "Vivek Walia", face: commentatorFace },
  owner: { name: "Ranjit Bhandari", face: ownerFace },
  buyer: { name: "The buyer", face: buyerFace },
  skip: { name: "Skip", face: skipFace },
  boomer: { name: "Boomer", face: boomerFace },
  chase: { name: "Chase", face: chaseFace },
};

/** Lights up each word as it is said. The whole line can always be read. */
export function Words({ id, text }: { id: string; text: string }) {
  const part = useSpoken(id);
  const words = text.split(" ");
  let said = 0;
  return words.map((word, i) => {
    const start = said / text.length;
    said += word.length + 1;
    return (
      <span key={i} className={part !== null && part < start ? "later" : undefined}>
        {word}{i < words.length - 1 ? " " : ""}
      </span>
    );
  });
}

export function Speech({ id, text = LINES[id]!.text, who = LINES[id]!.who }: { id: string; text?: string; who?: Speaker }) {
  const speaking = useSpoken(id) !== null;
  const { name, face } = PEOPLE[who];
  return (
    <div className={`says ${who}${isHelper(who) ? " phoned" : ""}${speaking ? " speaking" : ""}`}>
      <img src={face} alt="" width="60" height="60" />
      <p className="speech">{isHelper(who) ? <span className="caller">{name}, on the phone<span className="unseen">: </span></span> : <span className="unseen">{name}: </span>}<Words id={id} text={text} /></p>
    </div>
  );
}

/** A recorded line that is not in the script, such as the answer to a question. */
export type Bit = string | { id: string; text: string };
const idOf = (bit: Bit) => (typeof bit === "string" ? bit : bit.id);

/** Small print, such as the score or how an answer went. Whoever shows it also has to say it. */
export function Said({ bits, className = "noted", status = false }: { bits: Bit[]; className?: string; status?: boolean }) {
  return (
    <p className={`${className} said`} role={status ? "status" : undefined}>
      {bits.map((bit, i) => (
        <span key={idOf(bit)}>{i > 0 && " "}<Words id={idOf(bit)} text={typeof bit === "string" ? LINES[bit]!.text : bit.text} /></span>
      ))}
    </p>
  );
}

/** Says these lines one after another, each by whoever it belongs to. */
export const sayAll = (...bits: Bit[]) => void say(...bits.map((bit): Cue => ({ id: idOf(bit), who: LINES[idOf(bit)]?.who ?? "rae" })));

/** Says these lines as soon as they are on the screen, and stops when they leave it. With another `time`, they are said again. */
export function useSay(ids: string[], time = 0) {
  useEffect(() => {
    // Saying nothing would cut off whatever a part inside this one has just begun to say.
    if (ids.length === 0) return;
    sayAll(...ids);
    return hush;
  }, [ids.join(), time]);
}

/** Speech bubbles, said in order. What comes after them is said too, but shown somewhere else. */
export function Speeches({ ids, then = [] }: { ids: string[]; then?: string[] }) {
  useSay([...ids, ...then]);
  return ids.map((id) => <Speech key={id} id={id} />);
}

