import { TILE } from "../config/tiles.js";
import { GAME_CONFIG } from "../config/gameConfig.js";
import { createRng } from "./rng.js";
import { exploreSlideGraph } from "./MazeAnalyzer.js";

const { width: W, chunkRows: CH, maxCoinsPerRow } = GAME_CONFIG.endless;
const CELLS_X = (W - 1) / 2; // 7
const CELLS_Y = CH / 2; // 8
const MAX_ATTEMPTS = 16;

/**
 * Procedural generator for Endless Escape.
 *
 * Rows are indexed by `r`, counting upward from the floor (r = 0). Each chunk
 * is a 15x16 block carved as a braided maze, then validated with the slide
 * graph: from every position the player can stop at, the top of the chunk must
 * still be reachable (no soft-locks). Failing chunks are regenerated.
 */
export class EndlessMazeGenerator {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.rng = createRng(this.seed);
    this.width = W;
    this.rows = [];
    this.chunks = [];
    this.start = { x: 7, r: 1 };
    this.confirmed = [];
    this.lastStops = [];
    this.stats = { attempts: 0, fallbacks: 0 };
  }

  getTile(x, r) {
    if (x < 0 || x >= W || r < 0 || r >= this.rows.length) return TILE.WALL;
    return this.rows[r][x];
  }

  /** Generate chunks until at least `rowCount` rows exist. Returns newly created chunks. */
  ensureRows(rowCount) {
    const created = [];
    while (this.rows.length < rowCount) created.push(this.generateChunk());
    return created;
  }

  difficulty(index) {
    return Math.min(1, index / 12);
  }

  generateChunk() {
    const index = this.chunks.length;
    const base = index * CH;
    let result = null;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      this.stats.attempts++;
      this.installRows(base, this.carve(index));
      result = this.validate(base);
      if (result.ok) break;
    }
    if (!result.ok) {
      this.stats.fallbacks++;
      // Guaranteed fallback: an open sanctuary chamber with no boundary wall.
      // The previous chunk was validated to reach its top row, and from any
      // spot in an empty room a single upward slide reaches the chamber's top.
      const rows = Array.from({ length: CH }, () => {
        const row = new Uint8Array(W).fill(TILE.EMPTY);
        row[0] = TILE.WALL;
        row[W - 1] = TILE.WALL;
        return row;
      });
      this.installRows(base, rows);
      result = this.validate(base);
    }

    const chunk = {
      index,
      base,
      coins: [],
      orbs: [],
      powerups: [],
      enemies: [],
      hazards: [],
      timedSpikes: [],
      lasers: [],
    };
    result = this.placeSpikes(chunk, result);
    this.placeHazards(chunk, result);
    this.placeItems(chunk, result);
    if (index > 0) this.confirmed[index - 1] = result.confirm;
    this.lastStops = result.stops;
    this.chunks.push(chunk);
    return chunk;
  }

  /** True if every tile from row r+1 up to (but excluding) row `top` is open in column x. */
  clearAbove(x, r, top) {
    for (let y = r + 1; y < top; y++) if (this.getTile(x, y) === TILE.WALL) return false;
    return true;
  }

  installRows(base, rows) {
    for (let i = 0; i < CH; i++) this.rows[base + i] = rows[i];
  }

  carve(index) {
    const rng = this.rng;
    const rows = Array.from({ length: CH }, () => new Uint8Array(W).fill(TILE.WALL));
    const open = (cx, cy) => (rows[1 + 2 * cy][1 + 2 * cx] = TILE.EMPTY);
    const between = (ax, ay, bx, by) => (rows[1 + ay + by][1 + ax + bx] = TILE.EMPTY);

    // Recursive backtracker (iterative) for a perfect maze.
    const seen = new Uint8Array(CELLS_X * CELLS_Y);
    const stack = [[rng.int(0, CELLS_X - 1), 0]];
    seen[stack[0][1] * CELLS_X + stack[0][0]] = 1;
    open(stack[0][0], stack[0][1]);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (stack.length) {
      const [cx, cy] = stack[stack.length - 1];
      const options = [];
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && ny >= 0 && nx < CELLS_X && ny < CELLS_Y && !seen[ny * CELLS_X + nx]) options.push([nx, ny]);
      }
      if (!options.length) {
        stack.pop();
        continue;
      }
      const [nx, ny] = rng.pick(options);
      seen[ny * CELLS_X + nx] = 1;
      open(nx, ny);
      between(cx, cy, nx, ny);
      stack.push([nx, ny]);
    }

    // Braid: remove extra walls to create loops so players are rarely cornered.
    const loopChance = 0.16;
    for (let cy = 0; cy < CELLS_Y; cy++) {
      for (let cx = 0; cx < CELLS_X; cx++) {
        if (cx + 1 < CELLS_X && rng.chance(loopChance)) between(cx, cy, cx + 1, cy);
        if (cy + 1 < CELLS_Y && rng.chance(loopChance)) between(cx, cy, cx, cy + 1);
      }
    }

    // Occasional open chamber for long, fast slides.
    if (rng.chance(0.35)) {
      const rw = rng.int(2, 3);
      const rh = 2;
      const rx = rng.int(0, CELLS_X - rw);
      const ry = rng.int(1, CELLS_Y - rh);
      for (let y = 1 + 2 * ry; y <= 1 + 2 * (ry + rh - 1); y++) {
        for (let x = 1 + 2 * rx; x <= 1 + 2 * (rx + rw - 1); x++) rows[y][x] = TILE.EMPTY;
      }
    }

    if (index === 0) {
      // Safe starting corridor.
      for (let x = 1; x < W - 1; x++) rows[1][x] = TILE.EMPTY;
    } else {
      // Openings in the boundary wall connecting to the previous chunk. The
      // player can only use an opening if a slide can carry them up into it,
      // so favour columns with a reachable stop below a clear vertical run.
      const count = rng.int(2, 3);
      const cols = rng.shuffle(Array.from({ length: CELLS_X }, (_, i) => 1 + 2 * i));
      const base = index * CH;
      const usable = cols.filter((x) => this.lastStops.some((st) => st.x === x && this.clearAbove(x, st.r, base)));
      const xs = [...new Set([...usable.slice(0, rng.int(1, 2)), ...cols])].slice(0, count);
      for (const x of xs) rows[0][x] = TILE.EMPTY;
    }
    return rows;
  }

  /**
   * Slide-graph validation of a freshly installed chunk.
   *
   * The window spans the new chunk plus three real chunks below it, starting
   * from stops that were reachable in the previous validation. It requires:
   *  - the top row of the new chunk is reachable,
   *  - no stop in the previous or new chunk is a soft-lock,
   *  - no column is open for the chunk's full height.
   */
  validate(base) {
    const lo = Math.max(0, base - 3 * CH);
    const hi = base + CH - 1;
    const height = hi - lo + 1;
    // Conservative boundaries: the not-yet-generated space above counts as a
    // way onward (EXIT) but never as a place to stop, and slides that leave
    // through the bottom of the window are discarded (SPIKE). Every stop found
    // is therefore reachable no matter what is generated later, and future
    // chunks can only add routes, never remove them.
    const getTile = (x, y) => {
      const r = hi - y;
      if (x <= 0 || x >= W - 1) return TILE.WALL;
      if (r > hi) return TILE.EXIT;
      if (r < lo) return lo === 0 ? TILE.WALL : TILE.SPIKE;
      return this.rows[r][x];
    };
    // Start from stops two chunks down: those were confirmed with the chunk
    // above them already in place, so they are genuinely reachable.
    const idx = Math.floor(base / CH);
    const anchor = idx >= 2 ? this.confirmed[idx - 2] || [] : [];
    const starts = anchor
      .filter((s) => s.r >= lo && s.r <= hi && getTile(s.x, hi - s.r) !== TILE.WALL)
      .map((s) => ({ x: s.x, y: hi - s.r }));
    if (!starts.length) starts.push({ x: this.start.x, y: hi - this.start.r });
    const res = exploreSlideGraph({ width: W, height, getTile, starts });
    const lockFloor = Math.max(0, base - CH);
    const locks = res.softLocks.filter((s) => hi - s.y >= lockFloor);
    const stops = [];
    const confirm = [];
    for (const st of res.visited.values()) {
      const r = hi - st.y;
      if (r >= base) stops.push({ x: st.x, r });
      else if (r >= lockFloor) confirm.push({ x: st.x, r });
    }
    const traversed = [];
    const seen = new Set();
    for (const idx of res.traversed) {
      const x = idx % W;
      const r = hi - Math.floor(idx / W);
      if (idx < 0 || r > hi) continue;
      seen.add(`${x},${r}`);
      if (r >= base) traversed.push({ x, r });
    }
    // No column may be open for the full height of the chunk: that keeps every
    // slide within two neighbouring chunks, so this local check stays exact.
    let fullColumn = false;
    for (let x = 1; x < W - 1 && !fullColumn; x++) fullColumn = this.clearAbove(x, base - 1, base + CH);
    // Items already placed in the chunks below that are still reachable.
    let itemsReachable = 0;
    for (const prev of [this.chunks[idx - 1], this.chunks[idx - 2]]) {
      if (!prev) continue;
      for (const p of [...prev.coins, ...prev.orbs, ...prev.powerups]) if (seen.has(`${p.x},${p.r}`)) itemsReachable++;
    }
    return {
      itemsReachable,
      ok: res.goalReached && locks.length === 0 && !fullColumn,
      goalReached: res.goalReached,
      softLocks: locks.length,
      stops,
      confirm,
      traversed,
    };
  }

  isStop(x, r) {
    // A cell where a slide can end: at least one neighbour is solid.
    return (
      this.getTile(x + 1, r) === TILE.WALL ||
      this.getTile(x - 1, r) === TILE.WALL ||
      this.getTile(x, r + 1) === TILE.WALL ||
      this.getTile(x, r - 1) === TILE.WALL
    );
  }

  placeSpikes(chunk, result) {
    if (chunk.index === 0) return result;
    const d = this.difficulty(chunk.index);
    const want = this.rng.int(0, 1 + Math.round(d * 3));
    if (!want) return result;
    const startKey = `${this.start.x},${this.start.r}`;
    const candidates = this.rng.shuffle(
      result.traversed.filter((c) => c.r > chunk.base + 1 && `${c.x},${c.r}` !== startKey),
    );
    let placed = 0;
    for (const c of candidates) {
      if (placed >= want) break;
      const prev = this.rows[c.r][c.x];
      if (prev !== TILE.EMPTY) continue;
      this.rows[c.r][c.x] = TILE.SPIKE;
      const check = this.validate(chunk.base);
      // A spike may not cut off items placed in the chunks below.
      if (check.ok && check.itemsReachable >= result.itemsReachable) {
        result = check;
        placed++;
      } else {
        this.rows[c.r][c.x] = prev;
      }
    }
    return result;
  }

  placeHazards(chunk, result) {
    const rng = this.rng;
    const d = this.difficulty(chunk.index);
    const { index, base } = chunk;
    if (index === 0) return;
    const trav = new Set(result.traversed.map((c) => `${c.x},${c.r}`));
    const occupied = new Set();
    const open = (x, r) => this.getTile(x, r) === TILE.EMPTY;

    // Horizontal runs for patrollers, vertical runs for saws.
    const hRuns = [];
    for (let r = base + 2; r < base + CH; r++) {
      let x = 1;
      while (x < W - 1) {
        if (!open(x, r)) { x++; continue; }
        let end = x;
        while (end + 1 < W - 1 && open(end + 1, r)) end++;
        if (end - x + 1 >= 4 && trav.has(`${x},${r}`)) hRuns.push({ x, r, len: end - x + 1 });
        x = end + 1;
      }
    }
    const vRuns = [];
    for (let x = 1; x < W - 1; x++) {
      let r = base + 2;
      while (r < base + CH) {
        if (!open(x, r)) { r++; continue; }
        let end = r;
        while (end + 1 < base + CH && open(x, end + 1)) end++;
        if (end - r + 1 >= 4 && trav.has(`${x},${r}`)) vRuns.push({ x, r, len: end - r + 1 });
        r = end + 1;
      }
    }
    rng.shuffle(hRuns);
    rng.shuffle(vRuns);

    const patrols = index >= 2 ? rng.int(0, 1 + Math.round(d * 1.5)) : 0;
    for (let i = 0; i < patrols && i < hRuns.length; i++) {
      const run = hRuns[i];
      const x = run.x + rng.int(0, run.len - 1);
      chunk.enemies.push({ x, r: run.r, type: "patrolH" });
      occupied.add(`${x},${run.r}`);
    }
    if (index >= 3 && vRuns.length && rng.chance(0.25 + d * 0.4)) {
      const run = vRuns[0];
      chunk.hazards.push({ x: run.x, r: run.r + 1, type: "sawV" });
    }
    if (index >= 6 && rng.chance(0.2 + d * 0.3)) {
      const cells = result.traversed.filter((c) => c.r > base + 8 && !occupied.has(`${c.x},${c.r}`));
      if (cells.length) {
        const c = rng.pick(cells);
        chunk.enemies.push({ x: c.x, r: c.r, type: "chaser" });
      }
    }
    if (index >= 3) {
      const n = rng.int(0, 1 + Math.round(d * 2));
      const cells = rng.shuffle(result.traversed.filter((c) => c.r > base + 1 && open(c.x, c.r)));
      for (let i = 0; i < n && i < cells.length; i++) {
        chunk.timedSpikes.push({ x: cells[i].x, r: cells[i].r });
        occupied.add(`${cells[i].x},${cells[i].r}`);
      }
    }
    if (index >= 4 && rng.chance(0.3 + d * 0.3)) {
      const rowsWithRun = [];
      for (let r = base + 2; r < base + CH; r++) if (open(1, r) && open(2, r) && open(3, r)) rowsWithRun.push(r);
      if (rowsWithRun.length) {
        const r = rng.pick(rowsWithRun);
        this.rows[r][0] = TILE.LASER;
        const cells = [];
        for (let x = 1; x < W - 1 && open(x, r); x++) cells.push({ x, r });
        chunk.lasers.push({ x: 0, r, dir: "right", cells });
      }
    }
    chunk.occupied = occupied;
  }

  placeItems(chunk, result) {
    const rng = this.rng;
    const occupied = chunk.occupied || new Set();
    const perRow = new Map();
    const startKey = `${this.start.x},${this.start.r}`;
    const cells = rng.shuffle(
      result.traversed.filter(
        (c) => this.getTile(c.x, c.r) === TILE.EMPTY && !occupied.has(`${c.x},${c.r}`) && `${c.x},${c.r}` !== startKey,
      ),
    );
    const used = new Set();
    const take = () => {
      for (const c of cells) {
        const k = `${c.x},${c.r}`;
        if (!used.has(k)) {
          used.add(k);
          return c;
        }
      }
      return null;
    };
    if (rng.chance(0.45)) {
      const c = take();
      if (c) chunk.orbs.push(c);
    }
    if (chunk.index > 0 && rng.chance(0.42)) {
      const c = take();
      const type = rng.pick(["speed", "shield", "shield", "magnet", "magnet", "slow", "slow", "life"]);
      if (c) chunk.powerups.push({ ...c, type });
    }
    for (const c of cells) {
      const k = `${c.x},${c.r}`;
      if (used.has(k)) continue;
      const n = perRow.get(c.r) || 0;
      if (n >= maxCoinsPerRow) continue;
      if (rng.chance(0.34)) {
        chunk.coins.push({ x: c.x, r: c.r });
        perRow.set(c.r, n + 1);
        used.add(k);
      }
    }
    delete chunk.occupied;
  }
}
