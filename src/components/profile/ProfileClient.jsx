"use client";

import { useState } from "react";
import { LogOut, Trophy, Lock, Coins, Flame } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import ArcadePanel from "@/components/arcade/ArcadePanel";
import PixelButton from "@/components/arcade/PixelButton";
import PixelSprite from "@/components/arcade/PixelSprite";
import AudioSettings from "@/components/game-ui/AudioSettings";
import { MASKS } from "@/game/config/masks";
import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID } from "@/game/config/achievements";
import { LEVEL_ORDER } from "@/game/levels/index";
import { playerLevelFromXP } from "@/game/systems/progression";
import { getDailyChallenge } from "@/game/config/dailyChallenges";
import { formatNumber, formatTime } from "@/utils/format";

function AuthForms() {
  const { login, register, online } = useApp();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", email: "", password: "", identifier: "" });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = mode === "login" ? await login(form.identifier, form.password) : await register(form.username, form.email, form.password);
    setBusy(false);
    if (!r.ok) setMsg({ type: "error", text: r.error || "Something went wrong" });
    else setMsg({ type: "ok", text: r.data.migrated ? `Welcome! ${r.data.migrated} verified guest run(s) were transferred to your account.` : "Welcome, runner!" });
  };

  if (online === false) {
    return (
      <ArcadePanel title="Accounts" color="cyan" className="p-5">
        <p className="mt-3 font-arcade text-xl text-muted">Online accounts are unavailable right now. You can keep playing as a guest — progress is saved on this device.</p>
      </ArcadePanel>
    );
  }

  return (
    <ArcadePanel title={mode === "login" ? "Login" : "Create account"} color="cyan" className="p-5">
      <form onSubmit={submit} className="mt-4 space-y-3">
        {mode === "register" ? (
          <>
            <label className="block font-display text-[8px] text-muted">USERNAME<input className="input-arcade mt-1" value={form.username} onChange={set("username")} autoComplete="username" required minLength={3} maxLength={16} /></label>
            <label className="block font-display text-[8px] text-muted">EMAIL<input className="input-arcade mt-1" type="email" value={form.email} onChange={set("email")} autoComplete="email" required /></label>
          </>
        ) : (
          <label className="block font-display text-[8px] text-muted">USERNAME OR EMAIL<input className="input-arcade mt-1" value={form.identifier} onChange={set("identifier")} autoComplete="username" required /></label>
        )}
        <label className="block font-display text-[8px] text-muted">PASSWORD<input className="input-arcade mt-1" type="password" value={form.password} onChange={set("password")} autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "register" ? 8 : 1} maxLength={72} /></label>
        {msg && <p className={`font-arcade text-lg ${msg.type === "error" ? "text-danger" : "text-neon-green"}`} role="status">{msg.text}</p>}
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button type="submit" className="arcade-btn btn-cyan" disabled={busy}>{busy ? "…" : mode === "login" ? "Login" : "Sign up"}</button>
          <button type="button" className="font-display text-[9px] text-neon-yellow underline" onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "New here? Create account" : "Have an account? Login"}
          </button>
        </div>
        {mode === "register" && (
          <p className="font-arcade text-lg text-muted">Runs you submitted online as a guest on this device are verified and moved to your new account.</p>
        )}
      </form>
    </ArcadePanel>
  );
}

function GuestName() {
  const { nickname, setNickname } = useApp();
  const [value, setValue] = useState(nickname);
  const [saved, setSaved] = useState(false);
  const valid = /^[A-Za-z0-9_-]{3,16}$/.test(value);
  return (
    <ArcadePanel title="Guest leaderboard name" color="purple" className="p-5">
      <p className="mt-3 font-arcade text-lg text-muted">Shown on the leaderboard for your guest runs. Leave empty for an automatic GUEST tag.</p>
      <div className="mt-3 flex gap-3">
        <input className="input-arcade" value={value} maxLength={16} onChange={(e) => { setValue(e.target.value); setSaved(false); }} placeholder="e.g. TOMB_ACE" aria-label="Guest nickname" />
        <PixelButton size="sm" variant="purple" disabled={value !== "" && !valid} onClick={() => { setNickname(value); setSaved(true); }}>Save</PixelButton>
      </div>
      {saved && <p className="mt-2 font-arcade text-lg text-neon-green">Saved!</p>}
      {value && !valid && <p className="mt-2 font-arcade text-lg text-danger">3-16 letters, numbers, - or _</p>}
    </ArcadePanel>
  );
}

