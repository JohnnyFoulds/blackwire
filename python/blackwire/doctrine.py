"""Corporate Doctrine & Regimes: 4-axis ideological physics for BLACKWIRE.

Axes in [-1, 1]^4:
  ethos     : Humanist (-1)      <-> Transhumanist (+1)
  control   : Surveillance (-1)  <-> Free Zone (+1)
  velocity  : Cartel (-1)        <-> Accelerationism (+1)
  methods   : Soft Power (-1)    <-> Extraction (+1)

Each pole carries balanced trade-offs. Crossing regime bands (with +-0.05
hysteresis) triggers a Restructuring (reform) or Boardroom Coup (revolution).
Each regime family unlocks one distinct active Executive Decree on cooldown.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass

import numpy as np


@dataclass(frozen=True)
class Axis:
    key: str
    negative: str
    positive: str


AXES: tuple[Axis, ...] = (
    Axis("ethos", "Humanist", "Transhumanist"),
    Axis("control", "Surveillance", "Free Zone"),
    Axis("velocity", "Cartel", "Accelerationist"),
    Axis("methods", "Soft Power", "Extraction"),
)
AXIS_COUNT = len(AXES)
_MAX_NORM = float(np.sqrt(AXIS_COUNT))
_AXIS_INDEX = {a.key: i for i, a in enumerate(AXES)}

REGIME_MARGIN = 0.05
CONSOLIDATION_STEP = 8
TRANSITION_REFORM_TURNS = 2
TRANSITION_COUP_TURNS = 4
TRANSITION_STABILITY_PENALTY = 2.0

_POLE_ADJECTIVES = {
    "Humanist": "civic-minded",
    "Transhumanist": "augmented",
    "Surveillance": "panoptic",
    "Free Zone": "deregulated",
    "Cartel": "entrenched",
    "Accelerationist": "hyper-scaling",
    "Soft Power": "persuasive",
    "Extraction": "predatory",
}


def as_vector(values: Iterable[float]) -> np.ndarray:
    vec = np.asarray(list(values), dtype=np.float64)
    if vec.shape != (AXIS_COUNT,):
        raise ValueError(f"Doctrine requires {AXIS_COUNT} values, got {vec.shape}.")
    return np.clip(vec, -1.0, 1.0)


class Doctrine:
    """Immutable 4-axis Corporate Doctrine."""

    __slots__ = ("_vector",)

    def __init__(self, values: Iterable[float] = (0.0, 0.0, 0.0, 0.0)) -> None:
        self._vector = as_vector(values)
        self._vector.setflags(write=False)

    @property
    def vector(self) -> np.ndarray:
        return self._vector

    def __getitem__(self, axis: int | str) -> float:
        if isinstance(axis, str):
            axis = _AXIS_INDEX[axis]
        return float(self._vector[axis])

    def to_list(self) -> list[float]:
        return [round(float(v), 4) for v in self._vector]

    def affinity(self, direction: Iterable[float]) -> float:
        target = as_vector(direction)
        length = float(np.linalg.norm(target))
        if length == 0.0:
            return 0.0
        return float(np.dot(self._vector, target / length) / _MAX_NORM)

    def distance(self, other: Doctrine) -> float:
        return float(np.linalg.norm(self._vector - other._vector) / (2.0 * _MAX_NORM))

    def shifted(self, delta: Iterable[float], rate: float = 1.0) -> Doctrine:
        return Doctrine(self._vector + rate * np.asarray(list(delta), dtype=np.float64))

    def toward(self, other: Doctrine, rate: float) -> Doctrine:
        return Doctrine(self._vector + rate * (other._vector - self._vector))

    def dominant_poles(self, threshold: float = 0.22) -> list[str]:
        order = np.argsort(-np.abs(self._vector))
        poles = []
        for idx in order:
            val = float(self._vector[idx])
            if abs(val) >= threshold:
                ax = AXES[int(idx)]
                poles.append(ax.positive if val > 0 else ax.negative)
        return poles

    def strongest_pole(self) -> str:
        idx = max(range(AXIS_COUNT), key=lambda i: (abs(float(self._vector[i])), -i))
        return AXES[idx].positive if self._vector[idx] >= 0 else AXES[idx].negative

    def describe(self) -> str:
        adjs = [_POLE_ADJECTIVES[p] for p in self.dominant_poles()[:2]]
        return " and ".join(adjs) if adjs else "pragmatic"

    def within(self, regime: str, margin: float = 0.0) -> bool:
        for axis, op, bound in _BANDS[regime]:
            val = float(self._vector[_AXIS_INDEX[axis]])
            if op == "le" and not val <= bound + margin:
                return False
            if op == "lt" and not val < bound + margin:
                return False
            if op == "ge" and not val >= bound - margin:
                return False
            if op == "gt" and not val > bound - margin:
                return False
        return True

    def regime(self, current: str | None = None, margin: float = 0.0) -> str:
        if current is not None and margin > 0.0 and current in _BANDS and self.within(current, margin):
            return current
        return next(name for name, _ in REGIME_BANDS if self.within(name, 0.0))


# 8 Syndicate Regimes across 3 Families:
#   panopticon (control <= -0.30)  -> Decree: Martial Lockdown
#   charter    (control >= +0.30)  -> Decree: Syndicate Bond Issue
#   directorate (intermediate)     -> Decree: Shadow Signal Surge
REGIME_BANDS: tuple[tuple[str, tuple[tuple[str, str, float], ...]], ...] = (
    ("Cyber-Panopticon", (("control", "le", -0.30), ("ethos", "ge", 0.25))),
    ("Iron Cartel", (("control", "le", -0.30), ("ethos", "lt", 0.25), ("methods", "ge", 0.25))),
    ("Security Directorate", (("control", "le", -0.30), ("ethos", "lt", 0.25), ("methods", "lt", 0.25))),
    ("Free-Market Charter", (("control", "ge", 0.30), ("ethos", "ge", 0.15))),
    ("Civic Compact", (("control", "ge", 0.30), ("ethos", "lt", 0.15), ("methods", "le", -0.15))),
    ("Black-Market Guild", (("control", "ge", 0.30), ("ethos", "lt", 0.15), ("methods", "gt", -0.15))),
    ("Apex Conglomerate", (("control", "gt", -0.30), ("control", "lt", 0.30), ("velocity", "ge", 0.35))),
    ("Holding Syndicate", (("control", "gt", -0.30), ("control", "lt", 0.30), ("velocity", "lt", 0.35))),
)
_BANDS = dict(REGIME_BANDS)


@dataclass(frozen=True)
class RegimeSpec:
    name: str
    family: str  # "panopticon", "charter", "directorate"
    decree_key: str
    decree_name: str
    decree_desc: str
    research: float = 0.0
    credits: float = 0.0
    production: float = 0.0
    persuasion: float = 0.0
    stability: float = 0.0
    ops_power: float = 0.0
    credit_rate_delta: float = 0.0
    consolidation_cap: int = 1
    summary: str = ""


REGIMES: dict[str, RegimeSpec] = {
    "Cyber-Panopticon": RegimeSpec(
        "Cyber-Panopticon",
        "panopticon",
        "martial_lockdown",
        "Martial Lockdown",
        "+3 stability & +35% op defence across all districts for 4 turns.",
        research=0.10,
        credits=-0.08,
        stability=1.0,
        credit_rate_delta=0.0,
        consolidation_cap=1,
        summary="Algorithmic surveillance paired with aggressive neural R&D.",
    ),
    "Iron Cartel": RegimeSpec(
        "Iron Cartel",
        "panopticon",
        "martial_lockdown",
        "Martial Lockdown",
        "+3 stability & +35% op defence across all districts for 4 turns.",
        production=0.10,
        persuasion=-0.10,
        ops_power=0.12,
        credit_rate_delta=0.0,
        consolidation_cap=1,
        summary="Industrial monopoly backed by private security enforcement.",
    ),
    "Security Directorate": RegimeSpec(
        "Security Directorate",
        "panopticon",
        "martial_lockdown",
        "Martial Lockdown",
        "+3 stability & +35% op defence across all districts for 4 turns.",
        stability=1.5,
        credits=-0.08,
        credit_rate_delta=0.0,
        consolidation_cap=1,
        summary="Orderly corporate wards kept quiet by tight civic oversight.",
    ),
    "Free-Market Charter": RegimeSpec(
        "Free-Market Charter",
        "charter",
        "bond_issue",
        "Syndicate Bond Issue",
        "Instant credit injection equal to 2.5 turns of net revenue at -2% interest spread for 5 turns.",
        credits=0.12,
        research=0.05,
        stability=-0.5,
        credit_rate_delta=-0.01,
        consolidation_cap=2,
        summary="Deregulated capital markets with deep institutional lender trust.",
    ),
    "Civic Compact": RegimeSpec(
        "Civic Compact",
        "charter",
        "bond_issue",
        "Syndicate Bond Issue",
        "Instant credit injection equal to 2.5 turns of net revenue at -2% interest spread for 5 turns.",
        persuasion=0.12,
        stability=0.5,
        production=-0.08,
        credit_rate_delta=-0.01,
        consolidation_cap=2,
        summary="Open civic boards that pull neighbouring wards through soft power.",
    ),
    "Black-Market Guild": RegimeSpec(
        "Black-Market Guild",
        "charter",
        "bond_issue",
        "Syndicate Bond Issue",
        "Instant credit injection equal to 2.5 turns of net revenue at -2% interest spread for 5 turns.",
        credits=0.10,
        ops_power=0.10,
        stability=-0.8,
        credit_rate_delta=-0.01,
        consolidation_cap=2,
        summary="Shadow brokers and underground tech fixers operating outside law.",
    ),
    "Apex Conglomerate": RegimeSpec(
        "Apex Conglomerate",
        "directorate",
        "signal_surge",
        "Shadow Signal Surge",
        "Doubles Persuasion broadcast output city-wide for 3 turns and grants +1 Op Bandwidth.",
        production=0.10,
        research=0.06,
        stability=-0.8,
        credit_rate_delta=0.01,
        consolidation_cap=1,
        summary="Hyper-scaling industrial tech combine racing for orbital dominance.",
    ),
    "Holding Syndicate": RegimeSpec(
        "Holding Syndicate",
        "directorate",
        "signal_surge",
        "Shadow Signal Surge",
        "Doubles Persuasion broadcast output city-wide for 3 turns and grants +1 Op Bandwidth.",
        credits=0.05,
        persuasion=0.05,
        credit_rate_delta=0.01,
        consolidation_cap=0,
        summary="Flexible corporate boardroom balanced between factions.",
    ),
}


@dataclass(frozen=True)
class DoctrineModifiers:
    research: float = 0.0
    credits: float = 0.0
    production: float = 0.0
    persuasion: float = 0.0
    ops_power: float = 0.0
    stability: float = 0.0
    relations: float = 0.0


def doctrine_modifiers(doctrine: Doctrine) -> DoctrineModifiers:
    """Balanced economic and covert modifiers across all 8 poles."""
    ethos, control, velocity, methods = doctrine.vector
    pos = lambda x: max(0.0, float(x))  # noqa: E731
    neg = lambda x: max(0.0, -float(x))  # noqa: E731
    return DoctrineModifiers(
        research=0.16 * pos(ethos) + 0.10 * pos(velocity),
        credits=0.16 * pos(control) + 0.08 * neg(velocity),
        production=0.16 * neg(ethos) + 0.12 * neg(control) + 0.08 * pos(velocity),
        persuasion=0.18 * neg(ethos) + 0.14 * neg(methods) + 0.08 * pos(control),
        ops_power=0.25 * pos(methods) + 0.08 * pos(ethos),
        stability=1.2 * neg(ethos) + 1.8 * neg(control) + 1.0 * neg(velocity) - 0.9 * pos(velocity) + 0.8 * neg(methods),
        relations=-14.0 * pos(methods) + 10.0 * neg(methods),
    )


def consolidation_bonus(regime_name: str, age: int) -> int:
    spec = REGIMES[regime_name]
    return min(spec.consolidation_cap, age // CONSOLIDATION_STEP)
