import { getIntroProgress } from "./intro-progress";

/** Short hold before the reveal starts and a short hold at full size before release. */
export const INTRO_START_HOLD = 0.15;
export const INTRO_END_HOLD = 0.2;

export type IntroScrollState = {
  /** Furthest reveal reached; the reveal never plays in reverse. */
  furthest: number;
  /** Scroll offset where the current forward reveal starts (0, or where an upward return landed). */
  origin: number;
  /** Scroll offset where an upward return began, or null when not returning. */
  returnFrom: number | null;
  previous: number;
};

export function createIntroScrollState(scroll = 0): IntroScrollState {
  return { furthest: 0, origin: 0, returnFrom: null, previous: scroll };
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Forward scroll plays the reveal. Scrolling up never replays it in reverse: the final
 * presentation slides down one-to-one with the scroll while the opening title slides in from
 * above, exactly like ordinary page scrolling. One viewport of upward scroll fully restores the
 * title; scrolling down from there plays the reveal again from that point.
 */
export function stepIntroScroll(state: IntroScrollState, scroll: number, distance: number, viewport: number) {
  const d = Math.max(1, distance);
  const vh = Math.max(1, viewport);
  const up = scroll < state.previous - 1;
  let { furthest, origin, returnFrom } = state;
  let arrived = false;
  let pan = 0;

  if (returnFrom === null && up && furthest > 0) {
    returnFrom = Math.min(d, Math.max(0, state.previous));
    furthest = 1;
  }
  if (returnFrom !== null) {
    if (scroll >= returnFrom) returnFrom = null;
    else {
      pan = clamp((returnFrom - scroll) / vh);
      if (pan >= 1 || scroll <= 0) {
        furthest = 0; origin = Math.max(0, scroll); returnFrom = null; pan = 0; arrived = true;
      }
    }
  }
  if (returnFrom === null) {
    if (furthest === 0) origin = Math.min(origin, Math.max(0, scroll));
    const span = Math.max(1, d - origin);
    const raw = clamp(((scroll - origin) / span - INTRO_START_HOLD) / (1 - INTRO_START_HOLD - INTRO_END_HOLD));
    furthest = Math.max(furthest, raw);
  }

  const view = getIntroProgress(furthest * d, d);
  const returning = returnFrom !== null;
  return {
    state: { furthest, origin, returnFrom, previous: scroll } satisfies IntroScrollState,
    view: returning ? { ...view, titleOpacity: 1 } : view,
    /** 0 = final presentation in place, 1 = opening title in place. */
    pan,
    returning,
    /** True on the step where an upward return lands back on the opening title. */
    arrived,
  };
}
