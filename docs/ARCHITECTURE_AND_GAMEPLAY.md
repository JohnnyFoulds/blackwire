# BLACKWIRE — Architecture, Game Mechanics & 3D City Catalog

This document is the living technical and design reference for **BLACKWIRE** on branch `feat/syndicate-3d-city-kit`.

---

## 1. Game Mechanics Specification (`web/js/game/rules.js`)

The rules engine is a pure, zero-DOM ES module (`BlackwireGame`) with a deterministic `mulberry32(seed)` PRNG so the exact same rules run in Node.js automated tests and instantaneously in the browser.

### Resources & Turn Budget
- **Credits (`₵`):** Starting `₵135` + baseline `₵25/turn` safehouse stipend + per-block income. Pays for ops, bribes, fortifications, safehouses, healing, and cyber-augments.
- **Intel (`◈`):** Starting `◈20` + baseline `◈5/turn` + Radar/Corpo income. Required for EMP Blackouts (`◈10`) and Megacorp HQ Assaults (`◈25`). Holding `◈15+` Intel (or controlling a Radar HQ) exposes pulsing crimson **Rival Target Warning Rings** directly over the 3D buildings rivals plan to hit next turn.
- **Police Heat (`0–100%`):**
  - `0–39%` (**LOW**): Standard patrols.
  - `40–69%` (**ELEVATED**): Extra **NMPD Police Roadblocks** physically spawn on Midtown avenues.
  - `70–100%` (**CRACKDOWN**): NMPD dispatches an **Armored Enforcer APC** from `NMPD Precinct HQ` to lock down a random player block (`-50%` income, `+1` Security, `-22%` op odds for 2 turns), and the Midtown **Stealth Black Tactical Helicopter** shifts its patrol orbit directly over the player's squad.
  - Decays `-5%` passively each turn; cooled rapidly via *Persuade Locals* (`-18%`), *Cool Down Sector* (`-20%`), or *Bribe NMPD Captain* (`-35%`, lifts all lockdowns).
- **Ops per Turn:** `2` operations per turn (`opsLeft = 2`).
- **Cyber-Augments per Turn:** `1` surgery per turn (upgraded to **`2/turn` + 20% credit discount** when you control `+CYBERMED Clinic`).

### 4-Agent Squad & Cyber-Augments
| Agent | Role | Base CMB | Base NET | Base PRS | HP |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **VEX** | Breacher | 3 | 1 | 2 | 100 |
| **KIRA** | Netrunner | 1 | 3 | 2 | 100 |
| **ROOK** | Enforcer | 3 | 1 | 1 | 100 |
| **NYX** | Fixer | 1 | 2 | 3 | 100 |

| Augment | Cost | Bonus | Effect |
| :--- | :---: | :--- | :--- |
| **Optics Mk.II** | `₵45` | `+2 NET` | Boosts Wiretaps, Siphons & EMP Blackouts |
| **Subdermal Armor** | `₵50` | `+2 COMBAT` | Cuts failed-raid HP damage (`-20%` per armored agent, max `-60%`) |
| **Persuadertron** | `₵45` | `+2 PERSUADE` | Boosts Takeovers/Persuasion & reduces op Heat (`-4%` per chip, max `-8%`) |
| **Gauss Carbine** | `₵65` | `+3 COMBAT` | Essential firepower for cracking fortified Megacorp HQs |

### Success Odds Formula (`computeOdds`)
```text
pct = 50 + (squadStat - effectiveSecurity * 2.5) * 5.8 + extraBonus
    + (adjacentPlayerBlock ? +12 : -16)
    + (isHQ && !recon && !blackout ? -16 : 0)
    + (blackoutTurns > 0 ? +26 : 0)
    + (recon ? +14 : 0)
    + (lockdownTurns > 0 ? -22 : 0)
clamped to [18%, 95%]
```
- **EMP Blackout Sabotage** reduces `effectiveSecurity` by `-2` (minimum `1`) AND adds `+26%` assault odds across the target power/industrial block and all neighboring blocks within `26` world units for `2` turns.

### Operations & 3D Tactical Unit Dispatch Table
Every operation launches a dedicated live 3D unit from your squad's current block (or rival/NMPD HQ) to the target building and detonates its 3D VFX shockwave on arrival:

