/**
 * BLACKWIRE — Strict Single-Track Adaptive Soundtrack Player + Gapless Ambient Crossfader + Tactical SFX.
 *
 * Architecture:
 *  1. STRICT SINGLE-TRACK MUSIC ENGINE (Impossible for two songs to play simultaneously!):
 *     - Maintains an explicit registry of live music Audio elements (`liveMusicEls`).
 *     - Every track switch, pause, or mode change cleanly fades out & disposes all prior music decks.
 *     - Supports **FOCUS Mode** (calm ambient & instrumental tracks only — default!) and **FULL Mode**
 *       (all 10 tracks: ambient, instrumentals, and vocal tracks), always strictly ONE track at a time.
 *     - **Gapless Equal-Power Crossfade Looping** for short ambient clips (`Midnight Rain (Ambient)`):
 *       trims MP3 encoder silence head/tail and crossfades Deck A -> Deck B over 2.6s BEFORE the end,
 *       producing zero dead-air gaps and zero audible loop seams!
 *  2. PURPOSEFUL, NON-MUSICAL GAME SFX (Clean 3-Bus Mastering: Voice > SFX > Music + Sidechain Ducking):
 *     - UI feedback clicks & camera jumps, Light Cycle turbine rev, Helicopter rotor flyby, EMP Drone
 *       discharge, Armored APC engine + siren chirp, Spinner hover drop, Cash Siphon cred-chip cascade,
 *       Intel data-burst, Territory capture lock, Cyberware hydraulic latch, Heal bio-scan, End Turn relay,
 *       and Tactical Alert pings.
 */

const MIX_STORAGE_KEY = "blackwire_audio_mix_v3";

const DEFAULT_MIX = {
  music: 0.34,
  sfx: 0.68,
  vo: 0.88,
};

class BlackwireAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterComp = null;
    this.musicBus = null;
    this.musicDuckBus = null;
    this.sfxBus = null;
    this.voBus = null;

    this.mix = this._loadMix();
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.unlocked = false;

    this.manifest = null;
    this.availableTracks = new Map();
    this.availableSfx = new Map();
    this.playlistKeys = [];
    this.focusKeys = [];
    this.themePlaylists = {};
    this.themeFocusPlaylists = {};
    this.pools = {};
    this.themePools = {};

    // Media player state: FULL vocal/anthemic soundtrack ON by default (FOC is 1-click calm ambient toggle!)
    this.cityTheme = "noir"; // "noir" | "grid"
    this.focusMode = false;
    this.shuffleOn = true;
    this.shuffleBag = [];
    this.playHistory = [];
    this.currentMood = "title";
    this.currentTrackKey = "neon_meridian_theme";
    this.manualTrackOverride = false;
    this.ambientCycleCount = 0;

    // Strict single-channel music deck tracking (prevents two songs from EVER overlapping!)
    this.activeAudioEl = null;
    this.liveMusicEls = new Set();
    this.fadeTimers = new Set();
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
      this.activeAudioEl.volume = this.musicEnabled ? Math.min(1, this.mix.music * (meta?.trim ?? 0.90) * this.duckFactor) : 0;
    }
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(this.sfxEnabled ? this.mix.sfx : 0.0001, now, 0.05);
    }
    if (this.voBus && this.ctx) {
      this.voBus.gain.setTargetAtTime(this.sfxEnabled ? this.mix.vo : 0.0001, now, 0.05);
    }
  }

  /** Dynamic sidechain ducking — smoothly dips Music while Voice or major SFX punch through */
  duckMusic(factor = 0.44, holdMs = 2400) {
    this.duckFactor = Math.min(this.duckFactor, factor);
    if (this.musicDuckBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicDuckBus.gain.cancelScheduledValues(now);
      this.musicDuckBus.gain.setTargetAtTime(this.duckFactor, now, 0.07);
    } else if (this.activeAudioEl) {
      const meta = this.availableTracks.get(this.currentTrackKey);
      this.activeAudioEl.volume = Math.min(1, this.mix.music * (meta?.trim ?? 0.90) * this.duckFactor);
    }
    clearTimeout(this.duckReleaseTimer);
    this.duckReleaseTimer = setTimeout(() => {
      this.duckFactor = 1.0;
      if (this.musicDuckBus && this.ctx) {
        const now = this.ctx.currentTime;
        this.musicDuckBus.gain.setTargetAtTime(1.0, now, 0.45);
      } else if (this.activeAudioEl) {
        const meta = this.availableTracks.get(this.currentTrackKey);
        this.activeAudioEl.volume = Math.min(1, this.mix.music * (meta?.trim ?? 0.90));
      }
    }, holdMs);
  }

  _activeKeys() {
    const themeMap = this.focusMode ? this.themeFocusPlaylists : this.themePlaylists;
    const themed = themeMap?.[this.cityTheme];
    if (Array.isArray(themed) && themed.length) return themed;
    const keys = this.focusMode && this.focusKeys.length ? this.focusKeys : this.playlistKeys;
    return keys.length ? keys : this.playlistKeys;
  }

  _activePools() {
    return this.themePools?.[this.cityTheme] || this.pools || {};
  }

  /** Switch soundtrack & tactical SFX palette live between "noir" and "grid" worlds! */
  setCityTheme(themeKey, crossfadeNow = true) {
    const key = themeKey === "grid" ? "grid" : "noir";
    const changed = this.cityTheme !== key;
    this.cityTheme = key;
    const active = this._activeKeys();
    const heroKey =
      active[0] ||
      (key === "grid"
        ? this.focusMode
          ? "obsidian_pulse"
          : "grid_horizon_overture"
        : this.focusMode
        ? "midtown_rain_noir"
        : "neon_meridian_theme");

    this._refillShuffleBag(heroKey);

    if (changed || !active.includes(this.currentTrackKey)) {
      this.manualTrackOverride = false;
      this.ambientCycleCount = 0;
      if (crossfadeNow && this.unlocked && this.musicEnabled && this.availableTracks.has(heroKey)) {
        this._playTrack(heroKey, true, 1400);
      } else {
        this.currentTrackKey = this.availableTracks.has(heroKey) ? heroKey : heroKey;
        this._notifyTrackChange();
      }
    } else {
      this._notifyTrackChange();
    }
    return this.cityTheme;
  }

  _refillShuffleBag(excludeKey = null) {
    const base = this._activeKeys();
    const items = base.filter((k) => k !== excludeKey);
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    this.shuffleBag = items;
  }

  _dequeueNextAutoTrack(preferPool = null) {
    const active = this._activeKeys();
    if (!active.length) return this.currentTrackKey;
    if (!this.shuffleOn) {
      const idx = active.indexOf(this.currentTrackKey);
      return active[(idx + 1) % active.length];
    }
    this.shuffleBag = this.shuffleBag.filter((k) => active.includes(k));
    if (this.shuffleBag.length === 0) {
      this._refillShuffleBag(this.currentTrackKey);
    }
    if (preferPool && preferPool.length > 0) {
      const filteredPool = preferPool.filter((k) => active.includes(k));
      const hitIdx = this.shuffleBag.findIndex((k) => filteredPool.includes(k));
      if (hitIdx >= 0) {
        const [picked] = this.shuffleBag.splice(hitIdx, 1);
        return picked;
      }
    }
    return this.shuffleBag.shift() || active[0];
  }

  async _loadManifest() {
    try {
      const res = await fetch("./audio/tracks.json?v=36");
      if (!res.ok) return;
      this.manifest = await res.json();
      const dir = this.manifest.directory || "./audio/";
      const installed = new Set(this.manifest.installed || []);

      for (const [key, meta] of Object.entries(this.manifest.tracks || {})) {
        if (installed.has(meta.file)) {
          this.availableTracks.set(key, { ...meta, key, url: `${dir}${meta.file}?v=36` });
        }
      }
      for (const [key, meta] of Object.entries(this.manifest.sfx || {})) {
        if (installed.has(meta.file)) {
          this.availableSfx.set(key, { ...meta, key, url: `${dir}${meta.file}` });
        }
      }

      const rawPlaylist = this.manifest.playlist || Array.from(this.availableTracks.keys());
      this.playlistKeys = rawPlaylist.filter((k) => this.availableTracks.has(k));
      const rawFocus = this.manifest.focus_playlist || this.playlistKeys.filter((k) => this.availableTracks.get(k)?.focus);
      this.focusKeys = rawFocus.filter((k) => this.availableTracks.has(k));

      this.themePlaylists = {};
      for (const [tk, arr] of Object.entries(this.manifest.theme_playlists || {})) {
        this.themePlaylists[tk] = (arr || []).filter((k) => this.availableTracks.has(k));
      }
      this.themeFocusPlaylists = {};
      for (const [tk, arr] of Object.entries(this.manifest.theme_focus_playlists || {})) {
        this.themeFocusPlaylists[tk] = (arr || []).filter((k) => this.availableTracks.has(k));
      }
      this.pools = this.manifest.pools || {};
      this.themePools = this.manifest.theme_pools || {};

      const active = this._activeKeys();
      if (!active.includes(this.currentTrackKey) && active.length) {
        this.currentTrackKey = active[0];
      } else if (!this.availableTracks.has(this.currentTrackKey) && this.playlistKeys.length) {
        this.currentTrackKey = this.playlistKeys[0];
      }
      this._refillShuffleBag(this.currentTrackKey);

      if (this.unlocked && this.musicEnabled && !this.activeAudioEl && this.availableTracks.size > 0) {
        this._playTrack(this.currentTrackKey);
      }
      this._notifyTrackChange();
    } catch {
      // Manifest unavailable
    }
  }

  _notifyTrackChange() {
    if (typeof this.onTrackChange === "function") {
      this.onTrackChange(this.getPlayerState());
    }
  }

  _ensureContext() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();

    this.masterComp = this.ctx.createDynamicsCompressor();
    this.masterComp.threshold.value = -8;
    this.masterComp.knee.value = 12;
    this.masterComp.ratio.value = 6;
    this.masterComp.attack.value = 0.004;
    this.masterComp.release.value = 0.18;
    this.masterComp.connect(this.ctx.destination);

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
      } else if (this.activeAudioEl.paused) {
        this.activeAudioEl.play().catch(() => {});
      }
    }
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

  /** Immediately stop & dispose every music deck NOT in keepSet — mathematically prevents dual playback! */
  _killOtherMusicDecks(keepSet = new Set()) {
    for (const timer of this.fadeTimers) clearInterval(timer);
    this.fadeTimers.clear();
    for (const el of Array.from(this.liveMusicEls)) {
      if (keepSet.has(el)) continue;
      try {
        el._bwDisposed = true;
        el.pause();
        el.currentTime = 0;
        el.removeAttribute("src");
        el.load();
      } catch {
        // Ignore cleanup errors
      }
      this.liveMusicEls.delete(el);
    }
  }

  setRain() {
    // Visual rain is handled by the 3D renderer; ambient rain music is a dedicated single track in FOCUS mode!
  }

  setMoodState({ heat = 0, selectedType = null, outcome = null, turn = 1, inMenu = false } = {}) {
    let mood = inMenu ? "title" : "low_heat";
    let urgentSwitch = false;
    if (outcome?.status === "victory") {
      mood = "victory";
      urgentSwitch = this.currentMood !== "victory";
      this.manualTrackOverride = false;
    } else if (outcome?.status === "defeat") {
      mood = "defeat";
      urgentSwitch = this.currentMood !== "defeat";
      this.manualTrackOverride = false;
    } else if (heat >= 70) {
      mood = "crackdown";
      urgentSwitch = this.currentMood !== "crackdown";
      if (urgentSwitch) this.manualTrackOverride = false;
    } else if (!inMenu && selectedType === "nightclub" && turn > 1) {
      mood = "club";
    } else if (heat >= 40) {
      mood = "elevated_heat";
    }

    this.currentMood = mood;

    // Never interrupt an active song on routine clicks; only transition on major campaign shifts if not in calm focus lock
    if (urgentSwitch && !this.manualTrackOverride && !this.focusMode) {
      const pools = this._activePools();
      const targetPool = pools[mood] || this._activeKeys();
      if (!targetPool.includes(this.currentTrackKey)) {
        const nextKey = this._dequeueNextAutoTrack(targetPool);
        if (this.unlocked && this.musicEnabled) this._playTrack(nextKey, true);
        else {
          this.currentTrackKey = nextKey;
          this._notifyTrackChange();
        }
      }
    }
  }

  // === FULL MEDIA PLAYER CONTROLS ===

  getPlaylist() {
    // Show active theme's tracks first so the tracklist feels tailored to NOIR vs GRID, with all 13 tracks playable!
    const primary = this.themePlaylists?.[this.cityTheme] || [];
    const ordered = [...primary, ...this.playlistKeys.filter((k) => !primary.includes(k))];
    return ordered.map((k) => this.availableTracks.get(k)).filter(Boolean);
  }

  getPlayerState() {
    const meta = this.availableTracks.get(this.currentTrackKey) || this.availableTracks.values().next().value;
    const el = this.activeAudioEl;
    const currentTime = el && Number.isFinite(el.currentTime) ? el.currentTime : 0;
    const duration = el && Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0;
    const isPlaying = Boolean(this.musicEnabled && el && !el.paused && !el.ended);
    const activeList = this._activeKeys();
    return {
      key: meta?.key || this.currentTrackKey,
      title: meta?.title || "Loading Tracks...",
      theme: this.cityTheme,
      hasVocals: Boolean(meta?.has_vocals),
      focusMode: this.focusMode,
      bpm: meta?.bpm || 0,
      isPlaying,
      musicEnabled: this.musicEnabled,
      shuffleOn: this.shuffleOn,
      currentTime,
      duration,
      progress: duration > 0 ? Math.min(1, currentTime / duration) : 0,
      index: Math.max(0, activeList.indexOf(this.currentTrackKey)),
      total: activeList.length,
      activeDeckCount: Array.from(this.liveMusicEls).filter((a) => !a.paused).length,
    };
  }

  getNowPlayingLabel() {
    return this.getPlayerState().title;
  }

  toggleFocusMode() {
    this.focusMode = !this.focusMode;
    this.manualTrackOverride = false;
    this._refillShuffleBag(this.currentTrackKey);
    const active = this._activeKeys();
    if (this.focusMode && !active.includes(this.currentTrackKey) && this.unlocked && this.musicEnabled) {
      this._playTrack(active[0], true, 1600);
    }
    this._notifyTrackChange();
    return this.focusMode;
  }

  playTrackByKey(trackKey) {
    this.unlock();
    const meta = this.availableTracks.get(trackKey);
    if (!meta) return this.getPlayerState();
    // If user manually picks a vocal track while in Focus mode, switch cleanly to Full mode so tracklist matches!
    if (this.focusMode && !meta.focus) this.focusMode = false;
    if (this.currentTrackKey && this.currentTrackKey !== trackKey) {
      this.playHistory.push(this.currentTrackKey);
      if (this.playHistory.length > 20) this.playHistory.shift();
    }
    this.shuffleBag = this.shuffleBag.filter((k) => k !== trackKey);
    this.manualTrackOverride = true;
    this.musicEnabled = true;
    this.ambientCycleCount = 0;
    this._applyBusGains();
    this._playTrack(trackKey, true, 1100);
    return this.getPlayerState();
  }

  nextTrack() {
    this.unlock();
    const active = this._activeKeys();
    if (!active.length) return this.getPlayerState();
    if (this.currentTrackKey) {
      this.playHistory.push(this.currentTrackKey);
      if (this.playHistory.length > 20) this.playHistory.shift();
    }
    const nextKey = this._dequeueNextAutoTrack(null);
    this.manualTrackOverride = true;
    this.musicEnabled = true;
    this.ambientCycleCount = 0;
    this._applyBusGains();
    this._playTrack(nextKey, true, 1100);
    return this.getPlayerState();
  }

  prevTrack() {
    this.unlock();
    const active = this._activeKeys();
    if (!active.length) return this.getPlayerState();
    if (this.activeAudioEl && this.activeAudioEl.currentTime > 4.0) {
      this.activeAudioEl.currentTime = 0;
      if (this.musicEnabled && this.activeAudioEl.paused) this.activeAudioEl.play().catch(() => {});
      this._notifyTrackChange();
      return this.getPlayerState();
    }
    let prevKey = this.playHistory.pop();
    if (!prevKey || !this.availableTracks.has(prevKey)) {
      const idx = active.indexOf(this.currentTrackKey);
      prevKey = active[(idx - 1 + active.length) % active.length];
    }
    this.manualTrackOverride = true;
    this.musicEnabled = true;
    this.ambientCycleCount = 0;
    this._applyBusGains();
    this._playTrack(prevKey, true, 1100);
    return this.getPlayerState();
  }

  seek(fraction) {
    const el = this.activeAudioEl;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
    const f = Math.max(0, Math.min(0.985, Number(fraction) || 0));
    el.currentTime = f * el.duration;
    el._bwTransitionStarted = false;
    this._notifyTrackChange();
  }

  toggleShuffle() {
    this.shuffleOn = !this.shuffleOn;
    if (this.shuffleOn) this._refillShuffleBag(this.currentTrackKey);
    this._notifyTrackChange();
    return this.shuffleOn;
  }

  /**
   * Core Single-Track Crossfade Player with Gapless Dual-Deck Ambient Looping!
   * - Immediately kills any previously lingering decks before starting a new 1-to-1 equal-power crossfade.
   * - Monitors `timeupdate` to crossfade seamlessly BEFORE the MP3 encoder silence tail hits!
   */
  _playTrack(trackKey, forceRestart = false, crossfadeMs = 1500, isSeamlessRepeat = false) {
    const meta = this.availableTracks.get(trackKey) || this.availableTracks.values().next().value;
    if (!meta || !this.musicEnabled) return;

    if (!forceRestart && this.activeAudioEl && this.currentTrackKey === meta.key && !this.activeAudioEl.ended) {
      if (this.activeAudioEl.paused) this.activeAudioEl.play().catch(() => {});
      this._notifyTrackChange();
      return;
    }

    const prev = this.activeAudioEl;
    // Immediately kill ALL older lingering decks except `prev` so max 1 outgoing fade ever exists!
    this._killOtherMusicDecks(prev ? new Set([prev]) : new Set());

    this.currentTrackKey = meta.key;
    if (!isSeamlessRepeat) {
      this.shuffleBag = this.shuffleBag.filter((k) => k !== meta.key);
      this.ambientCycleCount = 0;
    }

    const next = new Audio(meta.url);
    next.loop = false; // NEVER use raw browser looping (causes MP3 silence seams!)
    next._bwDisposed = false;
    next._bwTransitionStarted = false;
    this.liveMusicEls.add(next);

    const routed = this._routeElementToBus(next, this.musicBus);
    const targetVol = routed ? (meta.trim ?? 0.90) : Math.min(1, this.mix.music * (meta.trim ?? 0.90) * this.duckFactor);
    next.volume = 0;

    // Trim MP3 leading encoder silence for seamless ambient clips
    const startOffset = meta.trimStart || 0;
    const tailTrim = meta.trimEnd || 0.35;
    const overlapSec = meta.seamlessLoop ? 2.6 : 2.4;

    next.addEventListener("loadedmetadata", () => {
      if (startOffset > 0 && next.currentTime < startOffset && Number.isFinite(next.duration) && next.duration > startOffset + 2) {
        next.currentTime = startOffset;
      }
      this._notifyTrackChange();
    });

    // Proactive gapless crossfade triggered BEFORE the track hits MP3 tail silence!
    const triggerNextSmoothly = () => {
      if (next._bwDisposed || next._bwTransitionStarted || this.activeAudioEl !== next || !this.musicEnabled) return;
      next._bwTransitionStarted = true;

      // For short seamless ambient tracks (Midnight Rain Ambient), smoothly loop 3 seamless cycles (~52s),
      // then glide smoothly into the next calm Focus track so it stays fresh AND never has a silence seam!
      if (meta.seamlessLoop && this.ambientCycleCount < (meta.loopCycles || 3) - 1) {
        this.ambientCycleCount += 1;
        this._playTrack(meta.key, true, 2400, true);
        return;
      }

      this.playHistory.push(meta.key);
      if (this.playHistory.length > 20) this.playHistory.shift();
      this.manualTrackOverride = false;
      this.ambientCycleCount = 0;
      const pools = this._activePools();
      const pool = this.shuffleOn ? (pools[this.currentMood] || null) : null;
      const freshKey = this._dequeueNextAutoTrack(pool);
      this._playTrack(freshKey, true, 2600, false);
    };

    next.addEventListener("timeupdate", () => {
      if (next._bwDisposed || next._bwTransitionStarted || this.activeAudioEl !== next || !this.musicEnabled) return;
      if (!Number.isFinite(next.duration) || next.duration <= overlapSec + tailTrim + 1) return;
      if (next.currentTime >= next.duration - tailTrim - overlapSec) {
        triggerNextSmoothly();
      }
    });
    next.addEventListener("ended", triggerNextSmoothly);

    next.play().catch(() => {});
    this.activeAudioEl = next;

    // Smooth Equal-Power Crossfade (cos / sin curve keeps constant perceived loudness across transitions!)
    const prevStartVol = prev ? prev.volume : 0;
    const steps = Math.max(10, Math.round(crossfadeMs / 65));
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const t = Math.min(1, step / steps);
      const gainIn = Math.sin(t * Math.PI * 0.5);
      const gainOut = Math.cos(t * Math.PI * 0.5);
      if (!next._bwDisposed) next.volume = Math.min(targetVol, gainIn * targetVol);
      if (prev && !prev._bwDisposed) prev.volume = Math.max(0, gainOut * prevStartVol);
      if (step >= steps) {
        clearInterval(timer);
        this.fadeTimers.delete(timer);
        if (prev && prev !== next) {
          try {
            prev._bwDisposed = true;
            prev.pause();
            prev.removeAttribute("src");
            prev.load();
          } catch {
            // Ignore cleanup errors
          }
          this.liveMusicEls.delete(prev);
        }
      }
    }, 65);
    this.fadeTimers.add(timer);

    this._notifyTrackChange();
  }

  _playClipOneShot(sfxKey, isVoice = false, duckFactor = 0.56, duckHoldMs = 2400) {
    if (!this.sfxEnabled) return false;
    const meta = this.availableSfx.get(sfxKey);
    if (!meta) return false;
    this._ensureContext();
    if (isVoice && this.activeVoEl) {
      try {
        this.activeVoEl.pause();
        this.activeVoEl.currentTime = 0;
      } catch {
        // Ignore
      }
      this.activeVoEl = null;
    }
    const el = new Audio(meta.url);
    if (isVoice) {
      this.activeVoEl = el;
      el.addEventListener("ended", () => {
        if (this.activeVoEl === el) this.activeVoEl = null;
      });
    }
    const targetBus = isVoice ? this.voBus : this.sfxBus;
    const routed = this._routeElementToBus(el, targetBus);
    const busFallback = isVoice ? this.mix.vo : this.mix.sfx;
    const maxVol = routed ? (meta.trim ?? 0.95) : Math.min(1, busFallback * (meta.trim ?? 0.95));
    el.volume = maxVol;
    if (duckFactor < 1.0) this.duckMusic(duckFactor, duckHoldMs);
    el.play().catch(() => {});

    // Gracefully fade out & stop long SFX clips (like EMP/Chopper) after their punchy impact window!
    const maxSec = meta.maxSec || 0;
    if (maxSec > 0 && !isVoice) {
      setTimeout(() => {
        let s = 0;
        const fader = setInterval(() => {
          s++;
          el.volume = Math.max(0, maxVol * (1 - s / 12));
          if (s >= 12) {
            clearInterval(fader);
            el.pause();
          }
        }, 55);
      }, Math.max(400, (maxSec - 0.65) * 1000));
    }
    return true;
  }

  playDeployVO() {
    this.unlock();
    if (!this.sfxEnabled) return;
    this._playClipOneShot("vo_deploy", true, 0.36, 5200);
  }

  /** Play a crisp Cyberpunk Dispatcher voice announcement cleanly (single voice at a time, auto-ducks music!) */
  playDispatchVO(voKey) {
    this.unlock();
    if (!this.sfxEnabled) return false;
    return this._playClipOneShot(voKey, true, 0.34, 4600);
  }

  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    if (this.sfxEnabled) this.unlock();
    this._applyBusGains();
    return this.sfxEnabled;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    this._applyBusGains();
    if (this.musicEnabled) {
      this.unlock();
      if (this.activeAudioEl && !this.activeAudioEl.ended) this.activeAudioEl.play().catch(() => {});
      else this._playTrack(this.currentTrackKey, true, 900);
    } else {
      // Immediately pause ALL live music decks!
      for (const timer of this.fadeTimers) clearInterval(timer);
      this.fadeTimers.clear();
      for (const el of this.liveMusicEls) {
        try { el.pause(); } catch {}
      }
    }
    this._notifyTrackChange();
    return this.musicEnabled;
  }

  toggle() {
    return this.toggleSfx();
  }

  // === PURPOSEFUL, CRISP NON-MUSICAL GAME SFX (Tactical Foley & UI Feedback!) ===

  _tone(freq, dur, type = "sine", gainVal = 0.14, endFreq = null, delay = 0) {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _noiseBurst(dur = 0.16, filterFreq = 1200, gainVal = 0.08, delay = 0) {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime + delay;
    const len = Math.max(256, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(filterFreq, now);
    flt.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(flt).connect(g).connect(this.sfxBus);
    src.start(now);
  }

  /** Distinct tactical dispatch foley per 3D vehicle / aircraft type */
  playUnitDispatch(unit) {
    if (!this.sfxEnabled) return;
    if (unit === "chopper") {
      if (this._playClipOneShot("chopper_flyby", false, 0.56, 3000)) return;
      for (let i = 0; i < 5; i++) this._tone(68, 0.06, "triangle", 0.16, 40, i * 0.09);
    } else if (unit === "cycle") {
      // Sleek electric Light Cycle turbine whine (pure resonant crystalline harmonic sweep in Grid mode!)
      if (this.cityTheme === "grid") {
        this._tone(240, 0.36, "sawtooth", 0.045, 960, 0);
        this._tone(480, 0.34, "sine", 0.095, 1440, 0.03);
        this._tone(720, 0.28, "triangle", 0.055, 1920, 0.07);
      } else {
        this._tone(190, 0.34, "sawtooth", 0.055, 720, 0);
        this._tone(380, 0.28, "sine", 0.09, 1180, 0.05);
        this._noiseBurst(0.24, 1800, 0.045, 0.04);
      }
    } else if (unit === "drone") {
      // High-tech EMP quad-rotor whine
      this._tone(620, 0.26, "sine", 0.075, 1280, 0);
      this._tone(920, 0.22, "triangle", 0.045, 1640, 0.08);
    } else if (unit === "apc") {
      // Heavy armored APC engine rumble + brief 2-pulse NMPD siren chirp
      this._tone(72, 0.32, "sawtooth", 0.08, 118, 0);
      this._tone(880, 0.09, "square", 0.035, 1180, 0.14);
      this._tone(1180, 0.09, "square", 0.035, 880, 0.24);
    } else if (unit === "av") {
      // Corporate executive AV thruster sweep
      this._noiseBurst(0.32, 760, 0.075, 0);
      this._tone(220, 0.30, "sine", 0.07, 420, 0.04);
    } else {
      // Spinner squad hover drop
      this._noiseBurst(0.22, 950, 0.06, 0);
      this._tone(175, 0.22, "triangle", 0.08, 310, 0.02);
    }
  }

  /** Crisp glass-tech UI click (crystalline harmonic chime in Grid mode) */
  click() {
    if (this.cityTheme === "grid") {
      this._tone(1180, 0.042, "sine", 0.07, 1760);
      this._tone(1760, 0.038, "triangle", 0.035, 2340, 0.012);
    } else {
      this._tone(840, 0.032, "sine", 0.075, 1080);
    }
  }
  /** Sleek camera / radar district jump */
  camJump() {
    if (this.cityTheme === "grid") {
      this._tone(660, 0.09, "sine", 0.065, 1320, 0);
      this._tone(990, 0.11, "triangle", 0.04, 1980, 0.025);
    } else {
      this._noiseBurst(0.09, 2200, 0.035, 0);
      this._tone(520, 0.07, "sine", 0.06, 780, 0);
    }
  }
  /** Cash Siphon cred-chip digital payout cascade */
  siphon() {
    this._tone(1040, 0.05, "sine", 0.08, 1320, 0.02);
    this._tone(1320, 0.05, "sine", 0.08, 1560, 0.08);
    this._tone(1560, 0.09, "sine", 0.09, 2080, 0.14);
  }
  /** Territory captured lock-in confirmation */
  takeover() {
    this.duckMusic(0.66, 1500);
    if (this.cityTheme === "grid") {
      this._tone(330, 0.14, "sine", 0.10, 495, 0.03);
      this._tone(660, 0.22, "sine", 0.11, 990, 0.10);
      this._tone(990, 0.28, "triangle", 0.08, 1320, 0.18);
    } else {
      this._tone(280, 0.12, "triangle", 0.11, 420, 0.04);
      this._tone(440, 0.18, "sine", 0.12, 660, 0.12);
      this._tone(660, 0.22, "sine", 0.10, 880, 0.22);
    }
  }
  /** Power Substation EMP Blackout discharge */
  blackout() {
    if (this._playClipOneShot("emp_blackout", false, 0.45, 3400)) return;
    this.duckMusic(0.55, 2200);
    this._tone(160, 0.46, "sawtooth", 0.14, 32, 0.04);
  }
  /** Encrypted radar wiretap telemetry burst */
  wiretap() {
    this._tone(1120, 0.05, "square", 0.038, 1480, 0.02);
    this._tone(1480, 0.06, "square", 0.038, 1860, 0.08);
    this._tone(1860, 0.09, "sine", 0.075, 2240, 0.15);
  }
  /** Persuade / Cool Down / Medical bio-scan sweep */
  persuade() {
    this._tone(420, 0.16, "sine", 0.095, 560, 0.02);
    this._tone(560, 0.18, "sine", 0.08, 720, 0.12);
  }
  /** Cyber-Augment hydraulic latch + neural boot */
  augment() {
    this._noiseBurst(0.08, 1600, 0.065, 0);
    this._tone(360, 0.10, "triangle", 0.10, 620, 0.04);
    this._tone(740, 0.16, "sine", 0.10, 1120, 0.12);
  }
  /** Tutorial step completed chime */
  hint() {
    this._tone(720, 0.08, "sine", 0.08, 960, 0);
    this._tone(960, 0.11, "sine", 0.075, 1240, 0.08);
  }
  /** Denied / Op repelled muffled thud */
  fail() {
    this._tone(210, 0.14, "triangle", 0.12, 120, 0);
    this._tone(150, 0.18, "triangle", 0.11, 88, 0.11);
  }
  /** End Turn mechanical relay + income ping */
  endTurn() {
    if (this.cityTheme === "grid") {
      this._tone(440, 0.11, "sine", 0.085, 660, 0.02);
      this._tone(660, 0.14, "triangle", 0.05, 880, 0.08);
    } else {
      this._noiseBurst(0.06, 900, 0.05, 0);
      this._tone(340, 0.10, "sine", 0.085, 510, 0.04);
    }
  }
  /** Rival strike / NMPD Crackdown tactical radar alert */
  alert() {
    this.duckMusic(0.62, 1800);
    this._tone(640, 0.10, "triangle", 0.12, 820, 0);
    this._tone(820, 0.12, "triangle", 0.12, 560, 0.13);
    this._tone(640, 0.10, "triangle", 0.10, 820, 0.27);
  }
}

export const sfx = new BlackwireAudioEngine();
