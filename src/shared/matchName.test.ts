import { describe, expect, it } from "vitest";
import { matchName } from "./matchName";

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
  // Different people, even when the names are close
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

  it("uses the extra forms given with a question", () => {
    expect(matchName("universe boss", "Chris Gayle", ["Universe Boss"])).toBe("right");
  });
});
