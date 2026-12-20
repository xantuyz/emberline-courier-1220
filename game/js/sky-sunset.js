// Dusk sky: magenta-to-amber gradient, low sun, layered mesa silhouettes.
export const FOG = [104, 58, 102];
export function fogged(rgb, depth) {
  const t = Math.min(0.82, Math.max(0, (depth - 260) / 2300));
  const r = rgb[0] + (FOG[0] - rgb[0]) * t;
  const g = rgb[1] + (FOG[1] - rgb[1]) * t;
  const b = rgb[2] + (FOG[2] - rgb[2]) * t;
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
export function drawSky(ctx, w, h, cam, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#2c1547");
  grad.addColorStop(0.38, "#6d2a63");
  grad.addColorStop(0.62, "#c44b5e");
  grad.addColorStop(0.78, "#f08a4b");
  grad.addColorStop(1, "#f7b267");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // Sun sits low in the west; it slides across the frame as you turn.
  const sunBearing = -0.52; // west-northwest, in frame heading north
  let rel = sunBearing - cam.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const horizon = h * (0.52 + cam.pitch * 0.55);
  if (Math.abs(rel) < 1.25) {
    const sx = w / 2 + Math.tan(rel) * w * 0.44;
    const sy = horizon - h * 0.13;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, h * 0.42);
    glow.addColorStop(0, "rgba(255,214,140,0.95)");
    glow.addColorStop(0.18, "rgba(255,158,84,0.55)");
    glow.addColorStop(1, "rgba(255,120,80,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffe3a3";
    ctx.beginPath(); ctx.arc(sx, sy, h * 0.045, 0, Math.PI * 2); ctx.fill();
  }
  // Early stars up high, deterministic speckle.
  ctx.fillStyle = "rgba(255,240,210,0.75)";
  for (let i = 0; i < 70; i++) {
    const sx = ((i * 197.3) % w), sy = ((i * 89.7) % (h * 0.3));
    if (i % 3 === 0) ctx.fillRect(sx, sy, 2, 2);
  }
  // Far mesa silhouettes in two plum layers, parallax by heading.
  mesaLayer(ctx, w, horizon, cam.heading, 26, "#5b2a5e", 0.55);
  mesaLayer(ctx, w, horizon + 6, cam.heading, 40, "#47204e", 0.9);
  // Thin dusk cloud bands catching the light.
  ctx.fillStyle = "rgba(255,150,110,0.20)";
  for (let i = 0; i < 5; i++) {
    const cy = h * (0.16 + i * 0.075);
    const cx = ((i * 331 + time * 2.2) % (w + 420)) - 210;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 190 - i * 18, 7 + i * 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
function mesaLayer(ctx, w, baseY, heading, amp, color, par) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY + amp * 2.4);
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const fx = i / steps;
    const n = Math.sin((fx * 9 + heading * par * 3.1) * 2.3) * 0.5 +
              Math.sin((fx * 23 + heading * par * 7.7)) * 0.28;
    const flat = Math.round((0.62 + n * 0.38) * 4) / 4; // flat-topped mesas
    ctx.lineTo(fx * w, baseY - flat * amp);
  }
  ctx.lineTo(w, baseY + amp * 2.4);
  ctx.closePath();
  ctx.fill();
}
