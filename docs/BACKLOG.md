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

- [x] **Unique Active Agent Abilities (0 Ops, 3-turn cooldown — shipped in `v35`!)**
  - **VEX (Breacher):** `⚡ BREACH` (*Thermal Breach*) — Ignores Fortified (`+2 Sec`) & adds `+18%` odds on your next Takeover/HQ Assault.
  - **KIRA (Netrunner):** `◈ GHOST` (*Ghost Root*) — Next Wiretap, Blackout, or Siphon generates **0% Police Heat** + instant `+◈12` Intel.
  - **ROOK (Enforcer):** `🛡 WARD` (*Overwatch Shield*) — 2-turn holographic ward on an owned block that **auto-repels** the next Rival raid.
  - **NYX (Fixer):** `❖ BRIBE` (*Blackmail Ledger*) — Immediately slashes Police Heat `-22%` & lifts 1 NMPD Lockdown from anywhere.
- [x] **Interactive Mid-Campaign City Events (shipped in `v35`!)**
  - Dynamic 2-turn live city moments every 3 turns: *Armored Vault Convoy* (`+₵85` bonus target w/ 3D gold beacon), *Black-Market Cyberware Drop* (`-35%` aug cost), *Grid Power Surge* (`+15%` hack odds & `+◈15` Intel), and *Rival Turf War* (`-25%` rival raids).
- [ ] **Linked 3-Mission Story Campaign**
  - Persistent 4-Agent Squad carrying over Cyberware Augments, scars, and Syndicate reputation across 3 escalating missions culminating in a Megacorp Citadel finale.
- [ ] **Rival Syndicate Personalities & Counter-Ops**
  - Make **Kinetix Corp** favor high-tech Data Relays/HQs & drone strikes, and **Iron Veil** favor Harbor/Industrial chokepoints & aggressive ambushes — with readable 1-turn telegraphed intent tooltips.

---

## P2 — 3D Visual Spectacle & Close-Up Street Life

- [x] **3D World-Space Op Popups (shipped in `v35`!)**
  - Floating glowing neon callouts (`+₵68`, `+◈28 INTEL`, `⚡ -2 SEC`, `CAPTURED!`, `🛡 OVERWATCH SHIELD!`) rising cleanly out of target buildings in 3D space when ops & abilities land.
- [ ] **3D Combat Micro-Cinematics**
  - Visible laser/EMP data-arcs and rooftop breach flashes during assaults & blackouts.
- [x] **Obsidian Grid Monorail Neon Energy Trail (shipped in `v35`!)**
  - Shimmering cyan-white energy ribbon wake trailing behind the elevated mag-lev bullet train in Obsidian Grid mode.
- [ ] **Obsidian Grid Weather & Highway Pulses**
  - Animated circuit pulses running along Grid highways toward captured player blocks + toggleable **Grid Digital Storm** (neon data-rain + horizon lightning).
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

## Recently Shipped (`v19`–`v37`)

- [x] `v37` — Adaptive mobile UI (desktop untouched): compact 2-row top HUD, bottom tab bar (SQUAD / MISSION / TARGET / RADAR) with slide-up sheets (side sheets in landscape), auto-open Target sheet on tap & auto-close on op dispatch, touch pan + two-finger pinch zoom with tap slop, portrait camera widening, and lighter phone render budget (1.25× DPR, 1024px shadows).
- [x] `v36` — Re-encoded all 12 music tracks from ~188 kbps VBR to crisp 96 kbps stereo LAME MP3 (`53.07 MB → 26.95 MB`, `-49.2%` per-stream bandwidth for fast mobile & web streaming) + cache-busted audio URLs.
- [x] `v35` — Specialist Agent Active Abilities (**VEX** Thermal Breach, **KIRA** Ghost Root, **ROOK** Overwatch Shield w/ 3D halo, **NYX** Blackmail Ledger), Interactive 2-Turn City Events (Vault Convoy w/ 3D gold beacon, Cyberware Drop, Grid Surge, Rival Turf War), 3D Floating World-Space Op Popups & Obsidian Grid Monorail Neon Energy Trail.
- [x] `v34` — Cantilevered rain-sheltered monorail station canopies over both platform & track + 3-car train center alignment under every roof.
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
