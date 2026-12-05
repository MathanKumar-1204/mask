import { test } from "node:test";
import assert from "node:assert/strict";
import { createEmptyProgress, applyRun, purchaseMask, equipMask, normalizeProgress, playerLevelFromXP } from "../src/game/systems/progression.js";
import { LEVEL_ORDER } from "../src/game/levels/index.js";

const classicRun = (over = {}) => ({ mode: "classic", levelId: LEVEL_ORDER[0], completed: true, coins: 10, coinsTotal: 10, orbs: 0, secrets: 0, deaths: 0, timeMs: 30000, rows: 0, score: 1000, stars: 2, ...over });

test("clearing a level unlocks the next, records best and grants rewards", () => {
  const { progress, rewards } = applyRun(createEmptyProgress(), classicRun());
  assert.ok(progress.unlockedLevels.includes(LEVEL_ORDER[1]));
  assert.deepEqual(rewards.unlocked, [LEVEL_ORDER[1]]);
  assert.equal(progress.completedLevels[LEVEL_ORDER[0]].stars, 2);
  assert.equal(progress.completedLevels[LEVEL_ORDER[0]].bestScore, 1000);
  assert.ok(rewards.xp > 0 && rewards.coins >= 10);
  assert.ok(progress.achievements.first_steps || Object.keys(progress.achievements).length > 0);
});

test("replays keep the best stars/score/time and do not re-grant first-clear coins", () => {
  let p = applyRun(createEmptyProgress(), classicRun({ stars: 3, score: 1500, timeMs: 20000 })).progress;
  const before = p.totalCoins;
  const r = applyRun(p, classicRun({ stars: 1, score: 500, timeMs: 40000, coins: 0 }));
  p = r.progress;
  const rec = p.completedLevels[LEVEL_ORDER[0]];
  assert.deepEqual([rec.stars, rec.bestScore, rec.bestTimeMs, rec.completions], [3, 1500, 20000, 2]);
  assert.ok(p.totalCoins - before < 25, "no second first-clear bonus");
});

test("failed classic run does not unlock anything", () => {
  const { progress } = applyRun(createEmptyProgress(), classicRun({ completed: false, stars: 0 }));
  assert.deepEqual(progress.unlockedLevels, [LEVEL_ORDER[0]]);
});

test("masks: buying needs enough coins and achievement masks cannot be bought", () => {
  const p = createEmptyProgress();
  assert.equal(purchaseMask(p, "shadow").ok, false);
  const rich = { ...p, totalCoins: 1000 };
  const r = purchaseMask(rich, "shadow");
  assert.ok(r.ok);
  assert.equal(r.progress.totalCoins, 850);
  assert.equal(purchaseMask(rich, "golden").ok, false);
  assert.equal(purchaseMask(rich, "nope").ok, false);
  assert.equal(equipMask(p, "shadow").ok, false);
  assert.equal(equipMask(r.progress, "shadow").progress.equippedMask, "shadow");
});

test("normalizeProgress tolerates garbage", () => {
  const p = normalizeProgress({ unlockedLevels: [] });
  assert.deepEqual(p.unlockedLevels, [LEVEL_ORDER[0]]);
  assert.ok(p.stats && p.daily);
});

test("player level curve", () => {
  assert.equal(playerLevelFromXP(0).level, 1);
  assert.equal(playerLevelFromXP(150).level, 2);
  assert.ok(playerLevelFromXP(10000).level > playerLevelFromXP(1000).level);
});
