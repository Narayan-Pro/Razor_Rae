// The end of the story: Rae accuses somebody in front of the buyer, and the evidence decides how it turns out.
// Kept apart from the screen so it can be tested.
import type { SuspectId } from "./interview";
import type { ClueId } from "./plot";

/** Change these numbers to change the balance. A wrong pick costs evidence, and never ends the story. */
export const FINALE = {
  who: { points: 6, cost: 2, least: 2 },
  claim: { points: 3, cost: 1, least: 1 },
  winner: { points: 3, cost: 1, least: 1 },
  /** The share of all the evidence that makes a solid case, and a strong one. */
  solid: 0.4,
  strong: 0.7,
};

/** The owner says three things that are not true, one after another. */
export const DENIALS = ["rich", "sold", "one"] as const;
export type Denial = (typeof DENIALS)[number];
/** The parts that can earn evidence. */
export const TESTS = ["who", ...DENIALS, "winner"] as const;
export type Test = (typeof TESTS)[number];
export const STEPS = ["buyer", ...TESTS, "over"] as const;
export type Step = (typeof STEPS)[number];

export const GUILTY: SuspectId = "owner";

/** What Rae can hold up: a clue, something the owner admitted, or the stolen cup itself. */
export type EndProof = ClueId | "debts" | "sale" | "copy";
/** The first proof that Rae has is offered, beside up to three notes that do not prove it. Any that could seem to must be left out. */
export const DENIED: Record<Denial, { proofs: EndProof[]; others: EndProof[] }> = {
  rich: { proofs: ["bills", "debts"], others: ["mould", "script", "keys", "balls", "ice", "book"] },
  sold: { proofs: ["ledger", "brochure", "machine", "sale"], others: ["bills", "script", "straw", "keys", "ice", "balls", "book"] },
  one: { proofs: ["mould", "copy"], others: ["bills", "machine", "straw", "script", "keys", "ice", "book"] },
};

export interface Finale {
  step: Step;
  /** What was picked by mistake in this step. */
  misses: string[];
  points: Partial<Record<Test, number>>;
}

export const newFinale = (): Finale => ({ step: "buyer", misses: [], points: {} });

const rule = (test: Test) => (test === "who" || test === "winner" ? FINALE[test] : FINALE.claim);
export const isTest = (step: Step): step is Test => (TESTS as readonly string[]).includes(step);
export const isDenial = (step: Step): step is Denial => (DENIALS as readonly string[]).includes(step);

/** The most evidence the last scene can add. */
export const FINALE_MOST = TESTS.reduce((sum, test) => sum + rule(test).points, 0);
export const finalePoints = (finale: Finale | null): number => TESTS.reduce((sum, test) => sum + (finale?.points[test] ?? 0), 0);

export function stepWorth({ step, misses }: Finale): number {
  if (!isTest(step)) return 0;
  const { points, cost, least } = rule(step);
  return Math.max(least, points - misses.length * cost);
}

const after = (step: Step): Step => STEPS[Math.min(STEPS.indexOf(step) + 1, STEPS.length - 1)]!;

/** Goes on without earning anything: from the buyer, or past something that Rae never found the proof of. */
export const goOn = (finale: Finale): Finale => (finale.step === "over" ? finale : { ...finale, step: after(finale.step), misses: [] });

export function pick(finale: Finale, choice: string, right: boolean): Finale {
  const { step, misses, points } = finale;
  if (!isTest(step) || misses.includes(choice)) return finale;
  return right ? { step: after(step), misses: [], points: { ...points, [step]: stepWorth(finale) } } : { ...finale, misses: [...misses, choice] };
}

/** What Rae can hold up against a denial. */
export function proofsFor(denial: Denial, has: readonly EndProof[]): { id: EndProof; proves: boolean }[] {
  const { proofs, others } = DENIED[denial];
  const proof = proofs.find((id) => has.includes(id));
  if (!proof) return [];
  return [{ id: proof, proves: true }, ...others.filter((id) => has.includes(id)).slice(0, 3).map((id) => ({ id, proves: false }))].sort((a, b) => a.id.localeCompare(b.id));
}

export type Ending = "weak" | "solid" | "strong";
export const endingFor = (evidence: number, most: number): Ending => (evidence >= most * FINALE.strong ? "strong" : evidence >= most * FINALE.solid ? "solid" : "weak");
/** How much more evidence would change the ending, or null for the best one. */
export function untilBetter(evidence: number, most: number): number | null {
  const ending = endingFor(evidence, most);
  return ending === "strong" ? null : Math.ceil(most * (ending === "weak" ? FINALE.solid : FINALE.strong)) - evidence;
}

/** Reads the last scene from a saved game, or gives nothing if it is missing or damaged. */
export function readFinale(saved: Partial<Finale> | null | undefined): Finale | null {
  if (!saved || !STEPS.includes(saved.step!)) return null;
  const points: Finale["points"] = {};
  for (const test of TESTS) {
    const value = saved.points?.[test];
    if (Number.isInteger(value) && value! >= 0 && value! <= rule(test).points) points[test] = value!;
  }
  return { step: saved.step!, misses: Array.isArray(saved.misses) ? saved.misses.map(String) : [], points };
}
