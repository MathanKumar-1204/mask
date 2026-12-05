import PixelSprite from "@/components/arcade/PixelSprite";
import { WORLDS } from "@/game/levels/index";

const ENEMY = { 1: "bat", 2: "saw", 3: "guardian" };

export default function Worlds() {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {WORLDS.map((w) => (
        <div key={w.id} className="pixel-border relative overflow-hidden bg-deep p-5" style={{ "--pb": w.color }}>
          <div className="flex gap-1" aria-hidden>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <PixelSprite key={i} name="wall" theme={w.id} mask={i % 2 ? 4 : 1} scale={2} />
            ))}
          </div>
          <p className="mt-4 font-display text-[9px] text-muted">WORLD {w.id}</p>
          <h3 className="mt-2 font-display text-sm" style={{ color: w.color }}>{w.name.toUpperCase()}</h3>
          <p className="mt-3 font-arcade text-xl leading-6 text-muted">{w.tagline}</p>
          <div className="mt-4">
            <PixelSprite name={ENEMY[w.id]} animate scale={3} />
          </div>
        </div>
      ))}
    </div>
  );
}
