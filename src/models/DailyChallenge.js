import mongoose from "mongoose";

/** Persisted copy of each day's deterministic challenge (for history / auditing). */
const DailyChallengeSchema = new mongoose.Schema({
  challengeId: { type: String, required: true, unique: true },
  challengeDate: { type: String, required: true, index: true },
  challengeType: { type: String, required: true },
  title: { type: String, required: true },
  reward: { type: Number, required: true },
  configuration: { type: mongoose.Schema.Types.Mixed, default: {} },
});

export default mongoose.models.DailyChallenge || mongoose.model("DailyChallenge", DailyChallengeSchema);
