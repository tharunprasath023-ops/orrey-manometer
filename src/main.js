import { Renderer } from "./renderer.js";
import { Controls } from "./controls.js";
import { PhysicsEngine } from "./physics.js";
import { LevelManager } from "./levelManager.js";
import { UIManager } from "./ui.js";

/**
 * Main game initialization and requestAnimationFrame loop.
 */
class Game {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.renderer = new Renderer(this.canvas);
    this.controls = new Controls(this.canvas, this.renderer);
    this.physics = new PhysicsEngine();
    this.levels = new LevelManager();
    this.ui = new UIManager();

    this.lastTime = performance.now();
    this.fpsFrames = 0;
    this.fpsTimer = 0;
    this.currentFps = 60;
  }

  init() {
    this.renderer.resize();
    window.addEventListener("resize", () => this.renderer.resize());

    const level = this.levels.loadLevel(0);
    this.ui.setLevelInfo(level);

    requestAnimationFrame((ts) => this.#loop(ts));
  }

  #loop(timestamp) {
    const rawDt = (timestamp - this.lastTime) / 1000;
    const dt = Math.min(rawDt, 0.05);
    this.lastTime = timestamp;

    this.physics.step(dt);
    this.renderer.render({ elapsed: this.physics.elapsed });

    this.fpsFrames += 1;
    this.fpsTimer += rawDt;
    if (this.fpsTimer >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;
    }

    this.ui.updateTelemetry(this.currentFps, this.controls.pointer);
    requestAnimationFrame((ts) => this.#loop(ts));
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const game = new Game();
  game.init();
});
