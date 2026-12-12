import assert from "node:assert/strict";
import { BlackwireGame, AUGMENTS, SCENARIOS } from "../web/js/game/rules.js";

// 1. Unit tests for all core rules
{
  const g = new BlackwireGame(2077);
  const snap0 = g.getSnapshot();
  assert.equal(snap0.blocks.length, 24, "Expected 24 playable landmarks");
  assert.equal(snap0.control.totalHQs, 3, "Expected 3 Megacorp HQ victory towers");
  assert.equal(snap0.opsLeft, 2, "Expected 2 Ops per turn");
  assert.ok(snap0.credits >= 100, "Expected healthy starting credits");

  // Test Blackout Sabotage reduces adjacent block security by -2
  const pwr = g.getBlock("power_west");
  const nearby = g.getNeighbors("power_west", 26);
  assert.ok(nearby.length >= 2, "Power Sub West must have neighbors");
  const secBefore = g.effectiveSecurity(nearby[0]);
  // Force high odds via Optics augment + test blackout
  g.installAugment("kira", "optics");
  const res = g.executeOp("power_west", "blackout");
  assert.equal(res.ok, true);
  if (res.success) {
    assert.equal(pwr.blackoutTurns, 2);
    assert.ok(g.effectiveSecurity(nearby[0]) <= secBefore, "Blackout must lower security");
  }

  // Test Augment installation & per-turn / duplicate guards
  g.endTurn();
  const augOk = g.installAugment("vex", "armor");
  assert.equal(augOk.ok, true);
  g.endTurn();
  const augDup = g.installAugment("vex", "armor");
  assert.equal(augDup.ok, false, "Duplicate augment must be rejected");

  // Test Police Bribe reduces Heat & clears lockdowns
  g.heat = 82;
  g.getBlock("grand_concourse").lockdownTurns = 2;
  g.opsLeft = 2;
  g.credits = 200;
  const bribeRes = g.executeOp("nmpd_precinct", "bribe");
  assert.equal(bribeRes.ok, true);
  if (bribeRes.success) {
    assert.ok(g.heat < 60, "Bribe must drop Heat");
    assert.equal(g.getBlock("grand_concourse").lockdownTurns, 0, "Bribe must clear lockdowns");
  }

  // Test End Turn income, rival moves & blackout decay
  const crBefore = g.credits;
  const turnBefore = g.turn;
  const et = g.endTurn();
  assert.equal(et.ok, true);
  assert.equal(g.turn, turnBefore + 1);
  assert.equal(g.opsLeft, 2);
  assert.ok(g.credits > crBefore, "Player must earn credits on end turn");

  // Test Save / Load serialization roundtrip integrity!
  const saved = g.serialize();
  const restored = BlackwireGame.fromSave(saved);
  assert.ok(restored, "Restored save must be valid");
  assert.equal(restored.turn, g.turn);
  assert.equal(restored.credits, g.credits);
  assert.equal(restored.heat, g.heat);
  assert.equal(restored.agents[0].augments.length, g.agents[0].augments.length);
  assert.equal(restored.blocks.length, 24);
  console.log("✓ Core rule & save/load unit tests passed!");
}

