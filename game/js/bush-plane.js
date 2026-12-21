// The courier bush plane, built from flat-shaded prisms: high wing with
// struts, big tundra tyres, spinning prop, nav lights, parcel under the wing.
import { fogged } from "./sky-sunset.js";

const CREAM = [246, 226, 188], ORANGE = [232, 110, 44], DARK = [58, 42, 52],
      GLASS = [70, 130, 150], TYRE = [34, 30, 36];
// Local axes: x right, y up, z back (nose is -z). Each face: points + colour.
function box(x0, y0, z0, x1, y1, z1, c) {
  const p = [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
  ];
  return [
    { pts: [p[0], p[1], p[2], p[3]], c }, { pts: [p[5], p[4], p[7], p[6]], c },
    { pts: [p[4], p[0], p[3], p[7]], c }, { pts: [p[1], p[5], p[6], p[2]], c },
    { pts: [p[3], p[2], p[6], p[7]], c }, { pts: [p[4], p[5], p[1], p[0]], c },
  ];
}
function shade(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
export function planeFaces(plane, carryingParcel) {
  const faces = [];
  const add = (list, k = 1) => { for (const f of list) faces.push({ pts: f.pts, c: shade(f.c, k) }); };
  add(box(-0.85, -0.55, -2.6, 0.85, 0.75, 1.4, CREAM));            // cabin block
  add(box(-0.62, -0.3, -3.6, 0.62, 0.45, -2.6, ORANGE), 0.96);     // engine cowling
  add(box(-0.45, 0.05, 1.4, 0.45, 0.62, 4.3, CREAM), 0.9);         // tail cone
  add(box(-5.6, 0.92, -1.15, 5.6, 1.12, 0.55, ORANGE));            // high wing
  add(box(-5.6, 0.92, -1.15, -4.4, 1.13, 0.55, CREAM));            // wing tips
  add(box(4.4, 0.92, -1.15, 5.6, 1.13, 0.55, CREAM));
  add(box(-0.7, 0.75, -1.5, 0.7, 1.05, 0.2, GLASS), 1.15);         // windscreen band
  add(box(-1.9, 0.62, 3.9, 1.9, 0.78, 4.55, ORANGE));              // tailplane
  add(box(-0.09, 0.6, 3.55, 0.09, 2.05, 4.6, ORANGE));             // fin
  add(box(-0.09, 1.55, 3.55, 0.09, 2.05, 4.6, CREAM));             // fin flash
  for (const s of [-1, 1]) {
    add(box(s * 0.8, -0.5, -0.9, s * 2.5, -0.38, -0.72, DARK));   // wing struts
    add(box(s * 1.05 - 0.3, -1.75, -1.35, s * 1.05 + 0.3, -0.85, -0.45, TYRE)); // tundra tyres
    add(box(s * 0.75, -0.95, -0.95, s * 1.0, -0.45, -0.8, DARK)); // gear legs
  }
  add(box(-0.22, -1.15, 4.1, 0.22, -0.72, 4.5, TYRE));             // tail wheel
  add(box(-0.87, -0.08, -2.6, 0.87, 0.14, 1.4, ORANGE));           // cheatline stripe
  add(box(-0.87, 0.30, -1.9, -0.84, 0.66, 0.9, GLASS), 1.2);       // cabin windows, left
  add(box(0.84, 0.30, -1.9, 0.87, 0.66, 0.9, GLASS), 1.2);         // cabin windows, right
  add(box(-1.15, 1.12, -1.15, 1.15, 1.16, 0.55, DARK));            // wing walk panel
  add(box(-0.5, -0.72, -3.3, 0.5, -0.55, -2.7, DARK));             // exhaust stub
  for (const s of [-1, 1]) {
    add(box(s * 1.05 - 0.34, -1.02, -1.42, s * 1.05 + 0.34, -0.78, -0.38, ORANGE)); // wheel spats
    add(box(s * 5.45, 0.78, -1.05, s * 5.62, 1.12, 0.45, ORANGE)); // wingtip fences
  }
  // Built, not drawn: wing ribs, window pillars, cowl intakes, tail stripes,
  // a roof spine and panel lines the low sun can catch at thumbnail size.
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    add(box(i * 1.18 - 0.05, 1.12, -1.12, i * 1.18 + 0.05, 1.17, 0.52, DARK), 1.35);
  }
  for (const s of [-1, 1]) {
    for (const wz of [-1.55, -0.55, 0.45]) // cabin window pillars
      add(box(s * 0.86, 0.28, wz, s * 0.89, 0.68, wz + 0.14, CREAM), 1.02);
    add(box(s * 0.64, -0.18, -3.62, s * 0.3, 0.22, -3.55, DARK)); // cowl intake
    add(box(s * 0.47, 0.18, 2.2, s * 0.5, 0.34, 4.25, ORANGE));   // tail stripe
    add(box(s * 1.9, 0.78, 3.95, s * 1.92, 0.82, 4.5, CREAM));    // tailplane tip
  }
  add(box(-0.3, 0.75, -0.6, 0.3, 0.94, 1.35, CREAM), 1.04);       // roof spine
  add(box(-0.88, -0.52, -2.55, 0.88, -0.4, 1.35, ORANGE), 0.82);  // belly band
  add(box(-0.12, 2.02, 3.9, 0.12, 2.14, 4.35, DARK));             // fin cap
  if (carryingParcel) add(box(-0.55, -1.35, -0.2, 0.55, -0.62, 0.75, [196, 148, 92]));
  return faces;
}
// Rotate a local point into the world by the plane's heading/pitch/roll.
export function planeToWorld(plane, [lx, ly, lz]) {
  const visualRoll = plane.roll + (plane.rollVisual || 0); // barrel-roll spin
  const cr = Math.cos(visualRoll), sr = Math.sin(visualRoll);
  const cp = Math.cos(plane.pitch), sp = Math.sin(plane.pitch);
  const ch = Math.cos(plane.heading), sh = Math.sin(plane.heading);
  let x = lx * cr - ly * sr, y = lx * sr + ly * cr, z = lz;
  const y2 = y * cp - z * sp, z2 = y * sp + z * cp; y = y2; z = z2;
  const S = 1.38; // visual scale so the aircraft reads at thumbnail size
  return [plane.x + (x * ch + z * sh) * S, plane.y + y * S, plane.z + (x * sh - z * ch) * S];
}
export function drawPlane(ctx, project, plane, carryingParcel, time) {
  const faces = planeFaces(plane, carryingParcel).map((f) => {
    const world = f.pts.map((pt) => planeToWorld(plane, pt));
    const proj = world.map(([x, y, z]) => project(x, y, z));
    const depth = proj.reduce((s, q) => s + (q ? q.depth : 999), 0) / proj.length;
    return { proj, depth, c: f.c };
  }).filter((f) => f.proj.every(Boolean));
  faces.sort((a, b) => b.depth - a.depth);
  for (const f of faces) {
    ctx.fillStyle = fogged(f.c, f.depth);
    ctx.beginPath();
    f.proj.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
    ctx.closePath(); ctx.fill();
  }
  // Propeller: translucent disc plus two blurred blades.
  const hub = project(...planeToWorld(plane, [0, 0.1, -3.75]));
  const rim = project(...planeToWorld(plane, [0, 1.55, -3.75]));
  if (hub && rim) {
    const r = Math.hypot(rim.x - hub.x, rim.y - hub.y);
    ctx.fillStyle = "rgba(40,30,40,0.15)";
    ctx.beginPath(); ctx.arc(hub.x, hub.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(30,22,30,0.42)"; ctx.lineWidth = Math.max(1.6, r * 0.05);
    for (let i = 0; i < 2; i++) {
      const a = plane.propAngle + i * Math.PI;
      ctx.beginPath();
      ctx.moveTo(hub.x - Math.cos(a) * r, hub.y - Math.sin(a) * r);
      ctx.lineTo(hub.x + Math.cos(a) * r, hub.y + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = "#f2a541";
    ctx.beginPath(); ctx.arc(hub.x, hub.y, Math.max(2, r * 0.14), 0, Math.PI * 2); ctx.fill();
  }
  // Nav lights: red left, green right, white strobe that blinks.
  const lights = [
    { at: [-5.6, 1.0, -0.3], c: "#ff4b4b" }, { at: [5.6, 1.0, -0.3], c: "#51ff8a" },
  ];
  if (time % 1.1 < 0.09) lights.push({ at: [0, 0.7, 4.6], c: "#ffffff" });
  for (const L of lights) {
    const q = project(...planeToWorld(plane, L.at));
    if (!q) continue;
    ctx.fillStyle = L.c;
    ctx.beginPath(); ctx.arc(q.x, q.y, 4, 0, Math.PI * 2); ctx.fill();
  }
}
export function drawParcel(ctx, project, parcel) {
  if (!parcel) return;
  const top = project(parcel.x, parcel.y + 7, parcel.z);
  const boxQ = project(parcel.x, parcel.y, parcel.z);
  if (!top || !boxQ) return;
  // Canopy arc and shroud lines over the falling mail sack.
  ctx.fillStyle = "#f08a4b";
  ctx.beginPath();
  ctx.ellipse(top.x, top.y, Math.max(10, 900 / top.depth), Math.max(5, 420 / top.depth),
              0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,233,201,0.85)"; ctx.lineWidth = 1.4;
  const r = Math.max(10, 900 / top.depth);
  for (const dx of [-r, 0, r]) {
    ctx.beginPath(); ctx.moveTo(top.x + dx, top.y); ctx.lineTo(boxQ.x, boxQ.y); ctx.stroke();
  }
  const s = Math.max(5, 620 / boxQ.depth);
  ctx.fillStyle = "#c4945c";
  ctx.fillRect(boxQ.x - s / 2, boxQ.y - s / 2, s, s * 0.8);
  ctx.strokeStyle = "#7a4a28"; ctx.strokeRect(boxQ.x - s / 2, boxQ.y - s / 2, s, s * 0.8);
}
