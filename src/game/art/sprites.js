/**
 * Original pixel art for TEMPLE RUSH, drawn procedurally onto canvases.
 * Used by Phaser (as textures) and by React (PixelSprite) so the website and
 * the game share exactly the same art. No external image files are required.
 */

export const TILE_PX = 16;

export function createCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export function painter(ctx, ox = 0, oy = 0) {
  const px = (x, y, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  };
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(ox + x, oy + y, w, h);
  };
  const circle = (cx, cy, r, c) => {
    ctx.fillStyle = c;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  };
  const ring = (cx, cy, r, w, c) => {
    ctx.fillStyle = c;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= r && d > r - w) ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  };
  return { px, rect, circle, ring };
}

export function drawRows(ctx, rows, palette, ox = 0, oy = 0) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const c = palette[row[x]];
      if (c) {
        ctx.fillStyle = c;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
}

/* ------------------------------------------------------------------ player */

const PLAYER_FRONT = [
  "................",
  "........f.......",
  ".......ff.......",
  ".....kkkkkk.....",
  "....kmmmmmmk....",
  "...kmmmmmmmmk...",
  "...kmggmmggmk...",
  "...kmgwmmgwmk...",
  "...kmmmddmmmk...",
  "...kdmkkkkmdk...",
  "....kdmmmmdk....",
  "....kkbbbbkk....",
  "...kbbbBBbbbk...",
  "...ksbbbbbbsk...",
  "....kBBkkBBk....",
  "....kkk..kkk....",
];

const PLAYER_SIDE = [
  "................",
  "......f.........",
  "......ff........",
  ".....kkkkkk.....",
  "....kmmmmmmk....",
  "...kmmmmmmmmk...",
  "...kdmmmmmggk...",
  "...kdmmmmmgwk...",
  "...kdmmmmmmmk...",
  "...kddmmmkkkk...",
  "....kddmmmk.....",
  "....kkbbbbk.....",
  "...kbbbbbbsk....",
  "...kBbbbbbbk....",
  "....kBBkBBk.....",
  "....kkk.kkk.....",
];

const PLAYER_BACK = [
  "................",
  "........f.......",
  ".......ff.......",
  ".....kkkkkk.....",
  "....kmmmmmmk....",
  "...kmmddddmmk...",
  "...kmdmmmmdmk...",
  "...kmmmmmmmmk...",
  "...kdmmmmmmdk...",
  "...kddmmmmddk...",
  "....kddddddk....",
  "....kkbbbbkk....",
  "...kbbbbbbbbk...",
  "...kBbbbbbbBk...",
  "....kBBkkBBk....",
  "....kkk..kkk....",
];

export function playerPalette(mask) {
  return {
    k: "#140b07",
    m: mask.colors.main,
    d: mask.colors.dark,
    g: mask.colors.glow,
    w: "#FFFFFF",
    f: mask.colors.plume,
    b: "#7a5230",
    B: "#4a3018",
    s: "#d49a6a",
  };
}

export function drawPlayer(ctx, view, mask, ox = 0, oy = 0) {
  const rows = view === "side" ? PLAYER_SIDE : view === "back" ? PLAYER_BACK : PLAYER_FRONT;
  drawRows(ctx, rows, playerPalette(mask), ox, oy);
}

/* ------------------------------------------------------------- guardian */

const GUARDIAN = [
  "....kkkkkkkk....",
  "...kSSSSSSSSk...",
  "..kSssssssssSk..",
  ".kSsrsssssrssSk.",
  ".kssssssssssssk.",
  ".ksdEEdssdEEdsk.",
  ".ksdeEdssdEedsk.",
  ".kssddssssddssk.",
  ".ksssssrrsssssk.",
  ".kdskkkkkkkksdk.",
  ".kdskEeEeEeksdk.",
  ".kdskkkkkkkksdk.",
  "..kddssssssddk..",
  "...kddddddddk...",
  "....kkkkkkkk....",
  "................",
];

export function drawGuardian(ctx, frame = 0, ox = 0, oy = 0) {
  const hot = frame === 1;
  drawRows(
    ctx,
    GUARDIAN,
    {
      k: "#0b0710",
      s: "#4b4560",
      S: "#6e6890",
      d: "#2a2538",
      e: hot ? "#FFFFFF" : "#FF8C42",
      E: hot ? "#FF3B5C" : "#F9E547",
      r: hot ? "#FF3B5C" : "#A855F7",
    },
    ox,
    oy,
  );
}

/* --------------------------------------------------------------- enemies */

