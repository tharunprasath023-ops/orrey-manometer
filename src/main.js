import { Renderer } from "./renderer.js";
import { Controls } from "./controls.js";
import { PhysicsEngine } from "./physics.js";
import { LevelManager } from "./levelManager.js";
import { UIManager } from "./ui.js";
import { Player } from "./player.js";
import { ManometerSystem } from "./manometerSystem.js";
import { Sentry } from "./enemy.js";
import { SoundSystem, NOISE_LEVELS } from "./soundSystem.js";
import { ObstacleSystem } from "./obstacles.js";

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
    this.player = new Player(260, 200);
    this.manometer = new ManometerSystem();
    this.sentries = [
      new Sentry([0.24, 0.76]),
    ];
    this.soundSystem = new SoundSystem();
    this.obstacles = new ObstacleSystem();

    this.lastTime = performance.now();
    this.fpsFrames = 0;
    this.fpsTimer = 0;
    this.currentFps = 60;
  }

  init() {
    this.renderer.resize();
    window.addEventListener("resize", () => this.renderer.resize());

    const level = this.levels.loadLevel(4);
    this.ui.setLevelInfo(level);

    window.addEventListener("keydown", (e) => {
      const px = this.player.x + this.player.w * 0.5;
      const py = this.player.y + this.player.h * 0.5;
      const quiet = e.shiftKey;
      const valveNoise = quiet ? 55 : NOISE_LEVELS.VALVE;
      const syncNoise = quiet ? 65 : NOISE_LEVELS.SYNC;

      if (e.code === "Digit1") {
        this.manometer.cycleValve(0);
        this.soundSystem.emit(px, py, valveNoise, quiet ? "QUIET V1" : "VALVE V1");
      }
      if (e.code === "Digit2" || e.code === "KeyE") {
        this.manometer.cycleValve(1);
        this.soundSystem.emit(px, py, valveNoise, quiet ? "QUIET V2" : "VALVE V2");
      }
      if (e.code === "Digit3") {
        this.manometer.cycleValve(2);
        this.soundSystem.emit(px, py, valveNoise, quiet ? "QUIET V3" : "VALVE V3");
      }
      if (e.code === "Digit4") {
        this.manometer.cycleValve(3);
        this.soundSystem.emit(px, py, valveNoise, quiet ? "QUIET V4" : "VALVE V4");
      }
      if (e.code === "KeyF") {
        this.renderer.environment.triggerSync(this.physics.elapsed);
        this.soundSystem.emit(px, py, syncNoise, quiet ? "QUIET SYNC" : "SYNC PULSE");
      }
      if (e.code === "KeyN") {
        const nextIdx = (this.levels.currentIndex + 1) % 5;
        const nextLevel = this.levels.loadLevel(nextIdx);
        this.ui.setLevelInfo(nextLevel);
      }
      if (e.code === "KeyR" && this.sentries.some((s) => s.playerCaught)) {
        for (const s of this.sentries) {
          s.playerCaught = false;
          s.awareness = 0;
          s.alertState = "PATROL";
          s.investigateX = null;
        }
        this.player.x = 260;
        this.player.y = 200;
      }
      if ((e.code === "KeyW" || e.code === "ArrowUp" || e.code === "Space") && this.player.onGround) {
        this.soundSystem.emit(px, this.player.y + this.player.h, NOISE_LEVELS.JUMP, "JUMP");
      }
    });

    requestAnimationFrame((ts) => this.#loop(ts));
  }

  #loop(timestamp) {
    const rawDt = (timestamp - this.lastTime) / 1000;
    const dt = Math.min(rawDt, 0.05);
    this.lastTime = timestamp;

    this.physics.step(dt);
    this.renderer.environment.update(dt);
    this.manometer.update(
      dt,
      this.renderer.environment.isRetrograde,
      this.renderer.environment.sync.boostTimer > 0
    );
    this.obstacles.update(dt, this.manometer, this.renderer.environment.isRetrograde);
    if (this.manometer.isBalanced && this.ui.statusEl) {
      this.ui.statusEl.textContent = "Level Complete! Press [N] to go to the Next Level.";
    }
    const colliders = [
      ...this.renderer.environment.getColliders(this.renderer.width, this.renderer.height),
      ...this.obstacles.getColliders(this.renderer.width, this.renderer.height),
    ];
    const safeZones = this.renderer.environment.getSafeZones(
      this.renderer.width,
      this.renderer.height
    );
    const anyCaught = this.sentries.some((s) => s.playerCaught);
    if (!anyCaught) {
      this.player.update(dt, this.controls, colliders);
      this.soundSystem.update(dt, this.player);
      for (const s of this.sentries) {
        s.update(
          dt,
          this.renderer.width,
          colliders,
          this.player,
          this.soundSystem.waves,
          safeZones
        );
      }
    }
    this.renderer.render({
      elapsed: this.physics.elapsed,
      player: this.player,
      manometer: this.manometer,
      sentries: this.sentries,
      soundSystem: this.soundSystem,
      obstacles: this.obstacles,
    });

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
