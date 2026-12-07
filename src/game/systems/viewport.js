import { GAME_CONFIG } from "../config/gameConfig.js";

/**
 * Pick the game's internal resolution for a host element of the given CSS size.
 *
 * The view is always zoomed in so tiles stay big: on every screen it shows
 * about TILES_WIDE x TILES_TALL tiles (whichever limit is hit first), never
 * less than MIN_ZOOM CSS pixels per game pixel, and takes the host's own
 * shape. Only part of the maze is visible; the gameplay camera follows the
 * player around the rest, like a portrait arcade maze game.
 */
const TILES_WIDE = 14;
const TILES_TALL = 10;
const MIN_ZOOM = 2;

export function viewSizeFor(hostWidth, hostHeight) {
  const w = Math.floor(hostWidth || 0);
  const h = Math.floor(hostHeight || 0);
  if (w <= 0 || h <= 0) return { width: GAME_CONFIG.viewWidth, height: GAME_CONFIG.viewHeight, zoom: 1 };
  const T = GAME_CONFIG.tileSize;
  const zoom = Math.max(MIN_ZOOM, Math.min(w / (TILES_WIDE * T), h / (TILES_TALL * T)));
  return { width: Math.round(w / zoom), height: Math.round(h / zoom), zoom };
}
