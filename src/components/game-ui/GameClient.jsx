"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Pause, Play, RotateCcw, Maximize, Minimize, Gamepad2, Home } from "lucide-react";
import GameCanvas from "./GameCanvas";
import GameHUD from "./GameHUD";
import TouchControls from "./TouchControls";
import ResultOverlay from "./ResultOverlay";
import ModeSelect from "./ModeSelect";
import AudioSettings from "./AudioSettings";
import PixelButton from "@/components/arcade/PixelButton";
import AudioToggle from "@/components/arcade/AudioToggle";
import { useApp } from "@/components/providers/AppProvider";
import { useHud } from "@/hooks/useHud";
import { LEVEL_ORDER } from "@/game/levels/index";
import { LevelManager } from "@/game/systems/LevelManager";

const DPAD_KEY = "tr_dpad_v1";

/**
 * Game page orchestrator. React owns menus, HUD and overlays; Phaser owns the
 * gameplay. They talk only through the instance's event bus and HUD store.
 */
export default function GameClient() {
  const router = useRouter();
  const params = useSearchParams();
  const { progress, user, startRun, finishRun } = useApp();
  const [inst, setInst] = useState(null);
  const [phase, setPhase] = useState("boot"); // boot | select | loading | playing | paused | complete | over
  const [run, setRun] = useState(null); // { mode, levelId }
  const [result, setResult] = useState(null);
  const [dpad, setDpad] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const stageRef = useRef(null);
  const tokenRef = useRef(null);
  const latest = useRef({});
  const hud = useHud(inst?.hud);

  // Keep the latest values for bus callbacks without re-subscribing them.
  useEffect(() => {
    latest.current = { progress, phase, run, finishRun, startRun };
  });

  useEffect(() => {
    const saved = window.localStorage.getItem(DPAD_KEY);
    setDpad(saved ? saved === "1" : window.matchMedia("(pointer: coarse)").matches);
    const onFs = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const begin = useCallback(
    async (mode, levelId) => {
      if (!inst) return;
      const { progress: p } = latest.current;
      if (mode === "classic" && !p.unlockedLevels.includes(levelId)) {
        setPhase("select");
        return;
      }
      setPhase("loading");
      setResult(null);
      setRun({ mode, levelId: levelId || null });
      const url = mode === "endless" ? "/game?mode=endless" : `/game?mode=classic&level=${levelId}`;
      window.history.replaceState(null, "", url);
      tokenRef.current = await latest.current.startRun(mode, levelId);
      inst.bus.emit("cmd:start", { mode, levelId, maskId: p.equippedMask });
      setPhase("playing");
      stageRef.current?.querySelector("canvas")?.focus?.();
    },
    [inst],
  );

  const pause = useCallback(() => {
    if (latest.current.phase !== "playing" || !inst) return;
    inst.bus.emit("cmd:pause");
    setPhase("paused");
  }, [inst]);

  const resume = useCallback(() => {
    if (latest.current.phase !== "paused" || !inst) return;
    inst.bus.emit("cmd:resume");
    setPhase("playing");
  }, [inst]);

  const restart = useCallback(() => {
    const r = latest.current.run;
    if (r) begin(r.mode, r.levelId);
  }, [begin]);

  const toMenu = useCallback(() => {
    inst?.bus.emit("cmd:menu");
    setResult(null);
    setRun(null);
    setPhase("select");
    window.history.replaceState(null, "", "/game");
  }, [inst]);

  // Bridge: listen to game events once per instance.
  useEffect(() => {
    if (!inst) return;
    const finish = (kind) => async (summary) => {
      setPhase(kind);
      setResult({ summary, pending: true });
      const token = tokenRef.current;
      tokenRef.current = null;
      const r = await latest.current.finishRun(summary, token);
      setResult({ summary, ...r, pending: false });
    };
    const offs = [
      inst.bus.on("run:complete", finish("complete")),
      inst.bus.on("run:over", finish("over")),
      inst.bus.on("game:requestPause", () => (latest.current.phase === "paused" ? resume() : pause())),
      inst.bus.on("game:hidden", () => pause()),
      inst.bus.on("game:requestRestart", () => {
        if (["playing", "paused", "complete", "over"].includes(latest.current.phase)) restart();
      }),
    ];
    return () => offs.forEach((off) => off());
  }, [inst, pause, resume, restart]);

  // Auto-start from URL (?mode=endless or ?mode=classic&level=1-2) once the engine is ready.
  const startedFromUrl = useRef(false);
  useEffect(() => {
    if (!inst || startedFromUrl.current) return;
    startedFromUrl.current = true;
    const mode = params.get("mode");
    const level = params.get("level");
    if (mode === "endless") begin("endless");
    else if (mode === "classic" && LEVEL_ORDER.includes(level)) begin("classic", level);
    else setPhase("select");
  }, [inst, params, begin]);

  useEffect(() => {
    const onKey = (e) => {
      // The paused Phaser scene stops reading keys, so React handles un-pausing.
      if (latest.current.phase === "paused" && ["Enter", "Escape", "p", "P"].includes(e.key)) resume();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [resume]);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stageRef.current?.requestFullscreen({ navigationUI: "hide" });
    } catch {
      /* not supported (e.g. iOS Safari) */
    }
  };

  const toggleDpad = () => {
    setDpad((d) => {
      window.localStorage.setItem(DPAD_KEY, d ? "0" : "1");
      return !d;
    });
  };

  const nextLevelId = run?.mode === "classic" ? LevelManager.next(run.levelId) : null;
  const nextUnlocked = nextLevelId && progress.unlockedLevels.includes(nextLevelId);
  const inRun = ["playing", "paused", "loading"].includes(phase);
  const showDpad = dpad && inRun;

  return (
    <div
      ref={stageRef}
      data-dpad={showDpad}
      data-fullscreen={fullscreen}
      className={`game-root mx-auto flex w-full flex-col gap-2 ${fullscreen ? "h-dvh max-w-none justify-center bg-void p-2" : "max-w-none px-2 pt-2 sm:px-4 sm:pt-3 phone-landscape:gap-1 phone-landscape:pt-1"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-2">
          {phase === "paused" ? (
            <PixelButton size="sm" variant="green" onClick={resume} aria-label="Resume">
              <Play size={12} /> <span className="hidden sm:inline phone-landscape:hidden">Resume</span>
            </PixelButton>
          ) : (
            <PixelButton size="sm" variant="cyan" onClick={pause} disabled={phase !== "playing"} aria-label="Pause">
              <Pause size={12} /> <span className="hidden sm:inline phone-landscape:hidden">Pause</span>
            </PixelButton>
          )}
          <PixelButton size="sm" variant="orange" onClick={restart} disabled={!run || phase === "loading"} aria-label="Restart">
            <RotateCcw size={12} /> <span className="hidden sm:inline phone-landscape:hidden">Restart</span>
          </PixelButton>
          <PixelButton size="sm" variant="ghost" onClick={toMenu} disabled={phase === "select" || phase === "boot"} aria-label="Menu">
            <Home size={12} /> <span className="hidden sm:inline phone-landscape:hidden">Menu</span>
          </PixelButton>
        </div>
        <div className="flex items-center gap-2">
          <AudioToggle labelClassName="hidden sm:inline phone-landscape:hidden" />
          <button type="button" onClick={toggleDpad} className={`border-2 px-2 py-1.5 font-display text-[9px] ${dpad ? "border-neon-cyan text-neon-cyan" : "border-line text-muted"}`} aria-pressed={dpad} aria-label="On-screen D-pad">
            <Gamepad2 size={14} className="inline sm:mr-1" /><span className="hidden sm:inline phone-landscape:hidden">D-PAD</span>
          </button>
          <button type="button" onClick={toggleFullscreen} className="border-2 border-line px-2 py-1.5 text-ink hover:border-neon-cyan" aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}>
            {fullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
          </button>
        </div>
      </div>

      <GameHUD store={inst?.hud} />

      <div className="game-stage pixel-border pixel-border-cyan relative mx-auto bg-void">
        <GameCanvas onReady={setInst} options={{ maskId: progress.equippedMask }} className="absolute inset-0" />

        {phase === "boot" && (
          <div className="absolute inset-0 flex items-center justify-center font-display text-xs text-neon-cyan">
            LOADING<span className="blink">_</span>
          </div>
        )}
        {phase === "select" && <ModeSelect progress={progress} onStart={begin} />}
        {phase === "paused" && (
          <div className="game-overlay flex overflow-y-auto bg-void/85 p-3" role="dialog" aria-modal="true" aria-label="Paused">
            <div className="arcade-panel pixel-border pixel-border-cyan m-auto w-full max-w-xs p-5">
              <p className="text-center font-display text-base neon-cyan">PAUSED</p>
              <div className="mt-5">
                <AudioSettings />
              </div>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <PixelButton variant="green" onClick={resume} autoFocus>
                  <Play size={14} /> Resume
                </PixelButton>
                <PixelButton variant="orange" onClick={restart}>
                  <RotateCcw size={14} />
                </PixelButton>
                <PixelButton variant="ghost" onClick={toMenu}>
                  <Home size={14} />
                </PixelButton>
              </div>
            </div>
          </div>
        )}
        {(phase === "complete" || phase === "over") && (
          <ResultOverlay
            kind={phase}
            result={result}
            user={user}
            onRetry={restart}
            onNext={() => (nextUnlocked ? begin("classic", nextLevelId) : router.push("/levels"))}
            onMenu={run?.mode === "classic" ? () => router.push("/levels") : toMenu}
            nextLevelId={nextLevelId}
          />
        )}
      </div>

      {inRun && hud.hint && phase === "playing" && !dpad && (
        <p className="text-center font-arcade text-lg text-muted">TIP: {hud.hint}</p>
      )}

      {showDpad && (
        <TouchControls
          orbs={hud.orbs ?? 0}
          onDir={(d) => inst?.bus.emit("cmd:dir", d)}
          onAbility={() => inst?.bus.emit("cmd:ability")}
        />
      )}

      {!fullscreen && !dpad && (
        <p className="hidden text-center font-arcade text-lg text-muted sm:block">
          ARROWS / WASD MOVE · SPACE PULSE (2 ORBS) · P PAUSE · R RESTART · SWIPE ON TOUCH SCREENS
        </p>
      )}
    </div>
  );
}
