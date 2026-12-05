"use client";

import { Heart, Shield, Gauge, Magnet, Hourglass, Coins, Sparkles, Timer, Mountain, Flame } from "lucide-react";
import { useHud } from "@/hooks/useHud";
import { formatTime } from "@/utils/format";

const Cell = ({ label, children, color = "text-ink" }) => (
  <div className="flex min-w-0 flex-col items-start bg-deep px-2 py-1 sm:px-3 sm:py-1.5 phone-landscape:py-0.5">
    <span className="font-display text-[7px] uppercase text-muted">{label}</span>
    <span className={`max-w-full truncate font-arcade text-xl leading-5 sm:text-2xl sm:leading-6 phone-landscape:text-xl phone-landscape:leading-5 ${color}`}>{children}</span>
  </div>
);

/** Arcade HUD rendered by React from the Phaser HUD store. */
export default function GameHUD({ store }) {
  const h = useHud(store);
  if (!h.mode) return null;
  const endless = h.mode === "endless";
  const lives = Math.max(0, h.lives ?? 0);
  return (
    <div className="flex flex-col gap-1">
      <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">
        <Cell label={endless ? "Mode" : `Level ${h.levelId ?? ""}`} color="text-neon-yellow">
          {endless ? "ENDLESS" : h.levelName}
        </Cell>
        <Cell label="Score" color="text-neon-green">{String(h.score ?? 0).padStart(6, "0")}</Cell>
        <Cell label="Coins" color="text-neon-yellow">
          <span className="inline-flex items-center gap-1"><Coins size={16} />{h.coins ?? 0}{!endless && <span className="text-muted">/{h.coinsTotal}</span>}</span>
        </Cell>
        <Cell label="Energy" color="text-neon-green">
          <span className="inline-flex items-center gap-1"><Sparkles size={16} />{h.orbs ?? 0}</span>
        </Cell>
        <Cell label="Time" color={!endless && h.timeMs > h.parTimeMs ? "text-neon-orange" : "text-neon-cyan"}>
          <span className="inline-flex items-center gap-1"><Timer size={16} />{formatTime(h.timeMs ?? 0)}</span>
        </Cell>
        {endless ? (
          <Cell label="Depth / Surge" color="text-neon-orange">
            <span className="inline-flex items-center gap-1">
              <Mountain size={16} />{h.rows ?? 0}
              <Flame size={16} className={h.voidGap < 5 ? "text-danger blink" : "text-danger"} />{h.voidGap ?? 0}
            </span>
          </Cell>
        ) : (
          <Cell label="Lives" color="text-danger">
            <span className="inline-flex items-center gap-0.5" aria-label={`${lives} lives`}>
              {Array.from({ length: Math.min(lives, 5) }, (_, i) => <Heart key={i} size={16} fill="currentColor" />)}
              {lives === 0 && "—"}
            </span>
          </Cell>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 font-display text-[8px] uppercase empty:hidden sm:min-h-6 sm:empty:flex phone-landscape:min-h-0 phone-landscape:empty:hidden">
        {endless && (
          <span className="inline-flex items-center gap-1 text-danger"><Heart size={12} fill="currentColor" />x{lives}</span>
        )}
        {h.shield && <span className="inline-flex items-center gap-1 bg-neon-cyan px-2 py-1 text-void"><Shield size={12} />Shield</span>}
        {h.puSpeed > 0 && <span className="inline-flex items-center gap-1 bg-neon-orange px-2 py-1 text-void"><Gauge size={12} />Speed {h.puSpeed}s</span>}
        {h.puMagnet > 0 && <span className="inline-flex items-center gap-1 bg-danger px-2 py-1 text-void"><Magnet size={12} />Magnet {h.puMagnet}s</span>}
        {h.puSlow > 0 && <span className="inline-flex items-center gap-1 bg-neon-purple px-2 py-1 text-void"><Hourglass size={12} />Slow {h.puSlow}s</span>}
      </div>
    </div>
  );
}
