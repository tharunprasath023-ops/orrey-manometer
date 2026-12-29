import { PHYSICS_CONSTANTS } from "./physics.js";

/**
 * Interconnected Pressure Tanks & Manometer System (Phase 4):
 * - Individual pressure values (kPa) per tank
 * - Pressure transfer & equalization calculations
 * - Animated pressure gauges with needles
 * - U-tube manometer fluid column difference (Δh = ΔP / ρg)
 * - Pressure limits & warning indicators
 */
export class ManometerSystem {
  constructor() {
    this.tanks = [
      { id: "T1", label: "TANK A", pressure: 150, capacity: 180, target: 95, warningLimit: 140, maxLimit: 180, nx: 0.11 },
      { id: "T2", label: "TANK B", pressure: 110, capacity: 150, target: 95, warningLimit: 125, maxLimit: 150, nx: 0.37 },
      { id: "T3", label: "TANK C", pressure: 70, capacity: 160, target: 95, warningLimit: 130, maxLimit: 160, nx: 0.63 },
      { id: "T4", label: "TANK D", pressure: 50, capacity: 140, target: 95, warningLimit: 115, maxLimit: 140, nx: 0.89 },
    ];
    this.pipes = [
      { from: 0, to: 1, valveIdx: 0, resistance: 1.0, flowDir: 0 },
      { from: 1, to: 2, valveIdx: 1, resistance: 1.2, flowDir: 0 },
      { from: 2, to: 3, valveIdx: 2, resistance: 0.9, flowDir: 0 },
      { from: 0, to: 3, valveIdx: 3, resistance: 1.5, flowDir: 0 },
    ];
    this.valves = [
      { id: 1, label: "V1", state: "OPEN", angle: Math.PI, targetAngle: Math.PI, nx: 0.24 },
      { id: 2, label: "V2", state: "PARTIAL", angle: Math.PI * 0.5, targetAngle: Math.PI * 0.5, nx: 0.50 },
      { id: 3, label: "V3", state: "CLOSED", angle: 0, targetAngle: 0, nx: 0.76 },
      { id: 4, label: "V4", state: "CLOSED", angle: 0, targetAngle: 0, nx: 0.50 },
    ];
    this.transferRate = 0.55; // equalization rate constant
    this.flowPhase = 0;
    this.isBalanced = false;
  }

  cycleValve(index = 1) {
    const valve = this.valves[index];
    if (!valve) return;
    const order = ["CLOSED", "PARTIAL", "OPEN"];
    const angleMap = { CLOSED: 0, PARTIAL: Math.PI * 0.5, OPEN: Math.PI };
    const next = (order.indexOf(valve.state) + 1) % order.length;
    valve.state = order[next];
    valve.targetAngle = angleMap[valve.state];
  }

  get effectiveFlowFactor() {
    const map = { CLOSED: 0, PARTIAL: 0.5, OPEN: 1 };
    const factors = this.valves.map((v) => map[v.state] ?? 0);
    return Math.min(...factors);
  }

  update(dt, retrogradeActive = false, syncBoost = false) {
    const map = { CLOSED: 0, PARTIAL: 0.5, OPEN: 1 };
    const retroBoost = (retrogradeActive ? 1.5 : 1.0) * (syncBoost ? 2.0 : 1.0);

    // Smoothly rotate valve wheels toward targetAngle
    for (const v of this.valves) {
      v.angle += (v.targetAngle - v.angle) * Math.min(1, dt * 8);
    }

    // Multi-tank pressure distribution with pipe resistance & flow direction
    let totalDiff = 0;
    for (const p of this.pipes) {
      const tA = this.tanks[p.from];
      const tB = this.tanks[p.to];
      const f = map[this.valves[p.valveIdx]?.state] ?? 0;
      const diff = tA.pressure - tB.pressure;
      totalDiff += Math.abs(diff);
      if (f > 0 && Math.abs(diff) > 0.05) {
        const rate = (this.transferRate * retroBoost * f) / p.resistance;
        const transfer = diff * rate * dt;
        tA.pressure -= transfer;
        tB.pressure += transfer;
        p.flowDir = Math.sign(diff);
      } else {
        p.flowDir = 0;
      }
    }

    if (this.effectiveFlowFactor > 0) {
      this.flowPhase += Math.min(totalDiff * 0.04, 4) * dt;
    }

    // Clamp to individual tank capacity bounds
    for (const t of this.tanks) {
      t.pressure = Math.max(0, Math.min(t.capacity, t.pressure));
    }

    // Simultaneous pressure objectives: all tanks within 5.0 kPa of their target
    this.isBalanced = this.tanks.every((t) => Math.abs(t.pressure - t.target) <= 5.0);
  }

