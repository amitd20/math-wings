import { describe, expect, it } from 'vitest';
import { MODES } from '../config/modes';
import type { Equation } from '../math/equations';
import { createRng } from '../math/rng';
import { easterEgg, GIGGLE_COUNT } from './easterEggs';
import { GameSim } from './sim';

const eq = (a: number, op: '+' | '×', b: number): Equation => ({
  a, b, op, answer: op === '+' ? a + b : a * b, key: `${a}${op}${b}`,
});

describe('easter eggs', () => {
  it('six seven when the question has 6 and 7, in either order', () => {
    expect(easterEgg(eq(6, '+', 7))).toBe('sixSeven');
    expect(easterEgg(eq(7, '+', 6))).toBe('sixSeven');
    expect(easterEgg(eq(6, '×', 7))).toBe('sixSeven');
    expect(easterEgg(eq(7, '×', 6))).toBe('sixSeven');
  });

  it('six seven when the answer is 67', () => {
    expect(easterEgg({ a: 60, b: 7, op: '+', answer: 67, key: '60+7' })).toBe('sixSeven');
  });

  it('twenty when the answer is 20', () => {
    expect(easterEgg(eq(10, '+', 10))).toBe('twenty');
    expect(easterEgg(eq(4, '×', 5))).toBe('twenty');
    expect(easterEgg(eq(13, '+', 7))).toBe('twenty');
  });

  it('nothing otherwise', () => {
    expect(easterEgg(eq(6, '+', 6))).toBeNull();
    expect(easterEgg(eq(7, '+', 7))).toBeNull();
    expect(easterEgg(eq(6, '×', 8))).toBeNull();
    expect(easterEgg(eq(9, '+', 10))).toBeNull();
  });

  it('giggles 3–4 times, then stops', () => {
    expect(GIGGLE_COUNT).toBeGreaterThanOrEqual(3);
    expect(GIGGLE_COUNT).toBeLessThanOrEqual(4);
    const sim = new GameSim(MODES.add10, createRng(1));
    sim.startGiggle(GIGGLE_COUNT);
    expect(sim.giggle.count).toBe(GIGGLE_COUNT);
    expect(sim.giggle.remainingMs).toBeGreaterThan(0);
    for (let t = 0; t < 3000; t += 16) sim.update(16);
    expect(sim.giggle.remainingMs).toBe(0);
  });
});
