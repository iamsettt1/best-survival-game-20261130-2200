// Emberfall Vale — keyboard and mouse state. One shared input object: the
// game loop reads it, the crafting menu and the title screen listen to it, and
// the render code uses the mouse position to aim the spear swing.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false, // consumed by the loop once per frame
    pressedKeys: new Set(), // keys pressed since the last frame, consumed too
    aimX: 0,
    aimY: -1,
  };

  const keyName = (e) => e.key.length === 1 ? e.key.toLowerCase() : e.key;

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }
    const k = keyName(e);
    if (!input.keys.has(k)) input.pressedKeys.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(keyName(e)));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - rect.left;
    input.mouseY = e.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    input.mouseDown = true;
    input.clicked = true;
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });

  input.isDown = (k) => input.keys.has(k);
  input.wasPressed = (k) => input.pressedKeys.has(k);
  input.moving = () => ({
    x: (input.isDown('d') || input.isDown('ArrowRight') ? 1 : 0)
      - (input.isDown('a') || input.isDown('ArrowLeft') ? 1 : 0),
    y: (input.isDown('s') || input.isDown('ArrowDown') ? 1 : 0)
      - (input.isDown('w') || input.isDown('ArrowUp') ? 1 : 0),
  });
  input.consumeFrame = () => {
    input.clicked = false;
    input.pressedKeys.clear();
  };
  return input;
}
