import { describe, expect, it } from 'vitest';
import type { ModeId } from '../config/modes';
import type { GameRecord, User } from '../data/schema';
import { ACHIEVEMENTS } from './definitions';
import { evaluateAchievements, evaluateLive } from './evaluator';

const users: User[] = ['me', 'other'].map((id) => ({
  id, name: id, avatarId: 'bird', createdAt: 0, achievements: [], seenTutorial: true,
}));

let n = 0;
function g(over: Partial<GameRecord> = {}): GameRecord {
  return {
    id: `g${n++}`, userId: 'me', mode: 'add10', score: 0, correct: 0, wrong: 3, strikes: 3, bestStreak: 0,
    maxLanes: 2, comebackCorrect: 0, durationMs: 1, playedAt: n, ...over,
  };
}

const earned = (games: GameRecord[]) => new Set(evaluateAchievements({ userId: 'me', users, games }, []));
const live = (over: Partial<Parameters<typeof evaluateLive>[0]> = {}) =>
  new Set(evaluateLive({ mode: 'add10', correct: 0, streak: 0, strikes: 0, maxLanes: 2, comebackCorrect: 0, ...over }, []));

describe('achievements', () => {
  it('has unique ids', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });

  it('first flight: any finished game', () => {
    expect(earned([]).has('first-flight')).toBe(false);
    expect(earned([g()]).has('first-flight')).toBe(true);
  });

  it('first answer', () => {
    expect(earned([g()]).has('first-answer')).toBe(false);
    expect(earned([g({ correct: 1, score: 1 })]).has('first-answer')).toBe(true);
    expect(live({ correct: 1 }).has('first-answer')).toBe(true);
  });

  it('on fire (5 in a row) and unstoppable (15 in a row)', () => {
    expect(earned([g({ bestStreak: 4 })]).has('on-fire')).toBe(false);
    expect(earned([g({ bestStreak: 5 })]).has('on-fire')).toBe(true);
    expect(earned([g({ bestStreak: 14 })]).has('unstoppable')).toBe(false);
    expect(earned([g({ bestStreak: 15 })]).has('unstoppable')).toBe(true);
    expect(live({ streak: 5 }).has('on-fire')).toBe(true);
    expect(live({ streak: 15 }).has('unstoppable')).toBe(true);
  });

  it('triple threat: reach 3 lanes', () => {
    expect(earned([g({ maxLanes: 2 })]).has('triple-threat')).toBe(false);
    expect(earned([g({ maxLanes: 3 })]).has('triple-threat')).toBe(true);
    expect(live({ maxLanes: 3 }).has('triple-threat')).toBe(true);
  });

  it('perfect run: 15+ correct with zero strikes', () => {
    expect(earned([g({ correct: 15, strikes: 1 })]).has('perfect-run')).toBe(false);
    expect(earned([g({ correct: 14, strikes: 0 })]).has('perfect-run')).toBe(false);
    expect(earned([g({ correct: 15, strikes: 0 })]).has('perfect-run')).toBe(true);
    expect(live({ correct: 15, strikes: 0 }).has('perfect-run')).toBe(true);
    expect(live({ correct: 15, strikes: 1 }).has('perfect-run')).toBe(false);
  });

  it('explorer: all 4 modes', () => {
    const three: ModeId[] = ['add10', 'add20', 'mul5'];
    expect(earned(three.map((mode) => g({ mode }))).has('explorer')).toBe(false);
    expect(earned([...three, 'mul10' as ModeId].map((mode) => g({ mode }))).has('explorer')).toBe(true);
  });

  it('mode master per mode: 25 correct in one game of that mode', () => {
    const e = earned([g({ mode: 'mul5', correct: 25 }), g({ mode: 'add10', correct: 24 })]);
    expect(e.has('master-mul5')).toBe(true);
    expect(e.has('master-add10')).toBe(false);
    expect(live({ mode: 'mul10', correct: 25 }).has('master-mul10')).toBe(true);
    expect(live({ mode: 'mul10', correct: 25 }).has('master-add10')).toBe(false);
  });

  it('centurion: 100 total correct', () => {
    expect(earned([g({ correct: 60 }), g({ correct: 39 })]).has('centurion')).toBe(false);
    expect(earned([g({ correct: 60 }), g({ correct: 40 })]).has('centurion')).toBe(true);
  });

  it('dedicated: 25 games', () => {
    expect(earned(Array.from({ length: 24 }, () => g())).has('dedicated')).toBe(false);
    expect(earned(Array.from({ length: 25 }, () => g())).has('dedicated')).toBe(true);
  });

  it('comeback kid: 10 correct after losing the 2nd heart', () => {
    expect(earned([g({ comebackCorrect: 9 })]).has('comeback-kid')).toBe(false);
    expect(earned([g({ comebackCorrect: 10 })]).has('comeback-kid')).toBe(true);
    expect(live({ comebackCorrect: 10 }).has('comeback-kid')).toBe(true);
  });

  it('champion: #1 on any board', () => {
    const other = g({ userId: 'other', mode: 'add10', score: 10, correct: 10 });
    expect(earned([other, g({ mode: 'add10', score: 5, correct: 5 })]).has('champion')).toBe(false);
    expect(earned([other, g({ mode: 'mul5', score: 3, correct: 1 })]).has('champion')).toBe(true);
  });

  it('does not return achievements the user already has', () => {
    expect(evaluateAchievements({ userId: 'me', users, games: [g()] }, ['first-flight'])).not.toContain('first-flight');
  });
});
