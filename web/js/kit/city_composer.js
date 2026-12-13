import * as THREE from "../../vendor/three.module.min.js";
import { createSyndicateTextures, createGridTextures } from "./textures.js?v=28";
import { createAssetKit } from "./assets.js?v=34";
import { createGridAssetKit } from "./grid_assets.js?v=34";

/**
 * Large 8x8 Non-Grid Cyberpunk Metropolis Composer & 36-Piece Asset Kit Gallery (v5).
 *
 * Breaks uniform checkerboard grids with:
 *  - 8x8 Metropolis Scale (84x84 playable world + distant fog-faded skyline rim)
 *  - Industrial Waterfront Canal slicing the east edge w/ 2 glowing Arch Bridges, Cargo Cranes & Barges
 *  - 2x1 Super-Blocks absorbing roads (Megacorp Twin-Tower Campus w/ floating holo-ring + Central Civic Park)
 *  - Car-Free Midtown Night Market Alley (noodle stalls + overhead neon lantern strings!)
 *  - 4 Distinct Road Styles (Downtown Grand Boulevard, Wet Asphalt + Zebra Crosswalks, Car-Free Alley,
 *    and classic 1993 Bullfrog Ribbed-Steel Hazard Roads exclusively in Industrial/Harbor!)
 *  - Modern Tech: Hovering Patrol Drones w/ volumetric spotlight cones, Flying Corporate AVs,
 *    Sweeping Skyline Light-Show Searchlight Beams, Elevated Monorail + Station, and Toggleable Rain!
 *  - Default NEON NIGHT mood inspired by Final Step 66 (plus SODIUM, GREEN, and DAY!)
 */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MOODS = {
  neon: {
    bg: 0x050812,
    fog: 0x060a16,
    fogDensity: 0.0027,
    hemiSky: 0x7dd3fc,
    hemiGround: 0x10182b,
    hemiInt: 1.05,
    sunColor: 0xaad4ff,
    sunInt: 1.55,
    rimColor: 0x22d3ee,
    rimInt: 1.15,
    warmPylons: true,
  },
  grid: {
    bg: 0x020712,
    fog: 0x020816,
    fogDensity: 0.0024,
    hemiSky: 0xbae6fd,
    hemiGround: 0x050e1f,
    hemiInt: 1.18,
    sunColor: 0xe0f7ff,
    sunInt: 1.65,
    rimColor: 0x38e8ff,
    rimInt: 1.55,
    warmPylons: false,
  },
  sodium: {
    bg: 0x151114,
    fog: 0x151114,
    fogDensity: 0.0038,
    hemiSky: 0xffd6a3,
    hemiGround: 0x2c2220,
    hemiInt: 0.95,
    sunColor: 0xffca8a,
    sunInt: 1.62,
    rimColor: 0x7ab4e6,
    rimInt: 0.65,
    warmPylons: true,
  },
  industrial: {
    bg: 0x101513,
    fog: 0x101513,
    fogDensity: 0.0040,
    hemiSky: 0xd4edc2,
    hemiGround: 0x1d231d,
    hemiInt: 0.96,
    sunColor: 0xe3f6ce,
    sunInt: 1.54,
    rimColor: 0x99b898,
    rimInt: 0.58,
    warmPylons: false,
  },
  daylight: {
    bg: 0x1b232e,
    fog: 0x1b232e,
    fogDensity: 0.0028,
    hemiSky: 0xf5ebd8,
    hemiGround: 0x3b342c,
    hemiInt: 1.15,
    sunColor: 0xfff5e0,
    sunInt: 1.74,
    rimColor: 0x89a8c9,
    rimInt: 0.58,
    warmPylons: true,
  },
};

export const CAMERA_PRESETS = {
  city: { target: [-5.8, 2.5, -5.2], frustum: 48.5, label: "NEW MERIDIAN SKYLINE" },
  corpo: { target: [-18.5, 3.2, -23.0], frustum: 18.5, label: "CORPO TWIN-TOWERS" },
  midtown: { target: [1.2, 0.4, 3.8], frustum: 12.2, label: "MIDTOWN NEON MARKET" },
  residential: { target: [-19.5, 0.5, 8.0], frustum: 15.0, label: "HAB-BLOCKS & PARK" },
  harbor: { target: [23.5, 0.6, 12.5], frustum: 16.5, label: "CANAL HARBOR & INDUSTRIAL" },
};

export class SyndicateWorkbench {
  constructor(container, onHudUpdate, opts = {}) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(MOODS.neon.bg);
    this.scene.fog = new THREE.FogExp2(MOODS.neon.fog, MOODS.neon.fogDensity);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.aspect = w / h;

    this.frustum = CAMERA_PRESETS.city.frustum;
    this.minFrustum = 5.5;
    this.maxFrustum = 64.0;
    this.camera = new THREE.OrthographicCamera(
      (-this.frustum * this.aspect) / 2,
      (this.frustum * this.aspect) / 2,
      this.frustum / 2,
      -this.frustum / 2,
      -240,
      460
    );

