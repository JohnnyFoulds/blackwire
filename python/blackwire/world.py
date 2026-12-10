"""Meridian Megacity Generator (v2): Crisp 4x4 Boulevard Sector Grid (16 Spacious Urban Sectors).

Inspired by 1993 Syndicate & Brigador:
  - 16 distinct, spacious urban sectors laid out across a coastal metropolis
  - Separated by wide, visible multi-lane boulevards, intersections, and a harbour canal
  - Every sector has clean 4-way adjacency along real roads + elevated Maglev arteries
  - Instantly readable ownership, clear tactical borders, zero cramped Voronoi mush
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import IntEnum

import numpy as np

Tile = tuple[int, int]


class ZoneTerrain(IntEnum):
    HARBOUR = 0
    CANAL = 1
    ROAD = 2
    URBAN = 3
    HIGHRISE = 4
    INDUSTRIAL = 5
    WATERFRONT = 6
    ARCOLOGY = 7


TERRAIN_CONDUCTANCE = {
    ZoneTerrain.HARBOUR: 0.20,
    ZoneTerrain.CANAL: 0.45,
    ZoneTerrain.ROAD: 1.25,
    ZoneTerrain.URBAN: 1.00,
    ZoneTerrain.HIGHRISE: 1.10,
    ZoneTerrain.INDUSTRIAL: 0.85,
    ZoneTerrain.WATERFRONT: 0.95,
    ZoneTerrain.ARCOLOGY: 1.15,
}


@dataclass(frozen=True)
class Archetype:
    key: str
    name: str
    credits: float
    production: float
    research: float
    persuasion: float
    smog_base: float
    colour_hint: str
    description: str


ARCHETYPES: dict[str, Archetype] = {
    "financial": Archetype(
        "financial", "Financial Core", 18.0, 7.0, 6.0, 6.0, 0.3, "#f0b429",
        "Clearinghouses, trading floors, and offshore ledger towers.",
    ),
    "foundry": Archetype(
        "foundry", "Industrial Foundry", 9.0, 18.0, 5.0, 3.0, 1.4, "#e06d3b",
        "Automated assembly stacks and heavy megastructure fabricators.",
    ),
    "tech": Archetype(
        "tech", "Tech Campus", 10.0, 8.0, 18.0, 5.0, 0.3, "#38bdf8",
        "Clean-room labs, neural-interface fabs, and quantum racks.",
    ),
    "media": Archetype(
        "media", "Neon Media Ward", 11.0, 6.0, 7.0, 18.0, 0.2, "#e879f9",
        "Holographic plazas, broadcast spires, and cultural sub-grids.",
    ),
    "docks": Archetype(
        "docks", "Automated Docks", 15.0, 11.0, 5.0, 7.0, 0.7, "#2dd4bf",
        "Deep-water cargo cranes, contraband pipelines, and coastal piers.",
    ),
    "power": Archetype(
        "power", "Power Grid", 8.0, 15.0, 7.0, 3.0, 1.7, "#facc15",
        "High-voltage substations feeding adjacent wards; prime sabotage target.",
    ),
    "orbital": Archetype(
        "orbital", "Orbital Spire", 16.0, 16.0, 16.0, 14.0, 0.5, "#f8fafc",
        "The sky-hook tether rising above Meridian's storm cloud ceiling.",
    ),
}

DISTRICT_NAMES: tuple[str, ...] = (
    "Kowloon Pier", "Cobalt Exchange", "Vesper Docks", "Cinder Stack",
    "Sable Plaza", "Helix Park", "Chrome Alley", "Basalt Works",
    "Lumen Strip", "Redline Vault", "Vanguard Heights", "Ironbridge",
    "Zero Sector", "Mercer Terrace", "Apex Concourse", "Tidegate",
)


@dataclass
class DistrictSite:
    id: int
    name: str
    x: int
    y: int
    gx: int  # 0..3 sector column
    gy: int  # 0..3 sector row
    archetype: str
    tiles: list[Tile] = field(default_factory=list)
    neighbours: list[int] = field(default_factory=list)
    maglev_links: list[int] = field(default_factory=list)
    coastal: bool = False


@dataclass
class CityMap:
    width: int
    height: int
    cols: int
    rows: int
    sector_size: int
    road_width: int
    terrain: np.ndarray
    elevation: np.ndarray
    district_grid: np.ndarray
    maglev_mask: np.ndarray
    districts: list[DistrictSite]
    arteries: list[tuple[int, int]]

    @property
    def conductance(self) -> np.ndarray:
        table = np.array([TERRAIN_CONDUCTANCE[ZoneTerrain(i)] for i in range(len(ZoneTerrain))], dtype=np.float32)
        cond = table[self.terrain]
        return np.where(self.maglev_mask, np.minimum(1.5, cond * 1.35), cond).astype(np.float32)

    @classmethod
    def generate(cls, rng: np.random.Generator, width: int = 36, height: int = 24, num_districts: int = 16) -> CityMap:
        # Clean 4x4 grid of spacious 5x5 urban sectors separated by 2-tile boulevards/canals,
        # framed by a waterfront harbour rim!
        cols, rows = 4, 4
        sector_size = 5
        road_w = 2
        pad = 2
        grid_w = pad * 2 + cols * sector_size + (cols - 1) * road_w  # 4 + 20 + 6 = 30
        grid_h = pad * 2 + rows * sector_size + (rows - 1) * road_w  # 30

        terrain = np.full((grid_h, grid_w), ZoneTerrain.HARBOUR, dtype=np.int8)
        elevation = np.zeros((grid_h, grid_w), dtype=np.float32)
        district_grid = np.full((grid_h, grid_w), -1, dtype=np.int16)

        # Fill interior metropolis deck with crisp roads
        terrain[pad : grid_h - pad, pad : grid_w - pad] = ZoneTerrain.ROAD
        elevation[pad : grid_h - pad, pad : grid_w - pad] = 0.25

        # Carve one dramatic harbour canal vertically between col 1 and col 2 (x = pad + 2*5 + 1*2 ..)
        canal_x0 = pad + 2 * sector_size + 1 * road_w
        terrain[pad : grid_h - pad, canal_x0 : canal_x0 + road_w] = ZoneTerrain.CANAL
        elevation[pad : grid_h - pad, canal_x0 : canal_x0 + road_w] = 0.0

        # Assign archetypes cleanly:
        # Sector (1,1) or (2,1) is Meridian Orbital Spire in the city heart!
        orbital_cell = (2, 1)
        names = list(DISTRICT_NAMES)
        rng.shuffle(names)

        # Coastal sectors along the south & west waterfront get Docks; interior gets rich mix
        pool = [
            "financial", "financial", "financial",
            "tech", "tech", "tech",
            "media", "media", "media",
            "foundry", "foundry",
            "power", "power",
        ]
        rng.shuffle(pool)

        districts: list[DistrictSite] = []
        cell_to_id: dict[tuple[int, int], int] = {}

        # Put Orbital Spire at id 0 for clean convention
        ordered_cells = [orbital_cell] + [
            (gx, gy) for gy in range(rows) for gx in range(cols) if (gx, gy) != orbital_cell
        ]

        for idx, (gx, gy) in enumerate(ordered_cells):
            x0 = pad + gx * (sector_size + road_w)
            y0 = pad + gy * (sector_size + road_w)
            cx = x0 + sector_size // 2
            cy = y0 + sector_size // 2
            coastal = (gy == rows - 1) or (gx == 0)

            tiles: list[Tile] = []
            for ty in range(y0, y0 + sector_size):
                for tx in range(x0, x0 + sector_size):
                    district_grid[ty, tx] = idx
                    tiles.append((tx, ty))
                    terrain[ty, tx] = ZoneTerrain.URBAN
                    # Higher skyline toward the city center
                    dist_c = ((gx - 1.5) ** 2 + (gy - 1.5) ** 2) ** 0.5
                    elevation[ty, tx] = float(np.clip(0.85 - dist_c * 0.22 + rng.uniform(-0.06, 0.06), 0.25, 1.0))

            if (gx, gy) == orbital_cell:
                arch = "orbital"
                dname = "Meridian Spire"
                terrain[y0 : y0 + sector_size, x0 : x0 + sector_size] = ZoneTerrain.ARCOLOGY
                elevation[y0 : y0 + sector_size, x0 : x0 + sector_size] = 1.0
            elif gy == rows - 1 and gx in (0, 3):
                arch = "docks"
                dname = names[idx % len(names)]
                terrain[y0 : y0 + sector_size, x0 : x0 + sector_size] = ZoneTerrain.WATERFRONT
            else:
                arch = pool.pop() if pool else "docks"
                dname = names[idx % len(names)]
                if arch == "foundry":
                    terrain[y0 : y0 + sector_size, x0 : x0 + sector_size] = ZoneTerrain.INDUSTRIAL
                elif arch == "financial":
                    terrain[y0 : y0 + sector_size, x0 : x0 + sector_size] = ZoneTerrain.HIGHRISE

            cell_to_id[(gx, gy)] = idx
            districts.append(DistrictSite(idx, dname, cx, cy, gx, gy, arch, tiles=tiles, coastal=coastal))

        # 4-way clean urban boulevard adjacency + Maglev bridges across the canal
        arteries: list[tuple[int, int]] = []
        artery_set: set[tuple[int, int]] = set()
        for d in districts:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nb_cell = (d.gx + dx, d.gy + dy)
                if nb_cell in cell_to_id:
                    nb_id = cell_to_id[nb_cell]
                    d.neighbours.append(nb_id)
                    pair = (min(d.id, nb_id), max(d.id, nb_id))
                    if pair not in artery_set:
                        artery_set.add(pair)
                        arteries.append(pair)
            d.neighbours.sort()

        maglev_mask = np.zeros((grid_h, grid_w), dtype=bool)
        for u, v in arteries:
            districts[u].maglev_links.append(v)
            districts[v].maglev_links.append(u)
            x0, y0 = districts[u].x, districts[u].y
            x1, y1 = districts[v].x, districts[v].y
            steps = max(abs(x1 - x0), abs(y1 - y0), 1)
            for s in range(steps + 1):
                gx_p = int(round(x0 + (x1 - x0) * s / steps))
                gy_p = int(round(y0 + (y1 - y0) * s / steps))
                maglev_mask[gy_p, gx_p] = True

        return cls(
            grid_w, grid_h, cols, rows, sector_size, road_w,
            terrain, elevation, district_grid, maglev_mask, districts, arteries,
        )

    def to_dict(self) -> dict:
        return {
            "width": self.width,
            "height": self.height,
            "cols": self.cols,
            "rows": self.rows,
            "sectorSize": self.sector_size,
            "roadWidth": self.road_width,
            "terrain": self.terrain.astype(int).ravel().tolist(),
            "elevation": np.round(self.elevation, 3).ravel().tolist(),
            "districtGrid": self.district_grid.astype(int).ravel().tolist(),
            "maglevMask": self.maglev_mask.astype(int).ravel().tolist(),
            "arteries": [[u, v] for u, v in self.arteries],
            "archetypes": {
                k: {
                    "key": a.key,
                    "name": a.name,
                    "credits": a.credits,
                    "production": a.production,
                    "research": a.research,
                    "persuasion": a.persuasion,
                    "smogBase": a.smog_base,
                    "colour": a.colour_hint,
                    "description": a.description,
                }
                for k, a in ARCHETYPES.items()
            },
        }