| Operation | Where Available | Dispatched 3D Unit | Visual / Gameplay Effect |
| :--- | :--- | :--- | :--- |
| **Assault Megacorp HQ** | 3 Downtown Victory Towers | `chopper` (Stealth Black Helicopter) | Cyan shockwave, captures 1/3 HQ Victory Tower |
| **Tactical Raid** | Corpo / Harbor / Police blocks | `apc` (Armored Enforcer APC) | Cyan shockwave, captures hardened block |
| **Syndicate Takeover** | Midtown / Hab blocks | `spinner` (Wedge Spinner Coupe) | Cyan shockwave, drops 4-Agent Squad & flips block |
| **Blackout Sabotage** | Power Substations & Industrial | `drone` (EMP Quad-Rotor Drone) | Blue EMP dome + `-2` Security on block & neighbors (2t) |
| **Wiretap Data Grid** | Radar HQs, Offices, Megacorp HQs | `cycle` (Tron Light Cycle + fading trail) | Rising purple scan ring, `+◈28` Intel & local recon |
| **Siphon Accounts** | Commercial / Nightclub blocks | `cycle` (Tron Light Cycle + fading trail) | Fast cash heist (`+₵1.9×` block income) without holding |
| **Persuade / Cool Down** | Hab, Parks & Owned blocks | `spinner` / `cycle` | Emerald wave, drops Heat `-18%/-20%`, `+₵20` tribute |
| **Bribe NMPD Captain** | NMPD Precinct HQ | `av` (Corporate Flying AV) | Drops Heat `-35%` & clears all Police Lockdowns |
| **Emergency Trauma Care** | `+CYBERMED Clinic` | `chopper` (Medevac Black Chopper) | Restores all 4 Agents to `100%` HP & revives downed |
| **Safehouse / Fortify** | Owned player blocks | `apc` / `drone` | Adds Safehouse healing (`+1` Sec) or Perimeter (`+2` Sec) |
| **Rival Counter-Ops** | End Turn (Kinetix / Iron Veil) | Crimson `av` / Amber `chopper` | Rivals expand (Turn 1–2 neutral priority + anti-dogpile) |
| **NMPD Crackdown** | End Turn when `Heat >= 70%` | Police `apc` from `NMPD Precinct` | Locks down a player block & focuses Black Chopper orbit |

### Automated Verification (`tools/test_rules.mjs`)
- **Unit Assertions:** Verifies 24 landmarks, 3 Megacorp HQs, Blackout security reduction, Augment per-turn & duplicate guards, Police Bribe lockdown clearing, and End-Turn income/decay.
- **100-Game Optimal-Bot Soak:** `100/100` wins (`22` Megacorp HQ Decapitation, `78` City Dominion), average `10.6` turns (range `8–18`), zero exceptions/NaNs/softlocks.
- **50-Game Reckless-Bot Check:** `50/50` defeats when blindly assaulting Megacorp HQs without recon, blackouts, or cyberware.

---

## 2. 8×8 Non-Grid Futuristic Metropolis (`web/js/kit/`)

### City Geography & Non-Grid Breaks (`city_composer.js`)
- **Scale:** `84 × 84` playable world units (`8 × 8` cell grid at `±5, ±15, ±25, ±35`) framed by a distant fog-faded perimeter skyline rim (`THREE.FogExp2`).
- **4 Distinct Districts:**
  1. **Corpo Downtown (NW/North):** 6–9 story stepped skyscrapers, `H` helipads, parked black extraction chopper, `2×1` **Megacorp Twin-Tower Campus** (high-altitude glass skyway + rotating cyan/magenta holo-ring + twin sweeping searchlights), floating wireframe **Holo-Projections**, and aerial glowing **Fiber-Optic Sky-Data Conduits**.
  2. **Midtown Neon Market (Center):** `NEON PULSE` Nightclub (4-edge neon roof perimeter + sweeping sky-beams), **Car-Free Noodle Market Alley** (closed road paved with plaza tiles, 4 colorful stalls, overhead pink/cyan lantern strings, police barricades), `+CYBERMED Clinic`, `NMPD Precinct HQ`, `Grand Concourse`, 3-level `Parking Garage` (`P PARK` + roof cars), `Stepped Terrace Hall` (`SYNTH-X` billboards), and real stepped-stairs `Skybridge`.
  3. **Hab-Residential (West/SW):** 4–6 story balcony **Hab-Towers**, **Townhouse Rows** with curbside parked Spinners, and the `2×1` **Central Civic Park & Fountain Promenade**.
  4. **Canal Harbor & Industrial (East/SE):** Sunken dark reflective **Waterfront Canal** (`col 6`) crossed by **2 glowing Arch Road Bridges**, **Dockside Cargo Cranes**, **Container Freight Barges**, **Power Substations** (cooling stacks + glowing cyan coils), **Silo Refineries**, **Radar Comms HQs**, **Pyramid Data Vaults**, **Terraced Pipe Banks**, **Checkpoint Gatehouses**, and an **Elevated Mag-Lev Bullet Train + Station**.
