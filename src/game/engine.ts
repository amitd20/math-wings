// Game engine: owns the canvas and the requestAnimationFrame loop. Framework-free.
// React mounts the canvas, forwards input (flap/pause) and receives events.

import type { ModeConfig } from '../config/modes';
import { RESUME_COUNTDOWN_STEP_MS, WORLD_H } from '../config/physics';
import { createRng } from '../math/rng';
import { Renderer } from './renderer';
import { GameSim, type SimEvent } from './sim';

export interface EngineOptions {
  mode: ModeConfig;
  avatarImage: CanvasImageSource | null;
  onEvent: (e: SimEvent) => void;
  seed?: number;
  debug?: boolean;
  reducedMotion?: boolean;
}

/** Largest time step fed to the simulation, so a stall never makes the avatar jump. */
const MAX_DT_MS = 50;

export class GameEngine {
  readonly sim: GameSim;
  private renderer: Renderer;
  private raf = 0;
  private last = 0;
  private paused = false;
  private running = false;
  private fps = 60;

  constructor(
    private canvas: HTMLCanvasElement,
    private opts: EngineOptions,
  ) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D not supported');
    this.sim = new GameSim(opts.mode, createRng(opts.seed ?? Date.now()), opts.onEvent);
    this.renderer = new Renderer(ctx, opts.avatarImage);
  }

  /** Sizes the canvas backing store to CSS size × devicePixelRatio and updates the world width. */
  resize(cssW: number, cssH: number, dpr = window.devicePixelRatio || 1): void {
    const ratio = Math.min(dpr, 2.5);
    this.canvas.width = Math.max(1, Math.round(cssW * ratio));
    this.canvas.height = Math.max(1, Math.round(cssH * ratio));
    const worldW = (WORLD_H * cssW) / Math.max(1, cssH);
    this.sim.setWorldWidth(worldW);
    this.renderer.resize(this.canvas.height, worldW);
    if (!this.running) this.drawOnce();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.sim.begin();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  flap(): void {
    if (!this.paused) this.sim.flap();
  }

  /** Visual giggle wobble on the avatar. */
  giggle(count: number, totalMs?: number): void {
    this.sim.startGiggle(count, totalMs);
  }

  pause(): void {
    if (this.paused || this.sim.phase === 'over') return;
    this.paused = true;
  }

  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    this.last = performance.now();
    this.sim.startCountdown(RESUME_COUNTDOWN_STEP_MS);
  }

  isPaused(): boolean {
    return this.paused;
  }

  destroy(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private drawOnce(): void {
    this.renderer.draw(this.sim, performance.now(), {
      debug: !!this.opts.debug, fps: this.fps, reducedMotion: !!this.opts.reducedMotion,
    });
  }

  private frame = (now: number): void => {
    if (!this.running) return;
    const raw = now - this.last;
    this.last = now;
    if (raw > 0) this.fps = this.fps * 0.9 + (1000 / raw) * 0.1;
    if (!this.paused) {
      let dt = Math.min(raw, MAX_DT_MS * 3);
      // Sub-step long frames so physics and judging stay accurate.
      while (dt > 0) {
        const step = Math.min(dt, MAX_DT_MS / 2);
        this.sim.update(step);
        dt -= step;
      }
    }
    this.drawOnce();
    this.raf = requestAnimationFrame(this.frame);
  };
}
