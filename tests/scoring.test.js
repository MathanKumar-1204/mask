import { test } from "node:test";
import assert from "node:assert/strict";
import { computeClassicScore, computeStars, computeEndlessScore, voidRowAt } from "../src/game/systems/scoring.js";
import { GAME_CONFIG } from "../src/game/config/gameConfig.js";

const S = GAME_CONFIG.scoring;

test("classic score adds collectibles, completion, no-death and time bonus", () => {
  const r = computeClassicScore({ coins: 10, orbs: 2, secrets: 1, deaths: 0, timeMs: 20000, parTimeMs: 30000, completed: true });
  const expected = 10 * S.coin + 2 * S.orb + S.secret + S.levelComplete + S.noDeathBonus + 10 * S.timeBonusPerSecond;
  assert.equal(r.total, expected);
});

test("no no-death bonus after dying, no time bonus over par", () => {
  const r = computeClassicScore({ coins: 0, orbs: 0, secrets: 0, deaths: 1, timeMs: 40000, parTimeMs: 30000, completed: true });
  assert.equal(r.total, S.levelComplete);
});

test("stars", () => {
  assert.equal(computeStars({ coins: 5, coinsTotal: 10, timeMs: 99999, parTimeMs: 1000 }), 1);
  assert.equal(computeStars({ coins: 10, coinsTotal: 10, timeMs: 99999, parTimeMs: 1000 }), 2);
  assert.equal(computeStars({ coins: 10, coinsTotal: 10, timeMs: 500, parTimeMs: 1000 }), 3);
});

test("endless score and surge schedule", () => {
  const r = computeEndlessScore({ rows: 10, timeMs: 10500, coins: 2, orbs: 1 });
  assert.equal(r.total, 10 * S.endlessRow + 10 * S.endlessSecond + 2 * S.coin + S.orb);
  assert.ok(voidRowAt(60) > voidRowAt(30));
  assert.ok(voidRowAt(120) - voidRowAt(90) >= voidRowAt(30) - voidRowAt(0), "surge accelerates");
});
