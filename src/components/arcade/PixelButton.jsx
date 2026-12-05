"use client";

import Link from "next/link";
import { getAudio } from "@/game/systems/AudioManager";

const VARIANTS = { yellow: "", cyan: "btn-cyan", green: "btn-green", purple: "btn-purple", orange: "btn-orange", red: "btn-red", ghost: "btn-ghost" };
const SIZES = { sm: "arcade-btn-sm", md: "", lg: "arcade-btn-lg" };

/** Chunky arcade button with a physical press. Renders a Link when `href` is set. */
export default function PixelButton({ href, variant = "yellow", size = "md", className = "", onClick, children, ...rest }) {
  const cls = `arcade-btn ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  const handle = (e) => {
    getAudio().play("click");
    onClick?.(e);
  };
  if (href) {
    return (
      <Link href={href} className={cls} onClick={handle} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={handle} {...rest}>
      {children}
    </button>
  );
}
