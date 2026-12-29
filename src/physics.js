/**
 * Physics calculations module: hydrostatic pressure & epicycle kinematics.
 */
export const PHYSICS_CONSTANTS = {
  GRAVITY: 9.81, // m/s^2
  MERCURY_DENSITY: 13546, // kg/m^3
  WATER_DENSITY: 1000, // kg/m^3
};

export class PhysicsEngine {
  constructor() {
    this.elapsed = 0;
  }

  /**
   * Hydrostatic pressure difference: ΔP = ρ * g * h
   */
  computeHydrostaticPressure(density, heightMeters, gravity = PHYSICS_CONSTANTS.GRAVITY) {
    return density * gravity * heightMeters;
  }

  step(dt) {
    this.elapsed += dt;
  }
}
