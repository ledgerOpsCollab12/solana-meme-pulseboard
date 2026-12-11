import { describe, expect, it } from "vitest";
import { BRAND_TAGLINES, BRAND_TAGLINE_INTERVAL_MS, brandTaglineIndexAt } from "./brand-tagline";

describe("Rastroz opening taglines", () => {
  it("uses the three approved phrases in order", () => {
    expect(BRAND_TAGLINES).toEqual(["every solana trade", "every top wallet", "proven on-chain"]);
  });

  it("changes every two seconds and cycles back to the first phrase", () => {
    expect(BRAND_TAGLINE_INTERVAL_MS).toBe(2000);
    expect(brandTaglineIndexAt(0)).toBe(0);
    expect(brandTaglineIndexAt(1999)).toBe(0);
    expect(brandTaglineIndexAt(2000)).toBe(1);
    expect(brandTaglineIndexAt(4000)).toBe(2);
    expect(brandTaglineIndexAt(6000)).toBe(0);
    expect(brandTaglineIndexAt(8000)).toBe(1);
  });
});
