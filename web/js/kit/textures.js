import * as THREE from "three";

/**
 * High-Detail Procedural PBR Texture Set (Diffuse + Bump + Roughness) for 1993 Syndicate 3D Kit.
 *
 * Paired bump & roughness maps make brick mortar, concrete paving seams, ribbed
 * steel roadways, and wet rain puddles genuinely catch light at street-level zoom!
 */

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

function addNoise(ctx, w, h, density = 0.05, alpha = 0.07) {
  const count = Math.floor(w * h * density);
  for (let i = 0; i < count; i++) {
    const rx = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * w;
    const ry = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1) * h;
    const v = i % 2 === 0 ? 0 : 255;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha})`;
    ctx.fillRect(rx, ry, 2, 2);
  }
}

function toTex(canvas, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSyndicateTextures() {
  // 1. Concrete Plaza (Color + Bump + Wet-Puddle Roughness!)
  const [cPlaza, ctxP] = makeCanvas(512, 512);
  const [cPlazaB, ctxPB] = makeCanvas(512, 512);
  const [cPlazaR, ctxPR] = makeCanvas(512, 512);

  ctxP.fillStyle = "#8a8570";
  ctxP.fillRect(0, 0, 512, 512);
  ctxPB.fillStyle = "#c8c8c8";
  ctxPB.fillRect(0, 0, 512, 512);
  ctxPR.fillStyle = "#d8d8d8"; // dry concrete rough
  ctxPR.fillRect(0, 0, 512, 512);

  // Subtle wet rain-puddle sheen patches (darker roughness = glossy reflection!)
  for (const [px, py, rad] of [[140, 180, 95], [380, 340, 110], [290, 90, 70]]) {
    const rg = ctxPR.createRadialGradient(px, py, 10, px, py, rad);
    rg.addColorStop(0, "#242424");
    rg.addColorStop(0.6, "#555555");
    rg.addColorStop(1, "rgba(216,216,216,0)");
    ctxPR.fillStyle = rg;
    ctxPR.fillRect(px - rad, py - rad, rad * 2, rad * 2);

    const pg = ctxP.createRadialGradient(px, py, 10, px, py, rad);
    pg.addColorStop(0, "rgba(32,36,30,0.22)");
    pg.addColorStop(1, "rgba(32,36,30,0)");
    ctxP.fillStyle = pg;
    ctxP.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }

  // Crisp 8x8 concrete paving slab joints in Color + Bump!
  ctxP.strokeStyle = "rgba(36, 38, 30, 0.55)";
  ctxP.lineWidth = 3;
  ctxPB.strokeStyle = "#1a1a1a";
  ctxPB.lineWidth = 4;
  for (let i = 0; i <= 512; i += 64) {
    ctxP.beginPath(); ctxP.moveTo(i, 0); ctxP.lineTo(i, 512); ctxP.stroke();
    ctxP.beginPath(); ctxP.moveTo(0, i); ctxP.lineTo(512, i); ctxP.stroke();
    ctxPB.beginPath(); ctxPB.moveTo(i, 0); ctxPB.lineTo(i, 512); ctxPB.stroke();
    ctxPB.beginPath(); ctxPB.moveTo(0, i); ctxPB.lineTo(512, i); ctxPB.stroke();
  }
  // Subtle slab-to-slab weathering tone variance
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const shade = ((x * 7 + y * 13) % 23) - 11;
      ctxP.fillStyle = shade > 0 ? `rgba(255,250,235,${shade * 0.005})` : `rgba(20,22,18,${-shade * 0.007})`;
      ctxP.fillRect(x + 2, y + 2, 60, 60);
      ctxP.strokeStyle = "rgba(230,225,205,0.22)";
      ctxP.lineWidth = 1;
      ctxP.strokeRect(x + 3, y + 3, 58, 58);
    }
  }
  addNoise(ctxP, 512, 512, 0.04, 0.06);
  addNoise(ctxPB, 512, 512, 0.03, 0.09);

  // 2. Ribbed Steel Grate Roadway (Color + Bump!)
  const [cRoad, ctxR] = makeCanvas(512, 512);
  const [cRoadB, ctxRB] = makeCanvas(512, 512);
  ctxR.fillStyle = "#363c48";
  ctxR.fillRect(0, 0, 512, 512);
  ctxRB.fillStyle = "#707070";
  ctxRB.fillRect(0, 0, 512, 512);

  for (let x = 0; x < 512; x += 16) {
    ctxR.fillStyle = "rgba(14, 18, 24, 0.62)";
    ctxR.fillRect(x, 28, 5, 456);
    ctxR.fillStyle = "rgba(155, 168, 188, 0.16)";
    ctxR.fillRect(x + 5, 28, 3, 456);
    ctxRB.fillStyle = "#181818";
    ctxRB.fillRect(x, 28, 5, 456);
    ctxRB.fillStyle = "#e0e0e0";
    ctxRB.fillRect(x + 5, 28, 4, 456);
  }
  // Signature Bullfrog Red & White Curbs
  for (let x = 0; x < 512; x += 64) {
    ctxR.fillStyle = (x / 64) % 2 === 0 ? "#cc4436" : "#dfd9cc";
    ctxR.fillRect(x, 0, 64, 28);
    ctxR.fillRect(x, 484, 64, 28);
    ctxRB.fillStyle = "#ffffff";
    ctxRB.fillRect(x, 0, 62, 28);
    ctxRB.fillRect(x, 484, 62, 28);
  }
  // Double amber center rail lines
  ctxR.fillStyle = "#ebb23b";
  ctxR.fillRect(0, 242, 512, 10);
  ctxR.fillRect(0, 260, 512, 10);
  // Subtle tire grooves
  ctxR.fillStyle = "rgba(10,12,16,0.28)";
  ctxR.fillRect(0, 96, 512, 68);
  ctxR.fillRect(0, 348, 512, 68);
  addNoise(ctxR, 512, 512, 0.03, 0.05);

  // 3. 4-Way Hazard Intersection with Glowing Amber Roundabout Hub
  const [cInter, ctxI] = makeCanvas(512, 512);
  ctxI.fillStyle = "#363c48";
  ctxI.fillRect(0, 0, 512, 512);
  ctxI.strokeStyle = "rgba(16, 20, 26, 0.5)";
  ctxI.lineWidth = 3;
  for (let i = 0; i < 512; i += 24) {
    ctxI.beginPath(); ctxI.moveTo(i, 0); ctxI.lineTo(i, 512); ctxI.stroke();
    ctxI.beginPath(); ctxI.moveTo(0, i); ctxI.lineTo(512, i); ctxI.stroke();
  }
  const drawHazard = (x, y, w, h) => {
    ctxI.save();
    ctxI.beginPath(); ctxI.rect(x, y, w, h); ctxI.clip();
    ctxI.fillStyle = "#e6aa2e";
    ctxI.fillRect(x, y, w, h);
    ctxI.fillStyle = "#1b1f26";
    for (let s = -512; s < 1024; s += 36) {
      ctxI.beginPath();
      ctxI.moveTo(x + s, y);
      ctxI.lineTo(x + s + 18, y);
      ctxI.lineTo(x + s - 42, y + h);
      ctxI.lineTo(x + s - 60, y + h);
      ctxI.closePath();
      ctxI.fill();
    }
    ctxI.restore();
  };
  drawHazard(48, 12, 416, 48);
  drawHazard(48, 452, 416, 48);
  drawHazard(12, 48, 48, 416);
  drawHazard(452, 48, 48, 416);

  // Corner concrete storm-drain manhole plates
  for (const [cx, cy] of [[8, 8], [440, 8], [8, 440], [440, 440]]) {
    ctxI.fillStyle = "#8a8570";
    ctxI.fillRect(cx, cy, 64, 64);
    ctxI.strokeStyle = "#2b2f38";
    ctxI.lineWidth = 3;
    ctxI.strokeRect(cx + 2, cy + 2, 60, 60);
    ctxI.fillStyle = "#252930";
    ctxI.beginPath();
    ctxI.arc(cx + 32, cy + 32, 16, 0, Math.PI * 2);
    ctxI.fill();
    ctxI.strokeStyle = "#6c737d";
    ctxI.lineWidth = 2;
    ctxI.beginPath();
    ctxI.arc(cx + 32, cy + 32, 12, 0, Math.PI * 2);
    ctxI.stroke();
  }

  // Glowing amber intersection roundabout pad
  const hubG = ctxI.createRadialGradient(256, 256, 18, 256, 256, 86);
  hubG.addColorStop(0, "#3a3123");
  hubG.addColorStop(0.45, "#f5b02e");
  hubG.addColorStop(0.72, "#a86114");
  hubG.addColorStop(1, "rgba(54, 60, 72, 0)");
  ctxI.fillStyle = hubG;
  ctxI.beginPath(); ctxI.arc(256, 256, 86, 0, Math.PI * 2); ctxI.fill();
  ctxI.strokeStyle = "#fef08a";
  ctxI.lineWidth = 7;
  ctxI.beginPath(); ctxI.arc(256, 256, 44, 0, Math.PI * 2); ctxI.stroke();

  // 4. Terracotta Sandstone Masonry (Color + Bump!)
  const [cBrick, ctxB] = makeCanvas(512, 256);
  const [cBrickB, ctxBB] = makeCanvas(512, 256);
  const bg = ctxB.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, "#c29272");
  bg.addColorStop(0.65, "#a06f53");
  bg.addColorStop(1, "#6b4532");
  ctxB.fillStyle = bg;
  ctxB.fillRect(0, 0, 512, 256);
  ctxBB.fillStyle = "#d0d0d0";
  ctxBB.fillRect(0, 0, 512, 256);

  // Real staggered ashlar stone/brick courses in diffuse & bump!
  ctxB.strokeStyle = "rgba(42, 22, 14, 0.45)";
  ctxB.lineWidth = 2;
  ctxBB.strokeStyle = "#222222";
  ctxBB.lineWidth = 3;
  for (let row = 0; row < 16; row++) {
    const y = row * 16;
    ctxB.beginPath(); ctxB.moveTo(0, y); ctxB.lineTo(512, y); ctxB.stroke();
    ctxBB.beginPath(); ctxBB.moveTo(0, y); ctxBB.lineTo(512, y); ctxBB.stroke();
    const off = (row % 2) * 24;
    for (let x = off; x < 512; x += 48) {
      ctxB.beginPath(); ctxB.moveTo(x, y); ctxB.lineTo(x, y + 16); ctxB.stroke();
      ctxBB.beginPath(); ctxBB.moveTo(x, y); ctxBB.lineTo(x, y + 16); ctxBB.stroke();
    }
  }
  addNoise(ctxB, 512, 256, 0.04, 0.06);

  // 5. Industrial Steel Roof Deck (Color + Bump!)
  const [cRoof, ctxRf] = makeCanvas(512, 512);
  const [cRoofB, ctxRfB] = makeCanvas(512, 512);
  ctxRf.fillStyle = "#333a44";
  ctxRf.fillRect(0, 0, 512, 512);
  ctxRfB.fillStyle = "#b0b0b0";
  ctxRfB.fillRect(0, 0, 512, 512);
  ctxRf.strokeStyle = "#161a21";
  ctxRf.lineWidth = 4;
  ctxRfB.strokeStyle = "#181818";
  ctxRfB.lineWidth = 5;
  for (let i = 0; i <= 512; i += 64) {
    ctxRf.beginPath(); ctxRf.moveTo(i, 0); ctxRf.lineTo(i, 512); ctxRf.stroke();
    ctxRf.beginPath(); ctxRf.moveTo(0, i); ctxRf.lineTo(512, i); ctxRf.stroke();
    ctxRfB.beginPath(); ctxRfB.moveTo(i, 0); ctxRfB.lineTo(i, 512); ctxRfB.stroke();
    ctxRfB.beginPath(); ctxRfB.moveTo(0, i); ctxRfB.lineTo(512, i); ctxRfB.stroke();
  }
  // Rivets in corners of each steel roof panel!
  ctxRf.fillStyle = "#5c6675";
  ctxRfB.fillStyle = "#ffffff";
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      for (const [rx, ry] of [[8, 8], [56, 8], [8, 56], [56, 56]]) {
        ctxRf.fillRect(x + rx, y + ry, 3, 3);
        ctxRfB.fillRect(x + rx, y + ry, 4, 4);
      }
    }
  }
  addNoise(ctxRf, 512, 512, 0.03, 0.05);

  // 6. Rusty Maroon Corrugated Metal (Color + Bump!)
  const [cRust, ctxRs] = makeCanvas(256, 256);
  const [cRustB, ctxRsB] = makeCanvas(256, 256);
  ctxRs.fillStyle = "#593736";
  ctxRs.fillRect(0, 0, 256, 256);
  ctxRsB.fillStyle = "#808080";
  ctxRsB.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 14) {
    ctxRs.fillStyle = "rgba(25, 12, 12, 0.48)";
    ctxRs.fillRect(x, 0, 5, 256);
    ctxRs.fillStyle = "rgba(185, 125, 112, 0.22)";
    ctxRs.fillRect(x + 5, 0, 3, 256);
    ctxRsB.fillStyle = "#1c1c1c";
    ctxRsB.fillRect(x, 0, 5, 256);
    ctxRsB.fillStyle = "#efefef";
    ctxRsB.fillRect(x + 5, 0, 4, 256);
  }
  addNoise(ctxRs, 256, 256, 0.04, 0.07);

  // 7. Hazard Stripes & Checkered Bay Shutter
  const [cHaz, ctxH] = makeCanvas(128, 64);
  ctxH.fillStyle = "#e6aa2e";
  ctxH.fillRect(0, 0, 128, 64);
  ctxH.fillStyle = "#181c22";
  for (let x = -64; x < 192; x += 24) {
    ctxH.beginPath();
    ctxH.moveTo(x, 0); ctxH.lineTo(x + 12, 0);
    ctxH.lineTo(x - 16, 64); ctxH.lineTo(x - 28, 64);
    ctxH.closePath(); ctxH.fill();
  }

  const [cCheck, ctxCh] = makeCanvas(128, 64);
  for (let y = 0; y < 64; y += 16) {
    for (let x = 0; x < 128; x += 16) {
      ctxCh.fillStyle = ((x + y) / 16) % 2 === 0 ? "#e2dcd0" : "#22262e";
      ctxCh.fillRect(x, y, 16, 16);
    }
  }

  // 8. Glowing Cyber-Kiosk & Retro Facade Billboard (Image 4 red canister ad!)
  const [cAd, ctxAd] = makeCanvas(128, 128);
  ctxAd.fillStyle = "#101824";
  ctxAd.fillRect(0, 0, 128, 128);
  ctxAd.strokeStyle = "#f5b02e";
  ctxAd.lineWidth = 6;
  ctxAd.strokeRect(5, 5, 118, 118);
  ctxAd.fillStyle = "#f5b02e";
  ctxAd.font = "bold 20px monospace";
  ctxAd.textAlign = "center";
  ctxAd.fillText("EUROCORP", 64, 42);
  ctxAd.fillStyle = "#7dd3fc";
  ctxAd.fillRect(20, 58, 88, 10);
  ctxAd.fillStyle = "#e2e8f0";
  ctxAd.fillRect(28, 78, 72, 6);
  ctxAd.fillRect(36, 94, 56, 6);

  // Retro White-Framed Facade Billboard (Bullfrog red canister / synth-drink style, Image 4!)
  const [cBill, ctxBl] = makeCanvas(256, 128);
  ctxBl.fillStyle = "#e7e4dc";
  ctxBl.fillRect(0, 0, 256, 128);
  ctxBl.strokeStyle = "#22262e";
  ctxBl.lineWidth = 8;
  ctxBl.strokeRect(4, 4, 248, 120);
  // Diagonal crimson corporate canister graphic
  ctxBl.save();
  ctxBl.translate(128, 64);
  ctxBl.rotate(-0.35);
  ctxBl.fillStyle = "#b92b27";
  ctxBl.fillRect(-62, -26, 124, 52);
  ctxBl.fillStyle = "#7f1d1d";
  ctxBl.fillRect(-62, 6, 124, 20);
  ctxBl.fillStyle = "#cbd5e1";
  ctxBl.fillRect(54, -26, 14, 52);
  ctxBl.fillStyle = "#f8fafc";
  ctxBl.font = "bold 18px monospace";
  ctxBl.textAlign = "center";
  ctxBl.fillText("SYNTH-X", -4, 4);
  ctxBl.restore();

  // 9. Weathered Olive-Ochre Urban Park Grass Turf (Images 5, 11, 13!)
  const [cGrass, ctxG] = makeCanvas(256, 256);
  ctxG.fillStyle = "#6e6b3a";
  ctxG.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const gx = Math.abs((Math.sin(i * 19.19) * 43758.5) % 1) * 256;
    const gy = Math.abs((Math.sin(i * 91.37) * 43758.5) % 1) * 256;
    const pick = i % 3;
    ctxG.fillStyle = pick === 0 ? "rgba(148,142,68,0.55)" : pick === 1 ? "rgba(68,74,34,0.5)" : "rgba(182,158,76,0.35)";
    ctxG.fillRect(gx, gy, 3, 2);
  }

  // 10. Brutalist Cast-Concrete Architectural Wall (Color + Bump) for High-Rises, Hab-Towers & Garages
  const [cConcWall, ctxCW] = makeCanvas(512, 512);
  const [cConcWallB, ctxCWB] = makeCanvas(512, 512);
  const cwg = ctxCW.createLinearGradient(0, 0, 0, 512);
  cwg.addColorStop(0, "#918c7d");
  cwg.addColorStop(0.55, "#7d796c");
  cwg.addColorStop(1, "#5c594f");
  ctxCW.fillStyle = cwg;
  ctxCW.fillRect(0, 0, 512, 512);
  ctxCWB.fillStyle = "#c4c4c4";
  ctxCWB.fillRect(0, 0, 512, 512);
  ctxCW.strokeStyle = "rgba(32, 34, 30, 0.45)";
  ctxCW.lineWidth = 3;
  ctxCWB.strokeStyle = "#262626";
  ctxCWB.lineWidth = 4;
  for (let y = 0; y <= 512; y += 64) {
    ctxCW.beginPath(); ctxCW.moveTo(0, y); ctxCW.lineTo(512, y); ctxCW.stroke();
    ctxCWB.beginPath(); ctxCWB.moveTo(0, y); ctxCWB.lineTo(512, y); ctxCWB.stroke();
  }
  for (let x = 0; x <= 512; x += 128) {
    ctxCW.beginPath(); ctxCW.moveTo(x, 0); ctxCW.lineTo(x, 512); ctxCW.stroke();
    ctxCWB.beginPath(); ctxCWB.moveTo(x, 0); ctxCWB.lineTo(x, 512); ctxCWB.stroke();
  }
  // Formwork tie-rod dimples
  ctxCW.fillStyle = "rgba(25, 25, 22, 0.45)";
  for (let y = 32; y < 512; y += 64) {
    for (let x = 32; x < 512; x += 64) {
      ctxCW.fillRect(x - 2, y - 2, 4, 4);
    }
  }
  addNoise(ctxCW, 512, 512, 0.04, 0.06);

  // 11. Corporate Slate-Granite Cladding (Downtown High-Rises)
  const [cSlate, ctxSl] = makeCanvas(512, 512);
  const slg = ctxSl.createLinearGradient(0, 0, 0, 512);
  slg.addColorStop(0, "#4f5b6b");
  slg.addColorStop(0.6, "#3c4654");
  slg.addColorStop(1, "#2a323d");
  ctxSl.fillStyle = slg;
  ctxSl.fillRect(0, 0, 512, 512);
  ctxSl.strokeStyle = "rgba(18, 22, 28, 0.55)";
  ctxSl.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    ctxSl.beginPath(); ctxSl.moveTo(0, i); ctxSl.lineTo(512, i); ctxSl.stroke();
    ctxSl.beginPath(); ctxSl.moveTo(i, 0); ctxSl.lineTo(i, 512); ctxSl.stroke();
  }
  addNoise(ctxSl, 512, 512, 0.03, 0.05);

  // 12. Rooftop Helipad ("H") Texture
  const [cHeli, ctxHl] = makeCanvas(256, 256);
  ctxHl.fillStyle = "#2b3340";
  ctxHl.fillRect(0, 0, 256, 256);
  ctxHl.strokeStyle = "#f5b02e";
  ctxHl.lineWidth = 10;
  ctxHl.beginPath();
  ctxHl.arc(128, 128, 92, 0, Math.PI * 2);
  ctxHl.stroke();
  ctxHl.fillStyle = "#f8fafc";
  ctxHl.fillRect(78, 66, 24, 124);
  ctxHl.fillRect(154, 66, 24, 124);
  ctxHl.fillRect(96, 116, 64, 24);
  // Corner markings
  ctxHl.fillStyle = "#f5b02e";
  for (const [cx, cy] of [[18, 18], [220, 18], [18, 220], [220, 220]]) {
    ctxHl.fillRect(cx, cy, 18, 18);
  }

  // 13. Corporate & Midtown Commercial Signs (Night City meets 1993 Syndicate!)
  const makeSignTex = (bg, border, text, textCol, vertical = false) => {
    const [c, ctx] = makeCanvas(vertical ? 128 : 256, vertical ? 256 : 96);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, c.width - 10, c.height - 10);
    ctx.fillStyle = textCol;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (vertical) {
      ctx.font = "bold 30px monospace";
      const chars = text.split("");
      const step = (c.height - 44) / Math.max(1, chars.length);
      chars.forEach((ch, idx) => {
        ctx.fillText(ch, c.width / 2, 26 + step * (idx + 0.5));
      });
    } else {
      ctx.font = "bold 36px monospace";
      ctx.fillText(text, c.width / 2, c.height / 2 + 2);
    }
    return toTex(c, true);
  };

  const corpoSigns = [
    makeSignTex("#111926", "#f5b02e", "EUROCORP", "#fde68a", false),
    makeSignTex("#121f26", "#38bdf8", "KINETIX", "#e0f2fe", false),
    makeSignTex("#21141a", "#fb7185", "OMNITECH", "#ffe4e6", false),
  ];
  const shopSigns = [
    makeSignTex("#261214", "#f97316", "RAMEN", "#fed7aa", true),
    makeSignTex("#0e2229", "#22d3ee", "CLINIC", "#cffafe", true),
    makeSignTex("#221226", "#e879f9", "ARCADE", "#fae8ff", true),
    makeSignTex("#1f1a10", "#facc15", "BAR24H", "#fef08a", true),
  ];
  const parkingSign = makeSignTex("#10223b", "#60a5fa", "P  PARK", "#dbeafe", false);

  // 14. Soft Light Pools
  const makePool = (r, g, b) => {
    const [c, ctx] = makeCanvas(128, 128);
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, `rgba(${r},${g},${b},0.68)`);
    grad.addColorStop(0.5, `rgba(${r},${g},${b},0.30)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return toTex(c, true);
  };

  return {
    plaza: toTex(cPlaza, true),
    plazaBump: toTex(cPlazaB, false),
    plazaRough: toTex(cPlazaR, false),
    roadH: toTex(cRoad, true),
    roadBump: toTex(cRoadB, false),
    roadInter: toTex(cInter, true),
    brickWall: toTex(cBrick, true),
    brickBump: toTex(cBrickB, false),
    concreteWall: toTex(cConcWall, true),
    concreteWallBump: toTex(cConcWallB, false),
    slateWall: toTex(cSlate, true),
    roofGrid: toTex(cRoof, true),
    roofBump: toTex(cRoofB, false),
    rustMetal: toTex(cRust, true),
    rustBump: toTex(cRustB, false),
    hazard: toTex(cHaz, true),
    checker: toTex(cCheck, true),
    kioskAd: toTex(cAd, true),
    billboardAd: toTex(cBill, true),
    grassTurf: toTex(cGrass, true),
    helipad: toTex(cHeli, true),
    corpoSigns,
    shopSigns,
    parkingSign,
    poolWarm: makePool(255, 200, 96),
    poolGreen: makePool(198, 245, 140),
  };
}
