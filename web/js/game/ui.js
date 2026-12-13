import { SyndicateWorkbench } from "../kit/city_composer.js?v=37";
import { BlackwireGame, AUGMENTS, AGENT_ABILITIES, FACTIONS, SCENARIOS } from "./rules.js?v=35";
import { sfx } from "./sfx_v2.js?v=36";

const SAVE_KEY = "blackwire_v2_save";
const RECORDS_KEY = "blackwire_records_v1";
const STYLE_KEY = "blackwire_city_style_v1";

function loadSavedGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const restored = BlackwireGame.fromSave(JSON.parse(raw));
      if (restored && !restored.outcome) return restored;
    }
  } catch {
    // Ignore corrupted storage
  }
  return null;
}

function loadRecords() {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

function saveRecord(scenarioId, game) {
  if (!game.outcome || game.outcome.status !== "victory") return false;
  const records = loadRecords();
  const prev = records[scenarioId];
  const score = game.outcome.score || 0;
  const isNewBest = !prev || score > (prev.bestScore || 0);
  records[scenarioId] = {
    completed: true,
    runs: (prev?.runs || 0) + 1,
    bestScore: Math.max(score, prev?.bestScore || 0),
    bestTurns: prev ? Math.min(game.turn, prev.bestTurns) : game.turn,
    lowestHeat: prev ? Math.min(game.metrics.peakHeat, prev.lowestHeat) : game.metrics.peakHeat,
    bestMedal: isNewBest ? game.outcome.medal : prev.bestMedal,
  };
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch {
    // Ignore quota errors
  }
  return isNewBest;
}

let savedGame = loadSavedGame();
let game = savedGame || new BlackwireGame(2077, "freeplay");
let seed = game.seed;
let openAugAgentId = null;
let toastTimer = null;
let enemyReportTimer = null;
let enemyReportHover = false;
let inTitleMenu = true;
let outcomeRecorded = false;
let tutorialStep = 0;
let advisorCollapsed = false;
let lastSuggestedTargetId = null;

/** Plain-English Specialty Roles explaining WHY each building type has unique operations */
const BUILDING_ROLES = {
  megacorp_hq: {
    tag: "★ MEGACORP HQ",
    short: "Victory Tower · Wiretap or Assault",
    desc: "Victory Tower! Soften with EMP Blackout or Wiretap (+14% odds) before launching a Chopper Assault.",
  },
  power: {
    tag: "⚡ POWER GRID",
    short: "EMP Blackout (-2 Sec nearby)",
    desc: "Sabotage here launches an EMP Drone that cuts Security by -2 on nearby blocks for 2 turns.",
  },
  industrial: {
    tag: "🏭 INDUSTRIAL",
    short: "EMP Sabotage & High Credits",
    desc: "Heavy industrial facility: strong Credits/turn income and EMP Grid Sabotage.",
  },
  radar: {
    tag: "◈ DATA RELAY",
    short: "Wiretap (+◈28 Intel)",
    desc: "High-value Intel node! Run Wiretap here with a Light Cycle for +◈28 Intel & rival intel.",
  },
  office: {
    tag: "◈ CORPO OFFICE",
    short: "Wiretap (+◈28 Intel) & High Income",
    desc: "Corporate office tower: Wiretap for +◈28 Intel (+14% assault odds) or raid for strong Credits/turn.",
  },
  nightclub: {
    tag: "₵ NIGHTCLUB",
    short: "Light Cycle Cash Siphon",
    desc: "Cash-rich club! Dispatch a Light Cycle to Siphon quick Credits without claiming, or take over for +₵/t.",
  },
  commercial: {
    tag: "₵ COMMERCIAL",
    short: "Easy Turf & Cash Siphons",
    desc: "Low-security commercial block: easy to claim for steady +₵/t income, or Siphon fast cash.",
  },
  police: {
    tag: "🚨 NMPD PRECINCT",
    short: "Bribe Captain (-35% Heat)",
    desc: "Police HQ! Bribe the Captain here to slash Police Heat by -35% and lift all active Lockdowns.",
  },
  clinic: {
    tag: "✚ CYBERMED CLINIC",
    short: "Heal Squad & -20% Aug Cost",
    desc: "Trauma clinic: restores injured/downed agents to 100% HP; owning it cuts all Cyberware costs by 20%.",
  },
  residential: {
    tag: "🌿 HAB-RESIDENTIAL",
    short: "Persuade Locals (-18% Heat)",
    desc: "Easy foothold! Persuade Locals here to cool Police Heat -18%, collect +₵20, and recon neighbors.",
  },
  park: {
    tag: "🌿 CIVIC PARK",
    short: "Persuade Locals (-18% Heat)",
    desc: "Low-security public plaza: Persuade Locals to drop Heat -18% and establish a cheap foothold.",
  },
  plaza: {
    tag: "◈ CIVIC PLAZA",
    short: "Central Foothold (+12% neighbor odds)",
    desc: "Central district hub: owning adjacent blocks boosts your takeover odds by +12%.",
  },
};

/** Guided Interactive Tutorial Steps ("Operation: First Wire") */
const TUTORIAL_STEPS = [
  {
    title: "1. Select a Target Building in Midtown",
    body: "Click the glowing <b>NEON PULSE Club</b> (marked by the gold light-pillar in Midtown) or click its dot on the bottom-right <b>CITY RADAR</b>.",
    targetBlockId: "neon_pulse",
    pulseSelector: null,
    isDone: (snap) => snap.selectedBlockId === "neon_pulse",
  },
  {
    title: "2. Dispatch a Light Cycle (Siphon Cash)",
    body: "In the right Target Card, click <b>Siphon Accounts</b> to send a Light Cycle runner through the neon streets for quick Credits.",
    targetBlockId: "neon_pulse",
    pulseSelector: '.op-btn[data-op="siphon"]',
    isDone: (snap) => snap.metrics.opsRun >= 1,
  },
  {
    title: "3. Claim New Territory for Your Syndicate",
    body: "Now click <b>Syndicate Takeover</b> on <b>NEON PULSE Club</b> to drop a Spinner Squad, flip the block cyan, and grow your passive income!",
    targetBlockId: "neon_pulse",
    pulseSelector: '.op-btn[data-op="takeover"]',
    isDone: (snap) => snap.control.counts.player >= 3,
  },
  {
    title: "4. Augment One of Your 4 Cyber-Agents",
    body: "Click <b>+AUG</b> on any agent in the left <b>4-AGENT SQUAD</b> panel and install cyberware (like <b>Optics Mk.II</b> or <b>Neural Persuader</b>) to boost your op odds.",
    targetBlockId: null,
    pulseSelector: ".btn-aug-toggle",
    isDone: (snap) => snap.metrics.augsInstalled >= 1,
  },
  {
    title: "5. End Your Turn & Watch New Meridian React",
    body: "You spent your 2 Ops this turn! Click <b>END TURN ▸</b> (or press <b>Space</b>) to collect passive Credits/Intel and see Rival Syndicates move.",
    targetBlockId: null,
    pulseSelector: "#btn-endturn",
    isDone: (snap) => snap.turn >= 2,
  },
  {
    title: "6. EMP Power-Grid Blackout Combo",
    body: "Click <b>Power Sub West</b> (gold light-pillar to the south-west) and run <b>Blackout Sabotage</b> — it sends an EMP Drone that cuts nearby Security by <b>-2</b> for 2 turns!",
    targetBlockId: "power_west",
    pulseSelector: '.op-btn[data-op="blackout"]',
    isDone: (snap) => snap.metrics.blackoutsTriggered >= 1,
  },
  {
    title: "7. Final Exam: Claim 5 Blocks or 1 Megacorp HQ",
    body: "You know every tool! Use blackouts, wiretaps, and cyberware to expand to <b>5 controlled blocks</b> (or seize any gold-crowned <b>Megacorp HQ</b>) to graduate!",
    targetBlockId: null,
    pulseSelector: null,
    isDone: (snap) => Boolean(snap.outcome),
  },
];

function persistGame() {
  if (inTitleMenu) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(game.serialize()));
  } catch {
    // Ignore quota/sandbox errors
  }
}

let activeCityStyle = (() => {
  try {
    return localStorage.getItem(STYLE_KEY) === "grid" ? "grid" : "noir";
  } catch {
    return "noir";
  }
})();

function reportBootError(err) {
  const box = document.getElementById("boot-error");
  const msgEl = document.getElementById("boot-error-msg");
  const raw = err?.message || String(err || "Unknown initialization error");
  if (msgEl) {
    if (/webgl|context/i.test(raw)) {
      msgEl.innerHTML =
        `<b>${raw}</b><br>Your browser blocked 3D WebGL (this happens after a prior heavy GPU crash, too many open 3D tabs, or if Hardware Acceleration is off). <b>Quit &amp; reopen your browser (Cmd+Q)</b> or enable Graphics Acceleration in browser settings, then reload.`;
    } else {
      msgEl.textContent = raw;
    }
  }
  if (box) box.hidden = false;
  console.error("[BLACKWIRE boot error]", err);
}

let wb = null;
try {
  wb = new SyndicateWorkbench(document.getElementById("stage"), () => {}, { initialStyle: activeCityStyle });
} catch (err) {
  reportBootError(err);
  // Safe no-op fallback so UI/menu still responds and displays diagnostics instead of silently freezing
  wb = {
    setCityStyle: () => activeCityStyle,
    setCameraPreset: () => {},
    setTitleOrbit: () => {},
    setTutorialTarget: () => {},
    buildCity: () => {},
    attachGame: () => {},
    syncGameState: () => {},
    focusBlock: () => {},
    toggleRain: () => false,
    dispatchActionUnit: () => {},
    spawnFloatingPopup: () => {},
  };
}

function syncStyleButtons(key) {
  const topBtn = document.getElementById("btn-style");
  if (topBtn) {
    topBtn.textContent = key === "grid" ? "GRID" : "NOIR";
    topBtn.classList.toggle("is-grid", key === "grid");
  }
  document.querySelectorAll(".style-pill").forEach((p) => {
    p.classList.toggle("is-active", p.dataset.style === key);
  });
}

