// Synthesized sounds and a gentle music loop (Web Audio API, no audio files).

/**
 * Optional recorded clips. Put files in public/sounds/ named like this
 * (any of .mp3 / .m4a / .ogg / .wav), e.g. public/sounds/six-seven.mp3.
 */
export const CLIP_NAMES = ['six-seven', 'twenty', 'giggle'] as const;
export type ClipName = (typeof CLIP_NAMES)[number];
const CLIP_EXTENSIONS = ['mp3', 'm4a', 'ogg', 'wav'];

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

  // ---------- Recorded clips (public/sounds/*) ----------
  // If a clip file exists it is used instead of the synthesized/spoken fallback.

  private clips = new Map<ClipName, AudioBuffer | null>();
  private clipLoads = new Map<ClipName, Promise<AudioBuffer | null>>();

  private loadClip(name: ClipName): Promise<AudioBuffer | null> {
    let p = this.clipLoads.get(name);
    if (!p) {
      p = (async () => {
        if (!this.ctx) return null;
        for (const ext of CLIP_EXTENSIONS) {
          try {
            const res = await fetch(`${import.meta.env.BASE_URL}sounds/${name}.${ext}`);
            if (!res.ok) continue;
            const type = res.headers.get('content-type') ?? '';
            if (type.includes('text/html')) continue; // dev-server fallback page, not audio
            const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
            this.clips.set(name, buf);
            return buf;
          } catch {
            /* try the next extension */
          }
        }
        this.clips.set(name, null);
        return null;
      })();
      this.clipLoads.set(name, p);
    }
    return p;
  }

  /** The clip if it is already loaded (null = none / not loaded yet). */
  private clip(name: ClipName): AudioBuffer | null {
    return this.clips.get(name) ?? null;
  }

  private playClip(buf: AudioBuffer, vol = 1): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(g).connect(this.master!);
    src.start();
  }

  private clipReady(name: ClipName): AudioBuffer | null {
    if (!this.soundOn || !this.ctx || this.ctx.state !== 'running') return null;
    return this.clip(name);
  }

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
    for (const name of CLIP_NAMES) void this.loadClip(name);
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

  // ---------- Voice (Web Speech API) ----------

  private noiseBuf: AudioBuffer | null = null;

  private speechOk(): boolean {
    return this.soundOn && typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  /**
   * Picks the most natural-sounding English voice the device has.
   * "Natural"/"Neural"/online voices (Edge, Windows 11, Android, iOS) sound far less robotic.
   */
  private bestVoice(): SpeechSynthesisVoice | undefined {
    const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
    const score = (v: SpeechSynthesisVoice) =>
      (/natural|neural/i.test(v.name) ? 10 : 0) +
      (/google us english|samantha|aria|jenny|ava|emma|ana|michelle|nova/i.test(v.name) ? 5 : 0) +
      (/online/i.test(v.name) ? 3 : 0) +
      (v.lang === 'en-US' ? 2 : 0) +
      (/zira|david|mark|espeak/i.test(v.name) ? -4 : 0);
    return voices.sort((a, b) => score(b) - score(a))[0];
  }

  private utter(text: string, opts: { rate?: number; pitch?: number } = {}): SpeechSynthesisUtterance {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    const v = this.bestVoice();
    if (v) u.voice = v;
    u.rate = opts.rate ?? 1.2;
    u.pitch = opts.pitch ?? 1.2;
    u.volume = 1;
    return u;
  }

  /** Lowers the music for a moment so a voice line punches through. */
  private duck(ms: number): void {
    if (!this.ctx || !this.musicGain) return;
    const g = this.musicGain.gain;
    const t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.03, t, 0.03);
    g.setTargetAtTime(0.12, t + ms / 1000, 0.2);
  }

  /** A punchy "beat drop" hit: kick + clap. */
  private hit(big = false): void {
    if (!this.soundOn || !this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    // Kick.
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.setValueAtTime(big ? 190 : 160, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.18);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    osc.connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.3);
    // Clap (filtered noise burst).
    if (!this.noiseBuf) {
      this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1400;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(big ? 0.55 : 0.4, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    n.connect(hp).connect(ng).connect(this.master!);
    n.start(t);
    n.stop(t + 0.15);
    // Sparkle on the big hit.
    if (big) [1047, 1319, 1568].forEach((f, i) => this.tone(f, t + 0.05 + i * 0.05, 0.18, 'triangle', 0.18));
  }

  /**
   * "SIX! SEVEN!" — two hyped words, each landing on a beat hit. Calls onDone when finished
   * (used to start the giggle). Works without speech too (just the beats).
   */
  sixSeven(onDone: () => void): void {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      onDone();
    };
    if (!this.soundOn) return finish();
    const rec = this.clipReady('six-seven');
    if (rec) {
      this.duck(rec.duration * 1000 + 400);
      this.playClip(rec);
      setTimeout(finish, rec.duration * 1000);
      return;
    }
    this.duck(2200);
    if (!this.speechOk()) {
      this.hit();
      setTimeout(() => this.hit(true), 380);
      setTimeout(finish, 700);
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const six = this.utter('Six!', { rate: 1.3, pitch: 1.15 });
    const seven = this.utter('Seven!', { rate: 1.2, pitch: 1.35 });
    six.onstart = () => this.hit();
    seven.onstart = () => this.hit(true);
    seven.onend = finish;
    seven.onerror = finish;
    synth.speak(six);
    synth.speak(seven);
    setTimeout(finish, 2500); // safety net if the speech engine never reports "end"
  }

  /** "TWENTY!" with a beat hit. */
  twenty(): void {
    if (!this.soundOn) return;
    const rec = this.clipReady('twenty');
    if (rec) {
      this.duck(rec.duration * 1000 + 400);
      this.playClip(rec);
      return;
    }
    this.duck(1500);
    if (!this.speechOk()) return this.hit(true);
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = this.utter('Twenty!', { rate: 1.2, pitch: 1.3 });
    u.onstart = () => this.hit(true);
    synth.speak(u);
  }

  /** Length of the giggle clip in ms, or null when the synthesized giggle is used. */
  giggleClipMs(): number | null {
    const rec = this.clipReady('giggle');
    return rec ? rec.duration * 1000 : null;
  }

  /** A cartoon "hee-hee-hee-hee" giggle, `count` bursts, GIGGLE_STEP_MS apart (or the recorded clip). */
  giggle(count: number, stepMs = 170): void {
    if (!this.soundOn || !this.ctx || this.ctx.state !== 'running') return;
    const rec = this.clip('giggle');
    if (rec) return this.playClip(rec);
    const ctx = this.ctx;
    const t0 = ctx.currentTime + 0.02;
    for (let i = 0; i < count; i++) {
      const t = t0 + (i * stepMs) / 1000;
      const f = 640 - i * 40 + Math.random() * 30;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 1.2, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.12);
      // Fast vibrato makes it sound like a laugh rather than a beep.
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 28;
      lfoGain.gain.value = f * 0.06;
      lfo.connect(lfoGain).connect(osc.frequency);
      // "ee" vowel-ish formant.
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2300;
      bp.Q.value = 1.2;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      osc.connect(bp).connect(lp).connect(g).connect(this.master!);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + 0.16);
      lfo.stop(t + 0.16);
    }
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
