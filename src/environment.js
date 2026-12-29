/**
 * Steampunk Observatory Environment (Phase 2):
 * Multi-layered 2D background, planetary epicycle mechanism,
 * animated brass gears, copper pipes, pressure tanks,
 * and consistent floor, walls, platforms, and interactive objects.
 */
export class Environment {
  constructor() {
    this.stars = this.#generateStarfield(160);
    this.gears = [
      { nx: 0.12, ny: 0.24, r: 58, teeth: 14, speed: 0.22, color: "#8c672a", rim: "#c99e52" },
      { nx: 0.19, ny: 0.31, r: 36, teeth: 10, speed: -0.35, color: "#6e4f1e", rim: "#b5893e" },
      { nx: 0.88, ny: 0.22, r: 64, teeth: 16, speed: -0.18, color: "#8c672a", rim: "#c99e52" },
      { nx: 0.81, ny: 0.30, r: 38, teeth: 10, speed: 0.30, color: "#9a5b36", rim: "#cf8659" },
    ];
    this.retrograde = {
      period: 10,
      timer: 0,
      direction: 1, // 1 = prograde (CW), -1 = retrograde (CCW)
      angle: 0,
      progradeSpeed: 0.35,
      retrogradeSpeed: -0.55,
    };
    this.sync = {
      zoneCenter: -Math.PI * 0.5, // Top 12 o'clock alignment
      zoneHalfWidth: 0.38,
      feedbackText: "",
      feedbackColor: "#e7c67e",
      feedbackTimer: 0,
      boostTimer: 0,
    };
  }

  update(dt) {
    const r = this.retrograde;
    r.timer += dt;
    if (r.timer >= r.period) {
      r.timer -= r.period;
      r.direction *= -1;
    }
    const speed = r.direction > 0 ? r.progradeSpeed : r.retrogradeSpeed;
    r.angle += speed * dt;

    if (this.sync.feedbackTimer > 0) this.sync.feedbackTimer = Math.max(0, this.sync.feedbackTimer - dt);
    if (this.sync.boostTimer > 0) this.sync.boostTimer = Math.max(0, this.sync.boostTimer - dt);
  }

  isArmInSyncZone(elapsed) {
    const deferentAngle = (elapsed * 0.28) % (Math.PI * 2);
    let diff = Math.abs(deferentAngle - (this.sync.zoneCenter + Math.PI * 2)) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    return diff <= this.sync.zoneHalfWidth;
  }

  triggerSync(elapsed) {
    if (this.isArmInSyncZone(elapsed)) {
      this.sync.feedbackText = "SYNC SUCCESS! PRESSURE SURGE ACTIVE";
      this.sync.feedbackColor = "#4ade80";
      this.sync.feedbackTimer = 2.0;
      this.sync.boostTimer = 3.0;
      return true;
    }
    this.sync.feedbackText = "SYNC MISSED! WAIT FOR ALIGNMENT";
    this.sync.feedbackColor = "#f87171";
    this.sync.feedbackTimer = 1.5;
    return false;
  }

  get isRetrograde() {
    return this.retrograde.direction < 0;
  }

  render(ctx, width, height, elapsed) {
    // Layer 1: Far celestial sky, nebula & stars
    this.#drawSkyLayer(ctx, width, height, elapsed);

    // Layer 2: Observatory dome ribs & distant planetary epicycle mechanism
    this.#drawObservatoryDome(ctx, width, height);
    this.#drawPlanetaryMechanism(ctx, width, height, elapsed);

    // Layer 3: Midground animated brass gears, copper pipes & pressure tanks
    this.#drawBackgroundGears(ctx, width, height, elapsed);
    this.#drawCopperPipes(ctx, width, height);
    this.#drawPressureTanks(ctx, width, height, elapsed);

    // Layer 4: Foreground walls, floor, platforms & interactive objects
    this.#drawWallsAndFloor(ctx, width, height);
    this.#drawPlatforms(ctx, width, height);
    this.#drawSafeZones(ctx, width, height);
    this.#drawInteractiveObjects(ctx, width, height, elapsed);
  }

