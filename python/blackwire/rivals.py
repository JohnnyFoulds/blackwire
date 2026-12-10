"""Pure-NumPy Online Contextual Bandit Rivals + Diplomatic Memory + Voiced CEOs.

Replaces scikit-learn's SGDRegressor at runtime with 15 lines of exact NumPy
L2-regularised SGD (squared loss, alpha=1e-3, constant step eta0=0.02),
eliminating ~25 MB of browser WASM download and ~1.5s warm-start import cost
while preserving transparent, live online learning.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import TYPE_CHECKING

import numpy as np

if TYPE_CHECKING:  # pragma: no cover
    from .game import Game, Syndicate

STRATEGIES: tuple[str, ...] = (
    "acquire",     # hostile takeovers & expansion
    "persuade",    # persuasion grid & media flips
    "research",    # R&D sprint & data heists
    "fortify",     # counter-intel, security & stability
    "extract",     # heavy credits, clearinghouses & buyouts
    "ascent",      # orbital spire & ascent parts rush
)

STRATEGY_LABELS = {
    "acquire": "Hostile Acquisition",
    "persuade": "Persuasion Blitz",
    "research": "R&D Acceleration",
    "fortify": "Counter-Intel Lockdown",
    "extract": "Capital Extraction",
    "ascent": "Orbital Ascent",
}

FEATURE_NAMES = (
    "bias",
    "district_share",
    "credit_rate",
    "research_share",
    "ops_ratio",
    "worst_relation",
    "era",
    "at_war",
    "smog_avg",
    "ethos",
    "control",
    "velocity",
    "methods",
)

DECISION_INTERVAL = 5
EXPLORATION_RATE = 0.12
REWARD_SCALE = 10.0

# Offline-calibrated baseline priors (subtle, scaled by difficulty lambda)
RIVAL_PRIORS: dict[str, list[float]] = {
    "acquire":  [0.14, -0.05, 0.04, -0.04,  0.18, -0.08,  0.02,  0.08, -0.02,  0.03, -0.03,  0.04,  0.14],
    "persuade": [0.12, -0.02, 0.03,  0.02, -0.04,  0.06,  0.04, -0.08, -0.04, -0.08,  0.04,  0.02, -0.12],
    "research": [0.13,  0.02, 0.05, -0.10, -0.02,  0.02,  0.08, -0.05, -0.03,  0.12,  0.02,  0.10, -0.02],
    "fortify":  [0.06,  0.04, 0.00,  0.00, -0.16, -0.10,  0.02,  0.16,  0.08, -0.02, -0.08, -0.04, -0.02],
    "extract":  [0.10,  0.04, -0.12, 0.00,  0.02,  0.02,  0.02, -0.02, -0.04,  0.00,  0.10, -0.04,  0.06],
    "ascent":   [-0.08, 0.10, 0.06,  0.12,  0.04,  0.00,  0.34, -0.06,  0.00,  0.08,  0.00,  0.12,  0.02],
}

POLE_VOICES = {
    "Humanist": "For the people in the wards:",
    "Transhumanist": "Our models are decisive:",
    "Surveillance": "Our sensors saw it coming:",
    "Free Zone": "The market has spoken:",
    "Cartel": "The old houses remember:",
    "Accelerationist": "You are already behind the curve:",
    "Soft Power": "There is a cleaner arrangement:",
    "Extraction": "Let's skip the pleasantries:",
}


class PureNumpySGD:
    """Exact L2-regularised online linear regressor in pure NumPy."""

    def __init__(self, n_features: int, alpha: float = 1e-3, eta0: float = 0.02) -> None:
        self.w = np.zeros(n_features, dtype=np.float64)
        self.alpha = alpha
        self.eta0 = eta0
        self.fitted = False

    def predict(self, x: np.ndarray) -> float:
        return float(np.dot(self.w, x))

    def partial_fit(self, x: np.ndarray, y: float) -> None:
        pred = float(np.dot(self.w, x))
        err = float(np.clip(pred - y, -10.0, 10.0))
        grad = err * x + self.alpha * self.w
        self.w = np.clip(self.w - self.eta0 * grad, -5.0, 5.0)
        self.fitted = True


@dataclass
class _Pending:
    strategy: str
    features: np.ndarray
    own_score: float
    rival_mean: float
    turn: int


@dataclass
class RivalMemory:
    """Remembers what another Syndicate actually did to us."""
    grudges: dict[int, float] = field(default_factory=dict)  # negative relation memory
    favours: dict[int, float] = field(default_factory=dict)  # positive memory
    last_reason: dict[int, str] = field(default_factory=dict)

    def record_hostile(self, other: int, amount: float, reason: str) -> None:
        self.grudges[other] = min(60.0, self.grudges.get(other, 0.0) + amount)
        self.last_reason[other] = reason

    def record_favour(self, other: int, amount: float, reason: str) -> None:
        self.favours[other] = min(40.0, self.favours.get(other, 0.0) + amount)
        self.last_reason[other] = reason

    def decay(self) -> None:
        for k in list(self.grudges):
            self.grudges[k] *= 0.96
            if self.grudges[k] < 0.5:
                del self.grudges[k]
        for k in list(self.favours):
            self.favours[k] *= 0.96
            if self.favours[k] < 0.5:
                del self.favours[k]

    def net(self, other: int) -> float:
        return self.favours.get(other, 0.0) - self.grudges.get(other, 0.0)


class AdaptiveDirector:
    """Learning AI CEO behind one rival Megacorporation."""

    def __init__(self, syndicate_id: int, inherit: float = 0.5) -> None:
        self.syndicate_id = syndicate_id
        self.models = {s: PureNumpySGD(len(FEATURE_NAMES)) for s in STRATEGIES}
        self.experience = {s: 0 for s in STRATEGIES}
        self.inherited = inherit > 0
        self.last_values: dict[str, float] = {}
        self._pending: _Pending | None = None
        self.memory = RivalMemory()
        if inherit > 0:
            for s, prior in RIVAL_PRIORS.items():
                self.models[s].w = float(inherit) * np.asarray(prior, dtype=np.float64)
                self.models[s].fitted = True

    def features(self, game: Game, syn: Syndicate) -> np.ndarray:
        own_d = [d for d in game.districts if d.owner == syn.id]
        total_d = max(len(game.districts), 1)
        tot_res = sum(game.last_research.values()) or 1.0
        res_share = game.last_research.get(syn.id, 0.0) / tot_res
        own_ops = game.squad_power(syn.id)
        others_ops = [game.squad_power(o.id) for o in game.syndicates if o.alive and o.id != syn.id]
        ops_ratio = own_ops / max(float(np.mean(others_ops)), 1.0) if others_ops else 1.0
        rels = [game.relation(syn.id, o.id) for o in game.syndicates if o.alive and o.id != syn.id]
        smog_avg = float(np.mean([d.last_smog for d in own_d])) / 5.0 if own_d else 0.0
        v = syn.doctrine.vector
        return np.array(
            [
                1.0,
                len(own_d) / total_d,
                float(np.clip(game.last_net_credits.get(syn.id, 0.0) / 80.0, -1.0, 1.5)),
                res_share,
                float(np.clip(np.log(max(ops_ratio, 0.1)), -1.5, 1.5)),
                (min(rels) / 100.0) if rels else 0.0,
                syn.era / 3.0,
                1.0 if game.enemies(syn.id) else 0.0,
                smog_avg,
                float(v[0]),
                float(v[1]),
                float(v[2]),
                float(v[3]),
            ],
            dtype=np.float64,
        )

    @staticmethod
    def convictions(syn: Syndicate, x: np.ndarray) -> dict[str, float]:
        ethos, control, velocity, methods = syn.doctrine.vector
        era_frac = x[6]
        at_war = x[7]
        ops_ratio = x[4]
        return {
            "acquire":  0.08 + 0.30 * methods + 0.14 * ops_ratio + 0.08 * at_war,
            "persuade": 0.08 - 0.24 * methods - 0.16 * ethos + 0.10 * control,
            "research": 0.10 + 0.24 * ethos + 0.16 * velocity,
            "fortify":  0.20 * at_war - 0.14 * ops_ratio - 0.12 * control,
            "extract":  0.06 + 0.22 * control + 0.10 * methods - 0.10 * velocity,
            "ascent":   -0.20 + 0.45 * era_frac + 0.15 * velocity + 0.10 * ethos,
        }

    def due(self, turn: int) -> bool:
        return turn % DECISION_INTERVAL == self.syndicate_id % DECISION_INTERVAL

    def decide(self, game: Game, syn: Syndicate, rng: np.random.Generator) -> tuple[str, str, bool]:
        """Learn from last window, pick new strategy, return (strategy, reason, flipped)."""
        x = self.features(game, syn)
        self._learn(game, syn)
        conv = self.convictions(syn, x)
        vals = {s: (self.models[s].predict(x) if self.models[s].fitted else 0.0) + conv[s] for s in STRATEGIES}
        self.last_values = {k: round(float(v), 3) for k, v in vals.items()}

        prev = syn.strategy
        if rng.random() < EXPLORATION_RATE:
            strat = STRATEGIES[int(rng.integers(len(STRATEGIES)))]
            reason = f"testing {STRATEGY_LABELS[strat]}"
        else:
            strat = max(STRATEGIES, key=lambda s: (vals[s], s))
            learned = vals[strat] - conv[strat]
            if self.experience[strat] == 0 and self.inherited:
                reason = f"draws on prior board data for {STRATEGY_LABELS[strat]} ({vals[strat]:+.2f})"
            elif learned >= conv[strat]:
                reason = f"learned {STRATEGY_LABELS[strat]} pays ({vals[strat]:+.2f})"
            else:
                reason = f"doctrine favours {STRATEGY_LABELS[strat]} ({vals[strat]:+.2f})"

        self._pending = _Pending(
            strategy=strat,
            features=x,
            own_score=game.score(syn.id),
            rival_mean=self._rival_mean(game, syn),
            turn=game.turn,
        )
        return strat, reason, (strat != prev and game.turn > 1)

    def _rival_mean(self, game: Game, syn: Syndicate) -> float:
        scores = [game.score(o.id) for o in game.syndicates if o.alive and o.id != syn.id]
        return float(np.mean(scores)) if scores else 1.0

    def _learn(self, game: Game, syn: Syndicate) -> None:
        p = self._pending
        if p is None:
            return
        own_g = (game.score(syn.id) - p.own_score) / max(p.own_score, 1.0)
        riv_g = (self._rival_mean(game, syn) - p.rival_mean) / max(p.rival_mean, 1.0)
        reward = REWARD_SCALE * (own_g - riv_g)
        self.models[p.strategy].partial_fit(p.features, reward)
        self.experience[p.strategy] += 1
        self._pending = None

    def voice_line(self, syn: Syndicate, topic: str, detail: str = "") -> str:
        opening = POLE_VOICES[syn.doctrine.strongest_pole()]
        templates = {
            "pivot": f"our analysts saw your moves; we are pivoting to {detail}.",
            "hostile": f"{detail} We are authorising covert retaliation.",
            "truce": f"both boards are bleeding credits. We propose a Trade & Non-Aggression Pact.",
            "treaty_accept": "our interests align this quarter. The pact is signed.",
            "treaty_refuse": f"relations stand too cold ({detail}). No deal.",
            "accord": "the bay is rising on all of us. We will sign the Emissions Accord.",
        }
        return f"{opening} {templates.get(topic, detail)}"

    def to_dict(self) -> dict:
        return {
            "values": self.last_values,
            "experience": dict(self.experience),
            "inherited": self.inherited,
            "grudges": {str(k): round(v, 1) for k, v in self.memory.grudges.items()},
        }
