"use client";

import { useSyncExternalStore } from "react";
import { getAudio } from "@/game/systems/AudioManager";

const SERVER = { enabled: false, master: 0.8, music: 0.45, sfx: 0.8 };

/** Reactive audio settings shared by the header toggle, settings panel and the game. */
export function useAudioSettings() {
  return useSyncExternalStore(
    (cb) => getAudio().subscribe(cb),
    () => getAudio().getSettings(),
    () => SERVER,
  );
}
