"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import PixelSprite from "@/components/arcade/PixelSprite";

// Tiny illustrative temple chamber built from the game's own tiles.
const MAP = [
  "##########",
  "#o.o.o.o.#",
  "#.######.#",
  "#.#E...#.#",
  "#.#.##.#.#",
  "#...##...#",
  "##########",
];

function wallMask(x, y) {
  const open = (xx, yy) => MAP[yy]?.[xx] !== undefined && MAP[yy][xx] !== "#";
  let m = 0;
  if (open(x, y - 1)) m |= 1;
  if (open(x + 1, y)) m |= 2;
  if (open(x, y + 1)) m |= 4;
  if (open(x - 1, y)) m |= 8;
  return m;
}

/** Animated hero illustration: an explorer sliding a lap around a temple chamber. */
export default function HeroArt({ mask }) {
  const [S, setS] = useState(3);
  useEffect(() => {
    const fit = () => setS(window.innerWidth < 380 ? 1.75 : window.innerWidth < 560 ? 2 : 3);
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const PX = 16 * S;
  const path = { x: [1, 8, 8, 6, 6, 3, 3, 1, 1].map((v) => v * PX), y: [1, 1, 5, 5, 3, 3, 3, 5, 1].map((v) => v * PX) };
  return (
    <div className="relative mx-auto" aria-label="Animated temple chamber" role="img">
      <div className="absolute -inset-6 bg-[radial-gradient(circle,rgba(249,229,71,0.18),transparent_65%)]" aria-hidden />
      <div className="pixel-border pixel-border-orange relative bg-void p-2">
        <div className="relative" style={{ width: PX * 10, height: PX * 7 }}>
          <div className="absolute inset-0 origin-top-left" style={{ width: PX * 10, height: PX * 7 }}>
            {MAP.map((row, y) =>
              row.split("").map((ch, x) => (
                <div key={`${x}-${y}`} className="absolute" style={{ left: x * PX, top: y * PX }}>
                  {ch === "#" ? <PixelSprite name="wall" theme={1} mask={wallMask(x, y)} scale={S} /> : <PixelSprite name="floor" theme={1} scale={S} />}
                  {ch === "o" && <PixelSprite name="coin" animate scale={S} className="absolute left-0 top-0" />}
                  {ch === "E" && <PixelSprite name="portal" animate fps={8} scale={S} className="absolute left-0 top-0" />}
                </div>
              )),
            )}
            <motion.div
              className="absolute left-0 top-0"
              animate={{ x: path.x, y: path.y }}
              transition={{ duration: 7, repeat: Infinity, ease: "linear", times: [0, 0.18, 0.3, 0.38, 0.46, 0.56, 0.62, 0.72, 1] }}
            >
              <PixelSprite name="player" mask={mask} scale={S} />
            </motion.div>
            <motion.div
              className="absolute"
              style={{ left: 4 * PX, top: 5 * PX }}
              animate={{ x: [0, -PX, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            >
              <PixelSprite name="bat" animate fps={8} scale={S} />
            </motion.div>
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-center gap-4">
        {["orb", "speed", "shield", "magnet", "slow", "life"].map((n) => (
          <PixelSprite key={n} name={n} animate scale={2.5} />
        ))}
      </div>
    </div>
  );
}