- **4 Distinct Road Styles:** Downtown Cyan-Guided Grand Boulevard, Midtown/Residential Wet Dark-Slate Asphalt + White Zebra Crosswalks, Car-Free Market Promenades, and Classic 1993 Bullfrog Ribbed-Steel Hazard Roads reserved exclusively for the Industrial/Harbor zone.

### Procedural Texture & Asset Modules
- **`web/js/kit/textures.js`:** Paired 512px diffuse + bump + wet-puddle roughness maps for concrete plazas, brick masonry, ribbed steel roads, wet asphalt, zebra crosswalks, cyan boulevards, canal water, helipads, neon signage (`EUROCORP`, `KINETIX`, `OMNITECH`, `BLACKWIRE`, `RAMEN`, `CLINIC`, `ARCADE`, `BAR24H`, `SYNTH`, `+CYBERMED`, `NEON PULSE`, `NMPD HQ`, `P PARK`), rooftop mega-billboards, and the vertical gradient `lightTrail` texture for fading Tron Light Cycle trails.
- **`web/js/kit/assets.js`:** 40+ modular 3D builders (`buildCorpoSkyscraper`, `buildTwinTowerCampus`, `buildOfficeTower`, `buildCyberClinic`, `buildPolicePrecinct`, `buildNightclub`, `buildPowerSubstation`, `buildCommercialBlock`, `buildGrandConcourse`, `buildParkingGarage`, `buildHabTower`, `buildTownhouseRow`, `buildCivicPlaza`, `buildSteppedTerraceHall`, `buildRadarCommsHQ`, `buildPyramidBunker`, `buildSiloRefinery`, `buildWarehouseHall`, `buildAtriumBunker`, `buildUrbanPark`, `buildTerracedPipes`, `buildPipeTrench`, `buildCheckpointGate`, `buildSkybridge` with real 11-tread steel stairs, `buildCanalBridge`, `buildCargoCrane`, `buildFreightBarge`, `buildMonorailTrack`, `buildMonorailTrain` Mag-Lev, `buildMonorailStation`, `buildFloodlightPylon`, `buildWatchtower`, `buildNoodleStall`, `buildAlleyNeonString`, `buildMegaBillboard`, `buildHoloProjection`, `buildSkyDataConduit`, `buildTerritoryMarker`, `buildSpinnerCar`, `buildArmoredAPC`, `buildCargoHauler`, `buildLightCycle`, `buildPatrolDrone`, `buildFlyingAV`, `buildBlackHelicopter`, `buildSearchlightBeam`, `buildPoliceRoadblock`, `buildPerson`, plus streetlamps, traffic signals, benches, planters, kiosks, and vending machines).
- **`web/js/game/sfx_v2.js`:** 4-layer adaptive WebAudio engine with real-time cyberpunk pink-noise rain (synced to `RAIN`), D-minor analog city synthwave sequencer (bassline, arpeggio, club/crackdown percussion shifting by Heat & `NEON PULSE` focus), dedicated unit-dispatch foley (Light Cycle turbine, Black Chopper rotors, EMP Drone discharge, Armored APC rev, Flying AV glide), independent `MUS`/`SFX` toggles, and automatic smooth crossfading of Suno MP3 tracks from `web/audio/tracks.json`.
- **Gold-Master UX & City Life (`web/js/game/ui.js`, `tools/dev_server.py`):**
  - **Interactive Neon `CITY RADAR` Minimap:** Live 2D tactical radar in the bottom-right showing the east canal, all 24 landmarks colored by faction, gold HQ rings, rival target rings, squad position, and click-to-jump camera focusing + live `♪ Now Playing` bar.
  - **3D Landmark Hover Tooltips, Rising Steam Plumes & Rival Street Guards:** Hovering any 3D block displays live ownership/security/income; animated steam plumes rise from Midtown Noodle Alley & industrial cooling stacks; crimson Kinetix and amber Iron Veil street guards physically post outside enemy-owned blocks.
  - **Dynamic City Wire Events (`WIRE`), Keyboard Shortcuts & Auto-Save:** Every 3rd turn fires a seeded cyberpunk City Event; `1–5`, `Tab`, `Space`, `R`, `M` hotkeys; automatic `localStorage` campaign persistence (`serialize()` / `BlackwireGame.fromSave()`); zero-cache local server (`tools/dev_server.py`).
