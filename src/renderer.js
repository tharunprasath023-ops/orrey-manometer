/**
 * Coordinate system & Brass Celestial Observatory renderer.
 * World space is centered at (0, 0) with +X right and +Y up.
 * Logical unit scale adapts to the smaller viewport dimension.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.unitScale = 100; // pixels per 1.0 world unit
    this.stars = this.#generateStarfield(140);
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.unitScale = Math.min(this.width, this.height) * 0.18;
  }

  screenToWorld(screenX, screenY) {
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    return {
      x: (screenX - cx) / this.unitScale,
      y: -(screenY - cy) / this.unitScale,
    };
  }

  worldToScreen(worldX, worldY) {
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    return {
      x: cx + worldX * this.unitScale,
      y: cy - worldY * this.unitScale,
    };
  }

  render(state) {
    const { ctx, width, height, dpr } = this;
    ctx.save();
    ctx.scale(dpr, dpr);

    this.#drawCelestialBackground(ctx, width, height, state.elapsed);
    this.#drawAstrolabeRings(ctx, width, height, state.elapsed);
    this.#drawCoordinateAxes(ctx, width, height);

    ctx.restore();
  }

  #generateStarfield(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        nx: Math.random(),
        ny: Math.random(),
        radius: 0.5 + Math.random() * 1.4,
        alpha: 0.2 + Math.random() * 0.65,
        twinkleSpeed: 0.6 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return stars;
  }

  #drawCelestialBackground(ctx, width, height, elapsed) {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      20,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.75
    );
    grad.addColorStop(0, "#151c2e");
    grad.addColorStop(0.55, "#0d1220");
    grad.addColorStop(1, "#070910");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    for (const s of this.stars) {
      const twinkle = 0.65 + 0.35 * Math.sin(elapsed * s.twinkleSpeed + s.phase);
      ctx.fillStyle = `rgba(242, 234, 215, ${s.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(s.nx * width, s.ny * height, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  #drawAstrolabeRings(ctx, width, height, elapsed) {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const baseR = Math.min(width, height) * 0.36;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer burnished brass ring
    ctx.strokeStyle = "rgba(197, 155, 72, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.stroke();

    // Inner epicycle ring
    ctx.strokeStyle = "rgba(231, 198, 126, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.68, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating degree ticks
    ctx.save();
    ctx.rotate(elapsed * 0.03);
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const isMajor = deg % 30 === 0;
      const inner = baseR - (isMajor ? 12 : 5);
      ctx.strokeStyle = isMajor
        ? "rgba(231, 198, 126, 0.42)"
        : "rgba(197, 155, 72, 0.18)";
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
      ctx.lineTo(Math.cos(rad) * baseR, Math.sin(rad) * baseR);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  #drawCoordinateAxes(ctx, width, height) {
    const cx = width * 0.5;
    const cy = height * 0.5;

    ctx.save();
    ctx.strokeStyle = "rgba(197, 155, 72, 0.12)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);

    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(width, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, height);
    ctx.stroke();

    ctx.restore();
  }
}
