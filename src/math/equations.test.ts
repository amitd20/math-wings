import { describe, expect, it } from 'vitest';
import { MODES, MODE_IDS } from '../config/modes';
import { createRng } from './rng';
import { formatEquation, generateDistractors, generateEquation, generateQuestion } from './equations';

describe('equation generators', () => {
  for (const id of MODE_IDS) {
    const mode = MODES[id];
    it(`respects operand and answer ranges for ${id}`, () => {
      const rng = createRng(42);
      for (let i = 0; i < 2000; i++) {
        const eq = generateEquation(mode, rng);
        expect(eq.a).toBeGreaterThanOrEqual(mode.aMin);
        expect(eq.a).toBeLessThanOrEqual(mode.aMax);
        expect(eq.b).toBeGreaterThanOrEqual(mode.bMin);
        expect(eq.b).toBeLessThanOrEqual(mode.bMax);
        expect(eq.answer).toBeGreaterThanOrEqual(mode.answerMin);
        expect(eq.answer).toBeLessThanOrEqual(mode.answerMax);
        expect(eq.answer).toBe(mode.op === '+' ? eq.a + eq.b : eq.a * eq.b);
      }
    });

    it(`does not repeat an equation within the last 5 for ${id}`, () => {
      const rng = createRng(7);
      const recent: string[] = [];
      for (let i = 0; i < 500; i++) {
        const eq = generateEquation(mode, rng, recent);
        expect(recent.slice(-5)).not.toContain(eq.key);
        recent.push(eq.key);
      }
    });
  }

  it('formats left-to-right with and without the answer', () => {
    const eq = { a: 7, b: 5, op: '+' as const, answer: 12, key: '7+5' };
    expect(formatEquation(eq)).toBe('7 + 5 = ?');
    expect(formatEquation(eq, true)).toBe('7 + 5 = 12');
  });
});

describe('distractors', () => {
  for (const id of MODE_IDS) {
    const mode = MODES[id];
    for (const lanes of [2, 3]) {
      it(`are unique, in range and never the answer (${id}, ${lanes} lanes)`, () => {
        const rng = createRng(1234);
        for (let i = 0; i < 2000; i++) {
          const q = generateQuestion(mode, lanes, rng, []);
          expect(q.choices).toHaveLength(lanes);
          expect(new Set(q.choices).size).toBe(lanes);
          expect(q.choices[q.correctIndex]).toBe(q.equation.answer);
          expect(q.choices.filter((c) => c === q.equation.answer)).toHaveLength(1);
          for (const c of q.choices) {
            expect(c).toBeGreaterThanOrEqual(mode.answerMin);
            expect(c).toBeLessThanOrEqual(mode.answerMax);
          }
        }
      });
    }
  }

  it('falls back when plausible candidates are out of range (0 + 0)', () => {
    const eq = { a: 0, b: 0, op: '+' as const, answer: 0, key: '0+0' };
    const d = generateDistractors(eq, MODES.add10, 3, createRng(1));
    expect(d).toHaveLength(2);
    expect(d).not.toContain(0);
    d.forEach((n) => expect(n).toBeGreaterThan(0));
  });

  it('falls back for 1 × 1', () => {
    const eq = { a: 1, b: 1, op: '×' as const, answer: 1, key: '1×1' };
    const d = generateDistractors(eq, MODES.mul5, 3, createRng(3));
    expect(d).toHaveLength(2);
    expect(new Set(d).size).toBe(2);
    d.forEach((n) => expect(n).toBeGreaterThanOrEqual(1));
  });

  it('randomizes the lane holding the correct answer', () => {
    const rng = createRng(99);
    const counts = [0, 0, 0];
    for (let i = 0; i < 3000; i++) counts[generateQuestion(MODES.mul10, 3, rng, []).correctIndex]++;
    counts.forEach((c) => expect(c).toBeGreaterThan(700));
  });
});
