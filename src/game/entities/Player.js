import { GAME_CONFIG } from "../config/gameConfig.js";

const T = GAME_CONFIG.tileSize;
const hex = (c) => parseInt(c.replace("#", ""), 16);

/** Visual side of the player. Logical movement lives in GridMovement. */
export class Player {
  constructor(scene, x, y, textures) {
    this.scene = scene;
    this.keys = textures.keys;
    this.mask = textures.mask;
    this.trailColor = hex(textures.mask.trail);
    this.sprite = scene.add.sprite(x * T + T / 2, y * T + T / 2, this.keys.front).setDepth(30);
    this.shield = scene.add.image(0, 0, "shield_bubble").setDepth(31).setVisible(false).setAlpha(0.9);
    this.trail = scene.add.particles(0, 0, "px", {
      lifespan: 240,
      speed: 0,
      alpha: { start: 0.75, end: 0 },
      scale: { start: 1.4, end: 0.2 },
      tint: this.trailColor,
      frequency: 14,
      emitting: false,
    });
    this.trail.setDepth(29);
    this.invulnUntil = 0;
    this.dead = false;
    this.lastDir = "down";
  }

  setFacing(dir) {
    if (dir === "up") this.sprite.setTexture(this.keys.back).setFlipX(false);
    else if (dir === "down") this.sprite.setTexture(this.keys.front).setFlipX(false);
    else this.sprite.setTexture(this.keys.side).setFlipX(dir === "left");
    this.lastDir = dir;
  }

  /** Called every frame with logical tile-space position. */
  sync(time, x, y, moving, dir) {
    if (this.dead) return;
    const px = x * T + T / 2;
    let py = y * T + T / 2;
    if (!moving) py += Math.round(Math.sin(time / 260) * 0.6); // idle bob
    this.sprite.setPosition(Math.round(px), Math.round(py));
    if (moving) {
      const horiz = dir === "left" || dir === "right";
      this.sprite.setScale(horiz ? 1.15 : 0.88, horiz ? 0.88 : 1.15);
    } else if (!this.squashing) {
      this.sprite.setScale(1, 1);
    }
    this.trail.emitting = moving;
    this.trail.setPosition(this.sprite.x, this.sprite.y);
    this.shield.setPosition(this.sprite.x, this.sprite.y);
    const inv = time < this.invulnUntil;
    this.sprite.setAlpha(inv ? (Math.floor(time / 80) % 2 ? 0.35 : 1) : 1);
  }

  bump(dir) {
    // Wall-collision squash toward the wall.
    const horiz = dir === "left" || dir === "right";
    this.squashing = true;
    this.sprite.setScale(horiz ? 0.75 : 1.25, horiz ? 1.25 : 0.75);
    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: 1,
      scaleY: 1,
      duration: 140,
      ease: "Back.Out",
      onComplete: () => (this.squashing = false),
    });
    const fx = this.scene.fx;
    const ox = dir === "left" ? -7 : dir === "right" ? 7 : 0;
    const oy = dir === "up" ? -7 : dir === "down" ? 7 : 0;
    fx?.burst(this.sprite.x + ox, this.sprite.y + oy, 0x9ca3af, 4, 40);
  }

  setShield(on) {
    this.shield.setVisible(on);
  }

  setInvulnerable(until) {
    this.invulnUntil = until;
  }

  die(onDone) {
    this.dead = true;
    this.trail.emitting = false;
    this.shield.setVisible(false);
    this.scene.fx?.burst(this.sprite.x, this.sprite.y, 0xff3b5c, 18, 90);
    this.scene.tweens.add({
      targets: this.sprite,
      angle: 540,
      scaleX: 0,
      scaleY: 0,
      alpha: 0.2,
      duration: GAME_CONFIG.player.deathAnimMs,
      ease: "Cubic.In",
      onComplete: () => onDone?.(),
    });
  }

  respawn(x, y, invulnUntil) {
    this.dead = false;
    this.sprite.setAngle(0).setScale(1).setAlpha(1);
    this.sprite.setPosition(x * T + T / 2, y * T + T / 2);
    this.setFacing("down");
    this.invulnUntil = invulnUntil;
    this.scene.fx?.burst(this.sprite.x, this.sprite.y, this.trailColor, 12, 50);
  }

  victory() {
    this.trail.emitting = false;
    this.setFacing("down");
    this.scene.fx?.burst(this.sprite.x, this.sprite.y, 0x39ff88, 24, 110);
    this.scene.tweens.add({ targets: this.sprite, y: this.sprite.y - 10, duration: 220, yoyo: true, repeat: 1, ease: "Quad.Out" });
    this.scene.tweens.add({ targets: this.sprite, angle: 360, duration: 600 });
  }

  destroy() {
    this.trail.destroy();
    this.shield.destroy();
    this.sprite.destroy();
  }
}
