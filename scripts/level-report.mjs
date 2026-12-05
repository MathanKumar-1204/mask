// Usage: node scripts/level-report.mjs [levelId]
// Prints solvability analysis and an overlay of traversed cells for level design.
import { LEVEL_DEFS as BASE_DEFS } from "../src/game/levels/index.js";
import { DEMO_LEVEL } from "../src/game/levels/demo.js";
const LEVEL_DEFS = [...BASE_DEFS, DEMO_LEVEL];
import { parseLevel } from "../src/game/levels/parser.js";
import { exploreSlideGraph, analyzeLevel } from "../src/game/systems/MazeAnalyzer.js";
import { TILE } from "../src/game/config/tiles.js";

const only = process.argv[2];
let failures = 0;
for (const def of LEVEL_DEFS) {
  if (only && def.id !== only) continue;
  const level = parseLevel(def);
  const report = analyzeLevel(level);
  const { width, height, grid } = level;
  const getTile = (x, y) => (x < 0 || y < 0 || x >= width || y >= height ? TILE.WALL : grid[y][x]);
  const g = exploreSlideGraph({ width, height, getTile, starts: [level.start] });
  const stops = new Set([...g.visited.values()].map((s) => s.y * width + s.x));
  const ok = report.exitReachable && report.unreachable.length === 0 && report.softLocks.length === 0;
  if (!ok) failures++;
  console.log(
    `\n${def.id} ${def.name} ${ok ? "OK" : "FAIL"} exit=${report.exitReachable} minTiles=${report.minTiles} stops=${report.stopCount} coins=${level.coins.length} par=${def.parTimeMs}`,
  );
  if (report.unreachable.length) console.log("  unreachable:", JSON.stringify(report.unreachable));
  if (report.softLocks.length) console.log("  softlocks:", JSON.stringify(report.softLocks));
  if (only || !ok) {
    for (let y = 0; y < height; y++) {
      let line = "";
      for (let x = 0; x < width; x++) {
        const ch = def.map[y][x];
        const i = y * width + x;
        if (ch === "." && stops.has(i)) line += "s";
        else if (ch === "." && g.traversed.has(i)) line += ":";
        else line += ch;
      }
      console.log("  " + line);
    }
  }
}
console.log(failures ? `\n${failures} level(s) failing` : "\nAll levels valid");
process.exit(failures ? 1 : 0);
