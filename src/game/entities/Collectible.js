import { GAME_CONFIG } from "../config/gameConfig.js";

const T = GAME_CONFIG.tileSize;

const TEXTURES = {
  coin: { key: "coin", anim: "coin-spin" },
  orb: { key: "orb", anim: "orb-pulse" },
  secret: { key: "gem" },
  speed: { key: "pu_speed" },
  shield: { key: "pu_shield" },
  magnet: { key: "pu_magnet" },
  slow: { key: "pu_slow" },
  life: { key: "pu_life" },
};

/** Coins, energy orbs, secret relics and power-up pickups. */
export class Collectible {
  constructor(scene, x, y, kind) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.kind = kind; // coin | orb | secret | speed | shield | magnet | slow | life
    this.collected = false;
    const tex = TEXTURES[kind];
    this.sprite = scene.add.sprite(x * T + T / 2, y * T + T / 2, tex.key).setDepth(15);
    if (tex.anim) this.sprite.play({ key: tex.anim, startFrame: (((x + y) % 4) + 4) % (tex.anim === "coin-spin" ? 4 : 2) });
    if (kind !== "coin") {
      scene.tweens.add({ targets: this.sprite, y: this.sprite.y - 2, duration: 600, yoyo: true, repeat: -1, ease: "Sine.InOut" });
    }
    if (kind === "secret") this.sprite.setAlpha(0.55);
  }

  get isPowerup() {
    return !["coin", "orb", "secret"].includes(this.kind);
  }

  collect(toX, toY) {
    this.collected = true;
    const s = this.sprite;
    this.scene.tweens.killTweensOf(s);
    if (toX !== undefined) {
      // Magnet: fly toward the player before popping.
      this.scene.tweens.add({ targets: s, x: toX, y: toY, scale: 0.4, duration: 140, onComplete: () => s.destroy() });
      return;
    }
    this.scene.tweens.add({ targets: s, y: s.y - 8, alpha: 0, scale: 1.6, duration: 220, onComplete: () => s.destroy() });
  }

  destroy() {
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.destroy();
  }
}
