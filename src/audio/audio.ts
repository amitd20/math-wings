// Synthesized sounds and a gentle music loop (Web Audio API, no audio files).

type Sfx = 'flap' | 'correct' | 'wrong' | 'strike' | 'levelUp' | 'tick' | 'go' | 'reward' | 'gameOver' | 'click';

class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  soundOn = true;
  musicOn = true;
  private musicTimer: number | null = null;
  private nextNoteTime = 0;
  private noteIndex = 0;

  /** Must be called from a user gesture (browsers block audio before that). */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.12;
      this.musicGain.connect(this.master);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private tone(freq: number, start: number, dur: number, type: OscillatorType, vol: number, out?: AudioNode, slideTo?: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(out ?? this.master!);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  play(s: Sfx): void {
    if (!this.soundOn || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    switch (s) {
      case 'flap':
        this.tone(420, t, 0.09, 'triangle', 0.18, undefined, 620);
        break;
      case 'click':
        this.tone(660, t, 0.06, 'triangle', 0.15);
        break;
      case 'correct':
        [523, 659, 784].forEach((f, i) => this.tone(f, t + i * 0.07, 0.18, 'sine', 0.35));
        break;
      case 'wrong':
        this.tone(220, t, 0.28, 'triangle', 0.3, undefined, 160);
        break;
      case 'strike':
        this.tone(140, t, 0.25, 'sine', 0.4, undefined, 70);
        break;
      case 'levelUp':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.08, 0.2, 'square', 0.12));
        break;
      case 'tick':
        this.tone(600, t, 0.1, 'sine', 0.25);
        break;
      case 'go':
        this.tone(900, t, 0.25, 'sine', 0.3);
        break;
      case 'reward':
        [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, t + i * 0.09, 0.25, 'triangle', 0.25));
        break;
      case 'gameOver':
        [392, 330, 262].forEach((f, i) => this.tone(f, t + i * 0.16, 0.3, 'triangle', 0.25));
        break;
    }
  }

  /** Speaks a short phrase with the browser's built-in voice (no audio files). Follows the sound setting. */
  say(text: string, lang = 'en-US'): void {
    if (!this.soundOn || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
    if (voice) u.voice = voice;
    u.rate = 1.05;
    u.pitch = 1.4;
    u.volume = 1;
    synth.speak(u);
  }

  startMusic(): void {
    if (!this.musicOn || !this.ctx || this.musicTimer !== null) return;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 100);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduleMusic(): void {
    if (!this.ctx || !this.musicOn) return;
    // A simple cheerful pentatonic melody with a bass note on every beat.
    const melody = [0, 2, 4, 7, 4, 2, 9, 7, 0, 4, 7, 9, 7, 4, 2, 0];
    const scale = (step: number) => 392 * Math.pow(2, step / 12);
    const beat = 0.24;
    while (this.nextNoteTime < this.ctx.currentTime + 0.3) {
      const i = this.noteIndex % melody.length;
      if (i % 3 !== 2) this.tone(scale(melody[i]), this.nextNoteTime, beat * 0.9, 'triangle', 0.5, this.musicGain!);
      if (i % 2 === 0) this.tone(scale(melody[i]) / 4, this.nextNoteTime, beat * 1.8, 'sine', 0.6, this.musicGain!);
      this.nextNoteTime += beat;
      this.noteIndex++;
    }
  }
}

export const audio = new AudioManager();
