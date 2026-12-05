"use client";

import { Volume2, VolumeX } from "lucide-react";
import { getAudio } from "@/game/systems/AudioManager";
import { useAudioSettings } from "@/hooks/useAudioSettings";

/** Sound on/off. Audio is off until the player explicitly turns it on. */
export default function AudioToggle({ className = "", labelClassName = "" }) {
  const s = useAudioSettings();
  return (
    <button
      type="button"
      onClick={() => {
        getAudio().toggle();
        getAudio().play("select");
      }}
      className={`flex items-center gap-2 border-2 px-2 py-1.5 font-display text-[9px] uppercase transition-colors ${
        s.enabled ? "border-neon-green text-neon-green" : "border-line text-muted hover:border-neon-cyan hover:text-neon-cyan"
      } ${className}`}
      aria-pressed={s.enabled}
      aria-label={s.enabled ? "Turn sound off" : "Turn sound on"}
    >
      {s.enabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
      <span className={labelClassName}>{s.enabled ? "Sound on" : "Sound off"}</span>
    </button>
  );
}
