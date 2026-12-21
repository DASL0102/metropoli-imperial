class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public diceRoll() {
    const clicks = [0, 0.06, 0.13, 0.21, 0.3];
    clicks.forEach((d, idx) => {
      this.playTone(260 + idx * 55 + Math.random() * 40, 0.055, 'triangle', 0.07, d);
    });
  }

  public step(stepIndex = 0) {
    const pitch = 290 + (stepIndex % 6) * 18;
    this.playTone(pitch, 0.055, 'triangle', 0.06, 0);
  }

  public purchase() {
    this.playTone(523.25, 0.14, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.09, 0.07);
    this.playTone(783.99, 0.24, 'sine', 0.09, 0.14);
  }

  public buildConstruction(isHotel: boolean) {
    // Rhythmic stone/timber placement taps followed by architectural brass fanfare
    this.playTone(180, 0.08, 'triangle', 0.07, 0.12);
    this.playTone(240, 0.09, 'triangle', 0.075, 0.45);
    this.playTone(320, 0.11, 'triangle', 0.08, 0.85);
    if (isHotel) {
      this.playTone(440, 0.16, 'triangle', 0.08, 1.25);
      this.playTone(554.37, 0.22, 'triangle', 0.085, 1.4);
      this.playTone(659.25, 0.3, 'sine', 0.09, 1.56);
      this.playTone(880, 0.45, 'sine', 0.09, 1.72);
    } else {
      this.playTone(523.25, 0.16, 'triangle', 0.08, 1.15);
      this.playTone(659.25, 0.22, 'sine', 0.085, 1.3);
      this.playTone(783.99, 0.32, 'sine', 0.085, 1.44);
    }
  }

  public tradeProposed() {
    this.playTone(440, 0.1, 'sine', 0.06, 0);
    this.playTone(587.33, 0.16, 'sine', 0.07, 0.08);
  }

  public tradeAccepted() {
    this.playTone(523.25, 0.12, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.08, 0.08);
    this.playTone(1046.5, 0.26, 'sine', 0.085, 0.16);
  }

  public rent() {
    this.playTone(392, 0.14, 'sawtooth', 0.045, 0);
    this.playTone(311.13, 0.22, 'sawtooth', 0.045, 0.11);
  }

  public card() {
    this.playTone(440, 0.08, 'sine', 0.06, 0);
    this.playTone(587.33, 0.16, 'sine', 0.07, 0.06);
  }

  public auctionBid() {
    this.playTone(620, 0.09, 'triangle', 0.08, 0);
    this.playTone(880, 0.12, 'sine', 0.06, 0.05);
  }

  public jail() {
    this.playTone(196, 0.2, 'sawtooth', 0.05, 0);
    this.playTone(155.56, 0.32, 'sawtooth', 0.05, 0.16);
  }

  public victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.32, 'triangle', 0.09, i * 0.11);
    });
  }
}

export const soundFx = new SoundEngine();
