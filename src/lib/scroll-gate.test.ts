import { describe, expect, it } from "vitest";
import { getNextJourneyStage, isFreshWheel, isGateReleased, isJourneyEntry, isNewScrollGesture } from "./scroll-gate";

describe("scroll gate", () => {
  it("holds while the reaching gesture's momentum keeps arriving", () => {
    expect(isGateReleased(2000, 0, 1900, false)).toBe(false);
  });
  it("holds while the finger is still on the screen", () => {
    expect(isGateReleased(5000, 0, 0, true)).toBe(false);
  });
  it("holds for the minimum time even without input", () => {
    expect(isGateReleased(300, 0, 0, false)).toBe(false);
  });
  it("releases once the gesture has ended so a new scroll can pass", () => {
    expect(isGateReleased(1000, 0, 700, false)).toBe(true);
  });
});

describe("deliberate continuation", () => {
  it("does not release during the gesture that reached the stage", () => {
    expect(isNewScrollGesture(1100, 1000, 1000)).toBe(false);
  });
  it("releases on the first input of a new gesture after a quiet pause", () => {
    expect(isNewScrollGesture(1300, 1000, 1000)).toBe(true);
  });
});

describe("shared four-stage progression", () => {
  it("stops a strong downward gesture on the next slide", () => {
    expect(getNextJourneyStage(3, 0)).toBe(1);
  });
  it("stops a strong upward gesture on the previous slide", () => {
    expect(getNextJourneyStage(0, 3)).toBe(2);
  });
  it("keeps the current slide when the threshold has not changed", () => {
    expect(getNextJourneyStage(2, 2)).toBe(2);
  });
  it("does not repeat the entry hold for sub-pixel centering on mobile", () => {
    expect(isJourneyEntry(-0.2, 1800)).toBe(false);
    expect(isJourneyEntry(-20, 0)).toBe(true);
  });
});

describe("mouse wheel", () => {
  it("treats an equal-sized wheel notch as a new scroll", () => {
    expect(isFreshWheel(100, 100)).toBe(true);
  });
  it("treats decaying trackpad momentum as the same gesture", () => {
    expect(isFreshWheel(40, 60)).toBe(false);
  });
  it("ignores tiny momentum tails", () => {
    expect(isFreshWheel(5, 2)).toBe(false);
  });
});