export function drawBat(ctx, frame, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  const body = "#A855F7";
  const dark = "#5b1f99";
  const k = "#12061f";
  p.circle(8, 8.5, 4, k);
  p.circle(8, 8.5, 3.2, body);
  p.rect(5, 10, 6, 1, dark);
  // eyes
  p.rect(6, 7, 1, 2, "#F9E547");
  p.rect(9, 7, 1, 2, "#F9E547");
  // ears
  p.px(5, 4, k);
  p.px(10, 4, k);
  p.px(5, 5, body);
  p.px(10, 5, body);
  // wings
  const up = frame === 0;
  for (let i = 0; i < 4; i++) {
    const wy = up ? 5 + i : 8 + Math.floor(i / 2);
    p.rect(1 + i, wy, 1, up ? 4 - i : 3, i === 0 ? k : dark);
    p.rect(14 - i, wy, 1, up ? 4 - i : 3, i === 0 ? k : dark);
  }
  p.px(7, 11, "#FFFFFF");
  p.px(8, 11, "#FFFFFF");
}

export function drawShade(ctx, frame, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  const k = "#1a0208";
  const body = "#FF3B5C";
  const dark = "#8f1430";
  p.circle(8, 7, 5.5, k);
  p.rect(2, 7, 12, 6, k);
  p.circle(8, 7, 4.6, body);
  p.rect(3, 7, 10, 5, body);
  p.rect(3, 10, 10, 2, dark);
  // wavy hem
  for (let x = 2; x < 14; x++) {
    const on = (x + frame) % 3 === 0;
    p.px(x, on ? 13 : 12, on ? k : dark);
  }
  p.rect(5, 6, 2, 2, "#FFFFFF");
  p.rect(9, 6, 2, 2, "#FFFFFF");
  p.px(6, 7, "#12020a");
  p.px(10, 7, "#12020a");
}

export function drawSaw(ctx, frame, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  const teeth = "#E5F9FF";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (frame ? Math.PI / 8 : 0);
    const tx = 8 + Math.cos(a) * 6.4;
    const ty = 8 + Math.sin(a) * 6.4;
    p.rect(Math.round(tx - 0.5), Math.round(ty - 0.5), 1, 1, teeth);
  }
  p.circle(8, 8, 5.6, "#0b2b3a");
  p.circle(8, 8, 4.8, "#00E5FF");
  p.circle(8, 8, 3.2, "#0E7490");
  p.circle(8, 8, 1.6, "#E5F9FF");
}

/* ---------------------------------------------------------- collectibles */

export function drawCoin(ctx, frame, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  const widths = [5, 3.6, 1.2, 3.6];
  const w = widths[frame % 4];
  ctx.save();
  for (let y = 3; y < 13; y++) {
    for (let x = 2; x < 14; x++) {
      const dx = (x + 0.5 - 8) / w;
      const dy = (y + 0.5 - 8) / 4.6;
      const d = dx * dx + dy * dy;
      if (d <= 1) {
        let c = "#F9E547";
        if (d > 0.62) c = "#B7791F";
        else if (dx < -0.2 && dy < -0.1) c = "#FFF9C4";
        p.px(x, y, c);
      }
    }
  }
  ctx.restore();
  if (w > 2) p.rect(8, 6, 1, 4, "#B7791F");
}

export function drawOrb(ctx, frame, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  p.circle(8, 8, 6, frame ? "#1b4d3a" : "#14382b");
  p.circle(8, 8, 4.6, "#39FF88");
  p.circle(8, 8, 3, "#A7FFD0");
  p.rect(6, 5, 2, 2, "#FFFFFF");
}

export function drawGem(ctx, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  const rows = [
    [5, 6, "#FF3B5C"],
    [4, 8, "#FF3B5C"],
    [3, 10, "#FF6B85"],
    [3, 10, "#FF3B5C"],
    [4, 8, "#D0103A"],
    [5, 6, "#D0103A"],
    [6, 4, "#A00C2E"],
    [7, 2, "#A00C2E"],
  ];
  rows.forEach(([x, w, c], i) => p.rect(x, 4 + i, w, 1, c));
  p.rect(5, 5, 2, 1, "#FFFFFF");
  p.px(6, 6, "#FFFFFF");
}

/* -------------------------------------------------------------- powerups */

const PU_COLORS = { speed: "#FF8C42", shield: "#00E5FF", magnet: "#FF3B5C", slow: "#A855F7", life: "#39FF88" };

