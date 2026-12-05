import { WORLD1 } from "./world1.js";
import { WORLD2 } from "./world2.js";
import { WORLD3 } from "./world3.js";
import { parseLevel } from "./parser.js";

export const WORLDS = [
  { id: 1, name: "Lost Temple", tagline: "Ancient stone corridors and simple traps.", color: "#FF8C42" },
  { id: 2, name: "Crystal Caverns", tagline: "Glowing crystals, saws and lasers.", color: "#00E5FF" },
  { id: 3, name: "Shadow Sanctum", tagline: "Darkness, hunters and the Temple Guardian.", color: "#A855F7" },
];

export const LEVEL_DEFS = [...WORLD1, ...WORLD2, ...WORLD3];
export const LEVEL_ORDER = LEVEL_DEFS.map((l) => l.id);

const cache = new Map();
export function getLevel(id) {
  if (!cache.has(id)) {
    const def = LEVEL_DEFS.find((l) => l.id === id);
    if (!def) return null;
    cache.set(id, parseLevel(def));
  }
  return cache.get(id);
}

export function getLevelDef(id) {
  return LEVEL_DEFS.find((l) => l.id === id) || null;
}
