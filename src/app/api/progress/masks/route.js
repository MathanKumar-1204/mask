import { connectDB } from "@/lib/mongodb";
import { json, error, handler } from "@/lib/api";
import { getSessionUserId, clientIp } from "@/lib/auth";
import { validateMaskAction, readJson } from "@/lib/validation";
import { rateLimit } from "@/lib/rateLimit";
import { loadProgress, saveProgress } from "@/lib/progressService";
import { purchaseMask, equipMask } from "@/game/systems/progression";
import User from "@/models/User";

/** Buy (server checks the coin balance) or equip a mask. */
export const POST = handler(async (request) => {
  const uid = getSessionUserId(request);
  if (!uid) return error("Sign in to manage masks online", 401);
  const rl = rateLimit(`masks:${clientIp(request)}`, { limit: 30, windowMs: 60_000 });
  if (!rl.ok) return error("Slow down a little!", 429);
  const v = validateMaskAction(await readJson(request));
  if (!v.ok) return error(v.error, 400);
  await connectDB();
  const { doc, progress } = await loadProgress(uid);
  const result = v.value.action === "buy" ? purchaseMask(progress, v.value.maskId) : equipMask(progress, v.value.maskId);
  if (!result.ok) return error(result.error, 400);
  await saveProgress(doc, result.progress, uid);
  if (v.value.action === "equip") await User.updateOne({ _id: uid }, { $set: { avatar: v.value.maskId } });
  return json({ ok: true, progress: result.progress });
});