  render(ctx, width, height, elapsed) {
    const floorY = height * 0.82;
    const pipeY = floorY - 55;
    const leftX = width * this.tanks[0].nx;
    const rightX = width * this.tanks[1].nx;
    const cx = width * 0.5;

    this.#drawInterconnectingPipe(ctx, leftX + 22, rightX - 22, pipeY, elapsed);
    this.#drawUTubeManometer(ctx, cx, floorY - 26);

    for (const tank of this.tanks) {
      this.#drawTankGauge(ctx, width * tank.nx, floorY - 124, tank, elapsed);
    }
  }

  #drawInterconnectingPipe(ctx, x1, x2, y, elapsed) {
    ctx.save();
    // Copper pipe
    const grad = ctx.createLinearGradient(0, y - 6, 0, y + 6);
    grad.addColorStop(0, "#6e3a1c");
    grad.addColorStop(0.5, "#d48555");
    grad.addColorStop(1, "#4f2610");
    ctx.fillStyle = grad;
    ctx.fillRect(x1, y - 5, x2 - x1, 10);

    // Animated flow indicators when effective flow > 0 and pressure differs
    const diff = Math.abs(this.tanks[0].pressure - this.tanks[1].pressure);
    const flow = this.effectiveFlowFactor;
    if (flow > 0 && diff > 0.5) {
      ctx.fillStyle = flow < 1 ? "rgba(231, 198, 126, 0.8)" : "rgba(92, 200, 255, 0.75)";
      const span = x2 - x1;
      for (let i = 0; i < 8; i++) {
        const t = ((i / 8 + this.flowPhase * 0.25) % 1 + 1) % 1;
        const px = x1 + t * span;
        ctx.beginPath();
        ctx.arc(px, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Multiple interactive rotating valve wheels (V1, V2, V3)
    const colorMap = { CLOSED: "#b83b2b", PARTIAL: "#d99b26", OPEN: "#3ba4d9" };
    this.valves.forEach((v) => {
      const vx = x1 + (x2 - x1) * ((v.nx - 0.11) / 0.78);
      ctx.save();
      ctx.translate(vx, y);
      ctx.rotate(v.angle);
      ctx.fillStyle = colorMap[v.state];
      ctx.strokeStyle = "#e7c67e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating spoke bar
      ctx.strokeStyle = "#f2ead7";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(9, 0);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#f2ead7";
      ctx.font = "10px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${v.label}: ${v.state} [${v.id}]`, vx, y - 16);
    });
    ctx.restore();
  }

  #drawUTubeManometer(ctx, cx, baseY) {
    const diffPa = (this.tanks[0].pressure - this.tanks[1].pressure) * 1000;
    const rawH = diffPa / (PHYSICS_CONSTANTS.MERCURY_DENSITY * PHYSICS_CONSTANTS.GRAVITY);
    const offsetPx = Math.max(-28, Math.min(28, rawH * 35));

    ctx.save();
    ctx.strokeStyle = "rgba(231, 198, 126, 0.65)";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 18, baseY - 68);
    ctx.lineTo(cx - 18, baseY - 12);
    ctx.arc(cx, baseY - 12, 18, Math.PI, 0, true);
    ctx.lineTo(cx + 18, baseY - 68);
    ctx.stroke();

    // Mercury/fluid columns
    ctx.strokeStyle = "#5cc8ff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 18, baseY - 38 + offsetPx);
    ctx.lineTo(cx - 18, baseY - 12);
    ctx.arc(cx, baseY - 12, 18, Math.PI, 0, true);
    ctx.lineTo(cx + 18, baseY - 38 - offsetPx);
    ctx.stroke();
    ctx.restore();
  }

  #drawTankGauge(ctx, cx, cy, tank, elapsed) {
    const isWarning = tank.pressure >= tank.warningLimit;
    const pulse = isWarning ? 0.5 + 0.5 * Math.sin(elapsed * 8) : 0;

    ctx.save();
    // Warning glow
    if (isWarning) {
      ctx.fillStyle = `rgba(220, 60, 45, ${0.25 + pulse * 0.35})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gauge dial
    ctx.fillStyle = "#f2ead7";
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isWarning ? "#e04836" : "#c59b48";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Animated needle mapped from 0..maxLimit -> -135deg..+135deg
    const ratio = tank.pressure / tank.maxLimit;
    const angle = (-Math.PI * 0.75) + ratio * (Math.PI * 1.5);
    ctx.strokeStyle = "#b83b2b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * 11, cy + Math.sin(angle) * 11);
    ctx.stroke();

    // Numeric readout & warning label
    ctx.fillStyle = isWarning ? "#ff6b5b" : "#e7c67e";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${tank.label}: ${tank.pressure.toFixed(1)} kPa`, cx, cy - 24);
    if (isWarning) {
      ctx.fillText("HIGH PRESSURE!", cx, cy - 38);
    }
    ctx.restore();
  }
}