  getSafeZones(width, height) {
    const floorY = height * 0.82;
    return [
      { x: width * 0.22, y: height * 0.68 + 12, w: width * 0.16, h: floorY - (height * 0.68 + 12), label: "SHADOW ALCOVE" },
      { x: width * 0.62, y: height * 0.68 + 12, w: width * 0.16, h: floorY - (height * 0.68 + 12), label: "SHADOW ALCOVE" },
    ];
  }

  /**
   * Returns AABB colliders in screen-space pixels for walls, floor, platforms, and obstacles.
   */
  getColliders(width, height) {
    const floorY = height * 0.82;
    const wallW = width * 0.035;
    return [
      // Floor
      { x: 0, y: floorY, w: width, h: height - floorY, type: "floor" },
      // Left & right observatory walls
      { x: 0, y: 0, w: wallW, h: floorY, type: "wall" },
      { x: width - wallW, y: 0, w: wallW, h: floorY, type: "wall" },
      // Elevated brass platforms + upper catwalk alternative route
      { x: width * 0.22, y: height * 0.68, w: width * 0.16, h: 12, type: "platform" },
      { x: width * 0.62, y: height * 0.68, w: width * 0.16, h: 12, type: "platform" },
      { x: width * 0.36, y: height * 0.54, w: width * 0.28, h: 10, type: "platform" },
      // Obstacles: left & right pressure tanks + central pedestal
      { x: width * 0.11 - 22, y: floorY - 110, w: 44, h: 110, type: "obstacle" },
      { x: width * 0.89 - 22, y: floorY - 110, w: 44, h: 110, type: "obstacle" },
      { x: width * 0.5 - 45, y: floorY - 26, w: 90, h: 26, type: "obstacle" },
    ];
  }

