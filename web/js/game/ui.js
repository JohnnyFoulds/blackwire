import { SyndicateWorkbench } from "../kit/city_composer.js";
import { BlackwireGame, AUGMENTS, FACTIONS } from "./rules.js";
import { sfx } from "./sfx_v2.js";

let seed = 2077;
let game = new BlackwireGame(seed);
let openAugAgentId = null;
let toastTimer = null;

const wb = new SyndicateWorkbench(document.getElementById("stage"), () => {});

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
  sfx.click();
  if (shouldFocus) wb.focusBlock(blockId, 14.5);
  renderAll();
}

function renderTopBar(snap) {
  document.getElementById("val-cr").textContent = `₵${snap.credits}`;
  document.getElementById("val-cr-d").textContent = `+${snap.control.crIncome}`;
  document.getElementById("val-intel").textContent = `◈${snap.intel}`;
  document.getElementById("val-intel-d").textContent = `+${snap.control.intelIncome}`;

  const heatPill = document.getElementById("pill-heat");
  heatPill.className = `res-pill heat-${snap.heatLevel.key}`;
  document.getElementById("val-heat").textContent = `${snap.heat}% ${snap.heatLevel.label}`;

  document.getElementById("val-ctrl").textContent = `${snap.control.pct}%`;
  document.getElementById("val-hq").textContent = `${snap.control.playerHQs}/${snap.control.totalHQs}`;
  document.getElementById("val-turn").textContent = `T${snap.turn}`;
  document.getElementById("val-ops").textContent = `${snap.opsLeft}/${snap.maxOps}`;
}

