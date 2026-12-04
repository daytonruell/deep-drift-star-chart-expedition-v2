// Keyboard and mouse input. Keys drive thrust and scanning; a mouse click
// drops a navigation waypoint on the chart (and the minimap), and the
// overlay buttons are ordinary DOM buttons wired up in main.js.

export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    scan: false,
    waypoint: null,
    mouseX: 0,
    mouseY: 0,
  };

  const keyMap = {
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowUp: "up", KeyW: "up",
    ArrowDown: "down", KeyS: "down",
    KeyE: "scan",
  };

  window.addEventListener("keydown", (e) => {
    const field = keyMap[e.code];
    if (field) {
      input[field] = true;
      if (e.code.startsWith("Arrow")) e.preventDefault();
    }
  });

  window.addEventListener("keyup", (e) => {
    const field = keyMap[e.code];
    if (field) input[field] = false;
  });

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.waypoint = { screenX: cx, screenY: cy, fresh: true };
  });

  return input;
}

export function clearKeys(input) {
  input.left = input.right = input.up = input.down = input.scan = false;
}
