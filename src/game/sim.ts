// Game simulation: no DOM, no React. Advance with update(dtMs); listen through the emit callback.

import type { ModeConfig } from '../config/modes';
import {
  AVATAR_X_FRACTION, AVATAR_X_MIN, COUNTDOWN_STEP_MS, FLAP_VELOCITY, FLY_H, GAME_OVER_DELAY_MS,
  GATE_W, GRAVITY, HITBOX_H, LANE_THRESHOLD, LIVES, MAX_FALL_SPEED, RESPAWN_INVULN_MS,
} from '../config/physics';
import { FEEDBACK_MS, stageFor, type StageInfo } from '../config/progression';
import { generateQuestion, type Question } from '../math/equations';
import type { Rng } from '../math/rng';
import { judgeLane } from './lanes';

export interface RunStats {
  score: number;
  lives: number;
  correct: number;
  wrong: number;
  strikes: number;
  streak: number;
  bestStreak: number;
  maxLanes: number;
  comebackCorrect: number;
  durationMs: number;
  stage: number;
}

export interface GateState {
  x: number;
  question: Question;
  lanes: number;
  judged: boolean;
  chosenIndex: number | null;
  result: 'correct' | 'wrong' | null;
  /** Time since it was judged (for the flash animation). */
  sinceJudgedMs: number;
}

export interface Floater {
  x: number;
  y: number;
  text: string;
  ageMs: number;
  color?: string;
}

/** Length of one giggle wobble (keep in sync with the giggle sound spacing). */
export const GIGGLE_STEP_MS = 170;

export type SimEvent =
  | { type: 'question'; question: Question; stage: StageInfo }
  | { type: 'countdown'; value: number }
  | { type: 'flap' }
  | { type: 'judged'; correct: boolean; question: Question; chosenIndex: number | null; points: number; run: RunStats }
  | { type: 'strike'; reason: 'wrong' | 'ground'; run: RunStats }
  | { type: 'stage'; stage: StageInfo }
  | { type: 'gameOver'; run: RunStats };

export type Phase = 'countdown' | 'playing' | 'over';

export interface AvatarState {
  y: number;
  vy: number;
  invulnMs: number;
  /** Time since the last flap (for the squash animation). */
  sinceFlapMs: number;
}

/** One physics step for the avatar. Pure, so it can be tested on its own. */
export function stepAvatar(a: AvatarState, dtMs: number): void {
  const dt = dtMs / 1000;
  a.vy = Math.min(MAX_FALL_SPEED, a.vy + GRAVITY * dt);
  a.y += a.vy * dt;
  if (a.y - HITBOX_H / 2 < 0) {
    a.y = HITBOX_H / 2;
    a.vy = Math.max(a.vy, 0);
  }
}

export class GameSim {
  phase: Phase = 'countdown';
  worldW = 1600;
  avatarX = 400;
  avatar: AvatarState = { y: FLY_H / 2, vy: 0, invulnMs: 0, sinceFlapMs: 1000 };
  gate: GateState | null = null;
  passed: GateState[] = [];
  floaters: Floater[] = [];
  question: Question;
  stage: StageInfo;
  speed = 0;
  scrollX = 0;
  feedbackMs = 0;
  countdownMs = 0;
  countdownValue = 0;
  overMs = 0;
  /** Visual-only giggle wobble (does not affect the hitbox). */
  giggle = { count: 0, totalMs: 0, remainingMs: 0 };
  run: RunStats;
  private countdownStepMs = COUNTDOWN_STEP_MS;
  private started = false;
  private recent: string[] = [];
  private gameOverSent = false;

  constructor(
    readonly mode: ModeConfig,
    private rng: Rng,
    private emit: (e: SimEvent) => void = () => {},
  ) {
    this.stage = stageFor(0, mode);
    this.run = {
      score: 0, lives: LIVES, correct: 0, wrong: 0, strikes: 0, streak: 0, bestStreak: 0,
      maxLanes: this.stage.lanes, comebackCorrect: 0, durationMs: 0, stage: 0,
    };
    this.question = this.nextQuestion();
  }

