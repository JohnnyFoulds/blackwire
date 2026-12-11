/**
 * Lightweight Procedural WebAudio Cyberpunk Sound Engine (0 external assets required).
 * Generates crisp UI clicks, takeover synth chords, EMP blackout booms, wiretap chirps,
 * augment chimes, and NMPD siren stings.
 */

class CyberAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.unlock();
    return this.enabled;
  }

  _tone(freq, dur, type = "sine", gainVal = 0.08, endFreq = null, delay = 0) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  click() {
    this._tone(680, 0.055, "triangle", 0.05, 920);
  }

  takeover() {
    this._tone(220, 0.22, "sawtooth", 0.07, 440, 0);
    this._tone(330, 0.26, "triangle", 0.07, 660, 0.08);
    this._tone(440, 0.35, "sine", 0.08, 880, 0.16);
  }

  blackout() {
    this._tone(160, 0.55, "sawtooth", 0.11, 32, 0);
    this._tone(90, 0.45, "square", 0.06, 28, 0.06);
  }

  wiretap() {
    this._tone(880, 0.08, "sine", 0.06, 1320, 0);
    this._tone(1180, 0.09, "sine", 0.06, 1760, 0.08);
    this._tone(1520, 0.12, "triangle", 0.05, 2040, 0.16);
  }

  persuade() {
    this._tone(392, 0.22, "sine", 0.06, 523, 0);
    this._tone(523, 0.28, "triangle", 0.06, 659, 0.10);
  }

  augment() {
    this._tone(440, 0.12, "triangle", 0.07, 660, 0);
    this._tone(660, 0.18, "sine", 0.08, 990, 0.10);
  }

  fail() {
    this._tone(210, 0.18, "sawtooth", 0.08, 120, 0);
    this._tone(150, 0.25, "square", 0.07, 78, 0.12);
  }

  endTurn() {
    this._tone(300, 0.14, "triangle", 0.05, 420, 0);
    this._tone(420, 0.18, "sine", 0.05, 540, 0.09);
  }

  alert() {
    this._tone(560, 0.14, "sawtooth", 0.06, 780, 0);
    this._tone(780, 0.16, "sawtooth", 0.06, 520, 0.14);
  }
}

export const sfx = new CyberAudio();
