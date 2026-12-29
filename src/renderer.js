import { Environment } from "./environment.js";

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
    this.environment = new Environment();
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

    this.environment.render(ctx, width, height, state.elapsed);
    if (state.manometer) {
      state.manometer.render(ctx, width, height, state.elapsed);
      if (state.manometer.isBalanced) {
        this.#drawVictoryBanner(ctx, width, height, state.manometer.tanks[0].pressure);
      }
    }
    if (state.obstacles) {
      state.obstacles.render(ctx, width, height);
    }
    if (state.soundSystem) {
      state.soundSystem.render(ctx);
    }
    if (state.sentries) {
      for (const s of state.sentries) {
        s.render(ctx);
      }
      if (state.sentries.some((s) => s.playerCaught)) {
        this.#drawFailureBanner(ctx, width, height);
      }
    }
    if (state.player) {
      state.player.render(ctx);
    }
    this.#drawCoordinateAxes(ctx, width, height);

    ctx.restore();
  }

  #drawCoordinateAxes(ctx, width, height) {
    const cx = width * 0.5;
    const cy = height * 0.5;

    ctx.save();
    ctx.strokeStyle = "rgba(197, 155, 72, 0.10)";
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

  #drawVictoryBanner(ctx, width, height, balancedPressure) {
    const w = 360;
    const h = 64;
    const x = width * 0.5 - w * 0.5;
    const y = height * 0.16;

    ctx.save();
    ctx.fillStyle = "rgba(13, 18, 30, 0.9)";
    ctx.strokeStyle = "#e7c67e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e7c67e";
    ctx.font = "bold 14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("LEVEL 1 COMPLETE — PRESSURE BALANCED", width * 0.5, y + 26);

    ctx.fillStyle = "#f2ead7";
    ctx.font = "12px monospace";
    ctx.fillText(`Equilibrium reached at ${balancedPressure.toFixed(1)} kPa`, width * 0.5, y + 46);
    ctx.restore();
  }

  #drawFailureBanner(ctx, width, height) {
    const w = 380;
    const h = 64;
    const x = width * 0.5 - w * 0.5;
    const y = height * 0.28;

    ctx.save();
    ctx.fillStyle = "rgba(30, 10, 12, 0.92)";
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fca5a5";
    ctx.font = "bold 14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("DETECTED BY SENTRY!", width * 0.5, y + 26);

    ctx.fillStyle = "#f2ead7";
    ctx.font = "12px monospace";
    ctx.fillText("Press [R] to retry from Safe Zone", width * 0.5, y + 46);
    ctx.restore();
  }
}
