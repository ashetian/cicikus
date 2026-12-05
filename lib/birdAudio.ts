"use client";

type MuteListener = (muted: boolean) => void;

class BirdAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private djInterval: number | null = null;
  private djStep: number = 0;
  private listeners: Set<MuteListener> = new Set();

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    if (next) {
      this.stopDjBeat();
    }
    this.listeners.forEach((fn) => fn(this.muted));
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playChirp();
    }
    return this.muted;
  }

  public subscribe(listener: MuteListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Playful budgie "cik-cik" double chirp */
  public playChirp(pitchOffset = 0): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [0, 0.11].forEach((delay, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const base = (idx === 0 ? 1950 : 2300) + pitchOffset;
      osc.frequency.setValueAtTime(base, now + delay);
      osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + delay + 0.045);
      osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + delay + 0.09);

      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(0.14, now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.095);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.1);
    });
  }

  /** Beak grinding "gıcır-gıcır" happy sleepy sound */
  public playGrind(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(240 + (i % 2) * 55, t);
      osc.frequency.linearRampToValueAtTime(160, t + 0.05);

      filter.type = "bandpass";
      filter.frequency.setValueAtTime(900, t);
      filter.Q.setValueAtTime(4, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  /** Comic springy "boing" for puff shock or bounce */
  public playBoing(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.42);

    lfo.frequency.setValueAtTime(24, now);
    lfoGain.gain.setValueAtTime(35, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.45);
    lfo.stop(now + 0.45);
  }

  /** Rapid seed pecking ticks */
  public playPeck(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(1100 + i * 110, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.03);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.04);
    }
  }

  /** Mirror kiss "mwah-chirp" */
  public playKiss(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(750, now);
    osc.frequency.exponentialRampToValueAtTime(2450, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.18);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  /** Table item knock-off "bonk-clatter" */
  public playBonk(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Lo-fi / techno bass + synth beat for DJ Mode */
  public startDjBeat(): void {
    if (this.muted || typeof window === "undefined") return;
    this.stopDjBeat();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const bassNotes = [110, 110, 130.81, 146.83, 110, 164.81, 146.83, 130.81];
    const leadNotes = [440, 523.25, 659.25, 587.33];
    this.djStep = 0;

    const tick = () => {
      if (this.muted || !this.ctx) {
        this.stopDjBeat();
        return;
      }
      const now = this.ctx.currentTime;
      const step = this.djStep % 8;

      // Kick drum on even beats
      if (step % 2 === 0) {
        const kick = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kick.type = "sine";
        kick.frequency.setValueAtTime(145, now);
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.12);
        kGain.gain.setValueAtTime(0.22, now);
        kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        kick.connect(kGain);
        kGain.connect(this.ctx.destination);
        kick.start(now);
        kick.stop(now + 0.18);
      }

      // Techno bassline
      const bass = this.ctx.createOscillator();
      const bFilter = this.ctx.createBiquadFilter();
      const bGain = this.ctx.createGain();
      bass.type = "sawtooth";
      bass.frequency.setValueAtTime(bassNotes[step], now);
      bFilter.type = "lowpass";
      bFilter.frequency.setValueAtTime(520, now);
      bGain.gain.setValueAtTime(0.09, now);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      bass.connect(bFilter);
      bFilter.connect(bGain);
      bGain.connect(this.ctx.destination);
      bass.start(now);
      bass.stop(now + 0.18);

      // Playful budgie synth chirp on off-beats
      if (step % 2 === 1) {
        const lead = this.ctx.createOscillator();
        const lGain = this.ctx.createGain();
        lead.type = "triangle";
        const freq = leadNotes[(this.djStep >> 1) % leadNotes.length];
        lead.frequency.setValueAtTime(freq, now);
        lead.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.07);
        lGain.gain.setValueAtTime(0.06, now);
        lGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
        lead.connect(lGain);
        lGain.connect(this.ctx.destination);
        lead.start(now);
        lead.stop(now + 0.1);
      }

      this.djStep += 1;
    };

    tick();
    this.djInterval = window.setInterval(tick, 238); // ~126 BPM eighth notes
  }

  public stopDjBeat(): void {
    if (this.djInterval !== null && typeof window !== "undefined") {
      window.clearInterval(this.djInterval);
      this.djInterval = null;
    }
  }
}

export const birdAudio = new BirdAudioEngine();
