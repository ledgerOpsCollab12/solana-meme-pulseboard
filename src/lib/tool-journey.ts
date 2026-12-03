export const WALLET_TOOLS = [
  { n: "01", label: "Quality filters", lines: ["Filter for", "consistency.", "Not just profit."] },
  { n: "02", label: "Real-time alerts", lines: ["See your", "tracked wallets", "move. Live."] },
  { n: "03", label: "Token understanding", lines: ["Find tokens", "profitable", "wallets hold."] },
  { n: "04", label: "Bot & human behavior", lines: ["Know if you’re", "following a", "bot or human."] },
] as const;

/** Share of the scroll held on the fourth tool before releasing into the next section. */
export const TOOL_END_HOLD = 0.22;

/** Three scroll transitions, then a short hold on the fourth tool. */
export function getToolJourneyPhase(scroll: number, distance: number) {
  const progress = Math.max(0, Math.min(1, scroll / (Math.max(1, distance) * (1 - TOOL_END_HOLD))));
  return Math.min(3, Math.floor(progress * 3));
}

export function getToolPhaseOffset(phase: number, distance: number) {
  return Math.max(0, Math.min(3, phase)) / 3 * Math.max(1, distance) * (1 - TOOL_END_HOLD) + 1;
}