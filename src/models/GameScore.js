import mongoose from "mongoose";

/** One verified run. Either userId or guestId identifies the player. */
const GameScoreSchema = new mongoose.Schema({
  runId: { type: String, required: true, unique: true },
  playerKey: { type: String, required: true, index: true }, // "u:<userId>" | "g:<guestId>"
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  guestId: { type: String, default: null, index: true },
  displayName: { type: String, required: true },
  isGuest: { type: Boolean, default: false },
  gameMode: { type: String, enum: ["classic", "endless"], required: true },
  score: { type: Number, required: true, min: 0 },
  level: { type: String, default: null },
  completed: { type: Boolean, default: false },
  completionTime: { type: Number, required: true, min: 0 }, // ms
  stars: { type: Number, default: 0 },
  coins: { type: Number, default: 0 },
  orbs: { type: Number, default: 0 },
  secrets: { type: Number, default: 0 },
  deaths: { type: Number, default: 0 },
  rows: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

GameScoreSchema.index({ gameMode: 1, createdAt: -1 });
GameScoreSchema.index({ gameMode: 1, completed: 1, level: 1, score: -1 });
GameScoreSchema.index({ playerKey: 1, createdAt: -1 });

export default mongoose.models.GameScore || mongoose.model("GameScore", GameScoreSchema);
