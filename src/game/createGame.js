import * as Phaser from "phaser";
import { GAME_CONFIG } from "./config/gameConfig.js";
import { createEventBus, createHudStore } from "./systems/EventBus.js";
import { getAudio } from "./systems/AudioManager.js";
import { viewSizeFor } from "./systems/viewport.js";
import { BootScene } from "./scenes/BootScene.js";
import { PreloadScene } from "./scenes/PreloadScene.js";
import { MenuScene } from "./scenes/MenuScene.js";
import { ClassicGameScene } from "./scenes/ClassicGameScene.js";
import { EndlessGameScene } from "./scenes/EndlessGameScene.js";
import { GameOverScene } from "./scenes/GameOverScene.js";

const GAMEPLAY = ["ClassicGameScene", "EndlessGameScene"];
const STOPPABLE = [...GAMEPLAY, "GameOverScene", "MenuScene"];

/**
 * Create one Phaser game bound to a DOM element.
 * Returns { game, bus, hud, destroy } — React keeps this in a ref and never
 * recreates it during re-renders.
 *
 * Commands (React -> game): cmd:start {mode, levelId, maskId, seed, demo},
 *   cmd:pause, cmd:resume, cmd:menu, cmd:dir <dir>, cmd:ability
 * Events (game -> React): game:ready, game:hidden, game:requestPause,
 *   game:requestRestart, run:started, run:complete, run:over
 */
export function createGame(parent, options = {}) {
  const bus = createEventBus();
  const hud = createHudStore();
  const rect = parent.getBoundingClientRect();
  const initial = viewSizeFor(rect.width, rect.height);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: initial.width,
    height: initial.height,
    backgroundColor: GAME_CONFIG.backgroundColor,
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    banner: false,
    audio: { noAudio: true },
    fps: { target: 60 },
    input: { activePointers: 2 },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    callbacks: {
      preBoot: (g) => {
        g.bus = bus;
        g.hud = hud;
        g.fonts = options.fonts;
        g.launchOptions = options;
      },
    },
    scene: [BootScene, PreloadScene, MenuScene, ClassicGameScene, EndlessGameScene, GameOverScene],
  });

  const current = () => GAMEPLAY.find((k) => game.scene.isActive(k) || game.scene.isPaused(k));

  const offs = [
    bus.on("cmd:start", (data) => {
      for (const k of STOPPABLE) if (game.scene.isActive(k) || game.scene.isPaused(k)) game.scene.stop(k);
      game.scene.start(data.mode === "endless" ? "EndlessGameScene" : "ClassicGameScene", data);
    }),
    bus.on("cmd:pause", () => {
      const k = current();
      if (k && game.scene.isActive(k)) game.scene.pause(k);
      getAudio().stopMusicInternal?.();
    }),
    bus.on("cmd:resume", () => {
      const k = current();
      if (k && game.scene.isPaused(k)) game.scene.resume(k);
      const theme = getAudio().requestedTheme;
      if (theme) getAudio().playMusic(theme);
    }),
    bus.on("cmd:menu", () => {
      for (const k of STOPPABLE) if (game.scene.isActive(k) || game.scene.isPaused(k)) game.scene.stop(k);
      game.scene.start("MenuScene");
    }),
  ];

  const onHidden = () => bus.emit("game:hidden");
  game.events.on(Phaser.Core.Events.HIDDEN, onHidden);

  return {
    game,
    bus,
    hud,
    /** Match the internal resolution to the host's CSS size (zoomed view on phones). */
    resize(width, height) {
      const next = viewSizeFor(width, height);
      const scale = game.scale;
      if (!scale) return;
      if (scale.gameSize.width !== next.width || scale.gameSize.height !== next.height) {
        scale.setGameSize(next.width, next.height);
      } else if (scale.getParentBounds()) {
        scale.refresh();
      }
    },
    destroy() {
      offs.forEach((off) => off());
      game.events.off(Phaser.Core.Events.HIDDEN, onHidden);
      getAudio().stopMusic();
      bus.clear();
      game.destroy(true);
    },
  };
}
