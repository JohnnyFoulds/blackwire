"""Urban smog & Kermack-McKendrick bio-outbreaks for Meridian's dense wards."""

from __future__ import annotations

import math


def final_size(r0: float) -> float:
    """Solve z = 1 - exp(-R0 * z) for the infected share z in [0, 1]."""
    if r0 <= 1.0:
        return 0.0
    z = 1.0
    for _ in range(60):
        nxt = 1.0 - math.exp(-r0 * z)
        if abs(nxt - z) < 1e-7:
            return nxt
        z = nxt
    return z


def district_smog(
    base_smog: float,
    production: float,
    tech_smog: float,
    has_foundry: bool,
    has_clinic: bool,
    has_fusion: bool,
    clean_air_policy: bool,
) -> float:
    """Compute a district's smog index (0 to ~8). Cuts stability and raises outbreak risk."""
    intensity = max(0.05, 0.35 + tech_smog + (0.25 if has_foundry else 0.0))
    abatement = 1.0
    if has_clinic:
        abatement *= 0.55
    if has_fusion:
        abatement *= 0.60
    if clean_air_policy:
        abatement *= 0.65
    return max(0.0, (base_smog + 0.06 * production) * intensity * abatement)


def district_r0(
    population: int,
    smog: float,
    has_clinic: bool,
    tech_contagion: float,
    is_docks: bool,
) -> float:
    """Effective reproduction number R0 for a spontaneous urban bio-outbreak."""
    raw = 0.45 + 0.075 * population + 0.12 * smog + (0.22 if is_docks else 0.0)
    if has_clinic:
        raw *= 0.60
    raw *= max(0.25, 1.0 + tech_contagion)
    return max(0.0, raw)
