// Canvas renderer. Draws in world units (flying area = FLY_H tall) via a scale transform.

import { AVATAR_SIZE, FLY_H, GATE_W, GROUND_H, HITBOX_H, HITBOX_W, WORLD_H } from '../config/physics';
import { laneOverlaps } from './lanes';
import type { GameSim, GateState } from './sim';

// Distinct from each other and from the sky.
// (No green or red here, so tints never look like correct/wrong feedback.)
const LANE_TINTS = ['#ffe08a', '#cfd5ff', '#ffc9b0'];
const DIVIDER = '#1d2b53';
const GOOD = '#1faa59';
const BAD = '#e63946';
const FONT = "'Rubik', 'Segoe UI', Arial, sans-serif";

interface Cloud {
  x: number;
  y: number;
  s: number;
}

export interface DrawOptions {
  debug: boolean;
  fps: number;
  reducedMotion: boolean;
}

export class Renderer {
  private scale = 1;
  private worldW = 1600;
  private sprite: HTMLCanvasElement | null = null;
  private clouds: Cloud[] = [];
  private sky: CanvasGradient | null = null;

  constructor(
    private ctx: CanvasRenderingContext2D,
    private avatarImage: CanvasImageSource | null,
  ) {}

  resize(pxH: number, worldW: number): void {
    this.scale = pxH / WORLD_H;
    this.worldW = worldW;
    this.sky = this.ctx.createLinearGradient(0, 0, 0, FLY_H);
    this.sky.addColorStop(0, '#7cc6ff');
    this.sky.addColorStop(1, '#d8f1ff');
    if (this.clouds.length === 0) {
      for (let i = 0; i < 6; i++) {
        this.clouds.push({ x: Math.random() * 2000, y: 80 + Math.random() * 500, s: 0.6 + Math.random() * 0.8 });
      }
    }
    this.buildSprite();
  }

  /** Pre-renders the avatar (with face) once at the current pixel scale. */
  private buildSprite(): void {
    if (!this.avatarImage) return;
    const h = Math.max(8, Math.round(AVATAR_SIZE * this.scale));
    const w = Math.round(h * 1.2);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d')!.drawImage(this.avatarImage, 0, 0, w, h);
    this.sprite = c;
  }

  draw(sim: GameSim, nowMs: number, opts: DrawOptions): void {
    const ctx = this.ctx;
    const s = this.scale;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.direction = 'ltr';

    this.drawBackground(sim);
    for (const g of sim.passed) this.drawGate(g, nowMs);
    if (sim.gate) this.drawGate(sim.gate, nowMs);
    this.drawGround(sim);
    this.drawAvatar(sim, nowMs);
    this.drawFloaters(sim);
    if (sim.phase === 'countdown') this.drawCountdown(sim);
    if (sim.phase === 'over') {
      ctx.fillStyle = 'rgba(29,43,83,0.25)';
      ctx.fillRect(0, 0, this.worldW, WORLD_H);
    }
    if (opts.debug) this.drawDebug(sim, opts.fps);
  }

