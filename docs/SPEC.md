# BLACKWIRE — Game Specification (Step 0)

**Working title:** BLACKWIRE  
**Genre:** Neo-Noir Cyberpunk Grand-Strategy Thriller (inspired by 1993 *Syndicate*'s aesthetic & premise, built on Tellurion's deterministic simulation engine)  
**Target campaign:** 80–100 turns (~30–45 minutes, 2042–2092 CE, 2 quarters per turn)  
**Runtime:** Pure Python deterministic engine (`python/blackwire/`) running client-side in a Pyodide Web Worker (NumPy only—no runtime `scikit-learn`) + Three.js isometric WebGL frontend (`web/`) with zero JS build step.

---

## 1. Premise & Core Fantasy

The year is **2042**. Old nation-states have fractured into a single sprawling, rain-drenched coastal metropolis—**Meridian**—divided into ~30 interconnected districts (corporate spires, automated container docks, neon markets, heavy power grids, research parks, flooded lower wards, and the Orbital Tether).

You are the Director of a rising **Syndicate**, competing against **4 learning rival Megacorporations** for total control of the city—and the Orbital Spire above it.

Unlike classic 4X games, there is **no empty wilderness, no settler spam, and no 400-turn crawl**. Every district already exists on Turn 1: lit, crowded, humming with commerce, and fiercely contested. Unlike 1993 *Syndicate*, there is **no frantic real-time combat micromanagement**—you make sharp, high-stakes executive decisions and watch your 4-agent teams, persuasion networks, and skyline transformations play out in an atmospheric isometric 3D city.

---

## 2. How You Win

1. **Monopolist Hegemony:** Control **65%** of the megacity's districts (through Persuasion flips, hostile takeovers, or leveraged buyouts).
2. **Orbital Ascent:** Secure an Orbital Pad and complete the **3-part Ascent Program** (*Tether Core*, *Fusion Thruster*, *Mind-Link Vault*) and defend it through a 6-turn launch countdown.
3. **Boardroom Valuation (Turn 100):** Hold the highest Syndicate Score when the 2092 Charter expires.

---

## 3. Core Mechanics (Built on Tellurion's Proven Systems)

### A. The Megacity Map & Districts (`world.py`, `district.py`)
- Procedural ~36×24 isometric urban grid partitioned into **~28–32 named districts** connected by **Maglev Arteries**, **Canals**, and **Dataspines** (which control both movement/op reach and Persuasion conductance).
- **7 District Archetypes** with distinct yields & strategic value:
  - *Financial Core* (high credits, lowers borrowing spreads)
  - *Industrial / Foundry* (high production, high smog & carbon)
  - *Tech Campus* (high R&D, prime target for Data Heists)
  - *Media / Neon Ward* (massive Persuasion emission)
  - *Automated Docks* (trade income & smuggling conductance)
  - *Power Grid* (energy multiplier; prime target for Grid Sabotage)
  - *Orbital Spire* (unique high-ground prize needed for Ascent—or build a costly rival pad)
- **District Tax / Extraction Slider** (*Low / Balanced / Heavy / Ruthless*): Directly inspired by *Syndicate*. Cranking taxes funds emergency R&D or Covert Ops immediately—but erodes loyalty/stability and invites strikes, riots, or rival Persuasion flips.

### B. The Persuasion Grid (`influence.py` — Cellular Automaton)
- Reuses Tellurion's 3D NumPy diffusion-decay automaton `field[syndicate, y, x]`.
- Broadcast arrays, neural billboards, clinics, and black-market fixers pump corporate influence across blocks. Maglevs and dataspines accelerate spread; canals and security walls slow it.
- **Bloodless Takeovers:** A rival district whose stability falls below 0 with ≥40% foreign Persuasion—or whose perimeter is ≥55% engulfed by a softer, higher-influence Syndicate—can flip without a shot fired.

### C. Directed Covert Operations (4-Agent Squads, Zero Twitch Micro)
- Each Syndicate maintains an upgradeable **4-Agent Field Team** (enhanced via Cybernetics, Neural-Link, and Stealth R&D) and spends **Ops Bandwidth** (1–2 ops/turn, scaling with tech) to launch targeted Operations with exact transparent odds (`explain.py`):
  1. **Persuadertron Surge** — Burst of local corporate influence + cuts rival loyalty.
  2. **Data Heist** — Steals R&D points from a rival Tech Campus (boosts Comin–Hobijn diffusion).
  3. **Grid Sabotage** — Blacks out a district for 4 turns (−50% security & revenue, visible blackout on the 3D map!).
  4. **Hostile Takeover** — Direct strike to seize a weakened district (shows exact capture probability; plays a cinematic isometric street op animation with spotlights, drones, and EMP flashes).
  5. **Counter-Intel Sweep** — Purges rival Persuasion and blocks incoming ops for 3 turns.
