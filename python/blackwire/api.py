"""Narrow 4-function JSON API + deterministic replay saves for BLACKWIRE."""

from __future__ import annotations

import json
from typing import Any

from .game import Game, GameConfig

SAVE_VERSION = 1


class Session:
    """Holds one active Game and its replay command log."""

    def __init__(self, config: GameConfig) -> None:
        self.config = config
        self.game = Game(config)
        self.commands: list[dict[str, Any]] = []

    def execute(self, cmd: dict[str, Any]) -> dict[str, Any]:
        kind = cmd.get("type")
        g = self.game
        result: dict[str, Any] = {}

        if kind == "end_turn":
            result = g.end_turn()
        elif kind == "set_tax":
            g.set_tax(0, int(cmd["districtId"]), int(cmd["level"]))
        elif kind == "set_build":
            g.set_build(0, int(cmd["districtId"]), str(cmd["upgrade"]))
        elif kind == "set_standing_order":
            g.set_standing_order(0, int(cmd["districtId"]), str(cmd["order"]))
        elif kind == "rush_build":
            g.rush_build(0, int(cmd["districtId"]), bool(cmd.get("useSignal", False)))
        elif kind == "set_research":
            g.set_research(0, str(cmd["tech"]))
        elif kind == "steer":
            g.steer_doctrine(0, int(cmd["axis"]), int(cmd["direction"]))
        elif kind == "decree":
            result = g.invoke_decree(0)
        elif kind == "borrow":
            g.borrow(0, float(cmd["amount"]))
        elif kind == "repay":
            g.repay(0, float(cmd["amount"]))
        elif kind == "op":
            result = g.execute_op(0, str(cmd["opType"]), int(cmd["districtId"]))
        elif kind == "dossier":
            g.answer_dossier(0, str(cmd["choice"]))
        elif kind == "treaty":
            result = g.propose_treaty(0, int(cmd["syndicateId"]), str(cmd["treatyType"]))
        else:
            raise ValueError(f"Unknown command: {kind}")

        self.commands.append(dict(cmd))
        return {"ok": True, "result": result, "state": g.to_dict(include_static=False)}

    def to_save(self) -> dict[str, Any]:
        return {
            "version": SAVE_VERSION,
            "config": {
                "seed": self.config.seed,
                "player_name": self.config.player_name,
                "director_name": self.config.director_name,
                "player_colour": self.config.player_colour,
                "doctrine": list(self.config.doctrine),
                "difficulty": self.config.difficulty,
                "rivals": self.config.rivals,
                "num_districts": self.config.num_districts,
                "max_turns": self.config.max_turns,
            },
            "commands": list(self.commands),
            "fingerprint": self.game.fingerprint(),
        }

    @classmethod
    def from_save(cls, payload: dict[str, Any]) -> Session:
        if payload.get("version") != SAVE_VERSION:
            raise ValueError(f"Unsupported save version {payload.get('version')}.")
        c = payload["config"]
        cfg = GameConfig(
            seed=int(c["seed"]),
            player_name=str(c["player_name"]),
            director_name=str(c["director_name"]),
            player_colour=str(c.get("player_colour", "#22d3ee")),
            doctrine=tuple(float(v) for v in c["doctrine"]),
            difficulty=str(c.get("difficulty", "seasoned")),
            rivals=int(c.get("rivals", 4)),
            num_districts=int(c.get("num_districts", 28)),
            max_turns=int(c.get("max_turns", 100)),
        )
        sess = cls(cfg)
        for cmd in payload.get("commands", []):
            sess.execute(cmd)
        expected = payload.get("fingerprint")
        if expected and sess.game.fingerprint() != expected:
            raise ValueError("Replay fingerprint mismatch.")
        return sess


_ACTIVE: Session | None = None


def new_game(config_json: str = "{}") -> str:
    global _ACTIVE
    try:
        raw = json.loads(config_json) if config_json else {}
        cfg = GameConfig(
            seed=int(raw.get("seed", 2042)),
            player_name=str(raw.get("playerName", "Aurelia Wire"))[:28],
            director_name=str(raw.get("directorName", "Director Kade"))[:28],
            player_colour=str(raw.get("playerColour", "#22d3ee")),
            doctrine=tuple(float(v) for v in raw.get("doctrine", (0.2, 0.15, 0.25, -0.1))),
            difficulty=str(raw.get("difficulty", "seasoned")),
            rivals=int(raw.get("rivals", 4)),
            num_districts=int(raw.get("numDistricts", 16)),
            max_turns=int(raw.get("maxTurns", 100)),
        )
        _ACTIVE = Session(cfg)
        return json.dumps({"ok": True, "state": _ACTIVE.game.to_dict(include_static=True)})
    except Exception as exc:  # noqa: BLE001
        return json.dumps({"ok": False, "error": str(exc)})


def command(cmd_json: str) -> str:
    if _ACTIVE is None:
        return json.dumps({"ok": False, "error": "No active game."})
    try:
        cmd = json.loads(cmd_json)
        return json.dumps(_ACTIVE.execute(cmd))
    except Exception as exc:  # noqa: BLE001
        return json.dumps({"ok": False, "error": str(exc)})


def save() -> str:
    if _ACTIVE is None:
        return json.dumps({"ok": False, "error": "No active game."})
    return json.dumps({"ok": True, "save": _ACTIVE.to_save()})


def load(save_json: str) -> str:
    global _ACTIVE
    try:
        payload = json.loads(save_json)
        _ACTIVE = Session.from_save(payload)
        return json.dumps({"ok": True, "state": _ACTIVE.game.to_dict(include_static=True)})
    except Exception as exc:  # noqa: BLE001
        return json.dumps({"ok": False, "error": str(exc)})