  private drawBackground(sim: GameSim): void {
    const ctx = this.ctx;
    ctx.fillStyle = this.sky ?? '#bfe6ff';
    ctx.fillRect(0, 0, this.worldW, FLY_H);

    // Clouds (slow parallax).
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const span = this.worldW + 400;
    for (const c of this.clouds) {
      const x = ((((c.x - sim.scrollX * 0.15) % span) + span) % span) - 200;
      const r = 34 * c.s;
      ctx.beginPath();
      ctx.arc(x, c.y, r, 0, Math.PI * 2);
      ctx.arc(x + r * 1.1, c.y - r * 0.5, r * 1.15, 0, Math.PI * 2);
      ctx.arc(x + r * 2.3, c.y, r * 0.95, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hills (two layers).
    this.drawHills(sim.scrollX * 0.3, 760, 90, '#a7e0a0', 520);
    this.drawHills(sim.scrollX * 0.5, 850, 60, '#7fcf86', 340);
  }

  private drawHills(offset: number, base: number, amp: number, color: string, wave: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, FLY_H);
    for (let x = 0; x <= this.worldW + 40; x += 40) {
      const t = ((x + offset) / wave) * Math.PI * 2;
      ctx.lineTo(x, base - Math.sin(t) * amp * 0.6 - Math.sin(t * 0.37) * amp * 0.4);
    }
    ctx.lineTo(this.worldW + 40, FLY_H);
    ctx.closePath();
    ctx.fill();
  }

  private drawGround(sim: GameSim): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#c98b4b';
    ctx.fillRect(0, FLY_H, this.worldW, GROUND_H);
    ctx.fillStyle = '#58b947';
    ctx.fillRect(0, FLY_H, this.worldW, 18);
    ctx.fillStyle = '#b07636';
    const off = sim.scrollX % 60;
    for (let x = -off; x < this.worldW; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, FLY_H + 30);
      ctx.lineTo(x + 30, FLY_H + 30);
      ctx.lineTo(x + 18, FLY_H + 50);
      ctx.lineTo(x - 12, FLY_H + 50);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawGate(g: GateState, nowMs: number): void {
    const ctx = this.ctx;
    const n = g.lanes;
    const laneH = FLY_H / n;
    const x0 = g.x - GATE_W / 2;
    if (x0 > this.worldW + 200 || x0 + GATE_W < -300) return;

    // Lane columns with distinct tints.
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = LANE_TINTS[i];
      ctx.globalAlpha = 0.92;
      ctx.fillRect(x0, i * laneH, GATE_W, laneH);
    }
    ctx.globalAlpha = 1;

    // Feedback flash.
    if (g.judged) {
      const pulse = 0.45 + 0.25 * Math.sin(g.sinceJudgedMs / 70);
      const correct = g.question.correctIndex;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = GOOD;
      ctx.fillRect(x0, correct * laneH, GATE_W, laneH);
      if (g.result === 'wrong' && g.chosenIndex !== null) {
        ctx.fillStyle = BAD;
        ctx.fillRect(x0, g.chosenIndex * laneH, GATE_W, laneH);
      }
      ctx.globalAlpha = 1;
    }

    // Side posts.
    ctx.fillStyle = DIVIDER;
    ctx.fillRect(x0 - 5, 0, 6, FLY_H);
    ctx.fillRect(x0 + GATE_W - 1, 0, 6, FLY_H);

    // Thick high-contrast dividers.
    for (let i = 1; i < n; i++) {
      const y = i * laneH;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x0 - 22, y - 17, GATE_W + 44, 34);
      ctx.fillStyle = DIVIDER;
      ctx.fillRect(x0 - 18, y - 13, GATE_W + 36, 26);
      // Hazard stripes make the divider unmistakable.
      ctx.fillStyle = '#ffd23f';
      for (let sx = x0 - 10; sx < x0 + GATE_W + 10; sx += 28) ctx.fillRect(sx, y - 4, 14, 8);
    }

