export const OPENING_TITLE = "Track the most profitable wallets in memecoin trading.";

/** Title holds centred briefly, then settles into place in under one second. */
export const OPENING_HOLD = 600;
export const OPENING_MOVE = 750;

export function getOpeningProgress(elapsed: number, reducedMotion = false) {
  const clamp = (value: number) => Math.min(1, Math.max(0, value));
  const raw = reducedMotion ? 1 : clamp((elapsed - OPENING_HOLD) / OPENING_MOVE);
  const settle = 1 - Math.pow(1 - raw, 3);
  return {
    letters: OPENING_TITLE.length,
    shift: 22 * (1 - settle),
    blur: reducedMotion || raw === 1 ? 0 : Math.sin(raw * Math.PI) * 3,
    scene: settle,
    done: reducedMotion || elapsed >= OPENING_HOLD + OPENING_MOVE,
  };
}
