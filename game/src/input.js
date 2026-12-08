// Keyboard and mouse, read once a frame. The game never asks for a key by its browser name
// outside this file: the rest of the code asks isDown('sprint') and stays readable.

const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  pass: ['Space'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  shoot: ['KeyJ'],
  switch: ['Tab'],
  pause: ['KeyP', 'Escape'],
  restart: ['KeyR'],
  mute: ['KeyM'],
};

export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.held = new Set();
    this.mouse = { x: canvas.width / 2, y: canvas.height / 2, down: false, clicked: false };
    this.canvas = canvas;
    const scale = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) * canvas.width) / r.width, y: ((e.clientY - r.top) * canvas.height) / r.height };
    };
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
      if (!this.down.has(e.code)) this.held.add(e.code);
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
    canvas.addEventListener('mousemove', (e) => Object.assign(this.mouse, scale(e)));
    canvas.addEventListener('mousedown', (e) => {
      Object.assign(this.mouse, scale(e));
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => (this.mouse.down = false));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  isDown(action) {
    return KEYS[action].some((code) => this.down.has(code));
  }

  /** True once per physical press: read it, and the press is spent. */
  pressed(action) {
    for (const code of KEYS[action]) {
      if (this.held.has(code)) {
        this.held.delete(code);
        return true;
      }
    }
    return false;
  }

  axis() {
    const x = (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0);
    const y = (this.isDown('down') ? 1 : 0) - (this.isDown('up') ? 1 : 0);
    if (x && y) {
      const k = Math.SQRT1_2;
      return { x: x * k, y: y * k };
    }
    return { x, y };
  }

  endFrame() {
    this.held.clear();
    this.mouse.clicked = false;
  }
}
