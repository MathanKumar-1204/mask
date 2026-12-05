import { connectDB, isDbConfigured } from "@/lib/mongodb";
import { json, error, handler } from "@/lib/api";
import { LEVEL_ORDER } from "@/game/levels/index";
import GameScore from "@/models/GameScore";

function since(period) {
  const now = new Date();
  if (period === "daily") return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (period === "weekly") return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  return null;
}

/** GET /api/leaderboard?mode=endless|classic&period=global|weekly|daily&level=1-1&limit=50 */
export const GET = handler(async (request) => {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") || "endless";
  const period = searchParams.get("period") || "global";
  const level = searchParams.get("level");
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 50));
  if (!["classic", "endless"].includes(mode)) return error("Unknown mode", 400);
  if (!["global", "weekly", "daily"].includes(period)) return error("Unknown period", 400);
  if (level && !LEVEL_ORDER.includes(level)) return error("Unknown level", 400);
  if (!isDbConfigured()) return json({ ok: true, online: false, entries: [] });

  await connectDB();
  const match = { gameMode: mode };
  const from = since(period);
  if (from) match.createdAt = { $gte: from };

  let pipeline;
  if (mode === "endless") {
    pipeline = [
      { $match: match },
      { $sort: { score: -1, createdAt: 1 } },
      {
        $group: {
          _id: "$playerKey",
          name: { $first: "$displayName" },
          isGuest: { $first: "$isGuest" },
          score: { $max: "$score" },
          rows: { $max: "$rows" },
          bestTime: { $max: "$completionTime" },
          runs: { $sum: 1 },
        },
      },
      { $sort: { score: -1 } },
      { $limit: limit },
    ];
  } else {
    match.completed = true;
    if (level) match.level = level;
    pipeline = [
      { $match: match },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: { p: "$playerKey", l: "$level" },
          name: { $first: "$displayName" },
          isGuest: { $first: "$isGuest" },
          best: { $max: "$score" },
          time: { $min: "$completionTime" },
        },
      },
      {
        $group: {
          _id: "$_id.p",
          name: { $first: "$name" },
          isGuest: { $first: "$isGuest" },
          score: { $sum: "$best" },
          levels: { $sum: 1 },
          bestTime: { $min: "$time" },
        },
      },
      { $sort: { score: -1 } },
      { $limit: limit },
    ];
  }
  const rows = await GameScore.aggregate(pipeline);
  const entries = rows.map((r, i) => ({
    rank: i + 1,
    name: r.name,
    isGuest: !!r.isGuest,
    score: r.score,
    levels: r.levels ?? null,
    rows: r.rows ?? null,
    bestTimeMs: r.bestTime ?? null,
  }));
  return json({ ok: true, online: true, mode, period, level: level || null, entries });
});
