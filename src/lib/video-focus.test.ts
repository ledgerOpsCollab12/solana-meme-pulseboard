import { describe, expect, it } from "vitest";
import { getFocusedVideoTransform } from "./video-focus";

const desktop = { width: 1100, height: 500, aspect: 1.5, mobile: false, gap: 48 };

describe("first recording handoff framing", () => {
  it("shows the recording in the right-hand column before the handoff", () => {
    // Column starts at 440 + 48 = 488 and is 612 wide; the final framing is 750 wide, centred at 175.
    expect(getFocusedVideoTransform(desktop, 0)).toBe("translate(313px, 46px) scale(0.816)");
  });
  it("leaves the recording untouched at full focus", () => {
    expect(getFocusedVideoTransform(desktop, 1)).toBe("none");
  });
  it("on mobile slides the recording up from below the benefits without resizing when width-limited", () => {
    expect(getFocusedVideoTransform({ width: 350, height: 900, aspect: 1.5, mobile: true, gap: 0 }, 0)).toBe("translate(0px, 304px) scale(1)");
  });
});
