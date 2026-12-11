/**
 * BLACKWIRE — Pure Deterministic Game Mechanics Engine (v2)
 *
 * Designed for crystal-clear turn-by-turn strategy tied 1:1 to our 3D 8x8 New Meridian city.
 * Runs identically in Node.js (for automated 100-game balance tests) and in the browser (0ms startup).
 *
 * Core Loop:
 *  - 24 interactive 3D landmark blocks across 4 zones (Corpo, Midtown, Hab, Harbor/Industrial).
 *  - 3 Resources: Credits (₵), Intel (◈), Heat (0–100%).
 *  - 4 Named Cyber-Agents (VEX, KIRA, ROOK, NYX) with HP, COMBAT/NET/PERSUADE stats & 4 Augments.
 *  - 2 Action Points (Ops) per turn + free movement to any target block.
 *  - Building-specific ops: Takeover/Raid, Persuade Locals, Wiretap, Blackout Sabotage, Siphon,
 *    Safehouse/Fortify, Bribe NMPD, and CyberMed Augmentation/Healing.
 *  - 2 Rival Syndicates (Kinetix Corp & Iron Veil) + Dynamic NMPD Police Heat escalation.
 *  - Win: Control >= 60% of city (15/24 blocks) OR capture all 3 Megacorp HQ Towers.
 *  - Lose: 0 controlled blocks left OR all 4 agents incapacitated without funds to revive.
 */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const FACTIONS = {
  player: { id: "player", name: "BLACKWIRE", color: "#22d3ee", hex: 0x22d3ee },
  rival_a: { id: "rival_a", name: "KINETIX", color: "#f43f5e", hex: 0xf43f5e },
  rival_b: { id: "rival_b", name: "IRON VEIL", color: "#f5b02e", hex: 0xf5b02e },
  neutral: { id: "neutral", name: "NEUTRAL", color: "#64748b", hex: 0x64748b },
};

export const AUGMENTS = [
  { id: "optics", name: "Optics Mk.II", cost: 45, stat: "net", bonus: 2, desc: "+2 NET · Boosts Hacks & Blackouts" },
  { id: "armor", name: "Subdermal Armor", cost: 50, stat: "combat", bonus: 2, desc: "+2 COMBAT · Halves raid injury" },
  { id: "persuader", name: "Neural Persuader", cost: 45, stat: "persuade", bonus: 2, desc: "+2 PERSUADE · -4 Heat on ops" },
  { id: "gauss", name: "Gauss Carbine", cost: 65, stat: "combat", bonus: 3, desc: "+3 COMBAT · Cracks Megacorp HQs" },
];

export const SCENARIOS = {
  freeplay: {
    id: "freeplay",
    kind: "freeplay",
    title: "New Meridian Sandbox",
    subtitle: "Full 24-landmark campaign against Kinetix Corp & Iron Veil.",
    goalShort: "60% CITY · OR 3/3 HQs",
    credits: 135,
    intel: 20,
    heat: 0,
    winPct: 60,
    winHQs: 3,
    goldTurns: 11,
    goldMaxHeat: 55,
  },
  tutorial: {
    id: "tutorial",
    kind: "tutorial",
    title: "Operation: First Wire",
    subtitle: "Guided interactive training mission with step-by-step tactical hints & 3D beacons.",
    goalShort: "CLAIM 5 BLOCKS · OR 1 HQ",
    credits: 210,
    intel: 32,
    heat: 0,
    winBlocks: 5,
    winHQs: 1,
    goldTurns: 6,
    goldMaxHeat: 45,
  },
  blackout_protocol: {
    id: "blackout_protocol",
    kind: "challenge",
    title: "Blackout Protocol",
    badge: "STEALTH RAID",
    subtitle: "Kinetix holds all 3 Megacorp HQs. Use EMP blackouts & seize 2 HQs before Heat spirals.",
    goalShort: "2/3 HQs · KEEP HEAT < 55%",
    goldRule: "GOLD: ≤ 7 Turns & Peak Heat < 45%",
    credits: 165,
    intel: 45,
    heat: 5,
    winHQs: 2,
    maxHeatFail: 65,
    goldTurns: 7,
    goldMaxHeat: 45,
    allHQsTo: "rival_a",
  },
  ghost_grid: {
    id: "ghost_grid",
    kind: "challenge",
    title: "Ghost in the Grid",
    badge: "ZERO CRACKDOWN",
    subtitle: "Flip 45% of New Meridian (11 blocks) without EVER triggering an NMPD Crackdown (70% Heat = instant fail).",
    goalShort: "45% CITY · HEAT < 70% HARD CAP",
    goldRule: "GOLD: ≤ 8 Turns & Peak Heat ≤ 35%",
    credits: 155,
    intel: 28,
    heat: 0,
    winPct: 45,
    maxHeatFail: 70,
    goldTurns: 8,
    goldMaxHeat: 35,
  },
  hostile_takeover: {
    id: "hostile_takeover",
    kind: "challenge",
    title: "Corporate Hostile Takeover",
    badge: "BLITZ ASSAULT",
    subtitle: "Armed with a ₵260 warchest, decapitate all 3 Downtown Megacorp HQ Towers in record turns.",
    goalShort: "SEIZE 3/3 MEGACORP HQs",
    goldRule: "GOLD: ≤ 9 Turns & 0 Agents Downed",
    credits: 260,
    intel: 35,
    heat: 10,
    winHQs: 3,
    goldTurns: 9,
    goldMaxHeat: 75,
    goldZeroDowned: true,
  },
  iron_rain: {
    id: "iron_rain",
    kind: "challenge",
    title: "Iron Rain",
    badge: "HARDCORE",
    subtitle: "Start at 40% Police Heat with entrenched rivals closing in. Break their hegemony and take 55% of the city.",
    goalShort: "55% CITY · SURVIVE RIVAL SIEGE",
    goldRule: "GOLD: ≤ 11 Turns & 0 Agents Downed",
    credits: 185,
    intel: 30,
    heat: 40,
    winPct: 55,
    goldTurns: 11,
    goldMaxHeat: 85,
    goldZeroDowned: true,
    entrenchedRivals: true,
  },
};

