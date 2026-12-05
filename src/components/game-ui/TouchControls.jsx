"use client";

import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Zap } from "lucide-react";

const Btn = ({ dir, onDir, children, className }) => (
  <button
    type="button"
    aria-label={`Move ${dir}`}
    className={`dpad-cell flex h-14 w-14 phone-landscape:h-11 phone-landscape:w-11 items-center justify-center border-2 border-neon-cyan bg-panel text-neon-cyan active:translate-y-1 active:bg-neon-cyan active:text-void ${className}`}
    onPointerDown={(e) => {
      e.preventDefault();
      onDir(dir);
    }}
  >
    {children}
  </button>
);

/** On-screen D-pad and Mask Pulse button for touch devices. */
export default function TouchControls({ onDir, onAbility, orbs = 0 }) {
  return (
    <div className="game-touch no-touch-scroll flex items-center justify-between gap-6 px-2 py-2 phone-landscape:px-3 phone-landscape:py-2" aria-label="Touch controls">
      <div className="grid grid-cols-3 grid-rows-3 gap-1">
        <span />
        <Btn dir="up" onDir={onDir}><ChevronUp /></Btn>
        <span />
        <Btn dir="left" onDir={onDir}><ChevronLeft /></Btn>
        <span className="dpad-cell h-14 w-14 phone-landscape:h-11 phone-landscape:w-11" />
        <Btn dir="right" onDir={onDir}><ChevronRight /></Btn>
        <span />
        <Btn dir="down" onDir={onDir}><ChevronDown /></Btn>
        <span />
      </div>
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          onAbility();
        }}
        className="pulse-btn flex h-20 w-20 phone-landscape:h-16 phone-landscape:w-16 flex-col items-center justify-center gap-1 rounded-full border-4 border-neon-green bg-panel font-display text-[8px] text-neon-green active:translate-y-1 active:bg-neon-green active:text-void"
        aria-label="Mask pulse"
      >
        <Zap size={22} />
        PULSE
        <span className="text-[7px] text-muted">{orbs} ORB</span>
      </button>
    </div>
  );
}
