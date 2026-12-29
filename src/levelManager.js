/**
 * Level management module: defines levels and manages active level state.
 */
export const LEVELS = [
  {
    id: 1,
    title: "LEVEL 1 — MANOMETER FUNDAMENTALS",
    phase: "V · TUTORIAL",
    description: "Tutorial: Press [E] to open the valve and balance Tank A & Tank B.",
  },
  {
    id: 2,
    title: "LEVEL 2 — ADVANCED VALVE SYSTEM",
    phase: "X · LEVEL 2",
    description: "Observatory II: Balance all 3 interconnected tanks (A, C, B) using [1-3] valves & [F] sync.",
  },
  {
    id: 3,
    title: "LEVEL 3 — SILENT OBSERVATORY",
    phase: "XIV · STEALTH PUZZLES",
    description: "Hold [Shift] for quiet valve/sync ops, use the upper catwalk, and balance all 3 tanks undetected!",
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
