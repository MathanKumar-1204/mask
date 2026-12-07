"use client";

import { useEffect, useRef } from "react";

function cssVar(name, fallback) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/**
 * Mounts exactly one Phaser game for the lifetime of this component.
 * Phaser is loaded lazily on the client; React re-renders never recreate it,
 * and the instance (plus all listeners) is destroyed on unmount.
 */
export default function GameCanvas({ onReady, options, className = "", style }) {
  const hostRef = useRef(null);
  const onReadyRef = useRef(onReady);
  const optionsRef = useRef(options);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    let cancelled = false;
    let instance = null;
    let resizeObs = null;
    (async () => {
      const display = cssVar("--font-press-start", "monospace");
      const body = cssVar("--font-vt323", "monospace");
      try {
        await Promise.all([document.fonts?.load(`8px ${display}`), document.fonts?.load(`16px ${body}`)]);
      } catch {
        /* fonts are optional */
      }
      const { createGame } = await import("@/game/createGame");
      if (cancelled || !hostRef.current) return;
      instance = createGame(hostRef.current, { ...optionsRef.current, fonts: { display, body } });
      const created = instance;
      // Phaser only refits on window resize; the host also changes size on
      // rotation, D-pad toggles and HUD changes, so watch it directly.
      if (typeof ResizeObserver !== "undefined") {
        resizeObs = new ResizeObserver(([entry]) => {
          const { width, height } = entry.contentRect;
          created.resize(width, height);
        });
        resizeObs.observe(hostRef.current);
      }
      // Debug handle for QA in development builds only.
      if (process.env.NODE_ENV !== "production") window.__templeRush = created;
      // Only hand the instance to React once textures exist and scenes can start.
      const off = created.bus.on("game:ready", () => {
        off();
        if (!cancelled) onReadyRef.current?.(created);
      });
    })();
    return () => {
      cancelled = true;
      resizeObs?.disconnect();
      instance?.destroy();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className={`game-canvas-host no-touch-scroll overflow-hidden bg-void ${className}`}
      style={style}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
}