function applyCityStyle(styleKey, announce = false) {
  const key = styleKey === "grid" ? "grid" : "noir";
  activeCityStyle = key;
  try { localStorage.setItem(STYLE_KEY, key); } catch {}
  wb.setCityStyle(key, true);
  sfx.setCityTheme(key, true);
  syncStyleButtons(key);
  renderMediaPlayer();
  if (announce) {
    showToast(
      key === "grid"
        ? "OBSIDIAN GRID MATRIX · Symphonic Grid Score"
        : "NEON NOIR METROPOLIS · Cyberpunk Noir Score"
    );
  }
}

const AGENT_SVG = `<svg width="14" height="14" viewBox="0 0 16 16" fill="none">
  <rect x="5" y="2" width="6" height="5" rx="1" fill="#111827"/>
  <rect x="5" y="4" width="6" height="1.6" fill="#22d3ee"/>
  <path d="M3 15L4.5 8H11.5L13 15H3Z" fill="#0f172a"/>
</svg>`;

function showToast(msg, isWarn = false) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.toggle("is-warn", isWarn);
  el.classList.add("is-show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-show"), 3200);
}

function selectBlock(blockId, shouldFocus = false) {
  game.selectedBlockId = blockId;
  if (isMobileUI() && !inTitleMenu) setMobileSheet("target");
  sfx.click();
  if (shouldFocus) wb.focusBlock(blockId, 14.5);
  renderAll();
}

function renderTopBar(snap) {
  document.getElementById("val-cr").textContent = `₵${snap.credits}`;
  document.getElementById("val-cr-d").textContent = `+${snap.control.crIncome}/t`;
  document.getElementById("val-intel").textContent = `◈${snap.intel}`;
  document.getElementById("val-intel-d").textContent = `+${snap.control.intelIncome}/t`;

  const heatPill = document.getElementById("pill-heat");
  heatPill.className = `res-pill heat-${snap.heatLevel.key}`;
  const maxCap = snap.scenario?.maxHeatFail ? `/${snap.scenario.maxHeatFail}%` : "";
  document.getElementById("val-heat").textContent = `${snap.heat}%${maxCap} ${snap.heatLevel.label}`;

  const goalPill = document.getElementById("pill-goal");
  if (goalPill) goalPill.title = `${snap.scenario.title}: ${snap.scenario.goalShort}`;
  const targetHQs = snap.scenario?.winHQs || snap.control.totalHQs;
  document.getElementById("val-ctrl").textContent =
    snap.scenario?.winBlocks ? `${snap.control.counts.player}/${snap.scenario.winBlocks}` : `${snap.control.pct}%`;
  document.getElementById("val-hq").textContent = `${snap.control.playerHQs}/${targetHQs}`;
  document.getElementById("val-turn").textContent = `T${snap.turn}`;
  document.getElementById("val-ops").textContent = `${snap.opsLeft}/${snap.maxOps}`;

  // Visual glowing Action Pips (● ● -> ● ○ -> ○ ○) + unmistakable End-Turn Ready highlight!
  const opsPill = document.getElementById("pill-ops");
  const pipsHost = document.getElementById("ops-pips");
  if (opsPill) opsPill.classList.toggle("is-empty", snap.opsLeft <= 0 && !snap.outcome);
  if (pipsHost) {
    let html = "";
    for (let i = 0; i < snap.maxOps; i++) {
      html += `<i class="pip${i < snap.opsLeft ? " is-on" : ""}"></i>`;
    }
    pipsHost.innerHTML = html;
  }

  const endBtn = document.getElementById("btn-endturn");
  if (endBtn) {
    const turnDone = snap.opsLeft <= 0 && !snap.outcome && !inTitleMenu;
    endBtn.classList.toggle("is-ready", turnDone);
    endBtn.classList.toggle("is-has-ops", !turnDone);
    endBtn.textContent = "END TURN ▸";
    endBtn.title = turnDone
      ? `All ${snap.maxOps} Ops used! Click (or press Space) to collect +₵${snap.control.crIncome} & +◈${snap.control.intelIncome} and advance to Turn ${snap.turn + 1}.`
      : `You still have ${snap.opsLeft} Op(s) remaining this turn. Click (or press Space) to advance early.`;
  }
}

function renderAgents(snap) {
  const host = document.getElementById("agent-grid");
  const ownsClinic = game.getBlock("cybermed_clinic")?.owner === "player";
  const maxAugs = snap.maxAugsPerTurn ?? (ownsClinic ? 2 : 1);
  const augsLeft = snap.augsLeft ?? Math.max(0, maxAugs - (snap.augsThisTurn || 0));
  const totalInstalled = snap.agents.reduce((s, a) => s + a.augments.length, 0);
  const cheapestAug = Math.min(...AUGMENTS.map((x) => game.getAugmentPrice(x)));
  const augSaleOn = snap.activeCityEvent?.id === "aug_drop";

  const quotaEl = document.getElementById("squad-aug-quota");
  if (quotaEl) {
    quotaEl.textContent = augsLeft > 0 ? `AUG ${augsLeft}/${maxAugs}` : `AUG 0/${maxAugs}`;
    quotaEl.classList.toggle("is-ready", augsLeft > 0 && !snap.outcome);
    quotaEl.classList.toggle("is-empty", augsLeft <= 0 || Boolean(snap.outcome));
    quotaEl.title =
      augsLeft > 0
        ? `${augsLeft} of ${maxAugs} free Cyber-Augment upgrade(s) left this turn (does not cost an Op!)${ownsClinic ? " · +CYBERMED 20% discount active" : " · Capture +CYBERMED for 2/turn & -20% cost"}`
        : `0/${maxAugs} upgrades left this turn — resets on END TURN ▸${ownsClinic ? "" : " (capture +CYBERMED for 2/turn)"}`;
  }

  document.getElementById("squad-totals").textContent =
    `CMB ${snap.squadStats.combat} · NET ${snap.squadStats.net} · PRS ${snap.squadStats.persuade} · ${totalInstalled}/${snap.agents.length * AUGMENTS.length} AUG`;

  host.innerHTML = "";
  for (const a of snap.agents) {
    const card = document.createElement("div");
    card.className = `agent-card${a.hp <= 0 ? " is-down" : ""}`;
    const isDrawerOpen = openAugAgentId === a.id;
    const isMaxed = a.augments.length >= AUGMENTS.length;
    const canUpgradeNow = augsLeft > 0 && !isMaxed && snap.credits >= cheapestAug && !snap.outcome;

    const augTags = a.augments
      .map((id) => {
        const meta = AUGMENTS.find((x) => x.id === id);
        return `<span class="aug-chip">${meta ? meta.name.split(" ")[0] : id}</span>`;
      })
      .join("");

    const augBtnCls = [
      "btn-aug-toggle",
      isDrawerOpen ? "is-active" : "",
      canUpgradeNow ? "is-ready" : "",
      augsLeft <= 0 || isMaxed ? "is-spent" : "",
    ]
      .filter(Boolean)
      .join(" ");
    const augBtnLabel = isMaxed ? `MAX ${AUGMENTS.length}/${AUGMENTS.length}` : `+AUG ${a.augments.length}/${AUGMENTS.length}`;

    const ab = AGENT_ABILITIES[a.id];
    const cd = a.abilityCd || 0;
    const isArmed =
      (a.id === "vex" && snap.activeBuffs?.breachArmed) ||
      (a.id === "kira" && snap.activeBuffs?.ghostArmed);
    const canUseAb = Boolean(ab) && a.hp > 0 && cd === 0 && !isArmed && !snap.outcome;
    const abLabel = isArmed ? `${ab.short} · ARMED` : cd > 0 ? `${ab.short} · ${cd}t` : `${ab.short} · READY`;
    const abCls = `btn-ability${isArmed ? " is-armed" : canUseAb ? " is-ready" : " is-cd"}`;

    card.innerHTML = `
      <div class="agent-row">
        <div class="agent-id">
          <div class="agent-avatar">${AGENT_SVG}</div>
          <div>
            <div class="agent-name">${a.name}</div>
            <div class="agent-role">${a.role}</div>
          </div>
        </div>
        <div style="display:flex;gap:3px;">
          ${a.hp < a.maxHp ? `<button class="btn-heal" data-agent="${a.id}" title="Restore HP">HEAL</button>` : ""}
          <button class="${augBtnCls}" data-agent="${a.id}" title="${isMaxed ? "All 4 cyber-augments installed" : augsLeft > 0 ? `${augsLeft}/${maxAugs} upgrade(s) available this turn` : `0/${maxAugs} upgrades left this turn (resets next turn)`}">${augBtnLabel}</button>
        </div>
      </div>
      <div class="hp-bar"><div class="hp-fill ${a.hp <= 35 ? "low" : ""}" style="width:${a.hp}%"></div></div>
      <div class="agent-stats">
        <span>CMB <b>${a.combat}</b></span>
        <span>NET <b>${a.net}</b></span>
        <span>PRS <b>${a.persuade}</b></span>
        <span>HP <b>${a.hp}</b></span>
      </div>
      ${ab ? `<button class="${abCls}" data-ability-agent="${a.id}" ${!canUseAb && !isArmed ? "disabled" : ""} title="${ab.name}: ${ab.desc} (0 Ops · ${ab.cooldown}-turn cooldown)">${abLabel}</button>` : ""}
      ${augTags ? `<div class="agent-aug-tags">${augTags}</div>` : ""}
    `;

    if (isDrawerOpen) {
      const drawer = document.createElement("div");
      drawer.className = "aug-drawer";
      const note = document.createElement("div");
      note.className = `aug-drawer-note${augsLeft > 0 ? " is-ready" : ""}`;
      const discTag = [ownsClinic ? "-20% Clinic" : "", augSaleOn ? "-35% Drop" : ""].filter(Boolean).join(" · ");
      note.textContent =
        augsLeft > 0
          ? `${augsLeft}/${maxAugs} upgrade${augsLeft > 1 ? "s" : ""} left this turn${discTag ? ` · ${discTag}` : ""}`
          : `0/${maxAugs} left this turn — resets on END TURN ▸`;
      drawer.appendChild(note);

      for (const aug of AUGMENTS) {
        const has = a.augments.includes(aug.id);
        const price = game.getAugmentPrice(aug);
        const btn = document.createElement("button");
        btn.className = "aug-btn";
        btn.disabled = has || augsLeft <= 0 || snap.credits < price || Boolean(snap.outcome);
        btn.innerHTML = `<span>${has ? "✓ " : ""}${aug.name} (+${aug.bonus} ${aug.stat.toUpperCase()})</span><small>${has ? "ON" : `₵${price}`}</small>`;
        btn.addEventListener("click", () => {
          const r = game.installAugment(a.id, aug.id);
          if (r.ok) {
            sfx.augment();
            showToast(r.msg);
            openAugAgentId = null;
            renderAll();
          } else {
            sfx.fail();
            showToast(r.msg, true);
          }
        });
        drawer.appendChild(btn);
      }
      card.appendChild(drawer);
    }
    host.appendChild(card);
  }

  host.querySelectorAll(".btn-aug-toggle").forEach((b) => {
    b.addEventListener("click", () => {
      sfx.click();
      openAugAgentId = openAugAgentId === b.dataset.agent ? null : b.dataset.agent;
      renderAgents(game.getSnapshot());
    });
  });

  host.querySelectorAll(".btn-ability").forEach((b) => {
    b.addEventListener("click", () => {
      const r = game.useAgentAbility(b.dataset.abilityAgent, game.selectedBlockId);
      if (r.ok) {
        if (r.agentId === "nyx") sfx.persuade();
        else if (r.agentId === "kira") sfx.wiretap();
        else sfx.augment();
        if (r.blockId) wb.spawnFloatingPopup(r.blockId, r.popupText, r.colorHex || 0x22d3ee);
        showToast(r.summary);
        renderAll();
      } else {
        sfx.fail();
        showToast(r.msg, true);
      }
    });
  });

  host.querySelectorAll(".btn-heal").forEach((b) => {
    b.addEventListener("click", () => {
      const r = game.healAgent(b.dataset.agent);
      if (r.ok) {
        sfx.persuade();
        showToast(r.msg);
        renderAll();
      } else {
        sfx.fail();
        showToast(r.msg, true);
      }
    });
  });
}

