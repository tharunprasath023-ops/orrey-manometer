/**
 * Main player character (Steampunk Observatory Engineer)
 * with WASD / Arrow key movement, AABB collision detection,
 * and idle & walking animations.
 */
export class Player {
  constructor(x = 300, y = 200) {
    this.w = 28;
    this.h = 48;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.speed = 240;
    this.jumpForce = -430;
    this.gravity = 1100;
    this.onGround = false;
    this.facing = 1; // 1 = right, -1 = left
    this.animTime = 0;
    this.state = "idle";
  }

  update(dt, controls, colliders) {
    const keys = controls.keys;
    let moveX = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) moveX -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) moveX += 1;

    this.vx = moveX * this.speed;
    if (moveX !== 0) {
      this.facing = moveX;
      this.state = "walk";
    } else {
      this.state = "idle";
    }

    if ((keys.has("KeyW") || keys.has("ArrowUp") || keys.has("Space")) && this.onGround) {
      this.vy = this.jumpForce;
      this.onGround = false;
    }

    this.vy += this.gravity * dt;

    // Horizontal movement & collision
    this.x += this.vx * dt;
    for (const c of colliders) {
      if (this.#intersects(this.x, this.y, this.w, this.h, c)) {
        if (this.vx > 0) this.x = c.x - this.w;
        else if (this.vx < 0) this.x = c.x + c.w;
      }
    }

    // Vertical movement & collision
    this.y += this.vy * dt;
    this.onGround = false;
    for (const c of colliders) {
      if (this.#intersects(this.x, this.y, this.w, this.h, c)) {
        if (this.vy > 0) {
          this.y = c.y - this.h;
          this.vy = 0;
          this.onGround = true;
        } else if (this.vy < 0) {
          this.y = c.y + c.h;
          this.vy = 0;
        }
      }
    }

    this.animTime += dt * (this.state === "walk" ? 9 : 3);
  }

  render(ctx) {
    const cx = this.x + this.w * 0.5;
    const baseY = this.y + this.h;
    const isWalking = this.state === "walk";
    const bob = isWalking ? Math.abs(Math.sin(this.animTime)) * 2.5 : Math.sin(this.animTime) * 1.2;
    const legSwing = isWalking ? Math.sin(this.animTime) * 6 : 0;
    const armSwing = isWalking ? -Math.sin(this.animTime) * 5 : 0;

    ctx.save();
    ctx.translate(cx, baseY - bob);
    ctx.scale(this.facing, 1);

    // Legs
    ctx.strokeStyle = "#3a2c1e";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-4, -16);
    ctx.lineTo(-4 + legSwing, 0);
    ctx.moveTo(4, -16);
    ctx.lineTo(4 - legSwing, 0);
    ctx.stroke();

    // Coat / Torso
    ctx.fillStyle = "#5b3b24";
    ctx.strokeStyle = "#c59b48";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-10, -34, 20, 20, 4);
    ctx.fill();
    ctx.stroke();

    // Arm
    ctx.strokeStyle = "#7a5233";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(armSwing, -18);
    ctx.stroke();

    // Head
    ctx.fillStyle = "#e8c8a0";
    ctx.beginPath();
    ctx.arc(0, -41, 8, 0, Math.PI * 2);
    ctx.fill();

    // Brass goggles
    ctx.fillStyle = "#3ba4d9";
    ctx.strokeStyle = "#e7c67e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(4, -42, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  #intersects(x, y, w, h, c) {
    return x < c.x + c.w && x + w > c.x && y < c.y + c.h && y + h > c.y;
  }
}
