// ASTRAL DRIFT — keyboard and mouse. Keys are read as a held set so
// the loop sees smooth holds, and one-shot presses are queued for
// menus (dock, pause, mute) so a single tap fires once.

function newInput() {
  return {
    keys: new Set(),
    pressed: [],     // one-shot codes consumed by the loop each frame
    mouse: { x: 0, y: 0, down: false, clicked: false },
  };
}

const KEYMAP = {
  KeyW: 'thrust', ArrowUp: 'thrust',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyS: 'brake', ArrowDown: 'brake',
  Space: 'scan',
  KeyF: 'survey',
  KeyE: 'interact',
  KeyP: 'pause', Escape: 'pause',
  KeyM: 'mute',
  KeyR: 'restart',
};

function bindInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!input.keys.has(action)) input.pressed.push(action);
    input.keys.add(action);
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) input.keys.delete(action);
  });
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - r.left;
    input.mouse.y = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - r.left;
    input.mouse.y = e.clientY - r.top;
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
}

// The control snapshot the physics step reads this frame.
function readControls(input) {
  return {
    thrust: input.keys.has('thrust'),
    left: input.keys.has('left'),
    right: input.keys.has('right'),
    brake: input.keys.has('brake'),
    scan: input.keys.has('scan'),
    survey: input.keys.has('survey'),
  };
}

// Was this one-shot action pressed since the last frame? Consumes it.
function wasPressed(input, action) {
  const i = input.pressed.indexOf(action);
  if (i < 0) return false;
  input.pressed.splice(i, 1);
  return true;
}

function endFrameInput(input) {
  input.pressed.length = 0;
  input.mouse.clicked = false;
}
