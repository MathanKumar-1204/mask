import * as Phaser from "phaser";
import { generateCommonTextures } from "../art/textureFactory.js";

/**
 * Generates every texture procedurally (no network assets), shows a short
 * arcade loading bar and tells React the engine is ready.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("PreloadScene");
  }

  create() {
    const { width, height } = this.cameras.main;
    const bar = this.add.rectangle(width / 2 - 60, height / 2, 0, 6, 0xf9e547).setOrigin(0, 0.5);
    this.add.rectangle(width / 2, height / 2, 124, 10).setStrokeStyle(1, 0x00e5ff);
    generateCommonTextures(this);
    this.tweens.add({
      targets: bar,
      width: 120,
      duration: 250,
      onComplete: () => {
        const opts = this.game.launchOptions || {};
        this.game.bus.emit("game:ready");
        if (opts.autoStart) this.game.bus.emit("cmd:start", opts.autoStart);
        else if (!this.scene.isActive("ClassicGameScene") && !this.scene.isActive("EndlessGameScene")) this.scene.start("MenuScene");
        else this.scene.stop();
      },
    });
  }
}
