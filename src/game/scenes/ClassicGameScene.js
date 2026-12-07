import { BaseGameScene } from "./BaseGameScene.js";
import { GAME_CONFIG } from "../config/gameConfig.js";
import { TILE } from "../config/tiles.js";
import { LevelManager } from "../systems/LevelManager.js";
import { ExitPortal } from "../entities/ExitPortal.js";

const T = GAME_CONFIG.tileSize;

/** Classic Adventure: hand-designed levels with lives, checkpoints and stars. */
export class ClassicGameScene extends BaseGameScene {
  constructor() {
    super("ClassicGameScene");
  }

  create() {
    const data = this.runData;
    const level = LevelManager.load(data.levelId || "1-1");
    this.level = level;
    this.setupCommon("classic", { levelId: level.id, coinsTotal: level.totals.coins, parTimeMs: level.parTimeMs });

    const { grid, width, height } = level;
    this.maze.setSource((x, y) => (x < 0 || y < 0 || x >= width || y >= height ? TILE.WALL : grid[y][x]));
    this.maze.renderLevel(level, level.world);

    // Traps
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (grid[y][x] === TILE.SPIKE) this.traps.addSpike(x, y);
    level.timedSpikes.forEach((p, i) => this.traps.addTimedSpike(p.x, p.y, null, i));
    level.lasers.forEach((l, i) => this.traps.addLaser(l, null, i));
    level.crushers.forEach((p, i) => this.traps.addCrusher(p.x, p.y, null, i));

    // Interactive tiles
    this.doorSprites = level.doors.map((p) => this.add.image(p.x * T + 8, p.y * T + 8, "door").setDepth(10));
    this.switchSprites = level.switches.map((p) => this.add.image(p.x * T + 8, p.y * T + 8, "switch", 0).setDepth(9));
    this.flags = new Map(level.checkpoints.map((p) => [`${p.x},${p.y}`, this.add.image(p.x * T + 8, p.y * T + 8, "flag", 0).setDepth(9)]));

    // Collectibles
    level.coins.forEach((p) => this.collision.addItem("coin", p.x, p.y));
    level.orbs.forEach((p) => this.collision.addItem("orb", p.x, p.y));
    level.secrets.forEach((p) => this.collision.addItem("secret", p.x, p.y));
    level.powerups.forEach((p) => this.collision.addItem(p.type, p.x, p.y));

    // Enemies and moving hazards
    level.enemies.forEach((e) => this.enemies.spawn(e.type, e.x, e.y));
    level.hazards.forEach((h) => this.enemies.spawn(h.type, h.x, h.y));

    this.exits = level.exits.map((p) => new ExitPortal(this, p.x, p.y));
    this.createPlayer(level.start.x, level.start.y);
    this.lives = data.demo ? 9 : GAME_CONFIG.classic.startingLives;

    this.fitCamera();
    if (level.dark) this.setupDarkness();

    this.hud.reset({
      mode: "classic",
      levelId: level.id,
      levelName: level.name,
      world: level.world,
      coinsTotal: level.totals.coins,
      parTimeMs: level.parTimeMs,
      lives: this.lives,
      score: 0,
      coins: 0,
      orbs: 0,
      timeMs: 0,
      hint: level.hint,
    });
    this.powerups.publish();
    this.audio.playMusic(LevelManager.musicFor(level));
    this.showBanner(data.demo ? "DEMO" : `${level.id}  ${level.name.toUpperCase()}`, data.demo ? "TRY IT!" : "GET READY");
    this.state = "playing";
    if (!data.demo) this.bus.emit("run:started", { mode: "classic", levelId: level.id });
  }

  /**
   * Follow the player, clamped to the maze. On an axis where the maze is
   * smaller than the view the bounds pin it centred; on phones the zoomed view
   * shows only part of the maze and scrolls as the player slides.
   */
  fitCamera() {
    const cam = this.cameras.main;
    const mw = this.level.width * T;
    const mh = this.level.height * T;
    const { vw, vh } = this.zoomToWidth(mw, 8);
    cam.setBounds(Math.min(0, (mw - vw) / 2), Math.min(0, (mh - vh) / 2), Math.max(mw, vw), Math.max(mh, vh));
    if (cam._follow !== this.player.sprite) cam.startFollow(this.player.sprite, true, 0.2, 0.2);
    else cam.centerOn(this.player.sprite.x, this.player.sprite.y);
  }

  onSwitch() {
    if (this.maze.doorsOpen) return;
    this.maze.doorsOpen = true;
    this.switchSprites.forEach((s) => s.setFrame(1));
    this.doorSprites.forEach((d) => {
      this.fx.burst(d.x, d.y, 0xf9e547, 10);
      this.tweens.add({ targets: d, alpha: 0.12, scaleY: 0.2, duration: 300 });
    });
    this.fx.floatText("GATES OPEN", 0xf9e547);
    this.audio.play("door");
    this.cameras.main.shake(150, 0.004);
  }

  onCheckpoint(x, y) {
    const k = `${x},${y}`;
    if (this.respawnPoint.x === x && this.respawnPoint.y === y) return;
    this.respawnPoint = { x, y };
    this.flags.get(k)?.setFrame(1);
    this.fx.floatText("CHECKPOINT", 0x39ff88);
    this.audio.play("select");
  }

  onExit(x, y) {
    if (this.state !== "playing") return;
    this.state = "complete";
    this.mover.teleport(x, y);
    this.player.sync(this.now, x, y, false, null);
    this.player.victory();
    this.exits.forEach((e) => (e.x === x && e.y === y ? e.activate() : null));
    this.audio.play("complete");
    const summary = this.score.summary(true);
    this.hud.set({ score: summary.score });
    this.time.delayedCall(900, () => {
      if (this.runData.demo) this.scene.restart(this.runData);
      else this.emitEnd("run:complete", summary);
    });
  }

  gameOver() {
    this.state = "over";
    this.audio.play("gameover");
    const summary = this.score.summary(false);
    this.scene.launch("GameOverScene", { title: "GAME OVER", color: "#FF3B5C" });
    this.emitEnd("run:over", summary);
  }

  cleanup() {
    this.exits?.forEach((e) => e.destroy());
    super.cleanup();
  }
}
