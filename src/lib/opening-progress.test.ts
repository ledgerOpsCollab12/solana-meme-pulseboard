import { describe, expect, it } from "vitest";
import { getOpeningProgress, OPENING_TITLE } from "./opening-progress";

describe("centred title opening", () => {
  it("starts centred with the full title", () => {
    expect(getOpeningProgress(0)).toMatchObject({ letters: OPENING_TITLE.length, shift: 22, scene: 0 });
  });
  it("is moving shortly after the hold", () => {
    const stage = getOpeningProgress(900);
    expect(stage.shift).toBeGreaterThan(0);
    expect(stage.shift).toBeLessThan(22);
  });
  it("finishes the move in under one second of motion", () => {
    expect(getOpeningProgress(1350)).toMatchObject({ shift: 0, blur: 0, scene: 1, done: true });
  });
  it("skips movement for reduced motion", () => {
    expect(getOpeningProgress(0, true)).toMatchObject({ shift: 0, blur: 0, scene: 1, done: true });
  });
});
