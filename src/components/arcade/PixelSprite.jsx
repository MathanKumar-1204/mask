"use client";

import { useEffect, useRef } from "react";
import {
  drawPlayer, drawGuardian, drawBat, drawShade, drawSaw, drawCoin, drawOrb, drawGem,
  drawPowerup, drawSpikes, drawPortal, drawDoor, drawSwitch, drawFlag, drawCrusher,
  drawLaserEmitter, drawLaserBeam, drawWall, drawFloor, THEMES,
} from "@/game/art/sprites";
import { getMask } from "@/game/config/masks";

const FRAMES = { coin: 4, orb: 2, bat: 2, shade: 3, saw: 2, guardian: 2, portal: 4, spikes: 3 };

function draw(ctx, name, frame, opts) {
  switch (name) {
    case "player": return drawPlayer(ctx, opts.view || "front", getMask(opts.mask));
    case "guardian": return drawGuardian(ctx, frame);
    case "bat": return drawBat(ctx, frame);
    case "shade": return drawShade(ctx, frame);
    case "saw": return drawSaw(ctx, frame);
    case "coin": return drawCoin(ctx, frame);
    case "orb": return drawOrb(ctx, frame);
    case "gem": return drawGem(ctx);
    case "portal": return drawPortal(ctx, frame);
    case "spikes": return drawSpikes(ctx, opts.state || ["down", "warn", "up"][frame]);
    case "door": return drawDoor(ctx);
    case "switch": return drawSwitch(ctx, !!opts.on);
    case "flag": return drawFlag(ctx, !!opts.on);
    case "crusher": return drawCrusher(ctx, !!opts.warn);
    case "laser": return drawLaserEmitter(ctx);
    case "beam": return drawLaserBeam(ctx, !!opts.warn);
    case "wall": return drawWall(ctx, THEMES[opts.theme || 1], opts.mask ?? 15);
    case "floor": return drawFloor(ctx, THEMES[opts.theme || 1], 0);
    default: return drawPowerup(ctx, name);
  }
}

/**
 * Renders the game's own procedural pixel art on a canvas, so the website
 * and the game share the exact same sprites.
 */
export default function PixelSprite({ name, scale = 3, animate = false, fps = 6, className = "", title, ...opts }) {
  const ref = useRef(null);
  const optsKey = JSON.stringify(opts);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const o = JSON.parse(optsKey);
    let frame = 0;
    const render = () => {
      ctx.clearRect(0, 0, 16, 16);
      draw(ctx, name, frame, o);
    };
    render();
    const total = FRAMES[name] || 1;
    if (!animate || total < 2) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = setInterval(() => {
      frame = (frame + 1) % total;
      render();
    }, 1000 / fps);
    return () => clearInterval(id);
  }, [name, animate, fps, optsKey]);

  return (
    <canvas
      ref={ref}
      width={16}
      height={16}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={`pixelated inline-block ${className}`}
      style={{ width: 16 * scale, height: 16 * scale }}
    />
  );
}
