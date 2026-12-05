import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVEL_DEFS, LEVEL_ORDER, WORLDS, getLevel } from "../src/game/levels/index.js";
import { DEMO_LEVEL } from "../src/game/levels/demo.js";
import { parseLevel } from "../src/game/levels/parser.js";
import { analyzeLevel } from "../src/game/systems/MazeAnalyzer.js";

test("there are 15 levels in 3 worlds of 5", () => {
  assert.equal(WORLDS.length, 3);
  assert.equal(LEVEL_DEFS.length, 15);
  for (const w of WORLDS) assert.equal(LEVEL_DEFS.filter((l) => l.world === w.id).length, 5);
  assert.equal(new Set(LEVEL_ORDER).size, 15, "level ids are unique");
});

for (const id of [...LEVEL_ORDER]) {
  test(`level ${id} is completable, fully collectable and has no soft-locks`, () => {
    const level = getLevel(id);
    const a = analyzeLevel(level);
    assert.ok(a.exitReachable, "exit is reachable");
    assert.deepEqual(a.unreachable, [], "every collectible/switch is reachable");
    assert.equal(a.softLocks.length, 0, "no stop position strands the player");
    assert.ok(Number.isFinite(a.minTiles) && a.minTiles > 0);
    assert.ok(level.totals.coins > 0, "level has coins");
    assert.ok(level.parTimeMs > 0);
  });
}

test("demo level is valid", () => {
  const a = analyzeLevel(parseLevel(DEMO_LEVEL));
  assert.ok(a.exitReachable);
  assert.equal(a.softLocks.length, 0);
});

test("parser rejects an open border", () => {
  assert.throws(() => parseLevel({ id: "bad", name: "bad", map: ["#####", "#P.E.", "#####"] }));
});