/**
 * 24 Canonical Playable Landmarks mapped to exact (col, row) and world (x, z) coordinates
 * in our 8x8 New Meridian 3D Metropolis (coords = [-35, -25, -15, -5, +5, +15, +25, +35]).
 */
export const LANDMARK_SPECS = [
  // CORPO DOWNTOWN (6 blocks — includes the 3 Megacorp HQ Victory Towers!)
  { id: "twin_towers", name: "Twin-Tower Campus", zone: "corpo", type: "megacorp_hq", x: -20, z: -25, sec: 6, cr: 55, intel: 12, isHQ: true, initial: "rival_a", fortified: true },
  { id: "eurocorp_spire", name: "Meridian Spire", zone: "corpo", type: "megacorp_hq", x: -35, z: -35, sec: 5, cr: 45, intel: 10, isHQ: true, initial: "rival_a", fortified: true },
  { id: "kinetix_tower", name: "Kinetix Tower", zone: "corpo", type: "megacorp_hq", x: 5, z: -35, sec: 5, cr: 45, intel: 10, isHQ: true, initial: "rival_b", fortified: true },
  { id: "meridian_exchange", name: "Meridian Office", zone: "corpo", type: "office", x: -5, z: -25, sec: 3, cr: 32, intel: 6, initial: "rival_a" },
  { id: "omnitech_block", name: "Omnitech Plaza", zone: "corpo", type: "office", x: -35, z: -15, sec: 3, cr: 30, intel: 6, initial: "neutral" },
  { id: "corpo_fountain", name: "Corpo Fountain Sq", zone: "corpo", type: "plaza", x: -5, z: -15, sec: 2, cr: 20, intel: 5, initial: "neutral" },

  // MIDTOWN COMMERCIAL (7 blocks)
  { id: "neon_pulse", name: "NEON PULSE Club", zone: "midtown", type: "nightclub", x: -5, z: 5, sec: 2, cr: 36, intel: 4, initial: "neutral" },
  { id: "grand_concourse", name: "Grand Concourse", zone: "midtown", type: "commercial", x: 5, z: -5, sec: 2, cr: 30, intel: 4, initial: "player", safehouse: true },
  { id: "cybermed_clinic", name: "+CYBERMED Clinic", zone: "midtown", type: "clinic", x: 5, z: -15, sec: 2, cr: 18, intel: 6, initial: "neutral" },
  { id: "nmpd_precinct", name: "NMPD Precinct HQ", zone: "midtown", type: "police", x: -5, z: -5, sec: 5, cr: 15, intel: 10, initial: "neutral" },
  { id: "midtown_garage", name: "Midtown Parkade", zone: "midtown", type: "commercial", x: 15, z: -5, sec: 2, cr: 26, intel: 2, initial: "neutral" },
  { id: "terrace_hall", name: "Synth-X Terrace", zone: "midtown", type: "commercial", x: 5, z: 5, sec: 2, cr: 28, intel: 3, initial: "neutral" },
  { id: "synth_strip", name: "East Neon Strip", zone: "midtown", type: "commercial", x: 15, z: 5, sec: 2, cr: 28, intel: 3, initial: "rival_a" },

  // HAB-RESIDENTIAL & PARKS (5 blocks)
  { id: "central_park", name: "Central Civic Park", zone: "hab", type: "park", x: -20, z: 5, sec: 1, cr: 14, intel: 4, initial: "neutral" },
  { id: "hab_alpha", name: "Hab-Tower Alpha", zone: "hab", type: "residential", x: -25, z: -5, sec: 1, cr: 20, intel: 3, initial: "player" },
  { id: "hab_beta", name: "Hab-Tower Beta", zone: "hab", type: "residential", x: -15, z: -5, sec: 2, cr: 22, intel: 3, initial: "neutral" },
  { id: "west_rowhouses", name: "Westside Flats", zone: "hab", type: "residential", x: -25, z: 25, sec: 1, cr: 18, intel: 2, initial: "neutral" },
  { id: "south_park", name: "Southside Park", zone: "hab", type: "park", x: -35, z: 15, sec: 1, cr: 14, intel: 3, initial: "neutral" },

  // INDUSTRIAL & CANAL HARBOR (6 blocks)
  { id: "power_west", name: "Power Sub West", zone: "harbor", type: "power", x: -15, z: 25, sec: 2, cr: 22, intel: 6, initial: "neutral" },
  { id: "radar_hq", name: "Radar Comms HQ", zone: "harbor", type: "radar", x: 5, z: 25, sec: 3, cr: 20, intel: 16, initial: "rival_b" },
  { id: "silo_refinery", name: "Canal Silo Yard", zone: "harbor", type: "industrial", x: 35, z: -25, sec: 3, cr: 34, intel: 4, initial: "rival_b" },
  { id: "power_docks", name: "Harbor Power Plant", zone: "harbor", type: "power", x: 35, z: -5, sec: 3, cr: 26, intel: 6, initial: "rival_b" },
  { id: "pyramid_vault", name: "Pyramid Data Vault", zone: "harbor", type: "radar", x: 35, z: 25, sec: 4, cr: 28, intel: 18, initial: "rival_b" },
  { id: "canal_docks", name: "South Freight Docks", zone: "harbor", type: "industrial", x: 15, z: 25, sec: 2, cr: 30, intel: 5, initial: "neutral" },
];

