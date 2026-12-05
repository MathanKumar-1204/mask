import { isDbConfigured, connectDB } from "@/lib/mongodb";
import { json, handler } from "@/lib/api";
import { getTodayChallenge } from "@/lib/progressService";
import { getDailyChallenge, dateKey } from "@/game/config/dailyChallenges";

export const GET = handler(async () => {
  if (!isDbConfigured()) return json({ ok: true, challenge: getDailyChallenge(dateKey()) });
  await connectDB();
  return json({ ok: true, challenge: await getTodayChallenge() });
});
