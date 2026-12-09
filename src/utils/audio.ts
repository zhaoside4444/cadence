// Web Audio API synthesizer for offline gym countdown cues

class WorkoutAudioEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainPeak = 0.25, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public countdownTick() {
    this.playTone(660, 0.09, 'triangle', 0.22);
  }

  public workStart() {
    this.playTone(880, 0.14, 'sine', 0.3, 0);
    this.playTone(1174.66, 0.18, 'sine', 0.32, 0.14);
  }

  public restStart() {
    this.playTone(523.25, 0.18, 'sine', 0.26, 0);
    this.playTone(392.0, 0.22, 'sine', 0.24, 0.16);
  }

  public intervalBeep() {
    this.playTone(987.77, 0.22, 'sine', 0.32);
  }

  public completeFanfare() {
    this.playTone(523.25, 0.14, 'sine', 0.28, 0);
    this.playTone(659.25, 0.14, 'sine', 0.28, 0.14);
    this.playTone(783.99, 0.14, 'sine', 0.28, 0.28);
    this.playTone(1046.5, 0.36, 'sine', 0.35, 0.42);
  }
}

export const audioEngine = new WorkoutAudioEngine();
