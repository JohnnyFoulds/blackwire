"""Corporate Clearinghouse Credit: borrowing, dynamic rates, rollover & default."""

from __future__ import annotations

from .doctrine import REGIMES, consolidation_bonus

MIN_RATE = 0.025
BASE_RATE = 0.075
MAX_INTEREST_SHARE = 0.38
MAX_DEBT_MULTIPLE = 8.0
DEFAULT_FREEZE_TURNS = 10
DEFAULT_STABILITY_TURNS = 6
DEFAULT_STABILITY_PENALTY = 2.5


def borrowing_rate(
    regime: str,
    regime_age: int,
    in_transition: bool,
    active_wars: int,
    defaults: int,
    credit_mark: int,
    financial_cores: int,
    bond_bonus: bool = False,
) -> float:
    spec = REGIMES[regime]
    cons = consolidation_bonus(regime, regime_age)
    r = (
        BASE_RATE
        + spec.credit_rate_delta
        - 0.008 * cons
        + (0.025 if in_transition else 0.0)
        + 0.015 * active_wars
        + 0.03 * defaults
        + 0.01 * credit_mark
        - min(0.02, 0.006 * financial_cores)
        - (0.02 if bond_bonus else 0.0)
    )
    return max(MIN_RATE, round(r, 4))


def credit_limit(gross_income: float, rate: float) -> float:
    if gross_income <= 0 or rate <= 0:
        return 0.0
    mult = min(MAX_DEBT_MULTIPLE, MAX_INTEREST_SHARE / rate)
    return round(mult * gross_income, 1)
