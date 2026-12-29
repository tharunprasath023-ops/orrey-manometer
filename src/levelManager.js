/**
 * Level management module: defines levels and manages active level state.
 */
export const LEVELS = [
  {
    id: 1,
    title: "LEVEL 1 — MANOMETER FUNDAMENTALS",
    phase: "I · OBSERVATORY",
    description: "Calibrate the brass U-tube manometer and epicycle reference frame.",
  },
];

export class LevelManager {
  constructor() {
    this.currentIndex = 0;
  }

  get currentLevel() {
    return LEVELS[this.currentIndex];
  }

  loadLevel(index) {
    if (index >= 0 && index < LEVELS.length) {
      this.currentIndex = index;
    }
    return this.currentLevel;
  }
}
