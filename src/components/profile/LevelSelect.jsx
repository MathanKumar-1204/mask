"use client";

import Link from "next/link";
import { useState } from "react";
import { Lock, Star, Skull } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import PixelSprite from "@/components/arcade/PixelSprite";
import { WORLDS, LEVEL_DEFS } from "@/game/levels/index";
import { formatTime, formatNumber } from "@/utils/format";

/** Retro world/level grid with lock state, stars, best score and difficulty. */
export default function LevelSelect() {
  const { progress } = useApp();
  const [world, setWorld] = useState(() => {
    const last = progress.unlockedLevels[progress.unlockedLevels.length - 1];
    return Number(last?.split("-")[0]) || 1;
  });

  return (
    <div>
      <div className="flex flex-wrap gap-3" role="tablist" aria-label="Worlds">
        {WORLDS.map((w) => {
          const levels = LEVEL_DEFS.filter((l) => l.world === w.id);
          const unlocked = progress.unlockedLevels.includes(levels[0].id);
          const done = levels.filter((l) => progress.completedLevels[l.id]).length;
          const stars = levels.reduce((a, l) => a + (progress.completedLevels[l.id]?.stars || 0), 0);
          const active = world === w.id;
          return (
            <button
              key={w.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => unlocked && setWorld(w.id)}
              disabled={!unlocked}
              className={`pixel-border min-w-[220px] flex-1 bg-deep p-4 text-left transition-transform ${active ? "-translate-y-1" : ""} ${unlocked ? "cursor-pointer" : "cursor-not-allowed opacity-50"}`}
              style={{ "--pb": active ? w.color : "var(--color-line)" }}
            >
              <p className="flex items-center justify-between font-display text-[9px] text-muted">
                WORLD {w.id} {!unlocked && <Lock size={12} />}
              </p>
              <p className="mt-2 font-display text-xs" style={{ color: w.color }}>{w.name.toUpperCase()}</p>
              <div className="mt-3 h-3 border-2 border-line bg-void" aria-label={`${done} of ${levels.length} levels complete`}>
                <div className="h-full" style={{ width: `${(done / levels.length) * 100}%`, background: w.color }} />
              </div>
              <p className="mt-2 font-arcade text-lg text-muted">
                {done}/{levels.length} CLEARED · {stars}/{levels.length * 3} ★
              </p>
            </button>
          );
        })}
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
        {LEVEL_DEFS.filter((l) => l.world === world).map((l) => {
          const unlocked = progress.unlockedLevels.includes(l.id);
          const rec = progress.completedLevels[l.id];
          const card = (
            <div className={`pixel-border h-full bg-panel p-4 ${unlocked ? "hover:-translate-y-1 hover:bg-panel-2" : "opacity-50"} transition-transform`} style={{ "--pb": rec ? "var(--color-neon-green)" : unlocked ? "var(--color-neon-yellow)" : "var(--color-line)" }}>
              <div className="flex items-start justify-between">
                <span className="font-display text-2xl text-ink">{l.index}</span>
                {unlocked ? <PixelSprite name={rec ? "portal" : "coin"} animate scale={2} /> : <Lock className="text-muted" />}
              </div>
              <p className="mt-3 font-display text-[9px] leading-4 text-neon-cyan">{l.name.toUpperCase()}</p>
              <div className="mt-3 flex gap-1" aria-label={`${rec?.stars || 0} stars`}>
                {[1, 2, 3].map((i) => (
                  <Star key={i} size={18} className={i <= (rec?.stars || 0) ? "text-neon-yellow" : "text-line"} fill="currentColor" />
                ))}
              </div>
              <div className="mt-3 flex items-center gap-1 text-danger" aria-label={`Difficulty ${l.difficulty} of 5`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Skull key={i} size={12} className={i < l.difficulty ? "" : "opacity-20"} />
                ))}
              </div>
              <dl className="mt-3 font-arcade text-lg leading-5 text-muted">
                <div className="flex justify-between"><dt>BEST</dt><dd className="text-neon-green">{rec ? formatNumber(rec.bestScore) : "—"}</dd></div>
                <div className="flex justify-between"><dt>TIME</dt><dd>{rec ? formatTime(rec.bestTimeMs) : "—"}</dd></div>
                <div className="flex justify-between"><dt>PAR</dt><dd>{formatTime(l.parTimeMs)}</dd></div>
              </dl>
            </div>
          );
          return unlocked ? (
            <Link key={l.id} href={`/game?mode=classic&level=${l.id}`} aria-label={`Play level ${l.id} ${l.name}`}>
              {card}
            </Link>
          ) : (
            <div key={l.id} aria-label={`Level ${l.id} locked`}>{card}</div>
          );
        })}
      </div>
    </div>
  );
}
