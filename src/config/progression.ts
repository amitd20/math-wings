// Difficulty progression. All values are easy to tune.
//
// Gate spacing is derived, not fixed:
//   time between gates = FEEDBACK_MS + reading time
// The reading time is also the time a gate needs to travel from the right edge
// to the avatar, so speed and reading time are two views of the same number.
// Reading time = BASE_READ_MS / speedFactor, never below the mode's minReadTimeMs.

import type { ModeConfig } from './modes';

/** How long the "7 + 5 = 12" feedback is shown before the next equation appears. */
export const FEEDBACK_MS = 800;

/** Reading time at stage 0 (≈ 4.3s between gates with feedback). */
export const BASE_READ_MS = 3500;

/** Correct answers per stage. */
export const CORRECT_PER_STAGE = 5;

/** Speed multiplier reached at stage 1. */
export const STAGE1_SPEEDUP = 1.15;

/** Additional multiplier for every stage after 1. */
export const LATER_STAGE_SPEEDUP = 1.1;

/** Number of correct answers after which gates have 3 lanes. */
export const THREE_LANES_AFTER = 10;

export interface StageInfo {
  stage: number;
  lanes: 2 | 3;
  speedFactor: number;
  readTimeMs: number;
}

function rawSpeedFactor(stage: number): number {
  if (stage <= 0) return 1;
  return STAGE1_SPEEDUP * Math.pow(LATER_STAGE_SPEEDUP, stage - 1);
}

/** Highest stage whose speed still respects the mode's minimum reading time. */
export function maxStageFor(mode: ModeConfig): number {
  // The first stage whose reading time hits the minimum is the last one (clamped to the minimum).
  let s = 0;
  while (BASE_READ_MS / rawSpeedFactor(s) > mode.minReadTimeMs && s < 50) s++;
  return s;
}

export function stageFor(correct: number, mode: ModeConfig): StageInfo {
  const stage = Math.min(Math.floor(correct / CORRECT_PER_STAGE), maxStageFor(mode));
  const lanes: 2 | 3 = correct >= THREE_LANES_AFTER ? 3 : 2;
  const readTimeMs = Math.max(mode.minReadTimeMs, BASE_READ_MS / rawSpeedFactor(stage));
  return { stage, lanes, speedFactor: BASE_READ_MS / readTimeMs, readTimeMs };
}