  /** Must be called after construction (so listeners are attached) to show the first equation. */
  begin(): void {
    this.emit({ type: 'question', question: this.question, stage: this.stage });
    this.startCountdown(COUNTDOWN_STEP_MS);
  }

  setWorldWidth(w: number): void {
    this.worldW = w;
    this.avatarX = Math.max(AVATAR_X_MIN, w * AVATAR_X_FRACTION);
    if (this.gate) this.speed = this.speedFor(this.stage);
  }

  /** 3-2-1 countdown; used at the start and when resuming from pause. */
  startCountdown(stepMs: number): void {
    if (this.phase === 'over') return;
    this.phase = 'countdown';
    this.countdownStepMs = stepMs;
    this.countdownMs = stepMs * 3;
    this.countdownValue = 3;
    this.emit({ type: 'countdown', value: 3 });
  }

  flap(): void {
    if (this.phase !== 'playing') return;
    this.avatar.vy = FLAP_VELOCITY;
    this.avatar.sinceFlapMs = 0;
    this.emit({ type: 'flap' });
  }

  /** Makes the avatar giggle `count` times (each giggle ≈ GIGGLE_STEP_MS). */
  startGiggle(count: number, totalMs = count * GIGGLE_STEP_MS): void {
    const total = Math.max(200, totalMs);
    this.giggle = { count, totalMs: total, remainingMs: total };
    this.floaters.push({ x: this.avatarX + 40, y: this.avatar.y - 70, text: 'hehe!', ageMs: 0, color: '#9d4edd' });
  }

  update(dtMs: number): void {
    this.giggle.remainingMs = Math.max(0, this.giggle.remainingMs - dtMs);
    for (const f of this.floaters) f.ageMs += dtMs;
    this.floaters = this.floaters.filter((f) => f.ageMs < 1000);
    if (this.floaters.length > 8) this.floaters.splice(0, this.floaters.length - 8);
    this.avatar.sinceFlapMs += dtMs;

    if (this.phase === 'countdown') return this.updateCountdown(dtMs);
    if (this.phase === 'over') return this.updateOver(dtMs);

    this.run.durationMs += dtMs;
    const a = this.avatar;
    a.invulnMs = Math.max(0, a.invulnMs - dtMs);
    stepAvatar(a, dtMs);
    this.checkGround();
    if (this.phase !== 'playing') return;

    const dx = this.speed * (dtMs / 1000);
    this.scrollX += dx;
    for (const g of this.passed) {
      g.x -= dx;
      g.sinceJudgedMs += dtMs;
    }
    this.passed = this.passed.filter((g) => g.x > -GATE_W * 2);

    if (this.gate) {
      this.gate.x -= dx;
      if (this.gate.x <= this.avatarX) this.judge(this.gate);
    }

    if (this.feedbackMs > 0) {
      this.feedbackMs -= dtMs;
      if (this.feedbackMs <= 0 && this.phase === 'playing') this.advanceQuestion();
    }
  }

  private updateCountdown(dtMs: number): void {
    this.countdownMs -= dtMs;
    // Gentle hover while waiting.
    this.avatar.y += Math.sin(this.countdownMs / 180) * 0.4;
    const value = Math.max(0, Math.ceil(this.countdownMs / this.countdownStepMs));
    if (value !== this.countdownValue) {
      this.countdownValue = value;
      this.emit({ type: 'countdown', value });
    }
    if (this.countdownMs <= 0) {
      this.phase = 'playing';
      if (!this.started) {
        this.started = true;
        this.spawnGate();
      }
      // Small automatic flap so the avatar does not drop straight away.
      this.avatar.vy = FLAP_VELOCITY * 0.6;
    }
  }

