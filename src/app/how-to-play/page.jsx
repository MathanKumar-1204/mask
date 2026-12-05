import Link from "next/link";
import SectionHeading from "@/components/arcade/SectionHeading";
import ArcadePanel from "@/components/arcade/ArcadePanel";
import PixelSprite from "@/components/arcade/PixelSprite";
import DemoGame from "@/components/home/DemoGame";
import { GAME_CONFIG } from "@/game/config/gameConfig";

export const metadata = { title: "How to Play", description: "Controls, collectibles, hazards and enemies in Temple Rush." };

const S = GAME_CONFIG.scoring;
const P = GAME_CONFIG.powerups;
const AB = GAME_CONFIG.ability;

/** Tiny pixel diagram: a row of tiles showing a slide from P to the wall. */
function SlideDiagram() {
  const row = ["wall", "player", "floor", "floor", "coin", "floor", "wall"];
  return (
    <div className="mt-4 flex items-center" aria-label="The player slides right, collecting a coin, until it hits the wall">
      {row.map((t, i) => (
        <div key={i} className="relative">
          <PixelSprite name="floor" scale={3} />
          {t !== "floor" && (
            <div className="absolute inset-0">
              <PixelSprite name={t === "wall" ? "wall" : t} mask={t === "wall" ? 15 : "explorer"} animate={t === "coin"} scale={3} />
            </div>
          )}
          {i >= 2 && i <= 5 && <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 font-display text-[8px] text-neon-yellow">›</span>}
        </div>
      ))}
    </div>
  );
}

function Entry({ sprite, spriteProps = {}, name, children }) {
  return (
    <li className="flex gap-4">
      <div className="shrink-0 border-2 border-line bg-void p-1">
        <PixelSprite name={sprite} scale={3} animate {...spriteProps} />
      </div>
      <div>
        <p className="font-display text-[9px] text-ink">{name}</p>
        <p className="mt-1 font-arcade text-xl leading-6 text-muted">{children}</p>
      </div>
    </li>
  );
}

export default function HowToPlayPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <SectionHeading kicker="Runner's manual" title="HOW TO PLAY" color="neon-orange" />

      <div className="grid gap-8 lg:grid-cols-2">
        <ArcadePanel title="1 · Movement" color="yellow" className="p-5">
          <p className="mt-4 font-arcade text-2xl leading-7">
            Pick a direction and you <b className="text-neon-yellow">slide until you hit a wall</b>. You can&apos;t stop or turn mid-slide —
            plan each dash. A press made during a slide is buffered and fires the moment you stop.
          </p>
          <SlideDiagram />
          <ul className="mt-8 space-y-1 font-arcade text-xl text-muted">
            <li><b className="text-ink">Keyboard:</b> Arrow keys or WASD · Space = Mask Pulse · P / Esc = pause · R = restart</li>
            <li><b className="text-ink">Touch:</b> swipe anywhere on the game, or turn on the on-screen D-pad</li>
          </ul>
        </ArcadePanel>

        <ArcadePanel title="Try it" color="cyan" className="p-5">
          <p className="mt-4 font-arcade text-xl text-muted">Click the demo, then use the arrow keys or swipe.</p>
          <DemoGame className="mt-4" />
        </ArcadePanel>

        <ArcadePanel title="2 · Collectibles" color="green" className="p-5">
          <ul className="mt-4 space-y-4">
            <Entry sprite="coin" name="COIN">+{S.coin} points. Coins also fill your wallet for buying masks.</Entry>
            <Entry sprite="orb" name="ENERGY ORB">+{S.orb} points and 1 energy for the Mask Pulse.</Entry>
            <Entry sprite="gem" name="SECRET GEM">+{S.secret} points. Hidden in hard-to-reach corners.</Entry>
            <Entry sprite="speed" name="SPEED BOOST">Slide faster for {P.speedMs / 1000}s.</Entry>
            <Entry sprite="shield" name="SHIELD">Absorbs one hit.</Entry>
            <Entry sprite="magnet" name="MAGNET">Pulls in coins within {P.magnetRadius} tiles for {P.magnetMs / 1000}s.</Entry>
            <Entry sprite="slow" name="SLOW TIME">Enemies and traps move at {Math.round(P.slowFactor * 100)}% speed for {P.slowMs / 1000}s.</Entry>
            <Entry sprite="life" name="EXTRA LIFE">+1 life (max {GAME_CONFIG.classic.maxLives}).</Entry>
          </ul>
        </ArcadePanel>

        <ArcadePanel title="3 · Hazards" color="red" className="p-5">
          <ul className="mt-4 space-y-4">
            <Entry sprite="spikes" spriteProps={{ state: "up" }} name="SPIKES">Always deadly. Never stop on them — or slide over them.</Entry>
            <Entry sprite="spikes" name="TIMED SPIKES">Rise and fall on a rhythm. Watch the warning flicker.</Entry>
            <Entry sprite="beam" name="LASER">Emitters fire beams in cycles; the beam flickers before it fires.</Entry>
            <Entry sprite="crusher" spriteProps={{ warn: true }} name="CRUSHING WALL">Slams shut periodically. Don&apos;t be underneath.</Entry>
            <Entry sprite="saw" name="SAW BLADE">Moving hazard that bounces back and forth along a track.</Entry>
            <Entry sprite="door" name="DOOR & SWITCH">Doors block the way until you slide onto their switch.</Entry>
          </ul>
        </ArcadePanel>

        <ArcadePanel title="4 · Enemies" color="purple" className="p-5">
          <ul className="mt-4 space-y-4">
            <Entry sprite="bat" name="TEMPLE BAT">Patrols a fixed route. Learn the timing and slip past.</Entry>
            <Entry sprite="shade" name="SHADE">Hunts you through the maze. A &quot;!&quot; appears when it spots you.</Entry>
            <Entry sprite="guardian" name="TEMPLE GUARDIAN">Huge, slow, and releases shockwave pulses. Keep your distance.</Entry>
          </ul>
        </ArcadePanel>

        <ArcadePanel title="5 · Mask Pulse" color="orange" className="p-5">
          <p className="mt-4 font-arcade text-2xl leading-7">
            Press <b className="text-neon-yellow">Space</b> (or the PULSE button) to spend {AB.cost} energy orbs: every enemy within {AB.radius} tiles is
            stunned for {AB.stunMs / 1000}s and you are briefly invulnerable.
          </p>
        </ArcadePanel>

        <ArcadePanel title="6 · Completing a level" color="cyan" className="p-5 lg:col-span-2">
          <div className="mt-4 flex flex-wrap items-center gap-6">
            <PixelSprite name="portal" animate scale={5} />
            <div className="min-w-0 flex-1 font-arcade text-2xl leading-7">
              <p>Reach the <b className="text-neon-cyan">exit portal</b>. Bonuses: +{S.levelComplete} for clearing, +{S.noDeathBonus} for no deaths, and +{S.timeBonusPerSecond} per second under par time.</p>
              <p className="mt-2 text-muted">Stars: ★ for clearing, +★ for collecting every coin, +★ for finishing within par time. Checkpoint flags <PixelSprite name="flag" on scale={2} className="inline" /> save your respawn point.</p>
              <p className="mt-2 text-muted">Endless Escape: climb as high as you can. Every row is +{S.endlessRow}, every second alive +{S.endlessSecond}. The Surge only speeds up.</p>
            </div>
          </div>
        </ArcadePanel>
      </div>

      <div className="mt-12 flex flex-wrap justify-center gap-4">
        <Link href="/game" className="arcade-btn">Play now</Link>
        <Link href="/levels" className="arcade-btn btn-cyan">Level select</Link>
      </div>
    </div>
  );
}
