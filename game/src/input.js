// input.js — keyboard and mouse, read once a frame. Movement is polled; the one-shot keys (digits,
// restart, mute, pause) are drained at the end of each frame so nothing repeats.

const KEY_MAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.just = new Set();
    this.mouse = { x: -999, y: -999, down: false, inside: false };
    this.rightPressed = false;

    window.addEventListener('keydown', (event) => {
      if (!this.keys.has(event.code)) this.just.add(event.code);
      this.keys.add(event.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
    });

    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
      this.mouse.inside = true;
    });
    canvas.addEventListener('pointerleave', () => {
      this.mouse.inside = false;
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
      if (event.button === 2) {
        this.rightPressed = true;
      } else {
        this.mouse.down = true;
      }
      event.preventDefault();
    });
    window.addEventListener('pointerup', (event) => {
      if (event.button !== 2) this.mouse.down = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** Grid direction for the wasd keys, in the isometric screen frame. */
  direction() {
    let x = 0;
    let z = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) {
      x -= 1;
      z -= 1;
    }
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) {
      x += 1;
      z += 1;
    }
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) {
      x -= 1;
      z += 1;
    }
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) {
      x += 1;
      z -= 1;
    }
    return { x, z };
  }

  pressed(code) {
    return this.just.has(code);
  }

  endFrame() {
    this.just.clear();
    this.rightPressed = false;
  }
}
