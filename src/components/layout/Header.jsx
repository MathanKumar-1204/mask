"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, User } from "lucide-react";
import PixelSprite from "@/components/arcade/PixelSprite";
import AudioToggle from "@/components/arcade/AudioToggle";
import { useApp } from "@/components/providers/AppProvider";

const NAV = [
  { href: "/game", label: "Play" },
  { href: "/levels", label: "Levels" },
  { href: "/how-to-play", label: "How to Play" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/about", label: "About" },
];

export default function Header() {
  const pathname = usePathname();
  const { user, progress } = useApp();
  const [open, setOpen] = useState(false);
  const isActive = (href) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="site-header sticky top-0 z-40 border-b-4 border-line bg-void/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="group flex items-center gap-3" aria-label="Temple Rush home">
          <PixelSprite name="player" mask={progress.equippedMask} scale={2.5} className="transition-transform group-hover:-translate-y-1" />
          <span className="font-display text-sm leading-none sm:text-base">
            <span className="neon-yellow">TEMPLE</span> <span className="neon-orange">RUSH</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`px-3 py-2 font-display text-[10px] uppercase transition-colors ${
                isActive(n.href) ? "bg-neon-yellow text-void" : "text-ink hover:text-neon-cyan"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <AudioToggle />
          <Link
            href="/profile"
            className={`flex items-center gap-2 border-2 px-3 py-1.5 font-display text-[9px] uppercase ${
              isActive("/profile") ? "border-neon-yellow text-neon-yellow" : "border-neon-cyan text-neon-cyan hover:bg-neon-cyan hover:text-void"
            }`}
          >
            <User size={14} />
            {user ? user.username : "Login"}
          </Link>
        </div>

        <button
          type="button"
          className="border-2 border-line p-2 text-ink lg:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label="Toggle menu"
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {open && (
        <nav className="border-t-2 border-line bg-deep px-4 pb-4 lg:hidden" aria-label="Mobile">
          {[...NAV, { href: "/profile", label: user ? `Profile (${user.username})` : "Login / Profile" }].map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className={`block border-b border-line py-3 font-display text-[11px] uppercase ${isActive(n.href) ? "text-neon-yellow" : "text-ink"}`}
            >
              {isActive(n.href) ? "▶ " : ""}
              {n.label}
            </Link>
          ))}
          <div className="pt-3">
            <AudioToggle />
          </div>
        </nav>
      )}
    </header>
  );
}
