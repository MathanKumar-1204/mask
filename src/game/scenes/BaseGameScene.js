import * as Phaser from "phaser";
import { GAME_CONFIG } from "../config/gameConfig.js";
import { generatePlayerTextures } from "../art/textureFactory.js";
import { getAudio } from "../systems/AudioManager.js";
import { Effects } from "../systems/Effects.js";
import { MazeManager } from "../systems/MazeManager.js";
import { EnemyManager, TrapManager } from "../systems/EnemyManager.js";
import { CollisionManager } from "../systems/CollisionManager.js";
import { PowerUpManager } from "../systems/PowerUpManager.js";
import { ScoreManager } from "../systems/ScoreManager.js";
import { InputManager } from "../systems/InputManager.js";
import { GridMovement } from "../systems/GridMovement.js";
import { Player } from "../entities/Player.js";

const T = GAME_CONFIG.tileSize;
const AB = GAME_CONFIG.ability;

/**
 * Shared gameplay loop for Classic and Endless modes. Uses its own clock
 * (`this.now`) that only advances while playing, so pausing never lets timers
 * (invulnerability, stuns, guardian pulses) silently expire.
 */
export class BaseGameScene extends Phaser.Scene {
  init(data) {
    this.runData = data || {};
    this.state = "init";
    this.now = 0;
  }

  get fonts() {
    return this.game.fonts || { display: "monospace", body: "monospace" };
  }

  setupCommon(mode, meta) {
    this.bus = this.game.bus;
    this.hud = this.game.hud;
    this.audio = getAudio();
    this.fx = new Effects(this);
    this.maze = new MazeManager(this);
    this.traps = new TrapManager(this);
    this.enemies = new EnemyManager(this);
    this.collision = new CollisionManager(this);
    this.powerups = new PowerUpManager(this);
    this.score = new ScoreManager(this, mode, meta);
    this.inputMgr = new InputManager(this);
    this.playerTextures = generatePlayerTextures(this, this.runData.maskId);
    this.events.on("input:ability", () => this.usePulse());
    this.events.once("shutdown", () => this.cleanup());
    // The view changes size on phones (rotation, D-pad toggle): re-fit the camera.
    const onResize = () => this.fitCamera?.();
    this.scale.on("resize", onResize);
    this.events.once("shutdown", () => this.scale.off("resize", onResize));
  }

  createPlayer(x, y) {
    this.player = new Player(this, x, y, this.playerTextures);
    this.respawnPoint = { x, y };
    this.lastStop = { x, y };
    this.mover = new GridMovement({
      x,
      y,
      isBlocked: (tx, ty) => this.maze.isSolid(tx, ty),
      onEnter: (tx, ty, d) => this.collision.onEnterTile(tx, ty, d),
      onStop: (tx, ty, d) => {
        this.lastStop = { x: tx, y: ty };
        this.player.bump(d);
        this.audio.play("bump");
      },
      onStart: (d) => {
        this.player.setFacing(d);
        this.audio.play("move");
      },
      onBump: (d) => {
        this.player.setFacing(d);
        this.player.bump(d);
        this.audio.play("bump");
      },
    });
  }

  /**
   * Zoom the camera in so a maze narrower than the view fills its width (no
   * empty bands beside it on wide screens), while still showing at least
   * `minRows` rows. Returns the visible world size.
   */
  zoomToWidth(mapWidth, minRows) {
    const cam = this.cameras.main;
    const z = Math.max(1, Math.min(cam.width / mapWidth, cam.height / (minRows * T)));
    cam.setZoom(z);
    return { vw: cam.width / z, vh: cam.height / z };
  }

  playerTile() {
    return { x: this.mover.occupiedX, y: this.mover.occupiedY };
  }

  showBanner(title, subtitle) {
    const cam = this.cameras.main;
    const cx = cam.width / 2;
    const cy = cam.height / 2;
    const t1 = this.add
      .text(cx, cy - 8, title, { fontFamily: this.fonts.display, fontSize: "14px", color: "#F9E547", stroke: "#080B12", strokeThickness: 4 })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(80);
    // Long level names must still fit the narrow zoomed view on phones.
    const room = cam.width / cam.zoom - 12;
    if (t1.width > room) t1.setScale(room / t1.width);
    const t2 = this.add
      .text(cx, cy + 12, subtitle || "", { fontFamily: this.fonts.display, fontSize: "8px", color: "#00E5FF", stroke: "#080B12", strokeThickness: 3 })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(80);
    this.tweens.add({ targets: [t1, t2], alpha: 0, delay: 1300, duration: 400, onComplete: () => (t1.destroy(), t2.destroy()) });
  }

  setupDarkness() {
    this.darkness = this.add.image(0, 0, "darkness").setDepth(50);
  }

