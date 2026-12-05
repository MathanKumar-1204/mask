"use client";

import Link from "next/link";
import ArcadePanel from "@/components/arcade/ArcadePanel";
import { useLeaderboard } from "@/hooks/useLeaderboard";
import { formatNumber } from "@/utils/format";

function Board({ mode, title, color }) {
  const { entries, loading, online } = useLeaderboard(mode, "global", 5);
  return (
    <ArcadePanel title={title} color={color} className="p-4">
      <ol className="mt-3 space-y-1 font-arcade text-xl">
        {loading && <li className="text-muted blink">LOADING…</li>}
        {!loading && !online && <li className="text-muted">Leaderboard offline. Your scores are saved on this device.</li>}
        {!loading && online && entries.length === 0 && <li className="text-muted">No scores yet. Be the first legend!</li>}
        {entries.map((e) => (
          <li key={e.rank} className="flex justify-between gap-4 border-b border-line/60 py-1">
            <span className="truncate">
              <span className={e.rank === 1 ? "text-neon-yellow" : "text-muted"}>{String(e.rank).padStart(2, "0")}.</span> {e.name}
              {e.isGuest && <span className="ml-2 text-sm text-muted">GUEST</span>}
            </span>
            <span className="text-neon-green">{formatNumber(e.score)}</span>
          </li>
        ))}
      </ol>
    </ArcadePanel>
  );
}

export default function LeaderboardPreview() {
  return (
    <div>
      <div className="grid gap-6 md:grid-cols-2">
        <Board mode="endless" title="Endless Escape · Top 5" color="orange" />
        <Board mode="classic" title="Classic Adventure · Top 5" color="yellow" />
      </div>
      <div className="mt-6 text-center">
        <Link href="/leaderboard" className="font-display text-[10px] text-neon-cyan hover:text-neon-yellow">
          VIEW FULL RANKINGS ▶
        </Link>
      </div>
    </div>
  );
}
