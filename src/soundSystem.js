/**
 * Sound Detection System (Phase 12):
 * - Player-generated noise events with distinct radii per mechanical action
 * - Expanding sound wave rings for visual feedback
 */
export const NOISE_LEVELS = {
  WALK: 85,
  JUMP: 160,
  VALVE: 210,
  SYNC: 240,
};

export class SoundSystem {
  constructor() {
    this.waves = [];
    this.walkCooldown = 0;
  }

  emit(x, y, radius, label = "NOISE") {
    this.waves.push({
      x,
      y,
      maxRadius: radius,
      radius: 8,
      alpha: 0.85,
      label,
    });
  }

  update(dt, player) {
    if (this.walkCooldown > 0) {
      this.walkCooldown -= dt;
    }

    if (player && player.state === "walk" && player.onGround && this.walkCooldown <= 0) {
      this.emit(player.x + player.w * 0.5, player.y + player.h, NOISE_LEVELS.WALK, "STEP");
      this.walkCooldown = 0.42;
    }

    for (const w of this.waves) {
      w.radius += (w.maxRadius - w.radius) * Math.min(1, dt * 5.5) + 40 * dt;
      w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
    }

    this.waves = this.waves.filter((w) => w.alpha > 0.03);
  }

  render(ctx) {
    ctx.save();
    for (const w of this.waves) {
      ctx.strokeStyle = `rgba(92, 200, 255, ${w.alpha * 0.8})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.stroke();

      if (w.alpha > 0.45) {
        ctx.fillStyle = `rgba(231, 198, 126, ${w.alpha})`;
        ctx.font = "9px monospace";
        ctx.textAlign = "center";
        ctx.fillText(w.label, w.x, w.y - w.radius - 4);
      }
    }
    ctx.restore();
  }
}
