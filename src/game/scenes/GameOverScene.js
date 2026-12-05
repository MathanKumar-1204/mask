import * as Phaser from "phaser";

/** Overlay scene launched above gameplay for the game-over moment. */
export class GameOverScene extends Phaser.Scene {
  constructor() {
    super("GameOverScene");
  }

  create(data) {
    const { width, height } = this.cameras.main;
    const fonts = this.game.fonts || { display: "monospace" };
    const shade = this.add.rectangle(0, 0, width, height, 0x080b12, 0).setOrigin(0);
    this.tweens.add({ targets: shade, fillAlpha: 0.7, duration: 500 });
    this.add.particles(0, 0, "px", {
      x: { min: 0, max: width },
      y: -4,
      lifespan: 3000,
      speedY: { min: 30, max: 70 },
      tint: [0xff3b5c, 0xff8c42],
      frequency: 40,
      scale: { min: 0.5, max: 1.2 },
    });
    const t = this.add
      .text(width / 2, height / 2 - 30, data?.title || "GAME OVER", {
        fontFamily: fonts.display,
        fontSize: "20px",
        color: data?.color || "#FF3B5C",
        stroke: "#080B12",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setScale(3)
      .setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 450, ease: "Back.Out" });
  }
}
