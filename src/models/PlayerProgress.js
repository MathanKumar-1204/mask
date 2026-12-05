import mongoose from "mongoose";

const LevelRecord = new mongoose.Schema(
  { stars: Number, bestScore: Number, bestTimeMs: Number, completions: Number },
  { _id: false },
);

const PlayerProgressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    unlockedWorlds: { type: [Number], default: [1] },
    unlockedLevels: { type: [String], default: ["1-1"] },
    completedLevels: { type: Map, of: LevelRecord, default: {} },
    totalXP: { type: Number, default: 0, min: 0 },
    totalCoins: { type: Number, default: 0, min: 0 }, // spendable wallet
    lifetimeCoins: { type: Number, default: 0, min: 0 },
    equippedMask: { type: String, default: "explorer" },
    unlockedMasks: { type: [String], default: ["explorer"] },
    stats: {
      gamesPlayed: { type: Number, default: 0 },
      totalScore: { type: Number, default: 0 },
      deaths: { type: Number, default: 0 },
      secretsFound: { type: Number, default: 0 },
      classicBestScore: { type: Number, default: 0 },
      endlessBestScore: { type: Number, default: 0 },
      endlessBestRows: { type: Number, default: 0 },
      endlessBestTimeMs: { type: Number, default: 0 },
    },
    daily: {
      lastDate: { type: String, default: null },
      streak: { type: Number, default: 0 },
      bestStreak: { type: Number, default: 0 },
      completedDates: { type: [String], default: [] },
    },
  },
  { timestamps: true },
);

export default mongoose.models.PlayerProgress || mongoose.model("PlayerProgress", PlayerProgressSchema);
