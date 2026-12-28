// Phoning a friend: the buttons, and who picks up.
import type { ReactNode } from "react";
import { LINES, type Helper } from "./lines";
import { PEOPLE, Words } from "./Speech";

export function CallButton({ who, call, children }: { who: Helper; call: () => void; children?: ReactNode }) {
  const { name, face } = PEOPLE[who];
  return (
    <button className="quiet-button call" onClick={call}>
      <img src={face} alt="" width="34" height="34" />
      <span>Call {name}{children && <> {children}</>}</span>
    </button>
  );
}

/** Who will pick up in this game, and what they are good for. */
export function Friends({ boomer, chase }: { boomer: string; chase: string }) {
  return (
    <div className="friends">
      <p><Words id="friends" text={LINES.friends!.text} /></p>
      <ul>
        {([["boomer", boomer], ["chase", chase]] as const).map(([who, does]) => (
          <li key={who}>
            <img src={PEOPLE[who].face} alt="" width="40" height="40" />
            <span><strong>{PEOPLE[who].name}</strong> {does}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
