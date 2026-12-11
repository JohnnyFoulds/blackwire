/**
 * BLACKWIRE — Suno v6 Adaptive Soundtrack, Ambient Rain Loop, Voiceover & Tactical SFX Engine.
 *
 * Zero noisy procedural white-noise hiss and zero bleepy synth background loops!
 * - Music plays real original Suno v6 MP3 songs from ./audio/tracks.json, smoothly crossfading
 *   by Campaign Phase, Police Heat, NEON PULSE Club focus, and Victory/Defeat (plus manual skip!).
 * - Ambient Rain uses the soft Suno rain loop (sfx_cyber_rain.mp3) at gentle 0.14 volume.
 * - Tactical Ops trigger real Suno SFX (EMP Blackout Pulse, Stealth Chopper Flyby) and the
 *   Blackwire Female Dispatcher Deploy Voiceover (vo_deploy.mp3), backed by clean minimal UI clicks.
 */

class BlackwireAudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxBus = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.rainOn = true;
    this.unlocked = false;

    this.manifest = null;
    this.availableTracks = new Map();
    this.availableSfx = new Map();
    this.playlistKeys = [];

    this.currentMoodKey = "briefing";
    this.currentFile = null;
    this.manualTrackOverride = false;
    this.activeAudioEl = null;
    this.rainAudioEl = null;
    this.fadeTimer = null;
    this.onTrackChange = null;
    this._loadManifest();
  }

  async _loadManifest() {
    try {
      const res = await fetch("./audio/tracks.json?v=9");
      if (!res.ok) return;
      this.manifest = await res.json();
      const dir = this.manifest.directory || "./audio/";
      const installed = new Set(this.manifest.installed || []);

      for (const [key, meta] of Object.entries(this.manifest.tracks || {})) {
        if (installed.has(meta.file)) {
          this.availableTracks.set(key, { ...meta, key, url: `${dir}${meta.file}` });
        }
      }
      for (const [key, meta] of Object.entries(this.manifest.sfx || {})) {
        if (installed.has(meta.file)) {
          this.availableSfx.set(key, { ...meta, key, url: `${dir}${meta.file}` });
        }
      }

      const rawPlaylist = this.manifest.playlist || Array.from(this.availableTracks.keys());
      this.playlistKeys = rawPlaylist.filter((k) => this.availableTracks.has(k));

      if (this.unlocked) {
        if (this.musicEnabled && !this.activeAudioEl && this.availableTracks.size > 0) {
          this._crossfadeSunoTrack(this.currentMoodKey);
        }
        this._syncRainLoop();
      }
      this._notifyTrackChange();
    } catch {
      // Manifest unavailable
    }
  }

  _notifyTrackChange() {
    if (typeof this.onTrackChange === "function") {
      this.onTrackChange(this.getNowPlayingLabel());
    }
  }

  unlock() {
    this.unlocked = true;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.value = this.sfxEnabled ? 0.55 : 0.0001;
        this.sfxBus.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && this.availableTracks.size > 0) {
      if (!this.activeAudioEl) {
        this._crossfadeSunoTrack(this.currentMoodKey);
      } else if (this.activeAudioEl.paused) {
        this.activeAudioEl.play().catch(() => {});
      }
    }
    this._syncRainLoop();
  }

  _syncRainLoop() {
    const meta = this.availableSfx.get("rain_loop");
    if (!meta) return;
    if (!this.rainAudioEl) {
      this.rainAudioEl = new Audio(meta.url);
      this.rainAudioEl.loop = true;
      this.rainAudioEl.volume = meta.volume ?? 0.14;
    }
    if (this.unlocked && this.rainOn && this.sfxEnabled) {
      if (this.rainAudioEl.paused) {
        this.rainAudioEl.play().catch(() => {});
      }
    } else if (!this.rainAudioEl.paused) {
      this.rainAudioEl.pause();
    }
  }

  setRain(isOn) {
    this.rainOn = Boolean(isOn);
    this._syncRainLoop();
  }

  setMoodState({ heat = 0, selectedType = null, outcome = null, turn = 1 } = {}) {
    let moodKey = turn <= 1 ? "briefing" : "low_heat";
    if (outcome?.status === "victory") {
      moodKey = "victory";
      this.manualTrackOverride = false;
    } else if (outcome?.status === "defeat") {
      moodKey = "defeat";
      this.manualTrackOverride = false;
    } else if (heat >= 70) {
      moodKey = "crackdown";
      if (this.currentMoodKey !== "crackdown") this.manualTrackOverride = false;
    } else if (selectedType === "nightclub" && turn > 1) {
      moodKey = "club";
    } else if (heat >= 40) {
      moodKey = "elevated_heat";
    }

    if (this.manualTrackOverride) return;

    if (moodKey !== this.currentMoodKey) {
      this.currentMoodKey = moodKey;
      if (this.unlocked && this.musicEnabled) {
        this._crossfadeSunoTrack(moodKey);
      }
      this._notifyTrackChange();
    }
  }

  nextTrack() {
    this.unlock();
    if (!this.playlistKeys.length) return this.getNowPlayingLabel();
    const curIdx = this.playlistKeys.indexOf(this.currentMoodKey);
    const nextIdx = (curIdx + 1) % this.playlistKeys.length;
    this.currentMoodKey = this.playlistKeys[nextIdx];
    this.manualTrackOverride = true;
    this.musicEnabled = true;
    this._crossfadeSunoTrack(this.currentMoodKey, true);
    this._notifyTrackChange();
    return this.getNowPlayingLabel();
  }

  getNowPlayingLabel() {
    const suno =
      this.availableTracks.get(this.currentMoodKey) ||
      this.availableTracks.get("briefing") ||
      this.availableTracks.values().next().value;
    if (suno) return `SUNO · ${suno.title}`;
    return "SUNO · Loading Tracks...";
  }

  _crossfadeSunoTrack(moodKey, forceRestart = false) {
    const meta =
      this.availableTracks.get(moodKey) ||
      this.availableTracks.get("briefing") ||
      this.availableTracks.get("low_heat");
    if (!meta || !this.musicEnabled) return;

    if (!forceRestart && this.activeAudioEl && this.currentFile === meta.file) {
      if (this.activeAudioEl.paused) {
        this.activeAudioEl.play().catch(() => {});
      }
      this._notifyTrackChange();
      return;
    }

    const prev = this.activeAudioEl;
    const prevStartVol = prev ? prev.volume : 0;
    const next = new Audio(meta.url);
    next.loop = Boolean(meta.loop);
    next.volume = 0;
    next.play().catch(() => {});
    this.activeAudioEl = next;
    this.currentFile = meta.file;

    const targetVol = meta.volume ?? 0.42;
    let step = 0;
    const steps = 20;
    clearInterval(this.fadeTimer);
    this.fadeTimer = setInterval(() => {
      step++;
      const t = step / steps;
      next.volume = Math.min(targetVol, t * targetVol);
      if (prev) prev.volume = Math.max(0, (1 - t) * prevStartVol);
      if (step >= steps) {
        clearInterval(this.fadeTimer);
        if (prev) prev.pause();
      }
    }, 85);
    this._notifyTrackChange();
  }

  _playSunoSfx(sfxKey) {
    if (!this.sfxEnabled) return false;
    const meta = this.availableSfx.get(sfxKey);
    if (!meta) return false;
    const el = new Audio(meta.url);
    el.volume = meta.volume ?? 0.45;
    el.play().catch(() => {});
    return true;
  }

  playDeployVO() {
    this.unlock();
    if (!this.sfxEnabled) return;
    this._playSunoSfx("vo_deploy");
  }

  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    if (this.sfxEnabled) this.unlock();
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(this.sfxEnabled ? 0.55 : 0.0001, this.ctx.currentTime, 0.08);
    }
    this._syncRainLoop();
    return this.sfxEnabled;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this.unlock();
      if (this.activeAudioEl) this.activeAudioEl.play().catch(() => {});
      else this._crossfadeSunoTrack(this.currentMoodKey);
    } else if (this.activeAudioEl) {
      this.activeAudioEl.pause();
    }
    return this.musicEnabled;
  }

  toggle() {
    return this.toggleSfx();
  }

  _tone(freq, dur, type = "sine", gainVal = 0.04, endFreq = null, delay = 0) {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playUnitDispatch(unit) {
    if (!this.sfxEnabled) return;
    if (unit === "chopper") {
      if (this._playSunoSfx("chopper_flyby")) return;
      for (let i = 0; i < 4; i++) this._tone(68, 0.06, "sine", 0.05, 42, i * 0.095);
    } else if (unit === "cycle") this._tone(240, 0.26, "sine", 0.038, 680, 0);
    else if (unit === "drone") this._tone(520, 0.20, "sine", 0.032, 980, 0);
    else if (unit === "apc") this._tone(96, 0.22, "triangle", 0.04, 148, 0);
    else if (unit === "av") this._tone(280, 0.26, "sine", 0.036, 460, 0);
    else this._tone(180, 0.18, "sine", 0.036, 310, 0);
  }

  click() { this._tone(740, 0.038, "sine", 0.028, 920); }
  takeover() {
    this._tone(330, 0.15, "sine", 0.042, 495, 0.05);
    this._tone(495, 0.22, "sine", 0.046, 660, 0.14);
  }
  blackout() {
    if (this._playSunoSfx("emp_blackout")) return;
    this._tone(140, 0.42, "triangle", 0.06, 36, 0.06);
  }
  wiretap() {
    this._tone(880, 0.07, "sine", 0.032, 1320, 0.06);
    this._tone(1320, 0.10, "sine", 0.032, 1760, 0.14);
  }
  persuade() {
    this._tone(440, 0.18, "sine", 0.036, 554, 0.05);
  }
  augment() {
    this._tone(523, 0.12, "sine", 0.042, 784, 0);
  }
  fail() {
    this._tone(220, 0.18, "triangle", 0.042, 130, 0);
  }
  endTurn() {
    this._tone(360, 0.12, "sine", 0.032, 480, 0);
  }
  alert() {
    this._tone(520, 0.12, "triangle", 0.038, 680, 0);
    this._tone(680, 0.14, "triangle", 0.038, 480, 0.14);
  }
}

export const sfx = new BlackwireAudioEngine();
