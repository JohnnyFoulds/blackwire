"""District skyline upgrades, security forces, and Orbital Ascent projects."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, field
from types import MappingProxyType

ASCENT_PARTS: tuple[str, ...] = ("tether_core", "fusion_thruster", "mind_link_vault")
ASCENT_LAUNCH_TURNS = 6

STANDING_ORDERS: tuple[str, ...] = (
    "none",
    "security",      # keep garrison up to target automatically
    "credits",       # build credit & trade upgrades first
    "research",      # build R&D & persuasion upgrades first
    "clean",         # prioritise scrubbers & bio-clinics
)


@dataclass(frozen=True)
class Upgrade:
    key: str
    name: str
    kind: str  # "building", "unit", "project"
    cost: int
    requires: str | None = None
    upkeep: float = 0.0
    flat: Mapping[str, float] = field(default_factory=dict)
    percent: Mapping[str, float] = field(default_factory=dict)
    description: str = ""

    def __post_init__(self) -> None:
        object.__setattr__(self, "flat", MappingProxyType(dict(self.flat)))
        object.__setattr__(self, "percent", MappingProxyType(dict(self.percent)))


def _b(key, name, cost, req, upkeep, flat=None, pct=None, desc="") -> Upgrade:
    return Upgrade(key, name, "building", cost, req, upkeep, flat or {}, pct or {}, desc)


UPGRADES: tuple[Upgrade, ...] = (
    # Repeatable security unit
    Upgrade("security_unit", "Enforcer Squad", "unit", 28, description="Adds +1 Security Garrison to defend against Takeovers and Sabotage."),
    # District buildings (visibly change skyline & lights!)
    _b("clearinghouse", "Clearinghouse Tower", 55, None, 1.5, {"credits": 4}, {"credits": 0.25}, "Automated trading floor (+4 credits, +25% district credits)."),
    _b("relay_spire", "Neon Broadcast Spire", 50, None, 1.5, {"persuasion": 5, "stability": 1}, {"persuasion": 0.30}, "Projects corporate signal across neighbouring wards (+5 persuasion, +30%)."),
    _b("security_grid", "Firewall Perimeter", 60, "riot_telemetry", 1.5, {"stability": 1.5}, {"defence": 0.55}, "Laser checkpoints & counter-drone turrets (+55% defence against ops)."),
    _b("server_farm", "Quantum Server Farm", 75, "civic_broadband", 2.0, {"research": 5}, {"research": 0.30}, "Liquid-cooled compute racks (+5 R&D, +30% district R&D)."),
    _b("auto_foundry", "Automated Foundry", 80, "smart_grid", 2.5, {"production": 6}, {"production": 0.35}, "Robotic assembly stacks (+6 production, +35% production; adds smog)."),
    _b("bio_clinic", "Bio-Clinic & Scrubbers", 70, "urban_clinics", 2.0, {"stability": 2.5}, {"smog_cut": 0.45}, "Cuts local smog by 45%, lowers bio-outbreak R0 by 40%, +2.5 stability."),
    _b("neural_hub", "Neural Persuasion Hub", 110, "persuadertron", 3.0, {"persuasion": 9, "research": 3}, {"persuasion": 0.40}, "High-power Persuadertron broadcast tower (+9 persuasion, +40%)."),
    _b("fusion_substation", "Fusion Sub-Station", 125, "modular_fission", 3.0, {"production": 5, "credits": 4}, {"carbon_cut": 0.50, "smog_cut": 0.40}, "Clean high-density power (halves district carbon & cuts smog 40%)."),
    _b("orbital_pad", "Private Orbital Pad", 190, "orbital_tether", 5.0, {"production": 4, "credits": 4}, {}, "Enables building Orbital Ascent parts in this district (not needed in Meridian Spire)."),
    # Orbital Ascent Projects (3 parts -> 6-turn launch countdown -> Victory)
    Upgrade("tether_core", "Ascent: Tether Core", "project", 420, "orbital_tether", description="Orbital counterweight & climber cable anchored to the upper atmosphere."),
    Upgrade("fusion_thruster", "Ascent: Fusion Drive", "project", 460, "tokamak_fusion", description="High-impulse fusion propulsion array for geostationary exodus."),
    Upgrade("mind_link_vault", "Ascent: Mind-Link Vault", "project", 460, "mind_vaults", description="Continuity core carrying your Syndicate's board, science, and archives."),
)

UPGRADE_BY_KEY: Mapping[str, Upgrade] = MappingProxyType({u.key: u for u in UPGRADES})