export class BlackwireGame {
  constructor(seed = 2077, scenarioId = "freeplay") {
    this.scenarioId = SCENARIOS[scenarioId] ? scenarioId : "freeplay";
    this.scenario = SCENARIOS[this.scenarioId];
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.turn = 1;
    this.opsLeft = 2;
    this.maxOps = 2;
    this.augsThisTurn = 0;
    this.credits = this.scenario.credits ?? 135;
    this.intel = this.scenario.intel ?? 20;
    this.heat = this.scenario.heat ?? 0; // 0..100
    this.outcome = null; // null | { status: "victory"|"defeat", reason, turn, score, medal }
    this.metrics = {
      peakHeat: this.heat,
      opsRun: 0,
      opsSucceeded: 0,
      blackoutsTriggered: 0,
      augsInstalled: 0,
      agentsDowned: 0,
    };
    this.log = [
      { turn: 1, tag: "SYS", text: `${this.scenario.title}: ${this.scenario.goalShort}` },
    ];

    this.agents = [
      { id: "vex", name: "VEX", role: "Breacher", hp: 100, maxHp: 100, combat: 3, net: 1, persuade: 2, augments: [] },
      { id: "kira", name: "KIRA", role: "Netrunner", hp: 100, maxHp: 100, combat: 1, net: 3, persuade: 2, augments: [] },
      { id: "rook", name: "ROOK", role: "Enforcer", hp: 100, maxHp: 100, combat: 3, net: 1, persuade: 1, augments: [] },
      { id: "nyx", name: "NYX", role: "Fixer", hp: 100, maxHp: 100, combat: 1, net: 2, persuade: 3, augments: [] },
    ];

    this.blocks = LANDMARK_SPECS.map((s) => {
      let owner = s.initial;
      if (this.scenario.allHQsTo && s.isHQ) owner = this.scenario.allHQsTo;
      if (this.scenario.entrenchedRivals && owner === "neutral") {
        if (s.id === "omnitech_block" || s.id === "midtown_garage") owner = "rival_a";
        if (s.id === "canal_docks" || s.id === "power_west") owner = "rival_b";
      }
      return {
        ...s,
        owner,
        baseSec: s.sec,
        fortified: Boolean(s.fortified),
        safehouse: Boolean(s.safehouse),
        blackoutTurns: 0,
        lockdownTurns: 0,
        capturedTurn: 0,
        recon: owner === "player",
      };
    });

    this.squadBlockId = "grand_concourse";
    this.selectedBlockId = this.scenarioId === "tutorial" ? "grand_concourse" : "neon_pulse";
    this.rivalIntents = {};
    this._computeRivalIntents();
  }

  getBlock(id) {
    return this.blocks.find((b) => b.id === id) || null;
  }

  getNeighbors(blockId, maxDist = 21) {
    const src = this.getBlock(blockId);
    if (!src) return [];
    return this.blocks.filter((b) => b.id !== src.id && Math.hypot(b.x - src.x, b.z - src.z) <= maxDist);
  }

  getSquadStats() {
    let combat = 0;
    let net = 0;
    let persuade = 0;
    let armorCount = 0;
    let persuaderChips = 0;
    let activeAgents = 0;
    for (const a of this.agents) {
      if (a.hp <= 0) continue;
      activeAgents++;
      combat += a.combat;
      net += a.net;
      persuade += a.persuade;
      if (a.augments.includes("armor")) armorCount++;
      if (a.augments.includes("persuader")) persuaderChips++;
    }
    return { combat, net, persuade, armorCount, persuaderChips, activeAgents };
  }

  effectiveSecurity(block) {
    let s = block.baseSec + (block.fortified ? 2 : 0) + (block.safehouse ? 1 : 0);
    if (block.blackoutTurns > 0) s = Math.max(1, s - 2);
    if (block.lockdownTurns > 0) s += 1;
    return s;
  }

  getControlSummary() {
    const counts = { player: 0, rival_a: 0, rival_b: 0, neutral: 0 };
    let playerHQs = 0;
    let totalHQs = 0;
    let crIncome = 25; // Baseline safehouse stipend prevents any softlock
    let intelIncome = 5;
    for (const b of this.blocks) {
      counts[b.owner]++;
      if (b.isHQ) {
        totalHQs++;
        if (b.owner === "player") playerHQs++;
      }
      if (b.owner === "player") {
        const mult = b.lockdownTurns > 0 ? 0.5 : 1.0;
        crIncome += Math.round(b.cr * mult);
        intelIncome += Math.round(b.intel * mult);
      }
    }
    const pct = Math.round((counts.player / this.blocks.length) * 100);
    return { counts, pct, total: this.blocks.length, playerHQs, totalHQs, crIncome, intelIncome };
  }

  getHeatLevel() {
    if (this.heat >= 70) return { key: "crackdown", label: "CRACKDOWN", color: "#f43f5e" };
    if (this.heat >= 40) return { key: "elevated", label: "ELEVATED", color: "#f5b02e" };
    return { key: "low", label: "LOW", color: "#22d3ee" };
  }

  /** Compute exact deterministic odds (18%–95%) rewarding Footholds, Blackouts, Recon & Cyberware */
  computeOdds(block, statKey, extraBonus = 0) {
    const sq = this.getSquadStats();
    if (sq.activeAgents === 0) return 0;
    const sec = this.effectiveSecurity(block);
    const statVal = sq[statKey] || 6;
    const hasAdjacent = this.getNeighbors(block.id, 24).some((n) => n.owner === "player");
    let pct = 50 + (statVal - sec * 2.5) * 5.8 + extraBonus;
    if (block.owner !== "player") pct += hasAdjacent ? 12 : -16;
    if (block.isHQ && !block.recon && block.blackoutTurns === 0) pct -= 16;
    if (block.blackoutTurns > 0) pct += 26;
    if (block.recon) pct += 14;
    if (block.lockdownTurns > 0) pct -= 22;
    return Math.max(18, Math.min(95, Math.round(pct)));
  }