function renderTargetCard(snap) {
  const b = game.getBlock(snap.selectedBlockId) || snap.blocks[0];
  const host = document.getElementById("target-card");
  const fac = FACTIONS[b.owner] || FACTIONS.neutral;
  const sec = game.effectiveSecurity(b);
  const ops = game.getAvailableOps(b.id);
  const isRivalTarget = Object.values(snap.rivalIntents || {}).includes(b.id);

  const badges = [
    `<span class="badge" style="border-color:${fac.color};color:${fac.color}">${fac.name}</span>`,
    `<span class="badge">${b.zone.toUpperCase()}</span>`,
  ];
  if (b.isHQ) badges.push(`<span class="badge hq">★ MEGACORP HQ</span>`);
  if (b.safehouse) badges.push(`<span class="badge safe">SAFEHOUSE</span>`);
  if (b.fortified) badges.push(`<span class="badge">FORTIFIED</span>`);
  if ((b.wardTurns || 0) > 0) badges.push(`<span class="badge safe">🛡 WARDED (${b.wardTurns}t)</span>`);
  if (b.blackoutTurns > 0) badges.push(`<span class="badge blackout">⚡ BLACKOUT (${b.blackoutTurns}t)</span>`);
  if (b.lockdownTurns > 0) badges.push(`<span class="badge lockdown">NMPD LOCKDOWN</span>`);
  if (snap.activeCityEvent?.id === "vault_convoy" && snap.activeCityEvent.blockId === b.id) {
    badges.push(`<span class="badge hq">💰 VAULT CONVOY (+₵85)</span>`);
  }
  if (isRivalTarget) badges.push(`<span class="badge warn">🎯 RIVAL TARGET</span>`);

  const role = BUILDING_ROLES[b.type] || { tag: b.type.toUpperCase(), desc: "Strategic landmark block." };
  host.innerHTML = `
    <div class="target-head">
      <div class="target-title">${b.name}</div>
      <div style="display:flex;gap:4px;flex-shrink:0;">
        <button id="btn-next-target" title="Jump to Next Strategic Landmark [Tab]">NEXT ▸</button>
        <button id="btn-focus-target" title="Center Camera on Block">⌖</button>
      </div>
    </div>
    <div class="target-meta">${badges.join("")}</div>
    <div class="building-role"><b>${role.tag}</b><span>${role.desc}</span></div>
    <div class="target-stats">
      <div><span>SECURITY</span><b>${"★".repeat(Math.min(6, sec))} (${sec})</b></div>
      <div><span>CREDITS</span><b style="color:#fde68a">+₵${b.cr}/t</b></div>
      <div><span>INTEL</span><b style="color:#a5f3fc">+◈${b.intel}/t</b></div>
    </div>
    <div class="op-list" id="op-list"></div>
  `;

  document.getElementById("btn-focus-target").addEventListener("click", () => {
    sfx.click();
    wb.focusBlock(b.id, 13.5);
  });
  document.getElementById("btn-next-target").addEventListener("click", () => {
    const idx = snap.blocks.findIndex((x) => x.id === b.id);
    const next = snap.blocks[(idx + 1) % snap.blocks.length];
    selectBlock(next.id, true);
  });

  const opHost = document.getElementById("op-list");
  for (const op of ops) {
    const needCr = Math.max(0, op.cost - snap.credits);
    const needIntel = Math.max(0, (op.intelCost || 0) - snap.intel);
    const noOps = snap.opsLeft <= 0;
    const canAfford = needCr === 0 && needIntel === 0 && !noOps && !snap.outcome;
    const oddsCls = op.odds >= 72 ? "hi" : op.odds >= 48 ? "mid" : "lo";
    const heatHtml =
      op.heat > 0
        ? `<span class="heat-up">+${op.heat}% HEAT</span>`
        : op.heat < 0
        ? `<span class="heat-dn">${op.heat}% HEAT</span>`
        : `<span>0 HEAT</span>`;

    let lockHtml = "";
    if (!canAfford && !snap.outcome) {
      if (noOps) {
        lockHtml = `<div class="op-lock-reason is-ops">⏳ 0/${snap.maxOps} OPS LEFT — CLICK END TURN ▸ TO ADVANCE</div>`;
      } else {
        const parts = [];
        if (needCr > 0) parts.push(`Need +₵${needCr} (Siphon a Club/Shop or End Turn +₵${snap.control.crIncome}/t)`);
        if (needIntel > 0) parts.push(`Need +◈${needIntel} Intel (Wiretap Office/Radar or End Turn +◈${snap.control.intelIncome}/t)`);
        lockHtml = `<div class="op-lock-reason">🔒 ${parts.join(" · ")}</div>`;
      }
    }

    const lowOddsHtml =
      op.odds < 52 && !snap.outcome
        ? `<div class="op-odds-tip">💡 Low odds (${op.odds}%) — Claim a nearby block (+12%), Wiretap (+14%), EMP Blackout (+26%), or install +AUG!</div>`
        : "";

    const btn = document.createElement("button");
    btn.className = "op-btn";
    btn.dataset.op = op.id;
    btn.disabled = !canAfford;
    btn.innerHTML = `
      <div class="op-top">
        <span class="op-name">${op.label}</span>
        <span class="op-odds ${oddsCls}">${op.odds}%</span>
      </div>
      <div class="op-sub">
        <span class="cost">₵${op.cost}${op.intelCost ? ` · ◈${op.intelCost}` : ""}</span>
        <span style="color:#67e8f9">${op.unitLabel || op.stat.toUpperCase()}</span>
        ${heatHtml}
      </div>
      <div class="op-desc">${op.desc}</div>
      ${op.buffTag ? `<div class="op-buff-tag">${op.buffTag}</div>` : ""}
      ${lowOddsHtml}
      ${lockHtml}
    `;
    btn.addEventListener("click", () => {
      const res = game.executeOp(b.id, op.id);
      if (!res.ok) {
        sfx.fail();
        showToast(res.msg, true);
        return;
      }
      if (isMobileUI()) setMobileSheet(null); // close the sheet so the 3D op plays out in full view
      sfx.playUnitDispatch(res.unit);
      if (res.success) {
        if (op.fx === "blackout") sfx.blackout();
        else if (op.id === "siphon") sfx.siphon();
        else if (op.fx === "wiretap") sfx.wiretap();
        else if (op.fx === "persuade") sfx.persuade();
        else sfx.takeover();
        wb.dispatchActionUnit({
          fromBlockId: res.fromBlockId,
          toBlockId: res.toBlockId,
          unit: res.unit,
          colorHex: 0x22d3ee,
          fxType: op.fx,
          affectedIds: res.affectedIds,
          popupText: res.popupText,
        });
        showToast(res.summary, false);
      } else {
        sfx.fail();
        wb.dispatchActionUnit({
          fromBlockId: res.fromBlockId,
          toBlockId: res.toBlockId,
          unit: res.unit,
          colorHex: 0xf43f5e,
          fxType: "rival",
          affectedIds: [b.id],
          popupText: res.popupText,
        });
        showToast(res.summary, true);
      }
      renderAll();
      if (game.opsLeft === 0 && !game.outcome && game.turn <= 3) {
        setTimeout(() => {
          if (game.opsLeft === 0 && !game.outcome && !inTitleMenu) sfx.playDispatchVO("vo_turn_ready");
        }, 1150);
      }
    });
    opHost.appendChild(btn);
  }

  // When all Ops for the turn are spent, show a glowing 1-click END TURN CTA right inside the Target Card!
  if (snap.opsLeft <= 0 && !snap.outcome) {
    const endCta = document.createElement("button");
    endCta.className = "card-endturn-cta";
    endCta.textContent = `ALL ${snap.maxOps} OPS USED · END TURN (+₵${snap.control.crIncome} · +◈${snap.control.intelIncome}) ▸`;
    endCta.addEventListener("click", () => document.getElementById("btn-endturn").click());
    opHost.appendChild(endCta);
  }
}

