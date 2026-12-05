import { GAME_CONFIG } from "../config/gameConfig.js";

const S = GAME_CONFIG.scoring;
const E = GAME_CONFIG.endless;

/** Classic level score. Pure, used by the game UI and re-computed by the server. */
export function computeClassicScore({ coins = 0, orbs = 0, secrets = 0, deaths = 0, timeMs = 0, parTimeMs = 0 }) {
  const collect = coins * S.coin + orbs * S.orb + secrets * S.secret;
  const complete = S.levelComplete;
  const noDeath = deaths === 0 ? S.noDeathBonus : 0;
  const timeBonus = Math.max(0, Math.floor((parTimeMs - timeMs) / 1000)) * S.timeBonusPerSecond;
  return {
    total: collect + complete + noDeath + timeBonus,
    breakdown: { collect, complete, noDeath, timeBonus },
  };
}

/** Three-star rating: finish, all coins, beat par time. */
export function computeStars({ coins, coinsTotal, timeMs, parTimeMs }) {
  let stars = 1;
  if (coins >= coinsTotal) stars++;
  if (timeMs <= parTimeMs) stars++;
  return stars;
}

export function computeEndlessScore({ rows = 0, timeMs = 0, coins = 0, orbs = 0 }) {
  const distance = rows * S.endlessRow;
  const survival = Math.floor(timeMs / 1000) * S.endlessSecond;
  const collect = coins * S.coin + orbs * S.orb;
  return { total: distance + survival + collect, breakdown: { distance, survival, collect } };
}

/** Speed of the rising void (rows/s) after `seconds`, ignoring rubber-banding. */
export function voidSpeedAt(seconds) {
  return Math.min(E.voidMaxSpeed, E.voidStartSpeed + E.voidAccel * seconds);
}

/**
 * Lower bound for the void's row after `seconds` (the real void can only be
 * higher because of rubber-banding toward the player, or lower only through
 * the Slow Time power-up, which the verifier tolerates).
 */
export function voidRowAt(totalSeconds) {
  const seconds = Math.max(0, totalSeconds - E.voidGraceMs / 1000);
  const tMax = (E.voidMaxSpeed - E.voidStartSpeed) / E.voidAccel;
  if (seconds <= tMax) return E.voidStartRow + E.voidStartSpeed * seconds + 0.5 * E.voidAccel * seconds * seconds;
  const atMax = E.voidStartRow + E.voidStartSpeed * tMax + 0.5 * E.voidAccel * tMax * tMax;
  return atMax + E.voidMaxSpeed * (seconds - tMax);
}
