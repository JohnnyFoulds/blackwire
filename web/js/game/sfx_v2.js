/**
 * BLACKWIRE — 4-Layer Immersive Cyberpunk Audio Engine (WebAudio Sequencer + Suno MP3 Crossfader).
 *
 * Layer 1: Adaptive Soundtrack — Automatically plays & crossfades Suno MP3s from ./audio/tracks.json
 *          whenever installed; otherwise runs a live procedural D-minor cyberpunk synthwave sequencer
 *          (arpeggiated bassline, atmospheric Blade Runner pads, muted electro club pulse, and
 *          industrial crackdown percussion) that responds dynamically to Heat & NEON PULSE Club!
 * Layer 2: Continuous Cyberpunk Rain Bed (pink noise synced to RAIN toggle) + Sub-Bass City Hum.
 * Layer 3: Dedicated 3D Tactical Unit Dispatch & Action Foley (Tron Light Cycle turbine, Stealth
 *          Black Helicopter rotors, EMP Drone blackout boom, Armored APC rev, Flying AV glide).
 */

class BlackwireAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.rainOn = true;
    this.started = false;

    this.rainGain = null;
    this.droneGain = null;
    this.droneFilter = null;

    // Procedural Adaptive Synthwave Sequencer state
    this.seqTimer = null;
    this.seqStep = 0;

    // Suno MP3 Auto-Crossfader state
    this.manifest = null;
    this.availableTracks = new Map();
    this.currentMoodKey = "low_heat";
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
      // Pure WebAudio mode
    }
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.88;
      this.master.connect(this.ctx.destination);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.sfxEnabled ? 1.0 : 0.0001;
      this.sfxBus.connect(this.master);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.musicEnabled ? 0.78 : 0.0001;
      this.musicBus.connect(this.master);

      this._initAtmosphereBed();
      this._startSequencer();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  _initAtmosphereBed() {
    if (!this.ctx || this.started) return;
    this.started = true;

    // Filtered Stereo-Feel Pink-Noise Rain Bed (on sfxBus so it tracks SFX + RAIN toggle)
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
    rainFilter.frequency.value = 1180;
    rainFilter.Q.value = 0.65;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = this.rainOn ? 0.08 : 0.0001;
    rainSrc.connect(rainFilter).connect(this.rainGain).connect(this.sfxBus);
    rainSrc.start();

    // Warm Detuned Blade-Runner D-Minor Synth Pad (on musicBus)
    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = "lowpass";
    this.droneFilter.frequency.value = 240;
    this.droneFilter.Q.value = 2.4;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.045;
    this.droneFilter.connect(this.droneGain).connect(this.musicBus);

    const freqs = [36.71, 73.42, 73.82, 110.0];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? "sine" : "sawtooth";
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.value = idx === 0 ? 0.42 : 0.14;
      osc.connect(g).connect(this.droneFilter);
      osc.start();
    });
  }

  /** Live Adaptive Cyberpunk Synthwave Sequencer (yields automatically if a Suno MP3 is playing!) */
  _startSequencer() {
    if (this.seqTimer) return;
    // D minor cyberpunk progressions (MIDI -> Hz)
    const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const bassPatterns = {
      low_heat: [38, 0, 38, 0, 41, 0, 45, 0, 36, 0, 36, 0, 43, 0, 41, 0],
      club: [42, 42, 0, 42, 45, 0, 49, 45, 42, 42, 0, 47, 45, 0, 40, 0],
      elevated_heat: [38, 38, 45, 38, 41, 41, 45, 41, 36, 36, 43, 36, 40, 43, 45, 43],
      crackdown: [40, 40, 40, 47, 43, 43, 47, 43, 38, 38, 45, 38, 42, 42, 47, 50],
      victory: [50, 0, 54, 0, 57, 0, 62, 0, 55, 0, 59, 0, 62, 0, 66, 0],
      defeat: [36, 0, 0, 0, 39, 0, 0, 0, 35, 0, 0, 0, 36, 0, 0, 0],
    };
    const arpPatterns = {
      low_heat: [62, 0, 65, 0, 69, 0, 0, 65, 60, 0, 64, 0, 67, 0, 0, 64],
      club: [66, 0, 69, 73, 0, 69, 66, 0, 64, 0, 69, 71, 0, 69, 64, 0],
      elevated_heat: [62, 65, 69, 65, 62, 69, 74, 69, 60, 64, 67, 64, 62, 67, 69, 67],
      crackdown: [64, 67, 71, 67, 64, 71, 76, 71, 62, 66, 69, 66, 64, 69, 71, 74],
      victory: [74, 0, 78, 81, 0, 78, 74, 0, 79, 0, 83, 86, 0, 83, 79, 0],
      defeat: [60, 0, 0, 0, 63, 0, 0, 0, 59, 0, 0, 0, 60, 0, 0, 0],
    };

    const tick = () => {
      const mood = this.currentMoodKey || "low_heat";
      const stepMs = mood === "crackdown" ? 130 : mood === "club" ? 135 : mood === "elevated_heat" ? 150 : 185;
      if (this.ctx && this.ctx.state === "running" && this.musicEnabled && !this.activeAudioEl) {
        const idx = this.seqStep % 16;
        const bassNote = (bassPatterns[mood] || bassPatterns.low_heat)[idx];
        const arpNote = (arpPatterns[mood] || arpPatterns.low_heat)[idx];
        const now = this.ctx.currentTime;

        if (bassNote > 0) {
          this._musicVoice(midiHz(bassNote), stepMs * 0.0014, "sawtooth", 0.052, 420);
        }
        if (arpNote > 0) {
          this._musicVoice(midiHz(arpNote), stepMs * 0.0011, "triangle", 0.028, 1600);
        }
        // Subtle punchy synth kick on beats 0, 4, 8, 12 during Club, Elevated & Crackdown!
        if ((mood === "club" || mood === "elevated_heat" || mood === "crackdown") && idx % 4 === 0) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(118, now);
          osc.frequency.exponentialRampToValueAtTime(36, now + 0.12);
          g.gain.setValueAtTime(mood === "crackdown" ? 0.12 : 0.085, now);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
          osc.connect(g).connect(this.musicBus);
          osc.start(now);
          osc.stop(now + 0.15);
        }
        this.seqStep++;
      }
      this.seqTimer = setTimeout(tick, stepMs);
    };
    this.seqTimer = setTimeout(tick, 220);
  }

  _musicVoice(freq, dur, type, gainVal, filterHz) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(filterHz, now);
    flt.frequency.exponentialRampToValueAtTime(Math.max(120, filterHz * 0.35), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(flt).connect(g).connect(this.musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  setRain(isOn) {
    this.rainOn = Boolean(isOn);
    if (this.ctx && this.rainGain) {
      this.rainGain.gain.setTargetAtTime(this.rainOn ? 0.08 : 0.0001, this.ctx.currentTime, 0.35);
    }
  }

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

  getNowPlayingLabel() {
    const suno = this.availableTracks.get(this.currentMoodKey);
    if (suno) return `SUNO · ${suno.title}`;
    const labels = {
      low_heat: "SYNTH · Rain Over Midtown",
      club: "SYNTH · NEON PULSE Club",
      elevated_heat: "SYNTH · Firewall Breach",
      crackdown: "SYNTH · Chrome & Sirens",
      victory: "SYNTH · Crown of Glass",
      defeat: "SYNTH · Flatline Dirge",
    };
    return labels[this.currentMoodKey] || "SYNTH · New Meridian";
  }

  _crossfadeSunoTrack(moodKey) {
    const meta = this.availableTracks.get(moodKey);
    if (!meta || !this.musicEnabled) return;
    const prev = this.activeAudioEl;
    const next = new Audio(meta.url);
    next.loop = Boolean(meta.loop);
    next.volume = 0;
    next.play().catch(() => {});
    this.activeAudioEl = next;

    if (this.ctx && this.droneGain) {
      this.droneGain.gain.setTargetAtTime(0.012, this.ctx.currentTime, 0.5);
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

  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    if (this.sfxEnabled) this.unlock();
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(this.sfxEnabled ? 1.0 : 0.0001, this.ctx.currentTime, 0.1);
    }
    return this.sfxEnabled;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this.unlock();
      if (this.activeAudioEl) this.activeAudioEl.play().catch(() => {});
    } else if (this.activeAudioEl) {
      this.activeAudioEl.pause();
    }
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(this.musicEnabled ? 0.78 : 0.0001, this.ctx.currentTime, 0.15);
    }
    return this.musicEnabled;
  }

  toggle() {
    return this.toggleSfx();
  }

  _tone(freq, dur, type = "sine", gainVal = 0.08, endFreq = null, delay = 0) {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playUnitDispatch(unit) {
    if (!this.sfxEnabled) return;
    if (unit === "cycle") {
      this._tone(180, 0.42, "sawtooth", 0.07, 940, 0);
      this._tone(920, 0.32, "sine", 0.06, 320, 0.36);
    } else if (unit === "chopper") {
      for (let i = 0; i < 6; i++) {
        this._tone(74, 0.075, "triangle", 0.095, 42, i * 0.095);
      }
    } else if (unit === "drone") {
      this._tone(420, 0.34, "sawtooth", 0.045, 760, 0);
      this._tone(840, 0.25, "sine", 0.055, 1420, 0.20);
    } else if (unit === "apc") {
      this._tone(95, 0.35, "sawtooth", 0.08, 165, 0);
      this._tone(1100, 0.06, "square", 0.04, 1450, 0.22);
    } else if (unit === "av") {
      this._tone(240, 0.45, "sine", 0.07, 520, 0);
      this._tone(480, 0.35, "triangle", 0.04, 190, 0.25);
    } else {
      this._tone(140, 0.30, "triangle", 0.065, 340, 0);
    }
  }

  click() { this._tone(680, 0.055, "triangle", 0.05, 920); }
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
