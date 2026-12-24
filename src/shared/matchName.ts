// Decides whether a typed name means the right answer. Players type fast, so this
// accepts surnames, short forms and small spelling mistakes.
import surnames from "./surnames.json";

/** "unclear" means the name fits several players, so the game should ask for more. */
export type Verdict = "right" | "wrong" | "unclear";

/** Other ways to write an answer. Add a line here when players type a form that is not accepted. */
const ALSO: Record<string, string[]> = {
  "AB de Villiers": ["ABD", "AB"],
  "Andrew Tye": ["AJ Tye"],
  "Bhuvneshwar Kumar": ["Bhuvi"],
  "Dinesh Karthik": ["DK"],
  "Kevin Pietersen": ["Kevin Peterson", "Peterson", "Petersen", "KP"],
  "Adam Gilchrist": ["Gilly"],
  "Harbhajan Singh": ["Bhaji"],
  "Muttiah Muralitharan": ["Murali", "Muralidharan"],
  "Mitchell Marsh": ["Mitch Marsh"],
  "Mitchell Starc": ["Mitch Starc"],
  "Virender Sehwag": ["Viru"],
  "VVS Laxman": ["Lakshman"],
  "Sourav Ganguly": ["Dada", "Saurav Ganguly"],
  "Viv Richards": ["Vivian Richards", "Sir Viv Richards"],
  "Alec Stewart": ["Alex Stewart"],
  "Graeme Smith": ["Graham Smith"],
  "Inzamam-ul-Haq": ["Inzi", "Inzy"],
  "Ian Botham": ["Beefy"],
  "Michael Atherton": ["Mike Atherton"],
  "Phil Salt": ["Philip Salt"],
  "Rasikh Salam": ["Rasikh Dar", "Rasikh Salam Dar"],
  "Steve Smith": ["Steven Smith"],
  "Geoffrey Boycott": ["Geoff Boycott"],
  "KL Rahul": ["KL", "Lokesh Rahul"],
  "Michael Hussey": ["Mike Hussey"],
  "MS Dhoni": ["MSD", "Mahi", "Mahendra Singh Dhoni"],
  "R Ashwin": ["Ravichandran Ashwin", "Ravi Ashwin"],
  "RP Singh": ["Rudra Pratap Singh"],
  "Sunil Narine": ["Narain"],
  "Suryakumar Yadav": ["SKY", "Surya"],
  "Vaibhav Sooryavanshi": ["Vaibhav Suryavanshi", "Suryavanshi"],
  "Varun Chakaravarthy": ["Varun Chakravarthy", "Chakravarthy", "CV Varun"],
  "Kumar Sangakkara": ["Sanga"],
  "Shakib Al Hasan": ["Shakib Hasan"],
  "Yuvraj Singh": ["Yuvi"],
  "Asghar Afghan": ["Asghar Stanikzai"],
  "Garry Sobers": ["Gary Sobers", "Garfield Sobers", "Sir Garry Sobers"],
  "Litton Das": ["Liton Das", "Liton"],
  Mahmudullah: ["Mahmudullah Riyad", "Riyad"],
  "Mehidy Hasan Miraz": ["Mehidy Hasan", "Mehedi Hasan Miraz", "Miraz"],
  "Mohammad Yousuf": ["Yousuf Youhana"],
  "Mujeeb Ur Rahman": ["Mujeeb Rahman"],
  "Richard Hadlee": ["Sir Richard Hadlee"],
  "Sai Sudharsan": ["B Sai Sudharsan"],
  "Shaheen Afridi": ["Shaheen Shah Afridi"],
  Australia: ["AUS", "Aussies"],
  England: ["ENG"],
  India: ["IND", "Bharat"],
  "New Zealand": ["NZ", "Kiwis"],
  Pakistan: ["PAK"],
  "South Africa": ["SA", "Proteas"],
  "Sri Lanka": ["SL", "Lanka"],
  "West Indies": ["WI", "Windies"],
  "Chennai Super Kings": ["Super Kings", "CSK", "Chennai"],
  "Deccan Chargers": ["Chargers", "DC", "Deccan", "Hyderabad"],
  "Delhi Capitals": ["Capitals", "DC", "Delhi", "Delhi Daredevils", "DD"],
  "Delhi Daredevils": ["Daredevils", "DD", "Delhi", "Delhi Capitals", "DC"],
  "Gujarat Lions": ["Lions", "GL"],
  "Gujarat Titans": ["Titans", "GT", "Gujarat"],
  "Kings XI Punjab": ["KXIP", "Punjab", "Punjab Kings", "PBKS"],
  "Kochi Tuskers Kerala": ["KTK", "Kochi", "Kochi Tuskers"],
  "Kolkata Knight Riders": ["Knight Riders", "Riders", "KKR", "Kolkata"],
  "Lucknow Super Giants": ["Super Giants", "Giants", "LSG", "Lucknow"],
  "Mumbai Indians": ["MI", "Mumbai"],
  "Pune Warriors": ["PWI", "Pune", "Pune Warriors India"],
  "Punjab Kings": ["PBKS", "Punjab", "Kings XI Punjab", "KXIP"],
  "Rajasthan Royals": ["Royals", "RR", "Rajasthan"],
  "Rising Pune Supergiant": ["RPS", "Pune", "Rising Pune Supergiants"],
  "Royal Challengers Bengaluru": ["Royal Challengers", "Challengers", "RCB", "Bangalore", "Bengaluru", "Royal Challengers Bangalore"],
  "Sunrisers Hyderabad": ["Sunrisers", "SRH", "Hyderabad"],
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

/** Writes sounds one way, so "Kris" and "Chris", or "Suryawanshi" and "Sooryavanshi", look the same. */
export function bySound(text: string): string {
  return text
    .replace(/ph/g, "f")
    .replace(/chr/g, "kr")
    .replace(/ck|c(?!h)|q/g, "k")
    .replace(/oo|ou/g, "u")
    .replace(/ee|y/g, "i")
    .replace(/w/g, "v")
    .replace(/z/g, "s")
    .replace(/(?<![sc])h(?!$)(?<=[bdgkt]h)|h$/g, "")
    .replace(/(.)\1+/g, "$1");
}

function closeWord(typed: string, target: string, isSurname = true): boolean {
  if (typed === target) return true;
  if (/\d/.test(target)) return false;
  const soundA = bySound(typed);
  const soundB = bySound(target);
  const length = Math.min(typed.length, target.length);
  if (length >= 4 && soundA === soundB) return true;
  // A real surname is an answer, not a typo: Warne is not a misspelt Warner.
  // The first sound must match, so Mohit is not a misspelt Rohit.
  if ((isSurname && KNOWN.has(typed)) || soundA[0] !== soundB[0]) return false;
  const allowed = length >= 7 ? 2 : length >= 4 ? 1 : 0;
  return Math.min(distance(typed, target), distance(soundA, soundB)) <= allowed;
}

function sameOrTypo(typed: string, target: string): boolean {
  const a = typed.split(" ");
  const b = target.split(" ");
  // Word by word, so that Rahul Sharma is not a misspelt Rohit Sharma.
  if (a.length === b.length) return a.every((word, i) => closeWord(word, b[i]!, i === a.length - 1));
  // Otherwise a space may be missing or extra, as in "ab devilliers".
  return closeWord(a.join(""), b.join(""));
}

/** The part of a name after the first word, so "de Villiers" stays whole. */
function splitName(name: string): { first: string; last: string } {
  const [first = "", ...rest] = name.split(" ");
  return { first, last: rest.join(" ") };
}

export function matchName(typedText: string, answer: string): Verdict {
  const typed = plain(typedText);
  const full = plain(answer);
  const whole = [full, ...(ALSO[answer] ?? []).map(plain)];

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

/** Checks a typed name against every right answer. */
export function matchAny(typed: string, answers: readonly string[]): Verdict {
  const verdicts = answers.map((answer) => matchName(typed, answer));
  if (verdicts.includes("right")) return "right";
  return verdicts.includes("unclear") ? "unclear" : "wrong";
}

/** The names on a list that fit what was typed. A name typed exactly beats its near misses, such as Shaheen and Shahid Afridi. */
export function findNames(typed: string, names: readonly string[]): { fits: string[]; unclear: boolean } {
  const exact = names.filter((name) => [name, ...(ALSO[name] ?? [])].some((form) => plain(form) === plain(typed)));
  if (exact.length > 0) return { fits: exact, unclear: false };
  const verdicts = names.map((name) => matchName(typed, name));
  return { fits: names.filter((_, i) => verdicts[i] === "right"), unclear: verdicts.includes("unclear") };
}