  /** Return the 2–4 clean context-sensitive operations for any clicked 3D building */
  getAvailableOps(blockId) {
    const b = this.getBlock(blockId);
    if (!b) return [];
    const sq = this.getSquadStats();
    const heatReduction = Math.min(8, sq.persuaderChips * 4);
    const ops = [];

    if (b.owner !== "player") {
      // 1. Primary Takeover / Raid
      const isHard = b.zone === "corpo" || b.zone === "harbor" || b.type === "police";
      const stat = isHard ? "combat" : "persuade";
      const cost = b.isHQ ? 90 : 24;
      const intelCost = b.isHQ ? 25 : 0;
      const heat = Math.max(4, (b.isHQ ? 26 : isHard ? 16 : 10) - heatReduction);
      ops.push({
        id: "takeover",
        label: b.isHQ ? "Assault Megacorp HQ" : isHard ? "Tactical Raid" : "Syndicate Takeover",
        stat,
        cost,
        intelCost,
        heat,
        odds: this.computeOdds(b, stat),
        fx: "takeover",
        unit: b.isHQ ? "chopper" : isHard ? "apc" : "spinner",
        unitLabel: b.isHQ ? "BLACK CHOPPER ASSAULT" : isHard ? "ARMORED APC RAID" : "SPINNER SQUAD DROP",
        desc: b.isHQ
          ? `High-security HQ assault (+₵${b.cr}/t, +◈${b.intel}/t · 1 of 3 Victory Towers!).`
          : `Claim block (+₵${b.cr}/t, +◈${b.intel}/t).`,
      });

      // 2. Building-specific specialty operation!
      if (b.type === "power" || b.type === "industrial") {
        ops.push({
          id: "blackout",
          label: "Blackout Sabotage",
          stat: "net",
          cost: 15,
          intelCost: 10,
          heat: Math.max(5, 12 - heatReduction),
          odds: this.computeOdds(b, "net", 10),
          fx: "blackout",
          unit: "drone",
          unitLabel: "EMP DRONE STRIKE",
          desc: "Kill power & drones in nearby blocks (-2 Security for 2 turns!).",
        });
      } else if (b.type === "radar" || b.type === "office" || b.type === "megacorp_hq") {
        ops.push({
          id: "wiretap",
          label: "Wiretap Data Grid",
          stat: "net",
          cost: 10,
          intelCost: 0,
          heat: Math.max(2, 6 - heatReduction),
          odds: this.computeOdds(b, "net", 14),
          fx: "wiretap",
          unit: "cycle",
          unitLabel: "LIGHT CYCLE RUNNER",
          desc: "+28 Intel ◈ · Recon target (+12% takeover odds) & exposes Rival plans.",
        });
      } else if (b.type === "police") {
        ops.push({
          id: "bribe",
          label: "Bribe NMPD Captain",
          stat: "persuade",
          cost: 50,
          intelCost: 0,
          heat: -35,
          odds: 96,
          fx: "persuade",
          unit: "av",
          unitLabel: "EXEC AV COURIER",
          desc: "Drop Police Heat -35% & lift all District Lockdowns immediately.",
        });
      } else if (b.type === "clinic") {
        ops.push({
          id: "heal_squad",
          label: "Emergency Trauma Care",
          stat: "persuade",
          cost: 35,
          intelCost: 0,
          heat: 0,
          odds: 100,
          fx: "persuade",
          unit: "chopper",
          unitLabel: "MEDEVAC CHOPPER",
          desc: "Restore all 4 Agents to 100% HP & revive downed agents.",
        });
      } else if (b.type === "residential" || b.type === "park") {
        ops.push({
          id: "persuade",
          label: "Persuade Locals",
          stat: "persuade",
          cost: 10,
          intelCost: 0,
          heat: -18,
          odds: this.computeOdds(b, "persuade", 18),
          fx: "persuade",
          unit: "spinner",
          unitLabel: "FIXER SPINNER",
          desc: "Drop Heat -18%, gain +₵20 street tribute & recon nearby blocks.",
        });
      } else {
        ops.push({
          id: "siphon",
          label: "Siphon Accounts",
          stat: "net",
          cost: 5,
          intelCost: 0,
          heat: Math.max(3, 8 - heatReduction),
          odds: this.computeOdds(b, "net", 15),
          fx: "wiretap",
          unit: "cycle",
          unitLabel: "LIGHT CYCLE COURIER",
          desc: `Quick cash heist (+₵${Math.round(b.cr * 1.9)}) without claiming.`,
        });
      }
    } else {
      // Owned by Player!
      if (!b.safehouse) {
        ops.push({
          id: "safehouse",
          label: "Establish Safehouse",
          stat: "persuade",
          cost: 55,
          intelCost: 0,
          heat: -10,
          odds: 100,
          fx: "persuade",
          unit: "apc",
          unitLabel: "SAFEHOUSE CONVOY",
          desc: "+1 Defense, heals squad each turn, drops Heat -10%.",
        });
      }
      if (!b.fortified) {
        ops.push({
          id: "fortify",
          label: "Fortify Perimeter",
          stat: "combat",
          cost: 35,
          intelCost: 0,
          heat: 4,
          odds: 100,
          fx: "takeover",
          unit: "drone",
          unitLabel: "SECURITY DRONE WING",
          desc: "+2 Security against Rival raids & NMPD crackdowns.",
        });
      }
      if (b.type === "power" || b.type === "industrial") {
        ops.push({
          id: "blackout",
          label: "Trigger Grid Blackout",
          stat: "net",
          cost: 10,
          intelCost: 10,
          heat: 8,
          odds: 96,
          fx: "blackout",
          unit: "drone",
          unitLabel: "EMP DRONE STRIKE",
          desc: "Cut power in adjacent rival/neutral blocks (-2 Security for 2 turns!).",
        });
      }
      if (b.type === "clinic") {
        ops.push({
          id: "heal_squad",
          label: "CyberMed Patch-Up",
          stat: "persuade",
          cost: 20,
          intelCost: 0,
          heat: 0,
          odds: 100,
          fx: "persuade",
          unit: "chopper",
          unitLabel: "MEDEVAC CHOPPER",
          desc: "Discounted clinic care: restore all 4 Agents to 100% HP.",
        });
      }
      ops.push({
        id: "persuade",
        label: "Cool Down Sector",
        stat: "persuade",
        cost: 10,
        intelCost: 0,
        heat: -20,
        odds: 100,
        fx: "persuade",
        unit: "cycle",
        unitLabel: "LIGHT CYCLE FIXER",
        desc: "Work local contacts: drop Police Heat -20% & clear lockdown.",
      });
    }

    return ops;
  }

