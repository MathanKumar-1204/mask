import { TILE } from "../config/tiles.js";
import { GAME_CONFIG } from "../config/gameConfig.js";
import { Collectible } from "../entities/Collectible.js";

const T = GAME_CONFIG.tileSize;
const key = (x, y) => `${x},${y}`;

/**
 * Grid-based collision handling:
 *  - tile entry events (collectibles, power-ups, spikes, switch, checkpoints, exit)
 *  - continuous overlap checks against enemies, saws and timed traps
 */
export class CollisionManager {
  constructor(scene) {
    this.scene = scene;
    this.items = new Map();
  }

  addItem(kind, x, y, group) {
    const c = new Collectible(this.scene, x, y, kind);
    c.group = group;
    this.items.set(key(x, y), c);
    return c;
  }

  collectAt(x, y, viaMagnet = false) {
    const k = key(x, y);
    const item = this.items.get(k);
    if (!item || item.collected) return;
    this.items.delete(k);
    const s = this.scene;
    const ps = s.player.sprite;
    item.collect(viaMagnet ? ps.x : undefined, viaMagnet ? ps.y : undefined);
    switch (item.kind) {
      case "coin":
        s.score.addCoin();
        s.audio.play("coin");
        s.fx.burst(x * T + 8, y * T + 8, 0xf9e547, 4, 40);
        break;
      case "orb":
        s.score.addOrb();
        s.audio.play("orb");
        s.fx.burst(x * T + 8, y * T + 8, 0x39ff88, 10, 60);
        break;
      case "secret":
        s.score.addSecret();
        s.audio.play("secret");
        s.fx.floatText("SECRET RELIC!", 0xff3b5c);
        s.fx.burst(x * T + 8, y * T + 8, 0xff3b5c, 16, 80);
        break;
      default:
        s.powerups.apply(item.kind);
        s.fx.burst(x * T + 8, y * T + 8, 0xffffff, 10, 70);
        break;
    }
  }

  /** Called by GridMovement whenever the player fully enters a tile. */
  onEnterTile(x, y) {
    const s = this.scene;
    this.collectAt(x, y);
    const tile = s.maze.getTile(x, y);
    if (tile === TILE.SPIKE) {
      if (!s.damage("spikes")) return true; // shield / invulnerable: keep sliding
      return false;
    }
    if (s.traps.deadlyAt(x, y)) {
      if (s.damage("trap")) return false;
    }
    if (tile === TILE.SWITCH) s.onSwitch?.(x, y);
    if (tile === TILE.CHECKPOINT) s.onCheckpoint?.(x, y);
    if (tile === TILE.EXIT) {
      s.onExit?.(x, y);
      return false;
    }
    return true;
  }

  /** Per-frame checks against things that move or change state. */
  update() {
    const s = this.scene;
    if (s.state !== "playing") return;
    const m = s.mover;
    const hit = s.enemies.hitTest(m.x, m.y);
    if (hit) {
      s.damage(hit.kind);
      return;
    }
    if (s.traps.deadlyAt(m.occupiedX, m.occupiedY)) {
      s.damage("trap");
      return;
    }
    if (s.powerups.magnetActive) {
      const r = GAME_CONFIG.powerups.magnetRadius;
      for (const item of this.items.values()) {
        if (item.kind !== "coin" || item.collected) continue;
        const dx = item.x - m.x;
        const dy = item.y - m.y;
        if (dx * dx + dy * dy <= r * r) this.collectAt(item.x, item.y, true);
      }
    }
  }

  removeGroup(group) {
    for (const [k, item] of this.items) {
      if (item.group === group) {
        item.destroy();
        this.items.delete(k);
      }
    }
  }

  destroy() {
    for (const item of this.items.values()) item.destroy();
    this.items.clear();
  }
}
