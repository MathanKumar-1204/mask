import Hero from "@/components/home/Hero";
import DemoGame from "@/components/home/DemoGame";
import Features from "@/components/home/Features";
import Worlds from "@/components/home/Worlds";
import LeaderboardPreview from "@/components/home/LeaderboardPreview";
import SectionHeading from "@/components/arcade/SectionHeading";
import PixelButton from "@/components/arcade/PixelButton";
import ArcadePanel from "@/components/arcade/ArcadePanel";

export default function HomePage() {
  return (
    <>
      <Hero />

      <div className="overflow-hidden border-y-4 border-line bg-deep py-3" aria-hidden>
        <div className="marquee-track flex w-max gap-12 whitespace-nowrap font-display text-[10px] text-neon-yellow">
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k} className="flex gap-12">
              <span>★ SLIDE UNTIL YOU HIT A WALL</span>
              <span className="text-neon-cyan">★ 15 LEVELS · 3 WORLDS</span>
              <span className="text-neon-orange">★ ENDLESS ESCAPE MODE</span>
              <span className="text-neon-green">★ DAILY CHALLENGES</span>
              <span className="text-neon-purple">★ 6 COLLECTIBLE MASKS</span>
              <span>★ NO SIGN-UP NEEDED</span>
            </span>
          ))}
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-4 pt-20">
        <SectionHeading kicker="Attract mode" title="TRY IT RIGHT HERE" />
        <div className="grid items-start gap-10 lg:grid-cols-5">
          <div className="pixel-border pixel-border-cyan lg:col-span-3">
            <DemoGame />
          </div>
          <ArcadePanel title="How it works" color="cyan" className="p-5 lg:col-span-2">
            <ol className="mt-3 space-y-4 font-arcade text-xl leading-6 text-ink/90">
              <li><span className="text-neon-yellow">01.</span> Press a direction. You slide until something stops you — no braking mid-corridor.</li>
              <li><span className="text-neon-yellow">02.</span> Line up slides to sweep every coin. Collect them all for a star.</li>
              <li><span className="text-neon-yellow">03.</span> Spikes, saws and hunters cost a life. Shields absorb one hit.</li>
              <li><span className="text-neon-yellow">04.</span> Reach the green portal to escape. Beat par time for the third star.</li>
            </ol>
            <div className="mt-6">
              <PixelButton href="/game" variant="green">Play the full game</PixelButton>
            </div>
          </ArcadePanel>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-24">
        <SectionHeading kicker="Features" title="ADVENTURE AWAITS" color="neon-cyan" />
        <Features />
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-24">
        <SectionHeading kicker="Three worlds" title="DEEPER AND DARKER" color="neon-purple" />
        <Worlds />
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-24">
        <SectionHeading kicker="Hall of fame" title="LEADERBOARD" color="neon-green" />
        <LeaderboardPreview />
      </section>

      <section className="mx-auto max-w-4xl px-4 pt-24 text-center">
        <p className="font-display text-xl leading-relaxed neon-yellow sm:text-2xl">READY, RUNNER?</p>
        <p className="mt-4 font-arcade text-2xl text-muted">No account needed. Your progress saves on this device — sign up any time to sync it.</p>
        <div className="mt-8">
          <PixelButton href="/game" size="lg">Play now</PixelButton>
        </div>
      </section>
    </>
  );
}
