import { getLevel, getLevelDef, LEVEL_ORDER, WORLDS } from "../levels/index.js";
import { DEMO_LEVEL } from "../levels/demo.js";
import { parseLevel } from "../levels/parser.js";

let demoCache = null;

/** Reads level definitions and answers progression questions for scenes. */
export const LevelManager = {
  load(id) {
    if (id === "demo") {
      if (!demoCache) demoCache = parseLevel(DEMO_LEVEL);
      return demoCache;
    }
    return getLevel(id);
  },
  def(id) {
    return id === "demo" ? DEMO_LEVEL : getLevelDef(id);
  },
  next(id) {
    const i = LEVEL_ORDER.indexOf(id);
    return i >= 0 && i < LEVEL_ORDER.length - 1 ? LEVEL_ORDER[i + 1] : null;
  },
  world(id) {
    return WORLDS.find((w) => w.id === Number(String(id).split("-")[0])) || WORLDS[0];
  },
  musicFor(level) {
    return `world${level.world || 1}`;
  },
};
