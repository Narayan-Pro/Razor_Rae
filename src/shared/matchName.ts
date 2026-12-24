// Decides whether a typed name means the right answer. Players type fast, so this
// accepts surnames, short forms and small spelling mistakes.
import surnames from "./surnames.json";

/** "unclear" means the name fits several players, so the game should ask for more. */
export type Verdict = "right" | "wrong" | "unclear";

/** Other ways to write an answer. Add a line here when players type a form that is not accepted. */
const ALSO: Record<string, string[]> = {
  "AB de Villiers": ["ABD", "AB"],
  "Bhuvneshwar Kumar": ["Bhuvi"],
  "Dinesh Karthik": ["DK"],
  "KL Rahul": ["KL"],
  "MS Dhoni": ["MSD", "Mahi", "Mahendra Singh Dhoni"],
  "R Ashwin": ["Ravichandran Ashwin", "Ravi Ashwin"],
  "Suryakumar Yadav": ["SKY", "Surya"],
  "Vaibhav Sooryavanshi": ["Vaibhav Suryavanshi", "Suryavanshi"],
  "Varun Chakaravarthy": ["Varun Chakravarthy", "Chakravarthy", "CV Varun"],
  "Chennai Super Kings": ["CSK", "Chennai"],
  "Deccan Chargers": ["DC", "Deccan", "Hyderabad"],
  "Delhi Capitals": ["DC", "Delhi", "Delhi Daredevils", "DD"],
  "Delhi Daredevils": ["DD", "Delhi", "Delhi Capitals", "DC"],
  "Gujarat Lions": ["GL"],
  "Gujarat Titans": ["GT", "Gujarat"],
  "Kings XI Punjab": ["KXIP", "Punjab", "Punjab Kings", "PBKS"],
  "Kochi Tuskers Kerala": ["KTK", "Kochi", "Kochi Tuskers"],
  "Kolkata Knight Riders": ["KKR", "Kolkata"],
  "Lucknow Super Giants": ["LSG", "Lucknow"],
  "Mumbai Indians": ["MI", "Mumbai"],
  "Pune Warriors": ["PWI", "Pune", "Pune Warriors India"],
  "Punjab Kings": ["PBKS", "Punjab", "Kings XI Punjab", "KXIP"],
  "Rajasthan Royals": ["RR", "Rajasthan"],
  "Rising Pune Supergiant": ["RPS", "Pune", "Rising Pune Supergiants"],
  "Royal Challengers Bengaluru": ["RCB", "Bangalore", "Bengaluru", "Royal Challengers Bangalore"],
  "Sunrisers Hyderabad": ["SRH", "Hyderabad"],
};

const TEAM_WORDS = /\b(kings|capitals|daredevils|lions|titans|tuskers|riders|giants|indians|warriors|royals|supergiant|challengers|sunrisers|chargers)\b/;

/** Names that fit several well-known players. On their own they are not enough. */
const SHARED = new Set(
  ("ahmed chahar hussey iyer khan kumar marsh morkel ojha pandey pandya patel pathan rahman rana reddy roy " +
    "sharma singh smith thakur tiwary yadav " +
    "amit chris david mitchell mohammad mohammed ravi ryan sandeep shane shreyas").split(" "),
);

const KNOWN = new Set(surnames);

export function plain(text: string): string {
  return text
    .normalize("NFD")
    .toLowerCase()
    .replace(/[\u0300-\u036f'’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Counts the letters to add, remove, change or swap to turn one word into the other. */
export function distance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) rows[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(rows[i - 1]![j]! + 1, rows[i]![j - 1]! + 1, rows[i - 1]![j - 1]! + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, rows[i - 2]![j - 2]! + 1);
      }
      rows[i]![j] = best;
    }
  }
  return rows[a.length]![b.length]!;
}

function sameOrTypo(typed: string, target: string): boolean {
  const a = typed.replaceAll(" ", "");
  const b = target.replaceAll(" ", "");
  if (a === b) return true;
  // A real surname is an answer, not a typo: Rana is not a misspelt Raina.
  // The first letter must match, so Mohit is not a misspelt Rohit.
  if (/\d/.test(b) || KNOWN.has(typed) || a[0] !== b[0]) return false;
  const allowed = b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0;
  return distance(a, b) <= allowed;
}

/** The part of a name after the first word, so "de Villiers" stays whole. */
function splitName(name: string): { first: string; last: string } {
  const [first = "", ...rest] = name.split(" ");
  return { first, last: rest.join(" ") };
}

export function matchName(typedText: string, answer: string, accept: readonly string[] = []): Verdict {
  const typed = plain(typedText);
  const full = plain(answer);
  const whole = [full, ...(ALSO[answer] ?? []).map(plain), ...accept.map(plain)];

  if (whole.some((name) => typed.replaceAll(" ", "") === name.replaceAll(" ", ""))) return "right";
  // Say "unclear" whatever the answer is, so the message gives nothing away.
  if (SHARED.has(typed)) return "unclear";
  if (whole.some((name) => sameOrTypo(typed, name))) return "right";
  if (/\d/.test(full) || TEAM_WORDS.test(full)) return "wrong";

  const { first, last } = splitName(full);
  if (last && sameOrTypo(typed, last)) return "right";
  if (first.length >= 3 && sameOrTypo(typed, first)) return "right";
  // An initial with the surname, such as "V Kohli".
  const parts = splitName(typed);
  if (last && parts.first === first[0] && sameOrTypo(parts.last, last)) return "right";
  return "wrong";
}