/** Build live Mission Objective + Contextual Next-Step Hint for Missions & Free Play */
function buildMissionAdvisor(snap) {
  const sc = snap.scenario;
  const targetHQs = sc.winHQs || snap.control.totalHQs;
  const progParts = [];
  if (sc.winHQs) progParts.push(`HQs ${snap.control.playerHQs}/${targetHQs}`);
  if (sc.winPct) progParts.push(`CITY ${snap.control.pct}%/${sc.winPct}%`);
  if (sc.winBlocks) progParts.push(`BLOCKS ${snap.control.counts.player}/${sc.winBlocks}`);
  if (sc.maxHeatFail) progParts.push(`HEAT ${snap.heat}%/${sc.maxHeatFail}% MAX`);
  const progress = progParts.join(" · ");

  // 1. Out of Ops -> Always tell player to advance the turn!
  if (snap.opsLeft <= 0) {
    return {
      pill: `MISSION · ${sc.title.toUpperCase()}`,
      progress,
      title: `Turn ${snap.turn} Complete — Advance to Collect Income`,
      body: `You used all <b>${snap.maxOps} Ops</b> this turn (installing <b>+AUG</b> cyberware is still free). Click the glowing <b>END TURN ▸</b> button (or press <b>Space</b>) to collect <b>+₵${snap.control.crIncome}</b> &amp; <b>+◈${snap.control.intelIncome}</b>.`,
      targetBlockId: null,
      pulseSelector: "#btn-endturn",
    };
  }

  // 2. Heat approaching cap or Crackdown -> Point straight to NMPD Precinct or a Park/Hab!
  const heatDanger = sc.maxHeatFail ? snap.heat >= sc.maxHeatFail - 15 : snap.heat >= 62;
  if (heatDanger) {
    const canBribe = snap.credits >= 50;
    const coolBlock = canBribe
      ? game.getBlock("nmpd_precinct")
      : snap.blocks.find((b) => b.owner !== "player" && (b.type === "park" || b.type === "residential"));
    return {
      pill: `⚠ HEAT ALERT · ${sc.title.toUpperCase()}`,
      progress,
      title: sc.maxHeatFail
        ? `Keep Heat Below ${sc.maxHeatFail}% (Mission Limit!)`
        : "Police Heat High — Cool Down Before Crackdown",
      body: canBribe
        ? `Click <b>NMPD Precinct HQ</b> to <b>Bribe Captain (-35% Heat)</b> for ₵50, or click any <b>Park / Hab-Block</b> to <b>Persuade Locals (-18% Heat)</b>.`
        : `Click <b>${coolBlock?.name || "a Park/Hab-Block"}</b> and run <b>Persuade Locals (-18% Heat &amp; +₵20)</b> to lower Police Heat.`,
      targetBlockId: coolBlock?.id || "nmpd_precinct",
      pulseSelector: null,
    };
  }

  // 3. Mission-specific smart tactical guidance! (Always pick lowest-security HQ & high-odds stepping stones first!)
  const enemyHQs = snap.blocks
    .filter((b) => b.isHQ && b.owner !== "player")
    .sort((a, c) => game.effectiveSecurity(a) - game.effectiveSecurity(c));
  const enemyHQ = enemyHQs[0] || null;
  const corpoFoothold = snap.blocks.find(
    (b) => b.owner !== "player" && !b.isHQ && (b.id === "corpo_fountain" || b.id === "omnitech_block" || b.id === "meridian_exchange")
  );
  const powerBlock = snap.blocks.find((b) => b.type === "power" && b.blackoutTurns === 0);
  const intelNode = snap.blocks.find((b) => b.owner !== "player" && (b.type === "office" || b.type === "radar"));
  const easyNeighbor = snap.blocks.find(
    (b) => b.owner !== "player" && !b.isHQ && game.effectiveSecurity(b) <= 2 && game.getNeighbors(b.id, 24).some((n) => n.owner === "player")
  );
  const cashClub = snap.blocks.find((b) => b.owner !== "player" && (b.type === "nightclub" || b.type === "commercial"));

  if (sc.id === "blackout_protocol") {
    const hasFoothold = snap.control.counts.player >= 3;
    const hasAug = snap.metrics.augsInstalled >= 1;
    if (!hasFoothold && corpoFoothold) {
      return {
        pill: `MISSION · ${sc.title.toUpperCase()}`,
        progress,
        title: `Step 1: Claim a Nearby Foothold Before Hitting HQs`,
        body: `Megacorp HQs start heavily guarded! Claim <b>${corpoFoothold.name}</b> first (easy Security ${game.effectiveSecurity(corpoFoothold)}!) to earn <b>+12% adjacent bonus</b> &amp; extra income — and click <b>+AUG</b> on your squad to boost stats.`,
        targetBlockId: corpoFoothold.id,
        pulseSelector: null,
      };
    }
    if (!hasAug && snap.credits >= 50) {
      return {
        pill: `MISSION · ${sc.title.toUpperCase()}`,
        progress,
        title: `Step 2: Equip Cyberware (+AUG) — It's Free!`,
        body: `Click <b>+AUG</b> on any agent in the left panel to install <b>Gauss Carbine (+3 CMB)</b> or <b>Optics Mk.II (+2 NET)</b> — installing cyberware costs <b>0 Ops</b> and drastically raises HQ assault odds!`,
        targetBlockId: enemyHQ?.id || null,
        pulseSelector: ".btn-aug-toggle",
      };
    }
    if (enemyHQ && enemyHQ.blackoutTurns === 0 && !enemyHQ.recon) {
      if (snap.intel < 25 && intelNode) {
        return {
          pill: `MISSION · ${sc.title.toUpperCase()}`,
          progress,
          title: `Gather Intel for HQ Assault (Need ◈25)`,
          body: `Click <b>${intelNode.name}</b> and run <b>Wiretap Data Grid (+◈28 Intel)</b> to fund your Chopper HQ Assault!`,
          targetBlockId: intelNode.id,
          pulseSelector: null,
        };
      }
      return {
        pill: `MISSION · ${sc.title.toUpperCase()}`,
        progress,
        title: `Step 2: Soften ${enemyHQ.name} Before Assaulting`,
        body: `Click <b>${enemyHQ.name}</b> to <b>Wiretap (+14% odds &amp; +◈28 Intel)</b>, or hit <b>${powerBlock?.name || "Power Sub West"}</b> for an <b>EMP Blackout (-2 Security)</b> before launching your assault.`,
        targetBlockId: enemyHQ.id,
        pulseSelector: null,
      };
    }
    if (enemyHQ && (snap.credits < 90 || snap.intel < 25)) {
      const needCr = snap.credits < 90;
      return {
        pill: `MISSION · ${sc.title.toUpperCase()}`,
        progress,
        title: `Goal: ${sc.goalShort}`,
        body: needCr
          ? `Need <b>₵90</b> to assault <b>${enemyHQ.name}</b>. Send a Light Cycle to <b>Siphon Accounts</b> at <b>${cashClub?.name || "NEON PULSE Club"}</b> for quick cash, or End Turn (+₵${snap.control.crIncome}/t).`
          : `Need <b>◈25 Intel</b> to assault <b>${enemyHQ.name}</b>. Run <b>Wiretap Data Grid</b> on <b>${intelNode?.name || enemyHQ.name}</b> (+◈28 Intel).`,
        targetBlockId: needCr ? (cashClub?.id || "neon_pulse") : (intelNode?.id || enemyHQ.id),
        pulseSelector: null,
      };
    }
    return {
      pill: `MISSION · ${sc.title.toUpperCase()}`,
      progress,
      title: `Step 3: Assault ${enemyHQ ? enemyHQ.name : "Megacorp HQ"}!`,
      body: enemyHQ
        ? `Ready to strike! Click <b>${enemyHQ.name}</b> and launch <b>Assault Megacorp HQ</b> (install <b>+AUG</b> first if odds are under 65%).`
        : `Push for your final objective — click any glowing ◆ Landmark to act.`,
      targetBlockId: enemyHQ?.id || null,
      pulseSelector: null,
    };
  }

  if (sc.id === "hostile_takeover") {
    return {
      pill: `MISSION · ${sc.title.toUpperCase()}`,
      progress,
      title: `Goal: ${sc.goalShort}`,
      body: enemyHQ
        ? `Install <b>Gauss Carbine (+3 CMB)</b> via <b>+AUG</b>, then <b>Wiretap</b> or <b>Assault ${enemyHQ.name}</b>! You have <b>${snap.opsLeft} Op(s)</b> left this turn.`
        : `Seize the remaining Megacorp HQ to win!`,
      targetBlockId: enemyHQ?.id || null,
      pulseSelector: null,
    };
  }

  // Free Play, Ghost in the Grid, Iron Rain
  const suggested = easyNeighbor || cashClub || enemyHQ;
  return {
    pill: `${sc.kind === "challenge" ? "MISSION" : "SANDBOX"} · ${sc.title.toUpperCase()}`,
    progress,
    title: `Goal: ${sc.goalShort}`,
    body: suggested
      ? `You have <b>${snap.opsLeft} Op(s)</b> left. Click any <b>◆ Diamond building</b> (try <b>${suggested.name}</b>) or a dot on the <b>City Radar</b> to expand, siphon Credits, or wiretap Intel.`
      : `Click any <b>◆ Diamond building</b> to run operations. Press <b>HELP</b> anytime for building roles.`,
    targetBlockId: suggested?.id || null,
    pulseSelector: null,
  };
}

function renderTutorial(snap) {
  const bar = document.getElementById("tutorial-bar");
  const content = document.getElementById("tut-content");
  const progEl = document.getElementById("tut-progress");
  const collapseBtn = document.getElementById("btn-tut-collapse");
  document.querySelectorAll(".tut-pulse").forEach((el) => el.classList.remove("tut-pulse"));

  if (inTitleMenu || snap.outcome) {
    bar.hidden = true;
    wb.setTutorialTarget(null);
    return;
  }

  bar.hidden = false;
  bar.classList.toggle("is-collapsed", advisorCollapsed);
  if (content) content.hidden = advisorCollapsed;
  if (collapseBtn) collapseBtn.textContent = advisorCollapsed ? "+" : "−";

  if (snap.scenarioId === "tutorial") {
    bar.classList.remove("is-mission");
    let advanced = false;
    while (tutorialStep < TUTORIAL_STEPS.length - 1 && TUTORIAL_STEPS[tutorialStep].isDone(snap)) {
      tutorialStep++;
      advanced = true;
    }
    if (advanced) sfx.hint();

    const step = TUTORIAL_STEPS[tutorialStep];
    lastSuggestedTargetId = step.targetBlockId || null;
    document.getElementById("tut-step-pill").textContent = `TRAINING · STEP ${tutorialStep + 1}/${TUTORIAL_STEPS.length}`;
    if (progEl) progEl.textContent = `BLOCKS ${snap.control.counts.player}/${snap.scenario.winBlocks}`;
    document.getElementById("tut-title").textContent = step.title;
    document.getElementById("tut-body").innerHTML = step.body;
    document.getElementById("btn-tut-focus").hidden = !step.targetBlockId;
    document.getElementById("btn-tut-skip").hidden = tutorialStep >= TUTORIAL_STEPS.length - 1;

    wb.setTutorialTarget(step.targetBlockId || null);

    if (step.pulseSelector) {
      const el = document.querySelector(step.pulseSelector);
      if (el && !el.disabled) el.classList.add("tut-pulse");
    }
    return;
  }

  // Missions & Free Play: live persistent Mission Objective + Contextual Next-Step Advisor!
  bar.classList.add("is-mission");
  const adv = buildMissionAdvisor(snap);
  lastSuggestedTargetId = adv.targetBlockId || null;
  document.getElementById("tut-step-pill").textContent = adv.pill;
  if (progEl) progEl.textContent = adv.progress;
  document.getElementById("tut-title").textContent = adv.title;
  document.getElementById("tut-body").innerHTML = adv.body;
  document.getElementById("btn-tut-focus").hidden = !adv.targetBlockId;
  document.getElementById("btn-tut-skip").hidden = true;
  wb.setTutorialTarget(advisorCollapsed ? null : (adv.targetBlockId || null));
  if (adv.pulseSelector && adv.pulseSelector !== "#btn-endturn") {
    const el = document.querySelector(adv.pulseSelector);
    if (el && !el.disabled) el.classList.add("tut-pulse");
  }
}

