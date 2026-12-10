"""Meridian Wire: neo-noir chronicle writer on its own isolated RNG."""

from __future__ import annotations

import numpy as np


class WireHistorian:
    """Turns factual simulation events into crisp cyberpunk news-wire entries.

    Uses its own Generator so prose variation can never affect simulation determinism.
    """

    def __init__(self, seed: int = 9001) -> None:
        self.rng = np.random.default_rng(seed)

    def _pick(self, options: tuple[str, ...]) -> str:
        return options[int(self.rng.integers(len(options)))]

    def format_event(self, ev: dict) -> str | None:
        kind = ev.get("kind")
        if kind == "takeover":
            return self._pick((
                f"{ev['attackerName']} agents seized {ev['districtName']} from {ev['defenderName']} in a midnight strike.",
                f"Hostile takeover confirmed: {ev['districtName']} now flies {ev['attackerName']}'s neon.",
            ))
        if kind == "takeover_failed":
            return f"{ev['attackerName']}'s strike on {ev['districtName']} was repelled by security perimeters."
        if kind == "sabotage":
            return f"EMP blackout across {ev['districtName']} — power and grids down for 4 turns ({ev['attackerName']} suspected)."
        if kind == "heist":
            return f"Data heist at {ev['districtName']}: {ev['attackerName']} siphoned {ev['amount']} R&D from {ev['defenderName']}."
        if kind == "persuade":
            return f"Persuadertron surge floods {ev['districtName']} with {ev['attackerName']} broadcasts."
        if kind == "flip":
            return self._pick((
                f"Bloodless coup: {ev['districtName']} defected from {ev['fromName']} to {ev['toName']} under overwhelming Persuasion.",
                f"Streets of {ev['districtName']} tore down {ev['fromName']}'s banners and swore to {ev['toName']}.",
            ))
        if kind == "tech":
            return f"{ev['syndicateName']} deployed {ev['techName']} ({ev['eraName']} Era)."
        if kind == "regime":
            return f"{ev['syndicateName']} underwent a {ev['changeType']} — now operating as a {ev['regime']}."
        if kind == "decree":
            return f"{ev['syndicateName']} invoked Executive Decree: {ev['decreeName']}."
        if kind == "default":
            return f"CREDIT DEFAULT: {ev['syndicateName']} defaulted on clearinghouse debt; lending frozen for 10 turns."
        if kind == "outbreak":
            return f"Bio-alert in {ev['districtName']}: Strain outbreak (R0 {ev['r0']:.1f}) disrupted operations."
        if kind == "ascent_launch":
            return f"ORBITAL LAUNCH: {ev['syndicateName']} ignited its Ascent Tether from {ev['districtName']} — 6 turns to geostationary lock!"
        if kind == "treaty":
            return f"{ev['aName']} and {ev['bName']} signed a {ev['treatyName']}."
        if kind == "pivot":
            return f"INTEL WIRE — {ev['syndicateName']}: \"{ev['line']}\""
        if kind == "climate":
            return f"CLIMATE MONITOR: Global warming crossed +{ev['temp']:.1f} C ({ev['co2']:.0f} ppm CO2); harbour storm drag rising."
        if kind == "eliminated":
            return f"LIQUIDATED: {ev['syndicateName']} lost its last district and was dissolved by the Clearinghouse."
        return None
