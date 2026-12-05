import { ACHIEVEMENTS } from "../config/achievements.js";
import { MASKS, MASK_BY_ID } from "../config/masks.js";
import { dateKey, previousDateKey, getDailyChallenge, runMeetsChallenge } from "../config/dailyChallenges.js";
import { LEVEL_ORDER } from "../levels/index.js";

/**
 * Pure progression rules shared by the guest (localStorage) save system and the
 * authoritative server. Never mutates its inputs.
 */
export function createEmptyProgress() {
  return {
    unlockedLevels: [LEVEL_ORDER[0]],
    completedLevels: {},
    totalXP: 0,
    totalCoins: 0,
    lifetimeCoins: 0,
    equippedMask: "explorer",
    unlockedMasks: ["explorer"],
    achievements: {},
    stats: {
      gamesPlayed: 0,
      totalScore: 0,
      deaths: 0,
      secretsFound: 0,
      classicBestScore: 0,
      endlessBestScore: 0,
      endlessBestRows: 0,
      endlessBestTimeMs: 0,
    },
    daily: { lastDate: null, streak: 0, bestStreak: 0, completedDates: [] },
  };
}

export function normalizeProgress(p) {
  const base = createEmptyProgress();
  if (!p || typeof p !== "object") return base;
  return {
    ...base,
    ...p,
    unlockedLevels: Array.isArray(p.unlockedLevels) && p.unlockedLevels.length ? [...p.unlockedLevels] : base.unlockedLevels,
    completedLevels: { ...(p.completedLevels || {}) },
    unlockedMasks: Array.isArray(p.unlockedMasks) && p.unlockedMasks.length ? [...p.unlockedMasks] : base.unlockedMasks,
    achievements: { ...(p.achievements || {}) },
    stats: { ...base.stats, ...(p.stats || {}) },
    daily: { ...base.daily, ...(p.daily || {}) },
  };
}

export function unlockedWorlds(progress) {
  const worlds = new Set();
  for (const id of progress.unlockedLevels) worlds.add(Number(id.split("-")[0]));
  return [...worlds].sort();
}

export function xpForScore(score) {
  return Math.max(0, Math.floor(score / 10));
}

export function playerLevelFromXP(xp) {
  const level = Math.floor(Math.sqrt(xp / 150)) + 1;
  const currentFloor = 150 * (level - 1) ** 2;
  const nextAt = 150 * level ** 2;
  return { level, currentFloor, nextAt, progress: (xp - currentFloor) / (nextAt - currentFloor) };
}

/**
 * Apply a verified run to a progress object.
 * @returns {{progress: object, rewards: object}}
 */
export function applyRun(input, run, { now = new Date() } = {}) {
  const p = normalizeProgress(input);
  const rewards = { xp: 0, coins: 0, unlocked: [], achievements: [], masks: [], daily: null, newBest: false };

  p.stats.gamesPlayed++;
  p.stats.totalScore += run.score;
  p.stats.deaths += run.deaths || 0;
  p.stats.secretsFound += run.secrets || 0;

  rewards.xp = xpForScore(run.score);
  p.totalXP += rewards.xp;

  let walletGain = run.coins || 0;
  p.lifetimeCoins += run.coins || 0;

  if (run.mode === "classic") {
    if (run.completed) {
      const prev = p.completedLevels[run.levelId];
      const firstClear = !prev;
      const prevStars = prev ? prev.stars : 0;
      if (firstClear) walletGain += 25;
      if (run.stars > prevStars) walletGain += (run.stars - prevStars) * 10;
      const bestScore = Math.max(prev?.bestScore || 0, run.score);
      if (!prev || run.score > prev.bestScore) rewards.newBest = true;
      p.completedLevels[run.levelId] = {
        stars: Math.max(prevStars, run.stars),
        bestScore,
        bestTimeMs: prev?.bestTimeMs ? Math.min(prev.bestTimeMs, run.timeMs) : run.timeMs,
        completions: (prev?.completions || 0) + 1,
      };
      p.stats.classicBestScore = Math.max(p.stats.classicBestScore, run.score);
      const idx = LEVEL_ORDER.indexOf(run.levelId);
      const next = LEVEL_ORDER[idx + 1];
      if (next && !p.unlockedLevels.includes(next)) {
        p.unlockedLevels.push(next);
        rewards.unlocked.push(next);
      }
    }
  } else if (run.mode === "endless") {
    walletGain += Math.floor((run.rows || 0) / 10);
    if (run.score > p.stats.endlessBestScore) {
      p.stats.endlessBestScore = run.score;
      rewards.newBest = true;
    }
    p.stats.endlessBestRows = Math.max(p.stats.endlessBestRows, run.rows || 0);
    p.stats.endlessBestTimeMs = Math.max(p.stats.endlessBestTimeMs, run.timeMs || 0);
  }

  // Daily challenge.
  const today = dateKey(now);
  const challenge = getDailyChallenge(today);
  if (p.daily.lastDate !== today && runMeetsChallenge(challenge, run)) {
    p.daily.streak = p.daily.lastDate === previousDateKey(today) ? p.daily.streak + 1 : 1;
    p.daily.bestStreak = Math.max(p.daily.bestStreak, p.daily.streak);
    p.daily.lastDate = today;
    p.daily.completedDates = [...p.daily.completedDates, today].slice(-30);
    walletGain += challenge.reward;
    rewards.daily = { title: challenge.title, reward: challenge.reward, streak: p.daily.streak };
  }

  p.totalCoins += walletGain;
  rewards.coins = walletGain;

  // Achievements and achievement-locked masks.
  for (const a of ACHIEVEMENTS) {
    if (!p.achievements[a.id] && a.check(p, run)) {
      p.achievements[a.id] = now.toISOString();
      rewards.achievements.push(a.id);
    }
  }
  for (const m of MASKS) {
    if (m.unlock.type === "achievement" && p.achievements[m.unlock.achievement] && !p.unlockedMasks.includes(m.id)) {
      p.unlockedMasks.push(m.id);
      rewards.masks.push(m.id);
    }
  }

  return { progress: p, rewards };
}

export function purchaseMask(input, maskId) {
  const p = normalizeProgress(input);
  const mask = MASK_BY_ID[maskId];
  if (!mask) return { ok: false, error: "Unknown mask" };
  if (p.unlockedMasks.includes(maskId)) return { ok: false, error: "Already unlocked" };
  if (mask.unlock.type !== "coins") return { ok: false, error: "This mask is earned through an achievement" };
  if (p.totalCoins < mask.unlock.price) return { ok: false, error: "Not enough coins" };
  p.totalCoins -= mask.unlock.price;
  p.unlockedMasks.push(maskId);
  return { ok: true, progress: p };
}

export function equipMask(input, maskId) {
  const p = normalizeProgress(input);
  if (!p.unlockedMasks.includes(maskId)) return { ok: false, error: "Mask is locked" };
  p.equippedMask = maskId;
  return { ok: true, progress: p };
}
