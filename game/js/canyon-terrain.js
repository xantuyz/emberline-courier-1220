// Terraced terracotta canyon: analytic heightfield, teal river, mesa runway.
export const WORLD = { x: 1900, z: 2800 };
export const RUNWAY = { x: 660, z: 1560, heading: 0, length: 560, width: 38, elev: 186 };
export function riverX(z) {
  return 250 * Math.sin(z * 0.00135) + 110 * Math.sin(z * 0.00047 + 1.7);
}
// Cliff villages sit on shelves partway up the canyon wall, near the river.
export const VILLAGES = [
  { name: "Alder Steps", x: riverX(620) - 360, z: 620, side: -1 },
  { name: "Kestrel Shelf", x: riverX(-260) + 365, z: -260, side: 1 },
  { name: "Umber Hollow", x: riverX(-1180) - 365, z: -1180, side: -1 },
];
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function smooth(a, b, v) {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
function hashNoise(x, z) {
  const s = Math.sin(x * 0.021 + z * 0.017) * 43758.5453;
  return s - Math.floor(s);
}
function mesaHeight(x, z) {
  const rolling = 26 * Math.sin(x * 0.0016 + 2.0) + 20 * Math.sin(z * 0.0011 - x * 0.0006);
  const raw = 196 + rolling + 14 * hashNoise(Math.floor(x / 90), Math.floor(z / 90));
  const step = 17; // terrace quantization makes the strata read at a glance
  const base = Math.floor(raw / step) * step;
  const frac = (raw - base) / step;
  return base + step * smooth(0.72, 1.0, frac);
}
export function terrainHeight(x, z) {
  const d = Math.abs(x - riverX(z));
  const floor = 10 + 4 * Math.sin(z * 0.004);
  const carve = smooth(155, 470, d);
  let h = floor + (mesaHeight(x, z) - floor) * Math.pow(carve, 1.35);
  // Flatten the mesa-top strip and its apron so landings are honest.
  const rx = Math.abs(x - RUNWAY.x), rz = Math.abs(z - RUNWAY.z);
  const pad = (1 - smooth(RUNWAY.width * 1.5, RUNWAY.width * 4.2, rx)) *
              (1 - smooth(RUNWAY.length * 0.55, RUNWAY.length * 0.85, rz));
  h = h * (1 - pad) + RUNWAY.elev * pad;
  // Village shelves: flat adobe terraces partway up the canyon wall.
  for (const v of VILLAGES) {
    const vd = Math.hypot(x - v.x, z - v.z);
    const shelf = 1 - smooth(70, 190, vd);
    if (shelf > 0) h = h * (1 - shelf * 0.92) + 96 * shelf * 0.92;
  }
  return h;
}
export function isWater(x, z) {
  return Math.abs(x - riverX(z)) < 34 && terrainHeight(x, z) < 16;
}
// Vertex colour by height band and slope: sand floor, rust walls, plum shade.
export function terrainColor(x, z, h, slope) {
  let r, g, b;
  if (h < 18)      { r = 196; g = 148; b = 96; }   // canyon sand
  else if (h < 60) { r = 186; g = 104; b = 62; }   // lower rust
  else if (h < 120){ r = 172; g = 84;  b = 56; }   // terracotta wall
  else if (h < 175){ r = 158; g = 74;  b = 58; }   // upper strata
  else             { r = 176; g = 102; b = 66; }   // mesa top, sunlit
  const shade = clamp(1 - slope * 0.68, 0.46, 1.08);
  // Two strata rhythms: broad benches plus a fine sedimentary ripple, so the
  // canyon walls read as layered rock instead of one flat wash of rust.
  const band = 0.92 + 0.08 * Math.sin(h * 0.42) + 0.035 * Math.sin(h * 1.7 + 1.3);
  const jitter = 0.975 + 0.05 * hashNoise(Math.floor(x / 48), Math.floor(z / 48));
  const k = shade * band * jitter;
  return [r * k, g * k, b * k * (slope > 0.55 ? 1.18 : 1)]; // steep faces go plum
}
export function ringCourse() {
  // Eight amber rings threading the river bends, sinking as the canyon deepens.
  const zs = [1180, 820, 470, 120, -240, -620, -1020, -1450];
  return zs.map((z, i) => ({
    x: riverX(z) + (i % 2 ? 46 : -40), y: 128 - i * 7, z,
    radius: 22 - Math.min(5, i), done: false, quality: null,
  }));
}
export function dropZones() {
  return VILLAGES.map((v) => ({ ...v, y: 97, delivered: null }));
}
