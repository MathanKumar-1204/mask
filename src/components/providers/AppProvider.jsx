"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client/apiClient";
import { SaveManager } from "@/game/systems/SaveManager";
import { createEmptyProgress } from "@/game/systems/progression";

const AppContext = createContext(null);

/**
 * Global player state: who is signed in, their progress (server for accounts,
 * localStorage for guests) and the run lifecycle (start token -> submit).
 */
export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [online, setOnline] = useState(null); // null = unknown yet
  const [progress, setProgress] = useState(createEmptyProgress);
  const [ready, setReady] = useState(false);
  const [nickname, setNicknameState] = useState("");

  const refresh = useCallback(async () => {
    const r = await api("/api/auth/me");
    if (r.ok && r.data.user) {
      setUser(r.data.user);
      setProgress(r.data.progress);
    } else {
      setUser(null);
      setProgress(SaveManager.load());
    }
    setOnline(r.ok ? !!r.data.online : false);
    setReady(true);
  }, []);

  useEffect(() => {
    setProgress(SaveManager.load());
    setNicknameState(SaveManager.getNickname());
    refresh();
  }, [refresh]);

  const login = useCallback(async (identifier, password) => {
    const r = await api("/api/auth/login", { method: "POST", body: { identifier, password } });
    if (r.ok) {
      setUser(r.data.user);
      setProgress(r.data.progress);
    }
    return r;
  }, []);

  const register = useCallback(async (username, email, password) => {
    const r = await api("/api/auth/register", { method: "POST", body: { username, email, password } });
    if (r.ok) {
      setUser(r.data.user);
      setProgress(r.data.progress);
    }
    return r;
  }, []);

  const logout = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
    setProgress(SaveManager.load());
  }, []);

  const setNickname = useCallback((n) => {
    SaveManager.setNickname(n);
    setNicknameState(n);
  }, []);

  /** Ask the server for a signed run token. Returns null when offline. */
  const startRun = useCallback(async (mode, levelId) => {
    const r = await api("/api/runs", { method: "POST", body: { mode, levelId } });
    return r.ok ? r.data.token : null;
  }, []);

  /**
   * Record a finished run. Accounts: the server verifies it and returns the
   * authoritative progress. Guests: progress is applied locally, and the score
   * is also submitted (if online) so it can appear on the leaderboard.
   */
  const finishRun = useCallback(
    async (summary, token) => {
      let rewards = null;
      let submitted = null;
      let localProgress = null;
      if (!user) {
        const local = SaveManager.applyRun(summary);
        localProgress = local.progress;
        rewards = local.rewards;
        setProgress(local.progress);
      }
      if (token) {
        const r = await api("/api/scores", { method: "POST", body: { token, summary, nickname: user ? undefined : nickname || undefined } });
        submitted = r;
        if (r.ok && user && r.data.progress) {
          setProgress(r.data.progress);
          rewards = r.data.rewards;
        }
      }
      return { rewards, submitted, progress: localProgress };
    },
    [user, nickname],
  );

  const maskAction = useCallback(
    async (action, maskId) => {
      if (user) {
        const r = await api("/api/progress/masks", { method: "POST", body: { action, maskId } });
        if (r.ok) setProgress(r.data.progress);
        return r;
      }
      const r = action === "buy" ? SaveManager.buyMask(maskId) : SaveManager.equipMask(maskId);
      if (r.ok) setProgress(r.progress);
      return { ok: r.ok, error: r.error };
    },
    [user],
  );

  const value = useMemo(
    () => ({ user, online, progress, ready, nickname, setNickname, refresh, login, register, logout, startRun, finishRun, maskAction }),
    [user, online, progress, ready, nickname, setNickname, refresh, login, register, logout, startRun, finishRun, maskAction],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
