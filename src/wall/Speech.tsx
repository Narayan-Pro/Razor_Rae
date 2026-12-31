import face from "../games/museum/files/commentator.jpg";
import { useSpoken } from "./sound";

/** Lights up each word as it is said. The whole line can always be read. */
export function Words({ id, text }: { id: string; text: string }) {
  const part = useSpoken(id);
  const words = text.split(" ");
  let at = 0;
  return words.map((word, i) => {
    const start = at / text.length;
    at += word.length + 1;
    return <span key={i} className={part !== null && part < start ? "later" : undefined}>{word}{i < words.length - 1 ? " " : ""}</span>;
  });
}

/** The commentator, and what they are saying. */
export function Speech({ id, text }: { id: string; text: string }) {
  const speaking = useSpoken(id) !== null;
  return (
    <div className={speaking ? "says speaking" : "says"}>
      <img src={face} alt="" width="60" height="60" />
      <p><Words id={id} text={text} /></p>
    </div>
  );
}
