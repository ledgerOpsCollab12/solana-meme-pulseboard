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

/**
 * Trackpad momentum only decays, while a mouse wheel sends equal-sized notches with no quiet gap.
 * A wheel event that is not weaker than the previous one (and not a tiny tail) is a fresh,
 * deliberate scroll, so after the minimum hold it may pass the gate.
 */
export function isFreshWheel(delta: number, previousDelta: number) {
  const size = Math.abs(delta);
  return size >= 30 && size >= Math.abs(previousDelta);
}

/** A deliberate gesture after a quiet pause must pass without another extra wheel notch. */
export function isNewScrollGesture(now: number, lockedAt: number, lastInput: number) {
  return now - lockedAt >= 120 && now - lastInput >= GATE_QUIET_MS;
}

/** A strong gesture advances one stage; it cannot skip directly across several slides. */
export function getNextJourneyStage(stage: number, previous: number) {
  if (previous < 0 || stage === previous) return stage;
  return previous + Math.sign(stage - previous);
}

/** Sub-pixel centering at stage zero is arrival, not another entry from the prior section. */
export function isJourneyEntry(previousScroll: number | null, scroll: number) {
  return previousScroll !== null && previousScroll < -2 && scroll >= 0;
}

export function createScrollGate() {
  let target: number | null = null;
  let lockedAt = 0;
  let lastInput = 0;
  let lastDelta = 0;
  let touching = false;
  let pausedUntil = 0;
  const release = (now: number, fresh = false) => {
    if (target === null) return;
    if (isGateReleased(now, lockedAt, lastInput, touching) || isNewScrollGesture(now, lockedAt, lastInput) || (fresh && !touching && now - lockedAt >= GATE_MIN_HOLD_MS)) target = null;
  };
  // A new gesture after a quiet pause releases the gate before it counts as input.
  const input = () => { const now = performance.now(); release(now); lastInput = now; };
  const wheel = (event: WheelEvent) => {
    const now = performance.now();
    release(now, isFreshWheel(event.deltaY, lastDelta));
    lastDelta = event.deltaY; lastInput = now;
  };
  const touchStart = () => { input(); touching = true; };
  const touchEnd = () => { touching = false; input(); };
  const onScroll = () => {
    if (target === null) return;
    const now = performance.now();
    if (now < pausedUntil || isGateReleased(now, lockedAt, lastInput, touching)) { target = null; return; }
    if (Math.abs(window.scrollY - target) > 1) window.scrollTo({ top: target, behavior: "instant" });
  };
  window.addEventListener("wheel", wheel, { passive: true });
  window.addEventListener("touchstart", touchStart, { passive: true });
  window.addEventListener("touchmove", input, { passive: true });
  window.addEventListener("touchend", touchEnd, { passive: true });
  window.addEventListener("touchcancel", touchEnd, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  return {
    hold(top: number) {
      if (performance.now() < pausedUntil) return;
      target = Math.round(top); lockedAt = performance.now(); lastDelta = 0;
      if (Math.abs(window.scrollY - target) > 1) window.scrollTo({ top: target, behavior: "instant" });
    },
    /** Lets programmatic (button) scrolling pass without being held. */
    pause(ms: number) { pausedUntil = performance.now() + ms; target = null; },
    destroy() {
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", input);
      window.removeEventListener("touchend", touchEnd);
      window.removeEventListener("touchcancel", touchEnd);
      window.removeEventListener("scroll", onScroll);
    },
  };
}
