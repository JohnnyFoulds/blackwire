# BLACKWIRE — Product & Feature Backlog

Living roadmap for evolving **BLACKWIRE** from a dual-theme 3D isometric cyberpunk strategy game into an obsessively replayable cult classic.

Status Legend: `[ ]` Planned · `[~]` In Progress · `[x]` Shipped

---

## P0 — Audio Identity & Theme-Specific Soundtracks (Shipped in `v31`!)

- [x] **Full Soundtrack + Vocals ON by Default (`sfx_v2.js`)**
  - Switched default player mode from `FOC` → **`FULL` (`ALL`)** starting on hero vocal/anthemic tracks (`Neon Meridian (Blackwire)` in Noir, `Grid Horizon Overture` in Grid) with `34%` reference music level + auto-ducking.
  - Kept `FOC` as an optional 1-click "Calm / Ambient Only" toggle on the media deck.
- [x] **Dedicated Theme-Specific Soundtracks (`NOIR` vs `GRID`)**
  - **Neon Noir Metropolis:** Cyberpunk dark synthwave, rain-noir ballads, and gritty vocal anthems (10 tracks).
  - **Obsidian Grid Matrix:** 3 new bespoke symphonic-electronic tracks (*Grid Horizon Overture*, *Vector Pursuit*, *Obsidian Pulse*) + crossover digital tracks, totaling 13 selectable soundtrack tracks.
  - **Live Theme Crossfade:** Switching **NOIR ↔ GRID** (`G` key or HUD button) smoothly crossfades straight into that world's signature soundtrack.
- [x] **Distinct Theme SFX Signatures**
  - Gritty analog cyberpunk clicks/turbines in Noir vs. crystalline harmonic laser/glass chimes and resonant sweeps in Grid.

---

## P1 — Gameplay Depth, Agent Identity & Living Campaigns

- [ ] **Unique Active Agent Abilities (1× per 3–4 turns)**
  - **VEX (Breacher):** *Thermal Breach* — Ignores Fortified bonus on the next Assault.
  - **KIRA (Netrunner):** *Ghost Root* — Runs a Wiretap or Blackout with **0% Police Heat**.
  - **ROOK (Enforcer):** *Overwatch* — Locks down one owned block to automatically repel the next rival raid.
  - **NYX (Fixer):** *Blackmail Ledger* — Instantly cuts Police Heat by `-25%` from anywhere on the map.
- [ ] **Interactive Mid-Campaign City Events & Convoys**
  - Dynamic 2-turn tactical opportunities: *Corporate Armored Vault Convoy* driving across streets (intercept with a Light Cycle for massive `₵` haul), *Black-Market Cyberware Drop*, *NMPD Sweep*, and *Rival Truce / Turf War*.
- [ ] **Linked 3-Mission Story Campaign**
  - Persistent 4-Agent Squad carrying over Cyberware Augments, scars, and Syndicate reputation across 3 escalating missions culminating in a Megacorp Citadel finale.
- [ ] **Rival Syndicate Personalities & Counter-Ops**
  - Make **Kinetix Corp** favor high-tech Data Relays/HQs & drone strikes, and **Iron Veil** favor Harbor/Industrial chokepoints & aggressive ambushes — with readable 1-turn telegraphed intent tooltips.

---

## P2 — 3D Visual Spectacle & Close-Up Street Life

- [ ] **3D World-Space Op Popups & Micro-Cinematics**
  - Floating holographic `+₵68`, `+◈28`, `-2 SEC`, and `CAPTURED!` callouts rising directly above target buildings in 3D space when ops land.
  - Visible laser/EMP data-arcs and rooftop breach flashes during assaults & blackouts.
- [ ] **Obsidian Grid Visual Signature Upgrades**
  - Glowing cyan/white energy ribbon trails behind the elevated Monorail train in Grid mode.
  - Dynamic digital light-pillars & animated circuit pulses running along Grid highways toward captured player blocks.
  - Optional toggleable **Grid Digital Storm** (vertical neon data-rain + distant horizon lightning flashes).
- [ ] **Richer Zoomed-In Street Life**
  - Animated street-market patrons around Midtown noodle stalls, helicopter rooftop touch-downs on HQ helipads, and dynamic neon billboard ad rotation.

---

## P3 — Replayability, Controls & Quality-of-Life

- [ ] **Custom Skirmish Setup**
  - Choose starting seed, City Pack (`NOIR` / `GRID`), Rival Aggression (`Standard` / `Ruthless`), and Heat Scaling before launching Free Play.
- [ ] **Tactical Hotkeys & Speed Controls**
  - Number/letter hotkeys for available ops (`Q`/`W`/`E`) on the selected block, plus a `2×` animation speed toggle for veteran runs.
- [ ] **Multi-Slot Saves & Mission Personal-Best Hall of Fame**
  - Full stats screen tracking fastest victory turns, lowest-Heat wins, and S-Rank medals per theme (`NOIR` & `GRID`).

---

## Recently Shipped (`v19`–`v33`)

- [x] `v33` — 4-Station District Mag-Lev Ring Line (**Midtown South**, **Corpo Central**, **Westside Hab**, **Harbor Docklands**) with custom Obsidian Grid neon-canopy platforms & multi-stop smooth braking/boarding dwells.
- [x] `v32` — Removed lightning spire from Obsidian Grid helipad tower and parked Downtown chopper flush on a glowing cyan `H` landing deck.
- [x] `v31` — Full vocal soundtrack ON by default (`ALL`), 3 bespoke Obsidian Grid symphonic-electronic tracks (*Grid Horizon Overture*, *Vector Pursuit*, *Obsidian Pulse*), live `NOIR ↔ GRID` soundtrack crossfading & crystalline Grid tactical SFX.
- [x] `v30` — Dynamic `Box3` skyline clearance for all Choppers, Drones & AVs (aircraft cruise above the tallest Obsidian Grid & Noir spires and hover cleanly over rooftops instead of clipping into high-rises).
- [x] `v29` — Live `AUG 1/1` (`2/2` w/ Clinic) turn-quota badge, per-agent `+AUG x/4` counters & squad `x/16 AUG` total.
- [x] `v28` — 4-tier progressive WebGL fallback, context-lost recovery & actionable GPU reset guidance.
- [x] `v27` — Self-hosted Three.js r170 (`0` external CDN / `importmap` dependency), single-pass boot & `1280×800` top HUD spacing fix.
- [x] `v26` — 88× Grid triangle optimization (`7.47M` → `~73–85k` tris, locked ~60 FPS), static geometry batching, 2048px throttled shadows & zero-leak pack switching.
- [x] `v24` — Full **Obsidian Grid Matrix** 3D architectural asset pack + live `NOIR ↔ GRID` switcher + smooth camera glide.
- [x] `v23` — 6 studio Dispatcher voice announcements sliced from original vocal pack + Enemy Turn Activity Report w/ `LOCATE`.
- [x] `v20`–`v22` — Persistent Mission Objective Advisor, Mission Progress Tracker, 30s Field Guide, Action Pips, custom favicons.
- [x] `v19` — Continuous 3-layer Light Cycle neon ribbon trails & scenic multi-block street routing.
