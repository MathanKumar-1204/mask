import { GAME_CONFIG } from "../config/gameConfig.js";

const P = GAME_CONFIG.powerups;

/**
 * Active power-up timers. Every power-up has a concrete gameplay effect:
 *  speed  -> faster sliding
 *  shield -> absorbs one hit
 *  magnet -> pulls nearby coins in
 *  slow   -> enemies, saws, traps (and the Surge) run at reduced speed
 *  life   -> +1 life
 */
export class PowerUpManager {
  constructor(scene) {
    this.scene = scene;
    this.speedMs = 0;
    this.magnetMs = 0;
    this.slowMs = 0;
    this.shield = false;
  }

  apply(type) {
    const s = this.scene;
    switch (type) {
      case "speed":
        this.speedMs = P.speedMs;
        s.fx.floatText("SPEED!", 0xff8c42);
        break;
      case "shield":
        this.shield = true;
        s.player.setShield(true);
        s.fx.floatText("SHIELD", 0x00e5ff);
        s.audio.play("shield");
        break;
      case "magnet":
        this.magnetMs = P.magnetMs;
        s.fx.floatText("MAGNET", 0xff3b5c);
        break;
      case "slow":
        this.slowMs = P.slowMs;
        s.fx.floatText("SLOW TIME", 0xa855f7);
        break;
      case "life":
        s.addLife();
        s.fx.floatText("+1 LIFE", 0x39ff88);
        break;
      default:
        break;
    }
    if (type !== "shield") s.audio.play("powerup");
    this.publish();
  }

  /** Consume the shield if present. Returns true when the hit was absorbed. */
  absorbHit() {
    if (!this.shield) return false;
    this.shield = false;
    this.scene.player.setShield(false);
    this.publish();
    return true;
  }

  get speedMultiplier() {
    return this.speedMs > 0 ? GAME_CONFIG.player.boostMultiplier : 1;
  }

  get slowFactor() {
    return this.slowMs > 0 ? P.slowFactor : 1;
  }

  get magnetActive() {
    return this.magnetMs > 0;
  }

  update(dtMs) {
    const before = [this.speedMs > 0, this.magnetMs > 0, this.slowMs > 0];
    this.speedMs = Math.max(0, this.speedMs - dtMs);
    this.magnetMs = Math.max(0, this.magnetMs - dtMs);
    this.slowMs = Math.max(0, this.slowMs - dtMs);
    const after = [this.speedMs > 0, this.magnetMs > 0, this.slowMs > 0];
    if (before.some((b, i) => b !== after[i]) || after.some(Boolean)) this.publish();
  }

  reset() {
    this.speedMs = this.magnetMs = this.slowMs = 0;
    this.publish();
  }

  publish() {
    this.scene.hud.set({
      puSpeed: Math.ceil(this.speedMs / 1000),
      puMagnet: Math.ceil(this.magnetMs / 1000),
      puSlow: Math.ceil(this.slowMs / 1000),
      shield: this.shield,
    });
  }
}
