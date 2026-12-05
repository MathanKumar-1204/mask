import { connectDB } from "@/lib/mongodb";
import { json, error, handler } from "@/lib/api";
import { getSessionUserId } from "@/lib/auth";
import { loadProgress } from "@/lib/progressService";

/** Authenticated progress. Progress is only ever modified by verified runs and purchases. */
export const GET = handler(async (request) => {
  const uid = getSessionUserId(request);
  if (!uid) return error("Sign in to sync progress", 401);
  await connectDB();
  const { progress } = await loadProgress(uid);
  return json({ ok: true, progress });
});
