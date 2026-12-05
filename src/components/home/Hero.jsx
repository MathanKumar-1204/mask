"use client";

import { motion } from "framer-motion";
import { Play, BookOpen } from "lucide-react";
import PixelButton from "@/components/arcade/PixelButton";
import HeroArt from "./HeroArt";
import { useApp } from "@/components/providers/AppProvider";
import { useLeaderboard } from "@/hooks/useLeaderboard";

const TITLE = ["TEMPLE", "RUSH"];

export default function Hero() {
  const { progress, online, user } = useApp();
  const { entries } = useLeaderboard("endless", "global", 1);
  const hi = entries?.[0];

  return (
    <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 lg:grid-cols-2 lg:pt-20">
      <div>
        <p className="font-arcade text-2xl uppercase tracking-[0.3em] text-neon-cyan">
          Insert coin<span className="blink">_</span>
        </p>
        <h1 className="mt-4 font-display leading-none" aria-label="Temple Rush">
          {TITLE.map((word, wi) => (
            <span key={word} className={`block text-5xl sm:text-6xl xl:text-7xl ${wi === 0 ? "neon-yellow" : "neon-orange"}`}>
              {word.split("").map((ch, i) => (
                <motion.span
                  key={i}
                  className="inline-block"
                  initial={{ y: -40, opacity: 0 }}
                  animate={{ y: [0, -6, 0], opacity: 1 }}
                  transition={{
                    opacity: { delay: (wi * 6 + i) * 0.05 },
                    y: { delay: 1 + (wi * 6 + i) * 0.08, duration: 0.6, repeat: Infinity, repeatDelay: 4 },
                  }}
                  aria-hidden
                >
                  {ch}
                </motion.span>
              ))}
            </span>
          ))}
        </h1>
        <p className="mt-8 max-w-xl font-arcade text-2xl leading-7 text-ink/90">
          Strap on the glowing mask and dive into cursed temple mazes. Every move sends you sliding until you hit a wall — grab the
          gold, dodge spikes, lasers and hunters, and find the exit. Easy to learn. Brutal to master.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-5">
          <PixelButton href="/game" size="lg">
            <Play size={18} /> Play now
          </PixelButton>
          <PixelButton href="/how-to-play" variant="cyan">
            <BookOpen size={14} /> How to play
          </PixelButton>
        </div>
        <div className="mt-10 grid max-w-xl grid-cols-3 gap-2 font-display text-[8px] uppercase">
          <Status label="Player 1" value={user ? user.username : "Guest"} color="text-neon-green" dot="bg-neon-green" />
          <Status
            label="Server"
            value={online === null ? "…" : online ? "Online" : "Offline"}
            color={online ? "text-neon-cyan" : "text-muted"}
            dot={online ? "bg-neon-cyan" : "bg-muted"}
          />
          <Status
            label="Hi-score"
            value={hi ? `${hi.score}` : String(progress.stats.endlessBestScore || 0)}
            color="text-neon-yellow"
            dot="bg-neon-yellow"
            sub={hi ? hi.name : "Your best"}
          />
        </div>
      </div>
      <HeroArt mask={progress.equippedMask} />
    </section>
  );
}

function Status({ label, value, color, dot, sub }) {
  return (
    <div className="border-2 border-line bg-deep/80 p-3">
      <p className="flex items-center gap-2 text-muted">
        <span className={`h-2 w-2 ${dot} blink`} />
        {label}
      </p>
      <p className={`mt-2 truncate text-[10px] ${color}`}>{value}</p>
      {sub && <p className="mt-1 truncate font-arcade text-base normal-case text-muted">{sub}</p>}
    </div>
  );
}
