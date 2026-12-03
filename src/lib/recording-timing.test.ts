import { describe, expect, it } from "vitest";
import timing from "./recording-timing.json";

const videos = Object.entries(timing) as [string, (typeof timing)["hero"] | (typeof timing)["filter"]][];

describe("narrated video timing", () => {
  it("keeps every text on screen until its voice line has finished, plus reading time", () => {
    for (const [, video] of videos) for (const cue of video.cues) expect(cue.captionEnd - cue.end).toBeGreaterThanOrEqual(0.5);
  });
  it("never overlaps two voice lines", () => {
    for (const [, video] of videos) video.cues.slice(1).forEach((cue, i) => expect(cue.start).toBeGreaterThan(video.cues[i]!.end));
  });
  it("plays the voice at natural speed in the main, bot and alerts videos", () => {
    for (const name of ["hero", "bot", "alerts"] as const) for (const cue of timing[name].cues) expect(cue.tempo).toBe(1);
  });
  it("ends each video after its last voice line finishes", () => {
    for (const [, video] of videos) expect(video.duration).toBeGreaterThan(video.cues.at(-1)!.end + 1);
  });
});
