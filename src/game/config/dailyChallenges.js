import { createRng, hashString } from "../systems/rng.js";

/** UTC date key, e.g. "2026-12-05". */
export function dateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function previousDateKey(key) {
  const d = new Date(`${key}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return dateKey(d);
}

const TYPES = ["endless_rows", "endless_coins", "endless_survive", "classic_stars", "classic_all_coins"];

/** Deterministic daily challenge, identical for every player on the same UTC day. */
export function getDailyChallenge(key = dateKey()) {
  const rng = createRng(hashString(`temple-rush:${key}`));
  const type = TYPES[rng.int(0, TYPES.length - 1)];
  const reward = 50 + rng.int(0, 5) * 10;
  let target = 0;
  let title = "";
  switch (type) {
    case "endless_rows":
      target = 40 + rng.int(0, 6) * 10;
      title = `Reach depth ${target} in Endless Escape`;
      break;
    case "endless_coins":
      target = 20 + rng.int(0, 6) * 5;
      title = `Collect ${target} coins in one Endless run`;
      break;
    case "endless_survive":
      target = 45 + rng.int(0, 5) * 15;
      title = `Survive ${target} seconds in Endless Escape`;
      break;
    case "classic_stars":
      title = "Earn 3 stars on any Classic level";
      break;
    case "classic_all_coins":
      title = "Collect every coin in a Classic level";
      break;
    default:
      break;
  }
  return { challengeId: `daily-${key}`, challengeDate: key, challengeType: type, reward, configuration: { target }, title };
}

/** Does a (verified) run satisfy the challenge? */
export function runMeetsChallenge(challenge, run) {
  const t = challenge.configuration?.target || 0;
  switch (challenge.challengeType) {
    case "endless_rows":
      return run.mode === "endless" && run.rows >= t;
    case "endless_coins":
      return run.mode === "endless" && run.coins >= t;
    case "endless_survive":
      return run.mode === "endless" && run.timeMs >= t * 1000;
    case "classic_stars":
      return run.mode === "classic" && run.completed && run.stars >= 3;
    case "classic_all_coins":
      return run.mode === "classic" && run.completed && run.coins >= run.coinsTotal && run.coinsTotal > 0;
    default:
      return false;
  }
}
