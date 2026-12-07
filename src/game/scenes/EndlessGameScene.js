import { BaseGameScene } from "./BaseGameScene.js";
import { GAME_CONFIG } from "../config/gameConfig.js";
import { TILE } from "../config/tiles.js";
import { EndlessMazeGenerator } from "../systems/MazeGenerator.js";
import { voidSpeedAt } from "../systems/scoring.js";

const T = GAME_CONFIG.tileSize;
const EC = GAME_CONFIG.endless;

/**
 * Endless Escape: climb a procedurally generated maze while the Surge rises
 * from below. World rows count upward; tile y = -row.
 */
export class EndlessGameScene extends BaseGameScene {
  constructor() {
    super("EndlessGameScene");
  }

  create() {
    const seed = this.runData.seed ?? Math.floor(Math.random() * 2 ** 31);
    this.seed = seed;
    this.gen = new EndlessMazeGenerator(seed);
    this.setupCommon("endless");
    this.maze.setSource((x, y) => this.gen.getTile(x, -y));
    this.rendered = new Set();
    this.ensureWorld(0);

    this.createPlayer(this.gen.start.x, -this.gen.start.r);
    this.lives = 1;
    this.elapsed = 0;
    this.voidRow = EC.voidStartRow;

    const mw = EC.width * T;
    this.surge = this.add.tileSprite(0, 0, mw, 16, "void").setOrigin(0, 0).setDepth(35);
    this.surgeBody = this.add.rectangle(0, 0, mw, 480, 0x2b0612).setOrigin(0, 0).setDepth(35);
    this.surgeGlow = this.add.rectangle(0, 0, mw, 6, 0xff3b5c, 0.35).setOrigin(0, 1).setDepth(35);

    const cam = this.cameras.main;
    this.mapWidth = mw;
    this.fitCamera();
    this.camY = this.player.sprite.y - (cam.height / cam.zoom) * 0.62;
    cam.scrollY = this.camY - this.camOffsetY;

    this.hud.reset({ mode: "endless", levelName: "Endless Escape", lives: this.lives, score: 0, coins: 0, orbs: 0, timeMs: 0, rows: 0, voidGap: 0 });
    this.powerups.publish();
    this.audio.playMusic("endless");
    this.showBanner("ENDLESS ESCAPE", "CLIMB! THE SURGE RISES");
    this.state = "playing";
    this.bus.emit("run:started", { mode: "endless", seed });
  }

  ensureWorld(playerRow) {
    this.gen.ensureRows(Math.max(0, playerRow) + 64);
    const chunks = this.gen.chunks;
    // Render a chunk once two chunks exist above it: by then its terrain and
    // items are final (the generator may still prune unreachable items).
    for (let i = 0; i < chunks.length - 2; i++) {
      if (!this.rendered.has(i) && !this.culledBelow?.(i)) this.spawnChunk(chunks[i]);
    }
  }

  spawnChunk(chunk) {
    const g = chunk.index;
    this.rendered.add(g);
    const r0 = chunk.base;
    const r1 = chunk.base + EC.chunkRows - 1;
    this.maze.renderChunk(g, r0, r1, "endless");
    for (let r = r0; r <= r1; r++) {
      for (let x = 0; x < EC.width; x++) if (this.gen.getTile(x, r) === TILE.SPIKE) this.traps.addSpike(x, -r, g);
    }
    chunk.timedSpikes.forEach((p, i) => this.traps.addTimedSpike(p.x, -p.r, g, i + g));
    chunk.lasers.forEach((l, i) =>
      this.traps.addLaser({ x: l.x, y: -l.r, dir: l.dir, cells: l.cells.map((c) => ({ x: c.x, y: -c.r })) }, g, i + g),
    );
    chunk.coins.forEach((p) => this.collision.addItem("coin", p.x, -p.r, g));
    chunk.orbs.forEach((p) => this.collision.addItem("orb", p.x, -p.r, g));
    chunk.powerups.forEach((p) => this.collision.addItem(p.type, p.x, -p.r, g));
    chunk.enemies.forEach((e) => this.enemies.spawn(e.type, e.x, -e.r, g));
    chunk.hazards.forEach((h) => this.enemies.spawn(h.type, h.x, -h.r, g));
  }

