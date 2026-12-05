/** Pooled particle bursts and floating text, shared by all gameplay scenes. */
export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.emitter = scene.add.particles(0, 0, "px", {
      lifespan: { min: 250, max: 520 },
      speed: { min: 20, max: 90 },
      angle: { min: 0, max: 360 },
      scale: { start: 1.2, end: 0 },
      alpha: { start: 1, end: 0 },
      gravityY: 60,
      emitting: false,
    });
    this.emitter.setDepth(45);
  }

  burst(x, y, color, count = 8) {
    this.emitter.setParticleTint(color);
    this.emitter.explode(count, x, y);
  }

  floatText(text, color = 0xffffff) {
    const s = this.scene;
    const ps = s.player?.sprite;
    if (!ps) return;
    const t = s.add
      .text(ps.x, ps.y - 12, text, {
        fontFamily: s.fonts.display,
        fontSize: "8px",
        color: `#${color.toString(16).padStart(6, "0")}`,
        stroke: "#080B12",
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(60);
    s.tweens.add({ targets: t, y: t.y - 18, alpha: 0, duration: 900, ease: "Cubic.Out", onComplete: () => t.destroy() });
  }

  destroy() {
    this.emitter.destroy();
  }
}
