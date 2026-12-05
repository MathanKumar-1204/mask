"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client/apiClient";

/** Fetch real leaderboard entries (never fabricated). */
export function useLeaderboard(mode, period = "global", limit = 50, level = null) {
  const [state, setState] = useState({ entries: [], loading: true, online: true });
  useEffect(() => {
    let alive = true;
    const q = new URLSearchParams({ mode, period, limit: String(limit) });
    if (level) q.set("level", level);
    setState((s) => ({ ...s, loading: true }));
    api(`/api/leaderboard?${q}`).then((r) => {
      if (!alive) return;
      setState({ entries: r.ok ? r.data.entries : [], loading: false, online: r.ok ? r.data.online !== false : false, error: r.ok ? null : r.error });
    });
    return () => {
      alive = false;
    };
  }, [mode, period, limit, level]);
  return state;
}