function renderAgents(snap) {
  const host = document.getElementById("agent-grid");
  const ownsClinic = game.getBlock("cybermed_clinic")?.owner === "player";
  document.getElementById("squad-totals").textContent =
    `CMB ${snap.squadStats.combat} · NET ${snap.squadStats.net} · PRS ${snap.squadStats.persuade}`;

  host.innerHTML = "";
  for (const a of snap.agents) {
    const card = document.createElement("div");
    card.className = `agent-card${a.hp <= 0 ? " is-down" : ""}`;
    const isDrawerOpen = openAugAgentId === a.id;

    const augTags = a.augments
      .map((id) => {
        const meta = AUGMENTS.find((x) => x.id === id);
        return `<span class="aug-chip">${meta ? meta.name.split(" ")[0] : id}</span>`;
      })
      .join("");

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
          <button class="btn-aug-toggle ${isDrawerOpen ? "is-active" : ""}" data-agent="${a.id}">+AUG</button>
        </div>
      </div>
      <div class="hp-bar"><div class="hp-fill ${a.hp <= 35 ? "low" : ""}" style="width:${a.hp}%"></div></div>
      <div class="agent-stats">
        <span>CMB <b>${a.combat}</b></span>
        <span>NET <b>${a.net}</b></span>
        <span>PRS <b>${a.persuade}</b></span>
        <span>HP <b>${a.hp}</b></span>
      </div>
      ${augTags ? `<div class="agent-aug-tags">${augTags}</div>` : ""}
    `;

    if (isDrawerOpen) {
      const drawer = document.createElement("div");
      drawer.className = "aug-drawer";
      for (const aug of AUGMENTS) {
        const has = a.augments.includes(aug.id);
        const price = ownsClinic ? Math.round(aug.cost * 0.8) : aug.cost;
        const btn = document.createElement("button");
        btn.className = "aug-btn";
        btn.disabled = has || snap.credits < price || Boolean(snap.outcome);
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
  if (b.blackoutTurns > 0) badges.push(`<span class="badge blackout">⚡ BLACKOUT (${b.blackoutTurns}t)</span>`);
  if (b.lockdownTurns > 0) badges.push(`<span class="badge lockdown">NMPD LOCKDOWN</span>`);
  if (isRivalTarget) badges.push(`<span class="badge warn">🎯 RIVAL TARGET</span>`);

  host.innerHTML = `
    <div class="target-head">
      <div class="target-title">${b.name}</div>
      <div style="display:flex;gap:4px;flex-shrink:0;">
        <button id="btn-next-target" title="Jump to Next Strategic Target">NEXT ▸</button>
        <button id="btn-focus-target" title="Center Camera on Block">⌖</button>
      </div>
    </div>
    <div class="target-meta">${badges.join("")}</div>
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
    const canAfford = snap.credits >= op.cost && snap.intel >= (op.intelCost || 0) && snap.opsLeft > 0 && !snap.outcome;
    const oddsCls = op.odds >= 72 ? "hi" : op.odds >= 48 ? "mid" : "lo";
    const heatHtml =
      op.heat > 0
        ? `<span class="heat-up">+${op.heat}% HEAT</span>`
        : op.heat < 0
        ? `<span class="heat-dn">${op.heat}% HEAT</span>`
        : `<span>0 HEAT</span>`;

    const btn = document.createElement("button");
    btn.className = "op-btn";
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
    `;
    btn.addEventListener("click", () => {
      const res = game.executeOp(b.id, op.id);
      if (!res.ok) {
        sfx.fail();
        showToast(res.msg, true);
        return;
      }
      sfx.playUnitDispatch(res.unit);
      if (res.success) {
        if (op.fx === "blackout") sfx.blackout();
        else if (op.fx === "wiretap") sfx.wiretap();
        else if (op.fx === "persuade") sfx.persuade();
        else sfx.takeover();
        // Dispatch the dedicated 3D mission vehicle/aircraft/drone across New Meridian!
        wb.dispatchActionUnit({
          fromBlockId: res.fromBlockId,
          toBlockId: res.toBlockId,
          unit: res.unit,
          colorHex: 0x22d3ee,
          fxType: op.fx,
          affectedIds: res.affectedIds,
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
        });
        showToast(res.summary, true);
      }
      renderAll();
    });
    opHost.appendChild(btn);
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
  if (!snap.outcome) {
    modal.hidden = true;
    return;
  }
  modal.hidden = false;
  const isWin = snap.outcome.status === "victory";
  const title = document.getElementById("outcome-title");
  title.textContent = isWin ? "SYNDICATE VICTORY" : "SYNDICATE DEFEAT";
  title.style.color = isWin ? "#22d3ee" : "#f43f5e";
  document.getElementById("outcome-reason").textContent = snap.outcome.reason;
  document.getElementById("outcome-stats").textContent =
    `Turn ${snap.turn} · City Control ${snap.control.pct}% · Megacorp HQs ${snap.control.playerHQs}/${snap.control.totalHQs} · Credits ₵${snap.credits}`;
}

function renderAll() {
  const snap = game.getSnapshot();
  renderTopBar(snap);
  renderAgents(snap);
  renderTargetCard(snap);
  renderWire(snap);
  renderOutcome(snap);
  wb.syncGameState(snap);
  const selBlock = game.getBlock(snap.selectedBlockId);
  sfx.setMoodState({ heat: snap.heat, selectedType: selBlock?.type || null, outcome: snap.outcome });
}

// Wire top controls
document.querySelectorAll(".cam-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    sfx.click();
    document.querySelectorAll(".cam-btn").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    wb.setCameraPreset(btn.dataset.preset);
  });
});

document.getElementById("btn-rain").addEventListener("click", (e) => {
  sfx.click();
  const on = wb.toggleRain();
  sfx.setRain(on);
  e.currentTarget.classList.toggle("is-active", on);
});

document.getElementById("btn-sfx").addEventListener("click", (e) => {
  const on = sfx.toggle();
  e.currentTarget.classList.toggle("is-active", on);
  if (on) sfx.click();
});

document.getElementById("btn-endturn").addEventListener("click", () => {
  if (game.outcome) return;
  const res = game.endTurn();
  if (!res.ok) return;
  const hadAlert = res.events.some((ev) => ev.type === "lockdown" || (ev.type === "rival_capture" && ev.msg.includes("your syndicate")));
  if (hadAlert) sfx.alert();
  else sfx.endTurn();
  for (const ev of res.events) {
    if (ev.blockId) {
      wb.dispatchActionUnit({
        fromBlockId: ev.fromBlockId || ev.blockId,
        toBlockId: ev.blockId,
        unit: ev.unit || "av",
        colorHex: ev.faction === "rival_b" ? 0xf5b02e : ev.type === "lockdown" ? 0x38bdf8 : 0xf43f5e,
        fxType: "rival",
        affectedIds: [ev.blockId],
      });
    }
  }
  showToast(`Turn ${res.turn} — Collected +₵${res.income.cr} & +◈${res.income.intel}`, hadAlert);
  renderAll();
});

document.getElementById("btn-start-game").addEventListener("click", () => {
  sfx.unlock();
  sfx.takeover();
  document.getElementById("modal-brief").hidden = true;
  wb.setCameraPreset("midtown");
  document.querySelectorAll(".cam-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.preset === "midtown"));
});

document.getElementById("btn-restart").addEventListener("click", () => {
  sfx.click();
  seed = Math.floor(1000 + Math.random() * 9000);
  game = new BlackwireGame(seed);
  openAugAgentId = null;
  wb.buildCity(seed);
  wb.attachGame(game.getSnapshot(), (id) => selectBlock(id, false));
  wb.setCameraPreset("midtown");
  renderAll();
});

// Boot live game on the 3D New Meridian Metropolis!
wb.attachGame(game.getSnapshot(), (blockId) => selectBlock(blockId, false));
renderAll();
