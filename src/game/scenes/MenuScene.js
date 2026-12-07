import * as Phaser from "phaser";
import { getAudio } from "../systems/AudioManager.js";
import { generatePlayerTextures } from "../art/textureFactory.js";

/** Attract screen shown while React's mode picker is open. */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super("MenuScene");
  }

  create() {
    const { width, height } = this.cameras.main;
    const fonts = this.game.fonts || { display: "monospace" };
    getAudio().playMusic("menu");

    this.add.particles(0, 0, "px", {
      x: { min: 0, max: width },
      y: { min: 0, max: height },
      lifespan: 2600,
      alpha: { start: 0, end: 0.8, ease: "Sine.InOut" },
      scale: { min: 0.4, max: 1 },
      tint: [0xf9e547, 0x00e5ff, 0xa855f7],
      frequency: 90,
    });

    const title = this.add
      .text(width / 2, height / 2 - 40, "TEMPLE RUSH", { fontFamily: fonts.display, fontSize: "22px", color: "#F9E547", stroke: "#FF8C42", strokeThickness: 2 })
      .setOrigin(0.5);
    if (title.width > width - 16) title.setScale((width - 16) / title.width);
    this.tweens.add({ targets: title, y: title.y - 4, duration: 900, yoyo: true, repeat: -1, ease: "Sine.InOut" });

    const { keys } = generatePlayerTextures(this, this.game.launchOptions?.maskId || "explorer");
    const hero = this.add.sprite(width / 2, height / 2 + 10, keys.front).setScale(3);
    this.tweens.add({ targets: hero, y: hero.y - 3, duration: 500, yoyo: true, repeat: -1 });
    for (let i = 0; i < 6; i++) {
      const c = this.add.sprite(width / 2 - 75 + i * 30, height / 2 + 50, "coin").play({ key: "coin-spin", startFrame: i % 4 });
      this.tweens.add({ targets: c, y: c.y - 4, duration: 400 + i * 60, yoyo: true, repeat: -1 });
    }
    const prompt = this.add
      .text(width / 2, height - 30, "CHOOSE A MODE TO START", { fontFamily: fonts.display, fontSize: "8px", color: "#00E5FF" })
      .setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.2, duration: 500, yoyo: true, repeat: -1 });

    // Lay the attract screen out again when the view changes size (phones).
    const onResize = () => this.scene.restart();
    this.scale.once("resize", onResize);
    this.events.once("shutdown", () => this.scale.off("resize", onResize));
  }
}
