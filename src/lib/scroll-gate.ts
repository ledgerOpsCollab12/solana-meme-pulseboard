/** Minimum time a stage holds the page after it is reached. */
export const GATE_MIN_HOLD_MS = 450;
/** Quiet time without wheel/touch input that ends the current gesture. */
export const GATE_QUIET_MS = 220;

/**
 * A gate releases only once the gesture that reached the stage has ended, so a strong swipe
 * or trackpad momentum can never carry past it: the visitor has to scroll again.
 */
export function isGateReleased(now: number, lockedAt: number, lastInput: number, touching: boolean) {
  if (touching) return false;
  return now - lockedAt >= GATE_MIN_HOLD_MS && now - lastInput >= GATE_QUIET_MS;
}

export function createScrollGate() {
  let target: number | null = null;
  let lockedAt = 0;
  let lastInput = 0;
  let touching = false;
  let pausedUntil = 0;
  // A new gesture after a quiet pause releases the gate before it counts as input.
  const input = () => {
    const now = performance.now();
    if (target !== null && isGateReleased(now, lockedAt, lastInput, touching)) target = null;
    lastInput = now;
  };
  const touchStart = () => { input(); touching = true; };
  const touchEnd = () => { touching = false; input(); };
  const onScroll = () => {
    if (target === null) return;
    const now = performance.now();
    if (now < pausedUntil || isGateReleased(now, lockedAt, lastInput, touching)) { target = null; return; }
    if (Math.abs(window.scrollY - target) > 1) window.scrollTo({ top: target, behavior: "instant" });
  };
  window.addEventListener("wheel", input, { passive: true });
  window.addEventListener("touchstart", touchStart, { passive: true });
  window.addEventListener("touchmove", input, { passive: true });
  window.addEventListener("touchend", touchEnd, { passive: true });
  window.addEventListener("touchcancel", touchEnd, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  return {
    hold(top: number) {
      if (performance.now() < pausedUntil) return;
      target = Math.round(top); lockedAt = performance.now();
      if (Math.abs(window.scrollY - target) > 1) window.scrollTo({ top: target, behavior: "instant" });
    },
    /** Lets programmatic (button) scrolling pass without being held. */
    pause(ms: number) { pausedUntil = performance.now() + ms; target = null; },
    destroy() {
      window.removeEventListener("wheel", input);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", input);
      window.removeEventListener("touchend", touchEnd);
      window.removeEventListener("touchcancel", touchEnd);
      window.removeEventListener("scroll", onScroll);
    },
  };
}
