"""Core BLACKWIRE simulation engine: deterministic single-RNG megacity strategy."""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass, field

import numpy as np

from .chronicle import WireHistorian
from .climate import Climate
from .credit import (
    DEFAULT_FREEZE_TURNS,
    DEFAULT_STABILITY_PENALTY,
    DEFAULT_STABILITY_TURNS,
    borrowing_rate,
    credit_limit,
)
from .doctrine import (
    REGIME_MARGIN,
    REGIMES,
    TRANSITION_COUP_TURNS,
    TRANSITION_REFORM_TURNS,
    TRANSITION_STABILITY_PENALTY,
    Doctrine,
    consolidation_bonus,
    doctrine_modifiers,
)
from .dossiers import DOSSIER_BY_KEY, DOSSIERS, Dossier, PolicyBonus
from .health import district_r0, district_smog, final_size
from .influence import NO_OWNER, PersuasionGrid
from .ops import OP_TYPES, OpOdds, success_probability
from .oracle import forecast as oracle_forecast
from .rivals import AdaptiveDirector, STRATEGY_LABELS
from .techs import (
    ERAS,
    SHIFT_SCALE,
    TECH_BY_KEY,
    TECHS,
    available_techs,
    diffused_cost,
    research_rate,
    summed_effects,
)
from .upgrades import (
    ASCENT_LAUNCH_TURNS,
    ASCENT_PARTS,
    STANDING_ORDERS,
    UPGRADE_BY_KEY,
    UPGRADES,
)
from .world import ARCHETYPES, CityMap

RIVAL_PRESETS = (
    ("EuroCorp", "Director Vance", "#f59e0b", (-0.15, -0.55, -0.35, 0.40)),
    ("Kurogane-Kai", "CEO Takahashi", "#f43f5e", (0.55, -0.25, 0.55, 0.45)),
    ("Vesper Collective", "Archivist Solis", "#a855f7", (-0.50, 0.45, 0.15, -0.50)),
    ("Cayman Global", "Chairman Mercer", "#10b981", (0.10, 0.60, -0.20, 0.10)),
)

DIFFICULTY_INHERIT = {"novice": 0.0, "seasoned": 0.45, "veteran": 1.0}

TAX_LEVELS = (
    {"level": 0, "name": "Low", "creditsMult": 0.75, "stability": 2.0, "persuasionMult": 1.15},
    {"level": 1, "name": "Balanced", "creditsMult": 1.00, "stability": 0.0, "persuasionMult": 1.00},
    {"level": 2, "name": "Heavy", "creditsMult": 1.35, "stability": -2.0, "persuasionMult": 0.90},
    {"level": 3, "name": "Ruthless", "creditsMult": 1.70, "stability": -4.5, "persuasionMult": 0.75},
)

HEGEMONY_SHARE = 0.65
DECISION_BUY_MULT = 2.0
SIGNAL_STEER_STEP = 0.08
SIGNAL_BASE_COST = 35.0
DECREE_COOLDOWN = 10


@dataclass(frozen=True)
class GameConfig:
    seed: int = 2042
    player_name: str = "Aurelia Wire"
    director_name: str = "Director Kade"
    player_colour: str = "#22d3ee"
    doctrine: tuple[float, float, float, float] = (0.2, 0.15, 0.25, -0.1)
    difficulty: str = "seasoned"
    rivals: int = 4
    num_districts: int = 16
    max_turns: int = 100


@dataclass
class District:
    id: int
    name: str
    x: int
    y: int
    gx: int
    gy: int
    archetype: str
    owner: int  # -1 = independent civic ward
    tiles: list[tuple[int, int]]
    neighbours: list[int]
    maglev_links: list[int]
    coastal: bool
    population: int = 6
    garrison: int = 2
    tax_level: int = 1
    buildings: list[str] = field(default_factory=list)
    build: str | None = None
    prod_store: float = 0.0
    standing_order: str = "none"
    blackout_turns: int = 0
    hardened_turns: int = 0
    occupied_turns: int = 0
    # Cached last-turn report
    last_credits: float = 0.0
    last_production: float = 0.0
    last_research: float = 0.0
    last_persuasion: float = 0.0
    last_stability: float = 4.0
    last_smog: float = 0.5
    last_r0: float = 0.7
    last_foreign_share: float = 0.0
    last_strongest_foreign: int = NO_OWNER


@dataclass
class Syndicate:
    id: int
    name: str
    director_name: str
    colour: str
    is_player: bool
    doctrine: Doctrine
    regime: str
    alive: bool = True
    credits: float = 160.0
    debt: float = 0.0
    signal: float = 25.0  # Persuasion currency (steer doctrine or rush projects)
    known_techs: list[str] = field(default_factory=list)
    research_key: str | None = None
    research_progress: float = 0.0
    era: int = 0
    strategy: str = "acquire"
    strategy_reason: str = "initial board mandate"
    ops_used: int = 0
    ops_bonus_temp: int = 0
    regime_age: int = 0
    transition_turns: int = 0
    lockdown_turns: int = 0
    bond_turns: int = 0
    signal_surge_turns: int = 0
    decree_cooldown: int = 0
    defaults: int = 0
    default_freeze_turns: int = 0
    default_stability_turns: int = 0
    steer_count: int = 0
    policies: list[PolicyBonus] = field(default_factory=list)
    seen_dossiers: list[str] = field(default_factory=list)
    dossier_choices: dict[str, str] = field(default_factory=dict)
    pending_dossier: str | None = None
    next_dossier_turn: int = 3
    ascent_parts: list[str] = field(default_factory=list)
    ascent_launched_turn: int | None = None
    ascent_district_id: int | None = None
    emissions_accord: bool = False
    op_boost_count: int = 0
    # Cached
    last_gross_credits: float = 0.0
    last_upkeep: float = 0.0
    last_interest: float = 0.0

    def policy_totals(self) -> dict[str, float]:
        tot = {
            "credits": 0.0,
            "production": 0.0,
            "research": 0.0,
            "persuasion": 0.0,
            "stability": 0.0,
            "ops_power": 0.0,
            "credit_mark": 0.0,
        }
        for p in self.policies:
            tot["credits"] += p.credits
            tot["production"] += p.production
            tot["research"] += p.research
            tot["persuasion"] += p.persuasion
            tot["stability"] += p.stability
            tot["ops_power"] += p.ops_power
            tot["credit_mark"] += p.credit_mark
        return tot

    @property
    def has_clean_air(self) -> bool:
        return any(p.clean_air for p in self.policies)

    @property
    def has_open_net(self) -> bool:
        return any(p.open_net for p in self.policies)


