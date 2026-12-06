/**
 * One shared stepper for the pinned four-stage sections (problems and tools).
 *
 * Instead of letting the page scroll and then snapping it back (which visibly shakes), wheel and
 * touch input inside a pinned section is taken over: each gesture glides once to the next stop
 * with the same animation in every section, and its remaining momentum is absorbed. A fresh
 * gesture on the last (or first) stop scrolls the page natively out of the section.
 */

/** Quiet time without wheel input that ends a gesture. */
export const GESTURE_QUIET_MS = 180;
/** Minimum time after a step before an equal mouse-wheel notch may start another step. */
export const STEP_LOCK_MS = 560;
/** Under a continuously spinning mouse wheel, the first/last stop holds at least this long before releasing. */
export const EXIT_LOCK_MS = 950;
/** Duration of every stop-to-stop glide, shared by both sections. */
export const STEP_DURATION_MS = 620;
/** Finger travel that turns a touch into a step. */
export const TOUCH_STEP_PX = 28;
const EDGE = 2;

export type Stops = { offsets: number[]; end: number };
export type StepDecision = { action: "native" } | { action: "block" } | { action: "step"; target: number; stage: number };

export function normalizeWheel(deltaY: number, deltaMode: number) {
  return deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 800 : deltaY;
}

/**
 * Trackpad momentum only decays, while a mouse wheel sends equal-sized notches with no quiet gap.
 * A notch that is not weaker than the previous one (and not a tiny tail) is a deliberate scroll.
 */
export function isFreshWheel(delta: number, previousDelta: number) {
  const size = Math.abs(delta);
  return size >= 30 && size >= Math.abs(previousDelta);
}

export function isNewGesture(now: number, lastInput: number, delta: number, previousDelta: number, lastStep: number) {
  const gap = now - lastInput;
  // A short hiccup inside decaying momentum is not a new swipe; a longer pause always is.
  if (gap >= GESTURE_QUIET_MS * 2.2) return true;
  if (gap >= GESTURE_QUIET_MS && Math.abs(delta) >= Math.abs(previousDelta)) return true;
  return now - lastStep >= STEP_LOCK_MS && isFreshWheel(delta, previousDelta);
}

/** Decides what one wheel/touch movement does at the current scroll position. */
export function decideStep(scroll: number, delta: number, stops: Stops, consumed: boolean, animating: boolean, canLeave = true): StepDecision {
  const { offsets, end } = stops;
  const first = offsets[0];
  const last = offsets[offsets.length - 1];
  if (first === undefined || last === undefined || delta === 0) return { action: "native" };
  const inside = scroll >= first - EDGE && scroll <= end + EDGE;
  if (!inside) {
    // Arriving from above or below stops on the nearest stop, however strong the gesture.
    if (delta > 0 && scroll < first - EDGE && scroll + delta >= first - EDGE) return { action: "step", target: first, stage: 0 };
    if (delta < 0 && scroll > end + EDGE && scroll + delta <= end + EDGE) return { action: "step", target: last, stage: offsets.length - 1 };
    return { action: "native" };
  }
  if (animating || consumed) return { action: "block" };
  if (delta > 0) {
    const stage = offsets.findIndex((offset) => offset > scroll + EDGE);
    if (stage === -1) return canLeave ? { action: "native" } : { action: "block" };
    return { action: "step", target: offsets[stage] ?? last, stage };
  }
  let stage = -1;
  offsets.forEach((offset, index) => { if (offset < scroll - EDGE) stage = index; });
  // Above the last stop but still pinned, an upward gesture returns to the last stop first.
  if (stage === -1) return canLeave ? { action: "native" } : { action: "block" };
  return { action: "step", target: offsets[stage] ?? first, stage };
}

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Section = { stops: () => Stops | null };

