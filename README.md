# BLACKWIRE — New Meridian 3D Syndicate Strategy

An isometric 3D cyberpunk covert-syndicate strategy game inspired by **1993 Bullfrog *Syndicate*** and **Night City**, built with **Three.js** procedural PBR assets, a deterministic turn-based strategy engine, and gameplay-driven 3D tactical unit dispatches.

---

## Play Online (Live on Vercel)

- **Playable 3D Game:** https://blackwire-game.vercel.app
- **3D Metropolis & Asset Kit Workbench:** https://blackwire-game.vercel.app/kit.html

## Quick Start (Local)

```bash
# Serve the web app (defaults to http://127.0.0.1:8080)
make serve-web
```

Then open:
- **Playable 3D Game:** `http://127.0.0.1:8080/index.html`
- **3D Metropolis & 40-Piece Asset Kit Workbench:** `http://127.0.0.1:8080/kit.html`

### Run Automated Tests

```bash
# Run JS game rules unit tests + 150-game Monte-Carlo balance soak
make test-rules

# Run Python deterministic simulation engine tests (legacy core)
make test
```

---

## How to Play (`index.html`)

- **Modes (`MENU` / Title Command Deck):**
  - **Tutorial — `Operation: First Wire`:** Interactive 7-step guided mission with live tactical advisor hints, pulsing 3D gold target beacons, and HUD highlights.
  - **Free Play — `New Meridian Sandbox`:** Full 24-landmark campaign (win via **60% City Control** or all **3 Megacorp HQs**).
  - **Missions & Challenges:** 4 replayable tactical scenarios (`Blackout Protocol`, `Ghost in the Grid`, `Corporate Hostile Takeover`, `Iron Rain`) tracking persistent **Best Turns**, **Lowest Peak Heat**, **Score**, and **S-Rank / Gold / Silver / Bronze Medals**.
- **Pro Audio Mix (`MIX`):** 9-song non-repeating Suno `v6` adaptive soundtrack with 5.5s rain breathers, 4-bus WebAudio mastering (`VO 88% > SFX 64% > Music 22% > Rain 9%`), and automatic sidechain ducking.
- **Turn Loop:**
  1. Click any glowing 3D landmark on the map (or press `NEXT ▸` in the Target Card).
  2. Run **2 Operations per Turn** — each op displays exact Credits/Intel cost, honest Success %, Heat impact, and the **3D Tactical Unit** it will dispatch across the city.
  3. Click **`+AUG`** on any agent in the left Bullfrog squad panel to install cyberware (`Optics Mk.II`, `Subdermal Armor`, `Persuadertron`, `Gauss Carbine`).
  4. Hit **`END TURN ▸`** to collect Credits & Intel, resolve Rival Syndicate counter-strikes, and watch NMPD Police Heat react in 3D.
- **Camera & Keyboard Controls:**
  - Drag or `WASD` / Arrow keys to pan across the 8×8 metropolis; scroll wheel (`+`/`-`) to zoom from full skyline to street level.
  - **`1–5`:** Jump districts (`SKY`, `CORPO`, `MID`, `HAB`, `DOCKS`).
  - **`Tab`:** Cycle `NEXT ▸` target landmark; **Click any dot on `CITY RADAR`** (bottom-right) to select & focus immediately.
  - **`Space`:** End Turn · **`R`:** Toggle Rain · **`M`:** Toggle Suno Music (`MUS`) · **Click `♪ SUNO · ... ⏭`** below the radar to cycle original Suno `v6` tracks anytime · **`NEW`:** Start a fresh seeded campaign (auto-saves to `localStorage`).

---

## Project Layout

```text
blackwire/
├── README.md                          # Project overview & quickstart
├── Makefile                           # Serve, test-rules, test, sim, bundle targets
├── docs/
│   ├── ARCHITECTURE_AND_GAMEPLAY.md   # Full v2 rules, unit dispatch map & 3D kit catalog
│   ├── SOUND_DESIGN_AND_SUNO.md       # 4-layer sound design, Suno MCP setup & original song lyrics
│   ├── SPEC.md                        # Original Tellurion-derived v1 engine spec
│   └── SUNO_AUDIO_BRIEF.md            # Early Suno brief (superseded by SOUND_DESIGN_AND_SUNO.md)
├── tools/
│   ├── test_rules.mjs                 # Unit tests + 150-game automated balance verification
│   ├── bundle_python.py               # Legacy Pyodide bundle builder
│   └── simulate.py                    # Legacy Python simulation soak harness
├── web/
│   ├── index.html                     # Playable BLACKWIRE 3D game
│   ├── kit.html                       # Standalone 3D Metropolis & Asset Kit Workbench
│   ├── audio/
│   │   ├── tracks.json                # Suno v6 adaptive soundtrack, rain loop, SFX & VO manifest
│   │   └── *.mp3                      # 9 original Suno v6 MP3 tracks (5 songs, rain, EMP, chopper, VO)
│   ├── css/
│   │   └── blackwire_v2.css           # Bullfrog-meets-Night-City HUD styles
│   └── js/
│       ├── game/
│       │   ├── rules.js               # Pure deterministic game mechanics engine (ESM)
│       │   ├── ui.js                  # Game HUD controller, 3D binding & dispatch orchestration
│       │   └── sfx_v2.js              # Suno v6 adaptive music crossfader, VO & tactical SFX engine
│       └── kit/
│           ├── textures.js            # Procedural 512px PBR diffuse/bump/roughness & neon signage
│           ├── assets.js              # 40+ modular 3D buildings, vehicles, aircraft & street props
│           └── city_composer.js       # 8x8 Non-Grid Metropolis composer, VFX & mission dispatcher
└── python/                            # Original Python deterministic simulation core & pytest suite
```

---

## Documentation

See [`docs/ARCHITECTURE_AND_GAMEPLAY.md`](docs/ARCHITECTURE_AND_GAMEPLAY.md) for the complete game mechanics specification, balance verification results, tactical unit dispatch table, and full 3D asset catalog.