  #generateStarfield(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        nx: Math.random(),
        ny: Math.random() * 0.78,
        radius: 0.5 + Math.random() * 1.5,
        alpha: 0.2 + Math.random() * 0.7,
        twinkleSpeed: 0.6 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return stars;
  }

  #drawSkyLayer(ctx, width, height, elapsed) {
    const skyGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.35,
      20,
      width * 0.5,
      height * 0.48,
      Math.max(width, height) * 0.8
    );
    skyGrad.addColorStop(0, "#13293d");
    skyGrad.addColorStop(0.5, "#0b1a29");
    skyGrad.addColorStop(1, "#050b12");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    for (const s of this.stars) {
      const twinkle = 0.65 + 0.35 * Math.sin(elapsed * s.twinkleSpeed + s.phase);
      ctx.fillStyle = `rgba(242, 234, 215, ${s.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(s.nx * width, s.ny * height, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  #drawObservatoryDome(ctx, width, height) {
    const cx = width * 0.5;
    const cy = height * 0.85;
    const domeR = Math.min(width, height) * 0.72;

    ctx.save();
    ctx.strokeStyle = "rgba(122, 89, 34, 0.25)";
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, domeR * (0.25 + Math.abs(i) * 0.22), domeR, 0, Math.PI, 0);
      ctx.stroke();
    }
    // Activation Zone on deferent ring
    const inZone = this.isArmInSyncZone(elapsed);
    ctx.strokeStyle = inZone ? "rgba(74, 222, 128, 0.85)" : "rgba(92, 200, 255, 0.45)";
    ctx.lineWidth = inZone ? 6 : 4;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      baseR * 0.82,
      this.sync.zoneCenter - this.sync.zoneHalfWidth,
      this.sync.zoneCenter + this.sync.zoneHalfWidth
    );
    ctx.stroke();

    if (inZone) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SYNC READY [F]", 0, -baseR * 0.92);
    }

    if (this.sync.feedbackTimer > 0) {
      ctx.fillStyle = this.sync.feedbackColor;
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(this.sync.feedbackText, 0, baseR * 1.48);
    }

    ctx.restore();
  }

  #drawPlanetaryMechanism(ctx, width, height, elapsed) {
    const cx = width * 0.5;
    const cy = height * 0.42;
    const baseR = Math.min(width, height) * 0.24;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer celestial brass ring
    ctx.strokeStyle = "rgba(231, 198, 126, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 1.25, 0, Math.PI * 2);
    ctx.stroke();

    // Deferent ring
    ctx.strokeStyle = "rgba(197, 155, 72, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.82, 0, Math.PI * 2);
    ctx.stroke();

    // Central brass sun hub
    const sunGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, 14);
    sunGrad.addColorStop(0, "#ffe4a3");
    sunGrad.addColorStop(0.6, "#c59b48");
    sunGrad.addColorStop(1, "#6b4c1a");
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    // Epicycle arm 1 (Clockwise deferent)
    const deferentAngle = elapsed * 0.28;
    const px = Math.cos(deferentAngle) * baseR * 0.82;
    const py = Math.sin(deferentAngle) * baseR * 0.82;

    ctx.strokeStyle = "#c59b48";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(px, py);
    ctx.stroke();

    // Epicycle circle around planet 1
    const epiR = baseR * 0.28;
    ctx.strokeStyle = "rgba(184, 111, 67, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, epiR, 0, Math.PI * 2);
    ctx.stroke();

    // Planet 1 body
    ctx.fillStyle = "#4d7ea8";
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#e7c67e";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Secondary Epicycle Arm & Moon (Counterclockwise)
    const moonAngle = -elapsed * 1.15;
    const mx = px + Math.cos(moonAngle) * epiR;
    const my = py + Math.sin(moonAngle) * epiR;
    ctx.strokeStyle = "#b86f43";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(mx, my);
    ctx.stroke();

    ctx.fillStyle = "#d9d2c5";
    ctx.beginPath();
    ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Outer Epicycle Arm & Ringed Planet (Automatic Retrograde Reversal)
    const outerAngle = this.retrograde.angle + Math.PI * 0.7;
    const ox = Math.cos(outerAngle) * baseR * 1.25;
    const oy = Math.sin(outerAngle) * baseR * 1.25;
    ctx.strokeStyle = this.isRetrograde ? "#e06d44" : "rgba(231, 198, 126, 0.55)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ox, oy);
    ctx.stroke();

    ctx.fillStyle = "#c98a4b";
    ctx.beginPath();
    ctx.arc(ox, oy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#e7c67e";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(ox, oy, 13, 4, outerAngle * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    // Pre-reversal warning & retrograde status indicator
    const timeLeft = this.retrograde.period - this.retrograde.timer;
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    if (timeLeft <= 2.5) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 12);
      ctx.fillStyle = `rgba(255, 165, 60, ${0.55 + pulse * 0.45})`;
      ctx.fillText(`REVERSAL IN ${timeLeft.toFixed(1)}s`, 0, -baseR * 1.38);
    } else {
      ctx.fillStyle = this.isRetrograde ? "#ff7b54" : "#8ecae6";
      ctx.fillText(this.isRetrograde ? "RETROGRADE (CCW)" : "PROGRADE (CW)", 0, -baseR * 1.38);
    }

    // Activation Zone on deferent ring
    const inZone = this.isArmInSyncZone(elapsed);
    ctx.strokeStyle = inZone ? "rgba(74, 222, 128, 0.85)" : "rgba(92, 200, 255, 0.45)";
    ctx.lineWidth = inZone ? 6 : 4;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      baseR * 0.82,
      this.sync.zoneCenter - this.sync.zoneHalfWidth,
      this.sync.zoneCenter + this.sync.zoneHalfWidth
    );
    ctx.stroke();

    if (inZone) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SYNC READY [F]", 0, -baseR * 0.92);
    }

    if (this.sync.feedbackTimer > 0) {
      ctx.fillStyle = this.sync.feedbackColor;
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(this.sync.feedbackText, 0, baseR * 1.48);
    }

    ctx.restore();
  }

  #drawBackgroundGears(ctx, width, height, elapsed) {
    for (const g of this.gears) {
      this.#drawGear(
        ctx,
        g.nx * width,
        g.ny * height,
        g.r,
        g.teeth,
        elapsed * g.speed,
        g.color,
        g.rim
      );
    }
  }

  #drawGear(ctx, x, y, radius, teeth, angle, fill, rim) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = 0.45;

    ctx.fillStyle = fill;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;

    ctx.beginPath();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.35;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.85;
      const outer = radius + 8;
      if (i === 0) ctx.moveTo(Math.cos(a0) * radius, Math.sin(a0) * radius);
      ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
      ctx.lineTo(Math.cos(a2) * outer, Math.sin(a2) * outer);
      ctx.lineTo(Math.cos(a3) * radius, Math.sin(a3) * radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner hub
    ctx.fillStyle = "#0e1424";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Activation Zone on deferent ring
    const inZone = this.isArmInSyncZone(elapsed);
    ctx.strokeStyle = inZone ? "rgba(74, 222, 128, 0.85)" : "rgba(92, 200, 255, 0.45)";
    ctx.lineWidth = inZone ? 6 : 4;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      baseR * 0.82,
      this.sync.zoneCenter - this.sync.zoneHalfWidth,
      this.sync.zoneCenter + this.sync.zoneHalfWidth
    );
    ctx.stroke();

    if (inZone) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SYNC READY [F]", 0, -baseR * 0.92);
    }

    if (this.sync.feedbackTimer > 0) {
      ctx.fillStyle = this.sync.feedbackColor;
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(this.sync.feedbackText, 0, baseR * 1.48);
    }

    ctx.restore();
  }

  #drawCopperPipes(ctx, width, height) {
    const floorY = height * 0.82;
    const pipeY = height * 0.16;

    ctx.save();
    // Upper horizontal copper pipe
    const pipeGrad = ctx.createLinearGradient(0, pipeY - 7, 0, pipeY + 7);
    pipeGrad.addColorStop(0, "#753f20");
    pipeGrad.addColorStop(0.4, "#d48555");
    pipeGrad.addColorStop(1, "#5c2e14");

    ctx.fillStyle = pipeGrad;
    ctx.fillRect(0, pipeY - 7, width, 14);

    // Pipe flanges
    ctx.fillStyle = "#c59b48";
    for (let x = width * 0.15; x < width; x += width * 0.25) {
      ctx.fillRect(x - 4, pipeY - 11, 8, 22);
    }

    // Left & right vertical copper risers
    const vGradL = ctx.createLinearGradient(width * 0.06 - 7, 0, width * 0.06 + 7, 0);
    vGradL.addColorStop(0, "#753f20");
    vGradL.addColorStop(0.4, "#d48555");
    vGradL.addColorStop(1, "#5c2e14");
    ctx.fillStyle = vGradL;
    ctx.fillRect(width * 0.06 - 7, pipeY, 14, floorY - pipeY);
    ctx.fillRect(width * 0.94 - 7, pipeY, 14, floorY - pipeY);
    // Activation Zone on deferent ring
    const inZone = this.isArmInSyncZone(elapsed);
    ctx.strokeStyle = inZone ? "rgba(74, 222, 128, 0.85)" : "rgba(92, 200, 255, 0.45)";
    ctx.lineWidth = inZone ? 6 : 4;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      baseR * 0.82,
      this.sync.zoneCenter - this.sync.zoneHalfWidth,
      this.sync.zoneCenter + this.sync.zoneHalfWidth
    );
    ctx.stroke();

    if (inZone) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SYNC READY [F]", 0, -baseR * 0.92);
    }

    if (this.sync.feedbackTimer > 0) {
      ctx.fillStyle = this.sync.feedbackColor;
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(this.sync.feedbackText, 0, baseR * 1.48);
    }

    ctx.restore();
  }

  #drawPressureTanks(ctx, width, height, elapsed) {
    const floorY = height * 0.82;
    this.#drawSingleTank(ctx, width * 0.11, floorY, 44, 110, elapsed, 0.62);
    this.#drawSingleTank(ctx, width * 0.50, floorY, 44, 110, elapsed + 0.7, 0.54);
    this.#drawSingleTank(ctx, width * 0.89, floorY, 44, 110, elapsed + 1.4, 0.48);
  }

  #drawSingleTank(ctx, cx, floorY, w, h, elapsed, fillRatio) {
    const x = cx - w * 0.5;
    const y = floorY - h;

    ctx.save();
    // Tank body
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, "#4a3515");
    grad.addColorStop(0.35, "#b88a3e");
    grad.addColorStop(0.7, "#7a5922");
    grad.addColorStop(1, "#3b290e");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#e7c67e";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.stroke();

    // Sight glass
    const glassW = 10;
    const glassH = h * 0.55;
    const gx = cx - glassW * 0.5;
    const gy = y + h * 0.25;
    ctx.fillStyle = "#0b101b";
    ctx.fillRect(gx, gy, glassW, glassH);

    // Animated fluid level inside sight glass
    const wave = Math.sin(elapsed * 2.2) * 2;
    const fluidH = glassH * fillRatio + wave;
    ctx.fillStyle = "#3ba4d9";
    ctx.fillRect(gx + 1, gy + glassH - fluidH, glassW - 2, fluidH);

    // Top pressure dial
    ctx.fillStyle = "#f2ead7";
    ctx.beginPath();
    ctx.arc(cx, y - 14, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c59b48";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Dial needle
    const needleAngle = -Math.PI * 0.75 + Math.sin(elapsed * 1.3) * 0.4;
    ctx.strokeStyle = "#b83b2b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, y - 14);
    ctx.lineTo(cx + Math.cos(needleAngle) * 8, y - 14 + Math.sin(needleAngle) * 8);
    ctx.stroke();

    // Activation Zone on deferent ring
    const inZone = this.isArmInSyncZone(elapsed);
    ctx.strokeStyle = inZone ? "rgba(74, 222, 128, 0.85)" : "rgba(92, 200, 255, 0.45)";
    ctx.lineWidth = inZone ? 6 : 4;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      baseR * 0.82,
      this.sync.zoneCenter - this.sync.zoneHalfWidth,
      this.sync.zoneCenter + this.sync.zoneHalfWidth
    );
    ctx.stroke();

    if (inZone) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SYNC READY [F]", 0, -baseR * 0.92);
    }

    if (this.sync.feedbackTimer > 0) {
      ctx.fillStyle = this.sync.feedbackColor;
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(this.sync.feedbackText, 0, baseR * 1.48);
    }

    ctx.restore();
  }

  #drawWallsAndFloor(ctx, width, height) {
    const floorY = height * 0.82;

    // Observatory stone/brass floor
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
    floorGrad.addColorStop(0, "#232a3b");
    floorGrad.addColorStop(0.15, "#171c28");
    floorGrad.addColorStop(1, "#0b0e16");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, width, height - floorY);

    // Brass floor trim
    ctx.fillStyle = "#c59b48";
    ctx.fillRect(0, floorY - 3, width, 4);

    // Side observatory pillars
    ctx.fillStyle = "#161b29";
    ctx.fillRect(0, 0, width * 0.035, floorY);
    ctx.fillRect(width * 0.965, 0, width * 0.035, floorY);
    ctx.fillStyle = "#7a5922";
    ctx.fillRect(width * 0.035 - 2, 0, 2, floorY);
    ctx.fillRect(width * 0.965, 0, 2, floorY);
  }

  #drawPlatforms(ctx, width, height) {
    const platforms = [
      { x: width * 0.22, y: height * 0.68, w: width * 0.16, h: 12 },
      { x: width * 0.62, y: height * 0.68, w: width * 0.16, h: 12 },
      { x: width * 0.36, y: height * 0.54, w: width * 0.28, h: 10 },
    ];

    for (const p of platforms) {
      const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      grad.addColorStop(0, "#c59b48");
      grad.addColorStop(0.4, "#8a6627");
      grad.addColorStop(1, "#4a3512");
      ctx.fillStyle = grad;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Rivets
      ctx.fillStyle = "#e7c67e";
      for (let rx = p.x + 10; rx < p.x + p.w - 6; rx += 22) {
        ctx.beginPath();
        ctx.arc(rx, p.y + p.h * 0.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  #drawSafeZones(ctx, width, height) {
    const zones = this.getSafeZones(width, height);
    ctx.save();
    for (const z of zones) {
      ctx.fillStyle = "rgba(8, 12, 22, 0.55)";
      ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.strokeStyle = "rgba(74, 222, 128, 0.25)";
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(z.x, z.y, z.w, z.h);
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(74, 222, 128, 0.65)";
      ctx.font = "9px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SAFE ZONE", z.x + z.w * 0.5, z.y + 14);
    }
    ctx.restore();
  }

  #drawInteractiveObjects(ctx, width, height, elapsed) {
    const floorY = height * 0.82;
    const cx = width * 0.5;

    // Central brass manometer pedestal (interactive-ready)
    ctx.save();
    ctx.fillStyle = "#5c4318";
    ctx.strokeStyle = "#e7c67e";
    ctx.lineWidth = 1.5;
    ctx.fillRect(cx - 45, floorY - 26, 90, 26);
    ctx.strokeRect(cx - 45, floorY - 26, 90, 26);

    // Valve wheel on left platform
    const vx = width * 0.30;
    const vy = height * 0.68 - 18;
    ctx.save();
    ctx.translate(vx, vy);
    ctx.rotate(Math.sin(elapsed * 0.8) * 0.25);
    ctx.strokeStyle = "#cf8659";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.moveTo(0, -12);
    ctx.lineTo(0, 12);
    ctx.stroke();
    // Activation Zone on deferent ring
    const inZone = this.isArmInSyncZone(elapsed);
    ctx.strokeStyle = inZone ? "rgba(74, 222, 128, 0.85)" : "rgba(92, 200, 255, 0.45)";
    ctx.lineWidth = inZone ? 6 : 4;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      baseR * 0.82,
      this.sync.zoneCenter - this.sync.zoneHalfWidth,
      this.sync.zoneCenter + this.sync.zoneHalfWidth
    );
    ctx.stroke();

    if (inZone) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SYNC READY [F]", 0, -baseR * 0.92);
    }

    if (this.sync.feedbackTimer > 0) {
      ctx.fillStyle = this.sync.feedbackColor;
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(this.sync.feedbackText, 0, baseR * 1.48);
    }

    ctx.restore();

    // Activation Zone on deferent ring
    const inZone = this.isArmInSyncZone(elapsed);
    ctx.strokeStyle = inZone ? "rgba(74, 222, 128, 0.85)" : "rgba(92, 200, 255, 0.45)";
    ctx.lineWidth = inZone ? 6 : 4;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      baseR * 0.82,
      this.sync.zoneCenter - this.sync.zoneHalfWidth,
      this.sync.zoneCenter + this.sync.zoneHalfWidth
    );
    ctx.stroke();

    if (inZone) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SYNC READY [F]", 0, -baseR * 0.92);
    }

    if (this.sync.feedbackTimer > 0) {
      ctx.fillStyle = this.sync.feedbackColor;
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(this.sync.feedbackText, 0, baseR * 1.48);
    }

    ctx.restore();
  }
}
