import PixelSprite from "@/components/arcade/PixelSprite";
import ArcadePanel from "@/components/arcade/ArcadePanel";

const FEATURES = [
  { sprite: "portal", color: "green", title: "Explore mysterious mazes", text: "15 hand-built chambers across three worlds, plus an infinite procedurally generated climb." },
  { sprite: "coin", color: "yellow", title: "Collect ancient treasures", text: "Spinning coins, energy orbs that power your Mask Pulse, and hidden relic gems for the sharp-eyed." },
  { sprite: "spikes", color: "red", title: "Escape dangerous traps", text: "Spikes, lasers, crushing walls, crystal saws, hunting shades and the Temple Guardian itself." },
  { sprite: "player", color: "cyan", title: "Beat your personal best", text: "Three-star ratings, daily challenges, streaks, unlockable masks and real global leaderboards." },
];

export default function Features() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {FEATURES.map((f) => (
        <ArcadePanel key={f.title} color={f.color} className="p-5 transition-transform hover:-translate-y-1">
          <PixelSprite name={f.sprite} animate scale={3} />
          <h3 className="mt-4 font-display text-[11px] leading-5 text-ink">{f.title}</h3>
          <p className="mt-3 font-arcade text-xl leading-6 text-muted">{f.text}</p>
        </ArcadePanel>
      ))}
    </div>
  );
}
