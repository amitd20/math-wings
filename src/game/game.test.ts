import { describe, expect, it } from 'vitest';
import { MODES, MODE_IDS } from '../config/modes';
import { FLY_H, HITBOX_H } from '../config/physics';
import { BASE_READ_MS, FEEDBACK_MS, stageFor } from '../config/progression';
import { createRng } from '../math/rng';
import { judgeLane, laneOverlaps } from './lanes';
import { GameSim, stepAvatar, type SimEvent } from './sim';

describe('60% lane rule', () => {
  const H = 1000;

  it('picks the lane when the hitbox is fully inside', () => {
    expect(judgeLane(100, 200, 2, H)).toBe(0);
    expect(judgeLane(700, 800, 2, H)).toBe(1);
    expect(judgeLane(400, 450, 3, H)).toBe(1);
  });

  it('accepts exactly 60% and rejects 59% (2 lanes)', () => {
    // Divider at 500. Hitbox 100 tall.
    expect(judgeLane(440, 540, 2, H)).toBe(0); // 60% in lane 0
    expect(judgeLane(441, 541, 2, H)).toBeNull(); // 59% / 41%
    expect(judgeLane(460, 560, 2, H)).toBe(1); // 60% in lane 1
    expect(judgeLane(459, 559, 2, H)).toBeNull(); // 41% / 59%
  });

  it('treats a perfect straddle as no choice', () => {
    expect(judgeLane(450, 550, 2, H)).toBeNull();
  });

  it('handles 3 lanes with 60% / 59% at both dividers', () => {
    const d1 = H / 3;
    expect(judgeLane(d1 - 60, d1 + 40, 3, H)).toBe(0);
    expect(judgeLane(d1 - 59, d1 + 41, 3, H)).toBeNull();
    expect(judgeLane(d1 - 40, d1 + 60, 3, H)).toBe(1);
    const d2 = (2 * H) / 3;
    expect(judgeLane(d2 - 40, d2 + 60, 3, H)).toBe(2);
    expect(judgeLane(d2 - 41, d2 + 59, 3, H)).toBeNull();
  });

  it('reports overlaps that sum to 1', () => {
    const o = laneOverlaps(300, 400, 3, H);
    expect(o.reduce((s, x) => s + x, 0)).toBeCloseTo(1);
    expect(o[0]).toBeCloseTo(1 / 3);
    expect(o[1]).toBeCloseTo(2 / 3);
    expect(o[2]).toBe(0);
  });
});

describe('progression and timing', () => {
  it('starts with 2 lanes, speeds up after 5 and has 3 lanes after 10', () => {
    const m = MODES.add10;
    expect(stageFor(0, m)).toMatchObject({ stage: 0, lanes: 2, speedFactor: 1 });
    expect(stageFor(5, m).speedFactor).toBeCloseTo(1.15);
    expect(stageFor(9, m).lanes).toBe(2);
    expect(stageFor(10, m).lanes).toBe(3);
    expect(stageFor(15, m).speedFactor).toBeGreaterThan(stageFor(10, m).speedFactor);
  });

  for (const id of MODE_IDS) {
    it(`never lets gate spacing drop below feedback + min reading time (${id})`, () => {
      const m = MODES[id];
      for (let c = 0; c < 500; c++) {
        const s = stageFor(c, m);
        expect(s.readTimeMs).toBeGreaterThanOrEqual(m.minReadTimeMs);
        expect(FEEDBACK_MS + s.readTimeMs).toBeGreaterThanOrEqual(FEEDBACK_MS + m.minReadTimeMs);
      }
      expect(stageFor(0, m).readTimeMs).toBe(BASE_READ_MS);
    });
  }

  const fastest = Math.min(...MODE_IDS.map((id) => MODES[id].minReadTimeMs));
  const top = FLY_H / 6;
  const bottom = (FLY_H * 5) / 6;

  it('can climb from the bottom lane to the top lane in time (tapping 4×/s)', () => {
    const a = { y: bottom, vy: 0, invulnMs: 0, sinceFlapMs: 0 };
    let t = 0;
    let nextTap = 0;
    while (a.y > top && t < 10000) {
      if (t >= nextTap) {
        a.vy = -600;
        nextTap += 250;
      }
      stepAvatar(a, 16);
      t += 16;
    }
    expect(t).toBeLessThan(fastest);
  });

  it('can drop from the top lane to the bottom lane in time', () => {
    const a = { y: top, vy: 0, invulnMs: 0, sinceFlapMs: 0 };
    let t = 0;
    while (a.y < bottom && t < 10000) {
      stepAvatar(a, 16);
      t += 16;
    }
    expect(t).toBeLessThan(fastest);
  });
});

