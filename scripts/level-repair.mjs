// Design-assist: greedily toggles single plain cells ('.' <-> '#') to remove
// soft-locks / unreachable items from a draft, then optionally lays coin trails.
// Usage: node scripts/level-repair.mjs <levelId> [--coins]
import { LEVEL_DEFS as BASE_DEFS } from "../src/game/levels/index.js";
import { DEMO_LEVEL } from "../src/game/levels/demo.js";
const LEVEL_DEFS = [...BASE_DEFS, DEMO_LEVEL];
import { parseLevel } from "../src/game/levels/parser.js";
import { analyzeLevel, exploreSlideGraph } from "../src/game/systems/MazeAnalyzer.js";
import { TILE } from "../src/game/config/tiles.js";

const id = process.argv[2];
const withCoins = process.argv.includes("--coins");
const def = LEVEL_DEFS.find((l) => l.id === id);
if (!def) throw new Error("unknown level");

const cost = (map) => {
  try {
    const lvl = parseLevel({ ...def, map });
    const r = analyzeLevel(lvl);
    return (r.exitReachable ? 0 : 1000) + r.softLocks.length * 10 + r.unreachable.length * 25;
  } catch {
    return 1e9;
  }
};

let map = def.map.map((r) => r.split(""));
let best = cost(map.map((r) => r.join("")));
const changes = [];
for (let iter = 0; iter < 12 && best > 0; iter++) {
  let bestMove = null;
  for (let y = 1; y < map.length - 1; y++) {
    for (let x = 1; x < map[0].length - 1; x++) {
      const ch = map[y][x];
      if (ch !== "." && ch !== "#") continue;
      map[y][x] = ch === "." ? "#" : ".";
      const c = cost(map.map((r) => r.join("")));
      map[y][x] = ch;
      if (c < best && (!bestMove || c < bestMove.c)) bestMove = { x, y, c, to: ch === "." ? "#" : "." };
    }
  }
  if (!bestMove) break;
  map[bestMove.y][bestMove.x] = bestMove.to;
  best = bestMove.c;
  changes.push(`${bestMove.x},${bestMove.y}->${bestMove.to}`);
}

let rows = map.map((r) => r.join(""));
if (withCoins && best === 0) {
  const lvl = parseLevel({ ...def, map: rows });
  const { width, height, grid } = lvl;
  const getTile = (x, y) => (x < 0 || y < 0 || x >= width || y >= height ? TILE.WALL : grid[y][x]);
  const g = exploreSlideGraph({ width, height, getTile, starts: [lvl.start] });
  const m = rows.map((r) => r.split(""));
  for (const idx of g.traversed) {
    const x = idx % width;
    const y = Math.floor(idx / width);
    const near = Math.abs(x - lvl.start.x) + Math.abs(y - lvl.start.y) <= 1;
    if (m[y][x] === "." && (x + y) % 2 === 0 && !near) m[y][x] = "o";
  }
  rows = m.map((r) => r.join(""));
}
console.log(`// ${id} cost=${best} changes=${changes.join(" ")}`);
for (const r of rows) console.log(`      "${r}",`);