  /** Execute a selected operation on a block */
  executeOp(blockId, opId) {
    if (this.outcome) return { ok: false, msg: "Match already concluded." };
    if (this.opsLeft <= 0) return { ok: false, msg: "No Ops left this turn — hit END TURN." };
    const b = this.getBlock(blockId);
    if (!b) return { ok: false, msg: "Invalid district block." };
    const ops = this.getAvailableOps(blockId);
    const op = ops.find((o) => o.id === opId);
    if (!op) return { ok: false, msg: "Operation unavailable here." };
    if (this.credits < op.cost) return { ok: false, msg: `Need ₵${op.cost} Credits.` };
    if (this.intel < (op.intelCost || 0)) return { ok: false, msg: `Need ◈${op.intelCost} Intel.` };
    const sq = this.getSquadStats();
    if (sq.activeAgents === 0 && op.id !== "heal_squad") {
      return { ok: false, msg: "All agents downed — heal at +CYBERMED Clinic first!" };
    }

    const originBlockId = this.squadBlockId;
    this.credits -= op.cost;
    this.intel -= op.intelCost || 0;
    this.opsLeft -= 1;
    this.squadBlockId = b.id;
    this.selectedBlockId = b.id;

    const roll = this.rng() * 100;
    const success = this.scenarioId === "tutorial" && this.turn <= 2 ? true : roll <= op.odds;
    this.heat = Math.max(0, Math.min(100, this.heat + op.heat));
    this.metrics.opsRun += 1;
    if (success) this.metrics.opsSucceeded += 1;
    if (this.heat > this.metrics.peakHeat) this.metrics.peakHeat = this.heat;

    let summary = "";
    const affectedIds = [b.id];

    if (success) {
      if (op.id === "takeover") {
        const prev = FACTIONS[b.owner].name;
        b.owner = "player";
        b.fortified = false;
        b.lockdownTurns = 0;
        b.recon = true;
        b.capturedTurn = this.turn;
        const loot = Math.round(b.cr * 0.8);
        this.credits += loot;
        summary = `Captured ${b.name} from ${prev}! (+₵${loot} loot, +₵${b.cr}/t)`;
      } else if (op.id === "blackout") {
        this.metrics.blackoutsTriggered += 1;
        const nearby = this.getNeighbors(b.id, 26);
        b.blackoutTurns = 2;
        for (const n of nearby) {
          n.blackoutTurns = 2;
          affectedIds.push(n.id);
        }
        summary = `EMP Blackout at ${b.name}! ${affectedIds.length} blocks darkened (-2 Security for 2 turns).`;
      } else if (op.id === "wiretap") {
        this.intel += 28;
        b.recon = true;
        for (const n of this.getNeighbors(b.id, 18)) n.recon = true;
        summary = `Wiretapped ${b.name}: +◈28 Intel & exposed nearby security grids.`;
      } else if (op.id === "siphon") {
        const haul = Math.round(b.cr * 1.9);
        this.credits += haul;
        summary = `Siphoned ₵${haul} from ${b.name} accounts.`;
      } else if (op.id === "persuade") {
        this.credits += 20;
        b.lockdownTurns = 0;
        b.recon = true;
        summary = `Persuaded locals at ${b.name}: Heat cooled to ${this.heat}%, +₵20 tribute.`;
      } else if (op.id === "bribe") {
        for (const blk of this.blocks) blk.lockdownTurns = 0;
        summary = `NMPD bribed — Heat dropped to ${this.heat}%, all lockdowns lifted.`;
      } else if (op.id === "heal_squad") {
        for (const a of this.agents) a.hp = a.maxHp;
        summary = `CyberMed patched up all 4 Agents to 100% HP.`;
      } else if (op.id === "safehouse") {
        b.safehouse = true;
        summary = `Established new Safehouse at ${b.name}.`;
      } else if (op.id === "fortify") {
        b.fortified = true;
        summary = `Fortified ${b.name} (+2 Security).`;
      }
    } else {
      // Failed op: minor squad injury mitigated by Subdermal Armor, +5 extra Heat, recon gained for retry!
      b.recon = true;
      this.heat = Math.min(100, this.heat + 6);
      const dmgBase = 16 + this.effectiveSecurity(b) * 4;
      const dmg = Math.max(6, Math.round(dmgBase * (1 - Math.min(0.6, sq.armorCount * 0.2))));
      const alive = this.agents.filter((a) => a.hp > 0);
      if (alive.length > 0) {
        const victim = alive[Math.floor(this.rng() * alive.length)];
        const wasAlive = victim.hp > 0;
        victim.hp = Math.max(0, victim.hp - dmg);
        if (wasAlive && victim.hp === 0) this.metrics.agentsDowned += 1;
        summary = `${op.label} at ${b.name} repelled! ${victim.name} took -${dmg} HP (security mapped for retry).`;
      } else {
        summary = `${op.label} at ${b.name} failed.`;
      }
      if (this.heat > this.metrics.peakHeat) this.metrics.peakHeat = this.heat;
    }

    this._addLog(success ? "OP" : "WARN", summary);
    this._checkOutcome();
    return { ok: true, success, fx: op.fx, unit: op.unit || "spinner", fromBlockId: originBlockId, toBlockId: b.id, affectedIds, summary };
  }

