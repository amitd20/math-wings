// Game modes. Tune multipliers and reading times here.

export type ModeId = 'add10' | 'add20' | 'mul5' | 'mul10';
export type Operator = '+' | '×';

export interface ModeConfig {
  id: ModeId;
  op: Operator;
  aMin: number;
  aMax: number;
  bMin: number;
  bMax: number;
  answerMin: number;
  answerMax: number;
  /** Score per correct answer. */
  multiplier: number;
  /** Difficulty stars shown on the mode card (1–4). */
  stars: number;
  /** Lower bound for the time a child gets to read an equation before the gate reaches them. */
  minReadTimeMs: number;
  /** Example equation shown on the mode card. */
  example: string;
}

export const MODES: Record<ModeId, ModeConfig> = {
  add10: {
    id: 'add10', op: '+', aMin: 0, aMax: 10, bMin: 0, bMax: 10,
    answerMin: 0, answerMax: 20, multiplier: 1, stars: 1, minReadTimeMs: 2000, example: '4 + 3',
  },
  add20: {
    id: 'add20', op: '+', aMin: 0, aMax: 20, bMin: 0, bMax: 10,
    answerMin: 0, answerMax: 30, multiplier: 2, stars: 2, minReadTimeMs: 2200, example: '14 + 7',
  },
  mul5: {
    id: 'mul5', op: '×', aMin: 1, aMax: 5, bMin: 1, bMax: 5,
    answerMin: 1, answerMax: 25, multiplier: 3, stars: 3, minReadTimeMs: 2400, example: '3 × 4',
  },
  mul10: {
    id: 'mul10', op: '×', aMin: 1, aMax: 10, bMin: 1, bMax: 10,
    answerMin: 1, answerMax: 100, multiplier: 4, stars: 4, minReadTimeMs: 2800, example: '7 × 8',
  },
};

export const MODE_IDS: ModeId[] = ['add10', 'add20', 'mul5', 'mul10'];

export function isModeId(v: unknown): v is ModeId {
  return typeof v === 'string' && (MODE_IDS as string[]).includes(v);
}
