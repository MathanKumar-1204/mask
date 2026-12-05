import { connectDB } from "@/lib/mongodb";
import { json, error, handler } from "@/lib/api";
import { validateScoreSubmission, readJson } from "@/lib/validation";
import { verifyToken, getSessionUserId, getGuestId, clientIp } from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";
import { verifyRun } from "@/lib/scoreVerification";
import { applyVerifiedRun } from "@/lib/progressService";
import GameScore from "@/models/GameScore";
import User from "@/models/User";

export const POST = handler(async (request) => {
  const rl = rateLimit(`scores:${clientIp(request)}`, { limit: 15, windowMs: 60_000 });
  if (!rl.ok) return error("Too many score submissions. Try again shortly.", 429);

  const v = validateScoreSubmission(await readJson(request));
  if (!v.ok) return error(v.error, 400);
  const { token, summary, nickname } = v.value;

  const tok = verifyToken(token);
  if (!tok?.rid) return error("Invalid or expired run token", 401);

  // The token must belong to whoever is submitting.
  const uid = getSessionUserId(request);
  const gid = getGuestId(request);
  const pk = uid ? `u:${uid}` : gid ? `g:${gid}` : null;
  if (!pk || tok.pk !== pk) return error("This run belongs to a different player", 403);

  const check = verifyRun(summary, tok);
  if (!check.ok) return error(check.error, 422);
  const run = check.run;

  await connectDB();
  const recent = await GameScore.countDocuments({ playerKey: pk, createdAt: { $gt: new Date(Date.now() - 60_000) } });
  if (recent >= 12) return error("Too many score submissions. Try again shortly.", 429);

  let displayName;
  let user = null;
  if (uid) {
    user = await User.findById(uid);
    if (!user) return error("Account not found", 401);
    displayName = user.username;
  } else {
    displayName = nickname || `GUEST-${gid.slice(0, 4).toUpperCase()}`;
  }

  try {
    await GameScore.create({
      runId: tok.rid,
      playerKey: pk,
      userId: user ? user._id : null,
      guestId: user ? null : gid,
      displayName,
      isGuest: !user,
      gameMode: run.mode,
      score: run.score,
      level: run.levelId,
      completed: run.completed,
      completionTime: run.timeMs,
      stars: run.stars,
      coins: run.coins,
      orbs: run.orbs,
      secrets: run.secrets,
      deaths: run.deaths,
      rows: run.rows,
    });
  } catch (err) {
    if (err?.code === 11000) return error("This run was already submitted", 409);
    throw err;
  }

  let progress = null;
  let rewards = null;
  if (user) ({ progress, rewards } = await applyVerifiedRun(user._id, run));
  return json({ ok: true, run, progress, rewards, savedAs: displayName });
});
