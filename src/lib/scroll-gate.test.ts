import { describe, expect, it } from "vitest";
import { isFreshWheel, isGateReleased } from "./scroll-gate";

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
