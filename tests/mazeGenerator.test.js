import { test } from "node:test";
import assert from "node:assert/strict";
import { EndlessMazeGenerator } from "../src/game/systems/MazeGenerator.js";
import { exploreSlideGraph } from "../src/game/systems/MazeAnalyzer.js";
import { GAME_CONFIG } from "../src/game/config/gameConfig.js";
import { TILE, isStaticSolid } from "../src/game/config/tiles.js";

const CH = GAME_CONFIG.endless.chunkRows;
const W = GAME_CONFIG.endless.width;

function explore(gen) {
  const height = gen.rows.length;
  // Rows are used directly as y; reachability does not depend on orientation.
  return exploreSlideGraph({ width: W, height, getTile: (x, y) => gen.getTile(x, y), starts: [{ x: gen.start.x, y: gen.start.r }] });
}

test("generation is deterministic for a seed", () => {
  const a = new EndlessMazeGenerator(1234);
  const b = new EndlessMazeGenerator(1234);
  a.ensureRows(CH * 6);
  b.ensureRows(CH * 6);
  assert.deepEqual(a.rows.map((r) => [...r]), b.rows.map((r) => [...r]));
  assert.deepEqual(a.chunks.map((c) => c.coins), b.chunks.map((c) => c.coins));
});

for (const seed of [1, 7, 42, 2024, 99991, 123456789, 31337, 5]) {
  test(`seed ${seed}: the climb stays possible for 25 chunks and every item is reachable`, () => {
    const gen = new EndlessMazeGenerator(seed);
    gen.ensureRows(CH * 25);
    assert.equal(gen.getTile(gen.start.x, gen.start.r), TILE.EMPTY, "start tile is open");
    for (const row of gen.rows) {
      assert.ok(isStaticSolid(row[0], false), "left border is solid (wall or laser emitter)");
      assert.ok(isStaticSolid(row[W - 1], false), "right border is solid (wall or laser emitter)");
    }
    const res = explore(gen);
    let maxRow = 0;
    for (const s of res.visited.values()) maxRow = Math.max(maxRow, s.y);
    assert.ok(maxRow >= gen.rows.length - 2 * CH, `reached row ${maxRow} of ${gen.rows.length}`);
    for (const c of gen.chunks) {
      for (const p of [...c.coins, ...c.orbs, ...c.powerups]) {
        assert.ok(res.traversed.has(p.r * W + p.x), `item at ${p.x},${p.r} in chunk ${c.index} is reachable`);
        assert.notEqual(gen.getTile(p.x, p.r), TILE.WALL, "items never sit in walls");
      }
    }
  });
}

test("difficulty ramps up and the fallback path is rare", () => {
  let attempts = 0;
  let fallbacks = 0;
  let early = 0;
  let late = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const gen = new EndlessMazeGenerator(seed);
    gen.ensureRows(CH * 20);
    attempts += gen.chunks.length;
    fallbacks += gen.stats.fallbacks;
    const danger = (c) => c.enemies.length + c.hazards.length + c.timedSpikes.length + c.lasers.length;
    early += gen.chunks.slice(0, 3).reduce((a, c) => a + danger(c), 0);
    late += gen.chunks.slice(-3).reduce((a, c) => a + danger(c), 0);
  }
  assert.ok(fallbacks / attempts < 0.1, `fallback rate ${fallbacks}/${attempts}`);
  assert.ok(late > early, `later chunks are more dangerous (${early} -> ${late})`);
});