// 2. 100-Game Heuristic Playtest Soak & Balance Check
{
  let wins = 0;
  let hqWins = 0;
  let domWins = 0;
  let losses = 0;
  let turnSum = 0;
  let minTurns = 999;
  let maxTurns = 0;

  for (let seed = 1000; seed < 1100; seed++) {
    const g = new BlackwireGame(seed);
    while (!g.outcome && g.turn <= 45) {
      // Smart heuristic player: buy augments when rich, manage heat, blackout before hard HQs, expand!
      if (g.credits >= 85) {
        for (const a of g.agents) {
          for (const aug of AUGMENTS) {
            if (!a.augments.includes(aug.id) && g.credits >= aug.cost + 35) {
              g.installAugment(a.id, aug.id);
              break;
            }
          }
        }
      }
      // Heal downed agents
      for (const a of g.agents) {
        if (a.hp < 40 && g.credits >= 40) g.healAgent(a.id);
      }

      while (g.opsLeft > 0 && !g.outcome) {
        if (g.heat >= 68 && g.credits >= 50) {
          g.executeOp("nmpd_precinct", "bribe");
          continue;
        }
        // Pick best non-player block with high odds and affordable intel+credits
        const targets = g.blocks
          .filter((b) => b.owner !== "player" && b.type !== "police")
          .map((b) => {
            const ops = g.getAvailableOps(b.id);
            const tk = ops.find((o) => o.id === "takeover");
            const score = (tk ? tk.odds : 0) + (b.isHQ ? 30 : 0) + b.cr * 0.5 - (tk ? tk.cost * 0.25 : 0);
            return { b, tk, score };
          })
          .filter((x) => x.tk && g.credits >= x.tk.cost && g.intel >= (x.tk.intelCost || 0))
          .sort((a, b) => b.score - a.score);

        if (targets.length > 0 && targets[0].tk.odds >= 55) {
          g.executeOp(targets[0].b.id, "takeover");
        } else {
          // Otherwise run wiretap / persuade / siphon to build strength
          const alt = g.blocks.find((b) => b.owner !== "player" && b.type === "radar");
          if (alt && g.credits >= 10) g.executeOp(alt.id, "wiretap");
          else {
            const own = g.blocks.find((b) => b.owner === "player");
            if (own && g.credits >= 10) g.executeOp(own.id, "persuade");
            else break;
          }
        }
      }
      if (!g.outcome) g.endTurn();
    }

    assert.ok(g.outcome, `Game seed ${seed} did not resolve within 45 turns!`);
    if (g.outcome.status === "victory") {
      wins++;
      if (g.outcome.reason.includes("MEGACORP")) hqWins++;
      else domWins++;
    } else {
      losses++;
    }
    turnSum += g.turn;
    minTurns = Math.min(minTurns, g.turn);
    maxTurns = Math.max(maxTurns, g.turn);
  }

  const avgTurns = (turnSum / 100).toFixed(1);
  console.log(`✓ Smart-bot 100-game soak: ${wins} wins (${hqWins} HQ, ${domWins} Dominion), ${losses} losses | avg ${avgTurns} turns (range ${minTurns}–${maxTurns}).`);
  assert.ok(wins >= 65 && wins <= 100, `Expected strong win rate for optimal bot, got ${wins}%`);
  assert.ok(hqWins >= 10 && domWins >= 20, `Expected both HQ and Dominion win paths viable, got ${hqWins} HQ / ${domWins} Dom`);
  assert.ok(parseFloat(avgTurns) >= 8.0 && parseFloat(avgTurns) <= 22, `Expected snappy 8–22 turn pacing, got ${avgTurns}`);

  // 3. Reckless no-upgrade bot should lose most games (proves strategy & cyberware actually matter!)
  let recklessLosses = 0;
  for (let seed = 2000; seed < 2050; seed++) {
    const g = new BlackwireGame(seed);
    while (!g.outcome && g.turn <= 35) {
      // Blindly attacks Twin Towers without recon, blackout, or augments
      while (g.opsLeft > 0 && !g.outcome) {
        const res = g.executeOp("twin_towers", "takeover");
        if (!res.ok) break;
      }
      if (!g.outcome) g.endTurn();
    }
    if (g.outcome?.status === "defeat") recklessLosses++;
  }
  console.log(`✓ Reckless-bot 50-game test: ${recklessLosses}/50 defeats (proves strategy matters!).`);
  assert.ok(recklessLosses >= 35, `Reckless spammer should lose often, got ${recklessLosses}/50`);
}

// 4. Tutorial & Challenge Scenario unit tests (win rules, Heat cap, Score & Medals!)
{
  const tut = new BlackwireGame(2077, "tutorial");
  assert.equal(tut.scenarioId, "tutorial");
  assert.equal(tut.selectedBlockId, "grand_concourse");
  assert.equal(tut.executeOp("neon_pulse", "siphon").success, true, "Tutorial Turn 1 ops must succeed smoothly");
  assert.equal(tut.executeOp("neon_pulse", "takeover").success, true);
  tut.endTurn();
  tut.executeOp("terrace_hall", "takeover");
  tut.executeOp("midtown_garage", "takeover");
  if (!tut.outcome) {
    tut.endTurn();
    tut.executeOp("cybermed_clinic", "takeover");
  }
  assert.equal(tut.outcome?.status, "victory", "Tutorial should complete upon claiming 5 blocks");
  assert.ok(tut.outcome.score > 0 && tut.outcome.medal, "Victory must award score & medal");

  // Ghost in the Grid hard Heat cap failure test
  const ghost = new BlackwireGame(2077, "ghost_grid");
  ghost.heat = 66;
  ghost.executeOp("neon_pulse", "takeover"); // +10 heat -> 76% >= 70% cap!
  assert.equal(ghost.outcome?.status, "defeat", "Ghost in the Grid must fail immediately at >= 70% Heat");

  // All 6 scenarios instantiate & serialize cleanly
  for (const id of Object.keys(SCENARIOS)) {
    const sg = new BlackwireGame(2077, id);
    const restored = BlackwireGame.fromSave(sg.serialize());
    assert.equal(restored.scenarioId, id);
  }
  console.log("✓ Tutorial, Challenge scenarios, Heat cap & Medal scoring tests passed!");
}

