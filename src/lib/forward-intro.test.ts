import { describe, expect, it } from "vitest";
import { createIntroScrollState, stepIntroScroll, type IntroScrollState } from "./forward-intro";

const D = 1000;
const VH = 400;
/** Runs a sequence of scroll positions and returns the last step. */
function run(positions: number[], start: IntroScrollState = createIntroScrollState(positions[0])) {
  let state = start;
  let step = stepIntroScroll(state, positions[0] ?? 0, D, VH);
  for (const scroll of positions) { step = stepIntroScroll(state, scroll, D, VH); state = step.state; }
  return step;
}

describe("opening scroll presentation, downward", () => {
  it("keeps the title still during the first 15% of scroll", () => {
    expect(run([0, 140]).view.progress).toBe(0);
  });
  it("reveals after the start hold", () => {
    expect(run([0, 475]).view.progress).toBeCloseTo(0.5);
  });
  it("holds the full view for the final 20% only", () => {
    expect(run([0, 700]).view.progress).toBeLessThan(1);
    expect(run([0, 800]).view.progress).toBe(1);
  });
});

describe("returning upward through the opening", () => {
  it("does not replay the reveal in reverse: it starts from the final presentation", () => {
    const step = run([0, 1000, 990]);
    expect(step.view.progress).toBe(1);
    expect(step.returning).toBe(true);
  });
  it("slides one-to-one with the scroll: 100px up moves a quarter of a 400px viewport", () => {
    expect(run([0, 1000, 900]).pan).toBeCloseTo(0.25);
  });
  it("restores the opening title after exactly one viewport of upward scroll", () => {
    const step = run([0, 1000, 800, 600]);
    expect(step.arrived).toBe(true);
    expect(step.view).toMatchObject({ progress: 0, titleOpacity: 1, shell: 0 });
  });
  it("starts the return where the sticky scene releases when coming from further down", () => {
    expect(run([0, 1000, 1800, 1500]).pan).toBe(0);
    expect(run([0, 1000, 1800, 900]).pan).toBeCloseTo(0.25);
  });
  it("scrolling back down mid-return simply slides the presentation back into place", () => {
    const step = run([0, 1000, 800, 1000]);
    expect(step.pan).toBe(0);
    expect(step.view.progress).toBe(1);
  });
  it("after landing on the title, scrolling down plays the reveal again from that point", () => {
    const landed = run([0, 1000, 800, 600]).state;
    expect(run([600, 640], landed).view.progress).toBe(0);
    expect(run([600, 900], landed).view.progress).toBeGreaterThan(0);
  });
});
