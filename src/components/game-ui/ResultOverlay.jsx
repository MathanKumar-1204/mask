"use client";

import { motion } from "framer-motion";
import { Star, RotateCcw, ArrowRight, List, Trophy, Home } from "lucide-react";
import PixelButton from "@/components/arcade/PixelButton";
import { formatTime, formatNumber } from "@/utils/format";
import { ACHIEVEMENT_BY_ID } from "@/game/config/achievements";
import { MASK_BY_ID } from "@/game/config/masks";

function SubmitStatus({ result, user }) {
  if (!result || result.pending) return <p className="font-arcade text-lg text-muted blink">SAVING RUN…</p>;
  const sub = result.submitted;
  if (!sub) {
    return <p className="font-arcade text-lg text-muted">{user ? "Offline — this run could not be saved to your account." : "Saved on this device (offline)."}</p>;
  }
  if (sub.ok) return <p className="font-arcade text-lg text-neon-green">Score verified &amp; posted as {sub.data.savedAs}.</p>;
  return <p className="font-arcade text-lg text-neon-orange">Leaderboard: {sub.error || "not submitted"}{user ? "" : " (saved on this device)"}</p>;
}

/** Level-complete and game-over overlay. */
export default function ResultOverlay({ kind, result, user, onRetry, onNext, onMenu, nextLevelId }) {
  const s = result?.summary;
  if (!s) return null;
  const rewards = result.rewards;
  const complete = kind === "complete";
  const endless = s.mode === "endless";
  const title = complete ? "LEVEL CLEAR!" : endless ? "CAUGHT BY THE SURGE" : "GAME OVER";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-void/80 p-3"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <motion.div
        initial={{ scale: 0.8, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className={`arcade-panel pixel-border w-full max-w-md p-5 ${complete ? "pixel-border-green" : "pixel-border-red"}`}
      >
        <h2 className={`text-center font-display text-base sm:text-lg ${complete ? "neon-green" : "neon-red"}`}>{title}</h2>

        {complete && (
          <div className="mt-4 flex justify-center gap-3" aria-label={`${s.stars} of 3 stars`}>
            {[1, 2, 3].map((i) => (
              <motion.span key={i} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.2 + i * 0.18 }}>
                <Star size={40} className={i <= s.stars ? "text-neon-yellow" : "text-line"} fill="currentColor" />
              </motion.span>
            ))}
          </div>
        )}

        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-1 font-arcade text-xl">
          <dt className="text-muted">SCORE</dt>
          <dd className="text-right text-neon-green">{formatNumber(s.score)}</dd>
          {endless ? (
            <>
              <dt className="text-muted">DEPTH</dt>
              <dd className="text-right">{s.rows}</dd>
            </>
          ) : (
            <>
              <dt className="text-muted">COINS</dt>
              <dd className="text-right">{s.coins}/{s.coinsTotal}</dd>
            </>
          )}
          <dt className="text-muted">ORBS</dt>
          <dd className="text-right">{s.orbs}</dd>
          <dt className="text-muted">TIME</dt>
          <dd className="text-right">{formatTime(s.timeMs)}{complete && <span className="text-muted"> / par {formatTime(s.parTimeMs)}</span>}</dd>
          {!endless && complete && (
            <>
              <dt className="text-muted">NO-DEATH BONUS</dt>
              <dd className="text-right">{s.breakdown?.noDeath ? `+${s.breakdown.noDeath}` : "—"}</dd>
              <dt className="text-muted">TIME BONUS</dt>
              <dd className="text-right">{s.breakdown?.timeBonus ? `+${s.breakdown.timeBonus}` : "—"}</dd>
            </>
          )}
        </dl>

        {rewards && (
          <div className="mt-4 border-t-2 border-line pt-3 font-arcade text-lg">
            <p className="text-neon-cyan">+{rewards.xp} XP · +{rewards.coins} COINS</p>
            {rewards.newBest && <p className="text-neon-yellow">NEW PERSONAL BEST!</p>}
            {rewards.daily && <p className="text-neon-purple">DAILY CHALLENGE DONE · STREAK {rewards.daily.streak}</p>}
            {rewards.achievements?.map((a) => (
              <p key={a} className="text-neon-yellow">
                <Trophy size={14} className="mr-1 inline" />
                {ACHIEVEMENT_BY_ID[a]?.name}
              </p>
            ))}
            {rewards.masks?.map((m) => (
              <p key={m} className="text-neon-green">MASK UNLOCKED: {MASK_BY_ID[m]?.name}</p>
            ))}
          </div>
        )}

        <div className="mt-3">
          <SubmitStatus result={result} user={user} />
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {complete && nextLevelId && (
            <PixelButton variant="green" onClick={onNext} autoFocus>
              <ArrowRight size={14} /> Next
            </PixelButton>
          )}
          <PixelButton variant={complete ? "cyan" : "yellow"} onClick={onRetry} autoFocus={!complete || !nextLevelId}>
            <RotateCcw size={14} /> Retry
          </PixelButton>
          <PixelButton variant="ghost" onClick={onMenu}>
            {endless ? <Home size={14} /> : <List size={14} />} Menu
          </PixelButton>
        </div>
      </motion.div>
    </motion.div>
  );
}
