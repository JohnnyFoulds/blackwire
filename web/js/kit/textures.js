import * as THREE from "../../vendor/three.module.min.js";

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

function makePool(r, g, b) {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.68)`);
  grad.addColorStop(0.5, `rgba(${r},${g},${b},0.30)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return toTex(c, true);
}

export function createSyndicateTextures() {
  // 1. Futuristic Rain-Slick Midnight Blue-Slate Cyber Plaza (Color + Bump + Glossy Puddle Roughness!)
  const [cPlaza, ctxP] = makeCanvas(512, 512);
  const [cPlazaB, ctxPB] = makeCanvas(512, 512);
  const [cPlazaR, ctxPR] = makeCanvas(512, 512);

  ctxP.fillStyle = "#1e2636";
  ctxP.fillRect(0, 0, 512, 512);
  ctxPB.fillStyle = "#c8c8c8";
  ctxPB.fillRect(0, 0, 512, 512);
  ctxPR.fillStyle = "#989898"; // rain-damp concrete
  ctxPR.fillRect(0, 0, 512, 512);

  // Subtle rain-slick architectural sheen variation per stone slab (avoids repeating circular polka-dot puddles!)
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const h = ((x * 17 + y * 31) % 37) / 37;
      const rVal = Math.round(92 + h * 64);
      ctxPR.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      ctxPR.fillRect(x + 2, y + 2, 60, 60);
    }
  }

  // Crisp futuristic 8x8 architectural titanium-slate paving joints
  ctxP.strokeStyle = "rgba(9, 13, 22, 0.80)";
  ctxP.lineWidth = 3;
  ctxPB.strokeStyle = "#1a1a1a";
  ctxPB.lineWidth = 4;
  for (let i = 0; i <= 512; i += 64) {
    ctxP.beginPath(); ctxP.moveTo(i, 0); ctxP.lineTo(i, 512); ctxP.stroke();
    ctxP.beginPath(); ctxP.moveTo(0, i); ctxP.lineTo(512, i); ctxP.stroke();
    ctxPB.beginPath(); ctxPB.moveTo(i, 0); ctxPB.lineTo(i, 512); ctxPB.stroke();
    ctxPB.beginPath(); ctxPB.moveTo(0, i); ctxPB.lineTo(512, i); ctxPB.stroke();
  }
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const shade = ((x * 7 + y * 13) % 23) - 11;
      ctxP.fillStyle = shade > 0 ? `rgba(148,186,245,${shade * 0.005})` : `rgba(6,10,18,${-shade * 0.009})`;
      ctxP.fillRect(x + 2, y + 2, 60, 60);
      ctxP.strokeStyle = "rgba(100,150,210,0.14)";
      ctxP.lineWidth = 1;
      ctxP.strokeRect(x + 3, y + 3, 58, 58);
    }
  }
  addNoise(ctxP, 512, 512, 0.03, 0.04);
  addNoise(ctxPB, 512, 512, 0.03, 0.08);

  // 2. Industrial Gunmetal Ribbed Steel Roadway (Cool Cyber-Slate + Acid-Yellow Rails!)
  const [cRoad, ctxR] = makeCanvas(512, 512);
  const [cRoadB, ctxRB] = makeCanvas(512, 512);
  ctxR.fillStyle = "#161d29";
  ctxR.fillRect(0, 0, 512, 512);
  ctxRB.fillStyle = "#707070";
  ctxRB.fillRect(0, 0, 512, 512);

  for (let x = 0; x < 512; x += 16) {
    ctxR.fillStyle = "rgba(6, 10, 18, 0.72)";
    ctxR.fillRect(x, 28, 5, 456);
    ctxR.fillStyle = "rgba(96, 148, 210, 0.16)";
    ctxR.fillRect(x + 5, 28, 3, 456);
    ctxRB.fillStyle = "#181818";
    ctxRB.fillRect(x, 28, 5, 456);
    ctxRB.fillStyle = "#e0e0e0";
    ctxRB.fillRect(x + 5, 28, 4, 456);
  }
  // Cyberpunk 2077 Acid-Yellow & Charcoal Industrial Curbs
  for (let x = 0; x < 512; x += 64) {
    ctxR.fillStyle = (x / 64) % 2 === 0 ? "#facc15" : "#252f40";
    ctxR.fillRect(x, 0, 64, 24);
    ctxR.fillRect(x, 488, 64, 24);
    ctxRB.fillStyle = "#ffffff";
    ctxRB.fillRect(x, 0, 62, 24);
    ctxRB.fillRect(x, 488, 62, 24);
  }
  // Electric Cyan-Yellow Center Guide Strips
  ctxR.fillStyle = "#22d3ee";
  ctxR.fillRect(0, 244, 512, 8);
  ctxR.fillRect(0, 260, 512, 8);
  ctxR.fillStyle = "rgba(4,8,14,0.34)";
  ctxR.fillRect(0, 96, 512, 68);
  ctxR.fillRect(0, 348, 512, 68);
  addNoise(ctxR, 512, 512, 0.025, 0.04);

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

  // 4. Futuristic Brushed Titanium-Slate Composite Wall Cladding (Replaces brown brick!)
  const [cBrick, ctxB] = makeCanvas(512, 256);
  const [cBrickB, ctxBB] = makeCanvas(512, 256);
  const bg = ctxB.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, "#46556e");
  bg.addColorStop(0.55, "#303c50");
  bg.addColorStop(1, "#1c2433");
  ctxB.fillStyle = bg;
  ctxB.fillRect(0, 0, 512, 256);
  ctxBB.fillStyle = "#d0d0d0";
  ctxBB.fillRect(0, 0, 512, 256);

  // Clean futuristic interlocking architectural panels + subtle cyan tech-seam highlights
  ctxB.strokeStyle = "rgba(12, 18, 28, 0.65)";
  ctxB.lineWidth = 3;
  ctxBB.strokeStyle = "#222222";
  ctxBB.lineWidth = 4;
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    ctxB.beginPath(); ctxB.moveTo(0, y); ctxB.lineTo(512, y); ctxB.stroke();
    ctxBB.beginPath(); ctxBB.moveTo(0, y); ctxBB.lineTo(512, y); ctxBB.stroke();
    const off = (row % 2) * 32;
    for (let x = off; x < 512; x += 64) {
      ctxB.beginPath(); ctxB.moveTo(x, y); ctxB.lineTo(x, y + 32); ctxB.stroke();
      ctxBB.beginPath(); ctxBB.moveTo(x, y); ctxBB.lineTo(x, y + 32); ctxBB.stroke();
    }
  }
  // Subtle recessed cyan micro-LED panel accent line
  ctxB.fillStyle = "rgba(34, 211, 238, 0.35)";
  ctxB.fillRect(0, 62, 512, 3);
  addNoise(ctxB, 512, 256, 0.025, 0.04);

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

  // 6. Anodized Gunmetal-Cobalt Ribbed Cyber-Armor Metal (Replaces muddy brown rust!)
  const [cRust, ctxRs] = makeCanvas(256, 256);
  const [cRustB, ctxRsB] = makeCanvas(256, 256);
  ctxRs.fillStyle = "#243045";
  ctxRs.fillRect(0, 0, 256, 256);
  ctxRsB.fillStyle = "#808080";
  ctxRsB.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 14) {
    ctxRs.fillStyle = "rgba(8, 14, 24, 0.56)";
    ctxRs.fillRect(x, 0, 5, 256);
    ctxRs.fillStyle = "rgba(96, 165, 250, 0.22)";
    ctxRs.fillRect(x + 5, 0, 3, 256);
    ctxRsB.fillStyle = "#1c1c1c";
    ctxRsB.fillRect(x, 0, 5, 256);
    ctxRsB.fillStyle = "#efefef";
    ctxRsB.fillRect(x + 5, 0, 4, 256);
  }
  addNoise(ctxRs, 256, 256, 0.03, 0.05);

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
  ctxAd.fillText("MERIDIAN", 64, 42);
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

  // 9. Cyberpunk Emerald-Teal Urban Park Turf
  const [cGrass, ctxG] = makeCanvas(256, 256);
  ctxG.fillStyle = "#1a3c36";
  ctxG.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const gx = Math.abs((Math.sin(i * 19.19) * 43758.5) % 1) * 256;
    const gy = Math.abs((Math.sin(i * 91.37) * 43758.5) % 1) * 256;
    const pick = i % 3;
    ctxG.fillStyle = pick === 0 ? "rgba(52,211,153,0.32)" : pick === 1 ? "rgba(15,42,38,0.55)" : "rgba(34,211,238,0.20)";
    ctxG.fillRect(gx, gy, 3, 2);
  }

  // 10. Cool Brutalist Silver-Slate Cyber Concrete Wall (Color + Bump — zero brown!)
  const [cConcWall, ctxCW] = makeCanvas(512, 512);
  const [cConcWallB, ctxCWB] = makeCanvas(512, 512);
  const cwg = ctxCW.createLinearGradient(0, 0, 0, 512);
  cwg.addColorStop(0, "#505d73");
  cwg.addColorStop(0.55, "#3a4559");
  cwg.addColorStop(1, "#232b3a");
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
    makeSignTex("#111926", "#f5b02e", "MERIDIAN", "#fde68a", false),
    makeSignTex("#121f26", "#22d3ee", "KINETIX", "#cffafe", false),
    makeSignTex("#21121c", "#f43f5e", "OMNITECH", "#ffe4e6", false),
    makeSignTex("#151126", "#c084fc", "BLACKWIRE", "#f3e8ff", false),
  ];
  const shopSigns = [
    makeSignTex("#261214", "#f97316", "RAMEN", "#fed7aa", true),
    makeSignTex("#0e2229", "#22d3ee", "CLINIC", "#cffafe", true),
    makeSignTex("#221226", "#e879f9", "ARCADE", "#fae8ff", true),
    makeSignTex("#1f1a10", "#facc15", "BAR24H", "#fef08a", true),
    makeSignTex("#121a2b", "#38bdf8", "SYNTH", "#e0f2fe", true),
  ];
  const parkingSign = makeSignTex("#10223b", "#60a5fa", "P  PARK", "#dbeafe", false);
  const clinicSign = makeSignTex("#0b242c", "#22d3ee", "+ CYBERMED", "#a5f3fc", false);
  const clubSign = makeSignTex("#260c24", "#f43f5e", "NEON PULSE", "#f9a8d4", false);
  const policeSign = makeSignTex("#0e1c36", "#38bdf8", "NMPD HQ", "#bae6fd", false);

  // Helper: subtle Tron-inspired obsidian hexagonal road micro-grid (Images 1 & 2!)
  const drawHexGrid = (ctx, w, h, r, strokeCol) => {
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.4;
    for (let gx = -r; gx < w + r * 2; gx += dx) {
      const col = Math.round(gx / dx);
      const yOff = (col % 2) * (dy / 2);
      for (let gy = -r; gy < h + r * 2; gy += dy) {
        const cx = gx;
        const cy = gy + yOff;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3;
          const vx = cx + r * Math.cos(ang);
          const vy = cy + r * Math.sin(ang);
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  };

  // 14. Sleek Tron-meets-Cyberpunk Obsidian Hex-Grid Road + Razor-Sharp Glowing Curb Light-Lines!
  const [cAsph, ctxA] = makeCanvas(512, 512);
  ctxA.fillStyle = "#080c14";
  ctxA.fillRect(0, 0, 512, 512);
  drawHexGrid(ctxA, 512, 512, 26, "rgba(56, 189, 248, 0.085)");
  // Dark Titanium Curbs + crisp double-layered glowing cyan edge light-ribbons (Image 1!)
  ctxA.fillStyle = "#1e293b";
  ctxA.fillRect(0, 0, 512, 16);
  ctxA.fillRect(0, 496, 512, 16);
  ctxA.fillStyle = "rgba(34, 211, 238, 0.28)";
  ctxA.fillRect(0, 14, 512, 16);
  ctxA.fillRect(0, 482, 512, 16);
  ctxA.fillStyle = "#67e8f9";
  ctxA.fillRect(0, 18, 512, 5);
  ctxA.fillRect(0, 489, 512, 5);
  // Subtle wet gloss tire channels + slim futuristic center guide line
  ctxA.fillStyle = "rgba(56,189,248,0.06)";
  ctxA.fillRect(0, 92, 512, 70);
  ctxA.fillRect(0, 350, 512, 70);
  ctxA.fillStyle = "rgba(224, 242, 254, 0.72)";
  for (let x = 20; x < 512; x += 96) {
    ctxA.fillRect(x, 253, 52, 6);
  }
  addNoise(ctxA, 512, 512, 0.02, 0.035);

  // 15. Futuristic Outlined Geometric Neon Crosswalk Intersection (Image 1!)
  const [cZebra, ctxZ] = makeCanvas(512, 512);
  ctxZ.fillStyle = "#080c14";
  ctxZ.fillRect(0, 0, 512, 512);
  drawHexGrid(ctxZ, 512, 512, 26, "rgba(56, 189, 248, 0.08)");
  // Hollow glowing-edge crosswalk bars on all 4 approaches (exact Tron street detail!)
  ctxZ.strokeStyle = "#67e8f9";
  ctxZ.lineWidth = 3.2;
  ctxZ.fillStyle = "rgba(34, 211, 238, 0.14)";
  for (let i = 66; i <= 426; i += 40) {
    for (const [bx, by, bw, bh] of [
      [i, 22, 20, 56],
      [i, 434, 20, 56],
      [22, i, 56, 20],
      [434, i, 56, 20],
    ]) {
      ctxZ.fillRect(bx, by, bw, bh);
      ctxZ.strokeRect(bx, by, bw, bh);
    }
  }
  // Crisp neon corner curb returns + central multi-color Cyberpunk smart-diamond
  ctxZ.strokeStyle = "#38bdf8";
  ctxZ.lineWidth = 5;
  for (const [cx, cy, dx, dy] of [[0, 0, 22, 22], [512, 0, -22, 22], [0, 512, 22, -22], [512, 512, -22, -22]]) {
    ctxZ.beginPath(); ctxZ.moveTo(cx + dx, cy); ctxZ.lineTo(cx + dx, cy + dy); ctxZ.lineTo(cx, cy + dy); ctxZ.stroke();
  }
  ctxZ.strokeStyle = "rgba(244, 63, 94, 0.48)";
  ctxZ.lineWidth = 3;
  ctxZ.beginPath();
  ctxZ.moveTo(256, 178); ctxZ.lineTo(334, 256); ctxZ.lineTo(256, 334); ctxZ.lineTo(178, 256);
  ctxZ.closePath(); ctxZ.stroke();
  addNoise(ctxZ, 512, 512, 0.02, 0.035);

  // 16. Downtown Hyper-Boulevard (Obsidian Hex-Grid + Vivid Cyan Curb Light-Lines + Warm Amber-Gold Median!)
  const [cBlvd, ctxBv] = makeCanvas(512, 512);
  ctxBv.fillStyle = "#060a12";
  ctxBv.fillRect(0, 0, 512, 512);
  drawHexGrid(ctxBv, 512, 512, 24, "rgba(244, 63, 94, 0.07)");
  ctxBv.fillStyle = "#1e293b";
  ctxBv.fillRect(0, 0, 512, 16);
  ctxBv.fillRect(0, 496, 512, 16);
  ctxBv.fillStyle = "rgba(34, 211, 238, 0.30)";
  ctxBv.fillRect(0, 14, 512, 16);
  ctxBv.fillRect(0, 482, 512, 16);
  ctxBv.fillStyle = "#67e8f9";
  ctxBv.fillRect(0, 18, 512, 5);
  ctxBv.fillRect(0, 489, 512, 5);
  ctxBv.fillStyle = "#22d3ee";
  for (let x = 16; x < 512; x += 64) {
    ctxBv.fillRect(x, 124, 34, 5);
    ctxBv.fillRect(x, 383, 34, 5);
  }
  // Warm amber-gold + magenta dual center smart-rail (keeps our rich Cyberpunk palette!)
  ctxBv.fillStyle = "#facc15";
  ctxBv.fillRect(0, 245, 512, 6);
  ctxBv.fillStyle = "#f43f5e";
  ctxBv.fillRect(0, 261, 512, 6);
  addNoise(ctxBv, 512, 512, 0.02, 0.035);

  // 16b. Towering Cyberpunk 2077 Vertical Holographic Building Wall Ads!
  const makeVertHoloAd = (bg, accent1, accent2, topTxt, midTxt) => {
    const [c, ctx] = makeCanvas(160, 384);
    const g = ctx.createLinearGradient(0, 0, 160, 384);
    g.addColorStop(0, bg);
    g.addColorStop(1, "#070b14");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 160, 384);
    ctx.strokeStyle = accent1;
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, 150, 374);
    // Bold CP2077 geometric graphic emblem
    ctx.fillStyle = accent2;
    ctx.beginPath(); ctx.arc(80, 108, 42, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(30, 108); ctx.lineTo(130, 108); ctx.stroke();
    ctx.fillStyle = accent1;
    ctx.font = "bold 26px monospace";
    ctx.textAlign = "center";
    ctx.fillText(topTxt, 80, 210);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 22px monospace";
    ctx.fillText(midTxt, 80, 250);
    // Futuristic scanlines & barcode
    ctx.fillStyle = accent1;
    for (let x = 24; x < 136; x += 10) {
      ctx.fillRect(x, 300, (x % 20 === 0 ? 6 : 3), 46);
    }
    return toTex(c, true);
  };
  const holoWallAds = [
    makeVertHoloAd("#260a1e", "#f43f5e", "#22d3ee", "MERIDIAN", "NET-09"),
    makeVertHoloAd("#091e2b", "#22d3ee", "#facc15", "KINETIX", "NEURAL"),
    makeVertHoloAd("#262109", "#facc15", "#f43f5e", "SYNTH-X", "OVERDRIVE"),
  ];

  // 17. Dark Rippled Cyberpunk Canal Water
  const [cWater, ctxW] = makeCanvas(256, 256);
  ctxW.fillStyle = "#0b1a28";
  ctxW.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 28) {
      const off = (y * 13) % 28;
      ctxW.fillStyle = (x + y) % 16 === 0 ? "rgba(56, 189, 248, 0.24)" : "rgba(244, 114, 182, 0.10)";
      ctxW.fillRect((x + off) % 256, y, 16, 3);
    }
  }

  // 18. Rooftop Mega-Billboards (Neon Night City Ads!)
  const makeMegaAd = (bg, accent1, accent2, title, sub) => {
    const [c, ctx] = makeCanvas(384, 160);
    const g = ctx.createLinearGradient(0, 0, 384, 160);
    g.addColorStop(0, bg);
    g.addColorStop(1, "#0b101d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 384, 160);
    ctx.strokeStyle = accent1;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 372, 148);
    // Abstract geometric cyber graphic on left
    ctx.fillStyle = accent2;
    ctx.beginPath();
    ctx.arc(64, 80, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accent1;
    ctx.lineWidth = 5;
    ctx.strokeRect(36, 52, 56, 56);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 40px monospace";
    ctx.textAlign = "left";
    ctx.fillText(title, 122, 76);
    ctx.fillStyle = accent1;
    ctx.font = "bold 18px monospace";
    ctx.fillText(sub, 124, 112);
    return toTex(c, true);
  };
  const megaBillboards = [
    makeMegaAd("#17122b", "#22d3ee", "#f43f5e", "BLACKWIRE", "NEURAL UPLINK // LIVE"),
    makeMegaAd("#261218", "#f5b02e", "#e11d48", "SYNTH-X", "PURE ADRENALINE"),
    makeMegaAd("#0d1e2b", "#38bdf8", "#a855f7", "KINETIX", "CYBERWARE AUGMENTS"),
  ];

  // 19b. Vertical Gradient Texture for Fading Tron Light-Cycle Ribbons (bright hot crest -> soft neon wall)
  const [cTrail, ctxTr] = makeCanvas(64, 64);
  const trg = ctxTr.createLinearGradient(0, 0, 0, 64);
  trg.addColorStop(0.0, "rgba(255,255,255,0.98)");
  trg.addColorStop(0.16, "rgba(255,255,255,0.82)");
  trg.addColorStop(0.45, "rgba(220,245,255,0.52)");
  trg.addColorStop(0.85, "rgba(180,235,255,0.22)");
  trg.addColorStop(1.0, "rgba(150,220,255,0.02)");
  ctxTr.fillStyle = trg;
  ctxTr.fillRect(0, 0, 64, 64);

  // 19. Soft Light Pools (Warm Sodium, Industrial Green, Cyber Cyan, Neon Magenta!)
  return {
    plaza: toTex(cPlaza, true),
    plazaBump: toTex(cPlazaB, false),
    plazaRough: toTex(cPlazaR, false),
    roadH: toTex(cRoad, true),
    roadBump: toTex(cRoadB, false),
    roadInter: toTex(cInter, true),
    roadAsphalt: toTex(cAsph, true),
    interZebra: toTex(cZebra, true),
    roadBoulevard: toTex(cBlvd, true),
    canalWater: toTex(cWater, true),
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
    megaBillboards,
    holoWallAds,
    parkingSign,
    clinicSign,
    clubSign,
    policeSign,
    poolWarm: makePool(255, 200, 96),
    poolGreen: makePool(198, 245, 140),
    poolCyan: makePool(56, 189, 248),
    poolMagenta: makePool(244, 63, 94),
    lightTrail: toTex(cTrail, true),
  };
}

