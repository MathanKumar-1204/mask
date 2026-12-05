import { GAME_CONFIG } from "../config/gameConfig.js";
import { DIRS } from "../config/tiles.js";

const T = GAME_CONFIG.tileSize;
const E = GAME_CONFIG.enemies;

/** Base for anything that walks tile-to-tile (never through walls). */
export class TileWalker {
  constructor(scene, x, y, speed) {
    this.scene = scene;
    this.tx = x;
    this.ty = y;
    this.nx = x;
    this.ny = y;
    this.progress = 0;
    this.speed = speed;
    this.stunUntil = 0;
    this.alive = true;
  }

  get fx() {
    return this.tx + (this.nx - this.tx) * this.progress;
  }

  get fy() {
    return this.ty + (this.ny - this.ty) * this.progress;
  }

  solid(x, y) {
    return this.scene.maze.isSolid(x, y);
  }

  /** Choose the next tile; return [x, y] or null to stay put. */
  decide() {
    return null;
  }

  update(dt, now) {
    if (now < this.stunUntil) return;
    if (this.nx === this.tx && this.ny === this.ty) {
      const next = this.decide();
      if (!next) return;
      [this.nx, this.ny] = next;
      this.progress = 0;
    }
    // A crusher may slam shut in front of us: turn back.
    if (this.solid(this.nx, this.ny) && this.progress < 0.5) {
      this.nx = this.tx;
      this.ny = this.ty;
      this.progress = 0;
      this.onBlocked?.();
      return;
    }
    this.progress += this.speed * dt;
    if (this.progress >= 1) {
      this.tx = this.nx;
      this.ty = this.ny;
      this.progress = 0;
    }
  }

  place(sprite) {
    sprite.setPosition(Math.round(this.fx * T + T / 2), Math.round(this.fy * T + T / 2));
  }
}

/** Patrols back and forth along one axis, reversing at walls. */
export class Patroller extends TileWalker {
  constructor(scene, x, y, axis, speed = E.patrolSpeed, texture = "bat", anim = "bat-fly") {
    super(scene, x, y, speed);
    this.kind = "patrol";
    this.d = axis === "v" ? DIRS.down : DIRS.right;
    this.sprite = scene.add.sprite(x * T + T / 2, y * T + T / 2, texture).setDepth(25);
    if (anim) this.sprite.play(anim);
  }

  decide() {
    let { x, y } = this.d;
    if (this.solid(this.tx + x, this.ty + y)) {
      this.d = { x: -x, y: -y };
      ({ x, y } = this.d);
      if (this.solid(this.tx + x, this.ty + y)) return null;
    }
    if (this.d.x) this.sprite.setFlipX(this.d.x < 0);
    return [this.tx + x, this.ty + y];
  }

  onBlocked() {
    this.d = { x: -this.d.x, y: -this.d.y };
  }

  sync(now) {
    this.place(this.sprite);
    this.sprite.setTint(now < this.stunUntil ? 0x6fa8ff : 0xffffff);
  }

  destroy() {
    this.alive = false;
    this.sprite.destroy();
  }
}

/** Hunts the player using breadth-first search over walkable tiles. */
export class Chaser extends TileWalker {
  constructor(scene, x, y, speed = E.chaserSpeed, texture = "shade", anim = "shade-float") {
    super(scene, x, y, speed);
    this.kind = "chaser";
    this.active = false;
    this.wakeAt = 0;
    this.path = null;
    this.repathAt = 0;
    this.sprite = scene.add.sprite(x * T + T / 2, y * T + T / 2, texture).setDepth(25);
    if (anim) this.sprite.play(anim);
    this.alert = scene.add.text(0, 0, "!", { fontFamily: scene.fonts.display, fontSize: "8px", color: "#F9E547" });
    this.alert.setOrigin(0.5, 1).setDepth(40).setVisible(false);
  }

