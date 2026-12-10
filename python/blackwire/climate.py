"""Climate physics: ported directly from Tellurion's HadCRUT5-fitted two-layer model.

Initialised to 2042 baseline conditions (~440 ppm CO2, +1.45 C above pre-industrial)
so Meridian's 50-year corporate energy race (2042-2092) runs on real physics:
  - 4-reservoir carbon cycle (Joos et al., 2013; Millar et al., 2017)
  - Radiative forcing F = 5.35 ln(C / 278.3) (Myhre et al., 1998)
  - Two-layer energy balance (Held et al., 2010; Geoffroy et al., 2013)
  - Natural AR(1) variability on its own isolated RNG stream
  - Storm-surge / coastal maintenance cost & global harvest pressure
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

JOOS_SHARES = (0.2173, 0.2240, 0.2824, 0.2763)
JOOS_TIMES = (1.0e6, 394.4, 36.54, 4.304)
GTC_PER_PPM = 2.124
CO2_PREINDUSTRIAL = 278.3
IRF100_PER_KELVIN = 4.165
IRF100_BASE = 34.30
IRF100_PER_UPTAKE = 0.002053
IRF100_MAX = 95.0

FORCING_CO2 = 5.35
FEEDBACK = 1.330
HEAT_CAPACITY_UPPER = 15.32
HEAT_CAPACITY_DEEP = 30.11
EXCHANGE = 0.5959
EFFICACY = 1.8
SUBSTEPS = 4

VARIABILITY_SD = 0.116
VARIABILITY_MEMORY = 0.50
SEA_LEVEL_RATE = 5.61  # mm/yr per K


def _irf100(alpha: float) -> float:
    total = 0.0
    for share, tau in zip(JOOS_SHARES, JOOS_TIMES, strict=True):
        scaled = alpha * tau
        total += share * scaled * (1.0 - math.exp(-100.0 / scaled))
    return total


def solve_alpha(target: float, guess: float = 0.45) -> float:
    target = min(max(target, 1.0), IRF100_MAX)
    lo, hi = 1e-3, 1e3
    alpha = min(max(guess, lo), hi)
    for _ in range(36):
        val = _irf100(alpha)
        if abs(val - target) < 1e-6:
            break
        if val < target:
            lo = alpha
        else:
            hi = alpha
        alpha = math.sqrt(lo * hi)
    return alpha


def co2_forcing(ppm: float) -> float:
    return FORCING_CO2 * math.log(max(ppm, CO2_PREINDUSTRIAL) / CO2_PREINDUSTRIAL)


@dataclass
class Climate:
    """Shared global atmosphere initialised to 2042 conditions."""

    # ~162 ppm above 278.3 = ~440.3 ppm CO2 (~344 GtC airborne)
    boxes: list[float] = field(default_factory=lambda: [148.0, 110.0, 68.0, 18.0])
    emitted: float = 720.0
    upper: float = 1.45  # K above pre-industrial in 2042
    deep: float = 0.65
    sea_level: float = 280.0  # mm above 1900 in 2042
    variability: float = 0.0
    alpha: float = 0.48

    @property
    def co2(self) -> float:
        return CO2_PREINDUSTRIAL + sum(self.boxes) / GTC_PER_PPM

    @property
    def uptake(self) -> float:
        return max(0.0, self.emitted - sum(self.boxes))

    @property
    def temperature(self) -> float:
        return self.upper + self.variability

    @property
    def storm_surge_drag(self) -> float:
        """Coastal seawall / logistics drag fraction on waterfront & dock income above 1.5 C."""
        excess = max(0.0, self.temperature - 1.5)
        return min(0.28, 0.08 * excess)

    def step_half_year(self, annual_emissions_gtc: float, shock: float = 0.0) -> None:
        """Advance 0.5 years (one BLACKWIRE turn = 2 quarters)."""
        dt_year = 0.5
        em = annual_emissions_gtc * dt_year
        target = IRF100_BASE + IRF100_PER_UPTAKE * self.uptake + IRF100_PER_KELVIN * self.upper
        self.alpha = solve_alpha(target, self.alpha)
        for i, (share, tau) in enumerate(zip(JOOS_SHARES, JOOS_TIMES, strict=True)):
            scaled = self.alpha * tau
            decay = math.exp(-dt_year / scaled)
            self.boxes[i] = self.boxes[i] * decay + share * annual_emissions_gtc * scaled * (1.0 - decay)
        self.emitted += em

        forcing = co2_forcing(self.co2)
        dt = dt_year / 2.0
        for _ in range(2):
            flow = EXCHANGE * (self.upper - self.deep)
            imbalance = forcing - FEEDBACK * self.upper - (EFFICACY - 1.0) * flow
            self.upper += (imbalance - flow) / HEAT_CAPACITY_UPPER * dt
            self.deep += flow / HEAT_CAPACITY_DEEP * dt

        mem = VARIABILITY_MEMORY ** dt_year
        self.variability = mem * self.variability + VARIABILITY_SD * math.sqrt(1.0 - mem * mem) * shock
        self.sea_level += SEA_LEVEL_RATE * self.upper * dt_year

    def to_dict(self) -> dict:
        return {
            "temperature": round(self.temperature, 2),
            "forced": round(self.upper, 2),
            "co2": round(self.co2, 1),
            "emitted": round(self.emitted, 1),
            "seaLevel": round(self.sea_level, 0),
            "stormDrag": round(self.storm_surge_drag, 3),
        }
