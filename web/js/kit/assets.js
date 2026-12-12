import * as THREE from "../../vendor/three.module.min.js";

/**
 * Bullfrog 1993 Syndicate — Expanded Modular 3D Architectural, Vehicle & Street Kit (v3).
 *
 * Buildings & Structures (modeled from 19 classic Bullfrog reference screenshots):
 *  1. Corporate Two-Tone Block (terracotta masonry + 3D inset ribbon windows + 4 spinning fans)
 *  2. Stepped Civic Terrace Hall (wide stone stairs, sloped vent pedestals, giant facade billboards!)
 *  3. Radar & Giant Roof-Turbine Comms HQ (parabolic satellite dishes + deep 4-blade turbine well!)
 *  4. Pyramid Skylight & Pressure-Dome Bunker (faceted glass pyramid + twin pressure domes!)
 *  5. Slanted Industrial Warehouse Hall (corrugated roof, clerestory, cantilevered mesh overhang)
 *  6. Skylight Atrium Bunker (3 ribbed barrel-vault skylights + glowing sodium storefront)
 *  7. Security Checkpoint Gatehouse Arch (twin X-braced watchtowers + hazard booths spanning roads!)
 *  8. Elevated Steel Skybridge + Lattice Piers + Diagonal Staircase
 *  9. Elevated Monorail Track + Articulated Monorail Train
 * 10. 4-Way Truss Floodlight Pylon + 4 Plaza Light Pools
 * 11. Terraced Multi-Tier Industrial Pipe Bank & Recessed Pipe Trench Pit
 * 12. Fenced Urban Park with Weathered Turf & Stylized 3D Trees
 * 13. Standalone Truss Watchtower & Cantilevered Facade Floodlight Boxes
 *
 * Redesigned Vehicles (replaces goofy 1993 jellybeans with sleek cyberpunk vehicles!):
 * 14. Wedge Cyberpunk Spinner Coupe (low-slung angular Blade Runner silhouette + lightbars)
 * 15. 6-Wheel Armored Corporate Enforcer APC (sloped nose + flashing red/blue police strobes)
 * 16. Industrial Flatbed Cargo Hauler (brutalist cab + hazard container module)
 *
 * Redesigned Characters:
 * 17. Properly Proportioned Articulated Low-Poly Humanoid (boots, legs, trenchcoat/jacket, arms, head, hair)
 */

