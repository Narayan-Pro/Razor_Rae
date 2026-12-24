import { useLayoutEffect, useRef, type FormEvent } from "react";

interface Props {
  value: string;
  /** Colours the box after an answer. */
  mark?: "right" | "wrong";
  onType: (value: string) => void;
  onAnswer: () => void;
}

/** The box players type into. It takes the focus, and keeps it so a phone keyboard stays open. */
export function AnswerBox({ value, mark, onType, onAnswer }: Props) {
  const box = useRef<HTMLInputElement>(null);

  // Open the keyboard straight away, but keep the clock in view above it.
  useLayoutEffect(() => {
    box.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (value.trim()) onAnswer();
  }

  return (
    <form className="answer" onSubmit={submit}>
      <input
        ref={box}
        className={mark ? `answer-box answer-${mark}` : "answer-box"}
        aria-label="Your answer"
        placeholder="Type your answer"
        value={value}
        onChange={(event) => onType(event.target.value)}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="words"
        spellCheck={false}
        enterKeyHint="go"
        maxLength={60}
      />
      <button className="answer-go" onPointerDown={(event) => event.preventDefault()}>Go</button>
    </form>
  );
}
