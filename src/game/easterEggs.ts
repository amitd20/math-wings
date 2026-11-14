import type { Equation } from '../math/equations';

export type EasterEgg = 'sixSeven' | 'twenty';

/**
 * Fun reactions after the avatar passes a gate.
 * - The answer is 67, or the question uses both 6 and 7 → "six seven!" + the avatar giggles
 * - The answer is 20 → "twenty!"
 * Returns null when nothing special should happen.
 */
export function easterEgg(eq: Equation): EasterEgg | null {
  const sixSeven = (eq.a === 6 && eq.b === 7) || (eq.a === 7 && eq.b === 6);
  if (eq.answer === 67 || sixSeven) return 'sixSeven';
  if (eq.answer === 20) return 'twenty';
  return null;
}

/** How many times the avatar giggles after "six seven". */
export const GIGGLE_COUNT = 4;
