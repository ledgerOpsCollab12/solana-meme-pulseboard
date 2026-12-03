import { describe, expect, it } from "vitest";
import { getProtocolAssembly, getRoadProtocolMarks } from "./protocol-assembly";

describe("road icons join the protocol strip on arrival", () => {
  it("keeps icons on the road before the strip enters view", () => {
    expect(getProtocolAssembly(1000, 800)).toBe(0);
  });
  it("moves icons toward the strip while scrolling into it", () => {
    expect(getProtocolAssembly(620, 800)).toBeCloseTo(.5);
  });
  it("finishes assembly before starting the horizontal animation", () => {
    expect(getProtocolAssembly(480, 800)).toBe(1);
  });
  it("shows the assembled strip without movement when motion is reduced", () => {
    expect(getProtocolAssembly(1000, 800, true)).toBe(1);
  });
});

describe("road protocol marks", () => {
  it("enters each logo as a transparent miniature and grows it smoothly", () => {
    const widths = [0, 2, 4, 6.4].map((time) => getRoadProtocolMarks(time, 393, 761)[0]!);
    expect(widths[0]!.opacity).toBe(0);
    expect(widths[0]!.size).toBeLessThan(4);
    for (let index = 1; index < widths.length; index++) {
      expect(widths[index]!.opacity).toBeGreaterThan(widths[index - 1]!.opacity);
      expect(widths[index]!.size).toBeGreaterThan(widths[index - 1]!.size);
    }
  });

  it("keeps visible logo boxes separated on phone, tablet and desktop roads", () => {
    for (const [width, height] of [[320, 640], [393, 761], [768, 1024], [1440, 900]] as const) {
      for (let sample = 0; sample <= 300; sample++) {
        const marks = getRoadProtocolMarks(sample / 10, width, height).filter((mark) => mark.opacity >= .08);
        for (let first = 0; first < marks.length; first++) {
          for (let second = first + 1; second < marks.length; second++) {
            const a = marks[first]!;
            const b = marks[second]!;
            const overlapX = Math.abs(a.x - b.x) < (a.size + b.size) * .42;
            const overlapY = Math.abs(a.y - b.y) < (a.size + b.size) * .42;
            expect(overlapX && overlapY, `logos ${first}/${second} overlap at ${width}px, t=${sample / 10}`).toBe(false);
          }
        }
      }
    }
  });
});