import { EngineClient } from "./engine.js";
import { CityView } from "./render/city_view.js";
import { audio } from "./sfx.js";

const AXES = [
  { key: "ethos", neg: "Humanist", pos: "Transhumanist" },
  { key: "control", neg: "Surveillance", pos: "Free Zone" },
  { key: "velocity", neg: "Cartel", pos: "Accelerationist" },
  { key: "methods", neg: "Soft Power", pos: "Extraction" },
];

const SAVE_STORAGE_KEY = "blackwire.autosave.v1";

function previewRegime(v) {
  const [ethos, control, velocity, methods] = v;
  if (control <= -0.3) {
    if (ethos >= 0.25) return "Cyber-Panopticon";
    if (methods >= 0.25) return "Iron Cartel";
    return "Security Directorate";
  }
  if (control >= 0.3) {
    if (ethos >= 0.15) return "Free-Market Charter";
    if (methods <= -0.15) return "Civic Compact";
    return "Black-Market Guild";
  }
  return velocity >= 0.35 ? "Apex Conglomerate" : "Holding Syndicate";
}

function previewDesc(v) {
  const adjs = [
    ["civic-minded", "augmented"],
    ["panoptic", "deregulated"],
    ["entrenched", "hyper-scaling"],
    ["persuasive", "predatory"],
  ];
  const ranked = v
    .map((val, i) => ({ i, val, abs: Math.abs(val) }))
    .filter((x) => x.abs >= 0.22)
    .sort((a, b) => b.abs - a.abs)
    .slice(0, 2)
    .map((x) => (x.val < 0 ? adjs[x.i][0] : adjs[x.i][1]));
  return ranked.length ? ranked.join(" and ") : "pragmatic";
}

function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

class App {
  constructor() {
    this.state = null;
    this.staticData = null;
    this.activeTab = "ward";
    this.selectedDistrictId = null;
    this.busy = false;
    this.engineReady = false;
    this.cityView = null;
    this.startDoctrine = [0.2, 0.15, 0.25, -0.1];

    this.engine = new EngineClient((pct, text) => {
      const fill = document.getElementById("boot-fill");
      const lbl = document.getElementById("boot-text");
      if (fill) fill.style.width = `${pct}%`;
      if (lbl) lbl.textContent = text;
    });

    this._initStartScreen();
    this._bindGlobalControls();
    this._bootEngine();
  }

