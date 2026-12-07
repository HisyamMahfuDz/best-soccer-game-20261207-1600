// Keyboard + mouse input. No libraries, no network — plain DOM events.
// Keys are tracked as a set so diagonal movement and sprint work together.

/** Create the input state and attach its listeners to the window/canvas. */
export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    shootQueued: null, // {x, y} in canvas pixels, consumed by the game loop
    passQueued: false,
    restartQueued: false,
    pauseQueued: false,
  };

  const KEYMAP = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    KeyW: 'up',
    KeyA: 'left',
    KeyS: 'down',
    KeyD: 'right',
    ShiftLeft: 'sprint',
    ShiftRight: 'sprint',
  };

  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (action) {
      input.keys.add(action);
      e.preventDefault();
      return;
    }
    if (e.code === 'Space') {
      // Ignore key auto-repeat so one press is exactly one pass.
      if (!e.repeat) input.passQueued = true;
      e.preventDefault();
    } else if (e.code === 'KeyR') {
      input.restartQueued = true;
    } else if (e.code === 'KeyP') {
      input.pauseQueued = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) input.keys.delete(action);
  });
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.shootQueued = { x: input.mouseX, y: input.mouseY };
  });

  return input;
}

/** The movement vector from the keys currently held, normalised. */
export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('left')) x -= 1;
  if (input.keys.has('right')) x += 1;
  if (input.keys.has('up')) y -= 1;
  if (input.keys.has('down')) y += 1;
  if (x !== 0 && y !== 0) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }
  return { x, y };
}
