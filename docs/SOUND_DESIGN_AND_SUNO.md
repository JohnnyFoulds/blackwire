# BLACKWIRE — Sound Design Architecture & Suno Soundtrack Production Bible

This document defines the complete 4-layer audio architecture for **BLACKWIRE** and provides exact setup instructions + production-ready **Suno Custom Mode prompts and original lyrics** for every song, adaptive instrumental, and voiceover cue in New Meridian.

---

## 1. Live Suno v6 Integration (`https://api.suno.com/mcp`)

Suno's official remote MCP server uses **Streamable HTTP + OAuth 2.1 browser sign-in** via `mcp-remote` (`~/.gemini/config/mcp_config.json`).

**Status: LIVE & INSTALLED.** All **13 original Suno `v6` MP3 assets** (9 full songs — 5 vocal + 4 instrumentals — plus 1 seamless soft rain loop, 2 tactical SFX, and 1 female dispatcher voiceover) have been generated via Suno MCP, downloaded into `web/audio/`, and wired directly into `web/audio/tracks.json` and `web/js/game/sfx_v2.js` through a **4-bus WebAudio mastering & dynamic ducking mixer** following Sony ASWG-R001 / EBU R128 game audio standards:
- **VO / Dialogue Bus (`88%`, `0 dB` anchor):** Always clearest; automatically ducks Music by `-8.5 dB` when speaking.
- **Tactical SFX Bus (`64%`, `-3 dB`):** Punchy EMP/Chopper/Takeover cues clearly above music; ducks Music by `-4.5 dB` on major hits.
- **Music Bus (`22%`, `-12 dB`):** Warm non-fatiguing soundtrack bed sitting *under* SFX & VO, with **non-repeating 9-song rotation** and a **5.5s atmospheric rain breather** between tracks (never looping one song endlessly).
- **Rain Ambience Bus (`9%`, `-20 dB`):** Subtle felt-not-hissed atmosphere, plus live **`MIX`** sliders in the HUD.

### Installed Suno `v6` Audio Library (`web/audio/`)
| File | Type | Role / Trigger |
| :--- | :--- | :--- |
| `gridline_overture.mp3` | Cyber-Orchestral Instrumental (3:20) | Title Screen & Low-Heat Rotation |
| `midnight_ramen_neon.mp3` | Downtempo Jazz-Noir Instrumental (3:46) | Low-Heat Midtown Rotation & Defeat |
| `ghost_in_the_mainframe.mp3` | Tactical Stealth Synth Instrumental (2:14) | Elevated Heat (`40–69%`) & Crackdown Pool |
| `wires_and_gold.mp3` | Original Electro-R&B Vocal Song (3:09) | Title / Low & Elevated Heat / Club Rotation |
| `neon_meridian_theme.mp3` | Original Vocal Anthem (3:27) | Title / Low & Elevated Heat Rotation |
| `midtown_rain_noir.mp3` | Noir Synthwave Instrumental (3:09) | Low-Heat Rotation & Defeat |
| `static_in_the_pulse.mp3` | Original Vocal Club Electro (3:19) | `NEON PULSE Club` & Crackdown Pool |
| `chrome_and_sirens.mp3` | Original Vocal Darksynth (3:37) | NMPD Crackdown (`70%+` Heat) & HQ Assaults |
| `crown_of_glass.mp3` | Original Vocal Victory Finale (2:29) | Syndicate Victory Modal |
| `sfx_cyber_rain.mp3` | Seamless Soft Rain Loop (0:20) | Subtle ambient city rain (`9%` bus, synced to `RAIN` / `SFX`) |
| `sfx_emp_blackout.mp3` | Tactical SFX (0:14) | Power Substation EMP Blackout Ops |
| `sfx_chopper_pass.mp3` | Tactical SFX (0:10) | Stealth Black Helicopter Dispatches |
| `vo_deploy.mp3` | Female Dispatcher Voiceover (0:16) | Triggered on launching Tutorial, Free Play, or Challenge Missions |

---

## 2. Four-Layer Immersive Audio Architecture (Zero Procedural Noise!)