function Masks() {
  const { progress, maskAction } = useApp();
  const [msg, setMsg] = useState(null);
  const act = async (action, id) => {
    const r = await maskAction(action, id);
    setMsg(r.ok ? null : r.error);
  };
  return (
    <ArcadePanel title="Masks" color="orange" className="p-5">
      <p className="mt-3 font-arcade text-lg text-muted">Masks are cosmetic: they change your look and trail, never your stats.</p>
      {msg && <p className="mt-2 font-arcade text-lg text-danger">{msg}</p>}
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {MASKS.map((m) => {
          const owned = progress.unlockedMasks.includes(m.id);
          const equipped = progress.equippedMask === m.id;
          return (
            <div key={m.id} className={`border-2 p-3 ${equipped ? "border-neon-green" : "border-line"} bg-deep`}>
              <div className="flex justify-center">
                <PixelSprite name="player" mask={m.id} scale={4} className={owned ? "" : "brightness-[0.35]"} />
              </div>
              <p className="mt-2 text-center font-display text-[8px]" style={{ color: m.trail }}>{m.name.toUpperCase()}</p>
              <p className="mt-1 text-center font-arcade text-base leading-4 text-muted">{m.description}</p>
              <div className="mt-3 flex justify-center">
                {equipped ? (
                  <span className="font-display text-[8px] text-neon-green">EQUIPPED</span>
                ) : owned ? (
                  <PixelButton size="sm" variant="green" onClick={() => act("equip", m.id)}>Equip</PixelButton>
                ) : m.unlock.type === "coins" ? (
                  <PixelButton size="sm" onClick={() => act("buy", m.id)} disabled={progress.totalCoins < m.unlock.price}>
                    <Coins size={12} /> {m.unlock.price}
                  </PixelButton>
                ) : (
                  <span className="flex items-center gap-1 text-center font-display text-[7px] text-muted">
                    <Lock size={12} /> {ACHIEVEMENT_BY_ID[m.unlock.achievement]?.name}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ArcadePanel>
  );
}

export default function ProfileClient() {
  const { user, progress, ready, logout } = useApp();
  const lvl = playerLevelFromXP(progress.totalXP);
  const completed = Object.keys(progress.completedLevels).length;
  const stars = Object.values(progress.completedLevels).reduce((a, l) => a + l.stars, 0);
  const daily = getDailyChallenge();
  const bestTimes = LEVEL_ORDER.filter((id) => progress.completedLevels[id]).map((id) => ({ id, ...progress.completedLevels[id] }));

  if (!ready) return <p className="font-display text-xs text-neon-cyan blink">LOADING PROFILE…</p>;

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-8 lg:col-span-1">
        <ArcadePanel title="Player" color="yellow" className="p-5">
          <div className="mt-4 flex items-center gap-4">
            <div className="pixel-border pixel-border-yellow bg-void p-2">
              <PixelSprite name="player" mask={progress.equippedMask} scale={5} title="Avatar" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm text-ink">{user ? user.username : "GUEST"}</p>
              <p className="mt-2 font-arcade text-xl text-neon-cyan">LEVEL {lvl.level}</p>
              <p className="font-arcade text-lg text-muted">{user ? "Synced to your account" : "Saved on this device"}</p>
            </div>
          </div>
          <div className="mt-4 h-3 border-2 border-line bg-void" aria-label="XP progress">
            <div className="h-full bg-neon-cyan" style={{ width: `${Math.round(lvl.progress * 100)}%` }} />
          </div>
          <p className="mt-1 font-arcade text-lg text-muted">{formatNumber(progress.totalXP)} / {formatNumber(lvl.nextAt)} XP</p>
          {user && (
            <div className="mt-4">
              <PixelButton size="sm" variant="ghost" onClick={logout}><LogOut size={12} /> Logout</PixelButton>
            </div>
          )}
        </ArcadePanel>
        {!user && <AuthForms />}
        {!user && <GuestName />}
        <ArcadePanel title="Audio" color="green" className="p-5">
          <div className="mt-4"><AudioSettings /></div>
        </ArcadePanel>
      </div>

      <div className="space-y-8 lg:col-span-2">
        <ArcadePanel title="Stats" color="cyan" className="p-5">
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Total score", formatNumber(progress.stats.totalScore)],
              ["Games played", progress.stats.gamesPlayed],
              ["Levels done", `${completed}/${LEVEL_ORDER.length}`],
              ["Stars", `${stars}/${LEVEL_ORDER.length * 3}`],
              ["Coin wallet", formatNumber(progress.totalCoins)],
              ["Lifetime coins", formatNumber(progress.lifetimeCoins)],
              ["Endless best", formatNumber(progress.stats.endlessBestScore)],
              ["Best depth", progress.stats.endlessBestRows],
            ].map(([k, v]) => (
              <div key={k} className="border-2 border-line bg-deep p-3">
                <dt className="font-display text-[7px] uppercase text-muted">{k}</dt>
                <dd className="mt-1 font-arcade text-2xl text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </ArcadePanel>

        <ArcadePanel title="Daily challenge" color="purple" className="p-5">
          <p className="mt-4 font-arcade text-2xl">{daily.title}</p>
          <p className="mt-1 flex items-center gap-2 font-arcade text-xl text-muted">
            <Flame size={16} className="text-neon-orange" /> Streak {progress.daily.streak} (best {progress.daily.bestStreak}) · Reward {daily.reward} coins
            {progress.daily.lastDate === daily.challengeDate && <span className="text-neon-green">· DONE ✓</span>}
          </p>
        </ArcadePanel>

        <ArcadePanel title="Achievements" color="yellow" className="p-5">
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {ACHIEVEMENTS.map((a) => {
              const got = progress.achievements[a.id];
              return (
                <li key={a.id} className={`flex gap-3 border-2 p-3 ${got ? "border-neon-yellow bg-deep" : "border-line opacity-60"}`}>
                  <Trophy size={20} className={got ? "shrink-0 text-neon-yellow" : "shrink-0 text-muted"} />
                  <div>
                    <p className="font-display text-[9px] text-ink">{a.name.toUpperCase()}</p>
                    <p className="font-arcade text-lg leading-5 text-muted">{a.description}</p>
                    {got && <p className="font-arcade text-base text-neon-green">Unlocked {new Date(got).toLocaleDateString()}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </ArcadePanel>

        <Masks />

        <ArcadePanel title="Best performances" color="green" className="p-5">
          {bestTimes.length === 0 ? (
            <p className="mt-4 font-arcade text-xl text-muted">Clear a Classic level to record your best times.</p>
          ) : (
            <table className="mt-4 w-full font-arcade text-xl">
              <thead><tr className="text-left font-display text-[8px] text-muted"><th className="py-2">Level</th><th>Stars</th><th className="text-right">Best score</th><th className="text-right">Best time</th></tr></thead>
              <tbody>
                {bestTimes.map((b) => (
                  <tr key={b.id} className="border-t border-line/50">
                    <td className="py-1">{b.id}</td>
                    <td className="text-neon-yellow">{"★".repeat(b.stars)}<span className="text-line">{"★".repeat(3 - b.stars)}</span></td>
                    <td className="text-right text-neon-green">{formatNumber(b.bestScore)}</td>
                    <td className="text-right">{formatTime(b.bestTimeMs)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </ArcadePanel>
      </div>
    </div>
  );
}
