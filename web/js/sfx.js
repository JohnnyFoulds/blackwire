/**
 * BLACKWIRE Procedural Cyberpunk Audio Engine (Web Audio API):
 *  - Continuous filtered-noise midnight rain ambience + occasional distant thunder
 *  - Adaptive Vangelis / Blade Runner inspired dark analog synth pad + arpeggio
 *    (automatically yields to Suno MP3 tracks when present in web/audio/tracks.json!)
 *  - Crisp zero-latency UI & Covert Op SFX (EMP sweep, Persuadertron hum, takeover hit)
 */

class CyberpunkAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.rainGain = null;
    this.enabled = false;
    this.tension = 0; // 0 calm -> 1 hostile -> 2 orbital
    this.arpTimer = null;
    this.sunoAudio = null;
    this.sunoTracks = [];
    this.sunoIndex = 0;
  }

  async init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") await this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0;
    this.master.connect(this.ctx.destination);

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.24;
    this.rainGain.connect(this.master);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.22;
    this.musicGain.connect(this.master);

    this._startRainBed();
    await this._tryLoadSuno();
    if (!this.sunoTracks.length) {
      this._startSynthScore();
    }
  }

  async toggle() {
    await this.init();
    this.enabled = !this.enabled;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.enabled ? 0.85 : 0.0, this.ctx.currentTime, 0.25);
    }
    if (this.sunoAudio) {
      if (this.enabled) this.sunoAudio.play().catch(() => {});
      else this.sunoAudio.pause();
    }
    return this.enabled;
  }

  setTension(level) {
    this.tension = level;
  }

  async _tryLoadSuno() {
    try {
      const res = await fetch("audio/tracks.json");
      if (!res.ok) return;
      const manifest = await res.json();
      const valid = [];
      for (const t of manifest.tracks || []) {
        const head = await fetch(t.file, { method: "HEAD" });
        if (head.ok) valid.push(t);
      }
      this.sunoTracks = valid;
      if (valid.length) {
        this.sunoAudio = new Audio(valid[0].file);
        this.sunoAudio.loop = false;
        this.sunoAudio.volume = 0.45;
        this.sunoAudio.addEventListener("ended", () => {
          this.sunoIndex = (this.sunoIndex + 1) % this.sunoTracks.length;
          this.sunoAudio.src = this.sunoTracks[this.sunoIndex].file;
          if (this.enabled) this.sunoAudio.play().catch(() => {});
        });
      }
    } catch {
      // Fallback gracefully to live Web Audio cyberpunk synth
    }
  }

  _startRainBed() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 1.8 + white * 0.14;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1150;
    filter.Q.value = 0.55;

    src.connect(filter);
    filter.connect(this.rainGain);
    src.start();
  }

  _startSynthScore() {
    const ctx = this.ctx;
    // Warm detuned Vangelis-style D-minor analog drone
    const freqs = [73.42, 110.0, 146.83, 220.0]; // D2, A2, D3, A3
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    filter.connect(this.musicGain);

    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = f;
      osc.detune.value = (Math.random() - 0.5) * 14;
      const g = ctx.createGain();
      g.gain.value = 0.10;
      osc.connect(g);
      g.connect(filter);
      osc.start();
    }

    // Slow moody noir arpeggio steps
    const scale = [293.66, 329.63, 349.23, 440.0, 523.25, 587.33]; // D minor pentatonic/dorian
    let step = 0;
    this.arpTimer = setInterval(() => {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const f = scale[(step * 2 + (this.tension > 0 ? 1 : 0)) % scale.length];
      step++;
      const osc = this.ctx.createOscillator();
      osc.type = this.tension > 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(f, now);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.08, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
      osc.connect(env);
      env.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 1.65);
    }, 950);
  }

  playClick() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playOp(kind, success = true) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (kind === "sabotage") {
      // EMP power-down sweep
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.55);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    } else if (kind === "persuade") {
      // Shimmering Persuadertron chord sweep
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(740, now + 0.35);
      g.gain.setValueAtTime(0.20, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    } else {
      // Deep cyberpunk impact / confirm tone
      osc.type = success ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(success ? 180 : 120, now);
      osc.frequency.exponentialRampToValueAtTime(success ? 62 : 55, now + 0.35);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    }
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  playTurn() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(330, now + 0.18);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.26);
  }
}

export const audio = new CyberpunkAudio();
