/**
 * Achievement definitions. `check(progress, run)` is evaluated after a run has
 * been applied to the progress object (client for guests, server for accounts).
 */
const worldCleared = (progress, world) =>
  [1, 2, 3, 4, 5].every((i) => progress.completedLevels[`${world}-${i}`]);

export const ACHIEVEMENTS = [
  {
    id: "first_steps",
    name: "First Steps",
    description: "Escape your first temple chamber.",
    check: (p) => Object.keys(p.completedLevels).length >= 1,
  },
  {
    id: "temple_cleared",
    name: "Temple Cleared",
    description: "Complete every level of the Lost Temple.",
    check: (p) => worldCleared(p, 1),
  },
  {
    id: "crystal_cleared",
    name: "Crystal Clear",
    description: "Complete every level of the Crystal Caverns.",
    check: (p) => worldCleared(p, 2),
  },
  {
    id: "sanctum_cleared",
    name: "Into the Shadow",
    description: "Complete every level of the Shadow Sanctum.",
    check: (p) => worldCleared(p, 3),
  },
  {
    id: "perfectionist",
    name: "Perfectionist",
    description: "Earn three stars on any level.",
    check: (p) => Object.values(p.completedLevels).some((l) => l.stars >= 3),
  },
  {
    id: "flawless",
    name: "Flawless",
    description: "Complete a Shadow Sanctum level without losing a life.",
    check: (p, run) => !!run && run.mode === "classic" && run.completed && run.deaths === 0 && /^3-/.test(run.levelId || ""),
  },
  {
    id: "coin_collector",
    name: "Coin Collector",
    description: "Collect 500 coins in total.",
    check: (p) => p.lifetimeCoins >= 500,
  },
  {
    id: "treasure_hunter",
    name: "Treasure Hunter",
    description: "Collect 1,000 coins in total. Unlocks the Golden Mask.",
    check: (p) => p.lifetimeCoins >= 1000,
  },
  {
    id: "secret_finder",
    name: "Secret Finder",
    description: "Find a hidden relic gem.",
    check: (p) => p.stats.secretsFound >= 1,
  },
  {
    id: "climber",
    name: "Climber",
    description: "Reach depth 150 in Endless Escape.",
    check: (p) => p.stats.endlessBestRows >= 150,
  },
  {
    id: "survivor",
    name: "Survivor",
    description: "Survive 120 seconds in Endless Escape. Unlocks the Phantom Mask.",
    check: (p) => p.stats.endlessBestTimeMs >= 120000,
  },
  {
    id: "devoted",
    name: "Devoted",
    description: "Complete daily challenges 3 days in a row.",
    check: (p) => p.daily.bestStreak >= 3,
  },
];

export const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
