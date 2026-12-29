/**
 * Mechanical Sentry Character (Level 3 - Phase 11):
 * - Predefined patrol routes with idle pauses
 * - Walking and idle mechanical animations
 * - Movement & AABB collision detection
 * - Awareness indicators (vision cone + PATROL / SUSPICIOUS / ALERT)
 */
export class Sentry {
  constructor(waypoints = [0.22, 0.78]) {
    this.w = 30;
    this.h = 46;
    this.x = 400;
    this.y = 200;
    this.vx = 0;
    this.vy = 0;
    this.speed = 95;
    this.gravity = 1100;
    this.waypoints = waypoints; // normalized X positions
    this.targetIdx = 1;
    this.facing = 1;
    this.pauseTimer = 0;
    this.animTime = 0;
    this.state = "walk"; // "walk" | "idle"
    this.awareness = 0; // 0..1
    this.alertState = "PATROL"; // "PATROL" | "SUSPICIOUS" | "SEARCHING" | "ALERT"
    this.hearingRadius = 220;
    this.heardSoundTimer = 0;
    this.investigateX = null;
    this.searchTimer = 0;
    this.playerCaught = false;
  }

  update(dt, width, colliders, player, soundWaves = [], safeZones = []) {
    // Determine target X: investigate sound if in SEARCHING/SUSPICIOUS, else patrol waypoint
    let targetX = this.waypoints[this.targetIdx] * width;
    let activeSpeed = this.speed;
    if (this.investigateX !== null && (this.alertState === "SEARCHING" || this.alertState === "SUSPICIOUS")) {
      targetX = this.investigateX;
      activeSpeed = this.speed * 1.25;
    }

    const dx = targetX - (this.x + this.w * 0.5);

    if (this.pauseTimer > 0) {
      this.pauseTimer -= dt;
      this.vx = 0;
      this.state = "idle";
    } else if (Math.abs(dx) < 8) {
      if (this.investigateX !== null) {
        this.searchTimer -= dt;
        this.vx = 0;
        this.state = "idle";
        if (this.searchTimer <= 0) {
          this.investigateX = null;
          this.alertState = "PATROL";
        }
      } else {
        this.pauseTimer = 1.2;
        this.targetIdx = (this.targetIdx + 1) % this.waypoints.length;
        this.vx = 0;
        this.state = "idle";
      }
    } else {
      this.facing = Math.sign(dx);
      this.vx = this.facing * activeSpeed;
      this.state = "walk";
    }

    this.vy += this.gravity * dt;

    // Horizontal movement & collision
    this.x += this.vx * dt;
    for (const c of colliders) {
      if (this.#intersects(this.x, this.y, this.w, this.h, c)) {
        if (this.vx > 0) this.x = c.x - this.w;
        else if (this.vx < 0) this.x = c.x + c.w;
        this.targetIdx = (this.targetIdx + 1) % this.waypoints.length;
      }
    }

    // Vertical movement & collision
    this.y += this.vy * dt;
    for (const c of colliders) {
      if (this.#intersects(this.x, this.y, this.w, this.h, c)) {
        if (this.vy > 0) {
          this.y = c.y - this.h;
          this.vy = 0;
        } else if (this.vy < 0) {
          this.y = c.y + c.h;
          this.vy = 0;
        }
      }
    }

    // Awareness check against player (blocked if player is inside a Safe Zone)
    if (player) {
      const sx = this.x + this.w * 0.5;
      const sy = this.y + 14;
      const px = player.x + player.w * 0.5;
      const py = player.y + player.h * 0.5;
      const inSafeZone = safeZones.some(
        (z) => px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h
      );
      player.isHidden = inSafeZone;

      const dist = Math.hypot(px - sx, py - sy);
      const inFront = (px - sx) * this.facing > -10;
      const detected = !inSafeZone && inFront && dist < 190 && Math.abs(py - sy) < 60;

      if (detected) {
        this.awareness = Math.min(1, this.awareness + dt * 0.95);
      } else {
        this.awareness = Math.max(0, this.awareness - dt * 0.45);
      }

      if (this.awareness >= 1.0) {
        this.alertState = "ALERT";
        this.playerCaught = true;
      } else if (this.awareness >= 0.6) {
        this.alertState = "SEARCHING";
      } else if (this.awareness >= 0.25) {
        this.alertState = "SUSPICIOUS";
      } else if (this.investigateX === null) {
        this.alertState = "PATROL";
      }
    }

    // Sound detection within hearing radius -> investigate sound location
    if (this.heardSoundTimer > 0) this.heardSoundTimer -= dt;
    const sx = this.x + this.w * 0.5;
    const sy = this.y + this.h * 0.5;
    for (const wave of soundWaves) {
      const dist = Math.hypot(wave.x - sx, wave.y - sy);
      if (dist <= this.hearingRadius + wave.maxRadius * 0.35) {
        this.awareness = Math.min(1, this.awareness + dt * 1.2);
        this.investigateX = wave.x;
        this.searchTimer = 2.0;
        this.heardSoundTimer = 1.2;
        if (this.alertState === "PATROL") {
          this.alertState = "SEARCHING";
        }
      }
    }

    this.animTime += dt * (this.state === "walk" ? 7 : 2.5);
  }

