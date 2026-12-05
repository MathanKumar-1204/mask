/**
 * Server-side run verification. The client's score is never trusted: every
 * submitted run is checked against the level data and physical limits, and the
 * score/stars are recomputed here.
 */
import { getLevel } from "../game/levels/index.js";
import { analyzeLevel } from "../game/systems/MazeAnalyzer.js";
import { computeClassicScore, computeEndlessScore, computeStars, voidRowAt } from "../game/systems/scoring.js";
import { MAX_SLIDE_SPEED, GAME_CONFIG } from "../game/config/gameConfig.js";

const minTimeCache = new Map();

/** Fastest physically possible completion time for a level (ms). */
export function minCompletionMs(levelId) {
  if (!minTimeCache.has(levelId)) {
    const level = getLevel(levelId);
    const { minTiles } = analyzeLevel(level);
    minTimeCache.set(levelId, Number.isFinite(minTiles) ? (minTiles / MAX_SLIDE_SPEED) * 1000 * 0.9 : Infinity);
  }
  return minTimeCache.get(levelId);
}

const fail = (error) => ({ ok: false, error });

/**
 * @param {object} s       shape-validated summary
 * @param {object} token   verified run-token payload {rid, mode, levelId, pk, iat}
 * @param {number} now     server time (ms)
 */
export function verifyRun(s, token, now = Date.now()) {
  if (!token || token.mode !== s.mode) return fail("Run token does not match this game mode");
  const elapsed = now - token.iat;
  if (elapsed < 0 || elapsed > 3 * 60 * 60 * 1000) return fail("Run token expired");
  // Game time can never exceed real time since the run started.
  if (s.timeMs > elapsed + 3000) return fail("Run time is longer than the run itself");

  if (s.mode === "classic") {
    if (s.levelId !== token.levelId) return fail("Run token does not match this level");
    const level = getLevel(s.levelId);
    if (!level) return fail("Unknown level");
    const t = level.totals;
    if (s.coins > t.coins || s.orbs > t.orbs || s.secrets > t.secrets) return fail("Impossible collectible count");
    if (s.completed && s.timeMs < minCompletionMs(s.levelId)) return fail("Impossible completion time");
    const scored = s.completed
      ? computeClassicScore({ ...s, parTimeMs: level.parTimeMs })
      : { total: s.coins * GAME_CONFIG.scoring.coin + s.orbs * GAME_CONFIG.scoring.orb + s.secrets * GAME_CONFIG.scoring.secret };
    const stars = s.completed ? computeStars({ coins: s.coins, coinsTotal: t.coins, timeMs: s.timeMs, parTimeMs: level.parTimeMs }) : 0;
    return {
      ok: true,
      run: {
        mode: "classic",
        levelId: s.levelId,
        completed: s.completed,
        coins: s.coins,
        coinsTotal: t.coins,
        orbs: s.orbs,
        secrets: s.secrets,
        deaths: s.deaths,
        timeMs: s.timeMs,
        rows: 0,
        score: scored.total,
        stars,
      },
    };
  }

  // Endless Escape
  const sec = s.timeMs / 1000;
  if (s.rows > Math.ceil(sec * MAX_SLIDE_SPEED) + 5) return fail("Impossible climbing speed");
  // The Surge rises on a fixed schedule; surviving longer than that allows is impossible.
  if (voidRowAt(sec) > s.rows + 30) return fail("Impossible survival time");
  const chunksSeen = Math.ceil((s.rows + 64) / GAME_CONFIG.endless.chunkRows);
  if (s.coins > (s.rows + 64) * GAME_CONFIG.endless.maxCoinsPerRow) return fail("Impossible coin count");
  if (s.orbs > chunksSeen) return fail("Impossible orb count");
  const scored = computeEndlessScore(s);
  return {
    ok: true,
    run: {
      mode: "endless",
      levelId: null,
      completed: false,
      coins: s.coins,
      coinsTotal: 0,
      orbs: s.orbs,
      secrets: 0,
      deaths: s.deaths,
      timeMs: s.timeMs,
      rows: s.rows,
      score: scored.total,
      stars: 0,
    },
  };
}
