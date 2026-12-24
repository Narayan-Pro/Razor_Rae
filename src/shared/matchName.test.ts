import { describe, expect, it } from "vitest";
import { matchAny, matchName } from "./matchName";

const cases: [typed: string, answer: string, verdict: string][] = [
  // Full names, surnames, first names and initials
  ["Virat Kohli", "Virat Kohli", "right"],
  ["  kohli ", "Virat Kohli", "right"],
  ["virat", "Virat Kohli", "right"],
  ["V. Kohli", "Virat Kohli", "right"],
  ["de villiers", "AB de Villiers", "right"],
  ["ab devilliers", "AB de Villiers", "right"],
  ["rahul", "KL Rahul", "right"],
  // Short forms
  ["sky", "Suryakumar Yadav", "right"],
  ["kkr", "Kolkata Knight Riders", "right"],
  ["RCB", "Royal Challengers Bengaluru", "right"],
  ["Suryavanshi", "Vaibhav Sooryavanshi", "right"],
  // Small spelling mistakes
  ["kholi", "Virat Kohli", "right"],
  ["bumra", "Jasprit Bumrah", "right"],
  ["malinge", "Lasith Malinga", "right"],
  ["yuzvendra chahel", "Yuzvendra Chahal", "right"],
  ["kris gale", "Chris Gayle", "right"],
  ["suryawanshi", "Vaibhav Sooryavanshi", "right"],
  ["ruturaj gaykwad", "Ruturaj Gaikwad", "right"],
  ["gaikwaad", "Ruturaj Gaikwad", "right"],
  ["butler", "Jos Buttler", "right"],
  ["wiliamson", "Kane Williamson", "right"],
  ["rajastan", "Rajasthan Royals", "right"],
  ["culcutta", "Kolkata Knight Riders", "right"],
  ["knight rider", "Kolkata Knight Riders", "right"],
  ["prasid krishna", "Prasidh Krishna", "right"],
  ["bhuvneswar", "Bhuvneshwar Kumar", "right"],
  ["starc", "Mitchell Starc", "right"],
  ["stark", "Mitchell Starc", "right"],
  // Different people, even when the names are close
  ["mohammad shami", "Mohammed Shami", "right"],
  ["mike hussey", "Michael Hussey", "right"],
  ["aj tye", "Andrew Tye", "right"],
  ["rahul sharma", "Rohit Sharma", "wrong"],
  ["david warne", "David Warner", "wrong"],
  ["david miller", "David Warner", "wrong"],
  ["dwayne smith", "Dwayne Bravo", "wrong"],
  ["warne", "David Warner", "wrong"],
  ["sunrisers", "Deccan Chargers", "wrong"],
  ["gujarat lions", "Gujarat Titans", "wrong"],
  ["shane marsh", "Shane Watson", "wrong"],
  ["kevin pietersen", "Kieron Pollard", "wrong"],
  ["mandeep singh", "Sandeep Sharma", "wrong"],
  ["mohit sharma", "Rohit Sharma", "wrong"],
  ["krunal pandya", "Hardik Pandya", "wrong"],
  ["shaun marsh", "Mitchell Marsh", "wrong"],
  ["warner", "Virat Kohli", "wrong"],
  ["mumbai", "Chennai Super Kings", "wrong"],
  ["kings", "Chennai Super Kings", "wrong"],
  // Shared names need more, whether or not they fit the answer
  ["sharma", "Rohit Sharma", "unclear"],
  ["sharma", "Virat Kohli", "unclear"],
  ["pandya", "Hardik Pandya", "unclear"],
  ["rana", "Suresh Raina", "unclear"],
  // Numbers must be exact
  ["973", "973", "right"],
  ["972", "973", "wrong"],
];

describe("matchName", () => {
  it.each(cases)("%s for %s is %s", (typed, answer, verdict) => {
    expect(matchName(typed, answer)).toBe(verdict);
  });

  it("accepts any of several right answers", () => {
    expect(matchAny("maxwell", ["David Warner", "Glenn Maxwell"])).toBe("right");
    expect(matchAny("gayle", ["David Warner", "Glenn Maxwell"])).toBe("wrong");
  });
});