    // Answer labels.
    const fontSize = Math.min(86, laneH * 0.3);
    ctx.font = `800 ${fontSize}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const cy = i * laneH + laneH / 2;
      const text = String(g.question.choices[i]);
      const w = Math.max(GATE_W - 10, ctx.measureText(text).width + 40);
      const h = fontSize * 1.35;
      roundRect(ctx, g.x - w / 2, cy - h / 2, w, h, h / 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = DIVIDER;
      ctx.stroke();
      ctx.fillStyle = DIVIDER;
      ctx.fillText(text, g.x, cy + fontSize * 0.04);

      if (g.judged) {
        const isCorrect = i === g.question.correctIndex;
        const isWrongPick = g.result === 'wrong' && i === g.chosenIndex;
        if (isCorrect || isWrongPick) this.drawMark(g.x + w / 2, cy - h / 2, isCorrect, nowMs);
      }
    }
  }

  /** ✓ / ✗ badge so feedback never relies on color alone. */
  private drawMark(x: number, y: number, good: boolean, _nowMs: number): void {
    const ctx = this.ctx;
    const r = 30;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = good ? GOOD : BAD;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (good) {
      ctx.moveTo(x - 13, y + 1);
      ctx.lineTo(x - 3, y + 11);
      ctx.lineTo(x + 14, y - 10);
    } else {
      ctx.moveTo(x - 11, y - 11);
      ctx.lineTo(x + 11, y + 11);
      ctx.moveTo(x + 11, y - 11);
      ctx.lineTo(x - 11, y + 11);
    }
    ctx.stroke();
    ctx.lineCap = 'butt';
  }

  private drawAvatar(sim: GameSim, nowMs: number): void {
    const a = sim.avatar;
    if (a.invulnMs > 0 && Math.floor(nowMs / 110) % 2 === 0) return;
    const ctx = this.ctx;
    const tilt = sim.phase === 'countdown' ? 0 : Math.max(-0.45, Math.min(0.7, a.vy / 900));
    const squash = a.sinceFlapMs < 120 ? 1 - 0.12 * Math.sin((a.sinceFlapMs / 120) * Math.PI) : 1;
    // Giggle: a quick bouncy wobble, one per giggle (visual only, the hitbox does not move).
    let wobble = 0;
    let hop = 0;
    let puff = 1;
    const gg = sim.giggle;
    if (gg.remainingMs > 0 && gg.totalMs > 0) {
      const p = 1 - gg.remainingMs / gg.totalMs;
      const fade = 1 - p * 0.4;
      wobble = Math.sin(p * gg.count * Math.PI * 2) * 0.32 * fade;
      hop = -Math.abs(Math.sin(p * gg.count * Math.PI)) * 22 * fade;
      puff = 1 + Math.abs(Math.sin(p * gg.count * Math.PI)) * 0.1 * fade;
    }
    ctx.save();
    ctx.translate(sim.avatarX, a.y + hop);
    ctx.rotate((sim.phase === 'over' ? 1.2 : tilt) + wobble);
    ctx.scale(puff / squash, squash * puff);
    const h = AVATAR_SIZE;
    const w = h * 1.2;
    if (this.sprite) {
      ctx.drawImage(this.sprite, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = '#4d8bff';
      ctx.beginPath();
      ctx.arc(0, 0, h / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawFloaters(sim: GameSim): void {
    const ctx = this.ctx;
    ctx.font = `800 64px ${FONT}`;
    ctx.textAlign = 'center';
    for (const f of sim.floaters) {
      const t = f.ageMs / 1000;
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#fff';
      ctx.strokeText(f.text, f.x, f.y - t * 120);
      ctx.fillStyle = f.color ?? GOOD;
      ctx.fillText(f.text, f.x, f.y - t * 120);
    }
    ctx.globalAlpha = 1;
  }

  private drawCountdown(sim: GameSim): void {
    if (sim.countdownValue <= 0) return;
    const ctx = this.ctx;
    ctx.font = `800 260px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const x = this.worldW / 2;
    ctx.lineWidth = 18;
    ctx.strokeStyle = DIVIDER;
    ctx.strokeText(String(sim.countdownValue), x, FLY_H / 2);
    ctx.fillStyle = '#fff';
    ctx.fillText(String(sim.countdownValue), x, FLY_H / 2);
  }

  private drawDebug(sim: GameSim, fps: number): void {
    const ctx = this.ctx;
    const a = sim.avatar;
    const top = a.y - HITBOX_H / 2;
    ctx.strokeStyle = '#ff006e';
    ctx.lineWidth = 3;
    ctx.strokeRect(sim.avatarX - HITBOX_W / 2, top, HITBOX_W, HITBOX_H);

    const g = sim.gate ?? sim.passed.at(-1);
    ctx.font = `600 28px monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (g) {
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = 'rgba(255,0,110,0.7)';
      for (let i = 1; i < g.lanes; i++) {
        const y = (i * FLY_H) / g.lanes;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.worldW, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      const o = laneOverlaps(top, top + HITBOX_H, g.lanes, FLY_H);
      ctx.fillStyle = '#ff006e';
      o.forEach((v, i) => ctx.fillText(`L${i}: ${(v * 100).toFixed(0)}%`, sim.avatarX + 60, top - 10 + i * 30));
    }
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(10, 10, 360, 110);
    ctx.fillStyle = '#fff';
    ctx.fillText(`FPS ${fps.toFixed(0)}  stage ${sim.stage.stage}`, 20, 20);
    ctx.fillText(`lanes ${sim.stage.lanes}  read ${(sim.stage.readTimeMs / 1000).toFixed(2)}s`, 20, 52);
    ctx.fillText(`speed ${sim.speed.toFixed(0)}u/s`, 20, 84);
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
