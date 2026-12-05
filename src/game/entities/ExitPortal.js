import { GAME_CONFIG } from "../config/gameConfig.js";

const T = GAME_CONFIG.tileSize;

/** The glowing exit. Stays visible above the darkness in the Shadow Sanctum. */
export class ExitPortal {
  constructor(scene, x, y) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    const px = x * T + T / 2;
    const py = y * T + T / 2;
    this.glow = scene.add.image(px, py, "ring").setDepth(51).setTint(0x39ff88).setScale(0.5).setAlpha(0.6);
    this.sprite = scene.add.sprite(px, py, "portal").setDepth(14).play("portal-spin");
    scene.tweens.add({ targets: this.glow, scale: 0.75, alpha: 0.15, duration: 900, yoyo: true, repeat: -1 });
  }

  activate() {
    this.scene.tweens.add({ targets: this.sprite, scale: 1.8, alpha: 0, duration: 500, ease: "Cubic.Out" });
    this.scene.fx.burst(this.sprite.x, this.sprite.y, 0x39ff88, 30, 120);
  }

  destroy() {
    this.glow.destroy();
    this.sprite.destroy();
  }
}
