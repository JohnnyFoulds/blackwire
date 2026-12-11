/**
 * BLACKWIRE — 4-Layer Immersive Cyberpunk Audio Engine (WebAudio + Suno MP3 Auto-Crossfader).
 *
 * Layer 1: Adaptive Suno Soundtrack (auto-loads any MP3s listed in ./audio/tracks.json & crossfades
 *          by Heat / NEON PULSE Club / Victory / Defeat) + seamless procedural dark-synth pad fallback!
 * Layer 2: Continuous Live Cyberpunk Rain & Deep Sub-Bass City Hum (dynamically synced to RAIN toggle & Heat!)
 * Layer 3: Distinct Tactile Unit Dispatch & Operation Foley (Light Cycle turbine, Black Chopper rotors,
 *          EMP Drone discharge, Armored APC rev, Flying AV sweep, Wiretap telemetry, Augment chime).
 */

class BlackwireAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.rainOn = true;
    this.started = false;

    // Layer 2: Procedural Rain + Dark-Synth City Drone nodes
    this.rainGain = null;
    this.droneGain = null;
    this.droneFilter = null;

    // Layer 1: Suno MP3 Adaptive Music Crossfader
    this.manifest = null;
    this.availableTracks = new Map();
    this.currentMoodKey = null;
    this.activeAudioEl = null;
    this.fadeTimer = null;
    this._loadManifest();
  }

  async _loadManifest() {
    try {
      const res = await fetch("./audio/tracks.json");
      if (!res.ok) return;
      this.manifest = await res.json();
      const dir = this.manifest.directory || "./audio/";
      const installed = new Set(this.manifest.installed || []);
      for (const [key, meta] of Object.entries(this.manifest.tracks || {})) {
        if (installed.has(meta.file)) {
          this.availableTracks.set(key, { ...meta, url: `${dir}${meta.file}` });
        }
      }
    } catch {
      // Offline or manifest unavailable — pure WebAudio mode
    }
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.85 : 0.0;
      this.master.connect(this.ctx.destination);
      this._initAtmosphereBed();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  /** Build continuous filtered pink-noise cyberpunk rain + moody D-minor analog city drone */
  _initAtmosphereBed() {
    if (!this.ctx || this.started) return;
    this.started = true;

    // 1. Real-time Pink-Noise Cyberpunk Rain Bed (2-second seamless buffer)
    const sampleRate = this.ctx.sampleRate;
    const bufLen = sampleRate * 2;
    const rainBuf = this.ctx.createBuffer(1, bufLen, sampleRate);
    const out = rainBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      out[i] = (b0 + b1 + b2 + white * 0.035) * 0.45;
    }
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = rainBuf;
    rainSrc.loop = true;

    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 1150;
    rainFilter.Q.value = 0.65;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = this.rainOn ? 0.09 : 0.0001;
    rainSrc.connect(rainFilter).connect(this.rainGain).connect(this.master);
    rainSrc.start();

    // 2. Deep Blade-Runner / 1993 Syndicate D-Minor Analog City Synth Pad (ducks when Suno MP3 plays!)
    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = "lowpass";
    this.droneFilter.frequency.value = 260;
    this.droneFilter.Q.value = 2.2;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.055;
    this.droneFilter.connect(this.droneGain).connect(this.master);

    // Warm detuned D1 (36.7Hz), D2 (73.4Hz), A2 (110Hz) analog drone
    const freqs = [36.71, 73.42, 73.85, 110.0];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? "sine" : "sawtooth";
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.value = idx === 0 ? 0.42 : 0.16;
      osc.connect(g).connect(this.droneFilter);
      osc.start();
    });
  }

  setRain(isOn) {
    this.rainOn = Boolean(isOn);
    if (this.ctx && this.rainGain) {
      this.rainGain.gain.setTargetAtTime(this.rainOn ? 0.09 : 0.0001, this.ctx.currentTime, 0.35);
    }
  }

  /** Adapt music mood & drone filter dynamically to Heat, NEON PULSE Club focus, and Victory/Defeat */
  setMoodState({ heat = 0, selectedType = null, outcome = null } = {}) {
    let moodKey = "low_heat";
    if (outcome?.status === "victory") moodKey = "victory";
    else if (outcome?.status === "defeat") moodKey = "defeat";
    else if (heat >= 70) moodKey = "crackdown";
    else if (selectedType === "nightclub") moodKey = "club";
    else if (heat >= 40) moodKey = "elevated_heat";

    if (this.ctx && this.droneFilter) {
      const cutoff = moodKey === "crackdown" ? 560 : moodKey === "elevated_heat" ? 390 : moodKey === "club" ? 440 : 240;
      this.droneFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.6);
    }

    if (moodKey !== this.currentMoodKey) {
      this.currentMoodKey = moodKey;
      this._crossfadeSunoTrack(moodKey);
    }
  }

  _crossfadeSunoTrack(moodKey) {
    const meta = this.availableTracks.get(moodKey);
    if (!meta || !this.enabled) return;
    const prev = this.activeAudioEl;
    const next = new Audio(meta.url);
    next.loop = Boolean(meta.loop);
    next.volume = 0;
    next.play().catch(() => {});
    this.activeAudioEl = next;

    // Duck procedural drone underneath real Suno soundtrack!
    if (this.ctx && this.droneGain) {
      this.droneGain.gain.setTargetAtTime(0.015, this.ctx.currentTime, 0.5);
    }

    const targetVol = meta.volume ?? 0.4;
    let step = 0;
    const steps = 20;
    clearInterval(this.fadeTimer);
    this.fadeTimer = setInterval(() => {
      step++;
      const t = step / steps;
      next.volume = Math.min(targetVol, t * targetVol);
      if (prev) prev.volume = Math.max(0, (1 - t) * targetVol);
      if (step >= steps) {
        clearInterval(this.fadeTimer);
        if (prev) prev.pause();
      }
    }, 85);
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
      if (this.master && this.ctx) this.master.gain.setTargetAtTime(0.85, this.ctx.currentTime, 0.12);
      if (this.activeAudioEl) this.activeAudioEl.play().catch(() => {});
    } else {
      if (this.master && this.ctx) this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      if (this.activeAudioEl) this.activeAudioEl.pause();
    }
    return this.enabled;
  }

  _tone(freq, dur, type = "sine", gainVal = 0.08, endFreq = null, delay = 0) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /** Dedicated tactical unit dispatch sound signatures! */
  playUnitDispatch(unit) {
    if (!this.enabled) return;
    if (unit === "cycle") {
      // Tron Light Cycle electric turbine spool + Doppler neon whoosh!
      this._tone(180, 0.42, "sawtooth", 0.07, 940, 0);
      this._tone(920, 0.32, "sine", 0.06, 320, 0.36);
    } else if (unit === "chopper") {
      // Stealth Black Helicopter rhythmic rotor thumps!
      for (let i = 0; i < 6; i++) {
        this._tone(74, 0.075, "triangle", 0.095, 42, i * 0.095);
      }
    } else if (unit === "drone") {
      // Quad-rotor EMP Drone buzz + capacitor charge!
      this._tone(420, 0.34, "sawtooth", 0.045, 760, 0);
      this._tone(840, 0.25, "sine", 0.055, 1420, 0.20);
    } else if (unit === "apc") {
      // Heavy Armored Enforcer APC rev + tactical radio chirp
      this._tone(95, 0.35, "sawtooth", 0.08, 165, 0);
      this._tone(1100, 0.06, "square", 0.04, 1450, 0.22);
    } else if (unit === "av") {
      // Sleek Corporate Flying AV aero-thruster glide
      this._tone(240, 0.45, "sine", 0.07, 520, 0);
      this._tone(480, 0.35, "triangle", 0.04, 190, 0.25);
    } else {
      // Spinner coupe electric drive hum
      this._tone(140, 0.30, "triangle", 0.065, 340, 0);
    }
  }

  click() {
    this._tone(680, 0.055, "triangle", 0.05, 920);
  }

  takeover() {
    this._tone(220, 0.22, "sawtooth", 0.07, 440, 0.14);
    this._tone(330, 0.26, "triangle", 0.07, 660, 0.22);
    this._tone(440, 0.38, "sine", 0.08, 880, 0.30);
  }

  blackout() {
    this._tone(175, 0.62, "sawtooth", 0.12, 28, 0.12);
    this._tone(95, 0.50, "square", 0.065, 24, 0.18);
  }

  wiretap() {
    this._tone(880, 0.08, "sine", 0.06, 1320, 0.12);
    this._tone(1180, 0.09, "sine", 0.06, 1760, 0.20);
    this._tone(1520, 0.12, "triangle", 0.05, 2040, 0.28);
  }

  persuade() {
    this._tone(392, 0.22, "sine", 0.06, 523, 0.10);
    this._tone(523, 0.28, "triangle", 0.06, 659, 0.20);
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

export const sfx = new BlackwireAudioEngine();