class Game:
    def __init__(self, config: GameConfig | None = None) -> None:
        self.config = config or GameConfig()
        self.rng = np.random.default_rng(self.config.seed)
        self.climate_rng = np.random.default_rng(self.config.seed + 1729)
        self.historian = WireHistorian(self.config.seed + 777)

        self.turn = 0
        self.outcome: dict | None = None
        self.city_map = CityMap.generate(self.rng, 36, 24, self.config.num_districts)
        self.climate = Climate()
        self.last_climate_milestone = 1.5

        # Create Syndicates
        self.syndicates: list[Syndicate] = []
        p_doc = Doctrine(self.config.doctrine)
        self.syndicates.append(
            Syndicate(
                id=0,
                name=self.config.player_name,
                director_name=self.config.director_name,
                colour=self.config.player_colour,
                is_player=True,
                doctrine=p_doc,
                regime=p_doc.regime(),
            )
        )
        n_rivals = max(1, min(4, self.config.rivals))
        for i in range(n_rivals):
            rname, rdir, rcol, rvec = RIVAL_PRESETS[i]
            doc = Doctrine(rvec)
            self.syndicates.append(
                Syndicate(
                    id=i + 1,
                    name=rname,
                    director_name=rdir,
                    colour=rcol,
                    is_player=False,
                    doctrine=doc,
                    regime=doc.regime(),
                )
            )

        inherit = DIFFICULTY_INHERIT.get(self.config.difficulty, 0.45)
        self.directors: dict[int, AdaptiveDirector] = {
            s.id: AdaptiveDirector(s.id, inherit=inherit) for s in self.syndicates if not s.is_player
        }

        # Diplomacy: symmetric relations matrix, trade pacts, hostilities
        n_syn = len(self.syndicates)
        self.relations = np.zeros((n_syn, n_syn), dtype=np.float64)
        self.trade_pacts: set[tuple[int, int]] = set()
        self.hostile_pairs: set[tuple[int, int]] = set()
        for i in range(n_syn):
            for j in range(i + 1, n_syn):
                dist = self.syndicates[i].doctrine.distance(self.syndicates[j].doctrine)
                base_rel = 15.0 - 45.0 * dist
                self.relations[i, j] = self.relations[j, i] = base_rel

        # Build runtime District objects
        self.districts: list[District] = []
        for site in self.city_map.districts:
            garr = 4 if site.archetype == "orbital" else 2
            pop = 8 if site.archetype == "orbital" else int(self.rng.integers(5, 8))
            self.districts.append(
                District(
                    id=site.id,
                    name=site.name,
                    x=site.x,
                    y=site.y,
                    gx=site.gx,
                    gy=site.gy,
                    archetype=site.archetype,
                    owner=NO_OWNER,
                    tiles=list(site.tiles),
                    neighbours=list(site.neighbours),
                    maglev_links=list(site.maglev_links),
                    coastal=site.coastal,
                    population=pop,
                    garrison=garr,
                )
            )

        # Place each Syndicate on 3 contiguous starting districts (well spaced around Meridian Spire)
        self._place_starting_territories()

        # Persuasion Grid seeded with initial district presence
        self.grid = PersuasionGrid(n_syn, self.city_map.conductance)
        for d in self.districts:
            if d.owner >= 0:
                self.grid.pulse(d.owner, d.x, d.y, 18.0, radius=2)

        # Bookkeeping & UI feeds
        self.last_research: dict[int, float] = {s.id: 10.0 for s in self.syndicates}
        self.last_net_credits: dict[int, float] = {s.id: 20.0 for s in self.syndicates}
        self.chronicle: list[dict] = []
        self.turn_events: list[dict] = []
        self.turn_visuals: list[dict] = []
        self.transmissions: list[dict] = []
        self.history: list[dict] = []

        # Set default starting research & compute initial yields
        for s in self.syndicates:
            avail = available_techs(s.known_techs)
            if avail:
                s.research_key = max(avail, key=lambda t: research_rate(t, s.doctrine)).key
        self._recompute_all_reports()
        self._record_history()
        self._add_chronicle(
            f"2042 Q1 — {self.config.player_name} opens headquarters in Meridian. "
            f"Control 65% of the megacity or lock the Orbital Spire before 2092."
        )

    def _place_starting_territories(self) -> None:
        # Exclude Orbital Spire (id 0) from starting picks so everyone races for it!
        candidates = [d for d in self.districts if d.id != 0]
        # Pick 5 maximally separated HQ seeds
        hq_ids: list[int] = []
        first = max(candidates, key=lambda d: (d.x - self.districts[0].x) ** 2 + (d.y - self.districts[0].y) ** 2)
        hq_ids.append(first.id)
        while len(hq_ids) < len(self.syndicates):
            best = max(
                (d for d in candidates if d.id not in hq_ids),
                key=lambda d: min((d.x - self.districts[h].x) ** 2 + (d.y - self.districts[h].y) ** 2 for h in hq_ids),
            )
            hq_ids.append(best.id)

        for syn, hq_id in zip(self.syndicates, hq_ids, strict=True):
            hq = self.districts[hq_id]
            hq.owner = syn.id
            hq.garrison = 4
            hq.buildings.append("relay_spire")
            # Claim 1 adjacent unowned non-orbital sector (10 owned + 6 contested sectors at start)
            adj = [
                self.districts[nb]
                for nb in hq.neighbours
                if nb != 0 and self.districts[nb].owner == NO_OWNER
            ]
            adj.sort(key=lambda d: (d.x - hq.x) ** 2 + (d.y - hq.y) ** 2)
            for extra in adj[:1]:
                extra.owner = syn.id
                extra.garrison = 2

    # -- Time & Helpers ------------------------------------------------------

    @property
    def year_label(self) -> str:
        year = 2042 + self.turn // 2
        q = "Q1" if self.turn % 2 == 0 else "Q3"
        return f"{year} {q}"

    def _pair(self, a: int, b: int) -> tuple[int, int]:
        return (a, b) if a < b else (b, a)

    def relation(self, a: int, b: int) -> float:
        return float(self.relations[a, b])

    def has_trade_pact(self, a: int, b: int) -> bool:
        return self._pair(a, b) in self.trade_pacts

    def enemies(self, sid: int) -> list[int]:
        out = []
        for a, b in self.hostile_pairs:
            if a == sid and self.syndicates[b].alive:
                out.append(b)
            elif b == sid and self.syndicates[a].alive:
                out.append(a)
        return out

    def max_ops_per_turn(self, sid: int) -> int:
        syn = self.syndicates[sid]
        eff = summed_effects(syn.known_techs)
        base = 2 + int(eff["ops_bandwidth"]) + syn.ops_bonus_temp
        return max(1, base)

    def squad_power(self, sid: int) -> float:
        syn = self.syndicates[sid]
        eff = summed_effects(syn.known_techs)
        dmod = doctrine_modifiers(syn.doctrine)
        rmod = REGIMES[syn.regime]
        pmod = syn.policy_totals()
        power = 3.0 * (
            1.0
            + eff["ops_power"]
            + dmod.ops_power
            + rmod.ops_power
            + pmod["ops_power"]
            + 0.12 * syn.op_boost_count
        )
        return max(1.0, power)

    def research_cost(self, sid: int, tech_key: str) -> float:
        tech = TECH_BY_KEY[tech_key]
        syn = self.syndicates[sid]
        others = [o for o in self.syndicates if o.alive and o.id != sid]
        if not others:
            return float(tech.cost)
        contact_sum = 0.0
        for o in others:
            if tech_key in o.known_techs:
                if syn.has_open_net or o.has_open_net or self.has_trade_pact(sid, o.id):
                    w = 1.0
                elif self._pair(sid, o.id) in self.hostile_pairs:
                    w = 0.35
                else:
                    w = 0.65
                contact_sum += w
        return round(diffused_cost(tech, contact_sum / len(others)), 1)

    def score(self, sid: int) -> float:
        syn = self.syndicates[sid]
        if not syn.alive:
            return 0.0
        owned = [d for d in self.districts if d.owner == sid]
        return round(
            len(owned) * 45.0
            + sum(len(d.buildings) for d in owned) * 10.0
            + len(syn.known_techs) * 28.0
            + len(syn.ascent_parts) * 120.0
            + max(0.0, syn.credits - syn.debt) * 0.15
            + (200.0 if any(d.archetype == "orbital" for d in owned) else 0.0),
            1,
        )

    def _add_chronicle(self, text: str) -> None:
        self.chronicle.append({"turn": self.turn, "date": self.year_label, "text": text})
        if len(self.chronicle) > 80:
            self.chronicle = self.chronicle[-80:]

    def _emit_event(self, ev: dict) -> None:
        self.turn_events.append(ev)
        line = self.historian.format_event(ev)
        if line:
            self._add_chronicle(line)

    # -- Economy & Explainability --------------------------------------------

    def district_report(self, d: District) -> dict:
        arch = ARCHETYPES[d.archetype]
        if d.owner == NO_OWNER:
            return {
                "credits": arch.credits,
                "production": arch.production,
                "research": arch.research,
                "persuasion": arch.persuasion,
                "stability": 4.0,
                "smog": arch.smog_base,
                "r0": 0.7,
                "upkeep": 0.0,
                "parts": {},
            }

        syn = self.syndicates[d.owner]
        tech_fx = summed_effects(syn.known_techs)
        dmod = doctrine_modifiers(syn.doctrine)
        rmod = REGIMES[syn.regime]
        pmod = syn.policy_totals()
        tax = TAX_LEVELS[d.tax_level]

        # Flat & percentage building totals
        flat = {"credits": 0.0, "production": 0.0, "research": 0.0, "persuasion": 0.0, "stability": 0.0}
        pct = {"credits": 0.0, "production": 0.0, "research": 0.0, "persuasion": 0.0}
        upkeep = 0.0
        for bkey in d.buildings:
            up = UPGRADE_BY_KEY[bkey]
            upkeep += up.upkeep
            for k, v in up.flat.items():
                if k in flat:
                    flat[k] += v
            for k, v in up.percent.items():
                if k in pct:
                    pct[k] += v

        prod_mult = 1.0 + tech_fx["productivity"]
        trade_bonus = 0.12 * sum(
            1 for o in self.syndicates if o.alive and o.id != syn.id and self.has_trade_pact(syn.id, o.id)
        )
        coastal_drag = self.climate.storm_surge_drag if (d.coastal or d.archetype == "docks") else 0.0

        # Raw pre-stability production for smog
        raw_prod = (arch.production * prod_mult + flat["production"]) * (
            1.0 + pct["production"] + tech_fx["production"] + dmod.production + rmod.production + pmod["production"]
        )
        smog = district_smog(
            arch.smog_base,
            raw_prod,
            tech_fx["smog"],
            "auto_foundry" in d.buildings,
            "bio_clinic" in d.buildings,
            "fusion_substation" in d.buildings,
            syn.has_clean_air,
        )
        r0 = district_r0(d.population, smog, "bio_clinic" in d.buildings, tech_fx["contagion"], d.archetype == "docks")

        # Foreign persuasion share
        alive_mask = np.array([s.alive for s in self.syndicates], dtype=bool)
        f_share, f_sid = self.grid.foreign_share_at(d.owner, d.x, d.y, alive_mask)

        # Stability decomposition
        cons = consolidation_bonus(syn.regime, syn.regime_age)
        trans_pen = -TRANSITION_STABILITY_PENALTY if syn.transition_turns > 0 else 0.0
        lock_bonus = 3.0 if syn.lockdown_turns > 0 else 0.0
        hard_bonus = 2.0 if d.hardened_turns > 0 else 0.0
        def_pen = -DEFAULT_STABILITY_PENALTY if syn.default_stability_turns > 0 else 0.0
        bankrupt_pen = -2.0 if syn.credits < 0 else 0.0
        war_pen = -0.7 * len(self.enemies(syn.id))
        smog_pen = -0.35 * smog
        foreign_pen = -5.5 * f_share

        stab_parts = {
            "base": 4.0,
            "buildings": round(flat["stability"], 2),
            "techs": round(tech_fx["stability"], 2),
            "doctrine": round(dmod.stability, 2),
            "regime": round(rmod.stability + cons, 2),
            "policies": round(pmod["stability"], 2),
            "tax": round(tax["stability"], 2),
            "smog": round(smog_pen, 2),
            "foreignSignal": round(foreign_pen, 2),
            "wars": round(war_pen, 2),
            "special": round(trans_pen + lock_bonus + hard_bonus + def_pen + bankrupt_pen, 2),
        }
        stability = sum(stab_parts.values())

        unrest_mult = 0.70 if stability < 0 else 1.0
        blackout_mult = 0.50 if d.blackout_turns > 0 else 1.0
        surge_mult = 2.0 if syn.signal_surge_turns > 0 else 1.0

        credits = (
            (arch.credits * prod_mult + flat["credits"])
            * (1.0 + pct["credits"] + tech_fx["credits"] + dmod.credits + rmod.credits + pmod["credits"] + trade_bonus)
            * tax["creditsMult"]
            * (1.0 - coastal_drag)
            * unrest_mult
            * blackout_mult
        )
        production = raw_prod * unrest_mult * blackout_mult
        research = (
            (arch.research * prod_mult + flat["research"])
            * (1.0 + pct["research"] + tech_fx["research"] + dmod.research + rmod.research + pmod["research"])
            * unrest_mult
            * blackout_mult
        )
        persuasion = (
            (arch.persuasion + flat["persuasion"])
            * (1.0 + pct["persuasion"] + tech_fx["persuasion"] + dmod.persuasion + rmod.persuasion + pmod["persuasion"])
            * tax["persuasionMult"]
            * surge_mult
            * unrest_mult
            * blackout_mult
        )
        return {
            "credits": round(max(0.0, credits), 1),
            "production": round(max(0.0, production), 1),
            "research": round(max(0.0, research), 1),
            "persuasion": round(max(0.0, persuasion), 1),
            "stability": round(stability, 2),
            "smog": round(smog, 2),
            "r0": round(r0, 2),
            "upkeep": round(upkeep, 1),
            "foreignShare": round(f_share, 3),
            "strongestForeign": f_sid,
            "parts": {
                "stability": stab_parts,
                "coastalDrag": round(-coastal_drag * 100, 1),
                "unrestPenalty": -30 if stability < 0 else 0,
                "blackoutPenalty": -50 if d.blackout_turns > 0 else 0,
                "tradeBonus": round(trade_bonus * 100, 1),
            },
        }

    def _recompute_all_reports(self) -> None:
        for d in self.districts:
            rep = self.district_report(d)
            d.last_credits = rep["credits"]
            d.last_production = rep["production"]
            d.last_research = rep["research"]
            d.last_persuasion = rep["persuasion"]
            d.last_stability = rep["stability"]
            d.last_smog = rep["smog"]
            d.last_r0 = rep["r0"]
            d.last_foreign_share = rep.get("foreignShare", 0.0)
            d.last_strongest_foreign = rep.get("strongestForeign", NO_OWNER)

        for syn in self.syndicates:
            if not syn.alive:
                continue
            owned = [d for d in self.districts if d.owner == syn.id]
            gross = sum(d.last_credits for d in owned)
            upkeep = sum(sum(UPGRADE_BY_KEY[b].upkeep for b in d.buildings) for d in owned)
            rate = self.syndicate_rate(syn.id)
            interest = syn.debt * rate
            syn.last_gross_credits = round(gross, 1)
            syn.last_upkeep = round(upkeep, 1)
            syn.last_interest = round(interest, 1)
            self.last_net_credits[syn.id] = round(gross - upkeep - interest, 1)
            self.last_research[syn.id] = round(sum(d.last_research for d in owned), 1)

    def syndicate_rate(self, sid: int) -> float:
        syn = self.syndicates[sid]
        fin_cores = sum(1 for d in self.districts if d.owner == sid and d.archetype == "financial")
        mark = int(syn.policy_totals()["credit_mark"])
        return borrowing_rate(
            syn.regime,
            syn.regime_age,
            syn.transition_turns > 0,
            len(self.enemies(sid)),
            syn.defaults,
            mark,
            fin_cores,
            bond_bonus=syn.bond_turns > 0,
        )

    def syndicate_credit_limit(self, sid: int) -> float:
        syn = self.syndicates[sid]
        if syn.default_freeze_turns > 0:
            return 0.0
        return credit_limit(syn.last_gross_credits, self.syndicate_rate(sid))

    # -- Covert Ops Odds & Dispatch ------------------------------------------

    def district_defence(self, d: District) -> float:
        base = 1.6 + 1.15 * d.garrison
        if "security_grid" in d.buildings:
            base *= 1.55
        if d.owner >= 0:
            syn = self.syndicates[d.owner]
            if syn.lockdown_turns > 0:
                base *= 1.35
            if d.hardened_turns > 0:
                base *= 1.30
            if d.last_stability < 0:
                base *= 0.78
        if d.blackout_turns > 0:
            base *= 0.50
        return max(0.8, base)

    def is_reachable(self, sid: int, target_id: int) -> bool:
        target = self.districts[target_id]
        if target.owner == sid:
            return True
        own_ids = {d.id for d in self.districts if d.owner == sid}
        # Adjacent or linked by Maglev Artery
        if any(nb in own_ids for nb in target.neighbours):
            return True
        if any(ml in own_ids for ml in target.maglev_links):
            return True
        return False

    def op_odds(self, sid: int, op_type: str, target_id: int) -> OpOdds:
        spec = OP_TYPES[op_type]
        syn = self.syndicates[sid]
        target = self.districts[target_id]
        cost = int(spec["cost"])

        if op_type == "counterintel":
            if target.owner != sid:
                return OpOdds(op_type, 0, 0, 0, cost, False, "Target must be your own district.")
            return OpOdds(op_type, self.squad_power(sid), 1.0, 1.0, cost, True)

        if target.owner == sid:
            return OpOdds(op_type, 0, 0, 0, cost, False, "Cannot target your own district.")
        if spec["target"] == "rival" and target.owner == NO_OWNER:
            return OpOdds(op_type, 0, 0, 0, cost, False, "Requires a rival Syndicate district.")
        if op_type == "takeover" and target.occupied_turns > 0:
            return OpOdds(op_type, 0, 0, 0, cost, False, f"Occupied for {target.occupied_turns} more turns.")
        if op_type == "takeover" and not self.is_reachable(sid, target_id):
            return OpOdds(op_type, 0, 0, 0, cost, False, "Must border or connect via Maglev Artery.")

        atk = self.squad_power(sid)
        # Adjacent friendly garrison support adds firepower to Takeovers
        if op_type == "takeover":
            support = sum(
                self.districts[nb].garrison * 0.45
                for nb in set(target.neighbours) | set(target.maglev_links)
                if self.districts[nb].owner == sid
            )
            atk += support
            # Foreign persuasion advantage weakens resistance
            alive_mask = np.array([s.alive for s in self.syndicates], dtype=bool)
            shares = self.grid.district_shares(target.tiles, alive_mask)
            atk *= 1.0 + 0.45 * float(shares[sid])

        dfn = self.district_defence(target)
        ratio = {"takeover": 1.15, "sabotage": 0.90, "heist": 0.85, "persuade": 0.75}[op_type]
        chance = success_probability(atk, dfn, ratio)
        return OpOdds(op_type, atk, dfn, chance, cost, True)

    def _source_district_for_visual(self, sid: int, target: District) -> District | None:
        owned = [d for d in self.districts if d.owner == sid]
        if not owned:
            return None
        return min(owned, key=lambda d: (d.x - target.x) ** 2 + (d.y - target.y) ** 2)

    def execute_op(self, sid: int, op_type: str, target_id: int) -> dict:
        if self.outcome:
            raise ValueError("Game has already ended.")
        syn = self.syndicates[sid]
        if not syn.alive:
            raise ValueError("Syndicate is eliminated.")
        if op_type not in OP_TYPES:
            raise ValueError(f"Unknown op type: {op_type}")
        if not (0 <= target_id < len(self.districts)):
            raise ValueError("Invalid district id.")
        if syn.ops_used >= self.max_ops_per_turn(sid):
            raise ValueError("No Ops Bandwidth remaining this turn.")

        odds = self.op_odds(sid, op_type, target_id)
        if not odds.reachable:
            raise ValueError(odds.reason or "Target unreachable.")
        if syn.credits < odds.cost:
            raise ValueError(f"Need {odds.cost} credits (have {syn.credits:.0f}).")

        syn.credits -= odds.cost
        syn.ops_used += 1
        target = self.districts[target_id]
        src = self._source_district_for_visual(sid, target)

        # Counter-Intel always succeeds
        if op_type == "counterintel":
            self.grid.purge_foreign(sid, target.x, target.y, factor=0.45, radius=2)
            target.hardened_turns = max(target.hardened_turns, 3)
            self.turn_visuals.append({
                "kind": "counterintel",
                "x": target.x,
                "y": target.y,
                "color": syn.colour,
                "success": True,
            })
            self._recompute_all_reports()
            return {"success": True, "opType": op_type, "district": target.name}

        # Roll with exact U[0.75, 1.25] matching success_probability()
        u1 = float(self.rng.uniform(0.75, 1.25))
        u2 = float(self.rng.uniform(0.75, 1.25))
        ratio = {"takeover": 1.15, "sabotage": 0.90, "heist": 0.85, "persuade": 0.75}[op_type]
        succeeded = (odds.attack * u1) > (ratio * odds.defence * u2)

        prev_owner = target.owner
        prev_name = self.syndicates[prev_owner].name if prev_owner >= 0 else "Independent Ward"

        # Diplomatic blowback & rival memory
        if prev_owner >= 0 and prev_owner != sid:
            pair = self._pair(sid, prev_owner)
            if pair in self.trade_pacts:
                self.trade_pacts.discard(pair)
                self._adjust_relation(sid, prev_owner, -25.0)
                if prev_owner in self.directors:
                    self.directors[prev_owner].memory.record_hostile(sid, 25.0, "broke Trade Pact")
            pen = {"takeover": 28.0, "sabotage": 20.0, "heist": 14.0, "persuade": 8.0}[op_type]
            self._adjust_relation(sid, prev_owner, -pen)
            if op_type in ("takeover", "sabotage"):
                self.hostile_pairs.add(pair)
            if prev_owner in self.directors:
                self.directors[prev_owner].memory.record_hostile(sid, pen, f"{OP_TYPES[op_type]['name']} on {target.name}")
                if sid == 0 and op_type in ("takeover", "sabotage"):
                    self._push_transmission(
                        prev_owner,
                        self.directors[prev_owner].voice_line(
                            self.syndicates[prev_owner], "hostile", f"Your strike on {target.name} will not be forgotten."
                        ),
                    )

        self.turn_visuals.append({
            "kind": op_type,
            "fromX": src.x if src else target.x,
            "fromY": src.y if src else target.y,
            "x": target.x,
            "y": target.y,
            "color": syn.colour,
            "success": succeeded,
            "districtId": target.id,
        })

        result_info: dict = {"success": succeeded, "opType": op_type, "district": target.name}
        if succeeded:
            if op_type == "persuade":
                self.grid.pulse(sid, target.x, target.y, 26.0, radius=2)
                self._emit_event({"kind": "persuade", "attackerName": syn.name, "districtName": target.name})
            elif op_type == "heist":
                stolen = round(max(25.0, 0.35 * target.last_research * 4.0 + 30.0), 1)
                syn.research_progress += stolen
                result_info["stolen"] = stolen
                self._emit_event({
                    "kind": "heist",
                    "attackerName": syn.name,
                    "defenderName": prev_name,
                    "districtName": target.name,
                    "amount": int(stolen),
                })
            elif op_type == "sabotage":
                target.blackout_turns = 4
                target.garrison = max(1, target.garrison - 1)
                self._emit_event({"kind": "sabotage", "attackerName": syn.name, "districtName": target.name})
            elif op_type == "takeover":
                target.owner = sid
                target.garrison = max(2, target.garrison // 2 + 1)
                target.occupied_turns = 6
                target.build = None
                target.prod_store = 0.0
                target.tax_level = 1
                # Minor battle damage to 1 non-orbital building
                if target.buildings and self.rng.random() < 0.35:
                    target.buildings.pop(int(self.rng.integers(len(target.buildings))))
                self.grid.pulse(sid, target.x, target.y, 24.0, radius=2)
                self._emit_event({
                    "kind": "takeover",
                    "attackerName": syn.name,
                    "defenderName": prev_name,
                    "districtName": target.name,
                })
                self._check_eliminations_and_hegemony()
        else:
            if op_type == "takeover":
                self._emit_event({"kind": "takeover_failed", "attackerName": syn.name, "districtName": target.name})

        self._recompute_all_reports()
        return result_info

    # -- Player / Executive Commands -----------------------------------------

    def set_tax(self, sid: int, district_id: int, level: int) -> None:
        d = self.districts[district_id]
        if d.owner != sid:
            raise ValueError("You do not control that district.")
        if level not in (0, 1, 2, 3):
            raise ValueError("Tax level must be 0..3.")
        d.tax_level = level
        self._recompute_all_reports()

    def set_build(self, sid: int, district_id: int, upgrade_key: str) -> None:
        d = self.districts[district_id]
        if d.owner != sid:
            raise ValueError("You do not control that district.")
        if upgrade_key not in UPGRADE_BY_KEY:
            raise ValueError(f"Unknown upgrade: {upgrade_key}")
        up = UPGRADE_BY_KEY[upgrade_key]
        syn = self.syndicates[sid]
        if up.requires and up.requires not in syn.known_techs:
            raise ValueError(f"Requires {TECH_BY_KEY[up.requires].name}.")
        if up.kind == "building" and upgrade_key in d.buildings:
            raise ValueError("Already built in this district.")
        if up.kind == "project":
            if upgrade_key in syn.ascent_parts:
                raise ValueError("Ascent part already completed.")
            if d.archetype != "orbital" and "orbital_pad" not in d.buildings:
                raise ValueError("Requires Meridian Spire or a Private Orbital Pad.")
            if any(od.build == upgrade_key and od.id != d.id for od in self.districts if od.owner == sid):
                raise ValueError("Another district is already building this Ascent part.")
        d.build = upgrade_key

    def set_standing_order(self, sid: int, district_id: int, order: str) -> None:
        d = self.districts[district_id]
        if d.owner != sid:
            raise ValueError("You do not control that district.")
        if order not in STANDING_ORDERS:
            raise ValueError(f"Unknown standing order: {order}")
        d.standing_order = order

    def rush_build(self, sid: int, district_id: int, use_signal: bool = False) -> None:
        d = self.districts[district_id]
        if d.owner != sid:
            raise ValueError("You do not control that district.")
        if not d.build:
            raise ValueError("Nothing queued in this district.")
        up = UPGRADE_BY_KEY[d.build]
        remaining = max(0.0, up.cost - d.prod_store)
        mult = 2.6 if up.kind == "project" else 1.8
        cost = round(remaining * mult, 1)
        syn = self.syndicates[sid]
        if use_signal:
            if syn.signal < 5.0:
                raise ValueError("Need at least 5 Signal to mobilise volunteers.")
            spend = min(syn.signal, cost)
            syn.signal = round(syn.signal - spend, 1)
            d.prod_store += spend / mult
        else:
            if syn.credits < cost:
                raise ValueError(f"Need {cost:.0f} credits to rush.")
            syn.credits -= cost
            d.prod_store = float(up.cost)
        if d.prod_store >= up.cost - 1e-6:
            self._finish_build(d, syn)
            self._recompute_all_reports()

    def set_research(self, sid: int, tech_key: str) -> None:
        syn = self.syndicates[sid]
        avail = {t.key for t in available_techs(syn.known_techs)}
        if tech_key not in avail:
            raise ValueError("Technology not currently available.")
        syn.research_key = tech_key

    def steer_doctrine(self, sid: int, axis_index: int, direction: int) -> None:
        syn = self.syndicates[sid]
        if axis_index not in (0, 1, 2, 3) or direction not in (-1, 1):
            raise ValueError("Invalid doctrine steer arguments.")
        cost = round(SIGNAL_BASE_COST * (1.15 ** syn.steer_count), 1)
        if syn.signal < cost:
            raise ValueError(f"Need {cost:.0f} Signal (have {syn.signal:.0f}).")
        syn.signal -= cost
        syn.steer_count += 1
        delta = [0.0, 0.0, 0.0, 0.0]
        delta[axis_index] = SIGNAL_STEER_STEP * direction
        syn.doctrine = syn.doctrine.shifted(delta)
        self._check_regime_change(syn)
        self._recompute_all_reports()

    def invoke_decree(self, sid: int) -> dict:
        syn = self.syndicates[sid]
        if syn.decree_cooldown > 0:
            raise ValueError(f"Executive Decree on cooldown ({syn.decree_cooldown} turns left).")
        spec = REGIMES[syn.regime]
        syn.decree_cooldown = DECREE_COOLDOWN
        if spec.decree_key == "martial_lockdown":
            syn.lockdown_turns = 4
        elif spec.decree_key == "bond_issue":
            boost = round(max(120.0, syn.last_gross_credits * 2.5), 1)
            syn.credits += boost
            syn.bond_turns = 5
        elif spec.decree_key == "signal_surge":
            syn.signal_surge_turns = 3
            syn.ops_bonus_temp += 1
        self._emit_event({"kind": "decree", "syndicateName": syn.name, "decreeName": spec.decree_name})
        self._recompute_all_reports()
        return {"decree": spec.decree_name}

    def borrow(self, sid: int, amount: float) -> None:
        syn = self.syndicates[sid]
        if amount <= 0:
            raise ValueError("Borrow amount must be positive.")
        if syn.default_freeze_turns > 0:
            raise ValueError(f"Credit frozen for {syn.default_freeze_turns} turns after default.")
        lim = self.syndicate_credit_limit(sid)
        if syn.debt + amount > lim + 0.1:
            raise ValueError(f"Exceeds credit limit ({lim:.0f}).")
        syn.debt = round(syn.debt + amount, 1)
        syn.credits = round(syn.credits + amount, 1)
        self._recompute_all_reports()

    def repay(self, sid: int, amount: float) -> None:
        syn = self.syndicates[sid]
        pay = min(float(amount), syn.debt, max(0.0, syn.credits))
        if pay <= 0:
            raise ValueError("Nothing to repay or insufficient credits.")
        syn.debt = round(syn.debt - pay, 1)
        syn.credits = round(syn.credits - pay, 1)
        self._recompute_all_reports()

    def answer_dossier(self, sid: int, choice_key: str) -> None:
        syn = self.syndicates[sid]
        if not syn.pending_dossier:
            raise ValueError("No pending dossier.")
        dossier = DOSSIER_BY_KEY[syn.pending_dossier]
        choice = next((c for c in dossier.choices if c.key == choice_key), None)
        if choice is None:
            raise ValueError("Invalid dossier choice.")
        syn.pending_dossier = None
        syn.seen_dossiers.append(dossier.key)
        syn.dossier_choices[dossier.key] = choice.key
        syn.doctrine = syn.doctrine.shifted(choice.shift)
        syn.policies.append(choice.policy)

        fx = choice.effects
        syn.credits += fx.get("credits", 0.0)
        syn.signal += fx.get("signal", 0.0)
        syn.research_progress += fx.get("research", 0.0)
        if fx.get("ops_boost", 0.0):
            syn.op_boost_count += int(fx["ops_boost"])
        if fx.get("production", 0.0):
            owned = [d for d in self.districts if d.owner == sid]
            if owned:
                target = max(owned, key=lambda d: d.last_production)
                target.prod_store += fx["production"]
        self._check_regime_change(syn)
        self._recompute_all_reports()

    def propose_treaty(self, sid: int, other_id: int, treaty_type: str) -> dict:
        if other_id == sid or not self.syndicates[other_id].alive:
            raise ValueError("Invalid rival syndicate.")
        other = self.syndicates[other_id]
        rel = self.relation(sid, other_id)
        pair = self._pair(sid, other_id)

        if treaty_type == "trade_pact":
            if pair in self.trade_pacts:
                raise ValueError("Trade Pact already active.")
            if rel < -15.0:
                line = self.directors[other_id].voice_line(other, "treaty_refuse", f"{rel:.0f}")
                self._push_transmission(other_id, line)
                return {"accepted": False, "message": line}
            self.trade_pacts.add(pair)
            self.hostile_pairs.discard(pair)
            self._adjust_relation(sid, other_id, 14.0)
            if other_id in self.directors:
                self.directors[other_id].memory.record_favour(sid, 12.0, "signed Trade Pact")
            line = self.directors[other_id].voice_line(other, "treaty_accept")
            self._push_transmission(other_id, line)
            self._emit_event({"kind": "treaty", "aName": self.syndicates[sid].name, "bName": other.name, "treatyName": "Trade & Non-Aggression Pact"})
            self._recompute_all_reports()
            return {"accepted": True, "message": line}

        if treaty_type == "emissions_accord":
            syn = self.syndicates[sid]
            syn.emissions_accord = True
            if rel >= -25.0:
                other.emissions_accord = True
                self._adjust_relation(sid, other_id, 10.0)
                line = self.directors[other_id].voice_line(other, "accord")
                self._push_transmission(other_id, line)
                self._emit_event({"kind": "treaty", "aName": syn.name, "bName": other.name, "treatyName": "Harbour Emissions Accord"})
                return {"accepted": True, "message": line}
            line = self.directors[other_id].voice_line(other, "treaty_refuse", f"{rel:.0f}")
            self._push_transmission(other_id, line)
            return {"accepted": False, "message": line}

        raise ValueError(f"Unknown treaty type: {treaty_type}")

    def _adjust_relation(self, a: int, b: int, delta: float) -> None:
        val = float(np.clip(self.relations[a, b] + delta, -100.0, 100.0))
        self.relations[a, b] = self.relations[b, a] = val

    def _push_transmission(self, sid: int, text: str) -> None:
        syn = self.syndicates[sid]
        self.transmissions.append({
            "turn": self.turn,
            "date": self.year_label,
            "syndicateId": sid,
            "syndicateName": syn.name,
            "directorName": syn.director_name,
            "colour": syn.colour,
            "text": text,
        })
        if len(self.transmissions) > 25:
            self.transmissions = self.transmissions[-25:]

    # -- End Turn Pipeline ---------------------------------------------------

    def end_turn(self) -> dict:
        if self.outcome:
            return {"outcome": self.outcome, "events": [], "visuals": []}
        self.turn_events = []
        self.turn_visuals = []

        # 1. Auto-resolve player unanswered dossier & standing orders
        self._resolve_player_fallbacks()
        # 2. Rival AI Directors think, learn, build, and launch covert ops
        self._run_rivals()
        # 3. Economy, builds, R&D, credit interest & default
        self._produce_and_finance()
        # 4. Urban smog, bio-outbreaks & shared planetary climate physics
        self._smog_outbreaks_and_climate()
        # 5. Persuasion cellular automaton diffusion & ideological drift
        self._spread_persuasion()
        # 6. Bloodless Persuasion district flips & occupation/blackout timers
        self._process_flips_and_timers()
        # 7. Diplomacy drift & memory decay
        self._step_diplomacy()
        # 8. Ascent launch check, eliminations, hegemony, time limit
        self._check_ascent_and_endings()
        # 9. Offer new Encrypted Dossiers
        if not self.outcome:
            self._offer_dossiers()

        self.turn += 1
        for s in self.syndicates:
            s.ops_used = 0
            s.ops_bonus_temp = 0
        self._recompute_all_reports()
        self._record_history()
        return {
            "turn": self.turn,
            "date": self.year_label,
            "events": list(self.turn_events),
            "visuals": list(self.turn_visuals),
            "outcome": self.outcome,
        }

    def _resolve_player_fallbacks(self) -> None:
        p = self.syndicates[0]
        if not p.alive:
            return
        if p.pending_dossier:
            dossier = DOSSIER_BY_KEY[p.pending_dossier]
            best = max(dossier.choices, key=lambda c: p.doctrine.affinity(c.shift))
            self.answer_dossier(0, best.key)
        if not p.research_key:
            avail = available_techs(p.known_techs)
            if avail:
                p.research_key = max(avail, key=lambda t: research_rate(t, p.doctrine)).key
        for d in self.districts:
            if d.owner == 0 and d.build is None:
                self._pick_district_build(d, p, standing=d.standing_order)

    def _pick_district_build(self, d: District, syn: Syndicate, standing: str = "none") -> None:
        # Standing security order: keep garrison up to target
        target_garr = 4 if (standing == "security" or self.enemies(syn.id)) else 3
        if d.garrison < target_garr and (standing == "security" or d.garrison < 2):
            d.build = "security_unit"
            return

        # Orbital Ascent parts if eligible
        if d.archetype == "orbital" or "orbital_pad" in d.buildings:
            in_prog = {od.build for od in self.districts if od.owner == syn.id and od.build}
            for part in ASCENT_PARTS:
                up = UPGRADE_BY_KEY[part]
                if part not in syn.ascent_parts and part not in in_prog and (not up.requires or up.requires in syn.known_techs):
                    d.build = part
                    return

        candidates = []
        for up in UPGRADES:
            if up.kind != "building":
                continue
            if up.key in d.buildings:
                continue
            if up.requires and up.requires not in syn.known_techs:
                continue
            # Affordability cushion
            if self.last_net_credits.get(syn.id, 0.0) - up.upkeep < -15.0 and up.key != "clearinghouse":
                continue
            score = 10.0
            if standing == "clean" or d.last_smog > 2.5:
                if up.key in ("bio_clinic", "fusion_substation"):
                    score += 18.0
            if standing == "credits" or syn.strategy == "extract":
                if up.key in ("clearinghouse", "fusion_substation"):
                    score += 15.0
            if standing == "research" or syn.strategy == "research":
                if up.key in ("server_farm", "neural_hub"):
                    score += 15.0
            if syn.strategy == "persuade" and up.key in ("relay_spire", "neural_hub"):
                score += 16.0
            if syn.strategy in ("fortify", "acquire") and up.key == "security_grid":
                score += 14.0
            if syn.strategy == "ascent" and up.key == "orbital_pad" and not any(
                od.archetype == "orbital" or "orbital_pad" in od.buildings for od in self.districts if od.owner == syn.id
            ):
                score += 22.0
            if d.archetype == "tech" and up.key == "server_farm":
                score += 8.0
            if d.archetype == "financial" and up.key == "clearinghouse":
                score += 8.0
            if d.archetype == "media" and up.key in ("relay_spire", "neural_hub"):
                score += 8.0
            if d.archetype == "foundry" and up.key == "auto_foundry":
                score += 6.0
            candidates.append((score, up.key))

        if candidates:
            candidates.sort(reverse=True)
            d.build = candidates[0][1]
        elif d.garrison < 6:
            d.build = "security_unit"

    def _run_rivals(self) -> None:
        for syn in self.syndicates:
            if self.outcome:
                return
            if syn.is_player or not syn.alive:
                continue
            director = self.directors[syn.id]
            if director.due(self.turn):
                strat, reason, flipped = director.decide(self, syn, self.rng)
                syn.strategy = strat
                syn.strategy_reason = reason
                if flipped and self.rng.random() < 0.65:
                    line = director.voice_line(syn, "pivot", STRATEGY_LABELS[strat])
                    self._push_transmission(syn.id, line)
                    self._emit_event({"kind": "pivot", "syndicateName": syn.name, "line": line})

            # Answer rival pending dossier by belief
            if syn.pending_dossier:
                dossier = DOSSIER_BY_KEY[syn.pending_dossier]
                best = max(dossier.choices, key=lambda c: syn.doctrine.affinity(c.shift))
                self.answer_dossier(syn.id, best.key)

            # Pick research
            if not syn.research_key:
                avail = available_techs(syn.known_techs)
                if avail:
                    def _t_score(t):
                        s = research_rate(t, syn.doctrine) * 10.0 - t.era * 1.5
                        if syn.strategy == "ascent" and t.key in ("orbital_tether", "tokamak_fusion", "mind_vaults"):
                            s += 12.0
                        if syn.strategy == "acquire" and t.effects.get("ops_power", 0) > 0:
                            s += 6.0
                        if syn.strategy == "persuade" and t.effects.get("persuasion", 0) > 0:
                            s += 6.0
                        return s
                    syn.research_key = max(avail, key=_t_score).key

            # Manage district taxes & builds
            own_d = [d for d in self.districts if d.owner == syn.id]
            for d in own_d:
                if d.last_stability < 0.8:
                    d.tax_level = 0
                elif syn.strategy == "extract" and d.last_stability > 4.5:
                    d.tax_level = 2
                else:
                    d.tax_level = 1
                if d.build is None:
                    self._pick_district_build(d, syn)

            # Invoke Executive Decree opportunistically
            if syn.decree_cooldown == 0 and self.turn >= 8:
                spec = REGIMES[syn.regime]
                if (
                    (spec.decree_key == "martial_lockdown" and self.enemies(syn.id))
                    or (spec.decree_key == "bond_issue" and syn.credits < 90)
                    or (spec.decree_key == "signal_surge" and syn.strategy in ("persuade", "acquire"))
                ):
                    self.invoke_decree(syn.id)

            # Repay debt in peace
            if syn.debt > 0 and syn.credits > syn.debt * 1.8:
                self.repay(syn.id, min(syn.debt, syn.credits * 0.4))

            # Spend excess Signal on Ascent or high-cost build
            if syn.signal >= 70.0 and own_d:
                cand = [
                    d for d in own_d
                    if d.build and UPGRADE_BY_KEY[d.build].kind == "project"
                    and (UPGRADE_BY_KEY[d.build].cost - d.prod_store) > 5.0
                ] or [
                    d for d in own_d
                    if d.build and (UPGRADE_BY_KEY[d.build].cost - d.prod_store) > 5.0
                ]
                if cand:
                    self.rush_build(syn.id, cand[0].id, use_signal=True)

            # Dispatch 1 covert op per turn if affordable & high-value
            self._rival_dispatch_op(syn)

    def _rival_dispatch_op(self, syn: Syndicate) -> None:
        if syn.ops_used >= self.max_ops_per_turn(syn.id) or syn.credits < 75:
            return
        own_d = [d for d in self.districts if d.owner == syn.id]
        if not own_d:
            return

        # Defend endangered own district first
        threatened = [d for d in own_d if d.last_foreign_share > 0.35 and d.hardened_turns == 0]
        if threatened and (syn.strategy == "fortify" or self.rng.random() < 0.45):
            self.execute_op(syn.id, "counterintel", threatened[0].id)
            return

        # Reachable targets (independent wards or rivals not in trade pact)
        reachable = [
            d for d in self.districts
            if d.owner != syn.id
            and self.is_reachable(syn.id, d.id)
            and (d.owner == NO_OWNER or not self.has_trade_pact(syn.id, d.owner))
        ]
        if not reachable:
            return

        # Prefer taking independent districts early, or hostile rivals later
        best_op = None
        best_score = 0.0
        for target in reachable:
            if target.occupied_turns == 0:
                odds = self.op_odds(syn.id, "takeover", target.id)
                min_odds = 0.56 if target.owner >= 0 else 0.45
                if odds.reachable and odds.chance >= min_odds and syn.credits >= odds.cost + 25:
                    sc = odds.chance * (2.2 if target.owner == NO_OWNER else 1.6)
                    if target.archetype == "orbital":
                        sc += 1.0
                    if syn.strategy == "acquire":
                        sc += 0.6
                    if sc > best_score:
                        best_score = sc
                        best_op = ("takeover", target.id)
            if target.owner >= 0 and syn.strategy == "persuade":
                odds = self.op_odds(syn.id, "persuade", target.id)
                if odds.reachable and odds.chance >= 0.55 and syn.credits >= odds.cost + 25:
                    sc = odds.chance * 1.4
                    if sc > best_score:
                        best_score = sc
                        best_op = ("persuade", target.id)
            if target.owner >= 0 and syn.strategy == "research" and target.archetype == "tech":
                odds = self.op_odds(syn.id, "heist", target.id)
                if odds.reachable and odds.chance >= 0.55 and syn.credits >= odds.cost + 25:
                    sc = odds.chance * 1.45
                    if sc > best_score:
                        best_score = sc
                        best_op = ("heist", target.id)
            if target.owner >= 0 and target.blackout_turns == 0 and syn.strategy == "acquire":
                odds = self.op_odds(syn.id, "sabotage", target.id)
                if odds.reachable and odds.chance >= 0.55 and syn.credits >= odds.cost + 30:
                    sc = odds.chance * 1.25
                    if sc > best_score:
                        best_score = sc
                        best_op = ("sabotage", target.id)

        if best_op and self.rng.random() < (0.72 if syn.strategy in ("acquire", "persuade") else 0.45):
            self.execute_op(syn.id, best_op[0], best_op[1])

    def _produce_and_finance(self) -> None:
        self._recompute_all_reports()
        for syn in self.syndicates:
            if not syn.alive:
                continue
            owned = [d for d in self.districts if d.owner == syn.id]
            # Credits, upkeep, interest & auto-rollover / default
            syn.credits = round(syn.credits + syn.last_gross_credits - syn.last_upkeep - syn.last_interest, 1)
            if syn.credits < 0:
                shortfall = -syn.credits
                lim = self.syndicate_credit_limit(syn.id)
                if syn.default_freeze_turns == 0 and syn.debt + shortfall <= lim:
                    syn.debt = round(syn.debt + shortfall, 1)
                    syn.credits = 0.0
                elif syn.debt > 0:
                    # CREDIT DEFAULT
                    syn.debt = 0.0
                    syn.credits = 0.0
                    syn.defaults += 1
                    syn.default_freeze_turns = DEFAULT_FREEZE_TURNS
                    syn.default_stability_turns = DEFAULT_STABILITY_TURNS
                    self._emit_event({"kind": "default", "syndicateName": syn.name})

            # Signal accrues from Persuasion
            syn.signal = round(syn.signal + 0.14 * sum(d.last_persuasion for d in owned), 1)

            # District production & build completions
            for d in owned:
                if d.build:
                    d.prod_store += d.last_production
                    up = UPGRADE_BY_KEY[d.build]
                    if d.prod_store >= up.cost - 1e-6:
                        self._finish_build(d, syn)

            # Research progress
            if syn.research_key:
                tech = TECH_BY_KEY[syn.research_key]
                rate = research_rate(tech, syn.doctrine)
                syn.research_progress += self.last_research.get(syn.id, 0.0) * rate
                cost = self.research_cost(syn.id, tech.key)
                if syn.research_progress >= cost:
                    syn.research_progress = round(syn.research_progress - cost, 1)
                    syn.known_techs.append(tech.key)
                    syn.era = max(syn.era, tech.era)
                    syn.doctrine = syn.doctrine.shifted(tech.shift, rate=SHIFT_SCALE)
                    self._check_regime_change(syn)
                    self._emit_event({
                        "kind": "tech",
                        "syndicateName": syn.name,
                        "techName": tech.name,
                        "eraName": tech.era_name,
                    })
                    syn.research_key = None

            # Age regime & decrement timers
            syn.regime_age += 1
            if syn.transition_turns > 0:
                syn.transition_turns -= 1
            if syn.lockdown_turns > 0:
                syn.lockdown_turns -= 1
            if syn.bond_turns > 0:
                syn.bond_turns -= 1
            if syn.signal_surge_turns > 0:
                syn.signal_surge_turns -= 1
            if syn.decree_cooldown > 0:
                syn.decree_cooldown -= 1
            if syn.default_freeze_turns > 0:
                syn.default_freeze_turns -= 1
            if syn.default_stability_turns > 0:
                syn.default_stability_turns -= 1

    def _finish_build(self, d: District, syn: Syndicate) -> None:
        up = UPGRADE_BY_KEY[d.build]
        d.prod_store = 0.0
        d.build = None
        if up.kind == "unit":
            d.garrison += 1
        elif up.kind == "building":
            if up.key not in d.buildings:
                d.buildings.append(up.key)
        elif up.kind == "project":
            if up.key not in syn.ascent_parts:
                syn.ascent_parts.append(up.key)
                if len(syn.ascent_parts) == len(ASCENT_PARTS) and syn.ascent_launched_turn is None:
                    syn.ascent_launched_turn = self.turn
                    syn.ascent_district_id = d.id
                    self.turn_visuals.append({
                        "kind": "ascent_launch",
                        "x": d.x,
                        "y": d.y,
                        "color": syn.colour,
                    })
                    self._emit_event({
                        "kind": "ascent_launch",
                        "syndicateName": syn.name,
                        "districtName": d.name,
                    })

    def _check_regime_change(self, syn: Syndicate) -> None:
        new_regime = syn.doctrine.regime(current=syn.regime, margin=REGIME_MARGIN)
        if new_regime != syn.regime:
            old_fam = REGIMES[syn.regime].family
            new_fam = REGIMES[new_regime].family
            is_coup = old_fam != new_fam
            syn.regime = new_regime
            syn.regime_age = 0
            syn.transition_turns = max(
                syn.transition_turns,
                TRANSITION_COUP_TURNS if is_coup else TRANSITION_REFORM_TURNS,
            )
            self._emit_event({
                "kind": "regime",
                "syndicateName": syn.name,
                "regime": new_regime,
                "changeType": "boardroom coup" if is_coup else "restructuring",
            })

    def _smog_outbreaks_and_climate(self) -> None:
        # Global emissions scaled to realistic 2042-2092 GtC/yr (~10 GtC/yr baseline, falling with fusion/accord)
        total_carbon_units = 0.0
        for d in self.districts:
            if d.owner < 0:
                total_carbon_units += 0.25
                continue
            syn = self.syndicates[d.owner]
            tech_fx = summed_effects(syn.known_techs)
            c_int = max(0.05, 0.55 + tech_fx["carbon"])
            if "fusion_substation" in d.buildings:
                c_int *= 0.50
            if syn.emissions_accord:
                c_int *= 0.75
            total_carbon_units += d.last_production * c_int * 0.068

            # Spontaneous urban bio-outbreak (Kermack-McKendrick)
            if d.last_r0 > 1.05 and self.rng.random() < 0.015:
                infected = final_size(d.last_r0)
                if infected > 0.15:
                    d.blackout_turns = max(d.blackout_turns, 1)
                    d.population = max(3, d.population - max(1, int(round(infected * 1.5))))
                    self._emit_event({"kind": "outbreak", "districtName": d.name, "r0": d.last_r0})

        shock = float(self.climate_rng.normal(0.0, 1.0))
        self.climate.step_half_year(total_carbon_units, shock=shock)
        if self.climate.upper >= self.last_climate_milestone + 0.5:
            self.last_climate_milestone += 0.5
            self._emit_event({"kind": "climate", "temp": self.climate.upper, "co2": self.climate.co2})

    def _spread_persuasion(self) -> None:
        n = len(self.syndicates)
        sources = np.zeros((n, self.city_map.height, self.city_map.width), dtype=np.float32)
        for d in self.districts:
            if d.owner >= 0 and self.syndicates[d.owner].alive:
                sources[d.owner, d.y, d.x] += float(d.last_persuasion * 0.65 + 2.0)
        self.grid.step(sources)

        # Foreign Persuasion gently pulls Syndicate doctrine
        alive_mask = np.array([s.alive for s in self.syndicates], dtype=bool)
        for syn in self.syndicates:
            if not syn.alive:
                continue
            own_tiles = [t for d in self.districts if d.owner == syn.id for t in d.tiles]
            shares = self.grid.district_shares(own_tiles, alive_mask)
            foreign_total = float(shares.sum() - shares[syn.id])
            if foreign_total > 0.05:
                weighted = np.zeros(4, dtype=np.float64)
                for o in self.syndicates:
                    if o.id != syn.id and o.alive:
                        weighted += shares[o.id] * o.doctrine.vector
                mean_foreign = Doctrine(weighted / foreign_total)
                rate = 0.025 * foreign_total * (0.5 if syn.doctrine["control"] < -0.3 else 1.0)
                syn.doctrine = syn.doctrine.toward(mean_foreign, rate)
                self._check_regime_change(syn)

    def _process_flips_and_timers(self) -> None:
        alive_mask = np.array([s.alive for s in self.syndicates], dtype=bool)
        for d in self.districts:
            if d.blackout_turns > 0:
                d.blackout_turns -= 1
            if d.hardened_turns > 0:
                d.hardened_turns -= 1
            if d.occupied_turns > 0:
                d.occupied_turns -= 1

            # Check bloodless Persuasion flip (not while occupied)
            if d.occupied_turns > 0:
                continue
            shares = self.grid.district_shares(d.tiles, alive_mask)
            best_sid = int(np.argmax(shares))
            best_share = float(shares[best_sid])

            if d.owner == NO_OWNER:
                # Independent ward joins whoever builds overwhelming Persuasion (> 0.50 & > 10 raw)
                if d.archetype != "orbital" and best_share > 0.50 and float(self.grid.values[best_sid, d.y, d.x]) > 10.0:
                    if self.rng.random() < 0.35:
                        d.owner = best_sid
                        d.garrison = 2
                        self.turn_visuals.append({"kind": "flip", "x": d.x, "y": d.y, "color": self.syndicates[best_sid].colour})
                        self._emit_event({
                            "kind": "flip",
                            "districtName": d.name,
                            "fromName": "Independent Ward",
                            "toName": self.syndicates[best_sid].name,
                        })
            elif best_sid != d.owner and best_share >= 0.38:
                # Don't flip last district of a syndicate purely by persuasion unless deeply unstable
                own_count = sum(1 for od in self.districts if od.owner == d.owner)
                if own_count <= 1 and d.last_stability > -2.0:
                    continue
                chance = 0.0
                if d.last_stability < 0:
                    chance = 0.32 * (best_share / 0.45)
                elif best_share >= 0.48 and d.last_stability < 5.0:
                    chance = 0.22 * ((best_share - 0.42) / 0.35)
                if chance > 0 and self.rng.random() < min(0.50, chance):
                    old_name = self.syndicates[d.owner].name
                    d.owner = best_sid
                    d.garrison = max(1, d.garrison // 2)
                    d.tax_level = 1
                    d.build = None
                    self.turn_visuals.append({"kind": "flip", "x": d.x, "y": d.y, "color": self.syndicates[best_sid].colour})
                    self._emit_event({
                        "kind": "flip",
                        "districtName": d.name,
                        "fromName": old_name,
                        "toName": self.syndicates[best_sid].name,
                    })

        self._check_eliminations_and_hegemony()

    def _step_diplomacy(self) -> None:
        for d in self.directors.values():
            d.memory.decay()
        n = len(self.syndicates)
        for i in range(n):
            if not self.syndicates[i].alive:
                continue
            for j in range(i + 1, n):
                if not self.syndicates[j].alive:
                    continue
                dist = self.syndicates[i].doctrine.distance(self.syndicates[j].doctrine)
                mi = doctrine_modifiers(self.syndicates[i].doctrine).relations
                mj = doctrine_modifiers(self.syndicates[j].doctrine).relations
                mem = 0.0
                if i in self.directors:
                    mem += self.directors[i].memory.net(j) * 0.5
                if j in self.directors:
                    mem += self.directors[j].memory.net(i) * 0.5
                pact = 18.0 if self.has_trade_pact(i, j) else 0.0
                accord = 8.0 if (self.syndicates[i].emissions_accord and self.syndicates[j].emissions_accord) else 0.0
                target = 22.0 - 70.0 * dist + 0.5 * (mi + mj) + mem + pact + accord
                cur = self.relations[i, j]
                self.relations[i, j] = self.relations[j, i] = float(np.clip(cur + 0.10 * (target - cur), -100.0, 100.0))

    def _check_eliminations_and_hegemony(self) -> None:
        if self.outcome:
            return
        total_d = len(self.districts)
        for syn in self.syndicates:
            if not syn.alive:
                continue
            count = sum(1 for d in self.districts if d.owner == syn.id)
            if count == 0:
                syn.alive = False
                self.grid.clear(syn.id)
                self._emit_event({"kind": "eliminated", "syndicateName": syn.name})
            elif count / total_d >= HEGEMONY_SHARE:
                self.outcome = {
                    "winner": syn.id,
                    "winnerName": syn.name,
                    "kind": "hegemony",
                    "victory": syn.is_player,
                    "summary": f"{syn.name} seized {count} of {total_d} districts and declared total monopoly over Meridian.",
                }
                return

        if not self.syndicates[0].alive:
            top = max((s for s in self.syndicates if s.alive), key=lambda s: self.score(s.id), default=None)
            self.outcome = {
                "winner": top.id if top else -1,
                "winnerName": top.name if top else "None",
                "kind": "eliminated",
                "victory": False,
                "summary": f"{self.syndicates[0].name} was liquidated after losing its final district.",
            }
            return

        living = [s for s in self.syndicates if s.alive]
        if len(living) == 1:
            w = living[0]
            self.outcome = {
                "winner": w.id,
                "winnerName": w.name,
                "kind": "hegemony",
                "victory": w.is_player,
                "summary": f"{w.name} is the last Syndicate standing in Meridian.",
            }

    def _check_ascent_and_endings(self) -> None:
        if self.outcome:
            return
        for syn in self.syndicates:
            if syn.alive and syn.ascent_launched_turn is not None:
                # Must still hold the launch district!
                if syn.ascent_district_id is not None and self.districts[syn.ascent_district_id].owner != syn.id:
                    syn.ascent_launched_turn = None
                    syn.ascent_district_id = None
                    continue
                if self.turn - syn.ascent_launched_turn >= ASCENT_LAUNCH_TURNS:
                    self.outcome = {
                        "winner": syn.id,
                        "winnerName": syn.name,
                        "kind": "orbital",
                        "victory": syn.is_player,
                        "summary": f"{syn.name} locked geostationary orbit above Meridian and claimed the Orbital Ascent.",
                    }
                    return

        if self.turn + 1 >= self.config.max_turns:
            top = max((s for s in self.syndicates if s.alive), key=lambda s: self.score(s.id))
            self.outcome = {
                "winner": top.id,
                "winnerName": top.name,
                "kind": "valuation",
                "victory": top.is_player,
                "summary": f"Charter 2092 expired: {top.name} led Meridian with a valuation score of {self.score(top.id):.0f}.",
            }

    def _offer_dossiers(self) -> None:
        for syn in self.syndicates:
            if not syn.alive or syn.pending_dossier is not None:
                continue
            if self.turn < syn.next_dossier_turn:
                continue
            # Check follow-ups first
            eligible: list[Dossier] = []
            for dos in DOSSIERS:
                if dos.key in syn.seen_dossiers:
                    continue
                if dos.requires:
                    req_k, req_c = dos.requires
                    if req_k in syn.dossier_choices and (req_c is None or syn.dossier_choices[req_k] == req_c):
                        eligible.append(dos)
            if not eligible:
                eligible = [
                    dos for dos in DOSSIERS
                    if dos.key not in syn.seen_dossiers and dos.requires is None and dos.era <= syn.era
                ]
            if eligible:
                pick = eligible[int(self.rng.integers(len(eligible)))]
                syn.pending_dossier = pick.key
                syn.next_dossier_turn = self.turn + int(self.rng.integers(6, 10))

    def _record_history(self) -> None:
        self.history.append({
            "turn": self.turn,
            "date": self.year_label,
            "scores": {str(s.id): self.score(s.id) for s in self.syndicates},
            "districts": {str(s.id): sum(1 for d in self.districts if d.owner == s.id) for s in self.syndicates},
            "temp": round(self.climate.temperature, 2),
            "co2": round(self.climate.co2, 1),
        })

    # -- Serialisation & Fingerprint -----------------------------------------

    def fingerprint(self) -> str:
        essence = {
            "turn": self.turn,
            "outcome": self.outcome["kind"] if self.outcome else None,
            "syndicates": [
                [s.id, s.alive, round(s.credits, 1), round(s.debt, 1), s.known_techs, s.ascent_parts]
                for s in self.syndicates
            ],
            "districts": [[d.id, d.owner, d.garrison, d.buildings, d.blackout_turns] for d in self.districts],
            "co2": round(self.climate.co2, 1),
        }
        raw = json.dumps(essence, sort_keys=True, separators=(",", ":"))
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]

    def to_dict(self, include_static: bool = False) -> dict:
        alive_mask = np.array([s.alive for s in self.syndicates], dtype=bool)
        dom_grid = self.grid.dominant_grid(alive_mask)
        # Normalised intensity for Persuasion visual shader (0..1)
        max_inf = np.max(np.where(alive_mask[:, None, None], self.grid.values, 0.0), axis=0)
        inf_norm = np.clip(max_inf / 35.0, 0.0, 1.0)
        oracle_probs = oracle_forecast(self)

        p = self.syndicates[0]
        pending_dos = None
        if p.pending_dossier:
            dos = DOSSIER_BY_KEY[p.pending_dossier]
            pending_dos = {
                "key": dos.key,
                "title": dos.title,
                "era": ERAS[dos.era],
                "prompt": dos.prompt,
                "context": dos.context,
                "choices": [
                    {
                        "key": c.key,
                        "label": c.label,
                        "shift": list(c.shift),
                        "effects": dict(c.effects),
                        "policyName": c.policy.name,
                        "note": c.note,
                        "affinity": round(p.doctrine.affinity(c.shift), 2),
                    }
                    for c in dos.choices
                ],
            }

        avail_tech = [
            {
                "key": t.key,
                "name": t.name,
                "era": t.era,
                "eraName": t.era_name,
                "cost": self.research_cost(0, t.key),
                "baseCost": t.cost,
                "rate": round(research_rate(t, p.doctrine), 2),
                "affinity": list(t.affinity),
                "shift": list(t.shift),
                "effects": dict(t.effects),
                "lore": t.lore,
                "requires": list(t.requires),
            }
            for t in available_techs(p.known_techs)
        ]

        data = {
            "turn": self.turn,
            "maxTurns": self.config.max_turns,
            "date": self.year_label,
            "outcome": self.outcome,
            "climate": self.climate.to_dict(),
            "oracle": oracle_probs,
            "playerId": 0,
            "dominantGrid": dom_grid.astype(int).ravel().tolist(),
            "influenceStrength": np.round(inf_norm, 2).ravel().tolist(),
            "pendingDossier": pending_dos,
            "availableTechs": avail_tech,
            "steerCost": round(SIGNAL_BASE_COST * (1.15 ** p.steer_count), 1),
            "syndicates": [
                {
                    "id": s.id,
                    "name": s.name,
                    "directorName": s.director_name,
                    "colour": s.colour,
                    "isPlayer": s.is_player,
                    "alive": s.alive,
                    "doctrine": s.doctrine.to_list(),
                    "doctrineDesc": s.doctrine.describe(),
                    "regime": s.regime,
                    "regimeFamily": REGIMES[s.regime].family,
                    "regimeSummary": REGIMES[s.regime].summary,
                    "decree": {
                        "key": REGIMES[s.regime].decree_key,
                        "name": REGIMES[s.regime].decree_name,
                        "desc": REGIMES[s.regime].decree_desc,
                        "cooldown": s.decree_cooldown,
                    },
                    "credits": round(s.credits, 1),
                    "netCredits": self.last_net_credits.get(s.id, 0.0),
                    "grossCredits": s.last_gross_credits,
                    "upkeep": s.last_upkeep,
                    "interest": s.last_interest,
                    "debt": round(s.debt, 1),
                    "creditRate": round(self.syndicate_rate(s.id) * 100, 2),
                    "creditLimit": self.syndicate_credit_limit(s.id),
                    "defaultFreeze": s.default_freeze_turns,
                    "signal": round(s.signal, 1),
                    "researchOutput": self.last_research.get(s.id, 0.0),
                    "researchKey": s.research_key,
                    "researchName": TECH_BY_KEY[s.research_key].name if s.research_key else None,
                    "researchProgress": round(s.research_progress, 1),
                    "researchCost": self.research_cost(s.id, s.research_key) if s.research_key else 0,
                    "knownTechs": list(s.known_techs),
                    "era": s.era,
                    "eraName": ERAS[s.era],
                    "opsUsed": s.ops_used,
                    "opsMax": self.max_ops_per_turn(s.id),
                    "squadPower": round(self.squad_power(s.id), 2),
                    "strategy": s.strategy,
                    "strategyLabel": STRATEGY_LABELS.get(s.strategy, s.strategy),
                    "strategyReason": s.strategy_reason,
                    "districtCount": sum(1 for d in self.districts if d.owner == s.id),
                    "score": self.score(s.id),
                    "oracle": oracle_probs.get(s.id, 0.0),
                    "relation": round(self.relation(0, s.id), 0) if s.id != 0 else 100,
                    "tradePact": self.has_trade_pact(0, s.id) if s.id != 0 else False,
                    "hostile": (self._pair(0, s.id) in self.hostile_pairs) if s.id != 0 else False,
                    "emissionsAccord": s.emissions_accord,
                    "ascentParts": list(s.ascent_parts),
                    "ascentLaunchedTurn": s.ascent_launched_turn,
                    "ascentTurnsLeft": (
                        max(0, ASCENT_LAUNCH_TURNS - (self.turn - s.ascent_launched_turn))
                        if s.ascent_launched_turn is not None
                        else None
                    ),
                    "policies": [pol.name for pol in s.policies],
                    "ai": self.directors[s.id].to_dict() if s.id in self.directors else None,
                    "activeEffects": {
                        "lockdown": s.lockdown_turns,
                        "bond": s.bond_turns,
                        "signalSurge": s.signal_surge_turns,
                        "transition": s.transition_turns,
                    },
                }
                for s in self.syndicates
            ],
            "districts": [
                {
                    "id": d.id,
                    "name": d.name,
                    "x": d.x,
                    "y": d.y,
                    "gx": d.gx,
                    "gy": d.gy,
                    "archetype": d.archetype,
                    "archetypeName": ARCHETYPES[d.archetype].name,
                    "owner": d.owner,
                    "coastal": d.coastal,
                    "neighbours": list(d.neighbours),
                    "maglevLinks": list(d.maglev_links),
                    "population": d.population,
                    "garrison": d.garrison,
                    "defence": round(self.district_defence(d), 2),
                    "taxLevel": d.tax_level,
                    "buildings": list(d.buildings),
                    "build": d.build,
                    "buildName": UPGRADE_BY_KEY[d.build].name if d.build else None,
                    "buildCost": UPGRADE_BY_KEY[d.build].cost if d.build else 0,
                    "prodStore": round(d.prod_store, 1),
                    "standingOrder": d.standing_order,
                    "blackoutTurns": d.blackout_turns,
                    "hardenedTurns": d.hardened_turns,
                    "occupiedTurns": d.occupied_turns,
                    "credits": d.last_credits,
                    "production": d.last_production,
                    "research": d.last_research,
                    "persuasion": d.last_persuasion,
                    "stability": d.last_stability,
                    "smog": d.last_smog,
                    "r0": d.last_r0,
                    "foreignShare": d.last_foreign_share,
                    "strongestForeign": d.last_strongest_foreign,
                    "report": self.district_report(d)["parts"],
                    "ops": {
                        op_k: self.op_odds(0, op_k, d.id).to_dict()
                        for op_k in OP_TYPES
                    },
                }
                for d in self.districts
            ],
            "chronicle": list(self.chronicle[-25:]),
            "transmissions": list(self.transmissions[-12:]),
            "visuals": list(self.turn_visuals),
            "history": list(self.history),
        }

        if include_static:
            data["map"] = self.city_map.to_dict()
            data["techTree"] = [
                {
                    "key": t.key,
                    "name": t.name,
                    "era": t.era,
                    "eraName": t.era_name,
                    "cost": t.cost,
                    "requires": list(t.requires),
                    "effects": dict(t.effects),
                    "lore": t.lore,
                }
                for t in TECHS
            ]
            data["upgrades"] = [
                {
                    "key": u.key,
                    "name": u.name,
                    "kind": u.kind,
                    "cost": u.cost,
                    "requires": u.requires,
                    "upkeep": u.upkeep,
                    "description": u.description,
                }
                for u in UPGRADES
            ]
            data["opCatalog"] = OP_TYPES
            data["taxLevels"] = TAX_LEVELS
            data["standingOrders"] = STANDING_ORDERS
        return data
