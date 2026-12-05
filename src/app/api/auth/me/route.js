import { connectDB, isDbConfigured } from "@/lib/mongodb";
import { json, handler } from "@/lib/api";
import { getSessionUserId } from "@/lib/auth";
import { loadProgress } from "@/lib/progressService";
import User from "@/models/User";

export const GET = handler(async (request) => {
  if (!isDbConfigured()) return json({ ok: true, online: false, user: null, progress: null });
  const uid = getSessionUserId(request);
  if (!uid) return json({ ok: true, online: true, user: null, progress: null });
  await connectDB();
  const user = await User.findById(uid);
  if (!user) return json({ ok: true, online: true, user: null, progress: null });
  const { progress } = await loadProgress(user._id);
  return json({ ok: true, online: true, user: user.toPublic(), progress });
});