export function drawPowerup(ctx, type, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  const c = PU_COLORS[type] || "#FFFFFF";
  // frame
  p.rect(2, 1, 12, 14, "#0b0f18");
  p.rect(1, 2, 14, 12, "#0b0f18");
  p.rect(2, 2, 12, 12, c);
  p.rect(3, 3, 10, 10, "#101522");
  const w = "#F5F5F5";
  switch (type) {
    case "speed":
      [[4, 5], [5, 6], [6, 7], [5, 8], [4, 9]].forEach(([x, y]) => p.rect(x, y, 2, 1, c));
      [[8, 5], [9, 6], [10, 7], [9, 8], [8, 9]].forEach(([x, y]) => p.rect(x, y, 2, 1, w));
      break;
    case "shield":
      p.rect(5, 4, 6, 5, c);
      p.rect(6, 9, 4, 1, c);
      p.rect(7, 10, 2, 1, c);
      p.rect(7, 5, 2, 4, w);
      p.rect(6, 6, 4, 1, w);
      break;
    case "magnet":
      p.rect(4, 4, 2, 6, c);
      p.rect(10, 4, 2, 6, c);
      p.rect(4, 9, 8, 2, c);
      p.rect(4, 4, 2, 2, w);
      p.rect(10, 4, 2, 2, w);
      break;
    case "slow":
      p.rect(5, 4, 6, 1, w);
      p.rect(5, 11, 6, 1, w);
      p.rect(6, 5, 4, 1, c);
      p.rect(7, 6, 2, 1, c);
      p.rect(7, 9, 2, 1, c);
      p.rect(6, 10, 4, 1, c);
      p.px(7, 7, w);
      p.px(8, 8, w);
      break;
    case "life":
      p.rect(4, 5, 3, 3, c);
      p.rect(9, 5, 3, 3, c);
      p.rect(5, 8, 6, 2, c);
      p.rect(6, 10, 4, 1, c);
      p.rect(7, 11, 2, 1, c);
      p.rect(7, 6, 2, 2, c);
      p.px(5, 6, w);
      break;
    default:
      break;
  }
}

/* ----------------------------------------------------------------- traps */

export function drawSpikes(ctx, state = "up", ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  p.rect(1, 13, 14, 2, "#2a2a33");
  if (state === "down") {
    for (let i = 0; i < 4; i++) p.rect(2 + i * 4, 12, 2, 1, "#6b7280");
    return;
  }
  const tip = state === "warn" ? "#FF8C42" : "#F5F5F5";
  const h = state === "warn" ? 4 : 10;
  for (let i = 0; i < 4; i++) {
    const bx = 1 + i * 4;
    for (let y = 0; y < h; y++) {
      const w = Math.max(1, Math.round(((y + 1) / h) * 3));
      p.rect(bx + Math.floor((3 - w) / 2) + 0.5 * 0, 13 - h + y, w, 1, y < 2 ? tip : "#9CA3AF");
    }
  }
}

export function drawPortal(ctx, frame, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  p.circle(8, 8, 7.5, "#062a1a");
  p.ring(8, 8, 7.5, 1.6, "#39FF88");
  p.circle(8, 8, 5, "#0b4d30");
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + frame * (Math.PI / 8);
    p.rect(Math.round(8 + Math.cos(a) * 3.4 - 0.5), Math.round(8 + Math.sin(a) * 3.4 - 0.5), 2, 2, "#A7FFD0");
  }
  p.rect(7, 7, 2, 2, "#FFFFFF");
}

export function drawDoor(ctx, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  p.rect(0, 0, 16, 16, "#2a1a0a");
  p.rect(1, 1, 14, 14, "#7a4a1a");
  for (let x = 2; x < 15; x += 4) p.rect(x, 1, 2, 14, "#B7791F");
  p.rect(1, 7, 14, 2, "#F9E547");
  p.rect(7, 6, 2, 4, "#2a1a0a");
}

export function drawSwitch(ctx, on, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  p.rect(3, 11, 10, 3, "#3a3a44");
  p.rect(4, 12, 8, 1, "#1f1f26");
  const c = on ? "#39FF88" : "#FF3B5C";
  if (on) {
    p.rect(5, 9, 6, 2, c);
  } else {
    p.rect(5, 6, 6, 5, c);
    p.rect(6, 6, 2, 1, "#FFFFFF");
  }
}

export function drawFlag(ctx, on, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  p.rect(4, 2, 1, 12, "#9CA3AF");
  p.rect(3, 13, 5, 2, "#3a3a44");
  const c = on ? "#39FF88" : "#6b7280";
  p.rect(5, 2, 7, 5, c);
  p.rect(5, 3, 8, 3, c);
  if (on) p.rect(7, 3, 3, 2, "#FFFFFF");
}