/**
 * Dedicated Obsidian Matrix / Cyber-Grid Procedural Texture Pack:
 * Pitch-black glossy obsidian architecture, blazing electric-cyan & pure-white edge light-lines,
 * hexagonal wet-mirror roadways, glowing cyan plaza circuits, and high-contrast geometric vector signs.
 */
export function createGridTextures(baseTex = null) {
  const base = baseTex || createSyndicateTextures();

  // 1. Glossy Obsidian Geometric Grid Plaza (deep black-navy tiles + hairline electric-cyan circuit seams!)
  const [cPlaza, ctxP] = makeCanvas(512, 512);
  ctxP.fillStyle = "#060d19";
  ctxP.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const shade = ((x * 11 + y * 19) % 17) / 17;
      ctxP.fillStyle = `rgba(12, 34, 58, ${0.14 + shade * 0.16})`;
      ctxP.fillRect(x + 3, y + 3, 58, 58);
    }
  }
  ctxP.strokeStyle = "rgba(34, 211, 238, 0.28)";
  ctxP.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctxP.beginPath(); ctxP.moveTo(i, 0); ctxP.lineTo(i, 512); ctxP.stroke();
    ctxP.beginPath(); ctxP.moveTo(0, i); ctxP.lineTo(512, i); ctxP.stroke();
  }
  // Subtle corner circuit micro-nodes at tile intersections
  ctxP.fillStyle = "rgba(186, 248, 255, 0.42)";
  for (let y = 0; y <= 512; y += 128) {
    for (let x = 0; x <= 512; x += 128) {
      ctxP.fillRect(x - 2, y - 2, 5, 5);
    }
  }

  // 2. Mirror-Black Obsidian Hex-Grid Highway with Blazing White-Cyan Curb Rails!
  const makeGridRoad = (centerCol, curbOuter, curbCore, hexAlpha = 0.24) => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = "#030710";
    ctx.fillRect(0, 0, 512, 512);

    // Sleek hexagonal grid surface texture on glossy dark road
    ctx.strokeStyle = `rgba(56, 232, 255, ${hexAlpha})`;
    ctx.lineWidth = 1.6;
    const r = 24;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    for (let col = -1; col < 16; col++) {
      for (let row = -1; row < 14; row++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 ? dy / 2 : 0);
        if (cy < 28 || cy > 484) continue;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }

    // Glowing continuous cyan halo + pure white-hot curb rails on both road edges!
    for (const edgeY of [18, 494]) {
      const g = ctx.createLinearGradient(0, edgeY - 22, 0, edgeY + 22);
      g.addColorStop(0, "rgba(34,211,238,0)");
      g.addColorStop(0.5, curbOuter);
      g.addColorStop(1, "rgba(34,211,238,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, edgeY - 22, 512, 44);
      ctx.fillStyle = curbCore;
      ctx.fillRect(0, edgeY - 4, 512, 8);
    }

    // Crisp geometric dashed center energy line
    ctx.strokeStyle = centerCol;
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 250, 152, 12);
    ctx.strokeRect(304, 250, 152, 12);
    return toTex(c, true);
  };

  const gridRoadAsphalt = makeGridRoad("rgba(103, 232, 249, 0.82)", "rgba(34, 211, 238, 0.55)", "#e0fbff", 0.22);
  const gridRoadBoulevard = makeGridRoad("#ffffff", "rgba(56, 232, 255, 0.72)", "#ffffff", 0.30);
  const gridRoadInd = makeGridRoad("rgba(255, 138, 43, 0.85)", "rgba(34, 211, 238, 0.55)", "#d8fbff", 0.20);

  // 3. Crisp Geometric Outlined Crosswalk Intersection (matches overhead Grid reference!)
  const makeGridInter = (hubCol) => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = "#030710";
    ctx.fillRect(0, 0, 512, 512);
    // Corner curb light-bars
    ctx.strokeStyle = "#d8fbff";
    ctx.lineWidth = 8;
    for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [512, 0, -1, 1], [0, 512, 1, -1], [512, 512, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * 18, cy);
      ctx.lineTo(cx + sx * 18, cy + sy * 18);
      ctx.lineTo(cx, cy + sy * 18);
      ctx.stroke();
    }
    // Outlined hollow glowing cyan crosswalk rectangles on all 4 sides!
    ctx.strokeStyle = "rgba(125, 244, 255, 0.85)";
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 6; i++) {
      const off = 92 + i * 56;
      ctx.strokeRect(off, 26, 36, 62);
      ctx.strokeRect(off, 424, 36, 62);
      ctx.strokeRect(26, off, 62, 36);
      ctx.strokeRect(424, off, 62, 36);
    }
    // Geometric diamond circuit node in center of intersection
    ctx.strokeStyle = hubCol;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(256, 178); ctx.lineTo(334, 256); ctx.lineTo(256, 334); ctx.lineTo(178, 256); ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(230, 230, 52, 52);
    return toTex(c, true);
  };
  const gridInter = makeGridInter("rgba(56, 232, 255, 0.75)");
  const gridInterInd = makeGridInter("rgba(255, 138, 43, 0.82)");

  // 4. Endless Blue-Black Laser Horizon Grid Texture (for outer world plane!)
  const [cHoriz, ctxH] = makeCanvas(512, 512);
  ctxH.fillStyle = "#020712";
  ctxH.fillRect(0, 0, 512, 512);
  // Secondary subtle sub-grid
  ctxH.strokeStyle = "rgba(14, 116, 144, 0.35)";
  ctxH.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctxH.beginPath(); ctxH.moveTo(i, 0); ctxH.lineTo(i, 512); ctxH.stroke();
    ctxH.beginPath(); ctxH.moveTo(0, i); ctxH.lineTo(512, i); ctxH.stroke();
  }
  // Primary blazing cyan major grid lines + white intersection sparks
  ctxH.strokeStyle = "rgba(56, 232, 255, 0.85)";
  ctxH.lineWidth = 4;
  for (const i of [0, 256, 512]) {
    ctxH.beginPath(); ctxH.moveTo(i, 0); ctxH.lineTo(i, 512); ctxH.stroke();
    ctxH.beginPath(); ctxH.moveTo(0, i); ctxH.lineTo(512, i); ctxH.stroke();
  }
  ctxH.fillStyle = "#e0fbff";
  for (const x of [0, 256]) {
    for (const y of [0, 256]) {
      ctxH.fillRect(x - 4, y - 4, 8, 8);
    }
  }

  // 5. Mirror-Black Digital Water with Razor-Sharp Cyan Scan Reflections
  const [cWater, ctxW] = makeCanvas(256, 256);
  ctxW.fillStyle = "#020a16";
  ctxW.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    ctxW.fillStyle = y % 16 === 0 ? "rgba(56, 232, 255, 0.30)" : "rgba(186, 248, 255, 0.10)";
    ctxW.fillRect(0, y, 256, 2);
  }

  // 6. Sleek Obsidian-Glass Circuit Wall Cladding & Dark Mirror Roof
  const [cWall, ctxWl] = makeCanvas(256, 256);
  ctxWl.fillStyle = "#070e1c";
  ctxWl.fillRect(0, 0, 256, 256);
  ctxWl.strokeStyle = "rgba(56, 232, 255, 0.22)";
  ctxWl.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctxWl.beginPath(); ctxWl.moveTo(i, 0); ctxWl.lineTo(i, 256); ctxWl.stroke();
  }
  ctxWl.fillStyle = "rgba(186, 248, 255, 0.32)";
  ctxWl.fillRect(0, 60, 256, 3);
  ctxWl.fillRect(0, 188, 256, 3);

  // 7. High-Contrast White/Cyan/Orange Vector Grid Signs
  const makeGridBillboard = (accent, title, sub) => {
    const [c, ctx] = makeCanvas(384, 160);
    ctx.fillStyle = "#040a16";
    ctx.fillRect(0, 0, 384, 160);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 368, 144);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, 352, 128);
    // Geometric glowing disc emblem on left
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(68, 80, 32, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(68, 80, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px monospace";
    ctx.textAlign = "left";
    ctx.fillText(title, 122, 78);
    ctx.fillStyle = accent;
    ctx.font = "bold 17px monospace";
    ctx.fillText(sub, 124, 112);
    return toTex(c, true);
  };

  const makeGridVertAd = (accent, line1, line2) => {
    const [c, ctx] = makeCanvas(160, 384);
    ctx.fillStyle = "#040a16";
    ctx.fillRect(0, 0, 160, 384);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 148, 372);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(80, 96, 40, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(80, 96, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px monospace";
    ctx.textAlign = "center";
    ctx.fillText(line1, 80, 210);
    ctx.fillStyle = accent;
    ctx.font = "bold 16px monospace";
    ctx.fillText(line2, 80, 246);
    for (let y = 285; y < 350; y += 14) {
      ctx.fillStyle = y % 28 === 0 ? "#ffffff" : accent;
      ctx.fillRect(28, y, 104, 4);
    }
    return toTex(c, true);
  };

  return {
    ...base,
    plaza: toTex(cPlaza, true),
    roadAsphalt: gridRoadAsphalt,
    roadBoulevard: gridRoadBoulevard,
    roadH: gridRoadInd,
    interZebra: gridInter,
    roadInter: gridInterInd,
    canalWater: toTex(cWater, true),
    brickWall: toTex(cWall, true),
    concreteWall: toTex(cWall, true),
    slateWall: toTex(cWall, true),
    roofGrid: toTex(cWall, true),
    rustMetal: toTex(cWall, true),
    gridHorizon: toTex(cHoriz, true),
    megaBillboards: [
      makeGridBillboard("#38e8ff", "BLACKWIRE", "GRID PROTOCOL // 09"),
      makeGridBillboard("#ff6a1a", "NEXUS CORE", "VECTOR OVERDRIVE"),
      makeGridBillboard("#e0fbff", "AETHER SYS", "LIGHT MATRIX ONLINE"),
    ],
    holoWallAds: [
      makeGridVertAd("#38e8ff", "GRID-09", "UPLINK"),
      makeGridVertAd("#ff6a1a", "CORE-X", "VECTOR"),
      makeGridVertAd("#e0fbff", "AETHER", "SYSTEM"),
    ],
    poolWarm: makePool(56, 232, 255),
    poolGreen: makePool(186, 248, 255),
    poolCyan: makePool(56, 232, 255),
    poolMagenta: makePool(255, 106, 26),
  };
}
