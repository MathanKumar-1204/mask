import { connectDB } from "@/lib/mongodb";
import { json, error, handler } from "@/lib/api";
import { validateLogin, readJson } from "@/lib/validation";
import { assertAuthConfigured, verifyPassword, setSessionCookie, getGuestId, clientIp } from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";
import { loadProgress, migrateGuest } from "@/lib/progressService";
import User from "@/models/User";

export const POST = handler(async (request) => {
  assertAuthConfigured();
  const rl = rateLimit(`auth:${clientIp(request)}`, { limit: 10, windowMs: 60_000 });
  if (!rl.ok) return error("Too many attempts. Try again shortly.", 429);
  const v = validateLogin(await readJson(request));
  if (!v.ok) return error(v.error, 400);
  await connectDB();
  const id = v.value.identifier.toLowerCase();
  const user = await User.findOne(id.includes("@") ? { email: id } : { usernameLower: id }).select("+passwordHash");
  const valid = user ? await verifyPassword(v.value.password, user.passwordHash) : false;
  if (!user || !valid) return error("Invalid username/email or password", 401);
  const migration = await migrateGuest(getGuestId(request), user);
  const { progress } = await loadProgress(user._id);
  const res = json({ ok: true, user: user.toPublic(), progress, migrated: migration.migrated });
  setSessionCookie(res, user._id);
  return res;
});
