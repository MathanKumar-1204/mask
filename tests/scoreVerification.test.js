import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyRun, minCompletionMs } from "../src/lib/scoreVerification.js";
import { getLevel, LEVEL_ORDER } from "../src/game/levels/index.js";
import { computeClassicScore } from "../src/game/systems/scoring.js";

const id = LEVEL_ORDER[0];
const level = getLevel(id);
const NOW = 10_000_000;
const token = (over = {}) => ({ rid: "r1", mode: "classic", levelId: id, pk: "g:x", iat: NOW - 120_000, ...over });
const summary = (over = {}) => ({ mode: "classic", levelId: id, completed: true, coins: level.totals.coins, orbs: 0, secrets: 0, deaths: 0, timeMs: 60_000, rows: 0, ...over });

test("a plausible classic run is accepted and re-scored on the server", () => {
  const r = verifyRun(summary(), token(), NOW);
  assert.ok(r.ok, r.error);
  const expected = computeClassicScore({ ...summary(), parTimeMs: level.parTimeMs }).total;
  assert.equal(r.run.score, expected);
  assert.ok(r.run.stars >= 2);
});

test("rejects more coins than the level contains", () => {
  assert.equal(verifyRun(summary({ coins: level.totals.coins + 1 }), token(), NOW).ok, false);
});

test("rejects impossibly fast completions", () => {
  const min = minCompletionMs(id);
  assert.ok(min > 0 && Number.isFinite(min));
  assert.equal(verifyRun(summary({ timeMs: Math.floor(min / 2) }), token(), NOW).ok, false);
});

test("rejects game time longer than real time since the run started", () => {
  assert.equal(verifyRun(summary({ timeMs: 300_000 }), token(), NOW).ok, false);
});

test("rejects mismatched tokens and expired runs", () => {
  assert.equal(verifyRun(summary(), token({ levelId: LEVEL_ORDER[1] }), NOW).ok, false);
  assert.equal(verifyRun(summary(), token({ mode: "endless" }), NOW).ok, false);
  assert.equal(verifyRun(summary(), null, NOW).ok, false);
  assert.equal(verifyRun(summary(), token({ iat: NOW - 4 * 3600_000 }), NOW).ok, false);
});

test("endless: plausible accepted, teleport-speed and surge-defying runs rejected", () => {
  const t = { rid: "r2", mode: "endless", levelId: null, pk: "g:x", iat: NOW - 200_000 };
  const ok = verifyRun({ mode: "endless", rows: 80, coins: 20, orbs: 2, secrets: 0, deaths: 1, timeMs: 60_000, completed: false }, t, NOW);
  assert.ok(ok.ok, ok.error);
  assert.equal(verifyRun({ mode: "endless", rows: 5000, coins: 0, orbs: 0, secrets: 0, deaths: 1, timeMs: 10_000, completed: false }, t, NOW).ok, false);
  assert.equal(verifyRun({ mode: "endless", rows: 3, coins: 0, orbs: 0, secrets: 0, deaths: 1, timeMs: 180_000, completed: false }, t, NOW).ok, false);
  assert.equal(verifyRun({ mode: "endless", rows: 10, coins: 9999, orbs: 0, secrets: 0, deaths: 1, timeMs: 20_000, completed: false }, t, NOW).ok, false);
});
