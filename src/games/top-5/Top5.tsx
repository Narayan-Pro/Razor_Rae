import { useEffect, useState } from "react";
import { pickFresh } from "../../shared/pick";
import { play, startMusic, stopMusic } from "../../shared/sound";
import { load, save } from "../../shared/storage";
import { RULES, startRound, type Heading, type Round } from "./engine";
import { MatchDay } from "./MatchDay";
import { SimplePlaying, SimpleResult } from "./Simple";

export function Top5({ headings }: { headings: Heading[] }) {
  const [round, setRound] = useState<Round>();
  const [finished, setFinished] = useState(false);
  /** False once 3D has failed on this device. The game then uses the simple stadium. */
  const [has3d, setHas3d] = useState(true);

  // Get the 3D code while the rules are being read.
  useEffect(() => {
    import("./match/scene").catch(() => {});
  }, []);

  function begin() {
    startMusic();
    const seen = load<string[]>("top5-seen", []);
    const heading = pickFresh(headings, seen);
    save("top5-seen", [...seen.filter((id) => id !== heading.id), heading.id]);
    setFinished(false);
    setRound(startRound(heading));
  }

  function finish(last: Round) {
    stopMusic();
    play("end");
    setRound(last);
    setFinished(true);
  }

  useEffect(() => stopMusic, []);

  if (!round) return <HowToPlay onPlay={begin} />;
  if (has3d) {
    return (
      <MatchDay
        round={round}
        finished={finished}
        onFinish={finish}
        onPlay={begin}
        onFail={(soFar) => {
          setRound(soFar);
          setHas3d(false);
        }}
      />
    );
  }
  if (finished) return <SimpleResult round={round} onPlay={begin} />;
  return <SimplePlaying key={round.heading.id} start={round} onFinish={finish} />;
}

function HowToPlay({ onPlay }: { onPlay: () => void }) {
  return (
    <section className="intro glass">
      <h1>Top 5</h1>
      <p className="lead">
        You get one record. Name the five players at the top of it, in any order, and each one goes to the right
        place. Stuck? Ask for a hint. There is no clock, but you have only {RULES.lives} lives.
      </p>
      <dl className="rules">
        <div><dt className="rule-right">+{RULES.namePoints}</dt><dd>for each player you name</dd></div>
        <div><dt className="rule-wrong">−1 life</dt><dd>for a wrong name</dd></div>
        <div><dt className="rule-right">+{RULES.lifePoints}</dt><dd>for each life left when you get all five</dd></div>
      </dl>
      <button className="big-button" onClick={onPlay}>Start</button>
    </section>
  );
}