function renderWire(snap) {
  const host = document.getElementById("hud-wire");
  host.innerHTML = snap.log
    .slice(0, 3)
    .map(
      (item) => `
      <div class="wire-item">
        <span class="wire-tag ${item.tag}">${item.tag}</span>
        <span>T${item.turn}: ${item.text}</span>
      </div>`
    )
    .join("");
}

function renderOutcome(snap) {
  const modal = document.getElementById("modal-outcome");
  if (!snap.outcome || inTitleMenu) {
    modal.hidden = true;
    return;
  }
  modal.hidden = false;
  const isWin = snap.outcome.status === "victory";
  let isNewBest = false;
  if (!outcomeRecorded) {
    outcomeRecorded = true;
    if (isWin) isNewBest = saveRecord(snap.scenarioId, game);
  }

  const medalRow = document.getElementById("outcome-medal-row");
  if (isWin && snap.outcome.medal) {
    const isS = snap.outcome.medal === "S-RANK";
    medalRow.innerHTML = `
      <span class="medal-badge ${isS ? "srank" : ""}">★ ${snap.outcome.medal}</span>
      <span class="badge">${snap.scenario.title.toUpperCase()}</span>
      ${isNewBest ? `<span class="badge safe">NEW BEST RECORD!</span>` : ""}
    `;
  } else {
    medalRow.innerHTML = `<span class="badge lockdown">${snap.scenario.title.toUpperCase()}</span>`;
  }

  const title = document.getElementById("outcome-title");
  title.textContent = isWin ? "OPERATION ACCOMPLISHED" : "OPERATION FAILED";
  title.style.color = isWin ? "#22d3ee" : "#f43f5e";
  document.getElementById("outcome-reason").textContent = snap.outcome.reason;

  const accuracy = snap.metrics.opsRun > 0 ? Math.round((snap.metrics.opsSucceeded / snap.metrics.opsRun) * 100) : 100;
  document.getElementById("outcome-metrics").innerHTML = `
    <div class="metric-box"><span>SCORE</span><b style="color:#fde047">${snap.outcome.score || 0}</b></div>
    <div class="metric-box"><span>TURNS TAKEN</span><b>${snap.turn} Turns</b></div>
    <div class="metric-box"><span>PEAK POLICE HEAT</span><b style="color:${snap.metrics.peakHeat >= 70 ? "#fb7185" : "#67e8f9"}">${snap.metrics.peakHeat}%</b></div>
    <div class="metric-box"><span>OP SUCCESS / AGENTS DOWN</span><b>${accuracy}% · ${snap.metrics.agentsDowned} Down</b></div>
  `;
}

function renderTitleMenu() {
  const modal = document.getElementById("modal-title");
  modal.hidden = !inTitleMenu;
  wb.setTitleOrbit(inTitleMenu);
  if (!inTitleMenu) return;

  const records = loadRecords();
  const challenges = Object.values(SCENARIOS).filter((s) => s.kind === "challenge");
  const completedCount = challenges.filter((c) => records[c.id]?.completed).length;
  const tag = document.getElementById("missions-progress-tag");
  if (tag) tag.textContent = `${completedCount}/${challenges.length} CLEARED · MEDALS`;

  const resumeBtn = document.getElementById("btn-mode-resume");
  const activeSave = !game.outcome && (game.turn > 1 || game.metrics.opsRun > 0) ? game : loadSavedGame();
  if (activeSave && !activeSave.outcome) {
    resumeBtn.hidden = false;
    const ctrl = activeSave.getControlSummary();
    document.getElementById("resume-meta-tag").textContent = `${activeSave.scenario.title.toUpperCase()} · T${activeSave.turn}`;
    document.getElementById("resume-desc").textContent =
      `Control ${ctrl.pct}% · HQs ${ctrl.playerHQs}/${ctrl.totalHQs} · Credits ₵${activeSave.credits} · Heat ${activeSave.heat}%`;
  } else {
    resumeBtn.hidden = true;
  }

  // Render Missions & Challenges Submenu Cards with saved personal bests!
  const listHost = document.getElementById("mission-list");
  listHost.innerHTML = "";
  for (const sc of challenges) {
    const rec = records[sc.id];
    const card = document.createElement("div");
    card.className = "mission-card";
    const bestHtml = rec
      ? `BEST: <b>${rec.bestMedal}</b> · ${rec.bestTurns}t · Peak Heat ${rec.lowestHeat}% · Score ${rec.bestScore}`
      : `UNPLAYED · ${sc.goldRule}`;
    card.innerHTML = `
      <div class="mission-top">
        <span class="mission-title">${sc.title}</span>
        <span class="mode-tag ${rec ? "gold" : "magenta"}">${rec ? `★ ${rec.bestMedal}` : sc.badge}</span>
      </div>
      <div class="mission-desc">${sc.subtitle}</div>
      <div class="mission-meta">
        <div class="mission-records">${bestHtml}</div>
        <button class="mission-launch" data-scenario="${sc.id}">LAUNCH ▸</button>
      </div>
    `;
    listHost.appendChild(card);
  }

  listHost.querySelectorAll(".mission-launch").forEach((btn) => {
    btn.addEventListener("click", () => {
      launchScenario(btn.dataset.scenario);
    });
  });
}

function launchScenario(scenarioId) {
  sfx.unlock();
  sfx.manualTrackOverride = false;
  sfx.playDeployVO();

  seed = scenarioId === "tutorial" ? 2077 : Math.floor(1000 + Math.random() * 9000);
  game = new BlackwireGame(seed, scenarioId);
  openAugAgentId = null;
  outcomeRecorded = false;
  tutorialStep = 0;
  advisorCollapsed = false;
  hideEnemyReport();
  inTitleMenu = false;

  wb.setTitleOrbit(false);
  wb.buildCity(seed);
  wb.attachGame(game.getSnapshot(), (id) => selectBlock(id, false), handleBlockHover, handleAmbientClick);

  const preset = scenarioId === "blackout_protocol" || scenarioId === "hostile_takeover" ? "corpo" : "midtown";
  wb.setCameraPreset(preset);
  document.querySelectorAll(".cam-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.preset === preset));
  document.getElementById("menu-missions-view").hidden = true;
  document.getElementById("menu-main-view").hidden = false;

  showToast(`Launched: ${game.scenario.title}`);
  renderAll();
}

const radarCanvas = document.getElementById("radar-canvas");
const radarCtx = radarCanvas ? radarCanvas.getContext("2d") : null;
const hoverTip = document.getElementById("hover-tip");

function worldToRadar(x, z) {
  return {
    rx: ((x + 42) / 84) * 160,
    ry: ((z + 42) / 84) * 160,
  };
}

function renderRadar(snap) {
  if (!radarCtx) return;
  const ctx = radarCtx;
  ctx.clearRect(0, 0, 160, 160);

  ctx.fillStyle = "#060b16";
  ctx.fillRect(0, 0, 160, 160);
  ctx.strokeStyle = "rgba(34, 211, 238, 0.12)";
  ctx.lineWidth = 1;
  for (let g = 20; g < 160; g += 20) {
    ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, 160); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(160, g); ctx.stroke();
  }

  const cx1 = ((21.2 + 42) / 84) * 160;
  const cw = (7.6 / 84) * 160;
  ctx.fillStyle = "rgba(14, 116, 144, 0.42)";
  ctx.fillRect(cx1, 0, cw, 160);

  const intentSet = new Set(Object.values(snap.rivalIntents || {}));
  const tutTarget =
    !inTitleMenu && snap.scenarioId === "tutorial" && !snap.outcome
      ? TUTORIAL_STEPS[tutorialStep]?.targetBlockId
      : null;

  for (const b of snap.blocks) {
    const { rx, ry } = worldToRadar(b.x, b.z);
    const fac = FACTIONS[b.owner] || FACTIONS.neutral;

    if (tutTarget && b.id === tutTarget) {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(rx, ry, 8.2, 0, Math.PI * 2); ctx.stroke();
    }
    if (intentSet.has(b.id)) {
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(rx, ry, 7, 0, Math.PI * 2); ctx.stroke();
    }
    if (b.blackoutTurns > 0) {
      ctx.strokeStyle = "#60a5fa";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(rx, ry, 6.2, 0, Math.PI * 2); ctx.stroke();
    }
    if (b.isHQ) {
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(rx, ry, 5.2, 0, Math.PI * 2); ctx.stroke();
    }

    ctx.fillStyle = fac.color;
    ctx.beginPath();
    ctx.arc(rx, ry, b.isHQ ? 3.5 : 2.8, 0, Math.PI * 2);
    ctx.fill();

    if (b.id === snap.selectedBlockId) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(rx, ry, 5.8, 0, Math.PI * 2); ctx.stroke();
    }
  }

  const sqB = game.getBlock(snap.squadBlockId);
  if (sqB) {
    const { rx, ry } = worldToRadar(sqB.x - 2.6, sqB.z + 3.0);
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.moveTo(rx, ry - 4);
    ctx.lineTo(rx + 4, ry);
    ctx.lineTo(rx, ry + 4);
    ctx.lineTo(rx - 4, ry);
    ctx.closePath();
    ctx.fill();
  }
}

