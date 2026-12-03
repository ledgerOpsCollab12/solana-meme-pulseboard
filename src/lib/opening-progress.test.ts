import { describe, expect, it } from "vitest";
import { getOpeningProgress } from "./opening-progress";

describe("opening", () => {
  it("starts already settled, without a title-only hold", () => {
    expect(getOpeningProgress(0)).toMatchObject({ shift: 0, blur: 0, scene: 1, done: true });
  });
});
