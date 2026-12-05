"use client";

import { getAudio } from "@/game/systems/AudioManager";
import { useAudioSettings } from "@/hooks/useAudioSettings";

const SLIDERS = [
  { key: "master", label: "Master" },
  { key: "music", label: "Music" },
  { key: "sfx", label: "Effects" },
];

/** Master / music / effects volume with mute. */
export default function AudioSettings() {
  const s = useAudioSettings();
  return (
    <div className="space-y-3">
      <label className="flex items-center justify-between gap-4 font-display text-[9px] uppercase">
        <span>Sound</span>
        <button
          type="button"
          onClick={() => getAudio().toggle()}
          className={`border-2 px-3 py-1 ${s.enabled ? "border-neon-green text-neon-green" : "border-danger text-danger"}`}
          aria-pressed={s.enabled}
        >
          {s.enabled ? "ON" : "MUTED"}
        </button>
      </label>
      {SLIDERS.map((sl) => (
        <label key={sl.key} className="block">
          <span className="flex justify-between font-display text-[8px] uppercase text-muted">
            {sl.label}
            <span>{Math.round(s[sl.key] * 100)}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={s[sl.key]}
            onChange={(e) => getAudio().setVolume(sl.key, e.target.value)}
            onPointerUp={() => getAudio().play("coin")}
            className="range-arcade mt-1"
            aria-label={`${sl.label} volume`}
          />
        </label>
      ))}
    </div>
  );
}
