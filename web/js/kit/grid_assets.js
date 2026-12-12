import * as THREE from "../../vendor/three.module.min.js";
import { createAssetKit } from "./assets.js?v=34";

/**
 * OBSIDIAN GRID / MATRIX 3D Architectural Asset Pack (v1)
 *
 * Inspired by sleek black/white/ice-cyan monolithic grid architecture:
 *  - Pitch-black glossy obsidian faceted monoliths & sloped buttress towers
 *  - Blazing pure-white & electric ice-cyan continuous edge light-spines
 *  - Translucent azure light-core atriums, stepped octagonal plaza daises & laser fountains
 *  - High-contrast orange/crimson vector accents for rival zones & street holo-signs
 *  - Sleek obsidian Light-Runners & illuminated Grid-suit citizens/agents
 *
 * Implements the exact same API as `createAssetKit(tex)` so the entire 8x8 metropolis
 * (and 36-piece Kit Gallery) can switch live between NEON NOIR and OBSIDIAN GRID in 1 click!
 */
export function createGridAssetKit(tex) {
  const base = createAssetKit(tex);

  const shadowify = (group) => {
    group.traverse((o) => {
      if (o.isMesh) {
        const unlit = Boolean(o.userData.noShadow);
        o.castShadow = !unlit;
        o.receiveShadow = !unlit;
      }
    });
    return group;
  };

  const share = (mat) => {
    mat.userData.shared = true;
    return mat;
  };

  // Core Obsidian & Neon Grid PBR Materials (marked shared so city rebuilds never recompile shaders!)
  const matObsidian = share(new THREE.MeshStandardMaterial({
    color: 0x050912,
    roughness: 0.16,
    metalness: 0.88,
  }));
  const matDarkGlass = share(new THREE.MeshStandardMaterial({
    color: 0x091324,
    roughness: 0.12,
    metalness: 0.92,
  }));
  const matSlateEdge = share(new THREE.MeshStandardMaterial({
    color: 0x112038,
    roughness: 0.24,
    metalness: 0.76,
  }));
  const matWallPanel = share(new THREE.MeshStandardMaterial({
    map: tex.concreteWall,
    color: 0x142640,
    roughness: 0.22,
    metalness: 0.82,
  }));

  const matWhite = share(new THREE.MeshBasicMaterial({ color: 0xf0fdff }));
  const matCyan = share(new THREE.MeshBasicMaterial({ color: 0x38e8ff }));
  const matIceBlue = share(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
  const matOrange = share(new THREE.MeshBasicMaterial({ color: 0xff6a1a }));
  const matCrimson = share(new THREE.MeshBasicMaterial({ color: 0xff2255 }));
  const matCyanWire = share(new THREE.MeshBasicMaterial({ color: 0x38e8ff, wireframe: true, transparent: true, opacity: 0.72 }));
  const matHoloWallAds = tex.holoWallAds.map((t) => share(new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })));

  const matCoreCyan = share(new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  const matCoreWhite = share(new THREE.MeshBasicMaterial({
    color: 0xe0fbff,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  const matCoreOrange = share(new THREE.MeshBasicMaterial({
    color: 0xff6a1a,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));

  const noShad = (m) => {
    m.userData.noShadow = true;
    return m;
  };

  /** Add blazing continuous vertical corner spines + roof crown frame around any box volume */
  function addNeonFrame(g, w, h, d, yBase, lineMat = matCyan, { corners = true, roof = true, baseRing = false, thick = 0.055 } = {}) {
    if (corners) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const vBar = noShad(new THREE.Mesh(new THREE.BoxGeometry(thick, h, thick), lineMat));
          vBar.position.set(sx * (w / 2 + 0.01), yBase + h / 2, sz * (d / 2 + 0.01));
          g.add(vBar);
        }
      }
    }
    if (roof) {
      const yR = yBase + h + 0.02;
      for (const sz of [-1, 1]) {
        const rx = noShad(new THREE.Mesh(new THREE.BoxGeometry(w + thick * 2, thick, thick), lineMat));
        rx.position.set(0, yR, sz * (d / 2 + 0.01));
        g.add(rx);
      }
      for (const sx of [-1, 1]) {
        const rz = noShad(new THREE.Mesh(new THREE.BoxGeometry(thick, thick, d + thick * 2), lineMat));
        rz.position.set(sx * (w / 2 + 0.01), yR, 0);
        g.add(rz);
      }
    }
    if (baseRing) {
      const yB = yBase + 0.05;
      for (const sz of [-1, 1]) {
        const bx = noShad(new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.06, 0.06), lineMat));
        bx.position.set(0, yB, sz * (d / 2 + 0.06));
        g.add(bx);
      }
      for (const sx of [-1, 1]) {
        const bz = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, d + 0.16), lineMat));
        bz.position.set(sx * (w / 2 + 0.06), yB, 0);
        g.add(bz);
      }
    }
  }

  /** Add clean horizontal glowing circuit slit bands across a monolithic facade */
  function addCircuitSlits(g, w, d, yStart, floors, stepH, mat = matCyan) {
    for (let f = 0; f < floors; f++) {
      const y = yStart + f * stepH;
      const slit = noShad(new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.055, d + 0.05), mat));
      slit.position.y = y;
      g.add(slit);
    }
  }

  /** 1. MONOLITHIC OBSIDIAN GRID SKYSCRAPER (Sloped Buttresses, Chamfered Crown & Pure-White Spine!) */
  function buildCorpoSkyscraper(w = 4.6, d = 4.2, floors = 7, variant = 0, isHelipad = false) {
    const g = new THREE.Group();
    const h = Math.max(5.5, floors * 1.15);
    const accent = variant % 3 === 1 ? matWhite : matCyan;
    const secondary = variant % 3 === 2 ? matOrange : matIceBlue;

    // Stepped obsidian podium with glowing cyan base perimeter
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.9, d + 0.5), matObsidian);
    plinth.position.y = 0.45;
    g.add(plinth);
    addNeonFrame(g, w + 0.5, 0.9, d + 0.5, 0, matCyan, { corners: false, roof: true, baseRing: true, thick: 0.065 });

    // Angled architectural side buttresses (classic Grid citadel silhouette!)
    for (const sx of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.55, h * 0.46, d * 0.62), matDarkGlass);
      fin.position.set(sx * (w * 0.48), h * 0.23 + 0.4, 0);
      fin.rotation.z = sx * 0.14;
      g.add(fin);
      const finEdge = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.06, h * 0.46, 0.06), accent));
      finEdge.position.set(sx * (w * 0.54), h * 0.23 + 0.4, d * 0.32);
      finEdge.rotation.z = sx * 0.14;
      g.add(finEdge);
    }

    // Main pitch-black glass monolith shaft
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, h, d * 0.84), matDarkGlass);
    shaft.position.y = 0.9 + h / 2;
    g.add(shaft);

    // Continuous ENCOM-style blazing white vertical light-spine along front-left & back-right corners!
    for (const [sx, sz] of [[-1, 1], [1, -1]]) {
      const spine = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.09, h + 1.4, 0.09), matWhite));
      spine.position.set(sx * (w * 0.425), 0.9 + (h + 0.6) / 2, sz * (d * 0.425));
      g.add(spine);
    }
    addNeonFrame(g, w * 0.84, h, d * 0.84, 0.9, accent, { corners: false, roof: true, thick: 0.065 });

    // Subtle geometric cyan window slit grooves (no yellow rectangles!)
    addCircuitSlits(g, w * 0.84, d * 0.84, 1.8, Math.max(3, floors - 1), h / Math.max(4, floors), secondary);

    // Translucent cyan vertical data-core slot down the center front & back faces
    for (const sz of [-1, 1]) {
      const slot = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.32, h * 0.78, 0.08), matCoreCyan));
      slot.position.set(0, 0.9 + h * 0.52, sz * (d * 0.425));
      g.add(slot);
    }

    // Dramatic Angled Chamfered Crown + Twin Blade Spire!
    const crownH = 1.6;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, crownH, d * 0.62), matObsidian);
    crown.position.y = 0.9 + h + crownH / 2;
    g.add(crown);
    addNeonFrame(g, w * 0.62, crownH, d * 0.62, 0.9 + h, matWhite, { corners: true, roof: true, thick: 0.06 });

    // Glowing Helipad / Data Disc Halo on top
    const roofDeckY = 0.9 + h + crownH;
    const halo = noShad(new THREE.Mesh(new THREE.TorusGeometry(w * 0.24, 0.05, 8, 24), matCyan));
    halo.rotation.x = Math.PI / 2;
    halo.position.y = roofDeckY + 0.05;
    g.add(halo);

    if (isHelipad) {
      // Dedicated flat rooftop Helipad (clear glowing 'H' deck, zero spire obstructing the chopper!)
      const barL = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.95), matCyan));
      barL.position.set(-0.34, roofDeckY + 0.03, 0);
      const barR = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.95), matCyan));
      barR.position.set(0.34, roofDeckY + 0.03, 0);
      const barMid = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.03, 0.11), matCyan));
      barMid.position.set(0, roofDeckY + 0.03, 0);
      g.add(barL, barR, barMid);
      g.userData.helipadY = roofDeckY + 0.04;
    } else {
      // Tall laser needle spire on non-helipad towers
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.14, 2.2, 6), matSlateEdge);
      spire.position.y = roofDeckY + 1.1;
      const tip = noShad(new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), matWhite));
      tip.position.y = roofDeckY + 2.25;
      g.add(spire, tip);
    }

    return shadowify(g);
  }

  /** 2. DUAL-BLADE MEGACORP GRID CITADEL (Twin-Tower Super-Block!) */
  function buildTwinTowerCampus(holoList = []) {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.75, 6.2), matObsidian);
    deck.position.y = 0.375;
    g.add(deck);
    addNeonFrame(g, 15.2, 0.75, 6.2, 0, matCyan, { corners: false, roof: true, baseRing: true, thick: 0.07 });

    const tL = buildCorpoSkyscraper(4.8, 4.4, 8, 0);
    tL.position.set(-4.3, 0.72, 0);
    const tR = buildCorpoSkyscraper(4.8, 4.4, 8, 1);
    tR.position.set(4.3, 0.72, 0);
    g.add(tL, tR);

    // Blazing Translucent Cyan Light-Bridge linking the two Citadels high above the street!
    const bridgeBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.05, 2.1), matObsidian);
    bridgeBody.position.set(0, 6.4, 0);
    const bridgeCore = noShad(new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.55, 2.22), matCoreCyan));
    bridgeCore.position.set(0, 6.4, 0);
    g.add(bridgeBody, bridgeCore);
    addNeonFrame(g, 5.6, 1.05, 2.1, 5.88, matWhite, { corners: false, roof: true, baseRing: true, thick: 0.065 });

    const holo = base.buildHoloProjection(0x38e8ff, 1.35);
    holo.position.set(0, 9.6, 0);
    holoList.push(holo);
    g.add(holo);

    return shadowify(g);
  }

  /** 3. STEPPED OBSIDIAN OFFICE MONOLITH */
  function buildOfficeTower(w = 4.2, d = 3.6, floors = 5, variant = 0) {
    const g = new THREE.Group();
    const h1 = Math.max(2.6, floors * 0.72);
    const h2 = Math.max(1.8, floors * 0.48);
    const trim = variant % 2 === 0 ? matCyan : matWhite;

    const lower = new THREE.Mesh(new THREE.BoxGeometry(w, h1, d), matObsidian);
    lower.position.y = h1 / 2;
    g.add(lower);
    addNeonFrame(g, w, h1, d, 0, trim, { corners: true, roof: true, baseRing: true, thick: 0.055 });
    addCircuitSlits(g, w, d, 0.85, Math.max(2, Math.floor(floors / 2)), 0.88, matIceBlue);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h2, d * 0.72), matDarkGlass);
    upper.position.set(w * 0.08, h1 + h2 / 2, 0);
    g.add(upper);
    const uGrp = new THREE.Group();
    uGrp.position.x = w * 0.08;
    addNeonFrame(uGrp, w * 0.72, h2, d * 0.72, h1, matWhite, { corners: true, roof: true, thick: 0.055 });
    g.add(uGrp);

    // Floating holographic vertical sign panel on flank
    const adMat = matHoloWallAds[variant % matHoloWallAds.length];
    const ad = noShad(new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.3), adMat));
    ad.position.set(w / 2 + 0.10, h1 * 0.58, 0);
    ad.rotation.y = Math.PI / 2;
    g.add(ad);

    return shadowify(g);
  }

  /** 4. SLEEK GRID COMMERCIAL PAVILION & GRAND CONCOURSE */
  function buildCommercialBlock(w = 4.2, d = 3.2, floors = 3, variant = 0) {
    const g = new THREE.Group();
    const h = Math.max(2.4, floors * 1.05);
    const accent = variant % 3 === 1 ? matOrange : matCyan;

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matObsidian);
    body.position.y = h / 2;
    g.add(body);
    addNeonFrame(g, w, h, d, 0, accent, { corners: true, roof: true, baseRing: true, thick: 0.05 });

    // Glowing translucent azure ground-floor arcade glass
    const shopfront = noShad(new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.88, d + 0.08), matCoreCyan));
    shopfront.position.y = 0.55;
    g.add(shopfront);

    // Crisp horizontal white data-ribbons on upper floors
    addCircuitSlits(g, w, d, 1.45, Math.max(1, floors - 1), 0.92, matWhite);

    // Cantilevered obsidian awning with glowing white rim
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.12, 0.65), matDarkGlass);
    awning.position.set(0, 1.15, d / 2 + 0.30);
    const awnGlow = noShad(new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.05, 0.06), matWhite));
    awnGlow.position.set(0, 1.15, d / 2 + 0.62);
    g.add(awning, awnGlow);

    return shadowify(g);
  }

  function buildGrandConcourse(w = 4.6, d = 3.6) {
    const g = new THREE.Group();
    // Stepped obsidian command pavilion with glowing white-cyan grand atrium arch!
    const baseDeck = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.35, d + 0.4), matObsidian);
    baseDeck.position.y = 0.175;
    g.add(baseDeck);
    addNeonFrame(g, w + 0.4, 0.35, d + 0.4, 0, matCyan, { corners: false, roof: true, thick: 0.06 });

    const hall = new THREE.Mesh(new THREE.BoxGeometry(w, 2.8, d), matDarkGlass);
    hall.position.y = 1.75;
    g.add(hall);
    addNeonFrame(g, w, 2.8, d, 0.35, matWhite, { corners: true, roof: true, thick: 0.06 });

    // Glowing vaulted cyan light-arch canopy across roof!
    const arch = noShad(new THREE.Mesh(new THREE.CylinderGeometry(d * 0.38, d * 0.38, w * 0.86, 12, 1, false, 0, Math.PI), matCoreCyan));
    arch.rotation.z = Math.PI / 2;
    arch.position.y = 3.15;
    g.add(arch);

    const doorGlow = noShad(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 0.12), matCoreWhite));
    doorGlow.position.set(0, 1.1, d / 2 + 0.04);
    g.add(doorGlow);

    return shadowify(g);
  }

  /** 5. GRID NIGHTCLUB ARENA (Concentric Glowing Disc Rings + Sweeping Ice-Cyan & Orange Searchlights!) */
  function buildNightclub(w = 4.4, d = 3.6, searchlightList = []) {
    const g = new THREE.Group();
    const baseHex = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.56, w * 0.62, 2.1, 8), matObsidian);
    baseHex.position.y = 1.05;
    g.add(baseHex);

    const ring1 = noShad(new THREE.Mesh(new THREE.TorusGeometry(w * 0.57, 0.07, 8, 8), matCyan));
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = 2.12;
    const ring2 = noShad(new THREE.Mesh(new THREE.TorusGeometry(w * 0.61, 0.06, 8, 8), matOrange));
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.28;
    const dome = noShad(new THREE.Mesh(new THREE.SphereGeometry(w * 0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), matCoreCyan));
    dome.position.y = 2.1;
    const topDisc = noShad(new THREE.Mesh(new THREE.TorusGeometry(w * 0.28, 0.05, 8, 24), matWhite));
    topDisc.rotation.x = Math.PI / 2;
    topDisc.position.y = 2.65;
    g.add(ring1, ring2, dome, topDisc);

    for (const [sx, col, ph] of [[-1.3, 0x38e8ff, 0.4], [1.3, 0xff6a1a, 2.1]]) {
      const sl = base.buildSearchlightBeam(col, 13.5, ph);
      sl.position.set(sx, 2.15, 0);
      searchlightList.push(sl);
      g.add(sl);
    }
    return shadowify(g);
  }

  /** 6. GRID CYBERMED TRAUMA CORE (Pure-White & Obsidian Minimalist Monolith!) */
  function buildCyberClinic(w = 4.4, d = 3.6) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 3.2, d), matObsidian);
    body.position.y = 1.6;
    g.add(body);
    addNeonFrame(g, w, 3.2, d, 0, matWhite, { corners: true, roof: true, baseRing: true, thick: 0.065 });
    addCircuitSlits(g, w, d, 0.9, 3, 0.82, matCyan);

    // Blazing white+cyan holographic Medical Cross on facade & roof!
    for (const [bw, bh] of [[1.15, 0.28], [0.28, 1.15]]) {
      const cFront = noShad(new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.09), matWhite));
      cFront.position.set(0, 1.9, d / 2 + 0.06);
      const cTop = noShad(new THREE.Mesh(new THREE.BoxGeometry(bw * 1.2, 0.08, bh * 1.2), matCyan));
      cTop.position.set(0, 3.26, 0);
      g.add(cFront, cTop);
    }
    return shadowify(g);
  }

  /** 7. GRID NMPD SECURITY CITADEL (Armored Obsidian Fortress + Crimson/Cyan Interceptor Ring!) */
  function buildPolicePrecinct(w = 4.6, d = 3.8) {
    const g = new THREE.Group();
    const fort = new THREE.Mesh(new THREE.BoxGeometry(w, 3.4, d), matObsidian);
    fort.position.y = 1.7;
    g.add(fort);
    addNeonFrame(g, w, 3.4, d, 0, matCyan, { corners: true, roof: true, baseRing: true, thick: 0.065 });

    // Glowing crimson/cyan alert band around upper bastion
    const bandL = noShad(new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, 0.14, d + 0.10), matCrimson));
    bandL.position.set(-w * 0.24, 2.95, 0);
    const bandR = noShad(new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, 0.14, d + 0.10), matCyan));
    bandR.position.set(w * 0.24, 2.95, 0);
    g.add(bandL, bandR);

    // Illuminated Helipad Disc on roof
    const pad = noShad(new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 8, 24), matWhite));
    pad.rotation.x = Math.PI / 2;
    pad.position.y = 3.46;
    g.add(pad);

    return shadowify(g);
  }

  /** 8. MODULAR OBSIDIAN HAB-TOWER & TOWNHOUSE ROW */
  function buildHabTower(w = 4.2, d = 3.4, floors = 5, variant = 0) {
    const g = new THREE.Group();
    const h = Math.max(3.6, floors * 0.96);
    const trim = variant % 3 === 0 ? matCyan : variant % 3 === 1 ? matWhite : matIceBlue;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matDarkGlass);
    body.position.y = h / 2;
    g.add(body);
    addNeonFrame(g, w, h, d, 0, trim, { corners: true, roof: true, baseRing: true, thick: 0.05 });

    // Cantilevered obsidian light-balcony ledges with glowing cyan outer edge bars!
    for (let f = 1; f < floors; f++) {
      const y = f * 0.94;
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.10, d + 0.34), matObsidian);
      ledge.position.y = y;
      const rim = noShad(new THREE.Mesh(new THREE.BoxGeometry(w + 0.38, 0.045, d + 0.38), trim));
      rim.position.y = y + 0.05;
      g.add(ledge, rim);
    }
    return shadowify(g);
  }

  function buildTownhouseRow(w = 4.4, d = 2.8, variant = 0) {
    const g = new THREE.Group();
    const count = 3;
    const unitW = w / count;
    const alt = Math.abs(Math.floor(variant)) % 2;
    for (let i = 0; i < count; i++) {
      const h = 1.9 + ((i + alt) % 2) * 0.45;
      const x = -w / 2 + unitW * (i + 0.5);
      const u = new THREE.Group();
      u.position.x = x;
      const box = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.14, h, d), matObsidian);
      box.position.y = h / 2;
      u.add(box);
      addNeonFrame(u, unitW - 0.14, h, d, 0, (i + alt) % 2 === 0 ? matCyan : matWhite, { corners: true, roof: true, thick: 0.045 });
      addCircuitSlits(u, unitW - 0.14, d, 0.85, 2, 0.72, matIceBlue);
      g.add(u);
    }
    return shadowify(g);
  }

  /** 9. OCTAGONAL GLOWING PLAZA DAIS & VERTICAL LASER-FOUNTAIN (Straight from Grid Reference #1!) */
  function buildCivicPlaza(w = 4.8, d = 4.6) {
    const g = new THREE.Group();
    // Stepped glossy obsidian octagonal dais with blazing white-cyan edge rings!
    for (let tier = 0; tier < 3; tier++) {
      const r = 1.85 - tier * 0.42;
      const y = tier * 0.24;
      const step = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.12, 0.24, 8), matObsidian);
      step.position.y = y + 0.12;
      const edge = noShad(new THREE.Mesh(new THREE.TorusGeometry(r + 0.02, 0.045, 6, 8), tier === 2 ? matWhite : matCyan));
      edge.rotation.x = Math.PI / 2;
      edge.position.y = y + 0.25;
      g.add(step, edge);
    }
    // Vertical translucent cyan energy-fountain plume rising from the dais!
    const plumeOuter = noShad(new THREE.Mesh(new THREE.ConeGeometry(0.52, 2.8, 10, 1, true), matCoreCyan));
    plumeOuter.rotation.x = Math.PI;
    plumeOuter.position.y = 2.15;
    const plumeCore = noShad(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 2.9, 8), matCoreWhite));
    plumeCore.position.y = 2.15;
    g.add(plumeOuter, plumeCore);

    // 4 Angled perimeter light-bollards around the plaza corners
    for (const [bx, bz] of [[-1.9, -1.8], [1.9, -1.8], [-1.9, 1.8], [1.9, 1.8]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.14), matObsidian);
      post.position.set(bx, 0.62, bz);
      const lamp = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.18), matWhite));
      lamp.position.set(bx, 1.0, bz);
      g.add(post, lamp);
    }
    return shadowify(g);
  }

  /** 10. DIGITAL LIGHT-GARDEN / CYBER PARK (Crystalline Translucent Cyan Energy Trees & Glowing Walkways!) */
  function buildUrbanPark(w = 4.6, d = 4.2, treeCount = 3) {
    const g = new THREE.Group();
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), matObsidian);
    pad.position.y = 0.07;
    g.add(pad);
    addNeonFrame(g, w, 0.14, d, 0, matCyan, { corners: false, roof: true, thick: 0.05 });

    // Glowing octagonal digital reflection basin in center
    const basin = noShad(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.06, 8), matCoreCyan));
    basin.position.y = 0.16;
    const rim = noShad(new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.045, 6, 8), matWhite));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.19;
    g.add(basin, rim);

    // Translucent faceted holographic crystal-trees around the basin!
    const spots = [[-1.4, -1.2], [1.4, -1.1], [-1.3, 1.2], [1.3, 1.1]];
    for (let i = 0; i < Math.min(treeCount + 1, spots.length); i++) {
      const [tx, tz] = spots[i];
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.10, 0.9, 6), matSlateEdge);
      trunk.position.set(tx, 0.55, tz);
      const canopy = noShad(new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), i % 2 === 0 ? matCoreCyan : matCoreWhite));
      canopy.position.set(tx, 1.45, tz);
      const wire = noShad(new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), matCyanWire));
      wire.position.set(tx, 1.45, tz);
      g.add(trunk, canopy, wire);
    }
    return shadowify(g);
  }

  /** 11. ENERGY REACTOR SUBSTATION & PLASMA SILOS (Grid Power Infrastructure!) */
  function buildPowerSubstation(w = 4.4, d = 3.6) {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, d), matObsidian);
    deck.position.y = 0.2;
    g.add(deck);
    addNeonFrame(g, w, 0.4, d, 0, matCyan, { corners: false, roof: true, thick: 0.055 });

    // 3 Glowing Plasma Core Capacitors with stacked white/cyan energy rings!
    for (const sx of [-1.25, 0, 1.25]) {
      const core = noShad(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 2.6, 12), matCoreCyan));
      core.position.set(sx, 1.7, 0);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.24, 8), matObsidian);
      cap.position.set(sx, 3.05, 0);
      g.add(core, cap);
      for (const ry of [0.95, 1.65, 2.35]) {
        const ring = noShad(new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 8, 16), ry === 1.65 ? matWhite : matCyan));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(sx, ry, 0);
        g.add(ring);
      }
    }
    return shadowify(g);
  }

  function buildSiloRefinery(w = 4.4, d = 3.6) {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, d), matObsidian);
    deck.position.y = 0.175;
    g.add(deck);
    addNeonFrame(g, w, 0.35, d, 0, matOrange, { corners: false, roof: true, thick: 0.055 });

    for (const [sx, sz, h] of [[-1.1, -0.5, 3.4], [1.1, -0.5, 3.4], [0, 0.85, 2.6]]) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, h, 10), matDarkGlass);
      cyl.position.set(sx, 0.35 + h / 2, sz);
      const topR = noShad(new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.05, 8, 10), matCyan));
      topR.rotation.x = Math.PI / 2;
      topR.position.set(sx, 0.35 + h, sz);
      const midR = noShad(new THREE.Mesh(new THREE.TorusGeometry(0.80, 0.045, 8, 10), matOrange));
      midR.rotation.x = Math.PI / 2;
      midR.position.set(sx, 0.35 + h * 0.45, sz);
      g.add(cyl, topR, midR);
    }
    return shadowify(g);
  }

  /** 12. STEPPED OBSIDIAN PYRAMID VAULT & VECTOR RADAR HQ */
  function buildPyramidBunker(w = 4.2, d = 3.6) {
    const g = new THREE.Group();
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const tw = w * (1 - i * 0.19);
      const td = d * (1 - i * 0.19);
      const th = 0.72;
      const y = i * th;
      const box = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), matObsidian);
      box.position.y = y + th / 2;
      g.add(box);
      addNeonFrame(g, tw, th, td, y, i === tiers - 1 ? matWhite : matCyan, { corners: false, roof: true, thick: 0.055 });
    }
    const apex = noShad(new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), matCoreWhite));
    apex.position.y = tiers * 0.72 + 0.55;
    g.add(apex);
    return shadowify(g);
  }

  function buildRadarCommsHQ(w = 4.2, d = 3.4, spinnerList = []) {
    const g = new THREE.Group();
    const baseB = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, d), matObsidian);
    baseB.position.y = 1.2;
    g.add(baseB);
    addNeonFrame(g, w, 2.4, d, 0, matCyan, { corners: true, roof: true, baseRing: true, thick: 0.055 });

    const pivot = new THREE.Group();
    pivot.position.set(0, 2.85, 0);
    const ring = noShad(new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 8, 24), matWhite));
    ring.rotation.x = 0.48;
    const dish = noShad(new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.45, 10, 1, true), matCoreCyan));
    dish.rotation.x = -Math.PI / 2 + 0.48;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.18, 0.9, 6), matSlateEdge);
    mast.position.y = -0.35;
    pivot.add(ring, dish, mast);
    spinnerList.push(pivot);
    g.add(pivot);
    return shadowify(g);
  }

  /** 13. CANTILEVERED PARKING DECK, TERRACE HALL & GRID STREET PAVILION */
  function buildParkingGarage(w = 4.4, d = 3.4) {
    const g = new THREE.Group();
    for (let lvl = 0; lvl < 4; lvl++) {
      const y = lvl * 0.78;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), matObsidian);
      slab.position.y = y + 0.08;
      g.add(slab);
      addNeonFrame(g, w, 0.16, d, y, lvl % 2 === 0 ? matCyan : matWhite, { corners: false, roof: true, thick: 0.045 });
    }
    addNeonFrame(g, w - 0.16, 2.45, d - 0.16, 0, matIceBlue, { corners: true, roof: false, thick: 0.08 });
    return shadowify(g);
  }

  function buildSteppedTerraceHall(w = 4.4, d = 3.2) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const tw = w - i * 0.7;
      const td = d - i * 0.5;
      const th = 0.88;
      const y = i * th;
      const blk = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), matDarkGlass);
      blk.position.y = y + th / 2;
      g.add(blk);
      addNeonFrame(g, tw, th, td, y, i === 2 ? matWhite : matCyan, { corners: true, roof: true, thick: 0.05 });
    }
    return shadowify(g);
  }

  function buildNoodleStall(accentHex = 0x38e8ff) {
    // Sleek cantilevered curved Grid Street Kiosk (matches black-with-cyan-edge canopy in reference #1!)
    const g = new THREE.Group();
    const accMat = accentHex === 0xf97316 ? matOrange : matCyan;
    const basePad = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.10, 1.1), matObsidian);
    basePad.position.y = 0.05;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.10, 1.15), matDarkGlass);
    canopy.position.set(0, 1.12, 0);
    const rim = noShad(new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.05, 1.22), matWhite));
    rim.position.set(0, 1.14, 0);
    const holoScreen = noShad(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.52, 0.08), accMat));
    holoScreen.position.set(0, 0.62, -0.22);
    for (const sx of [-0.62, 0.62]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.08, 0.14), matObsidian);
      leg.position.set(sx, 0.56, -0.38);
      leg.rotation.x = 0.16;
      g.add(leg);
    }
    g.add(basePad, canopy, rim, holoScreen);
    return shadowify(g);
  }

  /** 14. GRID ENERGY BRIDGES, CRANES & DATA BARGES */
  function buildCanalBridge(spanX = 8.4, widthZ = 3.2) {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(spanX, 0.24, widthZ), matObsidian);
    deck.position.y = 0.06;
    g.add(deck);
    for (const sz of [-widthZ / 2 + 0.10, widthZ / 2 - 0.10]) {
      const arch = noShad(new THREE.Mesh(new THREE.TorusGeometry(spanX * 0.38, 0.10, 8, 22, Math.PI), matWhite));
      arch.position.set(0, 0.18, sz);
      const rail = noShad(new THREE.Mesh(new THREE.BoxGeometry(spanX, 0.07, 0.07), matCyan));
      rail.position.set(0, 0.32, sz);
      g.add(arch, rail);
    }
    return shadowify(g);
  }

  function buildSkybridge(span = 4.6, height = 2.0, vertical = false) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(span, 0.52, 1.45), matObsidian);
    body.position.y = height;
    const core = noShad(new THREE.Mesh(new THREE.BoxGeometry(span + 0.06, 0.24, 1.52), matCoreCyan));
    core.position.y = height;
    const railTop = noShad(new THREE.Mesh(new THREE.BoxGeometry(span, 0.05, 1.54), matWhite));
    railTop.position.y = height + 0.28;
    g.add(body, core, railTop);
    if (vertical) g.rotation.y = Math.PI / 2;
    return shadowify(g);
  }

  function buildCargoCrane() {
    const g = new THREE.Group();
    for (const sz of [-1.05, 1.05]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.4, 0.36), matObsidian);
      leg.position.set(0, 2.2, sz);
      const glow = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.4, 0.06), matCyan));
      glow.position.set(0.18, 2.2, sz);
      g.add(leg, glow);
    }
    const boom = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.32, 0.52), matDarkGlass);
    boom.position.set(1.4, 4.55, 0);
    const boomEdge = noShad(new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.06, 0.58), matWhite));
    boomEdge.position.set(1.4, 4.74, 0);
    const beacon = noShad(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), matOrange));
    beacon.position.set(4.8, 4.86, 0);
    g.add(boom, boomEdge, beacon);
    return shadowify(g);
  }

  function buildFreightBarge() {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 6.2), matObsidian);
    hull.position.y = 0.06;
    const rim = noShad(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 6.3), matCyan));
    rim.position.y = 0.36;
    g.add(hull, rim);
    for (let i = 0; i < 3; i++) {
      const cell = noShad(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.62, 1.25), i === 1 ? matCoreOrange : matCoreCyan));
      cell.position.set(0, 0.68, -1.4 + i * 1.5);
      g.add(cell);
    }
    return shadowify(g);
  }

  /** 15. SLEEK OBSIDIAN LIGHT-RUNNER VEHICLES & GRID-SUIT PROGRAMS! */
  function buildSpinnerCar(_bodyHex = 0x050912, accentHex = 0x38e8ff) {
    const g = new THREE.Group();
    const neonMat = accentHex === 0xf43f5e ? matOrange : matCyan;
    // Ultra-low obsidian wedge light-runner chassis
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.24, 1.92), matObsidian);
    body.position.y = 0.24;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.20, 0.92), matDarkGlass);
    canopy.position.set(0, 0.42, -0.05);
    // Blazing glowing hubless wheel rims + continuous neon side & hood light-lines!
    const rimGeo = new THREE.TorusGeometry(0.16, 0.032, 8, 18);
    rimGeo.rotateY(Math.PI / 2);
    for (const [wx, wz] of [[-0.43, 0.58], [0.43, 0.58], [-0.43, -0.58], [0.43, -0.58]]) {
      const rim = noShad(new THREE.Mesh(rimGeo, neonMat));
      rim.position.set(wx, 0.20, wz);
      g.add(rim);
    }
    for (const sx of [-0.42, 0.42]) {
      const sideLine = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 1.85), neonMat));
      sideLine.position.set(sx, 0.30, 0);
      g.add(sideLine);
    }
    const noseBar = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.05, 0.06), matWhite));
    noseBar.position.set(0, 0.26, 0.96);
    const tailBar = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.05, 0.06), neonMat));
    tailBar.position.set(0, 0.28, -0.96);
    g.add(body, canopy, noseBar, tailBar);
    return shadowify(g);
  }

  function buildCargoHauler() {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.52, 2.75), matObsidian);
    hull.position.y = 0.38;
    const glowCore = noShad(new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.10, 2.55), matCyan));
    glowCore.position.y = 0.52;
    const nose = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.08), matWhite));
    nose.position.set(0, 0.34, 1.38);
    g.add(hull, glowCore, nose);
    return shadowify(g);
  }

  function buildArmoredAPC(withSiren = true) {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.56, 2.35), matObsidian);
    hull.position.y = 0.42;
    const edge = noShad(new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 2.40), matCyan));
    edge.position.y = 0.66;
    const nose = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.08), matWhite));
    nose.position.set(0, 0.42, 1.18);
    g.add(hull, edge, nose);
    if (withSiren) {
      const sirenRed = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.14), matCrimson));
      sirenRed.position.set(-0.20, 0.76, 0.32);
      const sirenBlue = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.14), matCyan));
      sirenBlue.position.set(0.20, 0.76, 0.32);
      g.userData.sirenRed = sirenRed;
      g.userData.sirenBlue = sirenBlue;
      g.add(sirenRed, sirenBlue);
    }
    return shadowify(g);
  }

  /** Grid-Suit Program Figures (Matte-Black Circuit Armor: Cyan for Squad, Crisp Orange for Citizens!) */
  function buildPerson({ coatHex = 0x1b2129, isAgent = false } = {}) {
    const g = new THREE.Group();
    const isRivalRed = coatHex === 0x7f1d2e;
    const isRivalAmber = coatHex === 0x784912;
    const circuitMat = isRivalRed ? matCrimson : isRivalAmber ? matOrange : isAgent ? matCyan : matOrange;

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.14), matObsidian);
    torso.position.y = 0.48;
    const chestRing = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.16), circuitMat));
    chestRing.position.y = 0.54;
    const spine = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.16), circuitMat));
    spine.position.y = 0.48;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), matObsidian);
    head.position.y = 0.74;
    const visor = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.10), isAgent ? matWhite : circuitMat));
    visor.position.set(0, 0.75, 0.05);

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.09), matObsidian);
    legL.position.set(-0.06, 0.16, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.09), matObsidian);
    legR.position.set(0.06, 0.16, 0);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.07), matObsidian);
    armL.position.set(-0.14, 0.46, 0);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.07), matObsidian);
    armR.position.set(0.14, 0.46, 0);

    g.add(torso, chestRing, spine, head, visor, legL, legR, armL, armR);
    g.userData = { legL, legR, armL, armR };
    return shadowify(g);
  }

  /** 17. OBSIDIAN GRID ELEVATED MONORAIL STATION PLATFORM (Full Cantilevered Rain-Shield Canopy Over Train & Platform!) */
  function buildMonorailStation() {
    const g = new THREE.Group();
    const platY = 3.22;
    const plat = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 2.2), matObsidian);
    plat.position.set(0, platY, 1.38);
    // Glowing cyan boarding safety strip along the rail-side edge
    const boardLine = noShad(new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.04, 0.08), matCyan));
    boardLine.position.set(0, platY + 0.14, 0.36);
    // Sleek pitch-black cantilevered canopy arching cleanly over BOTH platform & track (z = -0.88..+2.68)!
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 3.56), matDarkGlass);
    canopy.position.set(0, platY + 1.48, 0.90);
    const canopyGlow = noShad(new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.05, 2.15), matCoreCyan));
    canopyGlow.position.set(0, platY + 1.39, 0.78);
    const frontTrim = noShad(new THREE.Mesh(new THREE.BoxGeometry(7.64, 0.06, 0.07), matWhite));
    frontTrim.position.set(0, platY + 1.48, 2.68);
    const trackTrim = noShad(new THREE.Mesh(new THREE.BoxGeometry(7.64, 0.06, 0.07), matWhite));
    trackTrim.position.set(0, platY + 1.48, -0.88);
    const railBar = noShad(new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.05, 0.05), matIceBlue));
    railBar.position.set(0, platY + 0.44, 2.42);
    g.add(plat, boardLine, canopy, canopyGlow, frontTrim, trackTrim, railBar);

    for (const sx of [-3.0, 0, 3.0]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, platY - 0.1, 0.36), matObsidian);
      col.position.set(sx, (platY - 0.1) / 2, 1.78);
      const colStrip = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.06, platY - 0.2, 0.38), matCyan));
      colStrip.position.set(sx, (platY - 0.1) / 2, 1.78);
      const topPost = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.48, 0.11), matSlateEdge);
      topPost.position.set(sx, platY + 0.74, 2.38);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 3.40), matObsidian);
      rib.position.set(sx, platY + 1.38, 0.88);
      const ribGlow = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 3.30), matCyan));
      ribGlow.position.set(sx, platY + 1.32, 0.88);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.66), matObsidian);
      foot.position.set(sx, 0.07, 1.78);
      const footRim = noShad(new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.04, 0.70), matCyan));
      footRim.position.set(sx, 0.15, 1.78);
      g.add(col, colStrip, topPost, rib, ribGlow, foot, footRim);
    }
    return shadowify(g);
  }

  return {
    ...base,
    buildCorpoSkyscraper,
    buildTwinTowerCampus,
    buildOfficeTower,
    buildCommercialBlock,
    buildGrandConcourse,
    buildNightclub,
    buildCyberClinic,
    buildPolicePrecinct,
    buildHabTower,
    buildTownhouseRow,
    buildCivicPlaza,
    buildUrbanPark,
    buildPowerSubstation,
    buildSiloRefinery,
    buildPyramidBunker,
    buildRadarCommsHQ,
    buildParkingGarage,
    buildSteppedTerraceHall,
    buildNoodleStall,
    buildCanalBridge,
    buildSkybridge,
    buildCargoCrane,
    buildFreightBarge,
    buildMonorailStation,
    buildSpinnerCar,
    buildCargoHauler,
    buildArmoredAPC,
    buildPerson,
  };
}
