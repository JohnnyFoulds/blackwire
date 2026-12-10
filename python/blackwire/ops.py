"""Directed 4-Agent Covert Operations (zero twitch micro, transparent odds).

Every Syndicate commands an upgradeable 4-Agent Field Squad. Instead of
frantic real-time shooting, players inspect exact success odds and dispatch
operations onto target districts—triggering dramatic isometric animations on
the 3D map (EMP blackouts, Persuadertron pulses, neon takeover bursts).
"""

from __future__ import annotations

from dataclasses import dataclass

OP_TYPES: dict[str, dict] = {
    "persuade": {
        "key": "persuade",
        "name": "Persuadertron Surge",
        "cost": 35,
        "target": "any_non_self",
        "desc": "Deploys acoustic & neural beacons: massive local Persuasion pulse and -2.5 enemy loyalty.",
    },
    "heist": {
        "key": "heist",
        "name": "Data Heist",
        "cost": 40,
        "target": "rival",
        "desc": "Infiltrates rival servers to siphon R&D progress directly into your active research.",
    },
    "sabotage": {
        "key": "sabotage",
        "name": "Grid Sabotage",
        "cost": 45,
        "target": "rival",
        "desc": "Triggers an EMP blackout for 4 turns: halves target defence & revenue (visible blackout on map).",
    },
    "takeover": {
        "key": "takeover",
        "name": "Hostile Takeover",
        "cost": 85,
        "target": "any_non_self",
        "desc": "Direct 4-agent strike to seize control of an adjacent or networked district.",
    },
    "counterintel": {
        "key": "counterintel",
        "name": "Counter-Intel Sweep",
        "cost": 30,
        "target": "own",
        "desc": "Purges 55% of foreign Persuasion, restores +2.5 loyalty, and hardens district for 3 turns.",
    },
}


@dataclass(frozen=True)
class OpOdds:
    op_type: str
    attack: float
    defence: float
    chance: float  # 0..1
    cost: int
    reachable: bool
    reason: str = ""

    def to_dict(self) -> dict:
        return {
            "opType": self.op_type,
            "attack": round(self.attack, 2),
            "defence": round(self.defence, 2),
            "chance": round(self.chance, 3),
            "cost": self.cost,
            "reachable": self.reachable,
            "reason": self.reason,
        }


def success_probability(attack: float, defence: float, ratio_needed: float = 1.0) -> float:
    """Closed-form P(attack * u1 > ratio_needed * defence * u2) with u1, u2 ~ U[0.75, 1.25].

    Exact analytical integral so displayed odds match the simulation roll identically.
    """
    if attack <= 0:
        return 0.0
    if defence <= 0:
        return 1.0
    # k = (ratio_needed * defence) / attack; we want P(u1 / u2 > k) on [0.75, 1.25]^2
    lo, hi = 0.75, 1.25
    span = hi - lo  # 0.5
    k = (ratio_needed * defence) / attack
    if k <= lo / hi:
        return 1.0
    if k >= hi / lo:
        return 0.0
    # Integrate area where u1 > k * u2 inside [lo, hi]^2
    # Split cleanly using exact trapezoid/triangle areas
    if k <= 1.0:
        # Complement: u1 <= k * u2, triangle/trapezoid near top-left where u2 > lo/k
        # u2 goes from lo/k to hi -> u1 in [lo, k*u2]
        # Wait: at u2 = lo/k, k*u2 = lo; at u2 = hi, k*u2 = k*hi <= hi
        y0 = lo / k
        # Area where u1 <= k*u2 is 0.5 * (hi - y0) * (k * hi - lo)
        fail_area = 0.5 * (hi - y0) * (k * hi - lo)
        return float(max(0.0, min(1.0, 1.0 - fail_area / (span * span))))
    else:
        # u1 > k * u2 -> u2 < u1 / k; u1 goes from k*lo to hi, u2 in [lo, u1/k]
        x0 = k * lo
        win_area = 0.5 * (hi - x0) * (hi / k - lo)
        return float(max(0.0, min(1.0, win_area / (span * span))))
