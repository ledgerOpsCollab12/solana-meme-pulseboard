export const BRAND_TAGLINES = [
  "every solana trade",
  "every top wallet",
  "proven on-chain",
] as const;

export const BRAND_TAGLINE_INTERVAL_MS = 2000;

export function brandTaglineIndexAt(elapsedMs: number) {
  const step = Math.floor(Math.max(0, elapsedMs) / BRAND_TAGLINE_INTERVAL_MS);
  return step % BRAND_TAGLINES.length;
}
