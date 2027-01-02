// Which lists are in which level. The newer lists say it themselves.
import { LEVELS, type LevelId } from "../../wall/levels";
import approved from "./conditions.json";
import type { Condition } from "./engine";
import more from "./more.json";

const LEVEL: Record<string, LevelId> = {
  "ipl-runs-5000": "easy",
  "ipl-wickets-150": "easy",
  "ipl-sixes-200": "easy",
  "ipl-hundreds-3": "easy",
  "ipl-matches-200": "easy",
  "odi-runs-10000": "easy",
  "tests-100": "insane",
  "ipl-trophies-3": "insane",
  "ipl-and-t20-world-cup": "insane",
  "ipl-and-odi-world-cup": "insane",
  "ipl-bbl-world-cup": "insane",
};
const all: (Condition & { level: string })[] = [...approved.map((list) => ({ ...list, level: LEVEL[list.id] ?? "medium" })), ...more];
export const LISTS = Object.fromEntries(LEVELS.map(({ id }) => [id, all.filter(({ level }) => level === id)])) as unknown as Record<LevelId, Condition[]>;
