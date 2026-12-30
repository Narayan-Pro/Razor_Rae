import type { ReactNode } from "react";

/** The first thing a quick game shows: its picture from the front page, the rules, and a button. */
export function Intro({ name, picture, lead, rules, children }: { name: string; picture: string; lead: ReactNode; rules: [string, string][]; children: ReactNode }) {
  return (
    <section className="card intro">
      <div className="intro-picture">
        <img src={picture} alt="" width="960" height="540" />
        <h1 className="plate">{name}</h1>
      </div>
      <p className="lead">{lead}</p>
      <dl className="rules">
        {rules.map(([what, why]) => <div key={what + why}><dt>{what}</dt><dd>{why}</dd></div>)}
      </dl>
      {children}
    </section>
  );
}
