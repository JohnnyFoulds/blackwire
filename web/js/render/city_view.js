import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

/**
 * BLACKWIRE — True Isometric Syndicate / Brigador Grade 3D Megacity Renderer (v3)
 *
 * Built for razor-sharp visual clarity, architectural craft, and tactile street life:
 *  - True Isometric OrthographicCamera + PCFSoftShadowMap cast shadows
 *  - High-contrast steel-concrete & glass 3-value architectural shading (zero black mud!)
 *  - 16 spacious 5x5 urban sectors separated by wide 2-tile multi-lane asphalt boulevards,
 *    painted crosswalks, warm streetlamps, illuminated harbour canal & steel arch bridges
 *  - Animated right-lane hover-traffic with headlights & taillights + tiny sidewalk pedestrians
 *  - Visible 4-Agent Syndicate Squad & matte-black armored Strike Sedan racing to Covert Op targets!
 *  - Hand-crafted hero landmarks for all 7 sector archetypes + unmistakable territory clarity
 */

function hash2(x, y, salt = 0) {
  let n = Math.imul(x + 37, 374761393) + Math.imul(y + 17, 668265263) + Math.imul(salt + 1, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/** Crisp concrete & glass brutalist skyscraper facade (clean horizontal mullions, NO static noise). */
function makeFacadeTexture(style = "concrete") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const baseTop = style === "glass" ? "#3b4f6b" : style === "dark" ? "#1e2430" : "#4b5568";
  const baseBot = style === "glass" ? "#26354d" : style === "dark" ? "#131720" : "#353f50";
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, baseTop);
  g.addColorStop(1, baseBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Structural vertical concrete ribs
  ctx.fillStyle = "rgba(15, 23, 38, 0.35)";
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 5, 256);
  }

  // 8 clean floors with recessed dark glass bands & selective warm/cyan lit offices
  const floors = 8;
  const fh = 256 / floors;
  for (let f = 0; f < floors; f++) {
    const y = f * fh;
    // Recessed window trough
    ctx.fillStyle = style === "dark" ? "#0b0e14" : "#182234";
    ctx.fillRect(6, y + 8, 244, 14);
    // Concrete ledge highlight
    ctx.fillStyle = "rgba(203, 213, 225, 0.22)";
    ctx.fillRect(0, y + 2, 256, 3);

    if (style === "dark") {
      if (f === 1 || f === 5) {
        ctx.fillStyle = "rgba(239, 68, 68, 0.7)";
        ctx.fillRect(14, y + 11, 36, 7);
      }
      continue;
    }

    for (let bay = 0; bay < 8; bay++) {
      const r = hash2(bay, f, style === "glass" ? 11 : 5);
      if (r > 0.62) {
        ctx.fillStyle = r > 0.82 ? "#fde68a" : style === "glass" ? "#7dd3fc" : "#f5c26b";
        ctx.fillRect(bay * 32 + 7, y + 10, 20, 9);
      } else if (r > 0.35) {
        ctx.fillStyle = "rgba(96, 145, 196, 0.28)";
        ctx.fillRect(bay * 32 + 7, y + 10, 20, 9);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp Boulevard Asphalt texture with lane markings & crosswalks (the star of 1993 Syndicate!). */
function makeBoulevardTexture(kind = "straight_h") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  // Wet steel-grey asphalt (legible, NOT black!)
  ctx.fillStyle = "#2b3545";
  ctx.fillRect(0, 0, 256, 256);

  // Subtle wet tire-track sheen
  ctx.fillStyle = "rgba(148, 184, 224, 0.06)";
  ctx.fillRect(0, 56, 256, 44);
  ctx.fillRect(0, 156, 256, 44);

  if (kind === "intersection") {
    // Crisp white zebra crosswalks on all 4 sides
    ctx.fillStyle = "rgba(226, 232, 240, 0.75)";
    for (let i = 28; i < 228; i += 28) {
      ctx.fillRect(i, 12, 16, 26);
      ctx.fillRect(i, 218, 16, 26);
      ctx.fillRect(12, i, 26, 16);
      ctx.fillRect(218, i, 26, 16);
    }
    // Subtle corner curb pads
    ctx.fillStyle = "#4b586e";
    ctx.fillRect(0, 0, 14, 14);
    ctx.fillRect(242, 0, 14, 14);
    ctx.fillRect(0, 242, 14, 14);
    ctx.fillRect(242, 242, 14, 14);
  } else {
    if (kind === "straight_v") {
      ctx.translate(128, 128);
      ctx.rotate(Math.PI / 2);
      ctx.translate(-128, -128);
    }
    // Curb strips along top & bottom edges
    ctx.fillStyle = "#475569";
    ctx.fillRect(0, 0, 256, 12);
    ctx.fillRect(0, 244, 256, 12);
    // Double amber center line
    ctx.fillStyle = "rgba(251, 191, 36, 0.8)";
    ctx.fillRect(0, 122, 256, 4);
    ctx.fillRect(0, 130, 256, 4);
    // Dashed white lane dividers
    ctx.fillStyle = "rgba(226, 232, 240, 0.48)";
    for (let x = 16; x < 256; x += 44) {
      ctx.fillRect(x, 66, 24, 3);
      ctx.fillRect(x, 187, 24, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp Paved Sector Plaza texture (tiled concrete deck + central emblem circle). */
function makePlazaTexture(accentHex = "#64748b", isOwned = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  // Clean architectural sidewalk concrete
  ctx.fillStyle = "#3b475c";
  ctx.fillRect(0, 0, 256, 256);

  // Subtle paving slab grid
  ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  // Inner courtyard plaza pad with Syndicate color inlay
  ctx.fillStyle = "#2d3748";
  ctx.fillRect(36, 36, 184, 184);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = isOwned ? 6 : 3;
  ctx.strokeRect(36, 36, 184, 184);

  // Subtle radial glow in the center plaza
  const rad = ctx.createRadialGradient(128, 128, 8, 128, 128, 92);
  rad.addColorStop(0, isOwned ? accentHex + "55" : "rgba(148, 163, 184, 0.14)");
  rad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = rad;
  ctx.fillRect(36, 36, 184, 184);

  // Outer concrete sidewalk bevel
  ctx.strokeStyle = "rgba(226, 232, 240, 0.25)";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp cyberpunk holographic billboard texture. */
function makeBillboardTexture(accentHex, text = "MERIDIAN") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0b1324";
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = accentHex;
  ctx.font = "bold 36px monospace";
  ctx.textAlign = "center";
  ctx.fillText(text, 128, 62);
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(42, 82, 172, 10);
  ctx.fillStyle = accentHex;
  ctx.fillRect(72, 100, 112, 6);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Animated reflective midnight-teal harbour & canal water shader. */
function createHarbourWater(width, height) {
  const geo = new THREE.PlaneGeometry(width + 44, height + 44, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const uniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color(0x0b2239) },
    uMid: { value: new THREE.Color(0x133859) },
    uHighlight: { value: new THREE.Color(0x38bdf8) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uMid;
      uniform vec3 uHighlight;
      varying vec3 vWorld;

      void main() {
        vec2 p = vWorld.xz;
        float w1 = sin(p.x * 1.1 + uTime * 0.9 + sin(p.y * 0.6)) * 0.5 + 0.5;
        float w2 = cos(p.y * 1.3 - uTime * 0.7 + cos(p.x * 0.5)) * 0.5 + 0.5;
        float spec = pow(w1 * w2, 2.2);
        vec3 col = mix(uDeep, uMid, w1 * 0.65 + w2 * 0.35);
        col += uHighlight * spec * 0.34;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(width / 2, -0.18, height / 2);
  return { mesh, uniforms };
}

export class CityView {
  constructor(container, labelLayer, onSelectDistrict) {
    this.container = container;
    this.labelLayer = labelLayer;
    this.onSelectDistrict = onSelectDistrict;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a192b);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.aspect = w / h;

    // TRUE ISOMETRIC ORTHOGRAPHIC CAMERA (crisp 1:2 Syndicate / Brigador look!)
    this.frustum = 22;
    this.minFrustum = 10;
    this.maxFrustum = 34;
    this.camera = new THREE.OrthographicCamera(
      (-this.frustum * this.aspect) / 2,
      (this.frustum * this.aspect) / 2,
      this.frustum / 2,
      -this.frustum / 2,
      -60,
      140
    );

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    // Subtle crisp bloom ONLY on bright neon signs/headlights/conduits
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.36, 0.28, 0.78);
    this.composer.addPass(this.bloom);

    // High-contrast 3-value isometric lighting WITH real cast shadows!
    this.scene.add(new THREE.HemisphereLight(0x9ec5e8, 0x1e293b, 0.95));

    const sunKey = new THREE.DirectionalLight(0xdbeafe, 1.55);
    sunKey.position.set(-18, 36, 12);
    sunKey.castShadow = true;
    sunKey.shadow.mapSize.set(2048, 2048);
    sunKey.shadow.camera.left = -28;
    sunKey.shadow.camera.right = 28;
    sunKey.shadow.camera.top = 28;
    sunKey.shadow.camera.bottom = -28;
    sunKey.shadow.camera.near = 2;
    sunKey.shadow.camera.far = 90;
    sunKey.shadow.bias = -0.0008;
    this.scene.add(sunKey);
    this.sunKey = sunKey;

    const warmRim = new THREE.DirectionalLight(0xffb366, 0.72);
    warmRim.position.set(26, 18, -22);
    this.scene.add(warmRim);

    // Shared crisp textures
    this.texConcrete = makeFacadeTexture("concrete");
    this.texGlass = makeFacadeTexture("glass");
    this.texDark = makeFacadeTexture("dark");
    this.texRoadH = makeBoulevardTexture("straight_h");
    this.texRoadV = makeBoulevardTexture("straight_v");
    this.texRoadX = makeBoulevardTexture("intersection");
    this.plazaTexCache = new Map();
    this.billboardTexCache = new Map();

    // Camera pan state
    this.target = new THREE.Vector3(16.5, 0, 14.5);
    this.keys = new Set();
    this.dragging = false;
    this.dragStart = { x: 0, y: 0 };
    this.dragMoved = false;

    this.mapData = null;
    this.state = null;
    this.selectedId = null;
    this.lens = "syndicate";

    this.worldGroup = new THREE.Group();
    this.sectorGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.scene.add(this.worldGroup, this.sectorGroup, this.fxGroup);

    this.waterUniforms = null;
    this.sectorPickMeshes = [];
    this.roadVehicles = [];
    this.vehicleMesh = null;
    this.headlightMesh = null;
    this.taillightMesh = null;
    this.pedestrians = [];
    this.pedMesh = null;
    this.orbitalRing = null;
    this.targetRings = [];
    this.selectionFrame = null;
    this.activeFX = [];
    this.districtLabels = new Map();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.clock = new THREE.Clock();

    this._bindEvents();
    this._animate();
  }

  _bindEvents() {
    const dom = this.renderer.domElement;
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("keydown", (e) => {
      if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      this.keys.add(e.key.toLowerCase());
      if (e.key === "+" || e.key === "=") this._setFrustum(this.frustum - 2.2);
      if (e.key === "-" || e.key === "_") this._setFrustum(this.frustum + 2.2);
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
      const scale = this.frustum * 0.0018;
      const cos = Math.SQRT1_2;
      this.target.x -= (dx * cos + dy * cos * 1.45) * scale;
      this.target.z -= (-dx * cos + dy * cos * 1.45) * scale;
      this._clampTarget();
    });
    window.addEventListener("pointerup", (e) => {
      if (this.dragging && !this.dragMoved && e.target === dom) {
        this._pickAt(e.clientX, e.clientY);
      }
      this.dragging = false;
    });
    dom.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this._setFrustum(this.frustum + Math.sign(e.deltaY) * 1.8);
      },
      { passive: false }
    );
  }

  _setFrustum(val) {
    this.frustum = Math.max(this.minFrustum, Math.min(this.maxFrustum, val));
    this.camera.left = (-this.frustum * this.aspect) / 2;
    this.camera.right = (this.frustum * this.aspect) / 2;
    this.camera.top = this.frustum / 2;
    this.camera.bottom = -this.frustum / 2;
    this.camera.updateProjectionMatrix();
  }

  _clampTarget() {
    if (!this.mapData) return;
    this.target.x = Math.max(4, Math.min(this.mapData.width - 2, this.target.x));
    this.target.z = Math.max(4, Math.min(this.mapData.height - 2, this.target.z));
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.aspect = w / h;
    this._setFrustum(this.frustum);
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  focusDistrict(districtId, blendCenter = false) {
    if (!this.state || !this.mapData) return;
    if (blendCenter) {
      // Frame all 16 sectors cleanly in the open viewport left of the War-Room Terminal
      this.target.set(this.mapData.width * 0.61, 0, this.mapData.height * 0.44);
      this._setFrustum(27.0);
    } else {
      const d = this.state.districts.find((item) => item.id === districtId);
      if (d) this.target.set(d.x + 2.2, 0, d.y - 1.2);
    }
    this._clampTarget();
  }

  setLens(lens) {
    this.lens = lens;
    if (this.state) this._rebuildSectors();
  }

  setSelected(districtId) {
    this.selectedId = districtId;
    if (this.selectionFrame && this.state) {
      const d = this.state.districts.find((item) => item.id === districtId);
      if (d) {
        this.selectionFrame.visible = true;
        this.selectionFrame.position.set(d.x, 0.36, d.y);
      } else {
        this.selectionFrame.visible = false;
      }
    }
    this._updateLabelHighlight();
  }

  initMap(mapData, state) {
    this.mapData = mapData;
    this.state = state;
    this._clearGroup(this.worldGroup);
    this._clearGroup(this.sectorGroup);
    this._clearGroup(this.fxGroup);
    this.labelLayer.innerHTML = "";
    this.districtLabels.clear();

    const { width, height, sectorSize = 5, roadWidth = 2 } = mapData;
    const pad = 2;
    const step = sectorSize + roadWidth; // 7

    // Update shadow camera to center on Meridian
    this.sunKey.target.position.set(width / 2, 0, height / 2);
    this.scene.add(this.sunKey.target);
    this.sunKey.position.set(width / 2 - 20, 38, height / 2 + 14);

    // 1. Reflective Animated Harbour & Canal Water
    const water = createHarbourWater(width, height);
    this.waterUniforms = water.uniforms;
    this.worldGroup.add(water.mesh);

    // 2. Concrete Seawall Sub-Deck (two islands separated by the central canal!)
    const canalX0 = pad + 2 * sectorSize + 1 * roadWidth; // 14
    const seawallMat = new THREE.MeshStandardMaterial({ color: 0x3b4659, roughness: 0.75, metalness: 0.15 });
    const leftW = canalX0 - pad;
    const rightX0 = canalX0 + roadWidth;
    const rightW = width - pad - rightX0;
    const deckH = height - pad * 2;

    const leftDeck = new THREE.Mesh(new THREE.BoxGeometry(leftW + 0.5, 0.42, deckH + 0.5), seawallMat);
    leftDeck.position.set(pad + leftW / 2 - 0.5, -0.02, pad + deckH / 2 - 0.5);
    leftDeck.receiveShadow = true;
    this.worldGroup.add(leftDeck);

    const rightDeck = new THREE.Mesh(new THREE.BoxGeometry(rightW + 0.5, 0.42, deckH + 0.5), seawallMat);
    rightDeck.position.set(rightX0 + rightW / 2 - 0.5, -0.02, pad + deckH / 2 - 0.5);
    rightDeck.receiveShadow = true;
    this.worldGroup.add(rightDeck);

    // 3. WIDE SYNDICATE ASPHALT BOULEVARDS, INTERSECTIONS & CANAL BRIDGES!
    const roadHMat = new THREE.MeshStandardMaterial({ map: this.texRoadH, roughness: 0.45, metalness: 0.25 });
    const roadVMat = new THREE.MeshStandardMaterial({ map: this.texRoadV, roughness: 0.45, metalness: 0.25 });
    const roadXMat = new THREE.MeshStandardMaterial({ map: this.texRoadX, roughness: 0.45, metalness: 0.25 });
    const bridgeSteel = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.7 });
    const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

    const roadRows = [pad + 5, pad + 12, pad + 19]; // 3 horizontal avenues
    const roadCols = [pad + 5, pad + 19];           // 2 vertical avenues (col 12 is the canal!)

    // Horizontal boulevards (including sleek steel bridges crossing the central canal!)
    for (const ry of roadRows) {
      for (let rx = pad; rx < width - pad; rx += 2) {
        const isInter = roadCols.includes(rx);
        const isBridge = rx === canalX0;
        const plane = new THREE.Mesh(
          new THREE.PlaneGeometry(2.02, 2.02),
          isInter ? roadXMat : roadHMat
        );
        plane.rotation.x = -Math.PI / 2;
        plane.position.set(rx + 0.5, isBridge ? 0.24 : 0.20, ry + 0.5);
        plane.receiveShadow = true;
        this.worldGroup.add(plane);

        if (isBridge) {
          // Steel bridge deck + glowing blue side trusses over the canal
          const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 2.2), bridgeSteel);
          deck.position.set(rx + 0.5, 0.15, ry + 0.5);
          deck.castShadow = true;
          this.worldGroup.add(deck);
          for (const side of [-1.05, 1.05]) {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.26, 0.12), bridgeSteel);
            rail.position.set(rx + 0.5, 0.36, ry + 0.5 + side);
            this.worldGroup.add(rail);
            const strip = new THREE.Mesh(
              new THREE.BoxGeometry(2.2, 0.05, 0.14),
              new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
            );
            strip.position.set(rx + 0.5, 0.50, ry + 0.5 + side);
            this.worldGroup.add(strip);
          }
        }
      }
    }

    // Vertical boulevards
    for (const rx of roadCols) {
      for (let ry = pad; ry < height - pad; ry += 2) {
        if (roadRows.includes(ry)) continue;
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.02, 2.02), roadVMat);
        plane.rotation.x = -Math.PI / 2;
        plane.position.set(rx + 0.5, 0.20, ry + 0.5);
        plane.receiveShadow = true;
        this.worldGroup.add(plane);
      }
    }

    // Warm Syndicate streetlamps along intersections
    for (const ry of roadRows) {
      for (const rx of [...roadCols, canalX0]) {
        for (const [ox, oz] of [[-0.55, -0.55], [1.55, 1.55]]) {
          const pole = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.06), lampPoleMat);
          pole.position.set(rx + ox, 0.62, ry + oz);
          this.worldGroup.add(pole);
          const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), lampGlowMat);
          bulb.position.set(rx + ox, 1.06, ry + oz);
          this.worldGroup.add(bulb);
        }
      }
    }

    // 4. LIVING RIGHT-LANE BOULEVARD TRAFFIC (Syndicate cars with white headlights & red taillights!)
    this.roadVehicles = [];
    for (const ry of roadRows) {
      for (let k = 0; k < 5; k++) {
        const dir = k % 2 === 0 ? 1 : -1;
        this.roadVehicles.push({
          axis: "x",
          fixed: ry + (dir > 0 ? 0.92 : 0.08),
          pos: pad + Math.random() * (width - pad * 2 - 2),
          min: pad - 0.5,
          max: width - pad - 0.5,
          dir,
          speed: 2.2 + Math.random() * 1.8,
          isCab: Math.random() > 0.65,
        });
      }
    }
    for (const rx of roadCols) {
      for (let k = 0; k < 4; k++) {
        const dir = k % 2 === 0 ? 1 : -1;
        this.roadVehicles.push({
          axis: "z",
          fixed: rx + (dir > 0 ? 0.08 : 0.92),
          pos: pad + Math.random() * (height - pad * 2 - 2),
          min: pad - 0.5,
          max: height - pad - 0.5,
          dir,
          speed: 2.0 + Math.random() * 1.6,
          isCab: Math.random() > 0.7,
        });
      }
    }

    const vCount = this.roadVehicles.length;
    this.vehicleMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.26, 0.14, 0.54),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.7 }),
      vCount
    );
    this.vehicleMesh.castShadow = true;
    this.roadVehicles.forEach((v, i) => {
      this.vehicleMesh.setColorAt(i, new THREE.Color(v.isCab ? 0xf59e0b : i % 3 === 0 ? 0x1e293b : 0x64748b));
    });
    if (this.vehicleMesh.instanceColor) this.vehicleMesh.instanceColor.needsUpdate = true;
    this.worldGroup.add(this.vehicleMesh);

    this.headlightMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.24, 0.07, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
      vCount
    );
    this.taillightMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.24, 0.07, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
      vCount
    );
    this.worldGroup.add(this.headlightMesh, this.taillightMesh);

    // 5. TINY ANIMATED SIDEWALK PEDESTRIANS around sector perimeters
    this.pedestrians = [];
    for (const d of state.districts) {
      for (let k = 0; k < 4; k++) {
        this.pedestrians.push({
          cx: d.x,
          cz: d.y,
          phase: Math.random() * 4,
          speed: 0.25 + Math.random() * 0.25,
          dir: k % 2 === 0 ? 1 : -1,
        });
      }
    }
    this.pedMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.08, 0.22, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xcbd5e1 }),
      this.pedestrians.length
    );
    this.worldGroup.add(this.pedMesh);

    // 6. Crisp Glowing Selection Frame (wraps entire 5x5 sector cleanly!)
    const selGroup = new THREE.Group();
    const selMat = new THREE.MeshBasicMaterial({ color: 0x38f2ff });
    for (const [ox, oz, sx, sz] of [
      [0, -2.56, 5.2, 0.12],
      [0, 2.56, 5.2, 0.12],
      [-2.56, 0, 0.12, 5.2],
      [2.56, 0, 0.12, 5.2],
    ]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.14, sz), selMat);
      bar.position.set(ox, 0.12, oz);
      selGroup.add(bar);
    }
    selGroup.visible = false;
    this.selectionFrame = selGroup;
    this.worldGroup.add(selGroup);

    // 7. Clean Floating Sector Tactical Plates (16 spacious sectors = ZERO clutter!)
    for (const d of state.districts) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "map-label";
      el.dataset.id = String(d.id);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (this.onSelectDistrict) this.onSelectDistrict(d.id);
      });
      this.labelLayer.appendChild(el);
      this.districtLabels.set(d.id, el);
    }

    this.updateState(state);
    this.focusDistrict(state.districts[0].id, true);
  }

  updateState(state) {
    this.state = state;
    if (!this.mapData) return;
    this._rebuildSectors();
    this._updateLabels();
    if (state.visuals && state.visuals.length) {
      this.playVisuals(state.visuals);
    }
  }

  _syndicateHex(ownerId) {
    if (ownerId < 0) return "#94a3b8";
    const syn = this.state.syndicates[ownerId];
    return syn ? syn.colour : "#94a3b8";
  }

  _getPlazaTex(hex, isOwned) {
    const key = `${hex}_${isOwned}`;
    if (!this.plazaTexCache.has(key)) {
      this.plazaTexCache.set(key, makePlazaTexture(hex, isOwned));
    }
    return this.plazaTexCache.get(key);
  }

  _getBillboardTex(hex, label) {
    const key = `${hex}_${label}`;
    if (!this.billboardTexCache.has(key)) {
      this.billboardTexCache.set(key, makeBillboardTexture(hex, label));
    }
    return this.billboardTexCache.get(key);
  }

  _rebuildSectors() {
    this._clearGroup(this.sectorGroup);
    this.sectorPickMeshes = [];
    this.targetRings = [];
    this.orbitalRing = null;

    const p = this.state.syndicates[0];
    const hasOps = p && p.opsUsed < p.opsMax;
    const firstOwn = this.state.districts.find((d) => d.owner === 0);

    for (const d of this.state.districts) {
      const g = new THREE.Group();
      g.position.set(d.x, 0.22, d.y);

      const isOwned = d.owner >= 0;
      const isBlackout = d.blackoutTurns > 0;
      const hex = isBlackout ? "#ef4444" : this._syndicateHex(d.owner);
      const col = new THREE.Color(hex);

      // Lens tint override for Sector Deck
      let plazaHex = hex;
      if (this.lens === "unrest") {
        plazaHex = d.stability < 0 ? "#ef4444" : d.stability < 2.5 ? "#f59e0b" : "#10b981";
      } else if (this.lens === "smog") {
        plazaHex = d.smog > 2.2 ? "#f59e0b" : d.smog > 1.2 ? "#ca8a04" : "#38bdf8";
      } else if (this.lens === "persuasion") {
        const idx = d.y * this.mapData.width + d.x;
        const dom = this.state.dominantGrid[idx];
        plazaHex = dom >= 0 ? this._syndicateHex(dom) : "#475569";
      }

      // 1. Spacious 5x5 Concrete Sector Plinth (clickable pick target!)
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(4.92, 0.24, 4.92),
        new THREE.MeshStandardMaterial({
          map: this._getPlazaTex(plazaHex, isOwned || this.lens !== "syndicate"),
          roughness: 0.55,
          metalness: 0.18,
        })
      );
      plinth.position.y = 0.08;
      plinth.receiveShadow = true;
      plinth.userData.districtId = d.id;
      g.add(plinth);
      this.sectorPickMeshes.push(plinth);

      // 2. Unmistakable Glowing Ownership Curb Rim around owned sectors
      if (isOwned || isBlackout || this.lens !== "syndicate") {
        const rimCol = new THREE.Color(plazaHex);
        const rimMat = new THREE.MeshBasicMaterial({ color: rimCol });
        for (const [ox, oz, sx, sz] of [
          [0, -2.44, 4.92, 0.09],
          [0, 2.44, 4.92, 0.09],
          [-2.44, 0, 0.09, 4.92],
          [2.44, 0, 0.09, 4.92],
        ]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.08, sz), rimMat);
          bar.position.set(ox, 0.22, oz);
          g.add(bar);
        }
      }

      // 3. Tactical Reachable Target Corner Brackets (shows player immediately which wards they can strike!)
      if (d.owner !== 0 && hasOps && d.ops?.takeover?.reachable) {
        const bracketMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 });
        const bGroup = new THREE.Group();
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.09, 0.11), bracketMat);
          b1.position.set(sx * 2.15, 0.26, sz * 2.48);
          const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.65), bracketMat);
          b2.position.set(sx * 2.48, 0.26, sz * 2.15);
          bGroup.add(b1, b2);
        }
        g.add(bGroup);
        this.targetRings.push(bGroup);
      }

      // 4. Clean Corner Low/Mid-Rise Perimeter Buildings (leaving the central plaza wide open!)
      const facadeMat = new THREE.MeshStandardMaterial({
        map: isBlackout ? this.texDark : this.texConcrete,
        roughness: 0.5,
        metalness: 0.3,
      });
      const glassMat = new THREE.MeshStandardMaterial({
        map: isBlackout ? this.texDark : this.texGlass,
        roughness: 0.22,
        metalness: 0.65,
      });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x56647a, roughness: 0.72, metalness: 0.18 });
      const neonMat = new THREE.MeshBasicMaterial({ color: col });

      const eraH = d.owner >= 0 ? this.state.syndicates[d.owner].era * 0.25 : 0;
      const bldH = d.buildings.length * 0.14;
      const corners = [
        [-1.65, -1.65, 1.15, 1.15],
        [1.65, -1.65, 1.10, 1.15],
        [-1.65, 1.65, 1.15, 1.05],
        [1.65, 1.65, 1.05, 1.05],
      ];
      corners.forEach(([cx, cz, cw, cd], k) => {
        // Keep front-right corner open on some sectors for sightlines into the plaza!
        if (k === 3 && hash2(d.id, k, 9) > 0.35) return;
        const h = (0.75 + hash2(d.id, k, 3) * 0.95 + eraH + bldH) * (d.archetype === "docks" ? 0.6 : 1.0);
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(cw, h, cd),
          k % 2 === 0 ? facadeMat : glassMat
        );
        body.position.set(cx, 0.20 + h * 0.5, cz);
        body.castShadow = true;
        body.receiveShadow = true;
        g.add(body);

        // Crisp light-grey architectural roof slab + rooftop HVAC unit
        const roof = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.04, 0.06, cd + 0.04), roofMat);
        roof.position.set(cx, 0.20 + h + 0.03, cz);
        roof.receiveShadow = true;
        g.add(roof);

        if (hash2(d.id, k, 21) > 0.4) {
          const ac = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.34, 0.16, cd * 0.34), roofMat);
          ac.position.set(cx - 0.15, 0.20 + h + 0.12, cz - 0.12);
          ac.castShadow = true;
          g.add(ac);
        }
      });

      // 5. BESPOKE HERO LANDMARK in the Open Central Plaza!
      this._addHeroLandmark(g, d, glassMat, facadeMat, roofMat, neonMat, hex, isBlackout);

      // 6. YOUR 4-AGENT SYNDICATE SQUAD + ARMORED BLACK SEDAN stationed at your HQ!
      if (firstOwn && d.id === firstOwn.id) {
        const car = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.22, 0.84),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.9 })
        );
        car.position.set(1.55, 0.32, 1.55);
        car.castShadow = true;
        g.add(car);
        const carGlow = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.10), neonMat);
        carGlow.position.set(1.55, 0.34, 1.98);
        g.add(carGlow);

        // 4 tiny trench-coated agents in formation!
        const coatMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
        for (let a = 0; a < 4; a++) {
          const ax = 0.85 + (a % 2) * 0.28;
          const az = 1.45 + Math.floor(a / 2) * 0.28;
          const ag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.14), coatMat);
          ag.position.set(ax, 0.38, az);
          ag.castShadow = true;
          g.add(ag);
          const visor = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.08), neonMat);
          visor.position.set(ax, 0.52, az + 0.05);
          g.add(visor);
        }
      }

      this.sectorGroup.add(g);
    }
  }

  _addHeroLandmark(g, d, glassMat, facadeMat, roofMat, neonMat, hex, isBlackout) {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.72 });

    if (d.archetype === "orbital") {
      // MASSIVE TYRELL-CORP STEPPED ORBITAL ZIGGURAT + SKY-HOOK TETHER
      const tiers = [
        [2.3, 0.95, 0.68],
        [1.75, 1.25, 1.78],
        [1.15, 1.45, 3.12],
        [0.58, 1.20, 4.45],
      ];
      for (const [w, h, y] of tiers) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), glassMat);
        t.position.y = y;
        t.castShadow = true;
        t.receiveShadow = true;
        g.add(t);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.07, w + 0.06), neonMat);
        rim.position.y = y + h * 0.5;
        g.add(rim);
      }
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.055, 10, 40), neonMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 5.1;
      g.add(halo);
      this.orbitalRing = halo;

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.14, 16, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
      );
      beam.position.y = 13.0;
      g.add(beam);
    } else if (d.archetype === "financial") {
      // TWIN ART-DECO GLASS TOWERS WITH ROOFTOP HELIPAD & GOLD/NEON FINS
      for (const [ox, oz, w, h] of [[-0.52, -0.32, 0.92, 3.1], [0.55, 0.35, 0.84, 2.35]]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), glassMat);
        b.position.set(ox, 0.2 + h * 0.5, oz);
        b.castShadow = true;
        b.receiveShadow = true;
        g.add(b);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.08, w + 0.04), roofMat);
        cap.position.set(ox, 0.2 + h + 0.04, oz);
        g.add(cap);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.3, w + 0.08), neonMat);
        fin.position.set(ox, 0.2 + h * 0.5 + 0.15, oz);
        g.add(fin);
      }
    } else if (d.archetype === "media") {
      // NEON MEDIA PLAZA + TWO LARGE GLOWING CYBERPUNK BILLBOARDS + BROADCAST MAST
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.35, 1.65), facadeMat);
      base.position.y = 0.88;
      base.castShadow = true;
      base.receiveShadow = true;
      g.add(base);
      const bbTex = this._getBillboardTex(hex, d.name.split(" ")[0].toUpperCase());
      const bbMat = new THREE.MeshBasicMaterial({ map: bbTex, side: THREE.DoubleSide });
      const b1 = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.88), bbMat);
      b1.position.set(0, 2.02, 0.86);
      g.add(b1);
      const b2 = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.88), bbMat);
      b2.rotation.y = Math.PI / 2;
      b2.position.set(0.86, 2.02, 0);
      g.add(b2);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 1.8, 8), steelMat);
      mast.position.y = 2.65;
      g.add(mast);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), neonMat);
      beacon.position.y = 3.58;
      g.add(beacon);
    } else if (d.archetype === "tech") {
      // SLEEK CURVED RESEARCH DOME + HEXAGONAL LAB TOWER
      const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 1.75, 6), glassMat);
      lab.position.y = 1.08;
      lab.castShadow = true;
      lab.receiveShadow = true;
      g.add(lab);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.82, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: hex, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.5 })
      );
      dome.position.y = 1.95;
      dome.castShadow = true;
      g.add(dome);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.06, 8, 24), neonMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.45;
      g.add(ring);
    } else if (d.archetype === "foundry") {
      // HEAVY BRUTALIST REFINERY + TWIN SMOKESTACKS + ORANGE FURNACE BAY
      const hall = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 1.45), steelMat);
      hall.position.y = 0.78;
      hall.castShadow = true;
      hall.receiveShadow = true;
      g.add(hall);
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.35, 1.52),
        new THREE.MeshBasicMaterial({ color: isBlackout ? 0x450a0a : 0xf97316 })
      );
      glow.position.y = 0.68;
      g.add(glow);
      for (const ox of [-0.55, 0.55]) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.75, 12), steelMat);
        stack.position.set(ox, 1.58, -0.35);
        stack.castShadow = true;
        g.add(stack);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), neonMat);
        cap.position.set(ox, 2.98, -0.35);
        g.add(cap);
      }
    } else if (d.archetype === "power") {
      // TWIN HYPERBOLIC COOLING TOWERS + GLOWING FUSION COIL
      const towerMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65, metalness: 0.25 });
      for (const ox of [-0.68, 0.68]) {
        const ct = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.65, 1.85, 16), towerMat);
        ct.position.set(ox, 1.12, 0.15);
        ct.castShadow = true;
        g.add(ct);
      }
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 2.15, 12),
        new THREE.MeshBasicMaterial({ color: isBlackout ? 0x7f1d1d : 0xfacc15 })
      );
      core.position.set(0, 1.28, -0.35);
      g.add(core);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 24), neonMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 2.0, -0.35);
      g.add(ring);
    } else if (d.archetype === "docks") {
      // AUTOMATED CONTAINER YARD + BRIGHT ORANGE GANTRY CRANE + COLORED CONTAINERS
      const craneMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4, metalness: 0.6 });
      for (const ox of [-0.62, 0.62]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.25, 0.16), craneMat);
        leg.position.set(ox, 1.32, -0.2);
        leg.castShadow = true;
        g.add(leg);
      }
      const boom = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.18, 0.26), craneMat);
      boom.position.set(0.15, 2.42, -0.2);
      boom.castShadow = true;
      g.add(boom);
      const light = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.28), neonMat);
      light.position.set(0, 2.55, -0.2);
      g.add(light);

      // Stacked shipping containers (vivid teal, crimson, amber!)
      const cCols = [0x0ea5e9, 0xf43f5e, 0xf59e0b, 0x10b981];
      for (let i = 0; i < 4; i++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.32, 0.92),
          new THREE.MeshStandardMaterial({ color: cCols[i], roughness: 0.55 })
        );
        box.position.set(-0.65 + (i % 2) * 0.58, 0.36 + Math.floor(i / 2) * 0.34, 0.55);
        box.castShadow = true;
        g.add(box);
      }
    }

    // Security Firewall Perimeter Ring
    if (d.buildings.includes("security_grid") || d.hardenedTurns > 0) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.52, 1.66, 32),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.24;
      g.add(ring);
    }
  }

  playVisuals(visuals) {
    for (const v of visuals) {
      const col = new THREE.Color(v.color || "#22d3ee");

      // Animated Black Syndicate Strike Car racing from source to target!
      if (v.fromX !== undefined && (v.fromX !== v.x || v.fromY !== v.y)) {
        const start = new THREE.Vector3(v.fromX, 0.42, v.fromY);
        const end = new THREE.Vector3(v.x, 0.42, v.y);
        const car = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.22, 0.95),
          new THREE.MeshBasicMaterial({ color: col })
        );
        car.position.copy(start);
        car.lookAt(end);
        this.fxGroup.add(car);
        this.activeFX.push({ mesh: car, type: "strike_car", start, end, age: 0, life: 1.1 });

        const pts = new THREE.QuadraticBezierCurve3(
          start.clone().setY(1.8),
          start.clone().lerp(end, 0.5).setY(4.2),
          end.clone().setY(1.8)
        ).getPoints(28);
        const arc = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.95 })
        );
        this.fxGroup.add(arc);
        this.activeFX.push({ mesh: arc, type: "arc", age: 0, life: 1.8 });
      }

      // Shockwave ring & takeover beacon on target sector
      const ringGeo = new THREE.RingGeometry(0.45, 0.85, 36);
      ringGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: v.kind === "sabotage" ? 0x60a5fa : v.kind === "persuade" ? 0xe879f9 : col,
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
        })
      );
      ring.position.set(v.x, 0.52, v.y);
      this.fxGroup.add(ring);
      this.activeFX.push({ mesh: ring, type: "ring", age: 0, life: 1.9 });
    }
  }

  _updateLabels() {
    if (!this.state) return;
    const firstOwn = this.state.districts.find((d) => d.owner === 0);
    for (const d of this.state.districts) {
      const el = this.districtLabels.get(d.id);
      if (!el) continue;
      const ownerCol = d.owner >= 0 ? this.state.syndicates[d.owner].colour : "#94a3b8";
      const isHQ = firstOwn && d.id === firstOwn.id;
      const tag = d.archetype === "orbital" ? "SPIRE" : d.archetype.toUpperCase();
      const flags = [];
      if (isHQ) flags.push("HQ");
      if (d.blackoutTurns > 0) flags.push("⚡");
      if (d.stability < 0) flags.push("🔥");
      el.style.setProperty("--dot", ownerCol);
      el.classList.toggle("is-own", d.owner === 0);
      el.innerHTML = `
        <span class="map-label__dot"></span>
        <span class="map-label__name">${d.name}</span>
        <span class="map-label__tag">${tag}</span>
        <span class="map-label__garr">🛡${d.garrison}${flags.length ? " " + flags.join("") : ""}</span>`;
    }
    this._updateLabelHighlight();
  }

  _updateLabelHighlight() {
    for (const [id, el] of this.districtLabels.entries()) {
      el.classList.toggle("is-selected", id === this.selectedId);
    }
  }

  _pickAt(clientX, clientY) {
    if (!this.sectorPickMeshes.length || !this.state) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.sectorPickMeshes, false);
    if (hits.length > 0 && hits[0].object.userData.districtId !== undefined) {
      if (this.onSelectDistrict) this.onSelectDistrict(hits[0].object.userData.districtId);
    }
  }

  _clearGroup(group) {
    while (group.children.length) {
      const child = group.children.pop();
      child.traverse?.((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;

    if (this.waterUniforms) this.waterUniforms.uTime.value = t;

    // Keyboard pan
    const panSpeed = this.frustum * 0.6 * dt;
    const cos = Math.SQRT1_2;
    let kx = 0;
    let ky = 0;
    if (this.keys.has("a") || this.keys.has("arrowleft")) kx -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) kx += 1;
    if (this.keys.has("w") || this.keys.has("arrowup")) ky -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) ky += 1;
    if (kx || ky) {
      this.target.x += (kx * cos + ky * cos) * panSpeed;
      this.target.z += (-kx * cos + ky * cos) * panSpeed;
      this._clampTarget();
    }

    // True Isometric Orthographic Rig (classic 1:2 elevation angle!)
    const dist = 36;
    this.camera.position.set(this.target.x + dist, this.target.y + dist * 0.85, this.target.z + dist);
    this.camera.lookAt(this.target);

    // Animate Syndicate Boulevard Traffic + Headlights + Taillights!
    if (this.vehicleMesh && this.roadVehicles.length) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < this.roadVehicles.length; i++) {
        const v = this.roadVehicles[i];
        v.pos += v.speed * v.dir * dt;
        if (v.pos > v.max) v.pos = v.min;
        if (v.pos < v.min) v.pos = v.max;

        const vx = v.axis === "x" ? v.pos : v.fixed;
        const vz = v.axis === "z" ? v.pos : v.fixed;
        const yaw = v.axis === "x" ? (v.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (v.dir > 0 ? 0 : Math.PI);

        dummy.position.set(vx, 0.28, vz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        this.vehicleMesh.setMatrixAt(i, dummy.matrix);

        // Front headlights
        const fx = v.axis === "x" ? vx + 0.28 * v.dir : vx;
        const fz = v.axis === "z" ? vz + 0.28 * v.dir : vz;
        dummy.position.set(fx, 0.28, fz);
        dummy.updateMatrix();
        this.headlightMesh.setMatrixAt(i, dummy.matrix);

        // Rear red brake/taillights
        const rx = v.axis === "x" ? vx - 0.28 * v.dir : vx;
        const rz = v.axis === "z" ? vz - 0.28 * v.dir : vz;
        dummy.position.set(rx, 0.28, rz);
        dummy.updateMatrix();
        this.taillightMesh.setMatrixAt(i, dummy.matrix);
      }
      this.vehicleMesh.instanceMatrix.needsUpdate = true;
      this.headlightMesh.instanceMatrix.needsUpdate = true;
      this.taillightMesh.instanceMatrix.needsUpdate = true;
    }

    // Animate tiny sidewalk pedestrians walking along sector curbs
    if (this.pedMesh && this.pedestrians.length) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < this.pedestrians.length; i++) {
        const p = this.pedestrians[i];
        p.phase = (p.phase + p.speed * dt * p.dir + 4) % 4;
        const seg = Math.floor(p.phase);
        const f = p.phase - seg;
        const r = 2.30;
        let ox = 0;
        let oz = 0;
        if (seg === 0) { ox = -r + f * 2 * r; oz = -r; }
        else if (seg === 1) { ox = r; oz = -r + f * 2 * r; }
        else if (seg === 2) { ox = r - f * 2 * r; oz = r; }
        else { ox = -r; oz = r - f * 2 * r; }
        dummy.position.set(p.cx + ox, 0.44, p.cz + oz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        this.pedMesh.setMatrixAt(i, dummy.matrix);
      }
      this.pedMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.orbitalRing) {
      this.orbitalRing.rotation.z = t * 0.45;
    }

    // Gently pulse reachable target brackets so player sees valid strikes instantly
    const pulseOp = 0.45 + Math.sin(t * 4.0) * 0.35;
    for (const grp of this.targetRings) {
      grp.children.forEach((m) => { m.material.opacity = pulseOp; });
    }

    // Active Covert Op FX
    for (let i = this.activeFX.length - 1; i >= 0; i--) {
      const fx = this.activeFX[i];
      fx.age += dt;
      const p = fx.age / fx.life;
      if (p >= 1) {
        this.fxGroup.remove(fx.mesh);
        fx.mesh.geometry.dispose();
        fx.mesh.material.dispose();
        this.activeFX.splice(i, 1);
        continue;
      }
      if (fx.type === "strike_car") {
        fx.mesh.position.lerpVectors(fx.start, fx.end, p);
      } else if (fx.type === "ring") {
        const sc = 1 + p * 4.2;
        fx.mesh.scale.set(sc, sc, 1);
        fx.mesh.material.opacity = (1 - p) * 0.92;
      } else if (fx.type === "arc") {
        fx.mesh.material.opacity = (1 - p) * 0.95;
      }
    }

    // Project floating Sector Tactical Plates right at each sector's front-bottom apron (never hiding the hero building!)
    if (this.state) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const proj = new THREE.Vector3();
      for (const d of this.state.districts) {
        const el = this.districtLabels.get(d.id);
        if (!el) continue;
        proj.set(d.x + 1.4, 0.35, d.y + 1.6).project(this.camera);
        if (proj.z > 1 || proj.x < -1.02 || proj.x > 0.62 || proj.y < -1.02 || proj.y > 0.92) {
          el.style.display = "none";
        } else {
          el.style.display = "flex";
          const sx = (proj.x * 0.5 + 0.5) * w;
          const sy = (-proj.y * 0.5 + 0.5) * h;
          el.style.transform = `translate(-50%, -50%) translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        }
      }
    }

    this.composer.render();
  }
}
