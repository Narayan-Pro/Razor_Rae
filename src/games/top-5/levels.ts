// Which records are in which level.
import type { LevelId } from "../../wall/levels";
import approved from "./headings.json";
import type { Heading } from "./engine";

const EASY = [
  /^ipl-(runs|wickets)$/,
  /^ipl-runs-(chennai|mumbai|royal|kolkata)/,
  /^ipl-wickets-(chennai|mumbai)/,
  /^(test|odi|t20i)-(runs|wickets)-india$/,
  /^(test|odi)-(runs|wickets)$/,
  /^(odi|t20)-wc-runs$/,
];
const INSANE = [
  /-(bangladesh|afghanistan)$/,
  /^t20i-wickets/,
  /^t20i-runs-(pakistan|sri-lanka|west-indies|south-africa)/,
  /^(test|odi)-wickets-(west-indies|new-zealand|sri-lanka|england)/,
  /^test-runs-(pakistan|west-indies|new-zealand)/,
  /^ipl-wickets-(punjab|lucknow|delhi)/,
  /^t20-wc-wickets$/,
];
const fits = (id: string, some: RegExp[]) => some.some((one) => one.test(id));

export const levelOf = (id: string): LevelId => (fits(id, EASY) ? "easy" : fits(id, INSANE) ? "insane" : "medium");
const inLevel = (level: LevelId): Heading[] => approved.filter(({ id }) => levelOf(id) === level);
export const HEADINGS: Record<LevelId, Heading[]> = { easy: inLevel("easy"), medium: inLevel("medium"), insane: inLevel("insane") };
