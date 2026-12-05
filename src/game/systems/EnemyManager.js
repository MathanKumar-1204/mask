import { Patroller, Chaser, Guardian } from "../entities/Enemy.js";
import { SawHazard, SpikeTrap, TimedSpikeTrap, LaserTrap, CrusherTrap } from "../entities/Hazard.js";
import { GAME_CONFIG } from "../config/gameConfig.js";

const TR = GAME_CONFIG.traps;

/** Creates and updates enemies and moving hazards; answers collision queries. */
export class EnemyManager {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
  }

  spawn(type, x, y, group) {
    const s = this.scene;
    let e;
    switch (type) {
      case "patrolH": e = new Patroller(s, x, y, "h"); break;
      case "patrolV": e = new Patroller(s, x, y, "v"); break;
      case "sawH": e = new SawHazard(s, x, y, "h"); break;
      case "sawV": e = new SawHazard(s, x, y, "v"); break;
      case "chaser": e = new Chaser(s, x, y); break;
      case "guardian": e = new Guardian(s, x, y); break;
      default: return null;
    }
    e.group = group;
    this.list.push(e);
    return e;
  }

  update(dt, now) {
    for (const e of this.list) {
      e.update(dt, now);
      e.sync(now);
    }
  }

  /** Returns the first enemy overlapping the player's continuous position. */
  hitTest(px, py) {
    const r = GAME_CONFIG.enemies.hitRadius;
    for (const e of this.list) {
      if (this.scene.now < e.stunUntil) continue;
      const rr = e.kind === "guardian" ? r + 0.15 : r;
      if (Math.abs(e.fx - px) < rr && Math.abs(e.fy - py) < rr) return e;
    }
    return null;
  }

  stunAround(x, y, radius, ms, now) {
    let n = 0;
    for (const e of this.list) {
      const dx = e.fx - x;
      const dy = e.fy - y;
      if (dx * dx + dy * dy <= radius * radius) {
        e.stunUntil = now + ms;
        n++;
      }
    }
    return n;
  }

  removeGroup(group) {
    this.list = this.list.filter((e) => {
      if (e.group === group) {
        e.destroy();
        return false;
      }
      return true;
    });
  }

  destroy() {
    for (const e of this.list) e.destroy();
    this.list = [];
  }
}

/** Static/timed traps: spikes, timed spikes, lasers, crushers. */
export class TrapManager {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.clock = 0;
  }

  addSpike(x, y, group) {
    return this.add(new SpikeTrap(this.scene, x, y), group);
  }

  addTimedSpike(x, y, group, i = 0) {
    return this.add(new TimedSpikeTrap(this.scene, x, y, TR.timedSpike.upMs + i * 650), group);
  }

  addLaser(laser, group, i = 0) {
    return this.add(new LaserTrap(this.scene, laser, TR.laser.onMs + i * 1100), group);
  }

  addCrusher(x, y, group, i = 0) {
    return this.add(new CrusherTrap(this.scene, x, y, TR.crusher.closedMs + i * 900), group);
  }

  add(trap, group) {
    trap.group = group;
    this.list.push(trap);
    return trap;
  }

  update(dtMs) {
    this.clock += dtMs;
    for (const t of this.list) t.update(this.clock);
  }

  deadlyAt(x, y) {
    for (const t of this.list) if (t.isDeadlyAt(x, y)) return t;
    return null;
  }

  removeGroup(group) {
    this.list = this.list.filter((t) => {
      if (t.group === group) {
        t.destroy();
        return false;
      }
      return true;
    });
  }

  destroy() {
    for (const t of this.list) t.destroy();
    this.list = [];
  }
}
