import { CHAR_LEGEND, TILE, isStaticSolid } from "../config/tiles.js";

/**
 * Convert a readable level definition into a runtime level object.
 * Throws on malformed input so broken levels fail loudly in tests.
 */
export function parseLevel(def) {
  const rows = def.map;
  if (!Array.isArray(rows) || rows.length === 0) throw new Error(`Level ${def.id}: empty map`);
  const width = rows[0].length;
  const height = rows.length;
  const grid = [];
  const level = {
    id: def.id,
    world: def.world,
    index: def.index,
    name: def.name,
    difficulty: def.difficulty,
    parTimeMs: def.parTimeMs,
    dark: !!def.dark,
    hint: def.hint || "",
    width,
    height,
    grid,
    start: null,
    exits: [],
    coins: [],
    orbs: [],
    secrets: [],
    powerups: [],
    enemies: [],
    hazards: [],
    timedSpikes: [],
    lasers: [],
    crushers: [],
    doors: [],
    switches: [],
    checkpoints: [],
  };

  for (let y = 0; y < height; y++) {
    const line = rows[y];
    if (line.length !== width) {
      throw new Error(`Level ${def.id}: row ${y} has width ${line.length}, expected ${width}`);
    }
    const row = new Array(width);
    for (let x = 0; x < width; x++) {
      const ch = line[x];
      const info = CHAR_LEGEND[ch];
      if (!info) throw new Error(`Level ${def.id}: unknown char '${ch}' at ${x},${y}`);
      row[x] = info.tile;
      const pos = { x, y };
      if (info.start) {
        if (level.start) throw new Error(`Level ${def.id}: multiple starts`);
        level.start = pos;
      }
      switch (info.tile) {
        case TILE.EXIT: level.exits.push(pos); break;
        case TILE.COIN: level.coins.push(pos); break;
        case TILE.SPECIAL:
          (info.special === "secret" ? level.secrets : level.orbs).push(pos);
          break;
        case TILE.SPEED_BOOST: level.powerups.push({ ...pos, type: "speed" }); break;
        case TILE.SHIELD: level.powerups.push({ ...pos, type: "shield" }); break;
        case TILE.MAGNET: level.powerups.push({ ...pos, type: "magnet" }); break;
        case TILE.SLOW_TIME: level.powerups.push({ ...pos, type: "slow" }); break;
        case TILE.EXTRA_LIFE: level.powerups.push({ ...pos, type: "life" }); break;
        case TILE.DOOR: level.doors.push(pos); break;
        case TILE.SWITCH: level.switches.push(pos); break;
        case TILE.CRUSHER: level.crushers.push(pos); break;
        case TILE.CHECKPOINT: level.checkpoints.push(pos); break;
        default: break;
      }
      if (info.enemy) level.enemies.push({ ...pos, type: info.enemy });
      if (info.hazard) level.hazards.push({ ...pos, type: info.hazard });
      if (info.trap === "timedSpike") level.timedSpikes.push(pos);
      if (info.laser) level.lasers.push({ ...pos, dir: info.laser });
    }
    grid.push(row);
  }

  if (!level.start) throw new Error(`Level ${def.id}: no start (P)`);
  if (level.exits.length === 0) throw new Error(`Level ${def.id}: no exit (E)`);

  // Border must be solid so the player can never leave the map.
  for (let x = 0; x < width; x++) {
    if (!isStaticSolid(grid[0][x]) || !isStaticSolid(grid[height - 1][x])) {
      throw new Error(`Level ${def.id}: top/bottom border must be walls`);
    }
  }
  for (let y = 0; y < height; y++) {
    if (!isStaticSolid(grid[y][0]) || !isStaticSolid(grid[y][width - 1])) {
      throw new Error(`Level ${def.id}: left/right border must be walls`);
    }
  }

  // Precompute laser beam cells (beam travels until any solid tile).
  for (const laser of level.lasers) {
    const dx = laser.dir === "right" ? 1 : 0;
    const dy = laser.dir === "down" ? 1 : 0;
    laser.cells = [];
    let cx = laser.x + dx;
    let cy = laser.y + dy;
    while (cy < height && cx < width && !isStaticSolid(grid[cy][cx])) {
      laser.cells.push({ x: cx, y: cy });
      cx += dx;
      cy += dy;
    }
  }

  level.totals = {
    coins: level.coins.length,
    orbs: level.orbs.length,
    secrets: level.secrets.length,
  };
  return level;
}
