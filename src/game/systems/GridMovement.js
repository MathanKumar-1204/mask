import { DIRS } from "../config/tiles.js";

/**
 * Deterministic "slide until blocked" grid movement. Engine-independent so it
 * can be unit-tested. Position is always tile + direction * progress, so the
 * mover can never end up between cells: every stop snaps to a whole tile.
 *
 * Callbacks:
 *  isBlocked(x, y)        -> boolean
 *  onEnter(x, y, dir)     -> return false to halt immediately (death, exit)
 *  onStop(x, y, dir)      -> slide ended against a wall
 *  onStart(dir)           -> slide began
 *  onBump(dir)            -> pressed a direction that is blocked
 */
export class GridMovement {
  constructor({ x, y, isBlocked, onEnter, onStop, onStart, onBump }) {
    this.tx = x;
    this.ty = y;
    this.dir = null;
    this.facing = "down";
    this.progress = 0;
    this.moving = false;
    this.frozen = false;
    this.isBlocked = isBlocked;
    this.onEnter = onEnter || (() => true);
    this.onStop = onStop || (() => {});
    this.onStart = onStart || (() => {});
    this.onBump = onBump || (() => {});
  }

  get x() {
    return this.moving ? this.tx + DIRS[this.dir].x * this.progress : this.tx;
  }

  get y() {
    return this.moving ? this.ty + DIRS[this.dir].y * this.progress : this.ty;
  }

  /** Tile the mover currently overlaps most. */
  get occupiedX() {
    return this.moving && this.progress >= 0.5 ? this.tx + DIRS[this.dir].x : this.tx;
  }

  get occupiedY() {
    return this.moving && this.progress >= 0.5 ? this.ty + DIRS[this.dir].y : this.ty;
  }

  tryStart(dirName) {
    const d = DIRS[dirName];
    if (!d) return false;
    this.facing = dirName;
    if (this.isBlocked(this.tx + d.x, this.ty + d.y)) {
      this.onBump(dirName);
      return false;
    }
    this.dir = dirName;
    this.moving = true;
    this.progress = 0;
    this.onStart(dirName);
    return true;
  }

  stop() {
    const dir = this.dir;
    this.moving = false;
    this.progress = 0;
    this.onStop(this.tx, this.ty, dir);
  }

  halt() {
    this.moving = false;
    this.progress = 0;
  }

  teleport(x, y) {
    this.tx = x;
    this.ty = y;
    this.halt();
  }

  /**
   * Advance by dt seconds at `speed` tiles/second, pulling buffered input from
   * `input.consume()` whenever the mover is idle. Leftover time after a stop is
   * spent on the next queued slide so fast inputs never feel delayed.
   */
  update(dt, speed, input) {
    if (this.frozen) return;
    let remaining = Math.max(0, dt) * speed;
    for (let guard = 0; guard < 256; guard++) {
      if (!this.moving) {
        const next = input ? input.consume() : null;
        if (!next) return;
        if (!this.tryStart(next)) continue;
      }
      const d = DIRS[this.dir];
      // A dynamic wall (crusher) may have closed in front of us.
      if (this.isBlocked(this.tx + d.x, this.ty + d.y)) {
        this.stop();
        continue;
      }
      if (remaining <= 0) return;
      const step = Math.min(remaining, 1 - this.progress);
      this.progress += step;
      remaining -= step;
      if (this.progress >= 1 - 1e-9) {
        this.tx += d.x;
        this.ty += d.y;
        this.progress = 0;
        const cont = this.onEnter(this.tx, this.ty, this.dir);
        if (cont === false || this.frozen) {
          this.halt();
          return;
        }
        if (!this.moving) return;
        if (this.isBlocked(this.tx + d.x, this.ty + d.y)) this.stop();
      }
    }
  }
}
