"""Persuasion Grid: cellular automaton diffusing corporate influence across Meridian.

Directly adapted from Tellurion's InfluenceField:
    F'_c = delta * (F_c + rho * kappa * (mean_neighbours(F_c) - F_c)) + S_c

Conductance kappa is high along Maglev arteries and Dataspines, lower across
canals and harbour water. Drives visual borders, ideological drift, and
bloodless Persuasion flips.
"""

from __future__ import annotations

import numpy as np

DIFFUSION_RATE = 0.72
DECAY = 0.94
OWNERSHIP_THRESHOLD = 0.8
NO_OWNER = -1


class PersuasionGrid:
    def __init__(self, syndicate_count: int, conductance: np.ndarray) -> None:
        h, w = conductance.shape
        self.conductance = conductance.astype(np.float32)
        self.values = np.zeros((syndicate_count, h, w), dtype=np.float32)

    @staticmethod
    def _neighbour_mean(layers: np.ndarray) -> np.ndarray:
        padded = np.pad(layers, ((0, 0), (1, 1), (1, 1)))
        return 0.25 * (
            padded[:, :-2, 1:-1] + padded[:, 2:, 1:-1] + padded[:, 1:-1, :-2] + padded[:, 1:-1, 2:]
        )

    def step(self, sources: np.ndarray) -> None:
        cur = self.values
        spread = DIFFUSION_RATE * self.conductance[None] * (self._neighbour_mean(cur) - cur)
        self.values = np.maximum(0.0, DECAY * (cur + spread) + sources).astype(np.float32)

    def pulse(self, syndicate_id: int, x: int, y: int, amount: float, radius: int = 2) -> None:
        """Inject a localized Persuadertron broadcast pulse into the grid."""
        _, h, w = self.values.shape
        for dy in range(-radius, radius + 1):
            for dx in range(-radius, radius + 1):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h:
                    dist = (dx * dx + dy * dy) ** 0.5
                    if dist <= radius + 0.25:
                        falloff = max(0.25, 1.0 - dist / (radius + 1.0))
                        self.values[syndicate_id, ny, nx] += float(amount * falloff)

    def purge_foreign(self, owner_id: int, x: int, y: int, factor: float = 0.45, radius: int = 2) -> None:
        """Counter-Intel sweep: dampen foreign influence around a district."""
        n, h, w = self.values.shape
        for dy in range(-radius, radius + 1):
            for dx in range(-radius, radius + 1):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h:
                    for sid in range(n):
                        if sid != owner_id:
                            self.values[sid, ny, nx] *= factor

    def clear(self, syndicate_id: int) -> None:
        self.values[syndicate_id] = 0.0

    def dominant_grid(self, alive: np.ndarray) -> np.ndarray:
        masked = np.where(alive[:, None, None], self.values, 0.0)
        owner = np.argmax(masked, axis=0).astype(np.int16)
        strongest = np.max(masked, axis=0)
        owner[strongest < OWNERSHIP_THRESHOLD] = NO_OWNER
        return owner

    def foreign_share_at(self, owner_id: int, x: int, y: int, alive: np.ndarray) -> tuple[float, int]:
        col = np.where(alive, self.values[:, y, x], 0.0).astype(np.float64)
        total = float(col.sum())
        if total <= 1e-6:
            return 0.0, NO_OWNER
        foreign = col.copy()
        if owner_id >= 0:
            foreign[owner_id] = 0.0
        strongest = int(np.argmax(foreign))
        if foreign[strongest] <= 1e-6:
            return 0.0, NO_OWNER
        return float(foreign.sum() / total), strongest

    def district_shares(self, tiles: list[tuple[int, int]], alive: np.ndarray) -> np.ndarray:
        """Average influence share per syndicate across all tiles of a district."""
        n = self.values.shape[0]
        if not tiles:
            return np.zeros(n, dtype=np.float64)
        ys = np.array([y for _, y in tiles])
        xs = np.array([x for x, _ in tiles])
        totals = np.where(alive, self.values[:, ys, xs].sum(axis=1), 0.0).astype(np.float64)
        grand = float(totals.sum())
        if grand <= 1e-6:
            return np.zeros(n, dtype=np.float64)
        return totals / grand