| Layer | Purpose | Source | Dynamic Behavior |
| :--- | :--- | :--- | :--- |
| **Layer 1: Adaptive Soundtrack & Original Songs** | Emotional identity, district vibe, and tension escalation | **Real Suno `v6` MP3s** (`web/audio/*.mp3`) — zero bleepy synth loops | Smooth 1.7s crossfade driven by **Police Heat** (`LOW` → `ELEVATED` → `CRACKDOWN`), **`NEON PULSE` Club focus**, and **Victory/Defeat**; click **`♪ SUNO · ... ⏭`** below the radar to cycle any song anytime |
| **Layer 2: Soft Rain Atmosphere** | Subtle rainy cyberpunk atmosphere (zero harsh white noise) | **Suno `sfx_cyber_rain.mp3`** seamless loop at gentle `0.14` volume | Auto-pauses/resumes cleanly when toggling **`RAIN`** or **`SFX`** |
| **Layer 3: Tactical Unit & Action Foley** | Tactile weight for clicks & dispatched 3D units | **Suno SFX** (`sfx_emp_blackout.mp3`, `sfx_chopper_pass.mp3`) + quiet minimal WebAudio UI clicks | EMP Blackout bass drop, Stealth Black Chopper rotor flyby, and soft UI confirmation tones |
| **Layer 4: Voice Dispatch Cue** | Atmospheric cyberpunk briefing immersion | **Suno VO** (`vo_deploy.mp3`) | Female cyber-dispatcher uplink announcement upon deploying your 4-agent squad |

---

## 3. Original Suno Soundtrack — Production Tracklist & Full Lyrics

Drop exported MP3s into `web/audio/` using the exact filenames below (already wired in `web/audio/tracks.json`).

---

### Track 1: Main Title & Briefing Anthem *(Original Vocal Song)*
- **File:** `web/audio/neon_meridian_theme.mp3`
- **Trigger:** Briefing overlay & optional Radio play
- **Suno Title:** `Neon Meridian (Blackwire Protocol)`
- **Suno Style Prompt:** `Dark cyberpunk synthwave anthem, cinematic industrial darkwave, smoky alto female vocals with subtle vocoder harmonies, analog Juno bassline, rain-soaked Blade Runner synth pads, crisp gated 80s snare, moody, hypnotic, 98 BPM, D minor`
- **Original Lyrics:**
```text
[Intro]
(Rain on chrome, distant rotor blades, deep analog bass pulse)

[Verse 1]
Sodium sky over concrete glass
Four dark coats where the light cycles pass
Towers own the skyline, own the air we breathe
But the wires run cold in the streets underneath

[Pre-Chorus]
Cut the grid, watch the spire go blind
Every lock has a ghost inside

[Chorus]
Welcome to New Meridian, city on the wire
Cyan in the rain, neon climbing higher
Four shadows moving when the billboards fall
Blackwire's taking back the skyline wall
(Taking back the wall)

[Verse 2]
Black choppers circling the Twin-Tower crown
NMPD got the boulevard locked down
Chrome in our nerves, static in the vein
Flip the whole district in the midnight rain

[Bridge]
(Half-time breakdown, sub-bass swell, vocoder whisper)
Optics online... Persuader live...
Power station down in three... two...

[Final Chorus]
Welcome to New Meridian, city on the wire
Cyan in the rain, neon climbing higher
When the megacorp lights bleed out to black
The whole damn city never looks back

[Outro]
(Fading analog arpeggio into night rain)
```

---

### Track 2: Street Exploration & Midtown Noir *(Adaptive Low-Heat Loop, 0–39% Heat)*
- **File:** `web/audio/midtown_rain_noir.mp3`
- **Trigger:** Default gameplay when Police Heat is `LOW` (`0–39%`)
- **Suno Title:** `Rain Over Midtown (Instrumental)`
- **Suno Style Prompt:** `Instrumental only, no vocals, moody cyberpunk noir ambient synthwave, Vangelis inspired warm CS-80 brass pads, subtle pulsing sub-bass, soft rain atmosphere, gritty 1993 Syndicate dark electronic texture, seamless loopable groove, 92 BPM, D minor`

---

### Track 3: `NEON PULSE` Club Diegetic Banger *(Original Vocal Electro-Industrial Song)*
- **File:** `web/audio/static_in_the_pulse.mp3`
- **Trigger:** Plays/crossfades when focusing or operating at **`NEON PULSE Club`** (or via Radio)
- **Suno Title:** `Static in the Pulse`
- **Suno Style Prompt:** `Cyberpunk underground nightclub dark electro, Gesaffelstein meets industrial techno, distorted bassline, hypnotic female electropop vocal hook, neon synth stabs, driving four-on-the-floor kick, 124 BPM, F# minor`
- **Original Lyrics:**
```text
[Intro]
(Pounding muffled club kick rising into sharp acid synth riff)

[Verse 1]
Velvet rope under magenta beams
Selling fake chrome and electric dreams
Noodle steam rising in the alley backdoor
Dealers counting credits on the strobe-lit floor

[Chorus]
Static in the pulse, feel the bassline bleed
Every neon sign knows what you need
Move through the smoke, let the skyline burn
Everybody's bought before the next turn

[Drop]
(Heavy industrial electro drop, choppy vocal synth chops)

[Verse 2]
Drones outside sweeping red and blue
Inside the club nobody knows who's who
Slide the cred-chip, flip the district clean
We're the ghosts living inside the machine

[Chorus]
Static in the pulse, feel the bassline bleed
Every neon sign knows what you need
```