  /** Install a Cyber-Augment on one of the 4 Agents (1 surgery/turn, or 2/turn if you control +CYBERMED!) */
  installAugment(agentId, augId) {
    if (this.outcome) return { ok: false, msg: "Match ended." };
    const ownsClinic = this.getBlock("cybermed_clinic")?.owner === "player";
    const maxAugs = ownsClinic ? 2 : 1;
    if (this.augsThisTurn >= maxAugs) {
      return { ok: false, msg: ownsClinic ? "Clinic limit reached (2/turn)." : "1 Cyber-Augment per turn (capture +CYBERMED for 2/turn)." };
    }
    const agent = this.agents.find((a) => a.id === agentId);
    const aug = AUGMENTS.find((x) => x.id === augId);
    if (!agent || !aug) return { ok: false, msg: "Invalid agent or augment." };
    if (agent.augments.includes(augId)) return { ok: false, msg: "Already installed." };
    const price = ownsClinic ? Math.round(aug.cost * 0.8) : aug.cost;
    if (this.credits < price) return { ok: false, msg: `Need ₵${price} Credits.` };

    this.credits -= price;
    this.augsThisTurn += 1;
    this.metrics.augsInstalled += 1;
    agent.augments.push(augId);
    agent[aug.stat] += aug.bonus;
    agent.hp = Math.min(agent.maxHp, agent.hp + 20);
    const msg = `Installed ${aug.name} on ${agent.name} (+${aug.bonus} ${aug.stat.toUpperCase()}).`;
    this._addLog("AUG", msg);
    return { ok: true, msg };
  }

  /** Quick heal/revive button for a downed/injured agent */
  healAgent(agentId) {
    const agent = this.agents.find((a) => a.id === agentId);
    if (!agent || agent.hp >= agent.maxHp) return { ok: false, msg: "Agent already healthy." };
    const price = agent.hp === 0 ? 40 : 20;
    if (this.credits < price) return { ok: false, msg: `Need ₵${price} Credits.` };
    this.credits -= price;
    agent.hp = agent.maxHp;
    const msg = `CyberMed restored ${agent.name} to 100% HP (-₵${price}).`;
    this._addLog("MED", msg);
    return { ok: true, msg };
  }

  _computeRivalIntents() {
    this.rivalIntents = {};
    const claimedTargets = new Set();
    for (const rivalId of ["rival_a", "rival_b"]) {
      const owned = this.blocks.filter((b) => b.owner === rivalId);
      if (owned.length === 0) continue;
      const candidates = [];
      for (const ob of owned) {
        for (const n of this.getNeighbors(ob.id, 24)) {
          if (n.owner !== rivalId && n.type !== "police" && !claimedTargets.has(n.id)) {
            // Early-game grace: on Turns 1-2, rivals prioritize neutral turf over freshly player-captured blocks
            const earlyNeutralBoost = this.turn <= 2 && n.owner === "neutral" ? 36 : n.owner === "neutral" ? 12 : 0;
            const freshPenalty = n.owner === "player" && n.capturedTurn === this.turn ? -28 : 0;
            const score = n.cr + n.intel * 1.3 + (n.isHQ ? 28 : 0) - this.effectiveSecurity(n) * 7 + earlyNeutralBoost + freshPenalty;
            candidates.push({ block: n, score });
          }
        }
      }
      if (candidates.length > 0) {
        candidates.sort((a, b) => b.score - a.score);
        this.rivalIntents[rivalId] = candidates[0].block.id;
        claimedTargets.add(candidates[0].block.id);
      }
    }
  }

  /** Resolve Turn: Payouts, Squad Healing, Rival Syndicate AI Moves, NMPD Heat Crackdowns */
  endTurn() {
    if (this.outcome) return { ok: false, events: [] };
    const events = [];

    // 1. Collect Player Income
    const ctrl = this.getControlSummary();
    this.credits += ctrl.crIncome;
    this.intel += ctrl.intelIncome;

    // 2. Passive Squad Healing & Status Decay
    const squadBlock = this.getBlock(this.squadBlockId);
    const nearSafe = squadBlock?.owner === "player" && (squadBlock.safehouse || squadBlock.type === "clinic");
    for (const a of this.agents) {
      if (a.hp > 0 && a.hp < a.maxHp) {
        a.hp = Math.min(a.maxHp, a.hp + (nearSafe ? 25 : 10));
      }
    }
    for (const b of this.blocks) {
      if (b.blackoutTurns > 0) b.blackoutTurns--;
      if (b.lockdownTurns > 0) b.lockdownTurns--;
    }

    // 3. Rival Syndicate AI Turns (calmer during Tutorial early turns; 1 move/rival + Counter-Surge every 3rd turn)
    const rivalOrder = this.scenarioId === "tutorial" && this.turn <= 2 ? ["rival_a"] : ["rival_a", "rival_b"];
    if (this.scenarioId !== "tutorial" && this.turn >= 4 && this.turn % 3 === 0) {
      const strong = ctrl.counts.rival_a >= ctrl.counts.rival_b ? "rival_a" : "rival_b";
      rivalOrder.push(strong);
    }
    for (const rivalId of rivalOrder) {
      if (rivalOrder.indexOf(rivalId) !== rivalOrder.lastIndexOf(rivalId)) this._computeRivalIntents();
      const targetId = this.rivalIntents[rivalId];
      const target = this.getBlock(targetId);
      const rName = FACTIONS[rivalId].name;
      if (!target) continue;

      // Rivals expand aggressively into neutral blocks and strike back hard at unfortified player HQs!
      const defense = this.effectiveSecurity(target);
      const hqBonus = target.isHQ && target.owner === "player" && !target.fortified ? 0.28 : 0;
      const attackChance = target.owner === "neutral" ? 0.84 : Math.max(0.28, 0.72 - defense * 0.09 + hqBonus);
      if (this.rng() < attackChance) {
        const wasPlayer = target.owner === "player";
        target.owner = rivalId;
        target.safehouse = false;
        target.fortified = false;
        const msg = wasPlayer
          ? `${rName} seized ${target.name} from your syndicate!`
          : `${rName} expanded into ${target.name}.`;
        this._addLog(wasPlayer ? "ALERT" : "RIVAL", msg);
        const rivalBase = this.blocks.find((x) => x.owner === rivalId && x.id !== target.id);
        events.push({
          type: "rival_capture",
          fromBlockId: rivalBase ? rivalBase.id : target.id,
          blockId: target.id,
          faction: rivalId,
          unit: rivalId === "rival_a" ? "av" : "chopper",
          msg,
        });
      } else if (target.owner === "player") {
        const msg = `Defense held! ${rName} raid on ${target.name} was repelled.`;
        this._addLog("DEF", msg);
        events.push({ type: "rival_repelled", blockId: target.id, faction: rivalId, unit: "cycle", msg });
      }
    }

    // 4. NMPD Police Heat Response
    if (this.heat >= 70) {
      const playerBlocks = this.blocks.filter((b) => b.owner === "player" && !b.lockdownTurns);
      if (playerBlocks.length > 0) {
        const hit = playerBlocks[Math.floor(this.rng() * playerBlocks.length)];
        hit.lockdownTurns = 2;
        const msg = `Police locked down ${hit.name} (-50% income, +1 Sec for 2 turns)!`;
        this._addLog("NMPD", msg);
        events.push({ type: "lockdown", fromBlockId: "nmpd_precinct", blockId: hit.id, unit: "apc", msg });
      }
    }
    // Natural slight Heat decay each turn (-5)
    this.heat = Math.max(0, this.heat - 5);

    // 4b. Dynamic Cyberpunk City Wire Events arriving on Turns 3, 6, 9, 12...
    if ((this.turn + 1) % 3 === 0) {
      const cityEvents = [
        () => {
          this.credits += 40;
          const m = "Midtown Night-Market Boom: street tax bonus +₵40!";
          this._addLog("WIRE", m);
          return m;
        },
        () => {
          this.intel += 20;
          const m = "Intercepted Corpo Burst: decrypted +◈20 Intel from downtown sky-conduits!";
          this._addLog("WIRE", m);
          return m;
        },
        () => {
          this.heat = Math.max(0, this.heat - 10);
          this.credits += 25;
          const m = "Canal Smuggler Tribute: +₵25 Credits & NMPD distracted (-10% Heat).";
          this._addLog("WIRE", m);
          return m;
        },
      ];
      const pick = cityEvents[(Math.floor(this.turn / 3) + this.seed) % cityEvents.length];
      const evMsg = pick();
      events.push({ type: "city_event", msg: evMsg });
    }

    // 5. Advance Turn & Recompute Rival Intents
    this.turn += 1;
    this.opsLeft = this.maxOps;
    this.augsThisTurn = 0;
    this._computeRivalIntents();
    this._checkOutcome();

    return { ok: true, turn: this.turn, income: { cr: ctrl.crIncome, intel: ctrl.intelIncome }, events };
  }

