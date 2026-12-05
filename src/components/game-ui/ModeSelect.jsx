"use client";

import Link from "next/link";
import { Map as MapIcon, Infinity as InfinityIcon, Play } from "lucide-react";
import PixelButton from "@/components/arcade/PixelButton";
import { LEVEL_ORDER, getLevelDef } from "@/game/levels/index";
import { getDailyChallenge } from "@/game/config/dailyChallenges";

/** Mode picker shown over the attract screen. */
export default function ModeSelect({ progress, onStart }) {
  const unlocked = progress.unlockedLevels;
  const next = LEVEL_ORDER.find((id) => unlocked.includes(id) && !progress.completedLevels[id]) || unlocked[unlocked.length - 1];
  const def = getLevelDef(next);
  const daily = getDailyChallenge();

  return (
    <div className="game-overlay flex overflow-y-auto bg-void/90 p-3 sm:bg-void/80">
      <div className="m-auto grid w-full max-w-2xl gap-4 py-2 sm:grid-cols-2">
        <div className="arcade-panel pixel-border pixel-border-yellow p-4 sm:p-5">
          <p className="flex items-center gap-2 font-display text-xs text-neon-yellow">
            <MapIcon size={16} /> CLASSIC ADVENTURE
          </p>
          <p className="mt-3 font-arcade text-xl leading-6 text-muted">15 hand-built chambers across 3 worlds. Earn up to 3 stars per level.</p>
          <p className="mt-3 font-arcade text-xl text-ink">
            NEXT: <span className="text-neon-cyan">{def?.id} {def?.name}</span>
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <PixelButton onClick={() => onStart("classic", next)} autoFocus>
              <Play size={14} /> Play {next}
            </PixelButton>
            <PixelButton href="/levels" variant="ghost" size="sm">
              Levels
            </PixelButton>
          </div>
        </div>
        <div className="arcade-panel pixel-border pixel-border-orange p-4 sm:p-5">
          <p className="flex items-center gap-2 font-display text-xs text-neon-orange">
            <InfinityIcon size={16} /> ENDLESS ESCAPE
          </p>
          <p className="mt-3 font-arcade text-xl leading-6 text-muted">A procedurally generated climb. The Surge rises from below and never stops.</p>
          <p className="mt-3 font-arcade text-xl text-ink">
            BEST: <span className="text-neon-green">{progress.stats.endlessBestScore}</span>
          </p>
          <div className="mt-4">
            <PixelButton variant="orange" onClick={() => onStart("endless")}>
              <Play size={14} /> Start climb
            </PixelButton>
          </div>
        </div>
        <div className="arcade-panel pixel-border pixel-border-purple p-4 sm:col-span-2">
          <p className="font-display text-[9px] text-neon-purple">DAILY CHALLENGE · +{daily.reward} COINS</p>
          <p className="mt-2 font-arcade text-xl">{daily.title}</p>
          <p className="font-arcade text-lg text-muted">
            Streak: {progress.daily.streak} {progress.daily.lastDate === daily.challengeDate ? "· DONE TODAY ✓" : ""} ·{" "}
            <Link href="/how-to-play" className="text-neon-cyan underline">How to play</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
