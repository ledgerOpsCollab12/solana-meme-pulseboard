import { describe, expect, it } from "vitest";
import { decideStep, isFreshWheel, isNewGesture, normalizeWheel, STEP_LOCK_MS } from "./stage-scroll";

const stops = { offsets: [1000, 1300, 1600, 1900], end: 2100 };

describe("one stop per gesture", () => {
  it("a strong swipe on slide 1 only moves to slide 2", () => {
    expect(decideStep(1000, 900, stops, false, false)).toEqual({ action: "step", target: 1300, stage: 1 });
  });
  it("momentum of the gesture that reached a slide is absorbed", () => {
    expect(decideStep(1300, 120, stops, true, false)).toEqual({ action: "block" });
  });
  it("input during the glide is absorbed", () => {
    expect(decideStep(1150, 120, stops, false, true)).toEqual({ action: "block" });
  });
  it("from slide 3 to 4 even a strong swipe stops on slide 4", () => {
    expect(decideStep(1600, 2000, stops, false, false)).toEqual({ action: "step", target: 1900, stage: 3 });
  });
  it("on slide 4 the same gesture cannot leave the section", () => {
    expect(decideStep(1900, 200, stops, true, false)).toEqual({ action: "block" });
  });
  it("on slide 4 a new gesture scrolls on to the next section", () => {
    expect(decideStep(1900, 120, stops, false, false)).toEqual({ action: "native" });
  });
  it("a continuously spinning wheel keeps slide 4 until the hold has passed", () => {
    expect(decideStep(1900, 100, stops, false, false, false)).toEqual({ action: "block" });
  });
  it("scrolling up on slide 1 with a new gesture leaves upward", () => {
    expect(decideStep(1000, -120, stops, false, false)).toEqual({ action: "native" });
  });
  it("scrolling up steps back one slide", () => {
    expect(decideStep(1600, -500, stops, false, false)).toEqual({ action: "step", target: 1300, stage: 1 });
  });
});

describe("entering a section", () => {
  it("a strong swipe from the previous section stops on the first slide", () => {
    expect(decideStep(900, 800, stops, true, false)).toEqual({ action: "step", target: 1000, stage: 0 });
  });
  it("returning from below stops on the last slide", () => {
    expect(decideStep(2200, -300, stops, true, false)).toEqual({ action: "step", target: 1900, stage: 3 });
  });
  it("far away input is native", () => {
    expect(decideStep(200, 100, stops, false, false)).toEqual({ action: "native" });
  });
});

describe("gesture detection", () => {
  it("a clear pause ends the gesture", () => {
    expect(isNewGesture(1000, 550, 10, 40, 0)).toBe(true);
  });
  it("a new swipe after a short pause, stronger than the tail, is a new gesture", () => {
    expect(isNewGesture(1000, 800, 12, 2, 0)).toBe(true);
  });
  it("a brief hiccup inside decaying momentum is not a new swipe", () => {
    expect(isNewGesture(1250, 1000, 20, 30, 0)).toBe(false);
  });
  it("decaying trackpad momentum stays the same gesture", () => {
    expect(isNewGesture(2000, 1990, 40, 60, 0)).toBe(false);
  });
  it("an equal mouse notch after the step lock is a new gesture", () => {
    expect(isNewGesture(STEP_LOCK_MS + 10, STEP_LOCK_MS - 60, 100, 100, 0)).toBe(true);
  });
  it("an equal mouse notch right after a step is not", () => {
    expect(isNewGesture(300, 240, 100, 100, 0)).toBe(false);
  });
  it("tiny tails are never fresh", () => {
    expect(isFreshWheel(10, 4)).toBe(false);
  });
  it("line-based wheels are converted to pixels", () => {
    expect(normalizeWheel(3, 1)).toBe(48);
  });
});