  update(_time, delta) {
    const dtMs = Math.min(delta, 50);
    const dt = dtMs / 1000;
    if (this.state === "playing") {
      this.now += dtMs;
      const now = this.now;
      this.powerups.update(dtMs);
      const slow = this.powerups.slowFactor;
      this.traps.update(dtMs * slow);
      this.enemies.update(dt * slow, now);
      this.mover.update(dt, GAME_CONFIG.player.speed * this.powerups.speedMultiplier, this.inputMgr);
      if (this.state === "playing") {
        this.player.sync(now, this.mover.x, this.mover.y, this.mover.moving, this.mover.dir);
        this.collision.update();
      }
      this.score.tick(dtMs);
      this.updateMode?.(dt, dtMs, now);
    } else if (this.state === "dying") {
      this.enemies.update(dt * 0.5, this.now);
    }
    if (this.darkness && this.player) this.darkness.setPosition(this.player.sprite.x, this.player.sprite.y);
  }

  /** Returns true if the player actually lost a life. */
  damage(source) {
    if (this.state !== "playing") return false;
    const now = this.now;
    if (now < this.player.invulnUntil) return false;
    if (this.powerups.absorbHit()) {
      this.player.setInvulnerable(now + GAME_CONFIG.powerups.shieldGraceMs);
      this.fx.burst(this.player.sprite.x, this.player.sprite.y, 0x00e5ff, 14);
      this.fx.floatText("BLOCKED!", 0x00e5ff);
      this.audio.play("shield");
      this.cameras.main.shake(80, 0.003);
      return false;
    }
    this.state = "dying";
    this.lastDeathCause = source;
    this.mover.halt();
    this.inputMgr.clear();
    this.score.deaths++;
    if (!this.runData.demo) this.lives--;
    this.hud.set({ lives: this.lives });
    this.audio.play("hurt");
    this.cameras.main.shake(180, 0.008);
    this.cameras.main.flash(120, 255, 59, 92);
    this.player.die(() => this.afterDeath());
    return true;
  }

  afterDeath() {
    if (this.state !== "dying") return;
    const p = this.runData.demo || this.lives > 0 ? this.getRespawnPoint() : null;
    if (!p) {
      this.gameOver();
      return;
    }
    this.mover.teleport(p.x, p.y);
    this.lastStop = { ...p };
    this.player.respawn(p.x, p.y, this.now + GAME_CONFIG.player.respawnInvulnMs);
    this.powerups.reset();
    this.state = "playing";
  }

  getRespawnPoint() {
    return this.respawnPoint;
  }

  addLife() {
    const max = GAME_CONFIG.classic.maxLives;
    this.lives = Math.min(max, this.lives + 1);
    this.hud.set({ lives: this.lives });
  }

  usePulse() {
    if (this.state !== "playing") return;
    if (!this.score.spendEnergy(AB.cost)) {
      this.fx.floatText(`NEED ${AB.cost} ORBS`, 0x9ca3af);
      this.audio.play("bump");
      return;
    }
    const n = this.enemies.stunAround(this.mover.x, this.mover.y, AB.radius, AB.stunMs, this.now);
    this.player.setInvulnerable(this.now + AB.invulnMs);
    const ring = this.add.image(this.player.sprite.x, this.player.sprite.y, "ring").setDepth(46).setTint(0x39ff88).setScale(0.3);
    this.tweens.add({ targets: ring, scale: (AB.radius * T * 2) / 28, alpha: 0, duration: 380, onComplete: () => ring.destroy() });
    this.fx.floatText(n ? `PULSE x${n}` : "PULSE", 0x39ff88);
    this.audio.play("pulse");
    this.cameras.main.shake(100, 0.004);
  }

  onGuardianPulse(g) {
    const dx = g.fx - this.mover.x;
    const dy = g.fy - this.mover.y;
    const r = GAME_CONFIG.enemies.guardianPulseRadius;
    if (dx * dx + dy * dy <= r * r) this.damage("guardian");
  }

  onCrusherClosed(c) {
    if (this.mover.occupiedX === c.x && this.mover.occupiedY === c.y) {
      const died = this.damage("crusher");
      if (!died && this.state === "playing") {
        // Survived (shield/invulnerable): pop out to the last safe stop.
        this.mover.teleport(this.lastStop.x, this.lastStop.y);
      }
    }
  }

  emitEnd(event, summary) {
    if (this.runData.demo) return;
    this.bus.emit(event, summary);
  }

  cleanup() {
    this.fx?.destroy();
    this.collision?.destroy();
    this.enemies?.destroy();
    this.traps?.destroy();
    this.maze?.destroy();
    this.player?.destroy();
    this.inputMgr?.destroy();
  }
}
