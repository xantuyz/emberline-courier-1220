// Keyboard + mouse yoke: mouse offset steers, click brakes, wheel throttles.
export function makeInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, down: false, seen: false };
  addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (!e.repeat) hooks.onKey(e.code);
    keys.add(e.code);
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    mouse.seen = true;
  });
  canvas.addEventListener("mousedown", () => { mouse.down = true; hooks.onFirstGesture(); });
  addEventListener("mouseup", () => { mouse.down = false; });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    hooks.onWheel(e.deltaY < 0 ? 0.07 : -0.07);
  }, { passive: false });
  const dead = (v) => Math.abs(v) < 0.07 ? 0 : v;
  return {
    read() {
      let pitch = 0, roll = 0, throttleDelta = 0;
      if (keys.has("ArrowUp")) pitch -= 1;
      if (keys.has("ArrowDown")) pitch += 1;
      if (keys.has("ArrowLeft") || keys.has("KeyA")) roll -= 1;
      if (keys.has("ArrowRight") || keys.has("KeyD")) roll += 1;
      if (keys.has("KeyW") || keys.has("ShiftLeft")) throttleDelta += 1;
      if (keys.has("KeyS") || keys.has("ControlLeft")) throttleDelta -= 1;
      if (mouse.seen && pitch === 0 && roll === 0) {
        roll = dead(mouse.x) * 1.15;          // mouse right = bank right
        pitch = dead(-mouse.y) * 0.95;         // mouse up = climb
      }
      return {
        pitch: Math.max(-1, Math.min(1, pitch)),
        roll: Math.max(-1, Math.min(1, roll)),
        throttleDelta,
        brake: mouse.down || keys.has("Space"),
      };
    },
    mouse,
  };
}