/** Runs a sim where the avatar is placed in a lane chosen by `pick` right before each gate. */
function runSim(pick: (correctIndex: number, lanes: number) => number | 'straddle', maxMs = 600_000) {
  const events: SimEvent[] = [];
  const sim = new GameSim(MODES.add10, createRng(5), (e) => events.push(e));
  sim.setWorldWidth(1800);
  sim.begin();
  const choices = new Map<object, number | 'straddle'>();
  for (let t = 0; t < maxMs; t += 16) {
    if (sim.gate && sim.phase === 'playing') {
      const g = sim.gate;
      const laneH = FLY_H / g.lanes;
      if (!choices.has(g)) choices.set(g, pick(g.question.correctIndex, g.lanes));
      const choice = choices.get(g)!;
      sim.avatar.y = choice === 'straddle' ? laneH : laneH * choice + laneH / 2;
      sim.avatar.vy = 0;
    } else if (sim.phase === 'playing') {
      // Hover between gates so the ground never interferes.
      sim.avatar.y = FLY_H / 2;
      sim.avatar.vy = 0;
    }
    sim.update(16);
    if (events.some((e) => e.type === 'gameOver')) break;
  }
  return { sim, events };
}

describe('game simulation', () => {
  it('counts correct answers, scores them and reaches 3 lanes after 10', () => {
    let n = 0;
    const { sim, events } = runSim((c) => (n++ < 12 ? c : (c + 1) % 2));
    const judged = events.filter((e) => e.type === 'judged');
    expect(judged.slice(0, 12).every((e) => e.type === 'judged' && e.correct)).toBe(true);
    expect(events.some((e) => e.type === 'stage' && e.stage.lanes === 3)).toBe(true);
    expect(sim.run.maxLanes).toBe(3);
    expect(sim.run.score).toBe(12 * MODES.add10.multiplier);
    expect(sim.run.bestStreak).toBe(12);
  });

  it('ends after 3 wrong answers', () => {
    const { sim, events } = runSim((c, lanes) => (c + 1) % lanes);
    expect(events.filter((e) => e.type === 'strike')).toHaveLength(3);
    expect(events.at(-1)?.type).toBe('gameOver');
    expect(sim.run.lives).toBe(0);
    expect(sim.run.correct).toBe(0);
  });

  it('counts straddling a divider as wrong', () => {
    const { events } = runSim(() => 'straddle');
    const first = events.find((e) => e.type === 'judged');
    expect(first && first.type === 'judged' && first.correct).toBe(false);
    expect(first && first.type === 'judged' && first.chosenIndex).toBeNull();
  });

  it('loses a heart on the ground and respawns invulnerable', () => {
    const events: SimEvent[] = [];
    const sim = new GameSim(MODES.add10, createRng(1), (e) => events.push(e));
    sim.setWorldWidth(1800);
    sim.begin();
    // Countdown, then fall without tapping until the first strike.
    for (let t = 0; t < 10_000 && !events.some((e) => e.type === 'strike'); t += 16) sim.update(16);
    const strikes = events.filter((e) => e.type === 'strike');
    expect(strikes[0]).toMatchObject({ reason: 'ground' });
    expect(sim.run.lives).toBe(2);
    expect(sim.avatar.y).toBe(FLY_H / 2);
    expect(sim.avatar.invulnMs).toBeGreaterThan(0);
    // While invulnerable, touching the ground again does not cost a heart.
    sim.avatar.y = FLY_H - HITBOX_H / 2;
    sim.update(16);
    expect(events.filter((e) => e.type === 'strike')).toHaveLength(1);
  });

  it('announces the next equation only after feedback', () => {
    const events: SimEvent[] = [];
    const sim = new GameSim(MODES.add10, createRng(2), (e) => events.push(e));
    sim.setWorldWidth(1800);
    sim.begin();
    while (!events.some((e) => e.type === 'judged')) {
      sim.avatar.y = FLY_H / 4;
      sim.avatar.vy = 0;
      sim.update(16);
    }
    const judgedQ = sim.question;
    expect(sim.gate).toBeNull();
    for (let t = 0; t < FEEDBACK_MS - 40; t += 16) {
      sim.avatar.y = FLY_H / 4;
      sim.update(16);
    }
    expect(sim.question).toBe(judgedQ);
    sim.update(16);
    sim.update(16);
    sim.update(16);
    expect(sim.question).not.toBe(judgedQ);
    expect(sim.gate).not.toBeNull();
  });

  it('counts correct answers after the 2nd heart is lost (comeback)', () => {
    let n = 0;
    const { sim } = runSim((c, lanes) => (n++ < 2 ? (c + 1) % lanes : n < 15 ? c : (c + 1) % lanes));
    expect(sim.run.comebackCorrect).toBe(12);
  });

  it('keeps the hitbox below the ceiling', () => {
    const a = { y: HITBOX_H / 2 + 1, vy: -600, invulnMs: 0, sinceFlapMs: 0 };
    stepAvatar(a, 50);
    expect(a.y - HITBOX_H / 2).toBeGreaterThanOrEqual(0);
  });
});
