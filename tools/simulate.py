#!/usr/bin/env python3
"""Headless balance & speed simulator for BLACKWIRE."""

from __future__ import annotations

import argparse
import sys
import time
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "python"))

from blackwire import Game, GameConfig


def run_game(seed: int, difficulty: str) -> dict:
    t0 = time.perf_counter()
    g = Game(GameConfig(seed=seed, difficulty=difficulty))
    flips = 0
    takeovers = 0
    sabotages = 0
    defaults = 0
    while not g.outcome and g.turn < g.config.max_turns:
        # Simple autonomous player proxy: occasionally runs a high-odds op
        p = g.syndicates[0]
        if p.alive and p.credits >= 90 and p.ops_used < g.max_ops_per_turn(0):
            targets = [
                d for d in g.districts
                if d.owner != 0 and g.op_odds(0, "takeover", d.id).chance >= 0.55
            ]
            if targets:
                best = max(targets, key=lambda d: g.op_odds(0, "takeover", d.id).chance)
                g.execute_op(0, "takeover", best.id)
        res = g.end_turn()
        for ev in res["events"]:
            k = ev.get("kind")
            if k == "flip":
                flips += 1
            elif k == "takeover":
                takeovers += 1
            elif k == "sabotage":
                sabotages += 1
            elif k == "default":
                defaults += 1
    dt = (time.perf_counter() - t0) * 1000.0
    return {
        "seed": seed,
        "turns": g.turn,
        "ms_per_turn": dt / max(g.turn, 1),
        "kind": g.outcome["kind"] if g.outcome else "none",
        "winner": g.outcome["winnerName"] if g.outcome else "none",
        "player_won": bool(g.outcome and g.outcome["victory"]),
        "flips": flips,
        "takeovers": takeovers,
        "sabotages": sabotages,
        "defaults": defaults,
        "final_temp": g.climate.temperature,
        "final_co2": g.climate.co2,
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--games", type=int, default=12)
    ap.add_argument("--difficulty", default="seasoned")
    args = ap.parse_args()

    rows = [run_game(2042 + i, args.difficulty) for i in range(args.games)]
    kinds = Counter(r["kind"] for r in rows)
    winners = Counter(r["winner"] for r in rows)
    avg_turns = sum(r["turns"] for r in rows) / len(rows)
    avg_ms = sum(r["ms_per_turn"] for r in rows) / len(rows)
    avg_takeovers = sum(r["takeovers"] for r in rows) / len(rows)
    avg_flips = sum(r["flips"] for r in rows) / len(rows)
    avg_temp = sum(r["final_temp"] for r in rows) / len(rows)
    player_wins = sum(1 for r in rows if r["player_won"])

    print(f"BLACKWIRE Balance Summary ({args.games} games, {args.difficulty})")
    print(f"  Avg length:     {avg_turns:.1f} turns  ({avg_ms:.2f} ms/turn)")
    print(f"  Endings:        {dict(kinds)}")
    print(f"  Winners:        {dict(winners)}  (player proxy won {player_wins}/{args.games})")
    print(f"  Avg takeovers:  {avg_takeovers:.1f}  |  Avg Persuasion flips: {avg_flips:.1f}")
    print(f"  Avg final temp: +{avg_temp:.2f} C")


if __name__ == "__main__":
    main()