    const { renderer, fallbackTier } = this._createRenderer();
    this.renderer = renderer;
    this.renderer.setSize(w, h);
    // Phones / small touch screens get a lighter render budget (sharp enough on high-DPI, much cooler GPU)
    this.isMobileDevice =
      Boolean(window.matchMedia?.("(pointer: coarse)").matches) &&
      Math.min(window.screen?.width || 9999, window.screen?.height || 9999) <= 900;
    // Cap pixel ratio at 1.5x desktop / 1.25x phones (or 1.0x in fallback software/low-power mode)
    const dprCap = fallbackTier > 0 ? 1.0 : this.isMobileDevice ? 1.25 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    this.renderer.shadowMap.enabled = fallbackTier < 2;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Update shadow map cleanly on city rebuild + every 3rd frame (~20Hz) instead of 60Hz!
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this._contextLost = true;
    });
    this.renderer.domElement.addEventListener("webglcontextrestored", () => {
      this._contextLost = false;
      this.renderer.shadowMap.needsUpdate = true;
    });
    container.appendChild(this.renderer.domElement);

    this.hemi = new THREE.HemisphereLight(0x7dd3fc, 0x10182b, 1.05);
    this.scene.add(this.hemi);

    // 2048x2048 orthographic shadow map (or 1024x1024 on constrained GPUs)
    const maxTex = this.renderer.capabilities.maxTextureSize || 2048;
    const shadowRes = fallbackTier > 0 || this.isMobileDevice ? Math.min(1024, maxTex) : Math.min(2048, maxTex);
    this.sun = new THREE.DirectionalLight(0xaad4ff, 1.55);
    this.sun.position.set(-42, 68, 34);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(shadowRes, shadowRes);
    this.sun.shadow.camera.left = -64;
    this.sun.shadow.camera.right = 64;
    this.sun.shadow.camera.top = 64;
    this.sun.shadow.camera.bottom = -64;
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 200;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun);

    this.rim = new THREE.DirectionalLight(0x22d3ee, 1.15);
    this.rim.position.set(42, 24, -38);
    this.scene.add(this.rim);

    // Crisp hot-magenta side rim light (gives true Cyberpunk 2077 cyan/magenta edge highlights!)
    this.magentaFill = new THREE.DirectionalLight(0xf43f5e, 0.24);
    this.magentaFill.position.set(-34, 16, -28);
    this.scene.add(this.magentaFill);

    this.packs = {};
    this.cityStyle = opts?.initialStyle === "grid" ? "grid" : "noir";
    const initialPack = this._getAssetPack(this.cityStyle);
    this.tex = initialPack.tex;
    this.kit = initialPack.kit;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.mode = "city";
    this.activePreset = "city";
    this.mood = this.cityStyle === "grid" ? "grid" : "neon";
    this.seed = 2077;
    this.rainEnabled = true;

    this.target = new THREE.Vector3(...CAMERA_PRESETS.city.target);
    this.targetGoal = null;
    this.frustumGoal = null;
    this.dragging = false;
    this.dragMoved = false;
    this.dragStart = { x: 0, y: 0 };
    this.keys = new Set();

    this.vehicles = [];
    this.patrolCycles = [];
    this.cycleTrails = [];
    this.drones = [];
    this.blockDrones = new Map();
    this.flyingAVs = [];
    this.helicopters = [];
    this.parkedChopper = null;
    this.searchlights = [];
    this.holoProjectors = [];
    this.activeFx = [];
    for (const fp of this.floatingPopups || []) {
      if (fp.tex) fp.tex.dispose();
      if (fp.mat) fp.mat.dispose();
    }
    this.floatingPopups = [];
    this.activeMissions = [];
    this.steamPuffs = [];
    this.rivalGuards = new Map();
    this.blockEvolutionProps = new Map();
    this.syndicateLinksGroup = null;
    this.lastPlayerLinkSig = "";
    this.searchlightSpeed = 0.65;
    this.rainSpeedMult = 0.85;
    this.territoryMarkers = new Map();
    this.plotHeights = new Map();
    this.maxSkylineY = 12.0;
    this.blockHitBoxes = [];
    this.heatRoadblocks = [];
    this.onBlockSelect = null;
    this.onBlockHover = null;
    this.onAmbientClick = null;
    this.hoveredBlockId = null;
    this.tutorialTargetId = null;
    this.titleOrbit = false;
    this.gameSnapshot = null;
    this.monorailTrain = null;
    this.monorailCurve = null;
    this.monorailLen = 1;
    this.monorailStationU = 0;
    this.monorailStationUs = [];
    this.monorailCars = [];
    this.monorailTrail = null;
    this.monorailU = 0.0;
    this.monorailSpeed = 7.4;
    this.monorailDwell = 0;
    this.monorailStationCooldown = 0;
    this.monorailPos = -32.0;
    this.outerTurbines = [];
    this.oceanMat = null;
    this.spinners = [];
    this.agents = [];
    this.agentDest = new THREE.Vector3(-2.8, 0, 2.8);
    this.walkGrounds = [];
    this.civilians = [];
    this.waypointRing = null;
    this.canalMat = null;
    this.rainLines = null;
    this.rainDrops = [];

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.clock = new THREE.Clock();
    this._frameCount = 0;
    this._fpsFrames = 0;
    this._fpsLastMs = performance.now();
    this._fps = 60;
    this._exposePerf();

    this.setMood = this.setMood.bind(this);
    this._contextLost = false;
    this._bindEvents();
    this._initRain();
    if (this.cityStyle === "grid" && this.rainLines?.material) {
      this.rainLines.material.color.setHex(0x67e8f9);
      this.rainLines.material.opacity = 0.22;
    }
    // Apply mood lighting without rebuilding twice, then build city strictly ONCE on boot!
    this._applyMoodLighting(this.mood);
    this.buildCity(this.seed);
    this._animate();
  }

  /** Progressive 4-tier WebGLRenderer initializer — survives MSAA/high-perf/GPU-blocklist restrictions */
  _createRenderer() {
    const tiers = [
      { antialias: true, powerPreference: "high-performance" },
      { antialias: false, powerPreference: "default" },
      { antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: false },
      { antialias: false, alpha: false, depth: true, stencil: false, failIfMajorPerformanceCaveat: false },
    ];
    let lastErr = null;
    for (let i = 0; i < tiers.length; i++) {
      try {
        const canvas = document.createElement("canvas");
        const renderer = new THREE.WebGLRenderer({ canvas, ...tiers[i] });
        if (renderer && renderer.getContext()) {
          return { renderer, fallbackTier: i };
        }
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error("Error creating WebGL context.");
  }

  _initRain() {
    const count = 420;
    const positions = new Float32Array(count * 6);
    this.rainDrops = [];
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 86;
      const y = Math.random() * 24;
      const z = (Math.random() - 0.5) * 86;
      const speed = 15 + Math.random() * 9;
      this.rainDrops.push({ x, y, z, speed });
      positions[i * 6 + 0] = x;
      positions[i * 6 + 1] = y;
      positions[i * 6 + 2] = z;
      positions[i * 6 + 3] = x + 0.14;
      positions[i * 6 + 4] = y - 0.85;
      positions[i * 6 + 5] = z + 0.14;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.28 });
    this.rainLines = new THREE.LineSegments(geo, mat);
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);
  }

  toggleRain() {
    this.rainEnabled = !this.rainEnabled;
    if (this.rainLines) this.rainLines.visible = this.rainEnabled && this.mode === "city";
    return this.rainEnabled;
  }

  _bindEvents() {
    const dom = this.renderer.domElement;
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("keydown", (e) => {
      this.keys.add(e.key.toLowerCase());
      if (e.key === "+" || e.key === "=") this._setFrustum(this.frustum - 1.8);
      if (e.key === "-" || e.key === "_") this._setFrustum(this.frustum + 1.8);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));

    dom.style.touchAction = "none";
    this.activePointers = new Map();
    this.pinchStartDist = 0;
    this.pinchStartFrustum = this.frustum;
    this.dragOrigin = { x: 0, y: 0 };
    this.tapSlop = 5;

    dom.addEventListener("pointerdown", (e) => {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 2) {
        // Two fingers = pinch zoom (never counts as a tap)
        const [a, b] = [...this.activePointers.values()];
        this.pinchStartDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        this.pinchStartFrustum = this.frustum;
        this.dragging = false;
        this.dragMoved = true;
        return;
      }
      this.dragging = true;
      this.dragMoved = false;
      this.dragStart = { x: e.clientX, y: e.clientY };
      this.dragOrigin = { x: e.clientX, y: e.clientY };
      this.tapSlop = e.pointerType === "touch" ? 12 : 5;
    });
    window.addEventListener("pointermove", (e) => {
      if (this.activePointers.has(e.pointerId)) this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size >= 2) {
        const [a, b] = [...this.activePointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        this.targetGoal = null;
        this.frustumGoal = null;
        this._setFrustum(this.pinchStartFrustum * (this.pinchStartDist / d));
        return;
      }
      if (!this.dragging) {
        if (this.onBlockHover && e.target === dom && this.mode === "city") {
          this._updateHoverLandmark(e.clientX, e.clientY);
        }
        return;
      }
      const dx = e.clientX - this.dragStart.x;
      const dy = e.clientY - this.dragStart.y;
      if (Math.hypot(e.clientX - this.dragOrigin.x, e.clientY - this.dragOrigin.y) > this.tapSlop) this.dragMoved = true;
      this.dragStart = { x: e.clientX, y: e.clientY };
      const scale = this.frustum * (this._viewMult || 1) * 0.0019;
      const cos = Math.SQRT1_2;
      this.targetGoal = null;
      this.frustumGoal = null;
      this.target.x -= (dx * cos + dy * cos * 1.45) * scale;
      this.target.z -= (-dx * cos + dy * cos * 1.45) * scale;
      this.target.x = Math.max(-38, Math.min(38, this.target.x));
      this.target.z = Math.max(-38, Math.min(38, this.target.z));
    });
    window.addEventListener("pointerup", (e) => {
      const wasMulti = this.activePointers.size >= 2;
      this.activePointers.delete(e.pointerId);
      if (wasMulti) {
        // Lifting one finger after a pinch: keep panning with the remaining finger, no accidental tap
        if (this.activePointers.size === 1) {
          const [r] = [...this.activePointers.values()];
          this.dragStart = { ...r };
          this.dragOrigin = { ...r };
          this.dragging = true;
          this.dragMoved = true;
        }
        return;
      }
      if (this.dragging && !this.dragMoved && e.target === dom && this.mode === "city") {
        if (this.onBlockSelect && this._trySelectLandmarkAt(e.clientX, e.clientY)) {
          // Selected an interactive 3D game landmark!
        } else {
          this._commandSquadAt(e.clientX, e.clientY);
          if (this.onAmbientClick) this.onAmbientClick();
        }
      }
      this.dragging = false;
    });
    window.addEventListener("pointercancel", (e) => {
      this.activePointers.delete(e.pointerId);
      this.dragging = false;
    });
    dom.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.frustumGoal = null;
        this._setFrustum(this.frustum + Math.sign(e.deltaY) * 1.6);
      },
      { passive: false }
    );
  }

  _exposePerf() {
    window.__bwPerf = () => ({
      fps: this._fps,
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      style: this.cityStyle,
      mode: this.mode,
    });
  }

  _getAssetPack(styleKey) {
    const key = styleKey === "grid" ? "grid" : "noir";
    if (!this.packs[key]) {
      let tex;
      let kit;
      if (key === "grid") {
        // Reuse Noir's shared bump/trail textures instead of regenerating 35 duplicate 512x512 canvases!
        const noirPack = this._getAssetPack("noir");
        tex = createGridTextures(noirPack.tex);
        kit = createGridAssetKit(tex);
      } else {
        tex = createSyndicateTextures();
        kit = createAssetKit(tex);
      }
      this.packs[key] = { tex, kit };
    }
    return this.packs[key];
  }

  /** Switch live between "noir" (New Meridian Neon Noir) and "grid" (Obsidian Matrix Grid) city asset packs! */
  setCityStyle(styleKey, rebuild = true) {
    const key = styleKey === "grid" ? "grid" : "noir";
    if (this.cityStyle === key && this.kit) return key;
    this.cityStyle = key;
    const pack = this._getAssetPack(key);
    this.tex = pack.tex;
    this.kit = pack.kit;
    if (this.rainLines?.material) {
      this.rainLines.material.color.setHex(key === "grid" ? 0x67e8f9 : 0x93c5fd);
      this.rainLines.material.opacity = key === "grid" ? 0.22 : 0.28;
    }
    const targetMood = key === "grid" ? "grid" : "neon";
    const m = MOODS[targetMood];
    this.mood = targetMood;
    this.scene.background = new THREE.Color(m.bg);
    this.scene.fog = new THREE.FogExp2(m.fog, m.fogDensity);
    this.hemi.color.setHex(m.hemiSky);
    this.hemi.groundColor.setHex(m.hemiGround);
    this.hemi.intensity = m.hemiInt;
    this.sun.color.setHex(m.sunColor);
    this.sun.intensity = m.sunInt;
    this.rim.color.setHex(m.rimColor);
    this.rim.intensity = m.rimInt;
    this.magentaFill.intensity = key === "grid" ? 0.04 : 0.24;
    if (rebuild) {
      if (this.mode === "city") this.buildCity(this.seed);
      else this.buildGallery();
    }
    return key;
  }

  setCameraPreset(presetKey, immediate = false) {
    const p = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.city;
    this.activePreset = presetKey;
    if (this.mode !== "city") this.buildCity(this.seed);
    if (immediate) {
      this.targetGoal = null;
      this.frustumGoal = null;
      this.target.set(p.target[0], p.target[1], p.target[2]);
      this._setFrustum(p.frustum);
    } else {
      this.targetGoal = new THREE.Vector3(p.target[0], p.target[1], p.target[2]);
      this.frustumGoal = p.frustum;
    }
    if (this.onHudUpdate) {
      this.onHudUpdate({ mode: "city", preset: presetKey, label: p.label, seed: this.seed, mood: this.mood, cityStyle: this.cityStyle });
    }
  }

  _setFrustum(v) {
    this.frustum = Math.max(this.minFrustum, Math.min(this.maxFrustum, v));
    // Portrait phones: widen the vertical span so the horizontal view isn't a narrow slit
    this._viewMult = this.aspect < 1 ? Math.min(1.9, 0.9 / this.aspect) : 1;
    const f = this.frustum * this._viewMult;
    this.camera.left = (-f * this.aspect) / 2;
    this.camera.right = (f * this.aspect) / 2;
    this.camera.top = f / 2;
    this.camera.bottom = -f / 2;
    this.camera.updateProjectionMatrix();
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.aspect = w / h;
    this._setFrustum(this.frustum);
    this.renderer.setSize(w, h);
  }

  _applyMoodLighting(moodKey) {
    const m = MOODS[moodKey] || MOODS.neon;
    this.mood = moodKey;
    this.scene.background = new THREE.Color(m.bg);
    this.scene.fog = new THREE.FogExp2(m.fog, m.fogDensity);
    this.hemi.color.setHex(m.hemiSky);
    this.hemi.groundColor.setHex(m.hemiGround);
    this.hemi.intensity = m.hemiInt;
    this.sun.color.setHex(m.sunColor);
    this.sun.intensity = m.sunInt;
    this.rim.color.setHex(m.rimColor);
    this.rim.intensity = m.rimInt;
    this.magentaFill.intensity = moodKey === "neon" ? 0.24 : 0.04;
  }

  setMood(moodKey) {
    this._applyMoodLighting(moodKey);
    if (this.mode === "city") this.buildCity(this.seed);
    else this.buildGallery();
  }

  _clearRoot() {
    while (this.root.children.length) {
      const c = this.root.children.pop();
      c.traverse?.((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            // Never dispose shared cached kit materials (prevents shader recompiles on NOIR <-> GRID switch!)
            if (m && m.userData?.perBuild) {
              if (m.map && m.userData?.ownsMap) m.map.dispose();
              if (m.bumpMap && m.userData?.ownsBump) m.bumpMap.dispose();
              if (m.roughnessMap && m.userData?.ownsRough) m.roughnessMap.dispose();
              m.dispose();
            }
          }
        }
      });
    }
    this.vehicles = [];
    this.patrolCycles = [];
    this.cycleTrails = [];
    this.drones = [];
    this.blockDrones.clear();
    this.flyingAVs = [];
    this.helicopters = [];
    this.parkedChopper = null;
    this.searchlights = [];
    this.holoProjectors = [];
    this.activeFx = [];
    for (const fp of this.floatingPopups || []) {
      if (fp.tex) fp.tex.dispose();
      if (fp.mat) fp.mat.dispose();
    }
    this.floatingPopups = [];
    this.activeMissions = [];
    this.steamPuffs = [];
    this.rivalGuards.clear();
    this.blockEvolutionProps.clear();
    this.syndicateLinksGroup = null;
    this.lastPlayerLinkSig = "";
    this.territoryMarkers.clear();
    this.plotHeights.clear();
    this.maxSkylineY = 12.0;
    this.blockHitBoxes = [];
    this.heatRoadblocks = [];
    this.monorailTrain = null;
    this.monorailCurve = null;
    this.monorailStationUs = [];
    this.monorailCars = [];
    if (this.monorailTrail) this._disposeRibbonTrail(this.monorailTrail);
    this.monorailTrail = null;
    this.monorailU = 0.0;
    this.monorailDwell = 0;
    this.monorailStationCooldown = 0;
    this.outerTurbines = [];
    this.oceanMat = null;
    this.spinners = [];
    this.agents = [];
    this.civilians = [];
    this.walkGrounds = [];
    this.waypointRing = null;
    this.canalMat = null;
  }

  /**
   * 8x8 NON-GRID CYBERPUNK METROPOLIS (84x84 Playable World + Canal Waterfront + Distant Rim!)
   * Cell centers: {-35, -25, -15, -5, +5, +15, +25 (CANAL!), +35 (EAST HARBOR DOCKS!)}
   * Road corridors: {-30, -20, -10, 0, +10, +20, +30}
   */
  buildCity(seed) {
    this.mode = "city";
    this.seed = seed;
    this._clearRoot();
    if (this.rainLines) this.rainLines.visible = this.rainEnabled;
    const rng = mulberry32(seed);
    const warmPylons = MOODS[this.mood].warmPylons;

    // 1. SPLIT CONCRETE METROPOLIS DECK + SUNKEN INDUSTRIAL WATERFRONT CANAL (col 6 = x +21.2..+28.8)
    const pMapMain = this.tex.plaza.clone(); pMapMain.repeat.set(16, 21); pMapMain.needsUpdate = true;
    const pBumpMain = this.tex.plazaBump.clone(); pBumpMain.repeat.set(16, 21); pBumpMain.needsUpdate = true;
    const pRoughMain = this.tex.plazaRough.clone(); pRoughMain.repeat.set(16, 21); pRoughMain.needsUpdate = true;
    const plazaMat = new THREE.MeshStandardMaterial({
      map: pMapMain,
      bumpMap: pBumpMain,
      bumpScale: 0.04,
      roughnessMap: pRoughMain,
      roughness: this.rainEnabled ? 0.62 : 0.88,
      metalness: 0.16,
    });
    plazaMat.userData = { perBuild: true, ownsMap: true, ownsBump: true, ownsRough: true };

    // Main West Metropolis Deck: x = -42 to +21.2 (width 63.2), z = -42 to +42 (depth 84)
    const westDeck = new THREE.Mesh(new THREE.BoxGeometry(63.2, 1.0, 84), plazaMat);
    westDeck.position.set(-10.4, -0.5, 0);
    westDeck.receiveShadow = true;
    this.root.add(westDeck);
    this.walkGrounds.push(westDeck);

    // East Harbor Docklands Pier: x = +28.8 to +42 (width 13.2), z = -42 to +42
    const pMapEast = this.tex.plaza.clone(); pMapEast.repeat.set(4, 21); pMapEast.needsUpdate = true;
    const eastMat = new THREE.MeshStandardMaterial({ map: pMapEast, roughness: 0.78, metalness: 0.18 });
    eastMat.userData = { perBuild: true, ownsMap: true };
    const eastDeck = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.0, 84), eastMat);
    eastDeck.position.set(35.4, -0.5, 0);
    eastDeck.receiveShadow = true;
    this.root.add(eastDeck);
    this.walkGrounds.push(eastDeck);

    // Sunken Reflective Cyberpunk Canal Water Strip (x = +25.0, width 8.4, full depth 86)
    const wTex = this.tex.canalWater.clone();
    wTex.repeat.set(3, 18);
    wTex.needsUpdate = true;
    this.canalMat = new THREE.MeshStandardMaterial({
      map: wTex,
      emissive: 0x0a2538,
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.78,
    });
    this.canalMat.userData = { perBuild: true, ownsMap: true };
    const canal = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 86), this.canalMat);
    canal.rotation.x = -Math.PI / 2;
    canal.position.set(25.0, -0.58, 0);
    this.root.add(canal);

    // Concrete Canal Seawall Embankments + Safety Guardrails
    const wallMat = new THREE.MeshStandardMaterial({ map: this.tex.concreteWall, roughness: 0.85 });
    for (const wx of [21.1, 28.9]) {
      const seaWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.9, 84), wallMat);
      seaWall.position.set(wx, -0.35, 0);
      this.root.add(seaWall);
    }

    // 2. FOUR DISTINCT ROAD STYLES + NON-GRID CLOSURES (No More Identical Checkerboard!)
    const roadW = 2.6;
    const roadLines = [-30, -20, -10, 0, 10, 20, 30];

    const makeRotMat = (tex, rot, rough = 0.36, metal = 0.42, bump = null) => {
      const m = tex.clone();
      m.center.set(0.5, 0.5);
      m.rotation = rot;
      m.needsUpdate = true;
      const opts = { map: m, roughness: rough, metalness: metal };
      if (bump) {
        const bm = bump.clone();
        bm.center.set(0.5, 0.5);
        bm.rotation = rot;
        bm.needsUpdate = true;
        opts.bumpMap = bm;
        opts.bumpScale = 0.04;
      }
      const mat = new THREE.MeshStandardMaterial(opts);
      mat.userData = { perBuild: true, ownsMap: true, ownsBump: Boolean(bump) };
      return mat;
    };

    const matIndH = makeRotMat(this.tex.roadH, 0, 0.46, 0.48, this.tex.roadBump);
    const matIndV = makeRotMat(this.tex.roadH, Math.PI / 2, 0.46, 0.48, this.tex.roadBump);
    const matAsphH = makeRotMat(this.tex.roadAsphalt, 0, 0.42, 0.22);
    const matAsphV = makeRotMat(this.tex.roadAsphalt, Math.PI / 2, 0.42, 0.22);
    const matBlvdH = makeRotMat(this.tex.roadBoulevard, 0, 0.38, 0.28);
    const matBlvdV = makeRotMat(this.tex.roadBoulevard, Math.PI / 2, 0.38, 0.28);

    const matInterInd = new THREE.MeshStandardMaterial({
      map: this.tex.roadInter,
      emissiveMap: this.tex.roadInter,
      emissive: new THREE.Color(0x1e3a5f),
      emissiveIntensity: 0.42,
      roughness: 0.36,
      metalness: 0.48,
    });
    const matInterZebra = new THREE.MeshStandardMaterial({
      map: this.tex.interZebra,
      roughness: 0.32,
      metalness: 0.35,
    });

    const isIndustrialRoad = (x, z) => x >= 10 && z >= 10;
    const isBlvd = (x, z) => (Math.abs(z - -20) < 1.5 && x < 20) || (Math.abs(x - -10) < 1.5 && z < 10);
    // Absorbed road segments: Twin-Tower Campus (x=-20, z=-30..-20), Central Park (x=-20, z=0..+10),
    // Car-Free Midtown Night Market (x=0, z=0..+10), and the Waterfront Canal (x=21..29 except bridges at z=-10 & z=+20!)
    const isClosedVertical = (rx, z) => {
      if (rx === -20 && z > -30 && z < -20) return true; // Twin-Tower Super-Block!
      if (rx === -20 && z > 0 && z < 10) return true;    // Central Park Super-Block!
      if (rx === 0 && z > 0 && z < 10) return true;      // Car-Free Midtown Noodle Market Alley!
      if (rx === 20 || rx === 30) return false;
      return false;
    };
    const isCanalSpan = (x, rz) => x > 21.0 && x < 29.0 && rz !== -10 && rz !== 20;

    // Horizontal avenues
    for (const rz of roadLines) {
      for (let x = -40.0; x <= 40.0; x += 2.5) {
        if (roadLines.some((rx) => Math.abs(x - rx) < 1.3)) continue;
        if (isCanalSpan(x, rz)) continue;
        const mat = isIndustrialRoad(x, rz) ? matIndH : isBlvd(x, rz) ? matBlvdH : matAsphH;
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(2.55, roadW), mat);
        seg.rotation.x = -Math.PI / 2;
        seg.position.set(x, 0.015, rz);
        seg.receiveShadow = true;
        this.root.add(seg);
      }
    }
    // Vertical avenues (skipping x=+20..+30 canal water & absorbed super-block segments!)
    for (const rx of roadLines) {
      if (rx === 25) continue;
      for (let z = -40.0; z <= 40.0; z += 2.5) {
        if (roadLines.some((rz) => Math.abs(z - rz) < 1.3)) continue;
        if (isClosedVertical(rx, z)) continue;
        const mat = isIndustrialRoad(rx, z) ? matIndV : isBlvd(rx, z) ? matBlvdV : matAsphV;
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(roadW, 2.55), mat);
        seg.rotation.x = -Math.PI / 2;
        seg.position.set(rx, 0.015, z);
        seg.receiveShadow = true;
        this.root.add(seg);
      }
    }
    // Intersections (Zebra Crosswalks in City, Glowing Amber Hazard Hubs in Industrial!)
    for (const rx of roadLines) {
      for (const rz of roadLines) {
        const inter = new THREE.Mesh(
          new THREE.PlaneGeometry(roadW + 0.08, roadW + 0.08),
          isIndustrialRoad(rx, rz) ? matInterInd : matInterZebra
        );
        inter.rotation.x = -Math.PI / 2;
        inter.position.set(rx, 0.020, rz);
        inter.receiveShadow = true;
        this.root.add(inter);
      }
    }

    // 3. WATERFRONT BRIDGES, CARGO CRANES, FREIGHT BARGES & TRON SEAWALL LIGHT-RAILS!
    const seawallRailMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (const sx of [21.15, 28.85]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 84), seawallRailMat);
      rail.position.set(sx, 0.05, 0);
      this.root.add(rail);
    }
    for (const bz of [-10, 20]) {
      const bridge = this.kit.buildCanalBridge(8.2, 3.2);
      bridge.position.set(25.0, 0.0, bz);
      this.root.add(bridge);
    }
    for (const cz of [-25, 5]) {
      const crane = this.kit.buildCargoCrane();
      crane.position.set(29.8, 0, cz);
      crane.rotation.y = Math.PI; // boom extends west out over the canal!
      this.root.add(crane);
    }
    for (const bz of [-26, 4, 31]) {
      const barge = this.kit.buildFreightBarge();
      barge.position.set(25.0, -0.52, bz);
      this.root.add(barge);
    }

    // 4. CAR-FREE MIDTOWN NIGHT MARKET ALLEY (x = 0, z = +1.5..+8.5 — Noodle Stalls & Neon Lantern Cables!)
    const stallColors = [0xf97316, 0xe11d48, 0x0891b2, 0x9333ea];
    for (let i = 0; i < 4; i++) {
      const sz = 2.0 + i * 2.0;
      const side = i % 2 === 0 ? -1.45 : 1.45;
      const stall = this.kit.buildNoodleStall(stallColors[i]);
      stall.position.set(side, 0, sz);
      stall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.root.add(stall);
      const str = this.kit.buildAlleyNeonString(4.6, i % 2 === 0 ? 0xf43f5e : 0x22d3ee);
      str.position.set(0, 0, sz);
      this.root.add(str);
    }

    // 5. PLACE 2x1 SUPER-BLOCKS FIRST (Absorbing Two Cells Each!)
    const occupied = new Set();
    const recordPlotHeight = (x, z, obj) => {
      if (!obj) return 0;
      obj.updateMatrixWorld(true);
      const maxY = new THREE.Box3().setFromObject(obj).max.y;
      if (Number.isFinite(maxY) && maxY > 0) {
        const key = `${Math.round(x)},${Math.round(z)}`;
        this.plotHeights.set(key, Math.max(this.plotHeights.get(key) || 0, maxY));
        if (maxY > this.maxSkylineY) this.maxSkylineY = maxY;
      }
      return maxY || 0;
    };

    // Super-Block A: Megacorp Twin-Tower Campus (col 1..2, row 1 -> centered at x=-20, z=-25)
    const campus = this.kit.buildTwinTowerCampus(this.spinners, this.searchlights);
    campus.position.set(-20, 0, -25);
    this.root.add(campus);
    const campusTopY = recordPlotHeight(-20, -25, campus);
    this.plotHeights.set("-25,-25", campusTopY);
    this.plotHeights.set("-15,-25", campusTopY);
    occupied.add("1,1");
    occupied.add("2,1");

    // Super-Block B: Central Civic Park & Fountain Promenade (col 1..2, row 4 -> centered at x=-20, z=+5)
    const centralPlaza = this.kit.buildCivicPlaza(6.2, 5.4);
    centralPlaza.position.set(-15, 0, 5);
    const centralPark = this.kit.buildUrbanPark(6.4, 5.6, seed + 7);
    centralPark.position.set(-25, 0, 5);
    // Connecting stone promenade & lamps spanning the closed x=-20 road
    const prom = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 4.4), new THREE.MeshStandardMaterial({ map: this.tex.plaza, roughness: 0.8 }));
    prom.position.set(-20, 0.07, 5);
    this.root.add(centralPlaza, centralPark, prom);
    occupied.add("1,4");
    occupied.add("2,4");

    // 6. FILL ALL 8x8 METROPOLIS DISTRICT PLOTS (cols 0..7, rows 0..7; col 6 is the Canal!)
    const coords = [-35, -25, -15, -5, 5, 15, 25, 35];
    const pick = (arr) => arr[Math.floor(rng() * arr.length)];

    const zoneAt = (c, r) => {
      if (c === 6) return "canal";
      if (c === 7) return "harbor";
      if (r <= 2 && c <= 3) return "corpo";
      if (r <= 1 && c === 4) return "corpo";
      if (c <= 2 && r >= 3) return "residential";
      if (c >= 3 && c <= 5 && r >= 2 && r <= 4) return "midtown";
      if (r === 2 && c === 4) return "midtown";
      return "industrial";
    };

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (occupied.has(`${c},${r}`)) continue;
        const zone = zoneAt(c, r);
        if (zone === "canal") continue;
        const px = coords[c];
        const pz = coords[r];
        const idx = r * 8 + c;

        if (zone === "corpo") {
          if (c === 3 && r === 2) {
            const plaza = this.kit.buildCivicPlaza(5.2, 5.0);
            plaza.position.set(px, 0, pz);
            this.root.add(plaza);
          } else if (r === 0 || (c <= 1 && r <= 2)) {
            const isHelipadTower = c === 3 && r === 0;
            const floors = r === 0 ? 7 + Math.floor(rng() * 3) : 6 + Math.floor(rng() * 2);
            const tw = this.kit.buildCorpoSkyscraper(4.6, 4.2, floors, idx + seed, isHelipadTower);
            tw.position.set(px, 0, pz);
            this.root.add(tw);
            recordPlotHeight(px, pz, tw);
            // Park a stealth black extraction helicopter flush on the Downtown helipad (scrambles at 70% Heat!)
            if (isHelipadTower) {
              const parkedChopper = this.kit.buildBlackHelicopter({ hasSpotlight: false, isParked: true });
              const roofH = typeof tw.userData.helipadY === "number" ? tw.userData.helipadY : 1.45 + floors * 0.72 + 0.55;
              parkedChopper.position.set(px, roofH, pz);
              parkedChopper.rotation.y = Math.PI * 0.25;
              this.root.add(parkedChopper);
              this.parkedChopper = parkedChopper;
            } else if ((c + r) % 3 === 0) {
              const bb = this.kit.buildMegaBillboard(idx);
              bb.position.set(px, floors * 0.72 + 1.5, pz + 1.8);
              this.root.add(bb);
            }
          } else {
            const off = this.kit.buildOfficeTower(4.6, 3.8, 4 + (idx % 2), idx + seed);
            off.position.set(px, 0, pz);
            this.root.add(off);
            recordPlotHeight(px, pz, off);
          }
          const lamp = this.kit.buildStreetLamp(warmPylons);
          lamp.position.set(px + 3.2, 0, pz + 3.2);
          lamp.rotation.y = Math.PI;
          this.root.add(lamp);
        } else if (zone === "midtown") {
          // Signature Gameplay & Living Midtown Landmarks!
          if (c === 3 && r === 4) {
            const club = this.kit.buildNightclub(4.8, 3.8, this.searchlights);
            club.position.set(px, 0, pz);
            this.root.add(club);
          } else if (c === 4 && r === 3) {
            const conc = this.kit.buildGrandConcourse(5.0, 3.8);
            conc.position.set(px, 0, pz);
            this.root.add(conc);
          } else if (c === 5 && r === 3) {
            const gar = this.kit.buildParkingGarage(4.8, 3.8);
            gar.position.set(px, 0, pz);
            this.root.add(gar);
          } else if (c === 4 && r === 2) {
            const clinic = this.kit.buildCyberClinic(4.6, 3.8);
            clinic.position.set(px, 0, pz);
            this.root.add(clinic);
          } else if (c === 3 && r === 3) {
            const precinct = this.kit.buildPolicePrecinct(4.8, 4.0);
            precinct.position.set(px, 0, pz);
            this.root.add(precinct);
            const apc = this.kit.buildArmoredAPC(true);
            apc.position.set(px - 1.4, 0.02, pz + 3.05);
            apc.rotation.y = Math.PI / 2;
            this.root.add(apc);
          } else if (c === 4 && r === 4) {
            const hall = this.kit.buildSteppedTerraceHall(4.8, 3.4);
            hall.position.set(px, 0, pz);
            this.root.add(hall);
          } else {
            const shop = this.kit.buildCommercialBlock(4.6, 3.6, 3 + (idx % 2), idx + seed);
            shop.position.set(px, 0, pz);
            this.root.add(shop);
            if (idx % 2 === 0) {
              const bb = this.kit.buildMegaBillboard(idx);
              bb.position.set(px, 3.0, pz - 0.6);
              this.root.add(bb);
            }
          }
          const lamp = this.kit.buildStreetLamp(warmPylons);
          lamp.position.set(px - 3.2, 0, pz + 3.2);
          this.root.add(lamp);
          const prop = idx % 2 === 0 ? this.kit.buildVendingMachine() : this.kit.buildCyberKiosk();
          prop.position.set(px + 2.8, 0, pz + 2.8);
          this.root.add(prop);
        } else if (zone === "residential") {
          if (c === 0 && r === 5) {
            const park = this.kit.buildUrbanPark(5.2, 4.8, seed + idx);
            park.position.set(px, 0, pz);
            this.root.add(park);
          } else if (r >= 6 || (c === 2 && r === 5)) {
            const row = this.kit.buildTownhouseRow(4.8, 3.2, seed + idx);
            row.position.set(px, 0, pz);
            this.root.add(row);
            const parked = this.kit.buildSpinnerCar(pick([0x5c6d82, 0x8a5b4a, 0x4b6b5c]), 0xf43f5e);
            parked.position.set(px - 1.4, 0.02, pz + 3.05);
            parked.rotation.y = Math.PI / 2;
            this.root.add(parked);
          } else {
            const hab = this.kit.buildHabTower(4.5, 3.5, 4 + (idx % 3), seed + idx);
            hab.position.set(px, 0, pz);
            this.root.add(hab);
            recordPlotHeight(px, pz, hab);
          }
          const lamp = this.kit.buildStreetLamp(warmPylons);
          lamp.position.set(px + 3.2, 0, pz + 3.2);
          lamp.rotation.y = Math.PI;
          this.root.add(lamp);
        } else if (zone === "harbor") {
          // East Docklands Pier along the canal: Warehouses, Silos, Power Plant, Radar HQ!
          if (r === 1 || r === 5) {
            const silo = this.kit.buildSiloRefinery(4.8, 4.0);
            silo.position.set(px, 0, pz);
            this.root.add(silo);
          } else if (r === 3) {
            const pwr = this.kit.buildPowerSubstation(4.8, 4.0);
            pwr.position.set(px, 0, pz);
            this.root.add(pwr);
          } else if (r === 6) {
            const pyr = this.kit.buildPyramidBunker(4.4, 3.6);
            pyr.position.set(px, 0, pz);
            this.root.add(pyr);
          } else {
            const ware = this.kit.buildWarehouseHall(4.6, 3.0);
            ware.position.set(px, 0, pz);
            this.root.add(ware);
          }
        } else {
          // Industrial & Security Sector (South & South-East)
          const indPool = ["radar_hq", "power", "silo", "pyramid", "pipes", "atrium", "warehouse", "corporate"];
          const kind = indPool[(c * 3 + r * 5 + seed) % indPool.length];
          if (kind === "radar_hq") {
            const hq = this.kit.buildRadarCommsHQ(4.6, 3.8, this.spinners);
            hq.position.set(px, 0, pz);
            this.root.add(hq);
          } else if (kind === "power") {
            const pwr = this.kit.buildPowerSubstation(4.6, 3.8);
            pwr.position.set(px, 0, pz);
            this.root.add(pwr);
          } else if (kind === "silo") {
            const silo = this.kit.buildSiloRefinery(4.6, 3.8);
            silo.position.set(px, 0, pz);
            this.root.add(silo);
          } else if (kind === "pyramid") {
            const pyr = this.kit.buildPyramidBunker(4.4, 3.6);
            pyr.position.set(px, 0, pz);
            const wt = this.kit.buildWatchtower();
            wt.position.set(px + 2.7, 0, pz + 2.4);
            this.root.add(pyr, wt);
          } else if (kind === "pipes") {
            const pipes = this.kit.buildTerracedPipes(4.6, 4.0);
            pipes.position.set(px, 0, pz);
            this.root.add(pipes);
          } else if (kind === "atrium") {
            const atr = this.kit.buildAtriumBunker(4.4, 3.2);
            atr.position.set(px, 0, pz);
            this.root.add(atr);
          } else if (kind === "corporate") {
            const corp = this.kit.buildCorporateBlock(4.4, 3.4, this.spinners);
            corp.position.set(px, 0, pz);
            this.root.add(corp);
          } else {
            const ware = this.kit.buildWarehouseHall(4.4, 3.0);
            ware.position.set(px, 0, pz);
            const py = this.kit.buildFloodlightPylon(warmPylons);
            py.position.set(px - 2.4, 0, pz + 2.2);
            this.root.add(ware, py);
          }
        }
      }
    }

    // 7. SURROUNDING 360-DEGREE OUTER WORLD (Obsidian Laser-Grid Horizon in GRID mode; Natural Biomes in NOIR mode!)
    if (this.cityStyle === "grid") this._buildGridOuterWorld(rng);
    else this._buildOuterBiomes(rng);

    // 8. CITY INFRASTRUCTURE: Stepped-Stairs Skybridge, Checkpoint Gate, Roadblock, Traffic Signals & Monorail!
    const bridge = this.kit.buildSkybridge(4.2, 1.8, true);
    bridge.position.set(10.0, 0, -5.0);
    this.root.add(bridge);

    const gate = this.kit.buildCheckpointGate(3.2);
    gate.position.set(10.0, 0, 15.0);
    this.root.add(gate);

    const roadblock = this.kit.buildPoliceRoadblock();
    roadblock.position.set(-5.0, 0, 0.0);
    this.root.add(roadblock);

    // Dynamic Heat-triggered extra NMPD Police Roadblocks (appear when Heat >= 40%!)
    for (const [rx, rz, rot] of [[0, -10, Math.PI / 2], [10, 0, 0], [-10, 10, Math.PI / 2]]) {
      const rb = this.kit.buildPoliceRoadblock();
      rb.position.set(rx, 0, rz);
      rb.rotation.y = rot;
      rb.visible = false;
      this.root.add(rb);
      this.heatRoadblocks.push(rb);
    }

    // 8b. FUTURISTIC FLOATING HOLO-PROJECTIONS & AERIAL FIBER-OPTIC SKY-DATA CONDUITS!
    const holoSpots = [
      { x: -35, y: 10.6, z: -35, col: 0x22d3ee, sc: 1.25 },
      { x: 5, y: 10.4, z: -35, col: 0xf43f5e, sc: 1.20 },
      { x: -5, y: 7.2, z: -25, col: 0xc084fc, sc: 0.95 },
      { x: 5, y: 6.4, z: -15, col: 0x22d3ee, sc: 0.85 },
      { x: -5, y: 6.2, z: 5, col: 0xf43f5e, sc: 0.90 },
    ];
    for (const hs of holoSpots) {
      const h = this.kit.buildHoloProjection(hs.col, hs.sc);
      h.position.set(hs.x, hs.y, hs.z);
      this.root.add(h);
      this.holoProjectors.push(h);
    }

    // Aerial Glowing Sky-Data Conduits linking Downtown Corpo towers high over the avenues!
    const conduits = [
      [-35, 8.2, -35, -24.4, 8.2, -25, 0x22d3ee],
      [-15.6, 8.2, -25, -5, 6.2, -25, 0xc084fc],
      [-5, 6.0, -25, 5, 8.0, -35, 0xf43f5e],
      [-24.4, 7.6, -25, -35, 6.2, -15, 0x22d3ee],
      [-5, 5.2, -15, 5, 4.6, -15, 0x22d3ee],
    ];
    for (const [x1, y1, z1, x2, y2, z2, col] of conduits) {
      this.root.add(this.kit.buildSkyDataConduit(x1, y1, z1, x2, y2, z2, col));
    }

    // 8c. RISING STREET-LEVEL STEAM PLUMES (Midtown Noodle Alley, Power Substations & Silos — skipped in digital GRID mode!)
    const steamVents = this.cityStyle === "grid" ? [] : [
      [0, 0.25, 3.0], [0, 0.25, 6.8], [-16.0, 2.9, 24.5], [34.0, 2.9, -5.5], [34.0, 2.6, -25.5],
    ];
    const puffGeo = new THREE.SphereGeometry(0.28, 7, 6);
    for (const [vx, vy, vz] of steamVents) {
      for (let k = 0; k < 4; k++) {
        const mat = new THREE.MeshBasicMaterial({
          color: 0xcbd5e1,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
        });
        const puff = new THREE.Mesh(puffGeo, mat);
        puff.position.set(vx, vy + k * 0.65, vz);
        this.root.add(puff);
        this.steamPuffs.push({ mesh: puff, baseX: vx, baseY: vy, baseZ: vz, phase: k * 0.25 + rng() * 0.2 });
      }
    }

    for (const [ix, iz] of [[-10, -10], [0, -10], [10, -10], [-10, 0], [10, 0], [0, 10], [10, 10]]) {
      const sig = this.kit.buildTrafficSignal();
      sig.position.set(ix + 1.65, 0, iz + 1.65);
      this.root.add(sig);
    }

    // TRUE 4-STATION DISTRICT RING ELEVATED MAG-LEV CIRCUIT (1 stop per major district, C1-continuous corners!)
    const ringStations = [
      { name: "Midtown South", x: 5.0, z: 18.35, rotY: 0 },
      { name: "Harbor Docklands", x: 39.4, z: -15.0, rotY: Math.PI / 2 },
      { name: "Corpo Central", x: -15.0, z: -39.4, rotY: Math.PI },
      { name: "Westside Hab", x: -39.4, z: -5.0, rotY: -Math.PI / 2 },
    ];
    const loopInfo = this.kit.buildMonorailLoop({
      minX: -39.4,
      maxX: 39.4,
      minZ: -39.4,
      maxZ: 18.35,
      radius: 5.0,
      yH: 3.35,
      stationX: 5.0,
      stations: ringStations,
    });
    this.root.add(loopInfo.group);
    this.monorailCurve = loopInfo.curve;
    this.monorailLen = loopInfo.totalLen;
    this.monorailStationU = loopInfo.stationU;
    this.monorailStationUs = loopInfo.stationUs || [loopInfo.stationU];
    this.monorailU = (loopInfo.stationU - 0.06 + 1.0) % 1.0;

    for (const st of ringStations) {
      const station = this.kit.buildMonorailStation();
      station.position.set(st.x, 0, st.z);
      station.rotation.y = st.rotY;
      this.root.add(station);
    }

    this.monorailCars = [
      this.kit.buildMonorailCar("lead"),
      this.kit.buildMonorailCar("mid"),
      this.kit.buildMonorailCar("tail"),
    ];
    for (const car of this.monorailCars) {
      this.root.add(car);
    }
    if (this.cityStyle === "grid") {
      // Sleek glowing cyan-white energy wake trailing behind the mag-lev bullet train in Obsidian Grid!
      this.monorailTrail = this._createRibbonTrail(0x38e8ff, 1.45, 96);
      this.monorailTrail.group.position.y = 3.46;
    }

    // 9. INTENTIONAL, MEANINGFUL SKY-LIFE (Quiet Opening -> Escalates with Security, Heat & City Evolution!)
    // Patrol drones are NOT random ambient noise: they are spawned dynamically in syncGameState()
    // 1:1 on High-Security HQs, Fortified blocks, and NMPD Precinct (and power down during EMP Blackouts!).

    // 9b. STEALTH BLACK TACTICAL HELICOPTERS (Parked quietly at low Heat; SCRAMBLE into the sky at >= 70% Heat!)
    // Always cruise cleanly ABOVE the tallest Noir or Obsidian Grid skyscraper spires!
    const skyClearY = Math.max(12.8, this.maxSkylineY + 1.6);
    const heliPatrols = [
      { cx: 1.5, cz: 2.5, rx: 10.0, rz: 8.0, y: Math.max(9.2, skyClearY - 1.4), speed: 0.34, phase: 0.4, minHeat: 70 },
      { cx: -18.0, cz: -20.0, rx: 12.0, rz: 9.5, y: skyClearY + 0.8, speed: 0.28, phase: 2.2, minHeat: 70 },
    ];
    for (const hp of heliPatrols) {
      const mesh = this.kit.buildBlackHelicopter({ hasSpotlight: true, isParked: false });
      mesh.visible = false; // Scrambles only during NMPD Crackdown (or dispatched per-op!)
      this.root.add(mesh);
      this.helicopters.push({ mesh, ...hp });
    }

    // High-altitude Corporate AVs (1 calm exec AV on Turn 1; 2nd activates as corporate tension rises!)
    const avRoutes = [
      { axis: "x", lane: -24, y: skyClearY + 1.4, pos: -30, dir: 1, speed: 5.6, col: 0x22d3ee, tier: 1 },
      { axis: "z", lane: -16, y: skyClearY + 2.2, pos: 20, dir: -1, speed: 6.0, col: 0xf43f5e, tier: 2 },
    ];
    for (const av of avRoutes) {
      const mesh = this.kit.buildFlyingAV(av.col);
      mesh.visible = av.tier === 1;
      this.root.add(mesh);
      this.flyingAVs.push({ mesh, ...av });
    }

    // 10. QUIET, READABLE STREET TRAFFIC (Sparse Civilian Cars at Start; Police APCs & Syndicate Cycles Earned!)
    // Zero random ambient Tron Light Cycles on Turn 1 — Light Cycles are special covert units!
    const vConfigs = [
      // Tier 1: 5 Calm Civilian Vehicles giving the opening night city subtle life without clutter
      { role: "civilian", tier: 1, axis: "x", lane: -20 + 0.64, pos: -14, dir: 1, speed: 3.1, max: 19.5, min: -39, mesh: this.kit.buildSpinnerCar(0x5c6d82, 0x22d3ee) },
      { role: "civilian", tier: 1, axis: "x", lane: -10 + 0.64, pos: -22, dir: 1, speed: 2.9, max: 39.0, min: -39, mesh: this.kit.buildSpinnerCar(0x708299, 0xf59e0b) },
      { role: "civilian", tier: 1, axis: "x", lane: 20 + 0.64, pos: 14, dir: 1, speed: 2.2, max: 39.0, min: -39, mesh: this.kit.buildCargoHauler() },
      { role: "civilian", tier: 1, axis: "z", lane: -10 - 0.64, pos: -8, dir: 1, speed: 3.0, max: 39.0, min: -39, mesh: this.kit.buildSpinnerCar(0x4b6b5c, 0xf43f5e) },
      { role: "civilian", tier: 1, axis: "z", lane: 10 + 0.64, pos: 10, dir: -1, speed: 2.6, max: 39.0, min: -39, mesh: this.kit.buildSpinnerCar(0x695a73, 0xe879f9) },

      // Tier 2: 3 Additional Civilian Commuters waking up as the metropolis grows (Turn >= 4 or Control >= 25%)
      { role: "civilian", tier: 2, axis: "x", lane: 0 + 0.64, pos: -6, dir: 1, speed: 2.8, max: 19.5, min: -39, mesh: this.kit.buildSpinnerCar(0x5c6d82, 0xf43f5e) },
      { role: "civilian", tier: 2, axis: "x", lane: -10 - 0.64, pos: 26, dir: -1, speed: 2.4, max: 39.0, min: -39, mesh: this.kit.buildCargoHauler() },
      { role: "civilian", tier: 2, axis: "z", lane: -30 - 0.64, pos: -16, dir: 1, speed: 2.9, max: 39.0, min: -39, mesh: this.kit.buildSpinnerCar(0x708299, 0x22d3ee) },

      // NMPD Armored Police APCs — ONLY deploy when Police Heat rises (minHeat 40% -> 70%)!
      { role: "police", minHeat: 40, axis: "x", lane: -20 - 0.64, pos: 10, dir: -1, speed: 3.3, max: 19.5, min: -39, mesh: this.kit.buildArmoredAPC(true) },
      { role: "police", minHeat: 70, axis: "x", lane: 10 - 0.64, pos: 8, dir: -1, speed: 3.1, max: 19.5, min: -39, mesh: this.kit.buildArmoredAPC(true) },
      { role: "police", minHeat: 70, axis: "z", lane: -10 + 0.64, pos: 16, dir: -1, speed: 3.2, max: 39.0, min: -39, mesh: this.kit.buildArmoredAPC(true) },
    ];
    for (const vc of vConfigs) {
      const startVis = vc.role === "civilian" && vc.tier === 1;
      vc.mesh.visible = startVis;
      vc.curSpeed = vc.speed;
      vc.waitTime = 0;
      vc.turnCooldown = 0;
      if (vc.axis === "x") vc.mesh.position.set(vc.pos, 0.025, vc.lane);
      else vc.mesh.position.set(vc.lane, 0.025, vc.pos);
      this.root.add(vc.mesh);
      this.vehicles.push(vc);
    }

    // 10b. EARNED MULTI-TURN SYNDICATE LIGHT-CYCLE COURIERS (Unlock as your Syndicate expands — 0 on Turn 1!)
    // Follow exact open right-hand avenue loops with continuous long-fading glowing neon light-ribbons!
    const patrolCycleSpecs = [
      {
        minBlocks: 3, // Unlocks right after your first captured block!
        colorHex: 0x22d3ee,
        speed: 8.8,
        trailLifetime: 3.4,
        loop: [
          new THREE.Vector3(-9.44, 0.03, 9.44),
          new THREE.Vector3(-9.44, 0.03, -19.44),
          new THREE.Vector3(9.44, 0.03, -19.44),
          new THREE.Vector3(9.44, 0.03, 9.44),
        ],
      },
      {
        minBlocks: 7, // Second electric magenta Recon Cycle joins once you hold 7+ blocks!
        colorHex: 0xf43f5e,
        speed: 9.2,
        trailLifetime: 3.4,
        loop: [
          new THREE.Vector3(-29.44, 0.03, 19.44),
          new THREE.Vector3(-29.44, 0.03, -9.44),
          new THREE.Vector3(-10.56, 0.03, -9.44),
          new THREE.Vector3(-10.56, 0.03, 19.44),
        ],
      },
    ];
    for (const spec of patrolCycleSpecs) {
      const mesh = this.kit.buildLightCycle(spec.colorHex, false);
      mesh.visible = false;
      mesh.position.copy(spec.loop[0]);
      this.root.add(mesh);
      const ribbon = this._createRibbonTrail(spec.colorHex, spec.trailLifetime, 180);
      this.patrolCycles.push({
        mesh,
        ribbon,
        minBlocks: spec.minBlocks,
        loop: spec.loop,
        segIdx: 0,
        segT: 0,
        speed: spec.speed,
        curSpeed: spec.speed,
        waitTime: 0,
      });
    }

    // 11. 4-AGENT SYNDICATE SQUAD (Midtown corner beside the Night Market & Nightclub!)
    const offsets = [[-0.36, -0.34], [0.36, -0.34], [-0.36, 0.34], [0.36, 0.34]];
    this.agentDest.set(-2.5, 0, 2.5);
    offsets.forEach(([ox, oz], idx) => {
      const ag = this.kit.buildPerson({ coatHex: 0x1b2129, pantsHex: 0x12151a, hairHex: idx === 1 ? 0x6b4423 : 0x1a1410, isAgent: true });
      ag.position.set(this.agentDest.x + ox, 0, this.agentDest.z + oz);
      this.root.add(ag);
      this.agents.push({ mesh: ag, ox, oz, bobPhase: idx * 1.4 });
    });

    const wpGeo = new THREE.RingGeometry(0.32, 0.44, 24);
    wpGeo.rotateX(-Math.PI / 2);
    this.waypointRing = new THREE.Mesh(
      wpGeo,
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    this.waypointRing.position.set(this.agentDest.x, 0.04, this.agentDest.z);
    this.root.add(this.waypointRing);

    // 12. SPARSE, CONTEXT-PLACED WALKING CITIZENS (Only in Midtown Market Alley, Civic Park & Storefronts!)
    // Starts calm (8 citizens); expands gently as city stabilizes (+6), clears off streets during NMPD Crackdown!
    const jackets = [0x5c4738, 0x3b4d5e, 0x54593e, 0x693a3a, 0x4b4861, 0x735b3a];
    const hairs = [0x1c1714, 0x6b4423, 0x8a6434, 0x3d281c, 0x141210];
    const pedRoutes = [
      // Tier 1: 8 natural quiet-city citizens (Night Market Alley, Midtown sidewalks & Central Park!)
      { tier: 1, axis: "z", fixed: -0.45, pos: 2.4, dir: 1, speed: 0.55, min: 1.5, max: 8.6 },   // Noodle Market Alley!
      { tier: 1, axis: "z", fixed: 0.55, pos: 7.2, dir: -1, speed: 0.52, min: 1.5, max: 8.6 },   // Noodle Market Alley!
      { tier: 1, axis: "x", fixed: 1.8, pos: -4.2, dir: 1, speed: 0.62, min: -8.5, max: 8.5 },   // NEON PULSE sidewalk
      { tier: 1, axis: "x", fixed: 8.2, pos: 3.4, dir: -1, speed: 0.58, min: -8.5, max: 14.0 },  // Midtown terrace walk
      { tier: 1, axis: "x", fixed: -1.8, pos: 4.5, dir: -1, speed: 0.60, min: -8.0, max: 12.0 }, // Grand Concourse walk
      { tier: 1, axis: "x", fixed: 5.0, pos: -22.0, dir: 1, speed: 0.48, min: -27.5, max: -13.5 }, // Central Civic Park!
      { tier: 1, axis: "z", fixed: -18.2, pos: 3.2, dir: 1, speed: 0.54, min: -6.5, max: 8.5 },  // Hab-Tower walk
      { tier: 1, axis: "x", fixed: -11.8, pos: -4.0, dir: 1, speed: 0.58, min: -12.0, max: 8.0 }, // CyberMed / Corpo edge
      // Tier 2: 6 extra citizens emerging as the city thrives (Control >= 25% & Heat < 70%)
      { tier: 2, axis: "z", fixed: -0.1, pos: 5.0, dir: 1, speed: 0.54, min: 1.5, max: 8.6 },
      { tier: 2, axis: "x", fixed: 1.8, pos: 6.5, dir: -1, speed: 0.64, min: -8.5, max: 16.0 },
      { tier: 2, axis: "z", fixed: 8.2, pos: -4.0, dir: 1, speed: 0.56, min: -14.0, max: 8.5 },
      { tier: 2, axis: "x", fixed: -18.2, pos: -18.0, dir: 1, speed: 0.58, min: -30.0, max: -2.0 },
      { tier: 2, axis: "z", fixed: -8.2, pos: -8.0, dir: -1, speed: 0.62, min: -24.0, max: 8.0 },
      { tier: 2, axis: "x", fixed: 8.2, pos: -16.0, dir: 1, speed: 0.52, min: -28.0, max: -12.0 },
    ];
    pedRoutes.forEach((pr, i) => {
      const mesh = this.kit.buildPerson({
        coatHex: jackets[i % jackets.length],
        pantsHex: 0x20252d,
        hairHex: hairs[i % hairs.length],
        isAgent: false,
      });
      mesh.visible = pr.tier === 1;
      if (pr.axis === "x") mesh.position.set(pr.pos, 0, pr.fixed);
      else mesh.position.set(pr.fixed, 0, pr.pos);
      this.root.add(mesh);
      this.civilians.push({ mesh, latOffset: 0, ...pr });
    });

    // Container for the physically growing BLACKWIRE Aerial Neural Grid linking your owned blocks!
    this.syndicateLinksGroup = new THREE.Group();
    this.root.add(this.syndicateLinksGroup);

    // BATCH ALL STATIC ARCHITECTURE, ROADS, MONORAIL RAILS & OUTER WORLD BY MATERIAL (~2,500 -> ~60 draw calls!)
    this._optimizeStaticCity();
    this.renderer.shadowMap.needsUpdate = true;

    const preset = CAMERA_PRESETS[this.activePreset] || CAMERA_PRESETS.city;
    if (this.gameSnapshot) {
      this._buildTerritoryOverlays(this.gameSnapshot);
      this.syncGameState(this.gameSnapshot);
    }
    if (this.onHudUpdate) {
      this.onHudUpdate({ mode: "city", preset: this.activePreset, label: preset.label, seed, mood: this.mood, cityStyle: this.cityStyle });
    }
  }

  /**
   * High-Performance Static Geometry Merger (runs once per buildCity in ~10-18ms):
   * Combines thousands of static buildings, Obsidian Grid neon edge-frames, road tiles,
   * monorail segments, pylons, and outer horizon monoliths into ~40-65 single-draw-call batches!
   */
  _optimizeStaticCity() {
    const dynRoots = new Set();
    const markDyn = (o) => { if (o) dynRoots.add(o); };
    for (const v of this.vehicles) markDyn(v.mesh);
    for (const pc of this.patrolCycles) { markDyn(pc.mesh); markDyn(pc.ribbon?.group); }
    for (const a of this.agents) markDyn(a.mesh);
    for (const c of this.civilians) markDyn(c.mesh);
    for (const mc of this.monorailCars) markDyn(mc);
    if (this.monorailTrail?.group) markDyn(this.monorailTrail.group);
    for (const av of this.flyingAVs) markDyn(av.mesh);
    for (const h of this.helicopters) markDyn(h.mesh);
    markDyn(this.parkedChopper);
    for (const rb of this.heatRoadblocks) markDyn(rb);
    for (const sp of this.spinners) markDyn(sp);
    for (const sl of this.searchlights) markDyn(sl);
    for (const hp of this.holoProjectors) markDyn(hp);
    for (const tb of this.outerTurbines) markDyn(tb);
    for (const st of this.steamPuffs) markDyn(st.mesh);
    for (const wg of this.walkGrounds) markDyn(wg);
    markDyn(this.waypointRing);
    markDyn(this.syndicateLinksGroup);

    const isInsideDynamic = (obj) => {
      let cur = obj;
      while (cur && cur !== this.root) {
        if (dynRoots.has(cur) || cur.userData?.dynamic) return true;
        cur = cur.parent;
      }
      return false;
    };

    this.root.updateMatrixWorld(true);
    const buckets = new Map();

    this.root.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry || !obj.material || Array.isArray(obj.material)) return;
      if (obj.isInstancedMesh || obj.isSkinnedMesh) return;
      if (obj.material === this.canalMat || obj.material === this.oceanMat) return;
      if (isInsideDynamic(obj)) return;
      const g = obj.geometry;
      const posAttr = g.attributes.position;
      if (!posAttr || posAttr.count === 0) return;

      const hasNorm = Boolean(g.attributes.normal);
      const hasUv = Boolean(g.attributes.uv);
      const hasCol = Boolean(g.attributes.color);
      const key = `${obj.material.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}|${hasNorm ? 1 : 0}|${hasUv ? 1 : 0}|${hasCol ? 1 : 0}`;
      let list = buckets.get(key);
      if (!list) {
        list = {
          material: obj.material,
          castShadow: obj.castShadow,
          receiveShadow: obj.receiveShadow,
          hasNorm,
          hasUv,
          hasCol,
          meshes: [],
        };
        buckets.set(key, list);
      }
      list.meshes.push(obj);
    });

    const vPos = new THREE.Vector3();
    const vNorm = new THREE.Vector3();
    const nMat = new THREE.Matrix3();
    const mergedGroup = new THREE.Group();
    mergedGroup.name = "static_merged_batches";

    for (const bucket of buckets.values()) {
      if (bucket.meshes.length < 2) continue;
      let totalVerts = 0;
      for (const m of bucket.meshes) {
        const g = m.geometry;
        totalVerts += g.index ? g.index.count : g.attributes.position.count;
      }
      if (totalVerts === 0) continue;

      const outPos = new Float32Array(totalVerts * 3);
      const outNorm = bucket.hasNorm ? new Float32Array(totalVerts * 3) : null;
      const outUv = bucket.hasUv ? new Float32Array(totalVerts * 2) : null;
      const outCol = bucket.hasCol ? new Float32Array(totalVerts * 3) : null;

      let cursor = 0;
      const toDisposeGeos = new Set();

      for (const m of bucket.meshes) {
        const g = m.geometry;
        const pos = g.attributes.position;
        const norm = bucket.hasNorm ? g.attributes.normal : null;
        const uv = bucket.hasUv ? g.attributes.uv : null;
        const col = bucket.hasCol ? g.attributes.color : null;
        const idx = g.index;
        const mw = m.matrixWorld;
        if (norm) nMat.getNormalMatrix(mw);

        const count = idx ? idx.count : pos.count;
        for (let k = 0; k < count; k++) {
          const vi = idx ? idx.getX(k) : k;
          vPos.fromBufferAttribute(pos, vi).applyMatrix4(mw);
          const p3 = cursor * 3;
          outPos[p3 + 0] = vPos.x;
          outPos[p3 + 1] = vPos.y;
          outPos[p3 + 2] = vPos.z;
          if (outNorm && norm) {
            vNorm.fromBufferAttribute(norm, vi).applyMatrix3(nMat).normalize();
            outNorm[p3 + 0] = vNorm.x;
            outNorm[p3 + 1] = vNorm.y;
            outNorm[p3 + 2] = vNorm.z;
          }
          if (outUv && uv) {
            const p2 = cursor * 2;
            outUv[p2 + 0] = uv.getX(vi);
            outUv[p2 + 1] = uv.getY(vi);
          }
          if (outCol && col) {
            outCol[p3 + 0] = col.getX(vi);
            outCol[p3 + 1] = col.getY(vi);
            outCol[p3 + 2] = col.getZ(vi);
          }
          cursor++;
        }

        if (m.parent) m.parent.remove(m);
        toDisposeGeos.add(g);
      }

      for (const oldG of toDisposeGeos) oldG.dispose();

      const mergedGeo = new THREE.BufferGeometry();
      mergedGeo.setAttribute("position", new THREE.BufferAttribute(outPos, 3));
      if (outNorm) mergedGeo.setAttribute("normal", new THREE.BufferAttribute(outNorm, 3));
      if (outUv) mergedGeo.setAttribute("uv", new THREE.BufferAttribute(outUv, 2));
      if (outCol) mergedGeo.setAttribute("color", new THREE.BufferAttribute(outCol, 3));
      mergedGeo.computeBoundingSphere();

      const batchMesh = new THREE.Mesh(mergedGeo, bucket.material);
      batchMesh.castShadow = bucket.castShadow;
      batchMesh.receiveShadow = bucket.receiveShadow;
      mergedGroup.add(batchMesh);
    }

    this.root.add(mergedGroup);
  }

  /**
   * 360-DEGREE OBSIDIAN MATRIX HORIZON WORLD (For "THE GRID" City Pack!)
   * Endless glossy blue-black laser grid plain, digital mirror ocean, crystalline obsidian
   * mountains with blazing cyan/white ridges, and distant silhouetted horizon monoliths!
   */
  _buildGridOuterWorld(rng) {
    const outer = new THREE.Group();

    // 1. Endless Glowing Cyan-on-Obsidian Horizon Laser-Grid Floor (360° surrounding the 84x84 city!)
    const hTex = (this.tex.gridHorizon || this.tex.plaza).clone();
    hTex.repeat.set(36, 36);
    hTex.needsUpdate = true;
    const gridFloorMat = new THREE.MeshStandardMaterial({
      map: hTex,
      emissiveMap: hTex,
      emissive: new THREE.Color(0x0c4a6e),
      emissiveIntensity: 0.72,
      roughness: 0.14,
      metalness: 0.86,
    });
    gridFloorMat.userData = { perBuild: true, ownsMap: true };
    const gridPlane = new THREE.Mesh(new THREE.PlaneGeometry(310, 310), gridFloorMat);
    gridPlane.rotation.x = -Math.PI / 2;
    gridPlane.position.set(0, -0.62, 0);
    outer.add(gridPlane);

    // Glowing pure-white + ice-cyan perimeter circuit frame around the 84x84 core city!
    const borderCyan = new THREE.MeshBasicMaterial({ color: 0x38e8ff });
    const borderWhite = new THREE.MeshBasicMaterial({ color: 0xe0fbff });
    for (const sz of [-42.4, 42.4]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(85.2, 0.14, 0.24), borderCyan);
      bar.position.set(0, 0.04, sz);
      outer.add(bar);
    }
    for (const sx of [-42.4, 42.4]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 85.2), borderCyan);
      bar.position.set(sx, 0.04, 0);
      outer.add(bar);
    }

    // 2. East Digital Mirror Sea (x = +42.5 .. +155) with shimmering cyan scan-reflections & floating beacons!
    const oTex = this.tex.canalWater.clone();
    oTex.repeat.set(16, 36);
    oTex.needsUpdate = true;
    this.oceanMat = new THREE.MeshStandardMaterial({
      map: oTex,
      color: 0x05182e,
      emissive: 0x083358,
      emissiveIntensity: 0.65,
      roughness: 0.08,
      metalness: 0.92,
    });
    this.oceanMat.userData = { perBuild: true, ownsMap: true };
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(112, 300), this.oceanMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(98, -0.52, 0);
    outer.add(sea);

    for (const [bx, bz, white] of [[52, -30, true], [56, -10, false], [54, 14, true], [60, 34, false], [74, -20, false], [76, 22, true]]) {
      const pylon = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), white ? borderWhite : borderCyan);
      pylon.position.set(bx, 0.55, bz);
      outer.add(pylon);
    }

    // 3. North & Northwest Faceted Obsidian Crystal Mountains with Glowing White-Cyan Peak Ridges!
    const rockObsidian = new THREE.MeshStandardMaterial({ color: 0x050b16, roughness: 0.22, metalness: 0.85, flatShading: true });
    rockObsidian.userData.perBuild = true;
    const peakWireMat = new THREE.MeshBasicMaterial({ color: 0x38e8ff, wireframe: true, transparent: true, opacity: 0.28 });
    peakWireMat.userData.perBuild = true;
    const peaks = [
      [-86, -68, 22, 17], [-54, -74, 28, 19], [-20, -80, 32, 21],
      [16, -74, 25, 18], [48, -72, 20, 15], [-92, -34, 18, 14],
    ];
    peaks.forEach(([mx, mz, mh, mr]) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 4), rockObsidian);
      cone.position.set(mx, mh / 2 - 0.6, mz);
      cone.rotation.y = Math.PI / 4;
      const wire = new THREE.Mesh(new THREE.ConeGeometry(mr + 0.14, mh + 0.14, 4), peakWireMat);
      wire.position.copy(cone.position);
      wire.rotation.y = Math.PI / 4;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), borderWhite);
      tip.position.set(mx, mh - 0.5, mz);
      outer.add(cone, wire, tip);
    });

    // 4. Distant Horizon Silhouette Mega-Monoliths (West & South — echoing the distant Grid skyline!)
    const monoMat = new THREE.MeshStandardMaterial({ color: 0x040914, roughness: 0.22, metalness: 0.85 });
    for (let i = 0; i < 22; i++) {
      const side = i % 2 === 0 ? "west" : "south";
      const x = side === "west" ? -56 - rng() * 52 : -44 + rng() * 88;
      const z = side === "west" ? -38 + rng() * 86 : 56 + rng() * 48;
      const bw = 3.2 + rng() * 4.5;
      const bd = 3.2 + rng() * 4.5;
      const bh = 6.0 + rng() * 16.0;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), monoMat);
      tower.position.set(x, bh / 2 - 0.6, z);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.14, bh, 0.14), i % 3 === 0 ? borderWhite : borderCyan);
      spine.position.set(x + bw / 2, bh / 2 - 0.6, z + bd / 2);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.14, 0.14, bd + 0.14), borderCyan);
      crown.position.set(x, bh - 0.55, z);
      outer.add(tower, spine, crown);
    }

    this.root.add(outer);
  }

  /**
   * 360-DEGREE SURROUNDING OUTER BIOMES (Kills the floating-island void!)
   *  - EAST (+X): Deep Cyberpunk Harbor Ocean Bay, seawall light-buoys, moored dark tankers & offshore wind turbines
   *  - NORTH (-Z): Jagged Obsidian Mountain Range with aviation beacons behind Corpo Downtown
   *  - WEST (-X): Nocturnal Evergreen Pine Forest + Agritech Cyber-Farmland, Glowing Hydroponic Greenhouses & Windmills
   *  - SOUTH (+Z): Arid Badlands Desert Mesas, Scrap-Metal Junkyards & Solar Array Flats
   */
  _buildOuterBiomes(rng) {
    const outer = new THREE.Group();

    // 1. EAST: DEEP CYBERPUNK HARBOR OCEAN BAY (x = +42 .. +145, z = -140 .. +140)
    const oTex = this.tex.canalWater.clone();
    oTex.repeat.set(16, 36);
    oTex.needsUpdate = true;
    this.oceanMat = new THREE.MeshStandardMaterial({
      map: oTex,
      color: 0x0c243a,
      emissive: 0x041526,
      emissiveIntensity: 0.55,
      roughness: 0.16,
      metalness: 0.55,
    });
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(108, 280), this.oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(96, -0.58, 0);
    outer.add(ocean);

    // Coastal seawall edge bumper along x = +42.1 + glowing harbor buoys!
    const seawall = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.75, 86),
      new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.75 })
    );
    seawall.position.set(42.2, -0.22, 0);
    const seaLight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 84), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    seaLight.position.set(42.5, 0.18, 0);
    outer.add(seawall, seaLight);

    const buoyMatR = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const buoyMatC = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    for (const [bx, bz, c] of [[50, -32, 0], [54, -12, 1], [52, 12, 0], [58, 34, 1], [68, -22, 1], [72, 22, 0]]) {
      const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      bBody.position.set(bx, -0.36, bz);
      const bLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), c ? buoyMatC : buoyMatR);
      bLamp.position.set(bx, 0.12, bz);
      outer.add(bBody, bLamp);
    }

    // Two moored dark cargo tankers + offshore industrial rig platform in the harbor!
    for (const [tx, tz, rot] of [[62, -4, 0.12], [76, 40, -0.25]]) {
      const ship = new THREE.Group();
      ship.position.set(tx, -0.45, tz);
      ship.rotation.y = rot;
      const hull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 15.0), new THREE.MeshStandardMaterial({ color: 0x1b2434, roughness: 0.65, metalness: 0.45 }));
      hull.position.y = 0.5;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 2.6), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 }));
      bridge.position.set(0, 2.2, -5.0);
      const bWin = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.45, 0.2), new THREE.MeshBasicMaterial({ color: 0xfde68a }));
      bWin.position.set(0, 2.8, -3.65);
      ship.add(hull, bridge, bWin);
      const cCols = [0x9f1239, 0x0e7490, 0xb45309, 0x334155];
      for (let k = 0; k < 4; k++) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 2.2), new THREE.MeshStandardMaterial({ color: cCols[k % cCols.length], roughness: 0.7 }));
        box.position.set(0, 1.65, -1.6 + k * 2.5);
        ship.add(box);
      }
      outer.add(ship);
    }

    // Helper: sleek white-slate wind turbine with spinning rotor blades!
    const makeWindTurbine = (x, z, baseY = 0) => {
      const tg = new THREE.Group();
      tg.position.set(x, baseY, z);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 8.6, 8), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.5 }));
      mast.position.y = 4.3;
      const hub = new THREE.Group();
      hub.position.set(0, 8.5, 0.28);
      const rotorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.45 });
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.9, 0.06), rotorMat);
        blade.position.y = 1.45;
        const arm = new THREE.Group();
        arm.rotation.z = (b * Math.PI * 2) / 3;
        arm.add(blade);
        hub.add(arm);
      }
      const tipLight = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), buoyMatR);
      tipLight.position.set(0, 8.85, 0);
      tg.add(mast, hub, tipLight);
      this.outerTurbines.push(hub);
      return tg;
    };
    outer.add(makeWindTurbine(58, -42, -0.55));
    outer.add(makeWindTurbine(70, -56, -0.55));
    outer.add(makeWindTurbine(82, -32, -0.55));

    // 2. NORTH: OBSIDIAN CYBERPUNK MOUNTAIN RANGE (z = -42 .. -135, x = -130 .. +42)
    const mGround = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 96),
      new THREE.MeshStandardMaterial({ color: 0x101724, roughness: 0.94, metalness: 0.08 })
    );
    mGround.rotation.x = -Math.PI / 2;
    mGround.position.set(-46, -0.42, -90);
    outer.add(mGround);

    const rockMat1 = new THREE.MeshStandardMaterial({ color: 0x1a2436, roughness: 0.88, metalness: 0.16, flatShading: true });
    const rockMat2 = new THREE.MeshStandardMaterial({ color: 0x141d2c, roughness: 0.92, metalness: 0.12, flatShading: true });
    const peaks = [
      [-86, -64, 24, 22], [-64, -58, 17, 16], [-44, -66, 26, 20], [-22, -59, 18, 15],
      [-4, -72, 30, 24], [18, -60, 19, 16], [34, -74, 22, 18],
      [-74, -92, 34, 28], [-32, -96, 38, 30], [8, -98, 32, 26],
      [-108, -54, 22, 19], [-98, -82, 28, 24],
    ];
    peaks.forEach(([mx, mz, mh, mr], idx) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), idx % 2 === 0 ? rockMat1 : rockMat2);
      cone.position.set(mx, mh / 2 - 0.5, mz);
      cone.rotation.y = idx * 0.7;
      outer.add(cone);
      if (mh >= 24) {
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), buoyMatR);
        beacon.position.set(mx, mh - 0.3, mz);
        outer.add(beacon);
      }
    });

    // 3. WEST: NOCTURNAL PINE FOREST & AGRITECH CYBER-FARMLAND (x = -42 .. -135, z = -42 .. +44)
    const westForestFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(96, 56),
      new THREE.MeshStandardMaterial({ color: 0x112420, roughness: 0.96 })
    );
    westForestFloor.rotation.x = -Math.PI / 2;
    westForestFloor.position.set(-90, -0.40, -14);
    outer.add(westForestFloor);

    const pineTrunkMat = new THREE.MeshStandardMaterial({ color: 0x26211f, roughness: 0.9 });
    const pineLeafMats = [
      new THREE.MeshStandardMaterial({ color: 0x123e36, roughness: 0.9, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x0f322f, roughness: 0.9, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x17483b, roughness: 0.9, flatShading: true }),
    ];
    for (let i = 0; i < 65; i++) {
      const tx = -46 - rng() * 58;
      const tz = -39 + rng() * 51;
      const sc = 0.8 + rng() * 0.95;
      const tr = new THREE.Group();
      tr.position.set(tx, -0.40, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * sc, 0.22 * sc, 1.2 * sc, 5), pineTrunkMat);
      trunk.position.y = 0.6 * sc;
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.05 * sc, 2.4 * sc, 6), pineLeafMats[i % 3]);
      c1.position.y = 1.9 * sc;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.75 * sc, 1.8 * sc, 6), pineLeafMats[(i + 1) % 3]);
      c2.position.y = 3.0 * sc;
      tr.add(trunk, c1, c2);
      outer.add(tr);
    }

    // Southwest-West Cyber-Farmland & Glowing Hydroponic Greenhouses (x = -42 .. -128, z = +14 .. +44)
    const farmFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(92, 34),
      new THREE.MeshStandardMaterial({ color: 0x1b241d, roughness: 0.95 })
    );
    farmFloor.rotation.x = -Math.PI / 2;
    farmFloor.position.set(-88, -0.40, 31);
    outer.add(farmFloor);

    // Tilled dark crop strips + glowing magenta/cyan hydroponic greenhouses + grain silos + wind turbines!
    const fieldMat1 = new THREE.MeshStandardMaterial({ color: 0x1e3326, roughness: 0.95 });
    const fieldMat2 = new THREE.MeshStandardMaterial({ color: 0x263120, roughness: 0.95 });
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const fx = -52 - col * 14.5;
        const fz = 18 + row * 7.2;
        const patch = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.08, 5.4), (row + col) % 2 === 0 ? fieldMat1 : fieldMat2);
        patch.position.set(fx, -0.36, fz);
        outer.add(patch);
      }
    }
    const ghGlassMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      transparent: true,
      opacity: 0.78,
    });
    const ghGlassCyan = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x0e7490,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      transparent: true,
      opacity: 0.78,
    });
    for (let g = 0; g < 4; g++) {
      const gx = -52 - (g % 2) * 14.5;
      const gz = 18 + Math.floor(g / 2) * 14.4;
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 9.6, 10, 1, false, 0, Math.PI), g % 2 === 0 ? ghGlassMat : ghGlassCyan);
      dome.rotation.z = Math.PI / 2;
      dome.position.set(gx, -0.32, gz);
      outer.add(dome);
    }
    outer.add(makeWindTurbine(-68, 16, -0.4));
    outer.add(makeWindTurbine(-84, 28, -0.4));
    outer.add(makeWindTurbine(-96, 12, -0.4));

    // 4. SOUTH: ARID DESERT BADLANDS, SCRAP JUNKYARDS & SOLAR ARRAY FLATS (z = +42 .. +135, x = -130 .. +42)
    const desertFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(176, 94),
      new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 0.96, metalness: 0.04 })
    );
    desertFloor.rotation.x = -Math.PI / 2;
    desertFloor.position.set(-46, -0.42, 89);
    outer.add(desertFloor);

    // Stepped Desert Mesas
    const mesaMat = new THREE.MeshStandardMaterial({ color: 0x352c26, roughness: 0.92, flatShading: true });
    for (const [mx, mz, mr, mh] of [[-78, 86, 14, 7.5], [-26, 98, 18, 9.0], [18, 92, 15, 7.0], [-104, 68, 13, 6.5]]) {
      const m1 = new THREE.Mesh(new THREE.CylinderGeometry(mr * 0.65, mr, mh, 7), mesaMat);
      m1.position.set(mx, mh / 2 - 0.45, mz);
      outer.add(m1);
    }

    // Cyber-Junkyard District (x = -24 .. +34, z = +47 .. +72): stacked crushed containers, scrap mounds & amber poles!
    const scrapMats = [
      new THREE.MeshStandardMaterial({ color: 0x4b3832, roughness: 0.86, metalness: 0.45 }),
      new THREE.MeshStandardMaterial({ color: 0x363e4a, roughness: 0.82, metalness: 0.55 }),
      new THREE.MeshStandardMaterial({ color: 0x6b3a2e, roughness: 0.88, metalness: 0.40 }),
    ];
    for (let j = 0; j < 26; j++) {
      const jx = -22 + rng() * 54;
      const jz = 47 + rng() * 24;
      const jw = 1.6 + rng() * 2.8;
      const jh = 0.8 + rng() * 2.2;
      const jd = 1.4 + rng() * 2.4;
      const pile = new THREE.Mesh(new THREE.BoxGeometry(jw, jh, jd), scrapMats[j % scrapMats.length]);
      pile.position.set(jx, jh / 2 - 0.40, jz);
      pile.rotation.y = rng() * Math.PI;
      pile.rotation.z = (rng() - 0.5) * 0.22;
      outer.add(pile);
    }
    const amberGlow = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    for (const [lx, lz] of [[-12, 54], [6, 56], [24, 54]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.6, 6), scrapMats[1]);
      pole.position.set(lx, 1.9, lz);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.3), amberGlow);
      lamp.position.set(lx, 4.2, lz);
      outer.add(pole, lamp);
    }

    // Geometric Desert Solar Array Flats (x = -84 .. -34, z = +49 .. +76)
    const solarMat = new THREE.MeshStandardMaterial({ color: 0x172554, emissive: 0x0c1b44, emissiveIntensity: 0.45, roughness: 0.22, metalness: 0.75 });
    for (let sr = 0; sr < 4; sr++) {
      for (let sc = 0; sc < 5; sc++) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.12, 3.2), solarMat);
        panel.position.set(-40 - sc * 9.5, 0.65, 51 + sr * 6.4);
        panel.rotation.x = 0.34;
        outer.add(panel);
      }
    }

    this.root.add(outer);
  }

  /** Attach live BLACKWIRE gameplay callbacks & render 3D territory markers on all 24 landmarks */
  attachGame(initialSnapshot, onBlockSelect, onBlockHover = null, onAmbientClick = null) {
    this.onBlockSelect = onBlockSelect;
    this.onBlockHover = onBlockHover;
    this.onAmbientClick = onAmbientClick;
    this.gameSnapshot = initialSnapshot;
    if (this.mode === "city") {
      this._buildTerritoryOverlays(initialSnapshot);
      this.syncGameState(initialSnapshot);
    }
  }

  _buildTerritoryOverlays(snap) {
    for (const m of this.territoryMarkers.values()) this.root.remove(m);
    this.territoryMarkers.clear();
    this.plotHeights.clear();
    this.maxSkylineY = 12.0;
    this.blockHitBoxes = [];
    for (const b of snap.blocks) {
      const isSuper = b.id === "twin_towers" || b.id === "central_park";
      const w = isSuper ? 15.2 : 6.4;
      const d = 6.2;
      const hY = b.isHQ ? 10.6 : b.zone === "corpo" ? 6.8 : b.type === "residential" ? 5.8 : 4.2;
      const marker = this.kit.buildTerritoryMarker(w, d, b.isHQ, hY);
      marker.position.set(b.x, 0, b.z);
      marker.userData.hitBox.userData.blockId = b.id;
      this.root.add(marker);
      this.territoryMarkers.set(b.id, marker);
      this.blockHitBoxes.push(marker.userData.hitBox);
    }
  }

  /** Synchronize 3D city markers, blackouts, rival intent reticles, heat roadblocks & chopper patrol with game state */
  syncGameState(snap) {
    this.gameSnapshot = snap;
    if (this.mode !== "city") return;
    if (this.territoryMarkers.size === 0) this._buildTerritoryOverlays(snap);

    const factionHex = { player: 0x22d3ee, rival_a: 0xf43f5e, rival_b: 0xf5b02e, neutral: 0x94a3b8 };
    const intentSet = new Set(Object.values(snap.rivalIntents || {}));

    for (const b of snap.blocks) {
      const m = this.territoryMarkers.get(b.id);
      if (!m) continue;
      const col = factionHex[b.owner] || 0x94a3b8;
      m.userData.borderMat.color.setHex(col);
      m.userData.borderMat.opacity = b.owner === "neutral" ? 0.58 : 0.84;
      m.userData.beaconMat.color.setHex(col);
      if (m.userData.skyBeamMat) {
        m.userData.skyBeamMat.color.setHex(b.owner === "player" ? 0x22d3ee : b.owner === "rival_a" ? 0xf43f5e : 0xfacc15);
      }
      const isSelected = b.id === snap.selectedBlockId;
      const isHovered = b.id === this.hoveredBlockId;
      m.userData.selMat.opacity = isSelected ? 0.92 : isHovered ? 0.62 : 0.0;
      m.userData.selMat.color.setHex(isSelected ? 0xffffff : 0x67e8f9);
      if (m.userData.selRing) m.userData.selRing.visible = isSelected || isHovered;
      const hasWarn = intentSet.has(b.id);
      m.userData.warnMat.opacity = hasWarn ? 0.88 : 0.0;
      if (m.userData.warnRing) m.userData.warnRing.visible = hasWarn;
      if (m.userData.blackoutGroup) m.userData.blackoutGroup.visible = b.blackoutTurns > 0;

      // Sync visible 3D Rival Enforcer Guards standing on Rival-owned blocks!
      const existingGuard = this.rivalGuards.get(b.id);
      if (b.owner === "rival_a" || b.owner === "rival_b") {
        const coatHex = b.owner === "rival_a" ? 0x7f1d2e : 0x784912;
        if (!existingGuard || existingGuard.userData.faction !== b.owner) {
          if (existingGuard) this.root.remove(existingGuard);
          const pair = new THREE.Group();
          pair.userData.faction = b.owner;
          for (const [ox, oz] of [[1.9, 2.7], [2.45, 2.7]]) {
            const gUnit = this.kit.buildPerson({ coatHex, pantsHex: 0x161922, hairHex: 0x1a1410, isAgent: true });
            gUnit.position.set(b.x + ox, 0, b.z + oz);
            pair.add(gUnit);
          }
          this.root.add(pair);
          this.rivalGuards.set(b.id, pair);
        }
      } else if (existingGuard) {
        this.root.remove(existingGuard);
        this.rivalGuards.delete(b.id);
      }
    }

    // Dynamic Heat, Security & Living City Evolution Sync!
    const heat = snap.heat || 0;
    const turn = snap.turn || 1;
    const playerCount = snap.control?.counts?.player || 2;
    const controlPct = snap.control?.pct || 8;
    const isCrackdown = heat >= 70;
    const isVictory = snap.outcome?.status === "victory";

    // 1. Block-level Security Drones (ONLY on HQ / Fortified / Police blocks — and SHUT DOWN during EMP Blackout!)
    const activeDroneIds = new Set();
    for (const b of snap.blocks) {
      const needsDrone = b.blackoutTurns === 0 && (b.isHQ || b.fortified || b.type === "police");
      const droneCol =
        b.type === "police" && b.owner === "neutral"
          ? 0x38bdf8
          : factionHex[b.owner] || 0x38bdf8;
      if (needsDrone) {
        activeDroneIds.add(b.id);
        const existing = this.blockDrones.get(b.id);
        if (!existing || existing.col !== droneCol) {
          if (existing) this.root.remove(existing.mesh);
          const mesh = this.kit.buildPatrolDrone(droneCol);
          this.root.add(mesh);
          const droneBaseY = this._getPlotHeight(b.x, b.z, b.isHQ ? 10.5 : b.zone === "corpo" ? 6.5 : 4.2);
          this.blockDrones.set(b.id, {
            mesh,
            col: droneCol,
            cx: b.x,
            cz: b.z,
            rx: b.id === "twin_towers" ? 7.6 : 4.1,
            rz: 3.8,
            y: Math.max(4.4, droneBaseY + 1.25),
            speed: b.isHQ ? 0.62 : 0.72,
            phase: (b.x * 0.37 + b.z * 0.21) % (Math.PI * 2),
          });
        }
      }
    }
    for (const [bId, d] of this.blockDrones.entries()) {
      if (!activeDroneIds.has(bId)) {
        this.root.remove(d.mesh);
        this.blockDrones.delete(bId);
      }
    }

    // 2. Block-level Physical Visual Evolution (Player Holo-Relays, Lockdown Barricades, ROOK Ward & Vault Convoy!)
    const vaultBlockId = snap.activeCityEvent?.id === "vault_convoy" ? snap.activeCityEvent.blockId : null;
    for (const b of snap.blocks) {
      const sig = `${b.owner === "player" && !b.isHQ ? "P" : ""}${b.safehouse ? "S" : ""}${b.lockdownTurns > 0 ? "L" : ""}${(b.wardTurns || 0) > 0 ? "W" : ""}${b.id === vaultBlockId ? "V" : ""}`;
      const prev = this.blockEvolutionProps.get(b.id);
      if (prev && prev.sig === sig) continue;
      if (prev) {
        this.root.remove(prev.group);
        this.blockEvolutionProps.delete(b.id);
      }
      if (!sig) continue;
      const grp = new THREE.Group();
      let relay = null;
      if (b.owner === "player" && !b.isHQ) {
        // Captured non-HQ blocks sprout a sleek glowing BLACKWIRE Rooftop Holo-Relay!
        relay = this.kit.buildHoloProjection(b.safehouse ? 0x34d399 : 0x22d3ee, b.safehouse ? 0.72 : 0.56);
        const topY = this._getPlotHeight(b.x, b.z, b.zone === "corpo" ? 6.0 : b.type === "residential" ? 5.2 : 3.8);
        relay.position.set(b.x, topY + 0.35, b.z);
        grp.add(relay);
      }
      let barPos = null;
      if (b.lockdownTurns > 0) {
        // Locked-down blocks physically get an NMPD flashing street barricade right out front!
        const bar = this.kit.buildPoliceRoadblock();
        const bz = Math.min(38, b.z + 3.4);
        bar.position.set(b.x, 0, bz);
        grp.add(bar);
        barPos = { x: b.x, z: bz };
      }
      if ((b.wardTurns || 0) > 0) {
        // ROOK's Overwatch Shield: glowing emerald-cyan protective energy halo!
        const wardGeo = new THREE.TorusGeometry(3.45, 0.08, 8, 32);
        wardGeo.rotateX(Math.PI / 2);
        const wardMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.78 });
        wardMat.userData.perBuild = true;
        const w1 = new THREE.Mesh(wardGeo, wardMat);
        w1.position.set(b.x, 1.4, b.z);
        const w2 = new THREE.Mesh(wardGeo.clone(), wardMat);
        w2.position.set(b.x, 3.2, b.z);
        w2.scale.set(0.86, 1, 0.86);
        grp.add(w1, w2);
      }
      if (b.id === vaultBlockId) {
        // Armored Vault Convoy live gold beacon (+₵85 bonus haul!)
        const vBeamGeo = new THREE.CylinderGeometry(0.42, 0.72, 16, 12, 1, true);
        const vBeamMat = new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        vBeamMat.userData.perBuild = true;
        const vBeam = new THREE.Mesh(vBeamGeo, vBeamMat);
        vBeam.position.set(b.x, 8.0, b.z);
        grp.add(vBeam);
      }
      this.root.add(grp);
      this.blockEvolutionProps.set(b.id, { sig, group: grp, relay, barPos });
    }

    // 3. Growing Physical BLACKWIRE Aerial Neural Grid linking adjacent Player-Controlled Blocks!
    const playerBlocks = snap.blocks.filter((b) => b.owner === "player");
    const linkSig = playerBlocks.map((b) => b.id).sort().join("|");
    if (this.syndicateLinksGroup && linkSig !== this.lastPlayerLinkSig) {
      this.lastPlayerLinkSig = linkSig;
      while (this.syndicateLinksGroup.children.length) {
        this.syndicateLinksGroup.remove(this.syndicateLinksGroup.children.pop());
      }
      for (let i = 0; i < playerBlocks.length; i++) {
        for (let j = i + 1; j < playerBlocks.length; j++) {
          const a = playerBlocks[i];
          const c = playerBlocks[j];
          if (Math.hypot(a.x - c.x, a.z - c.z) <= 23.5) {
            const ya = a.isHQ ? 8.2 : a.zone === "corpo" ? 5.6 : 4.0;
            const yc = c.isHQ ? 8.2 : c.zone === "corpo" ? 5.6 : 4.0;
            this.syndicateLinksGroup.add(this.kit.buildSkyDataConduit(a.x, ya, a.z, c.x, yc, c.z, 0x22d3ee));
          }
        }
      }
    }

    // 4. Meaningful Street Traffic, Police APCs, Earned Syndicate Light Cycles & Citizens!
    for (const vc of this.vehicles) {
      if (vc.role === "civilian") {
        vc.mesh.visible = vc.tier === 1 ? true : !isCrackdown && (turn >= 4 || controlPct >= 25);
      } else if (vc.role === "police") {
        vc.mesh.visible = heat >= (vc.minHeat || 40);
      }
    }
    for (const pc of this.patrolCycles) {
      const shouldShow = playerCount >= pc.minBlocks;
      if (!shouldShow && pc.mesh.visible) {
        pc.ribbon.pts.length = 0;
        this._syncRibbonBuffers(pc.ribbon);
      }
      pc.mesh.visible = shouldShow;
    }
    for (const av of this.flyingAVs) {
      av.mesh.visible = av.tier === 1 || turn >= 4 || heat >= 40;
    }
    this.civilians.forEach((c, idx) => {
      if (isCrackdown) c.mesh.visible = idx < 3; // Streets clear out in fear during NMPD Crackdown!
      else if (c.tier === 1) c.mesh.visible = true;
      else c.mesh.visible = controlPct >= 25 || turn >= 5;
    });

    // 5. Dynamic Heat Roadblocks & Black Tactical Helicopters (Parked -> Scramble at 70% Heat!)
    const showRoadblocks = heat >= 40;
    for (const rb of this.heatRoadblocks) rb.visible = showRoadblocks;
    if (this.parkedChopper) this.parkedChopper.visible = !isCrackdown;
    for (const h of this.helicopters) {
      h.mesh.visible = heat >= (h.minHeat || 70);
    }

    const sqBlock = snap.blocks.find((b) => b.id === snap.squadBlockId);
    if (sqBlock) {
      this.moveSquadToBlock(sqBlock.id);
      if (this.helicopters.length > 0) {
        if (isCrackdown) {
          this.helicopters[0].cx = sqBlock.x;
          this.helicopters[0].cz = sqBlock.z;
          this.helicopters[0].rx = 5.4;
          this.helicopters[0].rz = 4.6;
        } else {
          this.helicopters[0].cx = 1.5;
          this.helicopters[0].cz = 2.5;
          this.helicopters[0].rx = 10.0;
          this.helicopters[0].rz = 8.0;
        }
      }
    }

    // 6. Living Atmosphere Evolution (Quiet Night -> Syndicate Rising -> Elevated Alert -> Crackdown Storm -> Victory Dawn!)
    if (this.mood === "grid") {
      if (isVictory) {
        this.scene.background.setHex(0x031124);
        this.scene.fog.color.setHex(0x031124);
        this.sun.color.setHex(0xf0fdff);
        this.sun.intensity = 1.80;
        this.rim.color.setHex(0x38e8ff);
        this.rim.intensity = 1.85;
        this.magentaFill.color.setHex(0x38e8ff);
        this.magentaFill.intensity = 0.25;
        this.searchlightSpeed = 0.72;
        this.rainSpeedMult = 0.65;
      } else if (isCrackdown) {
        this.scene.background.setHex(0x0d0614);
        this.scene.fog.color.setHex(0x0d0614);
        this.sun.color.setHex(0xcfe8ff);
        this.sun.intensity = 1.48;
        this.rim.color.setHex(0xff6a1a);
        this.rim.intensity = 1.55;
        this.magentaFill.color.setHex(0xff2255);
        this.magentaFill.intensity = 0.45;
        this.searchlightSpeed = 1.85;
        this.rainSpeedMult = 1.4;
      } else if (heat >= 40) {
        this.scene.background.setHex(0x030a18);
        this.scene.fog.color.setHex(0x030a18);
        this.sun.color.setHex(0xe0f7ff);
        this.sun.intensity = 1.62;
        this.rim.color.setHex(0x38e8ff);
        this.rim.intensity = 1.55;
        this.magentaFill.color.setHex(0xff6a1a);
        this.magentaFill.intensity = 0.22;
        this.searchlightSpeed = 1.15;
        this.rainSpeedMult = 1.05;
      } else {
        this.scene.background.setHex(0x020712);
        this.scene.fog.color.setHex(0x020816);
        this.sun.color.setHex(0xe0f7ff);
        this.sun.intensity = 1.65;
        this.rim.color.setHex(0x38e8ff);
        this.rim.intensity = 1.55;
        this.magentaFill.color.setHex(0x38e8ff);
        this.magentaFill.intensity = 0.08;
        this.searchlightSpeed = 0.58;
        this.rainSpeedMult = 0.78;
      }
    } else if (this.mood === "neon") {
      if (isVictory) {
        this.scene.background.setHex(0x0a1628);
        this.scene.fog.color.setHex(0x0a1628);
        this.sun.color.setHex(0xfde68a);
        this.sun.intensity = 1.72;
        this.rim.color.setHex(0x22d3ee);
        this.rim.intensity = 1.65;
        this.magentaFill.color.setHex(0x38bdf8);
        this.magentaFill.intensity = 0.35;
        this.searchlightSpeed = 0.75;
        this.rainSpeedMult = 0.7;
      } else if (isCrackdown) {
        this.scene.background.setHex(0x110715);
        this.scene.fog.color.setHex(0x110715);
        this.sun.color.setHex(0x93c5fd);
        this.sun.intensity = 1.38;
        this.rim.color.setHex(0xf43f5e);
        this.rim.intensity = 1.35;
        this.magentaFill.color.setHex(0xf43f5e);
        this.magentaFill.intensity = 0.62;
        this.searchlightSpeed = 1.85;
        this.rainSpeedMult = 1.45;
      } else if (heat >= 40) {
        this.scene.background.setHex(0x080b18);
        this.scene.fog.color.setHex(0x080b18);
        this.sun.color.setHex(0xaad4ff);
        this.sun.intensity = 1.48;
        this.rim.color.setHex(0x38bdf8);
        this.rim.intensity = 1.25;
        this.magentaFill.color.setHex(0xf43f5e);
        this.magentaFill.intensity = 0.40;
        this.searchlightSpeed = 1.2;
        this.rainSpeedMult = 1.15;
      } else if (controlPct >= 30) {
        this.scene.background.setHex(0x060d1b);
        this.scene.fog.color.setHex(0x060d1b);
        this.sun.color.setHex(0xbae6fd);
        this.sun.intensity = 1.62;
        this.rim.color.setHex(0x22d3ee);
        this.rim.intensity = 1.48;
        this.magentaFill.color.setHex(0xf43f5e);
        this.magentaFill.intensity = 0.28;
        this.searchlightSpeed = 0.85;
        this.rainSpeedMult = 0.95;
      } else {
        this.scene.background.setHex(0x050812);
        this.scene.fog.color.setHex(0x050812);
        this.sun.color.setHex(0xaad4ff);
        this.sun.intensity = 1.52;
        this.rim.color.setHex(0x22d3ee);
        this.rim.intensity = 1.12;
        this.magentaFill.color.setHex(0xf43f5e);
        this.magentaFill.intensity = 0.22;
        this.searchlightSpeed = 0.55;
        this.rainSpeedMult = 0.82;
      }
    }
  }

  moveSquadToBlock(blockId) {
    const b = this.gameSnapshot?.blocks?.find((x) => x.id === blockId);
    if (!b) return;
    const sx = Math.max(-38, Math.min(38, b.x - 2.6));
    const sz = Math.max(-38, Math.min(38, b.z + 3.0));
    this.agentDest.set(sx, 0, sz);
    if (this.waypointRing) {
      this.waypointRing.position.set(sx, 0.05, sz);
      this.waypointRing.material.opacity = 0.95;
    }
  }

  focusBlock(blockId, zoom = 14.5, immediate = false) {
    const b = this.gameSnapshot?.blocks?.find((x) => x.id === blockId);
    if (!b) return;
    if (immediate) {
      this.targetGoal = null;
      this.frustumGoal = null;
      this.target.set(b.x, 0.8, b.z);
      if (zoom) this._setFrustum(zoom);
    } else {
      this.targetGoal = new THREE.Vector3(b.x, 0.8, b.z);
      if (zoom) this.frustumGoal = zoom;
    }
  }

  setTutorialTarget(blockId) {
    this.tutorialTargetId = blockId || null;
  }

  setTitleOrbit(enabled) {
    this.titleOrbit = Boolean(enabled);
  }

  /** Exact open-street edge check on New Meridian's 7x7 intersection graph (coords = [-30..+30] step 10). */
  _isOpenRoadEdge(ix1, iz1, ix2, iz2) {
    if (ix1 < -3 || ix1 > 3 || iz1 < -3 || iz1 > 3) return false;
    if (ix2 < -3 || ix2 > 3 || iz2 < -3 || iz2 > 3) return false;
    if (Math.abs(ix1 - ix2) + Math.abs(iz1 - iz2) !== 1) return false;
    if (iz1 === iz2) {
      // Horizontal road: East Canal sits between ix=2 (x=20) and ix=3 (x=30); bridges ONLY at z=-10 & z=+20!
      const minX = Math.min(ix1, ix2);
      if (minX === 2 && iz1 !== -1 && iz1 !== 2) return false;
      return true;
    }
    // Vertical road: respect Twin-Tower Campus, Central Park & Car-Free Midtown Noodle Market Alley!
    const minZ = Math.min(iz1, iz2);
    if (ix1 === -2 && (minZ === -3 || minZ === 0)) return false;
    if (ix1 === 0 && minZ === 0) return false;
    return true;
  }

  /** BFS shortest open-street path between two grid intersections (ix, iz in -3..+3). */
  _findGridPath(start, goal) {
    const key = (n) => `${n.ix},${n.iz}`;
    const q = [start];
    const prev = new Map([[key(start), null]]);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (q.length) {
      const cur = q.shift();
      if (cur.ix === goal.ix && cur.iz === goal.iz) {
        const out = [];
        let p = cur;
        while (p) {
          out.push(p);
          p = prev.get(key(p));
        }
        return out.reverse();
      }
      for (const [dx, dz] of dirs) {
        const nx = cur.ix + dx;
        const nz = cur.iz + dz;
        const nk = `${nx},${nz}`;
        if (!prev.has(nk) && this._isOpenRoadEdge(cur.ix, cur.iz, nx, nz)) {
          prev.set(nk, cur);
          q.push({ ix: nx, iz: nz });
        }
      }
    }
    return [start, goal];
  }

  /**
   * Build a guaranteed 100% paved-road multi-block street route for ground mission units.
   * For Light Cycles, guarantees a scenic multi-block approach (3–5 blocks with crisp 90° turns)
   * PLUS a 2-block getaway streak past the target so players can savor the glowing ribbon!
   */
  _buildRoadRoute(srcX, srcZ, dstX, dstZ, { isCycle = false, cruiseY = 0.03 } = {}) {
    const clampG = (v) => Math.max(-3, Math.min(3, Math.round(v / 10)));
    // Snap destination to the front-facing street corner beside the target block
    const dstNode = { ix: clampG(dstX - 2), iz: clampG(dstZ + 2) };
    let srcNode = { ix: clampG(srcX), iz: clampG(srcZ) };

    let approach = this._findGridPath(srcNode, dstNode);

    if (isCycle) {
      // Ensure a dramatic scenic run (3–5 open blocks with >= 2 turns!) if origin is too close or straight-line
      const countTurns = (pts) => {
        let turns = 0;
        for (let i = 1; i < pts.length - 1; i++) {
          const dx1 = pts[i].ix - pts[i - 1].ix;
          const dz1 = pts[i].iz - pts[i - 1].iz;
          const dx2 = pts[i + 1].ix - pts[i].ix;
          const dz2 = pts[i + 1].iz - pts[i].iz;
          if (dx1 !== dx2 || dz1 !== dz2) turns++;
        }
        return turns;
      };

      if (approach.length < 4 || countTurns(approach) < 1) {
        let bestPath = approach;
        let bestScore = -1e9;
        for (let ix = -2; ix <= 2; ix++) {
          for (let iz = -2; iz <= 2; iz++) {
            const p = this._findGridPath({ ix, iz }, dstNode);
            const hops = p.length - 1;
            if (hops < 3 || hops > 5) continue;
            const turns = countTurns(p);
            // Prefer central visible Midtown/Downtown avenues with 2+ crisp 90° corners!
            const centerBonus = -(Math.abs(ix) + Math.abs(iz)) * 0.6;
            const nearSrc = -Math.hypot(ix - srcNode.ix, iz - srcNode.iz) * 0.25;
            const score = turns * 4.5 + (hops === 4 ? 3.0 : 1.5) + centerBonus + nearSrc;
            if (score > bestScore) {
              bestScore = score;
              bestPath = p;
            }
          }
        }
        approach = bestPath;
      }

      // Append a dramatic 2-block getaway streak turning cleanly around a corner past the target!
      const getaway = [];
      let cur = dstNode;
      let prevNode = approach.length >= 2 ? approach[approach.length - 2] : null;
      const visited = new Set(approach.map((n) => `${n.ix},${n.iz}`));
      for (let step = 0; step < 2; step++) {
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        const prevDx = prevNode ? cur.ix - prevNode.ix : 0;
        const prevDz = prevNode ? cur.iz - prevNode.iz : 0;
        let pick = null;
        let pickScore = -1e9;
        for (const [dx, dz] of dirs) {
          const nx = cur.ix + dx;
          const nz = cur.iz + dz;
          if (!this._isOpenRoadEdge(cur.ix, cur.iz, nx, nz)) continue;
          if (prevNode && nx === prevNode.ix && nz === prevNode.iz) continue; // never U-turn into own ribbon
          const isTurn = dx !== prevDx || dz !== prevDz;
          const fresh = !visited.has(`${nx},${nz}`);
          const inCore = Math.abs(nx) <= 2 && Math.abs(nz) <= 2;
          const sc = (fresh ? 5 : 0) + (isTurn ? 3.5 : 1.0) + (inCore ? 2.0 : 0);
          if (sc > pickScore) {
            pickScore = sc;
            pick = { ix: nx, iz: nz };
          }
        }
        if (!pick) break;
        getaway.push(pick);
        visited.add(`${pick.ix},${pick.iz}`);
        prevNode = cur;
        cur = pick;
      }

      const fullNodes = [...approach, ...getaway];
      const fxTriggerIdx = approach.length - 1;
      // Convert intersections to crisp lane-offset world coordinates (slight right-hand curb offset on roads!)
      const waypoints = fullNodes.map((n, idx) => {
        const prev = idx > 0 ? fullNodes[idx - 1] : null;
        const next = idx < fullNodes.length - 1 ? fullNodes[idx + 1] : null;
        let ox = 0;
        let oz = 0;
        const laneOff = 0.56;
        if (prev && next) {
          const d1x = n.ix - prev.ix, d1z = n.iz - prev.iz;
          const d2x = next.ix - n.ix, d2z = next.iz - n.iz;
          // Right-hand lane vector of incoming & outgoing legs intersect cleanly!
          const r1x = -d1z * laneOff, r1z = d1x * laneOff;
          const r2x = -d2z * laneOff, r2z = d2x * laneOff;
          ox = d1x === d2x && d1z === d2z ? r1x : (r1x || r2x);
          oz = d1x === d2x && d1z === d2z ? r1z : (r1z || r2z);
        } else if (next) {
          const dx = next.ix - n.ix, dz = next.iz - n.iz;
          ox = -dz * laneOff;
          oz = dx * laneOff;
        } else if (prev) {
          const dx = n.ix - prev.ix, dz = n.iz - prev.iz;
          ox = -dz * laneOff;
          oz = dx * laneOff;
        }
        return new THREE.Vector3(n.ix * 10 + ox, cruiseY, n.iz * 10 + oz);
      });
      return { waypoints, fxTriggerIdx };
    }

    // Standard ground vehicle (Spinner / APC): clean open-road approach to the target block's streetfront
    if (approach.length < 2) {
      const alt = { ix: Math.max(-2, Math.min(2, dstNode.ix + (dstNode.ix <= 0 ? 1 : -1))), iz: dstNode.iz };
      approach = this._findGridPath(alt, dstNode);
    }
    const waypoints = approach.map((n) => new THREE.Vector3(n.ix * 10, cruiseY, n.iz * 10));
    return { waypoints, fxTriggerIdx: waypoints.length - 1 };
  }

  /**
   * Build a continuous 3-layer procedural Neon Light-Ribbon mesh (zero gaps, razor-sharp 90° turns!):
   *  - Layer A: Translucent vertical neon energy wall tapering smoothly as it fades
   *  - Layer B: Blazing white-hot laser crest riding along the top edge of the wall
   *  - Layer C: Flat wet-road neon reflection halo illuminating the obsidian hex street underneath
   */
  _createRibbonTrail(colorHex = 0x22d3ee, lifetime = 3.2, maxPts = 180) {
    const group = new THREE.Group();
    const indices = [];
    for (let i = 0; i < maxPts - 1; i++) {
      const v = i * 2;
      indices.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
    }

    const makeLayer = (opacity) => {
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(maxPts * 2 * 3);
      const col = new Float32Array(maxPts * 2 * 3);
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      geo.setIndex(indices);
      geo.setDrawRange(0, 0);
      const mat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.userData.noShadow = true;
      group.add(mesh);
      return { geo, pos, col, mat, mesh };
    };

    const wall = makeLayer(0.92);
    const crest = makeLayer(0.98);
    const floor = makeLayer(0.84);
    this.root.add(group);

    const baseCol = new THREE.Color(colorHex);
    return {
      group,
      wall,
      crest,
      floor,
      baseCol,
      lifetime,
      maxPts,
      pts: [], // newest at index 0 -> oldest at tail
    };
  }

  _syncRibbonBuffers(ribbon) {
    const pts = ribbon.pts;
    const n = Math.min(pts.length, ribbon.maxPts);
    const drawCount = n >= 2 ? (n - 1) * 6 : 0;
    const { wall, crest, floor, baseCol } = ribbon;
    const br = baseCol.r;
    const bg = baseCol.g;
    const bb = baseCol.b;

    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const life = Math.max(0, 1.0 - p.age);
      // Smooth independent decay: luminous core holds strong, then tapers gently into the wet rain!
      const wallFade = Math.pow(life, 1.35);
      const lowFade = Math.pow(life, 1.65);
      const crestFade = Math.pow(life, 1.12);
      const floorFade = Math.pow(life, 1.75);

      const yBot = 0.045;
      const yTop = yBot + 0.64 * (0.20 + 0.80 * Math.pow(life, 0.72));

      // Tangent along ribbon for perpendicular floor glow strip
      let tx = 0;
      let tz = 1;
      if (i === 0 && n > 1) {
        tx = pts[0].x - pts[1].x;
        tz = pts[0].z - pts[1].z;
      } else if (i === n - 1 && n > 1) {
        tx = pts[n - 2].x - pts[n - 1].x;
        tz = pts[n - 2].z - pts[n - 1].z;
      } else if (n > 2) {
        tx = pts[i - 1].x - pts[i + 1].x;
        tz = pts[i - 1].z - pts[i + 1].z;
      }
      const tLen = Math.hypot(tx, tz) || 1;
      const nx = -tz / tLen;
      const nz = tx / tLen;
      const halfW = 0.52 * (0.35 + 0.65 * life);

      const vi = i * 6;
      // 1. Vertical Neon Energy Wall (bottom -> top)
      wall.pos[vi + 0] = p.x;
      wall.pos[vi + 1] = yBot;
      wall.pos[vi + 2] = p.z;
      wall.pos[vi + 3] = p.x;
      wall.pos[vi + 4] = yTop;
      wall.pos[vi + 5] = p.z;

      const topR = Math.min(1, (br * 0.45 + 0.55) * wallFade * 1.25);
      const topG = Math.min(1, (bg * 0.45 + 0.55) * wallFade * 1.25);
      const topB = Math.min(1, (bb * 0.45 + 0.55) * wallFade * 1.25);
      wall.col[vi + 0] = Math.min(1, br * 0.78 * lowFade);
      wall.col[vi + 1] = Math.min(1, bg * 0.78 * lowFade);
      wall.col[vi + 2] = Math.min(1, bb * 0.78 * lowFade);
      wall.col[vi + 3] = topR;
      wall.col[vi + 4] = topG;
      wall.col[vi + 5] = topB;

      // 2. Razor-Sharp Hot-White Top Laser Crest
      crest.pos[vi + 0] = p.x;
      crest.pos[vi + 1] = Math.max(yBot, yTop - 0.065);
      crest.pos[vi + 2] = p.z;
      crest.pos[vi + 3] = p.x;
      crest.pos[vi + 4] = yTop + 0.040;
      crest.pos[vi + 5] = p.z;

      const cr = Math.min(1, (br * 0.22 + 0.78) * crestFade);
      const cg = Math.min(1, (bg * 0.22 + 0.78) * crestFade);
      const cb = Math.min(1, (bb * 0.22 + 0.78) * crestFade);
      crest.col[vi + 0] = cr * 0.88;
      crest.col[vi + 1] = cg * 0.88;
      crest.col[vi + 2] = cb * 0.88;
      crest.col[vi + 3] = cr;
      crest.col[vi + 4] = cg;
      crest.col[vi + 5] = cb;

      // 3. Wet-Road Neon Ground Reflection Strip
      floor.pos[vi + 0] = p.x - nx * halfW;
      floor.pos[vi + 1] = 0.044;
      floor.pos[vi + 2] = p.z - nz * halfW;
      floor.pos[vi + 3] = p.x + nx * halfW;
      floor.pos[vi + 4] = 0.044;
      floor.pos[vi + 5] = p.z + nz * halfW;

      floor.col[vi + 0] = Math.min(1, br * 0.56 * floorFade);
      floor.col[vi + 1] = Math.min(1, bg * 0.56 * floorFade);
      floor.col[vi + 2] = Math.min(1, bb * 0.56 * floorFade);
      floor.col[vi + 3] = Math.min(1, br * 0.56 * floorFade);
      floor.col[vi + 4] = Math.min(1, bg * 0.56 * floorFade);
      floor.col[vi + 5] = Math.min(1, bb * 0.56 * floorFade);
    }

    for (const layer of [wall, crest, floor]) {
      layer.geo.attributes.position.needsUpdate = true;
      layer.geo.attributes.color.needsUpdate = true;
      layer.geo.setDrawRange(0, drawCount);
    }
  }

  _updateRibbonTrail(ribbon, dt, emitterPos, emitActive) {
    const pts = ribbon.pts;
    const ageStep = dt / ribbon.lifetime;
    for (let i = 0; i < pts.length; i++) pts[i].age += ageStep;
    while (pts.length > 0 && pts[pts.length - 1].age >= 1.0) pts.pop();

    if (emitActive && emitterPos) {
      if (pts.length === 0) {
        pts.push({ x: emitterPos.x, z: emitterPos.z, age: 0 });
        pts.push({ x: emitterPos.x, z: emitterPos.z, age: 0.001 });
      } else {
        // Keep head seamlessly welded to the rear wheel of the Light Cycle!
        pts[0].x = emitterPos.x;
        pts[0].z = emitterPos.z;
        pts[0].age = 0;

        const prev = pts[1];
        const dx = emitterPos.x - prev.x;
        const dz = emitterPos.z - prev.z;
        const dist = Math.hypot(dx, dz);

        let sharpTurn = false;
        if (pts.length >= 3 && dist >= 0.08) {
          const prev2 = pts[2];
          const pdx = prev.x - prev2.x;
          const pdz = prev.z - prev2.z;
          const pLen = Math.hypot(pdx, pdz);
          if (pLen > 0.01) {
            const dot = (dx * pdx + dz * pdz) / (dist * pLen);
            if (dot < 0.96) sharpTurn = true;
          }
        }

        if (dist >= 0.34 || sharpTurn) {
          pts.splice(1, 0, { x: emitterPos.x, z: emitterPos.z, age: 0 });
          if (pts.length > ribbon.maxPts) pts.pop();
        }
      }
    }

    this._syncRibbonBuffers(ribbon);
    return pts.length > 1;
  }

  /** Pin an exact crisp 90° intersection corner vertex into a ribbon trail! */
  _stampRibbonCorner(ribbon, x, z) {
    if (!ribbon) return;
    if (ribbon.pts.length === 0) {
      ribbon.pts.push({ x, z, age: 0 }, { x, z, age: 0.001 });
    } else {
      ribbon.pts.splice(1, 0, { x, z, age: 0 });
      if (ribbon.pts.length > ribbon.maxPts) ribbon.pts.pop();
    }
  }

  _disposeRibbonTrail(ribbon) {
    if (!ribbon) return;
    this.root.remove(ribbon.group);
    for (const layer of [ribbon.wall, ribbon.crest, ribbon.floor]) {
      layer.geo.dispose();
      layer.mat.dispose();
    }
  }

  /**
   * Dispatch a REAL 3D tactical vehicle/aircraft/drone from origin block -> target block for every gameplay action!
   * Ground units (Light Cycles, Spinners, APCs) navigate real paved road corridors (leaving continuous fading neon
   * light-ribbons around 90° street corners for Light Cycles!), while aircraft soar over the skyline with searchlights!
   */
  _getPlotHeight(x, z, fallback = 5.0) {
    const exact = this.plotHeights.get(`${Math.round(x)},${Math.round(z)}`);
    if (typeof exact === "number" && exact > 0) return exact;
    return fallback;
  }

  dispatchActionUnit({ fromBlockId, toBlockId, unit = "spinner", colorHex = 0x22d3ee, fxType = "takeover", affectedIds = [], popupText = "" }) {
    if (!this.gameSnapshot || this.mode !== "city") return;
    const dst = this.gameSnapshot.blocks.find((b) => b.id === toBlockId);
    if (!dst) return;
    const src = this.gameSnapshot.blocks.find((b) => b.id === fromBlockId) || dst;

    const isAir = unit === "chopper" || unit === "drone" || unit === "av";
    const skylineY = Math.max(13.6, (this.maxSkylineY || 12.0) + 1.8);
    const dstRoofY = this._getPlotHeight(dst.x, dst.z, dst.isHQ ? 12.0 : dst.zone === "corpo" ? 8.5 : 4.8);
    const srcRoofY = this._getPlotHeight(src.x, src.z, src.isHQ ? 12.0 : src.zone === "corpo" ? 8.5 : 4.8);
    const cruiseY =
      unit === "chopper"
        ? skylineY
        : unit === "av"
        ? skylineY + 1.4
        : unit === "drone"
        ? Math.max(7.2, srcRoofY + 2.0, dstRoofY + 2.0)
        : 0.03;
    const hoverY =
      unit === "chopper"
        ? Math.max(7.6, dstRoofY + 2.1)
        : unit === "av"
        ? Math.max(10.5, dstRoofY + 2.4)
        : unit === "drone"
        ? Math.max(5.2, dstRoofY + 1.8)
        : 0.03;

    let startX = src.x;
    let startZ = src.z;
    if (isAir && Math.hypot(dst.x - src.x, dst.z - src.z) < 2.0) {
      startX = dst.x - 14;
      startZ = dst.z + 9;
    }

    let mesh;
    let ribbon = null;
    if (unit === "chopper") {
      mesh = this.kit.buildBlackHelicopter({ hasSpotlight: true, isParked: false });
    } else if (unit === "drone") {
      mesh = this.kit.buildPatrolDrone(colorHex);
    } else if (unit === "av") {
      mesh = this.kit.buildFlyingAV(colorHex);
    } else if (unit === "apc") {
      mesh = this.kit.buildArmoredAPC(true);
    } else if (unit === "cycle") {
      mesh = this.kit.buildLightCycle(colorHex, false);
      // Continuous glowing 3-layer neon light-ribbon (fades over 3.2s independently of bike speed!)
      ribbon = this._createRibbonTrail(colorHex, 3.2, 180);
    } else {
      mesh = this.kit.buildSpinnerCar(colorHex === 0x22d3ee ? 0x3b5978 : 0x6b3a44, colorHex);
    }

    // Air units soar cleanly ABOVE all Noir/Grid skyscrapers, then descend to rooftop hover clearance!
    let waypoints;
    let fxTriggerIdx;
    if (isAir) {
      const startY = Math.max(cruiseY, srcRoofY + 2.2);
      if (hoverY < cruiseY - 0.6) {
        const dx = dst.x - startX;
        const dz = dst.z - startZ;
        const dist = Math.hypot(dx, dz) || 1;
        const approachBack = Math.min(4.5, dist * 0.28);
        waypoints = [
          new THREE.Vector3(startX, startY, startZ),
          new THREE.Vector3(dst.x - (dx / dist) * approachBack, cruiseY, dst.z - (dz / dist) * approachBack),
          new THREE.Vector3(dst.x, hoverY, dst.z),
        ];
        fxTriggerIdx = 2;
      } else {
        waypoints = [
          new THREE.Vector3(startX, startY, startZ),
          new THREE.Vector3(dst.x, hoverY, dst.z),
        ];
        fxTriggerIdx = 1;
      }
    } else {
      const route = this._buildRoadRoute(startX, startZ, dst.x, dst.z, { isCycle: unit === "cycle", cruiseY });
      waypoints = route.waypoints;
      fxTriggerIdx = route.fxTriggerIdx;
    }

    mesh.position.copy(waypoints[0]);
    if (waypoints.length >= 2) {
      mesh.rotation.y = Math.atan2(waypoints[1].x - waypoints[0].x, waypoints[1].z - waypoints[0].z);
    }
    this.root.add(mesh);

    this.activeMissions.push({
      mesh,
      unit,
      isAir,
      waypoints,
      fxTriggerIdx,
      fxFired: false,
      segIdx: 0,
      segT: 0,
      // Readable cinematic speed for Light Cycles (11.8 u/s -> ~3.2s scenic approach + ~1.7s getaway run!)
      speed: unit === "cycle" ? 11.8 : unit === "av" ? 24 : unit === "chopper" ? 17 : 13.5,
      arrived: false,
      holdTime: 0,
      maxHold: isAir ? 1.8 : unit === "cycle" ? 0.0 : 1.0,
      fxType,
      affectedIds: affectedIds.length ? affectedIds : [toBlockId],
      toBlockId,
      colorHex,
      popupText,
      ribbon,
    });
  }

  /** Spawn a crisp 3D holographic floating world-space callout above any target building! */
  spawnFloatingPopup(blockId, text, colorHex = 0x22d3ee) {
    if (!text || !this.gameSnapshot || this.mode !== "city") return;
    const b = this.gameSnapshot.blocks.find((x) => x.id === blockId);
    if (!b) return;

    const hexStr = `#${(colorHex & 0xffffff).toString(16).padStart(6, "0")}`;
    const c = document.createElement("canvas");
    c.width = 420;
    c.height = 88;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);

    // Sleek dark obsidian pill with glowing neon perimeter (standard path for 100% Safari/Chrome support!)
    const x = 10, y = 12, w = c.width - 20, h = c.height - 24, r = 14;
    ctx.fillStyle = "rgba(6, 11, 24, 0.92)";
    ctx.strokeStyle = hexStr;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 30px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = hexStr;
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(String(text).slice(0, 22), c.width / 2, c.height / 2 + 1);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 1.0,
      depthTest: false,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    const baseY = this._getPlotHeight(b.x, b.z, b.isHQ ? 11.0 : 5.5) + 2.4;
    sprite.position.set(b.x, baseY, b.z);
    sprite.scale.set(6.4, 1.34, 1);
    sprite.renderOrder = 999;
    this.root.add(sprite);
    this.floatingPopups.push({ sprite, tex, mat, age: 0, maxAge: 2.15, startY: baseY });
  }

  /** Play juicy 3D shockwave / EMP / radar-scan / takeover VFX right on the city blocks! */
  playOpFx(blockIds, fxType = "takeover") {
    if (!this.gameSnapshot) return;
    const colorMap = {
      takeover: 0x22d3ee,
      blackout: 0x3b82f6,
      wiretap: 0xa855f7,
      persuade: 0x34d399,
      rival: 0xf43f5e,
    };
    const col = colorMap[fxType] || 0x22d3ee;
    for (const id of blockIds) {
      const b = this.gameSnapshot.blocks.find((x) => x.id === id);
      if (!b) continue;
      const ringGeo = new THREE.RingGeometry(0.6, 1.05, 32);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(b.x, 0.14, b.z);
      this.root.add(ring);
      this.activeFx.push({ mesh: ring, age: 0, maxAge: fxType === "blackout" ? 1.5 : 1.05, kind: fxType });
    }
  }

  _updateHoverLandmark(clientX, clientY) {
    if (this.blockHitBoxes.length === 0) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.blockHitBoxes, false);
    const id = hits.length > 0 ? hits[0].object.userData.blockId : null;
    this.renderer.domElement.style.cursor = id ? "pointer" : "grab";
    if (id !== this.hoveredBlockId) {
      const prevId = this.hoveredBlockId;
      this.hoveredBlockId = id;
      const selId = this.gameSnapshot?.selectedBlockId;
      for (const bid of [prevId, id]) {
        if (!bid) continue;
        const m = this.territoryMarkers.get(bid);
        if (!m) continue;
        const isSel = bid === selId;
        const isHov = bid === id;
        m.userData.selMat.opacity = isSel ? 0.92 : isHov ? 0.62 : 0.0;
        m.userData.selMat.color.setHex(isSel ? 0xffffff : 0x67e8f9);
        if (m.userData.selRing) m.userData.selRing.visible = isSel || isHov;
      }
      if (this.onBlockHover) this.onBlockHover(id, clientX, clientY);
    } else if (id && this.onBlockHover) {
      this.onBlockHover(id, clientX, clientY);
    }
  }

  _trySelectLandmarkAt(clientX, clientY) {
    if (this.blockHitBoxes.length === 0) return false;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.blockHitBoxes, false);
    if (hits.length > 0) {
      const blockId = hits[0].object.userData.blockId;
      if (blockId && this.onBlockSelect) {
        this.onBlockSelect(blockId);
        return true;
      }
    }
    return false;
  }

  /** FULL 36-PIECE CITY ASSET KIT GALLERY */
  buildGallery() {
    this.mode = "gallery";
    this._clearRoot();
    if (this.rainLines) this.rainLines.visible = false;
    const warmPylons = MOODS[this.mood].warmPylons;

    const pMap = this.tex.plaza.clone(); pMap.repeat.set(14, 12); pMap.needsUpdate = true;
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(44, 0.4, 36),
      new THREE.MeshStandardMaterial({ map: pMap, bumpMap: this.tex.plazaBump, bumpScale: 0.03, roughness: 0.85 })
    );
    floor.position.set(0, -0.2, 0);
    floor.receiveShadow = true;
    this.root.add(floor);

    const items = [
      // Row 1: Downtown & Signature Landmarks
      { x: -16.5, z: -13.0, obj: this.kit.buildCorpoSkyscraper(4.2, 3.8, 6, 0) },
      { x: -9.8, z: -13.0, obj: this.kit.buildOfficeTower(4.2, 3.5, 4, 1) },
      { x: -2.8, z: -13.0, obj: this.kit.buildCyberClinic(4.4, 3.6) },
      { x: 4.2, z: -13.0, obj: this.kit.buildPolicePrecinct(4.6, 3.8) },
      { x: 11.2, z: -13.0, obj: this.kit.buildNightclub(4.4, 3.4, this.searchlights) },
      { x: 17.6, z: -13.0, obj: this.kit.buildHabTower(4.2, 3.4, 5, 2) },
      // Row 2: Midtown, Civic & Residential
      { x: -16.5, z: -5.0, obj: this.kit.buildCommercialBlock(4.2, 3.2, 3, 0) },
      { x: -9.8, z: -5.0, obj: this.kit.buildGrandConcourse(4.6, 3.4) },
      { x: -2.8, z: -5.0, obj: this.kit.buildParkingGarage(4.4, 3.4) },
      { x: 4.2, z: -5.0, obj: this.kit.buildSteppedTerraceHall(4.4, 3.0) },
      { x: 11.2, z: -5.0, obj: this.kit.buildCivicPlaza(4.6, 4.4) },
      { x: 17.6, z: -5.0, obj: this.kit.buildTownhouseRow(4.4, 2.8, 3) },
      // Row 3: Industrial, Harbor & Security
      { x: -16.5, z: 3.2, obj: this.kit.buildRadarCommsHQ(4.2, 3.4, this.spinners) },
      { x: -9.8, z: 3.2, obj: this.kit.buildPowerSubstation(4.4, 3.6) },
      { x: -2.8, z: 3.2, obj: this.kit.buildSiloRefinery(4.4, 3.6) },
      { x: 4.2, z: 3.2, obj: this.kit.buildPyramidBunker(4.0, 3.2) },
      { x: 11.2, z: 3.2, obj: this.kit.buildCargoCrane() },
      { x: 17.6, z: 3.2, obj: this.kit.buildUrbanPark(4.6, 4.0, 2) },
      // Row 4: Transit, Bridges, Drones, AVs, Vehicles, Market & People
      { x: -16.5, z: 12.0, obj: this.kit.buildSkybridge(4.6, 1.8, true) },
      { x: -9.8, z: 12.0, obj: this.kit.buildCheckpointGate(3.0) },
      { x: -3.2, z: 12.0, obj: this.kit.buildCanalBridge(6.2, 2.6) },
      { x: 3.2, z: 12.0, obj: this.kit.buildFreightBarge() },
      { x: 8.2, z: 10.5, obj: this.kit.buildNoodleStall(0xf97316) },
      { x: 11.4, z: 10.5, obj: this.kit.buildMegaBillboard(0) },
      { x: 14.4, z: 10.5, obj: this.kit.buildPatrolDrone(0x22d3ee) },
      { x: 16.4, z: 10.5, obj: this.kit.buildFlyingAV(0x22d3ee) },
      { x: 18.8, z: 10.5, obj: this.kit.buildBlackHelicopter({ hasSpotlight: false, isParked: true }) },
      { x: 8.6, z: 13.8, obj: this.kit.buildSpinnerCar(0x5c6d82, 0xf43f5e) },
      { x: 10.8, z: 13.8, obj: this.kit.buildLightCycle(0x22d3ee, false) },
      { x: 12.6, z: 13.8, obj: this.kit.buildArmoredAPC(true) },
      { x: 14.8, z: 13.8, obj: this.kit.buildCargoHauler() },
      { x: 16.8, z: 13.8, obj: this.kit.buildPoliceRoadblock() },
      { x: 18.2, z: 13.8, obj: this.kit.buildPerson({ isAgent: true }) },
      { x: 19.0, z: 13.8, obj: this.kit.buildPerson({ coatHex: 0x5c4738, isAgent: false }) },
    ];
    for (const item of items) {
      const yOff = item.x >= 14 && item.x <= 17 && item.z === 10.5 ? 2.4 : 0;
      item.obj.position.set(item.x, yOff, item.z);
      this.root.add(item.obj);
    }

    this.target.set(-1.5, 1.4, -0.5);
    this._setFrustum(33.0);
    if (this.onHudUpdate) {
      this.onHudUpdate({ mode: "gallery", preset: "gallery", label: "36-PIECE CITY KIT GALLERY", seed: this.seed, mood: this.mood });
    }
  }

  /** Pre-allocate a smooth world-space ring buffer of fading light-ribbon segments behind each Light Cycle */
  _attachDynamicCycleTrail(vc) {
    const segCount = 26;
    const segLen = 0.42;
    const segGeo = new THREE.PlaneGeometry(segLen, 0.46);
    const segments = [];
    for (let i = 0; i < segCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: vc.trailHex,
        map: this.tex.lightTrail,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(segGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      segments.push({ mesh, age: 1.0 });
    }
    this.cycleTrails.push({
      vc,
      segments,
      cursor: 0,
      lastStampPos: vc.pos,
      fadeRate: vc.fadeRate || 0.6,
    });
  }

  _commandSquadAt(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.walkGrounds, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      this.agentDest.set(Math.max(-38, Math.min(38, pt.x)), 0, Math.max(-38, Math.min(38, pt.z)));
      if (this.waypointRing) {
        this.waypointRing.position.set(this.agentDest.x, 0.04, this.agentDest.z);
        this.waypointRing.material.opacity = 0.95;
      }
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;

    const pan = this.frustum * 0.65 * dt;
    const cos = Math.SQRT1_2;
    let kx = 0;
    let ky = 0;
    if (this.keys.has("a") || this.keys.has("arrowleft")) kx -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) kx += 1;
    if (this.keys.has("w") || this.keys.has("arrowup")) ky -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) ky += 1;
    if (kx || ky) {
      this.targetGoal = null;
      this.target.x += (kx * cos + ky * cos) * pan;
      this.target.z += (-kx * cos + ky * cos) * pan;
    } else if (this.targetGoal && !this.titleOrbit) {
      const k = Math.min(1, dt * 7.8);
      this.target.lerp(this.targetGoal, k);
      if (this.target.distanceTo(this.targetGoal) < 0.04) {
        this.target.copy(this.targetGoal);
        this.targetGoal = null;
      }
    }
    if (this.frustumGoal !== null && !this.titleOrbit) {
      const k = Math.min(1, dt * 7.8);
      const nextF = this.frustum + (this.frustumGoal - this.frustum) * k;
      if (Math.abs(nextF - this.frustumGoal) < 0.08) {
        this._setFrustum(this.frustumGoal);
        this.frustumGoal = null;
      } else {
        this._setFrustum(nextF);
      }
    }

    const dist = 62;
    this.camera.position.set(this.target.x + dist, this.target.y + dist * 0.82, this.target.z + dist);
    this.camera.lookAt(this.target);

    for (const sp of this.spinners) sp.rotation.y += dt * 3.4;

    // Animate rising street-level steam plumes (Noodle Alley, Power Plants, Silos)
    for (const sp of this.steamPuffs) {
      sp.phase = (sp.phase + dt * 0.34) % 1.0;
      const p = sp.phase;
      sp.mesh.position.set(
        sp.baseX + Math.sin(t * 1.4 + sp.baseZ) * p * 0.45,
        sp.baseY + p * 2.6,
        sp.baseZ + Math.cos(t * 1.1 + sp.baseX) * p * 0.35
      );
      const sc = 0.55 + p * 1.65;
      sp.mesh.scale.set(sc, sc * 0.8, sc);
      sp.mesh.material.opacity = Math.sin(p * Math.PI) * 0.19;
    }

    // Rotate futuristic floating holographic sky-projections & captured BLACKWIRE Rooftop Holo-Relays!
    for (let i = 0; i < this.holoProjectors.length; i++) {
      const h = this.holoProjectors[i];
      h.rotation.y += dt * 0.9;
      h.position.y += Math.sin(t * 1.8 + i * 1.3) * dt * 0.22;
    }
    for (const prop of this.blockEvolutionProps.values()) {
      if (prop.relay) prop.relay.rotation.y += dt * 1.35;
    }

    // Bob & spin 3D territory holo-diamonds, pulse warning rings & animate EMP Blackout plasma rings!
    for (const m of this.territoryMarkers.values()) {
      m.userData.diamond.rotation.y += dt * 1.6;
      m.userData.diamond.position.y = m.userData.baseY + Math.sin(t * 2.4 + m.position.x) * 0.22;
      if (m.userData.warnMat.opacity > 0.01) {
        m.userData.warnMat.opacity = 0.45 + Math.abs(Math.sin(t * 5.0)) * 0.50;
      }
      if (m.userData.blackoutGroup && m.userData.blackoutGroup.visible) {
        const hMax = Math.min(3.4, m.userData.baseY * 0.72);
        const p1 = (t * 0.55) % 1;
        const p2 = (t * 0.55 + 0.5) % 1;
        m.userData.empScan1.position.y = 0.18 + p1 * hMax;
        m.userData.empScan2.position.y = 0.18 + p2 * hMax;
        m.userData.empRingMat.opacity = 0.48 + Math.abs(Math.sin(t * 4.2)) * 0.36;
      }
    }

    // Animate 3D Operation VFX shockwaves & rising scan rings
    for (let i = this.activeFx.length - 1; i >= 0; i--) {
      const fx = this.activeFx[i];
      fx.age += dt;
      const p = fx.age / fx.maxAge;
      if (p >= 1) {
        this.root.remove(fx.mesh);
        fx.mesh.geometry.dispose();
        fx.mesh.material.dispose();
        this.activeFx.splice(i, 1);
      } else {
        const sc = 1 + p * (fx.kind === "blackout" ? 7.5 : 5.2);
        fx.mesh.scale.set(sc, sc, 1);
        fx.mesh.material.opacity = (1 - p) * 0.92;
        if (fx.kind === "wiretap") fx.mesh.position.y = 0.2 + p * 6.5;
      }
    }

    // Animate Dispatched Tactical Mission Units (Chopper assaults, EMP Drones, Light Cycle runs, APCs, Rival AVs!)
    for (let i = this.activeMissions.length - 1; i >= 0; i--) {
      const m = this.activeMissions[i];
      if (m.mesh.userData.mainRotor) m.mesh.userData.mainRotor.rotation.y += dt * 26.0;
      if (m.mesh.userData.tailRotor) m.mesh.userData.tailRotor.rotation.x += dt * 34.0;
      if (m.mesh.userData.sirenRed) {
        const flash = Math.floor(t * 9) % 2 === 0;
        m.mesh.userData.sirenRed.visible = flash;
        m.mesh.userData.sirenBlue.visible = !flash;
      }

      if (!m.arrived) {
        const a = m.waypoints[m.segIdx];
        const b = m.waypoints[m.segIdx + 1];
        const segLen = Math.max(0.1, a.distanceTo(b));
        m.segT += (m.speed * dt) / segLen;
        if (m.segT >= 1.0) {
          m.mesh.position.copy(b);
          if (m.ribbon) this._stampRibbonCorner(m.ribbon, b.x, b.z);
          m.segIdx++;
          m.segT = 0;
          // Trigger target op shockwave & 3D floating popup right as the unit hits the target block!
          if (!m.fxFired && m.segIdx >= m.fxTriggerIdx) {
            m.fxFired = true;
            this.playOpFx(m.affectedIds, m.fxType);
            if (m.popupText) this.spawnFloatingPopup(m.toBlockId, m.popupText, m.colorHex || 0x22d3ee);
          }
          if (m.segIdx >= m.waypoints.length - 1) {
            m.arrived = true;
            if (!m.fxFired) {
              m.fxFired = true;
              this.playOpFx(m.affectedIds, m.fxType);
              if (m.popupText) this.spawnFloatingPopup(m.toBlockId, m.popupText, m.colorHex || 0x22d3ee);
            }
            if (m.ribbon) {
              // Bike finishes getaway run and slips off-grid while its glowing ribbon lingers & fades cleanly!
              m.mesh.visible = false;
            }
          } else {
            const nxtA = m.waypoints[m.segIdx];
            const nxtB = m.waypoints[m.segIdx + 1];
            m.mesh.rotation.y = Math.atan2(nxtB.x - nxtA.x, nxtB.z - nxtA.z);
          }
        } else {
          m.mesh.position.lerpVectors(a, b, m.segT);
          m.mesh.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
          // Ground mission units smoothly weave laterally around any stopped ambient car!
          if (!m.isAir) {
            let dodge = 0;
            const fwdX = Math.sin(m.mesh.rotation.y);
            const fwdZ = Math.cos(m.mesh.rotation.y);
            for (const v of this.vehicles) {
              if (!v.mesh.visible) continue;
              const dx = v.mesh.position.x - m.mesh.position.x;
              const dz = v.mesh.position.z - m.mesh.position.z;
              if (Math.hypot(dx, dz) < 2.2) {
                const side = dx * -fwdZ + dz * fwdX;
                dodge = side >= 0 ? -0.72 : 0.72;
                break;
              }
            }
            m.dodgeLat = (m.dodgeLat || 0) + (dodge - (m.dodgeLat || 0)) * Math.min(1, dt * 8);
            m.mesh.position.x += -fwdZ * m.dodgeLat;
            m.mesh.position.z += fwdX * m.dodgeLat;
          }
        }

        // Continuously weld the 3-layer neon light-ribbon to the Light Cycle's rear wheel (clamped cleanly at 90° corners!)
        if (m.ribbon) {
          const fwdX = Math.sin(m.mesh.rotation.y);
          const fwdZ = Math.cos(m.mesh.rotation.y);
          const legStart = m.waypoints[Math.min(m.segIdx, m.waypoints.length - 1)];
          const rearOff = Math.min(0.62, m.mesh.position.distanceTo(legStart));
          this._updateRibbonTrail(
            m.ribbon,
            dt,
            { x: m.mesh.position.x - fwdX * rearOff, z: m.mesh.position.z - fwdZ * rearOff },
            true
          );
        }
      } else {
        if (m.ribbon) {
          // Keep dissolving the glowing neon wall until the very last segment fades out!
          const stillGlowing = this._updateRibbonTrail(m.ribbon, dt, null, false);
          if (!stillGlowing) {
            this.root.remove(m.mesh);
            this._disposeRibbonTrail(m.ribbon);
            this.activeMissions.splice(i, 1);
            continue;
          }
        } else {
          // Hold briefly over target (choppers & drones orbit tightly while spotlight sweeps!), then despawn cleanly
          m.holdTime += dt;
          if (m.isAir) {
            m.mesh.rotation.y += dt * 1.4;
            m.mesh.position.y += Math.sin(t * 4) * dt * 0.25;
          }
          if (m.holdTime >= m.maxHold) {
            this.root.remove(m.mesh);
            this.activeMissions.splice(i, 1);
            continue;
          }
        }
      }
    }

    // Sweep skyline light-show searchlights (speed scales with Police Alert / Crackdown!)
    for (const sl of this.searchlights) {
      const ph = sl.userData.phase || 0;
      const spd = this.searchlightSpeed || 0.65;
      sl.rotation.z = Math.sin(t * spd + ph) * 0.36;
      sl.rotation.x = Math.cos(t * spd * 0.74 + ph) * 0.24;
    }

    // Subtle canal & outer ocean water shimmer + spinning outer agritech/offshore wind turbines!
    if (this.canalMat?.map) {
      this.canalMat.map.offset.y = (t * 0.04) % 1;
    }
    if (this.oceanMat?.map) {
      this.oceanMat.map.offset.x = (t * 0.015) % 1;
      this.oceanMat.map.offset.y = (t * 0.025) % 1;
    }
    for (const tb of this.outerTurbines) {
      tb.rotation.z += dt * 1.15;
    }

    // Animated Block-Tied Security Drones (HQ, Fortified, NMPD Precinct — power down during EMP Blackouts!)
    for (const d of this.blockDrones.values()) {
      const ang = t * d.speed + d.phase;
      const nx = d.cx + Math.cos(ang) * d.rx;
      const nz = d.cz + Math.sin(ang) * d.rz;
      const dx = -Math.sin(ang) * d.rx;
      const dz = Math.cos(ang) * d.rz;
      d.mesh.position.set(nx, d.y + Math.sin(t * 2.4 + d.phase) * 0.16, nz);
      d.mesh.rotation.y = Math.atan2(dx, dz);
    }

    // High-altitude Stealth Black Helicopters (visible ONLY when scrambled during NMPD Crackdown!)
    for (const h of this.helicopters) {
      if (!h.mesh.visible) continue;
      const ang = t * h.speed + h.phase;
      const nx = h.cx + Math.cos(ang) * h.rx;
      const nz = h.cz + Math.sin(ang) * h.rz;
      const dx = -Math.sin(ang) * h.rx;
      const dz = Math.cos(ang) * h.rz;
      h.mesh.position.set(nx, h.y + Math.sin(t * 1.9 + h.phase) * 0.18, nz);
      h.mesh.rotation.y = Math.atan2(dx, dz);
      h.mesh.rotation.x = 0.08;
      if (h.mesh.userData.mainRotor) h.mesh.userData.mainRotor.rotation.y += dt * 24.0;
      if (h.mesh.userData.tailRotor) h.mesh.userData.tailRotor.rotation.x += dt * 32.0;
      if (h.mesh.userData.tailStrobe) h.mesh.userData.tailStrobe.visible = Math.floor(t * 4 + h.phase) % 2 === 0;
    }

    // High-altitude Flying Corporate AVs
    for (const av of this.flyingAVs) {
      if (!av.mesh.visible) continue;
      av.pos += av.speed * av.dir * dt;
      if (av.pos > 46) av.pos = -46;
      if (av.pos < -46) av.pos = 46;
      if (av.axis === "x") {
        av.mesh.position.set(av.pos, av.y + Math.sin(t * 1.6 + av.lane) * 0.22, av.lane);
        av.mesh.rotation.y = av.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        av.mesh.position.set(av.lane, av.y + Math.sin(t * 1.6 + av.lane) * 0.22, av.pos);
        av.mesh.rotation.y = av.dir > 0 ? 0 : Math.PI;
      }
    }

    // Cyberpunk Rain Streaks (intensity scales smoothly from quiet drizzle -> Crackdown storm!)
    if (this.rainEnabled && this.rainLines && this.mode === "city") {
      const posAttr = this.rainLines.geometry.attributes.position;
      const arr = posAttr.array;
      const rMult = this.rainSpeedMult || 0.85;
      for (let i = 0; i < this.rainDrops.length; i++) {
        const drop = this.rainDrops[i];
        drop.y -= drop.speed * rMult * dt;
        if (drop.y < 0) drop.y = 22 + Math.random() * 6;
        const bx = this.target.x + drop.x * 0.65;
        const bz = this.target.z + drop.z * 0.65;
        arr[i * 6 + 0] = bx;
        arr[i * 6 + 1] = drop.y;
        arr[i * 6 + 2] = bz;
        arr[i * 6 + 3] = bx + 0.15;
        arr[i * 6 + 4] = drop.y - 0.92;
        arr[i * 6 + 5] = bz + 0.15;
      }
      posAttr.needsUpdate = true;
    }

    // Articulated 3-Car Closed-Loop Mag-Lev Bullet Train (stops dead-center UNDER each rain-sheltered station canopy!)
    if (this.monorailCurve && this.monorailCars.length > 0) {
      this.monorailStationCooldown = Math.max(0, this.monorailStationCooldown - dt);
      const stops = this.monorailStationUs.length ? this.monorailStationUs : [this.monorailStationU];
      // Align the middle car (center of the 3-car train) with each station canopy center!
      const trainCenterU = (this.monorailU - 2.04 / this.monorailLen + 1.0) % 1.0;
      let distToStation = 1.0;
      for (const su of stops) {
        const d = Math.min(Math.abs(trainCenterU - su), 1 - Math.abs(trainCenterU - su));
        if (d < distToStation) distToStation = d;
      }
      if (this.monorailDwell > 0) {
        this.monorailDwell -= dt;
        this.monorailSpeed += (0 - this.monorailSpeed) * Math.min(1, dt * 8);
      } else if (distToStation < 0.0065 && this.monorailStationCooldown <= 0) {
        this.monorailDwell = 2.2;
        this.monorailStationCooldown = 5.2;
      } else {
        const approachFactor = distToStation < 0.032 && this.monorailStationCooldown <= 0 ? 0.40 : 1.0;
        const targetSpd = 8.6 * approachFactor;
        this.monorailSpeed += (targetSpd - this.monorailSpeed) * Math.min(1, dt * 3.8);
      }

      this.monorailU = (this.monorailU + (this.monorailSpeed * dt) / this.monorailLen) % 1.0;
      // Real bogie-aligned articulated rail physics: place each car cleanly between its front & rear axles!
      const headS = this.monorailU * this.monorailLen;
      const carSpacing = 2.04;
      const halfBogie = 0.68;
      for (let ci = 0; ci < this.monorailCars.length; ci++) {
        const centerS = headS - ci * carSpacing;
        const front = this.monorailCurve.evalAtDist(centerS + halfBogie);
        const rear = this.monorailCurve.evalAtDist(centerS - halfBogie);
        const car = this.monorailCars[ci];
        car.position.set((front.x + rear.x) * 0.5, front.y + 0.14, (front.z + rear.z) * 0.5);
        car.rotation.y = Math.atan2(front.x - rear.x, front.z - rear.z);
      }
      // Sleek Obsidian Grid elevated neon energy wake trailing behind the tail car!
      if (this.monorailTrail) {
        const tailS = headS - (this.monorailCars.length - 1) * carSpacing - 0.95;
        const tailPt = this.monorailCurve.evalAtDist(tailS);
        const emitWake = this.monorailSpeed > 1.4;
        this._updateRibbonTrail(this.monorailTrail, dt, emitWake ? { x: tailPt.x, z: tailPt.z } : null, emitWake);
      }
    } else if (this.monorailTrain) {
      this.monorailPos += dt * 5.2;
      if (this.monorailPos > 42) this.monorailPos = -42;
      this.monorailTrain.position.x = this.monorailPos;
    }

    // === SPATIAL COLLISION & TRAFFIC YIELD SYSTEM (Cars <-> Cars, Roadblocks, Pedestrians & Agents!) ===
    const activeRoadblocks = [{ x: -5.0, z: 0.0 }];
    for (const rb of this.heatRoadblocks) {
      if (rb.visible) activeRoadblocks.push({ x: rb.position.x, z: rb.position.z });
    }
    for (const prop of this.blockEvolutionProps.values()) {
      if (prop.barPos) activeRoadblocks.push(prop.barPos);
    }

    // Collect live footprints of all ground vehicles (ambient + dispatched ground missions!)
    const activeVehicles = [];
    this.vehicles.forEach((v, idx) => {
      if (!v.mesh.visible) return;
      const vx = v.axis === "x" ? v.pos : v.lane;
      const vz = v.axis === "x" ? v.lane : v.pos;
      const fx = v.axis === "x" ? v.dir : 0;
      const fz = v.axis === "z" ? v.dir : 0;
      activeVehicles.push({ ref: v, idx, x: vx, z: vz, fx, fz, curSpeed: v.curSpeed ?? v.speed, isMission: false });
    });
    for (const m of this.activeMissions) {
      if (m.isAir || !m.mesh.visible) continue;
      const ang = m.mesh.rotation.y;
      activeVehicles.push({
        ref: m,
        idx: -1,
        x: m.mesh.position.x,
        z: m.mesh.position.z,
        fx: Math.sin(ang),
        fz: Math.cos(ang),
        curSpeed: m.speed,
        isMission: true,
      });
    }
    for (const pc of this.patrolCycles) {
      if (!pc.mesh.visible) continue;
      const ang = pc.mesh.rotation.y;
      activeVehicles.push({
        ref: pc,
        idx: -2,
        x: pc.mesh.position.x,
        z: pc.mesh.position.z,
        fx: Math.sin(ang),
        fz: Math.cos(ang),
        curSpeed: pc.curSpeed,
        isMission: true, // Regular civilian cars yield cleanly to fast Syndicate Light Cycles!
      });
    }

    // Collect live footprints of all people (4-Agent Squad + visible Civilians + Rival Guards!)
    const activePeople = [];
    for (const a of this.agents) {
      activePeople.push({ x: a.mesh.position.x, z: a.mesh.position.z, kind: "agent" });
    }
    for (const c of this.civilians) {
      if (c.mesh.visible) activePeople.push({ x: c.mesh.position.x, z: c.mesh.position.z, kind: "civ", ref: c });
    }

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (!v.mesh.visible) continue;
      const vx = v.axis === "x" ? v.pos : v.lane;
      const vz = v.axis === "x" ? v.lane : v.pos;
      const fx = v.axis === "x" ? v.dir : 0;
      const fz = v.axis === "z" ? v.dir : 0;
      v.turnCooldown = Math.max(0, (v.turnCooldown || 0) - dt);

      let targetSpeed = v.speed;
      let hitRoadblock = false;

      // 1. Roadblock avoidance: brake & cleanly U-turn onto return lane instead of ghosting through barriers!
      for (const rb of activeRoadblocks) {
        const dx = rb.x - vx;
        const dz = rb.z - vz;
        const ahead = dx * fx + dz * fz;
        const lat = Math.abs(dx * -fz + dz * fx);
        if (ahead > 0.25 && ahead < 3.1 && lat < 1.55) {
          targetSpeed = 0;
          hitRoadblock = true;
          if (v.turnCooldown <= 0 && (v.curSpeed ?? 0) < 0.75) {
            const center = Math.round(v.lane / 10) * 10;
            const offset = v.lane - center;
            v.dir *= -1;
            v.lane = center - offset;
            v.turnCooldown = 2.5;
            v.waitTime = 0;
            hitRoadblock = false;
            targetSpeed = v.speed * 0.65;
          }
          break;
        }
      }

      // 2. Vehicle-to-vehicle avoidance (following distance + deterministic 4-way intersection priority!)
      if (!hitRoadblock) {
        for (const o of activeVehicles) {
          if (o.ref === v) continue;
          const dx = o.x - vx;
          const dz = o.z - vz;
          const ahead = dx * fx + dz * fz;
          const lat = Math.abs(dx * -fz + dz * fx);
          if (ahead <= 0.1 || ahead > 4.2) continue;

          const sameDir = o.fx * fx + o.fz * fz > 0.7;
          if (sameDir && lat < 1.0) {
            // Same-lane tailgating guard
            if (ahead < 2.55) targetSpeed = 0;
            else targetSpeed = Math.min(targetSpeed, Math.max(0, o.curSpeed * 0.85));
          } else if (lat < 2.35) {
            // Crossing / intersection guard (always yield to dispatched Mission Units!)
            if (o.isMission) {
              targetSpeed = 0;
            } else {
              const oAhead = (vx - o.x) * o.fx + (vz - o.z) * o.fz;
              const otherCrossing = lat < 1.45 && ahead < 3.4;
              const otherCloser = oAhead > -0.8 && oAhead < ahead - 0.15;
              const tieYield = Math.abs(oAhead - ahead) <= 0.15 && o.idx < i;
              const deadlockPass = (v.waitTime || 0) > 3.2 && i < o.idx;
              if (!deadlockPass && (otherCrossing || otherCloser || tieYield)) {
                targetSpeed = 0;
              }
            }
          }
        }
      }

      // 3. Vehicle-to-people safety zone: cars ALWAYS brake for crossing citizens & your 4-Agent Squad!
      if (targetSpeed > 0) {
        for (const p of activePeople) {
          const dx = p.x - vx;
          const dz = p.z - vz;
          const ahead = dx * fx + dz * fz;
          const lat = Math.abs(dx * -fz + dz * fx);
          if (ahead > 0.1 && ahead < 3.35 && lat < 1.32) {
            targetSpeed = 0;
            break;
          }
        }
      }

      // Smooth braking (fast) & acceleration (gradual)
      const prevSpd = v.curSpeed ?? v.speed;
      const rate = targetSpeed < prevSpd ? 11.0 : 4.5;
      v.curSpeed = prevSpd + (targetSpeed - prevSpd) * Math.min(1, dt * rate);
      if (v.curSpeed < 0.04 && targetSpeed === 0) v.curSpeed = 0;
      v.waitTime = v.curSpeed < 0.15 ? (v.waitTime || 0) + dt : 0;

      const prevPos = v.pos;
      v.pos += v.curSpeed * v.dir * dt;
      let wrapped = false;
      if (v.pos > v.max) {
        const entryBlocked = activeVehicles.some((o) => o.ref !== v && Math.hypot(o.x - (v.axis === "x" ? v.min : v.lane), o.z - (v.axis === "x" ? v.lane : v.min)) < 3.4);
        if (!entryBlocked) { v.pos = v.min; wrapped = true; }
        else { v.pos = v.max; v.curSpeed = 0; }
      }
      if (v.pos < v.min) {
        const entryBlocked = activeVehicles.some((o) => o.ref !== v && Math.hypot(o.x - (v.axis === "x" ? v.max : v.lane), o.z - (v.axis === "x" ? v.lane : v.max)) < 3.4);
        if (!entryBlocked) { v.pos = v.max; wrapped = true; }
        else { v.pos = v.min; v.curSpeed = 0; }
      }
      v._wrapped = wrapped;
      v._prevPos = prevPos;
      if (v.axis === "x") {
        v.mesh.position.set(v.pos, 0.025, v.lane);
        v.mesh.rotation.y = v.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        v.mesh.position.set(v.lane, 0.025, v.pos);
        v.mesh.rotation.y = v.dir > 0 ? 0 : Math.PI;
      }
      if (v.mesh.userData.sirenRed) {
        const flash = Math.floor(t * 7) % 2 === 0;
        v.mesh.userData.sirenRed.visible = flash;
        v.mesh.userData.sirenBlue.visible = !flash;
      }
    }

    // Animate Earned Multi-Turn Syndicate Light-Cycle Couriers (closed Midtown/Downtown loops + glowing ribbons!)
    for (const pc of this.patrolCycles) {
      if (!pc.mesh.visible) continue;
      const a = pc.loop[pc.segIdx];
      const b = pc.loop[(pc.segIdx + 1) % pc.loop.length];
      const segLen = Math.max(0.1, a.distanceTo(b));
      const fx = (b.x - a.x) / segLen;
      const fz = (b.z - a.z) / segLen;
      const px = pc.mesh.position.x;
      const pz = pc.mesh.position.z;

      // Brake smoothly for crossing pedestrians / agents / directly blocking vehicles
      let targetSpd = pc.speed;
      for (const p of activePeople) {
        const dx = p.x - px;
        const dz = p.z - pz;
        const ahead = dx * fx + dz * fz;
        const lat = Math.abs(dx * -fz + dz * fx);
        if (ahead > 0.1 && ahead < 3.4 && lat < 1.3) {
          targetSpd = 0;
          break;
        }
      }
      if (targetSpd > 0) {
        for (const o of activeVehicles) {
          if (o.ref === pc) continue;
          const dx = o.x - px;
          const dz = o.z - pz;
          const ahead = dx * fx + dz * fz;
          const lat = Math.abs(dx * -fz + dz * fx);
          if (ahead > 0.2 && ahead < 3.4 && lat < 1.15) {
            targetSpd = Math.min(targetSpd, Math.max(0, o.curSpeed * 0.8));
          }
        }
      }

      const rate = targetSpd < pc.curSpeed ? 12.0 : 5.5;
      pc.curSpeed += (targetSpd - pc.curSpeed) * Math.min(1, dt * rate);
      if (pc.curSpeed < 0.05 && targetSpd === 0) pc.curSpeed = 0;

      pc.segT += (pc.curSpeed * dt) / segLen;
      if (pc.segT >= 1.0) {
        pc.mesh.position.copy(b);
        this._stampRibbonCorner(pc.ribbon, b.x, b.z);
        pc.segIdx = (pc.segIdx + 1) % pc.loop.length;
        pc.segT = 0;
        const na = pc.loop[pc.segIdx];
        const nb = pc.loop[(pc.segIdx + 1) % pc.loop.length];
        pc.mesh.rotation.y = Math.atan2(nb.x - na.x, nb.z - na.z);
      } else {
        pc.mesh.position.lerpVectors(a, b, pc.segT);
        pc.mesh.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      }

      const yaw = pc.mesh.rotation.y;
      const curStart = pc.loop[pc.segIdx];
      const rearOff = Math.min(0.62, pc.mesh.position.distanceTo(curStart));
      this._updateRibbonTrail(
        pc.ribbon,
        dt,
        { x: pc.mesh.position.x - Math.sin(yaw) * rearOff, z: pc.mesh.position.z - Math.cos(yaw) * rearOff },
        pc.curSpeed > 0.25
      );
    }

    // 4-Agent Squad movement with smooth vehicle avoidance & pairwise squadmate separation!
    for (let ai = 0; ai < this.agents.length; ai++) {
      const a = this.agents[ai];
      const tx = this.agentDest.x + a.ox;
      const tz = this.agentDest.z + a.oz;
      let dx = tx - a.mesh.position.x;
      let dz = tz - a.mesh.position.z;
      const d = Math.hypot(dx, dz);

      // Gentle avoidance around active ground vehicles so agents never step through cars
      let pushX = 0;
      let pushZ = 0;
      for (const o of activeVehicles) {
        const vx = a.mesh.position.x - o.x;
        const vz = a.mesh.position.z - o.z;
        const vd = Math.hypot(vx, vz);
        if (vd > 0.01 && vd < 1.55) {
          const strength = (1.55 - vd) * 2.4;
          pushX += (vx / vd) * strength;
          pushZ += (vz / vd) * strength;
        }
      }
      // Pairwise squadmate separation
      for (let aj = 0; aj < this.agents.length; aj++) {
        if (ai === aj) continue;
        const b = this.agents[aj];
        const sx = a.mesh.position.x - b.mesh.position.x;
        const sz = a.mesh.position.z - b.mesh.position.z;
        const sd = Math.hypot(sx, sz);
        if (sd > 0.001 && sd < 0.48) {
          pushX += (sx / sd) * (0.48 - sd) * 2.2;
          pushZ += (sz / sd) * (0.48 - sd) * 2.2;
        }
      }

      if (d > 0.04 || Math.hypot(pushX, pushZ) > 0.05) {
        const moveX = (d > 0.04 ? (dx / d) * Math.min(d, 2.7 * dt) : 0) + pushX * dt;
        const moveZ = (d > 0.04 ? (dz / d) * Math.min(d, 2.7 * dt) : 0) + pushZ * dt;
        a.mesh.position.x += moveX;
        a.mesh.position.z += moveZ;
        if (Math.hypot(moveX, moveZ) > 0.002) {
          a.mesh.rotation.y = Math.atan2(moveX, moveZ);
        }
        const swing = Math.sin(t * 13 + a.bobPhase) * 0.52;
        if (a.mesh.userData.legL) a.mesh.userData.legL.rotation.x = swing;
        if (a.mesh.userData.legR) a.mesh.userData.legR.rotation.x = -swing;
        if (a.mesh.userData.armL) a.mesh.userData.armL.rotation.x = -swing * 0.6;
      } else {
        if (a.mesh.userData.legL) a.mesh.userData.legL.rotation.x = 0;
        if (a.mesh.userData.legR) a.mesh.userData.legR.rotation.x = 0;
        if (a.mesh.userData.armL) a.mesh.userData.armL.rotation.x = 0;
      }
    }

    if (this.waypointRing && this.waypointRing.material.opacity > 0) {
      this.waypointRing.material.opacity = Math.max(0, this.waypointRing.material.opacity - dt * 0.65);
    }

    // Civilians with curb-yield for vehicles & smooth shoulder-to-shoulder sidestepping around other pedestrians!
    for (let ci = 0; ci < this.civilians.length; ci++) {
      const c = this.civilians[ci];
      if (!c.mesh.visible) continue;
      const cx = c.mesh.position.x;
      const cz = c.mesh.position.z;
      const fx = c.axis === "x" ? c.dir : 0;
      const fz = c.axis === "z" ? c.dir : 0;

      // Pause cleanly if a vehicle is directly ahead or crossing our immediate path
      let blockedByCar = false;
      for (const o of activeVehicles) {
        const dx = o.x - cx;
        const dz = o.z - cz;
        const ahead = dx * fx + dz * fz;
        const lat = Math.abs(dx * -fz + dz * fx);
        if ((ahead > -0.25 && ahead < 2.25 && lat < 1.38) || Math.hypot(dx, dz) < 1.45) {
          blockedByCar = true;
          break;
        }
      }

      // Smooth lateral sidestep if another person is directly ahead on the sidewalk!
      let targetLat = 0;
      for (const p of activePeople) {
        if (p.ref === c) continue;
        const dx = p.x - cx;
        const dz = p.z - cz;
        const ahead = dx * fx + dz * fz;
        const lat = dx * -fz + dz * fx;
        if (ahead > 0.0 && ahead < 1.15 && Math.abs(lat) < 0.45) {
          targetLat = lat >= 0 ? -0.34 : 0.34;
          break;
        }
      }
      c.latOffset = (c.latOffset || 0) + (targetLat - (c.latOffset || 0)) * Math.min(1, dt * 6.0);

      if (!blockedByCar) {
        c.pos += c.speed * c.dir * dt;
        if (c.pos > c.max) c.dir = -1;
        if (c.pos < c.min) c.dir = 1;
        const swing = Math.sin(t * 9 + ci) * 0.42;
        if (c.mesh.userData.legL) c.mesh.userData.legL.rotation.x = swing;
        if (c.mesh.userData.legR) c.mesh.userData.legR.rotation.x = -swing;
        if (c.mesh.userData.armL) c.mesh.userData.armL.rotation.x = -swing * 0.5;
        if (c.mesh.userData.armR) c.mesh.userData.armR.rotation.x = swing * 0.5;
      } else {
        if (c.mesh.userData.legL) c.mesh.userData.legL.rotation.x = 0;
        if (c.mesh.userData.legR) c.mesh.userData.legR.rotation.x = 0;
        if (c.mesh.userData.armL) c.mesh.userData.armL.rotation.x = 0;
        if (c.mesh.userData.armR) c.mesh.userData.armR.rotation.x = 0;
      }

      if (c.axis === "x") {
        c.mesh.position.set(c.pos, 0, c.fixed + c.latOffset);
        c.mesh.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        c.mesh.position.set(c.fixed + c.latOffset, 0, c.pos);
        c.mesh.rotation.y = c.dir > 0 ? 0 : Math.PI;
      }
    }

    // Cinematic Title Screen skyline glide + Guided Tutorial pulsing target beacon
    if (this.titleOrbit && this.mode === "city") {
      this.target.x = -6.0 + Math.sin(t * 0.18) * 14.0;
      this.target.z = -4.0 + Math.cos(t * 0.14) * 11.0;
    }
    for (const [bId, m] of this.territoryMarkers.entries()) {
      if (m.userData.tutMat && m.userData.tutBeam) {
        if (this.tutorialTargetId && bId === this.tutorialTargetId) {
          m.userData.tutBeam.visible = true;
          m.userData.tutMat.opacity = 0.24 + Math.sin(t * 5.2) * 0.14;
          m.userData.tutBeam.rotation.y = t * 1.4;
        } else {
          m.userData.tutBeam.visible = false;
          m.userData.tutMat.opacity = 0.0;
        }
      }
    }

    // Throttle shadow-map refresh to every 3rd frame (~20Hz) for huge GPU savings with smooth vehicle shadows!
    this._frameCount++;
    if (this._frameCount % 3 === 0) {
      this.renderer.shadowMap.needsUpdate = true;
    }

    // Animate & cleanly dispose 3D World-Space Floating Op Popups!
    for (let i = this.floatingPopups.length - 1; i >= 0; i--) {
      const fp = this.floatingPopups[i];
      fp.age += dt;
      const p = Math.min(1, fp.age / fp.maxAge);
      fp.sprite.position.y = fp.startY + p * 3.8;
      const fade = p < 0.65 ? 1.0 : Math.max(0, 1 - (p - 0.65) / 0.35);
      fp.mat.opacity = fade;
      if (p >= 1) {
        this.root.remove(fp.sprite);
        fp.tex.dispose();
        fp.mat.dispose();
        this.floatingPopups.splice(i, 1);
      }
    }

    // Track rolling 1-second FPS for window.__bwPerf() telemetry
    this._fpsFrames++;
    const nowMs = performance.now();
    if (nowMs - this._fpsLastMs >= 1000) {
      this._fps = Math.round((this._fpsFrames * 1000) / (nowMs - this._fpsLastMs));
      this._fpsFrames = 0;
      this._fpsLastMs = nowMs;
      if (document.body && window.__bwPerf) {
        document.body.dataset.bwPerf = JSON.stringify(window.__bwPerf());
      }
    }

    if (!this._contextLost) {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
