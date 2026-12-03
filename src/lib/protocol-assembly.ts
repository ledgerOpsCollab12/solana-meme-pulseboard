export const PROTOCOLS: [string, string][] = [
  ["pump.fun", "pump.fun"], ["PumpSwap", "pump.fun"], ["Raydium", "raydium.io"], ["Raydium LaunchLab", "raydium.io"],
  ["FluxBeam", "fluxbeam.xyz"], ["HeavenDEX", "heaven.xyz"], ["Meteora DLMM", "meteora.ag"], ["Meteora DYN2", "meteora.ag"],
  ["Meteora DYN", "meteora.ag"], ["Meteora DBC", "meteora.ag"], ["Moonit", "moon.it"], ["Orca", "orca.so"],
];

export function getProtocolAssembly(top: number, viewport: number, reducedMotion = false) {
  if (reducedMotion) return 1;
  const progress = Math.min(1, Math.max(0, (viewport * .95 - top) / Math.max(1, viewport * .35)));
  return progress * progress * (3 - 2 * progress);
}

const ROAD_LANES = [-1.7, 1.7, -1.25, 1.25, -.85, .85, -.45, .45, -1.55, 1.55, -1, 1] as const;
const smoothstep = (start: number, end: number, value: number) => {
  const progress = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return progress * progress * (3 - 2 * progress);
};

/** Equal depth phases and alternating lanes keep every pair of road logos separated. */
export function getRoadProtocolMarks(time: number, width: number, height: number) {
  return PROTOCOLS.map((_, index) => {
    const depth = .09 + ((time * .045 + index * (.91 / PROTOCOLS.length)) % .91);
    const perspective = depth * depth;
    const entrance = smoothstep(.09, .38, depth);
    const exit = 1 - smoothstep(.94, 1, depth);
    const baseSize = (12 + perspective * 44) * 1.6;
    return {
      depth,
      x: width * .5 + (ROAD_LANES[index] ?? 0) * width * .64 * perspective,
      y: height * .55 + perspective * height * .65,
      // Marks enter as miniatures and grow continuously instead of popping in at full size.
      size: baseSize * (.12 + .88 * entrance),
      opacity: entrance * exit,
    };
  });
}
