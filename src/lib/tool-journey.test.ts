import { describe, expect, it } from "vitest";
import { getToolJourneyPhase, getToolPhaseOffset, WALLET_TOOLS } from "./tool-journey";

describe("four-tool journey", () => {
  it("contains four tools", () => {
    expect(WALLET_TOOLS.map(tool => tool.n)).toEqual(["01", "02", "03", "04"]);
  });
  it("moves through all four tools in the first 78% of scroll", () => {
    expect([0, 260, 520, 780, 1000].map(s => getToolJourneyPhase(s, 1000))).toEqual([0, 1, 2, 3, 3]);
  });
  it("holds the fourth tool for the last 22% before release", () => {
    expect(getToolJourneyPhase(779, 1000)).toBe(2);
    expect(getToolPhaseOffset(3, 1000)).toBe(781);
  });
  it("returns each phase when jumping", () => {
    expect([3, 2, 1, 0].map(p => getToolJourneyPhase(getToolPhaseOffset(p, 1000), 1000))).toEqual([3, 2, 1, 0]);
  });
});
