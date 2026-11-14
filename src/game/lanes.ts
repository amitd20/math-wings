// Pure lane-judging helpers (the 60% rule).

const EPS = 1e-9;

/** Fraction (0..1) of the hitbox height [top, bottom] inside each of `laneCount` equal lanes of [0, areaH]. */
export function laneOverlaps(top: number, bottom: number, laneCount: number, areaH: number): number[] {
  const h = bottom - top;
  const laneH = areaH / laneCount;
  const out: number[] = [];
  for (let i = 0; i < laneCount; i++) {
    const l0 = i * laneH;
    const l1 = (i + 1) * laneH;
    const overlap = Math.max(0, Math.min(bottom, l1) - Math.max(top, l0));
    out.push(h > 0 ? overlap / h : 0);
  }
  return out;
}

/**
 * Returns the index of the lane holding at least `threshold` of the hitbox height,
 * or null when the avatar straddles a divider (no lane reaches the threshold).
 */
export function judgeLane(top: number, bottom: number, laneCount: number, areaH: number, threshold = 0.6): number | null {
  const overlaps = laneOverlaps(top, bottom, laneCount, areaH);
  for (let i = 0; i < overlaps.length; i++) {
    if (overlaps[i] >= threshold - EPS) return i;
  }
  return null;
}
