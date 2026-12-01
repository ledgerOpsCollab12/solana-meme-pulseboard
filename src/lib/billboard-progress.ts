/** Share of the scroll reserved on the last slide so it does not release instantly. */
export const BILLBOARD_END_HOLD = 0.15;

export function getBillboardStage(scroll: number, distance: number, count = 4) {
  const active = Math.max(1, distance) * (1 - BILLBOARD_END_HOLD);
  const progress = Math.min(1, Math.max(0, scroll / active));
  return Math.min(count - 1, Math.floor(progress * Math.max(1, count - 1)));
}

export function getBillboardOffset(stage: number, distance: number, count = 4) {
  return Math.max(1, distance) * (1 - BILLBOARD_END_HOLD) * stage / Math.max(1, count - 1) + 1;
}
