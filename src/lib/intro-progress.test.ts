import { describe, expect, it } from "vitest";
import { getIntroProgress } from "./intro-progress";

describe("holographic intro progression", () => {
  it("starts with only the title and keeps reveal stages closed", () => {
    expect(getIntroProgress(0, 800)).toMatchObject({ titleOpacity: 1, shell: 0, content: 0, facts: 0 });
  });
  it("reveals the shell before video content and metrics", () => {
    const stage = getIntroProgress(240, 800);
    expect(stage.shell).toBeGreaterThan(0);
    expect(stage.content).toBeGreaterThan(0);
    expect(stage.facts).toBe(0);
  });
  it("diffuses the title while the product appears behind it in the same stage", () => {
    const stage = getIntroProgress(280, 800);
    expect(stage.titleOpacity).toBeGreaterThan(0);
    expect(stage.titleOpacity).toBeLessThan(1);
    expect(stage.titleBlur).toBeGreaterThan(0);
    expect(stage.content).toBeGreaterThan(0);
    expect(stage.productBlur).toBeGreaterThan(0);
    expect(getIntroProgress(800, 800).productBlur).toBe(0);
  });
  it("finishes with the title hidden and all product stages visible", () => {
    expect(getIntroProgress(800, 800)).toMatchObject({ titleOpacity: 0, shell: 1, content: 1, facts: 1, cta: 1 });
  });
  it("clamps overscroll and handles zero distance without invalid values", () => {
    expect(getIntroProgress(-100, 800).progress).toBe(0);
    expect(getIntroProgress(1000, 0).progress).toBe(1);
  });
  it("keeps the optical handoff visible over a longer scroll journey", () => {
    const stage = getIntroProgress(400, 1449);
    expect(stage.titleOpacity).toBeGreaterThan(0.4);
    expect(stage.content).toBeGreaterThan(0);
    expect(stage.content).toBeLessThan(0.1);
    expect(stage.cta).toBeLessThan(0.25);
    expect(getIntroProgress(1200, 1449)).toMatchObject({ titleOpacity: 0, content: 1, productBlur: 0 });
  });
  it("settles the phone CTA with the product and keeps it fixed through the remaining scroll", () => {
    const arrival = getIntroProgress(416, 800);
    expect(arrival.mobileCta).toBe(1);
    expect(arrival.cta).toBeLessThan(1);
    expect(getIntroProgress(600, 800).mobileCta).toBe(1);
    expect(getIntroProgress(800, 800).mobileCta).toBe(1);
  });
});