export function createAssetKit(tex) {
  const matConcrete = new THREE.MeshStandardMaterial({
    map: tex.plaza,
    bumpMap: tex.plazaBump,
    bumpScale: 0.04,
    roughness: 0.82,
    metalness: 0.08,
  });
  const matConcWall = new THREE.MeshStandardMaterial({
    map: tex.concreteWall,
    bumpMap: tex.concreteWallBump,
    bumpScale: 0.045,
    roughness: 0.82,
    metalness: 0.08,
  });
  const matSlateWall = new THREE.MeshStandardMaterial({
    map: tex.slateWall,
    roughness: 0.54,
    metalness: 0.34,
  });
  const matBrick = new THREE.MeshStandardMaterial({
    map: tex.brickWall,
    bumpMap: tex.brickBump,
    bumpScale: 0.05,
    roughness: 0.78,
    metalness: 0.06,
  });
  const matWarmWin = new THREE.MeshStandardMaterial({
    color: 0xffebb8,
    emissive: 0xffcf70,
    emissiveIntensity: 0.85,
    roughness: 0.16,
    metalness: 0.15,
  });
  const matCoolWin = new THREE.MeshStandardMaterial({
    color: 0xd9f2ff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.62,
    roughness: 0.18,
    metalness: 0.25,
  });
  const matDimWin = new THREE.MeshStandardMaterial({
    color: 0x222c38,
    emissive: 0x101822,
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.65,
  });
  const matWater = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.4,
  });
  const matHelipad = new THREE.MeshStandardMaterial({ map: tex.helipad, roughness: 0.65, metalness: 0.2 });
  const matCorpoSigns = tex.corpoSigns.map((t) => new THREE.MeshBasicMaterial({ map: t }));
  const matShopSigns = tex.shopSigns.map((t) => new THREE.MeshBasicMaterial({ map: t }));
  const matMegaBillboards = tex.megaBillboards.map((t) => new THREE.MeshBasicMaterial({ map: t }));
  const matHoloWallAds = tex.holoWallAds.map(
    (t) => new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.92 })
  );
  const matParkingSign = new THREE.MeshBasicMaterial({ map: tex.parkingSign });
  const matClinicSign = new THREE.MeshBasicMaterial({ map: tex.clinicSign });
  const matClubSign = new THREE.MeshBasicMaterial({ map: tex.clubSign });
  const matPoliceSign = new THREE.MeshBasicMaterial({ map: tex.policeSign });
  const matNeonCyan = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const matNeonMagenta = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const matNeonViolet = new THREE.MeshBasicMaterial({ color: 0xc084fc });
  const matNeonAmber = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const matPoolCyan = new THREE.MeshBasicMaterial({ map: tex.poolCyan, transparent: true, depthWrite: false });
  const matPoolMagenta = new THREE.MeshBasicMaterial({ map: tex.poolMagenta, transparent: true, depthWrite: false });
  const matBaseAO = new THREE.MeshBasicMaterial({ color: 0x090b10, transparent: true, opacity: 0.36, depthWrite: false });
  const matRoof = new THREE.MeshStandardMaterial({
    map: tex.roofGrid,
    bumpMap: tex.roofBump,
    bumpScale: 0.04,
    roughness: 0.56,
    metalness: 0.44,
  });
  const matRust = new THREE.MeshStandardMaterial({
    map: tex.rustMetal,
    bumpMap: tex.rustBump,
    bumpScale: 0.05,
    roughness: 0.65,
    metalness: 0.48,
  });
  const matDarkSteel = new THREE.MeshStandardMaterial({ color: 0x3f4b5c, roughness: 0.42, metalness: 0.62 });
  const matObsidian = new THREE.MeshStandardMaterial({ color: 0x2a3342, roughness: 0.44, metalness: 0.52 });
  const matPipe = new THREE.MeshStandardMaterial({ color: 0x9aa59c, roughness: 0.32, metalness: 0.78 });
  const matOlivePylon = new THREE.MeshStandardMaterial({ color: 0x73915d, roughness: 0.52, metalness: 0.35 });
  const matHazard = new THREE.MeshStandardMaterial({ map: tex.hazard, roughness: 0.55, metalness: 0.2 });
  const matChecker = new THREE.MeshStandardMaterial({ map: tex.checker, roughness: 0.7 });
  const matWarmGlow = new THREE.MeshBasicMaterial({ color: 0xffd584 });
  const matBrightWin = new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    emissive: 0xe0eeff,
    emissiveIntensity: 0.92,
    roughness: 0.14,
    metalness: 0.18,
  });
  const matGreenGlow = new THREE.MeshBasicMaterial({ color: 0xd9f99d });
  const matCockpit = new THREE.MeshStandardMaterial({
    color: 0x1e3a52,
    emissive: 0x0f2538,
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.85,
  });
  const matTire = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.88, metalness: 0.12 });
  const matHub = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.8 });
  const matKioskAd = new THREE.MeshBasicMaterial({ map: tex.kioskAd });
  const matBillboard = new THREE.MeshBasicMaterial({ map: tex.billboardAd });
  const matGrass = new THREE.MeshStandardMaterial({ map: tex.grassTurf, roughness: 0.95, metalness: 0.0 });
  const matPoolWarm = new THREE.MeshBasicMaterial({ map: tex.poolWarm, transparent: true, depthWrite: false });
  const matPoolGreen = new THREE.MeshBasicMaterial({ map: tex.poolGreen, transparent: true, depthWrite: false });

  function shadowify(group) {
    group.traverse((obj) => {
      if (obj.isMesh && !obj.userData.noShadow) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return group;
  }

  /** Crisp 4-edge perimeter neon roof border (keeps dark steel roof deck visible inside!) */
  function addNeonRoofTrim(parent, w, d, y, mat) {
    const t = 0.11;
    const h = 0.08;
    const f = new THREE.Mesh(new THREE.BoxGeometry(w + t, h, t), mat);
    f.position.set(0, y, d / 2);
    const b = f.clone(); b.position.z = -d / 2;
    const l = new THREE.Mesh(new THREE.BoxGeometry(t, h, d + t), mat);
    l.position.set(-w / 2, y, 0);
    const r = l.clone(); r.position.x = w / 2;
    for (const m of [f, b, l, r]) { m.userData.noShadow = true; parent.add(m); }
  }

  /** Subtle grounded contact-shadow skirt where walls meet concrete sidewalks */
  function addBaseAO(parent, w, d) {
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.55, d + 0.55), matBaseAO);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.018;
    ao.userData.noShadow = true;
    parent.add(ao);
  }

  function makeLatticePillar(height = 2.6, width = 0.62, mat = matDarkSteel) {
    const g = new THREE.Group();
    const half = width / 2;
    const postGeo = new THREE.BoxGeometry(0.08, height, 0.08);
    for (const sx of [-half, half]) {
      for (const sz of [-half, half]) {
        const post = new THREE.Mesh(postGeo, mat);
        post.position.set(sx, height / 2, sz);
        g.add(post);
      }
    }
    const tiers = Math.max(2, Math.round(height / 0.72));
    const th = height / tiers;
    const diagLen = Math.hypot(width, th);
    const angle = Math.atan2(width, th);
    const braceGeo = new THREE.BoxGeometry(0.045, diagLen, 0.045);
    const ringGeoX = new THREE.BoxGeometry(width, 0.06, 0.06);
    const ringGeoZ = new THREE.BoxGeometry(0.06, 0.06, width);
    for (let i = 0; i < tiers; i++) {
      const yMid = i * th + th / 2;
      const yTop = (i + 1) * th;
      for (const sz of [-half, half]) {
        const b1 = new THREE.Mesh(braceGeo, mat); b1.position.set(0, yMid, sz); b1.rotation.z = angle;
        const b2 = new THREE.Mesh(braceGeo, mat); b2.position.set(0, yMid, sz); b2.rotation.z = -angle;
        const r = new THREE.Mesh(ringGeoX, mat); r.position.set(0, yTop, sz);
        g.add(b1, b2, r);
      }
      for (const sx of [-half, half]) {
        const b1 = new THREE.Mesh(braceGeo, mat); b1.position.set(sx, yMid, 0); b1.rotation.x = angle;
        const b2 = new THREE.Mesh(braceGeo, mat); b2.position.set(sx, yMid, 0); b2.rotation.x = -angle;
        const r = new THREE.Mesh(ringGeoZ, mat); r.position.set(sx, yTop, 0);
        g.add(b1, b2, r);
      }
    }
    return g;
  }

  function makeRailing(length, height = 0.28) {
    const g = new THREE.Group();
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(length, 0.038, 0.038), matDarkSteel);
    topBar.position.y = height;
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(length, 0.025, 0.025), matDarkSteel);
    midBar.position.y = height * 0.52;
    g.add(topBar, midBar);
    const posts = Math.max(2, Math.round(length / 0.45) + 1);
    for (let i = 0; i < posts; i++) {
      const px = -length / 2 + (length * i) / (posts - 1);
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.036, height, 0.036), matDarkSteel);
      p.position.set(px, height / 2, 0);
      g.add(p);
    }
    return g;
  }

  /** Cantilevered diagonal street floodlight box mounted on a facade (Images 1 & 2!) */
  function addFacadeLamp(parent, x, y, z, rotY = 0) {
    const lg = new THREE.Group();
    lg.position.set(x, y, z);
    lg.rotation.y = rotY;
    for (const ax of [-0.26, 0.26]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.52), matDarkSteel);
      strut.position.set(ax, 0.14, 0.24);
      strut.rotation.x = 0.45;
      lg.add(strut);
    }
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.10, 0.26), matObsidian);
    hood.position.set(0, 0.0, 0.44);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.20), matWarmGlow);
    bulb.position.set(0, -0.05, 0.44);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), matPoolWarm);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, -y + 0.022, 0.72);
    lg.add(hood, bulb, pool);
    parent.add(lg);
  }

  function add3DWindowBand(parent, w, d, yCenter, bandH, winMat = matBrightWin) {
    // Protrude cleanly past the outer wall core so bright mullioned panes are never buried!
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, bandH, d + 0.04), winMat);
    glass.position.y = yCenter;
    parent.add(glass);
    for (const dy of [-bandH / 2 - 0.04, bandH / 2 + 0.04]) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.09, d + 0.14), matObsidian);
      ledge.position.y = yCenter + dy;
      parent.add(ledge);
    }
    const xCount = Math.max(4, Math.round(w / 0.46));
    for (let i = 0; i <= xCount; i++) {
      const x = -w / 2 + (w * i) / xCount;
      for (const sz of [-(d / 2 + 0.03), d / 2 + 0.03]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, bandH + 0.06, 0.08), matObsidian);
        m.position.set(x, yCenter, sz);
        parent.add(m);
      }
    }
    const zCount = Math.max(3, Math.round(d / 0.46));
    for (let i = 1; i < zCount; i++) {
      const z = -d / 2 + (d * i) / zCount;
      for (const sx of [-(w / 2 + 0.03), w / 2 + 0.03]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, bandH + 0.06, 0.08), matObsidian);
        m.position.set(sx, yCenter, z);
        parent.add(m);
      }
    }
  }

  /** Helper: Concave Parabolic Satellite / Radar Dish (Images 2, 5, 12!) */
  function makeRadarDish(radius = 0.52) {
    const g = new THREE.Group();
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.42, radius * 0.56, 0.28, 12), matDarkSteel);
    ped.position.y = 0.14;
    // Concave parabolic bowl via LatheGeometry
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      pts.push(new THREE.Vector2(t * radius, t * t * radius * 0.55));
    }
    const dish = new THREE.Mesh(
      new THREE.LatheGeometry(pts, 18),
      new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.42, metalness: 0.65, side: THREE.DoubleSide })
    );
    dish.position.y = 0.30;
    const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, radius * 0.65, 8), matPipe);
    feed.position.y = 0.30 + radius * 0.32;
    g.add(ped, dish, feed);
    return g;
  }

  /** 1. TWO-TONE CORPORATE BLOCK (Image 4) */
  function buildCorporateBlock(w = 3.8, d = 3.0, spinners = []) {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.14, d + 0.16), matConcrete);
    plinth.position.y = 0.07;
    g.add(plinth);

    const lowerH = 1.25;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(w, lowerH, d), matBrick);
    lower.position.y = 0.14 + lowerH / 2;
    g.add(lower);

    for (const px of [-w / 2, -w * 0.18, w * 0.18, w / 2]) {
      for (const pz of [-d / 2, d / 2]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.18, lowerH + 0.04, 0.14), matBrick);
        pil.position.set(px, 0.14 + lowerH / 2, pz);
        g.add(pil);
      }
    }

    const step = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.34), matConcrete);
    step.position.set(-0.62, 0.04, d / 2 + 0.16);
    const doorRecess = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.88, 0.14), matObsidian);
    doorRecess.position.set(-0.62, 0.58, d / 2 + 0.02);
    g.add(step, doorRecess);
    addFacadeLamp(g, -0.62, 1.18, d / 2, 0);

    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.12), matDarkSteel);
    winFrame.position.set(0.75, 0.68, d / 2 + 0.02);
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.58, 0.15), matBrightWin);
    winPane.position.set(0.75, 0.68, d / 2 + 0.02);
    g.add(winFrame, winPane);

    const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.84, d * 0.48), matChecker);
    shutter.position.set(w / 2 + 0.02, 0.56, 0.05);
    g.add(shutter);

    const corniceY = 0.14 + lowerH;
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.16, d + 0.24), matConcrete);
    cornice.position.y = corniceY + 0.08;
    g.add(cornice);

    const upperBase = corniceY + 0.16;
    const upperCore = new THREE.Mesh(new THREE.BoxGeometry(w, 1.18, d), matObsidian);
    upperCore.position.y = upperBase + 0.59;
    g.add(upperCore);
    add3DWindowBand(g, w + 0.02, d + 0.02, upperBase + 0.32, 0.36);
    add3DWindowBand(g, w + 0.02, d + 0.02, upperBase + 0.84, 0.36);

    const roofY = upperBase + 1.18;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.14, d + 0.12), matRoof);
    roof.position.y = roofY + 0.07;
    g.add(roof);

    const wellFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.10, 0.85), matDarkSteel);
    wellFrame.position.set(0.15, roofY + 0.16, 0);
    const wellGlass = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.12, 0.70), matWarmGlow);
    wellGlass.position.set(0.15, roofY + 0.16, 0);
    g.add(wellFrame, wellGlass);

    for (const [mx, mz] of [[-w * 0.30, -d * 0.27], [-w * 0.30, d * 0.27], [w * 0.30, -d * 0.27], [w * 0.30, d * 0.27]]) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.26, 12), matDarkSteel);
      stem.position.set(mx, roofY + 0.24, mz);
      const bladeGroup = new THREE.Group();
      bladeGroup.position.set(mx, roofY + 0.32, mz);
      for (let b = 0; b < 3; b++) {
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.07), matPipe);
        bl.rotation.y = (b * Math.PI) / 3;
        bladeGroup.add(bl);
      }
      spinners.push(bladeGroup);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), matDarkSteel);
      cap.position.set(mx, roofY + 0.34, mz);
      g.add(stem, bladeGroup, cap);
    }

    const rfF = makeRailing(w, 0.24); rfF.position.set(0, roofY + 0.14, d / 2);
    const rfB = makeRailing(w, 0.24); rfB.position.set(0, roofY + 0.14, -d / 2);
    const rfL = makeRailing(d, 0.24); rfL.rotation.y = Math.PI / 2; rfL.position.set(-w / 2, roofY + 0.14, 0);
    const rfR = makeRailing(d, 0.24); rfR.rotation.y = Math.PI / 2; rfR.position.set(w / 2, roofY + 0.14, 0);
    g.add(rfF, rfB, rfL, rfR);

    return shadowify(g);
  }

  /** 2. GRAND STEPPED CIVIC TERRACE HALL WITH RETRO BILLBOARDS & VENT PEDESTALS (Images 4, 12, 14!) */
  function buildSteppedTerraceHall(w = 4.6, d = 3.2) {
    const g = new THREE.Group();

    // Raised stone terrace deck + monumental 5-step wide front staircase!
    const terraceH = 0.52;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w, terraceH, d), matBrick);
    deck.position.set(0, terraceH / 2, -0.35);
    g.add(deck);

    const stairW = w * 0.66;
    for (let s = 0; s < 5; s++) {
      const sh = terraceH * ((5 - s) / 5);
      const step = new THREE.Mesh(new THREE.BoxGeometry(stairW, sh, 0.24), matConcrete);
      step.position.set(0, sh / 2, d / 2 - 0.35 + 0.12 + s * 0.22);
      g.add(step);
    }

    // Twin sloped concrete vent buttress pedestals flanking the grand staircase (exact Image 4 detail!)
    for (const sx of [-1, 1]) {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.76, terraceH + 0.34, 0.92), matBrick);
      ped.position.set(sx * (stairW / 2 + 0.42), (terraceH + 0.34) / 2, d / 2 + 0.12);
      const grate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.54), matRoof);
      grate.position.set(sx * (stairW / 2 + 0.42), terraceH + 0.36, d / 2 + 0.12);
      g.add(ped, grate);
    }

    // Main corporate hall sitting back on the raised terrace
    const hallD = d - 0.85;
    const hallH = 1.65;
    const hall = new THREE.Mesh(new THREE.BoxGeometry(w - 0.15, hallH, hallD), matBrick);
    hall.position.set(0, terraceH + hallH / 2, -0.75);
    g.add(hall);

    // Glowing storefront glass panes & recessed iron door facing the terrace
    for (const wx of [-1.2, 1.2]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.82, 0.08), matBrightWin);
      win.position.set(wx, terraceH + 0.52, -0.75 + hallD / 2 + 0.02);
      g.add(win);
    }
    const gate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.92, 0.10), matObsidian);
    gate.position.set(0, terraceH + 0.46, -0.75 + hallD / 2 + 0.02);
    g.add(gate);

    // Slanted ribbed dark-steel roof overhang
    const roofY = terraceH + hallH;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.24, hallD + 0.38), matRoof);
    roof.position.set(0, roofY + 0.12, -0.72);
    g.add(roof);

    // Two giant white-framed retro SYNTH-X billboards mounted cleanly on the visible +X side wall (Image 4!)
    for (const bz of [-1.25, -0.22]) {
      const bPanel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.94, 0.98), matBillboard);
      bPanel.position.set((w - 0.15) / 2 + 0.05, terraceH + 1.05, bz);
      g.add(bPanel);
    }

    return shadowify(g);
  }

  /** 3. RADAR DISH & GIANT RECESSED ROOF-TURBINE COMMS HQ (Images 2, 5, 12!) */
  function buildRadarCommsHQ(w = 4.4, d = 3.6, spinners = []) {
    const g = new THREE.Group();
    const lowH = 1.15;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(w, lowH, d), matBrick);
    lower.position.y = lowH / 2;
    g.add(lower);

    // Warm glowing recessed lobby windows
    for (const wx of [-1.1, 0.9]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.55, 0.08), matBrightWin);
      win.position.set(wx, 0.52, d / 2 + 0.02);
      g.add(win);
    }
    addFacadeLamp(g, 0, 1.05, d / 2, 0);

    // Upper dark steel ribbon-window band
    const upperBase = lowH + 0.10;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.72, d + 0.08), matObsidian);
    upper.position.y = upperBase + 0.36;
    g.add(upper);
    add3DWindowBand(g, w + 0.10, d + 0.10, upperBase + 0.36, 0.34);

    // Sloped mansard dark steel roof framing a GIANT RECESSED 4-BLADE COOLING TURBINE SHAFT!
    const roofY = upperBase + 0.72;
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.34, d + 0.16), matRoof);
    roofDeck.position.y = roofY + 0.17;
    g.add(roofDeck);

    // Deep dark square turbine shaft housing in center-left of roof (exact Image 5!)
    const shaftWell = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 1.55), matObsidian);
    shaftWell.position.set(-0.6, roofY + 0.35, 0);
    g.add(shaftWell);

    const bigTurbine = new THREE.Group();
    bigTurbine.position.set(-0.6, roofY + 0.42, 0);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), matDarkSteel);
    bigTurbine.add(hub);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.04, 0.22), matPipe);
      blade.rotation.y = (b * Math.PI) / 4;
      bigTurbine.add(blade);
    }
    spinners.push(bigTurbine);
    g.add(bigTurbine);

    // Twin Concave Parabolic Satellite / Radar Dishes mounted on opposite roof corners!
    const dish1 = makeRadarDish(0.56);
    dish1.position.set(1.35, roofY + 0.34, -0.95);
    dish1.rotation.z = -0.35;
    const dish2 = makeRadarDish(0.46);
    dish2.position.set(1.25, roofY + 0.34, 0.95);
    dish2.rotation.x = 0.3;
    g.add(dish1, dish2);

    return shadowify(g);
  }

  /** 4. PYRAMID GLASS SKYLIGHT & TWIN PRESSURE-DOME BUNKER (Image 13!) */
  function buildPyramidBunker(w = 4.2, d = 3.4) {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.42, d + 0.14), matBrick);
    plinth.position.y = 0.21;
    g.add(plinth);
    const h = 1.65;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.42, d), matObsidian);
    base.position.y = 0.42 + (h - 0.42) / 2;
    g.add(base);
    add3DWindowBand(g, w, d, 0.96, 0.36);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.14, d + 0.12), matRoof);
    roof.position.y = h + 0.07;
    g.add(roof);

    // Iconic Faceted Glass Pyramid Skylight in center of roof!
    const pyrGlass = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 0.88, 4),
      new THREE.MeshStandardMaterial({
        color: 0xcbdcf0,
        emissive: 0x3b6ea5,
        emissiveIntensity: 0.55,
        roughness: 0.16,
        metalness: 0.65,
      })
    );
    pyrGlass.rotation.y = Math.PI / 4;
    pyrGlass.position.set(-0.4, h + 0.56, 0);
    const pyrWire = new THREE.Mesh(
      new THREE.ConeGeometry(1.18, 0.90, 4),
      new THREE.MeshBasicMaterial({ color: 0x1b2029, wireframe: true })
    );
    pyrWire.rotation.y = Math.PI / 4;
    pyrWire.position.set(-0.4, h + 0.56, 0);
    g.add(pyrGlass, pyrWire);

    // Twin Large Hemispherical Industrial Pressure Domes with warning beacons!
    for (const dz of [-0.75, 0.75]) {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.64, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        matDarkSteel
      );
      dome.position.set(1.22, h + 0.14, dz);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      dot.position.set(1.22, h + 0.78, dz);
      g.add(dome, dot);
    }

    return shadowify(g);
  }

  /** 5. SECURITY CHECKPOINT GATEHOUSE ARCH STRADDLING A ROADWAY (Images 6, 8, 9!) */
  function buildCheckpointGate(roadSpan = 3.8) {
    const g = new THREE.Group();
    const clearH = 2.15;

    // Twin X-braced watchtowers flanking the avenue + yellow/black hazard checkpoint booths
    for (const sx of [-1, 1]) {
      const tx = sx * (roadSpan / 2 + 0.55);
      const pil = makeLatticePillar(clearH + 0.8, 0.78, matDarkSteel);
      pil.position.set(tx, 0, 0);
      const booth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 1.05), matHazard);
      booth.position.set(tx, 0.325, 0);
      const topBox = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.65, 1.05), matObsidian);
      topBox.position.set(tx, clearH + 1.12, 0);
      const topWin = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.22, 0.72), matWarmGlow);
      topWin.position.set(tx, clearH + 1.16, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.35, 4), matRoof);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(tx, clearH + 1.62, 0);
      g.add(pil, booth, topBox, topWin, roof);
    }

    // Overhead guarded sky-walkway spanning directly over the traffic lanes!
    const span = new THREE.Mesh(new THREE.BoxGeometry(roadSpan + 0.4, 0.52, 0.92), matDarkSteel);
    span.position.y = clearH + 0.26;
    const spanWin = new THREE.Mesh(new THREE.BoxGeometry(roadSpan - 0.3, 0.20, 0.96), matBrightWin);
    spanWin.position.y = clearH + 0.30;
    const hazTrim = new THREE.Mesh(new THREE.BoxGeometry(roadSpan + 0.2, 0.14, 0.96), matHazard);
    hazTrim.position.y = clearH + 0.04;
    g.add(span, spanWin, hazTrim);

    return shadowify(g);
  }

  /** 6. FENCED URBAN PARK WITH OLIVE-OCHRE TURF & STYLIZED 3D TREES (Images 11, 13, 14!) */
  function buildUrbanPark(w = 4.6, d = 4.2, seed = 1) {
    const g = new THREE.Group();
    const turf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.08, d - 0.2), matGrass);
    turf.position.y = 0.04;
    g.add(turf);

    // Paved stone cross-walkways & benches inside the park so it feels lived in!
    const pathX = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, 0.095, 0.62), matConcrete);
    pathX.position.y = 0.048;
    const pathZ = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.095, d - 0.18), matConcrete);
    pathZ.position.y = 0.048;
    g.add(pathX, pathZ);
    for (const [bx, bz, ry] of [[-0.85, 0.52, 0], [0.85, -0.52, Math.PI]]) {
      const b = buildBench();
      b.position.set(bx, 0.08, bz);
      b.rotation.y = ry;
      g.add(b);
    }

    // Iron perimeter fencing around the park with an entrance gap on front
    const fB = makeRailing(w, 0.52); fB.position.set(0, 0.06, -d / 2);
    const fL = makeRailing(d, 0.52); fL.rotation.y = Math.PI / 2; fL.position.set(-w / 2, 0.06, 0);
    const fR = makeRailing(d, 0.52); fR.rotation.y = Math.PI / 2; fR.position.set(w / 2, 0.06, 0);
    const fF1 = makeRailing(w * 0.35, 0.52); fF1.position.set(-w * 0.32, 0.06, d / 2);
    const fF2 = makeRailing(w * 0.35, 0.52); fF2.position.set(w * 0.32, 0.06, d / 2);
    g.add(fB, fL, fR, fF1, fF2);

    // Cyberpunk emerald-teal stylized urban trees + glowing cyan path lights
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x2a3342, roughness: 0.8 });
    const leafColors = [0x155e54, 0x115e59, 0x166534];
    const treeSpots = [
      [-1.3, -1.1], [0.2, -1.2], [1.4, -0.9],
      [-1.2, 0.8], [1.2, 0.9],
    ];
    treeSpots.forEach(([tx, tz], i) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0.08, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.10, 0.65, 7), trunkMat);
      trunk.position.y = 0.32;
      const leafMat = new THREE.MeshStandardMaterial({ color: leafColors[(i + seed) % leafColors.length], roughness: 0.88 });
      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), leafMat);
      c1.position.set(0, 0.78, 0);
      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.30, 0), leafMat);
      c2.position.set(0.22, 0.68, 0.12);
      const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), leafMat);
      c3.position.set(-0.20, 0.72, -0.14);
      tg.add(trunk, c1, c2, c3);
      g.add(tg);
    });

    return shadowify(g);
  }

  /** 7. TERRACED MULTI-TIER INDUSTRIAL PIPE BANK (Image 8!) */
  function buildTerracedPipes(w = 4.2, d = 3.8) {
    const g = new THREE.Group();
    // 3 stepped concrete retaining levels with heavy parallel metallic pipes turning 90 degrees!
    for (let tier = 0; tier < 3; tier++) {
      const y = 0.16 + tier * 0.26;
      const padW = w - tier * 0.75;
      const padD = d - tier * 0.75;
      const step = new THREE.Mesh(new THREE.BoxGeometry(padW, 0.26, padD), matConcrete);
      step.position.set(-tier * 0.35, y - 0.13, -tier * 0.35);
      g.add(step);

      // Parallel pipe along front (+Z) & right (+X) edges of each terrace
      const pZ = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, padW, 12), matPipe);
      pZ.rotation.z = Math.PI / 2;
      pZ.position.set(-tier * 0.35, y + 0.08, -tier * 0.35 + padD / 2 - 0.18);
      const pX = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, padD, 12), matPipe);
      pX.rotation.x = Math.PI / 2;
      pX.position.set(-tier * 0.35 + padW / 2 - 0.18, y + 0.08, -tier * 0.35);
      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), matDarkSteel);
      elbow.position.set(-tier * 0.35 + padW / 2 - 0.18, y + 0.08, -tier * 0.35 + padD / 2 - 0.18);
      g.add(pZ, pX, elbow);
    }
    return shadowify(g);
  }

  /** 8. STANDALONE TRUSS WATCHTOWER (Images 6 & 11!) */
  function buildWatchtower() {
    const g = new THREE.Group();
    const pil = makeLatticePillar(2.2, 0.72, matOlivePylon);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.65, 1.05), matDarkSteel);
    box.position.y = 2.52;
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.18, 1.08), matWarmGlow);
    win.position.y = 2.56;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.86, 0.32, 4), matRoof);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 3.0;
    g.add(pil, box, win, cap);
    return shadowify(g);
  }

  /** Warehouse, Atrium, Floodlight Pylon, Skybridge, Monorail, Pipe Trench (kept & polished!) */
  function buildWarehouseHall(w = 3.8, d = 2.6) {
    const g = new THREE.Group();
    const wallH = 1.50;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), matObsidian);
    base.position.y = wallH / 2;
    g.add(base);
    for (let x = -w / 2 + 0.22; x <= w / 2 - 0.22; x += 0.56) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.14, wallH + 0.04, d + 0.18), matConcrete);
      rib.position.set(x, wallH / 2, 0);
      g.add(rib);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 0.12), matRust);
    door.position.set(0, 0.48, d / 2 + 0.02);
    const hazTop = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.14, 0.16), matHazard);
    hazTop.position.set(0, 1.02, d / 2 + 0.04);
    g.add(door, hazTop);
    addFacadeLamp(g, 0, 1.25, d / 2, 0);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.14, d * 0.68), matRoof);
    canopy.position.set(0, wallH + 0.26, d * 0.22);
    canopy.rotation.x = 0.25;
    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.58, d * 0.52), matDarkSteel);
    upperDeck.position.set(0, wallH + 0.30, -d * 0.24);
    const clWin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.26, 0.08), matBrightWin);
    clWin.position.set(0, wallH + 0.35, 0.03);
    const overFrame = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.24, 0.04, 0.72),
      new THREE.MeshBasicMaterial({ color: 0x3b4452, wireframe: true })
    );
    overFrame.position.set(0, wallH - 0.04, d / 2 + 0.36);
    const blower = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.54, 14), matPipe);
    blower.rotation.z = Math.PI / 2;
    blower.position.set(-w * 0.26, wallH + 0.76, -d * 0.22);
    g.add(canopy, upperDeck, clWin, overFrame, blower);
    return shadowify(g);
  }

  function buildAtriumBunker(w = 3.8, d = 2.8) {
    const g = new THREE.Group();
    const h = 1.55;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matBrick);
    body.position.y = h / 2;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.36, d + 0.18), matRoof);
    cap.position.y = h + 0.18;
    g.add(body, cap);
    const vaultMat = new THREE.MeshStandardMaterial({ color: 0xa8b8c8, emissive: 0x475569, emissiveIntensity: 0.42, roughness: 0.2, metalness: 0.65 });
    for (const vx of [-0.95, 0, 0.95]) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, d * 0.72, 14, 1, false, 0, Math.PI), vaultMat);
      cyl.rotation.z = Math.PI / 2; cyl.rotation.y = Math.PI / 2;
      cyl.position.set(vx, h + 0.36, 0);
      g.add(cyl);
    }
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.92, 0.10), matBrightWin);
    win.position.set(-0.65, 0.58, d / 2 + 0.02);
    g.add(win);
    addFacadeLamp(g, -0.65, 1.18, d / 2, 0);
    return shadowify(g);
  }

  function buildFloodlightPylon(warm = false) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.28, 0.74), matHazard);
    base.position.y = 0.14;
    const mastH = 2.75;
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.30, mastH, 0.30), matOlivePylon);
    mast.position.y = 0.28 + mastH / 2;
    g.add(base, mast);
    for (let y = 0.45; y < 2.85; y += 0.22) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.18), matDarkSteel);
      rung.position.set(0.21, y, 0);
      g.add(rung);
    }
    const headY = 3.05;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.56, 0.44, 8), matDarkSteel);
    ring.position.y = headY;
    const spire = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.55, 0.20), matDarkSteel);
    spire.position.y = headY + 0.44;
    g.add(ring, spire);
    const glowMat = warm ? matWarmGlow : matGreenGlow;
    const poolMat = warm ? matPoolWarm : matPoolGreen;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const dx = Math.cos(a), dz = Math.sin(a);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.07, 0.07), matDarkSteel);
      arm.position.set(dx * 0.65, headY + 0.05, dz * 0.65); arm.rotation.y = -a;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.62), matDarkSteel);
      hood.position.set(dx * 0.96, headY - 0.04, dz * 0.96); hood.rotation.y = -a;
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.54), glowMat);
      bulb.position.set(dx * 0.96, headY - 0.095, dz * 0.96); bulb.rotation.y = -a;
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), poolMat);
      pool.rotation.x = -Math.PI / 2; pool.position.set(dx * 1.18, 0.024, dz * 1.18);
      g.add(arm, hood, bulb, pool);
    }
    return shadowify(g);
  }

  function buildSkybridge(spanLength = 6.2, deckW = 2.1, withStairs = true) {
    const g = new THREE.Group();
    const deckH = 2.40;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(spanLength, 0.24, deckW), matRust);
    deck.position.y = deckH;
    g.add(deck);
    const r1 = makeRailing(spanLength, 0.36); r1.position.set(0, deckH + 0.12, deckW / 2 - 0.05);
    const r2 = makeRailing(spanLength, 0.36); r2.position.set(0, deckH + 0.12, -deckW / 2 + 0.05);
    g.add(r1, r2);
    for (let x = -spanLength / 2 + 0.5; x <= spanLength / 2 - 0.5; x += 0.95) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.14), matWarmGlow);
      lamp.position.set(x, deckH - 0.14, deckW / 2 - 0.16);
      g.add(lamp);
    }
    for (const px of [-spanLength * 0.41, spanLength * 0.41]) {
      const pil = makeLatticePillar(deckH - 0.1, 0.66, matDarkSteel); pil.position.set(px, 0, 0);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.20, 0.84), matHazard); foot.position.set(px, 0.10, 0);
      g.add(pil, foot);
    }
    if (withStairs) {
      // REAL STEPPED PEDESTRIAN STAIRCASE (actual horizontal treads + landing, no weird "slide"!)
      const stairX = -spanLength * 0.41;
      const steps = 11;
      const runTotal = 2.45;
      const treadD = runTotal / steps;
      const stepH = deckH / steps;
      const startZ = deckW / 2;
      for (let i = 0; i < steps; i++) {
        const sy = deckH - (i + 0.5) * stepH;
        const sz = startZ + (i + 0.5) * treadD;
        const tread = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, treadD + 0.04), matDarkSteel);
        tread.position.set(stairX, sy, sz);
        g.add(tread);
      }
      // Side steel stair stringers & slim handrails
      const diagLen = Math.hypot(runTotal, deckH);
      const slopeAng = Math.atan2(deckH, runTotal);
      for (const sx of [-0.39, 0.39]) {
        const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, diagLen), matRust);
        stringer.position.set(stairX + sx, deckH * 0.5 - 0.05, startZ + runTotal * 0.5);
        stringer.rotation.x = slopeAng;
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.04, diagLen), matDarkSteel);
        rail.position.set(stairX + sx, deckH * 0.5 + 0.34, startZ + runTotal * 0.5);
        rail.rotation.x = slopeAng;
        g.add(stringer, rail);
      }
      // Support stanchion under mid-flight
      const midPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, deckH * 0.5, 0.08), matDarkSteel);
      midPost.position.set(stairX, deckH * 0.25, startZ + runTotal * 0.5);
      g.add(midPost);
    }
    return shadowify(g);
  }

  function buildMonorailTrack(length = 26) {
    const g = new THREE.Group();
    const yH = 3.35;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(length, 0.28, 0.72), matObsidian);
    beam.position.y = yH;
    const guide = new THREE.Mesh(new THREE.BoxGeometry(length, 0.07, 0.14), matNeonCyan);
    guide.position.y = yH + 0.16;
    guide.userData.noShadow = true;
    const underStrip = new THREE.Mesh(new THREE.BoxGeometry(length, 0.05, 0.76), matNeonCyan);
    underStrip.position.y = yH - 0.15;
    underStrip.userData.noShadow = true;
    g.add(beam, guide, underStrip);
    // Iconic Tron: Uprising angled Y-shaped futuristic skyway pylons (Reference Image 3!)
    for (let x = -length / 2 + 2.5; x <= length / 2 - 2.5; x += 6.2) {
      if (Math.abs(x) < 2.0) continue;
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.28, yH * 0.56, 0.34), matDarkSteel);
      stem.position.set(x, yH * 0.28, 0);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.66), matObsidian);
      foot.position.set(x, 0.08, 0);
      const footGlow = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.05, 0.70), matNeonCyan);
      footGlow.position.set(x, 0.17, 0);
      footGlow.userData.noShadow = true;
      for (const sx of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.85, 0.28), matDarkSteel);
        arm.position.set(x + sx * 0.42, yH * 0.74, 0);
        arm.rotation.z = -sx * 0.44;
        g.add(arm);
      }
      g.add(stem, foot, footGlow);
    }
    return shadowify(g);
  }

  /**
   * Mathematically Exact C1-Continuous Closed-Loop Elevated Mag-Lev Circuit!
   * Uses 4 exact straight segments + 4 exact circular quarter-arcs parameterized by true arc length
   * (zero spline overshoot, zero corner wobble or whip!).
   */
  function buildMonorailLoop({
    minX = -39.4,
    maxX = 39.4,
    minZ = -39.4,
    maxZ = 18.35,
    radius = 5.0,
    yH = 3.35,
    stationX = 5.0,
    stations = null,
  } = {}) {
    const g = new THREE.Group();
    const R = radius;
    const wStraight = (maxX - minX) - 2 * R;
    const dStraight = (maxZ - minZ) - 2 * R;
    const arcLen = Math.PI * 0.5 * R;

    const pieces = [
      { kind: "line", len: wStraight, x0: minX + R, z0: maxZ, x1: maxX - R, z1: maxZ, tx: 1, tz: 0 },
      { kind: "arc", len: arcLen, cx: maxX - R, cz: maxZ - R, a0: Math.PI * 0.5, a1: 0 },
      { kind: "line", len: dStraight, x0: maxX, z0: maxZ - R, x1: maxX, z1: minZ + R, tx: 0, tz: -1 },
      { kind: "arc", len: arcLen, cx: maxX - R, cz: minZ + R, a0: 0, a1: -Math.PI * 0.5 },
      { kind: "line", len: wStraight, x0: maxX - R, z0: minZ, x1: minX + R, z1: minZ, tx: -1, tz: 0 },
      { kind: "arc", len: arcLen, cx: minX + R, cz: minZ + R, a0: -Math.PI * 0.5, a1: -Math.PI },
      { kind: "line", len: dStraight, x0: minX, z0: minZ + R, x1: minX, z1: maxZ - R, tx: 0, tz: 1 },
      { kind: "arc", len: arcLen, cx: minX + R, cz: maxZ - R, a0: Math.PI, a1: Math.PI * 0.5 },
    ];

    let totalLen = 0;
    for (const pc of pieces) {
      pc.s0 = totalLen;
      totalLen += pc.len;
      pc.s1 = totalLen;
    }

    const evalAtDist = (rawS) => {
      const s = ((rawS % totalLen) + totalLen) % totalLen;
      for (const pc of pieces) {
        if (s <= pc.s1 || pc === pieces[pieces.length - 1]) {
          const t = Math.max(0, Math.min(1, (s - pc.s0) / pc.len));
          if (pc.kind === "line") {
            return {
              x: pc.x0 + (pc.x1 - pc.x0) * t,
              y: yH,
              z: pc.z0 + (pc.z1 - pc.z0) * t,
              tx: pc.tx,
              tz: pc.tz,
            };
          }
          const a = pc.a0 + (pc.a1 - pc.a0) * t;
          // Sweep is always negative (-PI/2), so derivative d/dt(cos a, sin a) = (sin a, -cos a)
          return {
            x: pc.cx + Math.cos(a) * R,
            y: yH,
            z: pc.cz + Math.sin(a) * R,
            tx: Math.sin(a),
            tz: -Math.cos(a),
          };
        }
      }
      return { x: minX + R, y: yH, z: maxZ, tx: 1, tz: 0 };
    };

    const curve = {
      getPointAt(u) {
        const e = evalAtDist(u * totalLen);
        return new THREE.Vector3(e.x, e.y, e.z);
      },
      getTangentAt(u) {
        const e = evalAtDist(u * totalLen);
        return new THREE.Vector3(e.tx, 0, e.tz);
      },
      evalAtDist,
    };

    // Build crisp continuous dark-obsidian track beam + glowing cyan top & bottom rails along the exact loop
    const segStep = 1.25;
    const samples = Math.round(totalLen / segStep);
    for (let i = 0; i < samples; i++) {
      const p0 = evalAtDist((i / samples) * totalLen);
      const p1 = evalAtDist((((i + 1) % samples) / samples) * totalLen);
      const mx = (p0.x + p1.x) * 0.5;
      const mz = (p0.z + p1.z) * 0.5;
      const segLen = Math.hypot(p1.x - p0.x, p1.z - p0.z) + 0.08;
      const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);

      const segGroup = new THREE.Group();
      segGroup.position.set(mx, yH, mz);
      segGroup.rotation.y = yaw;

      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, segLen), matObsidian);
      const guide = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, segLen), matNeonCyan);
      guide.position.y = 0.16;
      guide.userData.noShadow = true;
      const under = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, segLen), matNeonCyan);
      under.position.y = -0.15;
      under.userData.noShadow = true;
      segGroup.add(beam, guide, under);
      g.add(segGroup);
    }

    const stationList = Array.isArray(stations) && stations.length > 0
      ? stations
      : [{ x: stationX, z: maxZ, rotY: 0 }];

    // Angled Y-shaped futuristic skyway pylons spaced cleanly along the circuit
    const pylonCount = Math.floor(totalLen / 8.0);
    for (let i = 0; i < pylonCount; i++) {
      const e = evalAtDist((i / pylonCount) * totalLen);
      // Skip pylons inside any of the District Monorail Stations or inside the East Canal water channel
      if (stationList.some((st) => Math.hypot(e.x - st.x, e.z - st.z) < 3.8)) continue;
      if ((Math.abs(e.z - maxZ) < 1.2 || Math.abs(e.z - minZ) < 1.2) && e.x > 21.4 && e.x < 28.6) continue;

      const pg = new THREE.Group();
      pg.position.set(e.x, 0, e.z);
      pg.rotation.y = Math.atan2(e.tx, e.tz);

      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.32, yH * 0.56, 0.28), matDarkSteel);
      stem.position.y = yH * 0.28;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 0.64), matObsidian);
      foot.position.y = 0.08;
      const footGlow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.68), matNeonCyan);
      footGlow.position.y = 0.17;
      footGlow.userData.noShadow = true;
      for (const sz of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.82, 0.20), matDarkSteel);
        arm.position.set(0, yH * 0.74, sz * 0.40);
        arm.rotation.x = sz * 0.42;
        pg.add(arm);
      }
      pg.add(stem, foot, footGlow);
      g.add(pg);
    }

    // Exact arc-length u for every station on the 4 straight ring legs!
    const computeStationU = (st) => {
      for (const pc of [pieces[0], pieces[2], pieces[4], pieces[6]]) {
        if (pc.tx !== 0 && Math.abs(st.z - pc.z0) < 0.8) {
          const along = pc.tx > 0 ? st.x - pc.x0 : pc.x0 - st.x;
          if (along >= 0 && along <= pc.len) return (pc.s0 + along) / totalLen;
        }
        if (pc.tz !== 0 && Math.abs(st.x - pc.x0) < 0.8) {
          const along = pc.tz > 0 ? st.z - pc.z0 : pc.z0 - st.z;
          if (along >= 0 && along <= pc.len) return (pc.s0 + along) / totalLen;
        }
      }
      return Math.max(0, Math.min(1, (stationX - (minX + R)) / totalLen));
    };
    const stationUs = stationList.map(computeStationU);
    const stationU = stationUs[0] ?? 0;
    return { group: shadowify(g), curve, totalLen, stationU, stationUs };
  }

  /** Single Articulated Mag-Lev Bullet Car ("lead" | "mid" | "tail") aligned along +Z for curve tangent tracking! */
  function buildMonorailCar(role = "mid") {
    const g = new THREE.Group();
    const matShell = new THREE.MeshStandardMaterial({ color: 0x263144, roughness: 0.24, metalness: 0.85 });
    const matTrim = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.88 });
    const car = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.54, 1.90), matShell);
    car.position.set(0, 0.40, 0);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.81, 0.20, 1.66), matCoolWin);
    win.position.set(0, 0.46, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 1.74), matTrim);
    roof.position.set(0, 0.70, 0);
    const magGlow = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 1.84), matNeonCyan);
    magGlow.position.set(0, 0.14, 0);
    magGlow.userData.noShadow = true;
    g.add(car, win, roof, magGlow);

    if (role === "lead") {
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.36, 0.58), matShell);
      nose.position.set(0, 0.32, 1.12);
      nose.rotation.x = 0.35;
      const headGlow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.10), matNeonCyan);
      headGlow.position.set(0, 0.26, 1.38);
      headGlow.userData.noShadow = true;
      g.add(nose, headGlow);
    } else if (role === "tail") {
      const tailNose = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.34, 0.42), matShell);
      tailNose.position.set(0, 0.34, -1.04);
      tailNose.rotation.x = -0.28;
      const tailGlow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.10), matNeonMagenta);
      tailGlow.position.set(0, 0.34, -1.24);
      tailGlow.userData.noShadow = true;
      g.add(tailNose, tailGlow);
    }
    return shadowify(g);
  }

  function buildMonorailTrain() {
    // Sleek Futuristic Mag-Lev Bullet Train with glowing cyan levitation rail & aerodynamic nose/tail!
    const g = new THREE.Group();
    const matShell = new THREE.MeshStandardMaterial({ color: 0x263144, roughness: 0.24, metalness: 0.85 });
    const matTrim = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.88 });
    for (let c = -1; c <= 1; c++) {
      const car = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.54, 0.78), matShell);
      car.position.set(c * 2.0, 0.40, 0);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.20, 0.81), matCoolWin);
      win.position.set(c * 2.0, 0.46, 0);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.08, 0.64), matTrim);
      roof.position.set(c * 2.0, 0.70, 0);
      const magGlow = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.06, 0.84), matNeonCyan);
      magGlow.position.set(c * 2.0, 0.14, 0);
      magGlow.userData.noShadow = true;
      g.add(car, win, roof, magGlow);
    }
    // Aerodynamic angled bullet nose & glowing cyan/magenta lead/tail bars
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.72), matShell);
    nose.position.set(3.12, 0.32, 0);
    nose.rotation.z = -0.35;
    const headGlow = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 0.62), matNeonCyan);
    headGlow.position.set(3.38, 0.26, 0);
    headGlow.userData.noShadow = true;
    const tailGlow = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 0.62), matNeonMagenta);
    tailGlow.position.set(-3.00, 0.36, 0);
    tailGlow.userData.noShadow = true;
    g.add(nose, headGlow, tailGlow);
    return shadowify(g);
  }

  function buildPipeTrench(w = 3.4, d = 3.4) {
    const g = new THREE.Group();
    const bed = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.04, d - 0.12), new THREE.MeshStandardMaterial({ color: 0x161a1f, roughness: 0.85 }));
    bed.position.y = 0.03;
    g.add(bed);
    const rimH = 0.28;
    for (const [ox, oz, sx, sz] of [[0, -d / 2, w + 0.16, 0.18], [0, d / 2, w + 0.16, 0.18], [-w / 2, 0, 0.18, d], [w / 2, 0, 0.18, d]]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, rimH, sz), matConcrete);
      wall.position.set(ox, rimH / 2, oz);
      g.add(wall);
    }
    const flangeGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12);
    for (const offset of [-0.72, 0.0, 0.72]) {
      const pX = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, w - 0.12, 14), matPipe);
      pX.rotation.z = Math.PI / 2; pX.position.set(0, 0.21, offset);
      const pZ = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, d - 0.12, 14), matPipe);
      pZ.rotation.x = Math.PI / 2; pZ.position.set(offset, 0.21, 0);
      const fl = new THREE.Mesh(flangeGeo, matDarkSteel); fl.position.set(offset, 0.21, offset);
      g.add(pX, pZ, fl);
    }
    return shadowify(g);
  }

  // =========================================================================
  // REDESIGNED BADASS CYBERPUNK VEHICLES (No more silly jellybeans!)
  // =========================================================================

  /** 14. LOW-SLUNG ANGULAR WEDGE INTERCEPTOR / BLADE RUNNER SPINNER COUPE */
  function buildSpinnerCar(bodyHex = 0x5c6d82, tailHex = 0xf43f5e) {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.34, metalness: 0.65 });

    // Wide low wedge chassis + angled nose hood
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.20, 1.58), paint);
    lower.position.set(0, 0.20, 0);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.14, 0.58), paint);
    nose.position.set(0, 0.28, 0.46);
    nose.rotation.x = 0.22;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.22, 0.74), matCockpit);
    cabin.position.set(0, 0.37, -0.05);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.56), paint);
    roof.position.set(0, 0.49, -0.10);
    // Rear louvered deck & subtle spoiler fin
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.42), matDarkSteel);
    deck.position.set(0, 0.32, -0.54);
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 0.12), paint);
    spoiler.position.set(0, 0.44, -0.72);
    g.add(lower, nose, cabin, roof, deck, spoiler);

    // 4 chunky low-profile wheels with metallic rims tucked into arches
    const wGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12);
    wGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.135, 10);
    hubGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.42, 0.46], [0.42, 0.46], [-0.42, -0.46], [0.42, -0.46]]) {
      const wheel = new THREE.Mesh(wGeo, matTire);
      wheel.position.set(wx, 0.14, wz);
      const hub = new THREE.Mesh(hubGeo, matHub);
      hub.position.set(wx, 0.14, wz);
      g.add(wheel, hub);
    }

    // Razor-sharp twin amber headlights & continuous cyberpunk rear LED tailbar!
    const headL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.06), matWarmGlow);
    headL.position.set(-0.24, 0.24, 0.79);
    const headR = headL.clone(); headR.position.x = 0.24;
    const tailBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.07, 0.06),
      new THREE.MeshBasicMaterial({ color: tailHex })
    );
    tailBar.position.set(0, 0.28, -0.79);
    g.add(headL, headR, tailBar);

    return shadowify(g);
  }

  /** 15. HEAVY 6-WHEEL ARMORED CORPORATE ENFORCER APC / POLICE VAN */
  function buildArmoredAPC(isPolice = true) {
    const g = new THREE.Group();
    const armor = new THREE.MeshStandardMaterial({ color: isPolice ? 0x364459 : 0x4b564a, roughness: 0.44, metalness: 0.56 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.46, 1.85), armor);
    hull.position.set(0, 0.42, -0.05);
    const slopedNose = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.34, 0.48), armor);
    slopedNose.position.set(0, 0.36, 0.92);
    slopedNose.rotation.x = 0.42;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.20, 0.08), matCockpit);
    windshield.position.set(0, 0.56, 0.86);
    windshield.rotation.x = -0.28;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.09, 1.65), isPolice ? matBrightWin : matHazard);
    stripe.position.set(0, 0.38, -0.05);
    g.add(hull, slopedNose, windshield, stripe);

    // 6 heavy armored wheels with silver hubs
    const wGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12);
    wGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.155, 10);
    hubGeo.rotateZ(Math.PI / 2);
    for (const wz of [0.68, 0.0, -0.66]) {
      for (const wx of [-0.47, 0.47]) {
        const w = new THREE.Mesh(wGeo, matTire);
        w.position.set(wx, 0.18, wz);
        const h = new THREE.Mesh(hubGeo, matHub);
        h.position.set(wx, 0.18, wz);
        g.add(w, h);
      }
    }

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.07, 0.06), matWarmGlow);
    head.position.set(0, 0.30, 1.15);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 0.06), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    tail.position.set(0, 0.38, -0.98);
    g.add(head, tail);

    if (isPolice) {
      const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.14), new THREE.MeshBasicMaterial({ color: 0xff2244 }));
      redBar.position.set(-0.16, 0.70, 0.35);
      const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.14), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      blueBar.position.set(0.16, 0.70, 0.35);
      g.userData.sirenRed = redBar;
      g.userData.sirenBlue = blueBar;
      g.add(redBar, blueBar);
    }
    return shadowify(g);
  }

  /** 16. INDUSTRIAL FLATBED CARGO HAULER TRUCK */
  function buildCargoHauler() {
    const g = new THREE.Group();
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x6b4c3b, roughness: 0.55, metalness: 0.45 });
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 0.68), cabMat);
    cab.position.set(0, 0.48, 0.68);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.08), matCockpit);
    win.position.set(0, 0.60, 1.01);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.12, 1.38), matDarkSteel);
    bed.position.set(0, 0.24, -0.35);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.54, 1.20), matRust);
    crate.position.set(0, 0.56, -0.38);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.87, 0.10, 1.22), matHazard);
    band.position.set(0, 0.42, -0.38);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 0.05), matWarmGlow);
    head.position.set(0, 0.30, 1.03);
    g.add(cab, win, bed, crate, band, head);

    const wGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.14, 12);
    wGeo.rotateZ(Math.PI / 2);
    for (const wz of [0.68, -0.15, -0.72]) {
      for (const wx of [-0.47, 0.47]) {
        const w = new THREE.Mesh(wGeo, matTire);
        w.position.set(wx, 0.17, wz);
        g.add(w);
      }
    }
    return shadowify(g);
  }

  /** 16b. TRON CYBERPUNK LIGHT CYCLE (Hubless Glowing Wheels, Crouched Rider & Neon Light-Ribbon Trail!) */
  function buildLightCycle(neonHex = 0x22d3ee, withTrail = false) {
    const g = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x161b26, roughness: 0.24, metalness: 0.82 });
    const neonMat = new THREE.MeshBasicMaterial({ color: neonHex });

    // Massive wide Tron-style hubless front & rear wheels with glowing neon rim rings on both sides!
    const tireGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.22, 16);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.TorusGeometry(0.17, 0.032, 8, 20);
    rimGeo.rotateY(Math.PI / 2);
    for (const wz of [0.54, -0.54]) {
      const tire = new THREE.Mesh(tireGeo, matTire);
      tire.position.set(0, 0.24, wz);
      const rimL = new THREE.Mesh(rimGeo, neonMat);
      rimL.position.set(-0.115, 0.24, wz);
      rimL.userData.noShadow = true;
      const rimR = new THREE.Mesh(rimGeo, neonMat);
      rimR.position.set(0.115, 0.24, wz);
      rimR.userData.noShadow = true;
      g.add(tire, rimL, rimR);
    }

    // Sleek low-slung aerodynamic obsidian body chassis + arched canopy cowling
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.92), hullMat);
    chassis.position.set(0, 0.30, 0.0);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.20, 0.44), hullMat);
    nose.position.set(0, 0.36, 0.46);
    nose.rotation.x = 0.32;
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.16, 0.48), matCockpit);
    fairing.position.set(0, 0.48, 0.24);
    fairing.rotation.x = 0.28;
    // Razor-sharp glowing neon side strips running along the bike flank!
    for (const sx of [-0.17, 0.17]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 1.02), neonMat);
      strip.position.set(sx, 0.34, 0.02);
      strip.userData.noShadow = true;
      g.add(strip);
    }
    const headLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.06), neonMat);
    headLight.position.set(0, 0.36, 0.72);
    headLight.userData.noShadow = true;
    g.add(chassis, nose, fairing, headLight);

    // Forward-leaning cyberpunk rider in dark armored suit + glowing neon helmet visor!
    const riderBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.36), hullMat);
    riderBack.position.set(0, 0.56, -0.06);
    riderBack.rotation.x = 0.48;
    const spineGlow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.30), neonMat);
    spineGlow.position.set(0, 0.64, -0.08);
    spineGlow.rotation.x = 0.48;
    spineGlow.userData.noShadow = true;
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), hullMat);
    helmet.position.set(0, 0.66, 0.14);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.10), neonMat);
    visor.position.set(0, 0.66, 0.21);
    visor.userData.noShadow = true;
    g.add(riderBack, spineGlow, helmet, visor);

    // Iconic glowing translucent Tron Light-Ribbon Wall trailing behind the rear wheel!
    if (withTrail) {
      const trailCore = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.38, 2.85),
        new THREE.MeshBasicMaterial({
          color: neonHex,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      trailCore.position.set(0, 0.24, -2.12);
      trailCore.userData.noShadow = true;

      const trailTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.05, 2.85),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      trailTop.position.set(0, 0.43, -2.12);
      trailTop.userData.noShadow = true;
      g.add(trailCore, trailTop);
    }

    return shadowify(g);
  }

  // =========================================================================
  // REDESIGNED PROPORTIONED HUMANOID CHARACTERS (No more snowman cones!)
  // =========================================================================

  /** 17. PROPERLY PROPORTIONED LOW-POLY STYLIZED AGENT OR CIVILIAN */
  function buildPerson({ coatHex = 0x1d232b, pantsHex = 0x16191f, hairHex = 0x1a1410, isAgent = true } = {}) {
    const g = new THREE.Group();
    const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.72 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd8b494, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.85 });

    // Articulated left & right legs (pivoting cleanly from the hip!)
    const makeLeg = (sx) => {
      const piv = new THREE.Group();
      piv.position.set(sx * 0.06, 0.30, 0);
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.09), pantsMat);
      thigh.position.y = -0.12;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.08, 0.13), matObsidian);
      boot.position.set(0, -0.26, 0.02);
      piv.add(thigh, boot);
      return piv;
    };
    const legL = makeLeg(-1);
    const legR = makeLeg(1);
    g.userData.legL = legL;
    g.userData.legR = legR;
    g.add(legL, legR);

    // Fitted torso + long coat skirt panels (NOT a giant bowling cone!)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.13), coatMat);
    torso.position.y = 0.44;
    g.add(torso);
    if (isAgent) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.15), coatMat);
      skirt.position.y = 0.24;
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.14), coatMat);
      collar.position.set(0, 0.59, -0.01);
      g.add(skirt, collar);
    }

    // Articulated left & right arms
    const makeArm = (sx) => {
      const piv = new THREE.Group();
      piv.position.set(sx * 0.145, 0.54, 0);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.23, 0.072), coatMat);
      sleeve.position.y = -0.10;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.06), skinMat);
      hand.position.y = -0.23;
      piv.add(sleeve, hand);
      return piv;
    };
    const armL = makeArm(-1);
    const armR = makeArm(1);
    g.userData.armL = armL;
    g.userData.armR = armR;
    g.add(armL, armR);

    if (isAgent) {
      // Sleek matte-black submachine gun held naturally in right hand
      const smg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.26), matObsidian);
      smg.position.set(0, -0.20, 0.13);
      armR.rotation.x = -0.55;
      armR.add(smg);
    }

    // Neck + properly scaled head + hair + dark shades (subtle, natural!)
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.14, 0.13), skinMat);
    head.position.y = 0.67;
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.065, 0.14), hairMat);
    hair.position.set(0, 0.73, -0.01);
    g.add(head, hair);

    if (isAgent) {
      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.032, 0.03), matCockpit);
      shades.position.set(0, 0.68, 0.06);
      g.add(shades);
    }

    return shadowify(g);
  }

  function buildCyberKiosk() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.92, 0.42), matDarkSteel);
    body.position.y = 0.46;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.44), matKioskAd);
    screen.position.set(0, 0.58, 0.22);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.56), matRust);
    roof.position.y = 0.96;
    g.add(body, screen, roof);
    return shadowify(g);
  }

  function buildTransitShelter() {
    const g = new THREE.Group();
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.95, 0.08), matDarkSteel);
    back.position.set(0, 0.48, -0.32);
    const ad = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.72), matKioskAd);
    ad.position.set(-0.34, 0.50, -0.27);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.85), matRoof);
    roof.position.set(0, 1.0, 0);
    const light = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.14), matWarmGlow);
    light.position.set(0, 0.95, 0.05);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.28), matConcrete);
    bench.position.set(0.32, 0.16, -0.10);
    g.add(back, ad, roof, light, bench);
    return shadowify(g);
  }

  function buildDumpster() {
    const g = new THREE.Group();
    const bin = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 0.46), new THREE.MeshStandardMaterial({ color: 0x3f5443, roughness: 0.75, metalness: 0.35 }));
    bin.position.y = 0.22;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.48), matObsidian);
    lid.position.y = 0.46;
    g.add(bin, lid);
    return shadowify(g);
  }

  function buildFenceSegment(length = 2.0) { return shadowify(makeRailing(length, 0.50)); }

  function buildTrashDrum() {
    const g = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.34, 10), matPipe);
    drum.position.y = 0.17;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 6, 12), matDarkSteel);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.34;
    g.add(drum, rim);
    return shadowify(g);
  }

  // =========================================================================
  // NEW FULL-CITY PRIMITIVES: DOWNTOWN HIGH-RISES, COMMERCIAL, HAB-BLOCKS & PROPS
  // =========================================================================

  /** 18. DOWNTOWN MEGACORP HIGH-RISE SKYSCRAPER (6–9 Stories + Helipad + Spire) */
  function buildCorpoSkyscraper(w = 4.4, d = 4.0, floors = 7, variant = 0) {
    const g = new THREE.Group();
    const podH = 1.45;
    // Grand Corporate Podium Lobby
    const pod = new THREE.Mesh(new THREE.BoxGeometry(w, podH, d), matSlateWall);
    pod.position.y = podH / 2;
    g.add(pod);
    const atrium = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.96, 0.10), matWarmWin);
    atrium.position.set(0, 0.52, d / 2 + 0.03);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(w * 0.66, 0.12, 0.75), matDarkSteel);
    canopy.position.set(0, 1.12, d / 2 + 0.34);
    g.add(atrium, canopy);
    addFacadeLamp(g, 0, 1.05, d / 2 + 0.25, 0);

    // Main Stepped High-Rise Shaft
    const floorH = 0.72;
    const lowerFloors = Math.max(3, floors - 2);
    const shaftW = w * 0.86;
    const shaftD = d * 0.86;
    const shaftH = lowerFloors * floorH;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(shaftW, shaftH, shaftD), matSlateWall);
    shaft.position.y = podH + shaftH / 2;
    g.add(shaft);

    // Architectural corner structural ribs + glowing vertical Cyberpunk 2077 LED edge strips & giant Wall Holo-Ad!
    const vertNeonMat = [matNeonCyan, matNeonMagenta, matNeonAmber, matNeonViolet][variant % 4];
    for (const sx of [-shaftW / 2, shaftW / 2]) {
      for (const sz of [-shaftD / 2, shaftD / 2]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, shaftH + 0.15, 0.24), matDarkSteel);
        fin.position.set(sx, podH + shaftH / 2, sz);
        g.add(fin);
      }
    }
    // Glowing continuous ENCOM-style architectural light-spine tracing from lobby -> shaft -> crown!
    const ledFin = new THREE.Mesh(new THREE.BoxGeometry(0.09, podH + shaftH, 0.09), vertNeonMat);
    ledFin.position.set(shaftW / 2 + 0.12, (podH + shaftH) / 2, shaftD / 2 + 0.12);
    ledFin.userData.noShadow = true;
    const ledFinL = new THREE.Mesh(new THREE.BoxGeometry(0.07, shaftH * 0.88, 0.07), vertNeonMat);
    ledFinL.position.set(-shaftW / 2 - 0.12, podH + shaftH * 0.5, shaftD / 2 + 0.12);
    ledFinL.userData.noShadow = true;
    g.add(ledFin, ledFinL);

    // Towering glowing Cyberpunk 2077 vertical holographic billboard mounted along the side facade!
    const holoAd = new THREE.Mesh(new THREE.BoxGeometry(0.08, Math.min(3.4, shaftH * 0.62), 1.35), matHoloWallAds[variant % matHoloWallAds.length]);
    holoAd.position.set(shaftW / 2 + 0.24, podH + shaftH * 0.56, 0);
    holoAd.userData.noShadow = true;
    g.add(holoAd);

    for (let f = 0; f < lowerFloors; f++) {
      const y = podH + f * floorH + floorH * 0.52;
      const pick = (f + variant) % 4;
      const winMat = pick === 0 ? matWarmWin : pick === 2 ? matCoolWin : pick === 3 ? matDimWin : matBrightWin;
      add3DWindowBand(g, shaftW, shaftD, y, 0.38, winMat);
    }

    // Setback Upper Crown Tier (classic cyberpunk corporate monolith silhouette!)
    const topBase = podH + shaftH;
    const topFloors = floors - lowerFloors;
    const topW = shaftW * 0.74;
    const topD = shaftD * 0.74;
    const topH = topFloors * floorH + 0.35;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(topW, topH, topD), matObsidian);
    crown.position.y = topBase + topH / 2;
    g.add(crown);
    for (let f = 0; f < topFloors; f++) {
      const y = topBase + f * floorH + floorH * 0.48;
      add3DWindowBand(g, topW, topD, y, 0.36, f % 2 === 0 ? matBrightWin : matWarmWin);
    }

    // Illuminated Corporate Marquee Banner on both visible faces (+Z and +X)
    const signMat = matCorpoSigns[variant % matCorpoSigns.length];
    const signZ = new THREE.Mesh(new THREE.BoxGeometry(topW * 0.85, 0.48, 0.08), signMat);
    signZ.position.set(0, topBase + topH - 0.28, topD / 2 + 0.08);
    const signX = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, topD * 0.85), signMat);
    signX.position.set(topW / 2 + 0.08, topBase + topH - 0.28, 0);
    g.add(signZ, signX);

    // Rooftop Helipad ("H") + Crisp Perimeter Neon Rim + Sculpted Tron-inspired Angular Crown Fins + Spire!
    const roofY = topBase + topH;
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(topW + 0.14, 0.14, topD + 0.14), matRoof);
    roofDeck.position.y = roofY + 0.07;
    const neonRimMat = [matNeonCyan, matNeonMagenta, matNeonAmber, matNeonViolet][variant % 4];
    addNeonRoofTrim(g, topW + 0.16, topD + 0.16, roofY + 0.15, neonRimMat);
    // Connect ENCOM light-spine cleanly up the crown corner into the neon roof rim!
    const crownSpine = new THREE.Mesh(new THREE.BoxGeometry(0.09, topH + 0.18, 0.09), neonRimMat);
    crownSpine.position.set(topW / 2 + 0.07, topBase + topH / 2, topD / 2 + 0.07);
    crownSpine.userData.noShadow = true;
    // Sculpted angular parapet monolith fins (Tron: Uprising skyline silhouette!)
    const finA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, topD * 0.72), matObsidian);
    finA.position.set(-topW / 2 - 0.04, roofY + 0.45, 0);
    const finAGlow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, topD * 0.74), neonRimMat);
    finAGlow.position.set(-topW / 2 - 0.04, roofY + 0.98, 0);
    finAGlow.userData.noShadow = true;
    const heli = new THREE.Mesh(new THREE.BoxGeometry(topW * 0.76, 0.06, topD * 0.76), matHelipad);
    heli.position.set(0, roofY + 0.17, 0);
    g.add(roofDeck, crownSpine, finA, finAGlow, heli);
    addBaseAO(g, w, d);

    const spireBase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), matDarkSteel);
    spireBase.position.set(-topW * 0.32, roofY + 0.32, -topD * 0.32);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.09, 2.2, 8), matPipe);
    mast.position.set(-topW * 0.32, roofY + 1.55, -topD * 0.32);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2244 }));
    beacon.position.set(-topW * 0.32, roofY + 2.68, -topD * 0.32);
    g.add(spireBase, mast, beacon);

    return shadowify(g);
  }

  /** 19. MID-RISE BRUTALIST OFFICE TOWER (4-5 Stories + External Glass Elevator!) */
  function buildOfficeTower(w = 4.2, d = 3.6, floors = 4, variant = 1) {
    const g = new THREE.Group();
    const floorH = 0.74;
    const totalH = 0.55 + floors * floorH;
    const core = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), matConcWall);
    core.position.y = totalH / 2;
    g.add(core);

    // Ground lobby
    const lobby = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.72, 0.10), matBrightWin);
    lobby.position.set(-0.35, 0.42, d / 2 + 0.03);
    g.add(lobby);
    addFacadeLamp(g, -0.35, 0.92, d / 2, 0);

    // Concrete facade ribs & recessed mullioned office stories
    for (let f = 0; f < floors; f++) {
      const y = 0.65 + f * floorH + 0.25;
      add3DWindowBand(g, w, d, y, 0.38, (f + variant) % 3 === 0 ? matWarmWin : matBrightWin);
    }

    // Iconic External Glowing Glass Elevator Shaft on the +X face!
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.62, totalH + 0.35, 0.78), matDarkSteel);
    shaft.position.set(w / 2 + 0.28, (totalH + 0.35) / 2, 0.35);
    const elevGlass = new THREE.Mesh(new THREE.BoxGeometry(0.66, totalH - 0.15, 0.52), matCoolWin);
    elevGlass.position.set(w / 2 + 0.28, totalH / 2 + 0.1, 0.35);
    g.add(shaft, elevGlass);

    // Rooftop parapet, HVAC chillers & corporate sign
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.16, d + 0.16), matRoof);
    roof.position.y = totalH + 0.08;
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.48, 1.1), matDarkSteel);
    hvac.position.set(-0.7, totalH + 0.38, -0.4);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.46, 0.10), matCorpoSigns[variant % matCorpoSigns.length]);
    sign.position.set(0.3, totalH + 0.38, d / 2 - 0.1);
    g.add(roof, hvac, sign);

    return shadowify(g);
  }

  /** 20. MIDTOWN COMMERCIAL BLOCK (Mixed-Use Shops + Awnings + Vertical Hanging Neon Blade Signs!) */
  function buildCommercialBlock(w = 4.4, d = 3.4, floors = 3, signIdx = 0) {
    const g = new THREE.Group();
    const shopH = 1.22;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, shopH, d), matBrick);
    base.position.y = shopH / 2;
    g.add(base);

    // Twin bright retail shopfronts + glowing Cyberpunk neon awnings + cyan/magenta sidewalk reflections!
    const awningColors = [0xbe123c, 0x0e7490, 0x7e22ce, 0xca8a04];
    const awningMat = new THREE.MeshStandardMaterial({ color: awningColors[signIdx % awningColors.length], roughness: 0.45, metalness: 0.35 });
    const shopPool = signIdx % 2 === 0 ? matPoolCyan : matPoolMagenta;
    for (const sx of [-1.05, 1.05]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.78, 0.10), signIdx % 2 === 0 ? matCoolWin : matWarmWin);
      win.position.set(sx, 0.48, d / 2 + 0.03);
      const awn = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.10, 0.56), awningMat);
      awn.position.set(sx, 0.96, d / 2 + 0.25);
      awn.rotation.x = 0.26;
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.55), shopPool);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(sx, 0.024, d / 2 + 0.76);
      pool.userData.noShadow = true;
      g.add(win, awn, pool);
    }
    // Side storefront on +X face so corners look alive!
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.76, 1.65), matCoolWin);
    sideWin.position.set(w / 2 + 0.03, 0.48, 0.2);
    const sideAwn = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.10, 1.80), awningMat);
    sideAwn.position.set(w / 2 + 0.24, 0.96, 0.2);
    sideAwn.rotation.z = -0.26;
    g.add(sideWin, sideAwn);

    // Upper apartment floors above the shops (warm concrete with varied lit/unlit home windows + AC boxes!)
    const upperH = (floors - 1) * 0.78;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, upperH, d - 0.12), matConcWall);
    upper.position.y = shopH + upperH / 2;
    g.add(upper);

    for (let f = 0; f < floors - 1; f++) {
      const fy = shopH + f * 0.78 + 0.42;
      for (const wx of [-1.4, -0.45, 0.45, 1.4]) {
        const lit = ((f * 3 + Math.round(wx * 2) + signIdx) & 3) !== 0;
        const pane = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.42, 0.08),
          lit ? (f % 2 === 0 ? matWarmWin : matBrightWin) : matDimWin
        );
        pane.position.set(wx, fy, (d - 0.12) / 2 + 0.02);
        g.add(pane);
        // Little exterior AC unit under half the windows
        if (lit && wx > 0) {
          const ac = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.22), matDarkSteel);
          ac.position.set(wx + 0.16, fy - 0.26, (d - 0.12) / 2 + 0.10);
          g.add(ac);
        }
      }
      for (const wz of [-0.85, 0.0, 0.85]) {
        const pane = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.42, 0.52),
          (f + Math.round(wz) + signIdx) % 2 === 0 ? matWarmWin : matDimWin
        );
        pane.position.set((w - 0.12) / 2 + 0.02, fy, wz);
        g.add(pane);
      }
    }

    // Iconic Night City VERTICAL HANGING BLADE SIGN jutting out over the street!
    const bladeH = 1.65;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.10, bladeH, 0.64), matShopSigns[signIdx % matShopSigns.length]);
    blade.position.set(w / 2 + 0.42, shopH + upperH * 0.55, d / 2 - 0.25);
    blade.rotation.y = Math.PI / 2;
    const brk1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.05), matDarkSteel);
    brk1.position.set(w / 2 + 0.20, shopH + upperH * 0.55 + 0.55, d / 2 - 0.25);
    const brk2 = brk1.clone();
    brk2.position.y = shopH + upperH * 0.55 - 0.55;
    g.add(blade, brk1, brk2);

    // Rooftop deck, water tank & railing
    const roofY = shopH + upperH;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.14, d + 0.08), matRoof);
    roof.position.y = roofY + 0.07;
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.62, 12), matRust);
    tank.position.set(-1.1, roofY + 0.58, -0.7);
    const tankLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.32, 6), matDarkSteel);
    tankLegs.position.set(-1.1, roofY + 0.22, -0.7);
    g.add(roof, tank, tankLegs);

    return shadowify(g);
  }

  /** 21. GRAND CIVIC CONCOURSE / MARKET HALL (User Reference Image #2: multi-wing ribbed pitched roofs!) */
  function buildGrandConcourse(w = 5.0, d = 3.8) {
    const g = new THREE.Group();
    const lowH = 1.25;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, lowH, d), matBrick);
    base.position.y = lowH / 2;
    g.add(base);

    // Wide stone central entrance steps + bright glowing concourse windows + facade floodlights!
    for (let s = 0; s < 4; s++) {
      const sh = 0.36 * ((4 - s) / 4);
      const st = new THREE.Mesh(new THREE.BoxGeometry(1.75, sh, 0.22), matConcrete);
      st.position.set(0, sh / 2, d / 2 + 0.12 + s * 0.20);
      g.add(st);
    }
    for (const wx of [-1.65, 1.65]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.78, 0.10), matWarmWin);
      win.position.set(wx, 0.54, d / 2 + 0.03);
      g.add(win);
      addFacadeLamp(g, wx, 1.12, d / 2, 0);
    }
    const entry = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.88, 0.12), matObsidian);
    entry.position.set(0, 0.54, d / 2 + 0.02);
    g.add(entry);

    // Cantilevered metal grid eaves jutting out over the front walkway (exact reference detail!)
    const gridEave = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.5, 0.05, 0.85),
      new THREE.MeshBasicMaterial({ color: 0x3b4452, wireframe: true })
    );
    gridEave.position.set(0, lowH + 0.06, d / 2 + 0.38);
    g.add(gridEave);

    // Tiered ribbed dark-steel upper halls with glowing clerestory bands!
    const tier1H = 0.85;
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, tier1H, d * 0.82), matObsidian);
    t1.position.y = lowH + tier1H / 2;
    g.add(t1);
    add3DWindowBand(g, w * 0.88, d * 0.82, lowH + 0.42, 0.34, matBrightWin);

    // Twin sloped ribbed roof ridges + upper clerestory monitor + rooftop radar dish
    for (const sx of [-w * 0.24, w * 0.24]) {
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.52, d * 0.72), matRoof);
      ridge.position.set(sx, lowH + tier1H + 0.24, 0);
      g.add(ridge);
    }
    const dish = makeRadarDish(0.50);
    dish.position.set(1.2, lowH + tier1H + 0.50, -0.5);
    g.add(dish);

    return shadowify(g);
  }

  /** 22. MULTI-LEVEL BRUTALIST PARKING GARAGE (Open Concrete Decks + Parked Spinners on Top!) */
  function buildParkingGarage(w = 4.6, d = 3.8) {
    const g = new THREE.Group();
    const levels = 3;
    const lvlH = 0.78;

    for (let l = 0; l <= levels; l++) {
      const y = l * lvlH + 0.10;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), matConcWall);
      slab.position.y = y;
      g.add(slab);
      if (l > 0) {
        // Perimeter concrete parapet curb on every deck
        const curbF = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, 0.14), matConcrete);
        curbF.position.set(0, y + 0.18, d / 2 - 0.07);
        const curbB = curbF.clone(); curbB.position.z = -d / 2 + 0.07;
        const curbL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, d), matConcrete);
        curbL.position.set(-w / 2 + 0.07, y + 0.18, 0);
        const curbR = curbL.clone(); curbR.position.x = w / 2 - 0.07;
        g.add(curbF, curbB, curbL, curbR);
      }
      if (l < levels) {
        // Glowing interior ceiling strip light visible through the open bays!
        const strip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.05, d * 0.62), matWarmGlow);
        strip.position.y = y + lvlH - 0.06;
        g.add(strip);
      }
    }

    // Perimeter support columns + stairwell core
    for (const cx of [-w / 2 + 0.18, -0.75, 0.75, w / 2 - 0.18]) {
      for (const cz of [-d / 2 + 0.18, d / 2 - 0.18]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, levels * lvlH, 0.24), matDarkSteel);
        col.position.set(cx, (levels * lvlH) / 2 + 0.1, cz);
        g.add(col);
      }
    }
    const stairCore = new THREE.Mesh(new THREE.BoxGeometry(1.05, levels * lvlH + 0.65, 1.15), matBrick);
    stairCore.position.set(-w / 2 + 0.56, (levels * lvlH + 0.65) / 2, -d / 2 + 0.62);
    const pSign = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.44, 0.12), matParkingSign);
    pSign.position.set(-w / 2 + 0.56, levels * lvlH + 0.42, -d / 2 + 1.22);
    g.add(stairCore, pSign);

    // 2 Parked Spinner Coupes sitting right on the open rooftop deck!
    const topY = levels * lvlH + 0.18;
    const car1 = buildSpinnerCar(0x5c6d82, 0xf43f5e);
    car1.position.set(0.55, topY, -0.45);
    car1.rotation.y = Math.PI * 0.5;
    const car2 = buildSpinnerCar(0x8a5b4a, 0xf59e0b);
    car2.position.set(0.55, topY, 0.75);
    car2.rotation.y = Math.PI * 0.5;
    g.add(car1, car2);

    return shadowify(g);
  }

  /** 23. RESIDENTIAL CYBERPUNK HAB-TOWER (4–6 Story Apartments with 3D Balconies & Warm Home Windows!) */
  function buildHabTower(w = 4.2, d = 3.4, floors = 5, seed = 1) {
    const g = new THREE.Group();
    const podH = 1.05;
    const pod = new THREE.Mesh(new THREE.BoxGeometry(w, podH, d), matBrick);
    pod.position.y = podH / 2;
    g.add(pod);
    const entry = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.78, 0.10), matWarmWin);
    entry.position.set(0, 0.42, d / 2 + 0.03);
    g.add(entry);
    addFacadeLamp(g, 0, 0.92, d / 2, 0);

    const floorH = 0.72;
    const shaftH = floors * floorH;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, shaftH, d - 0.16), matConcWall);
    body.position.y = podH + shaftH / 2;
    g.add(body);

    // Every floor gets real projecting concrete balconies + railings + lived-in lit/unlit apartment windows!
    for (let f = 0; f < floors; f++) {
      const fy = podH + f * floorH;
      for (const bx of [-1.05, 1.05]) {
        const balc = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.09, 0.46), matConcrete);
        balc.position.set(bx, fy + 0.05, (d - 0.16) / 2 + 0.22);
        const rail = makeRailing(1.42, 0.28);
        rail.position.set(bx, fy + 0.09, (d - 0.16) / 2 + 0.43);
        const lit = ((f * 5 + (bx > 0 ? 2 : 1) + seed) % 3) !== 0;
        const winMat = lit ? ((f + seed) % 2 === 0 ? matWarmWin : matCoolWin) : matDimWin;
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.48, 0.08), winMat);
        door.position.set(bx, fy + 0.36, (d - 0.16) / 2 + 0.02);
        g.add(balc, rail, door);
      }
      // Side apartment windows on +X face
      for (const wz of [-0.75, 0.75]) {
        const lit = ((f * 3 + (wz > 0 ? 1 : 0) + seed) % 3) !== 0;
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.40, 0.68), lit ? matWarmWin : matDimWin);
        pane.position.set((w - 0.16) / 2 + 0.02, fy + 0.38, wz);
        g.add(pane);
      }
    }

    // Rooftop utility penthouse, cylindrical water tower & TV aerials
    const roofY = podH + shaftH;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), matRoof);
    roof.position.y = roofY + 0.07;
    const pent = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.62, 1.2), matDarkSteel);
    pent.position.set(-0.75, roofY + 0.42, -0.35);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.68, 12), matRust);
    tank.position.set(1.0, roofY + 0.66, -0.5);
    const tankBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.34, 6), matDarkSteel);
    tankBase.position.set(1.0, roofY + 0.24, -0.5);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.35, 6), matPipe);
    ant.position.set(-0.75, roofY + 1.35, -0.35);
    g.add(roof, pent, tank, tankBase, ant);

    return shadowify(g);
  }

  /** 24. URBAN ROWHOUSES / MID-DENSITY FLATS (3 Varied Lived-In Residences Side-by-Side!) */
  function buildTownhouseRow(w = 4.6, d = 3.0, seed = 1) {
    const g = new THREE.Group();
    const unitW = w / 3;
    const mats = [matBrick, matConcWall, matSlateWall];
    for (let i = 0; i < 3; i++) {
      const ux = -w / 2 + unitW * (i + 0.5);
      const uh = 1.75 + ((i + seed) % 2) * 0.38;
      const uMat = mats[(i + seed) % mats.length];
      const box = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.04, uh, d), uMat);
      box.position.set(ux, uh / 2, 0);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(unitW, 0.14, d + 0.12), matRoof);
      roof.position.set(ux, uh + 0.07, 0);
      const stoop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.34), matConcrete);
      stoop.position.set(ux - 0.28, 0.08, d / 2 + 0.16);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.66, 0.08), matObsidian);
      door.position.set(ux - 0.28, 0.48, d / 2 + 0.02);
      const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.08), matWarmWin);
      w1.position.set(ux + 0.26, 0.56, d / 2 + 0.02);
      const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.08), i % 2 === 0 ? matWarmWin : matBrightWin);
      w2.position.set(ux, 1.32, d / 2 + 0.02);
      g.add(box, roof, stoop, door, w1, w2);
    }
    return shadowify(g);
  }

  /** 25. DOWNTOWN CIVIC FOUNTAIN PLAZA (Living Public Square with Water Feature, Trees & Benches!) */
  function buildCivicPlaza(w = 4.8, d = 4.6) {
    const g = new THREE.Group();
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), matConcrete);
    pad.position.y = 0.07;
    g.add(pad);

    // Tiered dark-obsidian octagonal Tron-inspired architectural dais + glowing energy fountain (Image 1!)
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.62, 0.18, 8), matObsidian);
    dais.position.y = 0.21;
    const daisRim = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.045, 6, 8), matNeonCyan);
    daisRim.rotation.x = Math.PI / 2;
    daisRim.rotation.z = Math.PI / 8;
    daisRim.position.y = 0.30;
    daisRim.userData.noShadow = true;
    const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.18, 0.32, 8), matConcWall);
    basinOuter.position.y = 0.36;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.26, 8), matWater);
    water.position.y = 0.40;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 1.15, 6), matObsidian);
    spire.position.y = 0.86;
    const capGlow = new THREE.Mesh(
      new THREE.ConeGeometry(0.46, 0.85, 6, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    capGlow.position.y = 1.52;
    capGlow.userData.noShadow = true;
    g.add(dais, daisRim, basinOuter, water, spire, capGlow);

    // 4 Corner Planters with stylized trees + 4 park benches!
    for (const [px, pz] of [[-1.65, -1.55], [1.65, -1.55], [-1.65, 1.55], [1.65, 1.55]]) {
      const pl = buildPlanter(true);
      pl.position.set(px, 0.14, pz);
      g.add(pl);
    }
    for (const [bx, bz, ry] of [[0, 1.65, 0], [0, -1.65, Math.PI], [1.75, 0, Math.PI / 2], [-1.75, 0, -Math.PI / 2]]) {
      const b = buildBench();
      b.position.set(bx, 0.14, bz);
      b.rotation.y = ry;
      g.add(b);
    }

    return shadowify(g);
  }

  /** 26. INDUSTRIAL CHEMICAL SILO REFINERY (User Reference Image #1 top-right!) */
  function buildSiloRefinery(w = 4.4, d = 3.8) {
    const g = new THREE.Group();
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), matConcrete);
    pad.position.y = 0.08;
    g.add(pad);

    // 3 Tall Banded Cylindrical Storage Tanks with hazard footings + overhead catwalk!
    const spots = [[-1.15, -0.55, 2.75], [0.25, -0.55, 2.75], [1.25, 0.65, 2.25]];
    for (const [sx, sz, sh] of spots) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.26, 14), matHazard);
      foot.position.set(sx, 0.28, sz);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, sh, 16), matPipe);
      tank.position.set(sx, 0.38 + sh / 2, sz);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), matDarkSteel);
      cap.position.set(sx, 0.38 + sh, sz);
      g.add(foot, tank, cap);
      for (const ry of [0.85, 1.65, 2.35]) {
        if (ry < sh) {
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 16), matDarkSteel);
          band.position.set(sx, 0.38 + ry, sz);
          g.add(band);
        }
      }
    }
    // Overhead steel pipe bridge linking the tanks + control shack
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.5, 10), matRust);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(-0.35, 2.55, -0.55);
    const shack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.92, 1.15), matObsidian);
    shack.position.set(-0.85, 0.60, 0.95);
    const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.36, 0.08), matWarmWin);
    sWin.position.set(-0.85, 0.68, 1.54);
    g.add(pipe, shack, sWin);

    return shadowify(g);
  }

  /** 27. FUTURISTIC CYBERPUNK STREETLAMP (Cool Ice-Cyan / Sodium LED Pylon!) */
  function buildStreetLamp(warm = true) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.2, 8), matDarkSteel);
    pole.position.y = 1.10;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.05), matDarkSteel);
    arm.position.set(0.26, 2.16, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.14), matObsidian);
    head.position.set(0.48, 2.13, 0);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.10), warm ? matNeonCyan : matGreenGlow);
    bulb.position.set(0.48, 2.08, 0);
    bulb.userData.noShadow = true;
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), warm ? matPoolCyan : matPoolGreen);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0.45, 0.022, 0);
    pool.userData.noShadow = true;
    g.add(pole, arm, head, bulb, pool);
    return shadowify(g);
  }

  function buildTrafficSignal() {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 2.1, 8), matDarkSteel);
    pole.position.y = 1.05;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.18), matObsidian);
    box.position.set(0, 1.92, 0.08);
    const r = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    r.position.set(0, 2.04, 0.17);
    const y = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    y.position.set(0, 1.92, 0.17);
    const gr = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    gr.position.set(0, 1.80, 0.17);
    g.add(pole, box, r, y, gr);
    return shadowify(g);
  }

  function buildBench() {
    const g = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.24), matRust);
    seat.position.y = 0.20;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.05), matRust);
    back.position.set(0, 0.32, -0.10);
    for (const lx of [-0.30, 0.30]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.20, 0.22), matDarkSteel);
      leg.position.set(lx, 0.10, 0);
      g.add(leg);
    }
    g.add(seat, back);
    return shadowify(g);
  }

  function buildPlanter(withTree = true) {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, 0.72), matConcWall);
    box.position.y = 0.14;
    const soil = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.06, 0.60), matGrass);
    soil.position.y = 0.28;
    g.add(box, soil);
    if (withTree) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.55, 7), new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.9 }));
      trunk.position.y = 0.55;
      const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), new THREE.MeshStandardMaterial({ color: 0x7b8038, roughness: 0.88 }));
      foliage.position.y = 0.96;
      g.add(trunk, foliage);
    }
    return shadowify(g);
  }

  function buildVendingMachine() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 0.34), matDarkSteel);
    body.position.y = 0.39;
    const front = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.04), matCoolWin);
    front.position.set(0, 0.48, 0.17);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.12, 0.04), matObsidian);
    slot.position.set(0, 0.16, 0.17);
    g.add(body, front, slot);
    return shadowify(g);
  }

  // =========================================================================
  // NEW MODERN CYBERPUNK LANDMARKS, WATERFRONT, DRONES, AVs & LIGHT-SHOWS (v5)
  // =========================================================================

  /** 28. MEGACORP TWIN-TOWER CAMPUS (2x1 Super-Block w/ High Skyway, Floating Holo-Ring & Sky-Beams!) */
  function buildTwinTowerCampus(spinners = [], searchlights = []) {
    const g = new THREE.Group();
    // Grand 2x1 stone podium spanning across two city plots (14.4 x 4.8)
    const pod = new THREE.Mesh(new THREE.BoxGeometry(14.4, 1.35, 4.8), matSlateWall);
    pod.position.y = 0.675;
    addBaseAO(g, 14.4, 4.8);
    g.add(pod);

    // Central illuminated grand plaza arch under the skyway
    const archGlass = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.95, 4.92), matCoolWin);
    archGlass.position.set(0, 0.52, 0);
    const archTrim = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.10, 5.0), matNeonCyan);
    archTrim.position.set(0, 1.38, 0);
    archTrim.userData.noShadow = true;
    g.add(archGlass, archTrim);

    // Twin towering 9-story megacorp monoliths flanking the skyway
    for (const [tx, varIdx] of [[-4.4, 0], [4.4, 3]]) {
      const tw = buildCorpoSkyscraper(4.8, 4.4, 9, varIdx);
      tw.position.set(tx, 0.9, 0);
      g.add(tw);
    }

    // Iconic 6th-Floor Glowing Glass Skyway Bridge uniting both towers!
    const skyway = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.95, 1.65), matCoolWin);
    skyway.position.set(0, 5.4, 0);
    const skyTop = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.16, 1.82), matDarkSteel);
    skyTop.position.set(0, 5.92, 0);
    const skyBot = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.16, 1.82), matDarkSteel);
    skyBot.position.set(0, 4.88, 0);
    const skyNeon = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.08, 1.88), matNeonCyan);
    skyNeon.position.set(0, 5.98, 0);
    skyNeon.userData.noShadow = true;
    g.add(skyway, skyTop, skyBot, skyNeon);

    // Floating Rotating Holographic Neon Ring crowning the skyway!
    const holoRing = new THREE.Group();
    holoRing.position.set(0, 7.6, 0);
    const torus1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.055, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.85 })
    );
    torus1.rotation.x = Math.PI / 2;
    torus1.userData.noShadow = true;
    const torus2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.04, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.78 })
    );
    torus2.rotation.x = Math.PI / 3;
    torus2.userData.noShadow = true;
    holoRing.add(torus1, torus2);
    spinners.push(holoRing);
    g.add(holoRing);

    // Twin Sweeping Cyberpunk Light-Show Searchlight Beams from the roof!
    for (const [bx, col, phase] of [[-4.4, 0x22d3ee, 0.2], [4.4, 0xf43f5e, 2.1]]) {
      const beam = buildSearchlightBeam(col, 14.0, phase);
      beam.position.set(bx, 9.2, 0);
      searchlights.push(beam);
      g.add(beam);
    }

    return shadowify(g);
  }

  /** 29. CYBER-CLINIC / BIO-RIPPERDOC HOSPITAL (Glowing Teal Cross + Ambulance Bay + Med-Pad!) */
  function buildCyberClinic(w = 4.6, d = 3.8) {
    const g = new THREE.Group();
    const matClinic = new THREE.MeshStandardMaterial({ color: 0xbec7d1, roughness: 0.48, metalness: 0.25 });
    const h = 2.65;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matClinic);
    body.position.y = h / 2;
    g.add(body);
    addBaseAO(g, w, d);
    add3DWindowBand(g, w, d, 1.48, 0.42, matCoolWin);
    add3DWindowBand(g, w, d, 2.18, 0.36, matBrightWin);

    // Glowing Cyan Medical Cross on front & side!
    const crossMat = matNeonCyan;
    const cV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.86, 0.10), crossMat);
    cV.position.set(-1.35, 0.62, d / 2 + 0.06);
    const cH = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 0.10), crossMat);
    cH.position.set(-1.35, 0.62, d / 2 + 0.06);
    cV.userData.noShadow = true;
    cH.userData.noShadow = true;

    // Illuminated Ambulance Bay + +CYBERMED Banner + Cyan Sidewalk Pool
    const bay = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.85, 0.12), matObsidian);
    bay.position.set(0.8, 0.44, d / 2 + 0.02);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.44, 0.10), matClinicSign);
    sign.position.set(0.45, h + 0.32, d / 2 - 0.1);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.14, d + 0.14), matRoof);
    roof.position.y = h + 0.07;
    const heli = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 2.1), matHelipad);
    heli.position.set(-0.6, h + 0.16, -0.2);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), matPoolCyan);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.024, d / 2 + 0.85);
    pool.userData.noShadow = true;
    g.add(cV, cH, bay, sign, roof, heli, pool);

    return shadowify(g);
  }

  /** 30. NMPD POLICE PRECINCT HQ (Armored Fortress + APC Garage + Blue/Red Strobe Tower!) */
  function buildPolicePrecinct(w = 4.8, d = 4.0) {
    const g = new THREE.Group();
    const h = 2.45;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matSlateWall);
    body.position.y = h / 2;
    g.add(body);
    addBaseAO(g, w, d);
    add3DWindowBand(g, w, d, 1.65, 0.40, matCoolWin);

    // Armored corner buttresses & twin APC garage bay doors
    for (const sx of [-w / 2, w / 2]) {
      for (const sz of [-d / 2, d / 2]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, h + 0.12, 0.42), matDarkSteel);
        b.position.set(sx, h / 2, sz);
        g.add(b);
      }
    }
    for (const gx of [-1.1, 1.1]) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.92, 0.12), matObsidian);
      door.position.set(gx, 0.46, d / 2 + 0.03);
      const haz = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.16), matHazard);
      haz.position.set(gx, 0.98, d / 2 + 0.05);
      g.add(door, haz);
    }

    // NMPD Sign + Rooftop Crisp Cyan Perimeter Rim & Radar
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.16, d + 0.14), matRoof);
    roof.position.y = h + 0.08;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.52, 0.10), matPoliceSign);
    sign.position.set(0, h + 0.42, d / 2 - 0.1);
    addNeonRoofTrim(g, w + 0.16, d + 0.16, h + 0.17, matNeonCyan);
    const dish = makeRadarDish(0.55);
    dish.position.set(1.2, h + 0.16, -0.8);
    g.add(roof, sign, dish);

    return shadowify(g);
  }

  /** 31. MIDTOWN NIGHTCLUB / NEON PULSE LOUNGE (Magenta/Cyan Marquee + Sweeping Light-Show Beams!) */
  function buildNightclub(w = 4.6, d = 3.6, searchlights = []) {
    const g = new THREE.Group();
    const h = 2.35;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matObsidian);
    body.position.y = h / 2;
    g.add(body);
    addBaseAO(g, w, d);

    // Vibrant Magenta & Cyan horizontal perimeter neon accent strips (keeps dark roof deck visible!)
    addNeonRoofTrim(g, w + 0.08, d + 0.08, 0.96, matNeonMagenta);
    addNeonRoofTrim(g, w + 0.08, d + 0.08, 1.66, matNeonCyan);
    addNeonRoofTrim(g, w + 0.14, d + 0.14, h + 0.15, matNeonMagenta);

    // Glowing Marquee Overhang + NEON PULSE Sign + Warm/Magenta Entrance Glow!
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 0.95), matDarkSteel);
    canopy.position.set(0, 1.12, d / 2 + 0.42);
    const marquee = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 0.12), matClubSign);
    marquee.position.set(0, 1.52, d / 2 + 0.85);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.92, 0.10), matNeonMagenta);
    door.position.set(0, 0.46, d / 2 + 0.03);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), matPoolMagenta);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.025, d / 2 + 1.0);
    pool.userData.noShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.14, d + 0.12), matRoof);
    roof.position.y = h + 0.07;
    g.add(canopy, marquee, door, pool, roof);

    // Twin Sweeping Rooftop Party Light-Show Searchlights!
    for (const [bx, col, ph] of [[-1.3, 0xf43f5e, 0.6], [1.3, 0x22d3ee, 2.8]]) {
      const beam = buildSearchlightBeam(col, 11.5, ph);
      beam.position.set(bx, h + 0.2, 0);
      searchlights.push(beam);
      g.add(beam);
    }

    return shadowify(g);
  }

  /** 32. POWER SUBSTATION & COOLING TOWER (Glowing High-Voltage Coils + Steam Stack!) */
  function buildPowerSubstation(w = 4.6, d = 4.0) {
    const g = new THREE.Group();
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), matConcrete);
    pad.position.y = 0.08;
    g.add(pad);
    // Hyperbolic-style tapered cooling stack
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 2.8, 16), matConcWall);
    stack.position.set(-1.0, 1.56, -0.45);
    const stackRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.07, 8, 16), matHazard);
    stackRing.rotation.x = Math.PI / 2;
    stackRing.position.set(-1.0, 2.92, -0.45);
    g.add(stack, stackRing);

    // 3 Glowing Cyan High-Voltage Transformer Coils
    for (const tz of [-1.0, 0.0, 1.0]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.68), matDarkSteel);
      box.position.set(1.1, 0.58, tz);
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.72, 10), matNeonCyan);
      coil.position.set(1.1, 1.32, tz);
      coil.userData.noShadow = true;
      g.add(box, coil);
    }
    const fence = makeRailing(w, 0.48);
    fence.position.set(0, 0.16, d / 2 - 0.08);
    g.add(fence);
    return shadowify(g);
  }

  /** 33. STREET-FOOD NOODLE STALL & CAR-FREE MARKET PROMENADE (Overhead Neon Lantern Cables!) */
  function buildNoodleStall(colorHex = 0xf97316) {
    const g = new THREE.Group();
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.48, 0.72), matRust);
    counter.position.y = 0.24;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.10, 0.96), new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.6 }));
    roof.position.y = 1.18;
    roof.rotation.x = 0.12;
    for (const sx of [-0.72, 0.72]) {
      for (const sz of [-0.32, 0.32]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.16, 0.05), matDarkSteel);
        post.position.set(sx, 0.58, sz);
        g.add(post);
      }
    }
    const glow = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.12, 0.08), matWarmGlow);
    glow.position.set(0, 1.06, 0.35);
    glow.userData.noShadow = true;
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.6), matPoolWarm);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.025, 0.45);
    pool.userData.noShadow = true;
    g.add(counter, roof, glow, pool);
    return shadowify(g);
  }

  /** Overhead glowing neon festival/market lantern string spanning a car-free alley! */
  function buildAlleyNeonString(span = 4.4, colorHex = 0xf43f5e) {
    const g = new THREE.Group();
    const wire = new THREE.Mesh(new THREE.BoxGeometry(span, 0.03, 0.03), matDarkSteel);
    wire.position.y = 2.15;
    wire.userData.noShadow = true;
    g.add(wire);
    const bulbMat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let x = -span / 2 + 0.55; x <= span / 2 - 0.55; x += 0.72) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), bulbMat);
      lamp.position.set(x, 2.02, 0);
      lamp.userData.noShadow = true;
      g.add(lamp);
    }
    return g;
  }

  /** 34. ROOFTOP TRUSS MEGA-BILLBOARD */
  function buildMegaBillboard(variant = 0) {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.48, 0.16), matDarkSteel);
    frame.position.y = 1.35;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 1.34), matMegaBillboards[variant % matMegaBillboards.length]);
    screen.position.set(0, 1.35, 0.09);
    screen.userData.noShadow = true;
    for (const sx of [-1.2, 0, 1.2]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.95, 0.10), matDarkSteel);
      leg.position.set(sx, 0.48, 0);
      g.add(leg);
    }
    g.add(frame, screen);
    return shadowify(g);
  }

  /** 35. CANAL WATERFRONT BRIDGE, DOCK CARGO CRANE & FREIGHT BARGE */
  function buildCanalBridge(spanX = 8.4, widthZ = 3.2) {
    const g = new THREE.Group();
    // Deck slab + glowing neon-accent bridge arch ribs!
    const deck = new THREE.Mesh(new THREE.BoxGeometry(spanX, 0.28, widthZ), matConcWall);
    deck.position.y = 0.04;
    g.add(deck);
    for (const sz of [-widthZ / 2 + 0.12, widthZ / 2 - 0.12]) {
      const rail = makeRailing(spanX, 0.46);
      rail.position.set(0, 0.18, sz);
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(spanX * 0.36, 0.12, 8, 18, Math.PI),
        matDarkSteel
      );
      arch.position.set(0, 0.18, sz);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(spanX * 0.92, 0.06, 0.06), matNeonCyan);
      glow.position.set(0, 0.56, sz);
      glow.userData.noShadow = true;
      g.add(rail, arch, glow);
    }
    return shadowify(g);
  }

  function buildCargoCrane() {
    const g = new THREE.Group();
    const matYellow = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.48, metalness: 0.45 });
    for (const sz of [-1.05, 1.05]) {
      const leg = makeLatticePillar(4.2, 0.52, matYellow);
      leg.position.set(0, 0, sz);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.76), matHazard);
      foot.position.set(0, 0.14, sz);
      g.add(leg, foot);
    }
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.52, 2.8), matYellow);
    cross.position.set(0, 4.25, 0);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.36, 0.52), matYellow);
    boom.position.set(1.4, 4.65, 0);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.75), matObsidian);
    cab.position.set(1.2, 3.85, 0);
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.28, 0.55), matWarmGlow);
    cabWin.position.set(1.2, 3.92, 0);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), matNeonMagenta);
    beacon.position.set(4.75, 4.92, 0);
    beacon.userData.noShadow = true;
    g.add(cross, boom, cab, cabWin, beacon);
    return shadowify(g);
  }

  function buildFreightBarge() {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 6.2), matRust);
    hull.position.y = 0.05;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.12, 5.7), matDarkSteel);
    deck.position.y = 0.40;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.85, 1.1), matConcWall);
    bridge.position.set(0, 0.85, -2.1);
    const bWin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.26, 1.14), matWarmGlow);
    bWin.position.set(0, 1.02, -2.1);
    g.add(hull, deck, bridge, bWin);
    const cColors = [0x9f2c24, 0x1e5a6b, 0x5c6d82, 0x7c4a1e];
    for (let i = 0; i < 3; i++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.72, 1.15),
        new THREE.MeshStandardMaterial({ color: cColors[i % cColors.length], roughness: 0.65 })
      );
      box.position.set(0, 0.82, -0.4 + i * 1.32);
      g.add(box);
    }
    return shadowify(g);
  }

  /** 36. ELEVATED MONORAIL STATION PLATFORM (Full rain-sheltered canopy spanning both platform & track!) */
  function buildMonorailStation() {
    const g = new THREE.Group();
    const platY = 3.22;
    const plat = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 2.2), matConcWall);
    plat.position.set(0, platY, 1.38);
    // Cantilevered rain-shield canopy spanning cleanly over BOTH the platform AND the mag-lev track (z = -0.88..+2.68)!
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.16, 3.56), matRoof);
    canopy.position.set(0, platY + 1.46, 0.90);
    const trackGlow = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.05, 0.14), matWarmGlow);
    trackGlow.position.set(0, platY + 1.36, 0.0);
    trackGlow.userData.noShadow = true;
    const neon = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.07, 0.08), matNeonCyan);
    neon.position.set(0, platY + 1.38, 2.66);
    neon.userData.noShadow = true;
    const trackNeon = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.07, 0.08), matNeonCyan);
    trackNeon.position.set(0, platY + 1.38, -0.86);
    trackNeon.userData.noShadow = true;
    for (const sx of [-3.0, 0, 3.0]) {
      const col = makeLatticePillar(platY - 0.1, 0.46, matDarkSteel);
      col.position.set(sx, 0, 1.78);
      const topPost = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.46, 0.11), matDarkSteel);
      topPost.position.set(sx, platY + 0.73, 2.38);
      const truss = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 3.30), matDarkSteel);
      truss.position.set(sx, platY + 1.36, 0.85);
      g.add(col, topPost, truss);
    }
    const r = makeRailing(7.2, 0.34);
    r.position.set(0, platY + 0.12, 2.42);
    g.add(plat, canopy, trackGlow, neon, trackNeon, r);
    return shadowify(g);
  }

  /** 37. MODERN CYBERPUNK PATROL DRONE (Quad-Rotor + Downward Volumetric Scanning Spotlight Cone!) */
  function buildPatrolDrone(colorHex = 0x22d3ee) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.48), matDarkSteel);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: colorHex }));
    eye.position.set(0, -0.05, 0.22);
    eye.userData.noShadow = true;
    g.add(body, eye);
    for (const [rx, rz] of [[-0.32, -0.30], [0.32, -0.30], [-0.32, 0.30], [0.32, 0.30]]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.04), matPipe);
      arm.position.set(rx * 0.6, 0.04, rz * 0.6);
      arm.rotation.y = Math.atan2(rx, rz);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 12), matObsidian);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(rx, 0.06, rz);
      g.add(arm, ring);
    }
    // Downward translucent volumetric scanning spotlight cone!
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 3.2, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    cone.position.set(0, -1.68, 0.18);
    cone.userData.noShadow = true;
    g.add(cone);
    return shadowify(g);
  }

  /** 38. FLYING CORPORATE AV / AERODYNE SPINNER (High-Altitude Skyline Traffic!) */
  function buildFlyingAV(accentHex = 0x22d3ee) {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.34, 2.2), matSlateWall);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.95), matCockpit);
    canopy.position.set(0, 0.20, 0.35);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.20, 0.65), matDarkSteel);
    nose.position.set(0, -0.02, 1.25);
    const accent = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.07, 1.85), new THREE.MeshBasicMaterial({ color: accentHex }));
    accent.userData.noShadow = true;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.08), matNeonMagenta);
    tail.position.set(0, 0.04, -1.12);
    tail.userData.noShadow = true;
    g.add(hull, canopy, nose, accent, tail);
    // 4 Glowing underside hover-thruster nacelles
    for (const [nx, nz] of [[-0.64, 0.65], [0.64, 0.65], [-0.64, -0.65], [0.64, -0.65]]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.56), matObsidian);
      pod.position.set(nx, -0.04, nz);
      const thrust = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.16, 0.12, 8), matNeonCyan);
      thrust.position.set(nx, -0.18, nz);
      thrust.userData.noShadow = true;
      g.add(pod, thrust);
    }
    return g;
  }

  /** 38b. STEALTH BLACK TACTICAL HELICOPTER (Spinning Rotors, Skids, Nav Beacons & Searchlight!) */
  function buildBlackHelicopter({ hasSpotlight = true, isParked = false } = {}) {
    const g = new THREE.Group();
    const matStealth = new THREE.MeshStandardMaterial({ color: 0x181d28, roughness: 0.36, metalness: 0.66 });
    const matEdge = new THREE.MeshStandardMaterial({ color: 0x2b3446, roughness: 0.42, metalness: 0.58 });

    // Faceted stealth fuselage + sloped armored nose + tinted canopy
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.54, 1.85), matStealth);
    body.position.set(0, 0.52, 0.05);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.72), matStealth);
    nose.position.set(0, 0.44, 1.15);
    nose.rotation.x = 0.24;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.32, 0.84), matCockpit);
    canopy.position.set(0, 0.64, 0.72);
    canopy.rotation.x = 0.28;
    const engineDeck = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 1.12), matEdge);
    engineDeck.position.set(0, 0.86, -0.12);
    g.add(body, nose, canopy, engineDeck);

    // Side tactical sensor/weapon stub-wings + FLIR chin gimbal turret
    const stub = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.10, 0.44), matEdge);
    stub.position.set(0, 0.52, 0.10);
    const flir = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), matDarkSteel);
    flir.position.set(0, 0.28, 1.28);
    g.add(stub, flir);

    // Tapered stealth tail boom + swept vertical stabilizer + horizontal tailplane
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 1.95), matStealth);
    boom.position.set(0, 0.62, -1.68);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.72, 0.46), matStealth);
    fin.position.set(0, 0.88, -2.55);
    fin.rotation.x = -0.22;
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.26), matEdge);
    hStab.position.set(0, 0.66, -2.32);
    g.add(boom, fin, hStab);

    // Twin tubular landing skids & cross-struts (grounded at y = 0 for helipad landing!)
    for (const sx of [-0.46, 0.46]) {
      const skid = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.85), matDarkSteel);
      skid.position.set(sx, 0.04, 0.18);
      for (const sz of [-0.32, 0.62]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.30, 0.05), matDarkSteel);
        strut.position.set(sx * 0.88, 0.18, sz);
        strut.rotation.z = sx > 0 ? 0.26 : -0.26;
        g.add(strut);
      }
      g.add(skid);
    }

    // Main Rotor Mast + 4-Blade Stealth Rotor + Airborne Motion Blur Disc!
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.28, 8), matDarkSteel);
    mast.position.set(0, 1.06, 0.02);
    g.add(mast);

    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 1.20, 0.02);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10), matEdge);
    mainRotor.add(hub);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 3.65), matStealth);
      blade.rotation.y = (b * Math.PI) / 4;
      mainRotor.add(blade);
    }
    if (!isParked) {
      const blurDisc = new THREE.Mesh(
        new THREE.CircleGeometry(1.88, 24),
        new THREE.MeshBasicMaterial({
          color: 0x64748b,
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      blurDisc.rotation.x = -Math.PI / 2;
      blurDisc.userData.noShadow = true;
      mainRotor.add(blurDisc);
    }
    g.userData.mainRotor = mainRotor;
    g.add(mainRotor);

    // Spinning Tail Rotor
    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.10, 0.96, -2.58);
    for (let b = 0; b < 2; b++) {
      const tb = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.66, 0.07), matEdge);
      tb.rotation.x = (b * Math.PI) / 2;
      tailRotor.add(tb);
    }
    g.userData.tailRotor = tailRotor;
    g.add(tailRotor);

    // Aviation Nav Strobes (red port, green starboard, red tail beacon!)
    const navL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff2244 }));
    navL.position.set(-0.88, 0.52, 0.10);
    navL.userData.noShadow = true;
    const navR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    navR.position.set(0.88, 0.52, 0.10);
    navR.userData.noShadow = true;
    const tailStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff2244 }));
    tailStrobe.position.set(0, 1.26, -2.62);
    tailStrobe.userData.noShadow = true;
    g.userData.tailStrobe = tailStrobe;
    g.add(navL, navR, tailStrobe);

    // Tactical Downward Angled Volumetric Searchlight Cone!
    if (hasSpotlight && !isParked) {
      const lampLens = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), matWarmGlow);
      lampLens.position.set(0, 0.25, 1.38);
      lampLens.userData.noShadow = true;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.75, 6.2, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xdbeafe,
          transparent: true,
          opacity: 0.15,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      cone.position.set(0, -2.65, 2.55);
      cone.rotation.x = -0.38;
      cone.userData.noShadow = true;
      g.add(lampLens, cone);
    }

    return shadowify(g);
  }

  /** 39. SWEEPING SKYLINE LIGHT-SHOW SEARCHLIGHT BEAM */
  function buildSearchlightBeam(colorHex = 0x22d3ee, height = 13.0, phase = 0) {
    const pivot = new THREE.Group();
    const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.28, 10), matDarkSteel);
    pivot.add(emitter);
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(1.35, height, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.13,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    // Flip cone so narrow tip starts at emitter and flares upward into the night sky!
    beam.rotation.x = Math.PI;
    beam.position.y = height / 2 + 0.15;
    beam.userData.noShadow = true;
    pivot.add(beam);
    pivot.userData.phase = phase;
    return pivot;
  }

  /** 40. POLICE ROADBLOCK BARRICADE */
  function buildPoliceRoadblock() {
    const g = new THREE.Group();
    for (const bx of [-0.65, 0.65]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 0.18), matHazard);
      bar.position.set(bx, 0.24, 0);
      const flash = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), matNeonCyan);
      flash.position.set(bx, 0.50, 0);
      flash.userData.noShadow = true;
      g.add(bar, flash);
    }
    return shadowify(g);
  }

  /** 41. FUTURISTIC FLOATING HOLOGRAPHIC SKY-PROJECTION (Blade Runner 2049 Spire Holo!) */
  function buildHoloProjection(colorHex = 0x22d3ee, scale = 1.0) {
    const g = new THREE.Group();
    const wireMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      wireframe: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.95 * scale, 0), wireMat);
    oct.userData.noShadow = true;
    const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.62 * scale, 0), coreMat);
    inner.userData.noShadow = true;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.32 * scale, 0.035 * scale, 6, 24),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    ring.rotation.x = Math.PI / 2.2;
    ring.userData.noShadow = true;
    g.add(oct, inner, ring);
    return g;
  }

  /** 42. ELEVATED FIBER-OPTIC SKY-DATA CONDUIT (Glowing Aerial Energy Beam Between Skyscrapers!) */
  function buildSkyDataConduit(x1, y1, z1, x2, y2, z2, colorHex = 0x22d3ee) {
    const p1 = new THREE.Vector3(x1, y1, z1);
    const p2 = new THREE.Vector3(x2, y2, z2);
    const mid = p1.clone().lerp(p2, 0.5);
    mid.y -= 0.75; // subtle architectural catenary sag
    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.055, 6, false),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.78, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    tube.userData.noShadow = true;
    return tube;
  }

  /** 43. INTERACTIVE 3D TERRITORY OVERLAY (Ground Corner Frame + Floating Ownership Holo-Beacon!) */
  function buildTerritoryMarker(w = 6.2, d = 6.2, isHQ = false, heightY = 4.6) {
    const g = new THREE.Group();
    const borderMat = new THREE.MeshBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const thick = 0.14;
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, thick), borderMat);
    f.position.set(0, 0.04, d / 2);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, thick), borderMat);
    b.position.set(0, 0.04, -d / 2);
    const l = new THREE.Mesh(new THREE.BoxGeometry(thick, 0.04, d), borderMat);
    l.position.set(-w / 2, 0.04, 0);
    const r = new THREE.Mesh(new THREE.BoxGeometry(thick, 0.04, d), borderMat);
    r.position.set(w / 2, 0.04, 0);
    for (const m of [f, b, l, r]) { m.userData.noShadow = true; g.add(m); }

    // Selection pulse ring (visible only when block is selected!)
    const selGeo = new THREE.RingGeometry(Math.max(w, d) * 0.52, Math.max(w, d) * 0.58, 32);
    selGeo.rotateX(-Math.PI / 2);
    const selMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const selRing = new THREE.Mesh(selGeo, selMat);
    selRing.position.y = 0.07;
    selRing.visible = false;
    selRing.userData.noShadow = true;
    g.add(selRing);

    // Floating Ownership Holo-Diamond (Double Crown for Megacorp HQ Victory Towers!)
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(isHQ ? 0.56 : 0.36, 0), beaconMat);
    diamond.position.y = heightY;
    diamond.userData.noShadow = true;
    g.add(diamond);

    let skyBeamMat = null;
    if (isHQ) {
      const hqCrown = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.06, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.86, depthWrite: false })
      );
      hqCrown.rotation.x = Math.PI / 2;
      hqCrown.position.y = heightY;
      hqCrown.userData.noShadow = true;
      g.add(hqCrown);

      // Tron-inspired dramatic vertical atmospheric sky-beacon piercing into the night fog (Images 4 & 6!)
      skyBeamMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.13,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.56, 22, 12, 1, true), skyBeamMat);
      skyBeam.position.y = heightY + 11.0;
      skyBeam.userData.noShadow = true;
      g.add(skyBeam);
    }

    // Guided Tutorial Spotlight Beacon (pulses brightly on the exact block the Tutorial wants clicked!)
    const tutMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const tutBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.35, 18, 16, 1, true), tutMat);
    tutBeam.position.y = 9.0;
    tutBeam.visible = false;
    tutBeam.userData.noShadow = true;
    g.add(tutBeam);

    // Rival Intent Warning Ring (flashes red/amber when Intel exposes an incoming rival strike!)
    const warnGeo = new THREE.RingGeometry(1.1, 1.38, 24);
    warnGeo.rotateX(-Math.PI / 2);
    const warnMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const warnRing = new THREE.Mesh(warnGeo, warnMat);
    warnRing.position.y = heightY - 0.1;
    warnRing.visible = false;
    warnRing.userData.noShadow = true;
    g.add(warnRing);

    // Sleek Cyberpunk EMP Blackout Effect (2 pulsing electric-blue plasma rings + ground EMP halo — zero debug wireframes!)
    const blackoutGroup = new THREE.Group();
    blackoutGroup.visible = false;
    const empRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const empHaloGeo = new THREE.RingGeometry(w * 0.38, w * 0.48, 32);
    empHaloGeo.rotateX(-Math.PI / 2);
    const empHalo = new THREE.Mesh(empHaloGeo, empRingMat);
    empHalo.position.y = 0.08;
    empHalo.userData.noShadow = true;

    const empScan1 = new THREE.Mesh(new THREE.TorusGeometry(w * 0.44, 0.045, 6, 32), empRingMat);
    empScan1.rotation.x = Math.PI / 2;
    empScan1.position.y = 0.9;
    empScan1.userData.noShadow = true;

    const empScan2 = new THREE.Mesh(new THREE.TorusGeometry(w * 0.44, 0.035, 6, 32), empRingMat);
    empScan2.rotation.x = Math.PI / 2;
    empScan2.position.y = 2.0;
    empScan2.userData.noShadow = true;

    blackoutGroup.add(empHalo, empScan1, empScan2);
    g.add(blackoutGroup);

    // Invisible click hitbox covering the entire block volume for effortless raycast clicking!
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(w, Math.max(4.5, heightY), d),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.y = Math.max(2.25, heightY / 2);
    hitBox.userData.noShadow = true;
    g.add(hitBox);

    for (const pm of [borderMat, selMat, beaconMat, skyBeamMat, tutMat, warnMat, empRingMat]) {
      if (pm) pm.userData.perBuild = true;
    }

    g.userData = {
      borderMat,
      beaconMat,
      selMat,
      selRing,
      warnMat,
      warnRing,
      blackoutGroup,
      empRingMat,
      empScan1,
      empScan2,
      diamond,
      hitBox,
      baseY: heightY,
      skyBeamMat,
      tutMat,
      tutBeam,
    };
    return g;
  }

  return {
    buildCorporateBlock,
    buildCorpoSkyscraper,
    buildOfficeTower,
    buildCommercialBlock,
    buildGrandConcourse,
    buildParkingGarage,
    buildHabTower,
    buildTownhouseRow,
    buildCivicPlaza,
    buildSiloRefinery,
    buildSteppedTerraceHall,
    buildRadarCommsHQ,
    buildPyramidBunker,
    buildCheckpointGate,
    buildUrbanPark,
    buildTerracedPipes,
    buildWatchtower,
    buildWarehouseHall,
    buildAtriumBunker,
    buildFloodlightPylon,
    buildSkybridge,
    buildMonorailTrack,
    buildMonorailLoop,
    buildMonorailCar,
    buildMonorailTrain,
    buildMonorailStation,
    buildPipeTrench,
    buildSpinnerCar,
    buildArmoredAPC,
    buildCargoHauler,
    buildLightCycle,
    buildPerson,
    buildCyberKiosk,
    buildTransitShelter,
    buildDumpster,
    buildFenceSegment,
    buildTrashDrum,
    buildStreetLamp,
    buildTrafficSignal,
    buildBench,
    buildPlanter,
    buildVendingMachine,
    buildTwinTowerCampus,
    buildCyberClinic,
    buildPolicePrecinct,
    buildNightclub,
    buildPowerSubstation,
    buildNoodleStall,
    buildAlleyNeonString,
    buildMegaBillboard,
    buildCanalBridge,
    buildCargoCrane,
    buildFreightBarge,
    buildPatrolDrone,
    buildFlyingAV,
    buildBlackHelicopter,
    buildSearchlightBeam,
    buildPoliceRoadblock,
    buildHoloProjection,
    buildSkyDataConduit,
    buildTerritoryMarker,
  };
}
