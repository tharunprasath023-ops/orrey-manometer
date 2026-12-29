/**
 * User interface module: updates HUD telemetry, level info, and coordinate readout.
 */
export class UIManager {
  constructor() {
    this.levelSubtitleEl = document.getElementById("level-subtitle");
    this.phaseEl = document.getElementById("phase-indicator");
    this.fpsEl = document.getElementById("fps-counter");
    this.statusEl = document.getElementById("status-message");
    this.coordEl = document.getElementById("coord-readout");
  }

  setLevelInfo(level) {
    if (this.levelSubtitleEl) {
      this.levelSubtitleEl.textContent = level.title;
    }
    if (this.phaseEl) {
      this.phaseEl.textContent = level.phase;
    }
    if (this.statusEl) {
      this.statusEl.textContent = level.description;
    }
  }

  updateTelemetry(fps, pointer) {
    if (this.fpsEl) {
      this.fpsEl.textContent = String(fps);
    }
    if (this.coordEl) {
      const x = pointer.worldX.toFixed(2);
      const y = pointer.worldY.toFixed(2);
      this.coordEl.textContent = `X: ${x} · Y: ${y}`;
    }
  }
}
