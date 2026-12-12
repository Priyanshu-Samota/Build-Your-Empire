class SoundManager {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public volume = 0.45;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', delay = 0, gainScale = 0.16) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const peak = Math.max(0.01, this.volume * gainScale);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(540, 0.06, 'triangle', 0, 0.12);
  }

  playAssign() {
    this.playTone(440, 0.08, 'sine', 0, 0.14);
    this.playTone(660, 0.11, 'sine', 0.06, 0.14);
  }

  playCash() {
    this.playTone(880, 0.09, 'triangle', 0, 0.15);
    this.playTone(1174.66, 0.14, 'triangle', 0.07, 0.15);
  }

  playPrinciple() {
    this.playTone(523.25, 0.1, 'sine', 0, 0.14);
    this.playTone(659.25, 0.1, 'sine', 0.08, 0.14);
    this.playTone(783.99, 0.18, 'sine', 0.16, 0.16);
  }

  playAlert() {
    this.playTone(420, 0.12, 'sawtooth', 0, 0.08);
    this.playTone(340, 0.16, 'sawtooth', 0.12, 0.08);
  }

  playEndOfDay() {
    this.playTone(523.25, 0.18, 'triangle', 0, 0.16);
    this.playTone(659.25, 0.18, 'triangle', 0.15, 0.16);
    this.playTone(783.99, 0.28, 'triangle', 0.3, 0.18);
  }

  playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.2, 'triangle', idx * 0.09, 0.18);
    });
  }
}

export const sound = new SoundManager();
