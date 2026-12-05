import PlayerProgress from "../models/PlayerProgress.js";
import Achievement from "../models/Achievement.js";
import GameScore from "../models/GameScore.js";
import DailyChallenge from "../models/DailyChallenge.js";
import { applyRun, normalizeProgress, unlockedWorlds } from "../game/systems/progression.js";
import { getDailyChallenge, dateKey } from "../game/config/dailyChallenges.js";

/** Convert a PlayerProgress document (+ achievements) to the shared progress shape. */
export function docToProgress(doc, achievements = []) {
  const completedLevels = {};
  if (doc.completedLevels) {
    for (const [k, v] of doc.completedLevels) {
      completedLevels[k] = { stars: v.stars, bestScore: v.bestScore, bestTimeMs: v.bestTimeMs, completions: v.completions };
    }
  }
  return normalizeProgress({
    unlockedLevels: doc.unlockedLevels,
    completedLevels,
    totalXP: doc.totalXP,
    totalCoins: doc.totalCoins,
    lifetimeCoins: doc.lifetimeCoins,
    equippedMask: doc.equippedMask,
    unlockedMasks: doc.unlockedMasks,
    achievements: Object.fromEntries(achievements.map((a) => [a.achievementId, new Date(a.unlockedAt).toISOString()])),
    stats: doc.stats ? { ...doc.stats.toObject?.() ?? doc.stats } : undefined,
    daily: doc.daily ? { ...doc.daily.toObject?.() ?? doc.daily } : undefined,
  });
}

function writeProgressToDoc(doc, p) {
  doc.unlockedLevels = p.unlockedLevels;
  doc.unlockedWorlds = unlockedWorlds(p);
  doc.completedLevels = new Map(Object.entries(p.completedLevels));
  doc.totalXP = p.totalXP;
  doc.totalCoins = p.totalCoins;
  doc.lifetimeCoins = p.lifetimeCoins;
  doc.equippedMask = p.equippedMask;
  doc.unlockedMasks = p.unlockedMasks;
  doc.stats = p.stats;
  doc.daily = p.daily;
}

export async function loadProgress(userId) {
  let doc = await PlayerProgress.findOne({ userId });
  if (!doc) doc = await PlayerProgress.create({ userId });
  const achievements = await Achievement.find({ userId }).lean();
  return { doc, progress: docToProgress(doc, achievements) };
}

export async function saveProgress(doc, progress, userId, newAchievementIds = []) {
  writeProgressToDoc(doc, progress);
  await doc.save();
  if (newAchievementIds.length) {
    await Achievement.insertMany(
      newAchievementIds.map((achievementId) => ({ userId, achievementId, unlockedAt: new Date(progress.achievements[achievementId]) })),
      { ordered: false },
    ).catch(() => {}); // duplicates are harmless
  }
}

/** Apply a server-verified run to a user's persistent progress. */
export async function applyVerifiedRun(userId, run) {
  const { doc, progress } = await loadProgress(userId);
  const { progress: next, rewards } = applyRun(progress, run, { now: new Date() });
  await saveProgress(doc, next, userId, rewards.achievements);
  return { progress: next, rewards };
}

/**
 * Safe guest migration: only runs that the server itself verified (stored as
 * GameScore documents under the guest id) are transferred and replayed through
 * the progression rules. Unverified local data is never trusted.
 */
export async function migrateGuest(guestId, user) {
  if (!guestId) return { migrated: 0 };
  const scores = await GameScore.find({ guestId, userId: null }).sort({ createdAt: 1 }).lean();
  if (!scores.length) return { migrated: 0 };
  const { doc, progress } = await loadProgress(user._id);
  let p = progress;
  const unlocked = [];
  for (const s of scores) {
    const run = {
      mode: s.gameMode,
      levelId: s.level,
      completed: s.completed,
      coins: s.coins,
      coinsTotal: 0,
      orbs: s.orbs,
      secrets: s.secrets,
      deaths: s.deaths,
      timeMs: s.completionTime,
      rows: s.rows,
      score: s.score,
      stars: s.stars,
    };
    const r = applyRun(p, run, { now: new Date(s.createdAt) });
    p = r.progress;
    unlocked.push(...r.rewards.achievements);
  }
  await saveProgress(doc, p, user._id, unlocked);
  await GameScore.updateMany(
    { guestId, userId: null },
    { $set: { userId: user._id, playerKey: `u:${user._id}`, displayName: user.username, isGuest: false } },
  );
  return { migrated: scores.length };
}

/** Ensure today's challenge is persisted and return it. */
export async function getTodayChallenge() {
  const c = getDailyChallenge(dateKey());
  await DailyChallenge.updateOne({ challengeId: c.challengeId }, { $setOnInsert: c }, { upsert: true }).catch(() => {});
  return c;
}
