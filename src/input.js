// Keyboard + pointer input. The game reads plain state each frame; the
// renderer owns the on-screen buttons and reports their presses through
// the `pad` object here.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // live edge set, filled by event handlers
    this.framePressed = new Set(); // snapshot taken at the start of a frame
    this.frameClicked = false;
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    // Virtual on-screen controls, set by the renderer hit test.
    this.pad = { up: false, down: false, left: false, right: false, shoot: false, pass: false, sprint: false };
    this.padPressed = { shoot: false, pass: false };
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pad.up = this.pad.down = this.pad.left = this.pad.right = false;
      this.pad.shoot = this.pad.pass = this.pad.sprint = false;
    });
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * 960;
      this.mouse.y = ((e.clientY - r.top) / r.height) * 540;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * 960;
      this.mouse.y = ((e.clientY - r.top) / r.height) * 540;
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
  }

  down(code) {
    return this.keys.has(code);
  }

  // The frame reads this snapshot, never the live set: an event that
  // arrives while the frame is running lands in the live set and is taken
  // by the next frame instead of being lost between the check and the clear.
  wasPressed(code) {
    return this.framePressed.has(code);
  }

  // Snapshot the live edge set for this frame. Called first in the loop.
  beginFrame() {
    this.framePressed = this.pressed;
    this.pressed = new Set();
    this.frameClicked = this.mouse.clicked;
    this.mouse.clicked = false;
  }

  // Movement vector from keys or the on-screen D-pad, normalised.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.down('KeyA') || this.down('ArrowLeft') || this.pad.left) x -= 1;
    if (this.down('KeyD') || this.down('ArrowRight') || this.pad.right) x += 1;
    if (this.down('KeyW') || this.down('ArrowUp') || this.pad.up) y -= 1;
    if (this.down('KeyS') || this.down('ArrowDown') || this.pad.down) y += 1;
    if (x !== 0 && y !== 0) {
      x *= 0.7071;
      y *= 0.7071;
    }
    return { x, y };
  }

  get sprint() {
    return this.down('ShiftLeft') || this.down('ShiftRight') || this.pad.sprint;
  }

  get shootPressed() {
    return this.wasPressed('Space') || this.padPressed.shoot;
  }

  get passPressed() {
    return this.wasPressed('KeyJ') || this.padPressed.pass;
  }

  get throughPressed() {
    return this.wasPressed('KeyK');
  }

  get switchNext() {
    return this.wasPressed('KeyE');
  }

  get switchPrev() {
    return this.wasPressed('KeyQ');
  }
}
