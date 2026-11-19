// Procedural Web Audio API sound effects + mobile haptic feedback

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public vibrate(pattern: number | number[]) {
    if (this.muted || typeof navigator === 'undefined') return;
    if (typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.12,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(35, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCardSelect() {
    this.vibrate(12);
    this.playTone(380, 520, 0.06, 'sine', 0.07);
  }

  playCardSlide() {
    this.vibrate(15);
    this.playTone(240, 480, 0.14, 'triangle', 0.11);
    this.playTone(620, 340, 0.11, 'sine', 0.05, 0.04);
  }

  playCardFlip() {
    this.vibrate([14, 30, 18]);
    // Stage 1 tension rise -> Stage 2 reveal snap
    this.playTone(320, 580, 0.18, 'sine', 0.11);
    this.playTone(580, 880, 0.14, 'triangle', 0.12, 0.22);
  }

  playPeek() {
    this.vibrate(16);
    this.playTone(460, 560, 0.09, 'sine', 0.08);
    this.playTone(640, 740, 0.11, 'sine', 0.08, 0.07);
  }

  playCorrectCall() {
    this.vibrate([22, 35, 30]);
    this.playTone(523.25, 523.25, 0.12, 'triangle', 0.13);
    this.playTone(659.25, 659.25, 0.14, 'triangle', 0.13, 0.09);
    this.playTone(783.99, 1046.5, 0.24, 'triangle', 0.15, 0.18);
  }

  playWrongCall() {
    this.vibrate([35, 25, 45]);
    // Penalty slam thud + sting
    this.playTone(130, 55, 0.22, 'triangle', 0.18);
    this.playTone(280, 165, 0.2, 'sawtooth', 0.1, 0.04);
    this.playTone(200, 115, 0.28, 'sawtooth', 0.11, 0.16);
  }

  playPenaltySlam() {
    this.vibrate([30, 20, 40]);
    this.playTone(145, 52, 0.2, 'triangle', 0.17);
  }

  playGameOver() {
    this.vibrate([45, 30, 60]);
    this.playTone(392, 370, 0.18, 'sawtooth', 0.1);
    this.playTone(349.23, 330, 0.2, 'sawtooth', 0.1, 0.18);
    this.playTone(293.66, 210, 0.45, 'sawtooth', 0.12, 0.36);
  }
}

export const soundFx = new SoundEngine();
