"""Comprehensive test suite for BLACKWIRE simulation engine."""

from __future__ import annotations

import json

import numpy as np
import pytest

from blackwire import Game, GameConfig, Session, command, load, new_game, save
from blackwire.climate import Climate
from blackwire.doctrine import REGIMES, Doctrine
from blackwire.dossiers import DOSSIERS
from blackwire.health import final_size
from blackwire.ops import success_probability
from blackwire.techs import TECHS, validate_tree


def test_tech_tree_valid_and_acyclic():
    validate_tree()
    assert len(TECHS) == 24


def test_doctrine_regimes_and_hysteresis():
    d = Doctrine((0.4, -0.4, 0.0, 0.0))
    assert d.regime() == "Cyber-Panopticon"
    # Small nudge within +-0.05 margin keeps current regime
    d2 = Doctrine((0.4, -0.27, 0.0, 0.0))
    assert d2.regime(current="Cyber-Panopticon", margin=0.05) == "Cyber-Panopticon"
    # Larger shift leaves the regime
    d3 = Doctrine((0.4, 0.4, 0.0, 0.0))
    assert d3.regime(current="Cyber-Panopticon", margin=0.05) == "Free-Market Charter"
    assert len(REGIMES) == 8


def test_dossiers_well_formed():
    assert len(DOSSIERS) >= 16
    keys = {d.key for d in DOSSIERS}
    for d in DOSSIERS:
        assert len(d.choices) == 2
        if d.requires:
            assert d.requires[0] in keys


def test_exact_op_probability_matches_monte_carlo():
    rng = np.random.default_rng(42)
    for atk, dfn in [(5.0, 4.0), (3.0, 4.5), (6.0, 3.0), (4.0, 4.0)]:
        exact = success_probability(atk, dfn, 1.05)
        u1 = rng.uniform(0.75, 1.25, size=50_000)
        u2 = rng.uniform(0.75, 1.25, size=50_000)
        emp = float(np.mean((atk * u1) > (1.05 * dfn * u2)))
        assert abs(exact - emp) < 0.012


def test_climate_warms_under_emissions_and_cools_relative_to_high_carbon():
    c_high = Climate()
    c_low = Climate()
    for _ in range(60):  # 30 years
        c_high.step_half_year(16.0)
        c_low.step_half_year(2.0)
    assert c_high.co2 > c_low.co2 + 30.0
    assert c_high.temperature > c_low.temperature + 0.15
    assert c_high.storm_surge_drag > c_low.storm_surge_drag


def test_epidemics_final_size():
    assert final_size(0.9) == 0.0
    assert 0.70 < final_size(1.8) < 0.76


def test_deterministic_generation_and_replay_save():
    res1 = json.loads(new_game(json.dumps({"seed": 777, "playerName": "NeonWire"})))
    assert res1["ok"]
    state = res1["state"]
    own_d = next(d for d in state["districts"] if d["owner"] == 0)
    adj_target = next(
        d for d in state["districts"]
        if d["owner"] != 0 and d["ops"]["persuade"]["reachable"]
    )
    assert json.loads(command(json.dumps({"type": "set_tax", "districtId": own_d["id"], "level": 2})))["ok"]
    assert json.loads(command(json.dumps({"type": "op", "opType": "persuade", "districtId": adj_target["id"]})))["ok"]
    for _ in range(12):
        r = json.loads(command(json.dumps({"type": "end_turn"})))
        assert r["ok"]
        if r["state"]["pendingDossier"]:
            c_key = r["state"]["pendingDossier"]["choices"][0]["key"]
            assert json.loads(command(json.dumps({"type": "dossier", "choice": c_key})))["ok"]

    saved = json.loads(save())
    assert saved["ok"]
    fp_before = saved["save"]["fingerprint"]

    loaded = json.loads(load(json.dumps(saved["save"])))
    assert loaded["ok"]
    saved_after = json.loads(save())
    assert saved_after["save"]["fingerprint"] == fp_before
    assert loaded["state"]["turn"] == 12


def test_illegal_command_changes_nothing():
    new_game(json.dumps({"seed": 123}))
    bad = json.loads(command(json.dumps({"type": "set_tax", "districtId": 0, "level": 99})))
    assert not bad["ok"]
    assert "error" in bad


def test_rivals_learn_online_and_full_game_reaches_ending():
    game = Game(GameConfig(seed=404, max_turns=100))
    for _ in range(105):
        if game.outcome:
            break
        game.end_turn()
    assert game.outcome is not None
    assert game.outcome["kind"] in ("hegemony", "orbital", "valuation", "eliminated")
    # Every living rival director gained online bandit experience
    for sid, director in game.directors.items():
        if game.syndicates[sid].alive:
            assert sum(director.experience.values()) >= 2


def test_credit_borrow_repay_and_decree():
    game = Game(GameConfig(seed=99))
    lim = game.syndicate_credit_limit(0)
    assert lim > 50
    before = game.syndicates[0].credits
    game.borrow(0, 50.0)
    assert game.syndicates[0].credits == pytest.approx(before + 50.0)
    assert game.syndicates[0].debt == pytest.approx(50.0)
    game.repay(0, 20.0)
    assert game.syndicates[0].debt == pytest.approx(30.0)
    res = game.invoke_decree(0)
    assert "decree" in res
    assert game.syndicates[0].decree_cooldown == 10
