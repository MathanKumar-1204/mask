import { connectDB } from "@/lib/mongodb";
import { json, error, handler } from "@/lib/api";
import { getSessionUserId } from "@/lib/auth";
import { ACHIEVEMENTS } from "@/game/config/achievements";
import Achievement from "@/models/Achievement";

export const GET = handler(async (request) => {
  const uid = getSessionUserId(request);
  if (!uid) return error("Sign in to view account achievements", 401);
  await connectDB();
  const unlocked = await Achievement.find({ userId: uid }).lean();
  const byId = Object.fromEntries(unlocked.map((a) => [a.achievementId, a.unlockedAt]));
  return json({
    ok: true,
    achievements: ACHIEVEMENTS.map((a) => ({ id: a.id, name: a.name, description: a.description, unlockedAt: byId[a.id] || null })),
  });
});
