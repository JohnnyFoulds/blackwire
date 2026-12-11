# BLACKWIRE — Sound Design Architecture & Suno Soundtrack Production Bible

This document defines the complete 4-layer audio architecture for **BLACKWIRE** and provides exact setup instructions + production-ready **Suno Custom Mode prompts and original lyrics** for every song, adaptive instrumental, and voiceover cue in New Meridian.

---

## 1. Connecting Your Suno Subscription via MCP (`https://api.suno.com/mcp`)

Suno's official remote MCP server uses **Streamable HTTP + OAuth 2.1 browser sign-in** (no manual API keys — generations use your existing Suno credits and sync to your Suno library).

### How to Enable Suno MCP in Antigravity
1. Add the `suno` server to your global Antigravity MCP config at `~/.gemini/config/mcp_config.json` (or via **Additional Options `...` → MCP Servers**):

```json
{
  "mcpServers": {
    "suno": {
      "url": "https://api.suno.com/mcp"
    }
  }
}
```

2. Reload/connect the `suno` MCP server and complete the **OAuth 2.1 browser sign-in** prompt with your Suno account.
3. Once connected, tell the agent: **"Generate the BLACKWIRE soundtrack from `docs/SOUND_DESIGN_AND_SUNO.md` and save the MP3s into `web/audio/`."**
4. Our game's adaptive audio engine (`web/js/game/sfx_v2.js` + `web/audio/tracks.json`) **automatically detects and smoothly crossfades** every MP3 placed in `web/audio/` — with zero code changes needed!

---

## 2. Four-Layer Immersive Audio Architecture

| Layer | Purpose | Source | Dynamic Behavior |
| :--- | :--- | :--- | :--- |
| **Layer 1: Adaptive Soundtrack & Original Songs** | Emotional identity, district vibe, and tension escalation | **Suno MP3s** (`web/audio/*.mp3`) with seamless procedural dark-synth pad fallback | Smooth 1.8s crossfade driven by **Police Heat** (`LOW` → `ELEVATED` → `CRACKDOWN`), **`NEON PULSE` Club focus**, and **Victory/Defeat** |
| **Layer 2: Living City Atmosphere Bed** | Constant rainy cyberpunk presence | Real-time WebAudio pink-noise rain + low-pass `55Hz/110Hz` city hum | Auto-fades rain in/out when you toggle **`RAIN`**; rises in tension when Heat climbs |
| **Layer 3: Tactical Unit & Action Foley** | Tactile weight for every click & dispatched 3D unit | Procedural WebAudio (`sfx_v2.js`) | Unique signatures for **Light Cycle** turbine whoosh, **Black Chopper** rotor thump, **EMP Drone** power-down boom, **APC** rev, **Wiretap** telemetry chirp, **CyberMed** chime |
| **Layer 4: Voice / City-Wire Stingers** | Atmospheric cyberpunk worldbuilding | Optional Suno spoken-word / vocoder clips (`web/audio/vo_*.mp3`) | Triggered on Turn 1 deploy, first Megacorp HQ assault, NMPD Crackdown, and Victory |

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