  _computeMedalAndScore(ctrl) {
    const sc = this.scenario || SCENARIOS.freeplay;
    const turnScore = Math.max(100, (18 - this.turn) * 140);
    const stealthBonus = Math.max(0, (100 - this.metrics.peakHeat) * 8);
    const intactBonus = this.metrics.agentsDowned === 0 ? 350 : Math.max(0, 200 - this.metrics.agentsDowned * 100);
    const econBonus = Math.min(400, Math.round(this.credits * 0.8));
    const score = Math.round(turnScore + stealthBonus + intactBonus + econBonus + ctrl.playerHQs * 150);

    const meetsGold =
      this.turn <= (sc.goldTurns || 10) &&
      this.metrics.peakHeat <= (sc.goldMaxHeat ?? 60) &&
      (!sc.goldZeroDowned || this.metrics.agentsDowned === 0);
    const meetsS = meetsGold && this.turn <= Math.max(4, (sc.goldTurns || 10) - 2) && this.metrics.agentsDowned === 0;
    const meetsSilver = this.turn <= (sc.goldTurns || 10) + 3;
    const medal = meetsS ? "S-RANK" : meetsGold ? "GOLD" : meetsSilver ? "SILVER" : "BRONZE";
    return { score, medal };
  }

  _checkOutcome() {
    if (this.outcome) return;
    const ctrl = this.getControlSummary();
    const sc = this.scenario || SCENARIOS.freeplay;

    // Scenario hard Heat-limit failure (e.g. Ghost in the Grid / Blackout Protocol)
    if (sc.maxHeatFail && this.heat >= sc.maxHeatFail) {
      this.outcome = {
        status: "defeat",
        reason: `COVER BLOWN — Police Heat hit ${this.heat}% (Mission limit: ${sc.maxHeatFail}%).`,
        turn: this.turn,
      };
      this._addLog("LOSS", this.outcome.reason);
      return;
    }

    if (sc.winHQs && ctrl.playerHQs >= sc.winHQs) {
      const { score, medal } = this._computeMedalAndScore(ctrl);
      this.outcome = {
        status: "victory",
        reason:
          sc.id === "tutorial"
            ? "TRAINING COMPLETE — You seized a Megacorp HQ and mastered BLACKWIRE!"
            : `MEGACORP DECAPITATION — ${ctrl.playerHQs}/${sc.winHQs} HQ Towers fly the BLACKWIRE banner!`,
        turn: this.turn,
        score,
        medal,
      };
      this._addLog("WIN", this.outcome.reason);
      return;
    }
    if ((sc.winPct && ctrl.pct >= sc.winPct) || (sc.winBlocks && ctrl.counts.player >= sc.winBlocks)) {
      const { score, medal } = this._computeMedalAndScore(ctrl);
      this.outcome = {
        status: "victory",
        reason:
          sc.id === "tutorial"
            ? `DIRECTOR CERTIFIED — You expanded to ${ctrl.counts.player} blocks across New Meridian!`
            : `CITY DOMINION — BLACKWIRE controls ${ctrl.pct}% of New Meridian!`,
        turn: this.turn,
        score,
        medal,
      };
      this._addLog("WIN", this.outcome.reason);
      return;
    }
    if (ctrl.counts.rival_a >= 11 || ctrl.counts.rival_b >= 11) {
      const winner = ctrl.counts.rival_a >= 11 ? FACTIONS.rival_a.name : FACTIONS.rival_b.name;
      this.outcome = { status: "defeat", reason: `RIVAL HEGEMONY — ${winner} seized control of New Meridian before you could stop them.`, turn: this.turn };
      this._addLog("LOSS", this.outcome.reason);
      return;
    }
    if (ctrl.counts.player === 0) {
      this.outcome = { status: "defeat", reason: "SYNDICATE WIPED OUT — You lost your last foothold in New Meridian.", turn: this.turn };
      this._addLog("LOSS", this.outcome.reason);
      return;
    }
    const sq = this.getSquadStats();
    if (sq.activeAgents === 0 && this.credits < 35 && ctrl.crIncome < 35) {
      this.outcome = { status: "defeat", reason: "SQUAD FLATLINED — No funds left to revive your agents.", turn: this.turn };
      this._addLog("LOSS", this.outcome.reason);
    }
  }

