import { TILE, isStaticSolid } from "../config/tiles.js";
import { GAME_CONFIG } from "../config/gameConfig.js";

const T = GAME_CONFIG.tileSize;
const FLOOR_A = 16;
const FLOOR_B = 17;

const wallLike = (t) => t === TILE.WALL || t === TILE.LASER;
const key = (x, y) => `${x},${y}`;

/**
 * Owns the logical maze (tile lookup, solidity including dynamic crushers and
 * doors) and its rendering: a Phaser Tilemap for classic levels, and pooled
 * Blitter chunks for the endless maze.
 */
export class MazeManager {
  constructor(scene) {
    this.scene = scene;
    this.getTile = () => TILE.WALL;
    this.doorsOpen = false;
    this.dynamicSolid = new Set();
    this.chunkBlitters = new Map();
  }

  setSource(getTile) {
    this.getTile = getTile;
  }

  isSolid(x, y) {
    const t = this.getTile(x, y);
    if (isStaticSolid(t, this.doorsOpen)) return true;
    return this.dynamicSolid.size > 0 && this.dynamicSolid.has(key(x, y));
  }

  setDynamicSolid(x, y, solid) {
    if (solid) this.dynamicSolid.add(key(x, y));
    else this.dynamicSolid.delete(key(x, y));
  }

  wallFrame(x, y) {
    let mask = 0;
    if (!wallLike(this.getTile(x, y - 1))) mask |= 1;
    if (!wallLike(this.getTile(x + 1, y))) mask |= 2;
    if (!wallLike(this.getTile(x, y + 1))) mask |= 4;
    if (!wallLike(this.getTile(x - 1, y))) mask |= 8;
    return mask;
  }

  frameFor(x, y) {
    const t = this.getTile(x, y);
    if (wallLike(t)) return this.wallFrame(x, y);
    return (x * 7 + y * 13) % 5 === 0 ? FLOOR_B : FLOOR_A;
  }

  /** Classic: render the whole level as a tilemap layer. */
  renderLevel(level, themeKey) {
    const texKey = `tiles_${themeKey}`;
    const data = [];
    for (let y = 0; y < level.height; y++) {
      const row = [];
      for (let x = 0; x < level.width; x++) row.push(this.frameFor(x, y));
      data.push(row);
    }
    const map = this.scene.make.tilemap({ data, tileWidth: T, tileHeight: T });
    const tileset = map.addTilesetImage(texKey, texKey, T, T, 0, 0, 0);
    this.layer = map.createLayer(0, tileset, 0, 0).setDepth(0);
    this.map = map;
  }

  /** Endless: render rows [r0, r1] (inclusive) as one blitter. Rows map to y = -r. */
  renderChunk(chunkIndex, r0, r1, themeKey = "endless") {
    const blitter = this.scene.add.blitter(0, 0, `tiles_${themeKey}`).setDepth(0);
    for (let r = r0; r <= r1; r++) {
      const y = -r;
      for (let x = 0; x < GAME_CONFIG.endless.width; x++) blitter.create(x * T, y * T, this.frameFor(x, y));
    }
    this.chunkBlitters.set(chunkIndex, blitter);
  }

  destroyChunk(chunkIndex) {
    this.chunkBlitters.get(chunkIndex)?.destroy();
    this.chunkBlitters.delete(chunkIndex);
  }

  destroy() {
    for (const b of this.chunkBlitters.values()) b.destroy();
    this.chunkBlitters.clear();
    this.layer?.destroy();
    this.map?.destroy();
  }
}
