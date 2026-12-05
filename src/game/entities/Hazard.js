import { GAME_CONFIG } from "../config/gameConfig.js";
import { Patroller } from "./Enemy.js";

const T = GAME_CONFIG.tileSize;
const TR = GAME_CONFIG.traps;
const cx = (x) => x * T + T / 2;

/** Cycle state helper: returns "on" | "warn" | "off" for a periodic trap. */
function phaseState(clock, phase, period, onMs, warnMs) {
  const t = (clock + phase) % period;
  if (t < onMs) return "on";
  if (t >= period - warnMs) return "warn";
  return "off";
}

/** Static floor spikes (lethality handled through the tile grid). */
export class SpikeTrap {
  constructor(scene, x, y) {
    this.x = x;
    this.y = y;
    this.sprite = scene.add.image(cx(x), cx(y), "spikes", 2).setDepth(8);
  }
  update() {}
  isDeadlyAt() {
    return false;
  }
  destroy() {
    this.sprite.destroy();
  }
}

/** Spikes that rise and retract on a timer, flashing orange before rising. */
export class TimedSpikeTrap {
  constructor(scene, x, y, phase) {
    this.x = x;
    this.y = y;
    this.phase = phase;
    this.state = "off";
    this.sprite = scene.add.image(cx(x), cx(y), "spikes", 0).setDepth(8);
  }
  update(clock) {
    const s = phaseState(clock, this.phase, TR.timedSpike.period, TR.timedSpike.upMs, TR.timedSpike.warnMs);
    if (s !== this.state) {
      this.state = s;
      this.sprite.setFrame(s === "on" ? 2 : s === "warn" ? 1 : 0);
    }
  }
  isDeadlyAt(x, y) {
    return this.state === "on" && x === this.x && y === this.y;
  }
  destroy() {
    this.sprite.destroy();
  }
}

/** Wall-mounted laser that fires a beam across a corridor. */
export class LaserTrap {
  constructor(scene, laser, phase) {
    this.cells = laser.cells;
    this.phase = phase;
    this.state = "off";
    this.cellSet = new Set(laser.cells.map((c) => `${c.x},${c.y}`));
    const down = laser.dir === "down";
    this.emitter = scene.add.image(cx(laser.x), cx(laser.y), "laser_emitter").setDepth(9).setAngle(down ? 90 : 0);
    this.beams = laser.cells.map((c) =>
      scene.add.image(cx(c.x), cx(c.y), "laserbeam", 1).setDepth(26).setAngle(down ? 90 : 0).setVisible(false),
    );
  }
  update(clock) {
    const s = phaseState(clock, this.phase, TR.laser.period, TR.laser.onMs, TR.laser.warnMs);
    if (s === this.state) {
      if (s === "on") for (const b of this.beams) b.setAlpha(0.85 + Math.random() * 0.15);
      return;
    }
    this.state = s;
    for (const b of this.beams) {
      b.setVisible(s !== "off");
      b.setFrame(s === "on" ? 0 : 1);
    }
  }
  isDeadlyAt(x, y) {
    return this.state === "on" && this.cellSet.has(`${x},${y}`);
  }
  destroy() {
    this.emitter.destroy();
    for (const b of this.beams) b.destroy();
  }
}

/** A block that periodically slams shut, becoming a wall. Shakes before closing. */
export class CrusherTrap {
  constructor(scene, x, y, phase) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.phase = phase;
    this.state = "off"; // off = open floor, warn = shaking, on = closed (solid)
    this.floor = scene.add.image(cx(x), cx(y), "crusher_floor").setDepth(5);
    this.block = scene.add.image(cx(x), cx(y), "crusher", 0).setDepth(12).setVisible(false);
  }
  get closed() {
    return this.state === "on";
  }
  update(clock) {
    const period = TR.crusher.period;
    const s = phaseState(clock, this.phase, period, TR.crusher.closedMs, TR.crusher.warnMs);
    if (s === "warn") {
      this.block.setVisible(true).setFrame(1).setAlpha(0.45);
      this.block.x = cx(this.x) + (Math.random() < 0.5 ? -1 : 1);
    }
    if (s === this.state) return;
    const prev = this.state;
    this.state = s;
    if (s === "on") {
      this.block.setVisible(true).setFrame(0).setAlpha(1).setX(cx(this.x));
      this.scene.maze.setDynamicSolid(this.x, this.y, true);
      if (prev !== "on") this.scene.onCrusherClosed(this);
    } else {
      this.scene.maze.setDynamicSolid(this.x, this.y, false);
      if (s === "off") this.block.setVisible(false);
    }
  }
  isDeadlyAt() {
    return false;
  }
  destroy() {
    this.scene.maze.setDynamicSolid(this.x, this.y, false);
    this.floor.destroy();
    this.block.destroy();
  }
}

/** Crystal saw: a moving hazard that sweeps a corridor. */
export class SawHazard extends Patroller {
  constructor(scene, x, y, axis) {
    super(scene, x, y, axis, GAME_CONFIG.enemies.sawSpeed, "saw", "saw-spin");
    this.kind = "saw";
    this.sprite.setDepth(24);
  }
}
