// The drawings on the home page boxes. They take their colours from --main, --second,
// --dark and --pale, which each box sets in styles.css.
import type { ReactNode } from "react";

function Picture({ children }: { children: ReactNode }) {
  return <svg className="picture" viewBox="0 0 200 160" aria-hidden="true">{children}</svg>;
}

export function Stopwatch() {
  return (
    <Picture>
      <rect className="dark" x="90" y="6" width="20" height="14" rx="3" />
      <rect className="dark" x="94" y="16" width="12" height="14" />
      <rect className="dark" x="146" y="30" width="16" height="12" rx="3" transform="rotate(45 154 36)" />
      <circle className="dark" cx="100" cy="88" r="64" />
      <circle className="pale" cx="100" cy="88" r="55" />
      <path className="main" d="M100 88V36A52 52 0 1 1 48 88Z" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} className="dark" x="98.5" y="35" width="3" height="8" transform={`rotate(${i * 30} 100 88)`} />
      ))}
      <circle className="pale" cx="100" cy="88" r="31" />
      <text className="dark" x="100" y="102" fontSize="42">60</text>
    </Picture>
  );
}

function Shirt({ at, colour, children }: { at: string; colour: string; children?: ReactNode }) {
  return (
    <g transform={at}>
      <path className={colour} d="M-26-34-11-42Q0-32 11-42L26-34 46-10 30 3 25-4V44H-25V-4L-30 3-46-10Z" />
      <path className="dark" d="M-11-42Q0-32 11-42L14-40Q0-25-14-40Z" />
      <path className="shade" d="M12 44V-39L26-34 46-10 30 3 25-4V44Z" />
      {children}
    </g>
  );
}

export function Shirts() {
  return (
    <Picture>
      <Shirt at="translate(52 74) scale(1.05)" colour="second" />
      <Shirt at="translate(148 74) scale(1.05)" colour="second" />
      <Shirt at="translate(100 94) scale(1.3)" colour="main">
        <text className="dark" y="22" fontSize="38">?</text>
      </Shirt>
    </Picture>
  );
}

export function Trophy() {
  return (
    <Picture>
      <path className="handles" d="M58 34H36Q34 78 72 84M142 34H164Q166 78 128 84" />
      <path className="main" d="M54 18H146Q146 92 108 102V124H92V102Q54 92 54 18Z" />
      <path className="shade" d="M118 18H146Q146 92 108 102V124H100V104Q122 84 118 18Z" />
      <rect className="second" x="48" y="12" width="104" height="12" rx="4" />
      <rect className="second" x="76" y="122" width="48" height="12" />
      <rect className="dark" x="62" y="134" width="76" height="18" rx="3" />
      <text className="dark" x="98" y="80" fontSize="58">5</text>
    </Picture>
  );
}

export function Bats() {
  return (
    <Picture>
      {[44, 60, 76, 92, 108].map((height, i) => (
        <g key={height} transform={`translate(${16 + i * 36} ${154 - height})`}>
          <rect className="dark" x="8" y="-34" width="8" height="44" rx="4" />
          <rect className={i === 4 ? "main" : "second"} width="24" height={height} rx="7" />
          <path className="dark" d="M7 0H17L12 20Z" />
          <path className="shade" d={`M18 1Q24 3 24 9V${height - 7}Q24 ${height} 18 ${height}Z`} />
        </g>
      ))}
    </Picture>
  );
}

function PlayerCard({ at, colour, arrow }: { at: string; colour: string; arrow: string }) {
  return (
    <g transform={at}>
      <rect className={colour} x="-38" y="-54" width="76" height="108" rx="9" />
      <circle className="pale" cy="-14" r="17" />
      <path className="dark" d="M-19-18Q-18-37 0-37 18-37 19-18H30V-12H-19Z" />
      <path className="pale" d="M-29 24Q-27 6 0 6 27 6 29 24V28H-29Z" />
      <path className="dark" d={arrow} />
    </g>
  );
}

export function TwoCards() {
  return (
    <Picture>
      <PlayerCard at="translate(136 92) rotate(7)" colour="second" arrow="M-10 34H10L0 47Z" />
      <PlayerCard at="translate(66 68) rotate(-7)" colour="main" arrow="M-10 47H10L0 34Z" />
    </Picture>
  );
}

/** The stitches of a cricket ball, across the top corner of the page. */
export function Seam() {
  return (
    <svg className="seam" viewBox="0 0 560 300" aria-hidden="true">
      {Array.from({ length: 22 }, (_, i) => {
        const y = i * i * 0.55 + i * 4;
        return (
          <g key={i}>
            <path d={`M${60 + i * 26} ${y - 10}l16-22`} />
            <path d={`M${36 + i * 26} ${y + 38}l16-22`} />
          </g>
        );
      })}
    </svg>
  );
}
