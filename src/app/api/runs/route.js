import crypto from "node:crypto";
import { json, error, handler } from "@/lib/api";
import { validateRunStart, readJson } from "@/lib/validation";
import { signToken, getSessionUserId, ensureGuestId, clientIp } from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";

/**
 * Start a run: returns a signed, single-use run token bound to the player,
 * mode, level and server start time. Scores are only accepted with a token.
 */
export const POST = handler(async (request) => {
  const rl = rateLimit(`runs:${clientIp(request)}`, { limit: 40, windowMs: 60_000 });
  if (!rl.ok) return error("Slow down a little!", 429);
  const v = validateRunStart(await readJson(request));
  if (!v.ok) return error(v.error, 400);
  const res = json({ ok: true });
  const uid = getSessionUserId(request);
  const pk = uid ? `u:${uid}` : `g:${ensureGuestId(request, res)}`;
  const token = signToken({
    rid: crypto.randomUUID(),
    mode: v.value.mode,
    levelId: v.value.levelId,
    pk,
    iat: Date.now(),
    exp: Date.now() + 3 * 60 * 60 * 1000,
  });
  const out = json({ ok: true, token });
  for (const c of res.cookies.getAll()) out.cookies.set(c);
  return out;
});
