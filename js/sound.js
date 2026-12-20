/**
 * Synthétiseur Web Audio léger et chaleureux pour Gare & Quai.
 * Aucun fichier audio externe requis ; activable/désactivable à tout moment.
 */

class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, startOffset, duration, type = 'sine', volume = 0.08) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  cardPick() {
    this._tone(440, 0, 0.08, 'triangle', 0.06);
    this._tone(587.33, 0.05, 0.1, 'triangle', 0.05);
  }

  seniorBell() {
    this._tone(659.25, 0, 0.14, 'sine', 0.07);
    this._tone(880, 0.09, 0.22, 'sine', 0.07);
  }

  trainDispatch() {
    // Jingle ferroviaire doux à 4 notes (hommage aux annonces de gare !)
    const notes = [523.25, 659.25, 587.33, 783.99];
    notes.forEach((n, i) => {
      this._tone(n, i * 0.11, 0.28, 'sine', 0.07);
    });
  }

  skedaddle() {
    this._tone(698.46, 0, 0.09, 'triangle', 0.06);
    this._tone(932.33, 0.06, 0.14, 'triangle', 0.06);
  }

  eventAlert() {
    this._tone(392, 0, 0.16, 'triangle', 0.08);
    this._tone(349.23, 0.14, 0.24, 'triangle', 0.08);
  }

  crisisResolved() {
    this._tone(523.25, 0, 0.12, 'sine', 0.07);
    this._tone(659.25, 0.09, 0.12, 'sine', 0.07);
    this._tone(783.99, 0.18, 0.25, 'sine', 0.08);
  }

  angryWarn() {
    this._tone(220, 0, 0.16, 'sawtooth', 0.04);
    this._tone(185, 0.12, 0.2, 'sawtooth', 0.04);
  }

  victory() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((n, i) => {
      this._tone(n, i * 0.1, 0.45, 'sine', 0.08);
    });
  }
}

export const sfx = new SoundFX();
