import { useEffect, useState } from "react";
import picture from "../../home/cups.jpg";
import { pickFresh } from "../../shared/pick";
import { Intro } from "../../shared/Intro";
import { pose } from "../../shared/rae";
import { load, save } from "../../shared/storage";
import { effect, setTune, startAudio } from "../museum/audio";
import { isComplete, RULES, startRound, type Heading, type Round } from "./engine";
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
    startAudio();
    effect("tap");
    setTune("question");
    pose("think");
    const seen = load<string[]>("top5-seen", []);
    const heading = pickFresh(headings, seen);
    save("top5-seen", [...seen.filter((id) => id !== heading.id), heading.id]);
    setFinished(false);
    setRound(startRound(heading));
  }

  function finish(last: Round) {
    setTune("search");
    pose(isComplete(last) ? "cheer" : "proud");
    effect(isComplete(last) ? "crowd" : "admit");
    setRound(last);
    setFinished(true);
  }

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
    <Intro
      name="Top 5"
      picture={picture}
      lead={`You get one record. Name the five players at the top of it, in any order. Stuck? Ask for a hint. There is no clock, but you have only ${RULES.lives} lives.`}
      rules={[[`+${RULES.namePoints}`, "for each player you name"], ["−1 life", "for a wrong name"], [`+${RULES.lifePoints}`, "for each life left when you get all five"]]}
    >
      <button className="main-button" onClick={onPlay}>Start</button>
    </Intro>
  );
}