  render(ctx) {
    const cx = this.x + this.w * 0.5;
    const baseY = this.y + this.h;
    const isWalking = this.state === "walk";
    const bob = isWalking ? Math.abs(Math.sin(this.animTime)) * 2 : Math.sin(this.animTime) * 1;
    const legSwing = isWalking ? Math.sin(this.animTime) * 5 : 0;

    ctx.save();
    // Subtle hearing radius ring
    ctx.strokeStyle =
      this.heardSoundTimer > 0 ? "rgba(245, 158, 11, 0.35)" : "rgba(157, 166, 184, 0.08)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(cx, this.y + this.h * 0.5, this.hearingRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Vision cone
    const eyeX = cx + this.facing * 10;
    const eyeY = baseY - 34 - bob;
    const coneColor =
      this.alertState === "ALERT"
        ? "rgba(239, 68, 68, 0.24)"
        : this.alertState === "SUSPICIOUS"
          ? "rgba(245, 158, 11, 0.22)"
          : "rgba(92, 200, 255, 0.14)";
    ctx.fillStyle = coneColor;
    ctx.beginPath();
    ctx.moveTo(eyeX, eyeY);
    ctx.lineTo(eyeX + this.facing * 175, eyeY - 32);
    ctx.lineTo(eyeX + this.facing * 175, eyeY + 32);
    ctx.closePath();
    ctx.fill();

    ctx.translate(cx, baseY - bob);
    ctx.scale(this.facing, 1);

    // Mechanical legs
    ctx.strokeStyle = "#8a6627";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-5, -14);
    ctx.lineTo(-5 + legSwing, 0);
    ctx.moveTo(5, -14);
    ctx.lineTo(5 - legSwing, 0);
    ctx.stroke();

    // Brass chassis
    ctx.fillStyle = "#4a3515";
    ctx.strokeStyle = "#e7c67e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-12, -36, 24, 24, 4);
    ctx.fill();
    ctx.stroke();

    // Optic lens
    ctx.fillStyle =
      this.alertState === "ALERT" ? "#ef4444" : this.alertState === "SUSPICIOUS" ? "#f59e0b" : "#3ba4d9";
    ctx.beginPath();
    ctx.arc(6, -26, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Awareness indicator above sentry
    ctx.save();
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle =
      this.alertState === "ALERT" ? "#ef4444" : this.alertState === "SUSPICIOUS" ? "#f59e0b" : "#9da6b8";
    const label =
      this.heardSoundTimer > 0
        ? "SENTRY: HEARD NOISE!"
        : this.alertState === "PATROL"
          ? "SENTRY: PATROL"
          : `SENTRY: ${this.alertState}!`;
    ctx.fillText(label, cx, this.y - 10);
    ctx.restore();
  }

  #intersects(x, y, w, h, c) {
    return x < c.x + c.w && x + w > c.x && y < c.y + c.h && y + h > c.y;
  }
}