- **No Click Fatigue:** Standing district orders (*Maintain Security*, *Auto-Abate Smog*, *Prioritise R&D*) built in from Day 1.

### D. 4-Axis Corporate Doctrine & Regimes (`ideology.py`, `regimes.py`)
Same immutable 4D vector `[-1, 1]^4`, re-authored for cyberpunk governance with strict neutrality (every pole viable, distinct feel):
- **Ethos:** Humanist (−1) ↔ Transhumanist (+1)
- **Control:** Surveillance (−1) ↔ Free Zone (+1)
- **Velocity:** Consolidation / Cartel (−1) ↔ Accelerationism (+1)
- **Methods:** Soft Power (−1) ↔ Brutal Extraction (+1)

Crossing regime boundaries (with Tellurion's ±0.05 hysteresis margin) triggers a **Boardroom Coup / Restructuring** (2–4 turn transition). Each regime family unlocks **1 distinct Executive Decree** on cooldown so doctrines *play* differently, not just via passive % modifiers.

### E. R&D Tree, Credit, Smog, Bio-Outbreaks & Climate
- **28–32 Technologies across 4 Eras:** *Grid (2042)* → *Cyber (2055)* → *Neuro (2070)* → *Orbital (2082)*, with ideological affinity, belief shifts, and Comin–Hobijn tech diffusion.
- **Corporate Credit (`credit.py`):** Borrow to fund urgent Hostile Takeovers or Great Corporate Projects; default triggers a credit freeze, fire-sale penalties, and plummeting loyalty.
- **Smog, Bio-Outbreaks & Shared Climate (`health.py`, `epidemics.py`, `climate.py`):** Dirty industrial pushes drive productivity up fast, but raise lower-tier smog mortality, Kermack–McKendrick outbreak risk ($R_0$), and real coastal warming—giving players an interactive late-game **Emissions Accord / Clean Tech** geopolitical tension.

### F. Learning Rival Directors, Memory & Encrypted Dossiers (`rivals.py`, `dilemmas.py`)
- **Pure-NumPy Online Contextual Bandit:** Exact same math as Tellurion's `SGDRegressor` (squared loss + L2 + constant step size), implemented in ~15 lines of pure NumPy—zero `scikit-learn` runtime dependency!
- **Diplomatic Memory & Treaties:** Rivals remember stolen tech, blackouts, and broken pacts, and can sign **Cartel Trade Pacts**, **Non-Aggression Deals**, or **Joint Coalitions** against a runaway leader.
- **Encrypted Dossiers:** Branching noir crises (*Whistleblower Leak*, *Neural-Chip Recall*, *Dockworkers' Strike*, *Rogue AI on the Open Net*, *Cartel Price-Fix*) with lasting boardroom policies and follow-up consequences.
- **Voiced Rival Transmissions:** Rival CEOs explicitly react when their AI changes strategy *because of you* (e.g., *"Your agents hit Sector 9. We are pivoting to Counter-Intel."*).

---

## 4. Visual & Audio Direction

- **Isometric Rain-Slicked Neo-Noir (Three.js + UnrealBloom):**
  - Midnight-slate wet asphalt with specular highlights, procedural brutalist megastructures & corporate spires whose silhouettes evolve across the 4 eras.
  - Glowing cyan / amber / crimson / violet territory borders and animated Persuasion wavefronts.
  - Continuous atmospheric rain, sweeping drone searchlights, tiny neon hover-traffic streams along maglevs, and visible blackouts/riots/orbital launches.
- **UI Palette:** Dark smoked glass, crisp monospace/sans typography, amber & cyan vector accents, hoverable "why" decomposition cards on every number.
- **Audio:** Hybrid **Web Audio API** (zero-latency rain ambience, wet thunder, terminal clicks, EMP hits) + **Suno** adaptive cyberpunk soundtrack & narrated corporate briefings (see `docs/SUNO_AUDIO_BRIEF.md`).

---

## 5. Architecture & Verification Criteria

- **Deterministic Single-RNG Engine:** `blackwire.api` exposes `new_game`, `command`, `save`, `load`, `explain`, `history`.
- **Immutable Replay Saves:** Every game is a tiny reproducible command log + state fingerprint—enabling future timeline scrubbing and history forking.
- **Automated Quality Gates:**
  1. `pytest` suite covering all rules, deterministic replays, credit/climate/epidemic parity, and pure-NumPy bandit learning.
  2. Headless `tools/simulate.py` verifying 80–100 turn pacing, competitive win rates, and ideological neutrality across 30+ seeds.
  3. Zero JS console errors in headless browser verification.