---

### Track 4: Elevated Heat & Corporate Heist *(Adaptive Tension Loop, 40–69% Heat)*
- **File:** `web/audio/corpo_heist_pulse.mp3`
- **Trigger:** Gameplay when Police Heat reaches `ELEVATED` (`40–69%`) or inspecting Corpo Downtown
- **Suno Title:** `Firewall Breach (Instrumental)`
- **Suno Style Prompt:** `Instrumental only, no vocals, tense cyberpunk tactical stealth synth, driving 16th-note modular bass arpeggio, sharp metallic percussion, dark cinematic sci-fi thriller score, Deus Ex meets 1993 Syndicate, 112 BPM, D minor`

---

### Track 5: NMPD Crackdown & Megacorp Assault *(Original Vocal Industrial Anthem, 70%+ Heat)*
- **File:** `web/audio/chrome_and_sirens.mp3`
- **Trigger:** Police Heat `CRACKDOWN` (`70–100%`) or assaulting a Megacorp HQ Tower
- **Suno Title:** `Chrome & Sirens`
- **Suno Style Prompt:** `Aggressive cyberpunk darksynth industrial rock, Carpenter Brut meets Perturbator, pounding distorted drums, screaming synth leads, gritty shouted male/cyber-processed vocals, urgent high-stakes raid energy, 130 BPM, E minor`
- **Original Lyrics:**
```text
[Intro]
(Wailing cyberpunk siren synth, heavy distorted bass drop)

[Verse 1]
Roadblocks up on the boulevard line
Searchlights cutting through the rain like knives
Armored vans rolling out of Precinct One
Load the Gauss carbine, the raid's begun

[Chorus]
Chrome and sirens! Break the tower gate!
No way out when the city's awake!
Black choppers dropping from the neon haze
Burn the megacorp down in a cyan blaze!

[Bridge]
(EMP glitch stutter, pounding industrial toms)
Shields offline! Kill the lights!
Take the roof! Own the night!

[Chorus]
Chrome and sirens! Break the tower gate!
New Meridian seals its fate!
```

---

### Track 6: Syndicate Victory Finale *(Original Vocal Synthwave Triumph)*
- **File:** `web/audio/crown_of_glass.mp3`
- **Trigger:** Victory Modal (60% Control or 3/3 Megacorp HQs)
- **Suno Title:** `Crown of Glass`
- **Suno Style Prompt:** `Triumphant cinematic cyberpunk synthwave finale, soaring analog brass chords, emotional soaring vocals, glowing arpeggios, Blade Runner sunrise over neon skyscrapers, 108 BPM, D major / B minor`
- **Original Lyrics:**
```text
[Verse 1]
Look down from the Twin-Tower skyway tonight
Every billboard burning in our cyan light
From the canal cranes to the downtown spire
The whole metropolis answers to the wire

[Chorus]
We wear the crown of glass above the rain
New Meridian speaks our name
Four dark silhouettes against the dawn
The old corporations are dead and gone
```

---

### Track 7: Syndicate Defeat Dirge *(Ambient Instrumental)*
- **File:** `web/audio/flatline_dirge.mp3`
- **Trigger:** Defeat Modal
- **Suno Title:** `Flatline in the Rain`
- **Suno Style Prompt:** `Instrumental only, somber cyberpunk ambient dirge, lonely detuned analog synth pad, heavy rain, distant muffled police siren echo, cold neon solitude, 72 BPM, C minor`

---

## 4. Optional Suno Spoken-Word / Radio Dispatch Cues
If you want even deeper atmosphere, generate 3 short 10–15 second cyberpunk radio stingers in Suno (style: `glitchy cyberpunk radio broadcast, cold synthetic female dispatcher voice, rain static bed, no drums`):
- `web/audio/vo_deploy.mp3` — *"Blackwire uplink active. Four agents deployed in Midtown. Take the grid."*
- `web/audio/vo_blackout.mp3` — *"Grid surge detected. Sector power offline. Security drones blind."*
- `web/audio/vo_crackdown.mp3` — *"Warning: NMPD tactical crackdown initiated. Armored units inbound."*
