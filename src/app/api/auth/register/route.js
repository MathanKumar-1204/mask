import { connectDB } from "@/lib/mongodb";
import { json, error, handler } from "@/lib/api";
import { validateRegister, readJson } from "@/lib/validation";
import { assertAuthConfigured, hashPassword, setSessionCookie, getGuestId, clientIp } from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";
import { loadProgress, migrateGuest } from "@/lib/progressService";
import User from "@/models/User";

export const POST = handler(async (request) => {
  assertAuthConfigured(); // never create an account we can't sign in
  const rl = rateLimit(`auth:${clientIp(request)}`, { limit: 10, windowMs: 60_000 });
  if (!rl.ok) return error("Too many attempts. Try again shortly.", 429);
  const v = validateRegister(await readJson(request));
  if (!v.ok) return error(v.error, 400);
  await connectDB();
  const { username, email, password } = v.value;
  const exists = await User.findOne({ $or: [{ usernameLower: username.toLowerCase() }, { email }] }).lean();
  if (exists) return error("That username or email is already registered", 409);
  const user = await User.create({ username, usernameLower: username.toLowerCase(), email, passwordHash: await hashPassword(password) });
  const migration = await migrateGuest(getGuestId(request), user);
  const { progress } = await loadProgress(user._id);
  const res = json({ ok: true, user: user.toPublic(), progress, migrated: migration.migrated }, { status: 201 });
  setSessionCookie(res, user._id);
  return res;
});
