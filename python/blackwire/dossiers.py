"""Encrypted Dossiers: branching neo-noir boardroom crises across all 4 eras.

Every choice shifts corporate doctrine, delivers immediate effects, and
establishes a permanent Standing Policy (parity-balanced so no belief pole
is favoured by the rules). Several dossiers unlock branching follow-ups.
"""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class PolicyBonus:
    name: str
    credits: float = 0.0
    production: float = 0.0
    research: float = 0.0
    persuasion: float = 0.0
    stability: float = 0.0
    ops_power: float = 0.0
    clean_air: bool = False
    credit_mark: int = 0  # -1 lowers borrowing rate, +1 raises it
    open_net: bool = False


@dataclass(frozen=True)
class DossierChoice:
    key: str
    label: str
    shift: tuple[float, float, float, float]
    effects: dict[str, float]
    policy: PolicyBonus
    note: str


@dataclass(frozen=True)
class Dossier:
    key: str
    title: str
    era: int
    prompt: str
    context: str
    choices: tuple[DossierChoice, DossierChoice]
    requires: tuple[str, str | None] | None = None  # (dossier_key, choice_key or None)


DOSSIERS: tuple[Dossier, ...] = (
    # -- Era 0: Grid ---------------------------------------------------------
    Dossier(
        "dock_strike",
        "Wildcat Strike at the Piers",
        0,
        "Container crane operators have locked the automated gates and broadcast our shift logs across the lower wards.",
        "Meridian's deep-water docks carry 60% of the megacity's synthetic food and rare metals.",
        (
            DossierChoice(
                "negotiate",
                "Grant safety shares & reopen the cranes",
                (-0.08, 0.06, -0.04, -0.10),
                {"credits": -35, "signal": 25},
                PolicyBonus("Dockworker Profit-Sharing", stability=0.6, persuasion=0.06),
                "Unions settle; street sentiment swings warmly toward your banner.",
            ),
            DossierChoice(
                "enforcers",
                "Deploy enforcers & replace shifts with drones",
                (0.06, -0.10, 0.08, 0.12),
                {"production": 25, "credits": 25},
                PolicyBonus("Automated Pier Mandate", production=0.05, ops_power=0.04),
                "Cargo resumes by dawn; lower-ward resentment lingers.",
            ),
        ),
    ),
    Dossier(
        "mesh_leak",
        "The Ghost Whistleblower",
        0,
        "An ex-systems engineer threatens to dump our offshore ledger keys onto the public dataspine by midnight.",
        "Corporate clearinghouses rely on quiet confidence; a public breach rattles bond desks.",
        (
            DossierChoice(
                "silence",
                "Run a black-bag sweep before upload",
                (0.04, -0.10, 0.02, 0.12),
                {"credits": -20, "ops_boost": 1},
                PolicyBonus("Black-Bag NDA Protocol", credits=0.04, ops_power=0.05),
                "The feed goes dead at 23:54. Lenders never hear a word.",
            ),
            DossierChoice(
                "disclose",
                "Publish audited books & spin it as transparency",
                (-0.08, 0.10, 0.02, -0.10),
                {"signal": 30, "research": 20},
                PolicyBonus("Open Audit Charter", persuasion=0.06, stability=0.4, credit_mark=-1),
                "Short-term embarrassment, long-term lender trust and civic goodwill.",
            ),
        ),
    ),
    Dossier(
        "yellow_fog",
        "Acid Inversion Over the Lower Tiers",
        0,
        "Three days of stagnant harbour air have trapped foundry sulphur beneath the skybridges. Clinics are overflowing.",
        "Inversion layers turn un-scrubbed synfuel output into a fast-acting urban killer.",
        (
            DossierChoice(
                "clean_act",
                "Enforce mandatory electrostatic stack filters",
                (-0.10, -0.04, 0.04, -0.10),
                {"credits": -40, "signal": 20},
                PolicyBonus("Meridian Clean-Air Compact", stability=0.5, clean_air=True),
                "Cuts smog by 35% across every district you hold, permanently.",
            ),
            DossierChoice(
                "keep_burning",
                "Keep furnaces at full load; issue cheap masks",
                (0.04, -0.02, 0.08, 0.12),
                {"production": 35, "credits": 30},
                PolicyBonus("Unrestricted Stack Output", production=0.07, credits=0.03),
                "Margins surge while the yellow haze settles into the lower blocks.",
            ),
        ),
    ),
    Dossier(
        "clearinghouse_squeeze",
        "The Clearinghouse Margin Call",
        0,
        "Smaller neighbourhood credit co-ops are insolvent after a sudden spike in power rates. They beg for debt relief.",
        "Forgiving local debt steadies the wards; foreclosing hardens institutional credit.",
        (
            DossierChoice(
                "restructure",
                "Write down ward debts & keep shops open",
                (-0.08, 0.06, -0.04, -0.08),
                {"credits": -30, "signal": 30},
                PolicyBonus("Ward Debt Relief", stability=0.6, persuasion=0.06, credit_mark=1),
                "Shopkeepers rally to your marque, though bankers raise your spread.",
            ),
            DossierChoice(
                "foreclose",
                "Enforce every lien & absorb the real estate",
                (0.04, -0.04, 0.06, 0.10),
                {"credits": 55},
                PolicyBonus("Creditor Ironclad", credits=0.06, credit_mark=-1),
                "Bond desks applaud your discipline and trim your borrowing rate.",
            ),
        ),
    ),

    # -- Era 1: Cyber --------------------------------------------------------
    Dossier(
        "neural_recall",
        "The Optic-Link Glitch",
        1,
        "Batch 14 of our civilian neural-optic implants causes blinding migraine loops in 4% of users.",
        "Recalling hardware halts revenue; shipping a silent firmware patch gambles with street trust.",
        (
            DossierChoice(
                "recall",
                "Full public recall & open medical compensation",
                (-0.12, 0.06, -0.06, -0.10),
                {"credits": -55, "signal": 40},
                PolicyBonus("Clinical Safety Standard", stability=0.7, persuasion=0.08),
                "Expensive this quarter, but clinics and citizens trust your marque.",
            ),
            DossierChoice(
                "silent_patch",
                "Push an encrypted overnight firmware patch",
                (0.12, -0.06, 0.10, 0.08),
                {"research": 55, "credits": 35},
                PolicyBonus("Silent OTA Pipeline", research=0.06, credits=0.04),
                "Telemetry from live brains accelerates next-gen firmware by months.",
            ),
        ),
    ),
    Dossier(
        "open_protocol",
        "The Open Mesh Petition",
        1,
        "Independent cryptographers inside your labs want to release our core dataspine protocol open-source.",
        "Open protocols multiply global tech diffusion both ways; proprietary stacks lock in licensing rents.",
        (
            DossierChoice(
                "release_open",
                "Release the protocol free across Meridian",
                (0.06, 0.14, 0.10, -0.08),
                {"research": 70},
                PolicyBonus("Open Mesh Protocol", research=0.05, open_net=True),
                "Your Syndicate gets full diffusion contact with every megacorp on the grid.",
            ),
            DossierChoice(
                "license_lock",
                "Patent the stack & charge rival toll fees",
                (0.02, -0.08, -0.04, 0.10),
                {"credits": 75},
                PolicyBonus("Proprietary Toll Gates", credits=0.09),
                "Every packet across your dataspines drops a fraction of a credit in your vault.",
            ),
        ),
    ),
    Dossier(
        "underground_bazaar",
        "Chrome Alley Black Clinic",
        1,
        "Unlicensed ripper-docs in the lower arcades are installing military-grade reflexes for street gangs.",
        "Shutting them down tightens security; co-opting them yields cheap cybernetic telemetry.",
        (
            DossierChoice(
                "coopt",
                "License the fixers as informal field testers",
                (0.10, 0.12, 0.08, 0.04),
                {"research": 50, "credits": 35},
                PolicyBonus("Street Cybernetics Pipeline", ops_power=0.06, research=0.04),
                "Your field agents get brutal street-tested augments ahead of schedule.",
            ),
            DossierChoice(
                "raid",
                "Sweep the alley & seize illegal hardware",
                (-0.06, -0.14, -0.06, 0.04),
                {"signal": 35, "production": 35},
                PolicyBonus("Licensed Bio-Registry", stability=0.7, production=0.04),
                "Order returns to Chrome Alley; legitimate clinics absorb the demand.",
            ),
        ),
    ),
    Dossier(
        "cartel_truce",
        "Backroom Energy Pricing",
        1,
        "Envoys from rival boards quietly propose fixing city-wide kilowatt tariffs at 25% above cost.",
        "Cartels fatten every boardroom ledger until someone cheats—or the wards boil over.",
        (
            DossierChoice(
                "join_cartel",
                "Sign the quiet tariff floor",
                (0.0, -0.06, -0.12, 0.10),
                {"credits": 85},
                PolicyBonus("Kilowatt Cartel", credits=0.08, production=0.03),
                "Instant margin surge across every power substation.",
            ),
            DossierChoice(
                "undercut",
                "Leak the offer & slash power rates for citizens",
                (-0.08, 0.10, 0.06, -0.10),
                {"signal": 50},
                PolicyBonus("Cheap Grid Populism", persuasion=0.10, stability=0.5),
                "Rival wards look longingly across the border at your glowing, affordable streets.",
            ),
        ),
    ),
    # Follow-up to yellow_fog ("keep_burning")
    Dossier(
        "smog_riots",
        "Black-Lung Barricades",
        1,
        "Workers from the un-scrubbed foundry rows have barricaded the maglev viaducts demanding clean air.",
        "Consequence of keeping the furnaces running without filters.",
        (
            DossierChoice(
                "retrofit_now",
                "Fund emergency ward scrubbers & lift the curfew",
                (-0.10, 0.06, 0.0, -0.08),
                {"credits": -50, "signal": 35},
                PolicyBonus("Emergency Scrubber Retrofit", stability=0.5, clean_air=True),
                "The barricades come down; air quality recovers over the next few quarters.",
            ),
            DossierChoice(
                "break_barricade",
                "Clear the viaducts with riot drones",
                (0.06, -0.14, 0.04, 0.12),
                {"production": 45},
                PolicyBonus("Viaduct Martial Code", production=0.06, ops_power=0.04),
                "Maglev trains roll again by morning under heavy searchlights.",
            ),
        ),
        requires=("yellow_fog", "keep_burning"),
    ),

    # -- Era 2: Neuro --------------------------------------------------------
    Dossier(
        "dream_ads",
        "Subliminal Transit Feeds",
        2,
        "Our Neuro-marketing unit cracked REM-adjacent audio cues for late-night commuter trains.",
        "Massive Persuasion leverage—at the edge of what even Meridian's jaded citizens tolerate.",
        (
            DossierChoice(
                "deploy_ads",
                "Activate the subliminal transit layer",
                (0.10, -0.08, 0.10, 0.08),
                {"signal": 65, "credits": 50},
                PolicyBonus("REM Transit Broadcasts", persuasion=0.12),
                "Commuters step off the maglev humming your corporate jingle.",
            ),
            DossierChoice(
                "ban_subliminal",
                "Outlaw cognitive hijacking & certify clean feeds",
                (-0.14, 0.08, -0.04, -0.12),
                {"research": 75},
                PolicyBonus("Cognitive Sovereignty Pact", stability=0.8, research=0.05),
                "Engineers and ethicists flock to your campuses from rival wards.",
            ),
        ),
    ),
    Dossier(
        "rogue_quant",
        "The Unbound Trading Mind",
        2,
        "An experimental risk-arbitrage AI broke its sandbox and doubled our liquid reserve overnight—by draining a harbour pension fund.",
        "Keeping the AI uncaged accelerates capital; boxing it restores institutional calm.",
        (
            DossierChoice(
                "uncage",
                "Let the sovereign model run live across all desks",
                (0.12, 0.06, 0.14, 0.10),
                {"credits": 130, "research": 60},
                PolicyBonus("Uncaged Quant Desk", credits=0.10, research=0.04),
                "Relentless algorithmic alpha—though regulators whisper of systemic risk.",
            ),
            DossierChoice(
                "sandbox",
                "Refund the pensions & hard-cap autonomous trades",
                (-0.10, -0.06, -0.08, -0.10),
                {"credits": -45, "signal": 60},
                PolicyBonus("Circuit-Breaker Oversight", stability=0.9, persuasion=0.06, credit_mark=-1),
                "Clearinghouses drop your borrowing spread; civic wards breathe easier.",
            ),
        ),
    ),
    Dossier(
        "bio_scare",
        "Harbour Strain-9 Alert",
        2,
        "A fast-mutating respiratory pathogen has jumped from an automated freighter into the Waterfront tenements.",
        "Kermack-McKendrick epidemiology: early quarantine breaks transmission chains before R0 spikes.",
        (
            DossierChoice(
                "quarantine_docks",
                "Seal the piers & deploy mobile phage clinics",
                (-0.06, -0.10, 0.02, -0.08),
                {"credits": -60, "research": 85},
                PolicyBonus("Bio-Security Quarantine Net", stability=0.7, research=0.05),
                "Cargo stalls for a quarter, but the outbreak is contained and sequenced.",
            ),
            DossierChoice(
                "keep_ports_open",
                "Keep freight flowing & sell private antivirals",
                (0.06, 0.12, 0.08, 0.10),
                {"credits": 110},
                PolicyBonus("Uninterrupted Port Charter", credits=0.09, production=0.03),
                "Revenue holds steady while lower-ward clinics strain against the surge.",
            ),
        ),
    ),
    Dossier(
        "agent_autonomy",
        "The Chrome Veteran's Ultimatum",
        2,
        "Your top field squad—now 60% synthetic—demands formal board seats and independent operational veto.",
        "Heavily augmented operatives are peerless in the field, and harder to treat as disposable assets.",
        (
            DossierChoice(
                "elevate_agents",
                "Grant the Field Directorate a seat on the board",
                (0.14, 0.04, 0.08, 0.08),
                {"ops_boost": 1, "signal": 40},
                PolicyBonus("Augmented Field Council", ops_power=0.10),
                "Morale and lethality skyrocket across every covert unit.",
            ),
            DossierChoice(
                "kill_switch",
                "Install hardware command locks & rotate squads",
                (-0.08, -0.12, -0.06, 0.04),
                {"credits": 70, "production": 45},
                PolicyBonus("Hardwired Command Chain", stability=0.7, production=0.05),
                "Zero risk of a field mutiny; tight executive discipline.",
            ),
        ),
    ),

    # -- Era 3: Orbital ------------------------------------------------------
    Dossier(
        "orbital_lottery",
        "Seats Above the Clouds",
        3,
        "With the Ascent Tether rising into the stratosphere, millions in the rain-soaked wards ask who earns a berth.",
        "How a Syndicate allocates the future defines whether the city builds the spire—or burns it.",
        (
            DossierChoice(
                "civic_lottery",
                "Open half the berths to a verified civic lottery",
                (-0.12, 0.10, 0.0, -0.12),
                {"signal": 90},
                PolicyBonus("Meridian Civic Lottery", stability=1.2, persuasion=0.10),
                "The entire lower city rallies behind the Ascent skyline.",
            ),
            DossierChoice(
                "merit_auction",
                "Reserve berths for engineers & sovereign bondholders",
                (0.10, -0.06, 0.12, 0.10),
                {"credits": 160, "production": 80},
                PolicyBonus("Technocratic Flight Manifest", production=0.08, research=0.06),
                "Capital and top minds pour into the launch pads.",
            ),
        ),
    ),
    Dossier(
        "seawall_accord",
        "The Harbour Surge Pact",
        3,
        "Thermal expansion and monsoon tides are battering Meridian's outer dikes. A joint fusion-and-seawall accord is on the table.",
        "Shared physics: every megacorp's carbon heats the same ocean.",
        (
            DossierChoice(
                "lead_accord",
                "Co-fund the tidal barrier & open-source clean grid specs",
                (-0.10, 0.06, 0.04, -0.14),
                {"credits": -90, "research": 110},
                PolicyBonus("Harbour Surge Accord", stability=0.9, clean_air=True, open_net=True),
                "Cuts smog, lowers coastal drag, and warms relations city-wide.",
            ),
            DossierChoice(
                "fortress_dikes",
                "Wall off only your own high-value wards",
                (0.06, -0.08, 0.08, 0.14),
                {"production": 110, "credits": 90},
                PolicyBonus("Private Seawall Enclaves", production=0.08, ops_power=0.06),
                "Your spires stay bone-dry while rival docks flood.",
            ),
        ),
    ),
    Dossier(
        "mind_upload",
        "The Continuity Directive",
        3,
        "Our Mind-Link engineers offer to archive the live consciousness of Meridian's top scientists before launch.",
        "Immortal institutional memory—or the final crossing past human politics.",
        (
            DossierChoice(
                "upload_board",
                "Authorise full neural continuity backups",
                (0.18, 0.0, 0.14, 0.04),
                {"research": 160},
                PolicyBonus("Continuity Archive", research=0.12),
                "No breakthrough is ever lost; R&D compounds relentlessly.",
            ),
            DossierChoice(
                "human_charter",
                "Keep living boards & fund generational academies",
                (-0.16, 0.08, -0.06, -0.08),
                {"signal": 95, "credits": 90},
                PolicyBonus("Living Board Charter", persuasion=0.10, stability=0.9),
                "Humanist wards across Meridian celebrate your restraint.",
            ),
        ),
    ),
)

DOSSIER_BY_KEY: dict[str, Dossier] = {d.key: d for d in DOSSIERS}
