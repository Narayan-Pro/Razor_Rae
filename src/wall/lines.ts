// Everything the commentator says in the quick games, by the name of the recording in voice/.
import conditions from "../games/name-them-all/conditions.json";
import headings from "../games/top-5/headings.json";
import questions from "../games/quiz/questions.json";
import { cards, listLine, NUMBERS, statName, tellLine, total, type Card, type NumbersId } from "../games/museum/higher";
import { ORDER_STATS, orderStat, pool, statLine, totalLine } from "../games/museum/order";
import type { GameId } from "./games";

/** What each game is about, on the wall before it starts. */
export const LEADS: Record<GameId, string> = {
  "higher-or-lower": "Two players, one stat. Does the new one have more, or fewer?",
  "arrange-in-order": "Five players and one stat. Put them in order, fewest first.",
  "one-minute-quiz": "Type as many answers as you can before the clock runs out. A surname is usually enough.",
  "top-5": "Name the five players at the top of one record, in any order. You have three wickets.",
  "name-them-all": "One condition, and no clock. Name every player who fits. A surname is usually enough.",
};

/** What a round of Today's five asks for. */
export const DAY_LEADS: Record<GameId, string> = {
  "higher-or-lower": "Five calls. A point for each one you get right.",
  "arrange-in-order": "Five players, fewest first. One try, so take your time.",
  "one-minute-quiz": "Five questions in one minute. A point for each one.",
  "top-5": "Name the top five. A point for each one, and three wickets.",
  "name-them-all": "Name any five who fit. A point for each one, and three wickets.",
};

const SAID = {
  "yes-0": "That’s out of the park!",
  "yes-1": "Right you are.",
  "yes-2": "Lovely shot.",
  "yes-3": "Yes! Right off the middle.",
  "no-0": "No. That’s hit the stumps.",
  "no-1": "Edged, and caught behind.",
  "no-2": "That one went straight past the bat.",
  "end-best": "Your best yet. What an innings!",
  "end-all": "You got every one. Take a bow!",
  "end-good": "Good innings. Well played.",
  "end-poor": "Hard luck. Have another go.",
  "order-again": "Not quite. You have one more try.",
  "day-start": "Today’s five. Five short games, and everybody gets the same ones.",
  "day-done": "That’s all five. Come back tomorrow for the next lot.",
};
export type SaidId = keyof typeof SAID;
export const said = (id: SaidId): string => SAID[id];

export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const askLine = ({ name }: Pick<Card, "name">) => `ask-${slug(name)}`;
export const nameLine = (name: string) => `name-${slug(name)}`;
export const questionLine = (id: string) => `question-${id}`;
export const headingLine = (id: string) => `top-${id}`;
export const conditionLine = (id: string) => `all-${id}`;

/** Every line, for art/voices/list.mjs to record. */
export function allLines(): Record<string, string> {
  const all: Record<string, string> = { ...SAID };
  for (const [id, text] of Object.entries(LEADS)) all[`lead-${id}`] = text;
  for (const [id, text] of Object.entries(DAY_LEADS)) all[`day-${id}`] = text;
  for (const topic of Object.keys(NUMBERS) as NumbersId[]) {
    for (const stat of NUMBERS[topic]) {
      all[listLine(stat)] = `Most ${statName(stat)}.`;
      for (const card of cards(stat)) {
        all[askLine(card)] = `What about ${card.name}?`;
        all[tellLine(card)] = `${card.name}, ${total(card.value)}.`;
      }
    }
  }
  for (const stat of ORDER_STATS) {
    all[statLine(stat)] = `${orderStat(stat)}. Fewest first.`;
    for (const { name, value } of pool(stat)) {
      all[nameLine(name)] = `${name}.`;
      all[totalLine(stat, name)] = `${name}, ${total(value)}.`;
    }
  }
  for (const { id, text } of questions) all[questionLine(id)] = text;
  for (const { id, stat, scope } of headings) all[headingLine(id)] = `${stat} ${scope}.`;
  for (const { id, text } of conditions) all[conditionLine(id)] = `${text}.`;
  return all;
}
