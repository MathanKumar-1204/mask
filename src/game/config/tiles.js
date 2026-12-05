/**
 * Centralized tile configuration.
 * Numeric ids 0-11 follow the project specification; 12+ extend it for
 * additional mechanics. Level files use readable characters (see CHAR_LEGEND)
 * which the parser converts into these ids plus entity spawn lists.
 */
export const TILE = Object.freeze({
  EMPTY: 0,
  WALL: 1,
  COIN: 2,
  EXIT: 3,
  SPIKE: 4,
  ENEMY_SPAWN: 5,
  MOVING_HAZARD: 6,
  SPECIAL: 7,
  DOOR: 8,
  SWITCH: 9,
  SPEED_BOOST: 10,
  SHIELD: 11,
  MAGNET: 12,
  SLOW_TIME: 13,
  EXTRA_LIFE: 14,
  LASER: 15,
  CRUSHER: 16,
  CHECKPOINT: 17,
});

/**
 * Per-tile behaviour flags.
 * solid:   blocks movement permanently (doors only while locked)
 * deadly:  touching it costs a life (static spikes)
 */
export const TILE_CONFIG = Object.freeze({
  [TILE.EMPTY]: { name: "Empty", solid: false },
  [TILE.WALL]: { name: "Wall", solid: true },
  [TILE.COIN]: { name: "Coin", solid: false, collectible: "coin" },
  [TILE.EXIT]: { name: "Exit", solid: false },
  [TILE.SPIKE]: { name: "Spike", solid: false, deadly: true },
  [TILE.ENEMY_SPAWN]: { name: "Enemy spawn", solid: false },
  [TILE.MOVING_HAZARD]: { name: "Moving hazard", solid: false },
  [TILE.SPECIAL]: { name: "Energy orb", solid: false, collectible: "orb" },
  [TILE.DOOR]: { name: "Locked door", solid: true, door: true },
  [TILE.SWITCH]: { name: "Switch", solid: false },
  [TILE.SPEED_BOOST]: { name: "Speed boost", solid: false, powerup: "speed" },
  [TILE.SHIELD]: { name: "Shield", solid: false, powerup: "shield" },
  [TILE.MAGNET]: { name: "Magnet", solid: false, powerup: "magnet" },
  [TILE.SLOW_TIME]: { name: "Slow time", solid: false, powerup: "slow" },
  [TILE.EXTRA_LIFE]: { name: "Extra life", solid: false, powerup: "life" },
  [TILE.LASER]: { name: "Laser emitter", solid: true },
  [TILE.CRUSHER]: { name: "Crushing wall", solid: false },
  [TILE.CHECKPOINT]: { name: "Checkpoint", solid: false },
});

/**
 * Character legend used by hand-written level files.
 * Each entry: tile id written to the grid + optional entity/extra info.
 */
export const CHAR_LEGEND = Object.freeze({
  "#": { tile: TILE.WALL },
  ".": { tile: TILE.EMPTY },
  " ": { tile: TILE.EMPTY },
  P: { tile: TILE.EMPTY, start: true },
  o: { tile: TILE.COIN },
  E: { tile: TILE.EXIT },
  "^": { tile: TILE.SPIKE },
  x: { tile: TILE.EMPTY, trap: "timedSpike" },
  p: { tile: TILE.ENEMY_SPAWN, enemy: "patrolH" },
  v: { tile: TILE.ENEMY_SPAWN, enemy: "patrolV" },
  c: { tile: TILE.ENEMY_SPAWN, enemy: "chaser" },
  G: { tile: TILE.ENEMY_SPAWN, enemy: "guardian" },
  h: { tile: TILE.MOVING_HAZARD, hazard: "sawH" },
  H: { tile: TILE.MOVING_HAZARD, hazard: "sawV" },
  "*": { tile: TILE.SPECIAL, special: "orb" },
  $: { tile: TILE.SPECIAL, special: "secret" },
  D: { tile: TILE.DOOR },
  K: { tile: TILE.SWITCH },
  ">": { tile: TILE.SPEED_BOOST },
  S: { tile: TILE.SHIELD },
  M: { tile: TILE.MAGNET },
  T: { tile: TILE.SLOW_TIME },
  "+": { tile: TILE.EXTRA_LIFE },
  L: { tile: TILE.LASER, laser: "right" },
  l: { tile: TILE.LASER, laser: "down" },
  C: { tile: TILE.CRUSHER },
  F: { tile: TILE.CHECKPOINT },
});

export const DIRS = Object.freeze({
  up: { x: 0, y: -1, name: "up" },
  down: { x: 0, y: 1, name: "down" },
  left: { x: -1, y: 0, name: "left" },
  right: { x: 1, y: 0, name: "right" },
});

export const DIR_LIST = ["up", "right", "down", "left"];

export const OPPOSITE = Object.freeze({ up: "down", down: "up", left: "right", right: "left" });

/** Static solidity (doors closed). Dynamic state (crushers) handled by the maze manager. */
export function isStaticSolid(tile, doorsOpen = false) {
  if (tile === TILE.WALL || tile === TILE.LASER) return true;
  if (tile === TILE.DOOR) return !doorsOpen;
  return false;
}
