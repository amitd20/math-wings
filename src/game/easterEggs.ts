import type { Equation } from '../math/equations';

/**
 * Fun spoken phrases after the avatar passes a gate.
 * - The answer is 67, or the question uses both 6 and 7 → "six seven!"
 * - The answer is 20 → "twenty!"
 * Returns null when nothing should be said.
 */
export function easterEggPhrase(eq: Equation): string | null {
  const sixSeven = (eq.a === 6 && eq.b === 7) || (eq.a === 7 && eq.b === 6);
  if (eq.answer === 67 || sixSeven) return 'six seven!';
  if (eq.answer === 20) return 'twenty!';
  return null;
}