  private updateOver(dtMs: number): void {
    const a = this.avatar;
    a.vy = Math.min(MAX_FALL_SPEED, a.vy + GRAVITY * (dtMs / 1000));
    a.y = Math.min(FLY_H - HITBOX_H / 2, a.y + a.vy * (dtMs / 1000));
    for (const g of this.passed) g.sinceJudgedMs += dtMs;
    this.overMs -= dtMs;
    if (this.overMs <= 0 && !this.gameOverSent) {
      this.gameOverSent = true;
      this.emit({ type: 'gameOver', run: { ...this.run } });
    }
  }

  private checkGround(): void {
    const a = this.avatar;
    if (a.y + HITBOX_H / 2 < FLY_H) return;
    if (a.invulnMs > 0) {
      a.y = FLY_H - HITBOX_H / 2;
      a.vy = FLAP_VELOCITY * 0.7;
      return;
    }
    this.strike('ground');
    if (this.phase === 'playing') {
      a.y = FLY_H / 2;
      a.vy = 0;
      a.invulnMs = RESPAWN_INVULN_MS;
    } else {
      a.y = FLY_H - HITBOX_H / 2;
    }
  }

  private judge(g: GateState): void {
    g.judged = true;
    const top = this.avatar.y - HITBOX_H / 2;
    const chosen = judgeLane(top, top + HITBOX_H, g.lanes, FLY_H, LANE_THRESHOLD);
    g.chosenIndex = chosen;
    const correct = chosen === g.question.correctIndex;
    g.result = correct ? 'correct' : 'wrong';
    g.sinceJudgedMs = 0;
    this.gate = null;
    this.passed.push(g);
    this.feedbackMs = FEEDBACK_MS;

    const r = this.run;
    let points = 0;
    if (correct) {
      points = this.mode.multiplier;
      r.correct++;
      r.streak++;
      r.bestStreak = Math.max(r.bestStreak, r.streak);
      r.score += points;
      if (r.strikes >= 2) r.comebackCorrect++;
      this.floaters.push({ x: this.avatarX, y: this.avatar.y - 60, text: `+${points}`, ageMs: 0 });
    } else {
      r.wrong++;
      r.streak = 0;
    }
    this.emit({ type: 'judged', correct, question: g.question, chosenIndex: chosen, points, run: { ...r } });
    if (!correct) this.strike('wrong');
  }

  private strike(reason: 'wrong' | 'ground'): void {
    const r = this.run;
    r.lives = Math.max(0, r.lives - 1);
    r.strikes++;
    r.streak = 0;
    this.emit({ type: 'strike', reason, run: { ...r } });
    if (r.lives <= 0) {
      this.phase = 'over';
      this.overMs = GAME_OVER_DELAY_MS;
      this.avatar.vy = FLAP_VELOCITY * 0.5;
    }
  }

  private nextQuestion(): Question {
    const q = generateQuestion(this.mode, this.stage.lanes, this.rng, this.recent);
    this.recent.push(q.equation.key);
    if (this.recent.length > 5) this.recent.shift();
    return q;
  }

  private advanceQuestion(): void {
    const next = stageFor(this.run.correct, this.mode);
    if (next.stage !== this.stage.stage || next.lanes !== this.stage.lanes) {
      this.stage = next;
      this.run.stage = next.stage;
      this.run.maxLanes = Math.max(this.run.maxLanes, next.lanes);
      this.emit({ type: 'stage', stage: next });
    }
    this.question = this.nextQuestion();
    this.emit({ type: 'question', question: this.question, stage: this.stage });
    this.spawnGate();
  }

  private spawnX(): number {
    return this.worldW + GATE_W / 2;
  }

  /** Speed so the gate travels from the right edge to the avatar in exactly the reading time. */
  private speedFor(stage: StageInfo): number {
    return (this.spawnX() - this.avatarX) / (stage.readTimeMs / 1000);
  }

  private spawnGate(): void {
    this.speed = this.speedFor(this.stage);
    this.gate = {
      x: this.spawnX(),
      question: this.question,
      lanes: this.stage.lanes,
      judged: false,
      chosenIndex: null,
      result: null,
      sinceJudgedMs: 0,
    };
  }
}
