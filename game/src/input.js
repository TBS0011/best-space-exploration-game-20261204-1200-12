// Keyboard and mouse input. Keys are tracked by code so WASD and arrows both work;
// the mouse reports canvas coordinates in the 1280x720 logical view, and a click is
// delivered once, as an event the game loop consumes.

import { VIEW } from './config.js';

/**
 * Build the input state for `canvas`. Returns an object the game reads each step:
 * `thrust` (a unit vector from the held keys), `clicked` (the last click's logical
 * position, or null once consumed), `pressed` (keys tapped since the last step) and
 * `mouse` (the current logical pointer position).
 */
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const input = {
    keys,
    pressed,
    mouse: { x: VIEW.width / 2, y: VIEW.height / 2 },
    clicked: null,
    thrust: { x: 0, y: 0 },
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    pressed.add(event.code);
    if (KEYMAP[event.code] || event.code === 'Space') event.preventDefault();
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    input.mouse = toLogical(event);
  });
  canvas.addEventListener('mousedown', (event) => {
    input.mouse = toLogical(event);
    input.clicked = { ...input.mouse, button: event.button };
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return input;
}

/** Read the held thrust keys into a unit vector; call once per step. */
export function readThrust(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.hypot(x, y);
    x *= inv;
    y *= inv;
  }
  input.thrust.x = x;
  input.thrust.y = y;
  return input.thrust;
}

/** True once if `code` was tapped since the last call to `endStep`. */
export function wasPressed(input, code) {
  return input.pressed.has(code);
}

/** Clear the per-step edge state (tapped keys and the click) after a step. */
export function endStep(input) {
  input.pressed.clear();
  input.clicked = null;
}
