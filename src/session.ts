// In-memory hand-off between the game and the results screen (not persisted).

import type { ModeId } from './config/modes';
import type { GameRecord } from './data/schema';

export interface LastResult {
  record: GameRecord;
  mode: ModeId;
  newBest: boolean;
  newRewards: string[];
}

let lastResult: LastResult | null = null;

export function setLastResult(r: LastResult): void {
  lastResult = r;
}

export function getLastResult(): LastResult | null {
  return lastResult;
}