  cullChunks() {
    for (const g of [...this.rendered]) {
      const top = g * EC.chunkRows + EC.chunkRows;
      if (top < this.voidRow - 8) {
        this.maze.destroyChunk(g);
        this.collision.removeGroup(g);
        this.enemies.removeGroup(g);
        this.traps.removeGroup(g);
        this.rendered.delete(g);
        this.culled = Math.max(this.culled || 0, g);
      }
    }
  }

  culledBelow(i) {
    return this.culled !== undefined && i <= this.culled;
  }

  updateMode(dt, dtMs) {
    const row = -this.mover.ty;
    this.score.setRows(Math.max(0, row - this.gen.start.r));
    this.ensureWorld(row);

    // The Surge: delayed start, accelerating, rubber-banded so it stays a threat.
    this.elapsed += dtMs;
    const grace = EC.voidGraceMs;
    if (this.elapsed > grace) {
      const speed = voidSpeedAt((this.elapsed - grace) / 1000);
      this.voidRow += speed * dt * this.powerups.slowFactor;
      if (row - this.voidRow > EC.voidMaxLag) this.voidRow = row - EC.voidMaxLag;
    }
    const surfaceY = -this.voidRow * T + T;
    this.surge.y = surfaceY;
    this.surgeBody.y = surfaceY + 16;
    this.surge.tilePositionX += dt * 12;
    this.surgeGlow.y = surfaceY;
    this.surgeGlow.setAlpha(0.25 + Math.sin(this.now / 120) * 0.15);
    this.hud.set({ voidGap: Math.max(0, Math.floor(row - this.voidRow)) });

    // Caught by the Surge: always fatal.
    const playerRow = -this.mover.y;
    if (playerRow <= this.voidRow - 0.4 && this.state === "playing") {
      this.caught();
      return;
    }
    this.cullChunks();

    // Camera follows upward smoothly.
    const cam = this.cameras.main;
    const target = this.player.sprite.y - (cam.height / cam.zoom) * 0.55;
    this.camY += (target - this.camY) * Math.min(1, dt * 6);
    this.fitCamera();
    cam.scrollY = Math.round(this.camY - this.camOffsetY);
  }

  /** Centre the shaft; when it is wider than the (zoomed phone) view, follow the player sideways. */
  fitCamera() {
    const cam = this.cameras.main;
    const mw = this.mapWidth;
    // The shaft fills the width on wide screens, keeping 9 rows in view to see what's coming.
    const { vw, vh } = this.zoomToWidth(mw, 9);
    // A zoomed camera's scroll is offset by half the hidden margin: convert from the visible top-left.
    const ox = (cam.width - vw) / 2;
    this.camOffsetY = (cam.height - vh) / 2;
    const left = mw <= vw ? -(vw - mw) / 2 : Math.max(0, Math.min(mw - vw, this.player.sprite.x - vw / 2));
    cam.scrollX = Math.round(left - ox);
  }

  caught() {
    this.state = "dying";
    this.mover.halt();
    this.inputMgr.clear();
    this.score.deaths++;
    this.lives = 0;
    this.hud.set({ lives: 0 });
    this.audio.play("hurt");
    this.cameras.main.shake(250, 0.01);
    this.player.die(() => this.gameOver());
  }

  getRespawnPoint() {
    const p = this.lastStop;
    if (-p.y > this.voidRow + 3) return p;
    return null;
  }

  addLife() {
    this.lives = Math.min(3, this.lives + 1);
    this.hud.set({ lives: this.lives });
  }

  gameOver() {
    if (this.state === "over") return;
    this.state = "over";
    this.audio.play("gameover");
    const summary = { ...this.score.summary(false), seed: this.seed };
    this.scene.launch("GameOverScene", { title: "CAUGHT!", color: "#FF8C42" });
    this.emitEnd("run:over", summary);
  }
}
