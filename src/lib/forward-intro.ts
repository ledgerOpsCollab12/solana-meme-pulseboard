import { getIntroProgress } from "./intro-progress";

/** Short hold before the reveal starts and a short hold at full size before release. */
export const INTRO_START_HOLD = 0.15;
export const INTRO_END_HOLD = 0.2;
/** Scrolling back up shows the title again once the visitor is in the top 30% of the scene. */
export const INTRO_RETURN_TITLE = 0.3;

/**
 * Forward scroll plays the reveal. Upward scroll never animates in reverse: it snaps to the
 * opening title near the top and to the final presentation everywhere else.
 */
export function getForwardIntroProgress(scroll: number, distance: number, previous = 0, previousScroll = scroll) {
  const safeDistance = Math.max(1, distance);
  const span = 1 - INTRO_START_HOLD - INTRO_END_HOLD;
  const raw = Math.min(1, Math.max(0, (scroll / safeDistance - INTRO_START_HOLD) / span));
  const returning = scroll < previousScroll - 1;
  const target = returning ? (scroll <= safeDistance * INTRO_RETURN_TITLE ? 0 : previous > 0 ? 1 : 0) : Math.max(previous, raw);
  return getIntroProgress(target * safeDistance, safeDistance);
}
