/**
 * BLACKWIRE — Pro Game Audio Mastering Bus, Dynamic Ducking & Non-Repetitive Suno v6 DJ Engine.
 *
 * Follows AAA game audio mixing standards (Sony ASWG-R001 / EBU R128 relative buses):
 *  - VO / Dialogue Bus = 0 dB Anchor (0.88 default) — always crystal clear over the mix.
 *  - Tactical SFX Bus  = -3 dB (0.64 default) — punchy EMP/Chopper/UI cues sit cleanly above music.
 *  - Music Bus         = -12 dB (0.22 default) — warm atmospheric bed that never overpowers SFX/VO.
 *  - Rain Ambience Bus = -20 dB (0.09 default) — subtle rain texture felt more than heard.
 *  - Master Bus DynamicsCompressorNode limiter prevents clipping when VO + SFX + Music stack.
 *  - Dynamic Sidechain Ducking automatically attenuates Music (-8 dB on VO, -4.5 dB on major SFX)
 *    and smoothly restores afterward.
 *  - Non-Repetitive Auto-DJ: songs NEVER loop endlessly! When a song ends, plays 5.5s of quiet
 *    neon rain atmosphere, then selects a fresh track from the 9-song Suno library (avoiding last 3).
 */

const MIX_STORAGE_KEY = "blackwire_audio_mix_v1";

const DEFAULT_MIX = {
  music: 0.22,
  sfx: 0.64,
  vo: 0.88,
  rain: 0.09,
};

class BlackwireAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterComp = null;
    this.musicBus = null;
    this.musicDuckBus = null;
    this.sfxBus = null;
    this.voBus = null;
    this.rainBus = null;

    this.mix = this._loadMix();
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.rainOn = true;
    this.unlocked = false;

    this.manifest = null;
    this.availableTracks = new Map();
    this.availableSfx = new Map();
    this.playlistKeys = [];
    this.pools = {};

    this.currentMood = "title";
    this.currentTrackKey = "gridline_overture";
    this.recentHistory = [];
    this.manualTrackOverride = false;

    this.activeAudioEl = null;
    this.rainAudioEl = null;
    this.fadeTimer = null;
    this.breatherTimer = null;
    this.duckReleaseTimer = null;
    this.duckFactor = 1.0;

    this.onTrackChange = null;
    this._loadManifest();
  }

  _loadMix() {
    try {
      const raw = localStorage.getItem(MIX_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          music: typeof parsed.music === "number" ? parsed.music : DEFAULT_MIX.music,
          sfx: typeof parsed.sfx === "number" ? parsed.sfx : DEFAULT_MIX.sfx,
          vo: typeof parsed.vo === "number" ? parsed.vo : DEFAULT_MIX.vo,
          rain: typeof parsed.rain === "number" ? parsed.rain : DEFAULT_MIX.rain,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return { ...DEFAULT_MIX };
  }

  _saveMix() {
    try {
      localStorage.setItem(MIX_STORAGE_KEY, JSON.stringify(this.mix));
    } catch {
      // Ignore storage errors
    }
  }

  getMixLevels() {
    return { ...this.mix };
  }

  setBusLevel(bus, value) {
    const v = Math.max(0, Math.min(1, Number(value) || 0));
    if (!(bus in this.mix)) return;
    this.mix[bus] = v;
    this._saveMix();
    this._applyBusGains();
  }

  resetMix() {
    this.mix = { ...DEFAULT_MIX };
    this._saveMix();
    this._applyBusGains();
    return this.getMixLevels();
  }

  _applyBusGains() {
    const now = this.ctx ? this.ctx.currentTime : 0;
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(this.musicEnabled ? this.mix.music : 0.0001, now, 0.06);
    } else if (this.activeAudioEl) {
      const meta = this.availableTracks.get(this.currentTrackKey);
      this.activeAudioEl.volume = this.musicEnabled ? Math.min(1, this.mix.music * (meta?.trim ?? 0.92) * this.duckFactor) : 0;
    }
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(this.sfxEnabled ? this.mix.sfx : 0.0001, now, 0.05);
    }
    if (this.voBus && this.ctx) {
      this.voBus.gain.setTargetAtTime(this.sfxEnabled ? this.mix.vo : 0.0001, now, 0.05);
    }
    if (this.rainBus && this.ctx) {
      const rainTarget = this.rainOn && this.sfxEnabled ? this.mix.rain : 0.0001;
      this.rainBus.gain.setTargetAtTime(rainTarget, now, 0.15);
    } else if (this.rainAudioEl) {
      this.rainAudioEl.volume = this.rainOn && this.sfxEnabled ? this.mix.rain : 0;
    }
  }

  /** Dynamic sidechain ducking — temporarily steps music back so VO & major SFX stay razor-clear */
  duckMusic(factor = 0.42, holdMs = 2600) {
    this.duckFactor = Math.min(this.duckFactor, factor);
    if (this.musicDuckBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicDuckBus.gain.cancelScheduledValues(now);
      this.musicDuckBus.gain.setTargetAtTime(this.duckFactor, now, 0.08);
    } else if (this.activeAudioEl) {
      const meta = this.availableTracks.get(this.currentTrackKey);
      this.activeAudioEl.volume = Math.min(1, this.mix.music * (meta?.trim ?? 0.92) * this.duckFactor);
    }
    clearTimeout(this.duckReleaseTimer);
    this.duckReleaseTimer = setTimeout(() => {
      this.duckFactor = 1.0;
      if (this.musicDuckBus && this.ctx) {
        const now = this.ctx.currentTime;
        this.musicDuckBus.gain.setTargetAtTime(1.0, now, 0.45);
      } else if (this.activeAudioEl) {
        const meta = this.availableTracks.get(this.currentTrackKey);
        this.activeAudioEl.volume = Math.min(1, this.mix.music * (meta?.trim ?? 0.92));
      }
    }, holdMs);
  }

  async _loadManifest() {
    try {
      const res = await fetch("./audio/tracks.json?v=10");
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
      this.pools = this.manifest.pools || {};

      if (!this.availableTracks.has(this.currentTrackKey) && this.playlistKeys.length) {
        this.currentTrackKey = this.playlistKeys[0];
      }

      if (this.unlocked) {
        if (this.musicEnabled && !this.activeAudioEl && this.availableTracks.size > 0) {
          this._playTrack(this.currentTrackKey);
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

  _ensureContext() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();

    // Master limiter / compressor (-1 dBTP style glue preventing stacked peaks from clipping)
    this.masterComp = this.ctx.createDynamicsCompressor();
    this.masterComp.threshold.value = -8;
    this.masterComp.knee.value = 12;
    this.masterComp.ratio.value = 6;
    this.masterComp.attack.value = 0.004;
    this.masterComp.release.value = 0.18;
    this.masterComp.connect(this.ctx.destination);

    // 4 Independent Mix Buses
    this.musicDuckBus = this.ctx.createGain();
    this.musicDuckBus.gain.value = 1.0;
    this.musicDuckBus.connect(this.masterComp);

    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.musicEnabled ? this.mix.music : 0.0001;
    this.musicBus.connect(this.musicDuckBus);

    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = this.sfxEnabled ? this.mix.sfx : 0.0001;
    this.sfxBus.connect(this.masterComp);

    this.voBus = this.ctx.createGain();
    this.voBus.gain.value = this.sfxEnabled ? this.mix.vo : 0.0001;
    this.voBus.connect(this.masterComp);

    this.rainBus = this.ctx.createGain();
    this.rainBus.gain.value = this.rainOn && this.sfxEnabled ? this.mix.rain : 0.0001;
    this.rainBus.connect(this.masterComp);
  }

  unlock() {
    this.unlocked = true;
    this._ensureContext();
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && this.availableTracks.size > 0) {
      if (!this.activeAudioEl) {
        this._playTrack(this.currentTrackKey);
      } else if (this.activeAudioEl.paused && !this.breatherTimer) {
        this.activeAudioEl.play().catch(() => {});
      }
    }
    this._syncRainLoop();
  }

  _routeElementToBus(el, busNode) {
    if (!this.ctx || !busNode) return false;
    try {
      const src = this.ctx.createMediaElementSource(el);
      src.connect(busNode);
      return true;
    } catch {
      return false;
    }
  }

  _syncRainLoop() {
    const meta = this.availableSfx.get("rain_loop");
    if (!meta) return;
    if (!this.rainAudioEl) {
      this.rainAudioEl = new Audio(meta.url);
      this.rainAudioEl.loop = true;
      const routed = this._routeElementToBus(this.rainAudioEl, this.rainBus);
      this.rainAudioEl.volume = routed ? 1.0 : this.mix.rain;
    }
    if (this.unlocked && this.rainOn && this.sfxEnabled) {
      if (this.rainAudioEl.paused) {
        this.rainAudioEl.play().catch(() => {});
      }
    } else if (!this.rainAudioEl.paused) {
      this.rainAudioEl.pause();
    }
    this._applyBusGains();
  }

  setRain(isOn) {
    this.rainOn = Boolean(isOn);
    this._syncRainLoop();
  }

  /** Pick a track from the mood pool that wasn't played in the last 3 songs! */
  _pickFreshTrackForMood(mood) {
    const pool = (this.pools[mood] || this.playlistKeys).filter((k) => this.availableTracks.has(k));
    if (!pool.length) return this.playlistKeys[0] || this.currentTrackKey;
    const fresh = pool.filter((k) => !this.recentHistory.includes(k));
    if (fresh.length > 0) return fresh[0];
    const notCurrent = pool.filter((k) => k !== this.currentTrackKey);
    return notCurrent.length > 0 ? notCurrent[0] : pool[0];
  }

  setMoodState({ heat = 0, selectedType = null, outcome = null, turn = 1, inMenu = false } = {}) {
    let mood = inMenu ? "title" : "low_heat";
    if (outcome?.status === "victory") {
      mood = "victory";
      this.manualTrackOverride = false;
    } else if (outcome?.status === "defeat") {
      mood = "defeat";
      this.manualTrackOverride = false;
    } else if (heat >= 70) {
      mood = "crackdown";
      if (this.currentMood !== "crackdown") this.manualTrackOverride = false;
    } else if (!inMenu && selectedType === "nightclub" && turn > 1) {
      mood = "club";
    } else if (heat >= 40) {
      mood = "elevated_heat";
    }

    const moodChanged = mood !== this.currentMood;
    this.currentMood = mood;

    if (this.manualTrackOverride) return;

    // Only crossfade on genuine mood shift if the currently playing track isn't already in the new mood's pool
    const targetPool = this.pools[mood] || this.playlistKeys;
    if (moodChanged && !targetPool.includes(this.currentTrackKey)) {
      const nextKey = this._pickFreshTrackForMood(mood);
      if (this.unlocked && this.musicEnabled) {
        this._playTrack(nextKey);
      } else {
        this.currentTrackKey = nextKey;
        this._notifyTrackChange();
      }
    }
  }

  nextTrack() {
    this.unlock();
    clearTimeout(this.breatherTimer);
    this.breatherTimer = null;
    if (!this.playlistKeys.length) return this.getNowPlayingLabel();
    const curIdx = this.playlistKeys.indexOf(this.currentTrackKey);
    const nextIdx = (curIdx + 1) % this.playlistKeys.length;
    this.manualTrackOverride = true;
    this.musicEnabled = true;
    this._applyBusGains();
    this._playTrack(this.playlistKeys[nextIdx], true);
    return this.getNowPlayingLabel();
  }

  getNowPlayingLabel() {
    if (this.breatherTimer) return "RAIN · City Ambience";
    const suno =
      this.availableTracks.get(this.currentTrackKey) ||
      this.availableTracks.values().next().value;
    if (suno) return `SUNO · ${suno.title}`;
    return "SUNO · Loading Tracks...";
  }

  _playTrack(trackKey, forceRestart = false) {
    const meta = this.availableTracks.get(trackKey) || this.availableTracks.values().next().value;
    if (!meta || !this.musicEnabled) return;

    clearTimeout(this.breatherTimer);
    this.breatherTimer = null;

    if (!forceRestart && this.activeAudioEl && this.currentTrackKey === meta.key && !this.activeAudioEl.ended) {
      if (this.activeAudioEl.paused) this.activeAudioEl.play().catch(() => {});
      this._notifyTrackChange();
      return;
    }

    this.currentTrackKey = meta.key;
    this.recentHistory = [meta.key, ...this.recentHistory.filter((k) => k !== meta.key)].slice(0, 3);

    const prev = this.activeAudioEl;
    const prevStartVol = prev ? prev.volume : 0;

    const next = new Audio(meta.url);
    next.loop = false; // NEVER loop the same song endlessly!
    const routed = this._routeElementToBus(next, this.musicBus);
    const targetVol = routed ? (meta.trim ?? 0.92) : Math.min(1, this.mix.music * (meta.trim ?? 0.92) * this.duckFactor);
    next.volume = 0;

    // When this song finishes naturally, take a 5.5s atmospheric neon-rain breather, then queue a fresh track!
    next.addEventListener("ended", () => {
      if (this.activeAudioEl !== next || !this.musicEnabled) return;
      this.manualTrackOverride = false;
      this.breatherTimer = setTimeout(() => {
        this.breatherTimer = null;
        if (!this.musicEnabled) return;
        const freshKey = this._pickFreshTrackForMood(this.currentMood);
        this._playTrack(freshKey, true);
      }, 5500);
      this._notifyTrackChange();
    });

    next.play().catch(() => {});
    this.activeAudioEl = next;

    let step = 0;
    const steps = 22;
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

  _playSunoOneShot(sfxKey, isVoice = false, duckFactor = 0.56, duckHoldMs = 2400) {
    if (!this.sfxEnabled) return false;
    const meta = this.availableSfx.get(sfxKey);
    if (!meta) return false;
    this._ensureContext();
    const el = new Audio(meta.url);
    const targetBus = isVoice ? this.voBus : this.sfxBus;
    const routed = this._routeElementToBus(el, targetBus);
    const busFallback = isVoice ? this.mix.vo : this.mix.sfx;
    el.volume = routed ? (meta.trim ?? 0.95) : Math.min(1, busFallback * (meta.trim ?? 0.95));
    if (duckFactor < 1.0) this.duckMusic(duckFactor, duckHoldMs);
    el.play().catch(() => {});
    return true;
  }

  playDeployVO() {
    this.unlock();
    if (!this.sfxEnabled) return;
    // Strong -8.5 dB dialogue ducking while female cyber-dispatcher speaks!
    this._playSunoOneShot("vo_deploy", true, 0.36, 5200);
  }

  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    if (this.sfxEnabled) this.unlock();
    this._applyBusGains();
    this._syncRainLoop();
    return this.sfxEnabled;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    this._applyBusGains();
    if (this.musicEnabled) {
      this.unlock();
      if (this.activeAudioEl && !this.activeAudioEl.ended) this.activeAudioEl.play().catch(() => {});
      else this._playTrack(this.currentTrackKey, true);
    } else if (this.activeAudioEl) {
      this.activeAudioEl.pause();
      clearTimeout(this.breatherTimer);
      this.breatherTimer = null;
    }
    this._notifyTrackChange();
    return this.musicEnabled;
  }

  toggle() {
    return this.toggleSfx();
  }

  /** Clean, controlled minimal UI & tactical micro-tones routed through sfxBus */
  _tone(freq, dur, type = "sine", gainVal = 0.14, endFreq = null, delay = 0) {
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
    g.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playUnitDispatch(unit) {
    if (!this.sfxEnabled) return;
    if (unit === "chopper") {
      if (this._playSunoOneShot("chopper_flyby", false, 0.56, 3200)) return;
      for (let i = 0; i < 4; i++) this._tone(68, 0.06, "sine", 0.16, 42, i * 0.095);
    } else if (unit === "cycle") this._tone(240, 0.24, "sine", 0.11, 680, 0);
    else if (unit === "drone") this._tone(520, 0.20, "sine", 0.10, 980, 0);
    else if (unit === "apc") this._tone(96, 0.22, "triangle", 0.13, 148, 0);
    else if (unit === "av") this._tone(280, 0.24, "sine", 0.11, 460, 0);
    else this._tone(180, 0.18, "sine", 0.11, 310, 0);
  }

  click() { this._tone(780, 0.036, "sine", 0.085, 960); }
  takeover() {
    this.duckMusic(0.65, 1600);
    this._tone(330, 0.15, "sine", 0.13, 495, 0.05);
    this._tone(495, 0.24, "sine", 0.15, 660, 0.14);
  }
  blackout() {
    if (this._playSunoOneShot("emp_blackout", false, 0.45, 3600)) return;
    this.duckMusic(0.55, 2200);
    this._tone(140, 0.42, "triangle", 0.18, 36, 0.06);
  }
  wiretap() {
    this._tone(880, 0.07, "sine", 0.10, 1320, 0.06);
    this._tone(1320, 0.10, "sine", 0.10, 1760, 0.14);
  }
  persuade() {
    this._tone(440, 0.18, "sine", 0.11, 554, 0.05);
  }
  augment() {
    this._tone(523, 0.12, "sine", 0.13, 784, 0);
    this._tone(784, 0.16, "sine", 0.11, 1046, 0.10);
  }
  hint() {
    this._tone(660, 0.09, "sine", 0.09, 880, 0);
  }
  fail() {
    this._tone(220, 0.18, "triangle", 0.14, 130, 0);
  }
  endTurn() {
    this._tone(360, 0.12, "sine", 0.10, 480, 0);
  }
  alert() {
    this.duckMusic(0.62, 1800);
    this._tone(520, 0.12, "triangle", 0.13, 680, 0);
    this._tone(680, 0.14, "triangle", 0.13, 480, 0.14);
  }
}

export const sfx = new BlackwireAudioEngine();
