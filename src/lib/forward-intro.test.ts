import { describe, expect, it } from "vitest";
import { getForwardIntroProgress } from "./forward-intro";

describe("opening scroll presentation", () => {
  it("keeps the title still during the first 15% of scroll", () => {
    expect(getForwardIntroProgress(140, 1000).progress).toBe(0);
  });
  it("reveals after the start hold", () => {
    expect(getForwardIntroProgress(475, 1000).progress).toBeCloseTo(0.5);
  });
  it("holds the full view for the final 20% only", () => {
    expect([800, 900, 1000].map(s => getForwardIntroProgress(s, 1000).progress)).toEqual([1, 1, 1]);
    expect(getForwardIntroProgress(700, 1000).progress).toBeLessThan(1);
  });
  it("does not reverse when scrolling up mid-section: shows the final view", () => {
    expect(getForwardIntroProgress(400, 1000, 0.6, 450)).toMatchObject({ progress: 1, content: 1 });
  });
  it("returns to the opening title when scrolling back to the top", () => {
    expect(getForwardIntroProgress(100, 1000, 1, 160)).toMatchObject({ progress: 0, titleOpacity: 1 });
  });
});

describe("returning upward through the opening", () => {
  it("keeps the final presentation until the top 30% of the scene", () => {
    expect(getForwardIntroProgress(320, 1000, 1, 380).progress).toBe(1);
  });
  it("shows the title again inside the top 30% without replaying the reveal", () => {
    expect(getForwardIntroProgress(290, 1000, 1, 350)).toMatchObject({ progress: 0, titleOpacity: 1, shell: 0 });
  });
});
