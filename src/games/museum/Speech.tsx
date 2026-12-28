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

/** Says these lines as soon as they are on the screen, and stops when they leave it. With another `time`, they are said again. */
export function useSay(ids: string[], time = 0) {
  useEffect(() => {
    void say(...ids.map((id): Cue => ({ id, who: LINES[id]?.who ?? "rae" })));
    return hush;
  }, [ids.join(), time]);
}

export function Speeches({ ids }: { ids: string[] }) {
  useSay(ids);
  return ids.map((id) => <Speech key={id} id={id} />);
}

