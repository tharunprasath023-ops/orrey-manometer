/**
 * Dynamic Mechanical Obstacles (Phase 18):
 * - Pressure-controlled brass door (opens when Tank C >= 85 kPa)
 * - Moving platform synchronized with planetary mechanism
 * - Rotating barrier arm
 */
export class ObstacleSystem {
  constructor() {
    this.doorOpen = false;
    this.doorOffset = 0; // 0 = closed, 1 = open
    this.platformPhase = 0;
    this.barrierAngle = 0;
  }

  update(dt, manometer, isRetrograde) {
    const tankC = manometer.tanks[2];
    this.doorOpen = tankC && tankC.pressure >= 85;
    const target = this.doorOpen ? 1 : 0;
    this.doorOffset += (target - this.doorOffset) * Math.min(1, dt * 4);

    this.platformPhase += dt * (isRetrograde ? -1.4 : 1.0);
    this.barrierAngle += dt * (isRetrograde ? -1.8 : 1.2);
  }

  getColliders(width, height) {
    const floorY = height * 0.82;
    const list = [];

    // Moving platform
    const platX = width * 0.45 + Math.sin(this.platformPhase) * (width * 0.08);
    const platY = height * 0.60;
    list.push({ x: platX, y: platY, w: 96, h: 10, type: "moving_platform" });

    // Pressure-controlled door (blocks right side when closed)
    if (this.doorOffset < 0.75) {
      const doorH = 90 * (1 - this.doorOffset);
      list.push({ x: width * 0.79, y: floorY - doorH, w: 14, h: doorH, type: "door" });
    }

    return list;
  }

  render(ctx, width, height) {
    const floorY = height * 0.82;

    // Moving platform
    const platX = width * 0.45 + Math.sin(this.platformPhase) * (width * 0.08);
    const platY = height * 0.60;
    ctx.save();
    ctx.fillStyle = "#c59b48";
    ctx.strokeStyle = "#e7c67e";
    ctx.lineWidth = 1.5;
    ctx.fillRect(platX, platY, 96, 10);
    ctx.strokeRect(platX, platY, 96, 10);

    // Pressure-controlled door
    const doorH = 90 * (1 - this.doorOffset);
    ctx.fillStyle = this.doorOpen ? "#3ba4d9" : "#8c3b2b";
    ctx.strokeStyle = "#e7c67e";
    ctx.fillRect(width * 0.79, floorY - doorH, 14, doorH);
    ctx.strokeRect(width * 0.79, floorY - doorH, 14, doorH);

    // Rotating barrier indicator
    const bx = width * 0.70;
    const by = height * 0.50;
    ctx.translate(bx, by);
    ctx.rotate(this.barrierAngle);
    ctx.strokeStyle = "#cf8659";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();
    ctx.restore();
  }
}
