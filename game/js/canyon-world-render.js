// World rendering: terraced canyon mesh, teal river, lit runway with PAPI,
// adobe cliff villages, suspension bridge, amber rings, drop beacons.
import { terrainHeight, terrainColor, riverX, RUNWAY, VILLAGES } from "./canyon-terrain.js";
import { fogged } from "./sky-sunset.js";

function poly(list, pts, color, project, bias = 1) {
  // Clip against the near plane so terrain under the camera fills the frame
  // instead of leaving a hole where a quad straddles the camera.
  let cam = pts.map(([x, y, z]) => project.camSpace(x, y, z));
  const clipped = [];
  for (let i = 0; i < cam.length; i++) {
    const a = cam[i], b = cam[(i + 1) % cam.length];
    if (a[2] >= 2) clipped.push(a);
    if ((a[2] >= 2) !== (b[2] >= 2)) {
      const t = (2 - a[2]) / (b[2] - a[2]);
      clipped.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 2]);
    }
  }
  cam = clipped;
  if (cam.length < 3) return;
  const proj = cam.map(([cx, cy, cz]) => project.fromCam(cx, cy, cz));
  // Ground ribbons (river, runway) pass a bias below 1 so the painter sort
  // draws them over the big terrain quads they lie on, never striped under.
  const depth = proj.reduce((s, q) => s + q.depth, 0) / proj.length * bias;
  list.push({ proj, depth, color });
}
function boxPolys(list, cx, cy, cz, w, h, d, color, project, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const corner = (lx, ly, lz) => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c];
  const p = [
    corner(-w, 0, -d), corner(w, 0, -d), corner(w, h, -d), corner(-w, h, -d),
    corner(-w, 0, d), corner(w, 0, d), corner(w, h, d), corner(-w, h, d),
  ];
  const faces = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7]];
  const shades = [0.82, 0.66, 0.74, 0.92, 1.08];
  faces.forEach((f, i) => poly(list, f.map((j) => p[j]),
    color.map((v) => v * shades[i]), project));
}
export function drawWorld(ctx, project, cam, state, time) {
  const polys = [];
  const step = 36, extent = 1620, n = (extent * 2) / step;
  const gx = Math.round(cam.x / step) * step - extent;
  const gz = Math.round(cam.z / step) * step - extent;
  const heights = new Float32Array((n + 1) * (n + 1));
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++)
      heights[j * (n + 1) + i] = terrainHeight(gx + i * step, gz + j * step);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const x = gx + i * step, z = gz + j * step;
      const h00 = heights[j * (n + 1) + i], h10 = heights[j * (n + 1) + i + 1];
      const h11 = heights[(j + 1) * (n + 1) + i + 1], h01 = heights[(j + 1) * (n + 1) + i];
      const slope = Math.max(Math.abs(h10 - h00), Math.abs(h01 - h00)) / step;
      const sunFace = 1 + Math.max(-0.16, Math.min(0.16, (h00 - h10) / step * 0.22));
      const col = terrainColor(x + step / 2, z + step / 2, (h00 + h11) / 2, slope)
        .map((v) => v * sunFace);
      poly(polys, [[x, h00, z], [x + step, h10, z], [x + step, h11, z + step], [x, h01, z + step]],
           col, project);
    }
  }
  drawRiver(polys, project, cam, time);
  drawRunway(polys, project, state, time);
  drawVillages(polys, project, time);
  drawBridge(polys, project);
  drawProps(polys, project);
  polys.sort((a, b) => b.depth - a.depth);
  for (const q of polys) {
    ctx.fillStyle = fogged(q.color, q.depth);
    ctx.beginPath();
    q.proj.forEach((pt, i) => i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y));
    ctx.closePath(); ctx.fill();
  }
  drawRiverSparkle(ctx, project, cam, time);
  drawRings(ctx, project, state, time);
  drawDropBeacon(ctx, project, state, time);
  drawBirds(ctx, project, time);
  drawBlobShadow(ctx, project, state.plane);
}
function drawRiver(polys, project, cam, time) {
  // One continuous ribbon: wet-sand banks, deep teal channel, a pale sun
  // glitter lane down the middle, and foam flecks where the bends tighten.
  for (let z = cam.z - 1900; z < cam.z + 1900; z += 30) {
    const x0 = riverX(z), x1 = riverX(z + 30);
    const bend = Math.abs(x1 - x0) / 30;
    const shimmer = 0.97 + 0.05 * Math.sin(z * 0.021 + time * 1.7);
    poly(polys, [[x0 - 46, 18.6, z], [x0 + 46, 18.6, z], [x1 + 46, 18.6, z + 30], [x1 - 46, 18.6, z + 30]],
         [172, 128, 84], project, 0.94); // wet sand bank
    poly(polys, [[x0 - 34, 19.6, z], [x0 + 34, 19.6, z], [x1 + 34, 19.6, z + 30], [x1 - 34, 19.6, z + 30]],
         [30 * shimmer, 156 * shimmer, 158 * shimmer], project, 0.93);
    const g0 = Math.sin(z * 0.008) * 9, g1 = Math.sin((z + 30) * 0.008) * 9;
    poly(polys, [[x0 + g0 - 7, 20.2, z], [x0 + g0 + 5, 20.2, z],
                 [x1 + g1 + 5, 20.2, z + 30], [x1 + g1 - 7, 20.2, z + 30]],
         [86, 198, 190], project, 0.92); // sun glitter lane, wandering
    if (bend > 0.16) { // foam streak on the outside of a tight bend
      const s = x1 > x0 ? 1 : -1;
      poly(polys, [[x0 + s * 24, 20.3, z], [x0 + s * 33, 20.3, z],
                   [x1 + s * 33, 20.3, z + 30], [x1 + s * 24, 20.3, z + 30]],
           [214, 240, 228], project, 0.915);
    }
  }
}
export function drawRiverSparkle(ctx, project, cam, time) {
  // Glints that twinkle on the water as the light goes: depth you can see.
  for (let i = 0; i < 90; i++) {
    const z = cam.z - 1500 + ((i * 173) % 3000);
    const x = riverX(z) + Math.sin(i * 12.9898) * 24;
    const q = project(x, 20.6, z);
    if (!q || q.depth > 1700) continue;
    const tw = 0.5 + 0.5 * Math.sin(time * 3.1 + i * 2.39);
    if (tw < 0.62) continue;
    const r = Math.max(1.1, Math.min(3.6, 620 / q.depth)) * tw;
    ctx.fillStyle = "rgba(255,224,160,0.9)";
    ctx.beginPath(); ctx.ellipse(q.x, q.y, r * 2.1, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }
}
function drawRunway(polys, project, state, time) {
  const { x, z, length, width, elev } = RUNWAY, y = elev + 0.4;
  poly(polys, [[x - width / 2, y, z - length / 2], [x + width / 2, y, z - length / 2],
               [x + width / 2, y, z + length / 2], [x - width / 2, y, z + length / 2]],
       [74, 62, 70], project, 0.94);
  for (let i = -4; i <= 4; i++) { // threshold piano keys, south end
    if (i === 0) continue;
    const bx = x + i * 4.2;
    poly(polys, [[bx - 1.4, y + 0.2, z + length / 2 - 34], [bx + 1.4, y + 0.2, z + length / 2 - 34],
                 [bx + 1.4, y + 0.2, z + length / 2 - 6], [bx - 1.4, y + 0.2, z + length / 2 - 6]],
         [245, 238, 220], project, 0.93);
  }
  for (let d = -length / 2 + 40; d < length / 2 - 50; d += 46) { // centreline
    poly(polys, [[x - 0.9, y + 0.2, z + d], [x + 0.9, y + 0.2, z + d],
                 [x + 0.9, y + 0.2, z + d + 24], [x - 0.9, y + 0.2, z + d + 24]],
         [250, 226, 170], project, 0.93);
  }
  // Edge lights and PAPI are drawn as glowing points after the mesh pass.
  state._runwayLights = [];
  for (let d = -length / 2; d <= length / 2; d += 56) {
    state._runwayLights.push([x - width / 2 - 3, y + 1, z + d, "#ffd98a"]);
    state._runwayLights.push([x + width / 2 + 3, y + 1, z + d, "#ffd98a"]);
  }
  const papi = state.papi; // 0..4 whites from the landing module
  for (let i = 0; i < 4; i++) {
    state._runwayLights.push([x - width / 2 - 10 - i * 5, y + 1.2, z + length / 2 - 90,
                              i < papi ? "#ffffff" : "#ff4040"]);
  }
  // Windsock: orange cone streaming with the crosswind.
  const wx = x + width / 2 + 26, wz = z + 120;
  boxPolys(polys, wx, elev, wz, 0.4, 11, 0.4, [220, 210, 200], project);
  const blow = state.wind.x * 1.4;
  poly(polys, [[wx, elev + 11, wz], [wx + blow, elev + 10.2, wz + 7], [wx, elev + 9.4, wz]],
       [245, 130, 50], project);
}
export function drawRunwayLights(ctx, project, state) {
  for (const [x, y, z, c] of state._runwayLights || []) {
    const q = project(x, y, z);
    if (!q) continue;
    const r = Math.max(1.6, Math.min(6, 900 / q.depth));
    ctx.fillStyle = c;
    ctx.shadowColor = c; ctx.shadowBlur = r * 2.4;
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
}
function drawVillages(polys, project, time) {
  for (const v of VILLAGES) {
    for (let i = 0; i < 23; i++) {
      const a = i * 2.39996, rad = 12 + (i % 6) * 12;
      const hx = v.x + Math.cos(a) * rad, hz = v.z + Math.sin(a) * rad * 0.8;
      const base = terrainHeight(hx, hz);
      const w = 11 + (i % 3) * 3.6, h = 9 + (i % 4) * 3.4;
      const tone = 0.88 + (i % 4) * 0.07;
      boxPolys(polys, hx, base - 1, hz, w / 2, h, w / 2,
               [214 * tone, 164 * tone, 116 * tone], project, a);
      boxPolys(polys, hx, base + h - 1, hz, w / 2 + 0.7, 1.1, w / 2 + 0.7,
               [150, 84, 58], project, a); // flat adobe roof slab
    }
  }
}
export function drawVillageWindows(ctx, project, time) {
  ctx.fillStyle = "#ffcf7d";
  for (const v of VILLAGES) {
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996, rad = 12 + (i % 6) * 11;
      const hx = v.x + Math.cos(a) * rad, hz = v.z + Math.sin(a) * rad * 0.8;
      const q = project(hx, terrainHeight(hx, hz) + 4 + (i % 3) * 2, hz);
      if (!q || q.depth > 1500) continue;
      const s = Math.max(1.4, Math.min(5, 700 / q.depth));
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(time * 2 + i * 1.7);
      ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s * 1.3);
    }
  }
  ctx.globalAlpha = 1;
  // Festoon string lights sagging between village rooftops.
  for (const v of VILLAGES) {
    for (let s = 0; s < 3; s++) {
      const a0 = s * 2.1, a1 = a0 + 1.5;
      const p0 = [v.x + Math.cos(a0) * 34, 112, v.z + Math.sin(a0) * 27];
      const p1 = [v.x + Math.cos(a1) * 34, 112, v.z + Math.sin(a1) * 27];
      for (let i = 0; i <= 9; i++) {
        const t = i / 9, sag = Math.sin(t * Math.PI) * 5;
        const q = project(p0[0] + (p1[0] - p0[0]) * t, p0[1] - sag,
                          p0[2] + (p1[2] - p0[2]) * t);
        if (!q || q.depth > 1300) continue;
        const r = Math.max(1.3, Math.min(4.4, 620 / q.depth));
        ctx.fillStyle = i % 2 ? "#ffd94d" : "#ff9a5c";
        ctx.shadowColor = "#ffb02e"; ctx.shadowBlur = r * 2;
        ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
  }
  // Lanterns along the suspension bridge deck.
  const bz = -60, bcx = riverX(bz);
  for (let i = -6; i <= 6; i++) {
    const q = project(bcx + i * 46, 128 + Math.abs(i) * 1.6, bz);
    if (!q || q.depth > 1600) continue;
    const r = Math.max(1.4, Math.min(5, 700 / q.depth));
    ctx.fillStyle = "#ffd98a";
    ctx.shadowColor = "#ffb02e"; ctx.shadowBlur = r * 2.2;
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
}
function drawBridge(polys, project) {
  const z = -60, cx = riverX(z), deckY = 122, span = 320;
  poly(polys, [[cx - span, deckY, z - 5], [cx + span, deckY, z - 5],
               [cx + span, deckY, z + 5], [cx - span, deckY, z + 5]], [120, 82, 60], project);
  for (const s of [-1, 1]) {
    const base = terrainHeight(cx + s * 240, z);
    boxPolys(polys, cx + s * 240, base - 4, z, 3.4, deckY + 36 - base, 7,
             [96, 62, 66], project);
  }
  for (let i = 0; i < 12; i++) { // sagging main cable, slim segments
    const t0 = i / 12, t1 = (i + 1) / 12;
    const sag = (t) => deckY + 4 + Math.pow(Math.abs(t - 0.5) * 2, 2) * 34;
    poly(polys, [[cx - span + t0 * span * 2, sag(t0), z],
                 [cx - span + t1 * span * 2, sag(t1), z],
                 [cx - span + t1 * span * 2, sag(t1) - 1.6, z],
                 [cx - span + t0 * span * 2, sag(t0) - 1.6, z]],
         [105, 72, 78], project);
  }
}
function drawProps(polys, project) {
  // Water tower and hangar by the strip; saguaros scattered on the mesa.
  const tx = RUNWAY.x + 95, tz = RUNWAY.z + 190;
  boxPolys(polys, tx, RUNWAY.elev, tz, 1.2, 26, 1.2, [110, 90, 90], project);
  boxPolys(polys, tx, RUNWAY.elev + 26, tz, 9, 10, 9, [196, 120, 74], project);
  boxPolys(polys, RUNWAY.x - 85, RUNWAY.elev, RUNWAY.z + 150, 26, 13, 18,
           [150, 96, 70], project);
  boxPolys(polys, RUNWAY.x - 85, RUNWAY.elev + 13, RUNWAY.z + 150, 27, 2.5, 19,
           [110, 64, 58], project);
  for (let i = 0; i < 42; i++) {
    const x = Math.sin(i * 12.9898) * 1500, z = Math.cos(i * 7.233) * 2400;
    if (Math.abs(x - riverX(z)) < 260) continue;
    const h = terrainHeight(x, z);
    boxPolys(polys, x, h, z, 0.9, 7 + (i % 3) * 2, 0.9, [62, 110, 66], project);
    boxPolys(polys, x + 2.2, h + 3.4, z, 0.7, 3.6, 0.7, [62, 110, 66], project);
  }
  // Cottonwood trees and boulders along the river banks, hash-scattered.
  for (let i = 0; i < 230; i++) {
    const z = -2600 + i * 23 + Math.sin(i * 12.9898) * 11;
    const side = i % 2 ? 1 : -1;
    const x = riverX(z) + side * (52 + (i % 5) * 17);
    const h = terrainHeight(x, z);
    if (i % 3 === 0) { // boulder
      const s = 2.4 + (i % 4) * 1.1;
      boxPolys(polys, x, h - 0.6, z, s, s * 0.72, s * 0.85, [138, 92, 78], project, i);
    } else { // cottonwood: trunk plus two canopy slabs
      boxPolys(polys, x, h, z, 0.55, 5, 0.55, [92, 62, 48], project);
      boxPolys(polys, x, h + 4.6, z, 6.4, 4.4, 6.4, [66, 112, 66], project, i * 0.7);
      boxPolys(polys, x + 2, h + 8, z - 1, 4.4, 3.2, 4.4, [88, 132, 72], project, i);
    }
  }
  // Telegraph poles marching beside the river, wires implied by rhythm.
  for (let i = 0; i < 26; i++) {
    const z = -2300 + i * 185, x = riverX(z) + 118;
    const h = terrainHeight(x, z);
    boxPolys(polys, x, h, z, 0.4, 13, 0.4, [84, 58, 52], project);
    boxPolys(polys, x, h + 11.6, z, 3.4, 0.4, 0.4, [84, 58, 52], project);
  }
}
function drawRings(ctx, project, state, time) {
  if (!state.rings) return;
  state.rings.forEach((ring, idx) => {
    const isNext = idx === state.ringIndex;
    const pulse = isNext ? 1 + 0.05 * Math.sin(time * 4) : 1;
    const pts = [];
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      pts.push(project(ring.x + Math.cos(a) * ring.radius * pulse,
                       ring.y + Math.sin(a) * ring.radius * pulse, ring.z));
    }
    if (!pts.every(Boolean)) return;
    const depth = pts[0].depth;
    ctx.lineWidth = Math.max(2, Math.min(15, 2600 / depth));
    ctx.strokeStyle = ring.done ? "rgba(110,255,170,0.55)"
      : isNext ? "#ffb02e" : "rgba(255,150,60,0.5)";
    ctx.shadowColor = "#ff9a2e"; ctx.shadowBlur = isNext ? 18 : 6;
    ctx.beginPath();
    pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (ring.lantern && !ring.done) { // paper lanterns strung round the gate
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + time * 0.15;
        const q = project(ring.x + Math.cos(a) * ring.radius * 1.12,
                          ring.y + Math.sin(a) * ring.radius * 1.12, ring.z);
        if (!q) continue;
        const r = Math.max(2, Math.min(9, 1500 / q.depth));
        ctx.fillStyle = i % 2 ? "#ffd94d" : "#ff8a5c";
        ctx.shadowColor = "#ffb02e"; ctx.shadowBlur = r * 2;
        ctx.beginPath(); ctx.ellipse(q.x, q.y, r * 0.8, r, 0, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    if (isNext) { // chevron marker above the live ring
      const top = project(ring.x, ring.y + ring.radius + 14 + Math.sin(time * 3) * 2, ring.z);
      if (top) {
        ctx.fillStyle = "#ffd98a";
        ctx.beginPath();
        ctx.moveTo(top.x - 11, top.y - 12); ctx.lineTo(top.x + 11, top.y - 12);
        ctx.lineTo(top.x, top.y + 4); ctx.closePath(); ctx.fill();
      }
    }
  });
}
function drawDropBeacon(ctx, project, state, time) {
  const zone = state.dropTarget;
  if (!zone) return;
  const pts = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    pts.push(project(zone.x + Math.cos(a) * 34, zone.y + 1.5, zone.z + Math.sin(a) * 34));
  }
  if (pts.every(Boolean)) {
    ctx.strokeStyle = "#7dffce"; ctx.lineWidth = 4;
    ctx.shadowColor = "#7dffce"; ctx.shadowBlur = 14;
    ctx.beginPath();
    pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
    ctx.stroke(); ctx.shadowBlur = 0;
  }
  const base = project(zone.x, zone.y, zone.z);
  const top = project(zone.x, zone.y + 130, zone.z);
  if (base && top) {
    const grad = ctx.createLinearGradient(base.x, base.y, top.x, top.y);
    grad.addColorStop(0, "rgba(125,255,206,0.34)");
    grad.addColorStop(1, "rgba(125,255,206,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(base.x - 13, top.y, 26, base.y - top.y);
  }
}
function drawBirds(ctx, project, time) {
  ctx.strokeStyle = "rgba(40,20,44,0.9)"; ctx.lineWidth = 2.4;
  for (let i = 0; i < 7; i++) {
    const a = time * 0.24 + i * 0.9;
    const q = project(560 + Math.cos(a) * 130, 300 + Math.sin(time * 0.7 + i) * 14,
                      -420 + Math.sin(a) * 130);
    if (!q) continue;
    const flap = Math.sin(time * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(q.x - 9, q.y - flap); ctx.lineTo(q.x, q.y); ctx.lineTo(q.x + 9, q.y - flap);
    ctx.stroke();
  }
}
function drawBlobShadow(ctx, project, plane) {
  const gy = terrainHeight(plane.x, plane.z);
  const q = project(plane.x, gy + 0.8, plane.z);
  if (!q) return;
  const alt = Math.max(0, plane.y - gy);
  const r = Math.max(4, Math.min(46, 2600 / q.depth)) * Math.max(0.35, 1 - alt / 420);
  ctx.fillStyle = `rgba(30,14,34,${Math.max(0.06, 0.34 - alt / 900)})`;
  ctx.beginPath(); ctx.ellipse(q.x, q.y, r * 1.7, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
}
