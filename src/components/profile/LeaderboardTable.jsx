"use client";

import { useState } from "react";
import { Crown } from "lucide-react";
import { useLeaderboard } from "@/hooks/useLeaderboard";
import { LEVEL_ORDER } from "@/game/levels/index";
import { formatNumber, formatTime } from "@/utils/format";

const PERIODS = [
  { id: "global", label: "All-time" },
  { id: "weekly", label: "Weekly" },
  { id: "daily", label: "Daily" },
];
const MODES = [
  { id: "endless", label: "Endless Escape" },
  { id: "classic", label: "Classic Adventure" },
];

const Tab = ({ active, onClick, children, color }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`border-2 px-3 py-2 font-display text-[9px] uppercase ${active ? `${color} text-void` : "border-line text-muted hover:text-ink"}`}
  >
    {children}
  </button>
);

/** Real rankings from verified submissions only. */
export default function LeaderboardTable() {
  const [mode, setMode] = useState("endless");
  const [period, setPeriod] = useState("global");
  const [level, setLevel] = useState("");
  const { entries, loading, online, error } = useLeaderboard(mode, period, 50, mode === "classic" && level ? level : null);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {MODES.map((m) => (
          <Tab key={m.id} active={mode === m.id} onClick={() => setMode(m.id)} color="border-neon-yellow bg-neon-yellow">
            {m.label}
          </Tab>
        ))}
        <span className="mx-2 hidden h-6 w-0.5 bg-line sm:block" />
        {PERIODS.map((p) => (
          <Tab key={p.id} active={period === p.id} onClick={() => setPeriod(p.id)} color="border-neon-cyan bg-neon-cyan">
            {p.label}
          </Tab>
        ))}
        {mode === "classic" && (
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="border-2 border-line bg-void px-3 py-2 font-display text-[9px] text-ink"
            aria-label="Filter by level"
          >
            <option value="">All levels</option>
            {LEVEL_ORDER.map((id) => (
              <option key={id} value={id}>Level {id}</option>
            ))}
          </select>
        )}
      </div>

      <div className="arcade-panel pixel-border mt-6 overflow-x-auto">
        <table className="relative z-10 w-full min-w-[560px] font-arcade text-xl">
          <thead>
            <tr className="border-b-2 border-line text-left font-display text-[8px] uppercase text-muted">
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Player</th>
              <th className="px-4 py-3 text-right">High score</th>
              <th className="px-4 py-3 text-right">{mode === "endless" ? "Best depth" : "Levels done"}</th>
              <th className="px-4 py-3 text-right">{mode === "endless" ? "Longest run" : "Best time"}</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-muted blink">LOADING SCORES…</td></tr>
            )}
            {!loading && !online && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">{error || "The online leaderboard is unavailable right now."} Your scores are still saved on this device.</td></tr>
            )}
            {!loading && online && entries.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">No scores for this period yet. Play a run and claim the #1 spot!</td></tr>
            )}
            {entries.map((e) => (
              <tr key={`${e.rank}-${e.name}`} className={`border-b border-line/50 ${e.rank <= 3 ? "text-ink" : "text-ink/80"}`}>
                <td className="px-4 py-2">
                  <span className={e.rank === 1 ? "text-neon-yellow" : e.rank === 2 ? "text-neon-cyan" : e.rank === 3 ? "text-neon-orange" : "text-muted"}>
                    {e.rank === 1 && <Crown size={14} className="mr-1 inline" />}#{e.rank}
                  </span>
                </td>
                <td className="px-4 py-2">
                  {e.name}
                  {e.isGuest && <span className="ml-2 border border-line px-1 text-sm text-muted">GUEST</span>}
                </td>
                <td className="px-4 py-2 text-right text-neon-green">{formatNumber(e.score)}</td>
                <td className="px-4 py-2 text-right">{mode === "endless" ? e.rows : e.levels}</td>
                <td className="px-4 py-2 text-right">{formatTime(e.bestTimeMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 font-arcade text-lg text-muted">
        Every score is verified on the server against the level data and real elapsed time before it is ranked.
        {mode === "classic" && " Classic ranking = sum of each player's best score per level; time shown is their fastest clear."}
      </p>
    </div>
  );
}