export function drawCrusher(ctx, warn, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  p.rect(0, 0, 16, 16, "#1f1f26");
  p.rect(1, 1, 14, 14, warn ? "#7f1d1d" : "#4b4b57");
  for (let i = -16; i < 16; i += 6) {
    for (let k = 0; k < 3; k++) {
      for (let y = 1; y < 15; y++) {
        const x = i + y + k;
        if (x > 0 && x < 15) p.px(x, y, warn ? "#FF3B5C" : "#F9E547");
      }
    }
  }
  p.rect(5, 5, 6, 6, "#1f1f26");
  p.rect(6, 6, 4, 4, warn ? "#FF3B5C" : "#9CA3AF");
}

export function drawCrusherFloor(ctx, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  p.rect(0, 0, 16, 1, "#F9E547");
  p.rect(0, 15, 16, 1, "#F9E547");
  p.rect(0, 0, 1, 16, "#F9E547");
  p.rect(15, 0, 1, 16, "#F9E547");
  for (let i = 2; i < 14; i += 4) p.rect(i, 7, 2, 2, "#5a4b12");
}

export function drawLaserEmitter(ctx, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  p.rect(0, 2, 16, 12, "#1f1f26");
  p.rect(1, 3, 14, 10, "#4b4b57");
  p.rect(10, 5, 6, 6, "#FF3B5C");
  p.rect(12, 7, 4, 2, "#FFFFFF");
  p.rect(3, 5, 4, 6, "#2a2a33");
}

export function drawLaserBeam(ctx, warn, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  if (warn) {
    for (let x = 0; x < 16; x += 4) p.rect(x, 8, 2, 1, "#FF8C42");
    return;
  }
  p.rect(0, 5, 16, 6, "rgba(255,59,92,0.45)");
  p.rect(0, 6, 16, 4, "#FF3B5C");
  p.rect(0, 7, 16, 2, "#FFFFFF");
}

export function drawShieldBubble(ctx, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  p.ring(12, 12, 11.5, 1.2, "#00E5FF");
  p.ring(12, 12, 10, 1, "rgba(0,229,255,0.35)");
  p.rect(6, 6, 2, 2, "#FFFFFF");
}

/* ----------------------------------------------------------------- tiles */

export const THEMES = {
  1: { base: "#3d2f27", light: "#5f4a38", dark: "#211813", edge: "#FF8C42", floor: "#120d0a", dot: "#1e1611" },
  2: { base: "#123049", light: "#1e5a7e", dark: "#081726", edge: "#00E5FF", floor: "#060c15", dot: "#0e1d2d" },
  3: { base: "#1f1533", light: "#33235a", dark: "#0d0918", edge: "#A855F7", floor: "#06050b", dot: "#120d1e" },
  endless: { base: "#142a20", light: "#1f4a36", dark: "#0a1711", edge: "#39FF88", floor: "#060c09", dot: "#0e1c15" },
};

/**
 * Draw a wall tile. `mask` bits mark open neighbours: 1=N 2=E 4=S 8=W.
 * Open sides get a neon edge so the maze reads clearly at a glance.
 */
export function drawWall(ctx, theme, mask, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  p.rect(0, 0, 16, 16, theme.base);
  // brick pattern
  for (let row = 0; row < 4; row++) {
    const y = row * 4;
    p.rect(0, y + 3, 16, 1, theme.dark);
    const off = row % 2 ? 4 : 0;
    for (let x = off; x < 16; x += 8) p.rect(x, y, 1, 3, theme.dark);
    p.rect(off + 1, y, 3, 1, theme.light);
  }
  if (mask & 4) {
    // front face for depth
    p.rect(0, 11, 16, 5, theme.dark);
    p.rect(0, 11, 16, 1, theme.light);
    p.rect(0, 15, 16, 1, theme.edge);
  }
  if (mask & 1) p.rect(0, 0, 16, 1, theme.edge);
  if (mask & 2) p.rect(15, 0, 1, 16, theme.edge);
  if (mask & 8) p.rect(0, 0, 1, 16, theme.edge);
}

export function drawFloor(ctx, theme, variant, ox = 0, oy = 0) {
  const p = painter(ctx, ox, oy);
  p.rect(0, 0, 16, 16, theme.floor);
  if (variant === 0) {
    p.px(3, 4, theme.dot);
    p.px(11, 12, theme.dot);
  } else {
    p.px(12, 3, theme.dot);
    p.px(5, 10, theme.dot);
    p.px(6, 10, theme.dot);
  }
}
