"""Cyberpunk R&D Tree: 24 technologies across 4 eras (Grid -> Cyber -> Neuro -> Orbital).

Every tech has a 4D Doctrine ``affinity`` (research speed bonus up to +-20%)
and a ``shift`` (adopting ideas reshapes corporate culture). Also supports
Comin-Hobijn diffusion (up to 30% cheaper when rivals already deploy it).
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from types import MappingProxyType

from .doctrine import Doctrine

ERAS: tuple[str, ...] = ("Grid", "Cyber", "Neuro", "Orbital")
ERA_YEARS: tuple[int, ...] = (2042, 2055, 2068, 2080)
ERA_COST: tuple[int, ...] = (120, 320, 720, 1450)

AFFINITY_STRENGTH = 0.20
DIFFUSION_STRENGTH = 0.30
SHIFT_SCALE = 0.55

EFFECT_KEYS = (
    "credits",
    "production",
    "research",
    "persuasion",
    "stability",
    "ops_power",
    "ops_bandwidth",
    "productivity",
    "smog",
    "carbon",
    "contagion",
)


@dataclass(frozen=True)
class Tech:
    key: str
    name: str
    era: int
    requires: tuple[str, ...]
    affinity: tuple[float, float, float, float]
    shift: tuple[float, float, float, float]
    effects: Mapping[str, float]
    lore: str
    cost: int = field(init=False)

    def __post_init__(self) -> None:
        object.__setattr__(self, "cost", ERA_COST[self.era])
        object.__setattr__(self, "effects", MappingProxyType(dict(self.effects)))
        unknown = set(self.effects) - set(EFFECT_KEYS)
        if unknown:
            raise ValueError(f"{self.key}: unknown effect keys {sorted(unknown)}")

    @property
    def era_name(self) -> str:
        return ERAS[self.era]


def _t(key, name, era, reqs, aff, sh, fx, lore) -> Tech:
    return Tech(key, name, era, tuple(reqs), aff, sh, fx, lore)


# Vector order: (ethos[Hum->Trans], control[Surv->Free], velocity[Cartel->Accel], methods[Soft->Extract])
TECHS: tuple[Tech, ...] = (
    # -- Era 0: Grid (2042) --------------------------------------------------
    _t("smart_grid", "Smart Microgrids", 0, [], (0.1, -0.2, 0.3, -0.1), (0.02, -0.04, 0.05, 0.0),
       {"production": 0.12, "carbon": 0.10}, "Load-balanced power corridors keep every spire humming through the monsoon."),
    _t("civic_broadband", "Civic Dataspine", 0, [], (0.2, 0.5, 0.4, -0.3), (0.04, 0.08, 0.06, -0.05),
       {"persuasion": 0.18, "research": 0.08}, "Every billboard, kiosk, and handset wired into one low-latency feed."),
    _t("offshore_clearing", "Dark Clearinghouses", 0, [], (0.0, 0.6, 0.2, 0.4), (0.0, 0.10, 0.04, 0.06),
       {"credits": 0.18}, "Encrypted ledgers move capital faster than any auditor can trace."),
    _t("riot_telemetry", "Predictive Policing", 0, [], (0.2, -0.8, 0.1, 0.3), (0.04, -0.12, 0.02, 0.05),
       {"stability": 1.2, "ops_power": 0.12}, "Drone cameras flag a strike six hours before the first brick is thrown."),
    _t("heavy_synfuel", "Synfuel Furnaces", 0, [], (-0.2, -0.2, 0.4, 0.7), (-0.03, -0.03, 0.05, 0.10),
       {"production": 0.22, "productivity": 0.15, "smog": 0.35, "carbon": 0.35}, "Cheap cracked hydrocarbons keep the foundries running round the clock."),
    _t("urban_clinics", "Street Bio-Clinics", 0, [], (-0.7, 0.2, -0.2, -0.6), (-0.10, 0.04, -0.03, -0.08),
       {"stability": 1.0, "persuasion": 0.12, "contagion": -0.25}, "Clean needles and filtered water buy loyalty faster than riot shields."),

    # -- Era 1: Cyber (2055) -------------------------------------------------
    _t("cyber_augments", "Agent Cybernetics", 1, ["riot_telemetry"], (0.8, -0.1, 0.5, 0.5), (0.12, -0.02, 0.06, 0.08),
       {"ops_power": 0.30}, "Sub-dermal optics, reflex boosters, and titanium weave under a rain-soaked coat."),
    _t("persuadertron", "Persuadertron Array", 1, ["civic_broadband"], (0.4, -0.3, 0.4, -0.2), (0.06, -0.05, 0.06, -0.04),
       {"persuasion": 0.28}, "Narrow-beam acoustic and visual framing that bends whole blocks to your banner."),
    _t("automated_docks", "Autonomous Freight", 1, ["smart_grid", "offshore_clearing"], (0.3, 0.3, 0.6, 0.2), (0.04, 0.05, 0.08, 0.03),
       {"credits": 0.20, "production": 0.12, "productivity": 0.20}, "Self-piloting container barges unload in total darkness without a union steward in sight."),
    _t("zero_day_market", "Zero-Day Brokerage", 1, ["offshore_clearing", "civic_broadband"], (0.3, 0.7, 0.4, 0.4), (0.04, 0.10, 0.06, 0.06),
       {"research": 0.15, "ops_bandwidth": 1.0}, "Buy a rival's encryption keys before breakfast; drain their labs by noon."),
    _t("scrubber_towers", "Atmospheric Scrubbers", 1, ["smart_grid", "urban_clinics"], (-0.5, 0.1, 0.2, -0.7), (-0.08, 0.02, 0.03, -0.10),
       {"stability": 1.0, "smog": -0.35}, "Towering electrostatic filters chew the yellow haze out of lower-tier air."),
    _t("modular_fission", "Micro-Fission Cores", 1, ["smart_grid", "heavy_synfuel"], (0.5, -0.2, 0.5, 0.2), (0.06, -0.03, 0.06, 0.03),
       {"production": 0.20, "productivity": 0.20, "smog": -0.20, "carbon": -0.30}, "Sealed thorium-salt cores buried beneath every substation cut smoke and coal."),

    # -- Era 2: Neuro (2070) -------------------------------------------------
    _t("neural_lace", "Neural Lace Links", 2, ["cyber_augments", "persuadertron"], (0.9, 0.0, 0.8, 0.1), (0.14, 0.0, 0.10, 0.02),
       {"research": 0.22, "ops_power": 0.25, "productivity": 0.25}, "Thoughts compile directly to mesh packets; squads move as one mind."),
    _t("memetic_engines", "Synthetic Culture", 2, ["persuadertron", "zero_day_market"], (0.3, 0.4, 0.6, -0.4), (0.04, 0.06, 0.08, -0.06),
       {"persuasion": 0.35, "credits": 0.12}, "Real-time narrative models tailor a different dream to every street corner."),
    _t("panoptic_ai", "Sentinel Mesh AI", 2, ["riot_telemetry", "cyber_augments"], (0.6, -0.9, 0.4, 0.4), (0.08, -0.14, 0.05, 0.06),
       {"stability": 1.8, "ops_power": 0.22}, "A city-wide predictive lattice that spots rival agents by their gait in the rain."),
    _t("civic_dividends", "Algorithmic Commons", 2, ["urban_clinics", "automated_docks"], (-0.8, 0.5, -0.2, -0.8), (-0.12, 0.08, -0.03, -0.12),
       {"stability": 1.8, "persuasion": 0.22, "credits": 0.08}, "Automated port royalties paid straight to ward residents keep streets calm and loyal."),
    _t("phage_medicine", "Targeted Phage Suites", 2, ["urban_clinics", "scrubber_towers"], (-0.4, 0.2, 0.5, -0.5), (-0.06, 0.03, 0.06, -0.06),
       {"stability": 1.0, "contagion": -0.45}, "Custom-printed bacteriophages extinguish urban bio-outbreaks in forty-eight hours."),
    _t("quantum_ledgers", "Quantum Derivatives", 2, ["automated_docks", "zero_day_market"], (0.5, 0.6, 0.7, 0.3), (0.06, 0.08, 0.09, 0.04),
       {"credits": 0.28, "productivity": 0.25}, "Sub-millisecond arbitrage turns the entire harbour into a liquidity engine."),

    # -- Era 3: Orbital (2080) -----------------------------------------------
    _t("tokamak_fusion", "Compact Fusion Grid", 3, ["modular_fission", "neural_lace"], (0.7, 0.0, 0.8, -0.1), (0.08, 0.0, 0.10, -0.02),
       {"production": 0.30, "productivity": 0.35, "smog": -0.35, "carbon": -0.55}, "Bottled starlight beneath the bay—abundant, silent, and zero-emission."),
    _t("orbital_tether", "Carbon-Nanotube Tether", 3, ["automated_docks", "tokamak_fusion"], (0.5, 0.0, 0.9, 0.2), (0.06, 0.0, 0.12, 0.03),
       {"production": 0.25, "credits": 0.15}, "A ribbon braided from Meridian Spire into geostationary night."),
    _t("ghost_protocol", "Ghost Squad Protocol", 3, ["neural_lace", "zero_day_market"], (0.6, 0.2, 0.6, 0.7), (0.08, 0.03, 0.08, 0.10),
       {"ops_power": 0.40, "ops_bandwidth": 1.0}, "Optical-camo cloaks and autonomous micro-drones erase the line between heist and coup."),
    _t("mind_vaults", "Mind-Link Vaults", 3, ["neural_lace", "phage_medicine"], (0.9, 0.1, 0.8, -0.1), (0.12, 0.02, 0.10, -0.02),
       {"research": 0.30, "persuasion": 0.15}, "Cryo-neural continuity pods built to survive the long climb beyond Earth's gravity well."),
    _t("arcology_biosphere", "Closed-Loop Arcologies", 3, ["scrubber_towers", "civic_dividends"], (-0.6, 0.1, 0.4, -0.6), (-0.08, 0.02, 0.05, -0.08),
       {"stability": 2.2, "production": 0.15, "smog": -0.25}, "Self-contained sky-wards immune to storm surge, smog, and street contagion."),
    _t("sovereign_ai", "Boardroom Sovereign AI", 3, ["quantum_ledgers", "memetic_engines"], (0.8, 0.1, 0.9, 0.2), (0.10, 0.02, 0.12, 0.03),
       {"research": 0.25, "credits": 0.22, "productivity": 0.35}, "An executive mind that models every district, every rival, and every loan ten moves ahead."),
)

TECH_BY_KEY: Mapping[str, Tech] = MappingProxyType({t.key: t for t in TECHS})


def validate_tree() -> None:
    if len(TECH_BY_KEY) != len(TECHS):
        raise ValueError("Duplicate tech keys.")
    for tech in TECHS:
        for req in tech.requires:
            if req not in TECH_BY_KEY:
                raise ValueError(f"{tech.key} requires unknown tech {req}")
            if TECH_BY_KEY[req].era > tech.era:
                raise ValueError(f"{tech.key} requires later-era tech {req}")


def available_techs(known: Iterable[str]) -> list[Tech]:
    k = set(known)
    return [t for t in TECHS if t.key not in k and all(r in k for r in t.requires)]


def research_rate(tech: Tech, doctrine: Doctrine) -> float:
    return 1.0 + AFFINITY_STRENGTH * doctrine.affinity(tech.affinity)


def diffused_cost(tech: Tech, contact_share: float) -> float:
    s = min(max(contact_share, 0.0), 1.0)
    return tech.cost * (1.0 - DIFFUSION_STRENGTH * s)


def summed_effects(known: Iterable[str]) -> dict[str, float]:
    totals = {k: 0.0 for k in EFFECT_KEYS}
    for key in sorted(known):
        for eff, val in TECH_BY_KEY[key].effects.items():
            totals[eff] += val
    return totals