  _addLog(tag, text) {
    this.log.unshift({ turn: this.turn, tag, text });
    if (this.log.length > 24) this.log.length = 24;
  }

  /** Serialize full campaign state for instant localStorage auto-save */
  serialize() {
    return {
      version: 2,
      scenarioId: this.scenarioId,
      seed: this.seed,
      turn: this.turn,
      opsLeft: this.opsLeft,
      augsThisTurn: this.augsThisTurn,
      credits: this.credits,
      intel: this.intel,
      heat: this.heat,
      outcome: this.outcome,
      metrics: this.metrics,
      squadBlockId: this.squadBlockId,
      selectedBlockId: this.selectedBlockId,
      agents: this.agents,
      blocks: this.blocks.map((b) => ({
        id: b.id,
        owner: b.owner,
        fortified: b.fortified,
        safehouse: b.safehouse,
        blackoutTurns: b.blackoutTurns,
        lockdownTurns: b.lockdownTurns,
        capturedTurn: b.capturedTurn,
        recon: b.recon,
      })),
      log: this.log,
    };
  }

  static fromSave(data) {
    if (!data || typeof data !== "object" || data.version !== 2 || !Array.isArray(data.blocks)) return null;
    const g = new BlackwireGame(data.seed || 2077, data.scenarioId || "freeplay");
    g.turn = Number.isFinite(data.turn) && data.turn >= 1 ? data.turn : 1;
    g.opsLeft = Number.isFinite(data.opsLeft) ? data.opsLeft : 2;
    g.augsThisTurn = Number.isFinite(data.augsThisTurn) ? data.augsThisTurn : 0;
    g.credits = Number.isFinite(data.credits) ? data.credits : 135;
    g.intel = Number.isFinite(data.intel) ? data.intel : 20;
    g.heat = Number.isFinite(data.heat) ? Math.max(0, Math.min(100, data.heat)) : 0;
    g.outcome = data.outcome && typeof data.outcome === "object" ? data.outcome : null;
    if (data.metrics && typeof data.metrics === "object") g.metrics = { ...g.metrics, ...data.metrics };
    g.squadBlockId = g.getBlock(data.squadBlockId) ? data.squadBlockId : "grand_concourse";
    g.selectedBlockId = g.getBlock(data.selectedBlockId) ? data.selectedBlockId : "neon_pulse";
    if (
      Array.isArray(data.agents) &&
      data.agents.length === 4 &&
      data.agents.every((a) => a && typeof a.id === "string" && typeof a.name === "string" && Number.isFinite(a.hp))
    ) {
      g.agents = data.agents.map((a, idx) => ({
        ...g.agents[idx],
        ...a,
        augments: Array.isArray(a.augments) ? a.augments : [],
      }));
    }
    if (Array.isArray(data.log) && data.log.length > 0) g.log = data.log;
    const validOwners = new Set(["player", "rival_a", "rival_b", "neutral"]);
    for (const saved of data.blocks) {
      if (!saved || typeof saved.id !== "string") continue;
      const b = g.getBlock(saved.id);
      if (!b) continue;
      if (validOwners.has(saved.owner)) b.owner = saved.owner;
      if (typeof saved.fortified === "boolean") b.fortified = saved.fortified;
      if (typeof saved.safehouse === "boolean") b.safehouse = saved.safehouse;
      if (Number.isFinite(saved.blackoutTurns)) b.blackoutTurns = saved.blackoutTurns;
      if (Number.isFinite(saved.lockdownTurns)) b.lockdownTurns = saved.lockdownTurns;
      if (Number.isFinite(saved.capturedTurn)) b.capturedTurn = saved.capturedTurn;
      if (typeof saved.recon === "boolean") b.recon = saved.recon;
    }
    // Re-seed PRNG deterministically forward by turn so saves never repeat identical rolls
    g.rng = mulberry32((g.seed + g.turn * 7919) >>> 0);
    g._computeRivalIntents();
    return g;
  }

  getSnapshot() {
    const ctrl = this.getControlSummary();
    const ownsClinic = this.getBlock("cybermed_clinic")?.owner === "player";
    const maxAugsPerTurn = ownsClinic ? 2 : 1;
    const augsLeft = Math.max(0, maxAugsPerTurn - this.augsThisTurn);
    return {
      scenarioId: this.scenarioId,
      scenario: this.scenario,
      seed: this.seed,
      turn: this.turn,
      opsLeft: this.opsLeft,
      maxOps: this.maxOps,
      augsThisTurn: this.augsThisTurn,
      maxAugsPerTurn,
      augsLeft,
      credits: this.credits,
      intel: this.intel,
      heat: this.heat,
      heatLevel: this.getHeatLevel(),
      control: ctrl,
      metrics: { ...this.metrics },
      agents: this.agents,
      squadStats: this.getSquadStats(),
      squadBlockId: this.squadBlockId,
      selectedBlockId: this.selectedBlockId,
      blocks: this.blocks,
      rivalIntents: this.intel >= 15 || this.blocks.some((b) => b.owner === "player" && b.type === "radar") ? this.rivalIntents : {},
      outcome: this.outcome,
      log: this.log.slice(0, 6),
    };
  }
}
