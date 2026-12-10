# BLACKWIRE — Suno Audio & Narration Brief (for Step 4)

Once Step 3 (Playable Vertical Slice) is locked and fun, we will generate and drop the following assets into `web/audio/` using the same manifest pattern as Tellurion (`tracks.json` + `narration/`).

## 1. Adaptive Instrumental Soundtrack (Suno — No Vocals)

Instead of only shuffling by era, BLACKWIRE crossfades smoothly between **4 tension states**:

| State | Trigger | Suggested Suno Style Prompt |
| --- | --- | --- |
| **Neon Rain (Calm / Early Grid)** | Peace, low unrest | `cyberpunk noir strategy game soundtrack, Vangelis inspired, warm analog brass pads, gentle rain texture, slow pulsing sub bass, melancholic Rhodes chords, moody midnight atmosphere, loopable, no vocals` |
| **Signal & Wire (Mid-Game Intrigue)** | Active R&D, Persuasion pushes, espionage | `dark futuristic strategy soundtrack, 1990s cyberpunk, arpeggiated analog synth, muted industrial percussion, tense detective bassline, sleek neo-noir, steady mid tempo, loopable, no vocals` |
| **Hostile Takeover (Escalation / Ops)** | Active corporate war, blackouts, riots | `tense cyberpunk thriller soundtrack, driving dark synthwave bass, crisp metallic percussion, ominous orchestral brass swells, high stakes corporate espionage, urgent pulse, loopable, no vocals` |
| **Orbital Ascent (Endgame)** | Any Syndicate starts Ascent Program or Turn > 75 | `cinematic sci-fi noir climax soundtrack, soaring analog synth pads, deep resonant sub bass, shimmering arpeggios, awe and tension, cyberpunk finale, loopable, no vocals` |

*(2 tracks per state = 8 tracks total, ~2–3 minutes each.)*

## 2. Recorded Narration & Corporate Briefings (Suno / TTS)

Short, punchy 8–15 second voiced transmissions in a cool, deadpan neo-noir narrator voice:
- `intro.mp3` — *"Meridian, 2042. Four rival boards. Thirty-two districts. Control the grid, bend the signal, own the city."*
- `era_cyber.mp3`, `era_neuro.mp3`, `era_orbital.mp3` — Era transition briefings.
- `win_hegemony.mp3`, `win_orbital.mp3`, `lose_collapse.mp3` — Epilogue voicelines.

## 3. Zero-Latency Web Audio API SFX (Built in Step 3 — No Audio Files Needed)

Procedural synthesis in `web/js/sfx.js`:
- Continuous filtered-noise **rain ambience** + distant low thunder rumble
- Tactile dark-terminal clicks, tax slider ticks, dossier unseal whoosh
- Persuadertron hum/pulse, EMP blackout power-down sweep, alarm siren burst, orbital thruster roar
