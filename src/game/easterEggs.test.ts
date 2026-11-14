import { describe, expect, it } from 'vitest';
import type { Equation } from '../math/equations';
import { easterEggPhrase } from './easterEggs';

const eq = (a: number, op: '+' | '×', b: number): Equation => ({
  a, b, op, answer: op === '+' ? a + b : a * b, key: `${a}${op}${b}`,
});

describe('easter egg phrases', () => {
  it('says "six seven" when the question has 6 and 7, in either order', () => {
    expect(easterEggPhrase(eq(6, '+', 7))).toBe('six seven!');
    expect(easterEggPhrase(eq(7, '+', 6))).toBe('six seven!');
    expect(easterEggPhrase(eq(6, '×', 7))).toBe('six seven!');
    expect(easterEggPhrase(eq(7, '×', 6))).toBe('six seven!');
  });

  it('says "six seven" when the answer is 67', () => {
    expect(easterEggPhrase({ a: 60, b: 7, op: '+', answer: 67, key: '60+7' })).toBe('six seven!');
  });

  it('says "twenty" when the answer is 20', () => {
    expect(easterEggPhrase(eq(10, '+', 10))).toBe('twenty!');
    expect(easterEggPhrase(eq(4, '×', 5))).toBe('twenty!');
    expect(easterEggPhrase(eq(13, '+', 7))).toBe('twenty!');
  });

  it('stays quiet otherwise', () => {
    expect(easterEggPhrase(eq(6, '+', 6))).toBeNull();
    expect(easterEggPhrase(eq(7, '+', 7))).toBeNull();
    expect(easterEggPhrase(eq(6, '×', 8))).toBeNull();
    expect(easterEggPhrase(eq(9, '+', 10))).toBeNull();
  });
});