if (radarCanvas) {
  radarCanvas.addEventListener("click", (e) => {
    const rect = radarCanvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 160;
    const my = ((e.clientY - rect.top) / rect.height) * 160;
    let best = null;
    let bestD = 999;
    for (const b of game.blocks) {
      const { rx, ry } = worldToRadar(b.x, b.z);
      const d = Math.hypot(mx - rx, my - ry);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (best && bestD <= 22) {
      selectBlock(best.id, true);
    }
  });
}

function handleAmbientClick() {
  if (inTitleMenu) return;
  if (isMobileUI()) {
    setMobileSheet(null);
    showToast("Tap a building with a floating ◆ Diamond (or use RADAR) to run ops.");
    return;
  }
  showToast("Ambient city block — click buildings with a floating ◆ Diamond (or dots on the City Radar) to run ops.");
}

function handleBlockHover(blockId, clientX, clientY) {
  if (!hoverTip || inTitleMenu) {
    if (hoverTip) hoverTip.style.display = "none";
    return;
  }
  if (!blockId) {
    hoverTip.style.display = "none";
    return;
  }
  const b = game.getBlock(blockId);
  if (!b) return;
  const fac = FACTIONS[b.owner] || FACTIONS.neutral;
  const role = BUILDING_ROLES[b.type];
  const sec = game.effectiveSecurity(b);
  hoverTip.innerHTML = `<b style="color:${fac.color}">◆ ${b.name}</b><small>${role ? role.short : b.type} · ${fac.name} · SEC ${sec} · +₵${b.cr}/t +◈${b.intel}/t</small>`;
  hoverTip.style.left = `${Math.min(window.innerWidth - 260, clientX + 14)}px`;
  hoverTip.style.top = `${Math.min(window.innerHeight - 64, clientY + 14)}px`;
  hoverTip.style.display = "block";
}

/** Visual Always-On-Screen Mission Progress Bars + Clickable 3-Step Tactical Gameplan Checklist! */
function renderMissionTracker(snap) {
  const host = document.getElementById("mission-tracker");
  if (!host) return;
  if (inTitleMenu) {
    host.hidden = true;
    return;
  }
  host.hidden = false;

  const sc = snap.scenario;
  const bars = [];
  if (sc.winHQs) {
    const pct = Math.min(100, Math.round((snap.control.playerHQs / sc.winHQs) * 100));
    bars.push({
      label: sc.winPct || sc.winBlocks ? "OR SEIZE HQs" : "MEGACORP HQs",
      val: `${snap.control.playerHQs} / ${sc.winHQs}`,
      pct,
      fillCls: "is-gold",
      metaCls: snap.control.playerHQs >= sc.winHQs ? "is-done" : "",
    });
  }
  if (sc.winBlocks) {
    const pct = Math.min(100, Math.round((snap.control.counts.player / sc.winBlocks) * 100));
    bars.unshift({
      label: "BLOCKS CLAIMED",
      val: `${snap.control.counts.player} / ${sc.winBlocks}`,
      pct,
      fillCls: "",
      metaCls: snap.control.counts.player >= sc.winBlocks ? "is-done" : "",
    });
  } else if (sc.winPct) {
    const pct = Math.min(100, Math.round((snap.control.pct / sc.winPct) * 100));
    bars.unshift({
      label: "CITY CONTROL",
      val: `${snap.control.pct}% / ${sc.winPct}%`,
      pct,
      fillCls: "",
      metaCls: snap.control.pct >= sc.winPct ? "is-done" : "",
    });
  }
  if (sc.maxHeatFail) {
    const pct = Math.min(100, Math.round((snap.heat / sc.maxHeatFail) * 100));
    bars.push({
      label: "HEAT LIMIT (FAIL)",
      val: `${snap.heat}% / ${sc.maxHeatFail}%`,
      pct,
      fillCls: "is-heat",
      metaCls: snap.heat >= sc.maxHeatFail - 15 ? "is-danger" : "",
    });
  }

  // Gold Medal pace check
  const onGoldTurns = !sc.goldTurns || snap.turn <= sc.goldTurns;
  const onGoldHeat = !sc.goldMaxHeat || snap.metrics.peakHeat <= sc.goldMaxHeat;
  const onGoldPace = onGoldTurns && onGoldHeat;
  const paceLabel = sc.goldTurns ? (onGoldPace ? `GOLD ≤T${sc.goldTurns}` : `T${snap.turn}/${sc.goldTurns}`) : `T${snap.turn}`;

  // Pick smart clickable target blocks for the 3-step tactical checklist
  const enemyHQs = snap.blocks
    .filter((b) => b.isHQ && b.owner !== "player")
    .sort((a, c) => game.effectiveSecurity(a) - game.effectiveSecurity(c));
  const bestHQ = enemyHQs[0]?.id || "eurocorp_spire";
  const easyBlock =
    snap.blocks.find((b) => b.owner !== "player" && !b.isHQ && game.effectiveSecurity(b) <= 2 && game.getNeighbors(b.id, 24).some((n) => n.owner === "player"))?.id ||
    "neon_pulse";
  const anyHQSoftened = snap.metrics.blackoutsTriggered >= 1 || snap.blocks.some((b) => b.isHQ && (b.recon || b.blackoutTurns > 0));

  let steps = [];
  if (sc.id === "tutorial") {
    steps = [
      { label: "Siphon Cash at NEON PULSE", sub: "Click to focus · Sends Light Cycle", done: snap.metrics.opsRun >= 1, targetId: "neon_pulse" },
      { label: "Claim Turf & Equip +AUG", sub: "3 blocks + 1 agent upgrade", done: snap.control.counts.player >= 3 && snap.metrics.augsInstalled >= 1, targetId: "neon_pulse" },
      { label: "EMP Blackout & Hit 5 Blocks", sub: "Sabotage Power Sub West", done: snap.control.counts.player >= 5 || snap.control.playerHQs >= 1, targetId: "power_west" },
    ];
  } else if (sc.id === "blackout_protocol") {
    steps = [
      { label: "Claim Foothold & +AUG Squad", sub: "Boosts odds & income (+12%)", done: snap.control.counts.player >= 3 && snap.metrics.augsInstalled >= 1, targetId: "corpo_fountain" },
      { label: "Soften HQ (Blackout / Wiretap)", sub: "Power Sub West or HQ Wiretap", done: anyHQSoftened, targetId: "power_west" },
      { label: `Seize ${sc.winHQs} Megacorp HQs`, sub: "Keep Heat below 65% cap", done: snap.control.playerHQs >= sc.winHQs, targetId: bestHQ },
    ];
  } else if (sc.id === "ghost_grid") {
    steps = [
      { label: "Expand Quietly (5+ Blocks)", sub: "Hit low-Sec Parks & Midtown", done: snap.control.counts.player >= 5, targetId: easyBlock },
      { label: "Keep Heat Below 70% Cap", sub: "Bribe NMPD / Persuade Parks", done: false, targetId: "nmpd_precinct" },
      { label: "Reach 45% City Control", sub: "11/24 landmarks claimed", done: snap.control.pct >= 45, targetId: easyBlock },
    ];
  } else if (sc.id === "hostile_takeover") {
    steps = [
      { label: "Equip Gauss Carbine (+AUG)", sub: "Free action on Left Panel", done: snap.metrics.augsInstalled >= 2, targetId: bestHQ },
      { label: "Wiretap / Blackout Rival HQs", sub: "Cuts HQ Security & +14% odds", done: anyHQSoftened, targetId: bestHQ },
      { label: "Capture All 3 Megacorp HQs", sub: `${snap.control.playerHQs}/3 Victory Towers`, done: snap.control.playerHQs >= 3, targetId: bestHQ },
    ];
  } else if (sc.id === "iron_rain") {
    steps = [
      { label: "Cool Starting 40% Heat", sub: "Bribe NMPD or Persuade Park", done: snap.heat <= 25, targetId: "nmpd_precinct" },
      { label: "Upgrade Squad (+AUG) & Expand", sub: "Claim 6+ landmarks", done: snap.control.counts.player >= 6 && snap.metrics.augsInstalled >= 1, targetId: easyBlock },
      { label: "Hit 55% City Control", sub: "13/24 landmarks claimed", done: snap.control.pct >= 55, targetId: easyBlock },
    ];
  } else {
    steps = [
      { label: "Claim 4+ Blocks for Income", sub: "Click to jump to easy target", done: snap.control.counts.player >= 4, targetId: easyBlock },
      { label: "Install Squad Cyberware (+AUG)", sub: "Boosts raid & hack odds", done: snap.metrics.augsInstalled >= 2, targetId: easyBlock },
      { label: "60% City OR 3/3 Megacorp HQs", sub: "Click to inspect nearest HQ", done: Boolean(snap.outcome?.status === "victory"), targetId: bestHQ },
    ];
  }

  let activeMarked = false;
  const stepsHtml = steps
    .map((st, idx) => {
      const isAct = !st.done && !activeMarked;
      if (isAct) activeMarked = true;
      return `
        <button class="mt-step${st.done ? " is-done" : isAct ? " is-active" : ""}" data-target="${st.targetId || ""}" title="Click to jump camera to suggested building">
          <span class="mt-check">${st.done ? "✓" : `${idx + 1}.`}</span>
          <span>${st.label}<span class="mt-step-sub">${st.sub}</span></span>
        </button>`;
    })
    .join("");

  const barsHtml = bars
    .map(
      (br) => `
      <div class="mt-bar-row">
        <div class="mt-bar-meta ${br.metaCls}"><span>${br.label}</span><b>${br.val}</b></div>
        <div class="mt-bar-track"><div class="mt-bar-fill ${br.fillCls}" style="width:${br.pct}%"></div></div>
      </div>`
    )
    .join("");

  const ev = snap.activeCityEvent;
  const eventHtml = ev
    ? `<button class="mt-event-card" data-target="${ev.blockId || ""}" title="${ev.blockId ? "Click to focus live City Event target" : "Live 2-turn New Meridian event"}">
         <div class="mt-event-top"><span>${ev.title}</span><b>${ev.turnsLeft}t</b></div>
         <div class="mt-event-desc">${ev.desc}</div>
       </button>`
    : "";

  host.innerHTML = `
    <div class="mt-head">
      <span class="mt-title">MISSION PROGRESS</span>
      <span class="mt-pace${onGoldPace ? "" : " is-warn"}">${paceLabel}</span>
    </div>
    <div class="mt-bars">${barsHtml}</div>
    <div class="mt-checklist">${stepsHtml}</div>
    ${eventHtml}
  `;

  host.querySelectorAll(".mt-step, .mt-event-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tid = btn.dataset.target;
      if (tid && game.getBlock(tid)) {
        selectBlock(tid, true);
      }
    });
  });
}

