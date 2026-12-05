"use client";

import { useEffect, useRef, useState } from "react";
import { MousePointerClick } from "lucide-react";
import GameCanvas from "@/components/game-ui/GameCanvas";
import { useHud } from "@/hooks/useHud";

/**
 * A real, playable Phaser demo (not a screenshot). It only captures the
 * keyboard after the visitor clicks into it, so the page still scrolls.
 */
export default function DemoGame({ levelId = "demo", className = "" }) {
  const [inst, setInst] = useState(null);
  const [focused, setFocused] = useState(false);
  const wrap = useRef(null);
  const hud = useHud(inst?.hud);

  useEffect(() => {
    if (!inst) return;
    inst.bus.emit("cmd:focus", focused);
    if (!focused) return;
    const onDown = (e) => {
      if (!wrap.current?.contains(e.target)) setFocused(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setFocused(false);
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [inst, focused]);

  return (
    <div ref={wrap} className={`relative ${className}`}>
      <div className="relative w-full" style={{ aspectRatio: "4 / 3" }} onPointerDown={() => setFocused(true)}>
        <GameCanvas onReady={setInst} options={{ autoStart: { mode: "classic", levelId, demo: true, maskId: "explorer" } }} className="absolute inset-0" />
        {!focused && (
          <button
            type="button"
            onClick={() => setFocused(true)}
            className="absolute inset-0 flex flex-col items-center justify-end gap-2 bg-gradient-to-t from-void/90 via-transparent to-transparent pb-6 font-display text-[10px] text-neon-yellow"
            aria-label="Click to play the demo"
          >
            <MousePointerClick size={20} className="blink" />
            CLICK TO PLAY · ARROWS / WASD / SWIPE
          </button>
        )}
      </div>
      <div className="flex items-center justify-between bg-deep px-3 py-2 font-arcade text-lg">
        <span className="text-neon-yellow">COINS {hud.coins ?? 0}/{hud.coinsTotal ?? 0}</span>
        <span className={focused ? "text-neon-green" : "text-muted"}>{focused ? "● CONTROLS ACTIVE (ESC TO RELEASE)" : "○ IDLE"}</span>
      </div>
    </div>
  );
}
