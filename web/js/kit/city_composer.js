import * as THREE from "three";
import { createSyndicateTextures } from "./textures.js";
import { createAssetKit } from "./assets.js";

/**
 * Large 5x5 Zoned Procedural Cyberpunk Metropolis Composer & 26-Piece Asset Kit Gallery (v4).
 *
 * Combines 1993 Bullfrog Syndicate's gritty isometric architectural DNA with Night City's
 * distinct living urban zoning across 25 city blocks (54x54 world units, 8 avenues, 16 intersections):
 *  - ZONE 1: CORPO DOWNTOWN  (6–9 story high-rises, helipads, glass-elevator offices, fountain plaza)
 *  - ZONE 2: MIDTOWN MARKET  (shops with hanging neon blade signs, Grand Concourse, parking garage, skybridge)
 *  - ZONE 3: HAB-RESIDENTIAL (balcony megablock apartments, urban rowhouses, parks with paths & benches)
 *  - ZONE 4: INDUSTRIAL CORE (radar comms HQ, silo refinery, pyramid vault, checkpoint gate, pipe banks)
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
  sodium: {
    bg: 0x141114,
    hemiSky: 0xffd6a3,
    hemiGround: 0x2c2220,
    hemiInt: 0.94,
    sunColor: 0xffca8a,
    sunInt: 1.62,
    rimColor: 0x7ab4e6,
    rimInt: 0.65,
    warmPylons: true,
  },
  industrial: {
    bg: 0x111513,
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
    bg: 0x1a2028,
    hemiSky: 0xf5ebd8,
    hemiGround: 0x3b342c,
    hemiInt: 1.12,
    sunColor: 0xfff5e0,
    sunInt: 1.72,
    rimColor: 0x89a8c9,
    rimInt: 0.58,
    warmPylons: true,
  },
};

export const CAMERA_PRESETS = {
  city: { target: [-3.2, 2.0, -3.2], frustum: 35.5, label: "METROPOLIS SKYLINE" },
  corpo: { target: [-10.0, 2.4, -10.0], frustum: 14.5, label: "CORPO DOWNTOWN" },
  midtown: { target: [3.2, 0.2, 1.8], frustum: 10.6, label: "MIDTOWN COMMERCIAL" },
  residential: { target: [-14.0, 0.5, 11.5], frustum: 11.8, label: "HAB-RESIDENTIAL" },
  industrial: { target: [13.5, 0.2, 11.5], frustum: 11.4, label: "INDUSTRIAL SECTOR" },
};

export class SyndicateWorkbench {
  constructor(container, onHudUpdate) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(MOODS.sodium.bg);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.aspect = w / h;

    this.frustum = CAMERA_PRESETS.city.frustum;
    this.minFrustum = 5.0;
    this.maxFrustum = 40.0;
    this.camera = new THREE.OrthographicCamera(
      (-this.frustum * this.aspect) / 2,
      (this.frustum * this.aspect) / 2,
      this.frustum / 2,
      -this.frustum / 2,
      -120,
      220
    );

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    container.appendChild(this.renderer.domElement);

    this.hemi = new THREE.HemisphereLight(0xffd6a3, 0x2c2220, 0.94);
    this.scene.add(this.hemi);

    const maxTex = this.renderer.capabilities.maxTextureSize || 2048;
    const shadowRes = maxTex >= 4096 ? 4096 : 2048;
    this.sun = new THREE.DirectionalLight(0xffca8a, 1.62);
    this.sun.position.set(-28, 46, 22);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(shadowRes, shadowRes);
    this.sun.shadow.camera.left = -44;
    this.sun.shadow.camera.right = 44;
    this.sun.shadow.camera.top = 44;
    this.sun.shadow.camera.bottom = -44;
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 140;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun);

    this.rim = new THREE.DirectionalLight(0x7ab4e6, 0.65);
    this.rim.position.set(30, 18, -28);
    this.scene.add(this.rim);

    this.tex = createSyndicateTextures();
    this.kit = createAssetKit(this.tex);

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.mode = "city";
    this.activePreset = "city";
    this.mood = "sodium";
    this.seed = 2077;

    this.target = new THREE.Vector3(...CAMERA_PRESETS.city.target);
    this.dragging = false;
    this.dragMoved = false;
    this.dragStart = { x: 0, y: 0 };
    this.keys = new Set();

    this.vehicles = [];
    this.monorailTrain = null;
    this.monorailPos = -22.0;
    this.spinners = [];
    this.agents = [];
    this.agentDest = new THREE.Vector3(-2.6, 0, 2.8);
    this.walkGrounds = [];
    this.civilians = [];
    this.waypointRing = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.clock = new THREE.Clock();

    this._bindEvents();
    this.setMood("sodium");
    this.buildCity(this.seed);
    this._animate();
  }

  _bindEvents() {
    const dom = this.renderer.domElement;
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("keydown", (e) => {
      this.keys.add(e.key.toLowerCase());
      if (e.key === "+" || e.key === "=") this._setFrustum(this.frustum - 1.5);
      if (e.key === "-" || e.key === "_") this._setFrustum(this.frustum + 1.5);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));

    dom.addEventListener("pointerdown", (e) => {
      this.dragging = true;
      this.dragMoved = false;
      this.dragStart = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener("pointermove", (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.dragStart.x;
      const dy = e.clientY - this.dragStart.y;
      if (Math.hypot(dx, dy) > 5) this.dragMoved = true;
      this.dragStart = { x: e.clientX, y: e.clientY };
      const scale = this.frustum * 0.0019;
      const cos = Math.SQRT1_2;
      this.target.x -= (dx * cos + dy * cos * 1.45) * scale;
      this.target.z -= (-dx * cos + dy * cos * 1.45) * scale;
      this.target.x = Math.max(-25, Math.min(25, this.target.x));
      this.target.z = Math.max(-25, Math.min(25, this.target.z));
    });
    window.addEventListener("pointerup", (e) => {
      if (this.dragging && !this.dragMoved && e.target === dom && this.mode === "city") {
        this._commandSquadAt(e.clientX, e.clientY);
      }
      this.dragging = false;
    });
    dom.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this._setFrustum(this.frustum + Math.sign(e.deltaY) * 1.4);
      },
      { passive: false }
    );
  }

  setCameraPreset(presetKey) {
    const p = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.city;
    this.activePreset = presetKey;
    if (this.mode !== "city") this.buildCity(this.seed);
    this.target.set(p.target[0], p.target[1], p.target[2]);
    this._setFrustum(p.frustum);
    if (this.onHudUpdate) {
      this.onHudUpdate({ mode: "city", preset: presetKey, label: p.label, seed: this.seed, mood: this.mood });
    }
  }

  _setFrustum(v) {
    this.frustum = Math.max(this.minFrustum, Math.min(this.maxFrustum, v));
    this.camera.left = (-this.frustum * this.aspect) / 2;
    this.camera.right = (this.frustum * this.aspect) / 2;
    this.camera.top = this.frustum / 2;
    this.camera.bottom = -this.frustum / 2;
    this.camera.updateProjectionMatrix();
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.aspect = w / h;
    this._setFrustum(this.frustum);
    this.renderer.setSize(w, h);
  }

  setMood(moodKey) {
    const m = MOODS[moodKey] || MOODS.sodium;
    this.mood = moodKey;
    this.scene.background = new THREE.Color(m.bg);
    this.hemi.color.setHex(m.hemiSky);
    this.hemi.groundColor.setHex(m.hemiGround);
    this.hemi.intensity = m.hemiInt;
    this.sun.color.setHex(m.sunColor);
    this.sun.intensity = m.sunInt;
    this.rim.color.setHex(m.rimColor);
    this.rim.intensity = m.rimInt;
    if (this.mode === "city") this.buildCity(this.seed);
    else this.buildGallery();
  }

  _clearRoot() {
    while (this.root.children.length) {
      const c = this.root.children.pop();
      c.traverse?.((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    this.vehicles = [];
    this.monorailTrain = null;
    this.spinners = [];
    this.agents = [];
    this.civilians = [];
    this.walkGrounds = [];
    this.waypointRing = null;
  }

  /**
   * 5x5 ZONED PROCEDURAL METROPOLIS (25 City Blocks, 4 Distinct Urban Districts!)
   * Block centers: {-20, -10, 0, +10, +20}  |  Avenues: {-15, -5, +5, +15}
   */
  buildCity(seed) {
    this.mode = "city";
    this.seed = seed;
    this._clearRoot();
    const rng = mulberry32(seed);
    const warmPylons = MOODS[this.mood].warmPylons;

    // 1. Metropolis Concrete Deck (54 x 54 world units)
    const size = 54;
    const pMap = this.tex.plaza.clone(); pMap.repeat.set(14, 14); pMap.needsUpdate = true;
    const pBump = this.tex.plazaBump.clone(); pBump.repeat.set(14, 14); pBump.needsUpdate = true;
    const pRough = this.tex.plazaRough.clone(); pRough.repeat.set(14, 14); pRough.needsUpdate = true;

    const plazaMat = new THREE.MeshStandardMaterial({
      map: pMap,
      bumpMap: pBump,
      bumpScale: 0.04,
      roughnessMap: pRough,
      roughness: 0.9,
      metalness: 0.12,
    });
    const ground = new THREE.Mesh(new THREE.BoxGeometry(size, 0.5, size), plazaMat);
    ground.position.set(0, -0.25, 0);
    ground.receiveShadow = true;
    this.root.add(ground);
    this.walkGrounds.push(ground);

    // 2. 4x4 Ribbed Steel Avenue Grid (8 Boulevards + 16 Glowing Hazard Intersections!)
    const roadW = 2.6;
    const roadLines = [-15.0, -5.0, 5.0, 15.0];
    const roadHMat = new THREE.MeshStandardMaterial({ map: this.tex.roadH, bumpMap: this.tex.roadBump, bumpScale: 0.045, roughness: 0.44, metalness: 0.52 });
    const rVMap = this.tex.roadH.clone(); rVMap.center.set(0.5, 0.5); rVMap.rotation = Math.PI / 2; rVMap.needsUpdate = true;
    const rVBump = this.tex.roadBump.clone(); rVBump.center.set(0.5, 0.5); rVBump.rotation = Math.PI / 2; rVBump.needsUpdate = true;
    const roadVMat = new THREE.MeshStandardMaterial({ map: rVMap, bumpMap: rVBump, bumpScale: 0.045, roughness: 0.44, metalness: 0.52 });
    const interMat = new THREE.MeshStandardMaterial({
      map: this.tex.roadInter,
      emissiveMap: this.tex.roadInter,
      emissive: new THREE.Color(0x523a14),
      emissiveIntensity: 0.48,
      roughness: 0.42,
      metalness: 0.5,
    });

    for (const rz of roadLines) {
      for (let x = -25.0; x <= 25.0; x += 2.5) {
        if (roadLines.some((rx) => Math.abs(x - rx) < 1.3)) continue;
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(2.54, roadW), roadHMat);
        seg.rotation.x = -Math.PI / 2;
        seg.position.set(x, 0.012, rz);
        seg.receiveShadow = true;
        this.root.add(seg);
      }
    }
    for (const rx of roadLines) {
      for (let z = -25.0; z <= 25.0; z += 2.5) {
        if (roadLines.some((rz) => Math.abs(z - rz) < 1.3)) continue;
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(roadW, 2.54), roadVMat);
        seg.rotation.x = -Math.PI / 2;
        seg.position.set(rx, 0.012, z);
        seg.receiveShadow = true;
        this.root.add(seg);
      }
    }
    for (const rx of roadLines) {
      for (const rz of roadLines) {
        const inter = new THREE.Mesh(new THREE.PlaneGeometry(roadW + 0.08, roadW + 0.08), interMat);
        inter.rotation.x = -Math.PI / 2;
        inter.position.set(rx, 0.016, rz);
        inter.receiveShadow = true;
        this.root.add(inter);
      }
    }

    // 3. DISTRICT ZONING RULES FOR THE 5x5 CITY GRID (col 0..4 = X -20..+20, row 0..4 = Z -20..+20)
    // Tall Corpo Skyscrapers sit in the NW/North background so they create an epic Night-City skyline
    // without occluding the Midtown, Residential, and Industrial streets in the foreground!
    const coords = [-20, -10, 0, 10, 20];
    const zoneAt = (c, r) => {
      if (r <= 1 && c <= 2) return "corpo";
      if (r === 0 && c === 3) return "corpo";
      if (c <= 1 && r >= 2) return "residential";
      if ((c === 2 && r >= 2 && r <= 3) || (c === 3 && r >= 1 && r <= 2) || (c === 2 && r === 1)) return "midtown";
      return "industrial";
    };

    const pick = (arr) => arr[Math.floor(rng() * arr.length)];

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const px = coords[c];
        const pz = coords[r];
        const zone = zoneAt(c, r);
        const idx = r * 5 + c;

        if (zone === "corpo") {
          // Landmark Civic Fountain Plaza right in the heart of Downtown (c=1, r=1)
          if (c === 1 && r === 1) {
            const plaza = this.kit.buildCivicPlaza(5.4, 5.2);
            plaza.position.set(px, 0, pz);
            this.root.add(plaza);
          } else if ((c === 0 && r === 0) || (c === 1 && r === 0) || (c === 2 && r === 0) || (c === 0 && r === 1)) {
            const floors = r === 0 ? 7 + Math.floor(rng() * 3) : 6 + Math.floor(rng() * 2);
            const tower = this.kit.buildCorpoSkyscraper(4.6, 4.2, floors, idx + seed);
            tower.position.set(px, 0, pz);
            this.root.add(tower);
          } else {
            const office = this.kit.buildOfficeTower(4.5, 3.8, 4 + Math.floor(rng() * 2), idx + seed);
            office.position.set(px, 0, pz);
            this.root.add(office);
          }
          // Corporate plaza planters & curbside streetlamps
          const lamp = this.kit.buildStreetLamp(warmPylons);
          lamp.position.set(px + 3.2, 0, pz + 3.2);
          lamp.rotation.y = Math.PI;
          this.root.add(lamp);
        } else if (zone === "midtown") {
          // Hero Midtown Landmarks + Mixed-Use Neon Commercial Storefronts!
          if (c === 2 && r === 2) {
            const concourse = this.kit.buildGrandConcourse(5.0, 3.8);
            concourse.position.set(px, 0, pz);
            this.root.add(concourse);
          } else if (c === 3 && r === 2) {
            const garage = this.kit.buildParkingGarage(4.8, 3.8);
            garage.position.set(px, 0, pz);
            this.root.add(garage);
          } else if (c === 2 && r === 3) {
            const hall = this.kit.buildSteppedTerraceHall(4.8, 3.4);
            hall.position.set(px, 0, pz);
            this.root.add(hall);
          } else {
            const shop = this.kit.buildCommercialBlock(4.6, 3.6, 3 + (idx % 2), idx + seed);
            shop.position.set(px, 0, pz);
            this.root.add(shop);
          }
          // Lived-in Midtown sidewalk furniture: vending kiosk, bench, streetlamp, kiosk!
          const lamp = this.kit.buildStreetLamp(warmPylons);
          lamp.position.set(px - 3.2, 0, pz + 3.2);
          this.root.add(lamp);
          const prop = idx % 2 === 0 ? this.kit.buildVendingMachine() : this.kit.buildCyberKiosk();
          prop.position.set(px + 2.8, 0, pz + 2.8);
          this.root.add(prop);
        } else if (zone === "residential") {
          // Neighborhood Park right between Hab-Towers & Rowhouses (c=1, r=3)
          if (c === 1 && r === 3) {
            const park = this.kit.buildUrbanPark(5.4, 5.0, seed + idx);
            park.position.set(px, 0, pz);
            this.root.add(park);
          } else if (r === 4 || (c === 1 && r === 2)) {
            const row = this.kit.buildTownhouseRow(4.8, 3.2, seed + idx);
            row.position.set(px, 0, pz);
            this.root.add(row);
            // Parked neighborhood Spinner coupe right along the front curb!
            const parked = this.kit.buildSpinnerCar(pick([0x5c6d82, 0x8a5b4a, 0x4b6b5c]), 0xf43f5e);
            parked.position.set(px - 1.4, 0.02, pz + 3.05);
            parked.rotation.y = Math.PI / 2;
            this.root.add(parked);
          } else {
            const hab = this.kit.buildHabTower(4.5, 3.5, 4 + (idx % 3), seed + idx);
            hab.position.set(px, 0, pz);
            this.root.add(hab);
            const shelter = this.kit.buildTransitShelter();
            shelter.position.set(px + 2.2, 0, pz + 3.0);
            shelter.rotation.y = Math.PI;
            this.root.add(shelter);
          }
          const lamp = this.kit.buildStreetLamp(warmPylons);
          lamp.position.set(px + 3.2, 0, pz + 3.2);
          lamp.rotation.y = Math.PI;
          this.root.add(lamp);
        } else {
          // ZONE 4: CLASSIC BULLFROG INDUSTRIAL & SECURITY SECTOR (East & SE!)
          const indMap = {
            "4,0": "corporate_corner",
            "4,1": "silo_refinery",
            "4,2": "radar_hq",
            "3,3": "radar_hq",
            "4,3": "pyramid_bunker",
            "2,4": "atrium_block",
            "3,4": "pipe_industrial",
            "4,4": "warehouse_depot",
          };
          const key = `${c},${r}`;
          const kind = indMap[key] || pick(["warehouse_depot", "atrium_block", "silo_refinery", "pipe_industrial"]);

          if (kind === "radar_hq") {
            const hq = this.kit.buildRadarCommsHQ(4.6, 3.8, this.spinners);
            hq.position.set(px, 0, pz);
            this.root.add(hq);
          } else if (kind === "silo_refinery") {
            const silo = this.kit.buildSiloRefinery(4.8, 4.0);
            silo.position.set(px, 0, pz);
            this.root.add(silo);
          } else if (kind === "pyramid_bunker") {
            const pyr = this.kit.buildPyramidBunker(4.4, 3.6);
            pyr.position.set(px, 0, pz);
            const wt = this.kit.buildWatchtower();
            wt.position.set(px + 2.7, 0, pz + 2.4);
            this.root.add(pyr, wt);
          } else if (kind === "corporate_corner") {
            const corp = this.kit.buildCorporateBlock(4.4, 3.4, this.spinners);
            corp.position.set(px, 0, pz);
            this.root.add(corp);
          } else if (kind === "pipe_industrial") {
            const pipes = this.kit.buildTerracedPipes(4.6, 4.2);
            pipes.position.set(px, 0, pz);
            const dump = this.kit.buildDumpster();
            dump.position.set(px + 2.6, 0, pz + 2.4);
            this.root.add(pipes, dump);
          } else if (kind === "atrium_block") {
            const atr = this.kit.buildAtriumBunker(4.4, 3.2);
            atr.position.set(px, 0, pz);
            const trench = this.kit.buildPipeTrench(2.2, 2.2);
            trench.position.set(px + 2.4, 0, pz - 2.3);
            this.root.add(atr, trench);
          } else {
            const ware = this.kit.buildWarehouseHall(4.4, 3.0);
            ware.position.set(px, 0, pz);
            const pylon = this.kit.buildFloodlightPylon(warmPylons);
            pylon.position.set(px - 2.4, 0, pz + 2.2);
            this.root.add(ware, pylon);
          }
        }
      }
    }

    // 4. INTERSECTION TRAFFIC SIGNALS (Midtown & Downtown corners!)
    for (const [ix, iz] of [[-5, -5], [5, -5], [-5, 5], [5, 5], [-15, 5], [15, 5]]) {
      const sig = this.kit.buildTrafficSignal();
      sig.position.set(ix + 1.65, 0, iz + 1.65);
      this.root.add(sig);
    }

    // 5. METROPOLIS INFRASTRUCTURE: Real-Stairs Pedestrian Skybridge, Checkpoint Gate & Elevated Monorail!
    // Pedestrian Skybridge (with real stepped steel stairs!) connecting Grand Concourse & Parking Garage across x=+5
    const bridge = this.kit.buildSkybridge(4.2, 1.8, true);
    bridge.position.set(5.0, 0, -0.4);
    this.root.add(bridge);

    // Security Checkpoint Gatehouse guarding the Industrial Sector entrance along x=+5 (south)
    const gate = this.kit.buildCheckpointGate(3.2);
    gate.position.set(5.0, 0, 10.0);
    this.root.add(gate);

    // Elevated Monorail Corridor running right across the south Midtown boulevard (z = +13.3 pier line, track overhead!)
    const monoTrack = this.kit.buildMonorailTrack(50);
    monoTrack.position.set(0, 0, 13.35);
    this.root.add(monoTrack);
    this.monorailTrain = this.kit.buildMonorailTrain();
    this.monorailTrain.position.set(-18, 3.50, 13.35);
    this.root.add(this.monorailTrain);

    // 6. METROPOLIS TRAFFIC: 12 Redesigned Spinners, Armored Police APCs & Cargo Haulers across all 8 avenues!
    const vConfigs = [
      { axis: "x", lane: -15.0 + 0.64, pos: -18.0, dir: 1, speed: 3.1, mesh: this.kit.buildSpinnerCar(0x5c6d82, 0xf43f5e) },
      { axis: "x", lane: -5.0 + 0.64, pos: -8.0, dir: 1, speed: 3.0, mesh: this.kit.buildSpinnerCar(0x708299, 0x38bdf8) },
      { axis: "x", lane: -5.0 - 0.64, pos: 6.0, dir: -1, speed: 2.5, mesh: this.kit.buildArmoredAPC(true) },
      { axis: "x", lane: 5.0 + 0.64, pos: -12.0, dir: 1, speed: 2.8, mesh: this.kit.buildSpinnerCar(0x8a5b4a, 0xf59e0b) },
      { axis: "x", lane: 5.0 - 0.64, pos: 3.5, dir: -1, speed: 2.1, mesh: this.kit.buildCargoHauler() },
      { axis: "x", lane: 15.0 + 0.64, pos: -4.0, dir: 1, speed: 2.7, mesh: this.kit.buildSpinnerCar(0x4b6b5c, 0x38bdf8) },
      { axis: "z", lane: -15.0 - 0.64, pos: 6.0, dir: 1, speed: 2.6, mesh: this.kit.buildSpinnerCar(0x695a73, 0xe879f9) },
      { axis: "z", lane: -5.0 - 0.64, pos: -2.0, dir: 1, speed: 2.9, mesh: this.kit.buildSpinnerCar(0x5c6d82, 0xf43f5e) },
      { axis: "z", lane: -5.0 + 0.64, pos: 14.0, dir: -1, speed: 2.4, mesh: this.kit.buildArmoredAPC(true) },
      { axis: "z", lane: 5.0 - 0.64, pos: -11.0, dir: 1, speed: 2.2, mesh: this.kit.buildCargoHauler() },
      { axis: "z", lane: 5.0 + 0.64, pos: 8.0, dir: -1, speed: 2.8, mesh: this.kit.buildSpinnerCar(0x8a5b4a, 0xf59e0b) },
      { axis: "z", lane: 15.0 + 0.64, pos: 12.0, dir: -1, speed: 2.5, mesh: this.kit.buildSpinnerCar(0x4b6b5c, 0xf43f5e) },
    ];
    for (const vc of vConfigs) {
      this.root.add(vc.mesh);
      this.vehicles.push(vc);
    }

    // 7. 4-AGENT SYNDICATE SQUAD (Midtown corner sidewalk — click anywhere in the city to walk them!)
    const offsets = [[-0.36, -0.34], [0.36, -0.34], [-0.36, 0.34], [0.36, 0.34]];
    this.agentDest.set(-2.6, 0, 2.8);
    offsets.forEach(([ox, oz], idx) => {
      const ag = this.kit.buildPerson({ coatHex: 0x1b2129, pantsHex: 0x12151a, hairHex: idx === 1 ? 0x6b4423 : 0x1a1410, isAgent: true });
      ag.position.set(this.agentDest.x + ox, 0, this.agentDest.z + oz);
      this.root.add(ag);
      this.agents.push({ mesh: ag, ox, oz, bobPhase: idx * 1.4 });
    });

    const wpGeo = new THREE.RingGeometry(0.30, 0.42, 24);
    wpGeo.rotateX(-Math.PI / 2);
    this.waypointRing = new THREE.Mesh(
      wpGeo,
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    this.waypointRing.position.set(this.agentDest.x, 0.03, this.agentDest.z);
    this.root.add(this.waypointRing);

    // 8. 16 WALKING CITIZENS strolling sidewalks across Downtown, Midtown, Residential & Industrial!
    const jackets = [0x5c4738, 0x3b4d5e, 0x54593e, 0x693a3a, 0x4b4861, 0x735b3a];
    const hairs = [0x1c1714, 0x6b4423, 0x8a6434, 0x3d281c, 0x141210];
    const walkLines = [-13.2, -6.8, -3.2, 3.2, 6.8, 13.2];
    for (let i = 0; i < 16; i++) {
      const axis = i % 2 === 0 ? "x" : "z";
      const fixed = walkLines[i % walkLines.length];
      const pos = -20 + rng() * 40;
      const dir = i % 3 === 0 ? -1 : 1;
      const speed = 0.65 + rng() * 0.28;
      const mesh = this.kit.buildPerson({
        coatHex: jackets[i % jackets.length],
        pantsHex: 0x20252d,
        hairHex: hairs[i % hairs.length],
        isAgent: false,
      });
      this.root.add(mesh);
      this.civilians.push({ mesh, axis, fixed, pos, dir, speed });
    }

    const preset = CAMERA_PRESETS[this.activePreset] || CAMERA_PRESETS.city;
    if (this.onHudUpdate) {
      this.onHudUpdate({ mode: "city", preset: this.activePreset, label: preset.label, seed, mood: this.mood });
    }
  }

  /** EXPANDED 26-PIECE ASSET KIT GALLERY — All 4 City Zones + Vehicles + Props + People! */
  buildGallery() {
    this.mode = "gallery";
    this._clearRoot();
    const warmPylons = MOODS[this.mood].warmPylons;

    const pMap = this.tex.plaza.clone(); pMap.repeat.set(12, 10); pMap.needsUpdate = true;
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(38, 0.4, 30),
      new THREE.MeshStandardMaterial({ map: pMap, bumpMap: this.tex.plazaBump, bumpScale: 0.03, roughness: 0.85 })
    );
    floor.position.set(0, -0.2, 0);
    floor.receiveShadow = true;
    this.root.add(floor);

    const items = [
      // Row 1 (Back): Downtown High-Rises & Civic Landmarks
      { x: -13.5, z: -10.5, obj: this.kit.buildCorpoSkyscraper(4.2, 3.8, 7, 0) },
      { x: -6.8, z: -10.5, obj: this.kit.buildOfficeTower(4.2, 3.5, 4, 1) },
      { x: 0.2, z: -10.5, obj: this.kit.buildHabTower(4.2, 3.4, 5, 2) },
      { x: 7.2, z: -10.5, obj: this.kit.buildCivicPlaza(4.6, 4.4) },
      { x: 13.8, z: -10.5, obj: this.kit.buildCorporateBlock(3.8, 3.0, this.spinners) },
      // Row 2: Midtown Commercial & Living City
      { x: -13.5, z: -3.2, obj: this.kit.buildCommercialBlock(4.2, 3.2, 3, 0) },
      { x: -6.8, z: -3.2, obj: this.kit.buildGrandConcourse(4.6, 3.4) },
      { x: 0.2, z: -3.2, obj: this.kit.buildParkingGarage(4.4, 3.4) },
      { x: 7.2, z: -3.2, obj: this.kit.buildSteppedTerraceHall(4.4, 3.0) },
      { x: 13.8, z: -3.2, obj: this.kit.buildTownhouseRow(4.4, 2.8, 3) },
      // Row 3: Industrial & Security Sector
      { x: -13.5, z: 4.2, obj: this.kit.buildRadarCommsHQ(4.2, 3.4, this.spinners) },
      { x: -6.8, z: 4.2, obj: this.kit.buildSiloRefinery(4.4, 3.6) },
      { x: 0.2, z: 4.2, obj: this.kit.buildPyramidBunker(4.0, 3.2) },
      { x: 7.2, z: 4.2, obj: this.kit.buildAtriumBunker(3.8, 2.8) },
      { x: 13.8, z: 4.2, obj: this.kit.buildUrbanPark(4.6, 4.0, 2) },
      // Row 4: Bridges, Security, Vehicles, Street Props & People
      { x: -13.5, z: 11.2, obj: this.kit.buildSkybridge(4.6, 1.8, true) },
      { x: -6.8, z: 11.2, obj: this.kit.buildCheckpointGate(3.0) },
      { x: -1.0, z: 11.2, obj: this.kit.buildTerracedPipes(3.6, 3.2) },
      { x: 3.4, z: 10.6, obj: this.kit.buildFloodlightPylon(warmPylons) },
      { x: 5.8, z: 10.6, obj: this.kit.buildWatchtower() },
      { x: 8.6, z: 10.2, obj: this.kit.buildSpinnerCar(0x5c6d82, 0xf43f5e) },
      { x: 10.8, z: 10.2, obj: this.kit.buildArmoredAPC(true) },
      { x: 13.2, z: 10.2, obj: this.kit.buildCargoHauler() },
      { x: 8.6, z: 12.6, obj: this.kit.buildStreetLamp(warmPylons) },
      { x: 10.2, z: 12.6, obj: this.kit.buildTrafficSignal() },
      { x: 11.6, z: 12.6, obj: this.kit.buildVendingMachine() },
      { x: 13.0, z: 12.6, obj: this.kit.buildPerson({ isAgent: true }) },
      { x: 14.0, z: 12.6, obj: this.kit.buildPerson({ coatHex: 0x5c4738, isAgent: false }) },
    ];
    for (const item of items) {
      item.obj.position.set(item.x, 0, item.z);
      this.root.add(item.obj);
    }

    this.target.set(-1.4, 1.4, -1.4);
    this._setFrustum(29.5);
    if (this.onHudUpdate) {
      this.onHudUpdate({ mode: "gallery", preset: "gallery", label: "28-PIECE CITY KIT GALLERY", seed: this.seed, mood: this.mood });
    }
  }

  _commandSquadAt(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.walkGrounds, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      this.agentDest.set(Math.max(-24, Math.min(24, pt.x)), 0, Math.max(-24, Math.min(24, pt.z)));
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
      this.target.x += (kx * cos + ky * cos) * pan;
      this.target.z += (-kx * cos + ky * cos) * pan;
    }

    const dist = 48;
    this.camera.position.set(this.target.x + dist, this.target.y + dist * 0.82, this.target.z + dist);
    this.camera.lookAt(this.target);

    for (const sp of this.spinners) sp.rotation.y += dt * 4.2;

    if (this.monorailTrain) {
      this.monorailPos += dt * 4.4;
      if (this.monorailPos > 27) this.monorailPos = -27;
      this.monorailTrain.position.x = this.monorailPos;
    }

    for (const v of this.vehicles) {
      v.pos += v.speed * v.dir * dt;
      if (v.pos > 25.5) v.pos = -25.5;
      if (v.pos < -25.5) v.pos = 25.5;
      if (v.axis === "x") {
        v.mesh.position.set(v.pos, 0.02, v.lane);
        v.mesh.rotation.y = v.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        v.mesh.position.set(v.lane, 0.02, v.pos);
        v.mesh.rotation.y = v.dir > 0 ? 0 : Math.PI;
      }
      if (v.mesh.userData.sirenRed) {
        const flash = Math.floor(t * 7) % 2 === 0;
        v.mesh.userData.sirenRed.visible = flash;
        v.mesh.userData.sirenBlue.visible = !flash;
      }
    }

    for (const a of this.agents) {
      const tx = this.agentDest.x + a.ox;
      const tz = this.agentDest.z + a.oz;
      const dx = tx - a.mesh.position.x;
      const dz = tz - a.mesh.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.04) {
        const step = Math.min(d, 2.5 * dt);
        a.mesh.position.x += (dx / d) * step;
        a.mesh.position.z += (dz / d) * step;
        a.mesh.rotation.y = Math.atan2(dx, dz);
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

    for (const c of this.civilians) {
      c.pos += c.speed * c.dir * dt;
      if (c.pos > 24.0) c.dir = -1;
      if (c.pos < -24.0) c.dir = 1;
      const swing = Math.sin(t * 9) * 0.42;
      if (c.mesh.userData.legL) c.mesh.userData.legL.rotation.x = swing;
      if (c.mesh.userData.legR) c.mesh.userData.legR.rotation.x = -swing;
      if (c.mesh.userData.armL) c.mesh.userData.armL.rotation.x = -swing * 0.5;
      if (c.mesh.userData.armR) c.mesh.userData.armR.rotation.x = swing * 0.5;
      if (c.axis === "x") {
        c.mesh.position.set(c.pos, 0, c.fixed);
        c.mesh.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        c.mesh.position.set(c.fixed, 0, c.pos);
        c.mesh.rotation.y = c.dir > 0 ? 0 : Math.PI;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
