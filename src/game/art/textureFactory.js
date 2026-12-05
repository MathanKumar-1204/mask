import {
  createCanvas,
  drawPlayer,
  drawGuardian,
  drawBat,
  drawShade,
  drawSaw,
  drawCoin,
  drawOrb,
  drawGem,
  drawPowerup,
  drawSpikes,
  drawPortal,
  drawDoor,
  drawSwitch,
  drawFlag,
  drawCrusher,
  drawCrusherFloor,
  drawLaserEmitter,
  drawLaserBeam,
  drawShieldBubble,
  drawWall,
  drawFloor,
  THEMES,
} from "./sprites.js";
import { getMask } from "../config/masks.js";

function addCanvasTexture(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const c = createCanvas(w, h);
  draw(c.getContext("2d"));
  scene.textures.addCanvas(key, c);
}

/** Build a horizontal strip texture with numbered frames. */
function addStrip(scene, key, count, draw, size = 16) {
  if (scene.textures.exists(key)) return;
  const c = createCanvas(size * count, size);
  const ctx = c.getContext("2d");
  for (let i = 0; i < count; i++) draw(ctx, i, i * size, 0);
  const tex = scene.textures.addCanvas(key, c);
  for (let i = 0; i < count; i++) tex.add(i, 0, i * size, 0, size, size);
}

/**
 * Tileset per theme: frames 0-15 = wall variants by open-neighbour mask,
 * 16-17 = floor variants. Used by the Tilemap (classic) and Blitter (endless).
 */
function addTileset(scene, themeKey) {
  const key = `tiles_${themeKey}`;
  if (scene.textures.exists(key)) return key;
  const theme = THEMES[themeKey];
  const c = createCanvas(16 * 18, 16);
  const ctx = c.getContext("2d");
  for (let m = 0; m < 16; m++) drawWall(ctx, theme, m, m * 16, 0);
  drawFloor(ctx, theme, 0, 16 * 16, 0);
  drawFloor(ctx, theme, 1, 17 * 16, 0);
  const tex = scene.textures.addCanvas(key, c);
  for (let i = 0; i < 18; i++) tex.add(i, 0, i * 16, 0, 16, 16);
  return key;
}

export function generateCommonTextures(scene) {
  for (const k of [1, 2, 3, "endless"]) addTileset(scene, k);

  addStrip(scene, "coin", 4, (ctx, i, ox, oy) => drawCoin(ctx, i, ox, oy));
  addStrip(scene, "orb", 2, (ctx, i, ox, oy) => drawOrb(ctx, i, ox, oy));
  addStrip(scene, "bat", 2, (ctx, i, ox, oy) => drawBat(ctx, i, ox, oy));
  addStrip(scene, "shade", 3, (ctx, i, ox, oy) => drawShade(ctx, i, ox, oy));
  addStrip(scene, "saw", 2, (ctx, i, ox, oy) => drawSaw(ctx, i, ox, oy));
  addStrip(scene, "guardian", 2, (ctx, i, ox, oy) => drawGuardian(ctx, i, ox, oy));
  addStrip(scene, "portal", 4, (ctx, i, ox, oy) => drawPortal(ctx, i, ox, oy));
  addStrip(scene, "spikes", 3, (ctx, i, ox, oy) => drawSpikes(ctx, ["down", "warn", "up"][i], ox, oy));
  addStrip(scene, "switch", 2, (ctx, i, ox, oy) => drawSwitch(ctx, i === 1, ox, oy));
  addStrip(scene, "flag", 2, (ctx, i, ox, oy) => drawFlag(ctx, i === 1, ox, oy));
  addStrip(scene, "crusher", 2, (ctx, i, ox, oy) => drawCrusher(ctx, i === 1, ox, oy));
  addStrip(scene, "laserbeam", 2, (ctx, i, ox, oy) => drawLaserBeam(ctx, i === 1, ox, oy));

  addCanvasTexture(scene, "gem", 16, 16, (ctx) => drawGem(ctx));
  addCanvasTexture(scene, "door", 16, 16, (ctx) => drawDoor(ctx));
  addCanvasTexture(scene, "crusher_floor", 16, 16, (ctx) => drawCrusherFloor(ctx));
  addCanvasTexture(scene, "laser_emitter", 16, 16, (ctx) => drawLaserEmitter(ctx));
  addCanvasTexture(scene, "shield_bubble", 24, 24, (ctx) => drawShieldBubble(ctx));
  for (const t of ["speed", "shield", "magnet", "slow", "life"]) {
    addCanvasTexture(scene, `pu_${t}`, 16, 16, (ctx) => drawPowerup(ctx, t));
  }

  addCanvasTexture(scene, "px", 2, 2, (ctx) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 2, 2);
  });
  addCanvasTexture(scene, "spark", 3, 3, (ctx) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(1, 0, 1, 3);
    ctx.fillRect(0, 1, 3, 1);
  });
  addCanvasTexture(scene, "ring", 32, 32, (ctx) => {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Darkness overlay for the Shadow Sanctum: opaque with a soft hole.
  addCanvasTexture(scene, "darkness", 960, 720, (ctx) => {
    const g = ctx.createRadialGradient(480, 360, 28, 480, 360, 110);
    g.addColorStop(0, "rgba(4,3,8,0)");
    g.addColorStop(0.55, "rgba(4,3,8,0.55)");
    g.addColorStop(1, "rgba(4,3,8,0.94)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 720);
  });

  // Rising void for Endless Escape.
  addCanvasTexture(scene, "void", 32, 16, (ctx) => {
    ctx.fillStyle = "#2b0612";
    ctx.fillRect(0, 0, 32, 16);
    for (let x = 0; x < 32; x++) {
      const h = Math.round(3 + Math.sin((x / 32) * Math.PI * 4) * 2);
      ctx.fillStyle = "#FF3B5C";
      ctx.fillRect(x, 0, 1, h);
      ctx.fillStyle = "#FF8C42";
      ctx.fillRect(x, 0, 1, Math.max(1, h - 2));
    }
    ctx.fillStyle = "#5a0b20";
    for (let i = 0; i < 6; i++) ctx.fillRect((i * 11) % 32, 8 + (i % 3) * 2, 2, 1);
  });

  const anims = scene.anims;
  const mk = (key, tex, frames, rate, repeat = -1) => {
    if (!anims.exists(key)) anims.create({ key, frames: anims.generateFrameNumbers(tex, { frames }), frameRate: rate, repeat });
  };
  mk("coin-spin", "coin", [0, 1, 2, 3], 8);
  mk("orb-pulse", "orb", [0, 1], 4);
  mk("bat-fly", "bat", [0, 1], 8);
  mk("shade-float", "shade", [0, 1, 2], 6);
  mk("saw-spin", "saw", [0, 1], 14);
  mk("portal-spin", "portal", [0, 1, 2, 3], 8);
}

/** Player textures depend on the equipped mask. */
export function generatePlayerTextures(scene, maskId) {
  const mask = getMask(maskId);
  const keys = {};
  for (const view of ["front", "side", "back"]) {
    const key = `player_${mask.id}_${view}`;
    addCanvasTexture(scene, key, 16, 16, (ctx) => drawPlayer(ctx, view, mask));
    keys[view] = key;
  }
  return { keys, mask };
}