function createStageScroller() {
  const sections = new Set<Section>();
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let lastInput = -Infinity;
  let lastDelta = 0;
  let lastStep = -Infinity;
  let consumed = false;
  let quietStart = true;
  let frame = 0;
  let animatingUntil = 0;
  let touch: { y: number; mode: "pending" | "native" | "blocked" } | null = null;
  let touchEndedAt = -Infinity;
  let touchStepped = false;
  let glideTarget = 0;
  let pendingTarget: number | null = null;
  let lastScroll = window.scrollY;

  const animating = () => performance.now() < animatingUntil;
  const glide = (target: number) => {
    cancelAnimationFrame(frame);
    const from = window.scrollY;
    const top = Math.max(0, Math.round(target));
    glideTarget = top;
    const started = performance.now();
    animatingUntil = started + STEP_DURATION_MS;
    lastStep = started;
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / STEP_DURATION_MS);
      window.scrollTo({ top: from + (top - from) * easeInOutCubic(t), behavior: "instant" });
      if (t < 1) frame = requestAnimationFrame(tick);
      else { frame = 0; animatingUntil = 0; }
    };
    frame = requestAnimationFrame(tick);
  };
  const decide = (delta: number): StepDecision => {
    const scroll = window.scrollY;
    for (const section of sections) {
      const stops = section.stops();
      if (!stops) continue;
      const canLeave = quietStart || performance.now() - lastStep >= EXIT_LOCK_MS;
      const decision = decideStep(scroll, delta, stops, consumed, animating(), canLeave);
      if (decision.action !== "native") return decision;
    }
    return { action: "native" };
  };
  const apply = (decision: StepDecision, event: Event) => {
    if (decision.action === "native") return;
    if (event.cancelable) event.preventDefault();
    if (decision.action === "step") { consumed = true; glide(decision.target); }
  };

  const wheel = (event: WheelEvent) => {
    if (motion.matches || event.ctrlKey || sections.size === 0) return;
    const delta = normalizeWheel(event.deltaY, event.deltaMode);
    if (Math.abs(delta) < Math.abs(event.deltaX)) return;
    // The OS event time keeps gesture timing correct even if the page was briefly busy.
    const now = event.timeStamp || performance.now();
    touchStepped = false;
    if (isNewGesture(now, lastInput, delta, lastDelta, lastStep) && !animating()) { consumed = false; quietStart = now - lastInput >= GESTURE_QUIET_MS; }
    lastInput = now; lastDelta = delta;
    // While a glide runs, every wheel event belongs to it; restarting it would crawl.
    if (animating()) { if (event.cancelable) event.preventDefault(); return; }
    apply(decide(delta), event);
  };
  const touchStart = (event: TouchEvent) => {
    const point = event.touches[0];
    if (!point || event.touches.length > 1) { touch = null; return; }
    touch = { y: point.clientY, mode: "pending" };
    touchStepped = false; pendingTarget = null;
    consumed = false; quietStart = true;
  };
  const touchMove = (event: TouchEvent) => {
    if (motion.matches || !touch) return;
    const point = event.touches[0];
    if (!point) return;
    const dy = touch.y - point.clientY;
    // A native drag is tracked by the scroll listener, which settles it on release.
    if (touch.mode === "native") return;
    if (touch.mode === "blocked" || animating()) { if (event.cancelable) event.preventDefault(); return; }
    if (Math.abs(dy) < 6) return;
    const decision = decide(Math.sign(dy) * Math.max(Math.abs(dy), 1));
    if (decision.action === "native") { touch.mode = "native"; return; }
    if (event.cancelable) event.preventDefault();
    if (decision.action === "step" && Math.abs(dy) >= TOUCH_STEP_PX) { touch.mode = "blocked"; consumed = true; glide(decision.target); }
  };
  const touchEnd = () => {
    touchStepped = touch?.mode === "blocked";
    touch = null; touchEndedAt = performance.now();
    if (pendingTarget !== null) { glide(pendingTarget); pendingTarget = null; }
  };
  let suppressUntil = 0;
  // Links and buttons scroll programmatically (anchors, tabs): let them pass through sections.
  const click = () => { suppressUntil = performance.now() + 1600; };
  const crossing = (previous: number, now: number) => {
    for (const section of sections) {
      const stops = section.stops();
      const first = stops?.offsets[0];
      const last = stops?.offsets[stops.offsets.length - 1];
      if (!stops || first === undefined || last === undefined) continue;
      if (previous < first - 2 && now >= first - 2) return first;
      if (previous > stops.end + 2 && now <= stops.end + 2) return last;
    }
    return null;
  };
  // Movement the stepper could not intercept (finger drags, touch flicks, keys, smooth wheels)
  // still stops on a section's first or last stop when it crosses into the section.
  const scroll = () => {
    const now = window.scrollY;
    const previous = lastScroll;
    lastScroll = now;
    if (motion.matches || animating() || performance.now() < suppressUntil || sections.size === 0) return;
    if (touch) {
      if (pendingTarget === null) { const target = crossing(previous, now); if (target !== null) { pendingTarget = target; touch.mode = "blocked"; consumed = true; } }
      return;
    }
    // A fling after a swipe that already stepped must not carry the page past that stop.
    if (touchStepped && performance.now() - touchEndedAt < 2500) { if (Math.abs(now - glideTarget) > 2) window.scrollTo({ top: glideTarget, behavior: "instant" }); return; }
    const target = crossing(previous, now);
    if (target !== null) { consumed = true; touchStepped = performance.now() - touchEndedAt < 2500; glide(target); }
  };
  window.addEventListener("wheel", wheel, { passive: false });
  window.addEventListener("touchstart", touchStart, { passive: true });
  window.addEventListener("touchmove", touchMove, { passive: false });
  window.addEventListener("touchend", touchEnd, { passive: true });
  window.addEventListener("touchcancel", touchEnd, { passive: true });
  window.addEventListener("scroll", scroll, { passive: true });
  window.addEventListener("click", click, { capture: true, passive: true });

  return {
    sections,
    /** Button navigation uses the same glide as gestures. */
    glideTo(target: number) {
      if (motion.matches) window.scrollTo({ top: target, behavior: "instant" });
      else glide(target);
    },
    destroy() {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("touchend", touchEnd);
      window.removeEventListener("touchcancel", touchEnd);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("click", click, { capture: true });
    },
  };
}

let shared: ReturnType<typeof createStageScroller> | null = null;

/** Registers a pinned section's stops; returns a glide helper and an unregister function. */
export function registerStageSection(stops: () => Stops | null) {
  shared ??= createStageScroller();
  const scroller = shared;
  const section: Section = { stops };
  scroller.sections.add(section);
  return {
    glideTo: (target: number) => scroller.glideTo(target),
    unregister() {
      scroller.sections.delete(section);
      if (scroller.sections.size === 0) { scroller.destroy(); if (shared === scroller) shared = null; }
    },
  };
}
