export const OPENING_TITLE = "Track the most profitable wallets in memecoin trading.";

/** The page opens directly in its settled layout: no title-only hold or repositioning. */
export function getOpeningProgress(_elapsed: number, _reducedMotion = false) {
  return { letters: OPENING_TITLE.length, shift: 0, blur: 0, scene: 1, done: true };
}
