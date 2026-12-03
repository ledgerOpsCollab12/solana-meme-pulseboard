import { describe, expect, it } from "vitest";
import { isGateReleased } from "./scroll-gate";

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
