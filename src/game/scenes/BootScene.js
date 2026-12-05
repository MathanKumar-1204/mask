import * as Phaser from "phaser";

/** Minimal boot: configure rendering, then hand off to the preloader. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  create() {
    this.input.mouse?.disableContextMenu();
    this.scene.start("PreloadScene");
  }
}
