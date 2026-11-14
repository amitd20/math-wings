import type { ModeConfig, Operator } from '../config/modes';
import { randInt, shuffle, type Rng } from './rng';

export interface Equation {
  a: number;
  b: number;
  op: Operator;
  answer: number;
  key: string;
}

export const RECENT_WINDOW = 5;

export function formatEquation(eq: Equation, withAnswer = false): string {
  return `${eq.a} ${eq.op} ${eq.b} = ${withAnswer ? eq.answer : '?'}`;
}

function compute(a: number, b: number, op: Operator): number {
  return op === '+' ? a + b : a * b;
}

/** Generates an equation for the mode, avoiding the keys in `recent` (last 5 questions). */
export function generateEquation(mode: ModeConfig, rng: Rng, recent: string[] = []): Equation {
  const avoid = new Set(recent.slice(-RECENT_WINDOW));
  let eq: Equation | null = null;
  for (let tries = 0; tries < 200; tries++) {
    const a = randInt(rng, mode.aMin, mode.aMax);
    const b = randInt(rng, mode.bMin, mode.bMax);
    const key = `${a}${mode.op}${b}`;
    eq = { a, b, op: mode.op, answer: compute(a, b, mode.op), key };
    if (!avoid.has(key)) return eq;
  }
  return eq!;
}

/** Plausible wrong answers, before filtering. */
function candidateDistractors(eq: Equation): number[] {
  const { a, b, answer } = eq;
  if (eq.op === '+') {
    return [answer + 1, answer - 1, answer + 2, answer - 2, answer + 10, answer - 10];
  }
  return [(a + 1) * b, (a - 1) * b, a * (b + 1), a * (b - 1), answer + 1, answer - 1];
}

/**
 * Returns `count - 1` distractors: unique, within the mode's answer range, never the answer.
 * Falls back to close random values when the plausible candidates run out.
 */
export function generateDistractors(eq: Equation, mode: ModeConfig, count: number, rng: Rng): number[] {
  const needed = count - 1;
  const inRange = (n: number) => n >= mode.answerMin && n <= mode.answerMax && n !== eq.answer;
  const picked: number[] = [];
  const seen = new Set<number>([eq.answer]);
  for (const c of shuffle(rng, candidateDistractors(eq))) {
    if (picked.length >= needed) break;
    if (inRange(c) && !seen.has(c)) {
      picked.push(c);
      seen.add(c);
    }
  }
  // Fallback: nearest values on either side, in random order per distance.
  for (let d = 1; picked.length < needed && d <= mode.answerMax - mode.answerMin; d++) {
    for (const c of shuffle(rng, [eq.answer + d, eq.answer - d])) {
      if (picked.length < needed && inRange(c) && !seen.has(c)) {
        picked.push(c);
        seen.add(c);
      }
    }
  }
  return picked;
}

export interface Question {
  equation: Equation;
  choices: number[];
  correctIndex: number;
}

export function generateQuestion(mode: ModeConfig, lanes: number, rng: Rng, recent: string[]): Question {
  const equation = generateEquation(mode, rng, recent);
  const choices = shuffle(rng, [equation.answer, ...generateDistractors(equation, mode, lanes, rng)]);
  return { equation, choices, correctIndex: choices.indexOf(equation.answer) };
}
