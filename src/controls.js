/**
 * Player controls module: tracks pointer (mouse/touch) and keyboard state.
 */
export class Controls {
  constructor(canvas, renderer) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.pointer = {
      screenX: 0,
      screenY: 0,
      worldX: 0,
      worldY: 0,
      isDown: false,
    };
    this.keys = new Set();

    this.#bindEvents();
  }

  #bindEvents() {
    this.canvas.addEventListener("pointermove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.screenX = e.clientX - rect.left;
      this.pointer.screenY = e.clientY - rect.top;
      const world = this.renderer.screenToWorld(
        this.pointer.screenX,
        this.pointer.screenY
      );
      this.pointer.worldX = world.x;
      this.pointer.worldY = world.y;
    });

    this.canvas.addEventListener("pointerdown", () => {
      this.pointer.isDown = true;
    });

    window.addEventListener("pointerup", () => {
      this.pointer.isDown = false;
    });

    window.addEventListener("keydown", (e) => {
      this.keys.add(e.code);
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });
  }
}
