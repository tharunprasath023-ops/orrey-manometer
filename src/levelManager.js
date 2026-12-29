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
    phase: "XV · SILENT OBSERVATORY",
    description: "Final Objective: Evade both sentries, use [Shift]+valves & [F] sync, and balance all 3 tanks!",
  },
  {
    id: 4,
    title: "LEVEL 4 — ADVANCED PRESSURE NETWORK",
    phase: "XX · PRESSURE NETWORK",
    description: "Stage 1: Open Tank C >= 85 kPa to unlock the brass door. Stage 2: Balance all 4 tanks to 95 kPa!",
  },
  {
    id: 5,
    title: "LEVEL 5 — THE GRAND ORRERY",
    phase: "XXII · MASTER CHALLENGE",
    description: "Master Challenge: Synchronize planetary arms [F], manage 4 pressure zones, and balance the Grand Orrery!",
  },
];

export class LevelManager {
  constructor() {
    this.currentIndex = 0;
    this.stage = 1;
    this.checkpointReached = false;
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
