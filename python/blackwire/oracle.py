"""Corporate Intelligence Oracle: real-time dominance probability forecast."""

from __future__ import annotations

from typing import TYPE_CHECKING

import numpy as np

if TYPE_CHECKING:  # pragma: no cover
    from .game import Game


def forecast(game: Game) -> dict[int, float]:
    """Compute normalised win probability for every living Syndicate."""
    living = [s for s in game.syndicates if s.alive]
    if not living:
        return {}
    if len(living) == 1:
        return {living[0].id: 1.0}

    total_d = max(len(game.districts), 1)
    scores = np.array([max(game.score(s.id), 1.0) for s in living], dtype=np.float64)
    score_shares = scores / scores.sum()
    res = np.array([max(game.last_research.get(s.id, 0.0), 0.1) for s in living], dtype=np.float64)
    res_shares = res / res.sum()
    ops = np.array([game.squad_power(s.id) for s in living], dtype=np.float64)
    ops_shares = ops / max(ops.sum(), 1.0)
    elapsed = min(1.0, game.turn / max(game.config.max_turns, 1))

    logits = []
    for i, s in enumerate(living):
        d_share = sum(1 for d in game.districts if d.owner == s.id) / total_d
        ascent_bonus = 0.65 * len(s.ascent_parts) + (2.4 if s.ascent_launched_turn is not None else 0.0)
        z = (
            -1.4
            + (2.4 + 2.8 * elapsed) * score_shares[i]
            + 2.6 * d_share
            + 1.0 * res_shares[i]
            + 0.9 * ops_shares[i]
            + 0.35 * s.era
            + ascent_bonus
        )
        logits.append(z)
    arr = np.asarray(logits, dtype=np.float64)
    probs = 1.0 / (1.0 + np.exp(-np.clip(arr, -12, 12)))
    probs = probs / probs.sum()
    return {s.id: round(float(probs[i]), 3) for i, s in enumerate(living)}
