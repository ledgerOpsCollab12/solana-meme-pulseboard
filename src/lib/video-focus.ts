export type VideoFocusGeometry = {
  /** Size of the recording's stage (the interface box) in its final, full-width layout. */
  width: number;
  height: number;
  aspect: number;
  mobile: boolean;
  /** Desktop gap between the benefits column and the recording before the handoff. */
  gap: number;
};

/** Desktop benefits column share and mobile benefits block height before the handoff. */
export const FOCUS_COPY_SHARE = 0.4;
export const FOCUS_MOBILE_COPY = 304;

type Box = { x: number; y: number; w: number };

function framing(geometry: VideoFocusGeometry, focused: boolean): Box {
  const { width, height, aspect, mobile, gap } = geometry;
  if (mobile) {
    const offset = focused ? 0 : FOCUS_MOBILE_COPY;
    const w = Math.max(1, Math.min(width, Math.max(1, height - offset) * aspect));
    return { x: (width - w) / 2, y: offset, w };
  }
  const left = focused ? 0 : width * FOCUS_COPY_SHARE + gap;
  const column = Math.max(1, width - left);
  const w = Math.max(1, Math.min(column, height * aspect));
  return { x: left + (column - w) / 2, y: (height - w / aspect) / 2, w };
}

/**
 * The recording is laid out once at its focused (final) framing; before the handoff it is shown
 * in the right-hand column through a transform, so scrolling only changes compositor properties.
 */
export function getFocusedVideoTransform(geometry: VideoFocusGeometry, focus: number) {
  const f = Math.min(1, Math.max(0, focus));
  const from = framing(geometry, false);
  const to = framing(geometry, true);
  const rest = 1 - f;
  const scale = to.w > 0 ? (from.w / to.w) * rest + f : 1;
  const x = (from.x - to.x) * rest;
  const y = (from.y - to.y) * rest;
  const r = (value: number) => Math.round(value * 100) / 100;
  return f === 1 ? "none" : `translate(${r(x)}px, ${r(y)}px) scale(${Math.round(scale * 10000) / 10000})`;
}
