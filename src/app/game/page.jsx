import { Suspense } from "react";
import GameClient from "@/components/game-ui/GameClient";

export const metadata = { title: "Play" };

export default function GamePage() {
  return (
    <Suspense fallback={<p className="p-10 text-center font-display text-xs text-neon-cyan">LOADING…</p>}>
      <GameClient />
    </Suspense>
  );
}