function renderAll() {
  const snap = game.getSnapshot();
  renderTopBar(snap);
  renderAgents(snap);
  renderMissionTracker(snap);
  renderTargetCard(snap);
  renderTutorial(snap);
  renderWire(snap);
  renderRadar(snap);
  renderOutcome(snap);
  renderTitleMenu();
  wb.syncGameState(snap);

  const selBlock = game.getBlock(snap.selectedBlockId);
  sfx.setMoodState({
    heat: snap.heat,
    selectedType: selBlock?.type || null,
    outcome: snap.outcome,
    turn: snap.turn,
    inMenu: inTitleMenu,
  });
  renderMediaPlayer();
  renderMobileTabs(snap);
  persistGame();
}

// Top HUD controls
document.querySelectorAll(".cam-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    sfx.camJump();
    document.querySelectorAll(".cam-btn").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    wb.setCameraPreset(btn.dataset.preset);
  });
});

document.getElementById("btn-style")?.addEventListener("click", () => {
  sfx.camJump();
  applyCityStyle(activeCityStyle === "grid" ? "noir" : "grid", true);
});
document.querySelectorAll(".style-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    sfx.camJump();
    applyCityStyle(pill.dataset.style, false);
  });
});

document.getElementById("btn-rain").addEventListener("click", (e) => {
  sfx.click();
  const on = wb.toggleRain();
  sfx.setRain(on);
  e.currentTarget.classList.toggle("is-active", on);
});

document.getElementById("btn-music").addEventListener("click", (e) => {
  const on = sfx.toggleMusic();
  e.currentTarget.classList.toggle("is-active", on);
  if (on) sfx.click();
});

document.getElementById("btn-sfx").addEventListener("click", (e) => {
  const on = sfx.toggleSfx();
  e.currentTarget.classList.toggle("is-active", on);
  if (on) sfx.click();
});

// Pro Audio Bus Mixer Popover (3 Clean Buses: Music / SFX / Voice)
const mixPop = document.getElementById("mix-popover");
function syncMixSliders() {
  const lv = sfx.getMixLevels();
  for (const key of ["music", "sfx", "vo"]) {
    const pct = Math.round(lv[key] * 100);
    const input = document.getElementById(`mix-${key}`);
    const out = document.getElementById(`mix-${key}-v`);
    if (input) input.value = String(pct);
    if (out) out.textContent = `${pct}%`;
  }
}
syncMixSliders();

document.getElementById("btn-mix").addEventListener("click", (e) => {
  sfx.click();
  mixPop.hidden = !mixPop.hidden;
  e.currentTarget.classList.toggle("is-active", !mixPop.hidden);
});
for (const key of ["music", "sfx", "vo"]) {
  document.getElementById(`mix-${key}`).addEventListener("input", (e) => {
    const pct = Number(e.target.value);
    sfx.setBusLevel(key, pct / 100);
    document.getElementById(`mix-${key}-v`).textContent = `${pct}%`;
  });
}
document.getElementById("btn-mix-reset").addEventListener("click", () => {
  sfx.resetMix();
  syncMixSliders();
  sfx.click();
  showToast("Restored reference mix (Voice 88% · SFX 68% · Music 34%)");
});

// Title Menu & Missions Submenu Navigation
document.getElementById("btn-menu").addEventListener("click", () => {
  sfx.click();
  mixPop.hidden = true;
  document.getElementById("btn-mix").classList.remove("is-active");
  inTitleMenu = true;
  document.getElementById("menu-missions-view").hidden = true;
  document.getElementById("menu-main-view").hidden = false;
  wb.setCameraPreset("city");
  renderAll();
});

document.getElementById("btn-mode-tutorial").addEventListener("click", () => launchScenario("tutorial"));
document.getElementById("btn-mode-freeplay").addEventListener("click", () => launchScenario("freeplay"));

document.getElementById("btn-mode-missions").addEventListener("click", () => {
  sfx.click();
  document.getElementById("menu-main-view").hidden = true;
  document.getElementById("menu-missions-view").hidden = false;
});
document.getElementById("btn-missions-back").addEventListener("click", () => {
  sfx.click();
  document.getElementById("menu-missions-view").hidden = true;
  document.getElementById("menu-main-view").hidden = false;
});

document.getElementById("btn-mode-resume").addEventListener("click", () => {
  sfx.unlock();
  sfx.click();
  const active = !game.outcome && (game.turn > 1 || game.metrics.opsRun > 0) ? game : loadSavedGame();
  if (active) game = active;
  inTitleMenu = false;
  wb.setTitleOrbit(false);
  wb.attachGame(game.getSnapshot(), (id) => selectBlock(id, false), handleBlockHover, handleAmbientClick);
  wb.setCameraPreset("midtown");
  document.querySelectorAll(".cam-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.preset === "midtown"));
  renderAll();
});

// 30-Second Field Manual Modal (? GUIDE)
const guideModal = document.getElementById("modal-guide");
function toggleGuideModal(forceState = null) {
  if (!guideModal) return;
  const nextHidden = forceState === null ? !guideModal.hidden : !forceState;
  guideModal.hidden = nextHidden;
  document.getElementById("btn-guide")?.classList.toggle("is-active", !nextHidden);
}
document.getElementById("btn-guide")?.addEventListener("click", () => {
  sfx.click();
  toggleGuideModal();
});
document.getElementById("btn-guide-close")?.addEventListener("click", () => {
  sfx.click();
  toggleGuideModal(false);
});
document.getElementById("btn-guide-ok")?.addEventListener("click", () => {
  sfx.click();
  toggleGuideModal(false);
});
guideModal?.addEventListener("click", (e) => {
  if (e.target === guideModal) toggleGuideModal(false);
});

// Mission Objective & Tutorial advisor helper buttons
document.getElementById("btn-tut-focus").addEventListener("click", () => {
  const targetId = lastSuggestedTargetId || TUTORIAL_STEPS[tutorialStep]?.targetBlockId;
  if (targetId) {
    sfx.click();
    selectBlock(targetId, true);
  }
});
document.getElementById("btn-tut-skip").addEventListener("click", () => {
  if (tutorialStep < TUTORIAL_STEPS.length - 1) {
    tutorialStep++;
    sfx.click();
    renderAll();
  }
});
document.getElementById("btn-tut-collapse")?.addEventListener("click", () => {
  sfx.click();
  advisorCollapsed = !advisorCollapsed;
  renderTutorial(game.getSnapshot());
});

// Keyboard shortcuts
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && guideModal && !guideModal.hidden) {
    toggleGuideModal(false);
    return;
  }
  const outOpen = !document.getElementById("modal-outcome").hidden;
  if (inTitleMenu || outOpen) return;
  if (e.key === "?") {
    toggleGuideModal();
    return;
  }
  if (guideModal && !guideModal.hidden) return;
  const presetKeys = { "1": "city", "2": "corpo", "3": "midtown", "4": "residential", "5": "harbor" };
  if (presetKeys[e.key]) {
    const preset = presetKeys[e.key];
    sfx.click();
    document.querySelectorAll(".cam-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.preset === preset));
    wb.setCameraPreset(preset);
  } else if (e.key === "Tab") {
    e.preventDefault();
    const idx = game.blocks.findIndex((x) => x.id === game.selectedBlockId);
    const next = game.blocks[(idx + 1) % game.blocks.length];
    selectBlock(next.id, true);
  } else if (e.key === " ") {
    e.preventDefault();
    document.getElementById("btn-endturn").click();
  } else if (e.key.toLowerCase() === "r") {
    document.getElementById("btn-rain").click();
  } else if (e.key.toLowerCase() === "g") {
    document.getElementById("btn-style")?.click();
  } else if (e.key.toLowerCase() === "m") {
    document.getElementById("btn-music").click();
  }
});

function hideEnemyReport() {
  const el = document.getElementById("enemy-report");
  if (el) el.hidden = true;
  clearTimeout(enemyReportTimer);
}

function showEnemyReport(turn, events, isAlert) {
  const host = document.getElementById("enemy-report");
  const titleEl = document.getElementById("er-title");
  const listEl = document.getElementById("er-list");
  if (!host || !listEl || !events || events.length === 0) {
    hideEnemyReport();
    return;
  }
  host.classList.toggle("is-alert", Boolean(isAlert));
  if (titleEl) {
    titleEl.textContent = isAlert
      ? `⚠ TURN ${turn} HOSTILE ALERT — ENEMY ACTION`
      : `⚡ TURN ${turn} ENEMY & CITY ACTIVITY`;
  }
  listEl.innerHTML = "";
  for (const ev of events) {
    const isPlayerHit = ev.type === "rival_capture" && ev.msg.includes("your syndicate");
    const cls = isPlayerHit
      ? "is-alert"
      : ev.type === "lockdown"
      ? "is-nmpd"
      : ev.type === "rival_repelled"
      ? "is-def"
      : ev.type === "city_event"
      ? "is-wire"
      : "";
    const tag = isPlayerHit
      ? "TURF LOST"
      : ev.type === "lockdown"
      ? "NMPD"
      : ev.type === "rival_repelled"
      ? "DEFENDED"
      : ev.type === "city_event"
      ? "CITY WIRE"
      : ev.faction === "rival_b"
      ? "IRON VEIL"
      : "KINETIX";

    const row = document.createElement("div");
    row.className = `er-row ${cls}`;
    row.innerHTML = `
      <div class="er-row-left">
        <span class="er-tag">${tag}</span>
        <span>${ev.msg}</span>
      </div>
      ${ev.blockId ? `<button class="er-loc-btn" data-block="${ev.blockId}" title="Jump camera straight to this building">⌖ LOCATE</button>` : ""}
    `;
    listEl.appendChild(row);
  }
  listEl.querySelectorAll(".er-loc-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const bid = btn.dataset.block;
      if (bid) selectBlock(bid, true);
    });
  });

  host.hidden = false;
  clearTimeout(enemyReportTimer);
  enemyReportTimer = setTimeout(() => {
    if (!enemyReportHover) hideEnemyReport();
  }, 9500);
}