  _initStartScreen() {
    const slidersEl = document.getElementById("doctrine-sliders");
    slidersEl.innerHTML = AXES.map(
      (ax, i) => `
      <div class="axis-row">
        <span>${ax.neg}</span>
        <input type="range" min="-0.8" max="0.8" step="0.05" value="${this.startDoctrine[i]}" data-axis="${i}">
        <span>${ax.pos}</span>
      </div>`
    ).join("");

    const updatePreview = () => {
      document.getElementById("regime-preview").textContent = previewRegime(this.startDoctrine);
      document.getElementById("doctrine-desc").textContent = previewDesc(this.startDoctrine);
    };
    updatePreview();

    slidersEl.addEventListener("input", (e) => {
      const i = Number(e.target.dataset.axis);
      if (Number.isInteger(i)) {
        this.startDoctrine[i] = Number(e.target.value);
        updatePreview();
      }
    });

    // Check autosave
    const saved = localStorage.getItem(SAVE_STORAGE_KEY);
    const contBtn = document.getElementById("btn-continue");
    if (saved) {
      contBtn.hidden = false;
      contBtn.addEventListener("click", () => this.continueAutosave());
    }

    document.getElementById("start-form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!this.engineReady) return;
      const fd = new FormData(e.target);
      this.startNewGame({
        playerName: fd.get("playerName") || "Aurelia Wire",
        directorName: fd.get("directorName") || "Director Kade",
        difficulty: fd.get("difficulty") || "seasoned",
        seed: Number(fd.get("seed")) || 2042,
        playerColour: fd.get("playerColour") || "#22d3ee",
        doctrine: [...this.startDoctrine],
      });
    });
  }

  async _bootEngine() {
    try {
      await this.engine.boot();
      this.engineReady = true;
      const btn = document.getElementById("btn-launch");
      btn.disabled = false;
      btn.textContent = "ENTER MERIDIAN";
      document.getElementById("boot-bar").hidden = true;
    } catch (err) {
      document.getElementById("boot-text").textContent = `Boot failed: ${err.message}`;
    }
  }

  _bindGlobalControls() {
    document.getElementById("terminal-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tab]");
      if (!btn) return;
      audio.playClick();
      this.activeTab = btn.dataset.tab;
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
      this.renderTerminal();
    });

    document.querySelector(".lens-bar").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lens]");
      if (!btn || !this.cityView) return;
      audio.playClick();
      document.querySelectorAll(".lens-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
      this.cityView.setLens(btn.dataset.lens);
    });

    document.getElementById("btn-end-turn").addEventListener("click", () => this.endTurn());
    document.getElementById("btn-audio").addEventListener("click", async (e) => {
      const on = await audio.toggle();
      e.target.textContent = on ? "🔊 AUDIO" : "🔇 AUDIO";
      e.target.classList.toggle("is-on", on);
    });
    document.getElementById("btn-tech-modal").addEventListener("click", () => this.openTechTreeModal());
    document.getElementById("btn-save").addEventListener("click", () => this.exportSave());
    document.getElementById("btn-menu").addEventListener("click", () => {
      document.getElementById("game-screen").hidden = true;
      document.getElementById("start-screen").hidden = false;
    });

    document.getElementById("modal-backdrop").addEventListener("click", (e) => {
      if (e.target.id === "modal-backdrop") this.closeModal();
    });

    window.addEventListener("keydown", (e) => {
      if (document.getElementById("game-screen").hidden) return;
      if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.key === "Enter" && document.getElementById("modal-backdrop").hidden) {
        this.endTurn();
      } else if (e.key.toLowerCase() === "t") {
        this.openTechTreeModal();
      } else if (e.key === "Escape") {
        this.closeModal();
      }
    });
  }

  _ensureCityView() {
    if (!this.cityView) {
      this.cityView = new CityView(
        document.getElementById("map-canvas"),
        document.getElementById("map-labels"),
        (districtId) => {
          audio.playClick();
          this.selectDistrict(districtId);
        }
      );
    }
  }

  async startNewGame(config) {
    if (this.busy) return;
    this.busy = true;
    try {
      const res = await this.engine.newGame(config);
      if (!res.ok) throw new Error(res.error);
      this._enterGame(res.state);
      this.toast(`Connected to Meridian Grid — ${config.playerName} online.`);
    } catch (err) {
      this.toast(err.message, true);
    } finally {
      this.busy = false;
    }
  }

  async continueAutosave() {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw || !this.engineReady) return;
    this.busy = true;
    try {
      const res = await this.engine.load(JSON.parse(raw));
      if (!res.ok) throw new Error(res.error);
      this._enterGame(res.state);
      this.toast(`Restored replay save at ${res.state.date}.`);
    } catch (err) {
      this.toast(`Autosave invalid: ${err.message}`, true);
    } finally {
      this.busy = false;
    }
  }

  _enterGame(state) {
    this.state = state;
    this.staticData = {
      map: state.map,
      techTree: state.techTree,
      upgrades: state.upgrades,
      opCatalog: state.opCatalog,
      taxLevels: state.taxLevels,
      standingOrders: state.standingOrders,
    };
    document.getElementById("start-screen").hidden = true;
    document.getElementById("game-screen").hidden = false;

    this._ensureCityView();
    this.cityView.resize();
    this.cityView.initMap(state.map, state);

    const firstOwn = state.districts.find((d) => d.owner === 0) || state.districts[0];
    this.selectDistrict(firstOwn.id, true, true);
    this.renderAll();
  }

  selectDistrict(districtId, focusCamera = false, blendCenter = false) {
    this.selectedDistrictId = districtId;
    if (this.cityView) {
      this.cityView.setSelected(districtId);
      if (focusCamera) this.cityView.focusDistrict(districtId, blendCenter);
    }
    this.activeTab = "ward";
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.tab === "ward"));
    this.renderTerminal();
  }

  async send(cmd, successMsg = null) {
    if (this.busy) return null;
    this.busy = true;
    try {
      const res = await this.engine.command(cmd);
      if (!res.ok) {
        this.toast(res.error || "Action failed", true);
        return null;
      }
      this.state = res.state;
      this.cityView.updateState(this.state);
      this.renderAll();
      if (successMsg) this.toast(successMsg);
      return res;
    } catch (err) {
      this.toast(err.message, true);
      return null;
    } finally {
      this.busy = false;
    }
  }

  async endTurn() {
    if (this.busy || !this.state || this.state.outcome) return;
    audio.playTurn();
    const res = await this.send({ type: "end_turn" });
    if (!res) return;

    // Autosave replay silently
    this.engine.save().then((s) => {
      if (s?.ok && s.save) {
        try {
          localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(s.save));
        } catch {
          // ignore quota
        }
      }
    });

    // Update audio tension based on hostilities / orbital launch
    const p = this.state.syndicates[0];
    const anyLaunch = this.state.syndicates.some((s) => s.ascentLaunchedTurn !== null);
    const anyHostile = this.state.syndicates.some((s) => !s.isPlayer && s.alive && s.hostile);
    audio.setTension(anyLaunch ? 2 : anyHostile ? 1 : 0);

    // Pop encrypted dossier automatically if one arrived
    if (this.state.pendingDossier && !this.state.outcome) {
      this.openDossierModal(this.state.pendingDossier);
    }
    if (this.state.outcome) {
      this.openVictoryModal(this.state.outcome);
    }
  }

  async exportSave() {
    const res = await this.engine.save();
    if (!res?.ok) return;
    const text = JSON.stringify(res.save);
    try {
      await navigator.clipboard.writeText(text);
      this.toast("Deterministic replay save copied to clipboard.");
    } catch {
      this.toast("Autosave updated in browser storage.");
    }
  }

  renderAll() {
    if (!this.state) return;
    this.renderHUD();
    this.renderAlerts();
    this.renderTransmission();
    this.renderTerminal();
  }

  renderHUD() {
    const p = this.state.syndicates[0];
    document.getElementById("hud-dot").style.background = p.colour;
    document.getElementById("hud-dot").style.boxShadow = `0 0 12px ${p.colour}`;
    document.getElementById("hud-syn").textContent = p.name;
    document.getElementById("hud-regime").textContent = `${p.regime} · ${p.eraName} Era`;
    document.getElementById("hud-date").textContent = this.state.date;
    document.getElementById("hud-turn").textContent = `TURN ${this.state.turn} / ${this.state.maxTurns}`;

    document.getElementById("m-credits").textContent = Math.round(p.credits);
    const deltaEl = document.getElementById("m-credits-net");
    const net = Math.round(p.netCredits);
    deltaEl.textContent = `${net >= 0 ? "+" : ""}${net}/t`;
    deltaEl.classList.toggle("is-neg", net < 0);

    document.getElementById("m-research").textContent = `+${p.researchOutput.toFixed(0)}`;
    document.getElementById("m-signal").textContent = Math.round(p.signal);
    document.getElementById("m-ops").textContent = `${p.opsMax - p.opsUsed}/${p.opsMax}`;
    document.getElementById("m-wards").textContent = `${p.districtCount}/${this.state.districts.length}`;
    document.getElementById("m-oracle").textContent = `${Math.round((p.oracle || 0) * 100)}%`;
    document.getElementById("m-climate").textContent = `+${this.state.climate.temperature.toFixed(2)}°C`;

    const dockRes = document.getElementById("dock-research");
    if (p.researchName) {
      const rem = Math.max(0, p.researchCost - p.researchProgress);
      const turns = p.researchOutput > 0 ? Math.ceil(rem / p.researchOutput) : "∞";
      dockRes.innerHTML = `R&amp;D: <strong style="color:var(--cyan)">${esc(p.researchName)}</strong> · ${turns}t`;
    } else {
      dockRes.textContent = "All R&D Complete";
    }
  }

  renderAlerts() {
    const strip = document.getElementById("alert-strip");
    const alerts = [];
    const p = this.state.syndicates[0];
    if (this.state.turn < 3 && !this.state.pendingDossier) {
      const msg = p.opsUsed === 0
        ? "OBJECTIVE: Click any amber-bracketed neighbouring sector to dispatch your 4-Agent Squad, or click your cyan HQ to set Taxes & Builds."
        : "Strike launched! Hit NEXT QUARTER (Enter) to advance Meridian, receive Encrypted Dossiers, and race for 65% control or the Orbital Spire.";
      alerts.push(`<div class="alert-pill" style="border-color:var(--cyan);font-size:11.5px;"><span>🎯 ${msg}</span></div>`);
    }
    if (this.state.pendingDossier) {
      alerts.push(`
        <div class="alert-pill">
          <span>🔒 Encrypted Dossier: <strong>${esc(this.state.pendingDossier.title)}</strong></span>
          <button class="btn btn--amber btn--sm" id="btn-open-dossier">OPEN</button>
        </div>`);
    }
    const launching = this.state.syndicates.filter((s) => s.alive && s.ascentLaunchedTurn !== null);
    for (const s of launching) {
      alerts.push(`
        <div class="alert-pill" style="border-color:${s.colour}">
          <span>🚀 <strong>${esc(s.name)}</strong> Orbital Ascent: ${s.ascentTurnsLeft} turns to lock!</span>
        </div>`);
    }
    strip.innerHTML = alerts.join("");
    const openBtn = document.getElementById("btn-open-dossier");
    if (openBtn) openBtn.addEventListener("click", () => this.openDossierModal(this.state.pendingDossier));
  }

  renderTransmission() {
    const box = document.getElementById("transmission-box");
    const list = this.state.transmissions || [];
    if (!list.length) {
      box.hidden = true;
      return;
    }
    const latest = list[list.length - 1];
    box.hidden = false;
    box.style.borderLeftColor = latest.colour;
    box.innerHTML = `
      <div class="transmission-box__who" style="color:${latest.colour}">
        ${esc(latest.syndicateName)} · ${esc(latest.directorName)} (${latest.date})
      </div>
      <div>"${esc(latest.text)}"</div>`;
  }

  renderTerminal() {
    const body = document.getElementById("terminal-body");
    if (!this.state) return;
    if (this.activeTab === "ward") this._renderWardTab(body);
    else if (this.activeTab === "rd") this._renderRDTab(body);
    else if (this.activeTab === "board") this._renderBoardTab(body);
    else if (this.activeTab === "rivals") this._renderRivalsTab(body);
    else if (this.activeTab === "wire") this._renderWireTab(body);
  }

  _renderWardTab(el) {
    const d = this.state.districts.find((x) => x.id === this.selectedDistrictId) || this.state.districts[0];
    const p = this.state.syndicates[0];
    const owner = d.owner >= 0 ? this.state.syndicates[d.owner] : null;
    const isOwn = d.owner === 0;

    let html = `
      <h2 class="sec-title">${esc(d.name)}</h2>
      <div class="sec-sub">
        ${esc(d.archetypeName)} ·
        <span style="color:${owner ? owner.colour : "#94a3b8"}">${owner ? esc(owner.name) : "Independent Civic Ward"}</span>
        ${d.blackoutTurns > 0 ? `<span class="pill pill--red">⚡ BLACKOUT ${d.blackoutTurns}t</span>` : ""}
        ${d.occupiedTurns > 0 ? `<span class="pill pill--amber">OCCUPIED ${d.occupiedTurns}t</span>` : ""}
      </div>

      <div class="stat-grid">
        <div class="stat-box"><div class="stat-box__k">Credits</div><div class="stat-box__v">+${d.credits}</div></div>
        <div class="stat-box"><div class="stat-box__k">Production</div><div class="stat-box__v">+${d.production}</div></div>
        <div class="stat-box"><div class="stat-box__k">R&amp;D</div><div class="stat-box__v">+${d.research}</div></div>
        <div class="stat-box"><div class="stat-box__k">Persuasion</div><div class="stat-box__v">+${d.persuasion}</div></div>
        <div class="stat-box"><div class="stat-box__k">Stability</div><div class="stat-box__v" style="color:${d.stability < 0 ? "var(--crimson)" : d.stability < 2.5 ? "var(--amber)" : "var(--emerald)"}">${d.stability.toFixed(1)}</div></div>
        <div class="stat-box"><div class="stat-box__k">Security</div><div class="stat-box__v">${d.garrison} <span style="font-size:10px;color:var(--muted)">(${d.defence})</span></div></div>
      </div>

      <div class="stat-grid" style="grid-template-columns:1fr 1fr">
        <div class="stat-box"><div class="stat-box__k">Smog Index</div><div class="stat-box__v" style="color:${d.smog > 2.5 ? "var(--amber)" : "#cbd5e1"}">${d.smog.toFixed(2)}</div></div>
        <div class="stat-box"><div class="stat-box__k">Bio-Outbreak R₀</div><div class="stat-box__v" style="color:${d.r0 > 1.05 ? "var(--crimson)" : "var(--emerald)"}">${d.r0.toFixed(2)}</div></div>
      </div>
    `;

    if (isOwn) {
      // Tax Slider
      html += `<div class="subhead">District Tax / Extraction</div><div class="tax-row">`;
      for (const tx of this.staticData.taxLevels) {
        html += `<button class="tax-btn ${d.taxLevel === tx.level ? "is-active" : ""}" data-tax="${tx.level}">${tx.name}</button>`;
      }
      html += `</div>`;

      // Standing Order (anti-click-fatigue)
      html += `
        <div class="subhead">Standing Governor Order</div>
        <select id="sel-standing" style="width:100%;background:#0f172a;color:#f8fafc;border:1px solid var(--border);padding:6px;border-radius:4px;font-family:var(--font-mono);font-size:11px;">
          <option value="none" ${d.standingOrder === "none" ? "selected" : ""}>Manual / Balanced Auto</option>
          <option value="security" ${d.standingOrder === "security" ? "selected" : ""}>Maintain Security Garrison (auto-train)</option>
          <option value="credits" ${d.standingOrder === "credits" ? "selected" : ""}>Prioritise Credits &amp; Clearinghouses</option>
          <option value="research" ${d.standingOrder === "research" ? "selected" : ""}>Prioritise R&amp;D &amp; Neural Hubs</option>
          <option value="clean" ${d.standingOrder === "clean" ? "selected" : ""}>Auto-Abate Smog &amp; Outbreaks</option>
        </select>
      `;

      // Active Build & Rush
      html += `<div class="subhead">Skyline Construction</div>`;
      if (d.build) {
        const pct = Math.min(100, Math.round((d.prodStore / Math.max(d.buildCost, 1)) * 100));
        const rem = Math.max(0, d.buildCost - d.prodStore);
        const rushCost = Math.round(rem * (d.build.includes("core") || d.build.includes("thruster") || d.build.includes("vault") ? 2.6 : 1.8));
        html += `
          <div class="card-item">
            <div class="card-item__top"><span>${esc(d.buildName)}</span><span class="pill">${pct}%</span></div>
            <div class="odds-bar"><div class="odds-bar__fill" style="width:${pct}%"></div></div>
            <div style="display:flex;gap:6px;margin-top:6px;">
              <button class="btn btn--amber btn--sm" id="btn-rush-cred" ${p.credits < rushCost ? "disabled" : ""}>BUY NOW (${rushCost} CR)</button>
              <button class="btn btn--sm" id="btn-rush-sig" ${p.signal < 5 ? "disabled" : ""}>SIGNAL RUSH</button>
            </div>
          </div>`;
      }

      // Queueable upgrades
      const availUps = this.staticData.upgrades.filter((u) => {
        if (u.requires && !p.knownTechs.includes(u.requires)) return false;
        if (u.kind === "building" && d.buildings.includes(u.key)) return false;
        if (u.kind === "project") {
          if (p.ascentParts.includes(u.key)) return false;
          if (d.archetype !== "orbital" && !d.buildings.includes("orbital_pad")) return false;
        }
        return true;
      });
      for (const u of availUps) {
        const turns = d.production > 0 ? Math.ceil(u.cost / d.production) : "∞";
        html += `
          <div class="card-item">
            <div class="card-item__top">
              <span>${esc(u.name)}</span>
              <button class="btn btn--sm ${d.build === u.key ? "btn--primary" : ""}" data-build="${u.key}">${d.build === u.key ? "ACTIVE" : `BUILD (${turns}t)`}</button>
            </div>
            <div class="card-item__desc">${esc(u.description)}</div>
          </div>`;
      }

      // Counter-Intel op on own district
      const ci = d.ops.counterintel;
      html += `
        <div class="subhead">Security &amp; Counter-Intel</div>
        <div class="card-item">
          <div class="card-item__top">
            <span>Counter-Intel Sweep</span>
            <button class="btn btn--primary btn--sm" data-op="counterintel" ${p.opsUsed >= p.opsMax || p.credits < ci.cost ? "disabled" : ""}>RUN (${ci.cost} CR)</button>
          </div>
          <div class="card-item__desc">Purges 55% foreign Persuasion &amp; hardens ward against enemy strikes for 3 turns. Foreign signal: ${Math.round(d.foreignShare * 100)}%.</div>
        </div>`;

      // Stability decomposition ("why" breakdown)
      if (d.report?.stability) {
        html += `<div class="subhead">Stability Breakdown (Why)</div><div class="explain-list">`;
        for (const [k, v] of Object.entries(d.report.stability)) {
          if (v === 0 && k !== "base") continue;
          html += `<span>${esc(k)}</span><strong>${v > 0 ? "+" : ""}${v}</strong>`;
        }
        html += `</div>`;
      }
    } else {
      // Enemy or Independent Ward -> 4-Agent Covert Ops Dispatch!
      html += `
        <div class="subhead">4-Agent Covert Operations (${p.opsMax - p.opsUsed}/${p.opsMax} Ops Left)</div>
        <p class="card-item__desc">Your Squad Power: <strong style="color:var(--cyan)">${p.squadPower}</strong> vs District Defence: <strong style="color:var(--amber)">${d.defence}</strong></p>
      `;
      for (const opKey of ["takeover", "sabotage", "persuade", "heist"]) {
        const spec = this.staticData.opCatalog[opKey];
        const odds = d.ops[opKey];
        const pct = Math.round(odds.chance * 100);
        const canRun = odds.reachable && p.opsUsed < p.opsMax && p.credits >= odds.cost;
        html += `
          <div class="card-item">
            <div class="card-item__top">
              <span>${esc(spec.name)}</span>
              <span class="pill ${pct >= 60 ? "pill--green" : pct >= 40 ? "pill--amber" : "pill--red"}">${odds.reachable ? `${pct}% ODDS` : "LOCKED"}</span>
            </div>
            <div class="odds-bar"><div class="odds-bar__fill" style="width:${odds.reachable ? pct : 0}%"></div></div>
            <div class="card-item__desc">${odds.reachable ? esc(spec.desc) : esc(odds.reason)}</div>
            <button class="btn ${opKey === "takeover" ? "btn--danger" : "btn--primary"} btn--sm" data-op="${opKey}" ${canRun ? "" : "disabled"}>
              DISPATCH (${odds.cost} CR)
            </button>
          </div>`;
      }
    }

    el.innerHTML = html;

    // Bind interactive ward controls
    el.querySelectorAll("[data-tax]").forEach((btn) =>
      btn.addEventListener("click", () => {
        audio.playClick();
        this.send({ type: "set_tax", districtId: d.id, level: Number(btn.dataset.tax) });
      })
    );
    const standSel = el.querySelector("#sel-standing");
    if (standSel) {
      standSel.addEventListener("change", () => {
        this.send({ type: "set_standing_order", districtId: d.id, order: standSel.value }, "Standing order updated.");
      });
    }
    el.querySelectorAll("[data-build]").forEach((btn) =>
      btn.addEventListener("click", () => {
        audio.playClick();
        this.send({ type: "set_build", districtId: d.id, upgrade: btn.dataset.build });
      })
    );
    const rushCred = el.querySelector("#btn-rush-cred");
    if (rushCred) rushCred.addEventListener("click", () => this.send({ type: "rush_build", districtId: d.id, useSignal: false }, "Construction completed."));
    const rushSig = el.querySelector("#btn-rush-sig");
    if (rushSig) rushSig.addEventListener("click", () => this.send({ type: "rush_build", districtId: d.id, useSignal: true }, "Signal volunteers mobilised."));

    el.querySelectorAll("[data-op]").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const opType = btn.dataset.op;
        const res = await this.send({ type: "op", opType, districtId: d.id });
        if (res?.result) {
          audio.playOp(opType, res.result.success);
          const msg = res.result.success
            ? `${this.staticData.opCatalog[opType].name} SUCCEEDED at ${d.name}!`
            : `${this.staticData.opCatalog[opType].name} repelled at ${d.name}.`;
          this.toast(msg, !res.result.success);
        }
      })
    );
  }

  _renderRDTab(el) {
    const p = this.state.syndicates[0];
    let html = `
      <h2 class="sec-title">R&amp;D Directorate</h2>
      <div class="sec-sub">${p.knownTechs.length} / ${this.staticData.techTree.length} deployed · +${p.researchOutput} R&amp;D/turn</div>
      <button class="btn btn--sm" id="btn-inline-tree" style="margin-bottom:10px;">OPEN FULL 4-ERA TECH TREE</button>
    `;
    if (p.researchKey) {
      const pct = Math.min(100, Math.round((p.researchProgress / Math.max(p.researchCost, 1)) * 100));
      html += `
        <div class="card-item" style="border-color:var(--cyan)">
          <div class="card-item__top"><span>Active: ${esc(p.researchName)}</span><span class="pill">${pct}%</span></div>
          <div class="odds-bar"><div class="odds-bar__fill" style="width:${pct}%"></div></div>
          <div class="card-item__desc">${Math.round(p.researchProgress)} / ${Math.round(p.researchCost)} R&amp;D</div>
        </div>`;
    }
    html += `<div class="subhead">Available Research</div>`;
    for (const t of this.state.availableTechs) {
      const ratePct = Math.round((t.rate - 1) * 100);
      const disc = t.cost < t.baseCost ? ` · Diffusion -${Math.round((1 - t.cost / t.baseCost) * 100)}%` : "";
      html += `
        <div class="card-item">
          <div class="card-item__top">
            <span>${esc(t.name)} <span class="pill">${t.eraName}</span></span>
            <button class="btn btn--sm ${p.researchKey === t.key ? "btn--primary" : ""}" data-tech="${t.key}">
              ${p.researchKey === t.key ? "ACTIVE" : "SELECT"}
            </button>
          </div>
          <div class="card-item__desc">${esc(t.lore)}</div>
          <div class="sec-sub" style="margin:0">Cost ${t.cost} · Doctrine speed ${ratePct >= 0 ? "+" : ""}${ratePct}%${disc}</div>
        </div>`;
    }
    el.innerHTML = html;
    el.querySelector("#btn-inline-tree").addEventListener("click", () => this.openTechTreeModal());
    el.querySelectorAll("[data-tech]").forEach((btn) =>
      btn.addEventListener("click", () => {
        audio.playClick();
        this.send({ type: "set_research", tech: btn.dataset.tech });
      })
    );
  }

  _renderBoardTab(el) {
    const p = this.state.syndicates[0];
    const cl = this.state.climate;
    const steerCost = Math.round(this.state.steerCost);

    let html = `
      <h2 class="sec-title">Board &amp; Doctrine</h2>
      <div class="sec-sub">${esc(p.regime)} (${esc(p.doctrineDesc)})</div>
      <div class="card-item">
        <div class="card-item__top"><span>Executive Decree: ${esc(p.decree.name)}</span></div>
        <div class="card-item__desc">${esc(p.decree.desc)}</div>
        <button class="btn btn--amber btn--sm" id="btn-decree" ${p.decree.cooldown > 0 ? "disabled" : ""}>
          ${p.decree.cooldown > 0 ? `COOLDOWN (${p.decree.cooldown}t)` : "INVOKE DECREE"}
        </button>
      </div>

      <div class="subhead">Steer Doctrine (Cost: ${steerCost} Signal)</div>
    `;
    AXES.forEach((ax, i) => {
      const val = p.doctrine[i];
      html += `
        <div class="card-item" style="padding:7px 9px">
          <div class="card-item__top" style="font-size:11.5px;">
            <button class="btn btn--sm" data-steer="${i}:-1" ${p.signal < steerCost ? "disabled" : ""}>◀ ${ax.neg}</button>
            <span class="pill">${val >= 0 ? "+" : ""}${val.toFixed(2)}</span>
            <button class="btn btn--sm" data-steer="${i}:1" ${p.signal < steerCost ? "disabled" : ""}>${ax.pos} ▶</button>
          </div>
        </div>`;
    });

    html += `
      <div class="subhead">Clearinghouse Credit</div>
      <div class="card-item">
        <div class="explain-list" style="margin-bottom:8px;">
          <span>Debt / Limit</span><strong>${Math.round(p.debt)} / ${Math.round(p.creditLimit)}</strong>
          <span>Interest Rate</span><strong>${p.creditRate}% / turn (${p.interest.toFixed(1)} CR)</strong>
          <span>Gross / Upkeep</span><strong>+${p.grossCredits.toFixed(0)} / -${p.upkeep.toFixed(0)}</strong>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn--sm" id="btn-borrow-100" ${p.debt + 100 > p.creditLimit || p.defaultFreeze > 0 ? "disabled" : ""}>BORROW 100</button>
          <button class="btn btn--sm" id="btn-repay-100" ${p.debt <= 0 || p.credits < 20 ? "disabled" : ""}>REPAY 100</button>
        </div>
      </div>

      <div class="subhead">Shared Climate &amp; Harbour Surge</div>
      <div class="card-item">
        <div class="explain-list">
          <span>Global Warming</span><strong style="color:var(--amber)">+${cl.temperature.toFixed(2)} °C</strong>
          <span>Atmospheric CO₂</span><strong>${cl.co2.toFixed(1)} ppm</strong>
          <span>Sea Level Rise</span><strong>+${Math.round(cl.seaLevel)} mm</strong>
          <span>Waterfront Storm Drag</span><strong style="color:var(--crimson)">-${Math.round(cl.stormDrag * 100)}%</strong>
        </div>
      </div>

      <div class="subhead">Standing Board Policies (${p.policies.length})</div>
      <div class="card-item__desc">${p.policies.length ? p.policies.map((x) => `<span class="pill" style="margin:2px">${esc(x)}</span>`).join("") : "No dossier policies enacted yet."}</div>
    `;
    el.innerHTML = html;

    el.querySelector("#btn-decree").addEventListener("click", () => this.send({ type: "decree" }, `Decree invoked: ${p.decree.name}`));
    el.querySelectorAll("[data-steer]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const [axis, dir] = btn.dataset.steer.split(":").map(Number);
        this.send({ type: "steer", axis, direction: dir }, "Corporate doctrine shifted.");
      })
    );
    el.querySelector("#btn-borrow-100").addEventListener("click", () => this.send({ type: "borrow", amount: 100 }, "Borrowed 100 CR from Clearinghouse."));
    el.querySelector("#btn-repay-100").addEventListener("click", () => this.send({ type: "repay", amount: 100 }, "Repaid clearinghouse debt."));
  }

  _renderRivalsTab(el) {
    let html = `<h2 class="sec-title">Rivals &amp; Intelligence Oracle</h2><div class="sec-sub">Live pure-NumPy bandit AI expectations &amp; treaties</div>`;
    for (const s of this.state.syndicates) {
      const pct = Math.round((s.oracle || 0) * 100);
      html += `
        <div class="card-item" style="border-left:3px solid ${s.colour};opacity:${s.alive ? 1 : 0.45}">
          <div class="card-item__top">
            <span style="color:${s.colour}">${esc(s.name)} ${s.isPlayer ? "(YOU)" : ""}</span>
            <span class="pill">${pct}% ORACLE</span>
          </div>
          <div class="odds-bar"><div class="odds-bar__fill" style="width:${pct}%;background:${s.colour}"></div></div>
          <div class="sec-sub" style="margin:0 0 6px;">
            ${esc(s.regime)} · ${s.districtCount} wards · Score ${Math.round(s.score)} · Ascent ${s.ascentParts.length}/3
          </div>
      `;
      if (!s.isPlayer && s.alive) {
        const aiVals = s.ai?.values
          ? Object.entries(s.ai.values)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([k, v]) => `${k}:${v >= 0 ? "+" : ""}${v.toFixed(2)}`)
              .join(" · ")
          : "";
        html += `
          <div class="card-item__desc">
            <strong>AI Strategy:</strong> ${esc(s.strategyLabel)} (${esc(s.strategyReason)})<br>
            <span style="font-family:var(--font-mono);font-size:10px;">Top bandit values: ${esc(aiVals)}</span><br>
            Relations: <strong>${s.relation}</strong> ${s.tradePact ? '<span class="pill pill--green">TRADE PACT</span>' : ""} ${s.emissionsAccord ? '<span class="pill">ACCORD</span>' : ""}
          </div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn--sm" data-treaty="${s.id}:trade_pact" ${s.tradePact ? "disabled" : ""}>TRADE PACT</button>
            <button class="btn btn--sm" data-treaty="${s.id}:emissions_accord" ${s.emissionsAccord ? "disabled" : ""}>EMISSIONS ACCORD</button>
          </div>`;
      }
      html += `</div>`;
    }
    el.innerHTML = html;
    el.querySelectorAll("[data-treaty]").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const [sid, treatyType] = btn.dataset.treaty.split(":");
        const res = await this.send({ type: "treaty", syndicateId: Number(sid), treatyType });
        if (res?.result?.message) this.toast(res.result.message, !res.result.accepted);
      })
    );
  }

  _renderWireTab(el) {
    const items = [...(this.state.chronicle || [])].reverse();
    el.innerHTML = `
      <h2 class="sec-title">Meridian Wire</h2>
      <div class="sec-sub">Live deterministic chronicle of corporate power</div>
      ${items
        .map(
          (c) => `
          <div class="card-item" style="padding:8px 10px">
            <div class="sec-sub" style="margin:0 0 3px;color:var(--cyan)">${esc(c.date)} · T${c.turn}</div>
            <div style="font-size:12px;line-height:1.4">${esc(c.text)}</div>
          </div>`
        )
        .join("")}
    `;
  }

  openDossierModal(dos) {
    const modal = document.getElementById("modal-content");
    modal.innerHTML = `
      <div class="start__eyebrow">ENCRYPTED BOARD DOSSIER · ${esc(dos.era)} ERA</div>
      <h2 class="sec-title" style="font-size:28px;color:var(--amber)">${esc(dos.title)}</h2>
      <p style="font-size:14px;line-height:1.55;margin:10px 0 8px;">${esc(dos.prompt)}</p>
      <p class="card-item__desc" style="font-style:italic;margin-bottom:16px;">${esc(dos.context)}</p>
      ${dos.choices
        .map(
          (c) => `
          <div class="card-item" style="padding:12px 14px;margin-bottom:10px;">
            <div class="card-item__top">
              <span style="font-size:14px;">${esc(c.label)}</span>
              <span class="pill ${c.affinity >= 0 ? "pill--green" : "pill--amber"}">${c.affinity >= 0 ? "fits doctrine" : "shifts doctrine"}</span>
            </div>
            <div class="card-item__desc" style="margin:6px 0;">
              <strong>Permanent Policy:</strong> ${esc(c.policyName)} — ${esc(c.note)}
            </div>
            <button class="btn btn--primary btn--sm" data-choice="${esc(c.key)}">AUTHORISE DIRECTIVE</button>
          </div>`
        )
        .join("")}
      <div style="text-align:right;margin-top:8px;">
        <button class="btn btn--sm" id="btn-close-modal">DECIDE LATER</button>
      </div>
    `;
    document.getElementById("modal-backdrop").hidden = false;
    modal.querySelectorAll("[data-choice]").forEach((btn) =>
      btn.addEventListener("click", async () => {
        audio.playClick();
        await this.send({ type: "dossier", choice: btn.dataset.choice }, "Directive authorised.");
        this.closeModal();
      })
    );
    modal.querySelector("#btn-close-modal").addEventListener("click", () => this.closeModal());
  }

  openTechTreeModal() {
    if (!this.state || !this.staticData) return;
    const p = this.state.syndicates[0];
    const availKeys = new Set(this.state.availableTechs.map((t) => t.key));
    const eras = ["Grid", "Cyber", "Neuro", "Orbital"];
    const modal = document.getElementById("modal-content");
    modal.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <div>
          <div class="start__eyebrow">R&amp;D ARCHITECTURE</div>
          <h2 class="sec-title">24-Tech Corporate Tree</h2>
        </div>
        <button class="btn btn--sm" id="btn-close-tree">CLOSE</button>
      </div>
      ${eras
        .map((ename, idx) => {
          const items = this.staticData.techTree.filter((t) => t.era === idx);
          return `
            <div class="subhead">Era ${idx + 1}: ${ename}</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              ${items
                .map((t) => {
                  const known = p.knownTechs.includes(t.key);
                  const active = p.researchKey === t.key;
                  const avail = availKeys.has(t.key);
                  return `
                    <div class="card-item" style="border-color:${known ? "var(--emerald)" : active ? "var(--cyan)" : "rgba(148,163,184,0.2)"};opacity:${known || avail || active ? 1 : 0.55}">
                      <div class="card-item__top">
                        <span>${esc(t.name)}</span>
                        ${
                          known
                            ? '<span class="pill pill--green">DONE</span>'
                            : active
                            ? '<span class="pill">ACTIVE</span>'
                            : avail
                            ? `<button class="btn btn--primary btn--sm" data-pick-tech="${t.key}">RESEARCH</button>`
                            : `<span class="pill pill--amber">${t.cost}</span>`
                        }
                      </div>
                      <div class="card-item__desc" style="margin:4px 0 0">${esc(t.lore)}</div>
                    </div>`;
                })
                .join("")}
            </div>`;
        })
        .join("")}
    `;
    document.getElementById("modal-backdrop").hidden = false;
    modal.querySelector("#btn-close-tree").addEventListener("click", () => this.closeModal());
    modal.querySelectorAll("[data-pick-tech]").forEach((btn) =>
      btn.addEventListener("click", async () => {
        await this.send({ type: "set_research", tech: btn.dataset.pickTech }, "Research updated.");
        this.openTechTreeModal();
      })
    );
  }

  openVictoryModal(out) {
    const modal = document.getElementById("modal-content");
    modal.innerHTML = `
      <div class="start__eyebrow">${out.victory ? "MERIDIAN CHARTER SECURED" : "SYNDICATE DEFEATED"}</div>
      <h2 class="sec-title" style="font-size:34px;color:${out.victory ? "var(--cyan)" : "var(--crimson)"}">
        ${out.victory ? "VICTORY" : "LIQUIDATED"} — ${esc(out.kind.toUpperCase())}
      </h2>
      <p style="font-size:15px;line-height:1.6;">${esc(out.summary)}</p>
      <div class="explain-list" style="margin:14px 0;">
        <span>Final Date</span><strong>${this.state.date} (Turn ${this.state.turn})</strong>
        <span>Global Warming</span><strong>+${this.state.climate.temperature.toFixed(2)} °C (${this.state.climate.co2} ppm CO₂)</strong>
        <span>Your Final Score</span><strong>${Math.round(this.state.syndicates[0].score)}</strong>
      </div>
      <div style="display:flex;gap:10px;margin-top:16px;">
        <button class="btn btn--primary" id="btn-new-run">START NEW CAMPAIGN</button>
        <button class="btn" id="btn-inspect-city">INSPECT FINAL CITY</button>
      </div>
    `;
    document.getElementById("modal-backdrop").hidden = false;
    modal.querySelector("#btn-inspect-city").addEventListener("click", () => this.closeModal());
    modal.querySelector("#btn-new-run").addEventListener("click", () => {
      this.closeModal();
      document.getElementById("game-screen").hidden = true;
      document.getElementById("start-screen").hidden = false;
    });
  }

  closeModal() {
    document.getElementById("modal-backdrop").hidden = true;
  }

  toast(msg, isError = false) {
    const host = document.getElementById("toasts");
    const el = document.createElement("div");
    el.className = `toast ${isError ? "toast--err" : ""}`;
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }
}

new App();