  bfs(goalX, goalY, limit = 900) {
    const startKey = `${this.tx},${this.ty}`;
    const prev = new Map([[startKey, null]]);
    const q = [[this.tx, this.ty]];
    let head = 0;
    while (head < q.length && prev.size < limit) {
      const [cx, cy] = q[head++];
      if (cx === goalX && cy === goalY) {
        const path = [];
        let k = `${cx},${cy}`;
        while (k) {
          path.push(k.split(",").map(Number));
          k = prev.get(k);
        }
        return path.reverse();
      }
      for (const d of [DIRS.up, DIRS.down, DIRS.left, DIRS.right]) {
        const nx = cx + d.x;
        const ny = cy + d.y;
        const k = `${nx},${ny}`;
        if (prev.has(k) || this.solid(nx, ny)) continue;
        prev.set(k, `${cx},${cy}`);
        q.push([nx, ny]);
      }
    }
    return null;
  }

  update(dt, now) {
    const p = this.scene.playerTile();
    if (!this.active) {
      const dist = Math.abs(p.x - this.tx) + Math.abs(p.y - this.ty);
      if (dist <= E.chaserActivateRange && this.wakeAt === 0) {
        // Fair warning before the hunt starts.
        this.wakeAt = now + 700;
        this.alert.setVisible(true);
        this.scene.audio.play("enemy");
      }
      if (this.wakeAt && now >= this.wakeAt) {
        this.active = true;
        this.alert.setVisible(false);
      }
      return;
    }
    if (now >= this.repathAt) {
      this.path = this.bfs(p.x, p.y);
      this.repathAt = now + E.chaserRepathMs;
    }
    super.update(dt, now);
  }

  decide() {
    if (!this.path || this.path.length < 2) return null;
    // Path was computed from where we stood; find our position in it.
    const idx = this.path.findIndex(([x, y]) => x === this.tx && y === this.ty);
    const next = this.path[idx + 1];
    if (!next || this.solid(next[0], next[1])) return null;
    if (next[0] !== this.tx) this.sprite.setFlipX(next[0] < this.tx);
    return next;
  }

  sync(now) {
    this.place(this.sprite);
    this.alert.setPosition(this.sprite.x, this.sprite.y - 7);
    this.sprite.setTint(now < this.stunUntil ? 0x6fa8ff : 0xffffff);
    this.sprite.setAlpha(this.active ? 1 : 0.7);
  }

  destroy() {
    this.alive = false;
    this.alert.destroy();
    this.sprite.destroy();
  }
}

/** Temple Guardian: slow hunter that emits telegraphed shockwaves. */
export class Guardian extends Chaser {
  constructor(scene, x, y) {
    super(scene, x, y, E.guardianSpeed, "guardian", null);
    this.kind = "guardian";
    this.sprite.setScale(1.35);
    this.nextPulse = 0;
    this.warning = false;
    this.ring = scene.add.image(0, 0, "ring").setDepth(24).setVisible(false).setTint(0xff3b5c);
  }

  update(dt, now) {
    super.update(dt, now);
    if (!this.active || now < this.stunUntil) {
      this.warning = false;
      return;
    }
    if (!this.nextPulse) this.nextPulse = now + E.guardianPulseEvery;
    this.warning = now >= this.nextPulse - E.guardianPulseWarnMs;
    if (now >= this.nextPulse) {
      this.nextPulse = now + E.guardianPulseEvery;
      this.pulse();
    }
  }

  pulse() {
    const r = E.guardianPulseRadius * T;
    this.ring.setVisible(true).setPosition(this.sprite.x, this.sprite.y).setScale(0.2).setAlpha(1);
    this.scene.tweens.add({
      targets: this.ring,
      scale: (r * 2) / 28,
      alpha: 0,
      duration: 320,
      onComplete: () => this.ring.setVisible(false),
    });
    this.scene.audio.play("pulse");
    this.scene.cameras.main.shake(120, 0.004);
    this.scene.onGuardianPulse(this);
  }

  sync(now) {
    super.sync(now);
    this.sprite.setFrame(this.warning && Math.floor(now / 90) % 2 ? 1 : 0);
  }

  destroy() {
    this.ring.destroy();
    super.destroy();
  }
}