const enemyReportEl = document.getElementById("enemy-report");
document.getElementById("btn-er-close")?.addEventListener("click", () => {
  sfx.click();
  hideEnemyReport();
});
enemyReportEl?.addEventListener("mouseenter", () => { enemyReportHover = true; });
enemyReportEl?.addEventListener("mouseleave", () => {
  enemyReportHover = false;
  clearTimeout(enemyReportTimer);
  enemyReportTimer = setTimeout(() => { if (!enemyReportHover) hideEnemyReport(); }, 3500);
});

document.getElementById("btn-endturn").addEventListener("click", () => {
  if (game.outcome || inTitleMenu) return;
  const prevHeat = game.heat;
  const res = game.endTurn();
  if (!res.ok) return;

  const hitCrackdown = game.heat >= 70 && prevHeat < 70;
  const turfLost = res.events.some((ev) => ev.type === "rival_capture" && ev.msg.includes("your syndicate"));
  const hadLockdown = res.events.some((ev) => ev.type === "lockdown");
  const hadDefend = res.events.some((ev) => ev.type === "rival_repelled");
  const hadExpand = res.events.some((ev) => ev.type === "rival_capture" && !ev.msg.includes("your syndicate"));
  const hadAlert = hitCrackdown || turfLost || hadLockdown;

  // Trigger crisp tactical SFX + highest-priority Suno Dispatcher voice announcement!
  if (hadAlert) sfx.alert();
  else sfx.endTurn();

  if (hitCrackdown) sfx.playDispatchVO("vo_crackdown");
  else if (turfLost) sfx.playDispatchVO("vo_turf_lost");
  else if (hadLockdown) sfx.playDispatchVO("vo_lockdown");
  else if (hadDefend) sfx.playDispatchVO("vo_defense_held");
  else if (hadExpand) sfx.playDispatchVO("vo_rival_expand");

  for (const ev of res.events) {
    if (ev.blockId) {
      wb.dispatchActionUnit({
        fromBlockId: ev.fromBlockId || ev.blockId,
        toBlockId: ev.blockId,
        unit: ev.unit || "av",
        colorHex: ev.type === "rival_repelled" ? 0x34d399 : ev.faction === "rival_b" ? 0xf5b02e : ev.type === "lockdown" ? 0x38bdf8 : 0xf43f5e,
        fxType: ev.type === "rival_repelled" ? "persuade" : "rival",
        affectedIds: [ev.blockId],
        popupText: ev.popupText || (ev.type === "lockdown" ? "NMPD LOCKDOWN" : ev.type === "rival_repelled" ? "DEFENDED!" : ev.type === "rival_capture" ? "RIVAL CAPTURE" : ""),
      });
    }
  }
  showEnemyReport(res.turn, res.events, hadAlert);
  showToast(`Turn ${res.turn} — Collected +₵${res.income.cr} & +◈${res.income.intel}`, hadAlert);
  renderAll();
});

// === REAL MEDIA PLAYER DECK CONTROLLER (Prev, Play/Pause, Next, Seek Scrubber, Shuffle & 9-Song Tracklist!) ===
function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function renderMediaPlayer() {
  const st = sfx.getPlayerState();
  const titleEl = document.getElementById("now-playing");
  const timeEl = document.getElementById("media-time");
  const fillEl = document.getElementById("media-scrub-fill");
  const playBtn = document.getElementById("mp-play");
  const focBtn = document.getElementById("mp-focus");
  const shufBtn = document.getElementById("mp-shuffle");
  const musBtn = document.getElementById("btn-music");
  const plMode = document.getElementById("pl-mode-label");

  if (titleEl) {
    titleEl.textContent = st.title;
    titleEl.title = `${st.title} (${st.index + 1}/${st.total || 10})`;
  }
  if (timeEl) timeEl.textContent = `${fmtTime(st.currentTime)}/${fmtTime(st.duration)}`;
  if (fillEl) fillEl.style.width = `${Math.round(st.progress * 100)}%`;
  if (playBtn) {
    playBtn.textContent = st.musicEnabled ? "⏸" : "▶";
    playBtn.classList.toggle("is-active", st.musicEnabled);
  }
  if (musBtn) musBtn.classList.toggle("is-active", st.musicEnabled);
  if (focBtn) {
    focBtn.textContent = st.focusMode ? "FOC" : "ALL";
    focBtn.classList.toggle("is-active", st.focusMode);
  }
  if (shufBtn) shufBtn.classList.toggle("is-active", st.shuffleOn);
  if (plMode) plMode.textContent = `${(st.theme || "noir").toUpperCase()} · ${st.focusMode ? "FOCUS" : "FULL"}`;

  const plPop = document.getElementById("playlist-popover");
  if (plPop && !plPop.hidden) renderPlaylistItems(st.key);
}

function renderPlaylistItems(activeKey) {
  const host = document.getElementById("pl-items");
  if (!host) return;
  const list = sfx.getPlaylist();
  host.innerHTML = "";
  list.forEach((tr, idx) => {
    const btn = document.createElement("button");
    btn.className = `pl-row${tr.key === activeKey ? " is-current" : ""}`;
    const thTag = tr.theme === "grid" ? "GRID" : "NOIR";
    const kindTag = tr.seamlessLoop ? "AMB" : tr.has_vocals ? "VOC" : "INST";
    btn.innerHTML = `
      <span>${tr.key === activeKey ? "▶ " : `${idx + 1}. `}${tr.title}</span>
      <small class="${tr.has_vocals ? "voc" : tr.theme === "grid" ? "grid" : ""}">${thTag}·${kindTag}</small>
    `;
    btn.addEventListener("click", () => {
      sfx.playTrackByKey(tr.key);
      renderMediaPlayer();
      showToast(`♪ ${tr.title}`);
    });
    host.appendChild(btn);
  });
}

sfx.onTrackChange = () => renderMediaPlayer();
setInterval(renderMediaPlayer, 350);

document.getElementById("mp-prev")?.addEventListener("click", () => {
  const st = sfx.prevTrack();
  renderMediaPlayer();
  showToast(`⏮ ${st.title}`);
});
document.getElementById("mp-play")?.addEventListener("click", () => {
  sfx.toggleMusic();
  renderMediaPlayer();
});
document.getElementById("mp-next")?.addEventListener("click", () => {
  const st = sfx.nextTrack();
  renderMediaPlayer();
  showToast(`⏭ ${st.title}`);
});
document.getElementById("mp-focus")?.addEventListener("click", () => {
  const on = sfx.toggleFocusMode();
  renderMediaPlayer();
  showToast(on ? "Focus Mode ON (calm instrumentals & ambient only)" : "Full Soundtrack ON (all vocal & symphonic anthems)");
});
document.getElementById("mp-shuffle")?.addEventListener("click", () => {
  const on = sfx.toggleShuffle();
  renderMediaPlayer();
  showToast(on ? "Shuffle ON (non-repeating rotation)" : "Sequential Track Order");
});
document.getElementById("mp-list")?.addEventListener("click", (e) => {
  sfx.click();
  const pop = document.getElementById("playlist-popover");
  pop.hidden = !pop.hidden;
  e.currentTarget.classList.toggle("is-active", !pop.hidden);
  if (!pop.hidden) renderPlaylistItems(sfx.getPlayerState().key);
});
document.getElementById("media-scrub")?.addEventListener("click", (e) => {
  const rect = e.currentTarget.getBoundingClientRect();
  const frac = (e.clientX - rect.left) / Math.max(1, rect.width);
  sfx.unlock();
  sfx.seek(frac);
  renderMediaPlayer();
});

document.getElementById("btn-restart").addEventListener("click", () => launchScenario(game.scenarioId));
document.getElementById("btn-outcome-menu").addEventListener("click", () => {
  sfx.click();
  inTitleMenu = true;
  document.getElementById("menu-missions-view").hidden = false;
  document.getElementById("menu-main-view").hidden = true;
  renderAll();
});

// === ADAPTIVE MOBILE UI (phones & small touch screens — desktop layout untouched) ===
const MOBILE_MQ = window.matchMedia("(max-width: 820px), (pointer: coarse) and (max-height: 540px)");
let mobileSheet = null;

function isMobileUI() {
  return document.body.classList.contains("is-mobile");
}

function setMobileSheet(name) {
  mobileSheet = name || null;
  for (const k of ["squad", "mission", "target", "radar"]) {
    document.body.classList.toggle(`m-sheet-${k}`, mobileSheet === k);
  }
  document.querySelectorAll(".m-tab").forEach((t) => t.classList.toggle("is-active", t.dataset.sheet === mobileSheet));
}

function applyMobileMode() {
  const on = MOBILE_MQ.matches;
  document.body.classList.toggle("is-mobile", on);
  if (!on) setMobileSheet(null);
}

function renderMobileTabs(snap) {
  const bar = document.getElementById("mobile-tabs");
  if (!bar) return;
  bar.hidden = inTitleMenu;
  if (inTitleMenu && mobileSheet) setMobileSheet(null);
  const set = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };
  const readyAb = snap.agents.filter((a) => a.hp > 0 && !((a.abilityCd || 0) > 0)).length;
  set("m-sub-squad", `AUG ${snap.augsLeft ?? 0}/${snap.maxAugsPerTurn ?? 1} · ${readyAb}⚡`);
  set(
    "m-sub-mission",
    snap.scenario?.winBlocks ? `${snap.control.counts.player}/${snap.scenario.winBlocks} BLOCKS` : `${snap.control.pct}% CITY`
  );
  const sb = game.getBlock(snap.selectedBlockId);
  set("m-sub-target", sb ? sb.name : "—");
  document.querySelector('.m-tab[data-sheet="mission"]')?.classList.toggle("has-alert", Boolean(snap.activeCityEvent));
}

MOBILE_MQ.addEventListener?.("change", applyMobileMode);
applyMobileMode();
document.querySelectorAll(".m-tab").forEach((t) => {
  t.addEventListener("click", () => {
    sfx.click();
    setMobileSheet(mobileSheet === t.dataset.sheet ? null : t.dataset.sheet);
  });
});

// Boot live orbiting 3D New Meridian behind the Title Command Deck!
try {
  sfx.setCityTheme(activeCityStyle, false);
  syncStyleButtons(activeCityStyle);
  wb.attachGame(game.getSnapshot(), (blockId) => selectBlock(blockId, false), handleBlockHover, handleAmbientClick);
  wb.setCameraPreset("city", true);
  renderAll();
  window.__bwBooted = true;
} catch (err) {
  reportBootError(err);
}
