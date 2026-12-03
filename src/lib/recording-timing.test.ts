import { describe, expect, it } from "vitest";
import timing from "./recording-timing.json";

const videos = Object.values(timing);

describe("narrated video timing", () => {
  it("shows each text before its voice line starts and keeps it until the line ends", () => {
    for (const video of videos)
      for (const cue of video.cues) {
        expect(cue.captionStart).toBeLessThanOrEqual(cue.start + 0.05);
        expect(cue.captionEnd).toBeGreaterThanOrEqual(cue.end - 0.01);
      }
  });
  it("leaves no long blank gap between one text and the next", () => {
    for (const video of videos)
      video.cues.slice(1).forEach((cue, i) => expect(cue.captionStart - video.cues[i]!.captionEnd).toBeLessThan(0.8));
  });
  it("keeps one voice speed in every video", () => {
    for (const video of videos) for (const cue of video.cues) expect(cue.tempo).toBe(1);
  });
  it("never overlaps two voice lines", () => {
    for (const video of videos) video.cues.slice(1).forEach((cue, i) => expect(cue.start).toBeGreaterThanOrEqual(video.cues[i]!.end));
  });
});
