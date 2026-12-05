import { TILE, DIR_LIST, DIRS, isStaticSolid } from "../config/tiles.js";

/**
 * Slide-graph analysis for "move until blocked" mazes.
 *
 * Because the player can only stop against a solid tile, ordinary flood-fill
 * reachability is wrong for this genre. Instead we explore the graph of
 * *stop positions* (plus whether the door switch has been pressed) and record
 * every cell the player passes through on the way.
 *
 * Timing-based traps (timed spikes, lasers, crushers, saws, enemies) are
 * treated as passable: they can always be waited out. Static spikes are lethal
 * and slides through them are discarded.
 */

/** Simulate one slide. Pure and allocation-light. */
export function simulateSlide(getTile, x, y, dirName, switchOn, maxSteps = 4096) {
  const d = DIRS[dirName];
  let cx = x;
  let cy = y;
  let on = switchOn;
  const cells = [];
  for (let i = 0; i < maxSteps; i++) {
    const nx = cx + d.x;
    const ny = cy + d.y;
    const t = getTile(nx, ny);
    if (isStaticSolid(t, on)) break;
    cx = nx;
    cy = ny;
    cells.push(cx, cy);
    if (t === TILE.SPIKE) return { dead: true, x: cx, y: cy, on, cells };
    if (t === TILE.SWITCH) on = true;
    if (t === TILE.EXIT) return { exit: true, x: cx, y: cy, on, cells };
  }
  return { x: cx, y: cy, on, cells, moved: cells.length > 0 };
}

/**
 * Explore the whole slide graph from a start position.
 * @param {object} opts
 * @param {number} opts.width
 * @param {number} opts.height
 * @param {(x:number,y:number)=>number} opts.getTile  out of bounds must return WALL
 * @param {{x:number,y:number}[]} opts.starts
 * @param {(x:number,y:number)=>boolean} [opts.isGoal] treat reaching these cells as success
 */
export function exploreSlideGraph({ width, height, getTile, starts, isGoal }) {
  const key = (x, y, on) => ((y * width + x) << 1) | (on ? 1 : 0);
  const visited = new Map(); // state key -> {x,y,on}
  const edges = new Map(); // state key -> array of {to: key|-1(goal), len}
  const traversed = new Set(); // cell index y*width+x
  const queue = [];
  let goalReached = false;

  for (const s of starts) {
    const k = key(s.x, s.y, false);
    if (!visited.has(k)) {
      visited.set(k, { x: s.x, y: s.y, on: false });
      queue.push(k);
      traversed.add(s.y * width + s.x);
    }
  }

  while (queue.length) {
    const k = queue.shift();
    const st = visited.get(k);
    const out = [];
    for (const dir of DIR_LIST) {
      const r = simulateSlide(getTile, st.x, st.y, dir, st.on, width * height);
      if (r.dead) continue;
      if (!r.exit && !r.moved) continue;
      let hitGoal = false;
      let len = 0;
      for (let i = 0; i < r.cells.length; i += 2) {
        traversed.add(r.cells[i + 1] * width + r.cells[i]);
        len++;
        if (isGoal && isGoal(r.cells[i], r.cells[i + 1])) hitGoal = true;
      }
      if (r.exit || hitGoal) {
        goalReached = true;
        out.push({ to: -1, len });
        if (r.exit) continue;
      }
      const nk = key(r.x, r.y, r.on);
      out.push({ to: nk, len });
      if (!visited.has(nk)) {
        visited.set(nk, { x: r.x, y: r.y, on: r.on });
        queue.push(nk);
      }
    }
    edges.set(k, out);
  }

  // Reverse reachability: which states can still reach the goal?
  const canFinish = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    for (const [k, out] of edges) {
      if (canFinish.has(k)) continue;
      for (const e of out) {
        if (e.to === -1 || canFinish.has(e.to)) {
          canFinish.add(k);
          changed = true;
          break;
        }
      }
    }
  }

  const softLocks = [];
  for (const [k, st] of visited) if (!canFinish.has(k)) softLocks.push(st);

  // Dijkstra for the minimum number of tiles needed to reach the goal.
  let minTiles = Infinity;
  if (goalReached) {
    const dist = new Map();
    const open = [];
    for (const s of starts) {
      const k = key(s.x, s.y, false);
      dist.set(k, 0);
      open.push([0, k]);
    }
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [d, k] = open.splice(bi, 1)[0];
      if (d > (dist.get(k) ?? Infinity)) continue;
      for (const e of edges.get(k) || []) {
        const nd = d + e.len;
        if (e.to === -1) {
          if (nd < minTiles) minTiles = nd;
          continue;
        }
        if (nd < (dist.get(e.to) ?? Infinity)) {
          dist.set(e.to, nd);
          open.push([nd, e.to]);
        }
      }
    }
  }

  return { visited, traversed, goalReached, softLocks, minTiles };
}

/** Full validation report for a parsed classic level. */
export function analyzeLevel(level) {
  const { width, height, grid } = level;
  const getTile = (x, y) => (x < 0 || y < 0 || x >= width || y >= height ? TILE.WALL : grid[y][x]);
  const res = exploreSlideGraph({ width, height, getTile, starts: [level.start] });
  const reach = (p) => res.traversed.has(p.y * width + p.x);
  const unreachable = [];
  for (const c of level.coins) if (!reach(c)) unreachable.push({ ...c, kind: "coin" });
  for (const c of level.orbs) if (!reach(c)) unreachable.push({ ...c, kind: "orb" });
  for (const c of level.secrets) if (!reach(c)) unreachable.push({ ...c, kind: "secret" });
  for (const c of level.powerups) if (!reach(c)) unreachable.push({ ...c, kind: c.type });
  for (const c of level.switches) if (!reach(c)) unreachable.push({ ...c, kind: "switch" });
  return {
    exitReachable: res.goalReached,
    minTiles: res.minTiles,
    softLocks: res.softLocks,
    unreachable,
    stopCount: res.visited.size,
  };
}