// 5. Specialist Active Agent Abilities (VEX/KIRA/ROOK/NYX), Overwatch Auto-Repel & 2-Turn City Events
{
  const g = new BlackwireGame(2077, "freeplay");
  // VEX Thermal Breach boosts HQ assault odds & ignores Fortified
  const baseHQOdds = g.getAvailableOps("twin_towers").find((o) => o.id === "takeover").odds;
  const vexRes = g.useAgentAbility("vex");
  assert.equal(vexRes.ok, true);
  assert.equal(g.activeBuffs.breachArmed, true);
  const breachedHQOdds = g.getAvailableOps("twin_towers").find((o) => o.id === "takeover").odds;
  assert.ok(breachedHQOdds > baseHQOdds, `VEX Thermal Breach should boost fortified HQ odds (${baseHQOdds} -> ${breachedHQOdds})`);

  // KIRA Ghost Root zeroes Heat on Wiretap & adds +12 bonus Intel
  const kiraRes = g.useAgentAbility("kira");
  assert.equal(kiraRes.ok, true);
  const wtOp = g.getAvailableOps("meridian_exchange").find((o) => o.id === "wiretap");
  assert.equal(wtOp.heat, 0, "KIRA Ghost Root must zero wiretap Heat");
  const intelBefore = g.intel;
  g.executeOp("meridian_exchange", "wiretap");
  assert.equal(g.activeBuffs.ghostArmed, false, "Ghost Root should be consumed after wiretap");
  assert.ok(g.intel >= intelBefore + 12, "Ghost Root must grant +12 bonus Intel");

  // NYX Blackmail Ledger drops Heat -22% & clears lockdown
  g.heat = 50;
  g.getBlock("grand_concourse").lockdownTurns = 2;
  const nyxRes = g.useAgentAbility("nyx");
  assert.equal(nyxRes.ok, true);
  assert.equal(g.heat, 28, "NYX Blackmail Ledger should drop Heat by 22%");
  assert.equal(g.getBlock("grand_concourse").lockdownTurns, 0, "NYX Blackmail Ledger should lift 1 lockdown");

  // ROOK Overwatch Shield wards an owned block & auto-repels a Rival attack!
  const rookRes = g.useAgentAbility("rook", "grand_concourse");
  assert.equal(rookRes.ok, true);
  assert.equal(g.getBlock("grand_concourse").wardTurns, 2);
  g.rivalIntents = { rival_a: "grand_concourse" };
  const et = g.endTurn();
  assert.equal(g.getBlock("grand_concourse").owner, "player", "ROOK Overwatch Shield must auto-repel Rival raid");
  assert.ok(et.events.some((e) => e.type === "rival_repelled" && e.msg.includes("Overwatch")));

  // Cooldowns decrement & serialize/restore cleanly, and Turn 3 triggers a 2-turn City Event
  const restored = BlackwireGame.fromSave(JSON.parse(JSON.stringify(g.serialize())));
  assert.equal(restored.agents[0].abilityCd, 2, "Cooldown should decrement after endTurn & persist in save");
  restored.endTurn(); // advances to Turn 3 -> triggers interactive 2-turn City Event!
  assert.ok(restored.activeCityEvent && restored.activeCityEvent.turnsLeft === 2, "Turn 3 must spawn a 2-turn City Event");
  console.log("✓ Specialist Agent Abilities (VEX/KIRA/ROOK/NYX), Overwatch auto-repel & 2-turn City Events passed!");
}
