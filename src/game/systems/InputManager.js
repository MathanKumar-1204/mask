import { GAME_CONFIG } from "../config/gameConfig.js";

const KEY_DIRS = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
};

const SWIPE_MIN = 12; // game px (canvas is 384x288)

/**
 * Unified input: keyboard (arrows / WASD), swipe gestures on the canvas and
 * on-screen D-pad commands from React. Directions go into a short FIFO queue so
 * quick inputs pressed mid-slide are executed as soon as the player stops.
 */
export class InputManager {
  constructor(scene) {
    this.scene = scene;
    this.queue = [];
    this.enabled = true;
    this.swipeStart = null;
    this.handlers = [];

    // Embedded demos (homepage) only take the keyboard after the player clicks them,
    // so arrow keys keep scrolling the page otherwise.
    const demo = !!scene.runData?.demo;
    this.keyboardActive = !demo || !!scene.game.demoFocused;
    const kb = scene.input.keyboard;
    if (kb) {
      const onKey = (event) => {
        if (event.repeat || !this.keyboardActive) return;
        const dir = KEY_DIRS[event.code];
        if (dir) {
          event.preventDefault?.();
          this.push(dir);
        } else if (event.code === "Space") {
          event.preventDefault?.();
          scene.events.emit("input:ability");
        } else if (demo) {
          return;
        } else if (event.code === "KeyP" || event.code === "Escape") {
          scene.game.bus.emit("game:requestPause");
        } else if (event.code === "KeyR") {
          scene.game.bus.emit("game:requestRestart");
        }
      };
      kb.on("keydown", onKey);
      this.handlers.push(() => kb.off("keydown", onKey));
      if (!demo) kb.addCapture(["UP", "DOWN", "LEFT", "RIGHT", "SPACE"]);
    }

    const onDown = (p) => {
      this.swipeStart = { x: p.x, y: p.y, id: p.id };
    };
    const onMove = (p) => {
      if (!this.swipeStart || p.id !== this.swipeStart.id) return;
      const dx = p.x - this.swipeStart.x;
      const dy = p.y - this.swipeStart.y;
      // Pointer coordinates are already in game pixels.
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN) return;
      this.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
      // Allow chained swipes without lifting the finger.
      this.swipeStart = { x: p.x, y: p.y, id: p.id };
    };
    const onUp = () => {
      this.swipeStart = null;
    };
    scene.input.on("pointerdown", onDown);
    scene.input.on("pointermove", onMove);
    scene.input.on("pointerup", onUp);
    this.handlers.push(() => {
      scene.input.off("pointerdown", onDown);
      scene.input.off("pointermove", onMove);
      scene.input.off("pointerup", onUp);
    });

    const bus = scene.game.bus;
    this.handlers.push(bus.on("cmd:dir", (dir) => this.push(dir)));
    this.handlers.push(bus.on("cmd:ability", () => scene.events.emit("input:ability")));
    this.handlers.push(
      bus.on("cmd:focus", (focused) => {
        scene.game.demoFocused = focused;
        this.keyboardActive = !demo || focused;
      }),
    );

    scene.events.once("shutdown", () => this.destroy());
  }

  push(dir) {
    if (!this.enabled) return;
    const q = this.queue;
    if (q.length && q[q.length - 1] === dir) return; // ignore duplicate taps
    if (q.length >= GAME_CONFIG.player.inputQueueSize) q[q.length - 1] = dir;
    else q.push(dir);
  }

  consume() {
    return this.queue.length ? this.queue.shift() : null;
  }

  clear() {
    this.queue.length = 0;
  }

  destroy() {
    for (const off of this.handlers) off();
    this.handlers = [];
  }
}
