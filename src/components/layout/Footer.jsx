import Link from "next/link";

const COLS = [
  {
    title: "Game",
    links: [
      { href: "/game", label: "Play Now" },
      { href: "/levels", label: "Level Select" },
      { href: "/game?mode=endless", label: "Endless Escape" },
      { href: "/leaderboard", label: "Leaderboard" },
    ],
  },
  {
    title: "Info",
    links: [
      { href: "/how-to-play", label: "How to Play" },
      { href: "/about", label: "About" },
      { href: "/credits", label: "Credits" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-24 border-t-4 border-line bg-deep">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-5">
        <div className="md:col-span-2">
          <p className="font-display text-sm">
            <span className="neon-yellow">TEMPLE</span> <span className="neon-orange">RUSH</span>
          </p>
          <p className="mt-4 max-w-sm font-arcade text-xl leading-6 text-muted">
            An original pixel-art arcade maze adventure. Slide through ancient temples, grab the treasure, outrun the Surge.
          </p>
          <div className="mt-6 inline-block border-2 border-line px-3 py-2 font-arcade text-lg text-muted">
            <span className="text-neon-cyan">CONTROLS:</span> ARROWS / WASD / SWIPE · SPACE = PULSE · P = PAUSE · R = RESTART
          </div>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="font-display text-[10px] uppercase text-neon-cyan">{c.title}</p>
            <ul className="mt-4 space-y-2">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="font-arcade text-xl text-ink hover:text-neon-yellow">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t-2 border-line py-4 text-center font-arcade text-lg text-muted">
        © {new Date().getFullYear()} TEMPLE RUSH · ALL ART &amp; AUDIO GENERATED IN-HOUSE · INSERT COIN TO CONTINUE<span className="blink">_</span>
      </div>
    </footer>
  );
}
