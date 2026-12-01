import { describe, expect, it } from "vitest";
import { getBillboardOffset, getBillboardStage } from "./billboard-progress";

describe("four scroll-led problem billboards", () => {
  it("shows each card in order over 78% of the scroll", () => {
    expect([0, 260, 520, 780, 1000].map(s => getBillboardStage(s, 1000))).toEqual([0, 1, 2, 3, 3]);
  });
  it("holds the last slide for the final 22% before release", () => {
    expect(getBillboardStage(779, 1000)).toBe(2);
    expect(getBillboardStage(780, 1000)).toBe(3);
  });
  it("jumps to each stage", () => {
    expect([0, 1, 2, 3].map(n => getBillboardStage(getBillboardOffset(n, 1000), 1000))).toEqual([0, 1, 2, 3]);
  });
});
